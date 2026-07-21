import {
  archetypeRules,
  avatarSuggestions,
  baseRisks,
  createColumns,
  mainDirectionRules,
  styleMatches,
  writingTemplates,
} from "./accountStarterRules";
import {
  buildAvatarDirectionsFromSkill,
  buildBioOptionsFromSkill,
  buildNicknameGroupsFromSkill,
} from "./accountStarterSkillTemplates";
import type {
  AccountRoute,
  AccountStarterInput,
  AccountStarterReport,
  AppearanceMode,
  ContentStyle,
  LaunchPlanDay,
  MainDirection,
  ScoreDimension,
  TextGroup,
  TextOption,
  WorkflowSummary,
  WritingTemplate,
} from "./types";

const clamp = (value: number) => Math.max(0, Math.min(100, value));
const normalizeDestination = (destination: string) =>
  destination.trim() ? destination.trim() : "你的目的地";
const fillDestination = (text: string, destination: string) =>
  text.replaceAll("{destination}", destination);

const isDirectionStyleMatch = (
  mainDirection: MainDirection,
  contentStyle: ContentStyle,
) => styleMatches[mainDirection].includes(contentStyle);

const contentSourceTendency: Record<AppearanceMode, string> = {
  真人体验: "内容要多用我亲测、我住过、我的路线和真实感受。",
  现场实拍: "内容要多用第一视角、现场画面、实拍观察和入住细节。",
  "民宿/酒店资料": "内容要多用房间信息、位置价格、服务配套和预订前提醒。",
  攻略信息整理: "内容要多用区域判断、避坑清单、路线规划和对比分析。",
};

const subjectStance: Record<
  AccountStarterInput["identity"],
  { tone: string; avoid: string }
> = {
  民宿主理人: {
    tone: "用主理人视角补充房源细节、服务体验和周边熟悉度。",
    avoid: "避免硬广口吻，少讲自夸，多讲用户怎么判断。",
  },
  旅行体验者: {
    tone: "用亲测体验、真实路线和个人感受建立可信度。",
    avoid: "避免没有体验依据的泛推荐。",
  },
  民宿代运营: {
    tone: "用多房源筛选、场景包装和转化判断体现专业度。",
    avoid: "避免商家口吻太重，要站在用户选择角度说话。",
  },
  本地生活号: {
    tone: "用本地信息密度、区域熟悉度和长期整理建立账号价值。",
    avoid: "避免做泛旅游百科，要保留本地判断和区域细节。",
  },
};

const targetUserAngles: Record<string, string> = {
  初次到访: "第一次来怎么选、少踩坑、快速判断",
  情侣出游: "氛围、舒适、拍照、安静、适合两个人",
  朋友结伴: "性价比、公共空间、热闹、吃喝方便",
  亲子家庭: "安全、便利、空间、周边配套",
  周末放松: "不折腾、慢节奏、放空、轻行程",
  自驾出游: "停车、路程、周边路线、可达性",
};

function calculateTotalScore(input: AccountStarterInput) {
  let score = 65;

  if (input.destination.trim()) score += 8;
  if (input.targetUsers.length >= 2 && input.targetUsers.length <= 4) score += 10;
  if (isDirectionStyleMatch(input.mainDirection, input.contentStyle)) score += 8;
  score += 9;

  if (input.targetUsers.length > 5) score -= 8;
  if (input.targetUsers.length === 0) score -= 10;

  return clamp(score);
}

function calculateDimensions(input: AccountStarterInput): ScoreDimension[] {
  const directionMatch = isDirectionStyleMatch(input.mainDirection, input.contentStyle);
  const targetCount = input.targetUsers.length;

  return [
    {
      label: "定位清晰度",
      score: clamp(56 + (input.destination.trim() ? 16 : 0) + 12 + 10),
      reason: input.destination.trim()
        ? "目的地和主打方向已经形成基础识别。"
        : "主打方向明确，但目的地仍需补齐。",
    },
    {
      label: "人群明确度",
      score: clamp(targetCount === 0 ? 46 : targetCount <= 4 ? 84 + targetCount * 2 : 68),
      reason:
        targetCount >= 2 && targetCount <= 4
          ? "目标用户数量适中，利于冷启动阶段聚焦表达。"
          : "目标用户需要收窄到 2-4 类，方便形成稳定内容判断。",
    },
    {
      label: "内容持续性",
      score: clamp(66 + (directionMatch ? 16 : 4) + (input.contentStyle === "攻略干货" ? 8 : 0)),
      reason: directionMatch
        ? "主打方向和内容风格匹配，栏目可以持续拆分。"
        : "方向和表达风格略有错位，后续选题需要更明确的栏目约束。",
    },
    {
      label: "差异化程度",
      score: clamp(58 + 10 + (input.contentStyle === "真实避坑" ? 10 : 6) + 8),
      reason: "内容来源、内容风格和账号主体共同决定用户能否快速记住你。",
    },
  ];
}

function pickArchetype(input: AccountStarterInput) {
  const signals = [
    input.identity,
    input.appearanceMode,
    input.mainDirection,
    input.contentStyle,
    ...input.targetUsers,
  ];

  return archetypeRules
    .map((rule) => ({
      ...rule,
      score: rule.keywords.reduce(
        (total, keyword) => total + (signals.includes(keyword) ? 1 : 0),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score)[0];
}

function createRouteName(input: AccountStarterInput) {
  return mainDirectionRules[input.mainDirection].accountShape;
}

function createStrategySummary(
  input: AccountStarterInput,
  destination: string,
  routeName: string,
): WorkflowSummary {
  const targetText = input.targetUsers.length ? input.targetUsers.join("、") : "暂未选择目标用户";

  return {
    route: routeName,
    problem: `帮${targetText}快速判断${destination}${input.mainDirection}怎么选。`,
    priority: "先完成账号基础包装 -> 再发破冰内容 -> 最后沉淀稳定栏目。",
    basis: `${input.identity} / ${input.appearanceMode} / ${destination} / ${input.mainDirection} / ${targetText} / ${input.contentStyle}`,
    note: "破冰期优先让用户知道你解决什么问题，再逐步形成标准化输出。",
  };
}

function createAccountRoute(
  input: AccountStarterInput,
  destination: string,
): AccountRoute {
  const rule = mainDirectionRules[input.mainDirection];

  return {
    positioning: `${destination}${input.mainDirection}起号账号`,
    boundary: `${rule.boundary}${contentSourceTendency[input.appearanceMode]}${subjectStance[input.identity].tone}`,
    avoid: `${rule.avoid}${subjectStance[input.identity].avoid}`,
  };
}

function buildNicknames(input: AccountStarterInput, destination: string) {
  const rule = mainDirectionRules[input.mainDirection];
  return rule.nicknamePatterns.map((pattern) => fillDestination(pattern, destination));
}

function buildBios(input: AccountStarterInput, destination: string, routeName: string) {
  const rule = mainDirectionRules[input.mainDirection];
  const targetText = input.targetUsers.length ? input.targetUsers.join("、") : "新手旅行用户";
  const targetAngle = input.targetUsers
    .map((user) => targetUserAngles[user])
    .filter(Boolean)
    .slice(0, 2)
    .join("；");
  const baseBio = fillDestination(rule.bioFocus, destination);

  return {
    clear: `${baseBio}｜适合${targetText}`,
    emotional:
      targetAngle.length > 0
        ? `${routeName}｜重点整理${targetAngle}。`
        : `${routeName}｜持续整理${destination}${input.mainDirection}选择建议。`,
    professional: `${subjectStance[input.identity].tone}${contentSourceTendency[input.appearanceMode]}`,
  };
}

function buildHomepageTags(input: AccountStarterInput, destination: string) {
  return mainDirectionRules[input.mainDirection].tags.map((tag) =>
    fillDestination(tag, destination),
  );
}

function buildAccountShape(input: AccountStarterInput) {
  const baseShapes: Record<MainDirection, string> = {
    民宿推荐: "民宿筛选顾问型",
    住宿避坑: "本地住宿避坑型",
    周末短途: "周末短途规划型",
    景点周边: "景点周边住宿筛选型",
    山野度假: "山野度假种草型",
    城市漫游: "城市慢游推荐型",
  };
  const subjectPrefix: Partial<Record<AccountStarterInput["identity"], string>> = {
    民宿代运营: "专业",
    本地生活号: "本地",
  };
  const sourceSuffix: Partial<Record<AppearanceMode, string>> = {
    "民宿/酒店资料": "资料筛选",
    攻略信息整理: "攻略整理",
  };

  return `${subjectPrefix[input.identity] ?? ""}${baseShapes[input.mainDirection]}${sourceSuffix[input.appearanceMode] ? ` · ${sourceSuffix[input.appearanceMode]}` : ""}`;
}

function getPrimaryTarget(input: AccountStarterInput, destination: string) {
  const user = input.targetUsers[0] ?? "初次到访";
  const phrases: Record<string, string> = {
    初次到访: `第一次来${destination}的人`,
    情侣出游: "情侣出游的人",
    朋友结伴: "和朋友出游的人",
    亲子家庭: "亲子家庭",
    周末放松: "周末想放松的人",
    自驾出游: "自驾出游的人",
    独自旅行: "独自旅行的人",
  };

  return phrases[user] ?? user;
}

function buildOneLinePositioning(input: AccountStarterInput, destination: string) {
  const primaryTarget = getPrimaryTarget(input, destination);
  const directionNoun = getDirectionNoun(input.mainDirection);

  return `帮${primaryTarget}，快速判断${directionNoun}怎么选。`;
}

function buildMemoryPoint(input: AccountStarterInput) {
  const directionMemory: Record<MainDirection, string> = {
    民宿推荐: "不只推荐好看民宿，更强调适合人群、位置和入住体验。",
    住宿避坑: "不只看颜值，更强调位置、价格、适合人群和预订前提醒。",
    周末短途: "不只列景点，更强调时间成本、住宿区域和不折腾路线。",
    景点周边: "不只看离景点近，更强调步行可达、回程便利和实际体验。",
    山野度假: "不只讲氛围，更强调安静度、交通、餐食和适合谁住。",
    城市漫游: "不只做景点攻略，更强调街区节奏、住宿位置和本地感。",
  };

  return directionMemory[input.mainDirection];
}

function buildNicknameVariants(
  input: AccountStarterInput,
  destination: string,
): TextGroup[][] {
  return buildNicknameGroupsFromSkill(input, destination);
}

function buildBioVariants(input: AccountStarterInput, destination: string): TextOption[][] {
  return buildBioOptionsFromSkill(input, destination);
}

function buildAvatarDirections(input: AccountStarterInput, destination: string): TextOption[] {
  return buildAvatarDirectionsFromSkill(input, destination);
}

function buildTagGroups(input: AccountStarterInput, destination: string): TextGroup[] {
  const contentTagsBySource: Record<AppearanceMode, string[]> = {
    真人体验: ["真实体验", "入住感受", "路线复盘"],
    现场实拍: ["现场实拍", "第一视角", "细节观察"],
    "民宿/酒店资料": ["订房清单", "房源筛选", "预订提醒"],
    攻略信息整理: ["区域对比", "避坑清单", "判断标准"],
  };
  const styleTags: Record<ContentStyle, string[]> = {
    真实避坑: ["真实避坑", "下单前必看"],
    情绪种草: ["氛围感住宿", "慢下来旅行"],
    攻略干货: ["攻略干货", "选择清单"],
  };

  return [
    {
      title: "定位标签",
      items: [`${destination}${input.mainDirection}`, `${destination}住宿`, "住宿选择"].slice(0, 3),
    },
    {
      title: "人群标签",
      items: (input.targetUsers.length ? input.targetUsers : ["初次到访", "周末放松"])
        .slice(0, 4)
        .map((user) => (user === "初次到访" ? `第一次来${destination}` : user)),
    },
    {
      title: "内容标签",
      items: [...styleTags[input.contentStyle], ...contentTagsBySource[input.appearanceMode]].slice(0, 4),
    },
  ];
}

function createHomepage(input: AccountStarterInput, destination: string, routeName: string) {
  const nicknameVariants = buildNicknameVariants(input, destination);
  const bioVariants = buildBioVariants(input, destination);
  const tagGroups = buildTagGroups(input, destination);

  return {
    positioning: `${destination}${input.mainDirection}账号，帮助用户快速完成住宿、路线和场景判断。`,
    accountShape: buildAccountShape(input),
    oneLinePositioning: buildOneLinePositioning(input, destination),
    memoryPoint: buildMemoryPoint(input),
    nicknames: nicknameVariants[0].flatMap((group) => group.items),
    nicknameGroups: nicknameVariants[0],
    nicknameVariants,
    avatarSuggestion: avatarSuggestions[input.appearanceMode],
    avatarDirections: buildAvatarDirections(input, destination),
    bios: buildBios(input, destination, routeName),
    bioOptions: bioVariants[0],
    bioVariants,
    tags: tagGroups.flatMap((group) => group.items),
    tagGroups,
    accountCards: [],
  };
}

function createRisks(input: AccountStarterInput) {
  const risks = [...baseRisks];

  if (input.appearanceMode === "攻略信息整理") {
    risks[2] = {
      title: "信任感不足风险",
      description: "信息整理型内容容易被用户质疑来源，尤其是住宿推荐和避坑内容。",
      suggestion: "用地图、评论、价格区间、区域对比和不推荐理由补足可信度。",
    };
  }

  if (input.contentStyle === "情绪种草") {
    risks[1] = {
      title: "内容同质化风险",
      description: "情绪种草如果只强调好看和治愈，很容易被用户划走。",
      suggestion: "每篇至少加入一个实用判断，例如适合谁、预算范围、交通是否方便。",
    };
  }

  if (input.targetUsers.length > 5 || input.targetUsers.length === 0) {
    risks[0] = {
      title: "人群过宽风险",
      description: "目标用户太宽或为空时，账号容易同时对所有人说话，最后谁都记不住。",
      suggestion: "先选择 2-4 类核心用户，冷启动阶段优先服务最容易产生共鸣的人。",
    };
  }

  return risks.slice(0, 3);
}

function pickScenarioUsers(targetUsers: string[]) {
  const preferred = targetUsers.filter((user) => user !== "初次到访");

  return {
    sceneA: preferred[0] ?? targetUsers[0] ?? "初次到访",
    sceneB: preferred[1] ?? preferred[0] ?? targetUsers[1] ?? "周末放松",
    targetText: targetUsers.length ? targetUsers.join("、") : "新手用户",
  };
}

function titleSet(input: AccountStarterInput, destination: string) {
  const { sceneA, sceneB } = pickScenarioUsers(input.targetUsers);
  const stylePrefix =
    input.contentStyle === "真实避坑"
      ? "别只看"
      : input.contentStyle === "攻略干货"
        ? "先看这份"
        : "慢慢选";

  const sets: Record<MainDirection, string[]> = {
    民宿推荐: [
      `初次到访${destination}，适合新手的民宿到底怎么选？`,
      `${destination}民宿不是越火越好，先看这 4 个好住标准`,
      `${destination}民宿选择清单：位置、房型、周边一次看懂`,
      `适合${sceneA}的${destination}民宿，重点看这些细节`,
      `${stylePrefix}${destination}民宿照片：这类房源不一定适合所有人`,
      `${sceneB}来${destination}，住哪类民宿更省心？`,
      `之后我会固定整理这 3 类${destination}民宿推荐`,
    ],
    住宿避坑: [
      `第一次来${destination}，住宿最容易踩的 3 个坑`,
      `${destination}住宿选哪里？先看区域、价格和交通区别`,
      `订${destination}民宿前，一定要确认这 6 件事`,
      `${sceneA}去${destination}，住宿别只看海景房`,
      `这些${destination}民宿照片很好看，但我不建议直接下单`,
      `${sceneB}去${destination}，住哪里更不折腾？`,
      `之后我会固定整理这 3 类${destination}住宿避坑内容`,
    ],
    周末短途: [
      `周末去${destination}，2 天 1 夜怎么安排不累？`,
      `${destination}短途最容易踩坑的地方，其实是时间安排`,
      `${destination}周末不折腾清单：路线、住宿、吃饭先看这篇`,
      `${sceneA}周末去${destination}，这样安排更轻松`,
      `${destination}不是所有热门路线都适合周末去`,
      `2 天 1 夜去${destination}，住哪里能少折腾？`,
      `之后我会固定整理${destination}周末短途路线`,
    ],
    景点周边: [
      `第一次去${destination}景点周边，住近真的方便吗？`,
      `${destination}景点附近住宿，步行可达不等于好住`,
      `${destination}景点周边住宿清单：下单前先看这 5 点`,
      `${sceneA}去${destination}，景点附近住哪里更稳？`,
      `${destination}景点附近这些房源，我不建议直接下单`,
      `${destination}晚上回来是否方便？住宿区域先这样看`,
      `之后我会固定整理${destination}景点周边住宿判断`,
    ],
    山野度假: [
      `想去${destination}放空，山野民宿怎么选不踩坑？`,
      `${destination}山野度假别只看照片，先看安静度和交通`,
      `${destination}放空住宿清单：安静、餐食、视野怎么判断`,
      `${sceneA}去${destination}度假，怎样住更舒服？`,
      `${destination}这些山野民宿很美，但不适合赶行程的人`,
      `不赶行程去${destination}，自驾路线和住宿怎么搭？`,
      `之后我会固定整理${destination}山野度假内容`,
    ],
    城市漫游: [
      `第一次来${destination}，不赶景点应该住在哪个街区？`,
      `${destination}城市漫游，街区选错会很影响体验`,
      `${destination}慢慢逛清单：住宿、街区、路线一次整理`,
      `${sceneA}来${destination}，适合慢慢逛的区域怎么选？`,
      `${destination}这些热门街区，不一定适合初次到访的人`,
      `${destination}一日漫游路线，住哪里更顺路？`,
      `之后我会固定整理${destination}街区漫游内容`,
    ],
  };

  return sets[input.mainDirection];
}

function getDirectionNoun(mainDirection: MainDirection) {
  const nouns: Record<MainDirection, string> = {
    民宿推荐: "民宿选择",
    住宿避坑: "住宿选择和避坑",
    周末短途: "周末路线和住宿安排",
    景点周边: "景点周边住宿判断",
    山野度假: "山野住宿和放松体验",
    城市漫游: "街区、路线和住宿选择",
  };

  return nouns[mainDirection];
}

function buildLaunchContentPath(
  input: AccountStarterInput,
  destination: string,
): LaunchPlanDay[] {
  const { sceneA, sceneB, targetText } = pickScenarioUsers(input.targetUsers);
  const titles = titleSet(input, destination);
  const directionNoun = getDirectionNoun(input.mainDirection);

  return [
    {
      stage: "账号破冰",
      goal: `让${targetText}知道这个${input.identity}账号专门解决${destination}${directionNoun}问题。`,
      suitable: [
        "账号定位说明",
        "常见误区",
        "适合 / 不适合人群",
        "栏目预告",
      ],
      focus: ["先讲清账号价值，不要一上来只做泛种草。"],
      examples: [
        `第一次来${destination}，${directionNoun}最容易踩的 3 个坑`,
        `${input.appearanceMode}整理后，我发现很多人会忽略这些住宿细节`,
        `这个账号会固定整理这 3 类${destination}${input.mainDirection}内容`,
      ],
    },
    {
      stage: "信任建立",
      goal: "用判断标准、清单和对比内容建立可信度。",
      suitable: [
        "区域对比",
        "订房清单",
        "避坑标准",
        "真实体验复盘",
      ],
      focus: ["每篇内容都要有明确判断标准，不要只说“值得去”。"],
      examples: [
        titles[1],
        `${destination}${input.mainDirection}${input.contentStyle}版：订房前确认这 6 件事`,
        titles[4],
      ],
    },
    {
      stage: "栏目固定",
      goal: "把表现好的内容沉淀成固定栏目。",
      suitable: [
        "固定栏目预告",
        "人群住宿建议",
        "评论区问题答疑",
        "周末路线合集",
      ],
      focus: ["根据收藏、评论和私信反馈，固定 2-3 个长期栏目。"],
      examples: [
        `之后我会固定整理这 3 类${destination}${input.mainDirection}内容`,
        `${sceneA}来${destination}，我会优先看这几个${directionNoun}条件`,
        `${sceneB}来${destination}不想折腾，可以这样安排住宿和路线`,
      ],
    },
  ].map((stage) => ({
    ...stage,
    examples: stage.examples.filter(Boolean).slice(0, 3),
    suitable: stage.suitable.slice(0, 5),
    focus: stage.focus.slice(0, 3),
  }));
}

function buildNextActions(input: AccountStarterInput, destination: string) {
  const columns = mainDirectionRules[input.mainDirection].columns;

  return [
    {
      title: "完成主页包装",
      description:
        "先确定昵称、简介、头像方向和主页标签，让用户点进来能看懂账号解决什么问题。",
    },
    {
      title: "先发 2-3 篇破冰内容",
      description:
        "围绕账号定位、常见误区和适合 / 不适合人群建立第一印象。",
    },
    {
      title: "用 3-5 篇内容验证信任方向",
      description:
        "观察收藏、评论和私信，看用户更关心区域选择、房源细节、路线安排还是避坑清单。",
    },
    {
      title: "固定表现最好的栏目",
      description: `把反馈较好的内容沉淀成固定栏目，例如${destination}${columns[0]}、${columns[1]}、${columns[2]}。`,
    },
  ];
}

function buildWritingTemplates(input: AccountStarterInput): WritingTemplate[] {
  const rule = mainDirectionRules[input.mainDirection];

  return writingTemplates.map((template) => ({
    ...template,
    scenario: `${template.scenario}当前账号可重点围绕「${rule.keywords.slice(0, 3).join(" / ")}」展开。`,
  }));
}

export function generateAccountStarterReport(
  input: AccountStarterInput,
): AccountStarterReport {
  const destination = normalizeDestination(input.destination);
  const archetype = pickArchetype(input);
  const totalScore = calculateTotalScore(input);
  const routeName = createRouteName(input);
  const launchPlan = buildLaunchContentPath(input, destination);

  return {
    totalScore,
    scoreSummary:
      totalScore >= 82
        ? "账号起号基础较稳，可以直接进入连续发布和栏目验证。"
        : totalScore >= 70
          ? "账号方向已经具备可启动性，建议先收窄人群和内容标准。"
          : "账号仍需要补齐定位、人群或表达方式，再进入稳定发文。",
    scoreDimensions: calculateDimensions(input),
    strategySummary: createStrategySummary(input, destination, routeName),
    accountRoute: createAccountRoute(input, destination),
    archetype: {
      name: archetype.name,
      reason: archetype.reason,
      tone: archetype.tone,
      avoid: archetype.avoid,
    },
    homepage: createHomepage(input, destination, routeName),
    risks: createRisks(input),
    columns: createColumns(input.mainDirection, destination),
    launchPlan,
    templates: buildWritingTemplates(input),
    nextActions: buildNextActions(input, destination),
  };
}
