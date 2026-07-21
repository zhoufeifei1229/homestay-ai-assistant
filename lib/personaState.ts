export type PersonaState = {
  genderTone?: "male" | "female" | "neutral";
  emotionLevel?: "low" | "medium" | "high";
  colloquialLevel?: "low" | "medium" | "high";
  internetFeeling?: "low" | "medium" | "high";
  lifestyleFeeling?: "low" | "medium" | "high";
  sharpness?: "low" | "medium" | "high";
  gentleness?: "low" | "medium" | "high";
  expressionDensity?: "simple" | "normal" | "rich";
};

export type PersonaDimensionUpdate = Partial<PersonaState>;

type IntentLike = {
  descriptionLength?: "short" | "medium";
  emotionLevel?: "low" | "medium" | "high";
  colloquialLevel?: "low" | "medium" | "high";
  humanFeeling?: boolean;
  reduceMarketing?: boolean;
  reduceAIGeneration?: boolean;
  moreLifeStyle?: boolean;
  moreSharp?: boolean;
  moreGentle?: boolean;
  moreHumorous?: boolean;
  moreInternetFeeling?: boolean;
  maleTone?: boolean;
  femaleTone?: boolean;
};

export function intentToPersonaDimensionUpdate(intent?: IntentLike): PersonaDimensionUpdate {
  if (!intent) return {};

  const update: PersonaDimensionUpdate = {};

  if (intent.descriptionLength === "short") update.expressionDensity = "simple";
  if (intent.descriptionLength === "medium") update.expressionDensity = "normal";
  if (intent.emotionLevel) update.emotionLevel = intent.emotionLevel;
  if (intent.colloquialLevel) update.colloquialLevel = intent.colloquialLevel;
  if (intent.humanFeeling) {
    update.lifestyleFeeling = "medium";
    update.colloquialLevel = update.colloquialLevel ?? "medium";
  }
  if (intent.reduceMarketing) {
    update.emotionLevel = update.emotionLevel ?? "low";
    update.expressionDensity = update.expressionDensity ?? "simple";
  }
  if (intent.reduceAIGeneration) {
    update.lifestyleFeeling = update.lifestyleFeeling ?? "medium";
    update.expressionDensity = update.expressionDensity ?? "simple";
  }
  if (intent.moreLifeStyle) update.lifestyleFeeling = "high";
  if (intent.moreSharp) update.sharpness = "high";
  if (intent.moreGentle) update.gentleness = "high";
  if (intent.moreHumorous) {
    update.colloquialLevel = "high";
    update.internetFeeling = update.internetFeeling ?? "medium";
  }
  if (intent.moreInternetFeeling) {
    update.internetFeeling = "high";
    update.colloquialLevel = "high";
  }
  if (intent.maleTone) update.genderTone = "male";
  if (intent.femaleTone) update.genderTone = "female";

  return update;
}

export function mergePersonaState(
  previousState: PersonaState | undefined,
  update: PersonaDimensionUpdate,
): PersonaState {
  return normalizePersonaState({
    ...normalizePersonaState(previousState),
    ...removeUndefined(update),
  });
}

export function normalizePersonaState(value: unknown): PersonaState {
  const raw = value && typeof value === "object" ? value as PersonaState : {};
  const state: PersonaState = {};

  if (raw.genderTone === "male" || raw.genderTone === "female" || raw.genderTone === "neutral") {
    state.genderTone = raw.genderTone;
  }

  if (isLevel(raw.emotionLevel)) state.emotionLevel = raw.emotionLevel;
  if (isLevel(raw.colloquialLevel)) state.colloquialLevel = raw.colloquialLevel;
  if (isLevel(raw.internetFeeling)) state.internetFeeling = raw.internetFeeling;
  if (isLevel(raw.lifestyleFeeling)) state.lifestyleFeeling = raw.lifestyleFeeling;
  if (isLevel(raw.sharpness)) state.sharpness = raw.sharpness;
  if (isLevel(raw.gentleness)) state.gentleness = raw.gentleness;

  if (
    raw.expressionDensity === "simple"
    || raw.expressionDensity === "normal"
    || raw.expressionDensity === "rich"
  ) {
    state.expressionDensity = raw.expressionDensity;
  }

  return state;
}

export function formatPersonaStateForContext(state: PersonaState) {
  const lines: string[] = [];

  if (state.genderTone) lines.push(`性别语气：${state.genderTone}`);
  if (state.emotionLevel) lines.push(`情绪浓度：${state.emotionLevel}`);
  if (state.colloquialLevel) lines.push(`口语程度：${state.colloquialLevel}`);
  if (state.internetFeeling) lines.push(`网感程度：${state.internetFeeling}`);
  if (state.lifestyleFeeling) lines.push(`生活感：${state.lifestyleFeeling}`);
  if (state.sharpness) lines.push(`锐度：${state.sharpness}`);
  if (state.gentleness) lines.push(`温柔度：${state.gentleness}`);
  if (state.expressionDensity) lines.push(`表达密度：${state.expressionDensity}`);

  return lines.length ? lines.join(" / ") : "未建立";
}

function isLevel(value: unknown): value is "low" | "medium" | "high" {
  return value === "low" || value === "medium" || value === "high";
}

function removeUndefined<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined),
  ) as T;
}
