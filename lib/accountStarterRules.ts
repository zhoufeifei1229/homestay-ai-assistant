import type {
  AccountIdentity,
  AppearanceMode,
  ContentColumn,
  ContentStyle,
  MainDirection,
  RiskItem,
  WritingTemplate,
} from "./types";

export const accountIdentities: AccountIdentity[] = [
  "民宿主理人",
  "旅行体验者",
  "民宿代运营",
  "本地生活号",
];

export const appearanceModes: AppearanceMode[] = [
  "真人体验",
  "现场实拍",
  "民宿/酒店资料",
  "攻略信息整理",
];

export const mainDirections: MainDirection[] = [
  "民宿推荐",
  "住宿避坑",
  "周末短途",
  "景点周边",
  "山野度假",
  "城市漫游",
];

export const contentStyles: ContentStyle[] = ["真实避坑", "情绪种草", "攻略干货"];

export const targetUserOptions = [
  "初次到访",
  "情侣出游",
  "朋友结伴",
  "亲子家庭",
  "周末放松",
  "自驾出游",
];

export const styleMatches: Record<MainDirection, ContentStyle[]> = {
  民宿推荐: ["情绪种草", "攻略干货"],
  住宿避坑: ["真实避坑", "攻略干货"],
  周末短途: ["情绪种草", "攻略干货"],
  景点周边: ["攻略干货", "真实避坑"],
  山野度假: ["情绪种草", "攻略干货"],
  城市漫游: ["攻略干货", "情绪种草"],
};

export type MainDirectionRule = {
  accountShape: string;
  keywords: string[];
  nicknamePatterns: string[];
  bioFocus: string;
  tags: string[];
  boundary: string;
  avoid: string;
  columns: string[];
  weeklyAngles: string[];
};

export const mainDirectionRules: Record<MainDirection, MainDirectionRule> = {
  民宿推荐: {
    accountShape: "民宿筛选型账号",
    keywords: ["好住", "适合谁", "房源筛选", "体验感", "场景推荐"],
    nicknamePatterns: ["{destination}好住指南", "{destination}民宿筛选", "{destination}住处推荐", "{destination}民宿观察"],
    bioFocus:
      "整理{destination}值得住、适合不同人群的民宿选择，不只看颜值，也看位置、体验和适合谁。",
    tags: ["{destination}民宿", "民宿推荐", "住宿选择", "场景推荐", "好住指南", "真实体验"],
    boundary: "主要讲民宿适合谁、为什么值得住、什么场景适合、下单前要注意什么。",
    avoid: "不要只做“这家民宿好美”式种草，要给出具体适合人群和选择理由。",
    columns: ["好住筛选", "适合谁系列", "场景住宿", "下单前提醒"],
    weeklyAngles: ["适合谁", "好住标准", "收藏清单", "场景推荐", "反向提醒", "区域搭配", "栏目预告"],
  },
  住宿避坑: {
    accountShape: "匿名避坑型账号",
    keywords: ["避坑", "下单前", "区域选择", "真实体验", "价格位置", "反向提醒"],
    nicknamePatterns: ["{destination}住宿避坑指南", "{destination}住哪儿不踩坑", "{destination}订房前必看", "{destination}住宿筛选笔记"],
    bioFocus: "帮你判断{destination}住哪里、怎么选、不踩坑，整理订房前必须确认的关键细节。",
    tags: ["{destination}住宿", "住宿避坑", "订房前必看", "区域选择", "真实体验", "少踩坑"],
    boundary: "主要讲订房判断、区域选择、价格位置、房间细节、真实体验复盘和反向提醒。",
    avoid: "不要只发精修美图，也不要只说优点，要明确哪些情况不适合。",
    columns: ["订房前必看", "区域避坑", "价格位置判断", "真实体验复盘"],
    weeklyAngles: ["踩坑问题", "区域选择", "收藏清单", "人群避坑", "反向提醒", "路线区域", "栏目预告"],
  },
  周末短途: {
    accountShape: "周末逃离型账号",
    keywords: ["2天1夜", "周末不折腾", "短途放松", "自驾", "轻行程", "低压力"],
    nicknamePatterns: ["周末去{destination}", "{destination}短途放松指南", "{destination}2天1夜计划", "{destination}周末不折腾路线"],
    bioFocus: "整理适合周末放松的{destination}短途住宿和路线，帮你少做攻略、轻松出发。",
    tags: ["周末短途", "2天1夜", "周末放松", "自驾出游", "不折腾路线", "{destination}周边"],
    boundary: "主要讲两天一夜路线、住宿选择、交通时间、轻行程安排和周末放松场景。",
    avoid: "不要把行程排太满，也不要做复杂长线攻略。",
    columns: ["2天1夜路线", "不折腾住宿", "自驾短途", "周末放松清单"],
    weeklyAngles: ["破冰路线", "时间痛点", "收藏路线", "场景短途", "反向避坑", "交通住宿", "栏目预告"],
  },
  景点周边: {
    accountShape: "景区住宿筛选型账号",
    keywords: ["景点附近", "步行可达", "交通方便", "晚上回程", "游玩效率", "景区住宿避坑"],
    nicknamePatterns: ["{destination}景点边住哪儿", "{destination}景区住宿指南", "{destination}近景点好住处", "{destination}景点周边避坑"],
    bioFocus: "帮你判断{destination}景点周边哪里更好住，整理交通、步行距离、晚上回程和住宿避坑。",
    tags: ["景点周边", "景区住宿", "步行可达", "交通方便", "晚上回程", "{destination}旅行"],
    boundary: "主要讲景点附近是否真的方便、步行距离、交通、晚上回住处、安全感和景区周边避坑。",
    avoid: "不要默认“离景点近就好”，要解释实际便利性和体验成本。",
    columns: ["景点边住哪儿", "步行可达判断", "晚上回程", "景区周边避坑"],
    weeklyAngles: ["距离误区", "交通痛点", "收藏判断", "人群效率", "反向避坑", "回程路线", "栏目预告"],
  },
  山野度假: {
    accountShape: "山野放空型账号",
    keywords: ["山居", "放空", "安静", "自然", "疗愈", "短住", "自驾", "慢节奏"],
    nicknamePatterns: ["{destination}山野住处", "{destination}放空指南", "周末逃去{destination}", "{destination}山居地图"],
    bioFocus: "整理{destination}适合放空、发呆和短住的山野民宿，适合周末逃离、情侣放松和自驾小住。",
    tags: ["山野度假", "山居民宿", "周末放空", "自驾短途", "安静住处", "自然感住宿"],
    boundary: "主要讲安静度、自然感、交通难度、房间视野、周边体验和适合放空的人群。",
    avoid: "不要只讲氛围，要提醒交通、餐饮、天气和实际入住便利性。",
    columns: ["山野住处", "放空路线", "自驾小住", "安静度观察"],
    weeklyAngles: ["放空需求", "交通餐饮", "收藏清单", "情侣放松", "反向提醒", "自驾路线", "栏目预告"],
  },
  城市漫游: {
    accountShape: "本地漫游型账号",
    keywords: ["街区", "慢逛", "本地生活", "咖啡小店", "城市日常", "不赶景点"],
    nicknamePatterns: ["{destination}慢游地图", "{destination}街区漫游", "{destination}本地生活指南", "慢慢逛{destination}"],
    bioFocus: "整理{destination}适合慢慢逛、慢慢住的街区和住宿选择，不赶景点，更关注城市日常感。",
    tags: ["城市漫游", "街区指南", "本地生活", "慢旅行", "城市住宿", "{destination}慢游"],
    boundary: "主要讲街区选择、城市生活感、住宿区域、步行体验、咖啡小店和慢旅行路线。",
    avoid: "不要做大而全景点攻略，要保持街区感和生活感。",
    columns: ["街区漫游", "慢逛路线", "城市住宿地图", "本地观察"],
    weeklyAngles: ["街区破冰", "选择痛点", "收藏清单", "人群慢游", "反向提醒", "一日路线", "栏目预告"],
  },
};

export const archetypeRules = [
  {
    name: "本地朋友型",
    keywords: ["城市漫游", "攻略干货", "初次到访", "本地生活号"],
    reason: "适合像懂本地节奏的朋友，用轻松但有判断力的方式帮新手少走弯路。",
    tone: "多用第一视角、路线建议和口语化提醒，让内容像朋友发来的私藏清单。",
    avoid: "不建议一上来做过度宏大的城市百科，容易失去亲近感和记忆点。",
  },
  {
    name: "真实避坑型",
    keywords: ["住宿避坑", "真实避坑", "现场实拍", "攻略信息整理", "初次到访"],
    reason: "适合建立一个敢讲细节的避坑型账号，突出判断、筛选和真实体验。",
    tone: "表达要直接、具体、带证据，重点讲谁适合、谁不适合、为什么。",
    avoid: "不建议只做情绪化种草，否则会削弱账号最重要的可信度。",
  },
  {
    name: "周末逃离型",
    keywords: ["周末短途", "山野度假", "周末放松", "自驾出游", "情绪种草"],
    reason: "适合承接周末放松需求，帮用户快速进入低压力出行状态。",
    tone: "用场景感、时间安排和低压力表达，突出两天一夜也能恢复能量。",
    avoid: "不建议把内容做得太硬核复杂，路线过满会和放松心智冲突。",
  },
  {
    name: "审美体验型",
    keywords: ["民宿推荐", "情绪种草", "真人体验", "现场实拍", "山野度假"],
    reason: "适合用审美、体验和真实观察建立吸引力，让住宿和目的地更有画面感。",
    tone: "保留个人感受，强调光线、空间、窗景和慢下来的瞬间。",
    avoid: "不建议只堆漂亮形容词，缺少位置和适合人群会影响转化。",
  },
  {
    name: "专业筛选型",
    keywords: ["民宿代运营", "民宿推荐", "攻略干货", "景点周边"],
    reason: "适合突出筛选能力，帮助用户从大量住宿和目的地信息里快速做决定。",
    tone: "用清晰标准、对比维度和结论先行的表达，让用户感到省心可靠。",
    avoid: "不建议过度拟人或情绪化，专业筛选型最怕标准不清和推荐理由空泛。",
  },
] as const;

export const avatarSuggestions: Record<AppearanceMode, string> = {
  真人体验: "自然生活照、旅行场景照或真实体验照，突出我亲测、我住过、我的路线。",
  现场实拍: "背影、手部、窗边、行李箱、城市街景或房间角落，突出第一视角和实拍观察。",
  "民宿/酒店资料": "房间局部、窗景、公共区、目的地元素或品牌化 Logo，突出房间信息和预订前提醒。",
  攻略信息整理: "简洁文字 Logo、地图元素、城市符号或清单感视觉，突出区域判断和对比分析。",
};

export const columnRules: Record<MainDirection, string[]> = Object.fromEntries(
  Object.entries(mainDirectionRules).map(([direction, rule]) => [direction, rule.columns]),
) as Record<MainDirection, string[]>;

export const baseRisks: RiskItem[] = [
  {
    title: "账号记忆点风险",
    description: "如果账号只说好看、舒服、值得去，用户很难记住你和其他账号的区别。",
    suggestion: "给账号固定一个判断标准，比如适合谁、适合什么场景、什么情况不推荐。",
  },
  {
    title: "内容同质化风险",
    description: "热门目的地内容容易变成相似标题、相似滤镜、相似结论。",
    suggestion: "每篇内容加入明确选择理由和反向提醒，例如不适合谁、什么季节不建议去。",
  },
  {
    title: "信任感不足风险",
    description: "冷启动阶段缺少历史作品和用户反馈，单纯种草容易被当成普通广告。",
    suggestion: "优先发布可验证信息，包括位置、交通、价格区间、真实细节和避坑提醒。",
  },
  {
    title: "选题持续性风险",
    description: "如果栏目只依赖灵感，前几天容易高产，后面会迅速断更。",
    suggestion: "提前固定 3-4 个栏目，每个栏目准备可复用选题，先保证连续发布。",
  },
];

export const writingTemplates: WritingTemplate[] = [
  {
    title: "住宿避坑型",
    scenario: "适合讲住宿、区域、价格和下单前提醒。",
    structure: ["先给结论", "说明适合人群", "列出避坑点", "给出替代建议"],
    example: "先说结论：这类住宿更适合想安静放松的人，不太适合高频逛景点的人。",
  },
  {
    title: "场景推荐型",
    scenario: "适合情侣、亲子、朋友结伴、周末放松等明确场景。",
    structure: ["锁定场景", "描述需求", "给出选择标准", "提醒不适合情况"],
    example: "如果你是周末和朋友来放松，优先选公共区舒服、周边吃饭方便的地方。",
  },
  {
    title: "周末路线型",
    scenario: "适合两天一夜、城市周边、自驾短途内容。",
    structure: ["标明时间成本", "安排 Day 1 / Day 2", "注明住宿区域", "提醒交通坑点"],
    example: "周六上午出发，中午到达后先入住休息，下午安排低强度目的地。",
  },
];

export function createColumns(direction: MainDirection, destination: string): ContentColumn[] {
  return mainDirectionRules[direction].columns.map((title) => ({
    title,
    purpose: `用「${title}」稳定承接${destination}相关需求，让用户快速判断内容是否适合自己。`,
    examples: [
      `${destination}${title}：初次到访怎么选不绕路`,
      `${destination}${title}：哪些情况不建议跟风`,
    ],
  }));
}
