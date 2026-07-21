import { NextResponse } from "next/server";
import { parseUserIntent } from "./intentParser";
import {
  mergePersonaState,
  normalizePersonaState,
  type PersonaState,
} from "../../../lib/personaState";
import {
  buildInitialPersonaSemanticState,
  mergePersonaSemanticState,
  normalizePersonaSemanticState,
  semanticStateToPersonaDimensionUpdate,
  type PersonaSemanticState,
} from "../../../lib/personaSemanticState";

type AccountCopy = {
  style: string;
  nickname: string;
  description: string[];
};

type GeneratedCopy = {
  nickname: string;
  description: string[];
};

type HistoryItem = {
  style: string;
  nickname: string;
  description: string[];
};

type CopyRequestMode = "generate" | "refine" | "refresh";

type GenerationConstraints = {
  shorterDescription?: boolean;
  nicknameDiversityBoost?: boolean;
  moreNaturalExpression?: boolean;
  reducePoeticFeeling?: boolean;
};

type DescriptionTemplate = {
  id?: string;
  label?: string;
  template?: string;
};

type LanguageVariationLayer = {
  domainTerms?: string[];
  sentenceStructure?: string;
  expressionMode?: string;
};

type LanguageStyleProfile = {
  sentenceLength?: "short" | "medium" | "broken";
  emotion?: "direct" | "restrained" | "quiet" | "low";
  internetFeeling?: "low" | "medium" | "high" | "very-high";
  evaluationFeeling?: "low" | "medium" | "high";
  functionalFeeling?: "medium" | "high";
  metaphor?: "very-low" | "low" | "medium";
  observationFeeling?: "medium" | "high";
  rhythm?: "normal" | "slow";
  randomness?: "medium" | "high";
  memeFeeling?: "low" | "medium";
  talkativeness?: "low" | "medium" | "high";
};

type LifeContext = {
  identity: string;
  lifestyle: string;
  concern: string;
  habit: string;
};

type PersonArchetype = {
  vibe: string;
  speaking: string;
  naming: string;
  emotionalState?: string;
};

type NicknameGroup = {
  name: string;
  guide: string;
  examples?: string[];
};

type ExpressionEnergy = "low" | "medium" | "high";

const API_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions";
const MODEL_ID = "doubao-1-5-pro-32k-250115";
const MAX_NICKNAME_ATTEMPTS = 2;

const nicknameBatchTokenMemory = new Map<string, { tokens: string[]; updatedAt: number }>();
const nicknameBatchLocks = new Map<string, Promise<void>>();
const descriptionBatchTokenMemory = new Map<string, { tokens: string[]; updatedAt: number }>();
const descriptionBatchLocks = new Map<string, Promise<void>>();

const AI_DESCRIPTION_REPLACEMENTS: Array<[RegExp, string]> = [
  [/全网最/g, ""],
  [/致力于/g, ""],
  [/持续输出/g, ""],
  [/长期输出/g, ""],
];

const PERSONA_SLOGAN_REPLACEMENTS: Array<[RegExp, string]> = [];

const bannedPhrases = [
  "避坑指南",
  "测评本",
  "旅行日记",
  "研究所",
  "观察员",
  "推荐官",
  "小助手",
];

const personaIntentCueKeywords = [
  "更毒",
  "毒一点",
  "网感",
  "男生",
  "女生",
  "文艺",
  "理性",
  "真实",
  "口语",
  "温柔",
  "松弛",
];

const TRUE_PERSON_NICKNAME_FALLBACKS = [
  "凤梨味的菠萝",
  "桃桃乌龙冰",
  "半熟芝士卷",
  "小羊睡不醒",
  "阿圆乱跑中",
  "不会翻面的鱼",
  "蓝莓汽水瓶",
  "正在缓冲中",
  "风在加载中",
  "白桃没熟透",
  "小许不着急",
  "七喜不加冰",
  "小狗不营业",
  "冰镇杨梅汁",
  "阿北还没醒",
  "北窗有一点风",
];

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    style?: string;
    tone?: string;
    refreshKey?: string | number;
    mode?: CopyRequestMode;
    personaContext?: string;
    personaState?: PersonaState;
    personaSemanticState?: PersonaSemanticState;
    userRequirement?: string;
    personaSeed?: string;
    personArchetype?: PersonArchetype;
    nicknameGroup?: NicknameGroup;
    lifeContext?: LifeContext;
    expressionEnergy?: ExpressionEnergy;
    descriptionTemplate?: DescriptionTemplate;
    languageVariationLayer?: LanguageVariationLayer;
    languageStyleProfile?: LanguageStyleProfile;
    failedReason?: string;
    currentCopy?: GeneratedCopy;
    generationHistory?: HistoryItem[];
  };

  const style = body.style?.trim() || "推荐";
  const tone = body.tone?.trim() || "真实";
  const refreshKey = body.refreshKey ?? Date.now();
  const mode = body.mode ?? "generate";
  const personaContext = body.personaContext?.trim() ?? "";
  const personaSeed = body.personaSeed?.trim() ?? "";
  const personArchetype = normalizePersonArchetype(body.personArchetype);
  const nicknameGroup = normalizeNicknameGroup(body.nicknameGroup);
  const lifeContext = normalizeLifeContext(body.lifeContext);
  const expressionEnergy = normalizeExpressionEnergy(body.expressionEnergy);
  const descriptionTemplate = normalizeDescriptionTemplate(body.descriptionTemplate);
  const languageVariationLayer = normalizeLanguageVariationLayer(body.languageVariationLayer);
  const languageStyleProfile = normalizeLanguageStyleProfile(body.languageStyleProfile);
  const userRequirement = body.userRequirement?.trim() ?? "";
  const generationConstraints = mode === "refine"
    ? parseGenerationConstraints(userRequirement)
    : {};
  const currentCopy = body.currentCopy;
  const generationHistory = normalizeHistory(body.generationHistory);
  const previousPersonaState = normalizePersonaState(body.personaState);
  const previousPersonaSemanticState = normalizePersonaSemanticState(
    body.personaSemanticState ?? buildInitialPersonaSemanticState(tone),
  );
  console.log("🔥 Doubao config", {
    endpoint: API_URL,
    model: MODEL_ID,
    hasApiKey: Boolean(process.env.DOUBAO_API_KEY),
  });

  try {
    const maxAttempts = 2;
    const shouldParseSemanticIntent = mode === "refine"
      && userRequirement
      && (!hasGenerationConstraints(generationConstraints) || hasPersonaIntentCue(userRequirement));
    const userIntent = shouldParseSemanticIntent
      ? await parseUserIntent(userRequirement)
      : undefined;
    const personaSemanticState = mergePersonaSemanticState(
      previousPersonaSemanticState,
      userIntent?.semanticDelta,
    );
    const personaState = mergePersonaState(
      previousPersonaState,
      semanticStateToPersonaDimensionUpdate(personaSemanticState),
    );

    if (!process.env.DOUBAO_API_KEY) {
      console.warn("USING FALLBACK GENERATION: disabled because DOUBAO_API_KEY is missing");
      return NextResponse.json(
        {
          success: false,
          error: "Doubao API unavailable",
          detail: "DOUBAO_API_KEY is missing",
        },
        { status: 503 },
      );
    }

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      console.log("🔥 请求开始", attempt + 1);
      const nicknameResult = await generateNicknameWithCooldown({
        tone,
        refreshKey,
        nicknameGroup,
        lifeContext,
        userRequirement,
        generationHistory,
        currentCopy,
      });
      if (nicknameResult.response) return nicknameResult.response;
      const nickname = nicknameResult.nickname;
      if (!nickname) {
        continue;
      }

      const descriptionResult = await generateDescriptionWithCooldown({
        style,
        tone,
        refreshKey,
        mode,
        personaContext,
        personaSeed,
        personArchetype,
        nicknameGroup,
        lifeContext,
        expressionEnergy,
        descriptionTemplate,
        languageVariationLayer,
        languageStyleProfile,
        personaState,
        personaSemanticState,
        currentCopy,
        generationHistory,
        generationConstraints,
        attempt,
        nickname,
      });
      if (descriptionResult.response) return descriptionResult.response;
      const { parsedDescription, descriptionContent } = descriptionResult;
      const copy = normalizeAccountCopy({ nickname, description: parsedDescription?.description }, style, {
        refreshKey,
        semanticState: personaSemanticState,
        personArchetype,
      });
      if (!copy) {
        console.error("❌ Doubao response normalization failed:", {
          endpoint: API_URL,
          model: MODEL_ID,
          content: descriptionContent,
        });
        continue;
      }
      const hasBannedPhrase = containsBannedPhrase(copy);
      const tooSimilar = isTooSimilarToHistory(copy, generationHistory, currentCopy);

      if (!hasBannedPhrase && !tooSimilar) {
        return NextResponse.json({ success: true, ...copy, personaState, personaSemanticState });
      }

      console.log("⚠️ 文案命中禁用词或相似度过高，重新生成");
    }

    console.warn("USING FALLBACK GENERATION: disabled because model output failed validation");
    return NextResponse.json(
      {
        success: false,
        error: "Doubao API unavailable",
        detail: "Model output failed validation",
      },
      { status: 502 },
    );
  } catch (error) {
    console.error("❌ Doubao API error:", error);
    console.warn("USING FALLBACK GENERATION: disabled because an exception was thrown");
    return NextResponse.json(
      {
        success: false,
        error: "Doubao API unavailable",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 503 },
    );
  }
}

async function generateNicknameWithCooldown({
  tone,
  refreshKey,
  nicknameGroup,
  lifeContext,
  userRequirement,
  generationHistory,
  currentCopy,
}: {
  tone: string;
  refreshKey: string | number;
  nicknameGroup?: NicknameGroup;
  lifeContext?: LifeContext;
  userRequirement?: string;
  generationHistory: HistoryItem[];
  currentCopy?: GeneratedCopy;
}) {
  const batchKey = getNicknameBatchKey(refreshKey);

  return withNicknameBatchLock(batchKey, async () => {
    let recentNicknameTokens = collectRecentNicknameTokens(generationHistory, currentCopy, batchKey);
    console.log("🧪 NICKNAME COLLAPSE TRACE: cooldown before generation", {
      refreshKey,
      batchKey,
      recentNicknameTokens,
    });

    for (let nicknameAttempt = 0; nicknameAttempt < MAX_NICKNAME_ATTEMPTS; nicknameAttempt += 1) {
      const nicknamePrompt = buildNicknamePrompt({
        tone,
        refreshKey: `${refreshKey}-${nicknameAttempt}`,
        nicknameGroup,
        lifeContext,
        userRequirement,
        recentNicknameTokens,
      });
      console.log("===== NICKNAME PROMPT =====");
      console.log(nicknamePrompt);
      console.log("===== END =====");
      const nicknameResponse = await fetch(API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.DOUBAO_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL_ID,
          temperature: 0.82,
          max_tokens: 80,
          messages: [
            {
              role: "system",
              content: "你只负责生成中文互联网小号昵称。只输出 JSON。",
            },
            {
              role: "user",
              content: nicknamePrompt,
            },
          ],
        }),
      });
      console.log("🔥 昵称请求结束");
      console.log("🔥 nickname response status:", nicknameResponse.status);

      if (!nicknameResponse.ok) {
        const errorText = await nicknameResponse.text();
        console.error("❌ Doubao response error:", {
          endpoint: API_URL,
          model: MODEL_ID,
          status: nicknameResponse.status,
          body: errorText,
        });
        console.warn("USING FALLBACK GENERATION: disabled because Doubao request failed");
        return {
          response: NextResponse.json(
            {
              success: false,
              error: "Doubao API unavailable",
              detail: errorText,
            },
            { status: 503 },
          ),
        };
      }

      const nicknameData = await nicknameResponse.json();
      const nicknameContent = nicknameData?.choices?.[0]?.message?.content;
      console.log("🔥 Doubao nickname content:", nicknameContent);
      const parsedNickname = typeof nicknameContent === "string" ? JSON.parse(cleanJsonText(nicknameContent)) : nicknameContent;
      const nickname = normalizeNicknameOnly(parsedNickname, refreshKey);
      if (!nickname) {
        console.error("❌ Doubao nickname normalization failed:", {
          endpoint: API_URL,
          model: MODEL_ID,
          content: nicknameContent,
        });
        continue;
      }

      const nicknameTokens = extractNicknameTokens(nickname);
      console.log("🧪 NICKNAME COLLAPSE TRACE: final nickname", {
        refreshKey,
        nicknameAttempt,
        nickname,
        nicknameTokens,
      });
      const hasTokenOverlap = nicknameTokens.some((token) => recentNicknameTokens.includes(token));
      if (!hasTokenOverlap || nicknameAttempt === MAX_NICKNAME_ATTEMPTS - 1) {
        rememberNicknameTokens(batchKey, nicknameTokens);
        return { nickname };
      }

      recentNicknameTokens = uniqueStrings([...recentNicknameTokens, ...nicknameTokens]).slice(-24);
      console.log("⚠️ 昵称词根重复，进行一次补救重试:", nicknameTokens);
    }

    return { nickname: null };
  });
}

async function generateDescriptionWithCooldown({
  style,
  tone,
  refreshKey,
  mode,
  personaContext,
  personaSeed,
  personArchetype,
  nicknameGroup,
  lifeContext,
  expressionEnergy,
  descriptionTemplate,
  languageVariationLayer,
  languageStyleProfile,
  personaState,
  personaSemanticState,
  currentCopy,
  generationHistory,
  generationConstraints,
  attempt,
  nickname,
}: {
  style: string;
  tone: string;
  refreshKey: string | number;
  mode: CopyRequestMode;
  personaContext: string;
  personaSeed?: string;
  personArchetype?: PersonArchetype;
  nicknameGroup?: NicknameGroup;
  lifeContext?: LifeContext;
  expressionEnergy?: ExpressionEnergy;
  descriptionTemplate?: DescriptionTemplate;
  languageVariationLayer?: LanguageVariationLayer;
  languageStyleProfile?: LanguageStyleProfile;
  personaState?: PersonaState;
  personaSemanticState?: PersonaSemanticState;
  currentCopy?: GeneratedCopy;
  generationHistory: HistoryItem[];
  generationConstraints: GenerationConstraints;
  attempt: number;
  nickname: string;
}) {
  const batchKey = getNicknameBatchKey(refreshKey);

  return withDescriptionBatchLock(batchKey, async () => {
    const recentDescriptionTokens = collectRecentDescriptionTokens(generationHistory, currentCopy, batchKey);
    console.log("🧪 DESCRIPTION COLLAPSE TRACE: before prompt", {
      refreshKey,
      batchKey,
      style,
      attempt,
      nickname,
      cooldownTokens: recentDescriptionTokens,
      generationHistoryLength: generationHistory?.length ?? 0,
      generationHistoryContent: generationHistory,
      currentCopy,
    });
    const descriptionPrompt = buildDescriptionPrompt({
      style,
      tone,
      refreshKey: `${refreshKey}-${attempt}`,
      mode,
      personaContext,
      personaSeed,
      personArchetype,
      nicknameGroup,
      lifeContext,
      expressionEnergy,
      descriptionTemplate,
      languageVariationLayer,
      languageStyleProfile,
      personaState,
      personaSemanticState,
      currentCopy,
      generationHistory,
      generationConstraints,
      attempt,
      nickname,
      recentDescriptionTokens,
    });
    const expressionMode = getDescriptionExpressionMode(`${refreshKey}-${attempt}`);
    const sourceHints = getDescriptionSourceHints(`${refreshKey}-${attempt}`);
    const descriptionStructure = "固定三句；不要求完整逻辑、起承转合或总结人格";
    console.log("🧪 DESCRIPTION COLLAPSE TRACE: source/expression", {
      refreshKey,
      batchKey,
      style,
      sourceHints,
      expressionMode: expressionMode.id,
      behaviorPrompt: getDescriptionExpressionGuide(expressionMode),
    });
    console.log("===== DESCRIPTION PROMPT =====");
    console.log(descriptionPrompt);
    console.log("===== END DESCRIPTION =====");
    console.log("===== DESCRIPTION DEBUG =====");
    console.log({
      expressionMode: expressionMode.id,
      expressionGuide: getDescriptionExpressionGuide(expressionMode),
      sourceHints,
      cooldownTokens: recentDescriptionTokens,
      descriptionStructure,
      generationHistoryLength: generationHistory?.length ?? 0,
    });
    console.log("===== END DEBUG =====");
    console.log("===== FINAL DESCRIPTION PROMPT =====");
    console.log(descriptionPrompt);
    console.log("===== END =====");
    console.log("===== DESCRIPTION META =====");
    console.log({
      expressionMode: expressionMode.id,
      expressionGuide: expressionMode.guide,
      behaviorPrompt: getDescriptionExpressionGuide(expressionMode),
      sourceHints,
      cooldownTokens: recentDescriptionTokens,
      promptLength: descriptionPrompt.length,
    });
    console.log("===== END META =====");
    console.log("===== DESCRIPTION_MODE_BEHAVIOR =====");
    console.log(DESCRIPTION_MODE_BEHAVIOR);
    console.log("===== END DESCRIPTION_MODE_BEHAVIOR =====");
    console.log("🔎 DESCRIPTION TRACE: before fetch");
    const descriptionResponse = await fetch(API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.DOUBAO_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_ID,
        temperature: 0.6,
        max_tokens: 260,
        messages: [
          {
            role: "system",
            content: "你在帮真实普通用户写主页简介。只输出 JSON，保持像真人随手写的口吻。",
          },
          {
            role: "user",
            content: descriptionPrompt,
          },
        ],
      }),
    });
    console.log("🔎 DESCRIPTION TRACE: after fetch");
    console.log("🔥 简介请求结束");
    console.log("🔥 description response status:", descriptionResponse.status);
    console.log("🔎 DESCRIPTION TRACE: before clone.text");
    console.log("🔎 DESCRIPTION TRACE: clone.text", await descriptionResponse.clone().text());
    console.log("🔎 DESCRIPTION TRACE: after clone.text");

    if (!descriptionResponse.ok) {
      console.log("🔎 DESCRIPTION TRACE: before error response.text");
      const errorText = await descriptionResponse.text();
      console.log("🔎 DESCRIPTION TRACE: after error response.text");
      console.error("❌ Doubao response error:", {
        endpoint: API_URL,
        model: MODEL_ID,
        status: descriptionResponse.status,
        body: errorText,
      });
      console.warn("USING FALLBACK GENERATION: disabled because Doubao request failed");
      return {
        response: NextResponse.json(
          {
            success: false,
            error: "Doubao API unavailable",
            detail: errorText,
          },
          { status: 503 },
        ),
      };
    }

    console.log("🔎 DESCRIPTION TRACE: before response.json");
    const descriptionData = await descriptionResponse.json();
    console.log("🔎 DESCRIPTION TRACE: after response.json");
    console.log("🔎 DESCRIPTION TRACE: before content extract");
    const descriptionContent = descriptionData?.choices?.[0]?.message?.content;
    console.log("🔎 DESCRIPTION TRACE: after content extract", descriptionContent);
    console.log("🔥 Doubao description content:", descriptionContent);
    console.log("🔎 DESCRIPTION TRACE: before content JSON.parse");
    const parsedDescription = typeof descriptionContent === "string" ? JSON.parse(cleanJsonText(descriptionContent)) : descriptionContent;
    console.log("🔎 DESCRIPTION TRACE: after content JSON.parse");
    console.log("===== DESCRIPTION RESULT =====");
    console.log(parsedDescription);
    console.log("===== END RESULT =====");
    console.log("🔎 DESCRIPTION TRACE: before rememberDescriptionTokens");
    console.log("🧪 DESCRIPTION COLLAPSE TRACE: rememberedTokens", {
      refreshKey,
      batchKey,
      style,
      rememberedTokens: extractDescriptionTokens(parsedDescription?.description),
    });
    rememberDescriptionTokens(batchKey, extractDescriptionTokens(parsedDescription?.description));
    console.log("🔎 DESCRIPTION TRACE: after rememberDescriptionTokens");
    console.log("🧪 DESCRIPTION COLLAPSE TRACE: batch memory after remember", {
      refreshKey,
      batchKey,
      style,
      batchTokens: descriptionBatchTokenMemory.get(batchKey)?.tokens ?? [],
    });

    return { parsedDescription, descriptionContent };
  });
}

function buildNicknamePrompt({
  tone,
  refreshKey,
  nicknameGroup,
  lifeContext,
  userRequirement,
  recentNicknameTokens,
}: {
  tone: string;
  refreshKey: string | number;
  nicknameGroup?: NicknameGroup;
  lifeContext?: LifeContext;
  userRequirement?: string;
  recentNicknameTokens?: string[];
}) {
  const mood = mapNicknameMood(tone, userRequirement);
  const directionHints = getNicknameDirectionHints(refreshKey, nicknameGroup);
  const lifeSourceText = formatNicknameLifeSource(lifeContext);
  console.log("🧪 NICKNAME COLLAPSE TRACE: prompt direction insertion", {
    refreshKey,
    directionHints,
    lifeSourceText,
  });
  const cooldownText = recentNicknameTokens?.length
    ? `\n最近已经出现过这些词：\n${recentNicknameTokens.join("、")}\n\n请避免继续使用这些核心词。\n`
    : "";

  return `只生成一个中文互联网小号昵称。

默认方向：
轻网感中文互联网ID，像真人会用的小号昵称。

昵称可以轻微接近：
${directionHints}

这些方向只是松散参考，不要像完成分类题，也不要固定套用某一种物品词。
${cooldownText}

生活来源底色：
${lifeSourceText || "普通真实用户的日常来源"}

整体气质：
${mood}

硬性要求：
* 不要强行立人设
* 不要像刻意设计的人格标签
* 不要生成“暴躁xx”“毒舌xx”“xx观察员”这种运营感昵称
* 不要互联网伤感文学
* 不要账号运营感
* 不要把用户输入里的风格词直接写进昵称
* 少用高频甜品和饮料词，避免反复出现气泡水、泡芙、奶糕、棉花糖
* 不要生成日记、测评、指南、观察、研究所、小助手、推荐官、旅行、酒店、民宿、攻略类昵称
* 不要生成“今天不想讲话”“那个总住酒店的人”这种状态句或人格称呼
* 2-10字，真实，不像运营号，不像品牌名

随机种子：${refreshKey}

比起普通好听，
更希望像“网友真的会起”的名字。

允许有一点：
- 奇怪组合感
- 废话感
- 外号感
- 微弱幽默感
- 让人想多看一眼的感觉

但不要故意玩梗。

只输出 JSON：
{
  "nickname": ""
}`;
}

function buildDescriptionPrompt({
  style,
  tone,
  refreshKey,
  mode,
  personaContext,
  personaSeed,
  personArchetype,
  nicknameGroup,
  lifeContext,
  expressionEnergy,
  descriptionTemplate,
  languageVariationLayer,
  languageStyleProfile,
  personaState,
  personaSemanticState,
  currentCopy,
  generationHistory,
  generationConstraints,
  attempt,
  nickname,
  recentDescriptionTokens,
}: {
  style: string;
  tone: string;
  refreshKey: string | number;
  mode: CopyRequestMode;
  personaContext: string;
  personaSeed?: string;
  personArchetype?: PersonArchetype;
  nicknameGroup?: NicknameGroup;
  lifeContext?: LifeContext;
  expressionEnergy?: ExpressionEnergy;
  descriptionTemplate?: DescriptionTemplate;
  languageVariationLayer?: LanguageVariationLayer;
  languageStyleProfile?: LanguageStyleProfile;
  personaState?: PersonaState;
  personaSemanticState?: PersonaSemanticState;
  currentCopy?: GeneratedCopy;
  generationHistory: HistoryItem[];
  generationConstraints: GenerationConstraints;
  attempt: number;
  nickname: string;
  recentDescriptionTokens?: string[];
}) {
  const historyText = buildGenerationHistoryPrompt(generationHistory);
  const currentCopyText = buildCurrentCopyPrompt(currentCopy);
  const expressionResetText = mode === "refine"
    ? `\n表达更新：\n换一个新的昵称结构和说话节奏。\n保留内容方向，给出更像真人账号的新鲜表达。\n`
    : "";
  const constraintText = buildGenerationConstraintPrompt(generationConstraints);
  const sourceHints = getDescriptionSourceHints(refreshKey);
  const expressionMode = getDescriptionExpressionMode(refreshKey);
  const expressionModeGuide = getDescriptionExpressionGuide(expressionMode);
  const cooldownText = recentDescriptionTokens?.length
    ? `\n最近已经频繁出现：\n${recentDescriptionTokens.join("、")}\n\n请避免继续使用这些词和相近画面。\n`
    : "";

  return `生成三句小红书主页简介。

昵称已经由独立流程确定，不要改写昵称：
${nickname}

用户当前方向：
${personaContext || "真实普通人账号"}

${formatDescriptionTemplate(descriptionTemplate)}
${formatLanguageVariationLayer(languageVariationLayer)}
${historyText}${currentCopyText}
${cooldownText}

这个人的生活来源：
${formatLifeContext(lifeContext) || "普通真实用户，有自己的日常来源和选择习惯。"}

这些只作为背景气味：
${sourceHints}

本张简介的表达状态：
${expressionModeGuide}

生成要求：
* description 固定为三句
* 三句之间不要求完整逻辑
* 不要求起承转合
* 不要求总结人格
* 更像真人长期挂着的主页签名，而不是认真写好的简介文案
* 生活来源可以来自房间、通勤、吃饭、睡觉、偏好、小习惯、情绪、临时感受或路上碎片，不必总是不同城市和长期住店
* 简介更像“主页钩子”，不是旅行帖子正文
* 像随手留下的话
* 不用刻意有趣，更像一个本来就挺有意思的人
* 允许有一点态度、嘴贫感、松弛感或自己的世界观
* 允许有点敷衍感、随口感、半聊天感
* 不要刻意营造氛围感
* 不要把事情经过讲完整，留一点没说完的感觉
* 允许没解释完整的话
* 不要像作文
* 不要像精修后的自我介绍
* 不要用昵称代指本人，不要写“我是${nickname}”
* 不要写“分享给大家”“记录点点滴滴”“热爱记录生活”这类账号介绍腔
* 不要写一天里的瞬时动作，不要堆小动作
* description 不是生硬账号介绍、领域介绍或攻略号简介
* 优先响应用户当前方向
* 保留真人感
* 第三句不需要承担收尾、总结或关系感，可以只是一个习惯、判断、偏好、碎碎念、观察或没说完的话
* 可以轻轻露出生活来源：房间、通勤、吃饭、睡觉、偏好、小习惯、情绪、临时感受、路上碎片这类底色
* 偶尔可以轻轻带一点面对来看主页的人的感觉，但不要每次都变成互动句或招呼语
${expressionResetText}${constraintText}
本次随机种子：${refreshKey}；语气：${tone}

只输出 JSON：
{
  "description": ["", "", ""]
}`;
}

function buildGenerationHistoryPrompt(history: HistoryItem[]) {
  const recent = history.slice(-8);
  if (!recent.length) return "";

  const usedNames = recent.map((item) => item.nickname).filter(Boolean).slice(-6);
  return `\n上一轮已经出现过这些昵称：${usedNames.join("、")}\n这次换成另一个真实的人，不要沿用相同词和相同句式。\n`;
}

function buildCurrentCopyPrompt(currentCopy?: GeneratedCopy) {
  if (!currentCopy?.nickname || !currentCopy.description?.length) return "";

  return `\n当前旧昵称：${currentCopy.nickname}\n这次换成另一个更像真人长期使用的名字。\n`;
}

function normalizeLifeContext(value: unknown): LifeContext | undefined {
  if (!value || typeof value !== "object") return undefined;
  const item = value as Partial<LifeContext>;
  const identity = typeof item.identity === "string" ? item.identity.trim() : "";
  const lifestyle = typeof item.lifestyle === "string" ? item.lifestyle.trim() : "";
  const concern = typeof item.concern === "string" ? item.concern.trim() : "";
  const habit = typeof item.habit === "string" ? item.habit.trim() : "";

  if (!identity && !lifestyle && !concern && !habit) return undefined;

  return { identity, lifestyle, concern, habit };
}

function normalizePersonArchetype(value: unknown): PersonArchetype | undefined {
  if (!value || typeof value !== "object") return undefined;
  const item = value as Partial<PersonArchetype>;
  const vibe = typeof item.vibe === "string" ? item.vibe.trim() : "";
  const speaking = typeof item.speaking === "string" ? item.speaking.trim() : "";
  const naming = typeof item.naming === "string" ? item.naming.trim() : "";
  const emotionalState = typeof item.emotionalState === "string" ? item.emotionalState.trim() : "";

  if (!vibe && !speaking && !naming && !emotionalState) return undefined;
  return { vibe, speaking, naming, emotionalState };
}

function normalizeNicknameGroup(value: unknown): NicknameGroup | undefined {
  if (!value || typeof value !== "object") return undefined;
  const item = value as Partial<NicknameGroup>;
  const name = typeof item.name === "string" ? item.name.trim() : "";
  const guide = typeof item.guide === "string" ? item.guide.trim() : "";
  const examples = Array.isArray(item.examples)
    ? item.examples
        .filter((example): example is string => typeof example === "string" && Boolean(example.trim()))
        .map((example) => example.trim())
        .slice(0, 4)
    : [];

  if (!name && !guide && !examples.length) return undefined;
  return { name, guide, examples };
}

function formatPersonArchetype(archetype?: PersonArchetype) {
  if (!archetype) {
    return [
      "vibe：普通真实用户",
      "speaking：像随口写简介，不解释太多",
      "naming：像微信名或朋友圈名字",
      "emotionalState：平常的一天",
    ].join("\n");
  }

  return [
    archetype.vibe ? `vibe：${archetype.vibe}` : "",
    archetype.speaking ? `speaking：${archetype.speaking}` : "",
    archetype.naming ? `naming：${archetype.naming}` : "",
    archetype.emotionalState ? `emotionalState：${archetype.emotionalState}` : "",
  ].filter(Boolean).join("\n");
}

function formatNicknameGroup(group?: NicknameGroup) {
  if (!group) return "";

  return group.guide ?? "";
}

const NICKNAME_DIRECTION_UNIVERSE = [
  "便利店食物",
  "饮料口味",
  "淘宝商品",
  "贴吧小号",
  "废话型组合",
  "朋友圈备注",
  "路边店名",
  "奇怪外号",
  "半句生活状态",
  "超市货架",
  "聊天群昵称",
  "网友乱起的名字",
];

const FOOD_DIRECTIONS = [
  "便利店食物",
  "饮料口味",
  "超市货架",
];

const INTERNET_DIRECTIONS = [
  "贴吧小号",
  "聊天群昵称",
  "朋友圈备注",
  "网友乱起的名字",
];

const CHAOS_DIRECTIONS = [
  "废话型组合",
  "半句生活状态",
  "奇怪外号",
  "淘宝商品",
  "路边店名",
];

const NICKNAME_TOKEN_PATTERNS = [
  "薄荷",
  "春日",
  "风铃",
  "云朵",
  "柠檬",
  "青柠",
  "草莓",
  "蜜桃",
  "白桃",
  "蓝莓",
  "焦糖",
  "奶糖",
  "软糖",
  "糖片",
  "饼干",
  "茶摊",
  "茶杯",
  "瓷杯",
  "书签",
  "书笺",
  "旧书",
  "小铺",
  "微风",
  "窗边",
  "雨天",
  "晴天",
  "便利",
  "街角",
  "门口",
  "路边",
  "蓝白",
  "旧物",
];

const NICKNAME_FOOD_TOKEN_PATTERNS = [
  "卤蛋",
  "香菜",
  "炒饭",
  "盖饭",
  "拌饭",
  "汽水",
  "脆片",
  "薯片",
  "饭团",
  "饭盒",
  "饭桶",
  "泡面",
  "榨菜",
  "饼干",
  "土豆",
  "番茄",
  "鸡蛋",
  "炒蛋",
  "杨梅",
  "凤梨",
  "菠萝",
  "橘子",
  "柠檬",
  "奶茶",
  "可乐",
  "乌龙",
  "咖啡",
];

const NICKNAME_GENERIC_TOKENS = new Set([
  "一个",
  "一点",
  "今天",
  "正在",
  "不会",
  "不想",
  "可以",
  "普通",
  "中文",
  "小号",
  "昵称",
]);

const DESCRIPTION_SOURCE_UNIVERSE = [
  "便利店",
  "高铁",
  "公交",
  "旧耳机",
  "外卖电话",
  "凌晨到店",
  "行李箱",
  "临时改酒店",
  "踩雷房间",
  "隔音",
  "床品",
  "本地早餐店",
  "夜市",
  "下雨天",
  "超市塑料袋",
  "老城区",
  "停车场",
  "前台",
];

const DESCRIPTION_EXPRESSION_MODES = [
  {
    id: "relaxed",
    guide: "像随手挂在主页里的话。不用解释太多。允许停顿感。",
  },
  {
    id: "proud",
    guide: "有自己的生活节奏。不讨好。懂的人自然懂。",
  },
  {
    id: "warm",
    guide: "像会认真回评论的人。有一点熟人感。",
  },
  {
    id: "minimal",
    guide: "少说一点。不要把话说满。",
  },
] as const;

type DescriptionExpressionMode = typeof DESCRIPTION_EXPRESSION_MODES[number];
type DescriptionExpressionModeId = DescriptionExpressionMode["id"];

const DESCRIPTION_MODE_BEHAVIOR: Record<DescriptionExpressionModeId, {
  allowPauseFeeling?: boolean;
  allowLooseSentence?: boolean;
  preferShortSentence?: boolean;
  avoidOverExplain?: boolean;
  allowInteractionFeeling?: boolean;
  avoidExplanation?: boolean;
}> = {
  relaxed: {
    allowPauseFeeling: true,
    allowLooseSentence: true,
  },
  proud: {
    preferShortSentence: true,
    avoidOverExplain: true,
  },
  warm: {
    allowInteractionFeeling: true,
  },
  minimal: {
    preferShortSentence: true,
    avoidExplanation: true,
  },
};

const DESCRIPTION_TOKEN_PATTERNS = [
  "花店",
  "书签",
  "小巷",
  "烟火气",
  "民宿",
  "雏菊",
  "午后",
  "公交",
  "便利店",
  "高铁",
  "旧耳机",
  "外卖",
  "凌晨",
  "行李箱",
  "改酒店",
  "踩雷",
  "隔音",
  "床品",
  "早餐店",
  "夜市",
  "下雨天",
  "超市",
  "塑料袋",
  "老城区",
  "停车场",
  "前台",
  "照骗",
  "房间",
  "酒店",
  "住宿",
  "Airbnb",
];

const DESCRIPTION_COOLDOWN_PHRASE_PATTERNS = [
  "一起唠唠",
  "一起唠",
  "一起聊聊",
  "一起聊",
  "一起研究",
  "研究研究",
  "一起吐槽",
  "一起琢磨",
  "来唠",
  "来聊",
  "唠唠",
  "怕踩坑",
  "不踩坑",
  "别踩坑",
  "防踩坑",
  "踩坑",
  "避雷",
  "短住",
  "周末短住",
  "短住城市",
  "短住换",
  "预算有限",
  "预算不多",
  "预算",
  "订房",
  "订房前",
  "差评",
  "翻差评",
  "盲盒",
  "开盲盒",
  "住宿盲盒",
];

function mapNicknameMood(tone: string, userRequirement?: string) {
  const sourceText = `${tone} ${userRequirement ?? ""}`;
  const moods: string[] = [];

  if (/文艺|简约|慢生活|本地生活/.test(sourceText)) {
    moods.push("昵称不要太像中文作文标题。");
    moods.push("允许一点废话感、随口感、奇怪组合感。");
  }
  if (/犀利|嘴毒|锐评|攻击性|真话|嘴贫|吐槽|损|欠登|欠儿/.test(sourceText)) {
    moods.push("昵称更短、更直接、更干脆一点。");
    moods.push("昵称可以更欠一点、更随意一点，像朋友会起的外号或小号名。");
  }
  if (/抽象/.test(sourceText)) {
    moods.push("昵称可以更随机、更跳跃一点。");
  }
  if (/高级|高级感|克制|干净/.test(sourceText)) {
    moods.push("昵称更克制、更干净。");
    moods.push("减少可爱感和甜品感。");
  }
  if (/网感|年轻|说人话/.test(sourceText)) {
    moods.push("像真人乱起的小号，不用追求高级或好听。");
  }
  if (/男生|男的|哥味/.test(sourceText)) {
    moods.push("减少精致文艺感，别太像文艺女生ID。");
  }

  return moods.length
    ? Array.from(new Set(moods)).join("\n")
    : "昵称自然、顺口、松一点，像真实用户随手取的小号ID。";
}

function getNicknameDirectionHints(refreshKey: string | number, _nicknameGroup?: NicknameGroup) {
  const cardIndex = getCardIndexFromRefreshKey(refreshKey);
  const batchKey = getNicknameBatchKey(refreshKey);
  const offset = Math.abs(hashText(batchKey));
  const selectedFood = FOOD_DIRECTIONS[(offset + cardIndex) % FOOD_DIRECTIONS.length];
  const selectedInternet = INTERNET_DIRECTIONS[(offset + cardIndex * 2) % INTERNET_DIRECTIONS.length];
  const selectedChaos = CHAOS_DIRECTIONS[(offset + cardIndex * 3) % CHAOS_DIRECTIONS.length];
  const hints = [selectedFood, selectedInternet, selectedChaos]
    .map((direction, index) => ({
      direction,
      order: hashText(`${batchKey}-${cardIndex}-${direction}-${index}`),
    }))
    .sort((a, b) => a.order - b.order)
    .map((item) => item.direction)
    .slice(0, 3);
  console.log("🧪 NICKNAME COLLAPSE TRACE: direction selection", {
    refreshKey,
    batchKey,
    cardIndex,
    food: selectedFood,
    internet: selectedInternet,
    chaos: selectedChaos,
    finalHints: hints,
  });

  return hints.join("、");
}

function getBalancedNicknameDirection(refreshKey: string | number, cardIndex: number) {
  const batchKey = getNicknameBatchKey(refreshKey);
  const offset = Math.abs(hashText(batchKey)) % NICKNAME_DIRECTION_UNIVERSE.length;
  return NICKNAME_DIRECTION_UNIVERSE[(offset + cardIndex * 5) % NICKNAME_DIRECTION_UNIVERSE.length];
}

function rotateNicknameDirections(offset: number) {
  return NICKNAME_DIRECTION_UNIVERSE.map((_, index) => (
    NICKNAME_DIRECTION_UNIVERSE[(index + offset) % NICKNAME_DIRECTION_UNIVERSE.length]
  ));
}

function getCardIndexFromRefreshKey(refreshKey: string | number) {
  const parts = String(refreshKey).split("-");
  const possiblePromptIndex = Number(parts[parts.length - 2]);
  const possibleRequestIndex = Number(parts[parts.length - 1]);

  if (Number.isInteger(possiblePromptIndex) && possiblePromptIndex >= 0 && possiblePromptIndex <= 3) {
    return possiblePromptIndex;
  }
  if (Number.isInteger(possibleRequestIndex) && possibleRequestIndex >= 0 && possibleRequestIndex <= 3) {
    return possibleRequestIndex;
  }

  return 0;
}

async function withNicknameBatchLock<T>(batchKey: string, task: () => Promise<T>) {
  const previousLock = nicknameBatchLocks.get(batchKey) ?? Promise.resolve();
  let releaseCurrentLock: () => void = () => {};
  const currentLock = new Promise<void>((resolve) => {
    releaseCurrentLock = resolve;
  });
  const nextLock = previousLock.catch(() => undefined).then(() => currentLock);

  nicknameBatchLocks.set(batchKey, nextLock);
  await previousLock.catch(() => undefined);

  try {
    return await task();
  } finally {
    releaseCurrentLock();
    if (nicknameBatchLocks.get(batchKey) === nextLock) {
      nicknameBatchLocks.delete(batchKey);
    }
  }
}

async function withDescriptionBatchLock<T>(batchKey: string, task: () => Promise<T>) {
  const previousLock = descriptionBatchLocks.get(batchKey) ?? Promise.resolve();
  let releaseCurrentLock: () => void = () => {};
  const currentLock = new Promise<void>((resolve) => {
    releaseCurrentLock = resolve;
  });
  const nextLock = previousLock.catch(() => undefined).then(() => currentLock);

  descriptionBatchLocks.set(batchKey, nextLock);
  await previousLock.catch(() => undefined);

  try {
    return await task();
  } finally {
    releaseCurrentLock();
    if (descriptionBatchLocks.get(batchKey) === nextLock) {
      descriptionBatchLocks.delete(batchKey);
    }
  }
}

function collectRecentNicknameTokens(
  generationHistory: HistoryItem[],
  currentCopy: GeneratedCopy | undefined,
  batchKey: string,
) {
  cleanupNicknameBatchMemory();
  const historyTokens = generationHistory
    .slice(-16)
    .flatMap((item) => extractNicknameTokens(item.nickname));
  const currentTokens = currentCopy ? extractNicknameTokens(currentCopy.nickname) : [];
  const batchTokens = nicknameBatchTokenMemory.get(batchKey)?.tokens ?? [];

  return uniqueStrings([...historyTokens, ...currentTokens, ...batchTokens]).slice(-24);
}

function rememberNicknameTokens(batchKey: string, tokens: string[]) {
  if (!tokens.length) return;

  const previousTokens = nicknameBatchTokenMemory.get(batchKey)?.tokens ?? [];
  nicknameBatchTokenMemory.set(batchKey, {
    tokens: uniqueStrings([...previousTokens, ...tokens]).slice(-24),
    updatedAt: Date.now(),
  });
}

function cleanupNicknameBatchMemory() {
  const now = Date.now();
  const maxAge = 1000 * 60 * 20;

  for (const [key, value] of nicknameBatchTokenMemory.entries()) {
    if (now - value.updatedAt > maxAge) {
      nicknameBatchTokenMemory.delete(key);
    }
  }
}

function collectRecentDescriptionTokens(
  generationHistory: HistoryItem[],
  currentCopy: GeneratedCopy | undefined,
  batchKey: string,
) {
  cleanupDescriptionBatchMemory();
  const historyTokens = generationHistory
    .slice(-16)
    .flatMap((item) => extractDescriptionTokens(item.description));
  const currentTokens = currentCopy ? extractDescriptionTokens(currentCopy.description) : [];
  const batchTokens = descriptionBatchTokenMemory.get(batchKey)?.tokens ?? [];

  return uniqueStrings([...historyTokens, ...currentTokens, ...batchTokens]).slice(-28);
}

function rememberDescriptionTokens(batchKey: string, tokens: string[]) {
  if (!tokens.length) return;

  const previousTokens = descriptionBatchTokenMemory.get(batchKey)?.tokens ?? [];
  descriptionBatchTokenMemory.set(batchKey, {
    tokens: uniqueStrings([...previousTokens, ...tokens]).slice(-28),
    updatedAt: Date.now(),
  });
}

function cleanupDescriptionBatchMemory() {
  const now = Date.now();
  const maxAge = 1000 * 60 * 20;

  for (const [key, value] of descriptionBatchTokenMemory.entries()) {
    if (now - value.updatedAt > maxAge) {
      descriptionBatchTokenMemory.delete(key);
    }
  }
}

function getNicknameBatchKey(refreshKey: string | number) {
  const parts = String(refreshKey).split("-");
  const possiblePromptIndex = Number(parts[parts.length - 2]);
  const possibleRequestIndex = Number(parts[parts.length - 1]);

  if (Number.isInteger(possiblePromptIndex) && possiblePromptIndex >= 0 && possiblePromptIndex <= 3) {
    return parts.slice(0, -2).join("-") || String(refreshKey);
  }
  if (Number.isInteger(possibleRequestIndex) && possibleRequestIndex >= 0 && possibleRequestIndex <= 3) {
    return parts.slice(0, -1).join("-") || String(refreshKey);
  }

  return String(refreshKey);
}

function extractNicknameTokens(nickname: string) {
  const rawText = nickname.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "");
  if (!rawText) return [];

  const tokens: string[] = [];
  const deIndex = rawText.lastIndexOf("的");
  const focusedText = deIndex >= 0 && rawText.slice(deIndex + 1).length >= 2
    ? rawText.slice(deIndex + 1)
    : rawText;

  for (const token of NICKNAME_TOKEN_PATTERNS) {
    if (rawText.includes(token)) tokens.push(token);
  }
  for (const token of NICKNAME_FOOD_TOKEN_PATTERNS) {
    if (rawText.includes(token)) tokens.push(token);
  }

  const compactText = focusedText
    .replace(/[的小味感片碎粒颗只支个]/g, "")
    .replace(/^(阿|老)/g, "");

  for (let index = 0; index <= compactText.length - 2; index += 2) {
    const token = compactText.slice(index, index + 2);
    if (!NICKNAME_GENERIC_TOKENS.has(token)) tokens.push(token);
  }

  return uniqueStrings(tokens.filter((token) => token.length >= 2)).slice(0, 4);
}

function extractDescriptionTokens(value: unknown) {
  const lines = Array.isArray(value) ? value : [value];
  const text = lines
    .filter((line): line is string => typeof line === "string")
    .join(" ");
  if (!text.trim()) return [];

  const compactText = text.replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "");
  const tokens: string[] = [];

  for (const token of DESCRIPTION_TOKEN_PATTERNS) {
    if (text.includes(token)) tokens.push(token);
  }
  for (const token of DESCRIPTION_COOLDOWN_PHRASE_PATTERNS) {
    if (text.includes(token) || compactText.includes(token)) tokens.push(token);
  }

  return uniqueStrings(tokens.filter((token) => token.length >= 2)).slice(0, 18);
}

function getDescriptionSourceHints(refreshKey: string | number) {
  const batchKey = getNicknameBatchKey(refreshKey);
  const cardIndex = getCardIndexFromRefreshKey(refreshKey);
  const offset = Math.abs(hashText(batchKey)) % DESCRIPTION_SOURCE_UNIVERSE.length;
  const startIndex = (offset + cardIndex * 5) % DESCRIPTION_SOURCE_UNIVERSE.length;

  return DESCRIPTION_SOURCE_UNIVERSE
    .map((_, index) => DESCRIPTION_SOURCE_UNIVERSE[(startIndex + index) % DESCRIPTION_SOURCE_UNIVERSE.length])
    .slice(0, 5)
    .join("、");
}

function getDescriptionExpressionMode(refreshKey: string | number): DescriptionExpressionMode {
  const batchKey = getNicknameBatchKey(refreshKey);
  const cardIndex = getCardIndexFromRefreshKey(refreshKey);
  const offset = Math.abs(hashText(batchKey)) % DESCRIPTION_EXPRESSION_MODES.length;

  return DESCRIPTION_EXPRESSION_MODES[(offset + cardIndex) % DESCRIPTION_EXPRESSION_MODES.length];
}

function getDescriptionExpressionGuide(mode: DescriptionExpressionMode) {
  const behavior = DESCRIPTION_MODE_BEHAVIOR[mode.id];
  const hints: string[] = [mode.guide];

  if (behavior.allowPauseFeeling) hints.push("可以有一点停顿感。");
  if (behavior.allowLooseSentence) hints.push("句子可以松一点。");
  if (behavior.preferShortSentence) hints.push("可以更短一点。");
  if (behavior.avoidOverExplain) hints.push("少解释。");
  if (behavior.allowInteractionFeeling) hints.push("可以有一点对人说话的感觉。");
  if (behavior.avoidExplanation) hints.push("不用解释完整。");

  return hints.join("\n");
}

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function normalizeLanguageStyleProfile(value: unknown): LanguageStyleProfile | undefined {
  if (!value || typeof value !== "object") return undefined;
  const item = value as LanguageStyleProfile;
  const profile: LanguageStyleProfile = {};

  if (item.sentenceLength === "short" || item.sentenceLength === "medium" || item.sentenceLength === "broken") {
    profile.sentenceLength = item.sentenceLength;
  }
  if (item.emotion === "direct" || item.emotion === "restrained" || item.emotion === "quiet" || item.emotion === "low") {
    profile.emotion = item.emotion;
  }
  if (
    item.internetFeeling === "low"
    || item.internetFeeling === "medium"
    || item.internetFeeling === "high"
    || item.internetFeeling === "very-high"
  ) {
    profile.internetFeeling = item.internetFeeling;
  }
  if (item.evaluationFeeling === "low" || item.evaluationFeeling === "medium" || item.evaluationFeeling === "high") {
    profile.evaluationFeeling = item.evaluationFeeling;
  }
  if (item.functionalFeeling === "medium" || item.functionalFeeling === "high") {
    profile.functionalFeeling = item.functionalFeeling;
  }
  if (item.metaphor === "very-low" || item.metaphor === "low" || item.metaphor === "medium") {
    profile.metaphor = item.metaphor;
  }
  if (item.observationFeeling === "medium" || item.observationFeeling === "high") {
    profile.observationFeeling = item.observationFeeling;
  }
  if (item.rhythm === "normal" || item.rhythm === "slow") {
    profile.rhythm = item.rhythm;
  }
  if (item.randomness === "medium" || item.randomness === "high") {
    profile.randomness = item.randomness;
  }
  if (item.memeFeeling === "low" || item.memeFeeling === "medium") {
    profile.memeFeeling = item.memeFeeling;
  }
  if (item.talkativeness === "low" || item.talkativeness === "medium" || item.talkativeness === "high") {
    profile.talkativeness = item.talkativeness;
  }

  return Object.keys(profile).length ? profile : undefined;
}

function formatLanguageStyleProfile(profile?: LanguageStyleProfile) {
  if (!profile) return "";

  const parts: string[] = [];

  if (profile.sentenceLength === "short") parts.push("说话偏短");
  if (profile.sentenceLength === "medium") parts.push("句子长度适中");
  if (profile.sentenceLength === "broken") parts.push("表达会有一点断续");
  if (profile.emotion === "direct") parts.push("情绪更直接");
  if (profile.emotion === "restrained") parts.push("情绪比较收着");
  if (profile.emotion === "quiet") parts.push("不急着外放情绪");
  if (profile.emotion === "low") parts.push("情绪浓度低");
  if (profile.internetFeeling === "high" || profile.internetFeeling === "very-high") parts.push("互联网感更强");
  if (profile.internetFeeling === "low") parts.push("互联网感低");
  if (profile.evaluationFeeling === "high") parts.push("更爱直接判断");
  if (profile.functionalFeeling === "high") parts.push("更看功能和结果");
  if (profile.metaphor === "very-low" || profile.metaphor === "low") parts.push("少用修辞");
  if (profile.metaphor === "medium") parts.push("可以有轻微修辞");
  if (profile.observationFeeling === "high") parts.push("观察感更强");
  if (profile.rhythm === "slow") parts.push("节奏更慢");
  if (profile.randomness === "high") parts.push("允许轻微跳跃");
  if (profile.talkativeness === "low") parts.push("不多解释");
  if (profile.talkativeness === "high") parts.push("会碎碎念一点");

  return parts.length ? `这个人${parts.join("，")}。` : "";
}

function formatLifeContext(lifeContext?: LifeContext) {
  if (!lifeContext) return "";

  return `这个账号更像一个：
${lifeContext.identity}

平时：
${lifeContext.lifestyle}

最在意：
${lifeContext.concern}

经常会：
${lifeContext.habit}`;
}

function formatNicknameLifeSource(lifeContext?: LifeContext) {
  if (!lifeContext) return "";

  return [
    lifeContext.identity,
    lifeContext.lifestyle,
    lifeContext.concern,
    lifeContext.habit,
  ].filter(Boolean).join(" / ");
}

function normalizeExpressionEnergy(value: unknown): ExpressionEnergy | undefined {
  return value === "low" || value === "medium" || value === "high"
    ? value
    : undefined;
}

function formatExpressionEnergy(energy?: ExpressionEnergy) {
  if (!energy) return "";

  const guides: Record<ExpressionEnergy, string> = {
    low: "表达能量：low。更安静、松弛、留白，像真实情绪慢慢说出来。",
    medium: "表达能量：medium。真实、有判断，像朋友认真讲经验。",
    high: "表达能量：high。可以有主观看法、吐槽和平台语言，但不要变成纯攻击。",
  };

  return guides[energy];
}

function normalizeDescriptionTemplate(value: unknown): DescriptionTemplate | undefined {
  if (!value || typeof value !== "object") return undefined;
  const item = value as DescriptionTemplate;
  const label = typeof item.label === "string" ? item.label.trim() : "";
  const template = typeof item.template === "string" ? item.template.trim() : "";
  const id = typeof item.id === "string" ? item.id.trim() : "";

  if (!label && !template) return undefined;
  return { id, label, template };
}

function formatDescriptionTemplate(template?: DescriptionTemplate) {
  if (!template) return "";

  return `${template.label || "自然表达"}：${template.template || "换一种主页简介结构。"} 这是主页简介参考，不要写成笔记正文。`;
}

function normalizeLanguageVariationLayer(value: unknown): LanguageVariationLayer | undefined {
  if (!value || typeof value !== "object") return undefined;
  const item = value as LanguageVariationLayer;
  const domainTerms = Array.isArray(item.domainTerms)
    ? item.domainTerms
        .filter((term): term is string => typeof term === "string" && Boolean(term.trim()))
        .map((term) => term.trim())
        .slice(0, 4)
    : [];
  const sentenceStructure = typeof item.sentenceStructure === "string" ? item.sentenceStructure.trim() : "";
  const expressionMode = typeof item.expressionMode === "string" ? item.expressionMode.trim() : "";

  if (!domainTerms.length && !sentenceStructure && !expressionMode) return undefined;
  return { domainTerms, sentenceStructure, expressionMode };
}

function formatLanguageVariationLayer(layer?: LanguageVariationLayer) {
  if (!layer) return "";

  return [
    layer.domainTerms?.length ? `领域词优先级：${layer.domainTerms.join("、")}` : "",
    layer.sentenceStructure ? `句式结构：${layer.sentenceStructure}` : "",
    layer.expressionMode ? `表达状态：${layer.expressionMode}` : "",
  ].filter(Boolean).join("\n");
}

function summarizeHistoryTraits(history: HistoryItem[]) {
  const text = history.map((item) => [item.nickname, ...item.description].join(" ")).join(" ");
  const traits: string[] = [];

  if (/测评|拆|研究|标准|对比|维度/.test(text)) traits.push("理性拆解感");
  if (/避坑|踩雷|下单|风险|不适合|提醒/.test(text)) traits.push("功能导向");
  if (/官|师|员|所|指南/.test(text)) traits.push("职业称谓感");
  if (/朋友|熟|本地|路线|住哪/.test(text)) traits.push("熟路朋友感");
  if (/性价比|预算|价格|省钱|值不值/.test(text)) traits.push("价格判断感");
  if (/窗|床|隔音|热水|卫生间|空调/.test(text)) traits.push("居住细节感");

  return traits.length ? traits.slice(0, 4) : ["实用判断感"];
}

function summarizeSemanticHistory(history: HistoryItem[]) {
  const text = history.map((item) => [item.nickname, ...item.description].join(" ")).join(" ");
  const semantics: string[] = [];

  if (/实拍|真实|亲测|入住|住后|体验|反馈/.test(text)) semantics.push("真实入住反馈");
  if (/避坑|踩雷|雷|下单|坑|风险/.test(text)) semantics.push("避坑攻略");
  if (/性价比|预算|价格|省钱|便宜|值不值|划算/.test(text)) semantics.push("高性价比");
  if (/本地|当地|攻略|路线|地图|熟路|住哪/.test(text)) semantics.push("本地住店攻略");
  if (/广告|合作|接广|推广/.test(text)) semantics.push("低广告感");
  if (/隔音|热水|床|空调|卫生间|窗帘|睡/.test(text)) semantics.push("睡眠与居住细节");
  if (/周边|早餐|交通|地铁|停车|步行/.test(text)) semantics.push("周边便利");
  if (/氛围|松弛|周末|放空|窗景|安静/.test(text)) semantics.push("居住氛围");

  return Array.from(new Set(semantics)).slice(0, 5);
}

function buildPersonaSummary(state: PersonaSemanticState) {
  const expressionTone = state.sharpness >= 0.68
    ? "sharp"
    : state.refinement >= 0.7
      ? "restrained"
      : "natural";
  const speakingState = state.internetFeeling >= 0.68 || state.colloquial >= 0.68
    ? "casual"
    : state.looseness <= 0.32
      ? "controlled"
      : "plain";
  const realism = state.realism >= 0.68 ? "high" : state.realism <= 0.32 ? "low" : "medium";
  const emotionalDistance = state.emotionalDensity >= 0.68 || state.colloquial >= 0.68
    ? "close"
    : state.emotionalDensity <= 0.32
      ? "distant"
      : "medium";
  const internetFeeling = state.internetFeeling >= 0.68
    ? "high"
    : state.internetFeeling <= 0.32
      ? "low"
      : "medium";
  const genderFeeling = state.masculineFeeling >= 0.68
    ? "masculine"
    : state.masculineFeeling <= 0.32
      ? "feminine"
      : "neutral";

  return [
    `expressionTone: ${expressionTone}`,
    `speakingState: ${speakingState}`,
    `realism: ${realism}`,
    `emotionalDistance: ${emotionalDistance}`,
    `internetFeeling: ${internetFeeling}`,
    `genderFeeling: ${genderFeeling}`,
  ].join("\n");
}

function parseGenerationConstraints(input: string): GenerationConstraints {
  return {
    shorterDescription: hasAny(input, ["太长", "简洁一点", "缩减一点", "短一点", "精简一点"]),
    nicknameDiversityBoost: hasAny(input, ["昵称重复", "太像了", "没区别", "都一样", "不够区分"]),
    moreNaturalExpression: hasAny(input, ["太营销", "太像广告", "太像AI", "太模板", "太装了", "太正式", "不够真实"]),
    reducePoeticFeeling: hasAny(input, ["太文艺", "太矫情", "太端着"]),
  };
}

function buildGenerationConstraintPrompt(constraints: GenerationConstraints) {
  const lines: string[] = [];

  if (constraints.shorterDescription) {
    lines.push("description 仍然保持 3 句，但每句可以更短。");
  }

  if (constraints.nicknameDiversityBoost) {
    lines.push("本轮四张卡请明显区分昵称命名方式。");
  }

  if (constraints.moreNaturalExpression) {
    lines.push("减少营销感和模板感。更像真人长期使用的小红书账号。");
  }

  if (constraints.reducePoeticFeeling) {
    lines.push("减少抒情感和氛围化表达。更自然直接。");
  }

  return lines.length ? `\n生成约束：\n${lines.join("\n")}\n` : "";
}

function hasGenerationConstraints(constraints: GenerationConstraints) {
  return Boolean(
    constraints.shorterDescription
    || constraints.nicknameDiversityBoost
    || constraints.moreNaturalExpression
    || constraints.reducePoeticFeeling,
  );
}

function hasPersonaIntentCue(input: string) {
  return hasAny(input, personaIntentCueKeywords);
}

function hasAny(input: string, keywords: string[]) {
  return keywords.some((keyword) => input.includes(keyword));
}

function cleanJsonText(text: string) {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");
}

function normalizeHistory(value: unknown): HistoryItem[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      const maybeItem = item && typeof item === "object" ? item as Partial<HistoryItem> : {};
      const style = typeof maybeItem.style === "string" ? maybeItem.style.trim() : "";
      const nickname = typeof maybeItem.nickname === "string" ? maybeItem.nickname.trim() : "";
      const description = Array.isArray(maybeItem.description)
        ? maybeItem.description
            .filter((line): line is string => typeof line === "string" && Boolean(line.trim()))
            .map((line) => line.trim())
            .slice(0, 3)
        : [];

      return style && nickname && description.length
        ? { style, nickname, description }
        : null;
    })
    .filter((item): item is HistoryItem => Boolean(item))
    .slice(-20);
}

function normalizeNicknameOnly(value: unknown, refreshKey: string | number) {
  const item = value && typeof value === "object" ? value as Partial<GeneratedCopy> : {};
  const rawNickname = typeof item.nickname === "string" && item.nickname.trim()
    ? item.nickname.trim()
    : "";
  const nickname = shouldReplaceNickname(rawNickname)
    ? pickNicknameFallback(refreshKey)
    : rawNickname;

  return nickname || null;
}

function normalizeAccountCopy(
  value: unknown,
  style: string,
  options: {
    refreshKey: string | number;
    semanticState: PersonaSemanticState;
    personArchetype?: PersonArchetype;
  },
): AccountCopy | null {
  const item = value && typeof value === "object" ? value as Partial<GeneratedCopy> : {};
  const rawNickname = typeof item.nickname === "string" && item.nickname.trim()
    ? item.nickname.trim()
    : "";
  const nickname = shouldReplaceNickname(rawNickname)
    ? pickNicknameFallback(options.refreshKey)
    : rawNickname;
  const description = Array.isArray(item.description)
    ? humanizeDescription(normalizeDescriptionLines(item.description), options) ?? []
    : [];

  return nickname && description.length === 3
    ? { style, nickname, description }
    : null;
}

function normalizeDescriptionLines(value: unknown[]) {
  const lines = value
    .filter((line): line is string => typeof line === "string" && Boolean(line.trim()))
    .map((line) => line.trim())
    .slice(0, 3);

  return lines.length === 3 ? lines : null;
}

function humanizeDescription(
  lines: string[] | null,
  options: {
    refreshKey: string | number;
    semanticState: PersonaSemanticState;
    personArchetype?: PersonArchetype;
  },
) {
  if (!lines) return null;

  // const seed = hashText(`${options.refreshKey}-${options.personArchetype?.vibe ?? ""}`);
  // const profile = getHumanizeProfile(options.semanticState, options.personArchetype);
  const processed = lines.map((line) => (
    // preserveStyle() 暂停：避免把简介统一收敛成“更看重 / 越来越 / 已经成习惯”等句式。
    removeAITone(line)
  ));
  const finalLines = processed.slice(0, 3);
  // fallbackDescriptionLine() 暂停：避免空句自动回填固定住宿偏好语料。
  // const finalLines = processed
  //   .map((line, index) => fallbackDescriptionLine(line, seed + index * 29))
  //   .slice(0, 3);

  return finalLines.length === 3 ? finalLines : null;
}

function getHumanizeProfile(state: PersonaSemanticState, archetype?: PersonArchetype) {
  const text = `${archetype?.vibe ?? ""} ${archetype?.speaking ?? ""} ${archetype?.emotionalState ?? ""}`;

  if (state.sharpness >= 0.68 || /嘴替/.test(text)) return "sharp";
  if (state.internetFeeling >= 0.68 || /抽象/.test(text)) return "internet";
  if (state.refinement >= 0.7 || /松弛|柔软/.test(text)) return "soft";
  if (state.masculineFeeling >= 0.68 || /男生/.test(text)) return "casual";
  return "plain";
}

function removeAITone(line: string) {
  let text = line
    .trim()
    .replace(/[。！？!?.]+$/g, "");

  for (const [pattern, replacement] of AI_DESCRIPTION_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }

  for (const [pattern, replacement] of PERSONA_SLOGAN_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }

  text = text
    .replace(/致力于|长期输出|持续输出|全网最/g, "")
    .replace(/\s+/g, "")
    .replace(/，，+/g, "，")
    .replace(/^，|，$/g, "");

  return text;
}

function preserveStyle(text: string, seed: number, profile: string) {
  if (!text) return text;

  let next = text
    .replace(/已经成为习惯/g, "已经成习惯")
    .replace(/会更加关注/g, "会更看重")
    .replace(/越来越关注/g, "越来越看重")
    .replace(/比较喜欢/g, "更喜欢")
    .replace(/不太喜欢/g, "不太爱");

  if (profile === "sharp") {
    next = next
      .replace(/会加一点分/g, "会加分")
      .replace(/不太相信/g, "不太信")
      .replace(/有点不敢住/g, "不太敢住");
  }

  if (profile === "internet") {
    next = next
      .replace(/比较/g, "还挺")
      .replace(/不太敢住/g, "有点劝退");
  }

  if (profile === "soft") {
    next = next.replace(/太新的/g, "太新的");
  }

  if (profile === "casual" && seed % 2 === 0) {
    next = next
      .replace(/已经/g, "")
      .replace(/比较/g, "还挺");
  }

  if (/^(偶尔写点|记点|偶尔记点)$/.test(next)) {
    return "偶尔记点住外面的事";
  }

  return next.slice(0, 32);
}

function fallbackDescriptionLine(line: string, seed: number) {
  const fallbackLines = [
    "现在住外面更看重隔音",
    "网红民宿真的只适合拍照",
    "订房前翻差评已经成习惯",
    "酒店反而越住越顺眼",
    "最近越来越挑住的地方",
  ];
  return line || fallbackLines[Math.abs(seed) % fallbackLines.length];
}

function hashText(text: string) {
  return Array.from(text).reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function shouldReplaceNickname(nickname: string) {
  if (!nickname) return false;
  return /避坑|测评|旅行|旅居|民宿|酒店|住宿|订房|住处|落脚地|小住|住记|日记|观察|研究所|实验室|记录员|前哨|黑板报|小助手|推荐官|指南|攻略|筛选|^我先|^最近|^今天|^晚一点|太软了吧/.test(nickname);
}

function pickNicknameFallback(seed: string | number) {
  const options = TRUE_PERSON_NICKNAME_FALLBACKS;
  const seedText = String(seed);
  const index = Array.from(seedText).reduce((sum, char) => sum + char.charCodeAt(0), 0) % options.length;
  return options[index];
}

function containsBannedPhrase(copy: Pick<AccountCopy, "nickname" | "description">) {
  const text = [copy.nickname, ...copy.description].join(" ");
  return bannedPhrases.some((phrase) => text.includes(phrase));
}

function isTooSimilarToHistory(
  copy: AccountCopy,
  history: HistoryItem[],
  currentCopy?: GeneratedCopy,
) {
  const compareTargets = [
    ...history.filter((item) => !item.style || item.style === copy.style),
    currentCopy
      ? {
          style: copy.style,
          nickname: currentCopy.nickname,
          description: currentCopy.description,
        }
      : null,
  ].filter((item): item is HistoryItem => Boolean(item));

  return compareTargets.some((item) => isTooSimilar(copy, item));
}

function isTooSimilar(a: Pick<AccountCopy, "nickname" | "description">, b: Pick<HistoryItem, "nickname" | "description">) {
  const sameStarts = a.description.filter((line, index) => getStart(line) === getStart(b.description[index] ?? "")).length;
  const sameStructures = a.description.filter((line, index) => getStructure(line) === getStructure(b.description[index] ?? "")).length;
  const sameDescriptions = a.description.filter((line, index) => line === (b.description[index] ?? "")).length;
  const nicknameSame = a.nickname === b.nickname;
  const almostSameStructure = sameStructures === 3 && sameStarts >= 2;

  return nicknameSame || sameDescriptions === 3 || almostSameStructure;
}

function getStart(text: string) {
  return text.trim().slice(0, 2);
}

function getStructure(text: string) {
  return text
    .trim()
    .replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "")
    .replace(/我|你|他|她|它|们|房|住|店|民宿|城市|地方|朋友|旅行/g, "名")
    .replace(/很|更|最|太|不|会|想|能|要|先|再/g, "副")
    .slice(0, 10);
}

function getFallback(style: string, _tone: string): AccountCopy {
  return {
    style,
    nickname: "冰镇杨梅汁",
    description: ["现在住外面更看重隔音", "网红民宿真的只适合拍照", "订房前翻差评已经成习惯"],
  };
}
