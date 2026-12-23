import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { plan, die, chooseEdit, wantsExchange } from "./playtest.mjs";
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
  build: process.argv.includes("--build")
    ? process.argv[process.argv.indexOf("--build") + 1]
    : "first offer",
  exits: { gate: 0, daemons: 0 },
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
  // The simulator benchmarks all classes, independent of career progress.
  if (!await sel("runner",runner).count()) {
    await p.evaluate(()=>{
      const key="drossfront.root.profile.1", profile=JSON.parse(localStorage.getItem(key));
      profile.legacyClasses=["corpo","underground","specops","biohacker"];
      localStorage.setItem(key,JSON.stringify(profile));
    });
    await p.reload();
  }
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
    if (g.servicePending) {
      const available = p
        .locator(".service-panel [data-a=service]:enabled")
        .first();
      await available.click();
      result.clicks++;
      if (await sel("eventpatch").count()) await click("eventpatch");
      continue;
    }
    if (g.phase === "route") {
      if (process.argv.includes("--vaults")) {
        const vault = p.locator(".mesh-node.vault.live").first();
        if (await vault.count()) await vault.click();
      }
      await click("route");
      continue;
    }
    if (g.phase === "clear") {
      result.settlements++;
      if (await sel("salvage").count()) await click("salvage");
      else if (await sel("archivepatch").count()) await click("archivepatch");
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
      const choice = sel("event",op);
      if (!await choice.isVisible())
        await choice.locator("..").locator("..").locator("summary").click();
      await click("event", op);
      continue;
    }
    if (g.phase === "edit") {
      if (wantsExchange(g)) {
        await click("exchange");
        const changed = await state(p);
        assert.equal(changed.signatureExchanged, true);
        result.edits.push(
          "exchange for " +
            CARDS[changed.offers.find((id) => !g.offers.includes(id))].name,
        );
        g = changed;
      }
      const market = await sel("market").count();
      if (market) await click("market");
      const gear = p.locator("[data-a=buygear]:enabled");
      if (await gear.count()) {
        await gear.first().click();
        result.clicks++;
      }
      if (market) await click("close");
      if (process.argv.includes("--build")) {
        const { op, uid, id } = chooseEdit(await state(p), random);
        if (op === "install" || op === "replace") {
          await click("offer", id);
          await click(op);
          if (op === "replace") await click("doreplace", uid);
          result.edits.push(op + " " + CARDS[id].name);
        } else if (op === "patch") {
          await click("choosepatch", uid);
          result.edits.push(
            "patch " + CARDS[g.deck.find((c) => c.uid === uid).id].name,
          );
        } else await click("skipedit");
      } else if (await sel("choosepatch").count()) {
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
    const nextUnlock=p.locator("dialog.decryption button.primary");
    while (await nextUnlock.isVisible()) {
      await nextUnlock.click();
      result.clicks++;
    }
    const n = await state(p);
    // The player owns the handoff from the result to the next service.
    if (expected.phase === "clear" || expected.phase === "won") {
      assert.equal(n.phase, expected.phase);
      result.exits[expected.gate === 0 ? "gate" : "daemons"]++;
    }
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
  if (g.phase === "won")
    assert.equal(result.exits.gate + result.exits.daemons, 6);
  Object.assign(result, {
    outcome: g.phase,
    ending: g.ending,
    deck: g.deck.map((c) => CARDS[c.id].name + (c.up ? " +" : "")),
    seconds: (Date.now() - begin) / 1000,
    playbackSeconds: result.cycles.reduce((a, v) => a + v.waitMs, 0) / 1000,
  });
  if (process.env.RESULT)
    writeFileSync(process.env.RESULT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ ...result, cycles: result.cycles.length }));
} finally {
  await b.close();
}
