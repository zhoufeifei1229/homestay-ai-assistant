import type { PersonaDimensionUpdate } from "./personaState";

export type PersonaSemanticState = {
  sharpness: number;
  colloquial: number;
  refinement: number;
  internetFeeling: number;
  emotionalDensity: number;
  lifestyleFeeling: number;
  looseness: number;
  realism: number;
  storytelling: number;
  masculineFeeling: number;
  surname?: string;
};

export type PersonaSemanticDelta = Partial<Omit<PersonaSemanticState, "surname">> & {
  surname?: string;
};

export type PersonaRoute = {
  nicknameStyle: string;
  sentenceStyle: string;
};

const semanticKeys: Array<keyof Omit<PersonaSemanticState, "surname">> = [
  "sharpness",
  "colloquial",
  "refinement",
  "internetFeeling",
  "emotionalDensity",
  "lifestyleFeeling",
  "looseness",
  "realism",
  "storytelling",
  "masculineFeeling",
];

export const defaultPersonaSemanticState: PersonaSemanticState = {
  sharpness: 0.45,
  colloquial: 0.5,
  refinement: 0.5,
  internetFeeling: 0.45,
  emotionalDensity: 0.45,
  lifestyleFeeling: 0.5,
  looseness: 0.5,
  realism: 0.6,
  storytelling: 0.45,
  masculineFeeling: 0.5,
};

export function buildInitialPersonaSemanticState(tone?: string): PersonaSemanticState {
  const base = defaultPersonaSemanticState;

  if (tone === "网感") {
    return normalizePersonaSemanticState({
      ...base,
      colloquial: 0.75,
      internetFeeling: 0.8,
      refinement: 0.35,
      looseness: 0.65,
    });
  }

  if (tone === "文艺") {
    return normalizePersonaSemanticState({
      ...base,
      refinement: 0.78,
      storytelling: 0.7,
      emotionalDensity: 0.42,
      colloquial: 0.35,
    });
  }

  if (tone === "理性") {
    return normalizePersonaSemanticState({
      ...base,
      refinement: 0.65,
      realism: 0.75,
      emotionalDensity: 0.3,
      looseness: 0.32,
    });
  }

  return normalizePersonaSemanticState(base);
}

export function normalizePersonaSemanticState(value: unknown): PersonaSemanticState {
  const raw = value && typeof value === "object" ? value as Partial<PersonaSemanticState> : {};
  const state = { ...defaultPersonaSemanticState };

  for (const key of semanticKeys) {
    state[key] = clamp01(typeof raw[key] === "number" ? raw[key] : state[key]);
  }

  if (typeof raw.surname === "string" && raw.surname.trim()) {
    state.surname = raw.surname.trim().slice(0, 2);
  }

  return state;
}

export function normalizePersonaSemanticDelta(value: unknown): PersonaSemanticDelta {
  const raw = value && typeof value === "object" ? value as Partial<PersonaSemanticDelta> : {};
  const delta: PersonaSemanticDelta = {};

  for (const key of semanticKeys) {
    if (typeof raw[key] === "number" && Number.isFinite(raw[key])) {
      delta[key] = clamp(raw[key], -1, 1);
    }
  }

  if (typeof raw.surname === "string" && raw.surname.trim()) {
    delta.surname = raw.surname.trim().slice(0, 2);
  }

  return delta;
}

export function mergePersonaSemanticState(
  previousState: PersonaSemanticState | undefined,
  delta: PersonaSemanticDelta | undefined,
): PersonaSemanticState {
  const state = normalizePersonaSemanticState(previousState);
  const update = normalizePersonaSemanticDelta(delta);

  for (const key of semanticKeys) {
    if (typeof update[key] === "number") {
      state[key] = clamp01(state[key] + update[key]);
    }
  }

  if (update.surname) state.surname = update.surname;

  return state;
}

export function semanticStateToPersonaDimensionUpdate(state: PersonaSemanticState): PersonaDimensionUpdate {
  const update: PersonaDimensionUpdate = {};

  if (state.sharpness >= 0.68) update.sharpness = "high";
  if (state.sharpness <= 0.32) update.sharpness = "low";
  if (state.colloquial >= 0.68) update.colloquialLevel = "high";
  if (state.colloquial <= 0.32) update.colloquialLevel = "low";
  if (state.internetFeeling >= 0.68) update.internetFeeling = "high";
  if (state.internetFeeling <= 0.32) update.internetFeeling = "low";
  if (state.lifestyleFeeling >= 0.68) update.lifestyleFeeling = "high";
  if (state.lifestyleFeeling <= 0.32) update.lifestyleFeeling = "low";
  if (state.emotionalDensity >= 0.68) update.emotionLevel = "high";
  if (state.emotionalDensity <= 0.32) update.emotionLevel = "low";
  if (state.refinement >= 0.72) update.gentleness = "high";
  if (state.refinement <= 0.28) update.gentleness = "low";
  if (state.looseness >= 0.72) update.expressionDensity = "normal";
  if (state.looseness <= 0.28) update.expressionDensity = "simple";
  if (state.masculineFeeling >= 0.68) update.genderTone = "male";
  if (state.masculineFeeling <= 0.32) update.genderTone = "female";

  return update;
}

export function routePersonaSemanticState(state: PersonaSemanticState): PersonaRoute {
  return {
    nicknameStyle: nicknameStyleRouter(state),
    sentenceStyle: sentenceStyleRouter(state),
  };
}

export function formatPersonaRouteForPrompt(route: PersonaRoute, state: PersonaSemanticState) {
  return [
    `nicknameStyle=${route.nicknameStyle}`,
    `sentenceStyle=${route.sentenceStyle}`,
    `sharpness=${state.sharpness.toFixed(2)}`,
    `internet=${state.internetFeeling.toFixed(2)}`,
    `masculine=${state.masculineFeeling.toFixed(2)}`,
    state.surname ? `昵称尽量自然包含“${state.surname}”` : "",
  ].filter(Boolean).join("; ");
}

function nicknameStyleRouter(state: PersonaSemanticState) {
  return state.internetFeeling >= 0.68
    ? "internet"
    : state.refinement >= 0.7
      ? "poetic"
      : state.sharpness >= 0.68
        ? "sharp"
        : "human";
}

function sentenceStyleRouter(state: PersonaSemanticState) {
  return state.internetFeeling >= 0.68 || state.colloquial >= 0.68
    ? "internet"
    : state.refinement >= 0.7
      ? "poetic"
      : state.sharpness >= 0.68 || state.masculineFeeling >= 0.68
        ? "sharp"
        : "natural";
}

function clamp01(value: number) {
  return clamp(value, 0, 1);
}

function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
