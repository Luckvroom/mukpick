(() => {
  const $ = (id) => document.getElementById(id);
  const STORE_FRIDGE = "mukpick.fridge";
  const STORE_CATS = "mukpick.cats";
  const PAGE = 8;

  const byName = new Map(INGREDIENTS.map((i) => [i.name, i]));
  const load = (k, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : fallback; }
    catch { return fallback; }
  };

  // 냉장고: 이름 목록(넣은 순서). 목록에 없는 재료도 이름 그대로 넣을 수 있다.
  let fridge = load(STORE_FRIDGE, []);
  let cats = new Set(load(STORE_CATS, CATEGORIES.map((c) => c.id)));
  let activeGroup = GROUPS[0].id;
  let lastAdded = null;
  let results = [];
  let shown = 0;

  const save = () => {
    localStorage.setItem(STORE_FRIDGE, JSON.stringify(fridge));
    localStorage.setItem(STORE_CATS, JSON.stringify([...cats]));
  };
  const info = (name) => byName.get(name) || { name, group: "etc", shape: "box", color: "#E8E2D6" };
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- 냉장고 ----------
  function renderFridge() {
    const shelves = [...GROUPS];
    if (fridge.some((n) => !byName.has(n))) shelves.push({ id: "etc", name: "직접 넣은 재료" });

    $("shelves").innerHTML = shelves.map((g) => {
      const items = fridge.filter((n) => info(n).group === g.id);
      const body = items.length
        ? items.map((n) => {
            const it = info(n);
            const kc = it.kcal ? `100g당 약 ${it.kcal}kcal, ` : "";
            return `<button type="button" class="item${n === lastAdded ? " pop" : ""}" data-name="${esc(n)}" aria-label="${esc(n)} 빼기" title="${esc(n)}: ${kc}눌러서 빼기">${shapeSVG(it.shape, it.color)}<span>${esc(n)}</span></button>`;
          }).join("")
        : `<span class="shelf-empty">비어 있음</span>`;
      return `<div class="shelf"><div class="shelf-name">${g.name}</div><div class="shelf-items">${body}</div></div>`;
    }).join("");

    $("count").textContent = `${fridge.length}가지`;
    $("emptyNote").hidden = fridge.length > 0;
    $("clearBtn").hidden = fridge.length === 0;
    lastAdded = null;
  }

  // ---------- 재료 고르기 ----------
  function renderTabs() {
    $("groupTabs").innerHTML = GROUPS.map((g) =>
      `<button type="button" role="tab" data-group="${g.id}" aria-selected="${g.id === activeGroup}">${g.name}</button>`
    ).join("");
  }
  function renderTiles() {
    $("tiles").innerHTML = INGREDIENTS.filter((i) => i.group === activeGroup).map((i) => {
      const on = fridge.includes(i.name);
      return `<button type="button" class="tile" data-name="${i.name}" aria-pressed="${on}" aria-label="${i.name}, 100g당 ${i.kcal}kcal">${shapeSVG(i.shape, i.color, 44)}${i.name}<small>${i.kcal}kcal</small></button>`;
    }).join("");
  }

  function toggle(name) {
    if (fridge.includes(name)) fridge = fridge.filter((n) => n !== name);
    else { fridge.push(name); lastAdded = name; }
    save(); renderFridge(); renderTiles(); renderWeek();
  }

  // ---------- 요일별 추천 ----------
  const dayOffset = {}; // "다른 메뉴" 누른 횟수
  const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return h >>> 0; };

  function weekStart(d = new Date()) {
    const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); // 이번 주 월요일
    return m;
  }

  function renderWeek() {
    const have = new Set(fridge);
    const monday = weekStart();
    const seed = monday.toISOString().slice(0, 10);
    const today = new Date().getDay();
    const used = new Set();

    $("weekList").innerHTML = DAY_PLAN.map((p, idx) => {
      const date = new Date(monday); date.setDate(monday.getDate() + idx);
      const cand = DISHES
        .filter((d) => p.cats.includes(d.cat) && (!p.maxKcal || d.kcal <= p.maxKcal) && !used.has(d.name))
        .map((d) => ({ d, ratio: d.main.filter((n) => have.has(n)).length / d.main.length, r: hash(seed + p.day + d.name) }))
        .sort((a, b) => b.ratio - a.ratio || a.r - b.r);
      const pick = cand[(dayOffset[p.day] || 0) % cand.length].d;
      used.add(pick.name);

      const hit = pick.main.filter((n) => have.has(n)).length;
      const plate = pick.main.map((n) => {
        const it = info(n);
        return `<span class="${have.has(n) ? "" : "faded"}" title="${n}${have.has(n) ? "" : " (없음)"}">${shapeSVG(it.shape, it.color, 26)}</span>`;
      }).join("");
      const isToday = p.day === today;
      return `<li class="day${isToday ? " today" : ""}">
        <div class="day-top"><span class="day-name">${p.name}</span><span class="day-date">${date.getMonth() + 1}/${date.getDate()}</span>${isToday ? `<span class="today-tag">오늘</span>` : ""}</div>
        <p class="day-theme">${p.theme}</p>
        <div class="mini-plate" aria-hidden="true">${plate}</div>
        <h3>${pick.name}</h3>
        <p class="day-meta">약 ${pick.kcal}kcal<br />재료 ${hit}/${pick.main.length} 있음</p>
        <div class="day-actions">
          <a href="${links(pick.name)[0][1]}" target="_blank" rel="noopener noreferrer">레시피 보기</a>
          <button type="button" data-day="${p.day}" aria-label="${p.name}요일 다른 메뉴로 바꾸기">다른 메뉴</button>
        </div>
      </li>`;
    }).join("");
  }

  function add(raw) {
    const name = raw.trim().replace(/\s+/g, " ");
    const msg = $("formMsg");
    msg.className = "form-msg";
    if (!name) { msg.textContent = "재료 이름을 입력해 주세요."; return; }
    if (name.length > 12) { msg.textContent = "재료 이름은 12자까지 쓸 수 있어요."; return; }
    if (fridge.includes(name)) { msg.textContent = `${name}은(는) 이미 냉장고에 있어요.`; return; }
    fridge.push(name); lastAdded = name;
    const known = byName.get(name);
    if (known) { activeGroup = known.group; renderTabs(); }
    msg.className = "form-msg ok";
    msg.textContent = known
      ? `${name}을(를) 넣었어요. 100g당 약 ${known.kcal}kcal예요.`
      : `${name}을(를) 넣었어요. 목록에 없는 재료라 반찬통 모양으로 보이고 칼로리 정보는 없어요.`;
    save(); renderFridge(); renderTiles(); renderWeek();
  }

  // ---------- 구분 ----------
  function renderCats() {
    $("cats").innerHTML = CATEGORIES.map((c) =>
      `<button type="button" class="cat" data-cat="${c.id}" aria-pressed="${cats.has(c.id)}">${c.name}</button>`
    ).join("");
  }

  // ---------- 검색 ----------
  function search() {
    const msg = $("searchMsg");
    msg.textContent = "";
    if (!fridge.length) { msg.textContent = "냉장고에 재료를 하나 이상 넣어 주세요."; return; }
    if (!cats.size) { msg.textContent = "음식 구분을 하나 이상 골라 주세요."; return; }

    const have = new Set(fridge);
    results = DISHES.filter((d) => cats.has(d.cat))
      .map((d) => {
        const hit = d.main.filter((n) => have.has(n));
        return { ...d, hit, miss: d.main.filter((n) => !have.has(n)), ratio: hit.length / d.main.length };
      })
      .filter((d) => d.hit.length > 0)
      .sort((a, b) => b.ratio - a.ratio || a.miss.length - b.miss.length || b.hit.length - a.hit.length);

    shown = 0;
    const section = $("results");
    section.hidden = false;
    $("dishList").innerHTML = "";
    const catNames = CATEGORIES.filter((c) => cats.has(c.id)).map((c) => c.name).join(", ");
    const ready = results.filter((r) => r.miss.length === 0).length;

    if (!results.length) {
      $("resultsSub").textContent = catNames;
      $("dishList").innerHTML = `<li class="no-result">넣은 재료로 만들 수 있는 ${catNames} 메뉴를 찾지 못했어요. 구분을 더 고르거나 재료를 더 넣어 보세요.</li>`;
      $("moreBtn").hidden = true;
    } else {
      $("resultsSub").textContent = `${catNames}에서 ${results.length}개, 지금 바로 만들 수 있는 메뉴 ${ready}개`;
      showMore();
    }
    section.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  function links(name) {
    const q = encodeURIComponent(name);
    const qr = encodeURIComponent(`${name} 레시피`);
    return [
      ["만개의레시피에서 보기", `https://www.10000recipe.com/recipe/list.html?q=${q}`],
      ["유튜브 영상 레시피", `https://www.youtube.com/results?search_query=${qr}`],
      ["네이버 레시피 검색", `https://search.naver.com/search.naver?query=${qr}`],
    ];
  }

  function dishHTML(d, i) {
    const catName = CATEGORIES.find((c) => c.id === d.cat).name;
    const plate = d.hit.slice(0, 6).map((n) => { const it = info(n); return shapeSVG(it.shape, it.color, 34); }).join("");
    const verdict = d.miss.length === 0
      ? `<p class="verdict ready">지금 있는 재료로 만들 수 있어요</p>`
      : `<p class="verdict">${d.miss.length}가지만 더 있으면 돼요</p>`;
    const chips = d.hit.map((n) => `<li class="have">${n}</li>`).join("") +
      d.miss.map((n) => `<li class="miss">${n} 없음</li>`).join("");
    const pct = Math.round(d.ratio * 100);
    return `<li class="dish reveal" style="animation-delay:${(i % PAGE) * 45}ms">
      <div class="plate" aria-hidden="true">${plate}</div>
      <div class="dish-main">
        <h3>${d.name} <span class="kcal">약 ${d.kcal}kcal</span></h3>
        <span class="dish-cat">${catName}, 1인분 기준</span>
        ${verdict}
        <ul class="need" aria-label="필요한 재료">${chips}</ul>
      </div>
      <div class="dish-side">
        <div class="meter" role="img" aria-label="재료 ${pct}% 준비됨"><i style="width:${pct}%"></i></div>
        <div class="meter-label">재료 ${d.hit.length}/${d.main.length} 준비</div>
        <div class="links">${links(d.name).map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`).join("")}</div>
      </div>
    </li>`;
  }

  function showMore() {
    const next = results.slice(shown, shown + PAGE);
    $("dishList").insertAdjacentHTML("beforeend", next.map((d, i) => dishHTML(d, shown + i)).join(""));
    shown += next.length;
    const left = results.length - shown;
    $("moreBtn").hidden = left <= 0;
    $("moreBtn").textContent = `메뉴 ${Math.min(left, PAGE)}개 더 보기`;
  }

  // ---------- 이벤트 ----------
  $("shelves").addEventListener("click", (e) => {
    const b = e.target.closest(".item"); if (b) toggle(b.dataset.name);
  });
  $("tiles").addEventListener("click", (e) => {
    const b = e.target.closest(".tile"); if (b) toggle(b.dataset.name);
  });
  $("groupTabs").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    activeGroup = b.dataset.group; renderTabs(); renderTiles();
  });
  $("addForm").addEventListener("submit", (e) => {
    e.preventDefault(); add($("addInput").value); $("addInput").value = "";
  });
  $("clearBtn").addEventListener("click", () => {
    fridge = []; save(); renderFridge(); renderTiles(); renderWeek();
  });
  $("weekList").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-day]"); if (!b) return;
    const day = b.dataset.day;
    dayOffset[day] = (dayOffset[day] || 0) + 1;
    renderWeek();
    $("weekList").querySelector(`button[data-day="${day}"]`).focus();
  });
  $("cats").addEventListener("click", (e) => {
    const b = e.target.closest(".cat"); if (!b) return;
    const id = b.dataset.cat;
    cats.has(id) ? cats.delete(id) : cats.add(id);
    save(); renderCats();
  });
  $("searchBtn").addEventListener("click", search);
  $("moreBtn").addEventListener("click", showMore);

  $("ingredientList").innerHTML = INGREDIENTS.map((i) => `<option value="${i.name}"></option>`).join("");
  renderFridge(); renderTabs(); renderTiles(); renderCats(); renderWeek();
  // 휴대폰에서 가로로 넘기는 요일표는 오늘부터 보이게
  const wl = $("weekList"), todayEl = wl.querySelector(".today");
  if (todayEl && wl.scrollWidth > wl.clientWidth) wl.scrollLeft = todayEl.offsetLeft - wl.offsetLeft;
})();
