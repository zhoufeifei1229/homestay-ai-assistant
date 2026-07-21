"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  Clipboard,
  Heart,
  RefreshCw,
  Sparkles,
  Trash2,
  Users2,
  X,
} from "lucide-react";
import {
  fallbackContentCards,
  type ContentDirectionCard,
} from "@/lib/content-planning/cardFallback";
import {
  directionStrategies,
  type LocationType,
  type SignalKind,
} from "@/lib/content-planning/directionStrategies";

type CardTone = "emotion" | "evaluation" | "social";
type VariantSeed = "scene" | "number" | "chat";
type PropertyTagGroupKey = "location" | "space" | "facility" | "useCase";
type PropertyTags = Record<PropertyTagGroupKey, string[]>;

type PropertyTagGroup = {
  key: PropertyTagGroupKey;
  title: string;
  desc: string;
  tags: string[];
};

type DirectionCard = {
  id: string;
  tone: CardTone;
  title: string;
  typeLabel?: string;
  reason: string;
  tags: string[];
  suitable: string[];
  unsuitable: string[];
  shootingTasks: string[];
  titleIdeas: string[];
  titleDirections?: Array<{
    label: string;
    example: string;
  }>;
  bodyFramework: {
    hook: string;
    sceneOne: string;
    sceneTwo: string;
    ending: string;
  };
  bodyFrameworkText?: string;
  emphasis: string[];
  alternatives?: string[];
  suitableSummary?: string;
  focus?: string;
  alternativeAngle?: string;
  source?: "ai" | "fallback";
};

type AvoidTip = {
  title: string;
  reason: string;
  alternatives: string[];
};

type ParallelSignal = {
  label: string;
  targetDate: string;
};

type SignalCategory = "daily" | "weekend" | "holiday" | "season" | "exam" | "event";

type ContentSignal = {
  id: string;
  perspectiveLabel: string;
  navLabel: string;
  category: SignalCategory;
  targetLabel: string;
  targetDate: string;
  priority: number;
  activeWindowDays: number;
  title: string;
  insight: string;
  action: string;
  writingAngle: string;
  avoidAngle: string;
  parallelSignals: ParallelSignal[];
  cards: DirectionCard[];
  avoid: AvoidTip;
};

type PreparedDirection = {
  id: string;
  cardId: string;
  signalId: string;
  title: string;
  markedAt: number;
};

type GeneratedPost = {
  cardId: string;
  title: string;
  body: string;
  location: string;
  tags: string[];
  source?: "ai" | "fallback";
};

type MaterialLibraryItem = {
  id: string;
  createdAt: string;
  signalTitle: string;
  signalLabel: string;
  signalMode: "auto" | "manual";
  directionTitle: string;
  directionType?: string;
  propertyInput: string;
  selectedTags: string[];
  extraNote: string;
  postTitle: string;
  postBody: string;
  postLocation: string;
  postTags: string[];
  source?: string;
};

type ContentPlanningPanelProps = {
  rewriteMaterial?: MaterialLibraryItem | null;
  onRewriteMaterialConsumed?: () => void;
};

const PREPARED_STORAGE_KEY = "content-planning-prepared-directions";
const VIEW_STORAGE_KEY = "content-planning-selected-signal";
const MATERIAL_LIBRARY_STORAGE_KEY = "content-planning-material-library";

const EMPTY_PROPERTY_TAGS: PropertyTags = {
  location: [],
  space: [],
  facility: [],
  useCase: [],
};

const PROPERTY_TAG_GROUPS: PropertyTagGroup[] = [
  {
    key: "location",
    title: "位置环境",
    desc: "房源在哪里，出门是什么",
    tags: ["离地铁近", "离商圈近", "离景点近", "步行可达", "近郊", "有山景", "有水景", "海景", "城市夜景", "园区/文艺街区", "停车方便"],
  },
  {
    key: "space",
    title: "房型空间",
    desc: "照片里房间本身长什么样",
    tags: ["大床", "双床", "多床/上下铺", "落地窗", "原木风", "侘寂风", "中式/国风", "工业风/loft", "北欧简约", "独立卫生间", "干湿分离", "浴缸", "阳台/露台", "院子", "天台", "整租/独栋"],
  },
  {
    key: "facility",
    title: "设施服务",
    desc: "照片里能看到的特色设备或服务",
    tags: ["私汤/温泉", "投影仪/观影", "桌游/麻将", "厨房可做饭", "烧烤设备", "咖啡机/茶具", "儿童设施", "宠物设施", "游泳池", "健身器械", "管家服务", "接送服务"],
  },
  {
    key: "useCase",
    title: "适用场景",
    desc: "这组图适合包装给谁看",
    tags: ["适合亲子", "适合情侣", "朋友聚会", "带老人", "宠物出行", "商务短住", "学生党", "周末短住", "节假日提前预订"],
  },
];

const featureOptions = [
  "有院子",
  "近郊",
  "安静",
  "可烧烤",
  "适合亲子",
  "适合情侣",
  "朋友聚会",
  "宠物友好",
];

const contentSignals: ContentSignal[] = [
  {
    id: "weekend-short-trip",
    perspectiveLabel: "系统默认",
    navLabel: "默认匹配",
    category: "weekend",
    targetLabel: "周末",
    targetDate: "2026-06-06",
    priority: 100,
    activeWindowDays: 4,
    title: "周末短途 · 今天发最合适",
    insight: "用户正在提前搜索周边短途、两天一夜和不请假出行内容。",
    action: "今天发，周五前更容易被看到。",
    writingAngle: "重点写两天一夜、周五或周六出发、不请假、临时决定也能住得舒服。",
    avoidAngle: "不要写成长期度假、亲子长住或节假日攻略合集。",
    parallelSignals: [
      { label: "端午亲子预热", targetDate: "2026-06-20" },
      { label: "高考后毕业旅行", targetDate: "2026-06-10" },
    ],
    cards: [
      {
        id: "after-work-yard",
        tone: "emotion",
        title: "下班后出发的小院",
        reason: "临近周末，用户更关心能不能少请假、少赶路，直接住进一个能放松的地方。",
        tags: ["北京周边", "周边短途", "情侣出行"],
        suitable: ["有院子", "近郊房源", "车程 2 小时内"],
        unsuitable: ["城市高层公寓", "没有室外空间"],
        shootingTasks: [
          "先写从市区到民宿大概需要多久。",
          "突出晚上到也不狼狈，比如有热饭、灯光、安静房间。",
          "把周六不用早起的松弛感讲出来。",
          "拍夜间到店、房间灯光和第二天清晨窗景。",
        ],
        titleIdeas: ["周五下班就能住进山里", "不用请假的两天一夜", "北京周边周末短途住哪"],
        bodyFramework: {
          hook: "周五下班不想回家躺平，也不想请假折腾。",
          sceneOne: "交代从市区出发、抵达时间和晚上到店后的第一感受。",
          sceneTwo: "展开院子、房间灯光、热饭或安静角落，让用户看到住进去的状态。",
          ending: "收在第二天不用早起，住一晚就把周末拉长。",
        },
        emphasis: ["逃离感", "低成本放松", "晚上抵达也安心"],
        alternatives: ["如果没有院子，可以换成露台、窗景或公共客厅。"],
      },
      {
        id: "two-days-slow-trip",
        tone: "evaluation",
        title: "两天一夜不赶路",
        reason: "周末前用户需要的是低决策成本路线，清楚告诉他怎么住、怎么走，比大而全攻略更有用。",
        tags: ["江浙沪", "周边短途", "新手友好"],
        suitable: ["交通清楚", "入住流程简单", "周边吃饭方便"],
        unsuitable: ["转车复杂", "景点分散", "只适合自驾老手"],
        shootingTasks: [
          "把行程压缩成第一天下午到、第二天睡醒再走。",
          "说明车程、入住时间、附近吃饭是否方便。",
          "突出“住一晚就放松”，不要写成景点打卡清单。",
          "拍抵达动线、房间休息区、附近餐食和第二天退房前的状态。",
        ],
        titleIdeas: ["两天一夜不用赶路的周末", "周末只想放空可以这样住", "短途住一晚比跑景点更轻松"],
        bodyFramework: {
          hook: "不想做攻略的人，最需要的是能直接照着走的两天一夜。",
          sceneOne: "第一段写到达方式、车程、入住时间，先把不确定性降下来。",
          sceneTwo: "第二段写房间休息区、附近餐食和第二天节奏。",
          ending: "用一句判断收尾：适合想放空，不适合想密集打卡。",
        },
        emphasis: ["信任感", "实测信息", "低决策成本"],
        alternatives: ["如果交通优势弱，就改写成“到店后不用再移动”。"],
      },
      {
        id: "friends-yard-gathering",
        tone: "social",
        title: "朋友小聚包院",
        reason: "周末前用户会找能聚餐、聊天、拍照的小院，聚在一起的画面比单纯房间展示更有吸引力。",
        tags: ["朋友聚会", "中式小院", "周边短途"],
        suitable: ["4-6 人同行", "公共区完整", "可聚餐聊天"],
        unsuitable: ["房间分散", "公共区太小", "邻里限制严格"],
        shootingTasks: [
          "从“几个人刚好住下”切入，降低用户决策成本。",
          "重点拍公共区、院子、餐桌、露台，不只拍卧室。",
          "说明适合周五下班出发还是周六早上出发。",
          "拍桌面、院灯和聊天角落，少拍过度修饰的大景。",
        ],
        titleIdeas: ["周末约朋友住一晚小院", "适合 4-6 人的小院聚会", "不用跑远的朋友局"],
        bodyFramework: {
          hook: "想约朋友，但不想把周末变成赶路和排队。",
          sceneOne: "先写几个人住得下、怎么分房、公共区能不能坐得舒服。",
          sceneTwo: "再写餐桌、院灯、聊天角落，把“大家在一起”的画面补足。",
          ending: "最后说明适合周五下班还是周六早上出发。",
        },
        emphasis: ["多人氛围", "聚会效率", "真实可用空间"],
        alternatives: ["如果不能包院，就强调独立公共区和安静时段。"],
      },
    ],
    avoid: {
      title: "泛泛的周末去哪玩合集",
      reason: "范围太大，新账号不容易建立记忆点，也容易和大量攻略内容撞车。",
      alternatives: ["下班后能到", "车程短", "住一晚就放松"],
    },
  },
  {
    id: "daily-evergreen",
    perspectiveLabel: "日常种草视角",
    navLabel: "日常",
    category: "daily",
    targetLabel: "日常内容",
    targetDate: "2026-06-08",
    priority: 1,
    activeWindowDays: 365,
    title: "日常发帖 · 按房源卖点匹配",
    insight: "今天没有强节日节点，适合根据房源图片、位置和设施卖点做日常种草。",
    action: "填写房源信息后，系统会优先推荐适合这套房的内容方向。",
    writingAngle: "重点写房源本身最突出的 2-3 个卖点，不强行套节日热点，让用户快速判断这套房为什么值得点开。",
    avoidAngle: "不要硬写端午、暑假、周末或毕业旅行；不要泛泛写适合所有人。",
    parallelSignals: [
      { label: "周末短途", targetDate: "2026-06-06" },
      { label: "端午亲子预热", targetDate: "2026-06-20" },
    ],
    cards: [],
    avoid: {
      title: "为了追热点硬凑内容",
      reason: "没有强节点时，硬蹭节日会让内容和房源卖点脱节，不如把位置、空间和设施讲具体。",
      alternatives: ["按房源卖点写", "按真实入住场景写", "按适合人群写"],
    },
  },
  {
    id: "graduation-trip",
    perspectiveLabel: "毕业旅行视角",
    navLabel: "毕业旅行",
    category: "exam",
    targetLabel: "高考后毕业旅行",
    targetDate: "2026-06-10",
    priority: 90,
    activeWindowDays: 10,
    title: "高考后毕业旅行 · 抢先承接同学出行",
    insight: "考后用户会开始搜索朋友同住、预算友好、交通方便的短途住宿内容。",
    action: "现在铺，更容易承接考后两三天内的出行决策。",
    writingAngle: "重点写考后同学结伴出行、交通省心、预算友好、不想再做复杂攻略，住得方便比行程排满更重要。",
    avoidAngle: "不要写成亲子家庭出行、商务差旅或纯景点攻略。",
    parallelSignals: [
      { label: "端午亲子预热", targetDate: "2026-06-20" },
      { label: "暑期亲子", targetDate: "2026-07-01" },
    ],
    cards: [],
    avoid: {
      title: "泛泛的毕业旅行合集",
      reason: "合集范围太宽，新账号不容易建立具体记忆点，也难以转成订房动作。",
      alternatives: ["朋友同住", "交通方便", "预算友好"],
    },
  },
  {
    id: "dragon-boat-family",
    perspectiveLabel: "端午预热视角",
    navLabel: "端午",
    category: "holiday",
    targetLabel: "端午小长假",
    targetDate: "2026-06-20",
    priority: 80,
    activeWindowDays: 18,
    title: "端午亲子预热 · 先占家庭出行心智",
    insight: "用户开始提前看能带孩子住、能轻松吃饭、老人也不累的小长假民宿。",
    action: "提前种草，比临近假期更容易被收藏。",
    writingAngle: "重点写小长假家庭或朋友出行、提前规划、老人孩子少折腾、吃住方便和假期节奏感。",
    avoidAngle: "不要写成普通工作日短住，也不要写成纯景点打卡攻略。",
    parallelSignals: [
      { label: "周末短途", targetDate: "2026-06-06" },
      { label: "暑期亲子", targetDate: "2026-07-01" },
    ],
    cards: [
      {
        id: "dragon-family-yard",
        tone: "emotion",
        title: "带娃也能慢下来的院子",
        reason: "端午前家庭用户会先看安全、吃饭、活动空间，能不能少操心比景点多少更重要。",
        tags: ["亲子", "端午预热", "小院"],
        suitable: ["院子安全", "亲子活动简单", "老人孩子都能待"],
        unsuitable: ["楼梯多", "临水无围挡", "餐食不稳定"],
        shootingTasks: [
          "拍孩子能活动的院子边界、桌椅高度和阴凉处。",
          "补一段老人坐着休息、孩子自己玩的小场景。",
          "说明早餐、晚餐和附近补给是否方便。",
        ],
        titleIdeas: ["端午带娃不想赶景点可以住这", "一家人能慢下来的小院", "小长假带娃住民宿先看这些"],
        bodyFramework: {
          hook: "带娃出门最怕不是没景点，是大人孩子都累。",
          sceneOne: "先写院子、休息区和活动范围，让家长判断安全感。",
          sceneTwo: "再写吃饭、午睡、老人休息这些真实流程。",
          ending: "收在适合提前订，不适合只想密集打卡。",
        },
        emphasis: ["安心感", "家庭节奏", "少操心"],
        alternatives: ["没有儿童设施时，用“孩子能自己待一会儿”的空间替代。"],
      },
      {
        id: "dragon-family-checklist",
        tone: "evaluation",
        title: "亲子入住实测清单",
        reason: "家庭决策更理性，实测信息越具体，越能减少用户来回私信询问。",
        tags: ["实测", "亲子友好", "端午"],
        suitable: ["设施明确", "动线简单", "能给出实拍细节"],
        unsuitable: ["只适合拍照", "服务不稳定", "亲子信息缺失"],
        shootingTasks: [
          "按睡、吃、玩、洗四个维度拍细节。",
          "拍床围、洗手台、餐椅、停车距离等容易被问到的信息。",
          "用 3-5 个判断点说清楚是否适合低龄孩子。",
        ],
        titleIdeas: ["端午带娃住民宿我会先看这 5 点", "亲子民宿不要只看照片", "带孩子住一晚这些细节很重要"],
        bodyFramework: {
          hook: "亲子民宿好不好住，照片好看只占一小部分。",
          sceneOne: "先列睡眠、洗漱、吃饭这些基础条件。",
          sceneTwo: "再补活动空间、停车、周边补给和噪音。",
          ending: "给出适合年龄段和不适合情况。",
        },
        emphasis: ["实测信任", "细节完整", "减少踩坑"],
        alternatives: ["如果不确定年龄段，就改成“适合能独立走路的孩子”。"],
      },
      {
        id: "dragon-three-generation",
        tone: "social",
        title: "三代人一起住一晚",
        reason: "端午天然有家庭团聚场景，内容要突出多人共处是否舒服，而不是只展示单间。",
        tags: ["三代同游", "家庭聚会", "小长假"],
        suitable: ["房间分布合理", "公共餐桌够大", "老人休息方便"],
        unsuitable: ["上下楼困难", "公共区狭窄", "夜间噪音明显"],
        shootingTasks: [
          "拍公共餐桌、客厅、老人休息区和孩子活动区。",
          "说明几间房、几张床、是否能互不打扰。",
          "补充停车、餐食和周边散步路线。",
        ],
        titleIdeas: ["端午一家人住一晚比赶景点舒服", "适合三代人的小长假民宿", "老人孩子都不累的端午住法"],
        bodyFramework: {
          hook: "三代人出门，舒服比热闹更难得。",
          sceneOne: "先写房间分布和公共空间，解决住不住得下。",
          sceneTwo: "再写吃饭、散步、孩子活动和老人休息。",
          ending: "用适合人数和出发方式做明确判断。",
        },
        emphasis: ["多人共处", "团聚感", "行动便利"],
        alternatives: ["如果房间少，就转成两家朋友带娃同行的角度。"],
      },
    ],
    avoid: {
      title: "只说端午去哪玩",
      reason: "节日大词竞争高，用户也很难判断这条内容到底适不适合自己家。",
      alternatives: ["带娃不累", "三代人住得下", "吃住动线清楚"],
    },
  },
  {
    id: "summer-family",
    perspectiveLabel: "暑假预热视角",
    navLabel: "暑假",
    category: "season",
    targetLabel: "暑假",
    targetDate: "2026-07-01",
    priority: 60,
    activeWindowDays: 35,
    title: "暑假亲子 · 提前铺长周期搜索",
    insight: "用户会开始收藏能住两晚以上、有自然体验、孩子有事可做的暑期内容。",
    action: "现在铺，后续更容易承接长周期搜索。",
    writingAngle: "重点写亲子长周期搜索、避暑、连住、生活补给、孩子活动空间或家庭度假节奏。",
    avoidAngle: "不要写成只住一晚的临时周末局，也不要只写普通商圈便利。",
    parallelSignals: [
      { label: "端午亲子预热", targetDate: "2026-06-20" },
      { label: "高考后毕业旅行", targetDate: "2026-06-10" },
    ],
    cards: [
      {
        id: "summer-nature-yard",
        tone: "emotion",
        title: "孩子能玩一下午的自然感",
        reason: "暑期亲子不只看房间，家长更在意孩子能不能自然消耗精力。",
        tags: ["暑期亲子", "自然体验", "长住"],
        suitable: ["户外空间大", "阴凉处充足", "能连续住两晚"],
        unsuitable: ["暴晒严重", "活动单一", "只适合拍照"],
        shootingTasks: [
          "拍上午、下午不同光线下的户外空间。",
          "补孩子可玩的自然元素，比如草地、小溪、菜园或昆虫观察。",
          "说明夏天防晒、蚊虫和室内降温情况。",
        ],
        titleIdeas: ["暑假带孩子住两晚可以这样安排", "孩子能玩一下午的民宿", "暑假亲子别只看房间照片"],
        bodyFramework: {
          hook: "暑假带娃，最怕孩子没事做，大人也没法休息。",
          sceneOne: "先写户外空间和可玩的自然元素。",
          sceneTwo: "再写室内降温、午睡、晚饭后的节奏。",
          ending: "收在适合住两晚以上，不适合只想路过打卡。",
        },
        emphasis: ["自然感", "陪伴质量", "长住理由"],
        alternatives: ["没有自然资源时，可以改成手作、采摘或厨房体验。"],
      },
      {
        id: "summer-stay-evaluation",
        tone: "evaluation",
        title: "暑期住两晚值不值",
        reason: "长周期住宿更需要理性判断，用户会关心价格、动线、餐食和活动是否撑得住两天。",
        tags: ["住两晚", "实测", "暑假"],
        suitable: ["餐食稳定", "活动半径小", "房间舒适度高"],
        unsuitable: ["只能睡一晚", "周边补给弱", "活动全靠外出"],
        shootingTasks: [
          "按第一天下午、第二天全天、第三天退房拆行程。",
          "拍餐食、公共区、房间休息区和周边 15 分钟可到的位置。",
          "给出预算、适合人数和是否需要自驾。",
        ],
        titleIdeas: ["这类民宿暑假住两晚更划算", "亲子长住先看这几个细节", "暑假民宿值不值得连住"],
        bodyFramework: {
          hook: "住两晚最怕第一天新鲜，第二天没事干。",
          sceneOne: "先写三天两晚的时间安排和活动密度。",
          sceneTwo: "再写餐食、补给、房间舒适度和交通。",
          ending: "用值不值得连住做明确判断。",
        },
        emphasis: ["性价比", "实测判断", "连续住宿"],
        alternatives: ["如果不适合两晚，就诚实写成“周末一晚更合适”。"],
      },
      {
        id: "summer-family-friends",
        tone: "social",
        title: "两家人一起带娃住",
        reason: "暑期亲子有拼住和朋友同行需求，多人分工会让内容更有代入感。",
        tags: ["两家同行", "亲子社交", "暑假"],
        suitable: ["房间数量够", "公共区能一起吃饭", "孩子年龄接近"],
        unsuitable: ["隔音差", "公共区拥挤", "动线互相打扰"],
        shootingTasks: [
          "拍两家人吃饭、孩子一起玩、大人轮流休息的画面。",
          "说明房间分配、洗漱动线和公共区是否够用。",
          "补充适合几大几小、是否需要包栋。",
        ],
        titleIdeas: ["暑假两家人带娃住一晚", "孩子有人玩大人能休息的民宿", "适合朋友家庭一起订的小院"],
        bodyFramework: {
          hook: "两家人一起带娃，关键是孩子玩得开，大人也能喘口气。",
          sceneOne: "先写房间和公共区怎么分配。",
          sceneTwo: "再写孩子活动、大人休息和一起吃饭的画面。",
          ending: "给出适合人数和是否建议包栋。",
        },
        emphasis: ["多人协作", "亲子社交", "空间效率"],
        alternatives: ["如果不适合两家，就改成同龄孩子家庭单独入住建议。"],
      },
    ],
    avoid: {
      title: "暑假热门目的地盘点",
      reason: "盘点内容容易变宽，用户收藏后不一定能转化为具体订房动作。",
      alternatives: ["能连续住两晚", "孩子有事做", "餐食和降温清楚"],
    },
  },
];

const toneStyles: Record<CardTone, {
  icon: typeof Heart;
  label: string;
  article: string;
  expanded: string;
  badge: string;
  soft: string;
}> = {
  emotion: {
    icon: Heart,
    label: "情绪",
    article: "border-[#EBD6B8] bg-[#FFFDF8]",
    expanded: "border-[#E5C894] bg-[#FFF8E8] shadow-[0_16px_36px_rgba(174,118,41,0.12)]",
    badge: "bg-[#FFF1D7] text-[#9A651B]",
    soft: "text-[#A77C12]",
  },
  evaluation: {
    icon: BarChart3,
    label: "测评",
    article: "border-[#D8E5F2] bg-[#FBFDFF]",
    expanded: "border-[#BFD3EA] bg-[#F6FAFF] shadow-[0_16px_36px_rgba(52,99,148,0.12)]",
    badge: "bg-[#ECF5FF] text-[#3E6F9E]",
    soft: "text-[#4C759A]",
  },
  social: {
    icon: Users2,
    label: "社交",
    article: "border-[#E2DCEC] bg-[#FFFCFE]",
    expanded: "border-[#D6C7E4] bg-[#FCF7FF] shadow-[0_16px_36px_rgba(111,81,139,0.12)]",
    badge: "bg-[#F5ECFF] text-[#735191]",
    soft: "text-[#735191]",
  },
};

export default function ContentPlanningPanel({
  rewriteMaterial = null,
  onRewriteMaterialConsumed,
}: ContentPlanningPanelProps = {}) {
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [expandedDetailsCardId, setExpandedDetailsCardId] = useState<string | null>(null);
  const [selectedGeneratorCardId, setSelectedGeneratorCardId] = useState<string | null>(null);
  const [propertyInput, setPropertyInput] = useState("");
  const [propertyTags, setPropertyTags] = useState<PropertyTags>(EMPTY_PROPERTY_TAGS);
  const [arePropertyTagsExpanded, setArePropertyTagsExpanded] = useState(false);
  const [draftPropertyTags, setDraftPropertyTags] = useState<PropertyTags>(EMPTY_PROPERTY_TAGS);
  const [isTagModalOpen, setIsTagModalOpen] = useState(false);
  const [tagSearchKeyword, setTagSearchKeyword] = useState("");
  const [customTagInput, setCustomTagInput] = useState("");
  const [extraNote, setExtraNote] = useState("");
  const [generatedPost, setGeneratedPost] = useState<GeneratedPost | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [variantSeed, setVariantSeed] = useState<VariantSeed>("scene");
  const [isGeneratingPost, setIsGeneratingPost] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [selectedSignalId, setSelectedSignalId] = useState<string | null>(null);
  const [isSignalMenuOpen, setIsSignalMenuOpen] = useState(false);
  const [preparedDirections, setPreparedDirections] = useState<PreparedDirection[]>([]);
  const [preparedLoaded, setPreparedLoaded] = useState(false);
  const [showPreparedList, setShowPreparedList] = useState(false);
  const [showAvoidReason, setShowAvoidReason] = useState(false);
  const [contentCards, setContentCards] = useState<DirectionCard[]>([]);
  const [contentSignalKind, setContentSignalKind] = useState<SignalKind | null>(null);
  const [contentLocationType, setContentLocationType] = useState<LocationType | null>(null);
  const [isRecommendingCards, setIsRecommendingCards] = useState(false);
  const [recommendationError, setRecommendationError] = useState<string | null>(null);
  const [clientNow, setClientNow] = useState<Date | null>(null);
  const consumedRewriteMaterialIdRef = useRef<string | null>(null);
  const now = clientNow ?? new Date();
  const allSignalOptions = useMemo(() => buildContentSignals(now), [now]);
  const signalOptions = useMemo(
    () => getVisibleSignalOptions(now, allSignalOptions),
    [allSignalOptions, now],
  );
  const autoSignal = useMemo(() => getAutoSignal(now, signalOptions), [now, signalOptions]);
  const activeSignal = signalOptions.find((signal) => signal.id === selectedSignalId) ?? autoSignal;
  const visibleParallelSignals = useMemo(
    () => getVisibleParallelSignals(now, activeSignal.parallelSignals),
    [activeSignal.parallelSignals, now],
  );
  const isManualPerspective = Boolean(selectedSignalId);
  const cards = contentCards;
  const selectedGeneratorCard = cards.find((card) => card.id === selectedGeneratorCardId) ?? cards[0];
  const selectedFeatures = useMemo(() => flattenPropertyTags(propertyTags), [propertyTags]);
  const draftSelectedTags = useMemo(() => flattenPropertyTags(draftPropertyTags), [draftPropertyTags]);
  const parsedPropertyInput = useMemo(() => parsePropertyInput(propertyInput), [propertyInput]);

  useEffect(() => {
    setClientNow(new Date());
    setPreparedDirections(readPreparedDirections());
    setPreparedLoaded(true);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storedView = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (!storedView) return;

    if (signalOptions.some((signal) => signal.id === storedView)) {
      setSelectedSignalId(storedView);
      return;
    }

    window.localStorage.removeItem(VIEW_STORAGE_KEY);
    setSelectedSignalId((current) => (current === storedView ? null : current));
  }, [signalOptions]);

  useEffect(() => {
    if (!selectedSignalId) return;
    if (signalOptions.some((signal) => signal.id === selectedSignalId)) return;

    if (typeof window !== "undefined") {
      window.localStorage.removeItem(VIEW_STORAGE_KEY);
    }
    setSelectedSignalId(null);
  }, [selectedSignalId, signalOptions]);

  useEffect(() => {
    if (!preparedLoaded) return;
    writePreparedDirections(preparedDirections);
  }, [preparedDirections, preparedLoaded]);

  useEffect(() => {
    if (!rewriteMaterial) {
      consumedRewriteMaterialIdRef.current = null;
      return;
    }
    if (consumedRewriteMaterialIdRef.current === rewriteMaterial.id) return;

    consumedRewriteMaterialIdRef.current = rewriteMaterial.id;
    const nextPropertyTags = categorizeMaterialTags(rewriteMaterial.selectedTags);

    setPropertyInput(rewriteMaterial.propertyInput || "");
    setPropertyTags(nextPropertyTags);
    setDraftPropertyTags(clonePropertyTags(nextPropertyTags));
    setArePropertyTagsExpanded(false);
    setExtraNote(rewriteMaterial.extraNote || "");
    setExpandedCardId(null);
    setExpandedDetailsCardId(null);
    setSelectedGeneratorCardId(null);
    setContentCards([]);
    setContentSignalKind(null);
    setContentLocationType(null);
    setIsRecommendingCards(false);
    setRecommendationError(null);
    setGeneratedPost(null);
    setGenerationError(null);
    setIsGeneratingPost(false);
    setVariantSeed("scene");
    setCopyFeedback("已从素材库带入房源信息，当前推荐视角会按今天自动匹配。请重新确认房源并生成方向。");
    onRewriteMaterialConsumed?.();
  }, [rewriteMaterial, onRewriteMaterialConsumed]);

  useEffect(() => {
    return;

    let cancelled = false;

    async function loadContentCards() {
      const fallbackCards = mapContentCards(fallbackContentCards);

      try {
        const response = await fetch("/api/generate-content-cards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            calendarSignal: {
              title: activeSignal.title,
              reason: buildCalendarSignalReason(activeSignal, now),
              relatedSignals: activeSignal.parallelSignals.map((item) => `${item.label}（${formatDaysToTarget(now, item.targetDate)}）`),
            },
          }),
        });
        const data = await response.json().catch(() => null);
        const nextResponse = normalizeContentCardsResponse(data);

        if (!cancelled) {
          setContentCards(nextResponse.cards.length ? nextResponse.cards : fallbackCards);
          setContentSignalKind(nextResponse.signalKind);
          setContentLocationType(nextResponse.locationType);
        }
      } catch {
        if (!cancelled) {
          setContentCards(fallbackCards);
          setContentSignalKind(null);
          setContentLocationType(null);
        }
      }
    }

    void loadContentCards();

    return () => {
      cancelled = true;
    };
  }, [activeSignal, now]);

  useEffect(() => {
    if (!cards.length) {
      setSelectedGeneratorCardId(null);
      return;
    }

    setSelectedGeneratorCardId((currentCardId) => (
      currentCardId && cards.some((card) => card.id === currentCardId)
        ? currentCardId
        : cards[0].id
    ));
  }, [cards]);

  function handleToggleCard(cardId: string) {
    setExpandedCardId((currentCardId) => {
      const nextCardId = currentCardId === cardId ? null : cardId;
      if (nextCardId === cardId) {
        setSelectedGeneratorCardId(cardId);
      }
      setExpandedDetailsCardId(null);
      return nextCardId;
    });
  }

  function handleSelectSignal(signalId: string) {
    setExpandedCardId(null);
    setExpandedDetailsCardId(null);
    setSelectedGeneratorCardId(null);
    setContentCards([]);
    setRecommendationError(null);
    setGeneratedPost(null);
    setGenerationError(null);
    setCopyFeedback(null);
    setShowAvoidReason(false);
    const nextSignalId = signalId;
    setSelectedSignalId(nextSignalId);
    setIsSignalMenuOpen(false);

    if (typeof window === "undefined") return;
    window.localStorage.setItem(VIEW_STORAGE_KEY, nextSignalId);
  }

  function handleBackToDefault() {
    setSelectedSignalId(null);
    setExpandedCardId(null);
    setExpandedDetailsCardId(null);
    setSelectedGeneratorCardId(null);
    setContentCards([]);
    setRecommendationError(null);
    setGeneratedPost(null);
    setGenerationError(null);
    setCopyFeedback(null);
    setShowAvoidReason(false);
    setIsSignalMenuOpen(false);

    if (typeof window !== "undefined") {
      window.localStorage.removeItem(VIEW_STORAGE_KEY);
    }
  }

  function markPrepared(card: DirectionCard) {
    setPreparedDirections((currentDirections) => {
      if (currentDirections.some((direction) => direction.cardId === card.id)) {
        return currentDirections;
      }

      return [
        {
          id: `prepared_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          cardId: card.id,
          signalId: activeSignal.id,
          title: card.title,
          markedAt: Date.now(),
        },
        ...currentDirections,
      ];
    });
  }

  function removePreparedDirection(id: string) {
    setPreparedDirections((currentDirections) => currentDirections.filter((direction) => direction.id !== id));
  }

  function openTagModal() {
    setDraftPropertyTags(clonePropertyTags(propertyTags));
    setTagSearchKeyword("");
    setCustomTagInput("");
    setIsTagModalOpen(true);
  }

  function closeTagModal() {
    setIsTagModalOpen(false);
    setTagSearchKeyword("");
    setCustomTagInput("");
  }

  function confirmTagModal() {
    setPropertyTags(clonePropertyTags(draftPropertyTags));
    setIsTagModalOpen(false);
    setGeneratedPost(null);
    setCopyFeedback(null);
    setRecommendationError(null);
  }

  function toggleDraftPropertyTag(groupKey: PropertyTagGroupKey, tag: string) {
    setDraftPropertyTags((currentTags) => toggleTagInGroup(currentTags, groupKey, tag));
  }

  function removeDraftPropertyTag(tag: string) {
    setDraftPropertyTags((currentTags) => removeTagFromGroups(currentTags, tag));
  }

  function addCustomTag() {
    const tag = customTagInput.trim();
    if (!tag || hasPropertyTag(draftPropertyTags, tag)) return;

    setDraftPropertyTags((currentTags) => ({
      ...currentTags,
      facility: [...currentTags.facility, tag],
    }));
    setCustomTagInput("");
  }

  function toggleFeature(feature: string) {
    setPropertyTags((currentTags) => toggleTagInGroup(currentTags, "facility", feature));
    setGeneratedPost(null);
    setCopyFeedback(null);
  }

  async function handleConfirmPropertyRecommend() {
    const { city, area } = parsePropertyInput(propertyInput);
    if (false && !city) {
      setRecommendationError("先填写城市或目的地");
      setContentCards([]);
      setExpandedCardId(null);
      setSelectedGeneratorCardId(null);
      return;
    }

    setIsRecommendingCards(true);
    setRecommendationError(null);
    setGeneratedPost(null);
    setGenerationError(null);
    setCopyFeedback(null);

    try {
      const response = await fetch("/api/generate-content-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            calendarSignal: {
              title: activeSignal.title,
              reason: buildCalendarSignalReason(activeSignal, now),
              relatedSignals: activeSignal.parallelSignals.map((item) => `${item.label}（${formatDaysToTarget(now, item.targetDate)}）`),
            },
            signalContext: {
              id: activeSignal.id ?? "",
              title: activeSignal.title ?? "",
              category: activeSignal.category ?? "daily",
              targetLabel: activeSignal.targetLabel ?? "",
              daysToTarget: formatDaysToTarget(now, activeSignal.targetDate),
              reason: buildCalendarSignalReason(activeSignal, now),
              insight: activeSignal.insight ?? "",
              action: activeSignal.action ?? "",
              writingAngle: activeSignal.writingAngle ?? "",
              avoidAngle: activeSignal.avoidAngle ?? "",
            },
            property: {
              city,
              area,
            extraNote,
            tags: selectedFeatures,
            features: selectedFeatures,
          },
        }),
      });
      const data = await response.json().catch(() => null);
      const nextResponse = normalizeContentCardsResponse(data);
      const nextCards = nextResponse.cards;

      if (nextCards.length) {
        setContentCards(nextCards);
        setContentSignalKind(nextResponse.signalKind);
        setContentLocationType(nextResponse.locationType);
        setSelectedGeneratorCardId(nextCards[0].id);
        setExpandedCardId(nextCards[0].id);
        setExpandedDetailsCardId(null);
        setVariantSeed("scene");
      } else {
        setContentCards([]);
        setContentSignalKind(nextResponse.signalKind);
        setContentLocationType(nextResponse.locationType);
        setSelectedGeneratorCardId(null);
        setExpandedCardId(null);
        setRecommendationError("方向推荐失败，请稍后重试。");
      }
    } catch {
      setContentCards([]);
      setContentSignalKind(null);
      setContentLocationType(null);
      setSelectedGeneratorCardId(null);
      setExpandedCardId(null);
      setRecommendationError("方向推荐失败，请稍后重试。");
    } finally {
      setIsRecommendingCards(false);
    }
  }

  async function handleGeneratePost(nextVariantSeed: VariantSeed = variantSeed) {
    if (!selectedGeneratorCard) return;

    const { city, area } = parsePropertyInput(propertyInput);
    if (false && !city) {
      setGenerationError("先填写城市或目的地");
      setGeneratedPost(null);
      return;
    }

    setGenerationError(null);
    setCopyFeedback(null);
    setVariantSeed(nextVariantSeed);
    setIsGeneratingPost(true);

    const fallbackPost = createGeneratedPost({
      card: selectedGeneratorCard,
      city,
      features: selectedFeatures,
      extraNote,
      variantSeed: nextVariantSeed,
    });

    try {
      const response = await fetch("/api/generate-post-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPostCopyRequest({
          signal: activeSignal,
          now,
          direction: selectedGeneratorCard,
          city,
          area,
          propertyTags,
          features: selectedFeatures,
          extraNote,
          signalKind: contentSignalKind,
          locationType: contentLocationType,
          variantSeed: nextVariantSeed,
        })),
      });
      const data = await response.json().catch(() => null);
      const nextPost = normalizeGeneratedPost(data, selectedGeneratorCard.id);

      setGeneratedPost(nextPost ?? fallbackPost);
    } catch {
      setGeneratedPost(fallbackPost);
    } finally {
      setIsGeneratingPost(false);
    }
  }

  function handleSwitchWriting() {
    void handleGeneratePost(getNextVariantSeed(variantSeed));
  }

  async function handleCopyPost(post: GeneratedPost) {
    try {
      await navigator.clipboard.writeText(formatPostForCopy(post));
      setCopyFeedback("已复制");
    } catch {
      setCopyFeedback("复制失败，请手动选中内容复制。");
    }
  }

  function handleSaveMaterial(post: GeneratedPost) {
    if (!selectedGeneratorCard) return;

    const nextMaterial: MaterialLibraryItem = {
      id: `material_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
      signalTitle: activeSignal.title,
      signalLabel: isManualPerspective ? getSignalMenuLabel(activeSignal) : "自动推荐",
      signalMode: isManualPerspective ? "manual" : "auto",
      directionTitle: selectedGeneratorCard.title,
      directionType: selectedGeneratorCard.typeLabel,
      propertyInput,
      selectedTags: selectedFeatures,
      extraNote,
      postTitle: post.title,
      postBody: post.body,
      postLocation: post.location,
      postTags: post.tags,
      source: post.source,
    };

    const currentMaterials = readMaterialLibraryItems();
    writeMaterialLibraryItems([nextMaterial, ...currentMaterials].slice(0, 50));
    setCopyFeedback("已加入素材库");
  }

  return (
    <section className="w-full max-w-[1120px]">
      <div className="mb-5">
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.01em] text-[#1E2329] md:text-[34px]">
          内容规划
        </h1>
      </div>

      {copyFeedback ? (
        <div className="mb-4 rounded-[16px] border border-[#F1DA83] bg-[#FFF9E6] px-4 py-3 text-[13px] font-medium leading-6 text-[#8A6A16]">
          {copyFeedback}
        </div>
      ) : null}

      {preparedDirections.length > 0 ? (
        <section className="mb-4 rounded-[18px] border border-[#E5EAF1] bg-white px-4 py-3 shadow-[0_8px_24px_rgba(30,35,41,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] font-medium leading-5 text-[#1E2329]">
              你有 {preparedDirections.length} 个方向待准备
            </p>
            <button
              type="button"
              onClick={() => setShowPreparedList((current) => !current)}
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[13px] font-medium text-[#A77C12] transition hover:bg-[#FFF4CC] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
            >
              查看
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
            </button>
          </div>

          {showPreparedList ? (
            <div className="mt-3 divide-y divide-[#EEF0F4] border-t border-[#EEF0F4] pt-1">
              {preparedDirections.map((direction) => (
                <div key={direction.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold leading-5 text-[#1E2329]">{direction.title}</p>
                    <p className="mt-0.5 text-[12px] leading-4 text-[#8A94A6]">
                      {formatMarkedTime(direction.markedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removePreparedDirection(direction.id)}
                    aria-label={`删除 ${direction.title}`}
                    title="删除"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8A94A6] transition hover:bg-[#FFF4F4] hover:text-[#B05B2B] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="rounded-[28px] bg-white p-5 shadow-[0_20px_60px_rgba(30,35,41,0.08)] md:p-6">
        <section className="rounded-[26px] border border-[#F0DFA0] bg-gradient-to-br from-[#FFF4CC] via-[#FFF9E8] to-white p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[13px] font-semibold leading-5 text-[#A77C12]">
                {isManualPerspective ? "当前视角" : "今日推荐"}
              </p>
              <h2 className="mt-2 text-[24px] font-semibold leading-tight text-[#1E2329] md:text-[28px]">
                {activeSignal.title}
              </h2>
            </div>
            <div className="relative flex flex-wrap items-center justify-end gap-2">
              <span className="inline-flex h-8 items-center rounded-full bg-[#1E2329] px-3 text-[12px] font-semibold text-white">
                {isManualPerspective ? `当前视角：${getSignalMenuLabel(activeSignal)}` : "自动推荐中"}
              </span>
              {isManualPerspective ? (
                <button
                  type="button"
                  onClick={handleBackToDefault}
                  className="inline-flex h-8 items-center justify-center rounded-full border border-[#EAD37D] bg-white/75 px-3 text-[12px] font-semibold text-[#8A6A16] transition hover:bg-[#FFF4CC] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
                >
                  恢复自动推荐
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsSignalMenuOpen((current) => !current)}
                  className="inline-flex h-8 items-center justify-center rounded-full border border-[#EAD37D] bg-white/75 px-3 text-[12px] font-semibold text-[#8A6A16] transition hover:bg-[#FFF4CC] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
                  aria-expanded={isSignalMenuOpen}
                >
                  切换视角 ▾
                </button>
              )}
              {isSignalMenuOpen ? (
                <div className="absolute right-0 top-10 z-20 w-[280px] overflow-hidden rounded-[18px] border border-[#E5EAF1] bg-white p-2 shadow-[0_18px_45px_rgba(30,35,41,0.16)]">
                  {signalOptions.map((signal) => (
                    <button
                      key={signal.id}
                      type="button"
                      onClick={() => handleSelectSignal(signal.id)}
                      className={[
                        "block w-full rounded-[14px] px-3 py-2.5 text-left transition focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15",
                        signal.id === activeSignal.id ? "bg-[#FFF4CC]" : "hover:bg-[#F7F9FC]",
                      ].join(" ")}
                    >
                      <span className="block text-[13px] font-semibold leading-5 text-[#1E2329]">
                        {getSignalMenuLabel(signal)}
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-5 text-[#8A94A6]">
                        {getSignalMenuDescription(signal)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <p className="mt-3 text-[15px] font-semibold leading-7 text-[#1E2329]">
            {buildCalendarSignalReason(activeSignal, now)}
          </p>
          {visibleParallelSignals.length > 0 ? (
            <p className="mt-4 text-[13px] leading-5 text-[#A0A7B2]">
              同期可铺：{visibleParallelSignals.map((signal) => `${signal.label}（${formatDaysToTarget(now, signal.targetDate)}）`).join(" | ")}
            </p>
          ) : null}
        </section>

        <PropertyBriefPanel
          propertyInput={propertyInput}
          tags={propertyTags}
          expanded={arePropertyTagsExpanded}
          extraNote={extraNote}
          isLoading={isRecommendingCards}
          error={recommendationError}
          onPropertyInputChange={(value) => {
            setPropertyInput(value);
            setGeneratedPost(null);
            setGenerationError(null);
            setCopyFeedback(null);
            setRecommendationError(null);
          }}
          onRemoveTag={(tag) => {
            setPropertyTags((currentTags) => removeTagFromGroups(currentTags, tag));
            setGeneratedPost(null);
            setCopyFeedback(null);
          }}
          onToggleExpanded={() => setArePropertyTagsExpanded((current) => !current)}
          onExtraNoteChange={(value) => {
            setExtraNote(value);
            setGeneratedPost(null);
            setCopyFeedback(null);
          }}
          onOpenTagModal={openTagModal}
          onConfirm={() => void handleConfirmPropertyRecommend()}
        />

        <PropertyTagModal
          open={isTagModalOpen}
          draftTags={draftPropertyTags}
          selectedTags={draftSelectedTags}
          searchKeyword={tagSearchKeyword}
          customTagInput={customTagInput}
          onSearchChange={setTagSearchKeyword}
          onCustomTagInputChange={setCustomTagInput}
          onToggleTag={toggleDraftPropertyTag}
          onRemoveTag={removeDraftPropertyTag}
          onAddCustomTag={addCustomTag}
          onCancel={closeTagModal}
          onConfirm={confirmTagModal}
        />

        <section className="mt-6">
          <div className="mb-3 text-center">
            <h2 className="text-[22px] font-semibold leading-tight text-[#1E2329]">现在优先看这 3 个方向</h2>
          </div>

          {cards.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[#DDE4EE] bg-[#FBFDFF] px-4 py-6 text-center text-[14px] font-medium text-[#8A94A6]">
              填写房源信息后，点击“确认房源，推荐方向”生成三张方向卡。
            </div>
          ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {cards.map((card) => {
              const expanded = expandedCardId === card.id;
              const prepared = preparedDirections.some((direction) => direction.cardId === card.id);
              const styles = toneStyles[card.tone];
              const CardIcon = styles.icon;

              return (
                <article
                  key={card.id}
                  className={[
                    "flex h-full flex-col rounded-[22px] border px-4 py-4 transition",
                    expanded ? styles.expanded : `${styles.article} shadow-[0_8px_20px_rgba(30,35,41,0.04)]`,
                  ].join(" ")}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleCard(card.id)}
                    className="flex flex-1 flex-col text-left focus:outline-none"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${styles.badge}`}>
                          <CardIcon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-[18px] font-semibold leading-6 text-[#1E2329]">{card.title}</h3>
                          <p className={`mt-1 text-[12px] font-semibold leading-4 ${styles.soft}`}>{card.typeLabel ?? `${styles.label}方向`}</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-[#E5EAF1] bg-white/75 px-2.5 py-1 text-[12px] font-semibold leading-none text-[#6B7280]">
                        {expanded ? "收起 ▴" : "展开 ▾"}
                      </span>
                    </div>
                    <p className="mt-3 text-[14px] leading-7 text-[#6B7280]">{card.reason}</p>
                  </button>

                  {expanded ? (
                    <div className="mt-4 space-y-3 border-t border-[#E9EDF3] pt-4">
                      <CoreRecipeBlock>
                        <RecipeFit card={card} />
                      </CoreRecipeBlock>
                      <CoreRecipeBlock>
                        <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">标题方向 + 正文框架</p>
                        <ul className="mt-2 space-y-2 text-[13px] leading-6 text-[#6B7280]">
                          {(card.titleDirections ?? card.titleIdeas.map((idea) => ({ label: "标题", example: idea }))).slice(0, 3).map((item) => (
                            <li key={`${item.label}-${item.example}`}>{item.label}：{item.example}</li>
                          ))}
                          <li className="whitespace-pre-line">{card.bodyFrameworkText ?? `开头：${card.bodyFramework.hook}\n展开：${card.bodyFramework.sceneOne}\n收尾：${card.bodyFramework.ending}`}</li>
                        </ul>
                      </CoreRecipeBlock>

                      <button
                        type="button"
                        onClick={() => setExpandedDetailsCardId((currentCardId) => (
                          currentCardId === card.id ? null : card.id
                        ))}
                        className="text-[13px] font-semibold leading-5 text-[#8A94A6] transition hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
                      >
                        更多细节 {expandedDetailsCardId === card.id ? "▴" : "▾"}
                      </button>

                      {expandedDetailsCardId === card.id ? (
                        <div className="space-y-3 rounded-[16px] border border-[#EEF0F4] bg-white/55 p-3">
                          <RecipeSection title="侧重点" items={card.focus ? [card.focus] : card.emphasis} />
                          <RecipeSection title="替代角度 / 可变方案" items={card.alternativeAngle ? [card.alternativeAngle] : card.alternatives ?? []} />
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                </article>
              );
            })}
          </div>
          )}
        </section>

        {cards.length ? (
          <PostGeneratorPanel
            cards={cards}
            selectedCardId={selectedGeneratorCard?.id ?? ""}
            city={parsedPropertyInput.city}
            features={selectedFeatures}
            extraNote={extraNote}
            generatedPost={generatedPost}
            generationError={generationError}
            isGenerating={isGeneratingPost}
            copyFeedback={copyFeedback}
            onSelectCard={(cardId) => {
              setSelectedGeneratorCardId(cardId);
              setVariantSeed("scene");
              setGeneratedPost(null);
              setGenerationError(null);
              setCopyFeedback(null);
            }}
            onCityChange={(value) => {
              setPropertyInput(value);
              setGeneratedPost(null);
              setGenerationError(null);
              setCopyFeedback(null);
            }}
            onExtraNoteChange={(value) => {
              setExtraNote(value);
              setGeneratedPost(null);
              setCopyFeedback(null);
            }}
            onToggleFeature={toggleFeature}
            onGenerate={() => void handleGeneratePost("scene")}
            onCopy={handleCopyPost}
            onSaveToLibrary={handleSaveMaterial}
            onSwitchWriting={handleSwitchWriting}
          />
        ) : null}

        <AvoidTipBar
          avoid={activeSignal.avoid}
          open={showAvoidReason}
          onToggle={() => setShowAvoidReason((current) => !current)}
        />
      </div>
    </section>
  );
}

function AvoidTipBar({
  avoid,
  open,
  onToggle,
}: {
  avoid: AvoidTip;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <section className="mt-5 rounded-[16px] border border-[#EAD7C7] bg-[#FFF8F4] px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] leading-6">
        <AlertTriangle className="h-4 w-4 shrink-0 text-[#B05B2B]" />
        <p className="font-semibold text-[#1E2329]">
          这两天暂时少发：{avoid.title}。
        </p>
        <p className="text-[#6B7280]">
          建议换成：{avoid.alternatives.join(" / ")}
        </p>
        <button
          type="button"
          onClick={onToggle}
          className="ml-auto text-[12px] font-semibold text-[#B05B2B] transition hover:text-[#8F4623] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
        >
          查看原因 {open ? "▴" : "▾"}
        </button>
      </div>
      {open ? (
        <p className="mt-2 border-t border-[#EAD7C7]/70 pt-2 text-[13px] leading-6 text-[#6B7280]">
          原因：{avoid.reason}
        </p>
      ) : null}
    </section>
  );
}

function PropertyBriefPanel({
  propertyInput,
  tags,
  expanded,
  extraNote,
  isLoading,
  error,
  onPropertyInputChange,
  onRemoveTag,
  onToggleExpanded,
  onExtraNoteChange,
  onOpenTagModal,
  onConfirm,
}: {
  propertyInput: string;
  tags: PropertyTags;
  expanded: boolean;
  extraNote: string;
  isLoading: boolean;
  error: string | null;
  onPropertyInputChange: (value: string) => void;
  onRemoveTag: (tag: string) => void;
  onToggleExpanded: () => void;
  onExtraNoteChange: (value: string) => void;
  onOpenTagModal: () => void;
  onConfirm: () => void;
}) {
  const selectedTags = flattenPropertyTags(tags);
  const visibleTags = expanded ? selectedTags : selectedTags.slice(0, 6);
  const hiddenTagCount = Math.max(0, selectedTags.length - visibleTags.length);
  const city = propertyInput;
  const area = "";
  const onCityChange = onPropertyInputChange;
  const onAreaChange = onPropertyInputChange;

  return (
    <section className="mt-5 rounded-[22px] border border-[#E5EAF1] bg-[#FBFDFF] p-4 shadow-[0_10px_28px_rgba(30,35,41,0.05)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[16px] font-semibold leading-6 text-[#1E2329]">填写房源信息</p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <label className="flex flex-col gap-2">
          <span className="flex h-8 items-center text-[13px] font-semibold leading-5 text-[#1E2329]">城市 / 房源信息</span>
          <input
            value={propertyInput}
            onChange={(event) => onPropertyInputChange(event.target.value)}
            placeholder="例如：北京 / 前门 / 如意民宿"
            title="可填写具体房源名称或地标（选填），用于精确生成方向卡和文案"
            className="h-12 w-full rounded-[12px] border border-[#DDE4EE] bg-white px-3 text-[13px] text-[#1E2329] outline-none transition placeholder:text-[#B4BBC7] focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
          />
        </label>
        <PropertyTagSummary
          selectedTags={selectedTags}
          visibleTags={visibleTags}
          hiddenTagCount={hiddenTagCount}
          expanded={expanded}
          onRemoveTag={onRemoveTag}
          onToggleExpanded={onToggleExpanded}
          onOpenTagModal={onOpenTagModal}
        />
      </div>

      <div className="hidden">
      <div className="mt-3 grid gap-3 md:grid-cols-[0.8fr_0.8fr_1.3fr]">
        <label className="block">
          <span className="text-[13px] font-semibold leading-5 text-[#1E2329]">城市 / 目的地</span>
          <input
            value={city}
            onChange={(event) => onCityChange(event.target.value)}
            placeholder="例如：北京怀柔 / 大理古城 / 青岛市中心"
            className="mt-2 h-10 w-full rounded-[12px] border border-[#DDE4EE] bg-white px-3 text-[13px] text-[#1E2329] outline-none transition placeholder:text-[#B4BBC7] focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
          />
        </label>

        <label className="block">
          <span className="text-[13px] font-semibold leading-5 text-[#1E2329]">区域 / 地标</span>
          <input
            value={area}
            onChange={(event) => onAreaChange(event.target.value)}
            placeholder="例如：前门 / 天坛公园 / 洱海边"
            className="mt-2 h-10 w-full rounded-[12px] border border-[#DDE4EE] bg-white px-3 text-[13px] text-[#1E2329] outline-none transition placeholder:text-[#B4BBC7] focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
          />
        </label>

        <div>
          <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">房源特点</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="flex min-h-10 flex-1 flex-wrap items-center gap-2 rounded-[12px] border border-[#E5EAF1] bg-white px-3 py-2">
              {selectedTags.length ? selectedTags.map((tag) => (
                <span key={tag} className="rounded-full border border-[#EAD37D] bg-[#FFF4CC] px-2.5 py-1 text-[12px] font-medium leading-none text-[#8A6A16]">
                  {tag}
                </span>
              )) : (
                <span className="text-[13px] leading-5 text-[#B4BBC7]">
                  选择房源照片里能看到的内容，如：离地铁近、落地窗、投影仪
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onOpenTagModal}
              className="shrink-0 rounded-full border border-[#DDE4EE] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#6B7280] transition hover:border-[#EAD37D] hover:text-[#A77C12] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
            >
              选择/编辑标签
            </button>
          </div>
          <div className="hidden">
            {featureOptions.map((feature) => {
              const selected = selectedTags.includes(feature);

              return (
                <button
                  key={feature}
                  type="button"
                  onClick={onOpenTagModal}
                  className={[
                    "rounded-full border px-3 py-1.5 text-[12px] font-medium leading-none transition focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15",
                    selected
                      ? "border-[#EAD37D] bg-[#FFF4CC] text-[#8A6A16]"
                      : "border-[#E5EAF1] bg-white text-[#8A94A6] hover:border-[#D4DCE8] hover:text-[#1E2329]",
                  ].join(" ")}
                >
                  {feature}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      </div>

      <label className="mt-4 block">
        <span className="text-[13px] font-semibold leading-5 text-[#1E2329]">补充说明（选填）</span>
        <textarea
          value={extraNote}
          onChange={(event) => onExtraNoteChange(event.target.value)}
          placeholder="有什么特别想强调的？（选填）"
          rows={2}
          className="mt-2 w-full resize-none rounded-[12px] border border-[#DDE4EE] bg-white px-3 py-2 text-[13px] leading-6 text-[#1E2329] outline-none transition placeholder:text-[#B4BBC7] focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
        />
      </label>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onConfirm}
          disabled={isLoading}
          className={[
            "inline-flex h-10 items-center justify-center gap-2 rounded-[14px] bg-[#1E2329] px-4 text-[13px] font-semibold text-white transition focus:outline-none focus:ring-4 focus:ring-[#1E2329]/10",
            isLoading ? "cursor-not-allowed opacity-65" : "hover:bg-[#303741]",
          ].join(" ")}
        >
          <Sparkles className="h-4 w-4" />
          {isLoading ? "推荐中..." : "确认房源，推荐方向"}
        </button>
      </div>

      {error ? <p className="mt-2 text-[13px] font-medium leading-5 text-[#B05B2B]">{error}</p> : null}
    </section>
  );
}

function PropertyTagSummary({
  selectedTags,
  visibleTags,
  hiddenTagCount,
  expanded,
  onRemoveTag,
  onToggleExpanded,
  onOpenTagModal,
}: {
  selectedTags: string[];
  visibleTags: string[];
  hiddenTagCount: number;
  expanded: boolean;
  onRemoveTag: (tag: string) => void;
  onToggleExpanded: () => void;
  onOpenTagModal: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-8 items-center justify-between gap-3">
        <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">房源标签</p>
        <button
          type="button"
          onClick={onOpenTagModal}
          className="inline-flex h-8 shrink-0 items-center rounded-full border border-[#DDE4EE] bg-white px-3 text-[12px] font-semibold text-[#6B7280] transition hover:border-[#EAD37D] hover:text-[#A77C12] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
        >
          选择/编辑房源标签
        </button>
      </div>
      <div
        className={[
          "flex min-h-12 flex-wrap items-center gap-2 rounded-[12px] border border-[#E5EAF1] bg-white px-3 py-2",
          expanded ? "" : "max-h-20 overflow-hidden",
        ].join(" ")}
      >
        {selectedTags.length ? visibleTags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onRemoveTag(tag)}
            className="inline-flex items-center gap-1 rounded-full border border-[#EAD37D] bg-[#FFF4CC] px-2.5 py-1 text-[12px] font-medium leading-none text-[#8A6A16]"
          >
            {tag}
            <X className="h-3 w-3" />
          </button>
        )) : (
          <span className="text-[13px] leading-5 text-[#B4BBC7]">
            选择房源照片里能看到的内容，如：离地铁近、落地窗、投影仪
          </span>
        )}
        {hiddenTagCount > 0 ? (
          <button
            type="button"
            onClick={onToggleExpanded}
            className="rounded-full border border-[#DDE4EE] bg-white px-2.5 py-1 text-[12px] font-semibold leading-none text-[#6B7280]"
          >
            已选 {selectedTags.length} 个 · 展开
          </button>
        ) : expanded && selectedTags.length > 8 ? (
          <button
            type="button"
            onClick={onToggleExpanded}
            className="rounded-full border border-[#DDE4EE] bg-white px-2.5 py-1 text-[12px] font-semibold leading-none text-[#6B7280]"
          >
            收起
          </button>
        ) : null}
      </div>
    </div>
  );
}

function PropertyTagModal({
  open,
  draftTags,
  selectedTags,
  searchKeyword,
  customTagInput,
  onSearchChange,
  onCustomTagInputChange,
  onToggleTag,
  onRemoveTag,
  onAddCustomTag,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  draftTags: PropertyTags;
  selectedTags: string[];
  searchKeyword: string;
  customTagInput: string;
  onSearchChange: (value: string) => void;
  onCustomTagInputChange: (value: string) => void;
  onToggleTag: (groupKey: PropertyTagGroupKey, tag: string) => void;
  onRemoveTag: (tag: string) => void;
  onAddCustomTag: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  const keyword = searchKeyword.trim().toLowerCase();
  const visibleGroups = PROPERTY_TAG_GROUPS
    .map((group) => ({
      ...group,
      tags: keyword ? group.tags.filter((tag) => tag.toLowerCase().includes(keyword)) : group.tags,
    }))
    .filter((group) => group.tags.length > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2329]/35 px-4 py-6">
      <section className="max-h-[88vh] w-full max-w-[760px] overflow-hidden rounded-[24px] bg-white shadow-[0_24px_80px_rgba(30,35,41,0.22)]">
        <div className="flex items-start justify-between gap-4 border-b border-[#EEF0F4] px-5 py-4">
          <div>
            <h3 className="text-[18px] font-semibold leading-6 text-[#1E2329]">选择房源标签</h3>
            <p className="mt-1 text-[13px] leading-5 text-[#8A94A6]">
              描述房源照片里有什么，系统会据此推荐方向和生成文案。
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="关闭"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#8A94A6] transition hover:bg-[#F4F6FA] hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[calc(88vh-142px)] overflow-y-auto px-5 py-4">
          <input
            value={searchKeyword}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="搜索标签，如：地铁 / 落地窗 / 投影仪"
            className="h-10 w-full rounded-[12px] border border-[#DDE4EE] bg-white px-3 text-[13px] text-[#1E2329] outline-none transition placeholder:text-[#B4BBC7] focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
          />

          <div className="mt-4 rounded-[16px] border border-[#EEF0F4] bg-[#FBFDFF] p-3">
            <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">已选标签</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {selectedTags.length ? selectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onRemoveTag(tag)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#EAD37D] bg-[#FFF4CC] px-2.5 py-1 text-[12px] font-medium leading-none text-[#8A6A16]"
                >
                  {tag}
                  <X className="h-3 w-3" />
                </button>
              )) : (
                <span className="text-[13px] leading-5 text-[#B4BBC7]">还没有选择标签</span>
              )}
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {visibleGroups.map((group) => (
              <section key={group.key}>
                <div className="flex items-baseline gap-2">
                  <p className="text-[14px] font-semibold leading-6 text-[#1E2329]">{group.title}</p>
                  <p className="text-[12px] leading-5 text-[#8A94A6]">{group.desc}</p>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {group.tags.map((tag) => {
                    const selected = draftTags[group.key].includes(tag);

                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onToggleTag(group.key, tag)}
                        className={[
                          "rounded-full border px-3 py-1.5 text-[12px] font-medium leading-none transition focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15",
                          selected
                            ? "border-[#EAD37D] bg-[#FFF4CC] text-[#8A6A16]"
                            : "border-[#E5EAF1] bg-white text-[#8A94A6] hover:border-[#D4DCE8] hover:text-[#1E2329]",
                        ].join(" ")}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-5 rounded-[16px] border border-[#EEF0F4] bg-white p-3">
            <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">自定义标签</p>
            <div className="mt-2 flex gap-2">
              <input
                value={customTagInput}
                onChange={(event) => onCustomTagInputChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    onAddCustomTag();
                  }
                }}
                placeholder="输入没有覆盖到的标签，回车添加"
                className="h-10 min-w-0 flex-1 rounded-[12px] border border-[#DDE4EE] bg-white px-3 text-[13px] text-[#1E2329] outline-none transition placeholder:text-[#B4BBC7] focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
              />
              <button
                type="button"
                onClick={onAddCustomTag}
                className="rounded-[12px] border border-[#DDE4EE] bg-white px-3 text-[13px] font-semibold text-[#6B7280] transition hover:border-[#EAD37D] hover:text-[#A77C12] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
              >
                添加
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#EEF0F4] px-5 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-[14px] border border-[#DDE4EE] bg-white px-4 text-[13px] font-semibold text-[#6B7280] transition hover:bg-[#F8FAFD] hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
          >
            取消
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-10 rounded-[14px] bg-[#1E2329] px-4 text-[13px] font-semibold text-white transition hover:bg-[#303741] focus:outline-none focus:ring-4 focus:ring-[#1E2329]/10"
          >
            确认选择
          </button>
        </div>
      </section>
    </div>
  );
}

function PostGeneratorPanel({
  cards,
  selectedCardId,
  city,
  features,
  extraNote,
  generatedPost,
  generationError,
  isGenerating,
  copyFeedback,
  onSelectCard,
  onCityChange,
  onExtraNoteChange,
  onToggleFeature,
  onGenerate,
  onCopy,
  onSaveToLibrary,
  onSwitchWriting,
}: {
  cards: DirectionCard[];
  selectedCardId: string;
  city: string;
  features: string[];
  extraNote: string;
  generatedPost: GeneratedPost | null;
  generationError: string | null;
  isGenerating: boolean;
  copyFeedback: string | null;
  onSelectCard: (cardId: string) => void;
  onCityChange: (value: string) => void;
  onExtraNoteChange: (value: string) => void;
  onToggleFeature: (feature: string) => void;
  onGenerate: () => void;
  onCopy: (post: GeneratedPost) => void;
  onSaveToLibrary: (post: GeneratedPost) => void;
  onSwitchWriting: () => void;
}) {
  const selectedCard = cards.find((card) => card.id === selectedCardId) ?? cards[0];

  return (
    <section className="mt-5 rounded-[22px] border border-[#E5EAF1] bg-[#FBFDFF] p-4 shadow-[0_10px_28px_rgba(30,35,41,0.05)]">
      <div>
        <p className="text-[16px] font-semibold leading-6 text-[#1E2329]">填写你要发的房源信息</p>
      </div>

      <div className="mt-3 grid gap-4">
        <div className="hidden">
          <label className="block">
            <span className="text-[13px] font-semibold leading-5 text-[#1E2329]">城市 / 目的地</span>
            <input
              value={city}
              onChange={(event) => onCityChange(event.target.value)}
              placeholder="例如：北京周边 / 江浙沪 / 大理 / 青岛"
              className="mt-2 h-10 w-full rounded-[12px] border border-[#DDE4EE] bg-white px-3 text-[13px] text-[#1E2329] outline-none transition placeholder:text-[#B4BBC7] focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
            />
          </label>

          <div>
            <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">房源特点</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {featureOptions.map((feature) => {
                const selected = features.includes(feature);

                return (
                  <button
                    key={feature}
                    type="button"
                    onClick={() => onToggleFeature(feature)}
                    className={[
                      "rounded-full border px-3 py-1.5 text-[12px] font-medium leading-none transition focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15",
                      selected
                        ? "border-[#EAD37D] bg-[#FFF4CC] text-[#8A6A16]"
                        : "border-[#E5EAF1] bg-white text-[#8A94A6] hover:border-[#D4DCE8] hover:text-[#1E2329]",
                    ].join(" ")}
                  >
                    {feature}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="text-[13px] font-semibold leading-5 text-[#1E2329]">补充说明（选填）</span>
            <textarea
              value={extraNote}
              onChange={(event) => onExtraNoteChange(event.target.value)}
              placeholder="有什么特别想强调的？（选填）"
              rows={2}
              className="mt-2 w-full resize-none rounded-[12px] border border-[#DDE4EE] bg-white px-3 py-2 text-[13px] leading-6 text-[#1E2329] outline-none transition placeholder:text-[#B4BBC7] focus:border-[#EAD37D] focus:ring-4 focus:ring-[#F6CD63]/15"
            />
          </label>
        </div>

        <div className="rounded-[16px] border border-[#EEF0F4] bg-white p-3">
          <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">用哪个方向生成？</p>
          <div className="mt-3 space-y-2">
            {cards.map((card) => {
              const styles = toneStyles[card.tone];
              const selected = selectedCard?.id === card.id;

              return (
                <label
                  key={card.id}
                  className={[
                    "flex cursor-pointer items-center gap-3 rounded-[14px] border px-3 py-2 transition",
                    selected
                      ? "border-[#EAD37D] bg-[#FFF9E8]"
                      : "border-[#EEF0F4] bg-white hover:bg-[#F8FAFD]",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="content-generator-direction"
                    checked={selected}
                    onChange={() => onSelectCard(card.id)}
                    className="h-4 w-4 accent-[#D3A825]"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold leading-5 text-[#1E2329]">{card.title}</span>
                    <span className={`block truncate text-[12px] leading-4 ${styles.soft}`}>
                      {card.typeLabel ?? `${styles.label}方向`}｜{getDirectionSummary(card)}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGenerate}
              disabled={isGenerating}
              className={[
                "inline-flex h-10 items-center justify-center gap-2 rounded-[14px] bg-[#1E2329] px-4 text-[13px] font-semibold text-white transition focus:outline-none focus:ring-4 focus:ring-[#1E2329]/10",
                isGenerating ? "cursor-not-allowed opacity-65" : "hover:bg-[#303741]",
              ].join(" ")}
            >
              <Sparkles className="h-4 w-4" />
              {isGenerating ? "生成中..." : "生成发帖内容"}
            </button>
            {generationError ? (
              <p className="text-[13px] font-medium leading-5 text-[#B05B2B]">{generationError}</p>
            ) : null}
          </div>
        </div>
      </div>

      {generatedPost ? (
        <section className="mt-5 rounded-[18px] border border-[#EAD7C7] bg-[#FFFDF8] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[15px] font-semibold leading-6 text-[#1E2329]">生成结果</p>
            </div>
            {copyFeedback ? (
              <p className="rounded-full bg-white px-3 py-1 text-[12px] font-medium text-[#6B7280]">
                {copyFeedback}
              </p>
            ) : null}
          </div>

          <div className="mt-3 space-y-3 text-[13px] leading-6 text-[#6B7280]">
            <ResultBlock title="标题" content={generatedPost.title} />
            <ResultBlock title="正文" content={generatedPost.body} preLine />
            <ResultBlock title="地点" content={generatedPost.location} />
            <ResultBlock title="标签" content={generatedPost.tags.map((tag) => `#${tag}`).join(" ")} />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onCopy(generatedPost)}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-[12px] border border-[#EAD37D] bg-white px-3 text-[13px] font-semibold text-[#A77C12] transition hover:bg-[#FFF4CC] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
            >
              <Clipboard className="h-4 w-4" />
              复制全文
            </button>
            <button
              type="button"
              onClick={onSwitchWriting}
              disabled={isGenerating}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-[12px] border border-[#DDE4EE] bg-white px-3 text-[13px] font-semibold text-[#6B7280] transition hover:bg-[#F8FAFD] hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
            >
              <RefreshCw className="h-4 w-4" />
              换个写法
            </button>
            <button
              type="button"
              onClick={() => onSaveToLibrary(generatedPost)}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-[12px] border border-[#DDE4EE] bg-white px-3 text-[13px] font-semibold text-[#6B7280] transition hover:bg-[#F8FAFD] hover:text-[#1E2329] focus:outline-none focus:ring-4 focus:ring-[#F6CD63]/15"
            >
              <Heart className="h-4 w-4" />
              加入素材库
            </button>
          </div>
        </section>
      ) : null}
    </section>
  );
}

function ResultBlock({ title, content, preLine = false }: { title: string; content: string; preLine?: boolean }) {
  return (
    <div>
      <p className="text-[12px] font-semibold leading-5 text-[#1E2329]">{title}</p>
      <p className={["mt-1 rounded-[12px] bg-white px-3 py-2", preLine ? "whitespace-pre-line" : ""].join(" ")}>
        {content}
      </p>
    </div>
  );
}

function CoreRecipeBlock({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[16px] border border-[#EEF0F4] bg-white/65 p-3">
      {children}
    </div>
  );
}

function RecipeFit({ card }: { card: DirectionCard }) {
  if (card.suitableSummary) {
    return (
      <div>
        <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">适合 / 不适合</p>
        <p className="mt-2 text-[13px] leading-6 text-[#6B7280]">{card.suitableSummary}</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">适合谁 / 不适合谁</p>
      <div className="mt-2 space-y-1.5 text-[13px] leading-6 text-[#6B7280]">
        <p className="flex gap-2">
          <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-[#5E8F3E]" />
          <span>适合：{card.suitable.join(" / ")}</span>
        </p>
        <p className="flex gap-2">
          <X className="mt-1 h-3.5 w-3.5 shrink-0 text-[#B05B2B]" />
          <span>不适合：{card.unsuitable.join("、")}</span>
        </p>
      </div>
    </div>
  );
}

function RecipeSection({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-[13px] font-semibold leading-5 text-[#1E2329]">{title}</p>
      <ul className="mt-2 space-y-1.5 text-[13px] leading-6 text-[#6B7280]">
        {items.map((item) => (
          <li key={item}>- {item}</li>
        ))}
      </ul>
    </div>
  );
}

function flattenPropertyTags(tags: PropertyTags) {
  return Array.from(new Set([
    ...tags.location,
    ...tags.space,
    ...tags.facility,
    ...tags.useCase,
  ].filter(Boolean)));
}

function clonePropertyTags(tags: PropertyTags): PropertyTags {
  return {
    location: [...tags.location],
    space: [...tags.space],
    facility: [...tags.facility],
    useCase: [...tags.useCase],
  };
}

function categorizeMaterialTags(tags: string[]): PropertyTags {
  return tags.reduce<PropertyTags>((result, tag) => {
    const cleanTag = tag.trim();
    if (!cleanTag) return result;
    const matchedGroup = PROPERTY_TAG_GROUPS.find((group) => group.tags.includes(cleanTag));
    const groupKey = matchedGroup?.key ?? "facility";

    if (!result[groupKey].includes(cleanTag)) {
      result[groupKey].push(cleanTag);
    }

    return result;
  }, clonePropertyTags(EMPTY_PROPERTY_TAGS));
}

function toggleTagInGroup(tags: PropertyTags, groupKey: PropertyTagGroupKey, tag: string): PropertyTags {
  const cleanTag = tag.trim();
  if (!cleanTag) return tags;
  const currentGroup = tags[groupKey];

  return {
    ...tags,
    [groupKey]: currentGroup.includes(cleanTag)
      ? currentGroup.filter((item) => item !== cleanTag)
      : [...currentGroup, cleanTag],
  };
}

function removeTagFromGroups(tags: PropertyTags, tag: string): PropertyTags {
  return {
    location: tags.location.filter((item) => item !== tag),
    space: tags.space.filter((item) => item !== tag),
    facility: tags.facility.filter((item) => item !== tag),
    useCase: tags.useCase.filter((item) => item !== tag),
  };
}

function hasPropertyTag(tags: PropertyTags, tag: string) {
  return flattenPropertyTags(tags).some((item) => item === tag);
}

function parsePropertyInput(value: string) {
  const parts = value
    .split(/[—\-–/｜|,，、]/)
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    city: parts[0] ?? value.trim(),
    area: parts.slice(1).join(" / "),
  };
}

function getDirectionSummary(card: DirectionCard) {
  if (card.id === "friends-yard-party" || card.id === "friends-yard-gathering") return "适合多人聚会、包院、聊天拍照";
  if (card.id === "slow-two-days" || card.id === "two-days-slow-trip") return "适合讲路线、成本、真实体验";
  if (card.tone === "social") return "适合多人聚会、包院、聊天拍照";
  if (card.tone === "evaluation") return "适合讲路线、成本、真实体验";
  return "适合近郊短途、住一晚放松";
}

function normalizeContentCardsResponse(value: unknown) {
  if (!value || typeof value !== "object") {
    return { cards: [], signalKind: null, locationType: null };
  }

  const response = value as {
    cards?: unknown;
    signalKind?: unknown;
    locationType?: unknown;
  };
  const cards = response.cards;
  if (!Array.isArray(cards)) {
    return {
      cards: [],
      signalKind: normalizeSignalKind(response.signalKind),
      locationType: normalizeLocationType(response.locationType),
    };
  }

  const normalizedCards = cards
    .map(normalizeContentCard)
    .filter((card): card is DirectionCard => Boolean(card));

  return {
    cards: normalizedCards.length === 3 ? normalizedCards : [],
    signalKind: normalizeSignalKind(response.signalKind),
    locationType: normalizeLocationType(response.locationType),
  };
}

function normalizeSignalKind(value: unknown): SignalKind | null {
  return value === "周末短途" || value === "端午预热" || value === "暑假" ? value : null;
}

function normalizeLocationType(value: unknown): LocationType | null {
  return value === "市中心" || value === "近郊" || value === "景区周边" || value === "未知" ? value : null;
}

function normalizeContentCard(value: unknown): DirectionCard | null {
  if (!value || typeof value !== "object") return null;
  const card = value as Partial<ContentDirectionCard>;
  const strategy = directionStrategies.find((item) => item.id === card.id);
  if (!strategy) return null;
  const rawTitle = typeof card.title === "string" ? card.title.trim() : "";
  const safeTitle = rawTitle.length >= 2 && rawTitle.length <= 14 ? rawTitle : strategy.title;

  const titleDirections = Array.isArray(card.titleDirections)
    ? card.titleDirections
        .filter((item): item is { label: string; example: string } => (
          Boolean(item)
          && typeof item.label === "string"
          && Boolean(item.label.trim())
          && typeof item.example === "string"
          && Boolean(item.example.trim())
        ))
        .map((item) => ({ label: item.label.trim(), example: item.example.trim() }))
        .slice(0, 3)
    : [];
  const whatToShoot = Array.isArray(card.whatToShoot)
    ? card.whatToShoot.filter((item): item is string => typeof item === "string" && Boolean(item.trim())).map((item) => item.trim()).slice(0, 3)
    : [];

  if (
    !card.suitableSummary
    || whatToShoot.length !== 3
    || titleDirections.length !== 3
    || !card.bodyFramework
    || !card.focus
    || !card.alternativeAngle
  ) {
    return null;
  }

  return contentCardToDirectionCard({
    id: strategy.id,
    title: safeTitle,
    type: strategy.type,
    summary: strategy.summary,
    suitableSummary: card.suitableSummary.trim(),
    whatToShoot,
    titleDirections,
    bodyFramework: card.bodyFramework.trim(),
    focus: card.focus.trim(),
    alternativeAngle: card.alternativeAngle.trim(),
    source: card.source === "ai" ? "ai" : "fallback",
  });
}

function mapContentCards(cards: ContentDirectionCard[]) {
  return cards.map(contentCardToDirectionCard);
}

function contentCardToDirectionCard(card: ContentDirectionCard): DirectionCard {
  const strategy = directionStrategies.find((item) => item.id === card.id);
  const tone = getCardTone(card.id);

  return {
    id: card.id,
    tone,
    title: card.title,
    typeLabel: card.type,
    reason: card.summary,
    tags: strategy?.suitable ?? [],
    suitable: strategy?.suitable ?? [],
    unsuitable: strategy?.notSuitableFor ?? [],
    shootingTasks: card.whatToShoot,
    titleIdeas: card.titleDirections.map((item) => item.example),
    titleDirections: card.titleDirections,
    bodyFramework: {
      hook: card.bodyFramework,
      sceneOne: card.bodyFramework,
      sceneTwo: card.focus,
      ending: card.alternativeAngle,
    },
    bodyFrameworkText: card.bodyFramework,
    emphasis: [card.focus],
    alternatives: [card.alternativeAngle],
    suitableSummary: card.suitableSummary,
    focus: card.focus,
    alternativeAngle: card.alternativeAngle,
    source: card.source,
  };
}

function getCardTone(id: string): CardTone {
  if (id === "friends-yard-party" || id === "bestie-shopping-night") return "social";
  if (
    id === "slow-two-days"
    || id === "city-scenic-doorstep"
    || id === "family-city-easy-stay"
    || id === "scenic-walkable-stay"
    || id === "family-scenic-stay"
  ) return "evaluation";
  return "emotion";
}

function getNextVariantSeed(seed: VariantSeed): VariantSeed {
  if (seed === "scene") return "number";
  if (seed === "number") return "chat";
  return "scene";
}

function getVariantSeedIndex(seed: VariantSeed) {
  if (seed === "number") return 1;
  if (seed === "chat") return 2;
  return 0;
}

function buildPostCopyRequest({
  signal,
  now,
  direction,
  city,
  area,
  propertyTags,
  features,
  extraNote,
  signalKind,
  locationType,
  variantSeed,
}: {
  signal: ContentSignal;
  now: Date;
  direction: DirectionCard;
  city: string;
  area: string;
  propertyTags: PropertyTags;
  features: string[];
  extraNote: string;
  signalKind: SignalKind | null;
  locationType: LocationType | null;
  variantSeed: VariantSeed;
}) {
  const strategy = directionStrategies.find((item) => item.id === direction.id);
  const calendarSignal = {
    title: signal.title,
    reason: buildCalendarSignalReason(signal, now),
    relatedSignals: signal.parallelSignals.map((item) => `${item.label}（${formatDaysToTarget(now, item.targetDate)}）`),
  };

  return {
    signalKind,
    locationType,
    signalContext: {
      id: signal.id,
      title: signal.title,
      category: signal.category,
      targetLabel: signal.targetLabel,
      daysToTarget: formatDaysToTarget(now, signal.targetDate),
      reason: calendarSignal.reason,
      insight: signal.insight,
      action: signal.action,
      writingAngle: signal.writingAngle,
      avoidAngle: signal.avoidAngle,
    },
    calendarSignal,
    direction: {
      title: direction.title,
      type: direction.typeLabel ?? `${toneStyles[direction.tone].label}方向`,
      summary: direction.reason,
      strategy: {
        coreEmotion: direction.focus ?? direction.emphasis.join(" / "),
        shouldWrite: [
          direction.bodyFrameworkText ?? direction.bodyFramework.hook,
          direction.bodyFramework.sceneOne,
          direction.bodyFramework.ending,
          direction.alternativeAngle ?? "",
        ].filter(Boolean),
        avoidWrite: [
          ...(strategy?.notSuitableFor ?? direction.unsuitable),
          "景点攻略合集",
          "周边游 Top 排行",
          "性价比推荐",
          "夸张营销广告",
          "泛泛的周末去哪玩",
        ],
        suitableFor: strategy?.suitable ?? direction.suitable,
        notSuitableFor: strategy?.notSuitableFor ?? direction.unsuitable,
      },
    },
    property: {
      city,
      area,
      tags: propertyTags,
      features,
      extraNote,
    },
    variantSeed,
  };
}

function normalizeGeneratedPost(value: unknown, cardId: string): GeneratedPost | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Partial<GeneratedPost>;
  const title = typeof item.title === "string" ? item.title.trim() : "";
  const body = typeof item.body === "string" ? item.body.trim() : "";
  const location = typeof item.location === "string" ? item.location.trim() : "";
  const tags = Array.isArray(item.tags)
    ? item.tags
        .filter((tag): tag is string => typeof tag === "string" && Boolean(tag.trim()))
        .map((tag) => tag.trim().replace(/^#/, ""))
        .slice(0, 8)
    : [];

  if (!title || !body || !location || tags.length === 0) return null;

  return {
    cardId,
    title,
    body,
    location,
    tags,
    source: item.source === "ai" ? "ai" : "fallback",
  };
}

function createGeneratedPost({
  card,
  city,
  features,
  extraNote,
  variantSeed,
}: {
  card: DirectionCard;
  city: string;
  features: string[];
  extraNote: string;
  variantSeed: VariantSeed;
}): GeneratedPost {
  const cleanFeatures = features.length ? features : card.suitable.slice(0, 3);
  const note = extraNote.trim();
  const title = createPostTitle(card, city, cleanFeatures, variantSeed);
  const body = createPostBody(card, city, cleanFeatures, note, variantSeed);

  return {
    cardId: card.id,
    title,
    body,
    location: city,
    tags: createPostTags(card, city, cleanFeatures),
    source: "fallback",
  };
}

function createPostTitle(card: DirectionCard, city: string, features: string[], variantSeed: VariantSeed) {
  const primaryFeature = features[0] ?? card.tags[0] ?? "短途";

  const toneVariants: Record<CardTone, string[]> = {
    emotion: [
      `下班后 2 小时，住进${city}的松弛感里`,
      `不请假也能住一晚的${city}小院`,
      `${city}${primaryFeature ? ` · ${primaryFeature}` : ""}，把周末拉长一点`,
    ],
    evaluation: [
      `${city}两天一夜，别只看照片`,
      `住一晚值不值？我会先看这 5 点`,
      `${city}短途不赶路路线，适合直接抄作业`,
    ],
    social: [
      `4-6 人周末住哪？${city}这个局刚好`,
      `${city}朋友小聚，别只订房间`,
      `不用跑远的朋友局｜${city}`,
    ],
  };

  const variants = toneVariants[card.tone];
  const variantIndex = getVariantSeedIndex(variantSeed);

  return variants[variantIndex % variants.length];
}

function createPostBody(
  card: DirectionCard,
  city: string,
  features: string[],
  extraNote: string,
  variantSeed: VariantSeed,
) {
  const featureText = features.join("、");
  const noteSentence = extraNote ? `我会顺手把${extraNote}这一点写进去，读起来会更像真实筛选，而不是硬推。` : "";
  const focusText = card.emphasis.join("、");
  const variant = getVariantSeedIndex(variantSeed) % 3;

  if (card.tone === "evaluation") {
    const variants = [
      [
        `这次看${city}，我会先排除那种照片很好看、但住起来要一直赶路的地方。`,
        `这间更适合两天一夜，重点是${featureText}。这些信息比“风景很美”更有用，至少能先判断自己会不会累。`,
        `第一天下午到，先把行李放下，不用急着跑景点。第二天睡醒再走，节奏会舒服很多。`,
        noteSentence || `如果只是想换个地方放空一晚，这种低决策成本的房源会比大而全攻略更实用。`,
      ],
      [
        `${city}短途我现在会先看 3 件事：路程麻不麻烦、到店后能不能休息、第二天会不会被行程推着走。`,
        `这间房源比较加分的是${featureText}，不太像只适合拍照的地方。`,
        `适合想住一晚、睡个好觉、顺便附近吃点东西的人。不太适合想一天打卡很多景点的人。`,
        noteSentence || `这篇可以写得直接一点，把真实判断讲清楚就够。`,
      ],
      [
        `如果你也在找${city}两天一夜，我建议先别急着看一堆合集。`,
        `先看这一类房源：${featureText}。住短途最怕的不是地方不够热门，是到了之后还要继续折腾。`,
        `这间更适合慢一点的周末，到了先休息，晚上简单吃点，第二天自然醒再退房。`,
        noteSentence || `它的重点不是景点数量，而是住一晚到底轻不轻松。`,
      ],
    ];

    return variants[variant].join("\n\n");
  }

  if (card.tone === "social") {
    const variants = [
      [
        `周末想约朋友，但真的不想再把时间花在排队和赶路上。`,
        `这间${city}的房源更适合小范围聚一下，重点是${featureText}。大家到了之后能坐下来吃饭、聊天、拍几张照片，就已经很够。`,
        `我会多拍公共区、桌面、院子或聊天角落，不只拍卧室。因为朋友一起住，最重要的是“能不能待在一起”。`,
        noteSentence || `适合 4-6 人，不适合只想各住各的、没有公共区需求的人。`,
      ],
      [
        `${city}朋友局不用安排得太满，有一个能坐下来慢慢聊的地方就行。`,
        `这间可以写成“住一晚的小聚”，把${featureText}这些点放出来，用户会更容易判断人数和场景。`,
        `正文里可以先写几个人住合适，再写晚上吃饭、聊天、第二天不早起。不要把它写成单纯房间展示。`,
        noteSentence || `这种内容的画面感比参数更重要。`,
      ],
      [
        `如果这周想组个轻一点的朋友局，我会看${city}这种不用跑太远的房源。`,
        `它适合写${featureText}，尤其是公共空间够不够用、大家能不能坐在一起这几个点。`,
        `比起“环境很好”，我更想写清楚：几个人刚好、怎么玩不尴尬、晚上能不能舒服收尾。`,
        noteSentence || `最后直接给一个适合人数，会比长篇介绍更有用。`,
      ],
    ];

    return variants[variant].join("\n\n");
  }

  if (variant === 1) {
    return [
      `有时候周末最想要的不是去哪里玩，而是下班后能不能直接换个地方待一晚。`,
      `这间${city}的房源比较适合这种短途出走，重点是${featureText}。到达后不用再安排太多，能坐下来慢慢缓一口气。`,
      `我会把夜晚到店、房间灯光、第二天自然醒这些画面拍出来，情绪会比路线更重要。`,
      noteSentence || `它适合想短暂逃离一下的人，不太适合想把周末塞满行程的人。`,
    ].filter(Boolean).join("\n\n");
  }

  if (variant === 2) {
    return [
      `周五下班后，如果只想找个安静地方睡一晚，${city}这类房源就很适合写。`,
      `它的关键词不是热闹，而是${featureText}。不用请假，不用做复杂攻略，到地方之后能马上进入休息状态。`,
      `正文可以少一点景点，多一点真实入住的小瞬间：灯光、院子、早上的窗景，还有第二天不用早起的感觉。`,
      noteSentence || `这篇不用写得太满，留一点松弛感反而更像真实推荐。`,
    ].filter(Boolean).join("\n\n");
  }

  return [
    `周五下班后不想再往人多的地方挤，就想找个不用请假、车程不远、到达后能立刻放松的地方。`,
    `这间${city}的房源比较适合这种短途出走。它值得写的点是${featureText}，用户一眼就能判断是不是适合自己。`,
    `到的时候可以先在院子里坐一会儿，喝点东西，慢慢把工作日的紧绷感放下来。`,
    `我觉得它最适合的不是赶行程，而是住一晚、睡个好觉，第二天自然醒。${noteSentence}`,
    `如果你这周也想短暂逃离一下，可以把它当作一个周末备选。`,
  ].filter(Boolean).join("\n\n");
}

function createPostTags(card: DirectionCard, city: string, features: string[]) {
  const cityTag = city.replace(/\s+/g, "");
  const baseTags = [
    `${cityTag}民宿`,
    ...card.tags,
    ...features.slice(0, 3).map((feature) => normalizeTag(feature)),
  ];

  return Array.from(new Set(baseTags.filter(Boolean))).slice(0, 6);
}

function normalizeTag(value: string) {
  return value.replace(/\s+/g, "").replace(/小时内/g, "小时");
}

function getSignalMenuLabel(signal: ContentSignal) {
  const labels: Record<string, string> = {
    "daily-evergreen": "日常发帖",
    "weekend-short-trip": "周末短途",
    "graduation-trip": "毕业旅行",
    "dragon-boat-family": "端午预热",
    "summer-family": "暑假预热",
  };

  return labels[signal.id] ?? signal.navLabel;
}

function getSignalMenuDescription(signal: ContentSignal) {
  const descriptions: Record<string, string> = {
    "daily-evergreen": "不追热点，按房源卖点匹配",
    "weekend-short-trip": "适合周边短途、两天一夜、不请假出行",
    "graduation-trip": "适合朋友同住、预算友好、交通方便",
    "dragon-boat-family": "适合亲子、家庭、小长假提前种草",
    "summer-family": "适合亲子长住、避暑、长周期搜索",
  };

  return descriptions[signal.id] ?? signal.insight;
}

function formatPostForCopy(post: GeneratedPost) {
  return [
    post.title,
    post.body,
    `📍 ${post.location}`,
    post.tags.map((tag) => `#${tag}`).join(" "),
  ].join("\n\n");
}

function buildContentSignals(now: Date): ContentSignal[] {
  const nextSaturday = formatLocalDate(getNextSaturday(now));
  const today = formatLocalDate(now);
  const weekendCopy = buildWeekendSignalCopy(now);

  return contentSignals.map((signal) => {
    if (signal.id === "weekend-short-trip") {
      return {
        ...signal,
        ...weekendCopy,
        targetDate: nextSaturday,
        parallelSignals: signal.parallelSignals.map((item) => (
          item.label === "周末短途" ? { ...item, targetDate: nextSaturday } : item
        )),
      };
    }

    if (signal.id === "daily-evergreen") {
      return {
        ...signal,
        targetDate: today,
        parallelSignals: signal.parallelSignals.map((item) => (
          item.label === "周末短途" ? { ...item, targetDate: nextSaturday } : item
        )),
      };
    }

    return {
      ...signal,
      parallelSignals: signal.parallelSignals.map((item) => (
        item.label === "周末短途" ? { ...item, targetDate: nextSaturday } : item
      )),
    };
  });
}

function buildWeekendSignalCopy(now: Date): Pick<ContentSignal, "title" | "insight" | "action"> {
  const targetDate = getNextSaturday(now);
  const days = diffDays(now, targetDate);

  if (days >= 4) {
    return {
      title: "周末短途 · 提前铺内容",
      insight: "用户会开始提前搜索周边短途、两天一夜和不请假出行内容。",
      action: "现在铺，周三到周五更容易被看到。",
    };
  }

  if (days >= 2) {
    return {
      title: "周末短途 · 决策窗口开始",
      insight: "用户正在集中比较周边短途、两天一夜和周末住宿选择。",
      action: "这两天发布，更容易赶上用户决策。",
    };
  }

  return {
    title: "周末短途 · 今天发更及时",
    insight: "用户正在临时搜索周边短途、两天一夜和不请假出行内容。",
    action: "今天发，更容易承接临时出行需求。",
  };
}

function getAutoSignal(now: Date, signals: ContentSignal[]) {
  const strongCandidates = signals
    .filter((signal) => signal.id !== "weekend-short-trip" && signal.id !== "daily-evergreen")
    .map((signal) => ({
      signal,
      days: diffDaysToTarget(now, signal.targetDate),
    }))
    .filter(({ signal, days }) => days >= 0 && days <= signal.activeWindowDays)
    .sort((a, b) => a.days - b.days || b.signal.priority - a.signal.priority);

  if (strongCandidates[0]) return strongCandidates[0].signal;

  const day = now.getDay();
  const weekendSignal = signals.find((signal) => signal.id === "weekend-short-trip");
  if (weekendSignal && day >= 3 && day <= 6) return weekendSignal;

  return signals.find((signal) => signal.id === "daily-evergreen")
    ?? weekendSignal
    ?? signals[0];
}

function getWeeklyCards(signal: ContentSignal, now: Date) {
  const cards = signal.cards;
  const weekIndex = getWeekIndex(now) % 5;
  const variants = [
    cards,
    [cards[1], cards[2], cards[0]],
    [cards[2], cards[0], cards[1]],
    [cards[0], cards[2], cards[1]],
    [cards[1], cards[0], cards[2]],
  ];

  return variants[weekIndex].filter(Boolean);
}

function getWeekIndex(date: Date) {
  const firstDay = new Date(date.getFullYear(), 0, 1);
  const dayOffset = Math.floor((startOfDay(date).getTime() - firstDay.getTime()) / 86400000);
  return Math.floor(dayOffset / 7);
}

function buildCalendarSignalReason(signal: ContentSignal, now: Date) {
  if (signal.id === "daily-evergreen") {
    return `${signal.insight}${signal.action}`;
  }

  return `${formatTargetLead(signal.targetLabel, now, signal.targetDate)}，${signal.insight}${signal.action}`;
}

function formatTargetLead(label: string, now: Date, targetDate: Date | string) {
  const days = diffDaysToTarget(now, targetDate);
  if (days <= 0) return `${label}就是今天`;
  if (days === 1) return `${label}就是明天`;
  return `距${label}还有 ${days} 天`;
}

function formatDaysToTarget(now: Date, targetDate: Date | string) {
  if (isTargetDatePast(now, targetDate)) return "已结束";
  const days = diffDaysToTarget(now, targetDate);
  if (days === 0) return "今天";
  return `还有 ${days} 天`;
}

function getDaysToTarget(now: Date, targetDate: Date | string) {
  return Math.max(0, diffDaysToTarget(now, targetDate));
}

function getVisibleParallelSignals(now: Date, signals: ParallelSignal[]) {
  return signals.filter((signal) => isTargetDateTodayOrUpcoming(now, signal.targetDate));
}

function getVisibleSignalOptions(now: Date, signals: ContentSignal[]) {
  return signals.filter((signal) => isTargetDateTodayOrUpcoming(now, signal.targetDate));
}

function isTargetDateTodayOrUpcoming(now: Date, targetDate: Date | string) {
  return !isTargetDatePast(now, targetDate);
}

function isTargetDatePast(now: Date, targetDate: Date | string) {
  return diffDaysToTarget(now, targetDate) < 0;
}

function diffDaysToTarget(now: Date, targetDate: Date | string) {
  return diffDays(now, toDate(targetDate));
}

function diffDays(start: Date, target: Date) {
  return Math.round((startOfDay(target).getTime() - startOfDay(start).getTime()) / 86400000);
}

function getNextSaturday(now: Date): Date {
  const result = startOfDay(now);
  const day = result.getDay();
  const daysUntilSaturday = (6 - day + 7) % 7;
  const offset = day === 0 ? 6 : daysUntilSaturday;
  result.setDate(result.getDate() + offset);
  return result;
}

function toDate(value: Date | string) {
  return value instanceof Date ? value : parseLocalDate(value);
}

function formatLocalDate(value: Date) {
  const date = startOfDay(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function readPreparedDirections(): PreparedDirection[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(PREPARED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is PreparedDirection => (
        Boolean(item)
        && typeof item.id === "string"
        && typeof item.cardId === "string"
        && typeof item.signalId === "string"
        && typeof item.title === "string"
        && typeof item.markedAt === "number"
      ))
      .slice(0, 20);
  } catch {
    return [];
  }
}

function writePreparedDirections(directions: PreparedDirection[]) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(PREPARED_STORAGE_KEY, JSON.stringify(directions));
  } catch {
    // Prepared state is a convenience; the content page should still render if storage is unavailable.
  }
}

function readMaterialLibraryItems(): MaterialLibraryItem[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(MATERIAL_LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is MaterialLibraryItem => (
        Boolean(item)
        && typeof item.id === "string"
        && typeof item.createdAt === "string"
        && typeof item.signalTitle === "string"
        && typeof item.signalLabel === "string"
        && (item.signalMode === "auto" || item.signalMode === "manual")
        && typeof item.directionTitle === "string"
        && typeof item.propertyInput === "string"
        && Array.isArray(item.selectedTags)
        && typeof item.extraNote === "string"
        && typeof item.postTitle === "string"
        && typeof item.postBody === "string"
        && typeof item.postLocation === "string"
        && Array.isArray(item.postTags)
      ))
      .slice(0, 50);
  } catch {
    return [];
  }
}

function writeMaterialLibraryItems(items: MaterialLibraryItem[]) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(MATERIAL_LIBRARY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Material library is local convenience storage; generation should not be affected.
  }
}

function formatMarkedTime(timestamp: number) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}
