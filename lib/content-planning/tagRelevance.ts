type PropertyTags = {
  location: string[];
  space: string[];
  facility: string[];
  useCase: string[];
};

export type RelevantTag = {
  tag: string;
  purpose: string;
};

type DirectionTagConfig = {
  keywords: string[];
  defaultHashtags: string[];
  purposes: Record<string, string>;
};

const TAG_HASHTAGS: Record<string, string[]> = {
  离地铁近: ["#地铁周边民宿", "#城市出行"],
  离商圈近: ["#北京探店", "#闺蜜出行", "#城市漫步"],
  离景点近: ["#景区民宿", "#周边游", "#亲子旅行"],
  步行可达: ["#城市漫步", "#景区周边民宿", "#不赶路旅行"],
  近郊: ["#周末去哪儿", "#北京周边游", "#短途旅行"],
  有山景: ["#山里民宿", "#避暑民宿", "#自然风民宿"],
  有水景: ["#临水民宿", "#避暑好去处", "#放松旅行"],
  海景: ["#海边民宿", "#度假感", "#看海"],
  城市夜景: ["#城市夜景", "#城市民宿", "#夜游"],
  "园区/文艺街区": ["#城市漫步", "#文艺街区", "#北京探店"],
  停车方便: ["#自驾游", "#周边游", "#带娃出行"],
  大床: ["#情侣出行", "#睡个好觉"],
  双床: ["#朋友出行", "#亲子住宿"],
  "多床/上下铺": ["#多人出行", "#朋友聚会", "#亲子住宿"],
  落地窗: ["#窗景民宿", "#城市民宿", "#拍照出片"],
  原木风: ["#原木风民宿", "#治愈系民宿"],
  侘寂风: ["#设计感民宿", "#安静民宿"],
  "中式/国风": ["#国风民宿", "#中式庭院"],
  "工业风 loft": ["#loft民宿", "#设计感民宿"],
  北欧简约: ["#简约民宿", "#城市民宿"],
  独立卫生间: ["#安心住宿", "#亲子住宿"],
  干湿分离: ["#安心住宿", "#亲子友好"],
  浴缸: ["#情侣出行", "#放松旅行"],
  "阳台/露台": ["#露台民宿", "#城市漫步", "#周末去哪儿"],
  院子: ["#小院民宿", "#朋友聚会", "#周末去哪儿"],
  天台: ["#天台民宿", "#城市夜景"],
  "整租/独栋": ["#包栋民宿", "#朋友聚会", "#团建民宿"],
  "私汤/温泉": ["#温泉民宿", "#情侣出行"],
  "投影仪/观影": ["#投影民宿", "#闺蜜出行"],
  "桌游/麻将": ["#朋友聚会", "#团建民宿"],
  厨房可做饭: ["#亲子住宿", "#长住民宿"],
  烧烤设备: ["#烧烤民宿", "#朋友聚会"],
  "咖啡机/茶具": ["#慢生活", "#城市民宿"],
  儿童设施: ["#亲子民宿", "#带娃出行"],
  宠物设施: ["#宠物友好民宿", "#带宠出行"],
  游泳池: ["#夏日避暑", "#亲子民宿"],
  健身器械: ["#长住民宿", "#自律生活"],
  管家服务: ["#安心住宿", "#省心旅行"],
  接送服务: ["#省心旅行", "#景区民宿"],
  适合亲子: ["#亲子民宿", "#带娃出行", "#亲子旅行"],
  适合情侣: ["#情侣出行", "#周末去哪儿"],
  朋友聚会: ["#朋友聚会", "#闺蜜出行", "#团建民宿"],
  带老人: ["#带父母旅行", "#家庭出游"],
  宠物出行: ["#宠物友好民宿", "#带宠出行"],
  商务短住: ["#商务出行", "#城市民宿"],
  学生党: ["#学生党旅行", "#预算友好"],
  周末短住: ["#周末去哪儿", "#短途旅行"],
  节假日提前预订: ["#端午出行", "#假期去哪儿"],
};

const DEFAULT_PURPOSE: Record<string, string> = {
  离地铁近: "写到达和返程省心，不展开成交通参数",
  离商圈近: "写逛完街、吃完饭能直接回住处的轻松感",
  离景点近: "写少赶路、玩累能回去休息的身体感受",
  步行可达: "写出门就能到，减少做攻略和转车的不确定",
  近郊: "写短途距离刚好，下班后或小长假出发不折腾",
  有山景: "写窗外和早晚空气，不只写风景好看",
  有水景: "写靠水的安静、放空和夏天降温感",
  海景: "写看海放空和度假感，不写成景点打卡",
  城市夜景: "写晚上回房间看到灯光，城市里也能慢下来",
  "园区/文艺街区": "写楼下好逛、咖啡店和散步动线",
  停车方便: "写自驾到达顺、不用临时找车位",
  双床: "写朋友或家人住一晚刚好，洗漱和睡眠不尴尬",
  "多床/上下铺": "写多人住得下，人均压力低",
  院子: "写坐下来聊天、吃东西和傍晚灯光",
  "阳台/露台": "写傍晚吹风、喝东西和看风景",
  "整租/独栋": "写大家待在一起不打扰别人",
  "投影仪/观影": "写晚上窝着看电影，不用再安排活动",
  "厨房可做饭": "写一家人或长住时吃饭更稳",
  烧烤设备: "写傍晚一起烤东西，聚会自然热起来",
  儿童设施: "写孩子能消耗精力，大人能坐下来",
  适合亲子: "写带娃省心，孩子和大人都能休息",
  朋友聚会: "写一群人坐在一起的空间和氛围",
  带老人: "写少走路、吃饭和休息方便",
  学生党: "写预算友好和短住轻松，不写低价噱头",
  周末短住: "写不请假也能住一晚，节奏不被推满",
  节假日提前预订: "写假期前先收藏和提前安排更省心",
};

const DIRECTION_CONFIG: Record<string, DirectionTagConfig> = {
  出门就是景点: {
    keywords: ["离景点近", "步行可达", "离地铁近", "城市夜景", "园区/文艺街区", "离商圈近"],
    defaultHashtags: ["#城市漫步", "#景区民宿", "#北京民宿", "#周末去哪儿"],
    purposes: {
      离景点近: "写住得近让早晚出门更从容，不写景点大全",
      步行可达: "写少转车、少绕路，第一次来这座城市也不慌",
    },
  },
  城市秘密基地: {
    keywords: ["落地窗", "原木风", "侘寂风", "阳台/露台", "投影仪/观影", "园区/文艺街区", "离地铁近"],
    defaultHashtags: ["#城市民宿", "#周末去哪儿", "#治愈系民宿", "#北京民宿"],
    purposes: {
      落地窗: "写关上门后看光线和窗景，像短暂躲进城市角落",
      "投影仪/观影": "写晚上窝着看电影，不再安排额外行程",
    },
  },
  闺蜜逛街过夜: {
    keywords: ["离商圈近", "离地铁近", "投影仪/观影", "双床", "多床/上下铺", "朋友聚会", "独立卫生间", "阳台/露台"],
    defaultHashtags: ["#北京民宿", "#闺蜜出行", "#周末去哪儿", "#城市漫步", "#北京探店"],
    purposes: {
      离商圈近: "写和闺蜜逛完街拎着袋子回来的画面，或晚上下楼买奶茶/宵夜场景",
      "投影仪/观影": "写回房间后边吃东西边看电影，像把聚会自然延长一晚",
      双床: "写两个人洗漱休息都不尴尬，第二天还能慢慢起",
    },
  },
  下班后出发的小院: {
    keywords: ["近郊", "院子", "阳台/露台", "有山景", "有水景", "停车方便", "原木风", "投影仪/观影"],
    defaultHashtags: ["#北京周边游", "#周末去哪儿", "#小院民宿", "#短途旅行"],
    purposes: {
      近郊: "写下班后出发也不折腾，到达后马上进入休息状态",
      院子: "写坐在院子里放空、吃点东西、听晚上的声音",
    },
  },
  朋友小聚包院: {
    keywords: ["院子", "整租/独栋", "多床/上下铺", "朋友聚会", "阳台/露台", "烧烤设备", "桌游/麻将", "停车方便"],
    defaultHashtags: ["#朋友聚会", "#包院民宿", "#北京周边游", "#团建民宿"],
    purposes: {
      朋友聚会: "写大家围坐聊天、吃饭、拍照的真实状态",
      "整租/独栋": "写不用担心打扰别人，朋友局更自在",
    },
  },
  两天一夜不赶路: {
    keywords: ["近郊", "停车方便", "独立卫生间", "原木风", "侘寂风", "阳台/露台", "有山景", "有水景"],
    defaultHashtags: ["#短途旅行", "#周末去哪儿", "#北京民宿", "#不赶路旅行"],
    purposes: {
      停车方便: "写到达和退房都顺，不把两天一夜变成赶路",
      独立卫生间: "写住一晚的基础体验踏实，不只看照片",
    },
  },
  带父母住城里方便: {
    keywords: ["离地铁近", "离景点近", "步行可达", "离商圈近", "带老人", "独立卫生间", "干湿分离", "接送服务"],
    defaultHashtags: ["#带父母旅行", "#家庭出游", "#城市民宿", "#北京民宿"],
    purposes: {
      带老人: "写长辈少走路、累了能回去休息，舒适比热闹重要",
      离商圈近: "写吃饭和买东西方便，减少临时找补给的压力",
    },
  },
  走路到景点的民宿: {
    keywords: ["离景点近", "步行可达", "停车方便", "接送服务", "有山景", "有水景", "阳台/露台"],
    defaultHashtags: ["#景区周边民宿", "#周边游", "#亲子旅行", "#不赶路旅行"],
    purposes: {
      离景点近: "写早晚进景区更轻松，玩累了能回房间歇一会儿",
      步行可达: "写不用把时间浪费在路上，行程自然变轻",
    },
  },
  早起没人挤的体验: {
    keywords: ["离景点近", "有山景", "落地窗", "阳台/露台", "原木风", "有水景", "步行可达"],
    defaultHashtags: ["#错峰出行", "#景区民宿", "#清晨散步", "#周边游"],
    purposes: {
      有山景: "写清晨光线和安静感，不夸张说独占风景",
      离景点近: "写不用很早赶车也能避开人潮",
    },
  },
  景区亲子住宿: {
    keywords: ["离景点近", "步行可达", "适合亲子", "儿童设施", "干湿分离", "独立卫生间", "停车方便", "带老人"],
    defaultHashtags: ["#亲子民宿", "#带娃出行", "#景区周边民宿", "#亲子旅行"],
    purposes: {
      适合亲子: "写孩子午休、洗漱、吃饭这些真实流程，不写景区攻略",
      离景点近: "写玩累了能马上回去，孩子不累大人也少崩溃",
    },
  },
  端午亲子出行: {
    keywords: ["适合亲子", "儿童设施", "带老人", "院子", "厨房可做饭", "停车方便", "近郊", "节假日提前预订"],
    defaultHashtags: ["#端午出行", "#亲子民宿", "#带娃出行", "#北京周边游"],
    purposes: {
      适合亲子: "写端午带娃少折腾，孩子能玩一会儿，大人能坐下来",
      节假日提前预订: "写小长假提前安排更省心，不制造抢房焦虑",
    },
  },
  避暑长住: {
    keywords: ["有山景", "有水景", "近郊", "阳台/露台", "院子", "厨房可做饭", "管家服务", "适合亲子", "游泳池"],
    defaultHashtags: ["#暑假避暑", "#长住民宿", "#亲子民宿", "#山里民宿"],
    purposes: {
      有山景: "写白天避热、早晚透气和连住几天的日常感",
      厨房可做饭: "写长住时吃饭稳定，不是只住一晚的体验",
    },
  },
  假期不出城也好玩: {
    keywords: ["离商圈近", "离地铁近", "城市夜景", "园区/文艺街区", "投影仪/观影", "带老人"],
    defaultHashtags: ["#城市度假", "#北京民宿", "#假期去哪儿", "#城市漫步"],
    purposes: {
      离商圈近: "写不出城也能逛、吃、回房间休息，假期不必很赶",
    },
  },
  错峰逛景点: {
    keywords: ["离景点近", "步行可达", "停车方便", "接送服务", "城市夜景"],
    defaultHashtags: ["#错峰出行", "#景区民宿", "#不赶路旅行", "#周边游"],
    purposes: {
      离景点近: "写早晚错峰更从容，不写热门景点排行",
    },
  },
  暑期城市慢游: {
    keywords: ["离地铁近", "离商圈近", "城市夜景", "园区/文艺街区", "投影仪/观影", "独立卫生间"],
    defaultHashtags: ["#暑假旅行", "#城市漫步", "#城市民宿", "#北京探店"],
    purposes: {
      离商圈近: "写白天躲热、傍晚下楼逛和吃东西的慢游节奏",
    },
  },
  学生党预算友好: {
    keywords: ["学生党", "双床", "多床/上下铺", "离地铁近", "离商圈近", "独立卫生间"],
    defaultHashtags: ["#学生党旅行", "#预算友好", "#城市民宿", "#朋友出行"],
    purposes: {
      学生党: "写预算压力小但体验不将就，不写低价标题党",
    },
  },
  景点附近安心住: {
    keywords: ["离景点近", "步行可达", "接送服务", "停车方便", "适合亲子", "带老人"],
    defaultHashtags: ["#景区周边民宿", "#安心住宿", "#亲子旅行", "#周边游"],
    purposes: {
      离景点近: "写景点附近住得安心，重点是休息和补给方便",
    },
  },
};

const DIRECTION_ALIASES: Record<string, string> = {
  暑假亲子: "景区亲子住宿",
  山里度夏: "避暑长住",
  包院过端午: "朋友小聚包院",
  端午假期景区体验: "走路到景点的民宿",
  短途错峰游: "早起没人挤的体验",
  暑期景区入住攻略: "走路到景点的民宿",
  长住体验: "避暑长住",
};

export function selectRelevantTags(
  directionTitle: string,
  tags: PropertyTags,
  maxTags = 5,
): RelevantTag[] {
  const config = DIRECTION_CONFIG[directionTitle]
    ?? DIRECTION_CONFIG[DIRECTION_ALIASES[directionTitle]]
    ?? null;

  const allTags = [
    ...tags.location,
    ...tags.space,
    ...tags.facility,
    ...tags.useCase,
  ];

  const selected = config
    ? selectByDirection(allTags, config, maxTags)
    : selectGenericRelevantTags(allTags, maxTags);

  return selected.length >= Math.min(3, maxTags)
    ? selected
    : fillWithDefaults(selected, config?.defaultHashtags ?? ["#民宿推荐", "#周末去哪儿", "#短途旅行"], maxTags);
}

function selectByDirection(allTags: string[], config: DirectionTagConfig, maxTags: number): RelevantTag[] {
  const seen = new Set<string>();
  const result: RelevantTag[] = [];

  for (const keyword of config.keywords) {
    if (!allTags.includes(keyword)) continue;
    for (const hashtag of TAG_HASHTAGS[keyword] ?? []) {
      if (seen.has(hashtag)) continue;
      seen.add(hashtag);
      result.push({
        tag: hashtag,
        purpose: config.purposes[keyword] ?? DEFAULT_PURPOSE[keyword] ?? `写"${keyword}"带来的具体入住体验`,
      });
      break;
    }
    if (result.length >= maxTags) break;
  }

  return fillWithDefaults(result, config.defaultHashtags, maxTags);
}

function selectGenericRelevantTags(allTags: string[], maxTags: number): RelevantTag[] {
  const seen = new Set<string>();
  const result: RelevantTag[] = [];

  for (const tag of allTags) {
    for (const hashtag of TAG_HASHTAGS[tag] ?? [`#${tag.replace(/\s+/g, "")}`]) {
      if (seen.has(hashtag)) continue;
      seen.add(hashtag);
      result.push({
        tag: hashtag,
        purpose: DEFAULT_PURPOSE[tag] ?? `写"${tag}"带来的具体入住体验`,
      });
      break;
    }
    if (result.length >= maxTags) break;
  }

  return result;
}

function fillWithDefaults(items: RelevantTag[], defaults: string[], maxTags: number): RelevantTag[] {
  const result = [...items];
  const seen = new Set(result.map((item) => item.tag));

  for (const hashtag of defaults) {
    if (seen.has(hashtag)) continue;
    seen.add(hashtag);
    result.push({
      tag: hashtag,
      purpose: "作为搜索标签保留，正文只写对应的真实画面",
    });
    if (result.length >= maxTags) break;
  }

  return result.slice(0, maxTags);
}
