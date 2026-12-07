(() => {
  const main = document.querySelector("main");
  const arrow = '<span aria-hidden="true">↗</span>';
  const external = (href, label) => `<a class="text-link" href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const button = (href, label, style = "") => `<a class="button ${style}" href="${href}">${label}</a>`;
  const title = (heading, description, back) => `<div class="intro">
    ${back ? `<a class="breadcrumb" href="#${back[0]}">← ${back[1]}</a>` : ""}
    <h1>${heading}</h1>${description ? `<p>${description}</p>` : ""}</div>`;
  const tag = value => `<span class="tag">${value}</span>`;
  const info = (heading, body) => `<section class="info"><h2>${heading}</h2>${body}</section>`;
  const textInfo = (heading, contents) => info(heading, `<p>${contents}</p>`);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
  const photoFor = fish => globalThis.FISH_PHOTOS?.[fish.id];
  const commonAliases = fish => fish.aliases.split(" ").filter(alias => !/^[a-z]/i.test(alias));
  const policy = `<div class="callout">先确认水域允许垂钓，并遵守现场公告。<a href="#local">查看泰州水域规则</a></div>`;

  function fishImage(fish, className) {
    const photo = photoFor(fish);
    if (!photo) return `<div class="${className} missing" role="img" aria-label="${fish.name}暂无图片">暂无可用照片</div>`;
    return `<img class="${className}" src="${photo.file}" width="${photo.width ?? 550}" height="${photo.height ?? 367}" loading="lazy" decoding="async" alt="${fish.name}的参考图">`;
  }
  function fishCard(fish) {
    return `<a class="card" href="#fish/${fish.id}">
      ${fishImage(fish, "card-image")}
      <div class="card-content"><div class="card-top"><h3>${fish.name}</h3>${tag(fish.layer)}</div>
      <p>${commonAliases(fish).slice(0, 2).join(" · ")}</p></div></a>`;
  }
  function home() {
    const cover = globalThis.COVER_CREDIT;
    main.innerHTML = `<section class="hero">
      <div class="hero-content"><span class="eyebrow">江苏 · 泰州</span><h1>泰州钓鱼百科</h1>
        <p>查淡水鱼、配装备、学钓法。按季节和水域，生成你的出钓建议。</p>
        <div class="hero-actions">${button("#plan", "生成出钓建议 " + arrow, "light")}${button("#fish", "浏览鱼类图鉴", "outline")}</div>
      </div></section>
      ${cover ? `<p class="cover-credit">${external(cover.url, escape(cover.label))} · ${external(cover.licenseUrl, escape(cover.license))}</p>` : ""}
      <section class="section">
        <div class="section-head"><h2>先认识这几种鱼</h2><a class="text-link" href="#fish">查看全部 20 种 ${arrow}</a></div>
        <div class="cards featured">${["crucian","carp","grass","catyellow"].map(id => fishCard(FISH.find(fish => fish.id === id))).join("")}</div>
      </section>
      <section class="section band"><div><h2>出钓前，先查水域规则</h2><p>长江禁渔、保护区限制和泰州本地公告。</p></div>${button("#local","查看本地规则","outline")}</section>`;
  }
  function catalog(config) {
    const filters = ["全部", ...config.filters];
    main.innerHTML = title(config.title, config.description) + `
      <div class="tools">
        <label class="search"><span>${config.searchLabel}</span><input type="search" id="search" autocomplete="off" placeholder="${config.placeholder}"></label>
      </div>
      <div class="tools filters" role="group" aria-label="筛选">${filters.map((name,i) =>
        `<button class="chip" type="button" data-filter="${i}" aria-pressed="${i === 0}">${name}</button>`).join("")}</div>
      <output class="count" aria-live="polite"></output>
      <div class="cards catalog"></div>`;
    const input = main.querySelector("#search"), count = main.querySelector(".count");
    const grid = main.querySelector(".catalog"), chips = [...main.querySelectorAll(".chip")];
    const saved = catalogState.get(config.title) ?? { filter: 0, query: "" };
    let filter = saved.filter;
    input.value = saved.query;
    function update() {
      const query = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      catalogState.set(config.title, { filter, query: input.value });
      for (const [i, chip] of chips.entries()) chip.setAttribute("aria-pressed", String(i === filter));
      const matches = config.items.filter(item => (!filter || config.match(item,filters[filter]))
        && query.every(word => config.search(item).toLowerCase().includes(word)));
      count.textContent = `共 ${matches.length} 项`;
      grid.innerHTML = matches.length ? matches.map(config.render).join("") :
        '<p class="empty">没有符合条件的条目。可以换个关键词，或点「全部」取消筛选。</p>';
    }
    for (const [i, chip] of chips.entries()) chip.addEventListener("click", () => { filter = i; update(); });
    input.addEventListener("input", update);
    update();
  }
  const catalogState = new Map();
  function fishPage(id) {
    if (!id) {
      catalog({ title: "鱼类百科", description: "查询中国常见淡水鱼。泰州有记录的条目依据姜堰部分水域调查资料标记。",
        searchLabel: "搜索鱼类", placeholder: "例如 鲫鱼、昂刺鱼、Culter", filters: ["泰州有记录","底层","中层","表层"],
        items: FISH, match: (fish,filter) => filter === "泰州有记录" ? fish.local : fish.layer === filter,
        search: fish => [fish.name,fish.aliases,fish.latin].join(" "), render: fishCard });
      return;
    }
    const fish = FISH.find(item => item.id === id);
    if (!fish) { missing("鱼类百科","fish"); return; }
    const photo = photoFor(fish);
    const credit = photo ? `<figcaption>${external(photo.source, escape(photo.credit))} · ${external(photo.licenseUrl, escape(photo.license))} · ${escape(photo.notes)}</figcaption>` : "";
    const usage = Planner.eligible.includes(fish) ? button(`#plan/${fish.id}`, "用这个鱼种生成推荐 " + arrow) : "";
    main.innerHTML = title(fish.name, `<i>${fish.latin}</i> · ${commonAliases(fish).join("、")}`, ["fish","鱼类百科"]) +
      `<div class="detail">
        <figure>${fishImage(fish,"detail-image")}${credit}</figure>
        <div>${textInfo("怎么认",fish.identify)}
          ${info("分布与习性", `<p>${DISTRIBUTION[fish.id]}</p><p>${tag(fish.layer)} ${fish.habitat}</p>${fish.local ? `<p>${external(SOURCES.survey,"泰州姜堰水域调查记录")}</p>` : ""}`)}
          ${textInfo("钓法与用饵", `${fish.method}<br><strong>饵料</strong> ${fish.bait}<br><strong>线组</strong> ${fish.rig}`)}
          <div class="links">${usage}${external(`https://www.gbif.org/species/search?q=${encodeURIComponent(fish.latin)}`,"学名与分布记录")}</div>
        </div>
      </div>`;
  }
  function gearPage(id) {
    if (!id) {
      catalog({ title: "装备百科", description: "15 类常用装备，按用途挑选并查看搭配。",
        searchLabel: "搜索装备", placeholder: "例如 七星漂、子线、抄网", filters: ["竿线","调钓","饵护","安全"], items: GEAR,
        match: (item,filter) => item[1] === filter, search: item => item.join(" "),
        render: ([name,group,overview]) => `<a class="card" href="#gear/${GEAR.findIndex(item => item[0] === name)}">
          <div class="card-content">${tag(group)}<h3>${name}</h3><p>${overview}</p></div></a>` });
      return;
    }
    const item = /^\d+$/.test(id) && GEAR[Number(id)];
    if (!item) { missing("装备百科","gear"); return; }
    const [name,group,overview,choose] = item;
    main.innerHTML = title(name,tag(group),["gear","装备百科"]) +
      textInfo("怎么用",overview) + textInfo("怎么选",choose) + `<div class="links">${button("#plan","生成线组建议","outline")}</div>`;
  }
  function skillsPage(id) {
    if (!id) {
      catalog({ title: "钓鱼技巧", description: "10 篇实操教程，涵盖台钓、传统钓、选位和路亚入门。",
        searchLabel: "搜索教程", placeholder: "例如 鲫鱼、台钓、调漂", filters: ["入门","台钓","传统钓","选位","路亚"], items: TUTORIALS,
        match: (item,filter) => item[2] === filter, search: item => [...item.flat(), TUTORIAL_TARGETS[item[0]]].join(" "),
        render: ([slug,name,group,overview]) => `<a class="card" href="#skills/${slug}"><div class="card-content">
          ${tag(group)}<h3>${name}</h3><p>${overview}</p></div></a>` });
      return;
    }
    const item = TUTORIALS.find(tutorial => tutorial[0] === id);
    if (!item) { missing("钓鱼技巧","skills"); return; }
    const [,name,group,overview,steps] = item;
    main.innerHTML = title(name,overview,["skills","钓鱼技巧"]) +
      info(group + "步骤", `<ol class="steps">${steps.map(step => `<li>${step}</li>`).join("")}</ol>`) +
      `<div class="links">${button("#plan","按实际条件生成建议","outline")}</div>`;
  }

  const seasonOptions = [["spring","春季"],["summer","夏季"],["autumn","秋季"],["winter","冬季"]];
  const waterOptions = [["river","河道"],["lake","湖泊"],["pond","水塘"]];
  const weatherOptions = [["unsure","不确定"],["clear","晴"],["cloudy","阴或多云"],["wind","风浪较大"],["storm","雷雨"]];
  const depthOptions = [["unsure","不确定"],["shallow","浅水（约 1 米以内）"],["middle","中等（约 1–2 米）"],["deep","较深（约 2 米以上）"]];
  const flowOptions = [["unsure","不确定"],["still","静水"],["slow","缓流"],["fast","急流"]];
  const permitOptions = [["unknown","尚未确认"],["allowed","已确认允许"],["prohibited","禁钓或未获许可"]];
  const field = (name, label, choices) => `<label>${label}<select name="${name}">${choices.map(([key,value]) =>
    `<option value="${key}">${value}</option>`).join("")}</select></label>`;
  function planPage(id) {
    const targets = [["auto","帮我推荐"], ...Planner.eligible.map(fish => [fish.id,fish.name])];
    main.innerHTML = title("出钓推荐","按季节、水域和目标鱼生成建议。天气由你手动选择。") +
      `<div class="plan-layout">
        <form class="plan-form info">
          <div class="form-fields">
            ${field("season","季节",seasonOptions)}${field("water","水域类型",waterOptions)}
            ${field("goal","目标鱼",targets)}${field("permission","水域是否允许垂钓",permitOptions)}
            ${field("depth","水深（选填）",depthOptions)}${field("flow","水流（选填）",flowOptions)}
            ${field("weather","天气（选填）",weatherOptions)}
          </div>
          <div class="controls"><button class="button" type="submit">生成建议 ${arrow}</button><button class="button outline" type="reset">重置</button>
            <a class="text-link" href="#local">查询水域规则</a></div>
        </form>
        <div class="plan-result" aria-live="polite">${textInfo("等你选择条件","生成后会显示试钓位置、时段、线组、饵料和理由。")}</div>
      </div>`;
    const form = main.querySelector("form");
    const output = main.querySelector(".plan-result");
    const month = new Date().getMonth() + 1;
    const season = month >= 3 && month <= 5 ? "spring" : month <= 8 && month >= 6 ? "summer"
      : month >= 9 && month <= 11 ? "autumn" : "winter";
    form.elements.season.value = season;
    if (targets.some(([slug]) => slug === id)) form.elements.goal.value = id;
    form.addEventListener("reset", () => setTimeout(() => {
      form.elements.season.value = season;
      form.elements.goal.value = targets.some(([slug]) => slug === id) ? id : "auto";
      output.innerHTML = textInfo("等你选择条件","生成后会显示试钓位置、时段、线组、饵料和理由。");
    },0));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const result = Planner.recommend(Object.fromEntries(new FormData(form)));
      if (result.hold) { output.innerHTML = textInfo(result.title,result.summary) + policy; return; }
      const {fish,time,location,reasons} = result;
      output.innerHTML = `<section class="info result-head">${tag("目标鱼")}<h2>${fish.name}</h2><p>${fish.method}</p></section>
        <div class="result-grid">${textInfo("先试哪里",location)}${textInfo("试钓时段",time)}
          ${textInfo("线组起点",fish.rig)}${textInfo("饵料",fish.bait)}</div>
        ${info("为什么这样选", `<ol class="steps">${reasons.map(reason => `<li>${reason}</li>`).join("")}</ol>`)}
        ${policy}<div class="links">${button("#fish/"+fish.id,"查看鱼类辨认","outline")}</div>`;
    });
  }
  function localPage() {
    main.innerHTML = title("泰州水域与规则","出发前查阅最新公告与岸边标识。本站提供水域类型的选位思路，不提供具体可钓坐标。") +
      info("长江泰州段", `<p>江苏省现行条例规定，长江干流江苏段在禁渔期内禁止垂钓。泰州市农业农村局曾明确答复，长江泰州段禁止各类垂钓。入江口附近以官方禁捕禁钓范围为准。</p>
        <p>${external(SOURCES.law,"江苏省渔业管理条例")}&ensp;${external(SOURCES.reply,"泰州市农业农村局答复")}</p>`) +
      info("保护区、内河与水塘", `<p>国家和省级水产种质资源保护区、水生生物自然保护区常年禁止垂钓。保护区所在湖泊水域还有钓具、钓饵和辅助设施限制，先查具体岸段公告。</p>
        <p>靖江市相关公开答复引用长江流域垂钓管理要求，说明天然水域原则上实行一人一杆、一线、一钩。水塘另需确认经营方或管理方许可。</p>
        <p>${external(SOURCES.law,"条例第十九、二十条")}&ensp;${external(SOURCES.jingjiang,"靖江市公开答复")}</p>`) +
      `<section class="section"><div class="section-head"><h2>按水域练选位</h2></div><div class="cards catalog">
        ${[["river","河道","看回水、缓流与水流交界。"],["lake","湖泊","看草边和浅深过渡。"],["pond","水塘","先确认许可，再试软硬底交界。"]]
          .map(([id,name,overview]) => `<a class="card" href="#skills/${id}"><div class="card-content"><h3>${name}</h3><p>${overview}</p></div></a>`).join("")}
      </div></section>
      <section class="section">
        ${info("资料来源",`<ul class="source-list">
          <li>${external(SOURCES.survey,"泰州市生态环境局公开的姜堰项目环评资料（鱼类调查）")}</li>
          <li>${external(SOURCES.enforce,"泰州市农业农村局长江禁渔普法（2026 年）")}</li>
          <li>${external("https://www.gbif.org/species/search","GBIF 物种及分布记录")}</li>
        </ul><p>本地规则核对日期为 2026 年 12 月 7 日。</p>`)}
      </section>`;
  }
  function missing(name,route) {
    main.innerHTML = title("条目未找到","", [route,name]);
  }
  function route() {
    const [section, id] = location.hash.slice(1).split("/");
    const pages = { home, fish:fishPage, gear:gearPage, skills:skillsPage, plan:planPage, local:localPage };
    const current = Object.hasOwn(pages,section) ? section : "home";
    for (const link of document.querySelectorAll(".header a")) {
      if (link.hash === "#" + current) link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    }
    pages[current](id);
    if (!section || section === "home") document.title = "泰州钓鱼百科";
    else document.title = main.querySelector("h1").textContent + " · 泰州钓鱼百科";
    window.scrollTo(0,0);
  }
  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    main.focus();
  });
  window.addEventListener("hashchange", () => {
    route();
    main.focus({preventScroll:true});
  });
  route();
})();
