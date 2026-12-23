import { classJob, jobs, contactFor } from "../src/jobs.ts";
import { gallery, sceneId, briefings, incident, endingScene, victoryMethod, victories } from "../src/incidents.ts";
import { shots } from "../src/incident-motion.ts";
import { pressure, tracks, perform } from "../src/score.ts";
import { MINI_BOSSES, FINAL_BOSSES } from "../src/missions.ts";
import { warningPattern } from "../src/warning-audio.ts";
import { runnerRisk } from "../src/runner-risk.ts";
import { queueForecast, dropPreview } from "../src/queue-forecast.ts";
import { projection } from "../src/board-preview.ts";
import { EFFECTS, effectsOf } from "../src/effect-art.ts";
import test from "node:test";
import { daemonPlan } from "../src/daemon-intent.ts";
import { runnerPortrait } from "../src/runner-portrait.ts";
import { CARD_EMITTERS } from "../src/card-emitters.ts";
import { EMITTERS } from "../src/daemon-emitters.ts";
import assert from "node:assert/strict";
import { breachFit, cacheCycle } from "./playtest.mjs";
import {
  CARDS,
  DRAFT_PARTNERS,
  EXCLUSIVE,
  FOES,
  RUNNERS,
  runtimeOf,
} from "../src/content.ts";
import { NODES, EVENTS, ROOT_PROFILES, rootProfile } from "../src/missions.ts";
import { LOADOUTS, MILESTONES, GEAR } from "../src/gear.ts";
import {
  emptyProfile, assignBosses, recordBoss,
  equipmentPool,
  recoverEndings, checkProfile,
  maxRank,
  kitLabel,
} from "../src/progression.ts";
import {
  createGame,
  cardRoll,
  restoreLibrary,
  splitDamage,
  prepareRig,
  equipRig,
  selectRoute,
  routeOptions,
  execute,
  preview,
  enqueue,
  alive,
  intent,
  eventReason,
  applyEvent,
  applyEdit,
  draftPartners,
  alternateSignature,
  exchangeSignature,
  EXCHANGE_PRICE,
  overloadCost,
  usedSlots,
  takeClear,
  takeService,
  serviceOffers,
  serviceReason,
  stopIndex,
  vaultOffers,
  buyHardware,
  buyPatch,
  runnerLimits,
  patchOffer,
  preloadable,
  openingScan,
  reorderQueue,
  protectedLocks,
  serviceKind,
  deckGrowth,
  editKind,
  requiredPick,
  replacementChoices,
  resumeRefit,
} from "../src/engine.ts";

test("service offers survive reload, consume one choice, and cannot be bypassed by selecting combat", () => {
  for (const depth of [1, 3, 5]) {
    const variants = new Set();
    for (let seed = 91357; seed < 91357 + 20 * 1699; seed += 1699) {
      const g = createGame("corpo", seed);
      g.depth = depth - 1;
      g.nodeId = routeOptions(g)[0].id;
      g.phase = "clear";
      g.cash = 20;
      g.trace = 2;
      const rng = g.rng;
      assert.ok(takeClear(g, null));
      assert.equal(stopIndex(g), { 1: 1, 3: 4, 5: 7 }[depth]);
      assert.equal(selectRoute(g, routeOptions(g)[0].id), false);
      const offers = serviceOffers(g, depth);
      assert.equal(new Set(offers).size, 3);
      variants.add([...offers].sort().join());
      assert.equal(g.rng, rng);
      assert.equal(takeService(g, "unknown"), false);
      for (const id of offers) {
        const saved = JSON.parse(JSON.stringify(g));
        assert.deepEqual(serviceOffers(saved, depth), offers);
        assert.equal(serviceReason(saved, id), "");
        if (depth > 1) {
          const broke = { ...saved, cash: 0 };
          assert.equal(takeService(broke, id), false);
          assert.ok(broke.servicePending);
        }
        if (id === "benchPatch")
          assert.equal(takeService(saved, id, -1), false);
        assert.ok(takeService(saved, id, patchOffer(saved)[0].uid));
        assert.equal(takeService(saved, id), false);
        assert.equal(takeService(saved, "leave"), false);
        assert.equal(stopIndex(saved), stopIndex(g) + 1);
        assert.equal(saved.cash === 20, depth === 1);
        if (id.startsWith("gear-")) assert.ok(saved.gear.includes(id.slice(5)));
        assert.ok(selectRoute(saved, routeOptions(saved)[0].id));
        if (depth === 3) assert.deepEqual(saved.shop, []);
      }
    }
    assert.ok(variants.size > 1);
  }
});

test("each runner can reach Root with five new copies and three free upgrades in a twelve-card deck", () => {
  for (const runner of Object.keys(RUNNERS)) {
    let g = createGame(runner, 8071);
    selectRoute(g, routeOptions(g)[0].id);
    for (let depth = 1; depth <= 5; depth++) {
      // Exercise the real clearance and service transitions in isolation from combat and bonus events.
      g.phase = "clear";
      g.lastArchive = false;
      assert.equal(takeClear(g, null), true);
      if (g.servicePending) assert.ok(takeService(g, "leave"));
      else assert.ok(applyEvent(g, "leave"));
      assert.equal(selectRoute(g, routeOptions(g)[0].id), true);
      assert.equal(editKind(g), "draft");
      assert.equal(requiredPick(g), true);
      assert.equal(applyEdit(g, "pass"), false);
      const offered = g.offers.find((id) => !EXCLUSIVE[id]);
      const choices = replacementChoices(g);
      assert.ok(choices.length && choices.every((c) => c.uid <= 12));
      const oldPick = g.deck.find((c) => c.uid > 12);
      if (oldPick)
        assert.equal(applyEdit(g, "replace", oldPick.uid, offered), false);
      assert.equal(
        applyEdit(g, "replace", choices.find((c) => !c.up).uid, offered),
        true,
      );
      const added = g.nextId - 1;
      if ([2, 4, 5].includes(depth)) {
        assert.equal(editKind(g), "patch");
        assert.equal(requiredPick(g), true);
        assert.equal(applyEdit(g, "pass"), false);
        const offers = patchOffer(g).map((c) => c.uid);
        assert.equal(offers.length, 3);
        g = JSON.parse(JSON.stringify(g));
        resumeRefit(g);
        assert.deepEqual(
          patchOffer(g).map((c) => c.uid),
          offers,
        );
        assert.equal(applyEdit(g, "patch", offers[0]), true);
      }
      assert.equal(g.phase, "fight");
      assert.equal(g.deck.length, 12);
      const grown = deckGrowth(g);
      assert.equal(grown.acquired, depth);
      assert.equal(grown.upgraded, [0, 0, 1, 1, 2, 3][depth]);
      if (depth === 5) assert.ok(g.hand.includes(added));
    }
    assert.equal(g.freePatches, 0);
    assert.equal(g.cash, 0);
  }
});

test("a missing acquired copy earns a catch-up pick and an extra event card allows a skipped library", () => {
  const g = createGame("corpo", 91357);
  g.depth = 2;
  g.refit = { step: "draft" };
  selectRoute(g, routeOptions(g)[0].id);
  // Neither of the two expected acquisitions is in this deck.
  const install = () =>
    applyEdit(
      g,
      "install",
      undefined,
      g.offers.find((id) => !EXCLUSIVE[id]),
    );
  assert.equal(install(), true);
  assert.equal(g.phase, "edit");
  assert.equal(requiredPick(g), true);
  assert.equal(install(), true);
  assert.equal(editKind(g), "patch");
  assert.equal(applyEdit(g, "patch", patchOffer(g)[0].uid), true);
  g.phase = "route";
  g.refit = { step: "draft" };
  selectRoute(g, routeOptions(g)[0].id);
  assert.equal(requiredPick(g), false);
  assert.equal(applyEdit(g, "pass"), true);
});

test("resuming a compiler with only spent Drivers gives a fresh draft to patch", () => {
  const g = createGame("corpo", 91357);
  g.depth = 2;
  g.phase = "edit";
  g.deck.forEach((c) => {
    c.id = "plate";
    g.spent.push(c.uid);
  });
  resumeRefit(g);
  assert.equal(editKind(g), "draft");
  assert.equal(g.offers.length, 3);
  assert.ok(requiredPick(g));
  assert.equal(applyEdit(g, "install", undefined, g.offers[1]), true);
  assert.equal(applyEdit(g, "install", undefined, g.offers[1]), true);
  assert.equal(editKind(g), "patch");
  assert.ok(patchOffer(g).length);
});

test("board markers separate definite and variable locks, including relocks", () => {
  const marks = (current, values) => {
    const forecast = projection(current, values);
    return Array.from({ length: 6 }, (_, i) => forecast.marker(i));
  };
  assert.deepEqual(marks(5, [3, 1, 2]), [
    "",
    "possible",
    "possible",
    "certain",
    "certain",
    "",
  ]);
  assert.deepEqual(marks(1, [3, 4]), [
    "",
    "certain",
    "certain",
    "possible",
    "",
    "",
  ]);
  assert.deepEqual(marks(2, [2, 2]), Array(6).fill(""));
  assert.equal(projection(1, [1, 2]).marker(1), "possible");
});

test("forecast bars cover a partial hit, mixed healing and Trace rollover", () => {
  const hit = projection(10, [7, 8, 9]);
  assert.equal(hit.range, "7–9");
  assert.match(hit.bands(10), /certain decrease" style="left:90%;width:10%/);
  assert.match(hit.bands(10), /possible decrease" style="left:70%;width:20%/);
  const mixed = projection(7, [6, 8]).bands(10);
  assert.match(mixed, /possible decrease/);
  assert.match(mixed, /possible increase/);
  assert.doesNotMatch(mixed, /certain/);
  assert.match(projection(9, [12, 13]).bands(10), /left:90%;width:10%/);
  assert.equal(projection(5, [5]).bands(10), "");
});

test("art colors cover every program and change when a patch adds an effect", () => {
  const palette = new Set(Object.keys(EFFECTS));
  const used = new Set();
  assert.equal(
    new Set(Object.values(EFFECTS).map((effect) => effect.color)).size,
    palette.size,
  );
  for (const id of Object.keys(CARDS)) {
    const drawing = CARD_EMITTERS[id];
    const [w, h] = drawing.size;
    for (const [x, y] of Object.values(drawing.parts))
      assert.ok(
        Number.isInteger(x) &&
          Number.isInteger(y) &&
          x >= 0 &&
          x < w &&
          y >= 0 &&
          y < h,
        id + " painted pixel",
      );
    const base = effectsOf(id);
    const patched = effectsOf(id, true);
    assert.ok(
      base.length > 0 && base.every((key) => patched.includes(key)),
      id,
    );
    for (const key of patched) {
      assert.ok(palette.has(key), id + " " + key);
      used.add(key);
    }
  }
  assert.deepEqual(used, palette);
  assert.deepEqual(effectsOf("biopsy"), ["corruption"]);
  assert.deepEqual(effectsOf("bloodkey"), ["locks", "strain"]);
  assert.deepEqual(effectsOf("repeat"), ["replay"]);
  assert.deepEqual(effectsOf("repeat", true), ["replay", "buffer"]);
  assert.deepEqual(effectsOf("imprint"), ["replay"]);
  assert.deepEqual(effectsOf("imprint", true), ["replay", "mask"]);
});

test("installed Drivers report the exact instance that contributed, including renewals", () => {
  const g = battle(["crack", "splice"]);
  const ds = [
    "plate",
    "quietoffice",
    "rangefinder",
    "residue",
    "loopdeck",
    "backbeat",
    "respire",
  ];
  g.drivers = ds.map((id, i) => ({ id, uid: i + 700, time: 4, up: false }));
  g.strain = 3;
  g.foes[0].hp = g.foes[0].max = 30;
  g.gate = 8;
  queue(g, 0, g.foes[0].uid);
  queue(g, 1);
  const expected = preview(g),
    beats = [];
  execute(g, (_, e) => beats.push(e));
  assert.deepEqual(g, expected);
  const parts = (kind, uid) =>
    beats
      .filter((e) => e.kind === kind && (uid === undefined || e.uid === uid))
      .flatMap((e) => e.driverPulses ?? [])
      .map((p) => ds[p.uid - 700] + "/" + p.effect);
  assert.deepEqual(
    new Set(parts("card", 100)),
    new Set(["rangefinder/damage", "residue/corruption"]),
  );
  assert.deepEqual(
    new Set(parts("card", 101)),
    new Set(["loopdeck/locks", "backbeat/damage", "rangefinder/damage"]),
  );
  assert.deepEqual(parts("runtime"), ["respire/recovery"]);
  assert.deepEqual(parts("renew"), ["plate/buffer", "quietoffice/mask"]);
  assert.deepEqual(
    beats.filter((b) => b.kind === "renew").map((b) => b.renewed),
    [2, 1],
  );
});

test("every Daemon intent has an authored emitter and forecast follows the resolved move", () => {
  assert.deepEqual(Object.keys(EMITTERS).sort(), Object.keys(FOES).sort());
  for (const id of Object.keys(FOES)) {
    const seen = new Set();
    for (let cycle = 1; cycle <= 6; cycle++) {
      for (const loaded of [false, true]) {
        const g = battle(["mask","mask","mask"]);
        const actor = g.foes[0];
        actor.id = id;
        actor.hp = 5;
        actor.max = 12;
        actor.born = 0;
        g.cycle = cycle;
        g.strain = 0;
        g.buffer = 0;
        if (loaded) {
          if (id === "janus") { g.deck[0].id="mark"; queue(g,0,actor.uid); }
          if (id === "janus" || id === "votive") g.strain=3;
          if (id === "clamp" || id === "furnace") g.buffer=2;
          if (id === "purger") g.trace=2;
          if (id === "undertow") { queue(g,0); queue(g,1); queue(g,2); }
          if (id === "crown") { actor.hp=12; g.watch={locks:cycle%2?0:2,damage:0}; }
          if (id === "moth") g.gate=2;
          g.mask = 1;
          g.drivers = [{ id: "plate", uid: 110, up: false, time: 2 }];
          g.foes.push({ ...actor, uid: actor.uid + 30, id: "sentry" });
        }
        const predicted = queueForecast(g).daemons[actor.uid];
        const expected = daemonPlan(actor, intent(g, actor), g);
        assert.deepEqual(predicted, expected, id);
        for (const { part } of predicted.channels) {
          assert.ok(EMITTERS[id][part], id + " " + part);
          seen.add(part);
        }
      }
    }
    assert.deepEqual([...seen].sort(), Object.keys(EMITTERS[id]).sort(), id);
  }
  const g = battle(["blackout"]);
  queue(g, 0, g.foes[0].uid);
  assert.deepEqual(queueForecast(g).daemons[g.foes[0].uid].channels, []);
});

function battle(ids, runner = "corpo", nodeId = "bell-buoy") {
  const g = createGame(runner, 713);
  selectRoute(g, nodeId);
  g.deck = ids.map((id, i) => ({ uid: 100 + i, id, up: false }));
  g.hand = g.deck.map((c) => c.uid);
  g.draw = [];
  g.discard = [];
  g.queue = [];
  g.gear = [];
  g.mask = 0;
  g.buffer = 0;
  return g;
}
function queue(g, index, target = "self") {
  assert.ok(enqueue(g, 100 + index, target));
}

test("the queue links only real contributions, with distinct copies, targets and slot order", () => {
  const g = battle(["crack", "splice"]);
  Object.assign(g.foes[0], { id: "warden", hp: 40, max: 40 });
  g.gear = ["breachrig", "lens", "reserve"];
  g.nodeFlags.push("lens");
  g.gate = 1;
  g.drivers = ["rangefinder", "rangefinder", "loopdeck"].map((id, i) => ({
    id,
    uid: 700 + i,
    time: 2,
    up: false,
  }));
  queue(g, 0, g.foes[0].uid);
  queue(g, 1);
  const saved = structuredClone(g);
  const f = queueForecast(g).triggers;
  assert.deepEqual(g, saved);
  assert.deepEqual(f["g-breachrig"].slots, [100]);
  assert.deepEqual(f["g-breachrig"].moments[0].amounts, ["+1 Buffer"]);
  assert.equal(f["g-lens"], undefined);
  assert.equal(f["g-reserve"], undefined);
  assert.ok(f["d-700"].certain && f["d-701"].certain);
  assert.equal(
    f["d-702"],
    undefined,
    "held final lock yields no Loop Deck trigger",
  );
  g.gate = 6;
  assert.deepEqual(queueForecast(g).triggers["d-702"].slots, [101]);
  assert.ok(reorderQueue(g, 1, 0));
  assert.equal(queueForecast(g).triggers["d-702"], undefined);
  g.queue[1].target = "gate";
  assert.deepEqual(queueForecast(g).triggers, {});
});

test("conditional rerolls use weighted paths and a newly queued Driver never appears installed", () => {
  const g = battle(["loadedcache", "badsector", "repeat"], "underground");
  Object.assign(g.foes[0], { hp: 40, max: 40 });
  g.gear = ["socket"];
  queue(g, 0);
  queue(g, 1, g.foes[0].uid);
  queue(g, 2);
  const saved = structuredClone(g);
  const plan = queueForecast(g).triggers;
  assert.deepEqual(g, saved);
  const cache = plan["d-100"];
  assert.equal(plan["g-socket"].certain, true);
  assert.deepEqual(plan["g-socket"].moments[0].amounts, ["+1 Charge"]);
  assert.equal(cache.certain, false);
  assert.ok(Math.abs(cache.chance - 5 / 9) < 1e-10);
  assert.deepEqual(cache.slots, [100, 101, 102]);
  assert.deepEqual(
    cache.moments.map((m) => m.amounts),
    [["+1 reroll", "+1…+3 damage"], ["+1 reroll", "+1…+3 damage"]],
  );
  assert.ok(Math.abs(cache.moments[0].chance - 1 / 3) < 1e-10);
  assert.ok(Math.abs(cache.moments[1].chance - 2 / 9) < 1e-10);
  g.rng = 12345;
  assert.deepEqual(queueForecast(g).triggers, plan);
  assert.ok(reorderQueue(g, 0, 2));
  assert.equal(queueForecast(g).triggers["d-100"], undefined);
});

test("a certain Driver can contribute to different resources depending on the roll", () => {
  const g = battle(["badsector"], "underground");
  g.drivers = [{ uid: 700, id: "rangefinder", time: 2, up: false }];
  Object.assign(g.foes[0], { hp: 15, max: 15, plate: 0, buffer: 2 });
  queue(g, 0, g.foes[0].uid);
  const p = queueForecast(g).triggers["d-700"];
  assert.ok(p.certain && p.moments[0].certain);
  assert.deepEqual(
    new Set(p.moments[0].amounts),
    new Set(["−1…0 enemy Buffer", "0…+1 damage"]),
  );
});

test("Dead Air charges once per cycle that actually removes Trace, even with multiple reports", () => {
  for (const [up, socket, charges] of [[false, false, 1], [true, false, 2], [true, true, 3]]) {
    const g = battle(["deadair"]);
    g.deck[0].up = up;
    if (socket) g.gear.push("socket");
    g.foes[0].id = "uplink";
    g.foes.push({ ...g.foes[0], uid: g.nextId++ });
    g.trace = 3;
    g.mask = 4;
    queue(g, 0);
    const original = structuredClone(g);
    const plan = queueForecast(g);
    assert.deepEqual(g, original);
    assert.equal(plan.triggers["d-100"].charge, true);
    assert.equal(plan.triggers["d-100"].moments.length, 2);
    assert.ok(plan.steps[0].changes.includes("Dead Air installed · " + charges + (charges === 1 ? " Charge" : " Charges")));
    execute(g);
    assert.equal(g.trace, 1);
    assert.equal(g.drivers[0]?.time ?? 0, charges - 1);
    assert.equal(g.spent.includes(100), charges === 1);
  }
});

test("Dead Air keeps unused charges on partial blocks, clean Trace and idle cycles", () => {
  for (const [foe, trace, mask] of [["uplink", 1, 1], ["uplink", 0, 2], ["sentry", 1, 2]]) {
    const g = battle(["deadair"]);
    g.foes[0].id = foe;
    g.trace = trace;
    g.mask = mask;
    queue(g, 0);
    assert.equal(queueForecast(g).triggers["d-100"], undefined);
    execute(g);
    assert.equal(g.drivers[0].time, 1);
  }
  const g = battle(["deadair", "deadair"]);
  g.foes[0].id = "uplink";
  g.trace = 1;
  g.mask = 2;
  queue(g, 0);
  queue(g, 1);
  execute(g);
  assert.deepEqual(g.drivers.map(d => d.uid), [101]);
  assert.equal(g.trace, 0);
});

test("the forecast separates clear, refill, masked reports, and passing with no cards", () => {
  const g = battle(["lever", "mask"]);
  g.gate = g.gateMax = 4;
  g.gear = ["credit", "diplomatic", "filter"];
  g.foes[0].id = "uplink";
  g.trace = 1;
  g.drivers = [
    { uid: 700, id: "deadair", time: 2, up: false },
    { uid: 701, id: "plate", time: 2, up: false },
  ];
  assert.deepEqual(queueForecast(g).triggers, {});
  queue(g, 0, "gate");
  queue(g, 1);
  g.nodeFlags.push("gateJam");
  const t = queueForecast(g).triggers;
  for (const [key, at, chance] of [
    ["g-credit", "clear", 1 / 3],
    ["g-diplomatic", "refresh", 2 / 3],
    ["d-701", "refresh", 2 / 3],
    ["d-700", "ice-" + g.foes[0].uid, 2 / 3],
  ]) {
    assert.equal(t[key].certain, false);
    assert.equal(t[key].moments[0].at, at);
    assert.ok(Math.abs(t[key].chance - chance) < 1e-10);
  }
  assert.equal(t["g-filter"], undefined);
});

test("only the applied Overload discount links to the slot that exceeded capacity", () => {
  const g = battle(["brace", "brace", "ram"]);
  g.drivers = [{ uid: 700, id: "limiter", time: 3, up: false }];
  g.over = true;
  g.gear = ["coilpack"];
  queue(g, 0);
  queue(g, 1);
  assert.equal(queueForecast(g).triggers["g-coilpack"], undefined);
  queue(g, 2, g.foes[0].uid);
  let t = queueForecast(g).triggers;
  assert.deepEqual(t["g-coilpack"].slots, [102]);
  assert.equal(t["d-700"], undefined);
  g.nodeFlags.push("overload");
  t = queueForecast(g).triggers;
  assert.equal(t["g-coilpack"], undefined);
  assert.deepEqual(t["d-700"].moments[0].amounts, ["−1 Strain cost"]);
});

test("Driver receipts distinguish entry, installation, renewal and the final heal", () => {
  const g = createGame("corpo", 713);
  g.gear = ["lockpick"];
  g.drivers = ["quietoffice", "castlerook", "respire"].map((id, i) => ({
    uid: 700 + i,
    id,
    up: true,
    time: i === 2 ? 1 : 3,
  }));
  selectRoute(g, "bell-buoy");
  g.foes[0].skip = true;
  g.strain = 2;
  assert.deepEqual(
    g.driverEffects.map((p) => [p.uid, p.amount, p.stage]),
    [
      [700, 2, "entry"],
      [701, 3, "entry"],
    ],
  );
  const c = { uid: g.nextId++, id: "plate", up: false };
  g.deck.push(c);
  g.hand = [c.uid];
  assert.ok(enqueue(g, c.uid, "self"));
  const saved = structuredClone(g);
  const expected = preview(g);
  assert.deepEqual(g, saved);
  const cues = [];
  execute(g, (_, e) => cues.push(...(e.driverPulses ?? [])));
  assert.deepEqual(g, expected);
  assert.deepEqual(cues, g.driverEffects);
  assert.deepEqual(
    cues.map((p) => [p.uid, p.amount, p.stage]),
    [
      [c.uid, 2, "play"],
      [702, -1, "play"],
      [700, 2, "refresh"],
      [c.uid, 2, "refresh"],
    ],
  );
  assert.ok(g.spent.includes(702));
  assert.equal(g.drivers.find((d) => d.uid === c.uid).time, 2);
  execute(g);
  assert.ok(g.driverEffects.every((p) => p.stage === "refresh"));
});

test("each damage Driver gets only its own share of Plating, Buffer and remaining Integrity", () => {
  const g = battle(["mask", "splice"]);
  g.drivers = ["backbeat", "rangefinder", "rangefinder"].map((id, i) => ({
    uid: 700 + i,
    id,
    up: true,
    time: 2,
  }));
  Object.assign(g.foes[0], { hp: 2, max: 2, plate: 1, buffer: 1 });
  queue(g, 0);
  queue(g, 1);
  execute(g);
  assert.deepEqual(
    g.driverEffects.map((p) => [
      p.uid,
      p.plating ? "plate" : p.effect,
      p.amount,
    ]),
    [
      [700, "plate", -1],
      [700, "buffer", -1],
      [700, "damage", 1],
      [701, "damage", 1],
    ],
  );
  assert.equal(g.foes[0].hp, 0);
  const repeat = battle(["burst", "repeat"]);
  repeat.drivers = [{ uid: 700, id: "rangefinder", up: false, time: 1 }];
  Object.assign(repeat.foes[0], { hp: 30, max: 30, buffer: 2, plate: 0 });
  queue(repeat, 0, repeat.foes[0].uid);
  queue(repeat, 1);
  execute(repeat);
  assert.deepEqual(
    repeat.driverEffects.map((p) => [p.effect, p.amount]),
    [
      ["buffer", -1],
      ["damage", 1],
    ],
  );
  assert.equal(repeat.foes[0].hp, 24);
});

test("Twin Pulse patches only its second hit, including on Replay", () => {
  for (const up of [false, true]) {
    const g = battle(["burst", "repeat"], "specops");
    g.deck[0].up = up;
    Object.assign(g.foes[0], { hp: 30, max: 30, buffer: 0, plate: 0 });
    queue(g, 0, g.foes[0].uid);
    queue(g, 1);
    const forecast = queueForecast(g);
    execute(g);
    assert.deepEqual(g, forecast.final);
    assert.equal(g.foes[0].hp, up ? 22 : 24);
  }
});

test("Phase Lock boosts only the first target of a sweep, then resets for Replay", () => {
  const g = battle(["forkshot", "repeat"], "specops");
  g.drivers = [{ uid: 700, id: "rangefinder", up: true, time: 3 }];
  const first = g.foes[0];
  first.hp = first.max = 30;
  g.foes.push({ ...first, uid: first.uid + 1 });
  queue(g, 0);
  queue(g, 1);
  const forecast = queueForecast(g);
  assert.deepEqual(forecast.triggers["d-700"].slots, [100, 101]);
  execute(g);
  assert.deepEqual(
    g.foes.map((f) => f.hp),
    [24, 26],
  );
  assert.deepEqual(g, forecast.final);
});

test("no Driver credit for a held lock, unused healing or a second copy with nothing to remove", () => {
  const g = battle(["mask", "splice"]);
  g.drivers = ["loopdeck", "castlerook", "respire"].map((id, i) => ({
    uid: 700 + i,
    id,
    up: false,
    time: 3,
  }));
  Object.assign(g.foes[0], { id: "warden", max: 20, hp: 20, skip: true });
  g.gate = 1;
  queue(g, 0);
  queue(g, 1);
  execute(g);
  assert.deepEqual(g.driverEffects, []);
  const quiet = battle(["mask"]);
  quiet.foes[0].id = "uplink";
  quiet.trace = 1;
  quiet.mask = 4;
  quiet.drivers = [700, 701].map((uid) => ({
    uid,
    id: "deadair",
    up: false,
    time: 2,
  }));
  execute(quiet);
  assert.deepEqual(
    quiet.driverEffects.map((p) => [p.uid, p.effect, p.amount]),
    [[700, "trace", -1]],
  );
});

test("Surge Limiter starts with two charges, three patched, and cannot discount its own install", () => {
  for (const [up, socket, charges] of [[false, false, 2], [true, false, 3], [true, true, 4]]) {
    const g = battle(["limiter", "brace", "brace", "mask", "mask"]);
    g.deck[0].up = up;
    if (socket) g.gear = ["socket"];
    g.over = true;
    for (let i = 0; i < 4; i++) queue(g, i);
    const original = structuredClone(g);
    const plan = queueForecast(g);
    assert.deepEqual(g, original);
    assert.equal(plan.triggers["d-100"], undefined);
    assert.ok(plan.steps[0].changes.includes("Surge Limiter installed · " + charges + " Charges"));
    execute(g);
    assert.equal(g.strain, 2);
    assert.equal(g.drivers[0].time, charges);
    queue(g, 1);
    execute(g);
    assert.equal(g.drivers[0].time, charges);
    const saved = JSON.parse(JSON.stringify(g));
    for (let i = 1; i <= 4; i++) {
      saved.over = true;
      queue(saved, i);
    }
    assert.equal(queueForecast(saved).triggers["d-100"].charge, true);
    execute(saved);
    assert.equal(saved.drivers[0].time, charges - 1);
    assert.equal(saved.strain, 3);
  }
});

test("only the oldest Limiter pays, and an exhausted copy hands off to the next", () => {
  const g = battle(["mask", "brace", "brace", "mask"]);
  g.drivers = [700, 701].map(uid => ({ uid, id: "limiter", time: 1, up: false }));
  for (const uid of [700, 701]) {
    g.over = true;
    for (let i = 0; i < 4; i++) queue(g, i);
    assert.equal(overloadCost(g), 1);
    execute(g);
    assert.ok(g.spent.includes(uid));
    assert.deepEqual(g.driverEffects.map(p => p.uid), [uid]);
  }
  assert.equal(overloadCost(g), 2);
});

test("Surge Limiter shows only the Overload it actually discounted", () => {
  for (const coil of [true, false]) {
    const g = battle(["mask", "brace", "brace", "mask"]);
    g.drivers = [{ uid: 700, id: "limiter", time: 2, up: false }];
    g.gear = coil ? ["coilpack"] : [];
    g.over = true;
    for (let i = 0; i < 4; i++) queue(g, i);
    execute(g);
    assert.equal(g.drivers[0].time, coil ? 2 : 1);
    assert.deepEqual(
      g.driverEffects.map((p) => [p.uid, p.effect, p.amount]),
      coil ? [] : [[700, "strain", -1]],
    );
  }
});

test("opening hardware tracks the actual sixth draw and separates recurring Mask", () => {
  const start = (size) => {
    const g = createGame("corpo", 713);
    g.gear = ["diplomatic", "filter", "ceramic", "reserve", "lockpick"];
    g.deck = g.deck.slice(0, size);
    selectRoute(g, "bell-buoy");
    return g;
  };
  const g = start(10);
  assert.deepEqual(
    g.gearEffects.map((p) => [p.id, p.effect, p.amount]),
    [
      ["diplomatic", "mask", 1],
      ["filter", "mask", 2],
      ["ceramic", "buffer", 3],
      ["reserve", "draw", 1],
      ["lockpick", "locks", -1],
    ],
  );
  assert.ok(g.gearEffects.every((p) => p.stage === "entry"));
  assert.equal(g.hand.length, 6);
  assert.equal(
    start(5).gearEffects.some((p) => p.id === "reserve"),
    false,
  );
  const initial = structuredClone(g);
  queueForecast(g);
  assert.deepEqual(g, initial, "forecasts cannot activate the live rack");
  execute(g);
  assert.deepEqual(g.gearEffects, [
    { id: "diplomatic", effect: "mask", amount: 1, stage: "refresh" },
  ]);
});

test("a multi-hit, replay and blocked gate show only the hardware that contributed", () => {
  for (const protectedGate of [false, true]) {
    const g = battle(["burst", "repeat"]);
    g.gear = ["lens", "breachrig"];
    const f = g.foes[0];
    f.id = "warden";
    f.hp = f.max = 40;
    g.gate = protectedGate ? 1 : 2;
    queue(g, 0, f.uid);
    queue(g, 1);
    const expected = preview(g),
      cues = [];
    execute(g, (_, e) => {
      for (const p of e.gearPulses ?? [])
        cues.push([e.uid, p.id, p.effect, p.amount]);
    });
    assert.deepEqual(g, expected);
    assert.deepEqual(cues, [
      [100, "lens", "fault", 2],
      [100, "breachrig", "buffer", 1],
      ...(protectedGate ? [] : [[100, "breachrig", "locks", -1]]),
      [101, "breachrig", "mask", 1],
    ]);
  }
});

test("hardware triggers on execution, including the first Overload and Driver installation", () => {
  const g = battle(["plate", "spore", "spore", "brace"]);
  g.gear = ["coilpack", "socket", "biolink"];
  g.over = true;
  queue(g, 0);
  queue(g, 1, g.foes[0].uid);
  queue(g, 2, g.foes[0].uid);
  queue(g, 3);
  const cues = [];
  execute(g, (_, e) => {
    for (const p of e.gearPulses ?? [])
      cues.push([e.kind, e.uid, p.id, p.effect, p.amount]);
  });
  assert.deepEqual(cues, [
    ["overload", undefined, "coilpack", "strain", -1],
    ["card", 100, "socket", "runtime", 1],
    ["card", 101, "biolink", "mask", 1],
  ]);
  assert.equal(overloadCost(g), 2);
  assert.equal(g.drivers[0].time, runtimeOf(CARDS.plate, false));
});

test("payout and healing receipts respect timing, missing Strain and an early exit", () => {
  for (const strain of [0, 1, 2]) {
    const g = battle(["crack", "plate"]);
    g.gear = ["credit", "archivekey", "bandage", "biolink", "socket"];
    g.gate = 1;
    g.strain = strain;
    g.cycle = strain === 2 ? 3 : 2;
    queue(g, 0, "gate");
    queue(g, 1);
    execute(g);
    assert.equal(g.phase, "clear");
    assert.equal(g.strain, 0);
    assert.deepEqual(
      g.gearEffects.map((p) => [p.id, p.effect, p.amount]),
      [
        ["credit", "cash", 2],
        ...(g.cycle <= 2 ? [["archivekey", "cash", 3]] : []),
        ...["bandage", "biolink"]
          .slice(0, strain)
          .map((id) => [id, "recovery", -1]),
      ],
    );
    assert.ok(g.gearEffects.every((p) => p.stage === "clear"));
  }
});

test("card rolls cover all faces, survive reload and pay their displayed amount", () => {
  for (const [id, min, patch] of [
    ["sideband", 1, 2],
    ["wash", 2, 4],
  ]) {
    for (const up of [false, true]) {
      const faces = new Set();
      for (let seed = 0; seed < 24; seed++) {
        const g = battle([id, "repeat"], "underground");
        g.seed = seed;
        g.deck[0].up = up;
        g.gate = g.gateMax = 18;
        g.trace = 8;
        g.foes[0].hp = g.foes[0].max = 20;
        const rolled = cardRoll(g, g.deck[0]);
        faces.add(rolled);
        queue(g, 0, id === "sideband" ? g.foes[0].uid : "self");
        queue(g, 1);
        const saved = structuredClone(g);
        const prediction = queueForecast(g);
        assert.deepEqual(g, saved);
        assert.equal(cardRoll(saved, saved.deck[0]), rolled);
        const measure = (s) =>
          id === "sideband" ? 20 - s.foes[0].hp : 8 - s.trace;
        const values = [];
        execute(g, (s, e) => {
          if (e.kind === "card") values.push(measure(s));
        });
        const repeated = id === "wash" ? Math.min(8, rolled * 2) : rolled * 2;
        assert.deepEqual(values, [rolled, repeated]);
        assert.deepEqual(g, prediction.final);
      }
      const low = up ? patch : min;
      assert.deepEqual([...faces].sort(), [low, low + 1, low + 2]);
    }
  }
});

test("execution dice stay hidden, branch over independent Replays and match the actual queue", () => {
  for (const id of ["lever", "counterfeit"]) {
    for (const up of [false, true]) {
      const g = battle([id, "imprint"], "underground");
      g.over = true;
      g.deck[0].up = up;
      g.gate = g.gateMax = 18;
      queue(g, 0, id === "lever" ? "gate" : "self");
      queue(g, 1);
      assert.equal(cardRoll(g, g.deck[0]), undefined);
      const saved = structuredClone(g);
      const forecast = queueForecast(g);
      assert.deepEqual(g, saved);
      const low = id === "lever" && up ? 3 : 2;
      assert.ok(forecast.steps[0].rollRange.includes(low + "–" + (low + 2)));
      const faces = new Set();
      for (let i = 0; i < 24; i++) {
        const run = structuredClone(g);
        run.rng = Math.imul(i + 1, 0x9e3779b1) >>> 0;
        const prediction = queueForecast(run);
        assert.deepEqual(prediction.steps, forecast.steps);
        const receipts = [];
        execute(run, (_, e) => receipts.push(...(e.rolls ?? [])));
        assert.equal(receipts.length, id === "lever" ? 3 : 1);
        receipts.forEach((r) => faces.add(r.value));
        assert.ok(
          prediction.possible.some(
            (s) => JSON.stringify(s) === JSON.stringify(run),
          ),
        );
        if (id === "lever")
          assert.equal(
            18 - run.gate,
            receipts.reduce((n, r) => n + r.value, 0),
          );
        else assert.equal(run.cash, receipts[0].value);
      }
      assert.deepEqual([...faces].sort(), [low, low + 1, low + 2]);
      assert.equal(forecast.possible.length, id === "lever" ? 27 : 3);
      if (id === "counterfeit") {
        g.nodeFlags.push("counterfeit");
        const spent = queueForecast(g);
        assert.equal(spent.possible.length, 1);
        assert.equal(spent.steps[0].rollRange, undefined);
      }
    }
  }
});

function executeWithFaces(g, faces) {
  const rolls = [];
  let at = 0;
  execute(
    g,
    (state, event) => {
      for (const roll of event.rolls ?? []) {
        rolls.push({
          ...roll,
          buffer: state.buffer,
          pulses: event.driverPulses ?? [],
        });
      }
    },
    () => {
      assert.ok(at < faces.length, "unexpected extra die");
      return faces[at++];
    },
  );
  assert.equal(at, faces.length, "all expected dice were rolled");
  return rolls;
}

test("audio warnings accelerate with risk, stay separated and leave thinking time quiet", () => {
  for (const { limits } of Object.values(RUNNERS)) {
    const beats = (strain, pings = 0, trace = 0) =>
      warningPattern({ strain, pings, trace }, limits, 0, {});
    assert.deepEqual(beats(0, 0, limits.trace - 1), []);
    assert.deepEqual(beats(limits.strain, 2), []);
    assert.deepEqual(beats(limits.strain - 1, 3), []);
    assert.equal(beats(0, 1).length, 1);
    let previous = Infinity;
    for (let strain = Math.ceil(limits.strain * .6); strain < limits.strain; strain++) {
      const heart = beats(strain);
      const gap = heart[1].at - heart[0].at;
      assert.ok(gap < previous && gap > 400);
      previous = gap;
      assert.ok(heart.every(e => e.id === "heartbeat"));
      assert.ok(heart.length <= 12 && heart.at(-1).at < 20000);
      for (let trace = 0; trace < limits.trace; trace++) {
        const both = beats(strain, 2, trace);
        const radar = both.filter(e => e.id === "radar");
        assert.ok(radar.length <= 3 && radar.at(-1).at < 21000);
        for (let i = 1; i < both.length; i++) {
          const prev = both[i - 1];
          assert.ok(both[i].at - prev.at >= (prev.id === "radar" ? 740 : 400));
        }
      }
    }
    const radar = beats(0, 2, limits.trace - 1);
    assert.ok(radar[1].at < beats(0, 2)[1].at);
    assert.ok(radar[2].gain < radar[1].gain && radar[1].gain < radar[0].gain);
    assert.deepEqual(warningPattern({ strain: limits.strain - 1, pings: 2, trace: 2 },
      limits, 3000, { heartbeat: 0, radar: 0 }), []);
  }
});

test("runner warnings use each rig's Strain limit and the actual last Trace bar", () => {
  for (const { limits } of Object.values(RUNNERS)) {
    const risk = (strain, pings = 0, trace = 0) => runnerRisk({ strain, trace, pings }, limits);
    const warning = Math.ceil(limits.strain * 0.6);
    const critical = Math.ceil(limits.strain * 0.8);
    assert.equal(risk(warning - 1).strain.level, "");
    assert.equal(risk(warning).strain.level, "warning");
    assert.equal(risk(critical).strain.level, "critical");
    assert.equal(risk(limits.strain - 2).strain.level, "last");
    assert.equal(risk(limits.strain).strain.level, "lost");
    assert.equal(risk(0, 0, limits.trace - 1).pings.level, "");
    assert.equal(risk(0, 1, limits.trace - 1).pings.level, "warning");
    assert.equal(risk(0, 1, limits.trace - 1).trace.level, "");
    assert.equal(risk(0, 2).pings.level, "critical");
    assert.equal(risk(0, 2, limits.trace - 3).trace.level, "critical");
    assert.equal(risk(0, 2, limits.trace - 2).pings.level, "last");
    assert.equal(risk(0, 2, limits.trace - 1).trace.note, "Final ping in 1 Trace.");
    assert.equal(risk(0, 3).pings.level, "lost");
  }
});

test("the five portrait states follow each runner's actual Strain limit in both directions", () => {
  for (const [id, runner] of Object.entries(RUNNERS)) {
    const max = runner.limits.strain;
    for (const [fraction, prior, next] of [
      [0.25, "steady", "tense"],
      [0.5, "tense", "strained"],
      [0.75, "strained", "critical"],
      [0.9, "critical", "redline"],
    ]) {
      const threshold = Math.ceil(fraction * max);
      assert.equal(runnerPortrait(id, threshold).state, next);
      assert.equal(runnerPortrait(id, threshold - 1).state, prior);
      assert.equal(
        runnerPortrait(id, threshold).src,
        "./art/runners/" + id + "-" + next + ".webp",
      );
    }
    assert.equal(runnerPortrait(id, 0).src, "./art/" + id + ".webp");
  }
});

test("Underground starts with Bad Sector and can draft and patch its exclusive reroll Driver", () => {
  const g = createGame("underground", 127);
  assert.equal(g.deck.filter((c) => c.id === "badsector").length, 2);
  assert.ok(draftPartners(g, "badsector").some((c) => c.id === "loadedcache"));
  for (const id of ["badsector", "loadedcache"]) {
    assert.equal(EXCLUSIVE[id], "underground");
    assert.equal(CARDS[id].tier, "field");
  }
  assert.equal(runtimeOf(CARDS.loadedcache, false), 1);
  assert.equal(runtimeOf(CARDS.loadedcache, true), 2);
});

test("Loaded Cache spends one shared retry per cycle and the original low still earns Buffer", () => {
  const g = battle(["badsector", "repeat"], "underground");
  const target = g.foes[0].uid;
  g.foes[0].hp = g.foes[0].max = 30;
  g.drivers = [700, 701].map((uid) => ({
    uid,
    id: "loadedcache",
    time: 3,
    up: false,
  }));
  queue(g, 0, target);
  queue(g, 1);
  const [first, replay] = executeWithFaces(g, [0, 2, 0]);
  assert.deepEqual(g.drivers.map(d => d.time), [2, 3]);
  assert.deepEqual(first.reroll, { from: 1, driverUid: 700 });
  assert.deepEqual(first.pulses, [
    {
      uid: 700,
      id: "loadedcache",
      up: false,
      effect: "replay",
      amount: 1,
      stage: "play",
      reroll: { from: 1, to: 3 },
    },
    { uid: 700, id: "loadedcache", up: false, effect: "damage", amount: 3, stage: "play", foe: target },
  ]);
  assert.deepEqual([first.value, first.lowBonus, first.buffer], [3, 3, 3]);
  assert.deepEqual([replay.value, replay.lowBonus, replay.buffer], [1, 3, 6]);
  assert.equal(replay.reroll, undefined);
  assert.ok(
    g.log.includes(
      `Bad Sector rolled 1 → 3 damage (Loaded Cache) · +3 Buffer · ${first.cacheHit.name} hit for 3.`,
    ),
  );
  assert.equal(g.cycle, 2);
  g.deck[0].up = true;
  queue(g, 0, target);
  const [next] = executeWithFaces(g, [0, 0]);
  assert.deepEqual([next.reroll.from, next.value, next.lowBonus], [2, 2, 3]);
  queue(g, 0, target);
  assert.deepEqual(g.drivers.map(d => d.time), [1, 3]);
  const [ordinary] = executeWithFaces(g, [1]);
  assert.deepEqual(g.drivers.map(d => d.time), [1, 3]);
  assert.deepEqual(
    [ordinary.value, ordinary.lowBonus, ordinary.buffer],
    [3, undefined, 0],
  );
});

test("Cache keeps charges through idle cycles, saves and ordinary rolls", () => {
  for (const [up, socket, charges] of [[false, false, 1], [true, false, 2], [true, true, 3]]) {
    const g = battle(["loadedcache", "badsector"], "underground");
    g.foes[0].hp = g.foes[0].max = 40;
    g.deck[0].up = up;
    if (socket) g.gear.push("socket");
    queue(g, 0);
    assert.ok(queueForecast(g).steps[0].changes.some(s => s.includes(charges + (charges === 1 ? " Charge" : " Charges"))));
    executeWithFaces(g, []);
    assert.equal(g.drivers[0].time, charges);
    const saved = JSON.parse(JSON.stringify(g));
    queue(saved, 1, saved.foes[0].uid);
    executeWithFaces(saved, [2]);
    assert.equal(saved.drivers[0].time, charges);
    queue(saved, 1, saved.foes[0].uid);
    executeWithFaces(saved, [0, 0]);
    assert.equal(saved.drivers[0]?.time ?? 0, charges - 1);
  }
});

test("the order of an install, a cash roll and Bad Sector changes which die gets rerolled", () => {
  for (const installFirst of [true, false]) {
    const g = battle(
      ["loadedcache", "counterfeit", "badsector"],
      "underground",
    );
    queue(g, installFirst ? 0 : 1);
    queue(g, installFirst ? 1 : 0);
    queue(g, 2, g.foes[0].uid);
    const [cash, hit] = executeWithFaces(
      g,
      installFirst ? [0, 2, 2] : [0, 0, 2],
    );
    assert.equal(cash.value, installFirst ? 4 : 2);
    assert.equal(!!cash.reroll, installFirst);
    assert.equal(!!hit.reroll, !installFirst);
    assert.equal(hit.value, 3);
    assert.equal(hit.lowBonus, 3);
  }
});

test("Cache diagnostics separate drawing, installation and live rolls including replays", () => {
  const g = battle(["loadedcache", "badsector", "repeat"], "underground");
  g.foes[0].hp = g.foes[0].max = 40;
  const detail = {};
  queue(g, 0);
  queue(g, 1, g.foes[0].uid);
  queue(g, 2);
  execute(g, cacheCycle(g, detail), () => 0);
  assert.equal(g.drivers.length, 0);
  const row = detail.cache[0];
  assert.equal(row.drew, true);
  assert.equal(row.installs, 1);
  assert.equal(row.cyclesActive, 1);
  assert.equal(row.cyclesWithRoll, 1);
  assert.equal(row.rollsByCard.badsector, 2);
  assert.equal(row.rerolls, 1);

  const delayed = battle(["counterfeit", "loadedcache", "sideband"], "underground");
  const other = {};
  queue(delayed, 0);
  queue(delayed, 1);
  queue(delayed, 2, delayed.foes[0].uid);
  execute(delayed, cacheCycle(delayed, other), () => 0);
  assert.equal(delayed.drivers[0].time, 1);
  const late = other.cache[0];
  assert.equal(late.rollsWithoutCache, 1);
  assert.equal(late.cyclesActive, 1);
  assert.equal(late.rollsWhileActive, 0);
  assert.equal(late.rerolls, 0);
});

test("a visible minimum and an already-paid Counterfeit leave the reroll and bonus untouched", () => {
  const g = battle(["sideband", "counterfeit", "badsector"], "underground");
  while (cardRoll(g, g.deck[0]) !== 1) g.seed++;
  g.nodeFlags.push("counterfeit");
  g.drivers = [{ uid: 700, id: "loadedcache", time: 3, up: false }];
  queue(g, 0, g.foes[0].uid);
  queue(g, 1);
  queue(g, 2, g.foes[0].uid);
  const [hit] = executeWithFaces(g, [2]);
  assert.equal(hit.lowBonus, undefined);
  assert.equal(hit.reroll, undefined);
  assert.equal(hit.buffer, 0);
});

test("a low roll empowers Bad Sector and its Replay and each secondary target defends separately", () => {
  const g = battle(["counterfeit", "badsector", "repeat"], "underground");
  const first = g.foes[0];
  first.hp = first.max = 20;
  const plated = { ...first, uid: g.nextId++, plate: 1 };
  const shielded = { ...first, uid: g.nextId++, buffer: 3 };
  g.foes.push(plated, shielded);
  g.drivers = [{ uid: 700, id: "loadedcache", time: 3, up: false }];
  queue(g, 0);
  queue(g, 1, first.uid);
  queue(g, 2);
  const [cash, hit, replay] = executeWithFaces(g, [0, 0, 0, 1, 1]);
  assert.equal(cash.cacheHit.uid, first.uid);
  assert.ok(cash.reroll);
  assert.equal(hit.splash, 2);
  assert.equal(replay.splash, 2);
  assert.equal(first.hp, 14);
  assert.equal(plated.hp, 17);
  assert.equal(shielded.hp, 19);
});

test("the low roll expires next cycle even after saving", () => {
  const g = battle(["badsector"], "underground");
  g.drivers = [{ uid: 700, id: "loadedcache", time: 1, up: false }];
  queue(g, 0, g.foes[0].uid);
  const [solo] = executeWithFaces(g, [0, 1]);
  assert.equal(solo.splash, undefined);
  assert.equal(g.drivers.length, 0);
  const saved = JSON.parse(JSON.stringify(g));
  saved.foes.push({ ...saved.foes[0], uid: saved.nextId++, hp: 3 });
  queue(saved, 0, saved.foes[0].uid);
  const [normal] = executeWithFaces(saved, [2]);
  assert.equal(normal.splash, undefined);
  assert.equal(saved.foes[1].hp, 3);
});

test("forecast weights the conditional reroll and original-low payoff without consuming either", () => {
  const g = battle(["loadedcache", "badsector"], "underground");
  g.foes[0].hp = g.foes[0].max = 3;
  queue(g, 0);
  queue(g, 1, g.foes[0].uid);
  const original = structuredClone(g);
  const forecast = queueForecast(g);
  assert.deepEqual(g, original);
  assert.equal(forecast.possible.length, 5);
  assert.ok(Math.abs(forecast.odds.clear - 5 / 9) < 1e-10);
  const { rollRange, changes } = forecast.steps[1];
  assert.equal(rollRange, "Roll 1–3 damage");
  for (const line of ["33% cache reroll (−1 Charge)", "33% low-roll bonus", "Buffer 0–3"])
    assert.ok(changes.includes(line), JSON.stringify(changes));
});

test("Loaded Cache weighs living targets and shows patched lock damage without revealing the target", () => {
  const g = battle(["lever"], "underground");
  g.deck[0].up = true;
  g.gate = g.gateMax = 9;
  const first = g.foes[0];
  Object.assign(first, { hp: 20, max: 20, plate: 0, buffer: 0 });
  const second = { ...first, uid: g.nextId++, buffer: 2 };
  g.foes.push(second, { ...first, uid: g.nextId++, hp: 0 });
  g.drivers = [{ uid: 700, id: "loadedcache", time: 3, up: false }];
  queue(g, 0, "gate");
  const saved = structuredClone(g);
  const forecast = queueForecast(g);
  assert.deepEqual(g, saved);
  assert.equal(forecast.possible.length, 8);
  assert.match(forecast.steps[0].changes.join(" "), /random Daemon .*for 3–5 damage on reroll/);
  assert.equal(forecast.steps[0].destinations.includes(String(g.foes[2].uid)), false);
  assert.equal(forecast.possible.filter(x => x.foes[0].hp < 20).length, 3);
  assert.equal(forecast.possible.filter(x => x.foes[1].hp < 20).length, 3);
  const [roll] = executeWithFaces(g, [0, 2, 1]);
  assert.equal(roll.cacheHit.uid, second.uid);
  assert.equal(roll.cacheHit.lost, 3);
  assert.equal(g.gate, 4);
  assert.equal(first.hp, 20);
  assert.equal(second.hp, 17);
});

test("queue highlighting follows linked, splash and roll-dependent effects", () => {
  const g = battle(["loadedcache", "badsector", "ghostbeat"], "underground");
  g.foes.push({ ...g.foes[0], uid: g.nextId++ });
  queue(g, 0);
  queue(g, 1, g.foes[0].uid);
  queue(g, 2);
  const ids = g.foes.map((f) => String(f.uid));
  const { steps } = queueForecast(g);
  assert.deepEqual(steps[0].destinations, ["self"]);
  assert.deepEqual(new Set(steps[1].destinations), new Set(["self", ...ids]));
  assert.deepEqual(new Set(steps[2].destinations), new Set(ids));
  assert.ok(reorderQueue(g, 2, 1));
  assert.deepEqual(queueForecast(g).steps[1].destinations, []);
});

test("putting Bad Sector after a fresh cash die raises its shield chance from one third to five ninths", () => {
  const g = battle(["counterfeit", "badsector"], "underground");
  queue(g, 0);
  queue(g, 1, g.foes[0].uid);
  assert.ok(queueForecast(g).steps[1].changes.includes("56% low-roll bonus"));
  assert.ok(reorderQueue(g, 1, 0));
  assert.ok(queueForecast(g).steps[0].changes.includes("33% low-roll bonus"));
});

test("a threshold roll can skip a later card and avert a lethal Daemon action", () => {
  const g = battle(["lever", "mask"]);
  g.gate = 4;
  g.strain = runnerLimits(g.runner).strain - 1;
  g.nodeFlags.push("gateJam");
  queue(g, 0, "gate");
  queue(g, 1);
  const forecast = queueForecast(g);
  assert.deepEqual(
    new Set(forecast.possible.map((s) => s.phase)),
    new Set(["clear", "lost"]),
  );
  assert.equal(forecast.steps[1].note, "May be skipped");
  assert.equal(forecast.odds.clear, 1 / 3);
  assert.equal(forecast.odds.loss, 2 / 3);
  const plans = forecast.daemons[g.foes[0].uid].alternatives;
  assert.deepEqual(
    new Set(plans.map((p) => p.label)),
    new Set(["Feedback 2", "No action"]),
  );

  // Two faces finish before Counterfeit's die. The other face has three
  // possible payouts, but together they still have only a one-third chance.
  g.gate = 3;
  g.deck[1].id = "counterfeit";
  const early = queueForecast(g);
  assert.equal(early.possible.length, 5);
  assert.equal(early.odds.clear, 2 / 3);
  assert.equal(early.odds.loss, 1 / 3);
});

test("Bulwark telegraphs both actions per pair and Leech executes its advertised roll", () => {
  const firstMoves = new Set(),
    siphons = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const g = battle(["mask"]);
    g.seed = seed;
    const f = g.foes[0];
    f.id = "bulwark";
    for (const cycle of [1, 3]) {
      g.cycle = cycle;
      const first = intent(g, f).kind;
      firstMoves.add(first);
      g.cycle++;
      assert.deepEqual(
        new Set([first, intent(g, f).kind]),
        new Set(["hit", "protect"]),
      );
    }
    f.id = "leech";
    const n = intent(g, f).n;
    siphons.add(n);
    const copy = structuredClone(g);
    copy.nextId++;
    copy.foes[0].uid++;
    assert.equal(
      intent(copy, copy.foes[0]).n,
      n,
      "a draft purchase cannot invalidate the route scan",
    );
    const before = g.strain;
    execute(g, (s, e) => {
      if (e.kind === "enemy") assert.equal(s.strain - before, n);
    });
  }
  assert.equal(firstMoves.size, 2);
  assert.deepEqual([...siphons].sort(), [1, 2, 3]);
});
test("Corpo shots count actual executions across copies and replays and reset on entry", () => {
  const g = battle(["proxyrevolver", "repeat", "proxyrevolver"]);
  delete g.revolverShots; // A run saved before the cartridge was introduced.
  g.foes[0].hp = g.foes[0].max = 30;
  g.deck[2].up = true;
  queue(g, 0, g.foes[0].uid);
  queue(g, 1);
  queue(g, 2, g.foes[0].uid);
  const plan = queueForecast(g);
  assert.deepEqual(
    plan.steps.map((s) => s.shot),
    [1, undefined, 3],
  );
  const hits = [];
  execute(g, (state, e) => {
    if (e.kind === "card") hits.push(state.foes[0].hp);
  });
  assert.deepEqual(hits, [28, 26, 21]);
  assert.equal(g.revolverShots, 3);
  assert.deepEqual(g, plan.final);
  const resume = JSON.parse(JSON.stringify(g));
  resume.phase = "route";
  resume.depth = 0;
  selectRoute(resume, routeOptions(resume)[0].id);
  assert.equal(resume.revolverShots, 0);
  const fresh = createGame("corpo", 9);
  assert.ok(fresh.deck.some((c) => c.id === "proxyrevolver"));
  assert.ok(fresh.deck.some((c) => c.id === "pawnadvance"));
});
test("chess combinations follow queue position, the linked target and the live gate", () => {
  const g = battle(["proxyrevolver", "knightfork", "chessblade"]);
  g.gate = g.gateMax = 12;
  const f = g.foes[0];
  f.hp = f.max = 30;
  g.deck[1].up = true;
  queue(g, 0, f.uid);
  queue(g, 1);
  queue(g, 2, f.uid);
  const sequence = [];
  execute(g, (state, e) => {
    if (e.kind === "card") sequence.push([state.gate, f.fault, f.hp]);
  });
  assert.deepEqual(sequence, [
    [12, 0, 28],
    [12, 3, 28],
    [12, 1, 19],
  ]);
  for (const leading of [true, false]) {
    const h = battle(["pawnadvance", "brace", "knightfork"]);
    h.gate = h.gateMax = 12;
    h.deck[0].up = true;
    if (!leading) queue(h, 1);
    queue(h, 0, "gate");
    queue(h, 2);
    const receipts = [];
    execute(h, (state, e) => {
      if (e.kind === "card")
        receipts.push([state.gate, state.mask, state.foes[0].fault]);
    });
    assert.deepEqual(receipts.at(-1), [9, leading ? 1 : 0, 0]);
  }
  const plain = battle(["chessblade", "knightfork"]);
  plain.gate = 8;
  queue(plain, 1);
  queue(plain, 0, plain.foes[0].uid);
  const frames = [];
  execute(plain, (state, e) => {
    if (e.kind === "card") frames.push([state.gate, state.foes[0].fault]);
  });
  assert.deepEqual(frames, [
    [8, 0],
    [8, 0],
  ]);
});
test("Knight Fork marks every survivor and Chess Blade spends one Fault per hit", () => {
  for (const up of [false, true]) {
    const g = battle(["jab", "knightfork", "chessblade"]);
    const first = g.foes[0];
    Object.assign(first, { hp: 1, max: 10 });
    const main = { ...first, hp: 10, uid: g.nextId++ };
    const shield = { ...main, buffer: 1, plate: 1, fault: 1, uid: g.nextId++ };
    g.foes.push(main, shield);
    g.deck[1].up = g.deck[2].up = up;
    const locks = g.gate;
    queue(g, 0, first.uid);
    queue(g, 1);
    queue(g, 2, main.uid);
    const plan = queueForecast(g);
    const n = up ? 3 : 2;
    const frames = [];
    execute(g, (state, beat) => {
      if (beat.kind === "card") frames.push(state.foes.map(f => f.fault));
    });
    assert.deepEqual(frames[1], [0, n, n + 1]);
    assert.deepEqual(frames[2], [0, n - 2, n]);
    assert.equal(g.gate, locks);
    assert.equal(main.hp, 10 - (n + n + 2 + n - 1));
    assert.equal(shield.hp, 10 - (n + 1));
    assert.deepEqual(g, plan.final);
    assert.ok(plan.steps[2].changes.some(line => line.includes("consumed 2 Fault")));
  }
});

test("Chess Blade only sweeps when its own target had Fault, even on a killing blow", () => {
  for (const marked of [false, true]) {
    const g = battle(["chessblade"]);
    const main = g.foes[0];
    Object.assign(main, { hp: 1, fault: Number(marked) });
    const other = { ...main, uid: g.nextId++, hp: 10, max: 10, fault: 2 };
    g.foes.push(other);
    queue(g, 0, main.uid);
    execute(g);
    assert.equal(main.hp, 0);
    assert.equal(other.hp, marked ? 6 : 10);
    assert.equal(other.fault, marked ? 1 : 2);
  }
});

test("Castle Rook only fires on a lock opening, once per installed copy per cycle", () => {
  const g = battle(["castlerook", "pawnadvance", "crack"]);
  g.deck[0].up = true;
  g.gate = g.gateMax = 12;
  queue(g, 0);
  queue(g, 1, "gate");
  queue(g, 2, "gate");
  const pulses = [];
  execute(g, (state, e) => {
    if (e.kind === "card")
      pulses.push([state.buffer, e.driverPulses?.map((p) => p.effect)]);
  });
  assert.deepEqual(pulses, [
    [0, undefined],
    [3, ["buffer"]],
    [3, undefined],
  ]);
  g.hand = [101];
  g.draw = [];
  g.discard = [];
  queue(g, 1, "gate");
  const next = queueForecast(g);
  assert.ok(next.steps[0].changes.includes("Buffer +3"));
  g.foes[0].id = "pylon";
  g.foes[0].hp = g.foes[0].max = 15;
  g.gate = 2;
  assert.ok(!queueForecast(g).steps[0].changes.includes("Buffer +3"));
});
function fightEvent(id, op) {
  const g = createGame("corpo", 51);
  g.phase = "event";
  g.eventId = id;
  return g;
}
test("all mission, deck and unlock references resolve; every class sees signature and shared drafts", () => {
  assert.equal(Object.keys(RUNNERS).length, 4);
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
  for (const route of NODES)
    for (const n of route) for (const f of n.foes) assert.ok(FOES[f], f);
  for (const r of Object.keys(RUNNERS)) {
    assert.equal(RUNNERS[r].deck.length, 12);
    for (const id of RUNNERS[r].deck) assert.ok(CARDS[id]);
    for (let seed = 1; seed < 18; seed++) {
      const g = createGame(r, seed);
      g.depth = 3;
      selectRoute(g, routeOptions(g)[0].id);
      assert.equal(g.offers.length, 3);
      assert.equal(EXCLUSIVE[g.offers[0]], r);
      assert.ok(g.offers.slice(1).every((id) => !EXCLUSIVE[id]));
    }
  }
});

test("Fault primes a piercing third shot and both the forecast and next copy follow the drum", () => {
  for (const cursor of [0, 1, 2, 7]) {
    const g = battle(["proxyrevolver", "repeat", "proxyrevolver"]);
    const f = g.foes[0];
    f.hp = f.max = 30;
    f.fault = 2;
    f.buffer = 5;
    f.plate = 2;
    g.revolverShots = cursor;
    queue(g, 0, f.uid);
    queue(g, 1);
    queue(g, 2, f.uid);
    const plan = queueForecast(g);
    assert.deepEqual(
      plan.steps.map((step) => step.shot),
      [3, undefined, 1],
    );
    const events = [];
    execute(g, (_, e) => {
      if (e.kind === "card")
        events.push([f.hp, f.buffer, f.plate, g.revolverShots % 3]);
    });
    assert.deepEqual(events, [
      [23, 5, 2, 0],
      [17, 5, 2, 0],
      [17, 4, 1, 1],
    ]);
    assert.deepEqual(g, plan.final);
  }
  const dead = battle(["jab", "proxyrevolver"]);
  const target = dead.foes[0];
  target.hp = 1;
  dead.foes.push({ ...target, uid: target.uid + 61, hp: 12 });
  queue(dead, 0, target.uid);
  queue(dead, 1, target.uid);
  assert.equal(queueForecast(dead).steps[1].shot, undefined);
  execute(dead);
  assert.equal(dead.revolverShots, 0);
});

test("Indemnity pays for a takedown only after the disabling card and only this cycle", () => {
  for (const leading of [false, true]) {
    const g = battle(["indemnity", "jab"]);
    const f = g.foes[0];
    f.hp = 1;
    g.foes.push({ ...f, uid: f.uid + 51, hp: 20 });
    if (leading) queue(g, 0);
    queue(g, 1, f.uid);
    if (!leading) queue(g, 0);
    let payout;
    execute(g, (_, e) => {
      if (e.kind === "card" && e.uid === 100) payout = g.buffer;
    });
    assert.equal(payout, leading ? 1 : 2);
    g.hand = [100];
    g.queue = [];
    queue(g, 0);
    execute(g, (_, e) => {
      if (e.kind === "card") payout = g.buffer;
    });
    assert.equal(payout, 1);
  }
});

test("a shielded Mirror holds the gate; removing its Buffer first or waiting releases it", () => {
  for (const leading of [true, false]) {
    const g = battle(["crack", "jab"]);
    const f = g.foes[0];
    f.id = "mirror";
    f.buffer = 2;
    g.gate = 1;
    g.gateMax = 6;
    g.cycle = 2;
    g.nodeFlags.push("gateJam");
    if (leading) queue(g, 0, "gate");
    queue(g, 1, f.uid);
    if (!leading) queue(g, 0, "gate");
    assert.equal(protectedLocks(g), 1);
    assert.deepEqual(intent(g, f), { kind: "mirror", n: 4 });
    const forecast = queueForecast(g);
    execute(g);
    assert.deepEqual(g, forecast.final);
    assert.equal(g.gate, leading ? 1 : 0);
    if (leading) assert.equal(g.strain, 4);
  }
  const g = battle([]);
  const f = g.foes[0];
  f.id = "mirror";
  f.buffer = 2;
  g.cycle = 2;
  assert.equal(protectedLocks(g), 1);
  assert.equal(intent(g, f).n, 1);
  execute(g);
  assert.equal(protectedLocks(g), 0);
});
test("late signatures arrive patched and exchanges preserve free patch kits", () => {
  const g = createGame("biohacker", 19);
  g.depth = 3;
  selectRoute(g, routeOptions(g)[0].id);
  const id = g.offers[0],
    uid = g.deck[0].uid;
  assert.equal(EXCLUSIVE[id], "biohacker");
  assert.ok(!g.deck.some((c) => c.id === id));
  g.cash = 20;
  assert.equal(buyPatch(g, uid), false);
  assert.equal(g.freePatches, 2);
  assert.ok(applyEdit(g, "install", undefined, id));
  assert.ok(g.deck.find((c) => c.id === id).up);
  g.phase = "edit";
  g.freePatches = 0;
  assert.equal(applyEdit(g, "patch", g.deck[1].uid), false);
  assert.equal(g.phase, "edit");
});
test("a reinforced reporter advertises the same extra Trace that the player receives", () => {
  const g = createGame("underground", 0);
  g.depth = 4;
  selectRoute(g, routeOptions(g).find(n=>!n.vault).id);
  applyEdit(g, "pass");
  g.gear = [];
  g.mask = 0;
  g.watch = undefined;
  g.foes = [{...g.foes[0],id:"uplink"}];
  const m = intent(g, g.foes[0]);
  assert.equal(m.n, 3);
  execute(g);
  assert.equal(g.trace, 3);
});
test("Settlement turns Mask into damage and Cross Culture rewards an existing infection", () => {
  const g = battle(["mask", "settlement"]);
  const f = g.foes[0];
  f.hp = f.max = 8;
  queue(g, 0);
  queue(g, 1, f.uid);
  execute(g);
  assert.equal(f.hp, 3);
  const h = battle(["spore", "bloom"]);
  const target = h.foes[0];
  target.hp = target.max = 9;
  queue(h, 0, target.uid);
  queue(h, 1);
  execute(h);
  assert.equal(target.hp, 5);
  assert.equal(target.rot, 3);
});
test("late route previews keep both ordinary choices and expose the optional vault", () => {
  const layouts = new Set();
  for (let i = 0; i < 36; i++) {
    const g = createGame("underground", i);
    g.depth = 3;
    const offered = routeOptions(g);
    assert.equal(offered.filter((n) => !n.vault).length, 2);
    assert.equal(offered.filter((n) => n.vault).length, 1);
    assert.deepEqual(routeOptions(g), offered);
    layouts.add(offered.map((n) => n.id).join("/"));
    const excluded = NODES[3].find((n) => !offered.some(o=>o.id===n.id));
    assert.equal(selectRoute(g, excluded.id), false);
  }
  assert.equal(layouts.size, 3);
});

test("vault programs can be scouted, taken once or declined", () => {
  for (const runner of Object.keys(RUNNERS))
    for (const depth of [3, 4]) {
      const g = createGame(runner, 168);
      g.depth = depth;
      const vault = routeOptions(g).find((n) => n.vault);
      const quoted = vaultOffers(g, depth);
      assert.equal(EXCLUSIVE[quoted[0]], runner);
      assert.equal(EXCLUSIVE[quoted[1]], undefined);
      assert.ok(DRAFT_PARTNERS[quoted[0]].includes(quoted[1]));
      assert.ok(selectRoute(g, vault.id));
      g.phase = "clear";
      const skip = structuredClone(g);
      const snapshot = structuredClone(g);
      assert.equal(takeClear(g, null, "wrong"), false);
      assert.deepEqual(g, snapshot);
      assert.deepEqual(vaultOffers(g, depth), quoted);
      assert.ok(takeClear(g, null, quoted[0]));
      assert.equal(g.deck.at(-1).id, quoted[0]);
      assert.equal(g.deck.length, 13);
      assert.equal(takeClear(g, null, quoted[0]), false);
      assert.ok(takeClear(skip, null));
      assert.equal(skip.deck.length, 12);
    }
});

test("the Watchdog counts actual locks and Integrity, includes Corruption, and respects Buffer and Mask", () => {
  const start = () => {
    const g = battle(["jab", "repeat", "crack"]);
    g.depth = 3;
    g.nodeId = "snapshot-vault";
    g.watch = { locks: 0, damage: 0 };
    g.foes[0].skip = true;
    return g;
  };
  const run = (g, expected) => {
    const f = queueForecast(g);
    assert.equal(f.odds.watchdog, Number(expected));
    let fired;
    execute(g, (_, beat) => {
      if (beat.kind === "watchdog") fired = beat.watchFired;
    });
    assert.equal(fired, expected);
    assert.deepEqual(g, f.final);
  };
  const hits = start();
  queue(hits, 0, hits.foes[0].uid);
  queue(hits, 1);
  run(hits, false);
  const armor = start();
  armor.foes[0].buffer = 1;
  armor.buffer = 1;
  queue(armor, 0, armor.foes[0].uid);
  queue(armor, 1);
  run(armor, true);
  assert.equal(armor.strain, 1);
  const poison = start();
  poison.foes[0].rot = 4;
  run(poison, false);
  const locks = start();
  locks.watch.locks = 2;
  queue(locks, 2, "gate");
  run(locks, false);
  const report = start();
  report.nodeId = "lantern-chain";
  report.mask = 1;
  run(report, true);
  assert.equal(report.trace, 2);
});
test("rig choices enforce class rules, selection uniqueness, unlock gates and a strong fixed issue", () => {
  for (const r of Object.keys(RUNNERS)) {
    const g = createGame(r, 44),
      p = equipmentPool(emptyProfile());
    prepareRig(g, 0, p);
    assert.equal(g.kitOffers.length, LOADOUTS[r].offerCount);
    assert.ok(!g.kitOffers.includes("lens"));
    assert.ok(!equipRig(g, ["not-issued"]));
    const picks = g.kitOffers.slice(0, LOADOUTS[r].picks);
    assert.ok(equipRig(g, picks));
    assert.deepEqual(g.gear, [...LOADOUTS[r].fixed, ...picks]);
  }
});
test("a full partial bar confirms a ping, retains overflow, and the third ends the run", () => {
  const g = battle(["brace"], "underground", "ticket-window");
  g.pings = 1;
  g.trace = runnerLimits(g.runner).trace - 1;
  execute(g);
  assert.equal(g.pings, 2);
  assert.equal(g.trace, 1);
  g.trace = runnerLimits(g.runner).trace - 1;
  execute(g);
  assert.equal(g.phase, "lost");
  assert.equal(g.pings, 3);
});
test("overload only charges on using a fourth slot, before a lethal opening command", () => {
  const g = battle(["mask", "brace", "brace", "brace"]);
  g.over = true;
  queue(g, 0);
  execute(g);
  assert.equal(g.overloads, 0);
  const h = battle(["mask", "brace", "brace", "brace"]);
  h.over = true;
  h.strain = runnerLimits(h.runner).strain - 2;
  for (let i = 0; i < 4; i++) queue(h, i);
  assert.equal(usedSlots(h), 4);
  assert.equal(overloadCost(h), 2);
  execute(h);
  assert.equal(h.phase, "lost");
  assert.equal(h.strain, runnerLimits(h.runner).strain);
});
test("preview leaves state and RNG untouched and agrees exactly with resolution", () => {
  const g = battle(["ram", "repeat", "mask"]);
  const id = alive(g)[0].uid;
  g.deck[0].up = true;
  queue(g, 0, id);
  queue(g, 1);
  const original = structuredClone(g);
  const predicted = preview(g);
  assert.deepEqual(g, original);
  execute(g);
  assert.deepEqual(g, predicted);
  assert.equal(g.phase, "clear");
  assert.equal(g.kills, 1);
});
test("armor spends a stack per hit, Fault loses one stack per direct hit, Corruption ignores armor", () => {
  const g = battle(["mark", "jab", "spore"]);
  const f = g.foes[0];
  f.max = f.hp = 9;
  f.plate = 2;
  f.buffer = 1;
  queue(g, 0, f.uid);
  queue(g, 1, f.uid);
  queue(g, 2, f.uid);
  execute(g);
  assert.equal(f.hp, 5);
  assert.equal(f.plate, 1);
  assert.equal(f.rot, 1);
  assert.equal(f.fault, 1);
});
test("unused Cache crosses a layer and still accepts Runtime changes", () => {
  const g = battle(["loadedcache", "crack", "discharge", "retainer"], "underground");
  g.gate = 1;
  queue(g, 0);
  queue(g, 1, "gate");
  execute(g);
  assert.equal(g.phase, "clear");
  takeClear(g);
  assert.ok(takeService(g, "leave"));
  selectRoute(g, NODES[g.depth][0].id);
  applyEdit(g, "pass");
  assert.equal(g.drivers[0].time, 1);
  assert.ok(!g.hand.includes(100));
  queue(g, 3);
  queue(g, 2, g.foes[0].uid);
  const steps = queueForecast(g).steps;
  assert.ok(steps[0].changes.some(s => s.includes("Charge +1")));
  assert.ok(steps[1].changes.some(s => s.includes("Charge -1")));
  execute(g);
  assert.equal(g.drivers[0].time, 1);
});

test("a Driver carries remaining Runtime across node edits, burns out once, and stays spent", () => {
  const g = battle(["residue", "crack", "discharge"]);
  g.gate = 1;
  queue(g, 0);
  queue(g, 1, "gate");
  execute(g);
  assert.equal(g.phase, "clear");
  assert.equal(g.drivers[0].time, 2);
  takeClear(g);
  assert.ok(takeService(g, "leave"));
  selectRoute(g, NODES[g.depth][0].id);
  applyEdit(g, "pass");
  assert.ok(!g.hand.includes(100));
  assert.equal(g.drivers[0].time, 2);
  queue(g, 2, g.foes[0].uid);
  execute(g);
  assert.equal(g.drivers.length, 0);
  assert.ok(g.spent.includes(100));
  assert.ok(![...g.draw, ...g.hand, ...g.discard].includes(100));
});
test("Mirror protects itself and Bulwark can shield a later-acting ally through next player phase", () => {
  const g = battle(["mask"]);
  g.depth = 1;
  g.phase = "route";
  selectRoute(g, "pump-gallery");
  applyEdit(g, "pass");
  if (intent(g, g.foes[0]).kind === "hit") execute(g);
  assert.equal(intent(g, g.foes[0]).kind, "protect");
  execute(g);
  assert.equal(g.foes[1].buffer, 3);
  const h = battle(["mask"]);
  h.depth = 3;
  h.phase = "route";
  selectRoute(h, "lantern-chain");
  applyEdit(h, "pass");
  execute(h);
  assert.equal(h.foes.find((f) => f.id === "mirror").buffer, 2);
  assert.equal(h.foes[0].buffer, 0);
});
test("node card payouts cannot be farmed by Repeat and a shop transaction cannot be repeated", () => {
  const g = battle(["dividend", "repeat"]);
  queue(g, 0, "gate");
  queue(g, 1);
  execute(g);
  assert.equal(g.earned, 2);
  g.phase = "edit";
  g.cash = 15;
  g.shop = ["filter"];
  assert.ok(buyHardware(g, "filter"));
  assert.ok(!buyHardware(g, "filter"));
  assert.equal(g.cash, 10);
  g.depth = 2;
  assert.ok(buyPatch(g, 100));
  assert.ok(!buyPatch(g, 101));
  assert.equal(g.cash, 4);
  assert.equal(g.phase, "edit");
});
test("rare deals respect the third-ping boundary and award only shared or own rare cards", () => {
  const g = fightEvent("odd-fare");
  g.pings = 2;
  assert.ok(eventReason(g, "rarePing"));
  assert.equal(applyEvent(g, "rarePing"), false);
  g.pings = 1;
  assert.ok(applyEvent(g, "rarePing"));
  assert.equal(g.pings, 2);
  const c = g.deck.at(-1);
  assert.equal(CARDS[c.id].tier, "rare");
  assert.ok(!EXCLUSIVE[c.id] || EXCLUSIVE[c.id] === "corpo");
});
test("class victory unlocks just the next security rank for that class and saves once", () => {
  const g = createGame("biohacker", 901);
  g.phase = "won";
  g.path = NODES.map((n) => n[0].id);
  g.kills = 3;
  g.earned = 24;
  const p = emptyProfile();
  checkProfile(p, g);
  checkProfile(p, g);
  assert.equal(p.finished.length, 1);
  assert.deepEqual(p.finished[0].stats,g.stats);
  assert.notEqual(p.finished[0].stats,g.stats);
  assert.equal(p.finished[0].pings,g.pings);
  assert.equal(p.credits, 24);
  assert.equal(maxRank(p, "biohacker"), 1);
  assert.equal(maxRank(p, "corpo"), 0);
  assert.ok(equipmentPool(p).includes("lens"));
});
test("stronger ranks add locks and Integrity; last two locks stay held by an intact Pylon", () => {
  const g = createGame("corpo", 12);
  prepareRig(g, 2, equipmentPool(emptyProfile()));
  equipRig(g, [g.kitOffers[0]]);
  g.depth = 5;
  selectRoute(g, "black-pylon");
  applyEdit(g, "pass");
  assert.equal(g.gateMax, 12);
  assert.equal(g.foes[0].hp, FOES.pylon.hp + 2);
  g.gate = 2;
  g.deck = [{ uid: 999, id: "lever", up: true }];
  g.hand = [999];
  g.draw = [];
  g.discard = [];
  enqueue(g, 999, "gate");
  let afterCommand;
  execute(g, (state, e) => {
    if (e.kind === "card") afterCommand = state.gate;
  });
  assert.equal(afterCommand, 2);
});

test("each runner survives below its limits and loses exactly at the threshold", () => {
  const classes = Object.keys(RUNNERS);
  for (const key of ["strain", "trace"])
    assert.equal(new Set(classes.map((r) => runnerLimits(r)[key])).size, 4);
  for (const r of classes) {
    const caps = runnerLimits(r);
    assert.ok(caps.strain > 11);
    for (const [node, key] of [
      ["ticket-window", "trace"],
      ["bell-buoy", "strain"],
    ]) {
      for (const delta of [0, 1]) {
        const g = battle(["brace"], r, node);
        g.pings = 2;
        g[key] = caps[key] - 2 - delta;
        assert.equal(preview(g).phase, delta ? "fight" : "lost");
        execute(g);
        if (delta) assert.equal(g[key], caps[key] - 1);
        else if (key === "trace") assert.equal(g.pings, 3);
        else assert.equal(g.strain, caps.strain);
      }
    }
    const g = createGame(r, 50);
    g.strain = caps.strain - 2;
    assert.ok(eventReason(g, "manifest"));
    g.strain--;
    assert.ok(!eventReason(g, "manifest"));
  }
});
test("rig labels summarize choices without changing the offer pools", () => {
  assert.equal(kitLabel("biohacker"), "Somatic Link + 1 module of choice");
  assert.equal(kitLabel("corpo"), "Diplomatic Seal + 1 module of choice");
  assert.equal(kitLabel("specops"), "Breach Rig");
  assert.equal(kitLabel("underground"), "3 modules of choice");
});
test("the first direct hit grants Buffer only with the Breach Rig", () => {
  for (const equipped of [true, false]) {
    const g = battle(["jab"], equipped ? "corpo" : "specops");
    g.foes[0].hp = 2;
    if (equipped) g.gear = ["breachrig"];
    queue(g, 0, g.foes[0].uid);
    execute(g);
    assert.equal(g.gateMax, g.gate);
    assert.equal(g.buffer, equipped ? 1 : 0);
    assert.equal(g.mask, 0);
  }
});
test("Breach Rig previews three hits across slots, caps the payout, and resets next cycle", () => {
  const g = battle(["jab", "repeat", "jab"], "specops");
  g.gear = ["breachrig"];
  g.foes[0].hp = g.foes[0].max = 40;
  const uid = g.foes[0].uid;
  queue(g, 0, uid);
  queue(g, 1);
  queue(g, 2, uid);
  const forecast = queueForecast(g);
  const plan = forecast.triggers["g-breachrig"];
  assert.deepEqual(plan.slots, [100, 101, 102]);
  assert.deepEqual(
    plan.moments.map((m) => m.amounts),
    [["+1 Buffer"], ["−1 lock"], ["+1 Mask"]],
  );
  const cues = [];
  execute(g, (_, beat) => {
    for (const p of beat.gearPulses ?? [])
      if (p.id === "breachrig") cues.push([beat.uid, p.effect, p.amount]);
  });
  assert.deepEqual(cues, [
    [100, "buffer", 1],
    [101, "locks", -1],
    [102, "mask", 1],
  ]);
  assert.deepEqual(g, forecast.final);
  assert.equal(g.cycle, 2);
  queue(g, 0, uid);
  assert.deepEqual(
    queueForecast(g).triggers["g-breachrig"].moments[0].amounts,
    ["+1 Buffer"],
  );
});
test("Harvest trades only available Corruption for recovery and gate progress without hitting", () => {
  assert.deepEqual(effectsOf("harvest"), ["corruption", "recovery", "locks"]);
  for (const up of [false, true]) {
    for (const stacks of [0, 1, 2, 4]) {
      const g = battle(["harvest"], "biohacker");
      g.deck[0].up = up;
      const f = g.foes[0];
      Object.assign(f, { hp: 20, max: 20, rot: stacks, fault: 2 });
      g.strain = 5;
      g.gate = g.gateMax = 9;
      queue(g, 0, f.uid);
      const forecast = queueForecast(g);
      const amount = Math.min(stacks, up ? 3 : 2);
      let result;
      execute(g, (state, beat) => {
        if (beat.kind === "card")
          result = [f.rot, state.strain, state.gate, f.hp, f.fault];
      });
      assert.deepEqual(result, [stacks - amount, 5 - amount, 9 - amount, 20, 2]);
      assert.deepEqual(g, forecast.final);
    }
  }
});

test("Dense Packet rewards Plating and Reclaim gains damage only when patched", () => {
  for (const up of [false, true]) {
    for (const plated of [false, true]) {
      const g = battle(["slug", "salvage"], "specops");
      const f = g.foes[0];
      Object.assign(f, { hp: 20, max: 20, plate: Number(plated), buffer: 0 });
      for (const c of g.deck) c.up = up;
      queue(g, 0, f.uid);
      queue(g, 1, f.uid);
      const forecast = queueForecast(g);
      const hp = [];
      execute(g, (state, beat) => {
        if (beat.kind === "card") hp.push(f.hp);
      });
      // One Plating absorbs one point before Integrity takes the rest.
      const afterPacket = 20 - (plated ? 4 : 2) - Number(up);
      assert.deepEqual(hp, [afterPacket, afterPacket - (up ? 3 : 2)]);
      assert.deepEqual(g, forecast.final);
    }
  }
});

test("Pulse Guard rewards an actual gate opening and respects queue order", () => {
  for (const up of [false, true]) {
    for (const [sequence, expected] of [
      ["gate first", 6],
      ["daemon first", 4],
      ["guard first", 2],
      ["held gate", 2],
    ]) {
      const g = battle(["crack", "harness"], "specops");
      g.gear = ["breachrig"];
      g.deck[1].up = up;
      const f = g.foes[0];
      Object.assign(f, { id: "pylon", max: 18, hp: 18 });
      if (sequence === "held gate") g.gate = 2;
      if (sequence === "guard first") queue(g, 1);
      queue(g, 0, sequence === "daemon first" ? f.uid : "gate");
      if (sequence !== "guard first") queue(g, 1);
      const forecast = queueForecast(g);
      let buffer;
      execute(g, (state, beat) => {
        if (beat.kind === "card" && beat.uid === 101) buffer = state.buffer;
      });
      const rigBuffer = sequence === "daemon first" ? 1 : 0;
      assert.equal(buffer, expected + Number(up) + rigBuffer, sequence);
      assert.deepEqual(g, forecast.final);
      assert.ok(!g.flags.includes("openedGateCommand"));
    }
  }
});
test("Ghost Field checks the relay before firing and singles out active interlocks", () => {
  for (const up of [false, true]) {
    for (const gateFirst of [true, false]) {
      const g = battle(["crack", "smoke"], "specops");
      g.deck[1].up = up;
      g.gear = ["breachrig"];
      g.gateMax = 10;
      g.gate = 6;
      const f = g.foes[0];
      g.foes = ["pylon", "mirror", "warden", "uplink"].map((id, i) => ({
        ...f,
        id,
        uid: f.uid + i,
        hp: id === "warden" ? 9 : 18,
        max: 18,
        buffer: Number(id === "mirror"),
        plate: 0,
      }));
      if (gateFirst) queue(g, 0, "gate");
      queue(g, 1);
      if (!gateFirst) queue(g, 0, "gate");
      const forecast = queueForecast(g);
      let snapshot;
      execute(g, (state, beat) => {
        if (beat.kind === "card" && beat.uid === 101)
          snapshot = [state.mask, ...state.foes.map((f) => f.hp)];
      });
      // The rig can trip the relay during the volley. Only a relay already
      // tripped when Ghost Field fires empowers this Command.
      assert.deepEqual(snapshot, [
        4 + Number(up),
        gateFirst ? 16 : 17,
        gateFirst ? 17 : 18,
        8,
        17,
      ]);
      assert.deepEqual(g, forecast.final);
    }
  }
});
test("queue moves keep targets bound to commands and affect chained effects", () => {
  const g = battle(["jab", "repeat"]);
  const f = g.foes[0];
  queue(g, 0, f.uid);
  queue(g, 1);
  const chained = preview(g);
  assert.ok(!reorderQueue(g, 0, 2));
  assert.ok(reorderQueue(g, 0, 1));
  assert.equal(g.queue[1].target, f.uid);
  assert.equal(preview(g).foes[0].hp, chained.foes[0].hp + 2);
});
test("a patch bench offers three stable eligible choices and honors only those choices", () => {
  const g = createGame("corpo", 51);
  g.depth = 2;
  g.cash = 20;
  selectRoute(g, routeOptions(g)[0].id);
  assert.equal(serviceKind(g.depth), "patch");
  const opts = patchOffer(g);
  assert.equal(new Set(opts.map((c) => c.id)).size, 3);
  const non = g.deck.find((c) => !opts.includes(c));
  assert.ok(!buyPatch(g, non.uid));
  assert.ok(!applyEdit(g, "patch", non.uid));
  assert.deepEqual(opts, patchOffer(g));
  const free = g.freePatches;
  assert.ok(buyPatch(g, opts[0].uid));
  assert.equal(g.cash, 14);
  assert.equal(g.freePatches, free);
  assert.ok(!patchOffer(g).includes(opts[0]));
  assert.ok(applyEdit(g, "patch", patchOffer(g)[0].uid));
  assert.equal(g.freePatches, free - 1);
});
test("a half-open gate jams once and a half-damaged interlock releases", () => {
  const g = battle(["lever"]);
  queue(g, 0, "gate");
  execute(g, undefined, () => 1);
  assert.equal(g.gate, 3);
  assert.equal(g.strain, 0);
  assert.ok(g.nodeFlags.includes("gateJam"));
  g.gate = g.gateMax;
  g.hand = [100];
  queue(g, 0, "gate");
  execute(g);
  assert.equal(g.trace, 2);
  const f = g.foes[0];
  f.id = "pylon";
  f.hp = f.max = 18;
  f.hp = 10;
  assert.equal(protectedLocks(g), 2);
  f.hp--;
  assert.equal(protectedLocks(g), 0);
});

test("hand insertion keeps other targets and rejects invalid indexes without changing the queue", () => {
  const g = battle(["crack", "lever", "brace"]);
  const uid = g.foes[0].uid;
  queue(g, 0, uid);
  for (const i of [-1, 2, 0.5, NaN])
    assert.equal(enqueue(g, 101, "gate", i), false);
  assert.deepEqual(g.queue, [{ uid: 100, target: uid }]);
  assert.equal(enqueue(g, 101, "gate", 0), true);
  assert.deepEqual(g.queue, [
    { uid: 101, target: "gate" },
    { uid: 100, target: uid },
  ]);
  assert.equal(usedSlots(g), 3);
  assert.equal(enqueue(g, 102, "self", 1), false);
});

test("library offers keep one signature, two shared IDs and at least two types", () => {
  for (const r in RUNNERS)
    for (let seed = 1; seed <= 64; seed++) {
      const g = createGame(r, seed);
      g.depth = 1;
      selectRoute(g, routeOptions(g)[0].id);
      assert.equal(new Set(g.offers).size, 3);
      assert.equal(g.offers.filter((id) => EXCLUSIVE[id] === r).length, 1);
      assert.equal(g.offers.filter((id) => !EXCLUSIVE[id]).length, 2);
      assert.ok(new Set(g.offers.map((id) => CARDS[id].kind)).size >= 2);
    }
});
test("preload trades the draft for one existing opening card once, with the usual hand size", () => {
  const g = createGame("corpo", 4);
  g.depth = 1;
  selectRoute(g, routeOptions(g)[0].id);
  const saved = structuredClone(g);
  const normal = structuredClone(g);
  applyEdit(normal, "pass");
  const c = preloadable(g).find((c) => !normal.hand.includes(c.uid));
  g.spent.push(c.uid);
  assert.equal(applyEdit(g, "preload", c.uid), false);
  g.spent.pop();
  assert.deepEqual(g, saved);
  assert.equal(applyEdit(g, "preload", c.uid), true);
  assert.equal(g.hand[0], c.uid);
  assert.equal(g.hand.length, normal.hand.length);
  assert.deepEqual(g.deck, normal.deck);
  assert.equal(g.rng, normal.rng);
  assert.deepEqual(
    [...g.hand, ...g.draw].sort(),
    [...normal.hand, ...normal.draw].sort(),
  );
  assert.equal(applyEdit(g, "preload", c.uid), false);
  const p = createGame("corpo", 4);
  p.depth = 2;
  selectRoute(p, routeOptions(p)[0].id);
  assert.equal(applyEdit(p, "preload", p.deck[0].uid), false);
});
test("partition scans match the empty opening cycle and leave the live state unchanged", () => {
  for (let rank = 0; rank <= 2; rank++)
    for (let depth = 0; depth < 6; depth++) {
      const g = createGame("specops", 318);
      g.rank = rank;
      g.depth = depth;
      g.trace = 4;
      g.pings = 1;
      g.nextNodeEffect = "quiet";
      for (const n of routeOptions(g)) {
        const saved = structuredClone(g),
          read = openingScan(g, n.id);
        assert.deepEqual(saved, g);
        const entered = structuredClone(g);
        selectRoute(entered, n.id);
        if (depth) applyEdit(entered, "pass");
        const next = preview(entered);
        assert.deepEqual(read, {
          lost: next.phase === "lost",
          strain: next.strain - entered.strain,
          trace:
            next.trace -
            entered.trace +
            (next.pings - entered.pings) * runnerLimits(g.runner).trace,
        });
      }
    }
});
test("combining a routine clear with its relay immediately awards First Contact", () => {
  const p = emptyProfile(),
    g = createGame("corpo", 7);
  selectRoute(g, routeOptions(g)[0].id);
  g.gate = 0;
  execute(g);
  takeClear(g, null);
  assert.equal(g.phase, "route");
  assert.ok(g.servicePending);
  checkProfile(p, g);
  assert.ok(p.goals.includes("firstClear"));
});

test("Expense Account sells available Mask once and permits a later sale after an empty use", () => {
  const g = battle(["mandate", "mask", "mandate", "repeat"]);
  queue(g, 0, "gate");
  queue(g, 1);
  queue(g, 2, "gate");
  g.over = true;
  queue(g, 3);
  const { steps, final } = queueForecast(g);
  assert.equal(final.earned, 4);
  assert.ok(
    steps[2].changes.includes("Mask −2") ||
      steps[2].changes.includes("Mask -2"),
  );
  assert.ok(steps[2].changes.includes("₠ +4"));
  assert.equal(steps[3].predecessor, 102);
});
test("Relay Dividend pays its jam premium only when its own lock trips a live relay", () => {
  const g = battle(["dividend", "repeat"]);
  g.gate = 4;
  g.gateMax = 6;
  queue(g, 0, "gate");
  queue(g, 1);
  const { steps, final } = queueForecast(g);
  assert.ok(steps[0].changes.includes("₠ +4"));
  assert.ok(steps[0].changes.includes("Sentry jammed"));
  assert.equal(final.earned, 4);
});
test("execution breakdown uses the live resolver, describes dead targets and unused slots, and keeps the run unchanged", () => {
  const g = battle(["jab", "crack", "lever"]);
  g.over = true;
  g.foes[0].hp = 1;
  g.foes.push({ ...g.foes[0], uid: 999, id: "ledger", hp: 8, max: 8 });
  g.gate = 2;
  queue(g, 0, g.foes[0].uid);
  queue(g, 1, g.foes[0].uid);
  queue(g, 2, "gate");
  const before = structuredClone(g),
    report = queueForecast(g);
  assert.deepEqual(before, g);
  assert.deepEqual(
    report.possible.map((s) => s.phase),
    ["clear", "clear", "clear"],
  );
  assert.equal(report.steps[2].rollRange, "Roll 2–4 locks");
  assert.ok(report.steps[0].changes.includes("Sentry offline"));
  assert.equal(report.steps[1].note, "Target already offline");
  const h = battle(["repeat", "lever", "jab"]);
  h.over = true;
  h.gate = 2;
  queue(h, 0);
  queue(h, 1, "gate");
  queue(h, 2, h.foes[0].uid);
  const x = queueForecast(h);
  assert.equal(x.steps[0].note, "Needs a preceding Command");
  assert.equal(x.steps[2].reached, false);
  assert.equal(x.steps[2].note, "Layer cleared before this slot");
});

test("Overprint opens one extra lock only immediately after an Operator or Driver", () => {
  for (const up of [false, true]) {
    for (const [prefix, linked] of [
      [[], false],
      [["crack", "splice"], true],
      [["loopdeck"], true],
      [["loopdeck", "crack"], false],
    ]) {
      const g = battle([...prefix, "overprint"], "underground");
      g.gate = g.gateMax = 10;
      g.deck.at(-1).up = up;
      g.drivers = [{ uid: 700, id: "loadedcache", time: 3, up: false }];
      prefix.forEach((id, i) => queue(g, i, id === "crack" ? g.foes[0].uid : "self"));
      queue(g, prefix.length, "gate");
      const forecast = queueForecast(g);
      assert.equal(forecast.steps.at(-1).predecessor, linked ? g.deck.at(-2).uid : undefined);
      const expected = g.gate - 1 - Number(up) - Number(linked);
      assert.equal(forecast.final.gate, expected);
      execute(g);
      assert.equal(g.gate, expected);
    }
  }
});

test("a fresh Driver sets up Sideband, but cannot be replayed like a Command", () => {
  for (const up of [false,true]) {
    const g=battle(["loopdeck","sideband","repeat"],"underground");
    g.foes[0].hp=g.foes[0].max=24;
    g.deck[1].up=up;
    queue(g,0);queue(g,1,g.foes[0].uid);
    const prediction=queueForecast(g);
    assert.equal(prediction.steps[1].predecessor,100);
    const damage=cardRoll(g,g.deck[1])+2;
    let fired;
    execute(g,(state,e)=>{if(e.uid===101)fired=[state.foes[0].hp,state.mask];});
    assert.deepEqual(fired,[24-damage,1]);
    assert.equal(prediction.final.foes[0].hp,g.foes[0].hp);
    const h=battle(["loopdeck","repeat"],"underground");
    queue(h,0);queue(h,1);
    assert.equal(queueForecast(h).steps[1].note,"Needs a preceding Command");
  }
});

test("hover targets follow defense use, suppressed actions, recipients and possible rolls",()=>{
  const g=battle(["badsector"],"underground");
  const f=g.foes[0];
  Object.assign(f,{id:"sentry",hp:2});
  g.buffer=1;
  const targets=()=>queueForecast(g).targets[f.uid];
  assert.deepEqual(new Set(targets().certain),new Set(["strain@strain","buffer@buffer"]));
  f.skip=true;
  assert.deepEqual(targets().certain,[]);
  f.skip=false;
  f.id="uplink";
  g.mask=1;
  assert.deepEqual(new Set(targets().certain),new Set(["trace@trace","mask@mask"]));
  queue(g,0,f.uid);
  assert.deepEqual(targets().certain,[]);
  assert.deepEqual(new Set(targets().possible),new Set(["trace@trace","mask@mask"]));
  g.queue=[];
  f.id="spooler";
  g.foes.push({...f,uid:71,id:"coil",hp:4,max:5},{...f,uid:72,id:"coil",hp:1,max:10});
  assert.deepEqual(targets().certain,["recovery@72"]);
  f.id="reaper";
  g.drivers=[{id:"plate",uid:120,time:2,up:false}];
  assert.deepEqual(targets().certain,["runtime@driver-120"]);
});

test("Ghost Beat follows the preceding target and Sideband pays for its position", () => {
  for (const up of [false, true]) {
    const g = battle(["crack", "ghostbeat", "sideband"], "underground");
    const a = g.foes[0];
    a.hp = a.max = 20;
    g.foes = [a, { ...a, uid: a.uid + 37 }];
    const b = g.foes[1];
    g.deck[1].up = g.deck[2].up = up;
    const linkedDamage = cardRoll(g, g.deck[2]) + 2;
    queue(g, 0, a.uid);
    queue(g, 1);
    queue(g, 2, b.uid);
    const beats = [];
    execute(g, (state, e) => {
      if (e.kind === "card") beats.push([a.hp, b.hp, state.mask]);
    });
    const splash = 2;
    assert.deepEqual(beats, [
      [19, 20, 0],
      [19 - splash, 20 - splash, 0],
      [19 - splash, 20 - splash - linkedDamage, 1],
    ]);

    const other = battle(["crack", "ghostbeat", "sideband"], "underground");
    other.deck[1].up = up;
    const unlinkedDamage = cardRoll(other, other.deck[2]);
    const gate = other.gate;
    queue(other, 2, other.foes[0].uid);
    queue(other, 0, "gate");
    queue(other, 1);
    const snapshots = [];
    execute(other, (state, e) => {
      if (e.kind === "card")
        snapshots.push([state.gate, state.mask, state.foes[0].hp]);
    });
    assert.equal(snapshots[0][1], 0);
    assert.equal(snapshots[0][2], other.foes[0].max - unlinkedDamage);
    assert.equal(snapshots[2][0], Math.max(0, gate - 1 - (up ? 3 : 2)));
  }
});

test("Spotter can finish a trace and forecast counts Tag, suppression, dampening and Black Site once", () => {
  const g = battle([]);
  const a = g.foes[0];
  Object.assign(a, { id: "spotter", born: 0 });
  g.foes = [a];
  g.tags = 2;
  g.mask = 1;
  assert.equal(intent(g, a).kind, "trace");
  assert.match(queueForecast(g).daemons[a.uid].channels[0].text, /\+3/);
  execute(g);
  assert.equal(g.trace, 2);
  assert.equal(g.tags, 0);

  const h = battle([]);
  const spotter = h.foes[0];
  Object.assign(spotter, { id: "spotter", born: 0 });
  const muted = { ...spotter, id: "uplink", uid: spotter.uid + 1, mute: 3 };
  const reporter = { ...muted, uid: muted.uid + 1, mute: 0 };
  h.foes = [spotter, muted, reporter];
  h.rank = 2;
  const forecast = queueForecast(h);
  const moves = [];
  execute(h, (_, e) => {
    if (e.kind === "enemy") moves.push([e.move.kind, e.move.n]);
  });
  assert.deepEqual(moves, [
    ["tag", 1],
    ["trace", 0],
    ["trace", 3],
  ]);
  assert.equal(h.trace, 3);
  assert.deepEqual(h, forecast.final);
  h.foes = [spotter];
  spotter.skip = true;
  h.tags = 2;
  const old = h.trace;
  execute(h);
  assert.equal(h.trace, old);
  assert.equal(h.tags, 2);
});

test("Ledger accelerates its repair at half locks, including a card played this cycle", () => {
  const g = battle(["crack"]);
  const f = g.foes[0];
  f.id = "ledger";
  f.born = 0;
  g.foes = [f];
  g.cycle = 2;
  g.gateMax = 8;
  g.gate = 5;
  assert.deepEqual(intent(g, f), { kind: "repair", n: 1 });
  g.nodeFlags.push("gateJam");
  queue(g, 0, "gate");
  const forecast = queueForecast(g);
  assert.match(forecast.daemons[f.uid].channels[0].text, /3/);
  execute(g);
  assert.equal(g.gate, 7);
  assert.deepEqual(g, forecast.final);
});

test("draft partners survive a patch bench and reload and leave two other offers open", () => {
  for (const [id, partners] of Object.entries(DRAFT_PARTNERS)) {
    assert.equal(CARDS[id].tier, "field");
    for (const partner of partners) assert.equal(CARDS[partner].tier, "field");
  }
  for (const op of ["install", "replace"]) {
    let g = createGame("corpo", 47);
    g.depth = 1;
    selectRoute(g, routeOptions(g)[0].id);
    g.offers = ["knightfork"];
    assert.deepEqual(
      draftPartners(g, "knightfork").map((c) => c.id),
      ["chessblade"],
    );
    assert.ok(applyEdit(g, op, g.deck[0].uid, "knightfork"));
    g.phase = "route";
    g.depth = 2;
    selectRoute(g, routeOptions(g)[0].id);
    applyEdit(g, "pass");
    g = JSON.parse(JSON.stringify(g));
    g.phase = "route";
    g.depth = 3;
    selectRoute(g, routeOptions(g)[0].id);
    assert.equal(g.offers.filter((id) => id === "chessblade").length, 1);
    assert.equal(g.offers.filter((id) => !EXCLUSIVE[id]).length, 2);
    assert.ok(new Set(g.offers.map((id) => CARDS[id].kind)).size >= 2);
    applyEdit(g, "preload", g.deck[0].uid);
    assert.equal(g.lastDraft, undefined);
    assert.ok(!draftPartners(g, "splitwave").some((c) => c.id === "spotweld"));
  }
});

test("the quoted signature exchange is stable, paid once and preserves both shared offers", () => {
  for (const runner of Object.keys(RUNNERS))
    for (let seed = 0; seed < 24; seed++) {
      const g = createGame(runner, seed);
      g.depth = 1;
      selectRoute(g, routeOptions(g)[0].id);
      const quote = alternateSignature(g);
      assert.ok(quote);
      assert.deepEqual(
        alternateSignature(JSON.parse(JSON.stringify(g))),
        quote,
      );
      const offers = [...g.offers];
      g.cash = EXCHANGE_PRICE - 1;
      const before = structuredClone(g);
      assert.equal(exchangeSignature(g), false);
      assert.deepEqual(g, before);
      g.cash = EXCHANGE_PRICE;
      assert.ok(exchangeSignature(g));
      assert.equal(g.cash, 0);
      assert.deepEqual(
        g.offers,
        offers.map((id) => (id === quote.current ? quote.next : id)),
      );
      assert.equal(EXCLUSIVE[quote.next], runner);
      assert.equal(new Set(g.offers).size, 3);
      assert.ok(new Set(g.offers.map((id) => CARDS[id].kind)).size >= 2);
      g.cash = 10;
      assert.equal(exchangeSignature(g), false);
      assert.equal(applyEdit(g, "install", undefined, quote.current), false);
      assert.ok(applyEdit(g, "install", undefined, quote.next));
      g.phase = "route";
      g.depth = 3;
      selectRoute(g, routeOptions(g)[0].id);
      assert.equal(alternateSignature(g), undefined);
      assert.equal(g.cash, 10);
    }
  const g = createGame("corpo", 2);
  g.depth = 2;
  selectRoute(g, routeOptions(g)[0].id);
  g.cash = 10;
  assert.equal(exchangeSignature(g), false);
  assert.equal(g.cash, 10);
});

test("the root scan, final draft and saved opening agree across seeds and classes", () => {
  const seen = new Set();
  for (const runner of Object.keys(RUNNERS))
    for (let seed = 0; seed < 48; seed++) {
      const g = createGame(runner, seed);
      g.lastDraft = g.deck[1].id;
      const id = rootProfile(seed),
        profile = ROOT_PROFILES[id];
      seen.add(id);
      g.depth = 5;
      const route = routeOptions(g)[0];
      assert.deepEqual(route.foes, profile.foes);
      const before = structuredClone(g);
      openingScan(g, route.id);
      assert.deepEqual(g, before);
      assert.ok(selectRoute(g, route.id));
      assert.equal(g.offers.length, 3);
      assert.ok(g.offers.some((key) => profile.answers.includes(key)));
      assert.equal(new Set(g.offers).size, 3);
      assert.equal(
        g.offers.filter((key) => EXCLUSIVE[key] === runner).length,
        1,
      );
      assert.ok(new Set(g.offers.map((key) => CARDS[key].kind)).size >= 2);
      const saved = JSON.parse(JSON.stringify(g));
      const pick = saved.offers[seed % 3],
        uid = saved.nextId;
      assert.ok(
        applyEdit(
          saved,
          seed % 2 ? "install" : "replace",
          saved.deck[0].uid,
          pick,
        ),
      );
      assert.deepEqual(
        saved.foes.map((f) => f.id),
        route.foes,
      );
      assert.equal(saved.activeRoot, id);
      assert.ok(saved.hand.includes(uid));
      assert.equal(saved.deck.find((c) => c.uid === uid).id, pick);
      assert.equal(saved.hand.length, 5);
      assert.equal(saved.foes[0].buffer, id === "shell" ? 4 : 0);
    }
  assert.equal(seen.size, 2);
});
test("shell refresh, break and bypass use the real action order", () => {
  const g = battle(["jab", "jab"]);
  g.activeRoot = "shell";
  const f = g.foes[0];
  Object.assign(f, { id: "pylon", hp: 18, max: 18, buffer: 4, plate: 0 });
  queue(g, 0, f.uid);
  queue(g, 1, f.uid);
  const forecast = queueForecast(g);
  const hits = [],
    enemy = [];
  let refresh = 0;
  execute(g, (_, e) => {
    if (e.kind === "card") hits.push([f.buffer, f.hp, f.skip]);
    if (e.kind === "enemy") enemy.push(e.label);
    if (e.kind === "shield") refresh++;
  });
  assert.deepEqual(hits, [
    [2, 18, false],
    [0, 18, true],
  ]);
  assert.deepEqual(enemy, ["Suppressed"]);
  assert.equal(refresh, 1);
  assert.equal(f.buffer, 4);
  assert.deepEqual(g, forecast.final);
  const b = battle(["pierce", "spore"]);
  b.activeRoot = "shell";
  const p = b.foes[0];
  Object.assign(p, { id: "pylon", hp: 18, max: 18, buffer: 4 });
  queue(b, 0, p.uid);
  queue(b, 1, p.uid);
  let direct;
  execute(b, (_, e) => {
    if (e.kind === "card" && e.uid === 100) direct = [p.hp, p.buffer, p.skip];
  });
  assert.deepEqual(direct, [16, 4, false]);
  assert.equal(p.hp, 14);
});
test("the Watchdog forecast branches on Unseal, and each Root counter also silences its pulse", () => {
  const roll = battle(["lever"]);
  Object.assign(roll, {
    depth: 3,
    nodeId: "snapshot-vault",
    gate: 12,
    gateMax: 12,
    watch: { locks: 0, damage: 0 },
  });
  roll.foes[0].skip = true;
  queue(roll, 0, "gate");
  assert.ok(Math.abs(queueForecast(roll).odds.watchdog - 1 / 3) < 1e-8);
  for (const profile of ["shell", "relay"]) {
    const g = battle(profile === "shell" ? ["jab", "repeat"] : []);
    Object.assign(g, {
      activeRoot: profile,
      depth: 5,
      nodeId: "black-pylon",
      watch: { locks: 0, damage: 0 },
    });
    if (profile === "shell") {
      Object.assign(g.foes[0], {
        id: "pylon",
        hp: 20,
        max: 20,
        plate: 0,
        buffer: 4,
      });
      queue(g, 0, g.foes[0].uid);
      queue(g, 1);
    } else {
      g.foes[0].id = "uplink";
      g.mask = 3;
    }
    let receipt;
    execute(g, (_, e) => {
      if (e.kind === "watchdog") receipt = e;
    });
    assert.equal(receipt.watchFired, false);
    assert.equal(g.strain, 0);
    assert.equal(g.trace, 0);
  }
});
test("relay forecasts the actual locks from Uplink reports, including silence, bounds and jam", () => {
  for (const [mask, mute, skip, gate, expected] of [
    [1, 0, false, 5, 8],
    [3, 0, false, 5, 3],
    [2, 1, false, 5, 3],
    [0, 3, false, 5, 5],
    [0, 0, true, 5, 5],
    [0, 0, false, 10, 11],
    [3, 0, false, 1, 0],
  ]) {
    const g = battle([]);
    g.depth = 5;
    g.nodeId = "black-pylon";
    g.activeRoot = "relay";
    g.gate = gate;
    g.gateMax = 11;
    g.mask = mask;
    const f = g.foes[0];
    Object.assign(f, { id: "uplink", skip, mute });
    const forecast = queueForecast(g),
      plan = forecast.daemons[f.uid];
    execute(g);
    assert.equal(g.gate, expected);
    assert.deepEqual(g, forecast.final);
    const line = plan.channels.find((c) => c.effect === "locks");
    if (expected !== gate)
      assert.equal(
        line.text,
        (expected > gate ? "Relock " : "Open ") + Math.abs(expected - gate),
      );
    else assert.equal(line, undefined);
    if (!expected) assert.equal(g.phase, "won");
  }
  const g = battle([]);
  g.depth = 5;
  g.nodeId = "black-pylon";
  g.activeRoot = "relay";
  g.gate = 3;
  g.gateMax = 11;
  g.mask = 3;
  const f = g.foes[0];
  f.id = "uplink";
  g.foes.push({ ...f, id: "pylon", uid: f.uid + 60, skip: true });
  execute(g);
  assert.equal(g.gate, 2);
});
test("resuming a pre-protocol final fight keeps its existing properties", () => {
  const g = battle([]);
  g.depth = 5;
  g.nodeId = "black-pylon";
  g.foes[0].id = "uplink";
  g.gate = 4;
  g.gateMax = 11;
  execute(g);
  assert.equal(g.gate, 4);
  assert.equal(g.trace, 3);
  assert.equal(g.foes[0].buffer, 0);
});

test("an older saved final library gains a counter without rerolling its signature, shop or RNG", () => {
  const g = createGame("corpo", 0);
  g.depth = 5;
  selectRoute(g, "black-pylon");
  g.offers = ["chessblade", "echo", "plate"];
  g.signatureExchanged = true;
  const { rng, cash } = g,
    shop = [...g.shop];
  restoreLibrary(g);
  assert.equal(g.offers[0], "chessblade");
  assert.ok(g.offers.some((id) => ROOT_PROFILES.shell.answers.includes(id)));
  assert.equal(g.signatureExchanged, true);
  assert.equal(g.rng, rng);
  assert.equal(g.cash, cash);
  assert.deepEqual(g.shop, shop);
  const saved = structuredClone(g);
  restoreLibrary(g);
  assert.deepEqual(g, saved);
});

test("lock pilot protects the last usable combo piece without rewarding duplicates", () => {
  for (const [runner, id] of [
    ["underground", "repeat"],
    ["underground", "sideband"],
    ["underground", "overprint"],
    ["corpo", "cutout"],
    ["specops", "burst"],
  ]) {
    const card = { id, uid: 1, up: false };
    const offer = { id, up: false };
    const g = { runner, spent: [], deck: [card] };
    assert.equal(breachFit(g, card), 2);
    assert.equal(breachFit(g, offer), 0);
    g.deck.push({ ...card, uid: 2 });
    assert.equal(breachFit(g, card), 0);
    g.spent.push(2);
    assert.equal(breachFit(g, card), 2);
  }
});

test("legacy lock scoring and Biohacker still reward repeated lock cards", () => {
  for (const [runner, id] of [["biohacker", "bloodkey"], ["underground", "overprint"]]) {
    const g = { runner, spent: [], deck: [{ id, uid: 1 }] };
    const offer = { id, up: false };
    assert.equal(breachFit(g, offer, true), 6);
    assert.equal(breachFit(g, offer), runner === "biohacker" ? 6 : 0);
  }
});

test("Underground has seven Commands and two Bad Sectors without changing starter foil order", () => {
  const {deck} = RUNNERS.underground;
  assert.equal(deck.filter(id=>CARDS[id].kind==="Command").length,7);
  assert.equal(deck.filter(id=>id==="badsector").length,2);
  assert.deepEqual([...new Set(deck)],["crack","badsector","sideband","repeat","loopdeck","splice","ghostbeat","afterimage","counterfeit"]);
});

test("each runner has 12 field and 3 rare exclusives, with three pairs in a rare-free starter", () => {
  for (const [runner, { deck }] of Object.entries(RUNNERS)) {
    const pool = Object.values(CARDS).filter(c => EXCLUSIVE[c.id] === runner);
    assert.equal(pool.filter(c => c.tier === "field").length, 12);
    assert.equal(pool.filter(c => c.tier === "rare").length, 3);
    assert.equal(deck.length, 12);
    assert.ok(deck.every(id => CARDS[id].tier !== "rare"));
    const shared = deck.filter(id => !EXCLUSIVE[id]);
    assert.equal(shared.length, 4);
    assert.equal(new Set(shared).size, 3);
    const signatures = deck.filter(id => EXCLUSIVE[id] === runner);
    const counts = [...new Set(signatures)].map(id => signatures.filter(x => x === id).length);
    assert.deepEqual(counts.sort(), [1,1,1,1,2,2]);
  }
});

test("Biopsy flips at 8 Strain and Signal Wash leaves two queue slots", () => {
  for (const up of [false,true]) for (const strain of [7,8]) {
    const g = battle(["biopsy","wash","mask"], "biohacker");
    g.strain = strain;
    g.deck[0].up = up;
    queue(g,0,g.foes[0].uid);
    queue(g,1);
    queue(g,2);
    let stacks;
    execute(g, (s,e) => {
      if (e.kind === "card" && e.uid === 100) stacks = s.foes[0].rot;
    });
    assert.equal(stacks, (strain === 8 ? 3 : 1) + Number(up));
  }
});

test("new signature cards resolve their preview and use distinct emitter art", () => {
  for (const id of ["scratchpad","crossfade","jackpot","dubplate","breachpin","keyscope",
    "baffle","relaytap","nullvector","deadbolt","membrane","vector","genehook",
    "pulsekey","symbiont","helix"]) for (const up of [false,true]) {
    const g = battle([id], EXCLUSIVE[id]);
    g.strain = 8;
    g.gate = g.gateMax = 12;
    g.deck[0].up = up;
    const target = CARDS[id].target;
    queue(g,0,target === "foe" ? g.foes[0].uid : target);
    let fired = false;
    const predicted = preview(g);
    execute(g, (s,e) => {
      if (e.kind !== "card") return;
      fired = true;
      if (target === "gate") assert.ok(s.gate < 12, id);
      if (target === "foe") assert.ok(s.foes[0].hp < s.foes[0].max || s.foes[0].rot, id);
      if (target === "self") assert.ok(s.buffer || s.foes[0].hp < s.foes[0].max, id);
    });
    assert.ok(fired,id);
    assert.deepEqual(g,predicted,id);
    assert.ok(CARD_EMITTERS[id].parts);
  }
});

test("older ten-card saves still count acquired copies 11 and 12", () => {
  const g = createGame("corpo", 7);
  assert.equal(deckGrowth(g).acquired, 0);
  delete g.starterEnd;
  assert.equal(deckGrowth(g).acquired, 2);
});

test("Live Graft, Splice and Indemnity show their resolved values in the forecast", () => {
  for (const up of [false, true]) {
    const bonus = Number(up);
    for (const id of ["graft", "splice", "indemnity"]) {
      const g = battle(["crack", id]);
      g.strain = 7;
      g.pings = 1;
      g.trace = 0;
      g.deck[1].up = up;
      queue(g, 0, "gate");
      queue(g, 1);
      const forecast = queueForecast(g);
      let fired = false;
      execute(g, (s, e) => {
        if (e.kind !== "card" || e.uid !== 101) return;
        fired = true;
        if (id === "graft") {
          assert.equal(s.strain, 4 - bonus);
          assert.equal(s.trace, 1);
        } else if (id === "splice") {
          assert.equal(s.buffer, 2 + bonus);
          assert.equal(s.mask, 1 + bonus);
        } else {
          assert.equal(s.buffer, 2);
          assert.equal(s.mask, 2 + bonus);
        }
      });
      assert.ok(fired);
      assert.deepEqual(g, forecast.final);
    }
  }
});

test("Live Sutures always shields and heals only for online Corruption", () => {
  for (const up of [false, true]) for (const rot of [0, 1]) {
    const g = battle(["sutures"], "biohacker");
    g.strain = 8;
    g.foes[0].rot = rot;
    g.deck[0].up = up;
    queue(g, 0);
    const forecast = queueForecast(g);
    let payout;
    execute(g, (s, e) => {
      if (e.kind === "card") payout = [s.buffer, s.strain];
    });
    assert.deepEqual(payout, [3 + Number(up), 8 - rot]);
    assert.deepEqual(g, forecast.final);
  }
});

test("Key Scope checks live Fault at resolution and pays once across targets", () => {
  for (const up of [false, true]) for (const faults of [[0,0],[0,1],[2,2]]) {
    const g = battle(["keyscope"], "specops");
    g.foes = faults.map((fault, i) => ({...g.foes[0], uid: 40 + i, fault}));
    g.gate = g.gateMax = 12;
    g.deck[0].up = up;
    queue(g, 0, "gate");
    const predicted = queueForecast(g);
    execute(g);
    assert.equal(g.gate, 12 - (1 + Number(up) + (faults.some(Boolean) ? 2 : 0)));
    assert.deepEqual(g, predicted.final);
  }
});

test("Pawn Advance grants one Mask and Afterimage patches only the locks", () => {
  for (const up of [false, true]) {
    const g = battle(["pawnadvance", "afterimage"]);
    g.gate = g.gateMax = 12;
    g.deck.forEach(c => c.up = up);
    queue(g, 0, "gate");
    queue(g, 1);
    const predicted = queueForecast(g);
    const values = [];
    execute(g, (s, e) => {
      if (e.kind === "card") values.push([s.mask, s.buffer, s.gate]);
    });
    const amount = up ? 2 : 1;
    assert.deepEqual(values, [[1, 0, 12 - amount], [1, 2, 12 - 2 * amount]]);
    assert.deepEqual(g, predicted.final);
  }
});

test("Reclaim+ checks Fault before the hit and pays only once per layer", () => {
  for (const up of [false, true]) {
    const g = battle(["salvage", "salvage"], "specops");
    const hp = up ? 6 : 4;
    g.foes = [0, 1].map(i => ({
      ...g.foes[0], uid: 40 + i, hp, max: hp, fault: 2, buffer: 0, plate: 0,
    }));
    g.deck.forEach(c => c.up = up);
    queue(g, 0, 40);
    queue(g, 1, 41);
    const predicted = queueForecast(g);
    const cash = g.cash;
    const receipts = [];
    execute(g, (s, e) => {
      if (e.kind === "card") receipts.push(s.cash - cash);
    });
    assert.deepEqual(receipts, [3, 3]);
    assert.deepEqual(g, predicted.final);
  }
});

import { available, totalLayers, facePath, looks, starters, progress, recordLayers, rewards, worn, foil, foilAt, skinAt } from "../src/wardrobe.ts";

test("each runner has a named standard look, three alternates and nine starter foils", () => {
  const names = new Set();
  for (const id of Object.keys(RUNNERS)) {
    const p = emptyProfile();
    assert.equal(looks[id].length, 4);
    for (const [name, lore] of looks[id]) {
      assert.ok(name && lore.length > 30);
      names.add(name);
    }
    const cards = starters(id);
    assert.equal(cards.length, 9);
    assert.equal(rewards(id).length, 12);
    for (let n = 0; n <= 30; n++) {
      const expected = rewards(id).filter(x => x.at === n);
      assert.equal(recordLayers(p, id, id+"/1/2", n).filter(x=>!x.endsWith(" class")).length, expected.length);
      assert.deepEqual(recordLayers(p, id, id+"/1/2", n), []);
      for (let i=0; i<4; i++) {
        p.outfits = {[id]:i};
        assert.equal(worn(p,id), n >= skinAt[i] ? i : 0);
      }
      cards.forEach((card,i) => assert.equal(foil(p,id,card), n >= foilAt[i]));
    }
    p.plain = [id+"/"+cards[0]];
    assert.equal(foil(p,id,cards[0]), false);
    assert.equal(foil(p,id,cards[1]), true);
  }
  assert.equal(names.size, 16);
});

test("saved clears survive history rotation and revisiting the same result", () => {
  const p = emptyProfile();
  p.finished = [{runner:"corpo",nodes:2,seed:1,ended:17},{runner:"specops",nodes:5,seed:2,ended:18}];
  assert.deepEqual(recordLayers(p,"corpo","corpo/1/17",2), []);
  assert.equal(recordLayers(p,"corpo","corpo/3/19",1).length, 1);
  p.finished = [];
  assert.equal(progress(p,"corpo"),3);
  assert.equal(progress(p,"specops"),5);
  assert.equal(progress(p,"underground"),0);
});

test("class access counts clears across runs and classes, including failed attempts", () => {
  const p = emptyProfile();
  const unlocked = () => Object.keys(RUNNERS).filter(id=>available(p,id));
  assert.deepEqual(unlocked(),["corpo"]);
  recordLayers(p,"corpo","corpo/1/1",3);
  assert.deepEqual(unlocked(),["corpo"]);
  assert.ok(recordLayers(p,"corpo","corpo/2/2",3).includes("Underground class"));
  assert.deepEqual(unlocked(),["corpo","underground"]);
  recordLayers(p,"underground","underground/3/3",6);
  assert.equal(available(p,"specops"),true);
  assert.equal(available(p,"biohacker"),false);
  recordLayers(p,"corpo","corpo/4/4",6);
  assert.equal(totalLayers(p),18);
  assert.equal(unlocked().length,4);
  assert.equal(looks.corpo[3][0],"John Runner");
  assert.equal(available({...emptyProfile(),legacyClasses:["biohacker"]},"biohacker"),true);
});

test("each recruited character has five distinct portrait files", async () => {
  const {readFileSync} = await import("node:fs");
  const {createHash} = await import("node:crypto");
  const unique=new Set();
  for(const id of Object.keys(RUNNERS)) for(let i=1;i<=3;i++)
    for(const state of ["steady","tense","strained","critical","redline"]) {
      const file = new URL("../"+facePath(id,i,state,""),import.meta.url);
      unique.add(createHash("sha256").update(readFileSync(file)).digest("hex"));
    }
  assert.equal(unique.size,60);
});

test("reveal queue survives saves, includes foils and only announces new unlocks",()=>{
  const p = emptyProfile();
  recordLayers(p,"corpo","corpo/1/1",1);
  const first={runner:"corpo",card:starters("corpo")[0]};
  assert.deepEqual(p.pendingReveals,[first]);
  recordLayers(p,"corpo","corpo/1/1",1);
  assert.deepEqual(p.pendingReveals,[first]);
  p.pendingReveals.shift();
  const next={runner:"corpo",card:starters("corpo")[1]};
  recordLayers(p,"corpo","corpo/1/1",6);
  assert.deepEqual(p.pendingReveals,[{runner:"corpo",character:1},{runner:"underground",character:0},next]);
  p.pendingReveals.shift();
  const saved = JSON.parse(JSON.stringify(p));
  recordLayers(saved,"corpo","corpo/1/1",6);
  assert.deepEqual(saved.pendingReveals,[{runner:"underground",character:0},next]);
  const legacy={...emptyProfile(),legacyClasses:["underground"],layers:{corpo:5}};
  recordLayers(legacy,"corpo","corpo/2/2",1);
  assert.equal(legacy.pendingReveals,undefined);
});

test("drop previews keep the roll, queue and operator link intact",()=>{
  const g=createGame("corpo",731);
  selectRoute(g,"bell-buoy");
  g.deck=["crack","repeat","mask","lever","splice"].map((id,i)=>({id,uid:i+101,up:false}));
  g.hand=g.deck.map(c=>c.uid);
  const start=structuredClone(g);
  assert.match(dropPreview(g,101,0,"gate"),/lock opened/i);
  assert.match(dropPreview(g,101,0,String(g.foes[0].uid)),/damage/i);
  assert.match(dropPreview(g,104,0),/2–4/);
  assert.match(dropPreview(g,102,0),/preceding Command/);
  assert.deepEqual(g,start);
  assert.ok(enqueue(g,101,"gate"));
  assert.ok(enqueue(g,102,"self"));
  const linked=structuredClone(g);
  assert.match(dropPreview(g,103,1),/Mask/);
  assert.match(dropPreview(g,105,1),/Breaks Repeat link/);
  assert.deepEqual(g,linked);
});

function bossFight(depth, miniBoss, finalBoss) {
  const g = createGame("corpo", 731);
  Object.assign(g, {depth, miniBoss, finalBoss});
  const branch = routeOptions(g)[0];
  assert.ok(selectRoute(g, branch.id));
  assert.ok(applyEdit(g, "pass"));
  assert.deepEqual(g.foes.map(f => f.id), branch.foes);
  return g;
}

test("boss chains advance independently on gate clear or takedown, once per saved profile", () => {
  const p = emptyProfile();
  const next = () => {
    const g = createGame("corpo", 731);
    assignBosses(JSON.parse(JSON.stringify(p)), g);
    return [g.miniBoss, g.finalBoss];
  };
  assert.deepEqual(next(), ["arbiter", "pylon"]);
  const a = bossFight(3, ...next());
  checkProfile(p, a);
  assert.deepEqual(next(), ["arbiter", "pylon"]);
  a.phase = "clear";
  a.gate = 0;
  checkProfile(p, a);
  checkProfile(p, JSON.parse(JSON.stringify(a)));
  assert.deepEqual(a.bossDiscoveries, ["undertow"]);
  assert.deepEqual(p.defeated, ["arbiter"]);
  assert.deepEqual(next(), ["undertow", "pylon"]);
  assert.equal(a.miniBoss, "arbiter");
  const b = bossFight(5, ...next());
  b.foes[0].hp = 0;
  assert.equal(recordBoss(p, b), "choir");
  assert.equal(recordBoss(p, b), undefined);
  assert.deepEqual(next(), ["undertow", "choir"]);
  for (const depth of [3,5,3,5,3,5,3,5,3,3]) {
    const run = bossFight(depth, ...next());
    run.phase = depth === 3 ? "clear" : "won";
    recordBoss(p,run);
  }
  assert.deepEqual(p.defeated, ["arbiter","pylon","undertow","choir","pendulum","crown","votive","furnace","clamp","janus","vise","purger"]);
  const minis = new Set(), roots = new Set();
  for (let seed=1;seed<64;seed++) {
    const g = createGame("corpo",seed);
    assignBosses(p,g);
    minis.add(g.miniBoss);
    roots.add(g.finalBoss);
  }
  assert.equal(minis.size,7);
  assert.equal(roots.size,5);
  const veteran = emptyProfile(), g = createGame("corpo",731);
  veteran.wins.corpo = 0;
  assignBosses(veteran,g);
  assert.deepEqual([g.miniBoss,g.finalBoss], ["arbiter","choir"]);
});

test("scouting shows the actual escorts on every route, leaving layers 1 to 3 intact", () => {
  const seen = new Set();
  for (let seed=1;seed<=24;seed++) {
    const g = createGame("corpo",seed), legacy=structuredClone(g);
    delete legacy.miniBoss;
    delete legacy.finalBoss;
    for (let depth=0;depth<=4;depth++) {
      g.depth=legacy.depth=depth;
      const options=routeOptions(g);
      if (depth < 3) assert.deepEqual(options,routeOptions(legacy));
      else for (const n of options) {
        const run=structuredClone(g);
        if (depth===3) assert.equal(n.foes[0],"arbiter");
        assert.ok(selectRoute(run,n.id));
        assert.ok(applyEdit(run,"pass"));
        assert.deepEqual(run.foes.map(f=>f.id),n.foes);
        for (const id of n.foes) seen.add(id);
      }
    }
  }
  for (const id of ["moth","hound","shunt"]) assert.ok(seen.has(id));
});

test("Arbiter reads the command link at the tail and Undertow counts occupied slots", () => {
  const g=battle(["crack","splice","mask"]);
  const boss=g.foes[0];
  boss.id="arbiter";
  assert.equal(intent(g,boss).n,3);
  queue(g,0,"gate");
  queue(g,1);
  assert.equal(intent(g,boss).n,1);
  queue(g,2);
  assert.equal(intent(g,boss).n,3);
  boss.id="undertow";
  assert.deepEqual(intent(g,boss),{kind:"hit",n:3});
  g.queue.pop();
  assert.deepEqual(intent(g,boss),{kind:"trace",n:2});
});

test("each Root boss reacts to its own counterplay and shows the unreinforced intent", () => {
  const g=bossFight(5,"arbiter","pylon");
  assert.equal(intent(g,g.foes.find(f=>f.id==="uplink")).n,2);
  const choir=bossFight(5,"undertow","choir"), singer=choir.foes[0];
  assert.equal(intent(choir,singer).n,5);
  choir.foes[1].hp=0;
  assert.equal(intent(choir,singer).n,3);
  choir.foes[2].hp=0;
  assert.deepEqual(intent(choir,singer),{kind:"trace",n:3});
  const crown=bossFight(5,"pendulum","crown"), king=crown.foes[0];
  assert.equal(protectedLocks(crown),2);
  assert.equal(intent(crown,king).kind,"repair");
  crown.watch.locks=2;
  assert.deepEqual(intent(crown,king),{kind:"hit",n:3});
  king.hp=Math.floor(king.max/2);
  assert.equal(protectedLocks(crown),0);
  assert.deepEqual(intent(crown,king),{kind:"trace",n:3});
});

test("timing the half-gate jam on Pendulum's strike jams its escort too", () => {
  for (const cycle of [1,2]) {
    const g=battle(["crack"]);
    g.foes[0].id="pendulum";
    g.foes.push({...g.foes[0],uid:999,id:"sentry"});
    g.gate=Math.floor(g.gateMax/2)+1;
    g.cycle=cycle;
    queue(g,0,"gate");
    const predicted=preview(g);
    execute(g);
    assert.equal(g.strain,predicted.strain);
    assert.equal(g.trace,predicted.trace);
    assert.equal(g.log.some(l=>l.includes("also jammed")),cycle===2);
    assert.equal(g.strain>0,cycle===1);
  }
});


// Use one enemy to isolate the exchange from its escorts and the Watchdog.
function isolate(id, ids=["mask"]) {
  const g = battle(ids);
  g.foes = [{...g.foes[0], id, hp:20, max:20}];
  return g;
}

function resolveExchange(g) {
  const before = structuredClone(g);
  const prediction = queueForecast(g);
  assert.deepEqual(g, before);
  execute(g);
  for (const key of ["strain","trace","pings","phase"])
    assert.equal(g[key],prediction.final[key],key);
  return prediction.daemons[before.foes[0].uid];
}

test("Votive heals before reporting, but a Jam cancels both sides of the exchange", () => {
  for (const jam of [true,false]) {
    const g=isolate("votive");
    g.foes[0].skip=jam;
    g.strain=3;
    g.trace=7;
    const plan=resolveExchange(g);
    assert.deepEqual([g.strain,g.trace,g.pings],jam ? [3,7,0] : [2,2,1]);
    assert.deepEqual(plan.channels.map(c=>c.part),jam?[]:["recovery","trace"]);
  }
});

test("Janus uses direct targeting, not area damage, and cannot erase a ping", () => {
  for (const targeted of [true,false]) {
    const g=isolate("janus",["forkshot","crack"]);
    g.strain=3;
    g.pings=1;
    g.trace=0;
    if(targeted) queue(g,1,g.foes[0].uid);
    else queue(g,0);
    const plan=resolveExchange(g);
    assert.deepEqual([g.strain,g.trace,g.pings],targeted?[2,5,1]:[7,0,1]);
    assert.equal(plan.channels.some(c=>c.part==="recovery"),targeted);
  }
  const g=isolate("janus");
  g.trace=1;
  resolveExchange(g);
  assert.equal(g.trace,0);
});

test("Purger exchanges only available partial Trace and Vise counts Commands", () => {
  for (const [cycle,trace,cost] of [[1,3,1],[2,3,1],[2,1,1],[1,0,0]]) {
    const g=isolate("purger");
    Object.assign(g,{cycle,trace,pings:2});
    resolveExchange(g);
    assert.deepEqual([g.strain,g.trace,g.pings],[2+cost,trace-cost,2]);
  }
  const vise=isolate("vise",["mask","splice","mask"]);
  queue(vise,0);
  queue(vise,1);
  queue(vise,2);
  assert.equal(intent(vise,vise.foes[0]).times,2);
});

test("Clamp steals one Buffer before hitting and keeps the stolen shield", () => {
  for (const buffer of [0,1,2,4]) {
    const g=isolate("clamp");
    g.buffer=buffer;
    resolveExchange(g);
    assert.equal(g.foes[0].buffer,Math.min(1,buffer));
    assert.equal(g.strain,Math.max(0,2-Math.max(0,buffer-1)));
  }
});

test("Glass Furnace turns only blocked pairs into a maskable report", () => {
  for (const buffer of [0,1,2,3,4,8]) {
    for (const mask of [0,1,2,3]) {
      const g=isolate("furnace");
      Object.assign(g,{buffer,mask});
      const plan=resolveExchange(g);
      const hit=mask>=3?3:4;
      const heat=Math.floor(Math.min(buffer,hit)/2);
      assert.equal(g.strain,Math.max(0,hit-buffer));
      assert.equal(g.trace,Math.max(0,heat-mask));
      assert.equal(plan.channels.length,heat?2:1);
    }
  }
});

test("Snapshot Vault shields mini-boss hits with Mask but never shields its escorts", () => {
  const g=isolate("pendulum");
  Object.assign(g,{cycle:2,depth:3,nodeId:"snapshot-vault",mask:7,buffer:1});
  g.foes.push({...g.foes[0],uid:999,id:"spooler"});
  const frames=[];
  execute(g,(state,beat)=>{
    if (beat.kind==="enemy") frames.push([state.mask,state.buffer,state.strain]);
  });
  assert.deepEqual(frames[0],[3,1,0]);
  assert.deepEqual(frames[1],[3,0,1]);
});

test("Choir checks remaining Fault and Crown checks Fault or Corruption at action time", () => {
  const g=bossFight(5,"arbiter","choir");
  const lead=g.foes[0];
  lead.fault=1;
  assert.equal(intent(g,lead).n,4);
  lead.fault=0;
  assert.equal(intent(g,lead).n,5);
  const c=bossFight(5,"arbiter","crown"), king=c.foes[0];
  king.hp=10;
  for (const [fault,rot,n] of [[1,0,1],[0,2,1],[1,2,1],[0,0,3]]) {
    Object.assign(king,{fault,rot});
    assert.deepEqual(intent(c,king),{kind:"trace",n});
  }
});

test("Furnace spends a one-shot report reduction only when enough heat was generated", () => {
  for (const buffer of [1,2]) {
    const g=isolate("furnace");
    g.foes[0].mute=2;
    g.buffer=buffer;
    resolveExchange(g);
    assert.equal(g.trace,0);
    assert.equal(g.foes[0].mute,buffer===2?0:2);
  }
});


test("Purge spends Mask, bypasses Buffer, and never clears confirmed pings", () => {
  for (const trace of [0,1,3]) {
    for (const mask of [0,1,4]) {
      const g = isolate("purger");
      Object.assign(g,{mask, trace, buffer:5, pings:1});
      const hit = trace ? 3 : 2;
      const preview = queueForecast(g);
      assert.match(preview.daemons[g.foes[0].uid].label, new RegExp("Purge " + hit));
      let atHit;
      execute(g,(state,e)=>{
        if (e.kind==="enemy") atHit=[state.buffer,state.mask,state.strain,state.trace,state.pings];
      });
      assert.deepEqual(atHit,[5,Math.max(0,mask-hit),Math.max(0,hit-mask),Math.max(0,trace-1),1]);
      assert.equal(preview.final.strain,g.strain);
    }
  }
  const jammed = isolate("purger");
  jammed.foes[0].skip=true;
  jammed.trace=1;
  resolveExchange(jammed);
  assert.deepEqual([jammed.trace,jammed.strain],[1,0]);
});

test("each combat branch previews a defender absent from every alternative", async () => {
  const { partitionsAt } = await import("../src/engine.ts");
  const { MINI_BOSSES } = await import("../src/missions.ts");
  const { routeIcon } = await import("../src/system-map.ts");
  for (const miniBoss of [undefined, ...MINI_BOSSES]) {
    const seen = new Set();
    for (let seed=0; seed<512; seed++) {
      for (let depth=0; depth<NODES.length-1; depth++) {
        const row = partitionsAt(seed, depth, {miniBoss});
        for (const n of row) {
          const icon = routeIcon(n, row);
          assert.ok(n.foes.includes(icon));
          assert.ok(row.every(other => other === n || !other.foes.includes(icon)),
            [seed, miniBoss, n.id, icon].join(" "));
          const key = [n.id, ...n.foes].join("/");
          if (seen.has(key)) continue;
          seen.add(key);
          const g = createGame("corpo", seed);
          g.depth = depth;
          g.miniBoss = miniBoss;
          selectRoute(g, n.id);
          if (depth) applyEdit(g, "pass");
          assert.deepEqual(g.foes.map(f=>f.id), n.foes);
        }
      }
    }
  }
});

test("Purger replaces the Replica Pool healer and keeps the new vault escort", () => {
  const compared = new Set();
  for(let seed=1;seed<18;seed++){
    const g=createGame("corpo",seed);
    g.depth=3;
    const base=routeOptions(g);
    g.miniBoss="purger";
    for (const n of routeOptions(g)) {
      const old=base.find(b=>b.id===n.id);
      if (n.id==="snapshot-vault") {
        assert.deepEqual(n.foes,["purger","warden","coil"]);
        assert.equal(old.foes[1],"warden");
      } else if(n.id==="bonded-cargo") {
        assert.equal(old.foes[1],"spooler");
        assert.equal(n.foes[1],"uplink");
      } else assert.deepEqual(n.foes.slice(1),old.foes.slice(1));
      compared.add(n.id);
      const h=structuredClone(g);
      selectRoute(h,n.id);
      applyEdit(h,"pass");
      assert.deepEqual(h.foes.map(f=>f.id),n.foes);
    }
  }
  assert.equal(compared.size,4);
});

test("the field manual and combat marks cover every Daemon family",async()=>{
  const {FAMILIES, familyMark, familyManual}=await import("../src/daemon-families.ts");
  const manual=familyManual();
  assert.equal(Object.keys(FAMILIES).length,5);
  for (const [family,entry] of Object.entries(FAMILIES)) {
    assert.equal(FOES[entry.example].family,family);
    assert.ok(manual.includes(entry.name));
  }
  for(const [id,f] of Object.entries(FOES)){
    assert.ok(FAMILIES[f.family],id);
    assert.ok(familyMark(id).includes('data-family="'+f.family+'"'));
  }
});

test("run totals count actual Integrity, Corruption and locks, never preview or overkill", () => {
  const g = battle(["jab"]);
  Object.assign(g.foes[0], {hp: 2, buffer: 1, rot: 8});
  queue(g,0,g.foes[0].uid);
  const old = structuredClone(g.stats);
  queueForecast(g);
  preview(g);
  assert.deepEqual(g.stats,old);
  execute(g);
  assert.equal(g.stats.damage,1);
  assert.equal(g.stats.corruption,1);
  assert.equal(g.stats.locks,0);
  const gate=battle(["relaykey"]);
  gate.gate=1;
  queue(gate,0,"gate");
  execute(gate);
  assert.equal(gate.stats.locks,1);
  assert.equal(gate.stats.damage,0);
});

test("only effective healing, Buffer and Mask count across turns and saves", () => {
  const g=battle(["graft","brace","mask"]);
  g.strain=1;
  g.foes[0].id="sentry";
  queue(g,0);queue(g,1);
  execute(g);
  assert.equal(g.stats.healed,1);
  assert.equal(g.stats.strainBlocked,2);
  const next=JSON.parse(JSON.stringify(g));
  next.hand=[102]; next.draw=[];next.discard=[100,101];
  queue(next,2);
  execute(next);
  assert.equal(next.stats.strainBlocked,2);
  assert.equal(next.stats.traceBlocked,2);
  assert.equal(next.stats.healed,1);
  const legacy=battle(["brace"]);
  delete legacy.stats;
  queue(legacy,0);
  execute(legacy);
  assert.ok(legacy.stats.partial);
});

test("each loss pool contains shared and runner-specific incidents that survive reload", () => {
  const all=new Set(),titles=new Set();
  for(const pings of [1,3]) {
    const sets=Object.keys(RUNNERS).map(runner=>{
      const seen=new Set();
      for(let seed=0;seed<500;seed++){
        const g={seed,runner,pings};
        const [title,report]=incident(g);
        assert.equal(report,incident({...g})[1]);
        seen.add(title);
        all.add(report);
        titles.add(title);
      }
      assert.equal(seen.size,17);
      return seen;
    });
    assert.equal([...sets[0]].filter(title=>sets.every(set=>set.has(title))).length,14);
  }
  assert.equal(all.size,52);
  assert.equal(titles.size,52);
  for (const title of titles) assert.ok(shots[title]);
});

test("score follows class thresholds, never loses pressure at a Ping, and gives every boss its own theme",()=>{
  for(const runner of Object.keys(RUNNERS)){
    const limits=runnerLimits(runner);
    const mix=(strain,pings,trace)=>pressure({strain,pings,trace},limits);
    assert.deepEqual(mix(0,0,0),{trace:0,strain:0});
    assert.ok(mix(limits.strain-1,0,0).strain>.96);
    assert.ok(mix(0,2,limits.trace-1).trace>.96);
    assert.ok(mix(0,2,0).trace>mix(0,1,limits.trace-1).trace);
  }
  const themes=[...MINI_BOSSES,...FINAL_BOSSES].map(id=>tracks[id]);
  assert.equal(new Set(themes.map(t=>t.title)).size,themes.length);
  // Compare the actual opening phrases, including their rhythm and voicing.
  const statements=Object.keys(tracks).map(id=>{
    const notes=[];
    for(let i=0;i<4;i++){
      const record=(...args)=>notes.push([i,...args]);
      perform({id,index:i,...tracks[id],mode:"probe",modeBar:i,focus:"even",progress:0,
        moment:"none",strain:0,trace:0,note:record,seat:record,wide:record,kit(){},breathe(){}});
    }
    assert.ok(notes.length>0,id);
    return JSON.stringify(notes);
  });
  assert.equal(new Set(statements).size,statements.length);
});

test("legacy debrief totals split Corruption exactly once and keep new damage separate",()=>{
  const g=battle(["jab"]);
  delete g.stats.directOnly;
  Object.assign(g.stats,{damage:30,corruption:11});
  splitDamage(g.stats);
  splitDamage(g.stats);
  assert.equal(g.stats.damage,19);
  Object.assign(g.foes[0],{hp:9,rot:3});
  queue(g,0,g.foes[0].uid);
  execute(g);
  assert.equal(g.stats.damage,21);
  assert.equal(g.stats.corruption,14);
});

test("each class has two distinct Root scenes, with the Exit Gate taking precedence",()=>{
  const titles=new Set();
  for(const runner of Object.keys(RUNNERS)){
    for(const gate of [0,2]){
      const g=createGame(runner,79);
      g.phase="won";g.depth=5;g.gate=gate;
      const p=emptyProfile();
      checkProfile(p,g);
      const method=gate?"offline":"gate";
      assert.equal(victoryMethod(g),method);
      assert.equal(p.finished[0].victory,method);
      const [title,report]=endingScene(JSON.parse(JSON.stringify(g)));
      assert.equal(victories[runner][method][1],report);
      assert.ok(shots[title]);
      titles.add(title);
    }
  }
  assert.equal(titles.size,8);
});

test("the ending archive covers every class and retains discoveries beyond history",()=>{
  const p = emptyProfile();
  const expected = new Set(gallery.map(entry=>entry.id));
  assert.equal(gallery.length,60);
  assert.equal(expected.size,60);
  for(const runner of Object.keys(RUNNERS)) {
    assert.ok(briefings[runner]);
    for(const gate of [0,1]) {
      const g = createGame(runner,3000+gate);
      Object.assign(g,{phase:"won",gate,depth:5});
      checkProfile(p,g);
      checkProfile(p,g);
    }
    for (const pings of [0,3]) {
      for(let seed=1;seed<500;seed++) {
        const [title] = incident({runner,seed,pings});
        if (p.endings.includes(sceneId(title))) continue;
        const g = createGame(runner,seed);
        Object.assign(g,{phase:"lost",pings,started:seed+1000*pings});
        checkProfile(p,g);
      }
    }
  }
  assert.equal(p.finished.length,40);
  assert.equal(p.endings.length,60);
  assert.deepEqual(new Set(p.endings),expected);
  assert.equal(recoverEndings(JSON.parse(JSON.stringify(p))),false);
});

test("profile recovery uses known results only, including the last open debrief",()=>{
  const p=emptyProfile();
  const g=createGame("corpo",122);
  Object.assign(g,{phase:"won",gate:0});
  const run={runner:"underground",seed:267};
  const loss={...run,won:false,pings:3};
  p.finished=[{...run,won:true}, {...run,won:false},loss,loss,{...run,won:true,victory:"offline"}];
  assert.ok(recoverEndings(p,g));
  assert.deepEqual(p.endings,[sceneId(incident(loss)[0]),"open-frequency","fine-print"]);
  assert.equal(recoverEndings(p,g),false);
});

test("class interrupts reserve one slot and feed a single paid Root offer, even after reloading",()=>{
  const branches=new Set();
  for(const job of jobs) {
    let seed=1;
    while(seed<100 && classJob(job.runner,seed)!==job)seed++;
    assert.ok(seed<100);
    const start=createGame(job.runner,seed);
    assert.equal(start.events[1],job.id);
    assert.ok(!jobs.some(j=>j.id===start.events[3]));
    Object.assign(start,{phase:"clear",depth:1,pings:1,trace:2,strain:3,cash:10});
    assert.ok(takeClear(start,null));
    assert.equal(start.phase,"event");
    const refused=structuredClone(start);
    assert.ok(applyEvent(refused,"leave"));
    assert.ok(!serviceOffers(refused,5).includes("contact"));
    for (const path of job.choices) {
      let g=structuredClone(start);
      assert.ok(applyEvent(g,path.op,g.deck[0].uid),path.op);
      assert.equal(applyEvent(g,path.op),false);
      assert.equal(contactFor(g).message,path.message);
      branches.add(path.message);
      g.phase="clear";g.depth=4;
      assert.ok(takeClear(g,null));
      g=JSON.parse(JSON.stringify(g));
      assert.equal(serviceOffers(g,5).length,3);
      assert.ok(serviceOffers(g,5).includes("contact"));
      assert.equal(takeService({...g,cash:2},"contact"),false);
      const cash=g.cash;
      assert.ok(takeService(g,"contact"));
      assert.equal(g.cash,cash-3);
      assert.equal(takeService(g,"contact"),false);
      assert.equal(g.backup,path.backup);
    }
  }
  assert.equal(branches.size,16);
});

test("workshop contacts apply their announced benefits exactly once on entering Root",()=>{
  function root(backup) {
    const g=createGame("corpo",42);
    Object.assign(g,{depth:5,phase:"route",backup,refit:{step:"draft"}});
    assert.ok(selectRoute(g,routeOptions(g)[0].id));
    for(let i=0;i<10 && g.phase==="edit";i++) {
      if(editKind(g)==="patch") assert.ok(applyEdit(g,"patch",patchOffer(g)[0].uid));
      else assert.ok(applyEdit(g,"install",undefined,g.offers[1]));
    }
    assert.equal(g.phase,"fight");
    assert.equal(g.backup,undefined);
    return g;
  }
  const base=root();
  for(const name of ["breach","covert","signal","escort"]){
    const g=root(name);
    assert.equal(g.mask-base.mask,["covert","signal"].includes(name)?2:0);
    assert.equal(g.buffer-base.buffer,["breach","escort"].includes(name)?2:0);
    assert.equal(base.gate-g.gate,Number(["breach","covert"].includes(name)));
    assert.equal(g.hand.length-base.hand.length,Number(["signal","escort"].includes(name)));
  }
});
