export interface ProductRecord {
  title: string;
  desc: string;
  updatedAt?: string;
}

export type ProductMap = Record<string, ProductRecord>;

export type CautionLevel = "normal" | "dikkat" | "alerjen";

export interface IngredientItem {
  name: string;
  category: string;
  meaning: string;
  cautionLevel: CautionLevel | string;
}

export interface IngredientAnalysis {
  summary: string;
  ingredients: IngredientItem[];
  allergens: string[];
  usageAndStorage: string;
  suggestedQuestions: string[];
}

export type AssistantMode = "auto" | "simple" | "expert";
export type ResolvedAssistantMode = "simple" | "expert";

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  isError?: boolean;
  resolvedMode?: ResolvedAssistantMode;
  requestedMode?: AssistantMode;
  sourceQuestion?: string;
}
