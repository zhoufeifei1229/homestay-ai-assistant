import {
  normalizePersonaSemanticDelta,
  type PersonaSemanticDelta,
} from "../../../lib/personaSemanticState";

export type IntentSchema = {
  semanticDelta?: PersonaSemanticDelta;
};

const DEFAULT_API_URL = "https://ark.cn-beijing.volces.com/api/v3/chat/completions";
const DEFAULT_MODEL_ID = "doubao-1-5-pro-32k-250115";
const DEFAULT_INTENT: IntentSchema = { semanticDelta: {} };

const semanticDeltaProperties = {
  sharpness: { type: "number", minimum: -1, maximum: 1 },
  colloquial: { type: "number", minimum: -1, maximum: 1 },
  refinement: { type: "number", minimum: -1, maximum: 1 },
  internetFeeling: { type: "number", minimum: -1, maximum: 1 },
  emotionalDensity: { type: "number", minimum: -1, maximum: 1 },
  lifestyleFeeling: { type: "number", minimum: -1, maximum: 1 },
  looseness: { type: "number", minimum: -1, maximum: 1 },
  realism: { type: "number", minimum: -1, maximum: 1 },
  storytelling: { type: "number", minimum: -1, maximum: 1 },
  masculineFeeling: { type: "number", minimum: -1, maximum: 1 },
  surname: { type: "string" },
};

const intentSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    semanticDelta: {
      type: "object",
      additionalProperties: false,
      properties: semanticDeltaProperties,
    },
  },
};

export async function parseUserIntent(userInput: string): Promise<IntentSchema> {
  const input = userInput.trim();
  if (!input) return DEFAULT_INTENT;

  const apiKey = process.env.DOUBAO_API_KEY;
  const baseUrl = process.env.DOUBAO_BASE_URL || DEFAULT_API_URL;
  const model = process.env.DOUBAO_MODEL || DEFAULT_MODEL_ID;
  if (!apiKey) return fallbackParseUserIntent(input);

  try {
    const response = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 140,
        messages: [
          {
            role: "user",
            content: buildIntentParserPrompt(input),
          },
        ],
      }),
    });

    if (!response.ok) return fallbackParseUserIntent(input);

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    const parsed = typeof content === "string" ? JSON.parse(cleanJsonText(content)) : content;
    return normalizeIntent(parsed);
  } catch {
    return fallbackParseUserIntent(input);
  }
}

function buildIntentParserPrompt(userInput: string) {
  return `把用户输入解析成人格语义增量，范围 -1 到 1；只返回 JSON。
维度：sharpness,colloquial,refinement,internetFeeling,emotionalDensity,lifestyleFeeling,looseness,realism,storytelling,masculineFeeling,surname。
例：有网感一点=>internetFeeling:+0.4,colloquial:+0.3,refinement:-0.2；更毒=>sharpness:+0.5；更像男生=>masculineFeeling:+0.5；简约文艺=>refinement:+0.4,storytelling:+0.3,colloquial:-0.2；我姓周=>surname:"周"。
用户输入：${userInput}`;
}

function normalizeIntent(value: unknown): IntentSchema {
  const raw = value && typeof value === "object" ? value as Partial<IntentSchema> : {};
  const semanticSource = raw.semanticDelta && typeof raw.semanticDelta === "object"
    ? raw.semanticDelta
    : raw;
  const semanticDelta = normalizePersonaSemanticDelta(semanticSource);

  return {
    semanticDelta,
  };
}

function fallbackParseUserIntent(input: string): IntentSchema {
  return normalizeIntent({
    semanticDelta: {
      surname: extractSurname(input),
    },
  });
}

function extractSurname(input: string) {
  const match = input.match(/(?:我姓|姓氏|姓)([\u4e00-\u9fa5]{1,2})/);
  return match?.[1];
}

function cleanJsonText(text: string) {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");
}
