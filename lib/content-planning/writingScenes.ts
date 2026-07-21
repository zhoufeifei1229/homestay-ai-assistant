import type { LocationType } from "./directionStrategies";

export type SignalCategory = "daily" | "weekend" | "holiday" | "season" | "exam" | "event";

export type WritingScene = {
  sceneName: string;
  timeHints: string[];
  actionHints: string[];
  avoidHints: string[];
};

const SCENES: Record<SignalCategory, WritingScene> = {
  daily: {
    sceneName: "日常种草",
    timeHints: ["今天没有强节日节点", "适合按房源卖点做日常种草"],
    actionHints: ["围绕房源最突出的 2-3 个卖点写", "不强行套节日热点"],
    avoidHints: ["不要硬套周末、端午、暑假或毕业旅行", "不要泛泛写适合所有人"],
  },
  weekend: {
    sceneName: "周末短途",
    timeHints: ["临近周末", "两天一夜", "不请假也能出发"],
    actionHints: ["写临时出发、短住放松、周五或周六决策"],
    avoidHints: ["不要写成长住避暑", "不要写成节假日家庭攻略"],
  },
  holiday: {
    sceneName: "小长假预热",
    timeHints: ["小长假前", "用户会提前规划"],
    actionHints: ["写家庭或朋友出行、少折腾、吃住方便"],
    avoidHints: ["不要写成纯景点攻略", "不要写成普通工作日短住"],
  },
  season: {
    sceneName: "季节性出行",
    timeHints: ["季节性出行窗口", "用户会提前搜索和收藏"],
    actionHints: ["写连续居住、气候、亲子、补给和生活便利"],
    avoidHints: ["不要写成只住一晚的临时内容"],
  },
  exam: {
    sceneName: "考后结伴出行",
    timeHints: ["考试结束后", "同学结伴出行开始增加"],
    actionHints: ["写同学同行、预算友好、交通方便、不费脑做攻略"],
    avoidHints: ["不要写成亲子家庭出行", "不要写成商务差旅"],
  },
  event: {
    sceneName: "事件前后住宿",
    timeHints: ["活动或事件前后", "用户会搜索临时住宿"],
    actionHints: ["写交通方便、散场后回房、短时停留舒适"],
    avoidHints: ["不要写成长住度假", "不要写成泛泛景点攻略"],
  },
};

export function getWritingScene(params: {
  category?: SignalCategory;
  locationType?: LocationType;
}): WritingScene {
  return SCENES[params.category ?? "daily"];
}
