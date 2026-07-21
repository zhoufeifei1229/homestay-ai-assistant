import { directionStrategies, type DirectionStrategy } from "./directionStrategies";

export type ContentCardSource = "ai" | "fallback";

export type ContentDirectionCard = {
  id: string;
  title: string;
  type: string;
  summary: string;
  suitableSummary: string;
  whatToShoot: string[];
  titleDirections: Array<{
    label: string;
    example: string;
  }>;
  bodyFramework: string;
  focus: string;
  alternativeAngle: string;
  source: ContentCardSource;
};

type FallbackCopy = Pick<
  ContentDirectionCard,
  "suitableSummary" | "whatToShoot" | "titleDirections" | "bodyFramework" | "focus" | "alternativeAngle"
>;

const fallbackById: Record<string, FallbackCopy> = {
  "after-work-yard": {
    suitableSummary: "适合近郊、有院子或窗景、晚上到也舒服的房源；不适合只主打市中心便利的高层公寓。",
    whatToShoot: ["拍周五傍晚到店路上和进院子的第一眼", "拍院子、窗边或露台里能坐下来放空的位置", "拍第二天自然醒后的床边光线、热饮和安静角落"],
    titleDirections: [
      { label: "下班", example: "下班后2小时，住进这个小院" },
      { label: "逃离", example: "不请假，也能短暂逃离一下" },
      { label: "住一晚", example: "周末住一晚，比赶景点舒服" },
    ],
    bodyFramework: "1. 先写下班后的疲惫和不想赶路；2. 写到达后灯光、院子、房间里慢下来的瞬间；3. 收到第二天自然醒，住一晚就换个状态。",
    focus: "讲「下班后立刻放松」，不讲「景点攻略合集」。",
    alternativeAngle: "从「一个人也能去住一晚」切入，写短暂喘息感。",
  },
  "friends-yard-party": {
    suitableSummary: "适合有公共空间、餐桌和院子的多人房源；不适合单间、公共区小或限制聚会的房源。",
    whatToShoot: ["拍朋友围坐的餐桌、烧烤架、厨房或备菜过程", "拍院子里聊天、拍照、开灯后的氛围", "拍能体现人数容量的画面，比如几间房、几张床、公共区座位"],
    titleDirections: [
      { label: "朋友局", example: "4个人周末小聚，这个院子刚好" },
      { label: "包院", example: "不用赶场子的朋友包院周末" },
      { label: "夜聊", example: "晚上坐在院子里聊天就很够" },
    ],
    bodyFramework: "1. 先写朋友好久没聚，不想把周末排太满；2. 写餐桌、院子、灯光和大家一起待着的画面；3. 结尾说明适合几个人、适合怎样的朋友局。",
    focus: "讲「人在一起的松弛感」，不讲「房间参数堆砌」。",
    alternativeAngle: "从「生日小局/毕业前小聚」切入，写一个具体聚会场景。",
  },
  "slow-two-days": {
    suitableSummary: "适合需要建立真实感、路线清楚、细节可拍的房源；不适合硬伤明显又无法坦诚表达的房源。",
    whatToShoot: ["拍从抵达到进房间的真实动线，包括停车、门口和入住房间", "拍房间实际光线、床、卫生间、窗外和公共区", "拍第二天退房前的状态，比如早餐、散步或不用赶路的时间感"],
    titleDirections: [
      { label: "真实", example: "住了一晚，和照片里差不多吗" },
      { label: "不赶", example: "两天一夜别排太满，反而舒服" },
      { label: "细节", example: "订之前我会先看这几个细节" },
    ],
    bodyFramework: "1. 先写这次不想做大攻略；2. 按到达、入住、休息、退房写真实细节；3. 最后写适合谁、不适合谁，把信任感补上。",
    focus: "讲「真实住下来怎么样」，不讲「夸张种草」。",
    alternativeAngle: "从「第一次住这类民宿会担心什么」切入，写实测感。",
  },
  "city-scenic-doorstep": {
    suitableSummary: "适合市中心、老城或景点步行圈内的房源；不适合位置远、交通复杂或夜间回程不方便的房源。",
    whatToShoot: ["拍从房源门口走到景点或商圈的路牌和街景", "拍晚上逛完回来时的门口灯光和安全感", "拍第二天早上出门前不用赶车的松弛画面"],
    titleDirections: [
      { label: "步行", example: "出门走几分钟，就到老城街口" },
      { label: "省心", example: "第一次来这座城，住这里少走弯路" },
      { label: "夜游", example: "晚上逛完能直接走回去睡觉" },
    ],
    bodyFramework: "1. 先写旅行里最累的是路上折腾；2. 写步行到景点、吃饭和夜晚回住处的便利；3. 收到适合第一次来或不想赶路的人。",
    focus: "讲「位置带来的省心」，不讲「景点大全」。",
    alternativeAngle: "从「带爸妈少走路」切入，突出便利和确定感。",
  },
  "city-secret-base": {
    suitableSummary: "适合市中心安静街区、有窗景或露台的房源；不适合隔音差或只剩交通优势的房源。",
    whatToShoot: ["拍窗外街景、午后光线或露台角落", "拍楼下咖啡店、便利店和回房间的短路径", "拍晚上关上门后安静下来的房间状态"],
    titleDirections: [
      { label: "躲起", example: "在市中心躲进一个安静房间" },
      { label: "窗边", example: "不用出城，也能换个状态" },
      { label: "短住", example: "周末只想在城里慢慢待一天" },
    ],
    bodyFramework: "1. 先写不想跑远但想换个空间；2. 写窗景、光线、周边小店和房间里的安静；3. 收到适合独处或情侣短住。",
    focus: "讲「城市里短暂躲起来」，不讲「交通优势罗列」。",
    alternativeAngle: "从「临时给自己放半天假」切入，写城市喘息感。",
  },
  "bestie-shopping-night": {
    suitableSummary: "适合商圈附近、2-4人入住和洗漱拍照空间够用的房源；不适合离商圈远或房间过小的房源。",
    whatToShoot: ["拍从商圈回来放下购物袋的第一刻", "拍多人洗漱、化妆、试衣不拥挤的空间", "拍夜聊、外卖和第二天慢起的画面"],
    titleDirections: [
      { label: "闺蜜", example: "逛完街不用赶回家的快乐" },
      { label: "过夜", example: "闺蜜局住一晚，比吃饭更松弛" },
      { label: "商圈", example: "楼下能逛，回来就能躺下" },
    ],
    bodyFramework: "1. 先写闺蜜见面不想只吃一顿饭；2. 写逛街、回房间、夜聊和第二天慢起；3. 收到适合2-4人轻松过夜。",
    focus: "讲「女生小聚的方便和亲密感」，不讲「房型参数」。",
    alternativeAngle: "从「生日/毕业前一晚」切入，写更具体的女生局。",
  },
  "family-city-easy-stay": {
    suitableSummary: "适合交通、吃饭和上下楼都方便的市中心房源；不适合爬楼多、夜间吵或补给弱的房源。",
    whatToShoot: ["拍电梯、楼下吃饭、药店便利店等长辈会关心的位置", "拍从房源到景点或商圈的少走路路线", "拍房间里长辈能坐下休息、孩子能活动的区域"],
    titleDirections: [
      { label: "父母", example: "带爸妈住城里，方便比热闹重要" },
      { label: "少走路", example: "一家人出门，少走路真的加分" },
      { label: "省心", example: "端午不出城，也能住得舒服" },
    ],
    bodyFramework: "1. 先写带父母孩子出门最怕折腾；2. 写交通、吃饭、电梯和休息空间；3. 收到适合一家人短住，不适合只想打卡的人。",
    focus: "讲「全家都省心」，不讲「城市景点排行」。",
    alternativeAngle: "从「三代人住一晚」切入，写动线和休息效率。",
  },
  "scenic-walkable-stay": {
    suitableSummary: "适合步行到景区、停车或接驳清楚的房源；不适合距离被夸大或路线复杂的房源。",
    whatToShoot: ["拍房源到景区入口的真实步行路线", "拍早上出门时人少、光线好的画面", "拍玩累后回房间休息的路径和房间状态"],
    titleDirections: [
      { label: "走路", example: "住到能走去景点的位置有多省心" },
      { label: "早起", example: "早上先进去，真的少挤很多" },
      { label: "回房", example: "玩累了能回去躺一会儿" },
    ],
    bodyFramework: "1. 先写景区游最消耗的是排队和路程；2. 写步行、早进景区、午后回房休息；3. 收到适合短途错峰和亲子轻松游。",
    focus: "讲「景区旁的确定感」，不讲「景点打卡清单」。",
    alternativeAngle: "从「带孩子中午能回去睡一觉」切入，写亲子友好。",
  },
  "quiet-scenic-morning": {
    suitableSummary: "适合景区旁、有清晨光线、窗景或露台的房源；不适合窗外无景或早晨噪音大的房源。",
    whatToShoot: ["拍清晨窗外、露台或门口还没拥挤的景色", "拍早饭、热饮和慢慢出门的节奏", "拍傍晚回到房间后从热闹切回安静的状态"],
    titleDirections: [
      { label: "清晨", example: "早起这半小时，比白天舒服太多" },
      { label: "错峰", example: "住近一点，真的能避开人潮" },
      { label: "风景", example: "不用抢机位，也能看到好风景" },
    ],
    bodyFramework: "1. 先写景区白天人多的疲惫；2. 写清晨、傍晚和房间视角里的安静；3. 收到适合愿意早起或想错峰的人。",
    focus: "讲「避开人潮的体验」，不讲「滤镜大片」。",
    alternativeAngle: "从「情侣早起散步」切入，写更轻的氛围感。",
  },
  "family-scenic-stay": {
    suitableSummary: "适合景区附近、孩子午休和补给方便的房源；不适合楼梯多、隔音差或周边吃饭难的房源。",
    whatToShoot: ["拍到景区入口、停车点和回房间的距离", "拍孩子午休、洗漱和吃饭会用到的细节", "拍周边餐饮、便利店或简单补给"],
    titleDirections: [
      { label: "亲子", example: "带孩子去景区，住近一点少崩溃" },
      { label: "午休", example: "中午能回去睡一觉真的重要" },
      { label: "安心", example: "亲子住宿先看这几个真实细节" },
    ],
    bodyFramework: "1. 先写带孩子玩景区最怕体力断档；2. 写距离、午休、吃饭和洗漱；3. 收到适合亲子，不适合纯赶景点。",
    focus: "讲「孩子不累大人少崩溃」，不讲「景点攻略」。",
    alternativeAngle: "从「低龄孩子第一次短途」切入，写安全和节奏。",
  },
  "dragon-family-trip": {
    suitableSummary: "适合有活动空间、餐饮补给方便的近郊或景区房源；不适合安全边界弱或只适合拍照的房源。",
    whatToShoot: ["拍孩子能活动的院子、草地或公共空间", "拍家长能坐下休息、看得到孩子的位置", "拍吃饭、停车和午休这些小长假关键细节"],
    titleDirections: [
      { label: "端午", example: "端午带娃，少折腾比热闹重要" },
      { label: "亲子", example: "孩子能玩，大人也能喘口气" },
      { label: "小长假", example: "小长假亲子住一晚这样更轻松" },
    ],
    bodyFramework: "1. 先写小长假亲子出行容易累；2. 写孩子活动、大人休息、吃饭午休；3. 收到适合提前订，不适合赶满行程。",
    focus: "讲「亲子少操心」，不讲「假期景点合集」。",
    alternativeAngle: "从「三代人一起住」切入，写老人孩子都舒服。",
  },
  "summer-cool-stay": {
    suitableSummary: "适合山里、水边、通风好且能连住的房源；不适合暴晒严重或只能睡一晚的房源。",
    whatToShoot: ["拍上午和傍晚不同光线下的凉快区域", "拍孩子或大人能连续待着的活动空间", "拍洗衣、吃饭、遮阴和降温这些长住细节"],
    titleDirections: [
      { label: "避暑", example: "暑假想住久一点，先看凉不凉快" },
      { label: "长住", example: "这类民宿适合多住两晚慢下来" },
      { label: "夏天", example: "山里度夏，不只是拍照好看" },
    ],
    bodyFramework: "1. 先写暑假最怕热和无聊；2. 写降温、遮阴、活动和日常补给；3. 收到适合连住，不适合路过打卡。",
    focus: "讲「夏天住久一点也舒服」，不讲「热门目的地盘点」。",
    alternativeAngle: "从「孩子放暑假住三天」切入，写自然消耗精力。",
  },
};

export const fallbackContentCards: ContentDirectionCard[] = directionStrategies.map((strategy) =>
  createFallbackCard(strategy),
);

export function createFallbackCard(strategy: DirectionStrategy): ContentDirectionCard {
  const fallback = fallbackById[strategy.id] ?? createGenericFallback(strategy);

  return {
    id: strategy.id,
    title: strategy.title,
    type: strategy.type,
    summary: strategy.summary,
    ...fallback,
    source: "fallback",
  };
}

function createGenericFallback(strategy: DirectionStrategy): FallbackCopy {
  return {
    suitableSummary: `适合${strategy.suitable.slice(0, 2).join("、")}的房源；不适合${strategy.notSuitableFor.slice(0, 2).join("、")}。`,
    whatToShoot: [
      `拍清楚${strategy.suitable[0] ?? "房源"}的真实画面，不只拍大景。`,
      "拍到达、入住和休息的连续动线，让用户能代入。",
      "拍一个能体现氛围的小细节，比如灯光、餐桌、窗景或声音。",
    ],
    titleDirections: [
      { label: "场景", example: `${strategy.title}，这样写更像真实分享` },
      { label: "细节", example: "住一晚之后，我最在意这几个点" },
      { label: "人群", example: "这种房源适合谁，一眼看明白" },
    ],
    bodyFramework: "1. 先写用户当下的真实需求；2. 写房源里能被拍出来的具体画面；3. 最后给出适合谁、不适合谁。",
    focus: `讲「${strategy.coreEmotion[0] ?? "真实体验"}」，不讲「泛泛推荐」。`,
    alternativeAngle: "从一次具体入住场景切入，减少说明书感。",
  };
}
