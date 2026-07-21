import type { PersonaState } from "../../../lib/personaState";

export type GenerationRules = {
  descriptionLengthRule: string;
};

const defaultGenerationRules: GenerationRules = {
  descriptionLengthRule: "description 必须有3句，长短可以不同",
};

export function buildGenerationRules(_personaState?: PersonaState): GenerationRules {
  return defaultGenerationRules;
}
