import test from "node:test";
import assert from "node:assert/strict";
import { CARDS, EXCLUSIVE, FOES, RUNNERS } from "../src/content.ts";
import { NODES, EVENTS } from "../src/missions.ts";
import { LOADOUTS, MILESTONES, GEAR } from "../src/gear.ts";
import {
  emptyProfile,
  equipmentPool,
  checkProfile,
  maxRank,
} from "../src/progression.ts";
import {
  createGame,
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
  overloadCost,
  usedSlots,
  takeClear,
  buyHardware,
  buyPatch,
} from "../src/engine.ts";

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
    assert.equal(RUNNERS[r].deck.length, 10);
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
test("late signatures arrive patched and paid work preserves the free edit and patch kits", () => {
  const g = createGame("biohacker", 19);
  g.depth = 3;
  selectRoute(g, routeOptions(g)[0].id);
  const id = g.offers[0],
    uid = g.deck[0].uid;
  assert.equal(EXCLUSIVE[id], "biohacker");
  assert.ok(!g.deck.some((c) => c.id === id));
  g.cash = 20;
  assert.ok(buyPatch(g, uid));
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
  g.depth = 5;
  selectRoute(g, "black-pylon");
  applyEdit(g, "pass");
  g.gear = [];
  g.mask = 0;
  g.foes = g.foes.filter((f) => f.id === "uplink");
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
test("route previews are repeatable, show two real choices, and vary across contract seeds", () => {
  const layouts = new Set();
  for (let i = 0; i < 36; i++) {
    const g = createGame("underground", i);
    g.depth = 3;
    const offered = routeOptions(g);
    assert.equal(offered.length, 2);
    assert.deepEqual(routeOptions(g), offered);
    layouts.add(offered.map((n) => n.id).join("/"));
    const excluded = NODES[3].find((n) => !offered.includes(n));
    assert.equal(selectRoute(g, excluded.id), false);
  }
  assert.equal(layouts.size, 3);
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
  g.trace = 5;
  execute(g);
  assert.equal(g.pings, 2);
  assert.equal(g.trace, 1);
  g.trace = 5;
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
  h.strain = 9;
  for (let i = 0; i < 4; i++) queue(h, i);
  assert.equal(usedSlots(h), 4);
  assert.equal(overloadCost(h), 2);
  execute(h);
  assert.equal(h.phase, "lost");
  assert.equal(h.strain, 11);
});
test("preview leaves state and RNG untouched and agrees exactly with resolution", () => {
  const g = battle(["ram", "repeat", "mask"]);
  const id = alive(g)[0].uid;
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
test("armor spends a stack per hit, Fault is consumed once, Corruption ignores armor", () => {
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
  assert.equal(f.fault, 0);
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
  g.phase = "route";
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
  assert.equal(p.credits, 24);
  assert.equal(maxRank(p, "biohacker"), 1);
  assert.equal(maxRank(p, "corpo"), 0);
  assert.ok(equipmentPool(p).includes("lens"));
});
test("stronger ranks add locks and Integrity; last two locks stay held by a live Pylon", () => {
  const g = createGame("corpo", 12);
  prepareRig(g, 2, equipmentPool(emptyProfile()));
  equipRig(g, [g.kitOffers[0]]);
  g.depth = 5;
  selectRoute(g, "black-pylon");
  applyEdit(g, "pass");
  assert.equal(g.gateMax, 10);
  assert.equal(g.foes[0].hp, FOES.pylon.hp + 2);
  g.gate = 2;
  g.deck = [{ uid: 999, id: "lever", up: true }];
  g.hand = [999];
  g.draw = [];
  g.discard = [];
  enqueue(g, 999, "gate");
  execute(g);
  assert.equal(g.gate, 2);
});
