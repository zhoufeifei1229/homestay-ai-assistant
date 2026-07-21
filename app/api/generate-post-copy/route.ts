import { NextResponse } from "next/server";
import { selectRelevantTags } from "@/lib/content-planning/tagRelevance";
import {
  analyzeProperty,
  directionStrategies,
  inferSignalKind,
  type LocationType,
  type SignalKind,
} from "@/lib/content-planning/directionStrategies";
import { getWritingScene, type SignalCategory, type WritingScene } from "@/lib/content-planning/writingScenes";

type VariantSeed = "scene" | "number" | "chat";

type PropertyTags = {
  location?: string[];
  space?: string[];
  facility?: string[];
  useCase?: string[];
};
type PropertyTagsInput = PropertyTags | string[];

type SignalContextInput = {
  id?: string;
  title?: string;
  category?: SignalCategory;
  targetLabel?: string;
  daysToTarget?: string;
  reason?: string;
  insight?: string;
  action?: string;
  writingAngle?: string;
  avoidAngle?: string;
};

type GeneratePostCopyRequest = {
  signalKind?: SignalKind;
  locationType?: LocationType;
  signalContext?: SignalContextInput;
  calendarSignal?: {
    title?: string;
    reason?: string;
    relatedSignals?: string[];
  };
  direction?: {
    title?: string;
    type?: string;
    summary?: string;
    strategy?: {
      coreEmotion?: string;
      shouldWrite?: string[];
      avoidWrite?: string[];
      suitableFor?: string[];
      notSuitableFor?: string[];
    };
  };
  property?: {
    city?: string;
    area?: string;
    tags?: PropertyTagsInput;
    features?: string[];
    extraNote?: string;
  };
  variantSeed?: VariantSeed;
};

type GeneratedPostCopy = {
  title: string;
  body: string;
  location: string;
  tags: string[];
  source: "ai" | "fallback";
};

type NormalizedPostCopyRequest = {
  signalKind: SignalKind;
  locationType: LocationType;
  signalContext: {
    id: string;
    title: string;
    category: SignalCategory;
    targetLabel: string;
    daysToTarget: string;
    reason: string;
    insight: string;
    action: string;
    writingAngle: string;
    avoidAngle: string;
  };
  calendarSignal: {
    title: string;
    reason: string;
    relatedSignals: string[];
  };
  direction: {
    title: string;
    type: string;
    summary: string;
    strategy: {
      coreEmotion: string;
      shouldWrite: string[];
      avoidWrite: string[];
      suitableFor: string[];
      notSuitableFor: string[];
    };
  };
  property: {
    city: string;
    area: string;
    tags: Required<PropertyTags>;
    features: string[];
    extraNote: string;
  };
  variantSeed: VariantSeed;
};

const DEFAULT_API_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions";
const DEFAULT_MODEL_ID = "doubao-1-5-pro-32k-250115";
const REQUEST_TIMEOUT_MS = 20000;
const forbiddenWords = [
  "最佳",
  "第一",
  "必去",
  "强烈推荐",
  "闭眼冲",
  "天花板",
  "宝藏到不行",
  "全网最",
  "保姆级",
];

export async function POST(request: Request) {
  const payload = normalizeRequest(await request.json().catch(() => ({})));
  const fallback = createFallbackPost(payload);

  console.log("[generate-post-copy] payload scene:", {
    signalKind: payload.signalKind,
    signalCategory: payload.signalContext.category,
    locationType: payload.locationType,
    signalTitle: payload.signalContext.title,
    directionTitle: payload.direction.title,
  });
  console.log("[generate-post-copy] DOUBAO_API_KEY exists:", Boolean(process.env.DOUBAO_API_KEY));
  if (!process.env.DOUBAO_API_KEY) {
    console.log("[generate-post-copy] fallback reason: no API key");
    return NextResponse.json(fallback);
  }

  const seeds = [payload.variantSeed, getNextVariantSeed(payload.variantSeed)];

  for (const seed of seeds) {
    console.log("[generate-post-copy] calling Doubao LLM, seed:", seed);
    const result = await requestModelCopy({ ...payload, variantSeed: seed });
    const validationIssue = result
      ? getPostCopyValidationIssue(result, payload.property.city, payload.property.tags)
      : null;

    if (result && !validationIssue) {
      console.log("[generate-post-copy] final source: ai", { seed });
      return NextResponse.json({ ...result, source: "ai" as const });
    }

    if (result) {
      console.log("[generate-post-copy] validation rejected", {
        seed,
        reason: validationIssue,
        title: result.title,
        bodyLength: result.body?.length,
        tags: result.tags,
      });
    } else {
      console.log("[generate-post-copy] seed failed before validation", { seed });
    }
  }

  console.log("[generate-post-copy] final source: fallback", {
    reason: "all seeds exhausted",
  });
  return NextResponse.json(fallback);
}

function normalizeRequest(value: unknown): NormalizedPostCopyRequest {
  const body = value && typeof value === "object" ? value as GeneratePostCopyRequest : {};
  const property = body.property ?? {};
  const direction = body.direction ?? {};
  const strategy = direction.strategy ?? {};
  const propertyTags = normalizePropertyTags(property.tags);
  const tagFeatures = flattenPropertyTags(propertyTags);
  const calendarSignal = {
    title: cleanText(body.calendarSignal?.title) || "周末短途 · 今天发最合适",
    reason: cleanText(body.calendarSignal?.reason) || "用户正在提前搜索周边短途、两天一夜和不请假出行内容。",
    relatedSignals: cleanStringList(body.calendarSignal?.relatedSignals, 4),
  };
  const rawSignalContext = body.signalContext ?? {};
  const signalContext = {
    id: cleanText(rawSignalContext.id),
    title: cleanText(rawSignalContext.title) || calendarSignal.title,
    category: normalizeSignalCategory(rawSignalContext.category),
    targetLabel: cleanText(rawSignalContext.targetLabel),
    daysToTarget: cleanText(rawSignalContext.daysToTarget),
    reason: cleanText(rawSignalContext.reason) || calendarSignal.reason,
    insight: cleanText(rawSignalContext.insight),
    action: cleanText(rawSignalContext.action),
    writingAngle: cleanText(rawSignalContext.writingAngle),
    avoidAngle: cleanText(rawSignalContext.avoidAngle),
  };
  const normalizedProperty = {
    city: cleanText(property.city) || "北京周边",
    area: cleanText(property.area),
    tags: propertyTags,
    features: tagFeatures.length ? tagFeatures : cleanStringList(property.features, 8),
    extraNote: cleanText(property.extraNote),
  };
  const analysis = analyzeProperty(
    normalizedProperty.city,
    normalizedProperty.area,
    normalizedProperty.features,
    normalizedProperty.extraNote,
    normalizedProperty.tags,
  );

  return {
    signalKind: normalizeSignalKind(body.signalKind) ?? inferSignalKind(calendarSignal.title, calendarSignal.reason),
    locationType: normalizeLocationType(body.locationType) ?? analysis.locationType,
    signalContext,
    calendarSignal,
    direction: {
      title: cleanText(direction.title) || "下班后出发的小院",
      type: cleanText(direction.type) || "情绪方向",
      summary: cleanText(direction.summary) || "适合近郊短途、住一晚放松",
      strategy: {
        coreEmotion: cleanText(strategy.coreEmotion) || direction.summary || "轻松、真实、低成本短途",
        shouldWrite: cleanStringList(strategy.shouldWrite, 8),
        avoidWrite: cleanStringList(strategy.avoidWrite, 8),
        suitableFor: cleanStringList(strategy.suitableFor, 8),
        notSuitableFor: cleanStringList(strategy.notSuitableFor, 8),
      },
    },
    property: normalizedProperty,
    variantSeed: normalizeVariantSeed(body.variantSeed),
  };
}

async function requestModelCopy(payload: NormalizedPostCopyRequest) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const baseUrl = process.env.DOUBAO_BASE_URL || DEFAULT_API_URL;
  const model = process.env.DOUBAO_MODEL || DEFAULT_MODEL_ID;
  const requestBody = {
    model,
    temperature: getTemperature(payload.variantSeed),
    max_tokens: 1500,
    messages: [
      {
        role: "system",
        content: "你是一个小红书民宿运营内容助手，不是通用写作机器人。你只输出严格 JSON，不输出 Markdown，不解释写作思路。",
      },
      {
        role: "user",
        content: buildPrompt(payload),
      },
    ],
  };

  console.log("[generate-post-copy] LLM request start", {
    seed: payload.variantSeed,
    model,
    baseUrl,
    timeout: REQUEST_TIMEOUT_MS,
    max_tokens: requestBody.max_tokens,
  });

  try {
    const response = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.DOUBAO_API_KEY}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify(requestBody),
    });

    console.log("[generate-post-copy] LLM http status", response.status);

    const rawText = await response.text().catch((error) => {
      console.log("[generate-post-copy] LLM response text read failed", getErrorMessage(error));
      return "";
    });

    if (!response.ok) {
      console.log("[generate-post-copy] LLM non-200", {
        status: response.status,
        body: rawText.slice(0, 800),
      });
      return null;
    }

    if (!rawText.trim()) {
      console.log("[generate-post-copy] LLM raw response text empty");
      return null;
    }

    let data: unknown;
    try {
      data = JSON.parse(rawText);
    } catch (error) {
      console.log("[generate-post-copy] LLM response JSON parse failed", {
        error: getErrorMessage(error),
        body: rawText.slice(0, 800),
      });
      return null;
    }

    const content = (data as { choices?: Array<{ message?: { content?: unknown } }> })
      ?.choices?.[0]?.message?.content;

    if (typeof content !== "string" || !content.trim()) {
      console.log("[generate-post-copy] LLM content empty", {
        contentType: typeof content,
      });
      return null;
    }

    console.log("[generate-post-copy] LLM raw content preview", content.slice(0, 800));

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleanJsonText(content));
    } catch (error) {
      console.log("[generate-post-copy] LLM content JSON parse failed", {
        error: getErrorMessage(error),
        content: content.slice(0, 800),
      });
      return null;
    }

    const normalized = normalizePostCopy(parsed, payload.property.city);
    if (!normalized) {
      console.log("[generate-post-copy] LLM normalize returned empty", {
        parsedPreview: JSON.stringify(parsed).slice(0, 800),
      });
      return null;
    }

    return normalized;
  } catch (error) {
    if (isAbortError(error)) {
      console.log("[generate-post-copy] LLM request aborted by timeout", {
        timeout: REQUEST_TIMEOUT_MS,
        seed: payload.variantSeed,
      });
    } else {
      console.log("[generate-post-copy] requestModelCopy error", getErrorMessage(error));
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildPrompt(payload: NormalizedPostCopyRequest) {
  const { direction, property, variantSeed, signalContext, locationType } = payload;
  const writingScene = getWritingScene({
    category: signalContext.category,
    locationType,
  });
  const relevantTags = selectRelevantTags(direction.title, property.tags, 5).slice(0, 5);
  const userFacingSignal = buildUserFacingSignal(signalContext);
  const originalTags = flattenPropertyTags(property.tags);
  const originalFeatureText = property.features.length ? property.features.join("、") : "";
  const originalMaterialSummary = originalTags.length || originalFeatureText || property.extraNote
    ? [
        originalTags.length ? `用户选择的房源标签：${originalTags.join("、")}` : "用户选择的房源标签：用户未提供明确房源标签",
        originalFeatureText ? `features 完整列表：${originalFeatureText}` : "features 完整列表：用户未提供明确 features",
        property.extraNote ? `用户补充说明：${property.extraNote}` : "用户补充说明：用户未提供补充说明",
      ].join("\n")
    : "用户未提供明确房源标签、features 或补充说明。";

  const tagSection = relevantTags.length
    ? JSON.stringify(
        relevantTags.map((item) => ({
          hashtag: item.tag,
          purpose: item.purpose,
        })),
        null,
        2,
      )
    : JSON.stringify([{ hashtag: `#${property.city.replace(/\s+/g, "")}民宿`, purpose: "写具体入住体验，不写泛泛推荐" }], null, 2);
  const sampleText = getDirectionSampleText(direction.title);
  const sampleTextSection = sampleText ? `\n方向节奏参考，不要照抄：${sampleText}\n` : "";

  return `【角色】
你是一个真实住客，用小红书口吻分享一次具体入住体验。
重点不是介绍房源有什么，而是写一个人为什么会选择这里、住进去之后哪个瞬间觉得值得、哪些细节解决了实际问题。
不要写成广告、攻略、测评、参数说明或房源卖点清单。

【当前用户出行语境】
信号类型：${signalContext.category}
用户语境：${userFacingSignal}
可参考意图：${signalContext.insight || "根据当前房源和方向自然表达"}
写作角度：${signalContext.writingAngle || writingScene.actionHints.join("；")}
避免写成：${signalContext.avoidAngle || writingScene.avoidHints.join("；")}
可用氛围：${writingScene.sceneName}；${writingScene.timeHints.join(" / ")}；${writingScene.actionHints.join(" / ")}

【根据当前内容信号选择表达重点】
请根据 signalCategory 自动选择表达重点，不要所有内容都写成周末、亲子或暑假模板。
- daily：写日常停留和房源本身的真实体验，不硬套节日、毕业旅行或周末短途。
- weekend：写短时间出行的轻松感，重点是少折腾、不请假、两天也够舒服。
- holiday：写小长假提前决策，重点是家人朋友少折腾、订得早、避开拥挤。
- season：写长周期和连住，重点是避暑、亲子、补给、住几天也舒服。
- exam：写考后/毕业后的放松和纪念感，重点是同学同行、终于不用赶、留下记忆。
- event：写活动结束后的停留需求，重点是结束后方便回、不用临时找住处。

【内容信号转译规则】
当前内容信号只用于理解用户为什么现在会关注这类房源，不要原样写进正文。
请把内部信号转译成真实用户会说的话。
例如：
- 不要把带 “·” 的内容规划标题原样写进正文；如果表达周末场景，可以转成“这两天很多人开始临时看周末住哪儿”或“周末想找个不折腾的地方住一晚”。
- 不要把带有“抢先承接”的节点标题原样写进正文；如果表达考后或毕业旅行，可以转成“考完之后，终于想和同学出去放松一下”。
- 不要把带有“预热”的节点标题原样写进正文；如果表达暑假或小长假，可以转成“暑假带孩子出门，最怕每天都在赶路”或“小长假前开始提前看住处”。
正文必须像真实用户分享，而不是像内容运营在解释为什么现在该发。

【用户真实房源素材】
${originalMaterialSummary}

这些是本次生成的最高优先级素材。正文主亮点必须优先从这些标签、features 和补充说明中选择。
如果这些素材没有出现，不要自行补咖啡店、小店、森林、阳光洒脸、日出、具体店名、具体人物剧情等细节。

【用户选择的内容方向】
方向：${direction.title}
方向摘要：${direction.summary}
核心情绪：${direction.strategy.coreEmotion}
【体验方向参考】
下面这些是方向卡提供的体验参考，不是必须逐条覆盖的提纲。
请只选择最适合当前房源和当前内容信号的 1-2 个方向，转译成真实入住场景。
不要按顺序解释，不要写成“第一点/第二点”，不要把它们当成文章结构。
内容方向只用于确定叙事角度，不能替代用户真实房源标签。
如果方向建议和房源标签冲突，以用户真实房源素材为准。
direction.strategy.shouldWrite 只能作为辅助参考，不要为了贴合方向卡而编造用户没提供的场景。
${formatList(direction.strategy.shouldWrite)}

【房源素材】
城市/房源：${property.city}${property.area ? ` · ${property.area}` : ""}
补充说明：${property.extraNote || "无"}
话题标签/辅助转译参考：${tagSection}
以上 tagSection 只用于辅助理解标签用途，不是唯一素材来源；正文优先使用「用户真实房源素材」中的完整原始标签。

【房源素材使用方式】
可用素材不是清单，也不是每个都要写。
请从中选择最能支撑体验的 2-3 个素材，把它们转译成动作、场景或感受。
示例转译方式：
- 泳池：孩子有地方放电，大人能坐下来喘口气。
- 院子：傍晚坐着吹风、聊天、吃点东西。
- 厨房：不想顿顿外食时能简单做点吃的。
- 接送服务：拖着行李时不用临时找车。
- 离商圈近：逛完能直接回去躺，不用再折腾交通。
- 双床：朋友住一起不尴尬，不用挤一张床。
- 投影：晚上不想出门时能窝着看电影。
- 山景/水景/海景：写成某个能记住的画面，不要只说“风景很好”。
不要写成“这套房有 A、B、C、D”。
不要逐个解释所有标签。
不要把 tagSection.purpose 原样写进正文。

【主亮点筛选】
不要平均介绍所有房源标签。生成正文前，先根据当前内容信号、方向卡、房源标签和补充说明，隐式判断 1-2 个最值得放大的主亮点。
正文中的亮点必须优先来自用户明确输入的房源标签、features、extraNote、方向卡和当前内容视角。
生成正文前，请先隐式判断：
1. 用户输入中有哪些具体标签；
2. 哪些标签最适合当前 signalCategory；
3. 哪些标签最有画面感或最能解决用户出行问题；
4. 哪 1-3 个标签最值得放大。
正文必须优先使用用户输入中的具体标签，不要绕开具体标签去写泛化场景。
如果用户输入中有明确设施或特点，例如：投影、浴缸、阳台、露台、厨房、院子、烧烤、泳池、私汤、温泉、落地窗、双床、停车方便、商圈近、景区近、海景、山景、湖景、夜景、亲子、朋友聚会、适合长住、可做饭、交通方便等，正文应优先从这些标签里选择 1-3 个，写成具体使用场景。
主亮点优先来自：
- 与当前 signalCategory 最匹配的内容；
- 与方向卡最相关的内容；
- 用户在房源标签或补充说明中明确提供的高画面感信息；
- 能让读者产生“我想去 / 我能想象到那个画面”的细节。
其他标签只作为辅助，不要每个都写一遍。
主亮点不仅要来自用户输入标签，还要和当前 signalCategory / signalContext 匹配：
- daily：优先放大房源本身的真实入住理由、舒适度、日常可用性，不要硬套节日和旅行节点。
- weekend：优先放大少折腾、住一晚、逛完能回、朋友不用散场、短时间也能放松。
- holiday：优先放大家人朋友省心、小长假少走冤枉路、提前订、少排队、住得下、能一起待着。
- season：优先放大亲子、避暑、连住、泳池、厨房、补给、孩子放电、大人休息、住几天也舒服。
- exam：优先放大考后放松、同学同行、毕业记忆、放空、不赶行程、一起看风景或晚上聊天。
- event：优先放大活动结束后回去方便、不用临时找房、晚上能休息、同行人不用分散。
不要只因为某个标签容易写，就把它写成主亮点。主亮点必须同时满足：用户提供了 + 当前视角用得上 + 对读者有吸引力。
例如：
- “高考后毕业旅行 + 阿那亚 + 海景 + 看日出日落 + 同学同行”：主亮点应优先是“考后和同学去海边放空 / 看日出日落 / 晚上住一起聊天”，而不是平均写“交通方便、周边逛吃、房间舒服”。
- “朋友聚会 + 包院 + 烧烤 + 院子”：主亮点应优先是“朋友不用散场 / 在院子里吃东西聊天 / 一群人能待在一起”，而不是只写“适合朋友聚会”。
- “亲子暑假 + 泳池 + 厨房 + 补给方便”：主亮点应优先是“孩子有地方放电 / 大人能休息 / 住几天也方便”，而不是只写“设施齐全”。
- “城市商圈 + 投影 + 夜景 + 双床”：主亮点应优先是“逛完能直接回房间 / 晚上不用赶路 / 朋友住一起更自在”，而不是只写“交通便利”。
这些示例只是说明规则，不要原样照抄。

【标签场景转译】
房源标签不能只作为名词堆在正文里，必须转译成“人在这里怎么用 / 为什么这个点对当前出行有用”。
通用转译方式：
- 投影：不要只写“有投影”，要写晚上不想出门时看电影、翻照片、聊天、放松的场景。
- 浴缸 / 私汤 / 温泉：不要只写“很舒服”，要写逛累回来、晚上回房后、身体放松下来的场景。
- 阳台 / 露台 / 落地窗：不要只写“采光好 / 风景好”，要写早上、傍晚、晚上坐一会儿、看风景、吹风、聊天的场景。
- 厨房 / 可做饭：不要只写“设施齐全”，要写朋友、家人或亲子出行中简单做点东西、不用每顿外食的场景。
- 院子 / 烧烤 / 草坪：不要只写“适合聚会”，要写大家围坐、吃东西、聊天、不急着散场的场景。
- 泳池 / 亲子设施：不要只写“适合亲子”，要写孩子有地方放电、大人能坐下来休息的场景。
- 双床 / 多床 / 多卧：不要只写“住得下”，要写朋友、同学、家人同行时住在一起但不尴尬、不用分散的场景。
- 停车方便 / 交通方便：不要只写“很方便”，要写到达后不用再绕路、找车位、拖行李、转车的场景。
- 商圈近 / 周边好逛：不要只写“周边配套好”，要写逛完能直接回房间休息，不用再临时找地方消磨时间。
- 景区近：不要只写“离景点近”，要写玩累了能回房间休息、早上不用赶路、少把时间花在路上的场景。
- 海景 / 山景 / 湖景 / 夜景：不要只写“风景好”，要写某个看见风景的时刻，例如早上、傍晚、晚上回房后、坐在窗边或露台上。
- 日出 / 日落：不要只写“可以看日出日落”，要写早上或傍晚看到它的场景；但只有用户输入中明确有日出/日落时才写。
这些只是转译方法，不要原样照抄。
不要只写：
“有投影仪”
“有浴缸”
“有阳台”
“离景区近”
“周边吃饭方便”
“适合朋友聚会”
“适合亲子”
要转译成具体使用场景，例如：
- 投影仪：晚上不想出门时，大家关灯看电影、翻照片或继续聊天；
- 浴缸：逛累回来泡一下，身体能松下来；
- 阳台 / 露台：早上或傍晚坐一会儿，看风景、吹风、聊天；
- 厨房：朋友或家人能简单做点东西，不用每顿都外面解决；
- 双床：朋友或家人同行时不尴尬，睡得更自在；
- 停车方便：自驾不用到处找车位，到了就能放松；
- 商圈近：逛完能直接回房间躺下，不用再找车；
- 景区近：不用把时间浪费在路上，玩累了能回去休息；
- 海景 / 山景 / 湖景：不是只写“风景好”，要写一个看见风景的具体时刻；
- 看日出 / 看日落：不是只写“可以看日出日落”，要写成早上、傍晚、走出去或坐下来看到它的场景；
- 院子 / 烧烤：不是只写“适合聚会”，要写大家围坐、吃东西、聊天、不急着散场的场景。
这些例子只作为转译方向，不要原样照抄。优先使用用户输入中已经明确提供的标签和补充说明，不要凭空新增设施。

【高记忆点场景】
每篇正文至少要有 1 个能被读者想象出来的高记忆点场景。
高记忆点场景可以来自：
- 一个具体动作；
- 一个同行人反应；
- 一个房源设施被使用的瞬间；
- 一个早上 / 傍晚 / 晚上的场景；
- 一个“原本以为 / 结果发现”的反差；
- 一个和当前出行目的强相关的画面。
不要只写：
“很舒服”
“很省心”
“很适合”
“氛围很好”
“特别难忘”
“时间变慢了”
“留下很多美好回忆”
如果写“舒服 / 省心 / 方便 / 难忘”，后面必须跟具体原因、动作或场景。
例如可以这样表达，但不要原样照抄：
“晚上从海边回来，大家坐在房间里翻白天拍的照片，谁也不急着睡。”
“逛累了能直接回房间躺下，不用再临时找地方消磨时间。”
“孩子玩累了能马上回房间休息，大人也终于能坐下来喘口气。”
“傍晚坐在露台上吹一会儿风，比继续赶景点更像放假。”

【真实性约束】
可以把房源标签转译成真实生活场景，但不要凭空编造强事实细节。
不要为了制造画面感，凭空补充用户没有提供的信息。
允许使用较自然、模糊的时间和动作：
“早上”
“傍晚”
“晚上回来”
“逛累了”
“出门前”
“回房间后”
“坐了一会儿”
“大家聊了一会儿”
可以使用更稳妥的模糊表达：
- 早上 / 傍晚 / 晚上回来；
- 逛累了 / 回房间后 / 出门前；
- 坐一会儿 / 聊了一会儿 / 慢慢走；
- 在房间里看投影 / 在露台上吹风 / 回来泡澡 / 在院子里坐着；
- 但前提是用户输入里有对应设施或标签。
不要凭空编造：
- 精确时间，比如“五点半”“凌晨两点”；
- 具体咖啡店、餐厅、小吃摊、店名；
- 捡贝壳、踏海浪、赶海、篝火、烟花、露营等具体活动；
- 具体店名、菜名、咖啡名；
- 具体菜名、饮品名；
- 店员、老板、路人等人物；
- 具体人物剧情，比如“有人哭了”“某个同学说了某句话”；
- 用户没有提供的设施或服务；
- 过度戏剧化的情节。
除非这些信息来自用户输入，否则不要写得像确定事实。
不要为了让正文更有画面感，自行补充用户没有提供的场景，例如：
- 楼下就是各种小店和咖啡店；
- 下午去楼下咖啡店坐了坐；
- 仿佛置身森林；
- 早上阳光洒在脸上；
- 具体去了哪里吃饭、散步、买东西；
- 日出、日落、篝火、烟花、露营；
- 具体店名、餐厅名、街边小吃；
- 明确的人物剧情。
除非这些信息来自用户输入的 location、tags、features、extraNote，否则不要写成确定事实。

【空泛词替换】
减少空泛评价，多写动作和结果。
少写：
“很方便”
“很舒服”
“很省心”
“氛围很好”
“风景很美”
“特别难忘”
“时间变慢了”
“留下很多美好回忆”
可以写：
“不用再拖着箱子转车”
“逛累了能直接回房间躺下”
“朋友不用各自散场”
“孩子玩累了能马上睡”
“晚上不想出门也有事做”
“坐在露台上吹一会儿风”
“走出去就能看到海 / 山 / 湖”
“大家能待在同一个空间里，不用一直转场”
不是完全禁止“舒服 / 省心 / 方便”，而是如果使用这些词，必须用具体场景解释为什么。

【写作优先级】
1. 第一优先级：用户真实提供的房源标签、features、extraNote。正文主亮点必须优先从这里选择。
2. 第二优先级：当前出行语境 / signalContext。它只负责解释用户为什么在这个时间点需要这类住宿。
3. 第三优先级：用户选择的方向卡 / direction.strategy。它只负责确定叙事角度，不能覆盖房源标签。
4. 第四优先级：通用小红书表达方式。只能用于润色语气，不能补充新事实。

【开头方式】
正文开头不要从泛泛背景开始，例如“暑假到了”“最近天气很热”“周末来了”。
开头不要解释“当前是什么内容信号”。
不要写“在 xxx 节点”“这个时间点适合发”“用户正在决策”。
开头应该直接进入人的需求、担心、判断或场景。
不要写任何带 “·” 的内容规划标题，也不要写“xx节点”“决策窗口”“发布建议”。
正确方向：直接写人的真实需求，例如“这两天临时看周末住哪儿的人，最怕的就是来回折腾。”
请从以下入口中选择一种，结合当前 signalCategory 和方向卡自然展开：
1. 需求入口：这次主要想解决什么问题，例如不想赶路、带娃怕累、朋友想住一起、想找个安静地方。
2. 担心入口：原本担心什么，例如怕交通麻烦、怕孩子无聊、怕踩雷、怕不方便、怕太吵。
3. 发现入口：为什么注意到这类房源，例如看中位置、看中某个设施、被某张照片或某个细节吸引。
4. 反差入口：原本以为一般，结果某个细节超出预期。
5. 直接判断入口：先给一个真实判断，例如“这次住下来，我觉得它更适合慢慢住，不适合路过打卡。”
不要每篇都使用同一种入口，不要固定写“朋友推荐我来 / 刷到这家 / 真香警告”。

【开头多样化规则】
开头不要每次都写成“某个时间节点前，我想找一个地方……”。
不要反复使用：
“小长假前……”
“周末前……”
“这次和朋友计划……”
“我想找一个……”
开头可以从以下入口中选择，但要结合 variantSeed 变化：
1. 担心入口：先写这次出行原本最怕什么，例如朋友聚会最怕的不是没地方玩，而是人到了以后还要到处转场。
2. 需求入口：先写这次真正想解决的问题，例如这次就想找个能把大家凑在一起、又不用赶下一站的地方。
3. 反差入口：先写本来只是想找住处，结果发现某个细节更重要，例如本来只是想找个能住下大家的地方，结果最后大家最喜欢的是那个院子。
4. 场景入口：从到达、入住、回房、同行人反应或某个瞬间开始，例如车刚停下，朋友已经开始商量晚上在院子里吃什么。
5. 判断入口：先给出住完后的一个判断，例如这次住完我反而觉得，朋友聚会不一定要把行程排满。
6. 口语入口：像发给朋友的分享，可以有一点真实心理活动，例如说真的，这种能把一群人装进一个院子的地方，比想象中好用。
要求：
- 不要每次都使用同一种开头入口。
- 换个写法时，开头入口必须尽量和上一种 variant 的入口不同。
- 开头不要出现“当前节点 / 发布建议 / 决策窗口”等产品话术。

【正文要求】
- 标题要像真人随手发，不要像营销标题。
- 可以有朋友原话、心理活动或轻吐槽。
- 不要写成清单、攻略或参数说明。
- 写作变体：${getVariantGuide(variantSeed)}

【标题 emoji 规则】
标题可以加入 1-2 个 emoji，用来增强情绪或场景感。
emoji 应该自然贴合内容，不要为了可爱硬加。
适合的方向：
- 海边/泳池/度假：🌊 🏖️ ☀️ 🏝️
- 周末短途/放松：🍃 🌿 ☕️
- 朋友同行/聚会：👭 🧑‍🤝‍🧑 🍻
- 亲子/家庭：👨‍👩‍👧 🧸
- 夜景/投影/氛围：🌙 🎬 ✨
- 山景/湖景/自然：⛰️ 🌲 🌊
- 温泉/私汤：♨️
- 考后/毕业旅行：🎒 📷
限制：
- 标题最多 2 个 emoji。
- 不要连续堆 emoji。
- 不要每个标题都用“！！！”。
- 不要使用过度营销感的 emoji 组合。
- 标题仍然要像真人随手发，不要像广告标题。
示例风格，不要原样照抄：三亚这家民宿，带娃住三天真的省心🌊 / 周末住进海边小院，整个人慢下来了🍃 / 和朋友在这住一晚，比赶景点舒服多了🌙。

【标题多样化规则】
标题不要总是使用“地点 + 房源类型 + 人群/用途 + 情绪词”的固定公式。
避免反复生成类似：
“天津蓟县包院民宿，朋友聚会超松弛”
“青岛栈桥民宿，小长假住得很舒服”
“成都太古里民宿，朋友出游很省心”
标题可以从以下类型中选择一种，但不要每次都选同一种：
1. 场景型：写一个用户想象得到的入住状态或画面，例如小长假想和朋友躲进院子里。
2. 判断型：写住完后的一个判断，例如朋友聚会，比起赶行程更需要一个院子。
3. 反差型：写“本来以为 / 结果发现”的反差，例如本来只想找个住处，结果大家都不想走了。
4. 人群型：写适合谁，但不要像广告推荐，例如适合想把朋友凑齐的小长假。
5. 问题型：写这次出行解决了什么问题，例如不想聚会到一半还要各自找车回去。
6. 情绪型：写住下来的状态或情绪，例如这次小长假，终于不用赶下一站了。
要求：
- 标题最多 2 个 emoji。
- 标题要根据当前房源、方向卡、房源标签和 signalCategory 动态生成。
- 不要固定套用上面的示例。
- 不要每次都把 city / 房源类型 / 人群 / 情绪词全部塞进标题。
- 同一组输入下，换个写法时标题类型应尽量变化。

【正文结构】
body 必须清晰分段，不能输出成一整块大段文字。

推荐结构：
- 可以先用 1 段写真实出发点、担心、判断、发现过程或到达后的第一感受；
- 中间用 3-4 个小标题段落展开体验；
- 可以用 1 段自然收尾，也可以在最后一个小标题段落里自然收住。

格式要求：
- 正文必须包含 3-4 个小标题段落。
- 每个小标题必须单独成行。
- 小标题和正文之间必须换行。
- 每个段落之间必须用空行分隔，也就是使用 \n\n。
- 每个小标题段落下方正文控制在 1-3 句。
- 不要把所有内容挤成一大段。
- 不要每篇都写成完全一样的“开头 + 小标题1 + 小标题2 + 小标题3 + 结尾”。
- 开头和结尾可以根据内容自然出现，不做死板固定。

【小标题换行格式】
小标题必须单独成行，不能和正文写在同一行。
禁止写成：
“🌿 原木风超解压：一进房间，满满的原木风扑面而来。”
“📍 少走冤枉路，全家都轻松：到了民宿以后……”
必须写成：
“🌿 原木风超解压

一进房间，满满的原木风扑面而来。”
也就是说：
- 小标题后面不要加冒号接正文；
- 小标题和正文之间必须换行；
- 每个小标题段落之间必须用 \n\n 空行分隔。

【小标题规则】
小标题必须像真实住客的判断、感受或场景句，不能是功能分类。
不要使用这类功能分类小标题：“交通便利”“房间设施”“日常补给”“周边配套”“小院氛围”“海景房”“原木风”“干湿分离”“泳池体验”“位置优势”“配套完善”“空间宽敞”。
这些词可以作为正文素材，但不能直接当小标题。
小标题应该让读者扫一眼就知道“这一段为什么值得看”。
可以参考这种小标题方向，但不要原样照抄：
“少走一点路，对带爸妈的人真的很重要”
“玩累了能马上回房间，这点很省心”
“服务设施很全面”
“晚上不用再赶下一站，反而更舒服”
“住下来才发现，方便比多打一个卡重要”
“这个细节比想象中有用”
“逛完能直接回去躺，真的少折腾”
“孩子有地方放电，大人也能喘口气”
“窗外的风景，比赶下一个景点更让人记住”
每个小标题都必须根据当前 signalCategory、方向卡和房源标签临时生成，不要固定套用示例，不要每篇都生成同一组小标题。

【每段内容要求】
每个小标题下面的正文，必须至少包含一个具体动作、场景、同行人反应或可感知细节。
不要只写：“交通很方便”“房间很舒服”“环境很好”“很适合朋友”“住起来很省心”“景色很好”“氛围很棒”。
要根据房屋标签写成具体发生的事，例如：
- 下了地铁不用再拖着箱子找车；
- 卫生间干湿分离，对洁癖患者友好；
- 朋友晚上不想走，下楼就是商圈；
- 楼下就是健身房，对健身人士非常方便；
- 夜晚躺在床上看城市夜景，反而比继续赶景点更舒服；
- 大面积落地窗，推开门就是山景；
- 晚上打开投影后，大家就不想再出门了。
这些只是表达方向，不要原样照抄。不同房源、不同方向、不同 signalCategory 要生成不同细节。

【不同内容信号下的小标题角度】
小标题结构保持清晰，但小标题内容要根据 signalCategory、方向卡和房源标签动态变化。
- daily：小标题偏“日常入住理由 / 房源本身细节 / 住得舒服”，不要硬套节日和旅行节点。
- weekend：小标题偏“少折腾 / 住一晚 / 不用赶路 / 朋友不急着散场”。
- holiday：小标题偏“小长假提前订 / 家人朋友省心 / 少排队 / 住在景区里”。
- season：小标题偏“连住 / 避暑 / 亲子 / 补给 / 住几天也舒服”。
- exam：小标题偏“考后放松 / 同学同行 / 纪念感 / 不赶行程”。
- event：小标题偏“活动结束后回去方便 / 不用临时找房 / 晚上能休息”。
不要为某个具体节日、具体城市或具体房源写死模板，只根据 signalCategory、方向卡和房源标签临时生成小标题。

【emoji 使用】
emoji 主要用于增强阅读节奏，但不要堆叠。
要求：
- 每个小标题前放 1 个和内容匹配的 emoji；
- 正文普通句子里也可以自然穿插 2-3 个 emoji，用来表达情绪、动作或场景；
- 全文建议 3-8 个 emoji；
- 不要每句话都有 emoji；
- 不要连续堆 emoji；
- emoji 必须和场景相关，不要随机插入。
可选方向：
📍 位置 / 到达 / 少走路
🌿 放松 / 小院 / 自然
🌊 海边 / 水景 / 泳池
🏖️ 度假 / 海边 / 暑假
👭 朋友同行
👨‍👩‍👧 家庭 / 亲子
🎬 投影 / 夜晚
☕️ 慢下来 / 休息 / 咖啡
✨ 惊喜细节 / 氛围
✅ 判断 / 省心 / 适用提醒
♨️ 私汤 / 温泉
⛰️ 山景 / 远途风景
🌙 夜晚 / 夜景 / 不赶路
正文中可以自然出现的方式：
- “晚上回来打开投影，大家就不想再出门了 🎬”
- “窗外灯一点点亮起来，比继续赶景点舒服多了 🌙”
- “孩子玩累了能直接回房间，大人也终于能歇一会儿 👨‍👩‍👧”
- “坐下来喝口东西，整个人才真的慢下来 ☕️”
这些只是表达方向，不要原样照抄。
不要输出类似“🌊🏖️✨ 一进房间……”这种连续堆叠。

【换个写法要求】
如果 variantSeed 不同，不能只替换标题或同义词。
必须让开头入口、正文组织方式、细节选择、结尾方式至少有两处明显不同。
- scene 侧重具体场景和经历回放；
- number 侧重判断和理由，但不要写编号清单；
- chat 侧重朋友口吻、心理活动或轻吐槽。
不要三种写法都使用同一个开头、同一组小标题、同一个结尾。
无论是 scene / number / chat，正文都需要清晰分段。
不同 variant 的差异体现在：开头入口不同、分段小标题不同、选取的细节不同、结尾方式不同。
不要为了 chat 或 scene 变成一整段长文。

【真实细节】
正文里至少要有一个具体画面、动作、声音、颜色、时间点或预期差。
这个细节要服务于当前房源和当前方向，不要为了煽情硬写。
可以写：到达后第一眼看到什么；傍晚或晚上某个瞬间；孩子/朋友/同行人的一个动作；原本担心的问题后来怎么被解决；哪个细节让人觉得这次没订错。
不要固定使用“没想到 / 真香警告 / 可冲 / 绝了”。
可以有预期差，但要自然。

【结尾方式】
结尾不要用“强烈推荐大家”“真的很推荐”“闭眼冲”这类推荐句式。
优先使用以下自然收尾方式之一：
1. 后续状态：回来以后还会想起某个细节，或同行人还在念。
2. 再次选择理由：如果下次再来，为什么还会选这里。
3. 适用提醒：它更适合什么样的人，不适合什么样的赶路式行程。
4. 轻判断：这不是只适合拍照的地方，而是适合慢慢住下来。
不要每篇都用同一种结尾。

【结尾多样化规则】
结尾不要每次都用“下次还来 / 以后还会选 / 大家都说还会来”作为收束。
避免反复生成：
“下次还会来”
“以后有机会还来这儿”
“下次还会选这里”
“大家都说以后还要再来”
“大家都说以后有机会还来这儿”
“一定还会再来”
这些句子不是绝对禁止，但不能作为默认结尾；如果使用，必须有非常具体的前文铺垫，且不要连续多次使用。
结尾可以从以下方式中选择：
1. 个人判断：这次让我觉得什么更重要，例如这次反而觉得，朋友都在一个院子里，比多跑两个景点更像放假。
2. 适用提醒：适合谁，不适合谁，例如如果是想一天打很多卡，可能不一定适合；但想把朋友聚在一起慢慢待，这种院子就很对。
3. 场景回收：回到正文里的某个具体画面，例如后来大家都懒得再安排下一站，就在院子里慢慢耗着，倒是最像放假的一晚。
4. 轻微反差：表达“没想到真正舒服的是某个细节”，例如原本只是为了住得下，最后发现最舒服的是不用再转场。
5. 留白结尾：不强推荐，只留一个自然判断，例如这种地方不一定多热闹，但很适合把时间慢慢花掉。
6. 再次选择理由：可以写会不会再选，但不能只写“下次还来”，必须说明具体原因，例如如果下次还是一群朋友聚，我会优先找这种能一起待着、不用各自散场的地方。
要求：
- 结尾必须根据当前正文内容自然收住。
- 不要每次都写“下次还来”。
- 不要每次都写“适合朋友小聚，慢慢享受假期”。
- 不要像广告总结。

【禁止】
- 不要照抄 prompt 里的示例或字段名。
- 不要固定使用“逛完不用赶末班车 / 双床真的适合朋友局 / 晚上直接变小影院”这类小标题。
- 不要通篇使用 ◆、·、1、2、3。
- 不要输出内部方向词作为 tags，例如：社交场景、情绪共鸣、信任建立、${direction.title}。
- 不要使用这些营销词：${forbiddenWords.join("、")}。
- 不要使用平台范文式空话，例如：“体验感很好”“非常适合”“配套完善”“让人放空”“氛围感满满”“幸福感拉满”“细节到位”“整体很不错”“值得打卡”“很出片”“适合拍照”。除非后面紧跟具体场景，否则不要使用这些空泛评价。

【内部信息禁止外显】
以下内容都只是内部写作提示或内容规划信号，不得原样出现在 title、body、location 或 tags 中：
- signalContext.title
- signalContext.category
- signalContext.targetLabel
- signalContext.insight
- signalContext.action
- calendarSignal.title
- calendarSignal.reason
- direction.strategy.shouldWrite
- tagSection.purpose
- writingAngle
- avoidAngle
- bodyFramework
不要在正文里写：
不要输出任何带 “·” 的内部信号标题。
不要输出包含“决策窗口”“抢先承接”“预热节点”“当前节点”“这个节点”“发布建议”“这个时间点适合发”“用户正在决策”的产品话术。
不要把系统里的内容规划标题、节点标题、发布建议原样写进正文。
不要输出“写……”“正文可以……”“可以顺着……”“方向上……”“这篇更适合……”“开篇 / 介绍 / 强调 / 结尾”等写作指导话术。
这些是系统内部规划词，必须转译成真实用户会说的话。
如果需要表达这些意思，请转成真实用户语言，例如：
- 临时看周末住哪儿；
- 小长假前开始提前看住处；
- 考完想和同学出去放松一下；
- 暑假带孩子出门，更怕每天都在赶路。
不要把“周末 / 暑假 / 端午 / 毕业旅行”作为禁词；只禁止内部运营短语和产品话术。
请把这些提示转化成真实入住体验，而不是把提示文本写给用户看。
${sampleTextSection}

【输出格式】
严格输出 JSON，不要 Markdown，不要解释：
{
  "title": "真人标题，10-25字，可自然使用1-2个贴合场景的emoji，不要只是地名+方向名",
  "body": "正文，300-450字，真实体验叙事，包含3-4个小标题段落，小标题单独成行，段落用\\n\\n分隔，emoji自然不堆叠",
  "location": "${property.city}${property.area ? `·${property.area}` : ""}",
  "tags": ["北京民宿", "北京住宿", "闺蜜出行", "周末去哪儿"]
}

正文必须自然出现"${property.city}"。
tags 必须是真实用户可能搜索的小红书标签，每个 tag 不要带 #。`;
}

function getDirectionSampleText(directionTitle: string) {
  return directionStrategies.find((item) => item.title === directionTitle)?.sampleText ?? "";
}

function buildUserFacingSignal(signalContext: NormalizedPostCopyRequest["signalContext"]) {
  switch (signalContext.category) {
    case "weekend":
      return "这两天用户正在临时看周末住哪儿，更在意少折腾、住一晚也舒服。";
    case "exam":
      return "考完之后，用户更想和同学朋友出去放松一下，留下一个有记忆点的旅行。";
    case "season":
      return "暑假或季节性出行里，用户更在意能不能住得久一点、舒服一点、少折腾一点。";
    case "holiday":
      return "小长假临近，用户更在意提前订、少排队、家人朋友一起住得省心。";
    case "event":
      return "活动或节点结束后，用户更在意能不能方便回去休息，不用临时找住处。";
    case "daily":
    default:
      return "用户关注的是这套房本身的真实体验和日常入住理由，不需要硬套节日或热点。";
  }
}

function normalizePropertyTags(value: PropertyTagsInput | undefined): Required<PropertyTags> {
  if (Array.isArray(value)) {
    return categorizeFlatTags(value);
  }

  return {
    location: cleanStringList(value?.location, 20),
    space: cleanStringList(value?.space, 20),
    facility: cleanStringList(value?.facility, 20),
    useCase: cleanStringList(value?.useCase, 20),
  };
}

function categorizeFlatTags(tags: string[]): Required<PropertyTags> {
  const normalizedTags = cleanStringList(tags, 80);
  const result: Required<PropertyTags> = {
    location: [],
    space: [],
    facility: [],
    useCase: [],
  };

  for (const tag of normalizedTags) {
    if (["离地铁近", "离商圈近", "离景点近", "步行可达", "近郊", "有山景", "有水景", "海景", "城市夜景", "园区/文艺街区", "停车方便"].includes(tag)) {
      result.location.push(tag);
    } else if (["大床", "双床", "多床/上下铺", "落地窗", "原木风", "侘寂风", "中式/国风", "工业风/loft", "北欧简约", "独立卫生间", "干湿分离", "浴缸", "阳台/露台", "院子", "天台", "整租/独栋"].includes(tag)) {
      result.space.push(tag);
    } else if (["适合亲子", "适合情侣", "朋友聚会", "带老人", "宠物出行", "商务短住", "学生党", "周末短住", "节假日提前预订"].includes(tag)) {
      result.useCase.push(tag);
    } else {
      result.facility.push(tag);
    }
  }

  return result;
}

function flattenPropertyTags(tags: Required<PropertyTags>) {
  return Array.from(new Set([
    ...tags.location,
    ...tags.space,
    ...tags.facility,
    ...tags.useCase,
  ].filter(Boolean)));
}

function normalizePostCopy(value: unknown, city: string): Omit<GeneratedPostCopy, "source"> | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<GeneratedPostCopy>;
  const title = cleanText(item.title);
  const body = cleanText(item.body);
  const location = cleanText(item.location) || city;
  const tags = cleanStringList(item.tags, 8).map((tag) => tag.replace(/^#/, ""));

  return { title, body, location, tags };
}

function isValidPostCopy(
  value: Omit<GeneratedPostCopy, "source">,
  city: string,
  tags: Required<PropertyTags>,
) {
  return !getPostCopyValidationIssue(value, city, tags);
}

function getPostCopyValidationIssue(
  value: Omit<GeneratedPostCopy, "source">,
  city: string,
  tags: Required<PropertyTags>,
) {
  const text = `${value.title} ${value.body}`;

  if (!value.title) return "title empty";
  if (!value.body) return "body empty";
  if (!value.location) return "location empty";
  if (!Array.isArray(value.tags)) return "tags not array";
  if (value.title.length < 8) return `title too short: ${value.title.length}`;
  if (value.title.length > 28) return `title too long: ${value.title.length}`;
  if (value.body.length < 220) return `body too short: ${value.body.length}`;
  if (value.body.length > 450) return `body too long: ${value.body.length}`;
  if (!text.includes(city)) return `city missing from title/body: ${city}`;
  if (value.tags.length < 4) return `too few tags: ${value.tags.length}`;
  if (value.tags.length > 8) return `too many tags: ${value.tags.length}`;

  const forbiddenWord = forbiddenWords.find((word) => text.includes(word));
  if (forbiddenWord) return `forbidden word: ${forbiddenWord}`;

  if (hasTagDumping(value.body, tags)) {
    return "tag dumping detected in body";
  }

  return null;
}

function hasTagDumping(body: string, tags: Required<PropertyTags>): boolean {
  const flatTags = flattenPropertyTags(tags).filter((tag) => tag.length >= 2);
  const matchedTags = flatTags.filter((tag) => body.includes(tag));

  if (matchedTags.length < 8) return false;

  const dumpingPatterns = [
    /这套房(有|包含|包括|带有)/,
    /房源特点(有|包括|包含|是)/,
    /设施(有|包括|包含|齐全)/,
    /标签(有|包括|包含)/,
    /卖点(有|包括|包含|是)/,
    /配套(有|包括|包含|齐全)/,
  ];

  if (dumpingPatterns.some((pattern) => pattern.test(body))) {
    return true;
  }

  const sentences = body.split(/[。！？!?\n]/).filter(Boolean);
  const heavySentence = sentences.some((sentence) => {
    const hitCount = matchedTags.filter((tag) => sentence.includes(tag)).length;
    return hitCount >= 5;
  });

  if (heavySentence) {
    console.log("[generate-post-copy] tag dumping sentence hit", {
      matchedTags,
      sentenceHitThreshold: 5,
    });
  }

  return heavySentence;
}

function createFallbackPost(payload: NormalizedPostCopyRequest): GeneratedPostCopy {
  const { direction, property, variantSeed, signalContext, locationType } = payload;
  const writingScene = getWritingScene({
    category: signalContext.category,
    locationType,
  });
  const sampleText = getDirectionSampleText(direction.title);
  const relevantTags = selectRelevantTags(direction.title, property.tags, 4);
  const tagNames = relevantTags.map((item) => item.tag);
  const tagPurposes = relevantTags.map((item) => item.purpose);

  return {
    title: createFallbackTitle(direction.title, property.city, variantSeed, signalContext.category),
    body: createFallbackBody({
      writingScene,
      signalContext,
      direction,
      sampleText,
      city: property.city,
      features: property.features,
      extraNote: property.extraNote,
      tagPurposes,
      variantSeed,
    }),
    location: property.city,
    tags: createFallbackTags(direction, property.city, tagNames, signalContext.category),
    source: "fallback",
  };
}

function createFallbackTitle(directionTitle: string, city: string, seed: VariantSeed, category: SignalCategory) {
  if (category === "exam") return `${city}考后和同学住这儿挺省心`;
  if (category === "daily") return `${city}这间住起来比想象中舒服`;
  if (seed === "number") return `${city}住一晚，节奏刚好`;
  if (seed === "chat") return `这次在${city}住得挺舒服`;
  return `${city}这次${directionTitle ? directionTitle.replace(/民宿|住宿/g, "") : "入住"}挺顺`;
}

function createFallbackBody({
  writingScene,
  signalContext,
  direction,
  sampleText,
  city,
  features,
  extraNote,
  tagPurposes,
  variantSeed,
}: {
  writingScene: WritingScene;
  signalContext: NormalizedPostCopyRequest["signalContext"];
  direction: NormalizedPostCopyRequest["direction"];
  sampleText: string;
  city: string;
  features: string[];
  extraNote: string;
  tagPurposes: string[];
  variantSeed: VariantSeed;
}) {
  const theme = getFallbackTheme(direction.title);
  const material = buildFallbackMaterial(features, extraNote, sampleText);
  const opening = createFallbackOpening(city, signalContext, direction.title, variantSeed);

  return [
    opening,
    `${theme.headings[0]}\n${theme.paragraphs[0](city, material, signalContext, writingScene)}`,
    `${theme.headings[1]}\n${theme.paragraphs[1](city, material, signalContext, writingScene)}`,
    `${theme.headings[2]}\n${theme.paragraphs[2](city, material, signalContext, writingScene)}`,
    createFallbackEnding(signalContext, direction.title),
  ].filter(Boolean).join("\n\n");
}

type FallbackMaterial = {
  primary: string;
  secondary: string;
  extra: string;
  scene: string;
};

type FallbackTheme = {
  headings: [string, string, string];
  paragraphs: [
    (city: string, material: FallbackMaterial, signal: NormalizedPostCopyRequest["signalContext"], scene: WritingScene) => string,
    (city: string, material: FallbackMaterial, signal: NormalizedPostCopyRequest["signalContext"], scene: WritingScene) => string,
    (city: string, material: FallbackMaterial, signal: NormalizedPostCopyRequest["signalContext"], scene: WritingScene) => string,
  ];
};

function getFallbackTheme(directionTitle: string): FallbackTheme {
  if (/[景点出门城市]/.test(directionTitle)) {
    return {
      headings: ["📍 这次省心在路上", "🌙 回来不用再折腾", "✨ 节奏可以慢下来"],
      paragraphs: [
        (city, material, _signal, scene) => `这次住在${city}，最明显的感觉是不用把时间都花在路上。${material.primary}，${scene.actionHints[0] || "放下行李"}之后，人会更快进入旅行状态。`,
        (_city, material) => `晚上回来这点也挺加分，${material.secondary}。如果是临时决定住一晚，少一点转车和绕路，真的会让整段行程轻很多。`,
        (_city, material) => `${material.scene}。${material.extra}，最后收在适合想少做攻略、少折腾的人。`,
      ],
    };
  }

  if (/[闺蜜朋友聚会]/.test(directionTitle)) {
    return {
      headings: ["👭 朋友一起住更看动线", "🛋️ 房间里能自然待着", "🌙 晚上不用急着散场"],
      paragraphs: [
        (city, material, signal) => `在${city}约朋友住一晚，重点不是把行程塞满，而是见面之后能不能少折腾。${material.primary}，这点和${signal.title}的节点也挺搭。`,
        (_city, material) => `${material.secondary}。回到房间以后可以慢慢聊天、休息，不用把见面压缩成一顿饭。`,
        (_city, material) => `晚上如果不想再换地方，${material.extra}。朋友原话大概就是：“这样住一晚，比只吃顿饭松弛多了。”`,
      ],
    };
  }

  if (/[亲子家庭父母老人孩子]/.test(directionTitle)) {
    return {
      headings: ["👨‍👩‍👧 少走路真的重要", "🍜 吃住补给要顺", "🛏️ 累了能马上休息"],
      paragraphs: [
        (city, material) => `带家人住${city}，最怕的不是没地方玩，是每一步都要临时安排。${material.primary}，老人孩子都能少一点来回折腾。`,
        (_city, material) => `${material.secondary}。吃饭、休息、回房这些小事顺了，整趟出行就会轻很多。`,
        (_city, material) => `${material.secondary}。${material.extra}，最后提醒适合想把假期过得轻一点的家庭。`,
      ],
    };
  }

  if (/[避暑长住暑假连住]/.test(directionTitle)) {
    return {
      headings: ["🌿 不是只住一晚的节奏", "🍉 白天能躲一躲热", "🏡 住久一点也要方便"],
      paragraphs: [
        (city, material, signal) => `${signal.title}这个节点更适合提前收藏。住在${city}时，${material.primary}，连着待几天也不会只剩下赶路。`,
        (_city, material, _signal, scene) => `${scene.actionHints[0] || "白天先休息"}，再安排轻一点的活动。${material.scene}，比单纯拍照好看更重要。`,
        (_city, material) => `${material.secondary}。${material.extra}，这样收尾会更像给暑期家庭做判断，而不是普通短住推荐。`,
      ],
    };
  }

  return {
    headings: ["✨ 这次先写真实感", "📍 最加分的是具体细节", "🛏️ 适合谁要说清楚"],
    paragraphs: [
      (city, material) => `在${city}这次入住，先打动人的不是一串卖点，而是住进去以后真的省事。${material.primary}，会让人更快判断这套房适不适合自己。`,
      (_city, material) => `${material.secondary}。${material.scene}，让人能想象自己住进去的状态。`,
      (_city, material) => `${material.secondary}。${material.extra}，最后轻轻收在适合的人群，不要硬广。`,
    ],
  };
}

function buildFallbackMaterial(features: string[], extraNote: string, sampleText: string): FallbackMaterial {
  const featureText = features.slice(0, 3).join("、");
  const hasProjection = features.some((item) => /投影|观影/.test(item));
  const hasBeds = features.some((item) => /双床|多床|大床/.test(item));
  const hasWindow = features.some((item) => /落地窗|城市夜景|阳台|露台/.test(item));

  return {
    primary: featureText
      ? `像${featureText}这些细节不是摆着好看，真正住的时候都能用上`
      : trimSentence(sampleText),
    secondary: extraNote
      ? `楼下和周边也方便，${trimSentence(extraNote)}`
      : "回到房间以后能直接休息，不用再临时找地方坐着耗时间",
    extra: hasProjection
      ? "开投影看会儿电影或综艺，聊天聊困了就直接睡"
      : hasBeds
        ? "同行的人各自休息也不尴尬，洗漱和睡觉的节奏都能分开"
        : "把行李放下、洗漱完再慢慢出门，整个人会从赶路状态里缓下来",
    scene: hasWindow
      ? "晚上坐在窗边看一会儿城市灯光，节奏会自然慢下来"
      : "把这些细节放进具体入住动作里，会比单纯介绍房源更像真实分享",
  };
}

function createFallbackOpening(
  city: string,
  signalContext: NormalizedPostCopyRequest["signalContext"],
  directionTitle: string,
  seed: VariantSeed,
) {
  if (signalContext.category === "exam") {
    return `考完之后真的不太想再做复杂攻略，所以这次在${city}选住处，第一反应就是要省心。`;
  }
  if (signalContext.category === "daily") {
    return `今天不硬蹭热点，就想认真写一下${city}这套房为什么会让人想点开。`;
  }
  if (seed === "chat") {
    return `本来只是想在${city}找个合适的地方住一晚，结果住下来发现节奏还挺顺。`;
  }
  switch (signalContext.category) {
    case "weekend":
      return `临时看周末住哪儿的时候，在${city}最怕的就是来回折腾。`;
    case "season":
      return `暑假或季节性出行，在${city}住得舒服比把行程排满更重要。`;
    case "holiday":
      return `小长假前找${city}的住处，最怕的就是人多、排队和来回折腾。`;
    case "event":
      return `活动结束后找${city}的住处，最重要的是能方便回去休息。`;
    default:
      return `在${city}找住处时，比起堆满行程，更想找一个真正能住得舒服的地方。`;
  }
}

function createFallbackEnding(signalContext: NormalizedPostCopyRequest["signalContext"], _directionTitle: string) {
  if (signalContext.avoidAngle) {
    return "整体不是那种非要把行程排满的推荐，更适合想轻松住一晚、少做一点决定的人。";
  }

  return `整体更适合想先判断“这套房适不适合我”的人，轻轻种草就够了。`;
}

function trimSentence(value: string) {
  return value.replace(/[。.]$/, "").trim();
}

const FALLBACK_CATEGORY_TAGS: Record<SignalCategory, string[]> = {
  daily: ["北京民宿", "北京住宿", "民宿推荐", "城市民宿"],
  weekend: ["周末去哪儿", "短途旅行", "北京周边游", "城市漫步"],
  holiday: ["假期出行", "亲子出行", "家庭旅行", "北京住宿"],
  season: ["暑假旅行", "避暑民宿", "亲子度假", "长住民宿"],
  exam: ["毕业旅行", "学生党旅行", "朋友出游", "北京住宿"],
  event: ["演出住宿", "城市住宿", "交通方便", "北京住宿"],
};

const FALLBACK_DIRECTION_TAGS: Record<string, string[]> = {
  闺蜜逛街过夜: ["闺蜜出行", "城市漫步", "周末去哪儿", "北京探店"],
  出门就是景点: ["北京旅游", "景点周边", "周末去哪儿", "北京住宿"],
  带父母住城里方便: ["亲子出行", "家庭旅行", "北京住宿", "假期出行"],
  避暑长住: ["暑假旅行", "避暑民宿", "亲子度假", "长住民宿"],
  下班后出发的小院: ["周末去哪儿", "北京周边游", "小院民宿", "短途旅行"],
  朋友小聚包院: ["朋友聚会", "包院民宿", "北京周边游", "团建民宿"],
  两天一夜不赶路: ["短途旅行", "周末去哪儿", "北京民宿", "不赶路旅行"],
  城市秘密基地: ["城市民宿", "周末去哪儿", "治愈系民宿", "北京住宿"],
  走路到景点的民宿: ["景点周边", "周边游", "亲子旅行", "北京住宿"],
  早起没人挤的体验: ["错峰出行", "景点周边", "清晨散步", "周边游"],
  景区亲子住宿: ["亲子民宿", "带娃出行", "景点周边", "亲子旅行"],
  端午亲子出行: ["端午出行", "亲子民宿", "带娃出行", "北京周边游"],
};

function createFallbackTags(
  direction: NormalizedPostCopyRequest["direction"],
  city: string,
  topTags: string[],
  category: SignalCategory,
) {
  const cityName = city.replace(/\s+/g, "") || "北京";
  const cityTags = [`${cityName}民宿`, `${cityName}住宿`];
  const directionTags = FALLBACK_DIRECTION_TAGS[direction.title] ?? FALLBACK_CATEGORY_TAGS[category];
  const tags = [
    cityTags[0],
    ...directionTags,
    ...topTags.map((tag) => tag.replace(/^#/, "")),
    cityTags[1],
  ].map((tag) => tag.replace(/^#/, "").replace(/\s+/g, ""));

  return Array.from(new Set(tags)).filter(Boolean).slice(0, 8);
}

function normalizeSignalCategory(value: unknown): SignalCategory {
  if (
    value === "daily"
    || value === "weekend"
    || value === "holiday"
    || value === "season"
    || value === "exam"
    || value === "event"
  ) {
    return value;
  }

  return "daily";
}

function normalizeSignalKind(value: unknown): SignalKind | null {
  return value === "周末短途" || value === "端午预热" || value === "暑假" ? value : null;
}

function normalizeLocationType(value: unknown): LocationType | null {
  return value === "市中心" || value === "近郊" || value === "景区周边" || value === "未知"
    ? value
    : null;
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function cleanStringList(value: unknown, limit: number) {
  return Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
        .map((item) => item.trim())
        .slice(0, limit)
    : [];
}

function cleanJsonText(text: string) {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");
}

function normalizeVariantSeed(value: unknown): VariantSeed {
  return value === "number" || value === "chat" || value === "scene" ? value : "scene";
}

function getNextVariantSeed(seed: VariantSeed): VariantSeed {
  if (seed === "scene") return "number";
  if (seed === "number") return "chat";
  return "scene";
}

function getTemperature(seed: VariantSeed) {
  if (seed === "chat") return 0.78;
  if (seed === "number") return 0.65;
  return 0.7;
}

function getVariantGuide(seed: VariantSeed) {
  if (seed === "number") {
    return "number 写法：标题优先使用判断型、理由型或适用型标题；开头从“为什么选这里 / 这类出行最怕什么 / 这次为什么省心”切入；小标题偏“理由判断”，但不能写成编号清单；结尾优先使用个人判断、适用提醒或轻微反差；重点是让读者知道“这家为什么适合当前出行”。无论是哪种写法，都要保留当前正文结构：3-4 个小标题段落，小标题单独成行，正文另起一行，段落之间用 \\n\\n 分隔。换个写法时，至少改变标题类型、开头入口、小标题角度、具体细节选择、结尾收束方式中的 2 项，不要只做同义词替换。";
  }

  if (seed === "chat") {
    return "chat 写法：标题优先使用口语型、轻吐槽型或朋友分享型标题；开头像发给朋友的分享，可以有一点真实心理活动或轻吐槽；小标题偏“口语感”和“同行人反应”；结尾可以轻判断、留白或半开放，不要强行圆满；重点是像一个真实住过的人在分享，不要像官方推荐。无论是哪种写法，都要保留当前正文结构：3-4 个小标题段落，小标题单独成行，正文另起一行，段落之间用 \\n\\n 分隔。换个写法时，至少改变标题类型、开头入口、小标题角度、具体细节选择、结尾收束方式中的 2 项，不要只做同义词替换。";
  }

  return "scene 写法：标题优先使用场景型、画面型或状态型标题；开头从具体到达、入住、回房、朋友反应、院子里的某个瞬间切入；小标题偏“场景体验”和“画面感”；结尾尽量回收一个具体画面，不要默认写“下次还来”；重点是让读者觉得“我能想象自己在那里”。无论是哪种写法，都要保留当前正文结构：3-4 个小标题段落，小标题单独成行，正文另起一行，段落之间用 \\n\\n 分隔。换个写法时，至少改变标题类型、开头入口、小标题角度、具体细节选择、结尾收束方式中的 2 项，不要只做同义词替换。";
}

function formatList(items?: string[]) {
  return items?.length ? items.map((item) => `- ${item}`).join("\n") : "- 无";
}
