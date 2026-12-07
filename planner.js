const Planner = (() => {
  const seasons = {
    spring: ["晴暖日的上午至午后", "春季回暖时，可先试浅水和草缘，再随水温变化调整。"],
    summer: ["清晨或傍晚，避开高温时段", "夏季先试凉爽时段，有遮蔽的水边通常更值得观察。"],
    autumn: ["上午或傍晚，按水温和鱼口调整", "秋季温差变大，先探植物边缘和浅深交界。"],
    winter: ["晴天较暖的午前至午后", "冬季优先试背风、稳定的深浅交界。鱼口轻时减少投饵。"]
  };
  const waters = {
    river: ["河湾回水、慢流与静水的交界", "回水处更容易让饵停在同一个位置。"],
    lake: ["缓坡、草线外缘或浅滩向深水过渡处", "湖岸的深浅变化能提供不同水层，便于逐段试探。"],
    pond: ["平缓塘岸的稀疏草边或软硬底交界", "小水面先轻投多探，干扰小，容易比较有口的落点。"]
  };
  const depthNotes = {
    shallow: "浅水先轻投，留意鱼是否被脚步和饵落水声惊走。",
    middle: "先用找底铅测量落点，再按目标鱼调整钩饵高度。",
    deep: "从能安全到达的岸边探缓坡，深水禁止盲目涉水。"
  };
  const eligible = FISH.filter(fish => !["loach", "eel", "minnow", "bitterling", "goby"].includes(fish.id));

  function recommend({ season, water, goal, depth, flow, weather, permission }) {
    if (permission === "prohibited" || permission === "unknown") {
      return { hold: true, title: permission === "prohibited" ? "这个水域不能作钓" : "先确认水域是否允许垂钓",
        summary: "查阅当前水域公告和现场标识。选定明确允许垂钓的岸段后，再生成装备与选位建议。" };
    }
    if (weather === "storm" || flow === "fast") {
      return { hold: true, title: weather === "storm" ? "雷雨时暂停出钓" : "急流时换安全岸段",
        summary: weather === "storm" ? "收竿离开开阔岸边，进入坚固建筑避雷，等天气稳定后再安排。"
          : "远离急流、闸口和陡坎。换到允许垂钓的平缓岸段后重新选择条件。" };
    }
    const chosen = goal === "auto" ? (
      season === "summer" && water === "lake" && depth !== "deep" ? "grass"
        : season === "autumn" && water === "lake" && depth === "deep" ? "carp" : "crucian"
    ) : goal;
    const fish = eligible.find(item => item.id === chosen) ?? eligible[0];
    const [defaultTime, seasonalReason] = seasons[season] ?? seasons.spring;
    const [position, waterReason] = waters[water] ?? waters.river;
    let time = defaultTime, location = position;
    const reasons = [seasonalReason, waterReason];
    if (depthNotes[depth]) reasons.push(depthNotes[depth]);
    if (weather === "wind") {
      time += "，等风力减弱再试";
      location = "背风、岸面平整的区域";
      reasons.push("风浪较大时先保证站位稳定，并让浮漂或线组容易观察。");
    } else if (weather === "cloudy" && season === "summer") {
      time = "早晚优先，气温适中时可延长试钓";
    }
    if (flow === "slow") reasons.push("缓流先试水流边缘。走漂明显时退到更平缓的落点。");
    if (flow === "still") reasons.push("静水少量试饵，等漂稳定之后再判断信号。");
    if (["topmouth","snakehead","mandarin"].includes(fish.id)) {
      reasons.push("先确认该水域允许拟饵和所用钩型，抛投前留足安全距离。");
    }
    if (goal === "auto") reasons.push("未指定鱼种时，按所选季节和水域优先挑选一种容易开始尝试的目标。");
    return { fish, time, location, reasons };
  }
  return { eligible, recommend };
})();
