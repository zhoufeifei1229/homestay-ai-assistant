import { NextResponse } from "next/server";
import {
  createFallbackCard,
  type ContentDirectionCard,
} from "../../../lib/content-planning/cardFallback";
import {
  analyzeProperty,
  inferSignalKind,
  selectDirectionStrategies,
  type DestinationType,
  type DirectionStrategy,
  type LocationType,
  type SignalCategory,
  type UseCase,
} from "../../../lib/content-planning/directionStrategies";

type PropertyTags = {
  location?: string[];
  space?: string[];
  facility?: string[];
  useCase?: string[];
};
type PropertyTagsInput = PropertyTags | string[];

type GenerateContentCardsRequest = {
  calendarSignal?: {
    title?: string;
    reason?: string;
    relatedSignals?: string[];
  };
  signalContext?: SignalContextInput;
  property?: {
    city?: string;
    area?: string;
    extraNote?: string;
    tags?: PropertyTagsInput;
    features?: string[];
    locationType?: LocationType;
    useCase?: UseCase;
  };
};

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

type NormalizedCalendarSignal = {
  title: string;
  reason: string;
  relatedSignals: string[];
};

type NormalizedSignalContext = {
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

type NormalizedProperty = {
  city: string;
  area: string;
  extraNote: string;
  tags: Required<PropertyTags>;
  features: string[];
  locationType: LocationType;
  useCase: UseCase;
  destinationType: DestinationType;
  sceneryFeatures: string[];
};

type ModelCardResult = {
  card: ContentDirectionCard | null;
  reason?: string;
};

const DEFAULT_API_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions";
const DEFAULT_MODEL_ID = "doubao-1-5-pro-32k-250115";
const REQUEST_TIMEOUT_MS = 25000;

export async function POST(request: Request) {
  console.log("[generate-content-cards] request received");

  const body = (await request.json().catch(() => ({}))) as GenerateContentCardsRequest;
  const calendarSignal = normalizeCalendarSignal(body.calendarSignal);
  const signalContext = normalizeSignalContext(body.signalContext, calendarSignal);
  const property = normalizeProperty(body.property);
  const signalKind = inferSignalKind(calendarSignal.title, calendarSignal.reason);
  const selectedDirections = selectDirectionStrategies({
    signalKind,
    signalCategory: signalContext.category,
    locationType: property.locationType,
    destinationType: property.destinationType,
    useCase: property.useCase,
    features: property.features,
    extraNote: property.extraNote,
    tags: property.tags,
    signalText: [
      signalContext.title,
      signalContext.targetLabel,
      signalContext.insight,
      signalContext.action,
      signalContext.writingAngle,
      signalContext.avoidAngle,
    ].join(" "),
  });
  console.log("[generate-content-cards] selected directions", selectedDirections.map((item) => item.id));
  const fallbackCards = selectedDirections.map((direction) => createContextualFallbackCard(direction, signalContext, property));

  console.log("[generate-content-cards] DOUBAO_API_KEY exists:", Boolean(process.env.DOUBAO_API_KEY));

  if (!process.env.DOUBAO_API_KEY) {
    const diversifiedFallbackCards = diversifyCardTitles(fallbackCards, { signalContext, property });
    for (const card of diversifiedFallbackCards) {
      console.log("[generate-content-cards] card source:", card.source, card.id);
    }

    return NextResponse.json({
      cards: diversifiedFallbackCards,
      signalKind,
      signalCategory: signalContext.category,
      locationType: property.locationType,
      destinationType: property.destinationType,
      sceneryFeatures: property.sceneryFeatures,
    });
  }

  const cards = await Promise.all(
    selectedDirections.map(async (direction) => {
      console.log("[generate-content-cards] calling LLM for card:", direction.id);
      console.log("[generate-content-cards] prompt signal:", calendarSignal.title);
      console.log("[generate-content-cards] relatedSignals ignored:", calendarSignal.relatedSignals.length);

      const result = await generateCardWithModel(calendarSignal, signalContext, property, direction);
      const validationIssue = result.card ? getGeneratedCardValidationIssue(result.card) : null;
      const card = result.card && !validationIssue
        ? result.card
        : createContextualFallbackCard(direction, signalContext, property);

      if (card.source === "fallback") {
        console.warn("[generate-content-cards] model card failed", {
          directionId: direction.id,
          reason: result.reason || validationIssue || "other",
        });
      }
      console.log("[generate-content-cards] card source:", card.source, direction.id);
      return card;
    }),
  );
  const diversifiedCards = diversifyCardTitles(cards, { signalContext, property });

  return NextResponse.json({
    cards: diversifiedCards,
    signalKind,
    signalCategory: signalContext.category,
    locationType: property.locationType,
    destinationType: property.destinationType,
    sceneryFeatures: property.sceneryFeatures,
  });
}

function normalizeCalendarSignal(value: GenerateContentCardsRequest["calendarSignal"]): NormalizedCalendarSignal {
  return {
    title: cleanText(value?.title) || "周末短途 · 今天发最合适",
    reason: cleanText(value?.reason) || "距周末还有 2 天，用户正在提前搜索周边短途、两天一夜和不请假出行内容。",
    relatedSignals: Array.isArray(value?.relatedSignals)
      ? value.relatedSignals
          .filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
          .map((item) => item.trim())
          .slice(0, 4)
      : [],
  };
}

function normalizeSignalContext(
  input: unknown,
  calendarSignal: NormalizedCalendarSignal,
): NormalizedSignalContext {
  const source = input && typeof input === "object" ? input as SignalContextInput : {};

  return {
    id: cleanText(source.id),
    title: cleanText(source.title) || calendarSignal.title,
    category: normalizeSignalCategory(source.category),
    targetLabel: cleanText(source.targetLabel),
    daysToTarget: cleanText(source.daysToTarget),
    reason: cleanText(source.reason) || calendarSignal.reason,
    insight: cleanText(source.insight),
    action: cleanText(source.action),
    writingAngle: cleanText(source.writingAngle),
    avoidAngle: cleanText(source.avoidAngle),
  };
}

function normalizeProperty(value: GenerateContentCardsRequest["property"]): NormalizedProperty {
  const rawCity = cleanText(value?.city);
  const explicitArea = cleanText(value?.area);
  const area = explicitArea || parseAreaFromCity(rawCity);
  const city = explicitArea ? rawCity : parseCityFromCombined(rawCity);
  const tags = normalizePropertyTags(value?.tags);
  const tagFeatures = flattenPropertyTags(tags);
  const rawFeatures = Array.isArray(value?.features)
    ? value.features
        .filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
        .map((item) => item.trim())
        .slice(0, 12)
    : [];
  const features = tagFeatures.length ? tagFeatures : rawFeatures;
  const extraNote = cleanText(value?.extraNote);
  const analysis = analyzeProperty(city, area, features, extraNote, tags);

  return {
    city,
    area,
    extraNote,
    tags,
    features,
    locationType: normalizeLocationType(value?.locationType) ?? analysis.locationType,
    useCase: normalizeUseCase(value?.useCase) ?? analysis.useCase,
    destinationType: analysis.destinationType,
    sceneryFeatures: analysis.sceneryFeatures,
  };
}

function parseAreaFromCity(value: string) {
  const parts = value
    .split(/[—\-–/｜|,，、]/)
    .map((item) => item.trim())
    .filter(Boolean);

  return parts.length > 1 ? parts[1] : "";
}

function parseCityFromCombined(value: string) {
  return value
    .split(/[—\-–/｜|,，、]/)
    .map((item) => item.trim())
    .filter(Boolean)[0] ?? value;
}

function normalizePropertyTags(value: PropertyTagsInput | undefined): Required<PropertyTags> {
  if (Array.isArray(value)) {
    return categorizeFlatTags(value);
  }

  return {
    location: normalizeStringList(value?.location, 20),
    space: normalizeStringList(value?.space, 20),
    facility: normalizeStringList(value?.facility, 20),
    useCase: normalizeStringList(value?.useCase, 20),
  };
}

function categorizeFlatTags(tags: string[]): Required<PropertyTags> {
  const normalizedTags = normalizeStringList(tags, 80);
  const result: Required<PropertyTags> = {
    location: [],
    space: [],
    facility: [],
    useCase: [],
  };

  for (const tag of normalizedTags) {
    if (isTagIn(tag, ["离地铁近", "离商圈近", "离景点近", "步行可达", "近郊", "有山景", "有水景", "海景", "城市夜景", "园区/文艺街区", "停车方便"])) {
      result.location.push(tag);
    } else if (isTagIn(tag, ["大床", "双床", "多床/上下铺", "落地窗", "原木风", "侘寂风", "中式/国风", "工业风/loft", "北欧简约", "独立卫生间", "干湿分离", "浴缸", "阳台/露台", "院子", "天台", "整租/独栋"])) {
      result.space.push(tag);
    } else if (isTagIn(tag, ["适合亲子", "适合情侣", "朋友聚会", "带老人", "宠物出行", "商务短住", "学生党", "周末短住", "节假日提前预订"])) {
      result.useCase.push(tag);
    } else {
      result.facility.push(tag);
    }
  }

  return result;
}

function isTagIn(tag: string, options: string[]) {
  return options.includes(tag);
}

function flattenPropertyTags(tags: Required<PropertyTags>) {
  return Array.from(new Set([
    ...tags.location,
    ...tags.space,
    ...tags.facility,
    ...tags.useCase,
  ].filter(Boolean)));
}

async function generateCardWithModel(
  calendarSignal: NormalizedCalendarSignal,
  signalContext: NormalizedSignalContext,
  property: NormalizedProperty,
  direction: DirectionStrategy,
): Promise<ModelCardResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(process.env.DOUBAO_BASE_URL || DEFAULT_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.DOUBAO_API_KEY}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.DOUBAO_MODEL || DEFAULT_MODEL_ID,
        temperature: 0.72,
        max_tokens: 640,
        messages: [
          {
            role: "system",
            content: [
              "你是小红书民宿内容的策略写作者。",
              "你的任务不是写最终帖子，而是为运营人员生成一张可执行的发帖方向卡片。",
              "卡片内容要具体、生活化、有真人感。",
              "不要写成AI教程、营销方案、攻略模板。",
              "不要说“建议你”“可以重点写”“这个方向适合”这类分析语言。",
              "直接输出运营人员能拿来用的拍摄任务、标题示例和正文框架。",
              "输出严格 JSON，不要 Markdown，不要额外解释。",
            ].join("\n"),
          },
          {
            role: "user",
            content: buildCardPrompt(calendarSignal, signalContext, property, direction),
          },
        ],
      }),
    });

    console.log("[generate-content-cards] LLM http status", {
      directionId: direction.id,
      status: response.status,
    });

    const rawText = await response.text().catch((error) => {
      console.warn("[generate-content-cards] model card failed", {
        directionId: direction.id,
        reason: "response_text_read_failed",
        error: getErrorMessage(error),
      });
      return "";
    });

    if (!response.ok) {
      console.warn("[generate-content-cards] model card failed", {
        directionId: direction.id,
        reason: "llm_request_failed",
        status: response.status,
        preview: rawText.slice(0, 500),
      });
      return { card: null, reason: "llm_request_failed" };
    }

    if (!rawText.trim()) {
      console.warn("[generate-content-cards] model card failed", {
        directionId: direction.id,
        reason: "llm_returned_empty",
      });
      return { card: null, reason: "llm_returned_empty" };
    }

    let data: unknown;
    try {
      data = JSON.parse(rawText);
    } catch (error) {
      console.warn("[generate-content-cards] model card failed", {
        directionId: direction.id,
        reason: "response_json_parse_failed",
        error: getErrorMessage(error),
        preview: rawText.slice(0, 500),
      });
      return { card: null, reason: "response_json_parse_failed" };
    }

    const content = (data as { choices?: Array<{ message?: { content?: unknown } }> })
      ?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      console.warn("[generate-content-cards] model card failed", {
        directionId: direction.id,
        reason: "llm_returned_empty",
        contentType: typeof content,
      });
      return { card: null, reason: "llm_returned_empty" };
    }

    console.log("[generate-content-cards] raw content preview", {
      directionId: direction.id,
      preview: content.slice(0, 500),
    });

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleanJsonText(content));
    } catch (error) {
      console.warn("[generate-content-cards] model card failed", {
        directionId: direction.id,
        reason: "json_parse_failed",
        error: getErrorMessage(error),
        preview: content.slice(0, 500),
      });
      return { card: null, reason: "json_parse_failed" };
    }

    const normalized = normalizeGeneratedCard(parsed, direction, signalContext, property);
    if (!normalized) {
      console.warn("[generate-content-cards] model card failed", {
        directionId: direction.id,
        reason: "normalize_failed",
      });
      return { card: null, reason: "normalize_failed" };
    }

    return { card: normalized };
  } catch (error) {
    const reason = isAbortError(error) ? "llm_request_failed" : "other";
    console.warn("[generate-content-cards] model card failed", {
      directionId: direction.id,
      reason,
      error: getErrorMessage(error),
    });
    return { card: null, reason };
  } finally {
    clearTimeout(timer);
  }
}

function buildCardPrompt(
  calendarSignal: NormalizedCalendarSignal,
  signalContext: NormalizedSignalContext,
  property: NormalizedProperty,
  direction: DirectionStrategy,
) {
  const tagContext = `【房源信息】
城市 / 目的地：${property.city || "未填写"}
区域 / 地标：${property.area || "未填写"}
位置类型：${property.locationType}
目的地类型：${property.destinationType}
景观特征：${property.sceneryFeatures.length ? property.sceneryFeatures.join(" / ") : "无"}
使用场景：${property.useCase}
补充说明：${property.extraNote || "无"}

【照片内容标签】
位置环境：${property.tags.location.length ? property.tags.location.join(" / ") : "未选择"}
房型空间：${property.tags.space.length ? property.tags.space.join(" / ") : "未选择"}
设施服务：${property.tags.facility.length ? property.tags.facility.join(" / ") : "未选择"}

【适用场景标签】
${property.tags.useCase.length ? property.tags.useCase.join(" / ") : "未选择"}

要求：优先围绕照片内容标签生成拍摄任务和正文框架。适用场景标签只用于判断内容角度，不要直接堆进文案。`;

  return `【当前主信号】
标题：${calendarSignal.title}
原因：${calendarSignal.reason}
类型：${signalContext.category}
写作角度：${signalContext.writingAngle || "无"}
避免写成：${signalContext.avoidAngle || "无"}

【信号边界】
这张方向卡只服务当前主信号。
不要混写其他同期节点、其他节日、其他季节或其他营销活动。
如果页面上还有“同期可铺”信号，它们只用于页面展示，不属于本张方向卡的写作范围。
titleDirections 和 bodyFramework 里只能服务当前主信号，不要同时出现多个营销节点。

【信号使用方式】
当前主信号只用于判断用户为什么现在会搜索这类房源。
请把它转译成具体生活场景，不要机械复述信号名称。
不要把信号名称直接写成 titleDirections 的 label。
不要在 bodyFramework 里堆砌“高考/端午/暑假”等多个节点词。
请重点表达：用户为什么现在会搜这类住宿、此时最关心什么、这套房怎样降低出行成本或决策成本。

${tagContext}

【方向】
内部方向原型：${direction.title}
类型：${direction.type}
摘要：${direction.summary}
核心情绪：${direction.coreEmotion.join(" / ")}
适合房源：${direction.suitable.join(" / ")}
不适合房源：${direction.notSuitableFor.join(" / ")}
方向标题提示：${direction.titleGenerationHints?.join(" / ") || "无"}

【方向标题生成】
上面的“内部方向原型”不一定要作为最终展示标题。
你需要根据当前主信号、目的地、房源标签和景观特征，生成一个更贴合当前场景的展示标题。
要求：
- 4-10字优先，最长不超过12字。
- 像小红书内容方向，顺口、自然、有画面感，不要像广告或 SEO 关键词。
- 不要直接复制内部方向标题。
- 不要写成“城市 + 毕业游 + 住宿 / 民宿 / 房源”的拼接。
- 不要直接复述地名，不要出现“住宿”“民宿”“房源”这类泛泛名词，除非非常自然。
- 不要反复使用“朋友小聚包院 / 闺蜜逛街过夜 / 两天一夜不赶路 / 下班后出发的小院”等固定标题。
- 标题要匹配当前 signalCategory。
- 如果不是 weekend，不要默认写“下班后 / 周末 / 两天一夜 / 不请假”。
- 如果是 exam，可以转译成同学同行、考后放松、毕业旅行、风景目的地、少折腾。
- 如果是 daily，重点写房源本身或日常停留，不要硬套节日和毕业旅行。
- 如果是 season，重点写避暑、长住、亲子、补给、度假节奏。
- 如果是 holiday，重点写小长假、提前订、家人朋友少折腾。
- 景观词如山景/水景/湖景/海景只作为表达素材，不代表一定是远途。
- 适合高考后毕业旅行的标题风格示例：考后先放空 / 同学夜聊局 / 不赶路毕业游 / 考完住近点 / 逛完就回房 / 和同学躺一天 / 毕业前小聚 / 不费脑出行。
- 不合格示例：考后上海毕业游住宿 / 上海民宿推荐 / 上海富康路住宿 / 高考后毕业旅行民宿 / 适合同学出行的房源。

请根据当前主信号、房源信息和方向，生成这一张方向卡片的内容。
你的任务不是写最终帖子，而是生成运营人员可执行的方向卡。
方向卡要帮助运营人员判断这套房“从哪个角度写”，不要把多个营销节点塞进同一张卡。

输出 JSON：
{
  "title": "4-10字优先、最长12字的方向卡标题，像内容方向，不要像SEO关键词，不要直接复制内部方向标题",
  "suitableSummary": "一句话总结适合和不适合什么房源",
  "whatToShoot": [
    "具体拍摄任务1，要写清楚拍什么画面，不要抽象",
    "具体拍摄任务2",
    "具体拍摄任务3"
  ],
  "titleDirections": [
    { "label": "2-4字标签", "example": "10-25字标题示例，像真人写的" },
    { "label": "2-4字标签", "example": "10-25字标题示例，像真人写的" },
    { "label": "2-4字标签", "example": "10-25字标题示例，像真人写的" }
  ],
  "bodyFramework": "编号式正文框架，告诉运营人员每一段写什么感受和细节，不要写成模板填空",
  "focus": "一句话，格式类似：讲「XXX」，不讲「XXX」",
  "alternativeAngle": "一个替代切入角度，生活化一点"
}

要求：
1. whatToShoot 必须刚好 3 条
2. titleDirections 必须刚好 3 条
3. 标题示例不要像广告，不要出现“必去、闭眼冲、天花板、宝藏到不行、强烈推荐”
4. 不要输出方向卡名称作为标签或标题示例
5. 内容要有画面感，例如时间、人物、院子、窗景、饭、灯光、路程、声音、温度`;
}

function normalizeGeneratedCard(
  value: unknown,
  direction: DirectionStrategy,
  signalContext: NormalizedSignalContext,
  property: NormalizedProperty,
): ContentDirectionCard | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<ContentDirectionCard>;
  const rawTitle = cleanText(item.title);
  const title = isValidCardTitle(rawTitle)
    ? rawTitle
    : buildContextualCardTitle(direction, signalContext, property);
  if (rawTitle && title !== rawTitle) {
    console.warn("[generate-content-cards] card title normalized", {
      directionId: direction.id,
      rawTitle,
      normalizedTitle: title,
      reason: "title_not_natural",
    });
  }
  const titleDirections = Array.isArray(item.titleDirections)
    ? item.titleDirections
        .map((titleDirection) => ({
          label: cleanText(titleDirection?.label).slice(0, 8),
          example: cleanText(titleDirection?.example),
        }))
        .filter((titleDirection) => titleDirection.label && titleDirection.example)
        .slice(0, 3)
    : [];

  return {
    id: direction.id,
    title,
    type: direction.type,
    summary: direction.summary,
    suitableSummary: cleanText(item.suitableSummary),
    whatToShoot: normalizeStringList(item.whatToShoot, 3),
    titleDirections,
    bodyFramework: cleanText(item.bodyFramework),
    focus: cleanText(item.focus),
    alternativeAngle: cleanText(item.alternativeAngle),
    source: "ai",
  };
}

function isValidCardTitle(value: unknown) {
  const text = cleanText(value);
  if (!text) return false;
  if (text.length < 2 || text.length > 12) return false;
  if (/住宿|民宿推荐|酒店推荐|房源推荐|攻略|必住|宝藏民宿|宝藏|闭眼冲|天花板|封神/.test(text)) return false;
  if (/^[\u4e00-\u9fa5]{2,8}.+(住宿|民宿|房源)$/.test(text)) return false;
  return true;
}

function createContextualFallbackCard(
  direction: DirectionStrategy,
  signalContext: NormalizedSignalContext,
  property: NormalizedProperty,
): ContentDirectionCard {
  return {
    ...createFallbackCard(direction),
    title: buildContextualCardTitle(direction, signalContext, property),
  };
}

function buildContextualCardTitle(
  direction: DirectionStrategy,
  signalContext: NormalizedSignalContext,
  property: NormalizedProperty,
) {
  const text = [
    signalContext.category,
    signalContext.title,
    signalContext.targetLabel,
    signalContext.insight,
    signalContext.writingAngle,
    signalContext.avoidAngle,
    property.area,
    property.extraNote,
    ...property.features,
    ...flattenPropertyTags(property.tags),
  ].join(" ");
  const hasFamily = hasAny(text, ["亲子", "家庭", "父母", "老人", "带娃", "儿童", "孩子"]);
  const hasFriend = signalContext.category === "exam" || hasAny(text, ["朋友", "同学", "毕业", "多人", "双床", "多床", "聚会", "闺蜜", "室友"]);
  const hasCouple = hasAny(text, ["情侣", "纪念日", "约会", "两个人", "双人"]);
  const hasCity = property.destinationType === "city" || property.locationType === "市中心" || hasAny(text, ["商圈", "市中心", "步行街", "地铁", "城市夜景", "园区/文艺街区", "离商圈"]);
  const hasScenic = property.destinationType === "scenic"
    || property.destinationType === "remoteScenic"
    || property.locationType === "景区周边"
    || hasAny(text, ["景区", "景点", "步行可达", "离景点", "山景", "水景", "湖景", "海景", "停车方便"]);
  const hasView = hasAny(text, ["山景", "水景", "湖景", "海景", "城市夜景", "落地窗"]);

  if (signalContext.category === "exam") {
    const examTitles: Record<string, string> = {
      "bestie-shopping-night": "同学夜聊局",
      "city-scenic-doorstep": "逛完就回房",
      "city-secret-base": "躲进城里放空",
      "scenic-walkable-stay": "考完住近点",
      "quiet-scenic-morning": "不赶路毕业游",
    };

    if (examTitles[direction.id]) return examTitles[direction.id];
    if (hasScenic || hasView) return "不赶路毕业游";
    if (hasFriend) return "考后先放空";
  }

  if (hasFamily) {
    if (hasScenic) return "带娃省心住";
    return "全家少折腾";
  }
  if (hasCouple) return hasView ? "把夜晚留给彼此" : "两个人慢慢待";
  if (hasFriend) {
    if (direction.id === "bestie-shopping-night" || hasCity) return "逛完能躺平";
    return "朋友住一起";
  }
  if (hasScenic) return "逛完就回房";
  if (hasView) return "醒来就看景";
  if (hasCity) return direction.id === "city-secret-base" ? "住进城市中心" : "住近点轻松玩";
  if (signalContext.category === "weekend") return "周末不赶路";
  if (signalContext.category === "season") return "住久点也舒服";
  if (signalContext.category === "holiday") return "假期少折腾";

  const genericTitles: Record<string, string> = {
    "bestie-shopping-night": "朋友住一起",
    "city-scenic-doorstep": "住近点轻松玩",
    "city-secret-base": "城里躲一晚",
    "family-city-easy-stay": "全家少折腾",
    "scenic-walkable-stay": "逛完就回房",
    "quiet-scenic-morning": "醒来就看景",
    "friends-yard-party": "朋友住一起",
    "after-work-yard": "周末不赶路",
    "slow-two-days": "住一晚刚好",
    "summer-cool-stay": "住久点也舒服",
  };

  return genericTitles[direction.id] ?? "换个角度写";
}

function hasAny(text: string, keywords: string[]) {
  const normalizedText = text.toLowerCase();
  return keywords.some((keyword) => normalizedText.includes(keyword.toLowerCase()));
}

type TitleDiversifyContext = {
  signalContext: NormalizedSignalContext;
  property: NormalizedProperty;
};

type UsedTitleState = {
  titles: Set<string>;
  starts: Set<string>;
  places: Set<string>;
  structures: Set<string>;
  angles: Set<string>;
};

function diversifyCardTitles(cards: ContentDirectionCard[], context: TitleDiversifyContext) {
  const originalTitles = cards.map((card) => card.title);
  const placeTokens = getPlaceTokens(context.property);
  const used: UsedTitleState = {
    titles: new Set(),
    starts: new Set(),
    places: new Set(),
    structures: new Set(),
    angles: new Set(),
  };

  const nextCards = cards.map((card) => {
    const issue = getTitleDiversifyIssue(card, context, used, placeTokens);
    const title = issue
      ? pickDiversifiedTitle(card, context, used, placeTokens)
      : card.title;
    rememberTitle(title, card, context, used, placeTokens);
    return title === card.title ? card : { ...card, title };
  });

  const diversifiedTitles = nextCards.map((card) => card.title);
  if (originalTitles.some((title, index) => title !== diversifiedTitles[index])) {
    console.log("[generate-content-cards] card titles diversified", {
      before: originalTitles,
      after: diversifiedTitles,
    });
  }

  return nextCards;
}

function getTitleDiversifyIssue(
  card: ContentDirectionCard,
  context: TitleDiversifyContext,
  used: UsedTitleState,
  placeTokens: string[],
) {
  const title = cleanText(card.title);
  if (!isValidCardTitle(title)) return "invalid_title";

  const normalizedTitle = normalizeTitleForCompare(title);
  if (used.titles.has(normalizedTitle)) return "duplicate_title";

  const startGroup = getTitleStartGroup(title);
  if (startGroup && used.starts.has(startGroup)) return "duplicate_start";

  const place = getTitlePlaceToken(title, placeTokens);
  if (place && used.places.has(place)) return "duplicate_place";

  const structure = getTitleStructure(title, placeTokens);
  if (structure && used.structures.has(structure)) return "similar_structure";

  const angle = getCardTitleAngle(card, context);
  if (angle && used.angles.has(angle)) return "duplicate_angle";

  return null;
}

function rememberTitle(
  title: string,
  card: ContentDirectionCard,
  context: TitleDiversifyContext,
  used: UsedTitleState,
  placeTokens: string[],
) {
  used.titles.add(normalizeTitleForCompare(title));

  const startGroup = getTitleStartGroup(title);
  if (startGroup) used.starts.add(startGroup);

  const place = getTitlePlaceToken(title, placeTokens);
  if (place) used.places.add(place);

  const structure = getTitleStructure(title, placeTokens);
  if (structure) used.structures.add(structure);

  const angle = getCardTitleAngle(card, context);
  if (angle) used.angles.add(angle);
}

function pickDiversifiedTitle(
  card: ContentDirectionCard,
  context: TitleDiversifyContext,
  used: UsedTitleState,
  placeTokens: string[],
) {
  const preferredAngles = getPreferredTitleAngles(card, context);
  const allAngles = Object.keys(TITLE_CANDIDATES).filter((angle) => angle !== "generic");
  const candidates = [
    ...preferredAngles.flatMap((angle) => TITLE_CANDIDATES[angle] ?? []),
    ...allAngles
      .filter((angle) => !preferredAngles.includes(angle))
      .flatMap((angle) => TITLE_CANDIDATES[angle] ?? []),
    ...TITLE_CANDIDATES.generic,
  ];

  const candidate = candidates.find((title) => isDiversifiedTitleCandidate(title, card, context, used, placeTokens));
  if (candidate) return candidate;

  const contextualTitle = buildContextualCardTitle(
    directionFromCard(card),
    context.signalContext,
    context.property,
  );
  if (isDiversifiedTitleCandidate(contextualTitle, card, context, used, placeTokens)) {
    return contextualTitle;
  }

  return candidates.find((title) => isValidCardTitle(title) && !used.titles.has(normalizeTitleForCompare(title)))
    ?? card.title;
}

function isDiversifiedTitleCandidate(
  title: string,
  card: ContentDirectionCard,
  context: TitleDiversifyContext,
  used: UsedTitleState,
  placeTokens: string[],
) {
  if (!isValidCardTitle(title)) return false;
  if (used.titles.has(normalizeTitleForCompare(title))) return false;
  const startGroup = getTitleStartGroup(title);
  if (startGroup && used.starts.has(startGroup)) return false;
  const place = getTitlePlaceToken(title, placeTokens);
  if (place && used.places.has(place)) return false;
  const structure = getTitleStructure(title, placeTokens);
  if (structure && used.structures.has(structure)) return false;
  const angle = getCandidateTitleAngle(title, card, context);
  if (angle && used.angles.has(angle)) return false;
  return true;
}

const TITLE_CANDIDATES: Record<string, string[]> = {
  location: ["逛完就回房", "住近点再玩", "少走冤枉路", "把路程省下来", "玩累就能回"],
  relationship: ["同行不分散", "多人住一起", "晚上继续聊", "朋友别分散", "同学夜聊局"],
  emotion: ["今晚不赶路", "先把脑子放空", "住进去慢下来", "把节奏放慢", "只想好好待着"],
  room: ["房间也能玩", "不出门也舒服", "晚上窝着玩", "院子里慢慢待", "把时间留房间"],
  view: ["醒来就看景", "把风景留房间", "窗边慢慢待", "晚上看夜景", "风景不用赶"],
  family: ["全家少折腾", "带娃省心住", "孩子放电局", "大人也能歇", "住近点少绕路"],
  couple: ["两个人慢慢待", "把夜晚留给彼此", "逛完一起躺平", "晚上留给我们", "不赶路的约会"],
  business: ["办完事就能躺", "差旅少绕路", "下班直接休息", "安静住一晚", "出差少折腾"],
  pet: ["带狗出去住", "毛孩子也放风", "院子给它撒欢", "周末一起放风", "人和狗都轻松"],
  budget: ["少做一点攻略", "省心先住近", "轻松少踩坑", "不用临时找", "先把选择变少"],
  generic: ["换个角度写", "住一晚刚好", "这次少折腾", "先住得舒服", "把时间慢下来"],
};

function getPreferredTitleAngles(card: ContentDirectionCard, context: TitleDiversifyContext) {
  const text = [
    card.id,
    card.type,
    card.summary,
    card.focus,
    card.alternativeAngle,
    context.signalContext.category,
    context.signalContext.title,
    context.signalContext.writingAngle,
    context.property.locationType,
    context.property.destinationType,
    context.property.extraNote,
    ...context.property.features,
    ...flattenPropertyTags(context.property.tags),
  ].join(" ");
  const angles: string[] = [];

  if (hasAny(text, ["商务", "出差", "办公", "差旅"])) angles.push("business");
  if (hasAny(text, ["宠物", "带宠", "狗", "猫"])) angles.push("pet");
  if (hasAny(text, ["亲子", "带娃", "家庭", "父母", "老人", "孩子", "儿童"])) angles.push("family");
  if (hasAny(text, ["情侣", "两个人", "纪念日", "约会"])) angles.push("couple");
  if (hasAny(text, ["朋友", "同学", "闺蜜", "多人", "双床", "多床", "聚会", "桌游", "麻将"])) angles.push("relationship");
  if (card.type === "位置效率" || hasAny(text, ["步行", "离景点", "离商圈", "近地铁", "交通", "市中心", "景区周边"])) angles.push("location");
  if (hasAny(text, ["投影", "浴缸", "厨房", "泳池", "烧烤", "院子", "天台", "落地窗", "私汤", "温泉"])) angles.push("room");
  if (hasAny(text, ["山景", "水景", "湖景", "海景", "夜景", "窗景", "露台", "阳台"])) angles.push("view");
  if (card.type === "情绪共鸣" || hasAny(text, ["放松", "慢", "安静", "考后", "毕业", "周末", "假期"])) angles.push("emotion");
  if (card.type === "信任建立" || hasAny(text, ["预算", "省心", "少做攻略", "不踩坑", "真实"])) angles.push("budget");

  return Array.from(new Set([...angles, "generic"]));
}

function getCardTitleAngle(card: ContentDirectionCard, context: TitleDiversifyContext) {
  return getPreferredTitleAngles(card, context)[0] ?? "generic";
}

function getCandidateTitleAngle(title: string, card: ContentDirectionCard, context: TitleDiversifyContext) {
  if (hasAny(title, ["近", "路", "逛完", "玩累", "回房"])) return "location";
  if (hasAny(title, ["同行", "多人", "朋友", "同学", "聊", "一起"])) return "relationship";
  if (hasAny(title, ["放空", "慢", "不赶", "好好待", "节奏"])) return "emotion";
  if (hasAny(title, ["房间", "不出门", "窝着", "院子"])) return "room";
  if (hasAny(title, ["景", "风景", "窗边", "夜景"])) return "view";
  if (hasAny(title, ["全家", "带娃", "孩子", "大人"])) return "family";
  if (hasAny(title, ["两个", "彼此", "约会", "我们"])) return "couple";
  if (hasAny(title, ["差旅", "办完", "下班", "出差"])) return "business";
  if (hasAny(title, ["狗", "猫", "宠", "毛孩子"])) return "pet";
  return getCardTitleAngle(card, context);
}

function getTitleStartGroup(title: string) {
  const groups: Record<string, string[]> = {
    time: ["考后", "高考后", "毕业", "暑假", "寒假", "周末", "端午", "中秋", "国庆", "春节", "假期"],
    people: ["亲子", "带娃", "家庭", "全家", "情侣", "两个人", "朋友", "闺蜜", "同学", "多人", "父母", "老人"],
    scene: ["差旅", "商务", "宠物", "露营", "海边", "山里", "景区", "商圈", "城市"],
  };

  for (const [group, keywords] of Object.entries(groups)) {
    if (keywords.some((keyword) => title.startsWith(keyword))) return group;
  }

  return title.slice(0, 2);
}

function getTitleStructure(title: string, placeTokens: string[]) {
  const hasPlace = Boolean(getTitlePlaceToken(title, placeTokens));
  const startGroup = getTitleStartGroup(title);
  const angle = getCandidateTitleAngle(title, {
    id: "",
    title,
    type: "",
    summary: "",
    suitableSummary: "",
    whatToShoot: [],
    titleDirections: [],
    bodyFramework: "",
    focus: "",
    alternativeAngle: "",
    source: "ai",
  }, {
    signalContext: {
      id: "",
      title: "",
      category: "daily",
      targetLabel: "",
      daysToTarget: "",
      reason: "",
      insight: "",
      action: "",
      writingAngle: "",
      avoidAngle: "",
    },
    property: {
      city: "",
      area: "",
      extraNote: "",
      tags: { location: [], space: [], facility: [], useCase: [] },
      features: [],
      locationType: "未知",
      useCase: "通用",
      destinationType: "unknown",
      sceneryFeatures: [],
    },
  });

  return `${startGroup}:${hasPlace ? "place" : "no-place"}:${angle}`;
}

function getPlaceTokens(property: NormalizedProperty) {
  const commonCities = new Set(["北京", "上海", "广州", "深圳", "杭州", "成都", "重庆", "天津", "南京", "苏州", "武汉", "西安", "长沙", "青岛", "厦门"]);
  const rawTokens = [property.city, property.area]
    .flatMap((value) => value.match(/[\u4e00-\u9fa5]{2,}/g) ?? [])
    .filter((token) => token.length >= 2);
  const result = new Set<string>();

  for (const token of rawTokens) {
    if (!commonCities.has(token)) result.add(token);
    for (const city of commonCities) {
      if (token.startsWith(city) && token.length > city.length + 1) {
        result.add(token.slice(city.length));
      }
    }
  }

  return Array.from(result).filter((token) => token.length >= 2);
}

function getTitlePlaceToken(title: string, placeTokens: string[]) {
  return placeTokens.find((token) => title.includes(token)) ?? "";
}

function normalizeTitleForCompare(title: string) {
  return title.replace(/\s+/g, "").replace(/[，。！？、,.!?]/g, "");
}

function directionFromCard(card: ContentDirectionCard): DirectionStrategy {
  return {
    id: card.id,
    title: card.title,
    type: card.type,
    summary: card.summary,
    coreEmotion: [],
    sampleText: "",
    suitable: [],
    notSuitableFor: [],
    locationTypes: ["未知"],
    useCases: ["通用"],
  };
}

function getGeneratedCardValidationIssue(card: ContentDirectionCard) {
  if (!card.suitableSummary) return "normalize_check_failed:suitableSummary_empty";
  if (card.whatToShoot.length !== 3) return `normalize_check_failed:whatToShoot_${card.whatToShoot.length}`;
  if (card.titleDirections.length !== 3) return `normalize_check_failed:titleDirections_${card.titleDirections.length}`;
  if (!card.bodyFramework) return "normalize_check_failed:bodyFramework_empty";
  if (!card.focus) return "normalize_check_failed:focus_empty";
  if (!card.alternativeAngle) return "normalize_check_failed:alternativeAngle_empty";
  return null;
}

function normalizeStringList(value: unknown, length: number) {
  return Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
        .map((item) => item.trim())
        .slice(0, length)
    : [];
}

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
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

function normalizeLocationType(value: unknown): LocationType | null {
  return value === "市中心" || value === "近郊" || value === "景区周边" || value === "未知"
    ? value
    : null;
}

function normalizeUseCase(value: unknown): UseCase | null {
  return value === "亲子" || value === "朋友聚会" || value === "情侣" || value === "通用"
    ? value
    : null;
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

function cleanJsonText(text: string) {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");
}
