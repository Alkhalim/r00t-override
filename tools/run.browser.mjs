import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { plan, die } from "./playtest.mjs";
import { CARDS } from "../src/content.ts";
import { eventReason, patchOffer, preview } from "../src/engine.ts";
import { EVENTS } from "../src/missions.ts";
import { LOADOUTS } from "../src/gear.ts";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const runner = process.env.RUNNER || "specops",
  seed = Number(process.env.RUN_SEED || 731),
  random = die(seed ^ 82633);
const b = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || undefined,
  headless: true,
  args: ["--disable-background-networking", "--disable-breakpad"],
});
const result = {
  runner,
  seed,
  policy: "deliberate",
  pace: process.env.PACE || "1x",
  clicks: 0,
  settlements: 0,
  edits: [],
  cycles: [],
  settlementClicks: 0,
};
const state = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("drossfront.root.run.2")));
try {
  const p = await b.newPage({ viewport: { width: 1180, height: 800 } });
  p.on("pageerror", (err) => console.error(err.message));
  p.setDefaultTimeout(4500);
  await p.addInitScript(
    ({ seed, pace }) => {
      const next = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (a) =>
        a instanceof Uint32Array && a.length === 1
          ? ((a[0] = seed), a)
          : next(a);
      localStorage.setItem(
        "r00t.pace",
        pace === "2x" ? "1" : pace === "instant" ? "2" : "0",
      );
    },
    { seed, pace: result.pace },
  );
  await p.goto(
    process.env.RUN_URL || new URL("../index.html", import.meta.url).href,
  );
  const sel = (a, v) =>
    p
      .locator(
        '[data-a="' + a + '"]' + (v == null ? "" : '[data-v="' + v + '"]'),
      )
      .first();
  const click = async (a, v) => {
    await sel(a, v).click();
    result.clicks++;
  };
  await click("runner", runner);
  const begin = Date.now();
  await click("start");
  let g = await state(p);
  assert.equal(g.seed, seed);
  for (const id of g.kitOffers.slice(0, LOADOUTS[runner].picks))
    await click("pickgear", id);
  await click("equip");
  const stats = { uses: {}, cards: {} };
  for (let step = 0; step < 125; step++) {
    g = await state(p);
    if (g.phase === "won" || g.phase === "lost") break;
    if (g.phase === "route") {
      await click("route");
      continue;
    }
    if (g.phase === "clear") {
      result.settlements++;
      if (await sel("archivepatch").count()) await click("archivepatch");
      else {
        await click("clear");
        result.settlementClicks++;
      }
      continue;
    }
    if (g.phase === "event") {
      const e = EVENTS.find((e) => e.id === g.eventId);
      const supported = [
        "heal3",
        "clinic",
        "recoverCard",
        "rarePing",
        "mapping",
        "quiet",
        "buffer",
        "sellBox",
        "scrub",
        "voucher",
        "scout",
        "leave",
      ];
      const op = supported.find(
        (x) => e.choices.some((c) => c.op === x) && !eventReason(g, x),
      );
      await click("event", op);
      continue;
    }
    if (g.phase === "edit") {
      const gear = p.locator("[data-a=buygear]:enabled");
      if (await gear.count()) {
        await gear.first().click();
        result.clicks++;
      }
      if (await sel("choosepatch").count()) {
        await click("choosepatch");
        result.edits.push("patch");
      } else if (
        process.env.STAGE === "1" &&
        g.depth === 3 &&
        (await sel("preload").count())
      ) {
        await click("preload");
        await click("stagecard");
        result.edits.push("preload");
      } else if (g.offers.length) {
        await click("offer", g.offers[0]);
        await click("install");
        result.edits.push(CARDS[g.offers[0]].name);
      } else await click("skipedit");
      continue;
    }
    assert.equal(g.phase, "fight");
    plan(g, "deliberate", random, stats);
    if (g.over) await click("over");
    for (const q of g.queue) {
      await click("hand", q.uid);
      if (await sel("target", q.target).count())
        await click("target", q.target);
    }
    const queued = await state(p);
    assert.deepEqual(queued.queue, g.queue);
    const expected = preview(queued),
      start = Date.now();
    await click("execute");
    if (await sel("commit").isVisible()) await click("commit");
    await p.waitForFunction(
      (t) => {
        const s = JSON.parse(localStorage.getItem("drossfront.root.run.2"));
        return s.turns > t && !document.querySelector("#app.running");
      },
      g.turns,
      { timeout: 35000 },
    );
    const n = await state(p);
    assert.equal(n.strain, expected.strain);
    assert.equal(n.pings, expected.pings);
    result.cycles.push({
      layer: g.depth + 1,
      cycle: g.cycle,
      choices: g.queue.map(
        (q) => CARDS[g.deck.find((c) => c.uid === q.uid).id].name,
      ),
      foes: g.foes.filter((x) => x.hp > 0).length,
      waitMs: Date.now() - start,
      phase: n.phase,
    });
  }
  g = await state(p);
  assert.ok(["won", "lost"].includes(g.phase));
  Object.assign(result, {
    outcome: g.phase,
    ending: g.ending,
    seconds: (Date.now() - begin) / 1000,
    playbackSeconds: result.cycles.reduce((a, v) => a + v.waitMs, 0) / 1000,
  });
  if (process.env.RESULT)
    writeFileSync(process.env.RESULT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ ...result, cycles: result.cycles.length }));
} finally {
  await b.close();
}
