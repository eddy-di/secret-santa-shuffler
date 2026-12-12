// Draws and animates the bar: bottles (whichever container is picked), their contents, and Santa's arms.

const Scene = (() => {
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const svg = (markup, parent) => {
    const g = document.createElementNS(NS, "g");
    g.innerHTML = markup;
    parent.append(g);
    return g;
  };

  // ---- timing ----
  const ease = {
    inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2),
    out: (t) => 1 - (1 - t) ** 3,
    linear: (t) => t,
  };
  const tweens = new Set();
  function tween(ms, step, curve = ease.inOut) {
    return new Promise((done) => tweens.add({ ms: calm ? 1 : ms, step, curve, t: 0, done }));
  }
  const wait = (ms) => tween(ms, () => {});

  // ---- bottles ----
  // Local coordinates: origin at the centre of the base, y goes up as negative.
  const BODY = 70, TOP = -190, NECK = 27, MOUTH = -285;
  const GLOBE = { y: -97, r: 93 };
  let container = CONTAINERS.jar;

  function makeBottle(side, x) {
    const g = svg(`
      <g class="back"></g><g class="items"></g><g class="front"></g><g class="cork"></g>
      <g class="hand"><rect x="-43" y="-268" width="86" height="50" rx="25" fill="#f2b591"/>
        <path d="M-18 -262 V-240 M4 -262 V-240 M25 -260 V-240" stroke="#d98f6b" stroke-width="4" stroke-linecap="round"/></g>`, $("bottles"));
    const arm = svg(`<path class="upper" stroke="#f7f7f2" stroke-width="62"/><path class="fore" stroke="#f2b591" stroke-width="46"/><path class="cuff" stroke="#dfe9e4" stroke-width="64"/><path class="band" stroke="#0b2e33" stroke-width="64" stroke-linecap="butt"/>`, $("arms"));
    return {
      side, g, arm, items: [], itemLayer: g.querySelector(".items"), cork: g.querySelector(".cork"),
      home: { x, y: 656, r: 0 }, x, y: 656, r: 0, px: x, py: 656, vx: 0, vy: 0,
    };
  }
  const numbers = makeBottle(-1, 215);
  const names = makeBottle(1, 785);
  const both = [numbers, names];

  function setContainer(name) {
    container = CONTAINERS[name];
    for (const b of both) {
      const flip = container.mirror && b.side < 0 ? ' transform="scale(-1 1)"' : "";
      b.g.querySelector(".back").innerHTML = `<g${flip}>${container.back}</g>`;
      const front = b.g.querySelector(".front");
      front.innerHTML = `<g${flip}>${container.front}</g>`;
      b.cork.innerHTML = container.lid || "";
      if (container.clear) continue;
      // Nothing shows through, so a badge tells the two apart.
      const badge = svg(`<circle r="33" fill="#0b2e33"/>`, front);
      badge.setAttribute("transform", "translate(0 -86)");
      if (b === numbers) ball("№", 25, badge); else slip(23, badge);
    }
  }

  const radiusFor = (n) => Math.max(11, Math.min(24, Math.sqrt(12500 / (n * Math.PI))));

  function ball(label, r, parent) {
    return svg(`<circle r="${r}" fill="#f7f7f2"/><circle r="${r * 0.76}" fill="#f7c437"/><text y="${r * 0.4}" font-size="${r * 1.15}">${label}</text>`, parent);
  }
  function slip(r, parent) {
    return svg(`<rect x="${-r}" y="${-r * 0.5}" width="${2 * r}" height="${r}" rx="${r * 0.3}" fill="#f7f7f2"/><ellipse cx="${r * 0.86}" rx="${r * 0.24}" ry="${r * 0.5}" fill="#c9d8d3"/><rect x="${-r * 0.2}" y="${-r * 0.5}" width="${r * 0.34}" height="${r}" fill="#d9352b"/>`, parent);
  }

  // total sets the size, so items don't grow as the bottles empty out.
  function load(presentNumbers, personIds, total, falling) {
    const r = radiusFor(total);
    for (const [bottle, ids] of [[numbers, presentNumbers], [names, personIds]]) {
      bottle.itemLayer.innerHTML = "";
      bottle.items = ids.map((id, i) => {
        const x = falling ? (Math.random() - 0.5) * 8 : (Math.random() - 0.5) * 2 * (BODY - r);
        const y = falling ? -820 - i * 75 : -r - 10 - Math.random() * 140;
        const el = bottle === numbers ? ball(id + 1, r, bottle.itemLayer) : slip(r, bottle.itemLayer);
        return { id, r, x, y, ox: x, oy: y, a: Math.random() * 40 - 20, inside: !falling, el };
      });
    }
  }

  function simulate(b, dt) {
    const vx = (b.x - b.px) / dt, vy = (b.y - b.py) / dt;
    const cap = (v) => Math.max(-16000, Math.min(16000, v));
    const ax = cap(-(vx - b.vx) / dt), ay = 2600 + cap(-(vy - b.vy) / dt);
    Object.assign(b, { px: b.x, py: b.y, vx, vy });
    const rad = (b.r * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
    const gx = ax * c + ay * s, gy = -ax * s + ay * c;
    const h = dt / 4;
    for (let k = 0; k < 4; k++) {
      for (const p of b.items) {
        const dx = (p.x - p.ox) * 0.985, dy = (p.y - p.oy) * 0.985;
        p.ox = p.x; p.oy = p.y;
        p.x += dx + gx * h * h; p.y += dy + gy * h * h;
        // Limited tilt keeps the numbers readable.
        p.a = Math.max(-40, Math.min(40, p.a + dx * 1.5));
      }
      for (let i = 0; i < b.items.length; i++) for (let j = i + 1; j < b.items.length; j++) {
        const p = b.items[i], q = b.items[j];
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01, over = p.r + q.r - d;
        if (over <= 0) continue;
        const ux = (dx / d) * over * 0.5, uy = (dy / d) * over * 0.5;
        p.x -= ux; p.y -= uy; q.x += ux; q.y += uy;
      }
      for (const p of b.items) {
        if (!p.inside && p.y > TOP + p.r) p.inside = true;
        if (p.inside && container.round) {
          const dy = p.y - GLOBE.y, d = Math.hypot(p.x, dy), most = GLOBE.r - p.r;
          if (d > most) { p.x *= most / d; p.y = GLOBE.y + (dy * most) / d; }
          continue;
        }
        const w = (p.inside ? BODY : NECK) - p.r;
        p.x = Math.max(-w, Math.min(w, p.x));
        p.y = Math.min(p.y, -5 - p.r);
        if (p.inside) p.y = Math.max(p.y, TOP + p.r);
      }
    }
  }

  // ---- arms: shoulder and hand are known, the elbow is solved ----
  const BONE = 128;
  function drawBottle(b) {
    b.g.setAttribute("transform", `translate(${b.x} ${b.y}) rotate(${b.r})`);
    for (const p of b.items) {
      p.el.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${p.a})`);
      p.el.style.display = p.inside && !container.clear ? "none" : "";
    }
    // Cloth stretches from the hand as it is swung.
    const k = container.soft ? Math.max(-0.13, Math.min(0.13, b.vy / 9000)) : 0;
    for (const part of b.g.querySelectorAll(".back, .front")) part.setAttribute("transform", `translate(0 ${-243 * k}) scale(${1 + k} ${1 - k})`);
    const rad = (b.r * Math.PI) / 180;
    const hx = b.x + 243 * Math.sin(rad), hy = b.y - 243 * Math.cos(rad);
    const sx = 500 + b.side * 142, sy = 470;
    const dx = hx - sx, dy = hy - sy, d = Math.min(Math.hypot(dx, dy), BONE * 2 - 2);
    const bend = Math.sqrt(BONE * BONE - (d * d) / 4), len = Math.hypot(dx, dy);
    const ex = sx + dx / 2 - b.side * (dy / len) * bend * 0.9, ey = sy + dy / 2 + b.side * (dx / len) * bend * 0.9;
    const at = (x1, y1, x2, y2, t) => `${x1 + (x2 - x1) * t} ${y1 + (y2 - y1) * t}`;
    const set = (cls, d2) => b.arm.querySelector(cls).setAttribute("d", d2);
    set(".upper", `M${sx} ${sy} L${ex} ${ey}`);
    set(".fore", `M${ex} ${ey} L${hx} ${hy}`);
    set(".cuff", `M${ex} ${ey} L${at(ex, ey, hx, hy, 0.16)}`);
    set(".band", `M${at(sx, sy, ex, ey, 0.5)} L${at(sx, sy, ex, ey, 0.62)}`);
  }

  // ---- shelves of presents, seen on wide screens ----
  const wraps = [["#d9352b", "#f7c437"], ["#f7c437", "#d9352b"], ["#8fcac3", "#0b2e33"], ["#f7f7f2", "#d9352b"], ["#e58a3c", "#f7f7f2"]];
  let gifts = [];
  function stockShelves(total, opened) {
    const layer = $("shelves");
    layer.innerHTML = "";
    gifts = [];
    const perShelf = Math.ceil(total / 4), slot = Math.min(128, 520 / perShelf);
    const spots = [[-185, 250], [1185, 250], [-185, 440], [1185, 440]];
    for (const [x, y] of spots) svg(`<rect x="${x - 275}" y="${y}" width="550" height="16" fill="#e0a23b"/>`, layer);
    for (let i = 0; i < total; i++) {
      const row = Math.floor((i * 4) / total), first = Math.ceil((row * total) / 4);
      const inRow = Math.ceil(((row + 1) * total) / 4) - first;
      const [cx, y] = spots[row];
      const x = cx + (i - first - (inRow - 1) / 2) * slot;
      const w = slot * 0.78, h = w * [1, 0.8, 1.15][i % 3], [paper, ribbon] = wraps[i % wraps.length];
      const g = svg(`<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${paper}"/><rect x="${-w * 0.07}" y="${-h}" width="${w * 0.14}" height="${h}" fill="${ribbon}"/><path d="M0 ${-h} C${-w * 0.5} ${-h - w * 0.4} ${-w * 0.4} ${-h + w * 0.1} 0 ${-h} C${w * 0.5} ${-h - w * 0.4} ${w * 0.4} ${-h + w * 0.1} 0 ${-h}Z" fill="${ribbon}"/><circle cy="${-h / 2}" r="${w * 0.29}" fill="#f7f7f2"/><text y="${-h / 2 + w * 0.13}" font-size="${w * 0.4}">${i + 1}</text></g>`, layer);
      if (opened.includes(i)) g.style.display = "none";
      gifts.push(g);
    }
  }
  function takeGift(i) {
    const g = gifts[i];
    return tween(600, (t) => { g.setAttribute("transform", `translate(0 ${-50 * t})`); g.style.opacity = 1 - t; });
  }

  // The clock starts at ten to twelve and strikes midnight with the last present.
  let clock = 0;
  function setClock(done, ms = 900) {
    const from = clock;
    return tween(ms, (t) => {
      clock = from + (done - from) * t;
      $("hand-minute").setAttribute("transform", `rotate(${-60 * (1 - clock)} 500 335)`);
      $("hand-hour").setAttribute("transform", `rotate(${-5 * (1 - clock)} 500 335)`);
    });
  }

  // ---- moves ----
  function moveTo(target, ms) {
    const from = both.map((b) => ({ x: b.x, y: b.y, r: b.r }));
    return tween(ms, (t) => both.forEach((b, i) => {
      const to = target(b);
      for (const k of ["x", "y", "r"]) b[k] = from[i][k] + (to[k] - from[i][k]) * t;
    }));
  }
  const held = (b) => ({ x: 500 + b.side * 222, y: 560, r: 0 });

  function setCorks(on) {
    for (const b of both) { b.cork.style.display = on ? "" : "none"; b.cork.removeAttribute("transform"); b.cork.style.opacity = 1; }
  }

  async function fill(presentNumbers, personIds, total) {
    setCorks(false);
    load(presentNumbers, personIds, total, true);
    await wait(1300 + total * 75);
    setCorks(true);
    await tween(220, (t) => both.forEach((b) => b.cork.setAttribute("transform", `translate(0 ${-60 * (1 - t)})`)), ease.linear);
  }

  // which: the bottles to shake. The other one stays on the bar.
  async function shake(which = both) {
    setCorks(true);
    $("mouth").setAttribute("ry", 8);
    document.body.classList.add("shaking");
    await moveTo((b) => (which.includes(b) ? held(b) : b.home), 450);
    if (!calm) await tween(2900, (t) => {
      const power = Math.min(1, t * 5, (1 - t) * 7), w = t * 2.9 * 2 * Math.PI * 4;
      for (const b of which) {
        const p = w + (b.side > 0 ? Math.PI : 0);
        b.y = 560 + 52 * power * Math.sin(p);
        b.x = held(b).x + 14 * power * Math.cos(p);
        b.r = 13 * power * Math.sin(p + 0.7);
      }
      const bob = 9 * power * Math.sin(w * 2);
      $("head").setAttribute("transform", `translate(0 ${bob}) rotate(${5 * power * Math.sin(w)} 500 430)`);
      $("pompom").setAttribute("cy", 200 + 16 * power * Math.sin(w * 2 - 1));
    }, ease.linear);
    $("head").removeAttribute("transform");
    $("pompom").setAttribute("cy", 200);
    document.body.classList.remove("shaking");
  }

  // Corks fly, then what was drawn arcs out to the middle.
  // Each pick is one result. Leave out present or person to open only the other bottle.
  async function pop(...picks) {
    const drawn = picks.flatMap(({ present, person }, row) => [[numbers, present, row], [names, person, row]])
      .filter(([, id]) => id !== undefined);
    const open = both.filter((b) => drawn.some(([d]) => d === b));
    const spread = open.length > 1 ? 62 : 0;
    await moveTo((b) => (open.includes(b) ? { ...held(b), r: -b.side * 14 } : b.home), 260);
    $("mouth").setAttribute("ry", 17);
    tween(650, (t) => open.forEach((b) => {
      b.cork.setAttribute("transform", `translate(${b.side * 190 * t} ${-420 * t + 330 * t * t}) rotate(${b.side * 300 * t} 0 ${MOUTH})`);
      b.cork.style.opacity = 1 - t * t;
    }), ease.linear).then(() => open.forEach((b) => { b.cork.style.display = "none"; }));

    const flights = drawn.map(([b, id, row]) => {
      const endY = 330 + (row - (picks.length - 1) / 2) * 130;
      const item = b.items.find((p) => p.id === id);
      b.items = b.items.filter((p) => p !== item);
      item.el.style.display = "";
      $("flying").append(item.el);
      const rad = (b.r * Math.PI) / 180;
      const sx = b.x + -MOUTH * Math.sin(rad), sy = b.y + MOUTH * Math.cos(rad);
      const grow = 58 / item.r;
      return tween(850, (t) => {
        const x = sx + (500 + b.side * spread - sx) * t, y = sy + (endY - sy) * t - 190 * Math.sin(Math.PI * t);
        item.el.setAttribute("transform", `translate(${x} ${y}) rotate(${b.side * -360 * (1 - t)}) scale(${1 + (grow - 1) * t})`);
      }, ease.out);
    });
    await Promise.all(flights);
    $("flying").innerHTML = "";
  }

  async function rest() {
    $("mouth").setAttribute("ry", 8);
    await moveTo((b) => b.home, 450);
  }
  const cheer = () => {
    $("mouth").setAttribute("ry", 17);
    return moveTo((b) => ({ x: 500 + b.side * 265, y: 500, r: b.side * 12 }), 600);
  };

  // ---- loop ----
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.034, Math.max(0.004, (now - last) / 1000));
    last = now;
    for (const tw of [...tweens]) {
      tw.t = Math.min(1, tw.t + (dt * 1000) / tw.ms);
      tw.step(tw.curve(tw.t));
      if (tw.t === 1) { tweens.delete(tw); tw.done(); }
    }
    for (const b of both) { simulate(b, dt); drawBottle(b); }
    requestAnimationFrame(frame);
  }
  for (let x = -2940; x < 4000; x += 200) svg(`<rect x="${x}" y="790" width="160" height="2600" rx="6"/>`, $("panels"));
  setContainer("jar");
  requestAnimationFrame(frame);

  return { calm, numbers, names, setContainer, setClock, fill, load, shake, pop, rest, cheer, stockShelves, takeGift, setCorks };
})();
