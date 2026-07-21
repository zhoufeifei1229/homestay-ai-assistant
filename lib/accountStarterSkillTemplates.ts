import type {
  AccountIdentity,
  AccountStarterInput,
  AppearanceMode,
  ContentStyle,
  MainDirection,
  TextGroup,
  TextOption,
} from "./types";

type AppliesTo = {
  accountSubjects?: AccountIdentity[];
  mainDirections?: MainDirection[];
  contentStyles?: ContentStyle[];
  contentSources?: AppearanceMode[];
  appearanceModes?: AppearanceMode[];
  targetUsers?: string[];
};

type TextCandidate =
  | string
  | {
      text: string;
      notes?: string;
    };

type SkillTemplate = {
  id: string;
  appliesTo: AppliesTo;
  style: string;
  tags?: string[];
  candidates: TextCandidate[];
  notes?: string;
};

type AvatarCandidate = {
  title: string;
  reason: string;
  contentSuggestion: string;
  notes?: string;
};

type AvatarSkillTemplate = {
  id: string;
  appliesTo: AppliesTo;
  tags?: string[];
  candidates: AvatarCandidate[];
  notes?: string;
};

type RenderContext = {
  destination: string;
  mainDirection: MainDirection;
  appearanceMode: AppearanceMode;
  primaryTarget: string;
};

const nicknameStyles = ["清晰功能型", "网感口语型", "专业筛选型"] as const;
const bioStyles = ["功能型", "避坑型", "情绪型"] as const;
const avatarPriority = [
  "真人出镜型",
  "氛围实拍型",
  "轻插画型",
  "文字 Logo 型",
  "地图/符号型",
  "品牌识别型",
] as const;

export const accountStarterSkillTemplates = {
  nicknames: [
    {
      id: "stay-avoid-clear",
      appliesTo: { mainDirections: ["住宿避坑"], contentStyles: ["真实避坑"] },
      style: "清晰功能型",
      candidates: [
        { text: "{destination}住宿避坑", notes: "清晰功能型：直接绑定目的地和避坑方向。" },
        { text: "{destination}住哪儿指南", notes: "清晰功能型：适合住宿选择和区域判断。" },
        { text: "{destination}下单前", notes: "清晰功能型：强调订房前决策场景。" },
      ],
    },
    {
      id: "stay-avoid-social",
      appliesTo: { mainDirections: ["住宿避坑"] },
      style: "网感口语型",
      candidates: [
        { text: "去{destination}别乱住", notes: "网感口语型：提醒式表达，适合避坑内容。" },
        { text: "{destination}住明白了", notes: "网感口语型：口语化表达住宿判断。" },
        { text: "别急着订{destination}", notes: "网感口语型：制造下单前提醒感。" },
      ],
    },
    {
      id: "stay-avoid-pro",
      appliesTo: { mainDirections: ["住宿避坑"], appearanceModes: ["民宿/酒店资料", "攻略信息整理"] },
      style: "专业筛选型",
      candidates: [
        { text: "{destination}筛选局", notes: "专业筛选型：适合资料整理和多房源筛选。" },
        { text: "{destination}好住情报", notes: "专业筛选型：适合长期输出住宿情报。" },
        { text: "{destination}订房前", notes: "专业筛选型：强化预订前判断。" },
      ],
    },
    {
      id: "homestay-rec",
      appliesTo: { mainDirections: ["民宿推荐"] },
      style: "清晰功能型",
      candidates: [
        { text: "{destination}好住指南", notes: "清晰功能型：适合民宿推荐和好住判断。" },
        { text: "{destination}住哪儿", notes: "清晰功能型：直接对应用户住宿选择问题。" },
        { text: "{destination}民宿清单", notes: "清晰功能型：适合清单型栏目。" },
      ],
    },
    {
      id: "homestay-social",
      appliesTo: { mainDirections: ["民宿推荐"], contentStyles: ["情绪种草"] },
      style: "网感口语型",
      candidates: [
        { text: "住进{destination}", notes: "网感口语型：适合情绪种草和实拍画面。" },
        { text: "{destination}值得住", notes: "网感口语型：短句有种草感。" },
        { text: "{destination}宝藏住处", notes: "网感口语型：适合民宿推荐内容。" },
      ],
    },
    {
      id: "homestay-pro",
      appliesTo: { mainDirections: ["民宿推荐"] },
      style: "专业筛选型",
      candidates: [
        { text: "{destination}民宿筛选", notes: "专业筛选型：强调筛选能力。" },
        { text: "{destination}好住研究所", notes: "专业筛选型：适合长期研究式栏目。" },
        { text: "{destination}民宿情报", notes: "专业筛选型：适合信息密度较高的账号。" },
      ],
    },
    {
      id: "weekend",
      appliesTo: { mainDirections: ["周末短途"] },
      style: "清晰功能型",
      candidates: [
        { text: "{destination}周末去哪", notes: "清晰功能型：适合周末短途决策。" },
        { text: "{destination}两天一夜", notes: "清晰功能型：明确行程时长。" },
        { text: "{destination}短途指南", notes: "清晰功能型：适合短途攻略账号。" },
      ],
    },
    {
      id: "weekend-social",
      appliesTo: { mainDirections: ["周末短途"] },
      style: "网感口语型",
      candidates: [
        { text: "周末去{destination}", notes: "网感口语型：自然口语，适合短途场景。" },
        { text: "{destination}不折腾", notes: "网感口语型：突出低折腾卖点。" },
        { text: "{destination}放空两天", notes: "网感口语型：贴近周末放松人群。" },
      ],
    },
    {
      id: "spot",
      appliesTo: { mainDirections: ["景点周边"] },
      style: "专业筛选型",
      candidates: [
        { text: "{destination}景点附近", notes: "专业筛选型：适合景点周边住宿判断。" },
        { text: "{destination}步行可达", notes: "专业筛选型：强调距离和便利性。" },
        { text: "{destination}住哪方便", notes: "专业筛选型：对应位置筛选问题。" },
      ],
    },
    {
      id: "mountain",
      appliesTo: { mainDirections: ["山野度假"] },
      style: "网感口语型",
      candidates: [
        { text: "{destination}山野住处", notes: "网感口语型：适合山野度假和民宿氛围。" },
        { text: "{destination}放空指南", notes: "网感口语型：适合情绪种草和周末放松。" },
        { text: "{destination}慢住地图", notes: "网感口语型：兼顾位置感和慢生活。" },
      ],
    },
    {
      id: "city",
      appliesTo: { mainDirections: ["城市漫游"] },
      style: "清晰功能型",
      candidates: [
        { text: "{destination}城市慢游", notes: "清晰功能型：适合城市漫游定位。" },
        { text: "{destination}街区地图", notes: "清晰功能型：强调街区和位置判断。" },
        { text: "{destination}本地漫游", notes: "清晰功能型：适合本地生活号或攻略整理。" },
      ],
    },
    {
      id: "experience-guide-avoid-social",
      appliesTo: { appearanceModes: ["真人体验", "攻略信息整理"] },
      style: "网感口语型",
      tags: ["真人体验", "攻略信息整理", "昵称", "网感口语型"],
      candidates: [
        { text: "旅行避坑小助手", notes: "网感口语型：适合新手友好型避坑账号。" },
        { text: "新手避坑攻略", notes: "网感口语型：直接服务初次到访用户。" },
      ],
      notes: "适合真人经验或攻略整理类账号，强化新手友好和避坑感。",
    },
    {
      id: "weekend-relax-clear",
      appliesTo: { mainDirections: ["周末短途"], targetUsers: ["周末放松"] },
      style: "清晰功能型",
      tags: ["周末短途", "周末放松", "昵称", "清晰功能型"],
      candidates: [
        { text: "周末不折腾", notes: "清晰功能型：突出周末低折腾需求。" },
        { text: "{destination}短途清单", notes: "清晰功能型：适合短途内容栏目。" },
        { text: "两天一夜助手", notes: "清晰功能型：明确短途行程场景。" },
      ],
      notes: "突出短途低决策成本，适合周末放松人群。",
    },
    {
      id: "couple-social",
      appliesTo: { targetUsers: ["情侣出游"] },
      style: "网感口语型",
      tags: ["情侣出游", "昵称", "网感口语型"],
      candidates: [
        { text: "两个人去住", notes: "网感口语型：适合情侣住宿选择。" },
        { text: "情侣好住笔记", notes: "网感口语型：适合情侣场景内容。" },
        { text: "{destination}约会住哪", notes: "网感口语型：目的地 + 约会场景。" },
      ],
      notes: "增强两人出游场景感，语气更生活化。",
    },
    {
      id: "family-pro",
      appliesTo: { targetUsers: ["亲子家庭"] },
      style: "专业筛选型",
      tags: ["亲子家庭", "昵称", "专业筛选型"],
      candidates: [
        { text: "亲子好住筛选", notes: "专业筛选型：适合亲子安全和便利判断。" },
        { text: "{destination}亲子住哪", notes: "专业筛选型：目的地 + 亲子住宿选择。" },
        { text: "带娃住宿清单", notes: "专业筛选型：适合清单型亲子内容。" },
      ],
      notes: "面向家庭决策，强调筛选、方便和少踩坑。",
    },
    // Nickname templates: clear names focus on direction + target + style.
    {
      id: "nickname-clear-first-avoid",
      appliesTo: {
        mainDirections: ["住宿避坑"],
        contentStyles: ["真实避坑"],
        targetUsers: ["初次到访"],
      },
      style: "清晰功能型",
      tags: ["住宿避坑", "真实避坑", "初次到访", "昵称", "清晰功能型"],
      candidates: [
        { text: "{destination}避坑新手村", notes: "适合初次到访用户，直接表达新手避坑用途。" },
        { text: "{destination}订房前", notes: "适合下单前决策场景，短小、功能明确。" },
      ],
      notes: "清晰功能型：优先绑定主打方向、目标用户和内容风格。",
    },
    {
      id: "nickname-clear-route-target",
      appliesTo: {
        mainDirections: ["周末短途", "景点周边", "城市漫游"],
        targetUsers: ["周末放松", "自驾出游", "朋友结伴"],
      },
      style: "清晰功能型",
      tags: ["周末短途", "景点周边", "城市漫游", "昵称", "清晰功能型"],
      candidates: [
        { text: "{destination}路线助手", notes: "适合路线、位置和短途规划类账号。" },
        { text: "{destination}不折腾指南", notes: "适合周末放松或朋友结伴，强调低决策成本。" },
      ],
      notes: "清晰功能型：把目的地和用户任务放在昵称里。",
    },
    // Nickname templates: social names use content source + direction for a lighter Xiaohongshu tone.
    {
      id: "nickname-social-live-scene",
      appliesTo: {
        contentSources: ["真人体验", "现场实拍"],
        mainDirections: ["民宿推荐", "山野度假", "周末短途"],
      },
      style: "网感口语型",
      tags: ["真人体验", "现场实拍", "昵称", "网感口语型"],
      candidates: [
        { text: "住进{destination}", notes: "适合实拍和体验内容，口语化、有画面感。" },
        { text: "{destination}慢慢住", notes: "适合山野度假和周末短途，语气更松弛。" },
      ],
      notes: "网感口语型：根据内容来源和主打方向增加生活化趣味。",
    },
    {
      id: "nickname-social-guide-avoid",
      appliesTo: {
        contentSources: ["攻略信息整理", "民宿/酒店资料"],
        mainDirections: ["住宿避坑", "景点周边"],
      },
      style: "网感口语型",
      tags: ["攻略信息整理", "民宿/酒店资料", "昵称", "网感口语型"],
      candidates: [
        { text: "别急着订{destination}", notes: "适合避坑和资料筛选内容，有提醒感。" },
        { text: "{destination}别白跑", notes: "适合景点周边和路线判断，口语化强。" },
      ],
      notes: "网感口语型：用提醒式表达提升点击欲。",
    },
    // Nickname templates: professional names focus on account subject + content source.
    {
      id: "nickname-pro-operation-info",
      appliesTo: {
        accountSubjects: ["民宿代运营", "本地生活号"],
        contentSources: ["民宿/酒店资料", "攻略信息整理"],
      },
      style: "专业筛选型",
      tags: ["民宿代运营", "本地生活号", "昵称", "专业筛选型"],
      candidates: [
        { text: "{destination}住宿研究所", notes: "适合信息整合和垂直运营，专业感更强。" },
        { text: "{destination}好住筛选局", notes: "适合多房源、多信息筛选的账号定位。" },
      ],
      notes: "专业筛选型：根据账号主体和内容来源强化可信度。",
    },
    {
      id: "nickname-pro-owner-live",
      appliesTo: {
        accountSubjects: ["民宿主理人", "旅行体验者"],
        contentSources: ["真人体验", "现场实拍"],
      },
      style: "专业筛选型",
      tags: ["民宿主理人", "旅行体验者", "昵称", "专业筛选型"],
      candidates: [
        { text: "{destination}亲测住哪", notes: "适合真实体验者，用亲测建立可信度。" },
        { text: "{destination}住处观察", notes: "适合民宿主理人或体验型账号，表达克制专业。" },
      ],
      notes: "专业筛选型：用真实体验感支撑专业判断。",
    },
    // Nickname fallbacks: keep all three nickname columns populated for uncovered tag combinations.
    {
      id: "nickname-clear-default",
      appliesTo: {},
      style: "清晰功能型",
      tags: ["兜底", "昵称", "清晰功能型"],
      candidates: [
        { text: "旅行起号指南", notes: "兜底清晰功能型，适合目的地不够明确时。" },
        { text: "{destination}旅行指南", notes: "兜底清晰功能型，目的地识别明确。" },
        { text: "{destination}住哪儿", notes: "兜底清晰功能型，直接对应住宿选择问题。" },
      ],
      notes: "通用兜底昵称，保证清晰功能型不为空。",
    },
    {
      id: "nickname-social-default",
      appliesTo: {},
      style: "网感口语型",
      tags: ["兜底", "昵称", "网感口语型"],
      candidates: [
        { text: "别乱订住处", notes: "兜底网感口语型，适合避坑提醒。" },
        { text: "出门住明白", notes: "兜底网感口语型，轻松但有功能感。" },
        { text: "{destination}别踩坑", notes: "兜底网感口语型，目的地 + 避坑记忆点。" },
      ],
      notes: "通用兜底昵称，保证网感口语型不为空。",
    },
    {
      id: "nickname-pro-default",
      appliesTo: {},
      style: "专业筛选型",
      tags: ["兜底", "昵称", "专业筛选型"],
      candidates: [
        { text: "{destination}旅行筛选", notes: "兜底专业筛选型，适合攻略和信息整理。" },
        { text: "{destination}避坑情报", notes: "兜底专业筛选型，适合避坑和决策内容。" },
      ],
      notes: "通用兜底昵称，保证专业筛选型不为空。",
    },
  ],
  bios: [
    {
      id: "bio-function-default",
      appliesTo: {},
      style: "功能型",
      tags: ["兜底", "简介", "功能型"],
      candidates: [
        {
          text: "帮{primaryTarget}，快速判断{destination}{mainDirection}怎么选。",
          notes: "功能型：直接说明帮助对象和解决问题。",
        },
        {
          text: "用清单和标准，整理{destination}{mainDirection}选择建议。",
          notes: "功能型：突出清单、标准和决策辅助。",
        },
      ],
      notes: "通用兜底简介，保证功能型简介不为空。",
    },
    {
      id: "bio-avoid",
      appliesTo: { contentStyles: ["真实避坑"], mainDirections: ["住宿避坑", "景点周边"] },
      style: "避坑型",
      candidates: [
        {
          text: "不只看热门，先看{destination}真实细节和下单提醒。",
          notes: "避坑型：强调热门之外的真实细节。",
        },
        {
          text: "整理{destination}住宿真实避坑，少一点盲订。",
          notes: "避坑型：直接呼应住宿避坑和少盲订。",
        },
      ],
    },
    {
      id: "bio-dry",
      appliesTo: { contentStyles: ["攻略干货"] },
      style: "功能型",
      candidates: [
        {
          text: "用对比、清单和判断标准，整理{destination}少踩坑攻略。",
          notes: "功能型：适合攻略干货，强调判断标准。",
        },
        {
          text: "把{destination}{mainDirection}讲清楚，帮你少纠结。",
          notes: "功能型：强调解释清楚并降低纠结。",
        },
      ],
    },
    {
      id: "bio-emotion",
      appliesTo: { contentStyles: ["情绪种草"] },
      style: "情绪型",
      candidates: [
        {
          text: "在{destination}慢下来，找到适合住进风景里的地方。",
          notes: "情绪型：适合情绪种草和慢旅行表达。",
        },
        {
          text: "把{destination}住舒服，再慢慢开始旅行。",
          notes: "情绪型：强调住宿舒适感和松弛感。",
        },
      ],
    },
    {
      id: "bio-emotion-default",
      appliesTo: {},
      style: "情绪型",
      tags: ["兜底", "简介", "情绪型"],
      candidates: [
        {
          text: "在{destination}，找到适合慢下来住几天的地方。",
          notes: "情绪型：兜底表达慢下来和停留感。",
        },
        {
          text: "少一点折腾，把{destination}住得更舒服。",
          notes: "情绪型：兜底表达低折腾和舒适感。",
        },
      ],
      notes: "通用兜底简介，保证情绪型简介不为空。",
    },
    {
      id: "bio-avoid-default",
      appliesTo: {},
      style: "避坑型",
      tags: ["兜底", "简介", "避坑型"],
      candidates: [
        {
          text: "{destination}下单前先看，少踩住宿选择坑。",
          notes: "避坑型：兜底提醒下单前先判断。",
        },
        {
          text: "不只看颜值，整理{destination}真实选择建议。",
          notes: "避坑型：兜底强调不只看照片和颜值。",
        },
      ],
      notes: "通用兜底简介，保证避坑型简介不为空。",
    },
    {
      id: "bio-experience-guide-function",
      appliesTo: { appearanceModes: ["真人体验", "攻略信息整理"] },
      style: "功能型",
      tags: ["真人体验", "攻略信息整理", "简介", "功能型"],
      candidates: [{ text: "帮你快速判断住宿选择", notes: "功能型：简短说明住宿选择价值。" }],
      notes: "适合经验整理型账号，直接说明解决住宿选择问题。",
    },
    {
      id: "bio-experience-guide-avoid",
      appliesTo: { appearanceModes: ["真人体验", "攻略信息整理"] },
      style: "避坑型",
      tags: ["真人体验", "攻略信息整理", "简介", "避坑型"],
      candidates: [{ text: "整理{destination}住宿真实避坑", notes: "避坑型：突出真实避坑和目的地。" }],
      notes: "突出真实避坑，适合新手起号阶段建立信任。",
    },
    {
      id: "bio-experience-guide-emotion",
      appliesTo: { appearanceModes: ["真人体验", "攻略信息整理"] },
      style: "情绪型",
      tags: ["真人体验", "攻略信息整理", "简介", "情绪型"],
      candidates: [
        {
          text: "不只看颜值，避坑指南让你安心出游~",
          notes: "情绪型：用轻松语气表达安心感。",
        },
      ],
      notes: "用轻松语气降低攻略号距离感。",
    },
    {
      id: "bio-weekend-relax-function",
      appliesTo: { mainDirections: ["周末短途"], targetUsers: ["周末放松"] },
      style: "功能型",
      tags: ["周末短途", "周末放松", "简介", "功能型"],
      candidates: [
        { text: "帮你快速筛出不折腾的周末住处。", notes: "功能型：对应周末放松和低折腾。" },
        { text: "整理两天一夜住宿和路线选择。", notes: "功能型：明确短途行程任务。" },
      ],
      notes: "对应周末短途和放松人群，强调低折腾、快决策。",
    },
    {
      id: "bio-couple-emotion",
      appliesTo: { targetUsers: ["情侣出游"] },
      style: "情绪型",
      tags: ["情侣出游", "简介", "情绪型"],
      candidates: [
        { text: "帮两个人找到更适合慢慢放松的住处。", notes: "情绪型：适合情侣出游场景。" },
        { text: "把住宿选舒服，再好好享受两个人的旅行。", notes: "情绪型：强调两人旅行体验。" },
      ],
      notes: "面向情侣场景，表达更温和、有画面感。",
    },
    // Bio templates: functional bios emphasize the action completed for the user.
    {
      id: "bio-function-route-task",
      appliesTo: {
        mainDirections: ["周末短途", "景点周边", "城市漫游"],
        targetUsers: ["初次到访", "周末放松", "自驾出游"],
      },
      style: "功能型",
      tags: ["路线", "区域", "简介", "功能型"],
      candidates: [
        {
          text: "帮你快速判断{destination}住哪里、怎么走、怎么少折腾。",
          notes: "功能型：强调住宿、路线和低折腾决策。",
        },
        {
          text: "整理{destination}区域、路线和住宿选择，帮你少纠结。",
          notes: "功能型：适合区域筛选和路线规划账号。",
        },
      ],
      notes: "功能型简介：强调帮助用户完成具体选择。",
    },
    {
      id: "bio-function-operation-info",
      appliesTo: {
        accountSubjects: ["民宿代运营", "本地生活号"],
        contentSources: ["民宿/酒店资料", "攻略信息整理"],
      },
      style: "功能型",
      tags: ["民宿代运营", "本地生活号", "简介", "功能型"],
      candidates: [
        {
          text: "用资料、清单和对比，帮你筛出更合适的{destination}选择。",
          notes: "功能型：适合资料整理和本地生活信息号。",
        },
        {
          text: "把{destination}{mainDirection}讲清楚，让下单前更有判断。",
          notes: "功能型：适合专业筛选和决策辅助。",
        },
      ],
      notes: "功能型简介：突出信息整合和判断标准。",
    },
    // Bio templates: avoid bios echo realistic caution and risk reduction.
    {
      id: "bio-avoid-real-style",
      appliesTo: { contentStyles: ["真实避坑"] },
      style: "避坑型",
      tags: ["真实避坑", "简介", "避坑型"],
      candidates: [
        {
          text: "不只看颜值，整理{destination}真实细节和下单前提醒。",
          notes: "避坑型：呼应真实避坑风格，适合住宿决策。",
        },
        {
          text: "少一点盲订，先看{destination}{mainDirection}真实判断标准。",
          notes: "避坑型：强调规避盲订和建立标准。",
        },
      ],
      notes: "避坑型简介：突出踩坑规避和真实判断。",
    },
    {
      id: "bio-avoid-first-family",
      appliesTo: { targetUsers: ["初次到访", "亲子家庭", "自驾出游"] },
      style: "避坑型",
      tags: ["初次到访", "亲子家庭", "自驾出游", "简介", "避坑型"],
      candidates: [
        {
          text: "给第一次来{destination}的人，整理更稳妥的避坑选择。",
          notes: "避坑型：适合初次到访用户，降低试错成本。",
        },
        {
          text: "先看位置、配套和真实细节，再决定{destination}怎么订。",
          notes: "避坑型：适合家庭、自驾和住宿筛选。",
        },
      ],
      notes: "避坑型简介：围绕安全、便利和少踩坑展开。",
    },
    // Bio templates: emotional bios bring the account closer to relaxed travel scenarios.
    {
      id: "bio-emotion-relax-target",
      appliesTo: { targetUsers: ["情侣出游", "朋友结伴", "周末放松"] },
      style: "情绪型",
      tags: ["情侣出游", "朋友结伴", "周末放松", "简介", "情绪型"],
      candidates: [
        {
          text: "在{destination}住得舒服一点，把旅行过慢一点。",
          notes: "情绪型：适合放松、情侣和朋友结伴场景。",
        },
        {
          text: "不赶行程，整理适合慢下来住几天的{destination}选择。",
          notes: "情绪型：强调用户感受和松弛感。",
        },
      ],
      notes: "情绪型简介：靠近用户感受，降低工具感。",
    },
    {
      id: "bio-emotion-live-source",
      appliesTo: {
        contentSources: ["真人体验", "现场实拍"],
        contentStyles: ["情绪种草"],
      },
      style: "情绪型",
      tags: ["真人体验", "现场实拍", "情绪种草", "简介", "情绪型"],
      candidates: [
        {
          text: "用真实体验，记录{destination}那些值得慢慢住下来的地方。",
          notes: "情绪型：适合真人体验和实拍内容。",
        },
        {
          text: "把{destination}的房间、街巷和放空时刻整理给你。",
          notes: "情绪型：画面感更强，适合小红书表达。",
        },
      ],
      notes: "情绪型简介：结合真实素材和生活化表达。",
    },
  ],
  avatars: [
    // Avatar templates: keep titles controlled by avatarPriority and let the generator dedupe/fill to 3 items.
    {
      id: "avatar-combo-real-person-live",
      appliesTo: {
        accountSubjects: ["民宿主理人", "旅行体验者"],
        contentSources: ["真人体验", "现场实拍"],
      },
      tags: ["民宿主理人", "旅行体验者", "真人体验", "现场实拍", "头像", "组合模板"],
      candidates: [
        {
          title: "真人出镜型",
          reason: "适合民宿主人或旅行体验者，用真人形象快速建立真实感和信任感。",
          contentSuggestion: "头像可用本人半身照、旅行场景照，或在民宿中的自然生活照。",
          notes: "推荐原因：主体适合个人 IP，内容来源也支持真人可信度。内容建议：半身照、旅行场景或民宿自然照。",
        },
        {
          title: "氛围实拍型",
          reason: "适合想保留真实体验但不一定持续露脸的账号，画面更轻松。",
          contentSuggestion: "头像可用房间窗景、庭院、咖啡桌、街巷或旅行箱画面。",
          notes: "推荐原因：补足不露脸方案。内容建议：窗景、庭院、咖啡桌、街巷或旅行箱。",
        },
        {
          title: "轻插画型",
          reason: "适合把真人体验表达得更轻、更有网感，减少新账号的距离感。",
          contentSuggestion: "头像可用插画人物、旅行箱、小房子、小院或地图元素。",
          notes: "推荐原因：增强小红书亲和力。内容建议：插画人物、旅行箱、小房子或小院。",
        },
      ],
      notes: "组合模板：真人/实拍来源优先输出真人出镜、氛围实拍和轻插画。",
    },
    {
      id: "avatar-combo-operation-info",
      appliesTo: {
        accountSubjects: ["民宿代运营", "本地生活号"],
        contentSources: ["民宿/酒店资料", "攻略信息整理"],
      },
      tags: ["民宿代运营", "本地生活号", "民宿/酒店资料", "攻略信息整理", "头像", "组合模板"],
      candidates: [
        {
          title: "文字 Logo 型",
          reason: "适合运营型或本地信息号，识别稳定，也更像长期垂直账号。",
          contentSuggestion: "头像可用城市名 + 账号关键词，例如“{destination}住宿避坑”“{destination}住哪儿”。",
          notes: "推荐原因：降低个人依赖，适合资料整理。内容建议：城市名 + 账号关键词。",
        },
        {
          title: "地图/符号型",
          reason: "适合区域筛选、路线判断和住宿决策内容，让账号更有攻略属性。",
          contentSuggestion: "头像可用地图线条、定位图标、地标剪影、路线符号或城市缩写。",
          notes: "推荐原因：强化位置和筛选感。内容建议：地图线条、定位图标、地标剪影或路线符号。",
        },
        {
          title: "品牌识别型",
          reason: "适合后续做矩阵号或商业化账号，视觉统一，方便扩展多个城市。",
          contentSuggestion: "头像可用统一色块、品牌字标、城市缩写或固定视觉符号。",
          notes: "推荐原因：适合长期运营和矩阵化复制。内容建议：统一色块、品牌字标、城市缩写或固定符号。",
        },
      ],
      notes: "组合模板：运营/资料型账号优先输出文字 Logo、地图/符号和品牌识别。",
    },
    {
      id: "avatar-combo-relax-scene",
      appliesTo: {
        mainDirections: ["山野度假", "周末短途", "民宿推荐"],
        targetUsers: ["情侣出游", "周末放松"],
      },
      tags: ["山野度假", "周末短途", "民宿推荐", "情侣出游", "周末放松", "头像", "组合模板"],
      candidates: [
        {
          title: "氛围实拍型",
          reason: "适合住宿氛围、周末放松和山野度假类内容，能直接传递场景感。",
          contentSuggestion: "头像可用窗景、庭院、露台、咖啡桌、房间局部或街巷光影。",
          notes: "推荐原因：场景先行，适合放松型用户。内容建议：窗景、庭院、露台、咖啡桌或街巷。",
        },
        {
          title: "轻插画型",
          reason: "适合情侣和周末放松人群，气质更轻松，不会显得太商业。",
          contentSuggestion: "头像可用小房子、旅行箱、咖啡、云朵、小院或轻量人物插画。",
          notes: "推荐原因：亲和、有网感。内容建议：小房子、旅行箱、咖啡、云朵或人物插画。",
        },
        {
          title: "文字 Logo 型",
          reason: "适合希望账号记忆点更稳定的放松路线或民宿推荐账号。",
          contentSuggestion: "头像可用“{destination}周末住哪”“{destination}好住指南”等关键词。",
          notes: "推荐原因：补足识别度。内容建议：目的地 + 周末/好住关键词。",
        },
      ],
      notes: "组合模板：场景放松型账号优先输出氛围、插画和稳定字标。",
    },
    {
      id: "avatar-combo-location-decision",
      appliesTo: {
        mainDirections: ["住宿避坑", "城市漫游", "景点周边"],
      },
      tags: ["住宿避坑", "城市漫游", "景点周边", "头像", "组合模板"],
      candidates: [
        {
          title: "地图/符号型",
          reason: "适合位置、区域、路线和筛选判断类内容，能让用户一眼识别攻略属性。",
          contentSuggestion: "头像可用地图线条、定位图标、地标剪影、路线符号或城市缩写。",
          notes: "推荐原因：强化位置和路线判断。内容建议：地图线条、定位图标、地标剪影或路线符号。",
        },
        {
          title: "文字 Logo 型",
          reason: "适合把住宿避坑或区域选择做成长期栏目，识别更稳定。",
          contentSuggestion: "头像可用“{destination}住宿避坑”“{destination}区域指南”等关键词。",
          notes: "推荐原因：稳定栏目感。内容建议：目的地 + 住宿避坑/区域指南关键词。",
        },
        {
          title: "轻插画型",
          reason: "适合真实避坑但不想太严肃的账号，让攻略内容更容易被接受。",
          contentSuggestion: "头像可用地图、小房子、行李箱、提示牌或轻量人物插画。",
          notes: "推荐原因：降低避坑内容的严肃感。内容建议：地图、小房子、行李箱或提示牌。",
        },
      ],
      notes: "组合模板：位置决策类账号优先输出地图/符号、文字 Logo 和轻插画。",
    },
    {
      id: "avatar-real-person-owner-experience",
      appliesTo: {
        accountSubjects: ["民宿主理人", "旅行体验者"],
        contentSources: ["真人体验", "现场实拍"],
      },
      tags: ["民宿主理人", "旅行体验者", "真人体验", "现场实拍", "头像"],
      candidates: [
        {
          title: "真人出镜型",
          reason: "适合民宿主人或旅行体验账号，能快速建立真实感、信任感和人格化记忆。",
          contentSuggestion: "头像可用本人半身照、自然生活照，或在民宿和旅行场景中的真实照片。",
          notes: "推荐原因：增强真实感、信任感和人格化。内容建议：本人半身照、自然生活照或旅行场景照。",
        },
      ],
      notes: "只有主体适合个人 IP 且素材来自真人或现场时，才优先推荐真人出镜。",
    },
    {
      id: "avatar-atmosphere-live-source",
      appliesTo: { contentSources: ["现场实拍", "真人体验"] },
      tags: ["真人体验", "现场实拍", "头像", "氛围实拍"],
      candidates: [
        {
          title: "氛围实拍型",
          reason: "适合不想露脸但想保留真实体验感的账号，用场景照片建立温和信任。",
          contentSuggestion: "头像可用民宿窗景、房间局部、庭院、咖啡桌、街巷或旅行箱画面。",
          notes: "推荐原因：不露脸也能传递真实体验感。内容建议：窗景、房间局部、庭院、街巷或旅行箱。",
        },
      ],
    },
    {
      id: "avatar-atmosphere-scene-direction",
      appliesTo: { mainDirections: ["民宿推荐", "山野度假", "周末短途"] },
      tags: ["民宿推荐", "山野度假", "周末短途", "头像", "氛围实拍"],
      candidates: [
        {
          title: "氛围实拍型",
          reason: "适合强调住宿氛围和短途放松感的账号，画面比文字更容易让用户停留。",
          contentSuggestion: "头像可放窗景、庭院角落、房间局部、露台或目的地街巷的实拍画面。",
          notes: "推荐原因：强化住宿氛围和放松感。内容建议：窗景、庭院、露台或街巷实拍。",
        },
      ],
    },
    {
      id: "avatar-atmosphere-relax-target",
      appliesTo: { targetUsers: ["情侣出游", "周末放松"] },
      tags: ["情侣出游", "周末放松", "头像", "氛围实拍"],
      candidates: [
        {
          title: "氛围实拍型",
          reason: "适合情侣和周末放松场景，能传递舒服、不紧绷的旅行气质。",
          contentSuggestion: "头像可用咖啡桌、窗边、旅行箱、街巷光影或民宿公共区局部。",
          notes: "推荐原因：适合轻松出游场景。内容建议：咖啡桌、窗边、旅行箱或民宿公共区局部。",
        },
      ],
    },
    {
      id: "avatar-logo-operation-subject",
      appliesTo: { accountSubjects: ["民宿代运营", "本地生活号"] },
      tags: ["民宿代运营", "本地生活号", "头像", "文字 Logo"],
      candidates: [
        {
          title: "文字 Logo 型",
          reason: "适合运营型或本地信息号，更像专业垂直账号，降低对个人出镜的依赖。",
          contentSuggestion: "头像可用城市名 + 账号关键词，例如“{destination}住宿避坑”或“{destination}住哪儿”。",
          notes: "推荐原因：降低个人依赖，便于长期垂直运营。内容建议：城市名 + 账号关键词。",
        },
      ],
    },
    {
      id: "avatar-logo-info-source",
      appliesTo: { contentSources: ["民宿/酒店资料", "攻略信息整理"] },
      tags: ["民宿/酒店资料", "攻略信息整理", "头像", "文字 Logo"],
      candidates: [
        {
          title: "文字 Logo 型",
          reason: "适合资料整理和攻略类账号，识别度稳定，也方便长期做垂直内容。",
          contentSuggestion: "头像可放目的地名称、住宿筛选、避坑指南、订房前等高频关键词。",
          notes: "推荐原因：识别稳定，适合资料和攻略账号。内容建议：目的地名称、住宿筛选、避坑指南等关键词。",
        },
      ],
    },
    {
      id: "avatar-logo-dry-style",
      appliesTo: { contentStyles: ["攻略干货"] },
      tags: ["攻略干货", "头像", "文字 Logo"],
      candidates: [
        {
          title: "文字 Logo 型",
          reason: "适合清单、对比和判断标准类内容，让用户一眼知道账号偏实用攻略。",
          contentSuggestion: "头像可用白底字标、城市缩写、清单符号和账号核心关键词组合。",
          notes: "推荐原因：强化实用攻略属性。内容建议：白底字标、城市缩写、清单符号和核心关键词。",
        },
      ],
    },
    {
      id: "avatar-map-location-direction",
      appliesTo: { mainDirections: ["住宿避坑", "城市漫游", "景点周边"] },
      tags: ["住宿避坑", "城市漫游", "景点周边", "头像", "地图/符号"],
      candidates: [
        {
          title: "地图/符号型",
          reason: "适合住宿决策、城市漫游和区域筛选类账号，能强化位置感和攻略属性。",
          contentSuggestion: "头像可用地图线条、定位图标、地标剪影、路线符号或城市缩写。",
          notes: "推荐原因：突出位置感、路线感和筛选感。内容建议：地图线条、定位图标、地标剪影或路线符号。",
        },
      ],
    },
    {
      id: "avatar-map-self-drive",
      appliesTo: { targetUsers: ["自驾出游"] },
      tags: ["自驾出游", "头像", "地图/符号"],
      candidates: [
        {
          title: "地图/符号型",
          reason: "适合自驾和路线判断场景，让用户觉得账号更擅长位置、交通和周边筛选。",
          contentSuggestion: "头像可用路线线条、停车符号、定位点、地标剪影或目的地地图轮廓。",
          notes: "推荐原因：强化路线、交通和周边筛选能力。内容建议：路线线条、停车符号、定位点或地图轮廓。",
        },
      ],
    },
    {
      id: "avatar-illustration-friendly-style",
      appliesTo: { contentStyles: ["情绪种草", "真实避坑"] },
      tags: ["情绪种草", "真实避坑", "头像", "轻插画"],
      candidates: [
        {
          title: "轻插画型",
          reason: "适合想保留网感和亲和力的账号，不会像纯攻略号那样显得太严肃。",
          contentSuggestion: "头像可用插画人物、旅行箱、房子、小院、云朵、咖啡或地图元素。",
          notes: "推荐原因：降低距离感，更有小红书网感。内容建议：插画人物、旅行箱、房子、小院或咖啡。",
        },
      ],
    },
    {
      id: "avatar-illustration-friendly-target",
      appliesTo: { targetUsers: ["初次到访", "情侣出游", "周末放松", "朋友结伴"] },
      tags: ["初次到访", "情侣出游", "周末放松", "朋友结伴", "头像", "轻插画"],
      candidates: [
        {
          title: "轻插画型",
          reason: "适合新手、情侣和周末放松人群，表达更轻松，也更符合小红书浏览语境。",
          contentSuggestion: "头像可放旅行箱、小房子、目的地小地图、咖啡杯或轻量人物插画。",
          notes: "推荐原因：适合轻松人群和新手用户。内容建议：旅行箱、小房子、目的地小地图或人物插画。",
        },
      ],
    },
    {
      id: "avatar-brand-operation-subject",
      appliesTo: { accountSubjects: ["民宿代运营", "本地生活号"] },
      tags: ["民宿代运营", "本地生活号", "头像", "品牌识别"],
      candidates: [
        {
          title: "品牌识别型",
          reason: "适合长期运营、矩阵号或商业化账号，视觉更稳定，也方便后续复制到多个城市。",
          contentSuggestion: "头像可用统一色块、品牌字标、城市缩写、固定图形符号或系列化标识。",
          notes: "推荐原因：适合长期运营和矩阵化复制。内容建议：统一色块、品牌字标、城市缩写或固定符号。",
        },
      ],
    },
  ],
} satisfies {
  nicknames: SkillTemplate[];
  bios: SkillTemplate[];
  avatars: AvatarSkillTemplate[];
};

function getPrimaryTarget(input: AccountStarterInput, destination: string) {
  const user = input.targetUsers[0] ?? "初次到访";
  const phrases: Record<string, string> = {
    初次到访: `第一次来${destination}的人`,
    情侣出游: "情侣出游的人",
    朋友结伴: "和朋友出游的人",
    亲子家庭: "亲子家庭",
    周末放松: "周末想放松的人",
    自驾出游: "自驾出游的人",
  };

  return phrases[user] ?? user;
}

function createContext(input: AccountStarterInput, destination: string): RenderContext {
  return {
    destination,
    mainDirection: input.mainDirection,
    appearanceMode: input.appearanceMode,
    primaryTarget: getPrimaryTarget(input, destination),
  };
}

function renderCandidate(candidate: string, context: RenderContext) {
  return candidate
    .replaceAll("{destination}", context.destination)
    .replaceAll("{mainDirection}", context.mainDirection)
    .replaceAll("{appearanceMode}", context.appearanceMode)
    .replaceAll("{primaryTarget}", context.primaryTarget);
}

function getTextCandidateText(candidate: TextCandidate) {
  return typeof candidate === "string" ? candidate : candidate.text;
}

function matchScore(input: AccountStarterInput, appliesTo: AppliesTo) {
  if (appliesTo.accountSubjects && !appliesTo.accountSubjects.includes(input.identity)) {
    return 0;
  }
  if (appliesTo.mainDirections && !appliesTo.mainDirections.includes(input.mainDirection)) {
    return 0;
  }
  if (appliesTo.contentStyles && !appliesTo.contentStyles.includes(input.contentStyle)) {
    return 0;
  }
  if (appliesTo.contentSources && !appliesTo.contentSources.includes(input.appearanceMode)) {
    return 0;
  }
  if (appliesTo.appearanceModes && !appliesTo.appearanceModes.includes(input.appearanceMode)) {
    return 0;
  }
  if (
    appliesTo.targetUsers &&
    !input.targetUsers.some((user) => appliesTo.targetUsers?.includes(user))
  ) {
    return 0;
  }

  let score = 0;
  if (appliesTo.accountSubjects) score += 5;
  if (appliesTo.mainDirections) score += 4;
  if (appliesTo.contentStyles) score += 3;
  if (appliesTo.contentSources) score += 2;
  if (appliesTo.appearanceModes) score += 2;
  if (appliesTo.targetUsers) score += 1;
  if (Object.keys(appliesTo).length === 0) score += 0.5;
  return score;
}

function unique(items: string[]) {
  return Array.from(new Set(items));
}

function collectByStyle(
  templates: SkillTemplate[],
  style: string,
  input: AccountStarterInput,
  destination: string,
) {
  const context = createContext(input, destination);
  const candidates = templates
    .filter((template) => template.style === style)
    .map((template) => ({
      ...template,
      score: matchScore(input, template.appliesTo),
    }))
    .filter((template) => template.score > 0)
    .sort((a, b) => b.score - a.score)
    .flatMap((template) =>
      template.candidates.map((candidate) => renderCandidate(getTextCandidateText(candidate), context)),
    );

  return unique(candidates);
}

export function buildNicknameGroupsFromSkill(
  input: AccountStarterInput,
  destination: string,
): TextGroup[][] {
  const groups = nicknameStyles.map((style) =>
    collectByStyle(accountStarterSkillTemplates.nicknames, style, input, destination).filter(
      (candidate) => [...candidate].length >= 4 && [...candidate].length <= 12,
    ),
  );

  return [0, 1, 2].map((variantIndex) =>
    nicknameStyles.map((style, styleIndex) => ({
      title: style,
      items: [0, 1]
        .map((offset) => groups[styleIndex][(variantIndex * 2 + offset) % groups[styleIndex].length])
        .filter(Boolean),
    })),
  );
}

export function buildBioOptionsFromSkill(
  input: AccountStarterInput,
  destination: string,
): TextOption[][] {
  const groups = bioStyles.map((style) =>
    collectByStyle(accountStarterSkillTemplates.bios, style, input, destination),
  );

  return [0, 1, 2].map((variantIndex) =>
    bioStyles.map((style, styleIndex) => ({
      title: style,
      text: groups[styleIndex][variantIndex] ?? groups[styleIndex][0] ?? "",
    })),
  );
}

const avatarFallbackCatalog: Record<string, AvatarCandidate> = {
  真人出镜型: {
    title: "真人出镜型",
    reason: "适合真人体验、民宿主人或旅行体验账号，能快速建立真实感和信任感。",
    contentSuggestion: "头像可用本人半身照、自然生活照，或在民宿和旅行场景中的真实照片。",
    notes: "推荐原因：增强真实感、信任感和人格化。内容建议：本人半身照、自然生活照或旅行场景照。",
  },
  氛围实拍型: {
    title: "氛围实拍型",
    reason: "适合不想露脸但希望账号有真实体验感的内容，用场景照片建立信任。",
    contentSuggestion: "头像可用民宿窗景、房间局部、庭院、咖啡桌、街巷或旅行箱画面。",
    notes: "推荐原因：不露脸也能建立真实体验感。内容建议：窗景、房间局部、庭院、街巷或旅行箱。",
  },
  "文字 Logo 型": {
    title: "文字 Logo 型",
    reason: "适合专业垂直账号，识别度稳定，也方便长期运营和降低个人依赖。",
    contentSuggestion: "头像可用城市名 + 账号关键词，例如“{destination}住宿避坑”或“{destination}住哪儿”。",
    notes: "推荐原因：适合垂直账号长期运营。内容建议：城市名 + 账号关键词。",
  },
  "地图/符号型": {
    title: "地图/符号型",
    reason: "适合区域筛选、路线判断和住宿决策类账号，能强化位置感和攻略属性。",
    contentSuggestion: "头像可用地图线条、定位图标、地标剪影、路线符号或城市缩写。",
    notes: "推荐原因：强化位置、路线和区域筛选感。内容建议：地图线条、定位图标、地标剪影或路线符号。",
  },
  轻插画型: {
    title: "轻插画型",
    reason: "适合想要轻松、有网感和亲和力的账号，不会显得太严肃。",
    contentSuggestion: "头像可用插画人物、旅行箱、房子、小院、云朵、咖啡或地图元素。",
    notes: "推荐原因：轻松亲和，有网感。内容建议：插画人物、旅行箱、房子、小院或咖啡。",
  },
  品牌识别型: {
    title: "品牌识别型",
    reason: "适合长期运营、矩阵号或商业化账号，视觉更统一，也方便后续扩展。",
    contentSuggestion: "头像可用统一色块、品牌字标、城市缩写、固定图形符号或系列化标识。",
    notes: "推荐原因：适合长期运营和商业化扩展。内容建议：统一色块、品牌字标、城市缩写或固定视觉符号。",
  },
};

function normalizeAvatarTitle(title: string) {
  return title.replace(/\s+/g, "").replace(/型$/, "");
}

function getAvatarPriority(title: string) {
  const normalizedTitle = normalizeAvatarTitle(title);
  const index = avatarPriority.findIndex((item) => normalizeAvatarTitle(item) === normalizedTitle);
  return index === -1 ? avatarPriority.length : index;
}

function getAvatarFallbackOrder(input: AccountStarterInput) {
  const order: string[] = [];
  const add = (titles: string[]) => {
    titles.forEach((title) => {
      if (!order.some((item) => normalizeAvatarTitle(item) === normalizeAvatarTitle(title))) {
        order.push(title);
      }
    });
  };

  if (["真人体验", "现场实拍"].includes(input.appearanceMode)) {
    add(["氛围实拍型", "真人出镜型", "轻插画型"]);
  }
  if (["民宿/酒店资料", "攻略信息整理"].includes(input.appearanceMode)) {
    add(["文字 Logo 型", "地图/符号型", "品牌识别型"]);
  }
  if (input.mainDirection === "住宿避坑" || input.contentStyle === "真实避坑") {
    add(["地图/符号型", "文字 Logo 型", "轻插画型"]);
  }
  if (input.targetUsers.some((user) => ["情侣出游", "周末放松"].includes(user))) {
    add(["氛围实拍型", "轻插画型", "文字 Logo 型"]);
  }
  if (order.length === 0) {
    add(["文字 Logo 型", "氛围实拍型", "地图/符号型"]);
  }

  add(["文字 Logo 型", "氛围实拍型", "地图/符号型", "轻插画型", "品牌识别型", "真人出镜型"]);
  return order.sort((a, b) => getAvatarPriority(a) - getAvatarPriority(b));
}

function renderAvatarText(candidate: AvatarCandidate, context: RenderContext) {
  return `${renderCandidate(candidate.reason, context)} ${renderCandidate(
    candidate.contentSuggestion,
    context,
  )}`;
}

export function buildAvatarDirectionsFromSkill(
  input: AccountStarterInput,
  destination: string,
): TextOption[] {
  const context = createContext(input, destination);
  const selected: AvatarCandidate[] = [];
  const selectedTitles = new Set<string>();
  const addCandidate = (candidate: AvatarCandidate) => {
    const normalizedTitle = normalizeAvatarTitle(candidate.title);
    if (selectedTitles.has(normalizedTitle)) return;
    selectedTitles.add(normalizedTitle);
    selected.push(candidate);
  };

  accountStarterSkillTemplates.avatars
    .flatMap((template, order) => {
      const score = matchScore(input, template.appliesTo);
      if (score <= 0) return [];
      return template.candidates.map((candidate) => ({ candidate, score, order }));
    })
    .sort(
      (a, b) =>
        getAvatarPriority(a.candidate.title) - getAvatarPriority(b.candidate.title) ||
        b.score - a.score ||
        a.order - b.order,
    )
    .forEach(({ candidate }) => addCandidate(candidate));

  getAvatarFallbackOrder(input).forEach((title) => addCandidate(avatarFallbackCatalog[title]));

  return selected.slice(0, 3).map((candidate) => ({
    title: candidate.title,
    text: renderAvatarText(candidate, context),
  }));
}
