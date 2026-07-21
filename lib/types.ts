export type AccountIdentity =
  | "民宿主理人"
  | "旅行体验者"
  | "民宿代运营"
  | "本地生活号";

export type AppearanceMode =
  | "真人体验"
  | "现场实拍"
  | "民宿/酒店资料"
  | "攻略信息整理";

export type MainDirection =
  | "民宿推荐"
  | "住宿避坑"
  | "周末短途"
  | "景点周边"
  | "山野度假"
  | "城市漫游";

export type ContentStyle = "真实避坑" | "情绪种草" | "攻略干货";

export interface AccountStarterInput {
  identity: AccountIdentity;
  appearanceMode: AppearanceMode;
  destination: string;
  mainDirection: MainDirection;
  targetUsers: string[];
  contentStyle: ContentStyle;
}

export interface ScoreDimension {
  label: string;
  score: number;
  reason: string;
}

export interface RiskItem {
  title: string;
  description: string;
  suggestion: string;
}

export interface ContentColumn {
  title: string;
  purpose: string;
  examples: string[];
}

export interface LaunchPlanDay {
  stage: string;
  goal: string;
  suitable: string[];
  focus: string[];
  examples: string[];
}

export interface NextAction {
  title: string;
  description: string;
}

export interface TextGroup {
  title: string;
  items: string[];
}

export interface TextOption {
  title: string;
  text: string;
}

export interface AccountHomepageCard {
  id: string;
  styleLabel: string;
  nickname: string;
  hook: string;
  description: string[];
}

export interface WritingTemplate {
  title: string;
  scenario: string;
  structure: string[];
  example: string;
}

export interface WorkflowSummary {
  route: string;
  problem: string;
  priority: string;
  basis: string;
  note: string;
}

export interface AccountRoute {
  positioning: string;
  boundary: string;
  avoid: string;
}

export interface AccountStarterReport {
  totalScore: number;
  scoreSummary: string;
  scoreDimensions: ScoreDimension[];
  strategySummary: WorkflowSummary;
  accountRoute: AccountRoute;
  archetype: {
    name: string;
    reason: string;
    tone: string;
    avoid: string;
  };
  homepage: {
    positioning: string;
    accountShape: string;
    oneLinePositioning: string;
    memoryPoint: string;
    nicknames: string[];
    nicknameGroups: TextGroup[];
    nicknameVariants: TextGroup[][];
    avatarSuggestion: string;
    avatarDirections: TextOption[];
    bios: {
      clear: string;
      emotional: string;
      professional: string;
    };
    bioOptions: TextOption[];
    bioVariants: TextOption[][];
    tags: string[];
    tagGroups: TextGroup[];
    accountCards: AccountHomepageCard[];
  };
  risks: RiskItem[];
  columns: ContentColumn[];
  launchPlan: LaunchPlanDay[];
  templates: WritingTemplate[];
  nextActions: NextAction[];
}
