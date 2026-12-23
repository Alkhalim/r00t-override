import { classJob, contactFor, support, type Backup } from "./jobs.ts";
import { endingScene } from "./incidents.ts";
import type { Effect } from "./effect-art.ts";
import {
  CARDS,
  chainsAfter,
  CARD_ROLLS,
  SECTOR_SPLASH,
  RUNNERS,
  FOES,
  EXCLUSIVE,
  DRAFT_PARTNERS,
  runtimeOf,
  usesCharges,
} from "./content.ts";
import { GEAR, LOADOUTS } from "./gear.ts";
import type { RunnerId, CardDef } from "./content.ts";
import {
  EVENTS, SHARED_EVENTS,
  NODES,
  ROOT_PROFILES,
  ROOT_NODES,
  SHELL_BUFFER,
  RELAY_REPAIR,
  RELAY_BREACH,
  rootProfile,
  watchdog,
  type RootProfile, type FinalBoss, type MiniBoss,
  MINI_BOSSES, FINAL_BOSSES, replication,
} from "./missions.ts";
import type { NodeDef } from "./missions.ts";

export const runnerLimits = (runner: RunnerId) => RUNNERS[runner].limits;
export type Card = { uid: number; id: string; up: boolean };
export type Driver = { uid: number; id: string; up: boolean; time: number };
export type Foe = {
  uid: number;
  id: string;
  hp: number;
  max: number;
  buffer: number;
  plate: number;
  amp: number;
  rot: number;
  fault: number;
  mute: number;
  skip: boolean;
  born: number;
};
export type Step = { uid: number; target: number | string };
export type Move = {
  kind: string;
  n: number;
  times?: number;
  relayLocks?: number;
  heal?: number;
  clearTrace?: number;
  maskOnly?: boolean;
  steal?: number;
  heat?: number;
};
export type Phase =
  | "loadout"
  | "route"
  | "fight"
  | "clear"
  | "event"
  | "edit"
  | "won"
  | "lost";
function emptyStats(partial = false) {
  return { directOnly: true, damage: 0, corruption: 0, locks: 0, traceBlocked: 0, strainBlocked: 0, healed: 0, partial };
}
// Older debriefs credited each Corruption tick to both counters.
export function splitDamage(stats?: Game["stats"]) {
  if (stats && !stats.directOnly) {
    stats.damage = Math.max(0, stats.damage - stats.corruption);
    stats.directOnly = true;
  }
}
function totals(g: Game) {
  // A pre-debrief save has no reliable history of previous encounters.
  g.stats ??= emptyStats(true);
  splitDamage(g.stats);
  return g.stats;
}
function heal(g: Game, n: number) {
  const recovered = Math.min(n, g.strain);
  totals(g).healed += recovered;
  g.strain -= recovered;
}

export interface Game {
  stats?: ReturnType<typeof emptyStats>;
  version: number;
  seed: number;
  rng: number;
  runner: RunnerId;
  character?: number;
  phase: Phase;
  depth: number;
  nodeId: string;
  activeRoot?: RootProfile;
  miniBoss?:MiniBoss;
  bossDiscoveries?:string[];
  finalBoss?:FinalBoss;
  watch?: { locks: number; damage: number; bypassed?: boolean };
  deck: Card[];
  starterEnd?: number; // Saves predating the twelve-card starter minted ten copies.
  nextId: number;
  draw: number[];
  discard: number[];
  hand: number[];
  drivers: Driver[];
  spent: number[];
  strain: number;
  trace: number;
  pings: number;
  tags: number;
  buffer: number;
  mask: number;
  gate: number;
  gateMax: number;
  foes: Foe[];
  cycle: number;
  queue: Step[];
  over: boolean;
  flags: string[];
  turns: number;
  kills: number;
  log: string[];
  last: string[];
  path: string[];
  servicePending?: boolean;
  services?: Record<number, { offers: string[]; picked?: string }>;
  history: string[];
  events: string[];
  eventId: string;
  jobChoice?: string;
  backup?: Backup;
  offers: string[];
  lastDraft?: string;
  signatureExchanged?: boolean;
  ending: string;
  extraDraw: number;
  archive: boolean;
  lastArchive: boolean;
  started: number;
  activeMs: number;
  freePatches: number;
  // Earned by clearing a layer. Persist the workbench step and opening pick.
  refit?: { step: "draft" | "patch"; staged?: number };
  rank: number;
  cash: number;
  earned: number;
  lastPay: number;
  overloads: number;
  installs: number;
  pingDeals: number;
  archives: number;
  nodeFlags: string[];
  revolverShots?: number;
  gear: string[];
  /** Actual contributions on entry or in the most recently resolved queue. */
  gearEffects?: GearEffect[];
  driverEffects?: DriverPulse[];
  phaseBoostSpent?: boolean;
  fieldPool: string[];
  kitOffers: string[];
  shop: string[];
  paidPatch: boolean;
  nextNodeEffect?: "voucher" | "quiet" | "buffer" | "mapping";
}
export function random(g: Pick<Game, "rng">) {
  g.rng = (Math.imul(g.rng, 1664525) + 1013904223) >>> 0;
  return g.rng / 4294967296;
}
// Hand rolls and Daemon intents stay fixed while the player plans the turn.
function cycleSample(g: Game, source: number, turn: number, faces: number) {
  let value =
    g.seed ^
    Math.imul(g.depth + 1, 0x9e3779b1) ^
    Math.imul(turn, 0x85ebca6b) ^
    Math.imul(source, 0xc2b2ae35);
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return ((value ^ (value >>> 16)) >>> 0) % faces;
}
export function cardRoll(g: Game, c: Card) {
  const range = CARD_ROLLS[c.id];
  if (range?.timing !== "hand") return undefined;
  return (
    (c.up ? range.patchedMin : range.min) + cycleSample(g, c.uid, g.cycle, 3)
  );
}
export function shuffled<T>(g: Pick<Game, "rng">, list: T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random(g) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function card(g: Game, uid: number) {
  return g.deck.find((c) => c.uid === uid)!;
}
export function foe(g: Game, uid: number | string) {
  return g.foes.find((f) => f.uid === uid);
}
export function daemonLabel(foes: Foe[], target: Foe) {
  const copies = foes.filter((f) => f.id === target.id);
  const number = copies.findIndex((f) => f.uid === target.uid) + 1;
  return FOES[target.id].name + (copies.length > 1 ? " #" + number : "");
}
export function alive(g: Game) {
  return g.foes.filter((f) => f.hp > 0);
}
export function node(g: Game): NodeDef {
  if (g.depth === NODES.length - 1 && (g.phase !== "fight" || g.activeRoot))
    return ROOT_NODES[g.activeRoot ?? rootProfile(g.seed,g.finalBoss)];
  const n=NODES[g.depth].find(n=>n.id===g.nodeId)??NODES[g.depth][0];
  return defenders(n,g.depth,g.seed,g.miniBoss);
}
function once(g: Game, key: string) {
  if (g.flags.includes(key)) return false;
  g.flags.push(key);
  return true;
}
function log(g: Game, s: string) {
  g.log.push(s);
  if (g.log.length > 90) g.log.shift();
  g.last.push(s);
}
function newCard(g: Game, id: string) {
  const c = { uid: g.nextId++, id, up: false };
  g.deck.push(c);
  return c;
}
export function createGame(runner: RunnerId, seed: number): Game {
  const g: Game = {
    version: 2,
    stats: emptyStats(),
    miniBoss:"arbiter",finalBoss:"pylon",
    activeMs: 0,
    freePatches: 2,
    rank: 0,
    cash: 0,
    earned: 0,
    lastPay: 0,
    overloads: 0,
    installs: 0,
    pingDeals: 0,
    archives: 0,
    nodeFlags: [],
    gear: [...LOADOUTS[runner].fixed],
    fieldPool: [
      "filter",
      "ceramic",
      "credit",
      "socket",
      "coilpack",
      "lockpick",
    ],
    kitOffers: [],
    shop: [],
    paidPatch: false,
    runner,
    seed: seed >>> 0,
    rng: seed >>> 0,
    phase: "route",
    depth: 0,
    nodeId: "",
    deck: [],
    nextId: 1,
    draw: [],
    discard: [],
    hand: [],
    drivers: [],
    spent: [],
    strain: 0,
    trace: 0,
    pings: 0,
    tags: 0,
    buffer: 0,
    mask: 0,
    gate: 0,
    gateMax: 0,
    foes: [],
    cycle: 0,
    queue: [],
    over: false,
    flags: [],
    turns: 0,
    kills: 0,
    log: [],
    last: [],
    path: [],
    history: [],
    events: [],
    eventId: "",
    offers: [],
    ending: "",
    extraDraw: 0,
    archive: false,
    lastArchive: false,
    started: Date.now(),
  };
  g.starterEnd = RUNNERS[runner].deck.length;
  RUNNERS[runner].deck.forEach((id) => newCard(g, id));
  g.events = shuffled(
    g,
    SHARED_EVENTS.map((e) => e.id),
  );
  // Preserve the shared event shuffle and all subsequent combat RNG.
  g.events[1] = classJob(runner,seed).id;
  return g;
}
function makeFoe(g: Game, id: string, born = 0): Foe {
  const hp = FOES[id].hp + g.rank;
  return {
    uid: g.nextId++,
    id,
    hp,
    max: hp,
    buffer: 0,
    plate: id === "bulwark" ? 2 : 0,
    amp: 0,
    rot: 0,
    fault: 0,
    mute: 0,
    skip: false,
    born,
  };
}
export function prepareRig(g: Game, rank: number, pool: string[]) {
  if (g.phase !== "route" || g.path.length) return;
  g.rank = Math.min(2, Math.max(0, rank));
  g.fieldPool = [...pool];
  g.kitOffers = shuffled(g, pool).slice(0, LOADOUTS[g.runner].offerCount);
  g.phase = "loadout";
}
export function equipRig(g: Game, picks: string[]) {
  const d = LOADOUTS[g.runner];
  if (
    g.phase !== "loadout" ||
    new Set(picks).size !== d.picks ||
    picks.length !== d.picks ||
    picks.some((k) => !g.kitOffers.includes(k))
  )
    return false;
  g.gear = [...d.fixed, ...picks];
  g.phase = "route";
  return true;
}
function nodeOnce(g: Game, id: string) {
  if (g.nodeFlags.includes(id)) return false;
  g.nodeFlags.push(id);
  return true;
}
function has(g: Game, id: string) {
  return g.gear.includes(id);
}
export type GearEffect = {
  id: string;
  driverId?: string;
  effect:
    | "mask"
    | "locks"
    | "buffer"
    | "draw"
    | "cash"
    | "runtime"
    | "strain"
    | "fault"
    | "recovery";
  amount: number;
  stage: "entry" | "play" | "refresh" | "clear";
};
function gearFired(
  g: Game,
  id: string,
  effect: GearEffect["effect"],
  amount: number,
  stage: GearEffect["stage"] = "play",
  driverId?: string,
) {
  if (!amount) return;
  const pulse: GearEffect = { id, effect, amount, stage };
  if (driverId) pulse.driverId = driverId;
  (g.gearEffects ??= []).push(pulse);
}
function pay(g: Game, n: number) {
  g.cash += n;
  g.earned += n;
}
export function buyHardware(g: Game, id: string) {
  if (
    g.phase !== "edit" ||
    !g.shop.includes(id) ||
    has(g, id) ||
    g.cash < GEAR[id].price
  )
    return false;
  return fitHardware(g, id);
}
function fitHardware(g: Game, id: string) {
  g.cash -= GEAR[id].price;
  g.gear.push(id);
  g.history.push("Bought " + GEAR[id].name);
  return true;
}
export const PATCH_PRICE = 6;
export function buyPatch(g: Game, uid: number) {
  if (
    g.phase !== "edit" ||
    editKind(g) !== "patch" ||
    g.paidPatch ||
    g.cash < PATCH_PRICE ||
    !patchOffer(g).some((c) => c.uid === uid)
  )
    return false;
  card(g, uid).up = true;
  g.cash -= PATCH_PRICE;
  g.paidPatch = true;
  g.history.push("Paid patch · " + CARDS[card(g, uid).id].name);
  if (g.refit) resumeRefit(g);
  return true;
}
// Keep encounter selection independent of the deck and combat RNG.
function defenders(n:NodeDef,depth:number,seed:number,mini?:MiniBoss) {
  if(!mini) return n; // An existing save can still have the original roster.
  const variant=Math.imul(seed^(seed>>>16),0x7feb352d)>>>0;
  if(depth===3) {
    const group=replication(n,mini);
    if(n.id==="bonded-cargo" && (variant&4)) group.foes[2]="moth";
    if(n.id==="inspection-pier" && (variant&8)) group.foes[2]="hound";
    if (mini === "purger" && n.id === "bonded-cargo") group.foes[1] = "uplink";
    return group;
  }
  if(depth!==4 || n.vault) return n;
  const foes=[...n.foes];
  if(n.id==="copy-room" && (variant&16))foes[1]="moth";
  if(n.id==="breakwater-bus" && (variant&32))foes[0]="shunt";
  if(n.id==="dredger" && (variant&64))foes[2]="hound";
  return {...n,foes};
}
export function routeOptions(g: Game): NodeDef[] {
  return partitionsAt(g.seed, g.depth,g);
}
export function partitionsAt(seed: number, depth: number, roster?:Pick<Game,"miniBoss"|"finalBoss">): NodeDef[] {
  if (depth === NODES.length - 1) {
    return [ROOT_NODES[rootProfile(seed,roster?.finalBoss)]];
  }
  const all = NODES[depth].map(n=>defenders(n,depth,seed,roster?.miniBoss));
  const pool = all.filter((n) => !n.vault);
  if (pool.length <= 2) return all;
  // One original main channel always remains. The other route varies by contract seed.
  const mix =
    (Math.imul(seed ^ (seed >>> 16), 2654435761) +
      Math.imul(depth, 2246822519)) >>>
    0;
  const drop = (mix ^ (mix >>> 13)) >>> 0;
  return all.filter((n) => n !== pool[drop % pool.length]);
}
export function vaultOffers(g: Game, depth: number): string[] {
  if (!NODES[depth]?.some((n) => n.vault)) return [];
  const local = { rng: (g.seed ^ Math.imul(depth + 1, 0x85ebca6b)) >>> 0 };
  const sharedPartners = (id: string) =>
    (DRAFT_PARTNERS[id] ?? []).filter(
      (partner) => !EXCLUSIVE[partner] && CARDS[partner]?.tier === "field",
    );
  const signatures = Object.values(CARDS).filter(
    (c) =>
      EXCLUSIVE[c.id] === g.runner &&
      c.tier === "field" &&
      sharedPartners(c.id).length > 0,
  );
  const signature = shuffled(local, signatures)[0];
  const partner = shuffled(local, sharedPartners(signature.id))[0];
  return [signature.id, partner];
}
export function serviceKind(depth: number) {
  return depth === 2 || depth === 4 ? "patch" : "draft";
}
export const editKind = (g: Game) => g.refit?.step ?? serviceKind(g.depth);
export function resumeRefit(g: Game) {
  if (!g.refit && g.depth > 0 && ["event", "route", "edit"].includes(g.phase)) {
    g.refit = { step: g.phase === "edit" ? serviceKind(g.depth) : "draft" };
  }
  if (
    g.phase === "edit" &&
    g.refit?.step === "patch" &&
    deckGrowth(g).upgraded < patchTarget(g.depth) &&
    !patchable(g).length
  ) {
    g.refit.step = "draft";
    g.offers = rewardPool(g);
  }
}
export function deckGrowth(g: Game) {
  // Starter UIDs are minted first and never reused, even if a copy is cut.
  const starterEnd = g.starterEnd ?? 10;
  return {
    acquired: g.deck.filter((c) => c.uid > starterEnd).length,
    upgraded: g.deck.filter((c) => c.up).length,
  };
}
const patchTarget = (depth: number) =>
  Number(depth >= 2) + Number(depth >= 4) + Number(depth >= 5);
export function requiredPick(g: Game) {
  if (!g.refit) return false;
  const counts = deckGrowth(g);
  return editKind(g) === "draft"
    ? counts.acquired < g.depth ||
        (counts.upgraded < patchTarget(g.depth) && !patchable(g).length)
    : counts.upgraded < patchTarget(g.depth);
}
export function replacementChoices(g: Game) {
  const needNew = g.refit && deckGrowth(g).acquired < g.depth;
  return g.deck.filter(
    (c) =>
      !g.drivers.some((d) => d.uid === c.uid) &&
      (!needNew || c.uid <= (g.starterEnd ?? 10)),
  );
}
export function selectRoute(g: Game, id: string) {
  if (
    g.phase !== "route" ||
    g.servicePending ||
    !routeOptions(g).some((n) => n.id === id)
  )
    return false;
  g.nodeId = id;
  if (g.depth === 0) enterNode(g);
  else {
    g.offers = editKind(g) === "draft" ? rewardPool(g) : [];
    g.shop = shuffled(
      g,
      g.fieldPool.filter((id) => !has(g, id)),
    ).slice(0, 2);
    if (g.depth === 3 && g.services?.[3]) g.shop = [];
    g.paidPatch = false;
    g.phase = "edit";
  }
  return true;
}
export function draftPartners(g: Game, id: string) {
  return (DRAFT_PARTNERS[id] ?? [])
    .map((key) => CARDS[key])
    .filter(
      (card) =>
        card?.tier === "field" &&
        (!EXCLUSIVE[card.id] || EXCLUSIVE[card.id] === g.runner) &&
        !g.deck.some((owned) => owned.id === card.id),
    );
}
function rewardPool(g: Game) {
  const all = Object.values(CARDS).filter(
    (c) =>
      c.tier === "field" && (!EXCLUSIVE[c.id] || EXCLUSIVE[c.id] === g.runner),
  );
  const pick = (a: CardDef[]) =>
    shuffled(
      g,
      a.filter((c) => !g.deck.some((i) => i.id === c.id)),
    )[0] || shuffled(g, a)[0];
  const partner =
    g.lastDraft && g.deck.some((c) => c.id === g.lastDraft)
      ? pick(draftPartners(g, g.lastDraft))
      : undefined;
  const a =
    partner && EXCLUSIVE[partner.id]
      ? partner
      : pick(all.filter((c) => EXCLUSIVE[c.id] === g.runner));
  const b =
    partner && !EXCLUSIVE[partner.id]
      ? partner
      : pick(
          all.filter(
            (c) => !EXCLUSIVE[c.id] && c.group !== RUNNERS[g.runner].name,
          ),
        );
  const remaining = all.filter((c) => !EXCLUSIVE[c.id] && c.id !== b?.id);
  const contrast =
    a && b && a.kind === b.kind
      ? remaining.filter((c) => c.kind !== a.kind)
      : [];
  const c = pick(contrast.length ? contrast : remaining);
  return completeLibrary(g, [a, b, c], pick, partner);
}
function completeLibrary(
  g: Game,
  offers: CardDef[],
  pick: (list: CardDef[]) => CardDef,
  partner?: CardDef,
) {
  if (g.depth === NODES.length - 1) {
    const answers: readonly string[] =
      ROOT_PROFILES[rootProfile(g.seed,g.finalBoss)].answers;
    if (!offers.some((card) => answers.includes(card.id))) {
      const answer = pick(
        Object.values(CARDS).filter((card) => answers.includes(card.id)),
      );
      const slot = [2, 1].find(
        (i) =>
          offers[i] !== partner &&
          new Set(offers.map((card, j) => (j === i ? answer.kind : card.kind)))
            .size >= 2,
      );
      if (slot !== undefined) offers[slot] = answer;
      else {
        // Keep the paired shared offer and its contrast with the signature.
        offers[0] = pick(
          Object.values(CARDS).filter(
            (card) =>
              EXCLUSIVE[card.id] === g.runner &&
              card.tier === "field" &&
              card.kind !== answer.kind,
          ),
        );
        offers[2] = answer;
      }
    }
  }
  return offers.map((card) => card.id);
}
// Older saves can have a final library with no answer. Keep its signature and RNG.
export function restoreLibrary(g: Game) {
  if (
    g.phase !== "edit" ||
    g.depth !== NODES.length - 1 ||
    g.offers.length !== 3
  )
    return;
  g.offers = completeLibrary(
    g,
    g.offers.map((id) => CARDS[id]),
    (list) =>
      list.find((card) => !g.deck.some((c) => c.id === card.id)) ?? list[0],
  );
}
export const EXCHANGE_PRICE = 3;
export function alternateSignature(g: Game) {
  if (g.phase !== "edit" || editKind(g) !== "draft" || g.signatureExchanged)
    return;
  const current = g.offers.find((id) => EXCLUSIVE[id] === g.runner);
  if (!current) return;
  const sharedKinds = new Set(
    g.offers.filter((id) => !EXCLUSIVE[id]).map((id) => CARDS[id].kind),
  );
  const options = Object.values(CARDS).filter(
    (c) =>
      EXCLUSIVE[c.id] === g.runner &&
      c.tier === "field" &&
      c.id !== current &&
      (sharedKinds.size > 1 || !sharedKinds.has(c.kind)),
  );
  if (!options.length) return;
  const owned = new Set(g.deck.map((c) => c.id));
  const partners = new Set(g.deck.flatMap((c) => DRAFT_PARTNERS[c.id] ?? []));
  const missing = options.filter((c) => !owned.has(c.id));
  const paired = missing.filter((c) => partners.has(c.id));
  const pool = paired.length ? paired : missing.length ? missing : options;
  // Browsing, reloading and buying hardware leave the quoted alternate unchanged.
  const roll =
    (Math.imul(g.seed ^ (g.seed >>> 16), 2654435761) +
      Math.imul(g.depth, 2246822519)) >>>
    0;
  return { current, next: pool[roll % pool.length].id };
}
export function exchangeSignature(g: Game) {
  if (g.cash < EXCHANGE_PRICE) return false;
  const quote = alternateSignature(g);
  if (!quote) return false;
  g.offers[g.offers.indexOf(quote.current)] = quote.next;
  g.cash -= EXCHANGE_PRICE;
  g.signatureExchanged = true;
  g.history.push("Signature exchange · " + CARDS[quote.next].name);
  return true;
}
export function preloadable(g: Game) {
  return g.deck.filter(
    (c) => !g.spent.includes(c.uid) && !g.drivers.some((d) => d.uid === c.uid),
  );
}
export function openingScan(g: Game, id: string) {
  const opening = structuredClone(g);
  opening.nodeId = id;
  enterNode(opening);
  const after = preview(opening);
  const limit = runnerLimits(g.runner).trace;
  return {
    strain: after.strain - opening.strain,
    trace: (after.pings - opening.pings) * limit + after.trace - opening.trace,
    lost: after.phase === "lost",
  };
}
function enterNode(g: Game, staged?: number) {
  if (g.depth === NODES.length - 1) g.activeRoot = rootProfile(g.seed,g.finalBoss);
  else delete g.activeRoot;
  const n = node(g);
  g.phase = "fight";
  g.path.push(n.id);
  g.foes = n.foes.map((id) => makeFoe(g, id));
  g.gate = g.gateMax = n.gate + (g.rank > 0 ? 1 : 0);
  g.nodeFlags = [];
  g.revolverShots = 0;
  g.tags = 0;
  g.cycle = 1;
  if (watchdog(g.depth, n.id, g.seed)) g.watch = { locks: 0, damage: 0 };
  else delete g.watch;
  g.queue = [];
  g.over = false;
  g.hand = [];
  g.discard = [];
  g.draw = shuffled(
    g,
    g.deck
      .filter(
        (c) =>
          !g.spent.includes(c.uid) && !g.drivers.some((d) => d.uid === c.uid),
      )
      .map((c) => c.uid),
  );
  if (staged !== undefined) {
    const i = g.draw.indexOf(staged);
    if (i >= 0) g.draw.push(...g.draw.splice(i, 1));
  }
  g.archive = n.hazard === "shutter";
  g.lastArchive = false;
  g.last = [];
  log(g, "Entered " + n.name + ".");
  g.gearEffects = [];
  g.driverEffects = [];
  const backup=g.backup;
  delete g.backup;
  if (backup==="escort" || backup==="signal") g.extraDraw++;
  beginCycle(g);
  refreshShell(g);
  if (backup) {
    if (backup==="breach" || backup==="covert") open(g,1);
    if (backup==="covert" || backup==="signal") g.mask+=2;
    else g.buffer+=2;
    log(g,(contactFor(g)?.contact ?? "Workshop")+" · "+support[backup]);
  }
  if (has(g, "lockpick"))
    gearFired(g, "lockpick", "locks", -open(g, 1), "entry");
  if (g.nextNodeEffect === "quiet") g.mask += 4;
  if (g.nextNodeEffect === "buffer") g.buffer += 4;
  if (g.nextNodeEffect === "mapping") open(g, 2);
  if (g.nextNodeEffect === "voucher") g.nodeFlags.push("voucher");
  for (const p of g.driverEffects) p.stage = "entry";
  delete g.nextNodeEffect;
}
function refreshShell(g: Game) {
  if (g.activeRoot !== "shell") return;
  const pylon = g.foes.find((f) => f.id === "pylon" && f.hp > 0);
  if (pylon && pylon.buffer < SHELL_BUFFER) {
    pylon.buffer = SHELL_BUFFER;
    return pylon;
  }
}
function beginCycle(g: Game, renew?: (driver: Driver, amount: number) => void) {
  if (g.watch) g.watch = { locks: 0, damage: 0 };
  g.flags = [];
  g.queue = [];
  g.over = false;
  g.mask = Number(has(g, "diplomatic"));
  gearFired(
    g,
    "diplomatic",
    "mask",
    g.mask,
    g.cycle === 1 ? "entry" : "refresh",
  );
  g.buffer = 0;
  if (g.cycle === 1) {
    if (has(g, "filter")) {
      g.mask += 2;
      gearFired(g, "filter", "mask", 2, "entry");
    }
    if (has(g, "ceramic")) {
      g.buffer += 3;
      gearFired(g, "ceramic", "buffer", 3, "entry");
    }
  }
  for (const d of g.drivers) {
    const amount = driverStart(g, d, "refresh");
    if (amount) renew?.(d, amount);
  }
  const reserve = g.cycle === 1 && has(g, "reserve");
  const count = 5 + g.extraDraw + Number(reserve);
  g.extraDraw = 0;
  while (g.hand.length < count) {
    if (!g.draw.length) {
      if (!g.discard.length) break;
      g.draw = shuffled(g, g.discard);
      g.discard = [];
    }
    g.hand.push(g.draw.pop()!);
  }
  if (reserve && g.hand.length === count)
    gearFired(g, "reserve", "draw", 1, "entry");
}
function driverStart(g: Game, d: Driver, stage: DriverPulse["stage"] = "play") {
  const amount =
    d.id === "quietoffice" ? (d.up ? 2 : 1) : d.id === "plate" ? 2 : 0;
  if (amount) {
    const key = d.id === "plate" ? "buffer" : "mask";
    g[key] += amount;
    driverFired(g, d, key, amount, { stage });
  }
  return amount;
}
function hasDriver(g: Game, id: string) {
  return g.drivers.find((d) => d.id === id);
}
function setLoss(g: Game, reason: string) {
  g.phase = "lost";
  g.ending = reason;
  log(g, reason);
}
function addTrace(g: Game, n: number) {
  if (n <= 0 || g.phase === "lost") return;
  g.trace += n;
  while (g.trace >= runnerLimits(g.runner).trace) {
    g.trace -= runnerLimits(g.runner).trace;
    g.pings++;
    log(g, "Meridian confirmed position ping " + g.pings + "/3.");
  }
  if (g.pings >= 3) setLoss(g, "Meridian triangulated your position.");
}
function hurt(g: Game, n: number, shield = true) {
  const blocked = shield ? Math.min(g.buffer, n) : 0;
  g.buffer -= blocked;
  totals(g).strainBlocked += blocked;
  g.strain = Math.min(runnerLimits(g.runner).strain, g.strain + n - blocked);
  if (g.strain >= runnerLimits(g.runner).strain)
    setLoss(g, "The rig exceeded your neural tolerance.");
  return n - blocked;
}
export function interlock(f: Foe) {
  if (f.id === "mirror") return Number(f.hp > 0 && f.buffer > 0);
  if (f.hp <= Math.floor(f.max / 2)) return 0;
  return FINAL_BOSSES.some(id=>id===f.id) ? 2 : f.id === "warden" ? 1 : 0;
}
export function protectedLocks(g: Game) {
  return alive(g).reduce((x, f) => Math.max(x, interlock(f)), 0);
}
function open(g: Game, n: number) {
  const floor = protectedLocks(g);
  const old = g.gate;
  g.gate = Math.min(old, Math.max(floor, old - n));
  if (
    old > Math.floor(g.gateMax / 2) &&
    g.gate <= Math.floor(g.gateMax / 2) &&
    nodeOnce(g, "gateJam")
  ) {
    const first = alive(g).find((f) => !f.skip);
    if (first) {
      first.skip = true;
      log(g, "Gate jam · " + FOES[first.id].name + " jammed.");
      if (first.id === "pendulum" && g.cycle % 2 === 0) {
        const escort = alive(g).find(f => !f.skip);
        if (escort) {
          escort.skip = true;
          log(g, "Pendulum · Strike interrupted. " + FOES[escort.id].name + " also jammed.");
        }
      }
    }
  }
  if (g.gate < old) {
    totals(g).locks += old - g.gate;
    if (g.watch) g.watch.locks += old - g.gate;
    for (const d of g.drivers) {
      if (d.id === "castlerook" && once(g, "rook:" + d.uid)) {
        g.buffer += d.up ? 3 : 2;
        driverFired(g, d, "buffer", d.up ? 3 : 2);
      }
    }
  }
  return old - g.gate;
}
function expire(g: Game, d: Driver, amount: number) {
  d.time -= amount;
  if (d.time <= 0) {
    g.drivers = g.drivers.filter((x) => x.uid !== d.uid);
    g.spent.push(d.uid);
    log(g, CARDS[d.id].name + " exhausted.");
  }
}
function kill(g: Game, f: Foe) {
  g.kills++;
  once(g, "takedown");
  log(g, FOES[f.id].name + " offline.");
}
function corrupt(g: Game, f: Foe, n: number) {
  f.rot += n;
  if (n > 0 && has(g, "biolink") && once(g, "biolink")) {
    g.mask++;
    gearFired(g, "biolink", "mask", 1);
  }
}
function hit(
  g: Game,
  f: Foe | undefined,
  n: number,
  pierce = false,
  source?: Driver,
) {
  if (!f || f.hp <= 0) return;
  const residue = g.drivers.filter((d) => d.id === "residue");
  if (residue.length && once(g, "residue")) {
    for (const d of residue)
      driverFired(g, d, "corruption", d.up ? 2 : 1, { foe: f.uid });
    corrupt(
      g,
      f,
      residue.reduce((sum, d) => sum + (d.up ? 2 : 1), 0),
    );
  }
  if (has(g, "lens") && nodeOnce(g, "lens")) {
    f.fault += 2;
    gearFired(g, "lens", "fault", 2);
  }
  const phaseLocks = g.phaseBoostSpent
    ? []
    : g.drivers.filter((d) => d.id === "rangefinder");
  if (phaseLocks.length) g.phaseBoostSpent = true;
  const base = n,
    beforeBonus = base + f.fault;
  const plating = f.plate,
    shield = f.buffer;
  n = beforeBonus + phaseLocks.length;
  if (f.fault > 0) f.fault--;
  if (!pierce) {
    if (f.plate > 0 && n > 0) {
      n--;
      f.plate--;
    }
    const block = Math.min(f.buffer, n);
    f.buffer -= block;
    n -= block;
    if (
      g.activeRoot === "shell" &&
      f.id === "pylon" &&
      block > 0 &&
      f.buffer === 0
    ) {
      f.skip = true;
      log(g, "Refresh Shell broken · Black Pylon jammed.");
      if (g.watch) g.watch.bypassed = true;
    }
  }
  // Assign each point once, in hit order: base, Fault, then each Phase Lock.
  // This separates lost defenses from Integrity and drops excess damage.
  if (source || phaseLocks.length) {
    const plated = plating - f.plate,
      blocked = plated + shield - f.buffer;
    const credit = (d: Driver, start: number, count: number) => {
      const share = (lo: number, hi: number) =>
        Math.max(0, Math.min(start + count, hi) - Math.max(start, lo));
      driverFired(g, d, "buffer", -share(0, plated), {
        plating: true,
        foe: f.uid,
      });
      driverFired(g, d, "buffer", -share(plated, blocked), { foe: f.uid });
      driverFired(g, d, "damage", share(blocked, blocked + f.hp), {
        foe: f.uid,
      });
    };
    if (source) credit(source, 0, base);
    phaseLocks.forEach((d, i) => credit(d, beforeBonus + i, 1));
  }
  const dealt = Math.min(f.hp, n);
  totals(g).damage += dealt;
  if (g.watch) g.watch.damage += dealt;
  f.hp = Math.max(0, f.hp - n);
  if (f.hp === 0) kill(g, f);
  if (has(g, "breachrig")) {
    if (once(g, "breachrig")) {
      g.buffer++;
      gearFired(g, "breachrig", "buffer", 1);
    } else if (once(g, "breachrig-follow")) {
      gearFired(g, "breachrig", "locks", -open(g, 1));
    } else if (once(g, "breachrig-third")) {
      g.mask++;
      gearFired(g, "breachrig", "mask", 1);
    }
  }
}
function rot(g: Game, f: Foe) {
  if (f.hp <= 0 || !f.rot) return;
  const dealt = Math.min(f.hp, f.rot);
  totals(g).corruption += dealt;
  if (g.watch) g.watch.damage += dealt;
  f.hp = Math.max(0, f.hp - f.rot);
  if (!f.hp) kill(g, f);
  f.rot = Math.max(0, f.rot - 1);
}
function hardReport(g: Game) {
  return (
    g.rank === 2 &&
    !reinforced(g.depth, node(g)) &&
    !g.nodeFlags.includes("hardreport")
  );
}
function incomingReport(g: Game, f: Foe, n: number) {
  const base = Math.max(0, n + Number(hardReport(g)) - f.mute);
  return base > 0 ? base + g.tags : 0;
}
function report(g: Game, f: Foe, total: number) {
  if (hardReport(g)) g.nodeFlags.push("hardreport");
  f.mute = 0;
  if (!total) return;
  const blocked = Math.min(g.mask, total);
  g.mask -= blocked;
  totals(g).traceBlocked += blocked;
  if (total === blocked) {
    for (const d of g.drivers)
      if (d.id === "deadair" && g.trace > 0) {
        g.trace--;
        driverFired(g, d, "trace", -1);
      }
    log(g, "Report masked.");
  } else {
    g.tags = 0;
    addTrace(g, total - blocked);
    log(g, "Report +" + (total - blocked) + " Trace.");
  }
}
function baseIntent(g: Game, f: Foe): Move {
  const t = g.cycle - f.born,
    odd = t % 2 === 1;
  switch (f.id) {
    case "beacon":
      return t % 3 === 0
        ? { kind: "trace", n: 5 }
        : { kind: "countdown", n: 3 - (t % 3) };
    case "surveyor":
      return { kind: "survey", n: usedSlots(g) >= 3 ? 3 : 1 };
    case "spooler":
      return odd ? { kind: "mend", n: 3 } : { kind: "hit", n: 2 };
    case "medusa":
      return odd ? { kind: "ground", n: 2 } : { kind: "trace", n: 2 };
    case "sentry":
      return odd ? { kind: "hit", n: 2 } : { kind: "trace", n: 2 };
    case "spotter":
      return {
        kind: alive(g).length === 1 || g.tags >= 2 ? "trace" : "tag",
        n: 1,
      };
    case "uplink":
      return { kind: "trace", n: 2 };
    case "bulwark": {
      const slot = g.foes.findIndex((a) => a.uid === f.uid);
      const shieldFirst = cycleSample(g, -1 - slot, Math.ceil(t / 2), 2) === 0;
      return odd === shieldFirst
        ? { kind: "protect", n: 3 }
        : { kind: "hit", n: 3 };
    }
    case "coil":
      return odd
        ? { kind: "amp", n: 1 }
        : { kind: "hit", n: 1 + f.amp, times: 2 };
    case "reaper":
      return { kind: "drain", n: 1 };
    case "fork":
      return !odd && alive(g).length < 3
        ? { kind: "spawn", n: 1 }
        : { kind: "trace", n: 1 };
    case "ledger":
      return odd
        ? { kind: "trace", n: 2 }
        : { kind: "repair", n: g.gate * 2 <= g.gateMax ? 3 : 1 };
    case "leech": {
      const slot = g.foes.findIndex((a) => a.uid === f.uid);
      return { kind: "leech", n: 1 + cycleSample(g, -1 - slot, t, 3) };
    }
    case "warden":
      return odd ? { kind: "hit", n: 2 } : { kind: "trace", n: 2 };
    case "mirror":
      return odd ? { kind: "protect", n: 2 } : { kind: "mirror", n: 1 };
    case "votive":
      return odd ? {kind:"trace",n:3,heal:Math.min(g.strain,1)} : {kind:"hit",n:4};
    case "clamp":
      return {kind:"hit",n:2,steal:Math.min(1,g.buffer)};
    case "vise": {
      const commands=g.queue.filter(q=>CARDS[card(g,q.uid).id].kind==="Command").length;
      return {kind:"hit",n:1,times:Math.max(1,commands)};
    }
    case "purger": {
      const clearTrace=Math.min(g.trace,1);
      return {kind:"hit", n:2+clearTrace, clearTrace, maskOnly:true};
    }
    case "furnace": {
      const n = g.mask >= 3 ? 3 : 4;
      const heat = Math.floor(Math.min(n, g.buffer) / 2);
      return {kind:"hit", n, heat:heat ? incomingReport(g,f,heat) : undefined};
    }
    case "janus":
      return g.queue.some(q=>q.target===f.uid)
        ? {kind:"trace",n:5,heal:Math.min(g.strain,1)}
        : {kind:"hit",n:4,clearTrace:Math.min(g.trace,1)};
    case "arbiter": {
      const pair=g.queue.slice(-2);
      const linked=pair.length===2 && CARDS[card(g,pair[0].uid).id].kind==="Command"
        && CARDS[card(g,pair[1].uid).id].kind==="Operator";
      return {kind:odd?"hit":"trace",n:linked?1:odd?3:4};
    }
    case "undertow":
      return usedSlots(g)>=3 ? {kind:"hit",n:3} : {kind:"trace",n:2};
    case "pendulum":
      return odd ? {kind:"trace",n:2} : {kind:"hit",n:4};
    case "moth":
      return g.gate*2<=g.gateMax ? {kind:"repair",n:2} : {kind:"trace",n:2};
    case "hound":
      return alive(g).length===1 || g.queue.some(q=>q.target===f.uid) ? {kind:"hit",n:2} : {kind:"protect",n:2};
    case "shunt":
      return odd && alive(g).length>1 ? {kind:"protect",n:3} : {kind:"hit",n:2};
    case "choir": {
      const voices=alive(g).length;
      return voices>1 ? {kind:"hit",n:voices*2-1-Number(f.fault>0)} : {kind:"trace",n:3};
    }
    case "crown":
      if(f.hp<=Math.floor(f.max/2))return {kind:"trace",n:f.fault||f.rot?1:3};
      return (g.watch?.locks??0)>=2 ? {kind:"hit",n:3} : {kind:"repair",n:2};
    case "pylon":
      return t % 3 === 1
        ? { kind: "trace", n: 2 }
        : t % 3 === 2
          ? { kind: "hit", n: 2, times: 2 }
          : { kind: "repair", n: 2 };
    default:
      return { kind: "hit", n: 1 };
  }
}
export function reinforced(depth: number, n: NodeDef) {
  return depth >= 2 && (n.bonus === "bounty" || (depth===4 && !n.vault));
}
export function intent(g: Game, f: Foe): Move {
  const m = baseIntent(g, f);
  // Boss moves use their printed values. On reinforced routes the
  // regular defenders still gain the additional point.
  const legacy = g.depth===5 && !g.activeRoot;
  const extra = legacy ? 1 : MINI_BOSSES.some(id=>id===f.id)||FINAL_BOSSES.some(id=>id===f.id) ? 0 :
    Number(reinforced(g.depth,node(g)));
  if (
    m.kind === "hit" ||
    m.kind === "trace" ||
    m.kind === "survey" ||
    m.kind === "leech"
  )
    m.n += extra;
  if (m.kind === "mirror") {
    const gateFeedback = g.queue.some((q) => q.target === "gate") ? 2 : 0;
    m.n = Math.max(1, g.queue.length) + gateFeedback + extra;
  }
  if (m.kind === "drain") m.times = 2 + extra;
  return m;
}
export function intentText(m: Move) {
  switch (m.kind) {
    case "countdown":
      return "Report in " + m.n;
    case "survey":
      return "Scan +" + m.n + " Trace";
    case "mend":
      return "Mend " + m.n;
    case "ground":
      return "Drain " + m.n + " Mask";
    case "hit":
      if (m.maskOnly) return "Purge " + m.n;
      return "Feedback " + m.n + (m.times ? " × " + m.times : "");
    case "trace":
      return "Report +" + m.n;
    case "tag":
      return "Tag +" + m.n;
    case "protect":
      return "Buffer +" + m.n;
    case "amp":
      return "Amplify +" + m.n;
    case "drain":
      return "Drain 1 / Feedback " + (m.times || 2);
    case "spawn":
      return "Replicate";
    case "repair":
      return "Relock " + m.n;
    case "leech":
      return "Siphon " + m.n;
    case "mirror":
      return "Reflect " + m.n;
    default:
      return m.kind;
  }
}
// The intent preview and actual move must choose the same ally, including
// the UID tie-break for two equally damaged programs.
export function supportTarget(foes: Foe[], f: Foe, kind: "mend" | "protect") {
  const others = foes.filter(a => a.hp > 0 && a.uid !== f.uid);
  if (kind === "protect") return f.id === "mirror" ? f : others[0] ?? f;
  return others.sort((a,b) => b.max-b.hp-(a.max-a.hp) || a.uid-b.uid)[0] ?? f;
}
function act(g: Game, f: Foe, m: Move) {
  if (f.skip) {
    f.skip = false;
    log(g, FOES[f.id].name + " skipped its action.");
    return;
  }
  const startStrain = g.strain,
    startTrace = g.trace + runnerLimits(g.runner).trace * g.pings;
  if (m.heal) heal(g, m.heal);
  if (m.clearTrace) g.trace-=m.clearTrace;
  if (m.steal) {
    g.buffer-=m.steal;
    f.buffer+=m.steal;
  }
  switch (m.kind) {
    case "survey":
      report(g, f, m.n);
      break;
    case "mend": {
      const ally = supportTarget(g.foes,f,"mend");
      if (ally !== f) ally.hp = Math.min(ally.max, ally.hp + m.n);
      else f.buffer += m.n;
      break;
    }
    case "ground": {
      const absorbed = Math.min(g.mask, m.n);
      g.mask -= absorbed;
      totals(g).strainBlocked += absorbed;
      hurt(g, m.n - absorbed);
      break;
    }
    case "hit": {
      const masked = m.maskOnly || (g.nodeId === "snapshot-vault" && MINI_BOSSES.some(id => id === f.id));
      for (let i = 0; i < (m.times || 1) && g.phase !== "lost"; i++) {
        const covered = masked ? Math.min(g.mask, m.n) : 0;
        g.mask -= covered;
        totals(g).strainBlocked += covered;
        hurt(g, m.n - covered, !m.maskOnly);
      }
      // A fully muted report still consumes the one-use reduction.
      if (m.heat !== undefined && g.phase !== "lost") report(g, f, m.heat);
      break;
    }
    case "trace":
      if (
        g.watch &&
        g.activeRoot === "relay" &&
        f.id === "uplink" &&
        m.n <= g.mask
      )
        g.watch.bypassed = true;
      report(g, f, m.n);
      if (m.relayLocks) {
        if (m.relayLocks > 0) g.gate += m.relayLocks;
        else open(g, -m.relayLocks);
        log(
          g,
          "Trace Relay " +
            (m.relayLocks > 0 ? "restored " : "opened ") +
            Math.abs(m.relayLocks) +
            " locks.",
        );
      }
      break;
    case "tag":
      g.tags += m.n;
      break;
    case "protect": {
      const target = supportTarget(g.foes,f,"protect");
      target.buffer += m.n;
      break;
    }
    case "amp":
      f.amp += m.n;
      break;
    case "drain":
      if (g.drivers.length) expire(g, g.drivers[0], 1);
      else hurt(g, m.times || 2);
      break;
    case "spawn":
      if (alive(g).length < 3) g.foes.push(makeFoe(g, "fork", g.cycle));
      break;
    case "repair":
      g.gate = Math.min(g.gateMax, g.gate + m.n);
      break;
    case "leech": {
      const n = hurt(g, m.n);
      f.hp = Math.min(f.max, f.hp + n);
      break;
    }
    case "mirror":
      hurt(g, m.n);
      break;
  }
  const effect =
    g.strain > startStrain
      ? " · " + (g.strain - startStrain) + " Strain"
      : g.trace + runnerLimits(g.runner).trace * g.pings > startTrace
        ? " · " +
          (g.trace + runnerLimits(g.runner).trace * g.pings - startTrace) +
          " Trace"
        : "";
  const actions = [
    m.heal && "Heal " + m.heal + " Strain",
    m.clearTrace && "Clear " + m.clearTrace + " Trace",
    m.steal && "Steal " + m.steal + " Buffer",
    intentText(m),
    m.heat && g.phase!=="lost" && "Report +" + m.heat,
  ].filter(Boolean);
  log(g, FOES[f.id].name + " · " + actions.join(" · ") + effect + ".");
}
export function validTargets(g: Game, c: Card) {
  const t = CARDS[c.id].target;
  if (t === "foe") return alive(g).map((f) => f.uid);
  if (t === "hybrid") return ["gate", ...alive(g).map((f) => f.uid)];
  return [t === "gate" ? "gate" : "self"];
}
export function slotCapacity(g: Game) {
  return g.over ? 4 : 3;
}
export function usedSlots(g: Game) {
  return g.queue.reduce((n, q) => n + CARDS[card(g, q.uid).id].cost, 0);
}
function coilReady(g: Game) {
  return has(g, "coilpack") && !g.nodeFlags.includes("overload");
}
export function overloadCost(g: Game) {
  return hasDriver(g, "limiter") || coilReady(g) ? 1 : 2;
}
export function enqueue(
  g: Game,
  uid: number,
  target: string | number,
  index = g.queue.length,
) {
  if (!Number.isInteger(index) || index < 0 || index > g.queue.length)
    return false;
  if (
    g.phase !== "fight" ||
    !g.hand.includes(uid) ||
    g.queue.some((q) => q.uid === uid)
  )
    return false;
  const c = card(g, uid);
  if (
    usedSlots(g) + CARDS[c.id].cost > slotCapacity(g) ||
    !(validTargets(g, c) as (string | number)[]).includes(target)
  )
    return false;
  g.queue.splice(index, 0, { uid, target });
  return true;
}
export function reorderQueue(g: Game, from: number, to: number) {
  if (
    g.phase !== "fight" ||
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= g.queue.length ||
    to >= g.queue.length
  )
    return false;
  const [step] = g.queue.splice(from, 1);
  g.queue.splice(to, 0, step);
  return true;
}
export type RollReceipt = {
  id: string;
  value: number;
  reroll?: { from: number; driverUid: number };
  cacheHit?: { uid: number; name: string; lost: number };
  lowBonus?: number;
  splash?: number;
};
export function cacheHitText(roll: RollReceipt) {
  const target = roll.cacheHit;
  if (!target) return "";
  const result = target.lost === roll.value ? "" : " (" + target.lost + " INT lost)";
  return " · " + target.name + " hit for " + roll.value + result;
}
export function rollText(roll: RollReceipt) {
  return (
    CARDS[roll.id].name +
    " rolled " +
    (roll.reroll ? roll.reroll.from + " → " : "") +
    roll.value +
    " " +
    CARD_ROLLS[roll.id]!.unit +
    (roll.reroll ? " (Loaded Cache)" : "") +
    (roll.lowBonus ? " · +" + roll.lowBonus + " Buffer" : "") +
    splashText(roll) + cacheHitText(roll)
  );
}
export function splashText(roll: RollReceipt) {
  if (roll.splash) return " · " + roll.splash + " damage to each other Daemon";
  return "";
}
function resolveRoll(
  g: Game,
  c: Card,
  event: CombatBeat,
  sampleFace?: (faces?: number) => number,
) {
  const range = CARD_ROLLS[c.id]!;
  // Every hypothetical execution also advances its cloned run stream once,
  // keeping later draws aligned with the corresponding real execution.
  const min = c.up ? range.patchedMin : range.min;
  const draw = () => {
    const sample = random(g);
    return min + (sampleFace ? sampleFace() : Math.floor(sample * 3));
  };
  const roll: RollReceipt = { id: c.id, value: draw() };
  const cache = hasDriver(g, "loadedcache");
  if (roll.value === min) {
    once(g, "lowRoll");
    if (cache && once(g, "cacheReroll")) {
      roll.reroll = { from: roll.value, driverUid: cache.uid };
      roll.value = draw();
    }
  }
  // A Cache hit can disable the primary target before Bad Sector splashes.
  const hasSecondary = c.id === "badsector" && alive(g).length > 1;
  if (cache && roll.reroll) {
    driverFired(g, cache, "replay", 1, {
      reroll: {
        from: min,
        to: roll.value,
      },
    });
    // Sample independently so choosing a target never shifts draws or later rolls.
    const targets = alive(g);
    if (targets.length) {
      const index = targets.length === 1 ? 0
        : sampleFace ? sampleFace(targets.length)
        : cycleSample(g, cache.uid + 90113, g.cycle, targets.length);
      const target = targets[index];
      const name = daemonLabel(g.foes, target);
      const hp = target.hp;
      hit(g, target, roll.value, false, cache);
      roll.cacheHit = { uid: target.uid, name, lost: hp - target.hp };
    }
  }
  if (c.id === "badsector" && g.flags.includes("lowRoll")) {
    roll.lowBonus = 3;
    g.buffer += roll.lowBonus;
    if (hasSecondary) roll.splash = SECTOR_SPLASH;
  }
  (event.rolls ??= []).push(roll);
  log(g, rollText(roll) + ".");
  return roll;
}
function cmd(
  g: Game,
  c: Card,
  target: number | string,
  previous: Card | undefined,
  event: CombatBeat,
  sampleFace?: (faces?: number) => number,
) {
  const f = foe(g, target),
    u = c.up ? 1 : 0;
  if (typeof target === "number" && (!f || f.hp <= 0)) {
    log(g, CARDS[c.id].name + ": target already offline.");
    return;
  }
  const gateBefore = g.gate;
  switch (c.id) {
    case "scratchpad":
      hit(g, f, 2 + u + (g.flags.includes("lowRoll") ? 2 : 0));
      break;
    case "crossfade":
      open(g, 1 + u);
      if (previous && CARDS[previous.id].kind === "Operator") g.mask += 2;
      break;
    case "jackpot":
      open(g, 2 + u + (g.flags.includes("lowRoll") ? 2 : 0));
      break;
    case "dubplate":
      for (const a of alive(g)) hit(g, a, 2 + u);
      if (previous && CARDS[previous.id].kind === "Operator") g.buffer += 3;
      break;
    case "breachpin":
      hit(g, f, 1 + u);
      if (f && f.hp > 0 && g.flags.includes("openedGateCommand")) f.fault += 2;
      break;
    case "keyscope":
      open(g, 1 + u + (alive(g).some((a) => a.fault > 0) ? 2 : 0));
      break;
    case "baffle":
      if (g.buffer) g.mask += 2;
      g.buffer += 2 + u;
      break;
    case "relaytap":
      open(g, 1 + u);
      if (g.nodeFlags.includes("gateJam")) g.mask += 2;
      break;
    case "nullvector":
      hit(g, f, 3 + u, true);
      if (f && f.hp > 0) f.fault += 2;
      break;
    case "deadbolt":
      open(g, 2 + u);
      g.buffer += 3;
      g.mask++;
      break;
    case "membrane":
      g.buffer += 2 + u;
      g.mask += g.strain >= 8 ? 2 : 1;
      break;
    case "vector":
      if (f) { if (f.rot) g.buffer += 2; corrupt(g, f, 1 + u); }
      break;
    case "genehook":
      open(g, 1 + u + Number(alive(g).some(a => a.rot > 0)));
      break;
    case "pulsekey":
      open(g, 1 + u);
      if (g.strain >= 8) heal(g, 2);
      break;
    case "symbiont":
      if (f) corrupt(g, f, 2 + u);
      heal(g, 2);
      break;
    case "helix":
      open(g, 2 + u + alive(g).filter(a => a.rot > 0).length);
      break;
    case "badsector": {
      const roll = resolveRoll(g, c, event, sampleFace);
      hit(g, f, roll.value);
      if (roll.splash)
        for (const other of alive(g))
          if (other !== f) hit(g, other, roll.splash);
      break;
    }
    case "proxyrevolver": {
      const cursor = g.revolverShots ?? 0;
      g.revolverShots = cursor + (f && f.fault > 0 ? 3 - (cursor % 3) : 1);
      const charged = g.revolverShots % 3 === 0;
      hit(g, f, charged ? 5 : 2 + u, charged);
      break;
    }
    case "pawnadvance":
      open(g, 1 + u);
      if (g.queue[0]?.uid === c.uid) g.mask++;
      break;
    case "chessblade": {
      const marked = !!f && f.fault > 0;
      hit(g, f, 2 + u);
      if (marked) for (const other of alive(g)) hit(g, other, 2);
      break;
    }
    case "escrow": {
      const n = Math.min(g.mask, 2 + u);
      g.mask -= n;
      open(g, 1 + n);
      break;
    }
    case "spotweld":
      if (f) {
        hit(g, f, 2 + u);
        if (f.hp > 0 && f.hp <= Math.floor(f.max / 2)) f.fault += 2 + u;
      }
      break;
    case "mitosis":
      if (f) {
        const amount = Math.min(f.rot, 2 + u);
        corrupt(g, f, 1);
        for (const a of alive(g)) if (a.uid !== f.uid) corrupt(g, a, amount);
      }
      break;
    case "shutter":
      open(g, 1 + u);
      g.buffer += g.nodeFlags.includes("gateJam") ? 3 : 1;
      break;
    case "pullfuse": {
      const d = g.drivers[0];
      if (d) {
        expire(g, d, 1);
        open(g, 3 + u);
      } else open(g, 1);
      break;
    }
    case "groundwire": {
      const spent = Math.min(g.buffer, 2 + u);
      g.buffer -= spent;
      g.mask += 1 + spent * 2;
      break;
    }
    case "splitwave":
      if (f) {
        hit(g, f, 2 + u);
        const other = alive(g)
          .filter((a) => a.uid !== f.uid)
          .sort((a, b) => a.hp - b.hp || a.uid - b.uid)[0];
        if (other) other.fault += 2;
      }
      break;
    case "settlement": {
      const amount = Math.min(2, g.mask);
      g.mask -= amount;
      hit(g, f, 1 + u + amount * 2);
      break;
    }
    case "retainer":
      g.mask += 2 + u;
      if (g.drivers.length && nodeOnce(g, "retainer")) g.drivers[0].time++;
      break;
    case "sideband": {
      const linked = chainsAfter(CARDS[c.id],previous && CARDS[previous.id]);
      hit(g, f, cardRoll(g, c)! + (linked ? 2 : 0));
      if (linked) g.mask++;
      break;
    }
    case "salvage":
      hit(g, f, c.up ? (f && f.fault > 0 ? 4 : 3) : 2);
      if (f && f.hp <= 0 && nodeOnce(g, "salvage")) pay(g, 3);
      break;
    case "smoke": {
      const relayTripped = g.nodeFlags.includes("gateJam");
      for (const a of alive(g)) hit(g, a, relayTripped && interlock(a) ? 2 : 1);
      g.mask += 3 + u;
      break;
    }
    case "harvest":
      if (f) {
        const amount = Math.min(2 + u, f.rot);
        f.rot -= amount;
        heal(g, amount);
        open(g, amount);
      }
      break;
    case "bloom": {
      const targets = alive(g);
      const n = (targets.some((f) => f.rot > 0) ? 2 : 1) + u;
      for (const f of targets) corrupt(g, f, n);
      break;
    }
    case "mandate": {
      open(g, 1 + u);
      const sale = Math.min(2, g.mask);
      if (sale > 0 && nodeOnce(g, "mandate")) {
        g.mask -= sale;
        pay(g, sale * 2);
      }
      break;
    }
    case "indemnity":
      g.mask += 2 + u;
      g.buffer += g.pings >= 1 || g.flags.includes("takedown") ? 2 : 1;
      break;
    case "overprint": {
      const linked = chainsAfter(CARDS[c.id], previous && CARDS[previous.id]);
      open(g, 1 + u + (linked ? 1 : 0));
      break;
    }
    case "counterfeit":
      g.mask += 1 + 2 * u;
      if (nodeOnce(g, "counterfeit"))
        pay(g, resolveRoll(g, c, event, sampleFace).value);
      break;
    case "slug":
      hit(g, f, 2 + u + (f && f.plate > 0 ? 3 : 0));
      break;
    case "harness":
      if (g.flags.includes("openedGateCommand")) g.buffer += 6 + u;
      else g.buffer += (g.flags.includes("earlierFoe") ? 4 : 2) + u;
      break;
    case "biopsy":
      if (f) corrupt(g, f, (g.strain >= 8 ? 3 : 1) + u);
      break;
    case "sutures":
      g.buffer += 3 + u;
      if (alive(g).some((a) => a.rot > 0)) heal(g, 1);
      break;
    case "dividend": {
      const relayWasLive = !g.nodeFlags.includes("gateJam");
      open(g, 1 + u);
      if (nodeOnce(g, "dividend")) pay(g, 2 + u);
      if (relayWasLive && g.nodeFlags.includes("gateJam")) pay(g, 2);
      break;
    }
    case "crack":
      if (target === "gate") open(g, 1 + u);
      else hit(g, f, 1 + u);
      break;
    case "ram":
      hit(g, f, 3 + 2 * u);
      break;
    case "jab":
      hit(g, f, 2 + u);
      break;
    case "brace":
      g.buffer += 3 + 2 * u;
      break;
    case "mask":
      g.mask += 2 + 2 * u;
      break;
    case "lever":
      open(g, resolveRoll(g, c, event, sampleFace).value);
      break;
    case "audit":
      if (target === "gate") open(g, 1);
      else hit(g, f, 1);
      g.mask += 1 + u;
      break;
    case "filing":
      open(g, 1 + u + (g.mask > 0 ? 1 : 0));
      break;
    case "mark":
      if (f) f.fault += 2 + u;
      break;
    case "burst":
      hit(g, f, 1);
      hit(g, f, 2 + u);
      break;
    case "spore":
      if (f) corrupt(g, f, 2 + (f.rot ? 0 : u));
      break;
    case "culture": {
      const dirty = !!f && f.rot > 0;
      hit(g, f, 1 + u);
      if (dirty) heal(g, 1);
      break;
    }
    case "discharge": {
      const d = g.drivers[0];
      hit(g, f, (d ? 4 : 1) + u);
      if (d) expire(g, d, 1);
      break;
    }
    case "wash":
      g.trace = Math.max(0, g.trace - cardRoll(g, c)!);
      break;
    case "cutout":
      if (f) f.mute += 2 + u;
      hit(g, f, 1 + u);
      break;
    case "echo":
      open(g, previous && CARDS[previous.id].kind === "Operator" ? 3 : 1 + u);
      break;
    case "forkshot":
      for (const a of alive(g)) hit(g, a, 2 + u);
      break;
    case "caustic":
      if (f) {
        corrupt(g, f, 2 + u);
        const hp = f.hp;
        rot(g, f);
        const ticks = (event.corruptionDamage ??= {});
        ticks[f.uid] = (ticks[f.uid] ?? 0) + hp - f.hp;
      }
      break;
    case "bloodkey":
      hurt(g, 1, false);
      if (g.phase !== "lost") open(g, 3 + u);
      break;
    case "proxy":
      open(g, 2 + u);
      g.mask += 2;
      break;
    case "pierce":
      hit(g, f, 2 + u, true);
      break;
    case "graft":
      heal(g, 3 + u);
      addTrace(g, 1);
      break;
    case "relaykey":
      open(g, 4 + u);
      addTrace(g, 1);
      break;
    case "blackout":
      if (f) f.skip = true;
      open(g, 1 + u);
      break;
    case "hotwire":
      if (target === "gate") open(g, 2 + u);
      else hit(g, f, 3 + u);
      addTrace(g, 1);
      break;
    case "executioner":
      hit(g, f, 5 + u);
      if (f && f.hp <= 0) open(g, 2);
      break;
  }
  if (target === "gate" && g.gate < gateBefore) once(g, "openedGateCommand");
}
function cleared(g: Game) {
  return g.gate <= 0 || alive(g).length === 0;
}
function endDrivers(g: Game) {
  for (const d of [...g.drivers]) {
    if (d.id === "respire" && g.strain > 0) {
      heal(g, 1);
      driverFired(g, d, "recovery", -1);
    }
    // A copy pays once per contributing cycle, even on multiple masked reports.
    if (usesCharges(d.id) && !g.driverEffects?.some(p => p.uid === d.uid))
      continue;
    expire(g, d, 1);
  }
}
export type DriverPulse = Card & {
  effect: Effect;
  amount: number;
  stage: "entry" | "play" | "refresh";
  plating?: boolean;
  foe?: number;
  reroll?: { from: number; to: number };
};
function driverFired(
  g: Game,
  { uid, id, up }: Driver,
  effect: Effect,
  amount: number,
  detail?: Partial<Pick<DriverPulse, "stage" | "plating" | "foe" | "reroll">>,
) {
  if (!amount) return;
  (g.driverEffects ??= []).push({
    uid,
    id,
    up,
    effect,
    amount,
    stage: "play",
    ...detail,
  });
}
export type CombatBeat = {
  watchFired?: boolean;
  rolls?: RollReceipt[];
  gearPulses?: GearEffect[];
  driverPulses?: DriverPulse[];
  renewed?: number;
  kind:
    | "card"
    | "enemy"
    | "corruption"
    | "overload"
    | "shield"
    | "sweep"
    | "watchdog"
    | "runtime"
    | "renew";
  uid?: number;
  label: string;
  move?: Move;
  replayOf?: number;
  corruptionDamage?: Record<number, number>;
};
export function execute(
  g: Game,
  beat?: (state: Game, event: CombatBeat) => void,
  sampleFace?: (faces?: number) => number,
) {
  if (!beat) return resolveCycle(g, undefined, sampleFace);
  let gearCursor = 0,
    driverCursor = 0;
  return resolveCycle(
    g,
    (state, event) => {
      const drivers = state.driverEffects;
      if (drivers && drivers.length > driverCursor) {
        event.driverPulses = drivers.slice(driverCursor);
        driverCursor = drivers.length;
      }
      // Entry, next-cycle and payout bonuses have their own screen timing.
      const effects = state.gearEffects;
      if (effects && effects.length > gearCursor) {
        const fired = effects
          .slice(gearCursor)
          .filter((p) => p.stage === "play");
        if (fired.length) event.gearPulses = fired;
        gearCursor = effects.length;
      }
      beat(state, event);
    },
    sampleFace,
  );
}
function resolveCycle(
  g: Game,
  beat?: (state: Game, event: CombatBeat) => void,
  sampleFace?: (faces?: number) => number,
) {
  if (g.phase !== "fight") return false;
  g.last = [];
  g.gearEffects = [];
  g.driverEffects = [];
  g.turns++;
  log(g, "Cycle " + g.cycle + " · " + node(g).name);
  if (usedSlots(g) > 3) {
    const limiter = hasDriver(g, "limiter");
    if (coilReady(g)) gearFired(g, "coilpack", "strain", -1);
    else if (limiter) driverFired(g, limiter, "strain", -1);
    hurt(g, overloadCost(g), false);
    nodeOnce(g, "overload");
    g.overloads++;
    log(g, "Overload used.");
    beat?.(g, { kind: "overload", label: "Overload" });
  }
  const queue = g.queue.slice();
  for (let i = 0; i < queue.length && g.phase === "fight" && !cleared(g); i++) {
    const q = queue[i],
      c = card(g, q.uid),
      d = CARDS[c.id],
      prev = i ? card(g, queue[i - 1].uid) : undefined;
    if (
      i &&
      typeof queue[i - 1].target === "number" &&
      CARDS[prev!.id].kind === "Command" &&
      !g.flags.includes("earlierFoe")
    )
      g.flags.push("earlierFoe");
    const beforeHP = g.foes.map((f) => f.hp),
      oldGate = g.gate,
      oldCash = g.cash,
      oldStrain = g.strain;
    const event: CombatBeat = { kind: "card", uid: c.uid, label: d.name };
    if (d.kind === "Command") cmd(g, c, q.target, prev, event, sampleFace);
    else if (d.kind === "Driver") {
      const extra = Number(has(g, "socket"));
      const run = {
        ...c,
        time: runtimeOf(d, c.up) + extra,
      };
      gearFired(g, "socket", "runtime", extra, "play", c.id);
      g.installs++;
      g.drivers.push(run);
      driverStart(g, run);
      log(g, d.name + " installed.");
    } else if (prev && CARDS[prev.id].kind === "Command") {
      if (c.id === "repeat" || c.id === "imprint") {
        event.replayOf = prev.uid;
        const times = c.id === "imprint" ? 2 : 1;
        for (let j = 0; j < times && !cleared(g) && g.phase === "fight"; j++)
          cmd(
            g,
            prev,
            queue[i - 1].target,
            i > 1 ? card(g, queue[i - 2].uid) : undefined,
            event,
            sampleFace,
          );
        if (c.up) {
          if (c.id === "repeat") g.buffer++;
          else g.mask += 2;
        }
      }
      if (c.id === "knightfork") {
        if (typeof queue[i - 1].target === "number") {
          for (const target of alive(g)) target.fault += c.up ? 3 : 2;
        } else open(g, c.up ? 2 : 1);
      }
      if (c.id === "ghostbeat") {
        const aimed = typeof queue[i - 1].target === "number";
        if (aimed) for (const target of alive(g)) hit(g, target, 2);
        else open(g, c.up ? 3 : 2);
      }
      if (c.id === "splice") {
        g.mask += c.up ? 2 : 1;
        g.buffer += c.up ? 3 : 2;
      }
      if (c.id === "afterimage") {
        g.buffer += 2;
        open(g, c.up ? 2 : 1);
      }
      const beats = g.drivers.filter((d) => d.id === "backbeat");
      if (beats.length && once(g, "backbeat"))
        for (const d of beats) {
          const weakest = alive(g).sort(
            (a, b) => a.hp - b.hp || a.uid - b.uid,
          )[0];
          hit(g, weakest, 2 + Number(d.up), false, d);
        }

      if (hasDriver(g, "loopdeck") && once(g, "loopdeck")) {
        const ds = g.drivers.filter((d) => d.id === "loopdeck");
        const count = open(g, ds.length);
        for (const d of ds.slice(0, count)) driverFired(g, d, "locks", -1);
      }
    } else log(g, d.name + " had no preceding Command.");
    // A replay occupies its own queue entry. All hits within one entry share the boost.
    delete g.phaseBoostSpent;
    const changes = g.foes.flatMap((f, i) =>
      f.hp < beforeHP[i]
        ? [FOES[f.id].name + " −" + (beforeHP[i] - f.hp) + " INT"]
        : [],
    );
    if (g.gate < oldGate)
      changes.push(
        oldGate -
          g.gate +
          " lock" +
          (oldGate - g.gate === 1 ? "" : "s") +
          " opened",
      );
    if (g.cash > oldCash) changes.push("₠ +" + (g.cash - oldCash));
    if (g.strain < oldStrain) changes.push("Strain −" + (oldStrain - g.strain));
    if (changes.length) log(g, d.name + " · " + changes.join(", ") + ".");
    beat?.(g, event);
  }
  if (g.phase === "fight" && !cleared(g)) {
    const original = alive(g).map((f) => ({ f, m: intent(g, f) }));
    for (const { f } of original) f.buffer = 0;
    for (const { f, m } of original) {
      if (g.phase !== "fight" || cleared(g)) break;
      if (f.hp > 0) {
        const skipped = f.skip;
        const shown =
          m.kind === "trace" || m.kind === "survey"
            ? { ...m, n: incomingReport(g, f, m.n) }
            : m;
        if (
          g.activeRoot === "relay" &&
          f.id === "uplink" &&
          shown.kind === "trace" &&
          shown.n > 0
        ) {
          shown.relayLocks =
            shown.n > g.mask
              ? Math.min(RELAY_REPAIR, g.gateMax - g.gate)
              : -Math.min(
                  RELAY_BREACH,
                  Math.max(0, g.gate - protectedLocks(g)),
                );
        }
        act(g, f, shown);
        beat?.(g, {
          kind: "enemy",
          move: shown,
          uid: f.uid,
          label: skipped ? "Suppressed" : intentText(shown),
        });
      }
    }
    if (g.phase === "fight")
      for (const a of alive(g)) {
        if (!a.rot) continue;
        rot(g, a);
        beat?.(g, { kind: "corruption", uid: a.uid, label: "Corruption" });
      }
  }
  if (g.phase !== "fight") return true;
  const watch = g.watch && watchdog(g.depth, g.nodeId, g.seed);
  if (watch && g.watch && !cleared(g)) {
    const silent =
      g.watch.bypassed ||
      g.watch.locks >= watch.locks ||
      g.watch.damage >= watch.damage;
    let label = "Watchdog suppressed";
    if (!silent) {
      if (watch.report) {
        const blocked = Math.min(g.mask, watch.strength);
        g.mask -= blocked;
        totals(g).traceBlocked += blocked;
        addTrace(g, watch.strength - blocked);
      } else hurt(g, watch.strength);
      label =
        "Watchdog · " +
        (watch.report ? "Trace +" : "Feedback ") +
        watch.strength;
    }
    log(g, label);
    beat?.(g, { kind: "watchdog", label, watchFired: !silent });
    if ((g.phase as Phase) === "lost") return true;
  }
  const activeDrivers = g.drivers.length;
  endDrivers(g);
  if (activeDrivers) beat?.(g, { kind: "runtime", label: "Driver runtime" });
  g.discard.push(
    ...g.hand.filter(
      (uid) => !g.drivers.some((d) => d.uid === uid) && !g.spent.includes(uid),
    ),
  );
  g.hand = [];
  if (cleared(g)) {
    g.lastArchive = g.archive && g.cycle <= 3;
    g.archives += Number(g.lastArchive);
    g.lastPay =
      4 +
      (g.nodeFlags.includes("voucher") ? 5 : 0) +
      (node(g).bonus === "bounty" ? 3 : 0) +
      Math.min(2, g.foes.filter((f) => f.hp <= 0).length);
    for (const [id, bonus] of [
      ["credit", 2],
      ["archivekey", g.cycle <= 2 ? 3 : 0],
    ] as const) {
      if (!has(g, id)) continue;
      g.lastPay += bonus;
      gearFired(g, id, "cash", bonus, "clear");
    }
    pay(g, g.lastPay);
    for (const id of ["bandage", "biolink"]) {
      if (!has(g, id) || !g.strain) continue;
      heal(g, 1);
      gearFired(g, id, "recovery", -1, "clear");
    }
    if (node(g).bonus === "rest") heal(g, 2);
    g.phase = g.depth === NODES.length - 1 ? "won" : "clear";
    g.ending = g.phase === "won" ? endingScene(g)[1] : "";
    log(
      g,
      g.gate <= 0 ? "Gate opened." : "All Daemons offline. Gate released.",
    );
    g.queue = [];
    g.over = false;
    return true;
  }
  if (g.cycle === 3 && g.archive) log(g, "Optional archive sealed.");
  if (g.cycle >= 6) {
    log(g, "Late-cycle sweep: +2 Trace.");
    addTrace(g, 2);
    beat?.(g, { kind: "sweep", label: "Mesh sweep" });
    if ((g.phase as Phase) === "lost") return true;
  }
  g.cycle++;
  beginCycle(
    g,
    beat
      ? (d, amount) =>
          beat(g, {
            kind: "renew",
            label: CARDS[d.id].name,
            uid: d.uid,
            renewed: amount,
          })
      : undefined,
  );
  const shielded = refreshShell(g);
  if (shielded)
    beat?.(g, {
      kind: "shield",
      uid: shielded.uid,
      label: `Refresh Shell · ${SHELL_BUFFER} Buffer`,
    });
  return true;
}
export function preview(g: Game, sampleFace?: (faces?: number) => number) {
  const out: Game = structuredClone(g);
  execute(out, undefined, sampleFace);
  return out;
}
export const SERVICE_NAMES: Record<number, string> = {
  1: "Relay",
  3: "Merchant",
  5: "Workshop",
};
export const COMBAT_STOPS = [0, 2, 3, 5, 6, 8];
export function stopIndex(g: Game) {
  return COMBAT_STOPS[g.depth] - Number(!!g.servicePending);
}
export function serviceOffers(g: Game, depth: number) {
  const saved = g.services?.[depth];
  if (saved) return saved.offers;
  const local = { rng: (g.seed ^ Math.imul(depth, 0x9e3779b9)) >>> 0 };
  if (depth === 1)
    return shuffled(local, ["scout", "scrub", "buffer", "quiet"]).slice(0, 3);
  if (depth === 3) {
    const stock = shuffled(
      local,
      g.fieldPool.filter((id) => !has(g, id)),
    );
    return [
      ...stock.map((id) => "gear-" + id),
      ...shuffled(local, ["mapping", "quiet", "buffer"]),
    ].slice(0, 3);
  }
  if (depth === 5) {
    const options = shuffled(local, ["mapping", "quiet", "buffer", "scout"]);
    return [
      "benchPatch",
      ...(g.spent.length ? ["reboot"] : []),
      ...(contactFor(g) ? ["contact"] : []),
      ...options,
    ].slice(0, 3);
  }
  return [];
}
export function serviceInfo(g: Game, depth: number, id: string) {
  if (id==="contact") {
    const path=contactFor(g)!;
    return {name:path.contact,desc:"At the start of Root · "+support[path.backup],price:3,art:path.art,hardware:false};
  }
  if (id.startsWith("gear-")) {
    const key = id.slice(5);
    const h = GEAR[key];
    return {
      name: h.name,
      desc: h.desc,
      price: h.price,
      art: key,
      hardware: true,
    };
  }
  const event = EVENTS.find((e) => e.choices.some((c) => c.op === id))!;
  const choice = event.choices.find((c) => c.op === id)!;
  const price =
    depth === 1 ? 0 : ["benchPatch", "mapping"].includes(id) ? 3 : 2;
  const driver =
    id === "reboot" && g.spent.length ? card(g, g.spent.at(-1)!) : undefined;
  return {
    name: choice.title,
    desc: driver
      ? "Return " + CARDS[driver.id].name + " to your deck."
      : choice.detail,
    price,
    art: event.id,
    hardware: false,
  };
}
export function serviceReason(g: Game, id: string) {
  if (
    !g.servicePending ||
    g.phase !== "route" ||
    !g.services?.[g.depth]?.offers.includes(id)
  )
    return "Unavailable";
  if (id==="contact" && (g.depth!==5 || !contactFor(g))) return "Unavailable";
  const info = serviceInfo(g, g.depth, id);
  if (g.cash < info.price) return "Need ₠" + info.price;
  if (info.hardware) return has(g, info.art) ? "Already fitted" : "";
  if (id === "scrub" && !g.trace) return "No Trace";
  return eventReason(g, id);
}
export function takeService(g: Game, id: string, uid?: number) {
  const stop = g.services?.[g.depth];
  if (!stop || !g.servicePending || g.phase !== "route" || stop.picked)
    return false;
  if (id === "leave") g.history.push("Skipped " + SERVICE_NAMES[g.depth]);
  else {
    if (serviceReason(g, id)) return false;
    const info = serviceInfo(g, g.depth, id);
    if (id==="contact") {
      g.backup=contactFor(g)!.backup;
      g.cash-=info.price;
      g.history.push(info.name+" · "+support[g.backup]);
    } else if (info.hardware) fitHardware(g, info.art);
    else {
      if (!resolveEvent(g, id, info.name, uid)) return false;
      if (["scout", "quiet", "buffer"].includes(id)) g.cash -= info.price;
    }
  }
  stop.picked = id;
  delete g.servicePending;
  return true;
}
export function takeClear(g: Game, patchUid?: number | null, salvage?: string) {
  if (g.phase !== "clear") return false;
  if (salvage && (!node(g).vault || !vaultOffers(g, g.depth).includes(salvage)))
    return false;
  const offers = g.lastArchive ? patchOffer(g) : [];
  const c =
    patchUid === undefined ? offers[0] : offers.find((v) => v.uid === patchUid);
  if (patchUid != null && !c) return false;
  if (salvage) {
    newCard(g, salvage);
    g.history.push(
      "Recovered " + CARDS[salvage].name + " from " + node(g).name,
    );
  }
  if (c) {
    c.up = true;
    g.history.push("Archive patched " + CARDS[c.id].name);
  }
  g.eventId = g.events[g.depth];
  g.depth++;
  g.refit = { step: "draft" };
  if (g.depth === NODES.length - 1) g.freePatches++;
  g.phase = "event";
  if (SERVICE_NAMES[g.depth]) {
    const offers = serviceOffers(g, g.depth);
    (g.services ??= {})[g.depth] = { offers };
    g.servicePending = true;
    g.phase = "route";
  }
  return true;
}
export function eventReason(g: Game, op: string): string {
  const prices: Record<string, number> = {
    benchPatch: 3,
    clinic: 4,
    reboot: 2,
    mapping: 3,
  };
  if (g.cash < (prices[op] || 0)) return "Need " + prices[op] + " e-cash";
  if (op === "benchPatch" && !patchOffer(g).length) return "No eligible card";
  if (op === "reboot" && !g.spent.length) return "No spent Driver";
  if (op === "manifest" && g.strain + 2 >= runnerLimits(g.runner).strain)
    return "Would exceed Strain limit";
  if (
    op === "clearPing" &&
    (!g.pings || g.strain + 3 >= runnerLimits(g.runner).strain)
  )
    return !g.pings ? "No confirmed pings" : "Would exceed Strain limit";
  if (op === "rarePing" && g.pings >= 2) return "Would confirm a third ping";
  if (op === "runtime" && !g.drivers.length) return "No Driver installed";
  if (op === "cutTrace" && removable(g).length === 0)
    return "No removable card";
  if (op === "patchStrain" && !patchable(g).length) return "No available patch";
  if (
    ["burnTrace", "patchStrain"].includes(op) &&
    g.strain + (op === "burnTrace" ? 2 : 1) >= runnerLimits(g.runner).strain
  )
    return "Would exceed Strain limit";
  if (
    ["heal2trace", "cutTrace", "sellBearing"].includes(op) &&
    g.pings === 2 &&
    g.trace + 2 >= runnerLimits(g.runner).trace
  )
    return "Would confirm a third ping";
  return "";
}
function removeCard(g: Game, uid: number) {
  g.deck = g.deck.filter((c) => c.uid !== uid);
  g.spent = g.spent.filter((x) => x !== uid);
  g.draw = g.draw.filter((x) => x !== uid);
  g.discard = g.discard.filter((x) => x !== uid);
  g.hand = g.hand.filter((x) => x !== uid);
}
export function removable(g: Game) {
  return g.deck.length > 5
    ? g.deck.filter((c) => !g.drivers.some((d) => d.uid === c.uid))
    : [];
}
export function patchable(g: Game) {
  return g.deck.filter(
    (c) =>
      !c.up &&
      !g.spent.includes(c.uid) &&
      !g.drivers.some((d) => d.uid === c.uid),
  );
}
export function patchOffer(g: Game): Card[] {
  const local = {
    ...g,
    rng: (g.seed ^ Math.imul(g.depth + 1, 0x9e3779b1)) >>> 0,
  };
  const eligible = new Set(patchable(g).map((c) => c.uid));
  const order = shuffled(local, g.deck).filter((c) => eligible.has(c.uid));
  const distinct = order.filter(
    (c, i) => order.findIndex((other) => other.id === c.id) === i,
  );
  return [...distinct, ...order.filter((c) => !distinct.includes(c))].slice(
    0,
    3,
  );
}
export function rareOffer(g: Game, commit = false) {
  const pool = Object.values(CARDS).filter(
    (c) =>
      c.tier === "rare" && (!EXCLUSIVE[c.id] || EXCLUSIVE[c.id] === g.runner),
  );
  return shuffled(commit ? g : { ...g }, pool)[0];
}
export function recoveredCard(g: Game) {
  const options = Object.values(CARDS).filter(
    (d) =>
      d.tier === "field" &&
      (!EXCLUSIVE[d.id] || EXCLUSIVE[d.id] === g.runner) &&
      !g.deck.some((c) => c.id === d.id),
  );
  return (
    shuffled({ ...g, rng: (g.seed + g.depth * 3331) >>> 0 }, options)[0] ||
    CARDS.splitwave
  );
}
export function applyEvent(g: Game, op: string, uid?: number) {
  const ev = EVENTS.find((e) => e.id === g.eventId);
  if (
    g.phase !== "event" ||
    !ev?.choices.some((c) => c.op === op) ||
    eventReason(g, op)
  )
    return false;
  const job = g.eventId===classJob(g.runner,g.seed).id && g.eventId===g.events[1];
  if (!job && !SHARED_EVENTS.includes(ev)) return false;
  const accepted=resolveEvent(g, op, ev.choices.find((c) => c.op === op)!.title, uid);
  if (accepted && job && op!=="leave") g.jobChoice=op;
  return accepted;
}
function resolveEvent(g: Game, op: string, desc: string, uid?: number) {
  switch (op) {
    case "benchPatch": {
      const c = patchOffer(g).find((c) => c.uid === uid);
      if (!c) return false;
      g.cash -= 3;
      c.up = true;
      desc += " · " + CARDS[c.id].name;
      break;
    }
    case "recoverCard": {
      const d = recoveredCard(g);
      newCard(g, d.id);
      desc += " · " + d.name;
      break;
    }
    case "sellBox":
      pay(g, 4);
      break;
    case "sellBearing":
      pay(g, 4);
      addTrace(g, 2);
      break;
    case "manifest":
      pay(g, 6);
      hurt(g, 2, false);
      break;
    case "reboot":
      g.cash -= 2;
      g.spent.pop();
      break;
    case "clinic":
      g.cash -= 4;
      heal(g, 4);
      break;
    case "mapping":
      g.cash -= 3;
      g.nextNodeEffect = "mapping";
      break;
    case "quiet":
    case "buffer":
    case "voucher":
      g.nextNodeEffect = op;
      break;
    case "heal3":
      heal(g, 3);
      break;
    case "clearPing":
      hurt(g, 3, false);
      g.pings--;
      break;
    case "rarePing": {
      g.pings++;
      g.pingDeals++;
      const id = rareOffer(g, true).id;
      newCard(g, id);
      desc += " · " + CARDS[id].name;
      break;
    }
    case "burnTrace":
      hurt(g, 2, false);
      g.trace = Math.max(0, g.trace - 4);
      break;
    case "scrub":
      g.trace = Math.max(0, g.trace - 2);
      break;
    case "heal2trace":
      heal(g, 2);
      addTrace(g, 2);
      break;
    case "patchStrain": {
      const c = shuffled(g, patchable(g))[0];
      c.up = true;
      hurt(g, 1, false);
      desc += " · " + CARDS[c.id].name;
      break;
    }
    case "runtime": {
      const d =
        uid === undefined ? g.drivers[0] : g.drivers.find((d) => d.uid === uid);
      if (!d) return false;
      d.time += 2;
      desc += " · " + CARDS[d.id].name;
      break;
    }
    case "cutTrace": {
      if (!removable(g).some((c) => c.uid === uid)) return false;
      const name = CARDS[card(g, uid!).id].name;
      removeCard(g, uid!);
      addTrace(g, 2);
      desc += " · " + name;
      break;
    }
    case "scout":
      g.extraDraw = 1;
      break;
  }
  g.history.push(desc);
  g.phase = "route";
  return true;
}
export function applyEdit(g: Game, op: string, uid?: number, id?: string) {
  if (g.phase !== "edit") return false;
  const kind = editKind(g);
  if ((op === "preload" || op === "pass") && requiredPick(g)) return false;
  let staged = op === "preload" ? uid : g.refit?.staged;
  if (op === "install" || op === "replace") {
    if (kind !== "draft") return false;
    if (!id || !g.offers.includes(id)) return false;
    if (op === "replace") {
      if (!replacementChoices(g).some((c) => c.uid === uid)) return false;
      removeCard(g, uid!);
    }
    const c = newCard(g, id);
    g.lastDraft = id;
    if (g.depth === NODES.length - 1) staged = c.uid;
    c.up = EXCLUSIVE[id] === g.runner && g.depth >= 3;
    g.history.push(
      (op === "replace" ? "Replaced with " : "Installed ") +
        CARDS[id].name +
        (c.up ? " +" : ""),
    );
  } else if (op === "patch") {
    if (
      kind !== "patch" ||
      (!g.freePatches && !requiredPick(g)) ||
      !patchOffer(g).some((c) => c.uid === uid)
    )
      return false;
    g.freePatches = Math.max(0, g.freePatches - 1);
    const c = card(g, uid!);
    c.up = true;
    g.history.push("Patched " + CARDS[c.id].name);
  } else if (op === "preload") {
    if (kind !== "draft" || !preloadable(g).some((c) => c.uid === uid))
      return false;
    g.history.push("Preloaded " + CARDS[card(g, uid!).id].name);
  } else if (op !== "pass") return false;
  if (kind === "draft" && op !== "install" && op !== "replace")
    delete g.lastDraft;
  if (g.refit) {
    g.refit.staged = staged;
    const counts = deckGrowth(g);
    if (counts.acquired < g.depth) {
      g.refit.step = "draft";
      g.offers = rewardPool(g);
      return true;
    }
    const scheduled =
      kind === "draft" && [2, 4, 5].includes(g.depth) && g.freePatches > 0;
    if (counts.upgraded < patchTarget(g.depth) || scheduled) {
      // If every unpatched copy is spent or installed, a fresh pick makes a
      // patch possible without removing or modifying a resident Driver.
      if (patchable(g).length) {
        g.refit.step = "patch";
        g.offers = [];
        return true;
      }
      if (counts.upgraded < patchTarget(g.depth)) {
        g.refit.step = "draft";
        g.offers = rewardPool(g);
        return true;
      }
    }
    delete g.refit;
  }
  enterNode(g, staged);
  return true;
}
