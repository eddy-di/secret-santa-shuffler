// The lottery itself. No animation code here.

function randomInt(max) {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % max;
}

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Person i brought present i, and must never receive it.
// The whole draw is decided before the first shake: drawing pair by pair could
// leave the last person with only their own present. Reshuffling until nobody
// has their own keeps every valid outcome equally likely.
// Returns [{ person, present }] as zero-based indexes, in the order to reveal them.
function makeDraw(count) {
  if (count < 2) throw new Error("A draw needs at least 2 people");
  const people = [...Array(count).keys()];
  let presents;
  do presents = shuffled(people); while (presents.some((p, i) => p === i));
  return shuffled(people.map((i) => ({ person: i, present: presents[i] })));
}

// ---- Changing mind mode ----
// Everything is derived from the log of moves: [{ person, present, from }],
// where from is the previous owner, or null when the present came from the bottle.

const SWAP_LIMIT = 2;

function tally(count, log) {
  const chains = new Map(); // present -> everyone who has held it, in order
  for (const { person, present } of log) chains.set(present, [...(chains.get(present) || []), person]);
  const owners = new Set([...chains.values()].map((c) => c.at(-1)));
  const all = [...Array(count).keys()];
  return {
    chains,
    waiting: all.filter((i) => !owners.has(i)),
    unopened: all.filter((i) => !chains.has(i)),
  };
}

// The person whose present was just taken. They shake next, with no choice.
function displacedBy(log) {
  return log.at(-1)?.from ?? null;
}

const swapsLeft = (chain) => SWAP_LIMIT - (chain.length - 1);

// Picks who goes next, and which present they get if they shake.
// That present comes from a full assignment of everyone still waiting, so a
// shake never hands out someone's own present or forces it on a later person.
// The one exception: if the last present left is the last person's own, it is theirs.
function makeTurn(count, log) {
  const { waiting, unopened } = tally(count, log);
  const displaced = displacedBy(log);
  const i = displaced === null ? randomInt(waiting.length) : waiting.indexOf(displaced);
  let presents = unopened;
  if (waiting.length > 1) do presents = shuffled(unopened); while (presents.some((p, j) => p === waiting[j]));
  return { person: waiting[i], present: presents[i] };
}
