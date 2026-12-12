// Game flow: title, fill, then shake and reveal until every present has a name.
// Two modes: "shuffle" (Shuffle) and "minds" (Changing mind).

(() => {
  const $ = (id) => document.getElementById(id);
  const KEY = "ssl";
  const MAX = 30;
  const source = JSON.stringify(PLAYERS);
  const main = $("main"), minor = $("minor");
  let state, busy = false, shown = [];

  // ---- language and container: kept apart from the game, so changing them never redraws ----
  const PREFS = "ssl-prefs";
  const prefs = { lang: navigator.language.startsWith("ru") ? "ru" : "en", container: "jar" };
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS)) || {};
    if (STRINGS[saved.lang]) prefs.lang = saved.lang;
    if (CONTAINERS[saved.container]) prefs.container = saved.container;
  } catch { /* defaults are fine */ }
  function savePrefs() {
    try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch { /* storage blocked */ }
  }
  function t(key, ...args) {
    const text = STRINGS[prefs.lang][key];
    return typeof text === "function" ? text(...args) : text;
  }
  function translatePage() {
    document.documentElement.lang = prefs.lang;
    document.title = t("title");
    document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
    $("rail").setAttribute("aria-label", t("results"));
  }

  // ---- saved game, so a refresh in the middle of the party loses nothing ----
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked: the game still runs */ }
  }
  function restore() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      // Editing players.js replaces whatever was saved.
      // Games saved before there were two modes are all Shuffle.
      return s && s.source === source ? { mode: "shuffle", ...s } : null;
    } catch { return null; }
  }
  function newGame(names, mode) {
    state = mode === "minds"
      ? { source, mode, names, log: [], turn: null }
      : { source, mode, names, draw: makeDraw(names.length), revealed: 0 };
    save();
    show();
  }

  // ---- where the game stands, the same for both modes ----
  const minds = () => state.mode === "minds";
  const moves = () => (minds() ? state.log : state.draw.slice(0, state.revealed));
  const standing = () => tally(state.names.length, moves());
  const finished = () => !standing().waiting.length;
  const displaced = () => (minds() ? displacedBy(state.log) : null);
  // Shuffle: the last shake settles the last two people, so both results show together.
  const lastTwo = () => !minds() && standing().waiting.length === 2;
  const nameOf = (person) => state.names[person];

  function setBusy(on) {
    busy = on;
    for (const b of [main, minor, $("language")]) b.setAttribute("aria-disabled", on);
  }
  function phase(name) {
    document.body.dataset.phase = name;
    const next = displaced() !== null ? t("shakeFor", nameOf(displaced()))
      : minds() ? t("drawName")
      : lastTwo() ? t("shakeLastTwo") : t("shakeAgain");
    main.textContent = {
      title: t("fill"),
      ready: moves().length ? next : t("shake"),
      choice: t("shakeNew"),
      reveal: finished() ? t("finish") : next,
    }[name] || "";
    minor.textContent = t(name === "title" ? "editNames" : "startOver");
    $("choice").hidden = name !== "choice";
    $("moves-open").hidden = !minds() || !moves().length;
  }

  // ---- results along the top; earlier owners stay on the ticket, crossed out ----
  function railTicket(present) {
    let li = $("rail").querySelector(`[data-present="${present}"]`);
    if (!li) {
      li = document.createElement("li");
      li.dataset.present = present;
      $("rail").append(li);
    }
    const number = document.createElement("b");
    number.textContent = present + 1;
    const people = standing().chains.get(present).map((person, i, chain) => {
      const el = document.createElement(i < chain.length - 1 ? "s" : "span");
      el.textContent = nameOf(person);
      return el;
    });
    li.replaceChildren(number, ...people);
    return li;
  }

  // Draw the screen for the current state, with no animation.
  function show() {
    const { chains, waiting, unopened } = standing();
    const opened = [...chains.keys()];
    $("tickets").innerHTML = "";
    $("rail").innerHTML = "";
    $("live").textContent = "";
    $("modes").elements.mode.value = state.mode;
    opened.forEach(railTicket);
    Scene.stockShelves(state.names.length, opened);
    Scene.rest();
    Scene.setClock(opened.length / state.names.length);
    if (!opened.length) {
      Scene.load([], [], 2, false);
      Scene.setCorks(false);
      return phase("title");
    }
    const choosing = minds() && state.turn && displaced() === null;
    // Whoever is in the middle of their turn already has their name out of the bottle.
    const out = choosing ? state.turn.person : displaced();
    Scene.load(unopened, waiting.filter((p) => p !== out), state.names.length, false);
    Scene.setCorks(true);
    if (choosing) return showChoice();
    phase(waiting.length ? "ready" : "done");
    if (!waiting.length) Scene.cheer();
  }

  // ---- tickets ----
  // Largest size that fits; long names may wrap at a space.
  function fitName(ticket) {
    const name = ticket.querySelector("span");
    const room = ticket.clientHeight * 0.9 - ticket.querySelector("small").offsetHeight;
    let size = Math.min(ticket.clientHeight * 0.55, 190);
    do name.style.fontSize = size + "px";
    while ((name.scrollWidth > name.clientWidth || name.offsetHeight > room) && (size *= 0.94) > 14);
  }
  addEventListener("resize", () => [...$("tickets").children].forEach(fitName));

  function makeTickets(list) {
    shown = list;
    const tickets = list.map(({ person, present, from }) => {
      const ticket = $("ticket").content.firstElementChild.cloneNode(true);
      ticket.querySelector("span").textContent = nameOf(person);
      ticket.querySelector("small").textContent = from === null ? t("opens") : t("takesFrom", nameOf(from));
      ticket.querySelector(".ticket-number").textContent = present + 1;
      return ticket;
    });
    $("tickets").replaceChildren(...tickets);
    tickets.forEach(fitName);
    $("live").textContent = list.map(({ person, present, from }) => (from === null
      ? t("saidOpens", nameOf(person), present + 1)
      : t("saidTakes", nameOf(person), present + 1, nameOf(from)))).join(" ");
    return tickets;
  }
  async function showTickets(list) {
    // The font files load per alphabet, so make sure these names' are ready before measuring.
    await document.fonts.load("900 40px Sofia", list.map((m) => nameOf(m.person)).join("")).catch(() => {});
    const tickets = makeTickets(list);
    if (!Scene.calm) await Promise.all(tickets.map((ticket) => ticket.animate(
      [{ transform: "scale(.12) rotate(-14deg)" }, { transform: "scale(1.06) rotate(1deg)", offset: 0.7 }, { transform: "none" }],
      { duration: 480, easing: "cubic-bezier(.2,.8,.3,1)" }).finished));
  }

  async function clipToRail() {
    const tickets = [...$("tickets").children];
    const slots = moves().slice(-tickets.length).map((move) => railTicket(move.present));
    slots.forEach((li) => li.classList.add("pending"));
    if (!Scene.calm) await Promise.all(tickets.map((ticket, i) => {
      const a = ticket.getBoundingClientRect(), b = slots[i].getBoundingClientRect();
      const dx = b.x + b.width / 2 - a.x - a.width / 2, dy = b.y + b.height / 2 - a.y - a.height / 2;
      return ticket.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(${b.width / a.width})` }],
        { duration: 420, easing: "ease-in", fill: "forwards" }).finished;
    }));
    $("tickets").innerHTML = "";
    slots.forEach((li) => li.classList.remove("pending"));
  }

  // ---- steps ----
  function record(move) {
    if (minds()) {
      state.log.push(move);
      state.turn = null;
    } else state.revealed++;
    save();
  }
  async function fill() {
    phase("ready");
    const { waiting, unopened } = standing();
    await Scene.fill(unopened, waiting, state.names.length);
  }
  async function reveal(...list) {
    for (const move of list) {
      record(move);
      if (move.from === null) Scene.takeGift(move.present);
    }
    Scene.setClock(standing().chains.size / state.names.length);
    await showTickets(list);
    phase("reveal");
  }
  // Both bottles at once: every round of Shuffle, and the first round of Changing mind.
  async function shakeBoth() {
    const picks = minds() ? [takeTurn()] : state.draw.slice(state.revealed, state.revealed + (lastTwo() ? 2 : 1));
    await Scene.shake();
    await Scene.pop(...picks);
    await reveal(...picks.map(({ person, present }) => ({ person, present, from: null })));
  }
  // The turn is saved as soon as it is made, so a refresh can't change the luck.
  function takeTurn() {
    const owed = displaced();
    if (!state.turn || (owed !== null && state.turn.person !== owed)) state.turn = makeTurn(state.names.length, state.log);
    save();
    return state.turn;
  }
  async function drawName() {
    const { person } = takeTurn();
    await Scene.shake([Scene.names]);
    await Scene.pop({ person });
    showChoice();
  }
  async function shakeForPresent() {
    const { person, present } = takeTurn();
    $("choice").hidden = true;
    await Scene.shake([Scene.numbers]);
    await Scene.pop({ present });
    await reveal({ person, present, from: null });
  }

  main.addEventListener("click", async () => {
    if (busy) return;
    setBusy(true);
    const now = document.body.dataset.phase;
    if (now === "title") await fill();
    else if (now === "choice") await shakeForPresent();
    else {
      if (now === "reveal") await clipToRail();
      if (finished()) { phase("done"); await Scene.cheer(); }
      else if (displaced() !== null) await shakeForPresent();
      else if (minds() && moves().length) await drawName();
      else await shakeBoth();
    }
    setBusy(false);
  });

  // ---- Changing mind: take a present, or shake for a new one ----
  function showChoice() {
    const { person } = state.turn, { chains } = standing();
    $("choice-name").textContent = nameOf(person);
    $("choice-list").replaceChildren(...[...chains].sort((a, b) => a[0] - b[0]).map(([present, chain]) => {
      const left = swapsLeft(chain);
      const li = document.createElement("li"), button = document.createElement("button");
      const number = document.createElement("b"), owner = document.createElement("span"), swaps = document.createElement("small");
      number.textContent = present + 1;
      owner.textContent = nameOf(chain.at(-1));
      swaps.textContent = t("swapsLeft")[left];
      button.type = "button";
      button.classList.toggle("locked", !left);
      button.setAttribute("aria-label", t("takeLabel", present + 1, owner.textContent, swaps.textContent));
      button.append(number, owner, swaps);
      button.onclick = () => take(present);
      li.append(button);
      return li;
    }));
    $("live").textContent = t("yourTurn", nameOf(person));
    phase("choice");
  }
  async function take(present) {
    if (busy) return;
    const { person } = state.turn, chain = standing().chains.get(present), from = chain.at(-1);
    if (!swapsLeft(chain)) {
      $("warning-h").textContent = t("lockedTitle", present + 1, nameOf(from));
      $("warning-text").textContent = t("lockedText", nameOf(from));
      return $("warning").showModal();
    }
    setBusy(true);
    $("choice").hidden = true;
    main.focus();
    await reveal({ person, present, from });
    setBusy(false);
  }

  $("moves-open").onclick = () => {
    $("moves-list").replaceChildren(...state.log.map(({ person, present, from }) => {
      const li = document.createElement("li");
      li.textContent = from === null
        ? t("movedOpen", nameOf(person), present + 1)
        : t("movedTake", nameOf(person), present + 1, nameOf(from));
      return li;
    }));
    $("moves").showModal();
  };
  // ---- language and container pickers ----
  $("language").onclick = () => {
    if (busy) return;
    prefs.lang = prefs.lang === "ru" ? "en" : "ru";
    savePrefs();
    translatePage();
    if ($("tickets").children.length) makeTickets(shown);
    if (document.body.dataset.phase === "choice") showChoice();
    else phase(document.body.dataset.phase);
  };
  for (const [name, c] of Object.entries(CONTAINERS)) {
    const label = document.createElement("label");
    label.innerHTML = `<input type="radio" name="container" value="${name}"><span><svg viewBox="-112 -346 224 356" aria-hidden="true">${c.back}${c.front}${c.lid || ""}</svg><em data-t="${name}"></em></span>`;
    $("containers").firstElementChild.append(label);
  }
  $("containers").elements.container.value = prefs.container;
  $("containers").onchange = (e) => {
    prefs.container = e.target.value;
    savePrefs();
    Scene.setContainer(prefs.container);
  };
  $("modes").onchange = (e) => newGame(state.names, e.target.value);

  // ---- names ----
  const rows = $("rows");
  function renumber() {
    [...rows.children].forEach((li, i) => {
      li.querySelector("b").textContent = i + 1;
      li.querySelector("input").setAttribute("aria-label", t("rowLabel", i + 1));
      li.querySelector("button").setAttribute("aria-label", t("removeLabel", i + 1));
    });
    $("add").hidden = rows.children.length >= MAX;
  }
  function addRow(value = "") {
    const li = document.createElement("li");
    li.innerHTML = `<b></b><input maxlength="40" autocomplete="off"><button type="button">${t("remove")}</button>`;
    const input = li.querySelector("input");
    input.value = value;
    li.querySelector("button").onclick = () => { li.remove(); renumber(); };
    input.onkeydown = (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      if (!li.nextElementSibling && rows.children.length < MAX) addRow();
      li.nextElementSibling?.querySelector("input").focus();
    };
    input.onpaste = (e) => {
      const list = e.clipboardData.getData("text").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (list.length < 2) return;
      e.preventDefault();
      // A list pasted into the first box replaces everything; elsewhere it fills downwards.
      const start = [...rows.children].indexOf(li);
      while (rows.children.length > start) rows.lastChild.remove();
      list.forEach((n) => addRow(n.slice(0, 40)));
      $("error").textContent = rows.children.length > MAX ? t("tooMany", MAX) : "";
    };
    rows.append(li);
    renumber();
    return input;
  }
  function problemWith(names) {
    if (names.length < 2) return t("tooFew");
    if (names.length > MAX) return t("tooMany", MAX);
    const blank = names.indexOf("");
    if (blank >= 0) return t("blank", blank + 1);
    const seen = names.map((n) => n.toLocaleLowerCase());
    const repeated = names.find((n, i) => seen.indexOf(seen[i]) !== i);
    if (repeated) return t("twice", repeated);
    return "";
  }

  $("add").onclick = () => addRow().focus();
  $("setup").querySelector("form").onsubmit = (e) => {
    const names = [...rows.querySelectorAll("input")].map((i) => i.value.trim());
    const problem = problemWith(names);
    $("error").textContent = problem;
    if (problem) e.preventDefault();
    else newGame(names, state.mode);
  };
  minor.addEventListener("click", () => {
    if (busy) return;
    if (document.body.dataset.phase !== "title") return $("reset").showModal();
    rows.innerHTML = "";
    state.names.forEach((n) => addRow(n));
    $("error").textContent = "";
    $("setup").showModal();
  });
  $("reset-yes").onclick = () => { $("reset").close(); newGame(state.names, state.mode); };
  document.querySelectorAll("[data-close]").forEach((b) => { b.onclick = () => b.closest("dialog").close(); });

  // ---- start ----
  translatePage();
  Scene.setContainer(prefs.container);
  state = restore();
  if (state) show();
  else newGame(PLAYERS, "shuffle");
})();
