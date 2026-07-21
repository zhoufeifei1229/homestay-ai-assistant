import type {
  AccountStarterReport,
  LaunchPlanDay,
  NextAction,
  WritingTemplate,
} from "./types";

export function formatAccountBasics(
  report: AccountStarterReport,
  nicknameVariant = 0,
  bioVariant = 0,
) {
  const nicknameGroups =
    report.homepage.nicknameVariants[nicknameVariant % report.homepage.nicknameVariants.length] ??
    report.homepage.nicknameGroups;
  const bioOptions =
    report.homepage.bioVariants[bioVariant % report.homepage.bioVariants.length] ??
    report.homepage.bioOptions;

  return [
    "账号人格方案",
    "",
    "账号人格",
    `推荐账号形态：${report.homepage.accountShape}`,
    `核心价值：${report.homepage.oneLinePositioning}`,
    `内容记忆点：${report.homepage.memoryPoint}`,
    "",
    "昵称方案",
    ...nicknameGroups.flatMap((group) => [
      `${group.title}：`,
      ...group.items.map((item) => `- ${item}`),
    ]),
    "",
    "简介方案",
    ...bioOptions.map((bio) => `${bio.title}：${bio.text}`),
    "",
    "头像与主页标签",
    ...report.homepage.avatarDirections.map((avatar) => `${avatar.title}：${avatar.text}`),
    "",
    ...report.homepage.tagGroups.map((group) => `${group.title}：${group.items.join(" / ")}`),
  ].join("\n");
}

function getRoutePreset(report: AccountStarterReport) {
  const routeText = [
    report.strategySummary.route,
    report.homepage.accountShape,
    report.accountRoute.positioning,
  ].join(" ");

  if (routeText.includes("避坑")) {
    return {
      ecosystem: "普通人住宿决策生态，适合围绕真实风险、下单前判断和反向提醒形成内容资产。",
      expression: "理性避坑表达，先给明确判断，再补充真实细节和不适合人群。",
      feeling: "用户会觉得这个账号能帮自己少花冤枉钱，适合收藏到订房前再看。",
      tags: ["普通人避坑路线", "理性判断表达", "高收藏决策内容"],
    };
  }

  if (routeText.includes("测评")) {
    return {
      ecosystem: "真实体验测评生态，适合持续拆解住处细节、价格位置和入住感受。",
      expression: "标准化测评表达，用对比、维度和结论让体验变得可判断。",
      feeling: "用户会觉得这个账号足够客观，能在纠结时快速帮自己做取舍。",
      tags: ["真实体验路线", "细节测评表达", "信任型内容"],
    };
  }

  if (routeText.includes("推荐")) {
    return {
      ecosystem: "场景化住宿推荐生态，适合围绕人群、关系和出行场景给选择建议。",
      expression: "朋友式推荐表达，把推荐理由说具体，让用户像问熟人一样做决定。",
      feeling: "用户会觉得这个账号懂自己的出行场景，能直接拿来选住处。",
      tags: ["场景推荐路线", "朋友感表达", "高转化清单内容"],
    };
  }

  return {
    ecosystem: "慢生活居住记录生态，适合长期记录不同城市、街区和住处里的生活状态。",
    expression: "陪伴型记录表达，用过程、感受和细节慢慢建立账号气质。",
    feeling: "用户会觉得这个账号真实、稳定，像在跟着一个人长期住进不同地方。",
    tags: ["慢生活记录路线", "长期陪伴型内容", "情绪氛围向表达"],
  };
}

export function formatAccountStyle(report: AccountStarterReport) {
  const preset = getRoutePreset(report);

  return [
    "账号风格定位",
    `内容生态：${preset.ecosystem}`,
    `表达路线：${preset.expression}`,
    `用户感受：${preset.feeling}`,
    `风格关键词：${preset.tags.join(" / ")}`,
  ].join("\n");
}

export const formatContentDirection = formatAccountStyle;
export const formatStrategySummary = formatContentDirection;
export const formatHomepage = formatAccountBasics;
export const formatAccountRoute = formatContentDirection;
export const formatScore = formatContentDirection;

export function formatLifecyclePlan(report: AccountStarterReport) {
  const preset = getRoutePreset(report);
  const columns = report.columns.slice(0, 3).map((column) => column.title);
  const [coldStart, growth] = report.launchPlan;
  const stages = [
    {
      stage: "冷启动期",
      goal: coldStart?.goal ?? "先让用户知道这个账号为什么值得长期关注。",
      focus: "用人格卡片里的核心价值开场，优先讲清账号会长期解决什么问题。",
      feeling: "用户能快速判断：这个账号是不是和我有关，值不值得先关注。",
    },
    {
      stage: "成长期",
      goal: growth?.goal ?? "用稳定内容标准建立信任，让用户开始重复阅读。",
      focus: `围绕${columns.join("、")}持续更新，让每次内容都服务同一个人格方向。`,
      feeling: "用户会感觉这个账号不是随机发内容，而是有稳定判断和审美。",
    },
    {
      stage: "变现期",
      goal: "把被收藏、被询问最多的内容方向，沉淀成清单、服务或合作入口。",
      focus: "只承接和人格方向一致的需求，不为了变现稀释账号气质。",
      feeling: "用户愿意把选择成本交给这个账号，因为它一直在同一件事上变得更可信。",
    },
    {
      stage: "全阶段",
      goal: "始终保持一个清晰的人格，不频繁摇摆成教程号、合集号或纯种草号。",
      focus: preset.expression,
      feeling: preset.feeling,
    },
  ];

  return [
    "内容方向规划",
    "按账号生命周期理解每个阶段该形成什么用户认知。",
    ...stages.map((item, index) =>
      [
        `${String(index + 1).padStart(2, "0")} ${item.stage}`,
        `当前阶段核心目标：${item.goal}`,
        `内容重点：${item.focus}`,
        `用户感知：${item.feeling}`,
      ].join("\n"),
    ),
  ].join("\n\n");
}

export function formatLaunchPlan(plan: LaunchPlanDay[]) {
  return [
    "起号内容路径",
    "按阶段完成账号认知、信任建立和栏目固定。",
    ...plan.map((item, index) =>
      [
        `${String(index + 1).padStart(2, "0")} ${item.stage}`,
        `目标：${item.goal}`,
        `适合发：${item.suitable.join(" / ")}`,
        `关注点：${item.focus.join("；")}`,
        "示例选题：",
        ...item.examples.map((example) => `- ${example}`),
      ].join("\n"),
    ),
  ].join("\n\n");
}

export function formatTemplates(templates: WritingTemplate[]) {
  return [
    "标准化发文模板",
    ...templates.map(
      (template, index) =>
        `${index + 1}. ${template.title}\n适用场景：${template.scenario}\n内容结构：${template.structure.join(" -> ")}`,
    ),
  ].join("\n\n");
}

export function formatNextActions(actions: NextAction[]) {
  return [
    "下一步行动",
    ...actions.map((action, index) => `${index + 1}. ${action.title}\n说明：${action.description}`),
  ].join("\n");
}

export function formatFullReport(
  report: AccountStarterReport,
  nicknameVariant = 0,
  bioVariant = 0,
) {
  return [
    "账号起号方案",
    "从账号人格到长期内容路径，生成一个更像真实账号的成长方案。",
    "",
    formatAccountBasics(report, nicknameVariant, bioVariant),
    "",
    formatAccountStyle(report),
    "",
    formatLifecyclePlan(report),
  ].join("\n");
}
