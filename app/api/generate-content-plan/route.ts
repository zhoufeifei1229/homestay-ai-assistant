import { NextResponse } from "next/server";

const staticContentPlan = {
  signal: {
    headline: "周末短途 · 今天发最合适",
    summary: "周四到周六是周边短途内容更容易被收藏的窗口。",
    secondarySignals: ["端午亲子预热", "雨季窗边氛围"],
  },
  recommendations: [
    {
      id: "weekend-after-work",
      title: "周五下班就走",
      reason: "临近周末，用户更关心能不能少请假、少赶路，直接住进一个能放松的地方。",
      tags: ["北京周边", "情侣出行", "周边短途"],
      angles: [
        "先写从市区到民宿大概需要多久。",
        "突出晚上到也不狼狈，比如有热饭、灯光、安静房间。",
        "把周六不用早起的松弛感讲出来。",
      ],
      shootingTip: "拍夜间到店、房间灯光和第二天清晨窗景。",
      titleIdeas: ["周五下班就能住进山里", "不用请假的两天一夜", "北京周边周末短途住哪"],
    },
    {
      id: "weekend-friends-yard",
      title: "朋友小聚包院",
      reason: "周末前用户会找能聚餐、聊天、拍照的小院，聚在一起的画面比单纯房间展示更有吸引力。",
      tags: ["江浙沪", "朋友聚会", "中式小院"],
      angles: [
        "从“几个人刚好住下”切入，降低用户决策成本。",
        "重点拍公共区、院子、餐桌、露台，不只拍卧室。",
        "说明适合周五下班出发还是周六早上出发。",
      ],
      shootingTip: "拍桌面、院灯和聊天角落，少拍过度修饰的大景。",
      titleIdeas: ["周末约朋友住一晚小院", "适合 4-6 人的小院聚会", "不用跑远的朋友局"],
    },
    {
      id: "weekend-real-review",
      title: "周边民宿真实测评",
      reason: "临近周末订房焦虑会变强，交通、停车、隔音、卫生这类细节更容易建立信任。",
      tags: ["北京周边", "新手避坑", "避坑测评"],
      angles: [
        "先说适合什么人，不适合什么人。",
        "把导航、停车、爬楼、隔音、热水这些细节讲清楚。",
        "用“订之前先看这 3 点”做结构，信息更好扫读。",
      ],
      shootingTip: "补拍入口、停车位、房间实际采光和卫生间。",
      titleIdeas: ["周末订房前先看这几点", "这家民宿好看但要注意这些", "北京周边住宿真实体验"],
    },
  ],
  avoid: {
    title: "泛泛的周末去哪玩合集",
    reason: "这类合集信息密度低、竞争集中。现在更适合发“具体住哪、适合谁、怎么到”的判断型内容。",
  },
};

export async function POST() {
  return NextResponse.json({
    success: true,
    plan: staticContentPlan,
  });
}

export async function GET() {
  return NextResponse.json({
    success: true,
    plan: staticContentPlan,
  });
}
