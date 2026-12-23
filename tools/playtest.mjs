import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
// Repeatable balance checks. Requires Node 24+. Run from any directory:
// node tools/playtest.mjs --seeds 20 --seed 731 --policy both
import { CARDS, CARD_ROLLS, EXCLUSIVE, RUNNERS, DRAFT_PARTNERS } from "../src/content.ts";
import { effectsOf } from "../src/effect-art.ts";
import { rollBranches } from "../src/queue-forecast.ts";
import { EVENTS, NODES, MINI_BOSSES, FINAL_BOSSES, ROOT_PROFILES, rootProfile } from "../src/missions.ts";
import { GEAR, LOADOUTS, MILESTONES } from "../src/gear.ts";
import { equipmentPool, emptyProfile } from "../src/progression.ts";
import {
  runnerLimits,
  PATCH_PRICE,
  alive,
  applyEdit,
  alternateSignature,
  exchangeSignature,
  EXCHANGE_PRICE,
  applyEvent,
  buyHardware,
  buyPatch,
  card,
  createGame,
  enqueue,
  equipRig,
  eventReason,
  execute,
  interlock,
  intent,
  overloadCost,
  patchOffer,
  editKind,
  requiredPick,
  replacementChoices,
  deckGrowth,
  preview,
  protectedLocks,
  removable,
  selectRoute,
  prepareRig,
  takeClear,
  serviceReason,
  takeService,
  vaultOffers,
  node,
  usedSlots,
  validTargets,
  routeOptions,
} from "../src/engine.ts";

const args = process.argv.slice(2);
function option(flag, fallback) {
  const index = args.indexOf(flag);
  return index < 0 ? fallback : args[index + 1];
}
const bossPair = option("--boss-pair", "first");
const rosters = new Map([
  ["first", ["arbiter", "pylon"]],
  ["second", ["undertow", "choir"]],
  ["third", ["pendulum", "crown"]],
  ["fourth", ["votive", "furnace"]],
  ["fifth", ["clamp", "janus"]],
  ["sixth", ["vise", "pylon"]],
  ["seventh", ["purger", "choir"]],
]);
if (!rosters.has(bossPair)) throw Error("Unknown --boss-pair. Use first through seventh.");
const miniBoss = option("--mini-boss", rosters.get(bossPair)[0]);
const finalBoss = option("--root-boss", rosters.get(bossPair)[1]);
if (!MINI_BOSSES.includes(miniBoss) || !FINAL_BOSSES.includes(finalBoss))
  throw Error("Unknown boss ID. Check MINI_BOSSES and FINAL_BOSSES in missions.ts");
const seeds = Number(option("--seeds", 12));
const initialSeed = Number(option("--seed", 731));
const policy = option("--policy", "both");
const runnerOption = option("--runner", "all");
const buildPolicy = option("--build", "mixed");
// Opt-in controls for the Corpo pressure study. Keep the historical pilot
// available for paired comparisons, including on the other classes.
const corpoDefense = option("--corpo-defense", "normal");
if (!["normal", "brace", "both"].includes(corpoDefense))
  throw Error("Use --corpo-defense normal|brace|both");
const defenseStudy = g => g.runner === "corpo" && buildPolicy === "pressure";
// Matched run experiments. Override only the first actual draft, keeping
// its install/replace decision, replacement target and subsequent rewards.
const firstDraft = option("--first-draft", "");
const auditOnly = option("--audit-only", "").split(",").filter(Boolean);
const customDeck = option("--starter-deck", "");
if (customDeck) {
  const ids = customDeck.split(",");
  if (!RUNNERS[runnerOption] || ids.some(id => !CARDS[id] ||
      (EXCLUSIVE[id] && EXCLUSIVE[id] !== runnerOption))) throw Error("Invalid starter");
  RUNNERS[runnerOption].deck = ids;
}
const legacyDraft = args.includes("--legacy-draft");
const rankOption = option("--rank", "0");
const poolOption = option("--pool", "fresh");
const shopOption = option("--shop", "mixed");
const preferredGear = option("--prefer-gear", "");
const tactic = option("--tactic", "balanced");
const cachePlan = option("--cache-plan", "normal");
if (!["normal", "hold", "pair", "root", "pair-root"].includes(cachePlan))
  throw Error("Use --cache-plan normal|hold|pair|root|pair-root");
const stops = option("--stops", "live");
if (!["live", "standard", "replace", "extra", "limited"].includes(stops))
  throw Error("Use --stops live|standard|replace|extra|limited");
const forecastSlotLimit = args.includes("--no-overload") ? 3 : 4;
if (
  !Number.isInteger(seeds) ||
  seeds < 1 ||
  !Number.isInteger(initialSeed) ||
  !["both", "quick", "deliberate", "random", "gate-first"].includes(policy) ||
  !(runnerOption === "all" || runnerOption in RUNNERS) ||
  ![
    "mixed",
    "random",
    "scouted",
    "draft",
    "signature",
    "patch",
    "none",
    "breach",
    "pressure",
    "gamble",
  ].includes(buildPolicy) ||
  (buildPolicy === "gamble" && runnerOption !== "underground") ||
  !["0", "1", "2", "all"].includes(rankOption) ||
  !["fresh", "all"].includes(poolOption) ||
  !["mixed", "closed"].includes(shopOption) ||
  (preferredGear && GEAR[preferredGear]?.slot !== "field") ||
  !["balanced", "breach", "purge", "root-purge", "purge-only"].includes(tactic)
) {
  throw Error(
    "Use --seeds <positive integer> --seed <integer> --policy both|quick|deliberate|random|gate-first --runner all|corpo|underground|specops|biohacker --build mixed|random|scouted|draft|signature|patch|none|breach|pressure|gamble (Underground) --rank 0|1|2|all --pool fresh|all --shop mixed|closed --tactic balanced|breach|purge|root-purge|purge-only [--corpo-defense normal|brace|both] [--cache-plan normal|hold|pair|root|pair-root] [--prefer-gear <field ID>] [--fixed-route] [--main-route] [--exact-rolls] [--focused-draft] [--legacy-draft] [--paired-decisions] [--run-details] [--first-draft <field ID>] [--starter-deck <ids>] [--audit-cards --audit-only <ids>] [--no-overload] [--no-breach-rig] [--checkpoints] [--boss-pair first|second|third|fourth|fifth|sixth|seventh] [--mini-boss <id>] [--root-boss <id>] [--compare-final] [--json]",
  );
}
const runners = runnerOption === "all" ? Object.keys(RUNNERS) : [runnerOption];
const policies = policy === "both" ? ["quick", "deliberate"] : [policy];
const ranks = rankOption === "all" ? [0, 1, 2] : [Number(rankOption)];
const profile = emptyProfile();
if (poolOption === "all") profile.goals = MILESTONES.map((m) => m.id);
const fieldPool = equipmentPool(profile);
const emptyCounts = () => Object.create(null);
function bump(counts, key, increment = 1) {
  counts[key] = (counts[key] || 0) + increment;
}
export function die(seed) {
  // Independent random stream for the playtester. Never consult the game's RNG.
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return state / 4294967296;
  };
}
function noiseSort(list, weight, random, noise) {
  return list
    .map((item) => ({ item, k: weight(item) + noise * random() }))
    .sort((a, b) => b.k - a.k)
    .map((x) => x.item);
}
function threat(g, f) {
  const m = intent(g, f);
  const traceRisk =
    (g.pings * runnerLimits(g.runner).trace + g.trace) /
    (runnerLimits(g.runner).trace * 3);
  const strainRisk = g.strain / runnerLimits(g.runner).strain;
  if (FINAL_BOSSES.includes(f.id)) return 4.2;
  if (f.id === "warden") return 2.8;
  if (m.kind === "trace")
    return 1.4 + (g.tags + m.n) * (0.18 + traceRisk * 0.6);
  if (m.kind === "hit")
    return 1.2 + m.n * (m.times || 1) * (0.2 + strainRisk * 0.65);
  if (m.kind === "leech" || m.kind === "mirror" || m.kind === "drain")
    return 1.9 + strainRisk;
  if (m.kind === "spawn" || m.kind === "amp") return 2.1;
  return 1.2;
}
// These policies choose from the ordinary draft, removal and patch offers.
const deckPreferences = {
  breach: {
    corpo: ["escrow", "pawnadvance", "castlerook"],
    underground: ["lever", "afterimage", "overprint"],
    specops: ["dividend", "harness", "smoke"],
    biohacker: ["bloodkey", "sutures", "respire"],
  },
  pressure: {
    corpo: ["proxyrevolver", "knightfork", "chessblade", "settlement"],
    underground: ["backbeat", "imprint", "sideband"],
    specops: ["rangefinder", "burst", "spotweld", "executioner"],
    biohacker: ["caustic", "spore", "bloom", "mitosis", "biopsy"],
  },
};
// Combo decks need distinct pieces. Spec Ops also gets value from repeated
// gate commands with Pulse Guard. Blood Key remains useful in multiples,
// so Biohacker keeps its existing scoring.
const breachSupport = {
  underground: ["repeat", "sideband"],
  corpo: ["cutout", "repeat"],
  specops: ["burst", "repeat"],
};
export function breachFit(g, c, legacy = false) {
  const core = deckPreferences.breach[g.runner].includes(c.id);
  const support = breachSupport[g.runner];
  if (legacy || !support)
    return (core ? 4 : 0) + (effectsOf(c.id, c.up).includes("locks") ? 2 : 0);

  // An offer has no uid. For patches and removals, exclude the card itself.
  const first = !g.deck.some(
    (x) => x.id === c.id && x.uid !== c.uid && !g.spent.includes(x.uid),
  );
  if (first && support.includes(c.id)) return 2;
  const gate = g.runner === "specops" && effectsOf(c.id, c.up).includes("locks");
  return (first && core ? 2 : 0) + Number(gate);
}
function deckFit(g, c) {
  if (buildPolicy === "breach") return breachFit(g, c, legacyDraft);
  if (buildPolicy === "gamble") {
    if (c.id === "loadedcache")
      return g.deck.some((x) => x.id === c.id && !g.spent.includes(x.uid))
        ? 5
        : 10;
    if (c.id === "badsector") return 7;
    if (["lever", "counterfeit", "repeat", "imprint"].includes(c.id)) return 4;
    return 0;
  }
  if (
    buildPolicy === "scouted" &&
    (g.depth > NODES.length - 2 ||
      (g.depth === NODES.length - 2 && g.phase === "edit"))
  ) {
    // All inputs are on the scouting panel or the player's own deck screen.
    const profile = rootProfile(g.seed, g.finalBoss);
    const counters = ROOT_PROFILES[profile].answers;
    const ready = g.deck.filter((card) => !g.spent.includes(card.uid));
    const fits = ready.some(
      (card) =>
        DRAFT_PARTNERS[card.id]?.includes(c.id) ||
        DRAFT_PARTNERS[c.id]?.includes(card.id),
    );
    const effect = effectsOf(c.id, c.up);
    const direct =
      counters.includes(c.id) ||
      (profile === "shell"
        ? effect.includes("corruption") ||
          ["proxyrevolver", "slug"].includes(c.id)
        : profile === "choir" ? effect.includes("buffer") || effect.includes("corruption")
        : effect.includes("mask") || c.id === "cutout");
    return (direct ? 3 : 0) + (fits ? 1.5 : 0);
  }
  if (defenseStudy(g) && corpoDefense === "both" && ["brace", "indemnity"].includes(c.id))
    return 6; // Match the synergy and direct-damage bonuses of a core attack.
  const plan = deckPreferences[buildPolicy];
  if (!plan) return 0;
  const effects = effectsOf(c.id, c.up);
  return (
    (plan[g.runner].includes(c.id) ? 4 : 0) +
    Number(effects.some((k) => ["damage", "corruption", "fault"].includes(k))) * 2
  );
}
function cardValue(g, c) {
  if (defenseStudy(g) && corpoDefense === "brace" && c.id === "brace") return 9;
  if (buildPolicy === "random") return 0;
  const def = CARDS[c.id];
  const base =
    {
      crack: 2.6,
      ram: 3,
      jab: 3.2,
      brace: 2.7,
      mask: 2.5,
      repeat: 4,
      lever: 3.8,
      quietoffice: 2,
      loopdeck: 2.1,
      rangefinder: 2.4,
      residue: 2.6,
      plate: 2.7,
      limiter: 2.2,
      wash: 2,
      audit: 2.8,
      filing: 2.8,
      splice: 2.8,
      mark: 2.7,
      burst: 4.2,
      spore: 3.9,
      culture: 2.8,
      discharge: 2.5,
      cutout: 3.1,
      echo: 2,
      forkshot: 3.5,
      caustic: 3.7,
      bloodkey: 3.8,
      proxy: 3.4,
      afterimage: 3.7,
      pierce: 3.5,
      graft: 2.8,
    }[c.id] ?? 4.2;
  return (
    base +
    deckFit(g, c) +
    (def.group === RUNNERS[g.runner].name ? 0.5 : 0) +
    (c.up ? 1.1 : 0) -
    (g.deck.filter((other) => other.id === c.id).length > 1 ? 0.5 : 0)
  );
}
function weakCard(g, random, cards = removable(g)) {
  return noiseSort(
    cards,
    (c) =>
      buildPolicy !== "random" && g.spent.includes(c.uid)
        ? 4
        : -cardValue(g, c),
    random,
    0.5,
  )[0];
}
function gearValue(g, id) {
  const values = {
    filter: 2.1,
    ceramic: 3.1,
    credit: Math.max(0, 4 - g.depth * 0.68),
    socket: 1.55,
    coilpack: 3.1,
    lockpick: 2.7,
    lens: 3.5,
    bandage: 3.25,
    reserve: 3.6,
    archivekey: Math.max(0.55, 3.55 - g.depth * 0.55),
  };
  const synergy = {
    corpo: { filter: 0.6, ceramic: 0.4 },
    underground: { lockpick: 0.7, coilpack: 0.4 },
    specops: { lens: 0.8, filter: 0.3 },
    biohacker: { socket: 0.5, filter: 0.45 },
  }[g.runner];
  return values[id] + (synergy[id] || 0);
}
function chooseRig(g, rank, random, stats) {
  prepareRig(g, rank, fieldPool);
  const n = LOADOUTS[g.runner].picks;
  const picks = noiseSort(
    g.kitOffers,
    (id) => gearValue(g, id) + (preferredGear === id ? 100 : 0),
    random,
    3.4,
  ).slice(0, n);
  if (!equipRig(g, picks)) throw Error("Rejected loadout");
  if (args.includes("--no-breach-rig"))
    g.gear = g.gear.filter((id) => id !== "breachrig");
  for (const id of picks) bump(stats.startingGear, id);
  return picks;
}
function shop(g, random, stats) {
  if (shopOption === "closed") return;
  if (stops === "limited" && g.depth === 3) return;
  const purchased = [];
  // Sometimes save for an unaffordable favourite instead of buying a marginal piece.
  const affordable = g.shop.filter(
    (id) => !g.gear.includes(id) && g.cash >= GEAR[id].price,
  );
  const pick = noiseSort(affordable, (id) => gearValue(g, id), random, 1.8)[0];
  let preferHardware = pick && random() < (g.depth < 4 ? 0.68 : 0.44);
  if (pick && g.cash >= GEAR[pick].price + PATCH_PRICE) preferHardware = true;
  if (preferHardware && buyHardware(g, pick))
    purchased.push([pick, GEAR[pick].price]);
  const best = noiseSort(
    patchOffer(g),
    (c) =>
      cardValue(g, c) +
      (buildPolicy !== "random" &&
      ["crack", "ram", "burst", "spore"].includes(c.id)
        ? 0.8
        : 0),
    random,
    1.5,
  )[0];
  if (
    best &&
    g.cash >= PATCH_PRICE &&
    (g.depth >= 4 || random() < 0.73) &&
    buyPatch(g, best.uid)
  )
    purchased.push(["paidPatch", PATCH_PRICE]);
  if (!purchased.length && pick && random() < 0.42 && buyHardware(g, pick))
    purchased.push([pick, GEAR[pick].price]);
  for (const [id, price] of purchased) {
    bump(stats.purchases, id);
    stats.spend += price;
  }
}
export function chooseEdit(g, random) {
  const weak = weakCard(g, random, replacementChoices(g));
  const patch = noiseSort(
    editKind(g) === "patch" && (g.freePatches || requiredPick(g))
      ? patchOffer(g)
      : [],
    (c) =>
      cardValue(g, c) +
      (buildPolicy !== "random" &&
      ["crack", "ram", "burst", "spore", "forkshot", "afterimage"].includes(
        c.id,
      )
        ? 1
        : 0),
    random,
    2,
  )[0];
  const fieldChoice = noiseSort(
    args.includes("--focused-draft")
      ? g.offers.filter((id) => deckFit(g, { id, up: false }) > 0)
      : g.offers,
    (id) => cardValue(g, { id, up: false }),
    random,
    1.9,
  );
  const offered =
    (buildPolicy === "signature" &&
      fieldChoice.find((id) => EXCLUSIVE[id] === g.runner)) ||
    fieldChoice[0];
  const x = random();
  let op, uid, id;
  if (buildPolicy === "none") {
    op = "pass";
  } else if (buildPolicy === "patch") {
    op = patch ? "patch" : "pass";
    uid = patch?.uid;
  } else if (
    (buildPolicy === "draft" || buildPolicy === "signature") &&
    offered
  ) {
    op = weak && x < 0.6 ? "replace" : "install";
    id = offered;
    if (op === "replace") uid = weak.uid;
  } else if (patch && (x < 0.36 || !offered)) {
    op = "patch";
    uid = patch.uid;
  } else if (x < 0.77 && offered && weak) {
    op = "replace";
    uid = weak.uid;
    id = offered;
  } else if (offered) {
    op = "install";
    id = offered;
  } else {
    op = "pass";
  }
  if (op === "pass" && requiredPick(g)) {
    if (editKind(g) === "patch") return { op: "patch", uid: patch.uid };
    return { op: "install", id: offered ?? g.offers[0] };
  }
  return { op, uid, id };
}
export function wantsExchange(g) {
  if (
    !["pressure", "breach", "gamble"].includes(buildPolicy) ||
    g.cash < EXCHANGE_PRICE ||
    shopOption === "closed"
  )
    return false;
  const quote = alternateSignature(g);
  if (!quote) return false;
  const fit = (id) => deckFit(g, { id, up: false });
  return fit(quote.next) > Math.max(...g.offers.map(fit));
}
function compareFinalOffers(g, kind, stats) {
  const wins = g.offers.map((id) => {
    const fork = structuredClone(g);
    if (!applyEdit(fork, "install", undefined, id))
      throw Error("Final library rejected offered card");
    const decisions = die((g.seed ^ 0x7d1b32a9) >>> 0);
    while (fork.phase === "edit") {
      const { op, uid, id: pick } = chooseEdit(fork, decisions);
      if (!applyEdit(fork, op, uid, pick))
        throw Error("Invalid follow-up edit");
    }
    const usage = { cards: emptyCounts(), uses: emptyCounts() };
    while (fork.phase === "fight") {
      plan(fork, kind, decisions, usage);
      execute(fork);
    }
    return Number(fork.phase === "won");
  });
  const won = wins.reduce((a, b) => a + b, 0);
  const probe = (stats.finalOfferTest ??= {
    libraries: 0,
    allWin: 0,
    allLose: 0,
    dependsOnPick: 0,
  });
  probe.libraries++;
  if (won === 0) probe.allLose++;
  else if (won === wins.length) probe.allWin++;
  else probe.dependsOnPick++;
}
function edit(g, random, stats, kind) {
  if (g.offers.some((id) => EXCLUSIVE[id] && EXCLUSIVE[id] !== g.runner))
    throw Error("Other class’s exclusive was offered");
  for (const offer of g.offers) bump(stats.offeredCards, offer);
  if (wantsExchange(g) && exchangeSignature(g)) {
    bump(stats.purchases, "signatureExchange");
    bump(
      stats.offeredCards,
      g.offers.find((id) => EXCLUSIVE[id]),
    );
    stats.spend += EXCHANGE_PRICE;
  }
  shop(g, random, stats);
  if (
    args.includes("--compare-final") &&
    g.depth === NODES.length - 1 &&
    g.offers.length
  )
    compareFinalOffers(g, kind, stats);
  const choice = chooseEdit(g, random);
  const { op, uid } = choice;
  let id = choice.id;
  if (firstDraft && id && !stats.firstDraftDone) {
    if (CARDS[firstDraft]?.tier !== "field" ||
        (EXCLUSIVE[firstDraft] && EXCLUSIVE[firstDraft] !== g.runner))
      throw Error("Invalid first draft for " + g.runner);
    if (!g.offers.includes(firstDraft))
      g.offers[g.offers.indexOf(id)] = firstDraft;
    id = firstDraft;
    stats.firstDraftDone = true;
  }
  if (!applyEdit(g, op, uid, id)) throw Error("Rejected edit " + op);
  bump(stats.edits, op);
  if (id) {
    bump(stats.draftedCards, id);
    bump(stats.draftClass, EXCLUSIVE[id] ? "exclusive" : "shared");
  }
}
function encounter(g, random, stats) {
  const event = EVENTS.find((e) => e.id === g.eventId);
  const score = {
    heal3: Math.min(g.strain, 3) * 1.25,
    clearPing: g.pings === 2 && g.strain < 8 ? 6 : 1.6,
    rarePing: g.pings === 0 && g.depth <= 4 ? 4.8 : 0.25,
    burnTrace: Math.min(g.trace, 4) * 0.84 - g.strain * 0.13,
    scrub: Math.min(g.trace, 2) * 0.95,
    heal2trace: Math.min(g.strain, 2) * 1.32 - g.pings * 0.28,
    benchPatch: 2.9,
    mapping: 3.4,
    recoverCard: 2.4,
    sellBox: 2.1,
    voucher: 2.5,
    quiet: 2,
    buffer: 2,
    reboot: 2.3,
    clinic: Math.min(4, g.strain),
    sellBearing: 1.4,
    manifest: g.strain < 3 ? 1.8 : 0.1,
    runtime: 1.9,
    cutTrace: g.deck.length > 9 ? 2.45 : 0.3,
    scout: 1.2,
    leave: 0.35,
  };
  const options = event.choices.filter((c) => !eventReason(g, c.op));
  const choice = noiseSort(options, (c) => score[c.op] || 0, random, 1.3)[0];
  const target =
    choice.op === "benchPatch"
      ? patchOffer(g)[0]?.uid
      : choice.op === "cutTrace"
        ? weakCard(g, random)?.uid
        : choice.op === "runtime"
          ? g.drivers[0]?.uid
          : undefined;
  if (!applyEvent(g, choice.op, target))
    throw Error("Rejected event " + choice.op);
  bump(stats.events, choice.op);
}
// A nine-stop route still has six fights. Separate service randomness keeps
// the shop stock from advancing the combat and reward streams.
function playService(g, stats) {
  const score = (op) => {
    if (op.startsWith("gear-"))
      return shopOption === "closed" ? 0 : 5 + gearValue(g, op.slice(5));
    if (op === "scrub") return Math.min(2, g.trace);
    if (op === "reboot") return 2;
    if (op === "benchPatch") return 1.5;
    if (op === "mapping") return 1.4;
    if (op === "quiet") return g.pings > 0 ? 1.2 : 0.8;
    if (op === "buffer") return g.strain > 4 ? 1.2 : 0.8;
    return 1;
  };
  const pick =
    g.services[g.depth].offers
      .filter((id) => !serviceReason(g, id) && score(id) > 0)
      .sort((a, b) => score(b) - score(a))[0] ?? "leave";
  const target = pick === "benchPatch" ? patchOffer(g)[0].uid : undefined;
  const before = g.cash;
  if (!takeService(g, pick, target)) throw Error("Rejected map stop");
  stats.spend += before - g.cash;
  bump((stats.services ??= {}), pick);
  if (pick.startsWith("gear-")) bump(stats.purchases, pick.slice(5));
}
function serviceStop(g, stats) {
  const counts = (stats.services ??= {});
  const random = die(g.seed ^ Math.imul(g.depth, 0x9e3779b9));
  if (g.depth === 3) {
    const stock = noiseSort(
      g.fieldPool.filter((id) => !g.gear.includes(id)),
      () => 0,
      random,
      1,
    ).slice(0, 3);
    const pick = noiseSort(
      stock.filter((id) => GEAR[id].price <= g.cash),
      (id) => gearValue(g, id),
      random,
      1.8,
    )[0];
    if (pick && shopOption !== "closed") {
      const previous = g.shop;
      g.phase = "edit";
      g.shop = stock;
      if (!buyHardware(g, pick)) throw Error("Invalid merchant purchase");
      g.shop = previous;
      stats.spend += GEAR[pick].price;
      bump(stats.purchases, pick);
      bump(counts, "hardware");
    } else bump(counts, "passedMerchant");
    g.phase = "route";
    return;
  }
  const choices =
    stops === "limited"
      ? g.depth === 1
        ? ["scrub", "scout"]
        : ["benchPatch", "reboot"]
      : g.depth === 1
        ? ["heal3", "scrub"]
        : ["clinic", "reboot"];
  const available = choices.filter((op) => !eventReason(g, op));
  const score = (op) => {
    if (op === "scout") return 1;
    if (op === "benchPatch") return 1.5;
    if (op === "scrub") return Math.min(2, g.trace);
    if (op === "reboot") return 2;
    return Math.min(g.strain, op === "clinic" ? 4 : 3);
  };
  const pick = available.sort((a, b) => score(b) - score(a))[0];
  if (!pick || !score(pick)) {
    bump(counts, "passedContact");
    g.phase = "route";
    return;
  }
  const previous = g.eventId;
  g.eventId = EVENTS.find((e) => e.choices.some((c) => c.op === pick)).id;
  g.phase = "event";
  const target = pick === "benchPatch" ? patchOffer(g)[0].uid : undefined;
  if (!applyEvent(g, pick, target)) throw Error("Invalid contact choice");
  g.eventId = previous;
  bump(counts, pick);
}
function route(g, random, stats) {
  const options = routeOptions(g).filter(
    (n) => !args.includes("--main-route") || !n.vault,
  );
  const preferences = {
    corpo: ["uplink", "ledger", "spotter"],
    underground: ["fork", "mirror", "sentry"],
    specops: ["warden", "coil", "fork"],
    biohacker: ["warden", "bulwark", "leech"],
  }[g.runner];
  const route = args.includes("--fixed-route")
    ? options[Math.floor(random() * options.length)]
    : noiseSort(
        options,
        (n) => n.foes.filter((x) => preferences.includes(x)).length * 0.65,
        random,
        3.8,
      )[0];
  if (!selectRoute(g, route.id)) throw Error("Rejected route");
  bump(stats.routes, route.id);
}
function routeDistance(g) {
  const live = alive(g);
  if (!live.length || g.gate === 0) return 0;
  let all = 0,
    blocking = 0;
  for (const f of live) {
    const hp = Math.max(
      0.3,
      f.hp - Math.min(f.hp, f.rot) * 0.65 - Math.min(f.fault, 2) * 0.25,
    );
    all += hp;
    if (FINAL_BOSSES.includes(f.id) || f.id === "warden")
      blocking += Math.max(0, hp - Math.floor(f.max / 2));
  }
  // Completing either path releases the node. Assume roughly equivalent
  // chances of finding 1.6 hit / 1.25 lock removal in a command slot.
  const attack = all / 1.6,
    breach = g.gate / 1.25 + blocking / 1.6,
    closest = Math.min(attack, breach);
  if (tactic === "breach") return closest * 0.25 + breach * 0.75;
  if (tactic === "purge-only") return attack;
  // Keep the entire run (including the last draft) paired with balanced
  // until the final encounter. Gate exits remain legal in both modes.
  if (tactic === "purge" || (tactic === "root-purge" && g.depth === NODES.length - 1))
    return closest * 0.25 + attack * 0.75;
  return closest;
}
function danger(g) {
  const hp = g.strain / (runnerLimits(g.runner).strain - 1);
  const p =
    (g.pings * runnerLimits(g.runner).trace + g.trace) /
    (runnerLimits(g.runner).trace * 3 - 1);
  return 6.5 * hp + 10 * hp ** 3 + 6 * p + 9 * p ** 3;
}
function outcome(before, after, actions) {
  if (after.phase === "lost") return -10000;
  if (after.phase === "won") return 10000 - danger(after);
  let value =
    (routeDistance(before) - routeDistance(after)) * 2.4 +
    danger(before) -
    danger(after);
  const live = new Map(alive(after).map((f) => [f.uid, f]));
  for (const f of alive(before)) {
    const next = live.get(f.uid);
    if (!next) value += threat(before, f) * 0.72;
    else {
      value += (Math.max(0, f.hp - next.hp) / f.max) * threat(before, f) * 0.6;
      value += Math.min(next.hp, next.rot) * 0.19;
      value += Math.min(next.hp, next.fault) * 0.1;
    }
  }
  if (after.phase === "clear") value += 5 + (after.lastArchive ? 0.65 : 0);
  const remainingTurns = Math.min(7, (NODES.length - 1 - before.depth) * 2 + 1);
  const residual = after.drivers.reduce(
    (v, d) => v + Math.min(d.time, remainingTurns) * 0.2,
    0,
  );
  value += residual - 0.2 * after.tags;
  // Saving a Driver for a harder layer is useful even if unused actions are free.
  value -=
    actions.filter((a) => CARDS[card(before, a.uid).id].kind === "Driver")
      .length * 0.14;
  return value;
}
function targetsFor(g, c, mode, preferred, random) {
  const allowed = validTargets(g, c);
  if (allowed.length <= 1) return allowed[0];
  if (mode === "gate" && allowed.includes("gate")) return "gate";
  if (allowed.includes(preferred) && random() < 0.83) return preferred;
  const foes = allowed.filter((key) => typeof key === "number");
  return foes[Math.floor(random() * foes.length)] ?? allowed[0];
}
// These baselines commit one queue without simulating any candidate.
function unforecastQueue(g, kind, random) {
  const gateFirst = kind === "gate-first";
  const openGate = gateFirst && g.gate > protectedLocks(g);
  const foes = alive(g);
  const targetFoe =
    gateFirst &&
    [...foes].sort((a, b) => interlock(b) - interlock(a) || a.hp - b.hp)[0];
  const remaining = noiseSort(
    g.hand.map((uid) => card(g, uid)),
    () => 0,
    random,
    1,
  );
  const actions = [];
  let slots = 3;
  let previous;
  while (slots > 0) {
    const legal = remaining.filter(
      (c) =>
        CARDS[c.id].cost <= slots &&
        (!gateFirst ||
          CARDS[c.id].kind !== "Operator" ||
          previous === "Command"),
    );
    if (!legal.length) break;
    const c =
      (gateFirst &&
        legal.find((c) =>
          effectsOf(c.id, c.up).includes(openGate ? "locks" : "damage"),
        )) ||
      legal[0];
    const targets = validTargets(g, c);
    const target =
      openGate && targets.includes("gate")
        ? "gate"
        : targetFoe && targets.includes(targetFoe.uid)
          ? targetFoe.uid
          : targets[Math.floor(random() * targets.length)];
    actions.push({ uid: c.uid, target });
    remaining.splice(remaining.indexOf(c), 1);
    slots -= CARDS[c.id].cost;
    previous = CARDS[c.id].kind;
  }
  return actions;
}
// Timing experiments score the same candidate queues using visible cards only.
// The middle-roll pilot otherwise never sees the value of a Cache reroll.
function cacheAdjustment(g, actions) {
  if (cachePlan === "normal" || g.runner !== "underground") return 0;
  const install = actions.findIndex(a => card(g, a.uid).id === "loadedcache");
  if (install < 0) return 0;
  const paired = actions.some((a, i) =>
    i > install && CARD_ROLLS[card(g, a.uid).id]?.timing === "execute"
  );
  if (g.depth < NODES.length - 1) {
    if (cachePlan === "hold" || (cachePlan.startsWith("pair") && !paired))
      return -Infinity;
  } else if (cachePlan.endsWith("root") && !g.drivers.some(d => d.id === "loadedcache")) {
    return paired ? 1.5 : 0.65;
  }
  return 0;
}
function forecastQueue(g, kind, random) {
  const roster = alive(g);
  const hand = g.hand.map((uid) => card(g, uid));
  const priority = noiseSort(
    roster,
    (f) => threat(g, f) - f.hp * 0.19,
    random,
    0.65,
  );
  const modes = ["class", "gate", "attack", "defend"];
  const variant = kind === "quick" ? 8 : 36;
  let best = [],
    bestScore = -Infinity;
  const visited = new Set();
  function consider(actions, slots) {
    const key = actions.map((a) => a.uid + ":" + a.target).join(",");
    if (visited.has(key)) return;
    visited.add(key);
    // The preview API also prepares the next hand. outcome() reads only public
    // effects of THIS cycle: it never reads the new hand, card order or RNG.
    g.queue = actions;
    g.over = slots > 3;
    let score = 0;
    if (args.includes("--exact-rolls")) {
      for (const { result, probability } of rollBranches((draw) =>
        preview(g, draw),
      ))
        score += probability * outcome(g, result, actions);
    } else
      score = outcome(
        g,
        preview(g, () => 1),
        actions,
      );
    score += cacheAdjustment(g, actions);
    if (score > bestScore) {
      bestScore = score;
      best = actions;
    }
  }
  consider([], 0);
  for (let n = 0; n < variant; n++) {
    const mode = modes[n % modes.length];
    const preferred =
      n < 4
        ? priority[0].uid
        : priority[Math.floor(random() * priority.length)].uid;
    const cards = noiseSort(
      hand,
      (c) => {
        const def = CARDS[c.id];
        let weight = 0;
        if (mode === "class" && def.group === RUNNERS[g.runner].name)
          weight += 2;
        if (mode === "gate" && ["hybrid", "gate"].includes(def.target))
          weight += 3;
        if (mode === "attack" && ["attack", "corrupt"].includes(def.mark))
          weight += 2.5;
        if (mode === "defend" && ["guard", "cloak"].includes(def.mark))
          weight += 1.9;
        if (c.id === "mark" || c.id === "spore") weight += 0.7;
        if (def.kind === "Driver") weight += 0.4;
        return weight;
      },
      random,
      n < 4 ? 1.5 : 5,
    );
    let actions = [],
      slots = 0,
      prev;
    const firstOperator = cards.find((c) => CARDS[c.id].kind === "Operator");
    let heldOperator;
    for (let i = 0; i < cards.length + 1; i++) {
      let c = cards[i];
      if (prev && CARDS[prev.id].kind === "Command" && heldOperator) {
        c = heldOperator;
        heldOperator = undefined;
        i--;
      }
      if (!c || actions.some((a) => a.uid === c.uid)) continue;
      const def = CARDS[c.id];
      if (
        def.kind === "Operator" &&
        (!prev || CARDS[prev.id].kind !== "Command")
      ) {
        if (c.uid === firstOperator?.uid) heldOperator = c;
        continue;
      }
      if (
        slots + def.cost > forecastSlotLimit ||
        (slots + def.cost > 3 &&
          g.strain + overloadCost(g) >= runnerLimits(g.runner).strain)
      )
        continue;
      const target = targetsFor(g, c, mode, preferred, random);
      if (tactic === "purge-only" && target === "gate") continue;
      slots += def.cost;
      actions = [...actions, { uid: c.uid, target }];
      prev = c;
      consider(actions, slots);
    }
  }
  return best;
}
export function plan(g, kind, random, stats) {
  const best =
    kind === "random" || kind === "gate-first"
      ? unforecastQueue(g, kind, random)
      : forecastQueue(g, kind, random);
  g.queue = [];
  g.over = true;
  for (const a of best)
    if (!enqueue(g, a.uid, a.target)) throw Error("Generated illegal queue");
  g.over = usedSlots(g) > 3;
  if (g.over) bump(stats.uses, "overload");
  for (const a of best) {
    const c = card(g, a.uid);
    bump(stats.cards, c.id);
    bump(stats.uses, CARDS[c.id].kind);
  }
}
function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[
    Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))
  ];
}
// Count actual resolution beats, including replays. A hand roll or a card
// that never resolved cannot give Loaded Cache a chance to trigger.
export function cacheCycle(g, detail) {
  if (!detail || g.runner !== "underground") return;
  const copies = g.deck.filter(c => c.id === "loadedcache");
  const ready = copies.filter(c => !g.spent.includes(c.uid));
  const active = g.drivers.filter(d => d.id === "loadedcache");
  detail.cache ??= [];
  const row = detail.cache[g.depth] ??= {
    copies: copies.length, available: ready.length, carried: active.length,
    drew: false, installs: 0, cyclesActive: 0, cyclesWithRoll: 0,
    rollsWhileActive: 0, rollsWithoutCache: 0, rerolls: 0, rollsByCard: {},
  };
  if (ready.some(c => g.hand.includes(c.uid))) row.drew = true;
  let running = active.length > 0;
  let countedActive = running;
  if (running) row.cyclesActive++;
  let rolled = false;
  return (state, e) => {
    if (e.kind !== "card") return;
    if (card(state, e.uid).id === "loadedcache") {
      row.installs++;
      if (!countedActive) row.cyclesActive++;
      countedActive = true;
    }
    for (const roll of e.rolls ?? []) {
      if (!running) {
        row.rollsWithoutCache++;
        continue;
      }
      if (!rolled) row.cyclesWithRoll++;
      rolled = true;
      row.rollsWhileActive++;
      bump(row.rollsByCard, roll.id);
      if (roll.reroll) row.rerolls++;
    }
    running = state.drivers.some(d => d.id === "loadedcache");
  };
}
function cacheSummary(details) {
  const finals = details.map(r => r.cache?.[NODES.length - 1]).filter(Boolean);
  return {
    acquired: details.filter(r => r.cacheAcquired).length,
    runsWithReroll: details.filter(r => r.rerolls).length,
    totalRerolls: details.reduce((sum, r) => sum + r.rerolls, 0),
    rootEntries: finals.length,
    rootAvailable: finals.filter(c => c.available).length,
    rootPassed: finals.filter(c => c.drew && !c.cyclesActive).length,
    rootActive: finals.filter(c => c.cyclesActive).length,
    rootRolled: finals.filter(c => c.cyclesWithRoll).length,
    rootTriggered: finals.filter(c => c.rerolls).length,
    rootRerolls: finals.reduce((sum, c) => sum + c.rerolls, 0),
  };
}
// One row per installation, including a new row after a reboot. A Driver
// that hits multiple targets still contributed in just one active cycle.
function trackDrivers(g, detail) {
  if (!detail) return;
  const installs = detail.driverInstalls ??= [];
  const active = new Map(installs.filter(d => !d.spent).map(d => [d.uid, d]));
  const fired = new Set((g.driverEffects ?? []).filter(p => p.stage !== "play").map(p => p.uid));
  return {
    beat(state, e) {
      if (e.kind !== "card") return;
      const c = card(state, e.uid);
      if (CARDS[c.id].kind !== "Driver") return;
      const row = { ...c, cycles: 0, fired: 0, spent: false };
      installs.push(row);
      active.set(c.uid, row);
    },
    finish() {
      for (const p of g.driverEffects ?? []) if (p.stage === "play") fired.add(p.uid);
      for (const row of active.values()) {
        row.cycles++;
        if (fired.has(row.uid)) row.fired++;
        row.spent = !g.drivers.some(d => d.uid === row.uid);
      }
    },
  };
}
function recordCycle(g, stats, layer, detail) {
  const drivers = trackDrivers(g, detail);
  const trackCache = cacheCycle(g, detail);
  stats.breachRig.cycles++;
  const integrity = new Map(g.foes.map((f) => [f.uid, f.hp]));
  const totalTrace = () => g.pings * runnerLimits(g.runner).trace + g.trace;
  let lastTrace = totalTrace(),
    lastStrain = g.strain,
    lastBuffer = g.buffer,
    lastMask = g.mask;
  const mini = g.depth === 3 && detail?.miniEntry;
  if (mini) mini.cycles++;
  execute(g, (state, e) => {
    trackCache?.(state, e);
    drivers?.beat(state, e);
    if (mini) {
      const damage = Math.max(0, state.strain - lastStrain);
      if (e.kind === "enemy" && e.uid === state.foes[0].uid) {
        if (e.label === "Suppressed") mini.jams++;
        else {
          mini.actions++;
          mini.spentTrace += e.move.clearTrace ?? 0;
          mini.buffer += Math.max(0,lastBuffer-state.buffer);
          mini.mask += Math.max(0,lastMask-state.mask);
          mini.damage += damage;
          mini.reports += Math.max(0,totalTrace()-lastTrace);
        }
      } else if (e.kind === "enemy") mini.escorts += damage;
      else if (e.kind === "watchdog") mini.watch += damage;
      else mini.other += damage;
    }
    for (const pulse of e.gearPulses ?? []) {
      if (pulse.id !== "breachrig") continue;
      if (pulse.effect === "locks") stats.breachRig.locks -= pulse.amount;
      if (pulse.effect === "mask") stats.breachRig.mask += pulse.amount;
      if (pulse.effect === "buffer") stats.breachRig.buffer += pulse.amount;
    }
    if (detail) {
      if (e.kind === "card" && card(g, e.uid).id === "loadedcache")
        detail.installs++;
      for (const roll of e.rolls ?? []) {
        if (roll.id === "badsector") detail.sectorRolls++;
        if (roll.lowBonus) detail.bonuses++;
        if (roll.reroll) detail.rerolls++;
        if (roll.splash) detail.splashHits++;
      }
    }
    if (e.kind === "card") bump(stats.resolvedCards, card(g, e.uid).id);
    for (const f of state.foes) {
      if (f.hp < (integrity.get(f.uid) ?? f.hp)) layer.damagedDaemon = true;
      integrity.set(f.uid, f.hp);
    }
    if (e.kind === "enemy") {
      const id = g.foes.find((f) => f.uid === e.uid).id;
      const row = (stats.daemons[id] ??= {
        actions: 0,
        suppressed: 0,
        trace: 0,
        strain: 0,
        maskSpent: 0,
        bufferSpent: 0,
        lethal: 0,
      });
      if (e.label === "Suppressed") row.suppressed++;
      else row.actions++;
      row.trace += Math.max(0, totalTrace() - lastTrace);
      row.strain += Math.max(0, state.strain - lastStrain);
      row.maskSpent += Math.max(0, lastMask - state.mask);
      row.bufferSpent += Math.max(0, lastBuffer - state.buffer);
      if (
        totalTrace() > lastTrace ||
        state.strain > lastStrain ||
        state.mask < lastMask ||
        state.buffer < lastBuffer
      )
        layer.facedPressure = true;
      if (state.phase === "lost") row.lethal++;
    }
    lastTrace = totalTrace();
    lastStrain = g.strain;
    lastMask = g.mask;
    lastBuffer = g.buffer;
  });
  drivers?.finish();
}
// Swap one opening hand slot on cloned boards. Each candidate gets the
// same decision stream and draw pile, including the unmodified control.
function compareCards(g, kind, stats) {
  const index = g.seed % g.hand.length;
  const uid = g.hand[index];
  const pool = Object.values(CARDS).filter(
    (c) => (!EXCLUSIVE[c.id] || EXCLUSIVE[c.id] === g.runner) &&
      (!auditOnly.length || auditOnly.includes(c.id)),
  );
  const results = (stats.cardAudit ??= {});
  const group = (results[g.depth + 1] ??= {});
  for (const candidate of [null, ...pool]) {
    const fork = structuredClone(g);
    if (candidate) {
      const copy = card(fork, uid);
      copy.id = candidate.id;
      copy.up = args.includes("--patched-audit");
    }
    const random = die(g.seed ^ 0x7d1b32a9);
    const usage = { cards: emptyCounts(), uses: emptyCounts() };
    let played = false;
    while (fork.phase === "fight") {
      plan(fork, kind, random, usage);
      execute(fork, (_, beat) => {
        if (beat.kind === "card" && beat.uid === uid) played = true;
      });
    }
    const key = candidate?.id ?? "control";
    const row = (group[key] ??= {
      runs: 0,
      wins: 0,
      played: 0,
      turns: 0,
      strain: 0,
      trace: 0,
    });
    row.runs++;
    row.wins += Number(fork.phase !== "lost");
    row.played += Number(played);
    row.turns += fork.turns - g.turns;
    row.strain += fork.strain - g.strain;
    row.trace +=
      fork.trace -
      g.trace +
      (fork.pings - g.pings) * runnerLimits(g.runner).trace;
  }
}
function runBatch(runner, kind, rank) {
  const stats = {
    breachRig: { cycles: 0, locks: 0, mask: 0, buffer: 0 },
    edits: emptyCounts(),
    events: emptyCounts(),
    uses: emptyCounts(),
    routes: emptyCounts(),
    cards: emptyCounts(),
    depths: emptyCounts(),
    startingGear: emptyCounts(),
    winningGear: emptyCounts(),
    resolvedCards: emptyCounts(),
    daemons: emptyCounts(),
    lethalPassesAverted: 0,
    rootProfiles: {},
    gatesWithoutDamage: 0,
    gatesWithoutDamageOrPressure: 0,
    purchases: emptyCounts(),
    offeredCards: emptyCounts(),
    draftedCards: emptyCounts(),
    draftClass: emptyCounts(),
    spend: 0,
    earned: 0,
    rootBuilds: {
      count: 0,
      newTotal: 0,
      patchTotal: 0,
      minNew: null,
      minPatched: null,
    },
  };
  const wins = [],
    turns = [],
    attackWins = [],
    gateWins = [];
  const details = [];
  const prefixes = args.includes("--checkpoints")
    ? NODES.map(() => createHash("sha256"))
    : [];
  let traceDeaths = 0,
    strainDeaths = 0,
    kills = 0;
  for (let i = 0; i < seeds; i++) {
    const seed = (initialSeed + i * 1699) >>> 0,
      g = createGame(runner, seed),
      pilot = die((seed ^ 0x9e3779b9) >>> 0);
    if (firstDraft) stats.firstDraftDone = false;
    const starter = chooseRig(g, rank, die(seed ^ 0x3f0aa237), stats);
    g.miniBoss = miniBoss;
    g.finalBoss = finalBoss;
    const detail = args.includes("--run-details")
      ? {
          seed,
          starter,
          cacheAcquired: false,
          installs: 0,
          sectorRolls: 0,
          bonuses: 0,
          rerolls: 0,
          splashHits: 0,
        }
      : undefined;
    let safety = 0;
    let layer;
    while (!["won", "lost"].includes(g.phase)) {
      // In matched studies, a different number of draft offers or targets in
      // one layer must not change the pilot's sampling in every later layer.
      const phaseOffset = { route: 1, edit: 2, event: 3, clear: 4, fight: 5 }[
        g.phase
      ];
      const random = args.includes("--paired-decisions")
        ? die(
            seed ^
              Math.imul(g.depth + 1, 0x85ebca6b) ^
              Math.imul(
                (g.phase === "fight" ? g.cycle * 8 : 0) + phaseOffset,
                0xc2b2ae35,
              ),
          )
        : pilot;
      if (++safety > 250)
        throw Error("Simulation stopped after 250 phase changes");
      if (g.servicePending) {
        playService(g, stats);
        continue;
      }
      if (g.phase === "route") {
        prefixes[g.depth]?.update(
          JSON.stringify([
            seed,
            g.rng,
            g.path,
            g.strain,
            g.trace,
            g.pings,
            g.cash,
            g.deck,
            g.gear,
            g.drivers,
            g.spent,
            g.turns,
          ]) + "\n",
        );
        layer = { damagedDaemon: false, facedPressure: false };
        // Optional matched routes give build comparisons the same encounters.
        const routeRandom = args.includes("--fixed-route")
          ? die((seed + g.depth * 10039) >>> 0)
          : random;
        route(g, routeRandom, stats);
      } else if (g.phase === "edit") edit(g, random, stats, kind);
      else if (g.phase === "event") {
        const stop = stops !== "standard" && [1, 3, 5].includes(g.depth);
        if (!stop || stops === "extra") encounter(g, random, stats);
        if (stop) serviceStop(g, stats);
      } else if (g.phase === "clear") {
        const salvage =
          node(g).vault && buildPolicy !== "none"
            ? noiseSort(
                vaultOffers(g, g.depth),
                (id) => cardValue(g, { id, up: false }),
                random,
                1.9,
              )[0]
            : undefined;
        if (!takeClear(g, undefined, salvage))
          throw Error("Rejected clearance");
        if (stops !== "live" && g.servicePending) {
          delete g.services;
          delete g.servicePending;
          g.phase = "event";
        }
        if (salvage) bump(stats.edits, "vault");
      } else if (g.phase === "fight") {
        if (
          args.includes("--audit-cards") &&
          g.cycle === 1 &&
          [3, 5].includes(g.depth)
        )
          compareCards(g, kind, stats);
        if (g.depth === NODES.length - 1 && g.cycle === 1) {
          const b = stats.rootBuilds,
            c = deckGrowth(g);
          b.count++;
          b.newTotal += c.acquired;
          b.patchTotal += c.upgraded;
          b.minNew = Math.min(b.minNew ?? Infinity, c.acquired);
          b.minPatched = Math.min(b.minPatched ?? Infinity, c.upgraded);
        }
        if (detail && g.cycle === 1 && [3,5].includes(g.depth)) {
          detail[g.depth === 3 ? "miniEntry" : "rootEntry"] = {
            ...(g.depth === 3 ? {route:g.nodeId, cycles:0, actions:0, jams:0, spentTrace:0,
              buffer:0, mask:0, damage:0, reports:0, escorts:0, watch:0, other:0} : {}),
            boss:g.foes[0].id, strain:g.strain, trace:g.trace, pings:g.pings, turn:g.turns,
            gate:g.gate, gear:[...g.gear], deck:g.deck.map(c=>c.id+(c.up?"+":""))
          };
        }
        const lethalPass =
          args.includes("--audit") && preview(g).phase === "lost";
        plan(g, kind, random, stats);
        recordCycle(g, stats, layer, detail);
        if (lethalPass && g.phase !== "lost") stats.lethalPassesAverted++;
        if (g.phase === "won" || g.phase === "clear") {
          if (g.gate === 0) {
            gateWins.push(g.depth);
            if (!layer.damagedDaemon) {
              stats.gatesWithoutDamage++;
              if (!layer.facedPressure) stats.gatesWithoutDamageOrPressure++;
            }
          } else attackWins.push(g.depth);
        }
      }
      if (detail && g.deck.some((c) => c.id === "loadedcache"))
        detail.cacheAcquired = true;
    }
    if (g.activeRoot) {
      const row = (stats.rootProfiles[g.activeRoot] ??= {
        entries: 0,
        wins: 0,
        gate: 0,
        wipes: 0,
      });
      row.entries++;
      if (g.phase === "won") {
        row.wins++;
        if (g.gate === 0) row.gate++;
        else row.wipes++;
      }
    }
    turns.push(g.turns);
    if (detail)
      details.push({
        ...detail,
        earned: g.earned,
        spent: g.earned - g.cash,
        patches: g.deck.filter(c => c.up).length,
        chargedHits: detail.splashHits, // Legacy JSON field for earlier reports.
        won: g.phase === "won",
        turns: g.turns,
        route: [...g.path],
        depth: g.depth + 1,
        strain:g.strain, trace:g.trace, pings:g.pings,
        root: g.activeRoot,
        gate: g.gate,
        gateMax: g.gateMax,
        held: protectedLocks(g),
        foes: alive(g).map(({ id, hp, max, buffer }) => ({
          id,
          hp,
          max,
          buffer,
        })),
        deck: g.deck.map(({ id, up }) => ({ id, up })),
        ending: g.ending,
      });
    kills += g.kills;
    stats.earned += g.earned;
    if (
      g.gear.some((id) => !(id in GEAR)) ||
      g.cash < 0 ||
      g.cash > g.earned ||
      g.deck.some((c) => EXCLUSIVE[c.id] && EXCLUSIVE[c.id] !== runner)
    )
      throw Error("Invalid run economy or foreign exclusive");
    bump(stats.depths, g.phase === "won" ? "win" : "node" + (g.depth + 1));
    if (g.phase === "won") {
      wins.push(g.turns);
      for (const id of starter) bump(stats.winningGear, id);
    } else if (g.ending.includes("triangulated")) traceDeaths++;
    else strainDeaths++;
  }
  return {
    runner,
    rank,
    checkpoints: prefixes.map((hash) => hash.digest("hex")),
    policy: kind,
    runs: seeds,
    ...(args.includes("--run-details") ? { details } : {}),
    ...(runner === "underground" && details.length ? { cacheSummary: cacheSummary(details) } : {}),
    wins: wins.length,
    winPct: Math.round((wins.length / seeds) * 100),
    traceDeaths,
    strainDeaths,
    winTurnsP50: percentile(wins, 0.5),
    winTurnsP90: percentile(wins, 0.9),
    winTurnsP10: percentile(wins, 0.1),
    minWinTurns: percentile(wins, 0),
    maxWinTurns: percentile(wins, 1),
    within12to24: wins.filter((n) => n >= 12 && n <= 24).length,
    shortWins: wins.filter((n) => n < 12).length,
    longWins: wins.filter((n) => n > 24).length,
    allTurnsP50: percentile(turns, 0.5),
    averageKills: +(kills / seeds).toFixed(1),
    gateClears: gateWins.length,
    daemonClears: attackWins.length,
    rootGateWins: gateWins.filter(depth => depth === NODES.length - 1).length,
    rootDaemonWins: attackWins.filter(depth => depth === NODES.length - 1).length,
    ...stats,
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const rows = [];
  for (const rank of ranks)
    for (const kind of policies)
      for (const runner of runners) rows.push(runBatch(runner, kind, rank));
  if (args.includes("--json"))
    console.log(
      JSON.stringify(
        {
          initialSeed,
          seedStep: 1699,
          buildPolicy,
          corpoDefense,
          bossPair, miniBoss, finalBoss,
          legacyDraft,
          stops,
          poolOption,
          shopOption,
          tactic,
          cachePlan,
          noOverload: args.includes("--no-overload"),
          noBreachRig: args.includes("--no-breach-rig"),
          rows,
        },
        null,
        2,
      ),
    );
  else {
    console.table(
      rows.map(
        ({
          rank,
          runner,
          policy,
          runs,
          wins,
          winPct,
          traceDeaths,
          strainDeaths,
          winTurnsP50,
          winTurnsP90,
          gateClears,
          daemonClears,
          rootGateWins,
          rootDaemonWins,
        }) => ({
          rank,
          runner,
          policy,
          runs,
          wins,
          winPct,
          traceDeaths,
          strainDeaths,
          winTurnsP50,
          winTurnsP90,
          gateClears,
          daemonClears,
          rootGateWins,
          rootDaemonWins,
        }),
      ),
    );
    const usage = (key) => {
      const sums = emptyCounts();
      for (const r of rows)
        for (const [k, v] of Object.entries(r[key])) bump(sums, k, v);
      return sums;
    };
    console.log(
      "Edits",
      JSON.stringify(usage("edits")),
      "Events",
      JSON.stringify(usage("events")),
    );
    console.log(
      "Usage",
      JSON.stringify(usage("uses")),
      "End depths",
      JSON.stringify(usage("depths")),
    );
    console.log(
      "Economy:",
      rows.reduce((s, r) => s + r.spend, 0),
      "spent of",
      rows.reduce((s, r) => s + r.earned, 0),
      "earned.",
    );
    console.log(
      "Hardware / paid patches",
      JSON.stringify(usage("purchases")),
      "Field drafts",
      JSON.stringify(usage("draftClass")),
    );
    console.log(
      "Starting field modules",
      JSON.stringify(usage("startingGear")),
    );
    console.log(
      "Variety:",
      Object.keys(usage("routes")).length,
      "routes,",
      Object.keys(usage("cards")).length,
      "cards actually queued.",
    );
  }
}
