export type LocationType = "市中心" | "近郊" | "景区周边" | "未知";
export type UseCase = "亲子" | "朋友聚会" | "情侣" | "通用";
export type SignalKind = "周末短途" | "端午预热" | "暑假";
export type SignalCategory = "daily" | "weekend" | "holiday" | "season" | "exam" | "event";
export type DestinationType = "city" | "suburban" | "scenic" | "remoteScenic" | "vacation" | "unknown";

export type DirectionStrategy = {
  id: string;
  title: string;
  type: string;
  summary: string;
  coreEmotion: string[];
  sampleText: string;
  suitable: string[];
  notSuitableFor: string[];
  locationTypes: LocationType[];
  useCases: UseCase[];
  allowedSignalCategories?: SignalCategory[];
  excludedSignalCategories?: SignalCategory[];
  allowedDestinationTypes?: DestinationType[];
  excludedDestinationTypes?: DestinationType[];
  archetype?: string;
  titleGenerationHints?: string[];
};

export type PropertyAnalysis = {
  locationType: LocationType;
  useCase: UseCase;
  destinationType: DestinationType;
  sceneryFeatures: string[];
};

type AnalyzePropertyTags = {
  location?: string[];
  space?: string[];
  facility?: string[];
  useCase?: string[];
};

export const directionStrategies: DirectionStrategy[] = [
  {
    id: "after-work-yard",
    title: "下班后出发的小院",
    type: "情绪共鸣",
    summary: "主打不用请假也能短暂逃离，适合车程近、有院子或窗景的民宿",
    coreEmotion: ["逃离感", "低成本放松", "不用做计划", "短暂喘息"],
    sampleText: "下班后出发，到地方以后不用再安排很多事。坐下来、吃点东西、听听院子里的声音，整个人从工作日里慢慢抽出来。重点是到达后的状态，不是目的地有多热门。",
    suitable: ["车程2小时内", "有院子、窗景或露台", "安静私密", "适合一个人或情侣"],
    notSuitableFor: ["城市核心区高层公寓", "没有室外空间", "只主打景点便利性"],
    locationTypes: ["近郊"],
    useCases: ["情侣", "通用"],
    allowedSignalCategories: ["weekend", "daily"],
    excludedSignalCategories: ["exam", "season"],
    allowedDestinationTypes: ["suburban"],
    excludedDestinationTypes: ["remoteScenic"],
    archetype: "近郊短住",
    titleGenerationHints: ["下班后能到", "短住放松", "不用请假"],
  },
  {
    id: "friends-yard-party",
    title: "朋友小聚包院",
    type: "社交场景",
    summary: "突出空间大、氛围好、能一起玩的场景，适合多人聚会型民宿",
    coreEmotion: ["热闹但放松", "跟对的人在一起哪里都好玩", "不用赶场子"],
    sampleText: "朋友一起住，最重要的是能不能自然地待在一起。桌面、公共区、傍晚灯光和聊天的状态，比单独拍卧室更有用。写的时候要让人看见一群人真正坐下来的画面。",
    suitable: ["整栋或整院出租", "有院子或公共活动空间", "有烧烤设施或开放式厨房", "适合4-8人"],
    notSuitableFor: ["单间或单床位", "没有公共活动区域", "隔音差或限制聚会"],
    locationTypes: ["近郊"],
    useCases: ["朋友聚会"],
    allowedSignalCategories: ["weekend", "holiday", "daily"],
    excludedSignalCategories: ["exam"],
    allowedDestinationTypes: ["suburban", "vacation"],
    archetype: "朋友同行",
    titleGenerationHints: ["朋友同住", "多人聚会", "院子聚餐"],
  },
  {
    id: "slow-two-days",
    title: "两天一夜不赶路",
    type: "信任建立",
    summary: "用实拍和真实细节建立信任，适合新账号降低广告感",
    coreEmotion: ["真实", "不骗人", "去了就是照片里那样"],
    sampleText: "两天一夜最怕到处赶。好的体验是第一天放下行李就能休息，第二天睡醒再走。不要写成路线清单，要写清楚住下来以后到底轻不轻松。",
    suitable: ["新上线或缺少评价的房源", "照片多但缺少真实住客视角", "有独特细节", "大多数房源都适用"],
    notSuitableFor: ["房源本身有明显硬伤且无法真实表达"],
    locationTypes: ["近郊", "景区周边", "市中心"],
    useCases: ["通用"],
    allowedSignalCategories: ["weekend", "holiday", "daily"],
    excludedSignalCategories: ["exam"],
    archetype: "短途放松",
    titleGenerationHints: ["两天一夜", "不赶行程", "短途放松"],
  },
  {
    id: "city-scenic-doorstep",
    title: "出门就是景点",
    type: "位置效率",
    summary: "强调步行可达、少折腾和夜游便利，适合市中心或老城核心区房源",
    coreEmotion: ["方便", "少走冤枉路", "把时间留给逛和休息"],
    sampleText: "住在附近的好处不是省几分钟，而是整个人不用被路程推着走。早上慢一点出门，逛累了也能回来歇一下，晚上再出去吃点东西。这样的内容重点不是攻略，而是方便带来的松弛。",
    suitable: ["步行到景点或商圈", "交通清楚", "夜晚回住处方便", "适合第一次来这座城市"],
    notSuitableFor: ["位置偏远", "公共交通不便", "周边夜间冷清"],
    locationTypes: ["市中心"],
    useCases: ["情侣", "朋友聚会", "通用"],
    archetype: "位置省心",
  },
  {
    id: "city-secret-base",
    title: "城市秘密基地",
    type: "情绪共鸣",
    summary: "把城市里的房源写成短暂躲起来的地方，适合安静、有窗景或设计感的房源",
    coreEmotion: ["躲进城市角落", "不用离城也能换状态", "安静充电"],
    sampleText: "明明还在城市里，但关上门以后像短暂躲起来。房间里的光线、材质和安静感会比位置参数更打动人。适合写成一次不用离城的充电，而不是普通住宿推荐。",
    suitable: ["市中心安静街区", "有窗景或露台", "适合独处或情侣", "周边咖啡店餐厅方便"],
    notSuitableFor: ["隔音差", "楼下过度嘈杂", "只剩交通优势"],
    locationTypes: ["市中心"],
    useCases: ["情侣", "通用"],
    archetype: "城市放松",
  },
  {
    id: "bestie-shopping-night",
    title: "闺蜜逛街过夜",
    type: "社交场景",
    summary: "突出逛街、拍照、夜聊和第二天慢起，适合商圈附近双人或多人房源",
    coreEmotion: ["不用赶末班车", "逛完直接躺下", "女生小聚"],
    sampleText: "和朋友住一晚，重点不是房间有多大，而是逛完以后不用赶末班车。买点吃的回去，窝在房间里聊天看电影，第二天慢慢起，这种松弛感比行程更重要。",
    suitable: ["商圈附近", "适合2-4人", "洗漱和拍照空间够用", "夜间回程方便"],
    notSuitableFor: ["离商圈远", "房间过小", "不适合多人入住"],
    locationTypes: ["市中心"],
    useCases: ["朋友聚会"],
    archetype: "朋友同行",
  },
  {
    id: "family-city-easy-stay",
    title: "带父母住城里方便",
    type: "信任建立",
    summary: "从长辈出行便利和少走路切入，适合市中心交通、餐饮都方便的房源",
    coreEmotion: ["省心", "少走路", "全家都舒服"],
    sampleText: "带父母住城里，最加分的不是热闹，而是少折腾。下楼能吃饭，走几步能到想去的地方，累了可以马上回房间休息。写清楚这些动线，比单纯说位置好更可信。",
    suitable: ["电梯或低楼层", "附近吃饭方便", "离景点和医院药店不远", "交通清楚"],
    notSuitableFor: ["爬楼多", "夜间嘈杂", "周边补给不方便"],
    locationTypes: ["市中心"],
    useCases: ["亲子", "通用"],
    archetype: "家庭亲子",
  },
  {
    id: "scenic-walkable-stay",
    title: "走路到景点的民宿",
    type: "位置效率",
    summary: "强调早晚进景区轻松和不用把时间浪费在路上，适合景区入口附近房源",
    coreEmotion: ["早起少排队", "玩累了能回去躺", "位置带来的确定感"],
    sampleText: "住得近的好处，要写成身体感受：不用早起赶车，逛累了能回去，晚上还能慢慢走回来。位置不是参数，是整个行程变轻的原因。",
    suitable: ["步行到景区", "停车或接驳清楚", "早晚安静", "适合短途游客"],
    notSuitableFor: ["离景区实际很远", "路线复杂", "周边噪音明显"],
    locationTypes: ["景区周边"],
    useCases: ["情侣", "亲子", "通用"],
    archetype: "景区省心",
  },
  {
    id: "quiet-scenic-morning",
    title: "早起没人挤的体验",
    type: "情绪共鸣",
    summary: "把住在景区旁的优势写成清晨体验，适合有窗景、山景或步行路线的房源",
    coreEmotion: ["避开人潮", "清晨安静", "像独享一段风景"],
    sampleText: "清晨的体验可以写得安静一点。人还不太多，光线刚起来，走出去不用排队，也不用抢时间。重点是住在附近带来的从容，而不是景点本身多热闹。",
    suitable: ["离景区近", "早晨光线好", "有窗景或露台", "周边步行安全"],
    notSuitableFor: ["窗外无景", "早晨噪音大", "只能靠滤镜出片"],
    locationTypes: ["景区周边"],
    useCases: ["情侣", "通用"],
    archetype: "风景体验",
  },
  {
    id: "family-scenic-stay",
    title: "景区亲子住宿",
    type: "信任建立",
    summary: "围绕孩子体力、午休和补给便利写，适合景区周边亲子房源",
    coreEmotion: ["孩子不累", "大人少崩溃", "玩累了能马上回去"],
    sampleText: "带孩子玩景区，住得近真的会省很多力气。中午能回去睡一觉，衣服脏了能洗，吃饭和停车不用临时找。正文要写孩子和大人的真实节奏，不要写成景区攻略。",
    suitable: ["离景区近", "亲子设施明确", "午休方便", "吃饭停车不折腾"],
    notSuitableFor: ["楼梯多", "房间隔音差", "周边补给弱"],
    locationTypes: ["景区周边"],
    useCases: ["亲子"],
    archetype: "家庭亲子",
  },
  {
    id: "dragon-family-trip",
    title: "端午亲子出行",
    type: "亲子场景",
    summary: "突出小长假亲子少折腾、吃住方便和孩子有事做",
    coreEmotion: ["少操心", "孩子能放电", "大人也能喘口气"],
    sampleText: "端午带孩子出来，重点是大人少操心、孩子有地方消耗精力。写孩子玩一会儿、大人坐下来、吃饭和休息都方便，这样比单纯说亲子友好更可信。",
    suitable: ["有院子或活动空间", "餐饮补给方便", "适合家庭入住", "安全边界清楚"],
    notSuitableFor: ["动线复杂", "安全边界弱", "只适合拍照"],
    locationTypes: ["近郊", "景区周边"],
    useCases: ["亲子"],
    allowedSignalCategories: ["holiday"],
    archetype: "家庭亲子",
  },
  {
    id: "summer-cool-stay",
    title: "避暑长住",
    type: "季节场景",
    summary: "强调夏天凉快、能住两晚以上和日常补给稳定",
    coreEmotion: ["凉快", "慢下来", "住久一点也舒服"],
    sampleText: "暑假长住要写日常，不是写一晚体验。白天怎么避热、饭怎么解决、晚上能不能出去透气、连住几天会不会累，这些细节会让内容更真实。",
    suitable: ["山里或水边", "通风降温好", "适合连住", "餐饮和洗衣方便"],
    notSuitableFor: ["暴晒严重", "蚊虫无法控制", "只能住一晚"],
    locationTypes: ["近郊", "景区周边"],
    useCases: ["亲子", "情侣", "通用"],
    allowedSignalCategories: ["season"],
    allowedDestinationTypes: ["remoteScenic", "vacation", "scenic", "suburban"],
    archetype: "长住度假",
  },
];

export const directionMatrix: Record<LocationType, Record<SignalKind, string[]>> = {
  市中心: {
    周末短途: ["出门就是景点", "城市秘密基地", "闺蜜逛街过夜"],
    端午预热: ["假期不出城也好玩", "带父母住城里方便", "错峰逛景点"],
    暑假: ["暑期城市慢游", "学生党预算友好", "特种兵住宿"],
  },
  近郊: {
    周末短途: ["下班后出发的小院", "朋友小聚包院", "两天一夜不赶路"],
    端午预热: ["端午亲子出行", "避开人潮的角落", "包院过端午"],
    暑假: ["避暑长住", "暑期亲子", "山里度夏"],
  },
  景区周边: {
    周末短途: ["走路到景点的民宿", "早起没人挤的体验", "住在风景里"],
    端午预热: ["端午假期景区体验", "景点附近安心住", "短途错峰游"],
    暑假: ["暑期景区入住攻略", "景区亲子住宿", "长住体验"],
  },
  未知: {
    周末短途: ["两天一夜不赶路", "城市秘密基地", "走路到景点的民宿"],
    端午预热: ["带父母住城里方便", "端午亲子出行", "景点附近安心住"],
    暑假: ["避暑长住", "景区亲子住宿", "暑期城市慢游"],
  },
};

const scenicKeywords = ["景区", "景点", "古城", "古镇", "山", "湖", "海边", "海景", "森林", "度假区", "迪士尼", "长城"];
const suburbanKeywords = ["近郊", "周边", "郊区", "怀柔", "密云", "延庆", "昌平", "顺义", "山里", "村", "小院"];
const downtownKeywords = ["市中心", "核心区", "商圈", "老城", "市区", "地铁", "步行街", "CBD", "商场"];
const sceneryKeywords = ["山景", "有山景", "水景", "有水景", "湖景", "湖边", "海景", "海边", "草原", "雪山", "落地窗看景"];
const remoteScenicKeywords = ["新疆", "赛里木湖", "阿勒泰", "伊犁", "喀纳斯", "大理", "洱海", "三亚", "西双版纳", "长白山", "呼伦贝尔", "青海湖", "川西", "稻城", "香格里拉"];
const vacationKeywords = ["私汤", "温泉", "避暑", "度假", "连住", "长住", "泳池", "亲子度假", "接送服务", "康养", "滑雪"];
const destinationCityKeywords = ["离地铁近", "地铁", "离商圈近", "商圈", "市中心", "CBD", "商场", "城市夜景", "步行可达", "通勤"];
const destinationScenicKeywords = ["景区", "景点", "古城", "古镇", "离景点近", "步行到景点", "游客中心"];
const destinationSuburbanKeywords = ["近郊", "城市周边", "周边游", "开车", "自驾", "停车方便", "院子", "烧烤", "小院", "包院", "怀柔", "密云", "延庆", "顺义", "房山", "昌平"];

export function analyzeProperty(
  city: string,
  area = "",
  features: string[] = [],
  extraNote = "",
  tags: AnalyzePropertyTags = {},
): PropertyAnalysis {
  const locationTags = tags.location ?? [];
  const spaceTags = tags.space ?? [];
  const facilityTags = tags.facility ?? [];
  const useCaseTags = tags.useCase ?? [];
  const locationText = `${city} ${area} ${extraNote} ${locationTags.join(" ")}`.toLowerCase();
  const featureText = [...features, ...spaceTags, ...facilityTags, ...useCaseTags, extraNote].join(" ");
  const destinationText = `${city} ${area} ${extraNote} ${[
    ...features,
    ...locationTags,
    ...spaceTags,
    ...facilityTags,
    ...useCaseTags,
  ].join(" ")}`;
  const sceneryFeatures = sceneryKeywords.filter((keyword) => destinationText.includes(keyword));

  let locationType: LocationType = "未知";
  if (hasKeyword(locationText, ["离地铁近", "离商圈近", "城市夜景", "园区/文艺街区", "市中心", "商圈", "地铁"])) {
    locationType = "市中心";
  } else if (hasKeyword(locationText, ["离景点近", "步行可达", "景区", "景点", "公园", "古城", "古镇"])) {
    locationType = "景区周边";
  } else if (hasKeyword(locationText, ["近郊", "有山景", "有水景", "海景", "停车方便", "周边", "山里"])) {
    locationType = "近郊";
  } else if (hasKeyword(locationText, scenicKeywords)) {
    locationType = "景区周边";
  } else if (hasKeyword(locationText, suburbanKeywords) || hasKeyword(featureText, ["近郊", "院子", "烧烤设备", "停车方便"])) {
    locationType = "近郊";
  } else if (hasKeyword(locationText, downtownKeywords)) {
    locationType = "市中心";
  }

  // 景观词是表达特征，不是目的地类型。
  // 北京怀柔 + 湖景 + 院子，可以是 suburban；新疆赛里木湖 + 湖景 + 山景，才因为“新疆/赛里木湖”这类强目的地词进入 remoteScenic。
  let destinationType: DestinationType = "unknown";
  if (hasKeyword(destinationText, remoteScenicKeywords)) {
    destinationType = "remoteScenic";
  } else if (hasKeyword(destinationText, vacationKeywords)) {
    destinationType = "vacation";
  } else if (hasKeyword(destinationText, destinationCityKeywords)) {
    destinationType = "city";
  } else if (hasKeyword(destinationText, destinationScenicKeywords)) {
    destinationType = "scenic";
  } else if (hasKeyword(destinationText, destinationSuburbanKeywords)) {
    destinationType = "suburban";
  }

  let useCase: UseCase = "通用";
  if (hasKeyword(featureText, ["适合亲子", "带老人", "儿童设施", "亲子", "带娃", "家庭"])) {
    useCase = "亲子";
  } else if (hasKeyword(featureText, ["朋友聚会", "桌游/麻将", "烧烤设备", "整租/独栋", "聚会", "包院"])) {
    useCase = "朋友聚会";
  } else if (hasKeyword(featureText, ["适合情侣", "私汤/温泉", "浴缸", "投影仪/观影", "情侣"])) {
    useCase = "情侣";
  }

  return { locationType, useCase, destinationType, sceneryFeatures: Array.from(new Set(sceneryFeatures)) };
}

export function inferSignalKind(title: string, reason = ""): SignalKind {
  const text = `${title} ${reason}`;
  if (text.includes("暑") || text.includes("夏")) return "暑假";
  if (text.includes("端午")) return "端午预热";
  return "周末短途";
}

export function selectDirectionStrategies({
  signalKind,
  signalCategory = "daily",
  locationType,
  destinationType = "unknown",
  useCase,
  features = [],
  extraNote = "",
  tags = {},
  signalText = "",
}: {
  signalKind: SignalKind;
  signalCategory?: SignalCategory;
  locationType: LocationType;
  destinationType?: DestinationType;
  useCase: UseCase;
  features?: string[];
  extraNote?: string;
  tags?: AnalyzePropertyTags;
  signalText?: string;
}) {
  const matrixLocation = locationType;
  const matrixTitles = directionMatrix[matrixLocation][signalKind];
  const selected: DirectionStrategy[] = [];
  const usedArchetypes = new Set<string>();
  const usedTypes = new Set<string>();
  const context = buildSelectionContext({
    signalCategory,
    locationType,
    destinationType,
    useCase,
    features,
    extraNote,
    tags,
    signalText,
  });

  for (const title of matrixTitles) {
    const strategy = findStrategyByTitle(title, matrixLocation, useCase, signalCategory, destinationType, context);
    if (
      strategy
      && isStrategyAllowed(strategy, signalCategory, destinationType)
      && isStrategyContextAllowed(strategy, context)
      && !selected.some((item) => item.id === strategy.id)
    ) {
      selected.push(strategy);
      if (strategy.archetype) usedArchetypes.add(strategy.archetype);
      usedTypes.add(strategy.type);
    }
  }

  const weightedFallback = directionStrategies
    .filter((strategy) => !selected.some((item) => item.id === strategy.id))
    .filter((strategy) => isStrategyAllowed(strategy, signalCategory, destinationType))
    .filter((strategy) => isStrategyContextAllowed(strategy, context))
    .sort((a, b) => scoreStrategy(b, matrixLocation, useCase, signalCategory, destinationType, context) - scoreStrategy(a, matrixLocation, useCase, signalCategory, destinationType, context));

  for (const strategy of weightedFallback) {
    if (selected.length >= 3) break;
    if (strategy.archetype && usedArchetypes.has(strategy.archetype)) continue;
    if (usedTypes.has(strategy.type) && selected.length < 2) continue;
    selected.push(strategy);
    if (strategy.archetype) usedArchetypes.add(strategy.archetype);
    usedTypes.add(strategy.type);
  }

  for (const strategy of weightedFallback) {
    if (selected.length >= 3) break;
    if (!selected.some((item) => item.id === strategy.id)) {
      selected.push(strategy);
    }
  }

  return selected.slice(0, 3);
}

const directionTitleAliases: Record<string, string> = {
  假期不出城也好玩: "城市秘密基地",
  错峰逛景点: "出门就是景点",
  暑期城市慢游: "城市秘密基地",
  学生党预算友好: "闺蜜逛街过夜",
  特种兵旅游住宿: "出门就是景点",
  特种兵住宿: "出门就是景点",
  避开人潮的角落: "下班后出发的小院",
  包院过端午: "朋友小聚包院",
  暑期亲子: "端午亲子出行",
  山里度夏: "避暑长住",
  住在风景里: "早起没人挤的体验",
  端午假期景区体验: "走路到景点的民宿",
  景点附近安心住: "走路到景点的民宿",
  短途错峰游: "早起没人挤的体验",
  暑期景区入住攻略: "走路到景点的民宿",
  长住体验: "避暑长住",
};

function findStrategyByTitle(
  title: string,
  locationType: LocationType,
  useCase: UseCase,
  signalCategory: SignalCategory,
  destinationType: DestinationType,
  context: SelectionContext,
) {
  const strategyTitle = directionTitleAliases[title] ?? title;

  return directionStrategies.find((strategy) => strategy.title === strategyTitle)
    ?? directionStrategies
      .filter((strategy) => locationType === "未知" || strategy.locationTypes.includes(locationType))
      .filter((strategy) => isStrategyAllowed(strategy, signalCategory, destinationType))
      .filter((strategy) => isStrategyContextAllowed(strategy, context))
      .sort((a, b) => scoreStrategy(b, locationType, useCase, signalCategory, destinationType, context) - scoreStrategy(a, locationType, useCase, signalCategory, destinationType, context))[0];
}

function isStrategyAllowed(
  strategy: DirectionStrategy,
  signalCategory: SignalCategory,
  destinationType: DestinationType,
) {
  if (
    strategy.allowedSignalCategories?.length
    && !strategy.allowedSignalCategories.includes(signalCategory)
  ) {
    return false;
  }

  if (strategy.excludedSignalCategories?.includes(signalCategory)) {
    return false;
  }

  if (
    strategy.allowedDestinationTypes?.length
    && !strategy.allowedDestinationTypes.includes(destinationType)
  ) {
    return false;
  }

  if (strategy.excludedDestinationTypes?.includes(destinationType)) {
    return false;
  }

  return true;
}

function scoreStrategy(
  strategy: DirectionStrategy,
  locationType: LocationType,
  useCase: UseCase,
  signalCategory: SignalCategory,
  destinationType: DestinationType,
  context: SelectionContext,
) {
  let score = 0;
  if (strategy.locationTypes.includes(locationType)) score += 3;
  if (strategy.useCases.includes(useCase)) score += 2;
  if (strategy.allowedSignalCategories?.includes(signalCategory)) score += 4;
  if (strategy.allowedDestinationTypes?.includes(destinationType)) score += 4;
  if (strategy.excludedSignalCategories?.includes(signalCategory)) score -= 99;
  if (strategy.excludedDestinationTypes?.includes(destinationType)) score -= 99;
  if (destinationType === "city" && strategy.locationTypes.includes("市中心")) score += 3;
  if (destinationType === "suburban" && strategy.locationTypes.includes("近郊")) score += 3;
  if ((destinationType === "scenic" || destinationType === "remoteScenic") && strategy.locationTypes.includes("景区周边")) score += 3;
  if (signalCategory === "exam" && strategy.archetype === "朋友同行") score += 3;
  if (signalCategory === "holiday" && strategy.archetype === "家庭亲子") score += 3;
  if (signalCategory === "season" && strategy.archetype === "长住度假") score += 5;
  if (signalCategory === "daily" && ["城市放松", "位置省心", "风景体验"].includes(strategy.archetype ?? "")) score += 2;
  if (context.hasFamily && strategy.archetype === "家庭亲子") score += 6;
  if (!context.hasFamily && strategy.archetype === "家庭亲子") score -= 5;
  if (context.hasFriend && strategy.archetype === "朋友同行") score += 5;
  if (context.hasCouple && strategy.useCases.includes("情侣")) score += 4;
  if (!context.hasCouple && isCoupleOnlyStrategy(strategy)) score -= 4;
  if (context.hasCity && strategy.locationTypes.includes("市中心")) score += 4;
  if ((context.hasScenic || context.hasSuburban || context.hasView) && strategy.locationTypes.includes("景区周边")) score += 4;
  if (context.hasSuburban && strategy.locationTypes.includes("近郊")) score += 4;
  if (context.hasScenic && strategy.locationTypes.length === 1 && strategy.locationTypes[0] === "市中心" && !context.hasCity) score -= 5;
  if (context.hasCity && strategy.locationTypes.includes("市中心") && strategy.archetype === "位置省心") score += 2;
  if (context.hasBusiness && strategy.archetype === "家庭亲子") score -= 8;
  if (context.hasPet && strategy.notSuitableFor.join(" ").includes("宠物")) score -= 5;
  if (strategy.useCases.includes("通用")) score += 1;
  return score;
}

type SelectionContext = {
  signalCategory: SignalCategory;
  locationType: LocationType;
  destinationType: DestinationType;
  useCase: UseCase;
  text: string;
  hasFamily: boolean;
  hasFriend: boolean;
  hasCouple: boolean;
  hasCity: boolean;
  hasScenic: boolean;
  hasSuburban: boolean;
  hasView: boolean;
  hasBusiness: boolean;
  hasPet: boolean;
};

function buildSelectionContext({
  signalCategory,
  locationType,
  destinationType,
  useCase,
  features,
  extraNote,
  tags,
  signalText,
}: {
  signalCategory: SignalCategory;
  locationType: LocationType;
  destinationType: DestinationType;
  useCase: UseCase;
  features: string[];
  extraNote: string;
  tags: AnalyzePropertyTags;
  signalText: string;
}): SelectionContext {
  const text = [
    signalCategory,
    signalText,
    extraNote,
    ...features,
    ...(tags.location ?? []),
    ...(tags.space ?? []),
    ...(tags.facility ?? []),
    ...(tags.useCase ?? []),
  ].join(" ");
  const hasFamily = useCase === "亲子" || hasKeyword(text, ["亲子", "家庭", "父母", "老人", "带娃", "儿童", "孩子"]);
  const hasFriend = useCase === "朋友聚会" || signalCategory === "exam" || hasKeyword(text, ["朋友", "同学", "毕业", "多人", "双床", "多床", "聚会", "包院", "麻将", "烧烤", "闺蜜", "室友"]);
  const hasCouple = useCase === "情侣" || hasKeyword(text, ["情侣", "纪念日", "约会", "两个人", "双人"]);
  const hasCity = destinationType === "city" || locationType === "市中心" || hasKeyword(text, ["市中心", "商圈", "离商圈", "步行街", "地铁", "城市夜景", "园区/文艺街区", "夜游"]);
  const hasScenic = destinationType === "scenic" || destinationType === "remoteScenic" || locationType === "景区周边" || hasKeyword(text, ["景区", "景点", "离景点", "步行可达", "山景", "水景", "湖景", "海景"]);
  const hasSuburban = destinationType === "suburban" || locationType === "近郊" || hasKeyword(text, ["近郊", "周边", "自驾", "停车方便", "院子", "小院", "包院"]);
  const hasView = hasKeyword(text, ["山景", "水景", "湖景", "海景", "城市夜景", "落地窗"]);

  return {
    signalCategory,
    locationType,
    destinationType,
    useCase,
    text,
    hasFamily,
    hasFriend,
    hasCouple,
    hasCity,
    hasScenic,
    hasSuburban,
    hasView,
    hasBusiness: hasKeyword(text, ["商务", "出差", "办公", "差旅"]),
    hasPet: hasKeyword(text, ["宠物", "带宠", "宠物友好"]),
  };
}

function isStrategyContextAllowed(strategy: DirectionStrategy, context: SelectionContext) {
  if (isFamilyStrategy(strategy) && !context.hasFamily && (context.hasFriend || context.hasCouple || context.hasBusiness || context.signalCategory === "exam")) {
    return false;
  }

  if (isCoupleOnlyStrategy(strategy) && !context.hasCouple && (context.hasFamily || context.hasFriend)) {
    return false;
  }

  if (strategy.id === "bestie-shopping-night" && (context.hasScenic || context.hasSuburban) && !context.hasCity && !context.hasFriend) {
    return false;
  }

  if (
    strategy.locationTypes.length === 1
    && strategy.locationTypes[0] === "市中心"
    && (context.hasScenic || context.hasSuburban)
    && !context.hasCity
    && !context.hasFriend
  ) {
    return false;
  }

  return true;
}

function isFamilyStrategy(strategy: DirectionStrategy) {
  const text = `${strategy.title} ${strategy.archetype ?? ""} ${strategy.type} ${strategy.suitable.join(" ")} ${strategy.coreEmotion.join(" ")}`;
  return strategy.archetype === "家庭亲子" || hasKeyword(text, ["亲子", "家庭", "父母", "老人", "带娃", "孩子"]);
}

function isCoupleOnlyStrategy(strategy: DirectionStrategy) {
  const text = `${strategy.title} ${strategy.suitable.join(" ")} ${strategy.coreEmotion.join(" ")}`;
  return strategy.useCases.includes("情侣") && !strategy.useCases.includes("通用") && hasKeyword(text, ["情侣", "两个人", "约会"]);
}

function hasKeyword(text: string, keywords: string[]) {
  const normalizedText = text.toLowerCase();
  return keywords.some((keyword) => normalizedText.includes(keyword.toLowerCase()));
}
