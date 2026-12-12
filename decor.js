// New Year decorations: everything on the wall and the bar that the game doesn't move,
// except the clock hands, which scene.js sets.
(() => {
  const BULBS = ["#f7c437", "#e8503f", "#8fd8cf", "#f7f7f2", "#f0913a"];
  const f = (n) => n.toFixed(1);

  // Fir: short needles either side of a line. at(t) gives [x, y, angle of the line].
  function fir(at, length, size) {
    const n = Math.round(length / 5);
    let light = "", dark = "";
    for (let i = 0; i <= n; i++) {
      const [x, y, a] = at(i / n);
      for (const side of [-1, 1]) {
        const turn = a + side * (0.75 + ((i * 7) % 5) * 0.13), len = size * (0.75 + ((i * 3) % 4) * 0.12);
        const d = `M${f(x)} ${f(y)}l${f(Math.cos(turn) * len)} ${f(Math.sin(turn) * len)}`;
        if ((i + (side > 0)) % 2) light += d; else dark += d;
      }
    }
    return `<g fill="none" stroke-linecap="round" stroke-width="7"><path d="${dark}" stroke="#1d6a41"/><path d="${light}" stroke="#3f9a5b"/></g>`;
  }
  const bulb = (x, y, i, r = 9) => `<circle class="bulb b${i % 3}" cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${BULBS[i % BULBS.length]}"/>`;
  const sagged = (x1, x2, y, sag) => (t) => [x1 + (x2 - x1) * t, y + sag * 4 * t * (1 - t), Math.atan2(sag * 4 * (1 - 2 * t), x2 - x1)];

  function lights(x1, x2, y, sag, n, first = 0) {
    const at = sagged(x1, x2, y, sag);
    let out = `<path d="M${x1} ${y}Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}" fill="none" stroke="#0b2e33" stroke-width="4"/>`;
    for (let i = 0; i < n; i++) { const [x, by] = at((i + 0.5) / n); out += bulb(x, by + 9, i + first); }
    return out;
  }
  function firSwag(x1, x2, y, sag) {
    const at = sagged(x1, x2, y, sag);
    const balls = [0.2, 0.5, 0.8].map((t, i) => { const [x, by] = at(t); return `<circle cx="${f(x)}" cy="${f(by + 12)}" r="13" fill="${["#f7c437", "#d9352b", "#f7c437"][i]}"/>`; }).join("");
    return fir(at, x2 - x1, 24) + balls;
  }
  const bow = (x, y) => `<g transform="translate(${x} ${y})" fill="#d9352b"><path d="M0 0L-34 -18V18Z"/><path d="M0 0L34 -18V18Z"/><path d="M-4 4L-20 46L-4 40L0 8L4 40L20 46L4 4Z"/><circle r="9" fill="#a3231d"/></g>`;
  function flake(x, y, r, thread) {
    let arms = "";
    for (let i = 0; i < 6; i++) arms += `<path transform="rotate(${i * 60})" d="M0 0V${-r}M0 ${-r * 0.55}L${r * 0.28} ${-r * 0.82}M0 ${-r * 0.55}L${-r * 0.28} ${-r * 0.82}"/>`;
    return `<g transform="translate(${x} ${y})" fill="none" stroke="#dff1ee" stroke-linecap="round" stroke-width="${f(r * 0.13)}"><path d="M0 ${-r}V${-thread}" stroke="#e0a23b" stroke-width="2.5"/>${arms}</g>`;
  }

  // ---- the clock, in a fir wreath with lights ----
  const CX = 500, CY = 335, R = 318;
  let clock = `<circle cx="${CX}" cy="${CY}" r="${R}" fill="#1c6f67"/>`;
  ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => {
    clock += `<text class="hour" transform="rotate(${i * 30} ${CX} ${CY})" x="${CX}" y="${CY - 248}">${n}</text>`;
  });
  clock += `<path id="hand-hour" d="M${CX - 9} ${CY}L${CX - 5} ${CY - 262}L${CX} ${CY - 282}L${CX + 5} ${CY - 262}L${CX + 9} ${CY}Z" fill="#e0a23b"/>
    <path id="hand-minute" d="M${CX - 6} ${CY}L${CX - 3} ${CY - 284}L${CX} ${CY - 298}L${CX + 3} ${CY - 284}L${CX + 6} ${CY}Z" fill="#f7f7f2"/>`;
  clock += fir((t) => { const a = t * 2 * Math.PI; return [CX + R * Math.cos(a), CY + R * Math.sin(a), a + Math.PI / 2]; }, 2 * Math.PI * R, 30);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 2 * Math.PI; clock += bulb(CX + (R + (i % 2 ? 9 : -7)) * Math.cos(a), CY + (R + (i % 2 ? 9 : -7)) * Math.sin(a), i); }

  document.getElementById("decor-wall").innerHTML = `
    <g class="wide">
      ${lights(-640, -300, -150, 62, 8)}${lights(-300, 40, -150, 62, 8, 3)}
      ${lights(960, 1300, -150, 62, 8)}${lights(1300, 1640, -150, 62, 8, 3)}
      ${flake(-385, 20, 40, 140)}${flake(-230, -8, 28, 120)}${flake(-85, 38, 36, 150)}
      ${flake(1085, 34, 36, 150)}${flake(1235, -10, 28, 120)}${flake(1385, 22, 40, 140)}
      ${lights(-455, 85, 268, 26, 13)}${lights(915, 1455, 268, 26, 13, 2)}
      ${lights(-455, 85, 458, 26, 13, 1)}${lights(915, 1455, 458, 26, 13, 4)}
    </g>
    <g class="tall">${flake(80, -190, 44, 3000)}${flake(275, -290, 32, 3000)}${flake(740, -270, 36, 3000)}${flake(925, -170, 46, 3000)}</g>
    ${clock}`;

  // ---- on the bar ----
  const tree = `<g transform="translate(-345 658)">
    <path d="M-24 -32H24L18 0H-18Z" fill="#d9352b"/>
    <path d="M-70 -30L0 -100L70 -30Z" fill="#1d6a41"/><path d="M-56 -68L0 -130L56 -68Z" fill="#2c8250"/><path d="M-40 -106L0 -158L40 -106Z" fill="#3f9a5b"/>
    <path d="M0 -184L6 -168L23 -167L10 -156L14 -140L0 -149L-14 -140L-10 -156L-23 -167L-6 -168Z" fill="#f7c437"/>
    ${bulb(-38, -42, 0, 7)}${bulb(4, -50, 1, 7)}${bulb(42, -40, 2, 7)}${bulb(-22, -80, 3, 7)}${bulb(26, -78, 4, 7)}${bulb(0, -116, 1, 7)}</g>`;
  const mandarin = (x, y) => `<circle cx="${x}" cy="${y}" r="25" fill="#f0913a"/><path d="M${x - 14} ${y - 8}Q${x - 8} ${y - 17} ${x + 2} ${y - 17}" fill="none" stroke="#f9bd7c" stroke-width="5" stroke-linecap="round"/><circle cx="${x + 5}" cy="${y - 20}" r="3.5" fill="#1d6a41"/>`;
  const mandarins = `<g transform="translate(-135 658)">${mandarin(-48, -62)}${mandarin(48, -62)}${mandarin(0, -66)}${mandarin(-25, -98)}${mandarin(25, -98)}
    <path d="M25 -120Q46 -146 66 -128Q48 -112 25 -120Z" fill="#3f9a5b"/>
    <path d="M-88 -58H88Q80 -8 34 -6V0H-34V-6Q-80 -8 -88 -58Z" fill="#f7f7f2"/><path d="M-82 -42Q-62 -30 -41 -42T0 -42T41 -42T82 -42" fill="none" stroke="#2b7fa3" stroke-width="6"/></g>`;
  const candle = (x, h) => `<g transform="translate(${x} 658)"><rect x="-13" y="${-h}" width="26" height="${h}" rx="4" fill="#f7f7f2"/><path d="M-13 ${-h + 4}V${-h + 24}Q-6 ${-h + 32} -3 ${-h + 14}H13V${-h + 4}Z" fill="#dfe9e4"/><path class="flame" d="M0 ${-h - 36}Q15 ${-h - 12} 0 ${-h - 4}Q-15 ${-h - 12} 0 ${-h - 36}Z" fill="#f7c437"/></g>`;
  const candles = `${candle(42, 84)}${candle(78, 56)}${fir((t) => [12 + 96 * t, 655, 0], 96, 20)}<circle cx="60" cy="650" r="10" fill="#d9352b"/>`;
  const flute = (x, tilt) => `<g transform="translate(${x} 658) rotate(${tilt})"><path d="M-17 -128H17L13 -72Q10 -54 0 -54Q-10 -54 -13 -72Z" fill="#dff1ee" fill-opacity=".45"/><path d="M-15.500 -106H15.500L13 -72Q10 -54 0 -54Q-10 -54 -13 -72Z" fill="#f7c437"/><path d="M0 -54V-5M-18 -3H18" stroke="#dff1ee" stroke-width="6" stroke-linecap="round"/><g fill="#fff3c4"><circle cx="-4" cy="-78" r="2.500"/><circle cx="4" cy="-90" r="2.500"/><circle cx="-2" cy="-99" r="2"/></g></g>`;
  const bucket = `<g transform="translate(1120 658)">
    <g transform="rotate(14 0 -60)"><path d="M-22 -50V-104Q-22 -122 -11 -132V-168H11V-132Q22 -122 22 -104V-50Z" fill="#1f5c3a"/><path d="M-13 -180H13L12 -136H-12Z" fill="#f7c437"/><rect x="-22" y="-104" width="44" height="30" fill="#f7f7f2"/></g>
    <g fill="#dff1ee"><rect x="-50" y="-92" width="26" height="26" rx="5" transform="rotate(-14 -37 -79)"/><rect x="26" y="-90" width="24" height="24" rx="5" transform="rotate(20 38 -78)"/></g>
    <path d="M-62 -78H62L48 0H-48Z" fill="#c9d6d9"/><path d="M62 -78L48 0H16L24 -78Z" fill="#9db0b6"/><rect x="-67" y="-84" width="134" height="13" rx="6" fill="#e4eef0"/></g>`;
  const globe = `<g transform="translate(1345 658)"><circle cy="-88" r="66" fill="#bfe3e0" fill-opacity=".4"/>
    <path d="M-58 -58Q0 -84 58 -58Q42 -24 0 -22Q-42 -24 -58 -58Z" fill="#f7f7f2"/><path d="M-26 -64L0 -128L26 -64Z" fill="#2c8250"/><path d="M-13 -96L0 -128L13 -96Q6 -90 0 -97Q-7 -90 -13 -96Z" fill="#f7f7f2"/>
    <g fill="#fff"><circle cx="-36" cy="-104" r="4"/><circle cx="34" cy="-112" r="4"/><circle cx="-20" cy="-134" r="3.500"/><circle cx="42" cy="-82" r="3.500"/><circle cx="18" cy="-140" r="3"/></g>
    <circle cy="-88" r="66" fill="none" stroke="#e4f6f3" stroke-width="6"/><path d="M-46 -34H46L56 0H-56Z" fill="#d9352b"/><rect x="-52" y="-14" width="104" height="7" fill="#f7c437"/></g>`;
  document.getElementById("decor-bar").innerHTML = `
    <g class="wide">${tree}${mandarins}${bucket}${globe}
      ${firSwag(-640, -290, 690, 42)}${firSwag(-290, 60, 690, 42)}${firSwag(940, 1290, 690, 42)}${firSwag(1290, 1640, 690, 42)}
      ${bow(-290, 694)}${bow(60, 694)}${bow(940, 694)}${bow(1290, 694)}</g>
    ${candles}${flute(918, -5)}${flute(964, 5)}`;
})();
