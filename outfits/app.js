(() => {
  const config = window.OUTFITS;
  const $ = (id) => document.getElementById(id);
  const categories = config.categories.map((c) => ({ ...c, items: c.items.filter((i) => i.ready !== false) }));
  const byId = Object.fromEntries(categories.map((c) => [c.id, c]));
  const itemOf = (category, id) => byId[category].items.find((i) => i.id === id);

  const outfit = {};
  let tucked = false;
  const locked = new Set();
  const views = {};
  document.documentElement.style.setProperty("--stage-height", config.stageHeight);

  /* ---------- saved data ---------- */

  function load(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { toast("This browser won't let the page save"); return false; }
  }
  const FAVORITES = "outfits.favorites";
  const HISTORY = "outfits.history";
  let favorites = load(FAVORITES); // [outfit]
  let history = load(HISTORY);     // [{ date, outfit }], newest first

  // Two outfits are the same when their items are, tucked in or not.
  const same = (a, b) => categories.every((c) => a[c.id] === b[c.id]);
  const current = (category, id) => config.renamed[category]?.[id] ?? id;
  const copy = (o) => Object.fromEntries(categories.map((c) => [c.id, current(c.id, o[c.id])]));
  const keep = (o) => ({ ...copy(o), tucked: !!o.tucked });
  const complete = (o) => o && categories.every((c) => itemOf(c.id, o[c.id]));

  favorites = favorites.filter(Boolean).map(keep);
  history = history.filter((h) => h?.outfit).map((h) => ({ ...h, outfit: keep(h.outfit) }));

  /* ---------- images ---------- */

  const srcOf = (category, id, type = "webp") => `${category.folder}/${itemOf(category.id, id).file ?? category.prefix + id}.${type}`;

  function piece(category) {
    const el = document.createElement("span");
    el.className = "piece";
    el.dataset.category = category.id;
    for (const key of ["width", "left", "top"]) el.style.setProperty(`--${key}`, category.position[key]);
    el.style.setProperty("--untucked", category.layer.untucked);
    el.style.setProperty("--tucked", category.layer.tucked);
    // Swipes and transitions move this wrapper, so a pair of shoes stays together.
    const mover = document.createElement("span");
    mover.className = "mover";
    if (category.tuckedBottom) {
      const height = category.position.width * category.image[1] / category.image[0];
      mover.style.setProperty("--tucked-cut", `${(1 - category.tuckedBottom / height) * 100}%`);
    }
    const addImage = () => {
      const img = document.createElement("img");
      [img.width, img.height] = category.image;
      img.draggable = false;
      img.alt = "";
      mover.append(img);
      return img;
    };
    if (category.behind) {
      const img = addImage();
      img.className = "behind";
      for (const key of ["left", "top"]) img.style.setProperty(`--${key}`, category.behind[key]);
    }
    addImage();
    el.append(mover);
    if (category.swipeBottom) {
      const area = document.createElement("span");
      area.className = "swipe-area";
      area.style.setProperty("--height", category.swipeBottom - category.position.top);
      el.append(area);
    }
    return el;
  }

  // Loads the WebP, or the PNG if there isn't one, then shows it once decoded.
  async function show(el, category, id) {
    el.dataset.want = id;
    for (const type of ["webp", "png"]) {
      const next = new Image();
      next.src = srcOf(category, id, type);
      try { await next.decode(); } catch { continue; }
      if (el.dataset.want !== id) return false;
      for (const img of el.querySelectorAll("img")) img.src = next.src;
      el.classList.remove("missing");
      return true;
    }
    if (el.dataset.want === id) el.classList.add("missing");
    return false;
  }

  /* ---------- changing the outfit ---------- */

  // Some shoes only go with their own belt.
  const goesWith = (shoes, belt) => !config.onlyMatchingBelt.includes(shoes) || config.beltForShoes[shoes] === belt;
  const random = (list) => list[Math.floor(Math.random() * list.length)].id;

  // The belt follows the shoes unless it is locked.
  function matchBelt() {
    const belt = config.beltForShoes[outfit.shoes];
    if (!locked.has("belt") && itemOf("belt", belt)) outfit.belt = belt;
  }

  function step(category, direction) {
    const { items } = category;
    if (items.length < 2) return;
    let at = items.findIndex((i) => i.id === outfit[category.id]);
    const move = () => { at = (at + direction + items.length) % items.length; return items[at]; };
    let item = move();
    if (category.id === "belt" && config.onlyMatchingBelt.includes(outfit.shoes)) {
      const belt = itemOf("belt", outfit.belt).name.toLowerCase();
      return toast(`These shoes only go with the ${belt} belt`);
    }
    if (category.id === "shoes" && locked.has("belt")) {
      while (!goesWith(item.id, outfit.belt)) {
        toast(`Skipped ${item.name.toLowerCase()}: unlock the belt to wear them`);
        item = move();
      }
    }
    outfit[category.id] = item.id;
    if (category.id === "shoes") matchBelt();
    render(direction);
  }

  function shuffle() {
    const before = copy(outfit);
    const free = categories.filter((c) => !locked.has(c.id));
    if (!free.length) return toast("Everything is locked");
    // Try again if the draw changed nothing. A few outfits can't change: black
    // shoes locked with only the belt free, for example.
    for (let tries = 0; tries < 50 && same(outfit, before); tries++) {
      for (const c of free) {
        if (c.id === "belt") continue;
        const allowed = c.id === "shoes" && locked.has("belt") ? c.items.filter((i) => goesWith(i.id, outfit.belt)) : c.items;
        outfit[c.id] = random(allowed);
      }
      // The belt is random only when the shoes are locked or go with any belt.
      if (!locked.has("belt")) {
        outfit.belt = random(byId.belt.items.filter((i) => goesWith(outfit.shoes, i.id)));
        if (!locked.has("shoes")) matchBelt();
      }
    }
    if (same(outfit, before)) return toast("Nothing else goes with the locked items");
    render(1);
  }

  function wear(saved) {
    Object.assign(outfit, copy(saved));
    tucked = saved.tucked;
    render(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    for (const c of categories) {
      const id = current(c.id, params.get(c.id));
      outfit[c.id] = itemOf(c.id, id) ? id : c.items[0].id;
    }
    tucked = params.get("tuck") === "in";
    if (!itemOf("belt", params.get("belt")) || !goesWith(outfit.shoes, outfit.belt)) matchBelt();
  }

  /* ---------- drawing ---------- */

  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  function render(direction = 0) {
    for (const c of categories) {
      const view = views[c.id];
      const id = outfit[c.id];
      if (view.shown === id) continue;
      view.shown = id;
      const item = itemOf(c.id, id);
      view.name.textContent = item.name;
      if (item.pending) view.name.append(" ", Object.assign(document.createElement("span"), { className: "tag", textContent: "Pending" }));
      view.count.textContent = `${c.items.indexOf(item) + 1} of ${c.items.length}`;
      view.piece.querySelector("img:last-child").alt = `${item.name} ${c.label.toLowerCase()}`;
      show(view.piece, c, id).then((ok) => {
        if (!ok || !direction || calm.matches) return;
        view.piece.firstChild.animate(
          [{ transform: `translateX(${direction * 18}%)`, opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: 180, easing: "ease-out" }
        );
      });
    }
    $("stage").classList.toggle("tucked", tucked);
    $("tuck").setAttribute("aria-pressed", tucked);
    const params = new URLSearchParams(copy(outfit));
    if (tucked) params.set("tuck", "in");
    window.history.replaceState(null, "", `?${params}${location.hash}`);
    renderSaved();
  }

  const today = () => {
    const d = new Date();
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  };
  const pretty = (date) => {
    if (date === today()) return "Today";
    const d = new Date(`${date}T12:00`);
    const year = d.getFullYear() === new Date().getFullYear() ? undefined : "numeric";
    return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year });
  };

  function row(saved, date, onRemove) {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "wear";
    const mini = document.createElement("span");
    mini.className = "mini";
    const inner = document.createElement("span");
    inner.classList.toggle("tucked", saved.tucked);
    for (const c of categories) {
      const el = piece(c);
      show(el, c, saved[c.id]);
      inner.append(el);
    }
    mini.append(inner);
    const text = document.createElement("span");
    if (date) text.append(Object.assign(document.createElement("b"), { textContent: pretty(date) }));
    const names = categories.map((c) => {
      const item = itemOf(c.id, saved[c.id]);
      return [item.name, c.id !== "shoes" && c.label.toLowerCase(), item.pending && "(pending)"].filter(Boolean).join(" ");
    });
    text.append(Object.assign(document.createElement("span"), { className: "names", textContent: names.join(", ") }));
    button.append(mini, text);
    button.onclick = () => wear(saved);
    const remove = Object.assign(document.createElement("button"), { type: "button", className: "remove", textContent: "Remove", onclick: onRemove });
    li.append(button, remove);
    return li;
  }

  // The lists are rebuilt only when saved data changes, not on every swipe.
  let drawn = {};
  function fill(id, source, rows, empty) {
    if (drawn[id] === source) return;
    drawn[id] = source;
    const list = rows();
    if (!list.length) list.push(Object.assign(document.createElement("li"), { className: "empty", textContent: empty }));
    $(id).replaceChildren(...list);
  }

  const favoriteNow = () => favorites.find((f) => same(f, outfit));
  const wornToday = () => history.find((h) => h.date === today() && same(h.outfit, outfit));

  function renderSaved() {
    $("favorite").setAttribute("aria-pressed", !!favoriteNow());
    $("wore").setAttribute("aria-pressed", !!wornToday());
    const last = history.find((h) => same(h.outfit, outfit));
    $("last-worn").textContent = last ? `Last worn: ${pretty(last.date)}` : "Not worn yet";
    fill("favorites", favorites, () => favorites.filter(complete).map((f) => row(f, null, () => setFavorites(favorites.filter((x) => x !== f), "Favorite removed"))),
      "Tap Favorite to keep an outfit here.");
    fill("history", history, () => history.filter((h) => complete(h.outfit)).map((h) => row(h.outfit, h.date, () => setHistory(history.filter((x) => x !== h), "Removed from history"))),
      "Tap Wore today to log an outfit.");
  }

  function setFavorites(next, message) {
    const before = favorites;
    if (!save(FAVORITES, next)) return;
    favorites = next;
    renderSaved();
    toast(message, () => setFavorites(before, "Undone"));
  }
  function setHistory(next, message) {
    const before = history;
    if (!save(HISTORY, next)) return;
    history = next;
    renderSaved();
    toast(message, () => setHistory(before, "Undone"));
  }

  let toastTimer;
  function toast(message, undo) {
    const el = $("toast");
    el.replaceChildren(message);
    if (undo && message !== "Undone") {
      el.append(Object.assign(document.createElement("button"), { type: "button", textContent: "Undo", onclick: undo }));
    }
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 5000);
  }

  /* ---------- controls ---------- */

  function swipe(el, category) {
    const mover = el.firstChild;
    let start = null;
    const settle = (x) => {
      mover.style.transform = "";
      if (x && !calm.matches) mover.animate([{ transform: `translateX(${x}px)` }, { transform: "none" }], 150);
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.button || category.items.length < 2) return;
      start = e.clientX;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      if (start !== null) mover.style.transform = `translateX(${e.clientX - start}px)`;
    });
    el.addEventListener("pointerup", (e) => {
      if (start === null) return;
      const moved = e.clientX - start;
      start = null;
      if (Math.abs(moved) < 30) return settle(moved);
      settle(0);
      step(category, moved < 0 ? 1 : -1);
    });
    el.addEventListener("pointercancel", () => { start = null; settle(0); });
  }

  const icons = {
    previous: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    lock: '<svg class="open" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.7-1.5"/></svg>' +
      '<svg class="shut" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
  };

  for (const c of categories) {
    const el = piece(c);
    if (c.items.length < 2) el.classList.add("single");
    swipe(el, c);
    $("stage").append(el);

    const box = document.createElement("div");
    box.className = "control";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", c.label);
    const what = c.label.toLowerCase();
    box.innerHTML = `
      <div class="label"><span>${c.label}</span><span class="count"></span></div>
      <div class="name" aria-live="polite"></div>
      <div class="buttons">
        <button type="button" class="previous" aria-label="Previous ${what}">${icons.previous}</button>
        <button type="button" class="next" aria-label="Next ${what}">${icons.next}</button>
        <button type="button" class="lock" aria-label="Lock ${what}" aria-pressed="false">${icons.lock}</button>
      </div>`;
    const find = (name) => box.querySelector(`.${name}`);
    find("previous").onclick = () => step(c, -1);
    find("next").onclick = () => step(c, 1);
    find("previous").disabled = find("next").disabled = c.items.length < 2;
    find("lock").onclick = (e) => {
      if (!locked.delete(c.id)) locked.add(c.id);
      e.currentTarget.setAttribute("aria-pressed", locked.has(c.id));
    };
    $("controls").append(box);
    views[c.id] = { piece: el, name: find("name"), count: find("count") };
  }

  $("shuffle").onclick = shuffle;
  $("tuck").onclick = () => { tucked = !tucked; render(); };
  $("favorite").onclick = () => {
    const saved = favoriteNow();
    if (saved) setFavorites(favorites.filter((f) => f !== saved), "Favorite removed");
    else setFavorites([keep({ ...outfit, tucked }), ...favorites], "Added to favorites");
  };
  $("wore").onclick = () => {
    const pending = categories.map((c) => ({ c, item: itemOf(c.id, outfit[c.id]) })).find(({ item }) => item.pending);
    if (pending) return toast(`You haven't bought the ${pending.item.name.toLowerCase()} ${pending.c.label.toLowerCase()} yet`);
    const worn = wornToday();
    if (worn) setHistory(history.filter((h) => h !== worn), "Removed from history");
    else setHistory([{ date: today(), outfit: keep({ ...outfit, tucked }) }, ...history], "Logged for today");
  };

  function fullScreen(on) {
    $("backdrop").classList.toggle("full", on);
    $("expand").setAttribute("aria-expanded", on);
    $("expand").setAttribute("aria-label", on ? "Close full screen" : "Full screen");
  }
  const isFull = () => $("backdrop").classList.contains("full");
  $("expand").onclick = () => fullScreen(!isFull());
  $("backdrop").addEventListener("click", (e) => {
    if (isFull() && (e.target === $("backdrop") || e.target === $("stage"))) fullScreen(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fullScreen(false); });

  readUrl();
  render();

  // Fetch the rest in the background so later swipes are instant.
  window.addEventListener("load", () => {
    for (const c of categories) for (const i of c.items) new Image().src = srcOf(c, i.id);
  });
})();
