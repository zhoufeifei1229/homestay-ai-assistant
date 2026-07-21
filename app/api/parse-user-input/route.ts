import { NextResponse } from "next/server";

type StructuredParams = {
  style: "测评" | "避坑" | "推荐" | "记录";
  tone: "真实" | "网感" | "文艺" | "理性";
};

type ParsedIntent = {
  intent: "generate" | "refine" | "refresh";
  params: Partial<StructuredParams>;
};

const DEFAULT_API_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions";
const DEFAULT_MODEL_ID = "doubao-1-5-pro-32k-250115";

const defaultParams: StructuredParams = {
  style: "测评",
  tone: "真实",
};

const promptTemplate = (input: string) => `请分析用户输入，并返回JSON：

intent（必须返回）：
- generate（生成新方案）
- refine（优化当前方案）
- refresh（换一批）

params（可选）：
style（账号类型）：
- 避坑
- 测评
- 推荐
- 记录

tone（表达风格）：
- 真实
- 网感
- 文艺
- 理性

要求：
1. 必须判断 intent
2. params 尽量提取（没有可为空）
3. 做语义归类（不要原样输出用户话）
4. 只返回JSON，不要解释

用户输入：
${input}`;

const legacyPromptTemplate = (input: string) => `请将用户输入归类为结构化参数：

style（账号类型）：
- 避坑
- 测评
- 推荐
- 记录

tone（表达风格）：
- 真实
- 网感
- 文艺
- 理性

要求：
1. 选择最接近的分类
2. 如果不明确，做合理推测
3. 只返回JSON，不要解释

用户输入：
${input}`;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { input?: string };
  const input = body.input?.trim() ?? "";

  if (!input) {
    return NextResponse.json({ intent: "generate", params: defaultParams });
  }

  const apiKey = process.env.DOUBAO_API_KEY;
  const baseUrl = process.env.DOUBAO_BASE_URL || DEFAULT_API_URL;
  const model = process.env.DOUBAO_MODEL || DEFAULT_MODEL_ID;

  if (!apiKey) {
    return NextResponse.json(fallbackParseUserIntent(input));
  }

  try {
    const response = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: promptTemplate(input),
          },
        ],
        temperature: 0,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) return NextResponse.json(fallbackParseUserIntent(input));

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    const parsed = typeof content === "string" ? JSON.parse(content) : content;

    return NextResponse.json(normalizeIntent(parsed));
  } catch {
    return NextResponse.json(fallbackParseUserIntent(input));
  }
}

function fallbackParseUserIntent(rawInput: string): ParsedIntent {
  const params = fallbackParseParams(rawInput);
  const hasParams = Boolean(params.style || params.tone);
  const intent = /换一批|再来|换个|刷新|重新来一组|另一个|另一版/.test(rawInput)
    ? "refresh"
    : /生成|做一个|帮我做|新方案|起号/.test(rawInput)
      ? "generate"
      : "refine";

  return {
    intent: hasParams ? intent : intent || "refine",
    params,
  };
}

function fallbackParseParams(rawInput: string): Partial<StructuredParams> {
  return {
    style: rawInput.includes("避坑") || rawInput.includes("踩雷")
      ? "避坑"
      : rawInput.includes("推荐") || rawInput.includes("种草") || rawInput.includes("情绪种草")
        ? "推荐"
        : rawInput.includes("记录") || rawInput.includes("日常") || rawInput.includes("本地生活")
          ? "记录"
          : rawInput.includes("测评") || rawInput.includes("亲测") || rawInput.includes("真人出镜") || rawInput.includes("真人体验")
            ? "测评"
            : undefined,
    tone: rawInput.includes("网感") || rawInput.includes("年轻") || rawInput.includes("说人话")
      ? "网感"
      : rawInput.includes("文艺") || rawInput.includes("简约") || rawInput.includes("慢生活")
        ? "文艺"
        : rawInput.includes("理性") || rawInput.includes("客观") || rawInput.includes("清单") || rawInput.includes("攻略") || rawInput.includes("干货")
          ? "理性"
          : rawInput.includes("真实") || rawInput.includes("避坑") || rawInput.includes("测评")
            ? "真实"
            : undefined,
  };
}

function normalizeIntent(value: Partial<ParsedIntent>): ParsedIntent {
  const intents: ParsedIntent["intent"][] = ["generate", "refine", "refresh"];
  return {
    intent: value.intent && intents.includes(value.intent) ? value.intent : "refine",
    params: normalizePartialParams(value.params ?? {}),
  };
}

function normalizePartialParams(params: Partial<StructuredParams>): Partial<StructuredParams> {
  const styles: StructuredParams["style"][] = ["测评", "避坑", "推荐", "记录"];
  const tones: StructuredParams["tone"][] = ["真实", "网感", "文艺", "理性"];

  return {
    style: params.style && styles.includes(params.style) ? params.style : undefined,
    tone: params.tone && tones.includes(params.tone) ? params.tone : undefined,
  };
}
