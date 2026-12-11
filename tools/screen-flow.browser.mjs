import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import {
  createGame,
  enqueue,
  preview,
  runnerLimits,
  selectRoute,
  validTargets,
} from "../src/engine.ts";
import { EVENTS } from "../src/missions.ts";

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || undefined,
  headless: true,
});
const save = "drossfront.root.run.2";
const url = new URL("../index.html", import.meta.url).href;
const errors = [];
const screen = (p, phase) =>
  p.locator(`#app[data-screen="${phase}"]`).waitFor();
const click = (p, a) => p.locator(`[data-a="${a}"]`).first().click();
const state = (p) =>
  p.evaluate((k) => JSON.parse(localStorage.getItem(k)), save);

function encounter(ending, archive = false) {
  const g = createGame("underground", 731);
  selectRoute(g, "bell-buoy");
  g.archive = archive;
  const id = {
    gate: "lever",
    offline: "jab",
    strain: "bloodkey",
    trace: "graft",
  }[ending];
  const c = { uid: g.nextId++, id, up: false };
  g.deck.push(c);
  g.hand = [c.uid];
  if (ending === "gate") g.gate = 1;
  if (ending === "offline") g.foes[0].hp = 1;
  if (ending === "strain") g.strain = runnerLimits(g.runner).strain - 1;
  if (ending === "trace") {
    g.pings = 2;
    g.trace = runnerLimits(g.runner).trace - 1;
  }
  assert.ok(enqueue(g, c.uid, validTargets(g, c)[0]));
  return g;
}
async function load(
  g,
  {
    reducedMotion = "no-preference",
    pace = 0,
    mobile = false,
    fallback = false,
  } = {},
) {
  const p = await browser.newPage({
    reducedMotion,
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1180, height: 800 },
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(
    ({ g, pace, save, fallback }) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem(save, JSON.stringify(g));
        localStorage.setItem("r00t.pace", String(pace));
        sessionStorage.setItem("seeded", "1");
      }
      if (fallback)
        Object.defineProperty(document, "startViewTransition", {
          value: undefined,
        });
      window.stampSeen = false;
      window.cues = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        window.cues.push(this.src.split("/").pop());
        return play.apply(this, args);
      };
      new MutationObserver(() => {
        if (document.querySelector(".board-verdict")) window.stampSeen = true;
      }).observe(document, { childList: true, subtree: true });
    },
    { g, pace, save, fallback },
  );
  await p.goto(url);
  await click(p, "resume");
  await screen(p, "fight");
  return p;
}
async function capture(p, name) {
  if (process.env.SCREENSHOTS)
    await p.screenshot({ path: join(process.env.SCREENSHOTS, name + ".png") });
}
try {
  const gate = encounter("gate");
  gate.gear = ["credit", "archivekey", "bandage"];
  gate.drivers = [{ uid: 702, id: "castlerook", time: 1, up: true }];
  gate.strain = 1;
  const expected = preview(gate);
  const p = await load(gate);
  assert.match(
    await p.locator(".roll-badge").innerText(),
    /On execution · 2–4 locks/,
  );
  await click(p, "planview");
  assert.match(await p.getByRole("dialog").innerText(), /Roll 2–4 locks/);
  await click(p, "close");
  await click(p, "execute");
  const reveal = p.locator(".roll-reveal");
  await reveal.waitFor();
  const rolled = await reveal.innerText();
  assert.match(rolled, /Unseal rolled [234] locks/);
  const stamp = p.locator('[data-verdict="gate"] .board-verdict');
  await stamp.waitFor();
  const began = Date.now();
  assert.equal(await p.locator(".gear-slot.triggered").count(), 3);
  assert.match(
    await p.locator(".gear-notice").textContent(),
    /\+2 ₠.*\+3 ₠.*−1 Strain/,
  );
  assert.equal(await stamp.locator("strong").innerText(), "Exit gate opened");
  assert.equal((await state(p)).cash, expected.cash);
  await capture(p, "gate");
  await screen(p, "clear");
  assert.equal(await p.locator(".gear-payout .gear-bonus").count(), 3);
  assert.match(
    await p.locator(".driver-summary").innerText(),
    /Castle Rook.*\+3 Buffer/s,
  );
  assert.ok((await state(p)).log.includes(rolled + "."));
  assert.ok(
    Date.now() - began > 1150,
    "normal speed leaves a readable board beat",
  );
  await p.waitForTimeout(1700);
  assert.equal((await state(p)).phase, "clear");
  assert.match(
    await p.locator(".payout").innerText(),
    new RegExp("₠ " + expected.lastPay),
  );
  await capture(p, "clear");
  await p.reload();
  await click(p, "resume");
  await screen(p, "clear");
  const next = EVENTS.find((e) => e.id === gate.events[0]);
  assert.ok(
    (await p.locator('[data-a="clear"]').innerText()).includes(next.name),
  );
  await click(p, "clear");
  await screen(p, "event");
  assert.equal(
    (await state(p)).cash,
    expected.cash,
    "reloading or continuing cannot pay twice",
  );
  assert.equal((await state(p)).eventId, next.id);
  await p.close();

  // Hardware reacts to committed actions only. An instant queue keeps its
  // receipt on the newly dealt hand, without replaying the previous turn.
  for (const options of [
    {},
    { pace: 2, mobile: true },
    { reducedMotion: "reduce", mobile: true },
  ]) {
    const board = encounter("offline");
    board.foes[0].hp = board.foes[0].max = 18;
    board.gear = ["breachrig", "lens", "socket"];
    board.drivers = [
      { uid: 703, id: "residue", time: 2, up: true },
      { uid: 704, id: "respire", time: 1, up: false },
      { uid: 705, id: "plate", time: 4, up: false },
    ];
    board.strain = 1;
    const view = await load(board, options);
    const lens = view.locator('[data-hardware="lens"]');
    const residue = view.locator('.rig-readout [data-resident="703"]');
    assert.equal(await lens.getAttribute("data-plan"), "will");
    assert.equal(await residue.getAttribute("data-plan"), "will");
    assert.equal(
      await view.locator('[data-hardware="socket"]').getAttribute("data-plan"),
      null,
    );
    await view.locator(".qgrip").first().hover();
    assert.ok(
      await residue.evaluate((el) => el.classList.contains("link-lit")),
    );
    assert.ok(await lens.evaluate((el) => el.classList.contains("link-lit")));
    assert.equal(
      await view.locator('[data-resident="705"].link-lit').count(),
      0,
    );
    assert.equal(
      await view
        .locator(".gear-rack .resident,.rig-readout .gear-slot,.driver-fired")
        .count(),
      0,
    );
    assert.equal(await residue.getAttribute("data-time"), "2");
    await residue.focus();
    await residue.hover();
    assert.match(
      await view.locator("#rule-tip").innerText(),
      /Residue \+ · 2 Runtime.*2 Corruption/s,
    );
    assert.equal(await view.locator(".gear-slot").count(), 3);
    assert.equal(await view.locator(".triggered").count(), 0);
    await lens.hover();
    assert.match(await view.locator("#rule-tip").innerText(), /Survey Lens/);
    assert.match(
      await view.locator("#rule-tip .trigger-note").innerText(),
      /Will trigger.*01 · Impulse.*\+2 Fault/s,
    );
    await lens.click();
    assert.match(
      await view.locator(".gear-box.chosen .trigger-note").innerText(),
      /01 · Impulse/,
    );
    await click(view, "close");
    await view.mouse.move(1, 1);
    await click(view, "execute");
    await view
      .locator('[data-hardware="lens"].triggered')
      .waitFor({ timeout: 4000 });
    assert.equal(await view.locator(".gear-slot.triggered").count(), 2);
    const notice = await view.locator(".gear-notice").textContent();
    assert.match(notice, /Breach Rig−1 lock.*Survey Lens\+2 Fault/);
    assert.doesNotMatch(notice, /Mask/);
    assert.ok(
      await view.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (options.mobile) {
      assert.equal(
        await lens.locator("img").evaluate((el) => el.getAnimations().length),
        0,
      );
    } else {
      await click(view, "skipfx");
    }
    await view.locator("#app:not(.running)").waitFor();
    assert.equal(await view.locator("[data-plan-key]").count(), 0);
    assert.equal(await residue.getAttribute("data-time"), "1");
    assert.equal(
      await residue.locator(".driver-value").textContent(),
      "+2 Corruption",
    );
    assert.match(
      await view.locator('[data-resident="704"]').innerText(),
      /−1 Strain.*Spent/is,
    );
    assert.equal(
      await view.locator('[data-resident="705"] .driver-value').textContent(),
      "+2 Buffer",
    );
    if (options.mobile) {
      assert.equal(
        await residue
          .locator(".program-art")
          .evaluate((el) => el.getAnimations().length),
        0,
      );
    }
    await residue.click();
    assert.equal(await view.locator(".dialog .gear-box").count(), 0);
    assert.match(
      await view.locator(".dialog .driver-detail").first().innerText(),
      /Residue \+ · 1 Runtime.*Last queue \+2 Corruption/s,
    );
    await click(view, "close");
    await lens.click();
    assert.match(
      await view.locator(".dialog .gear-box").first().innerText(),
      /Survey Lens.*Last queue \+2 Fault/s,
    );
    await view.reload();
    await click(view, "resume");
    assert.equal(await view.locator(".gear-notice").count(), 0);
    assert.equal(await view.locator(".driver-fired").count(), 0);
    assert.equal(
      await residue.locator(".driver-value").textContent(),
      "+2 Corruption",
    );
    assert.equal(await lens.getAttribute("data-spent"), "true");
    await view.close();
  }

  const swing = encounter("gate");
  swing.gate = 4;
  swing.strain = runnerLimits(swing.runner).strain - 1;
  swing.nodeFlags.push("gateJam");
  const fast = await load(swing, { mobile: true, reducedMotion: "reduce" });
  const forecast = fast.locator(".forecast-action");
  assert.match(await forecast.innerText(), /33% clear/);
  assert.match(await forecast.innerText(), /67% link loss/);
  assert.match(
    await fast.locator(".foe .intent").innerText(),
    /Feedback 2.*No action/,
  );
  await click(fast, "execute");
  await screen(fast, preview(swing).phase);
  const receipt = (await state(fast)).log.find((line) =>
    /Unseal rolled/.test(line),
  );
  assert.ok(receipt);
  assert.ok(
    (await fast.locator(".toast").innerText()).includes(receipt.slice(0, -1)),
  );
  await fast.close();

  const gamble = createGame("underground", 731);
  selectRoute(gamble, "bell-buoy");
  gamble.foes[0].hp = gamble.foes[0].max = 3;
  gamble.foes.push({ ...gamble.foes[0], uid: gamble.nextId++ });
  const sector = gamble.deck.find((c) => c.id === "badsector");
  const cache = { uid: gamble.nextId++, id: "loadedcache", up: false };
  gamble.deck.push(cache);
  gamble.hand = [cache.uid, sector.uid];
  assert.ok(enqueue(gamble, cache.uid, "self"));
  assert.ok(enqueue(gamble, sector.uid, gamble.foes[0].uid));
  gamble.rng = 5; // First face is the minimum, second face is the maximum.
  const combo = await load(gamble);
  const pendingCache = combo.locator("[data-install-plan]");
  assert.equal(await pendingCache.getAttribute("data-plan"), "may");
  assert.equal(
    await combo.locator(`[data-resident="${cache.uid}"]`).count(),
    0,
  );
  assert.match(await pendingCache.innerText(), /33%.*\+1 reroll/s);
  await pendingCache.hover();
  assert.match(
    await combo.locator("#rule-tip").innerText(),
    /Queued for install.*May trigger · 33%.*02 · Bad Sector/s,
  );
  await combo.locator(".qgrip").first().focus();
  await combo.keyboard.press("ArrowDown");
  assert.equal(await combo.locator("[data-install-plan]").count(), 0);
  await combo.locator(`[data-queue-uid="${cache.uid}"] .qgrip`).focus();
  await combo.keyboard.press("ArrowUp");
  assert.equal(await pendingCache.getAttribute("data-plan"), "may");
  assert.equal((await state(combo)).rng, gamble.rng);
  assert.match(
    await combo.locator(".forecast-action").innerText(),
    /11% clear/,
  );
  await click(combo, "planview");
  const plan = await combo.getByRole("dialog").innerText();
  assert.match(plan, /33% cache reroll/);
  assert.match(
    await combo.locator(".plan-list .trigger-line").innerText(),
    /Loaded Cache.*33%.*\+1 reroll/s,
  );
  assert.match(plan, /33% low-roll bonus/);
  assert.match(plan, /33% to hit each other Daemon/);
  await click(combo, "close");
  await click(combo, "execute");
  await combo
    .locator(".roll-reveal", { hasText: "Low 1 · Loaded Cache rerolls" })
    .waitFor();
  await combo
    .locator(`[data-resident="${cache.uid}"] [data-lit="replay"]`)
    .waitFor({ state: "attached" });
  const finalRoll =
    "Bad Sector rolled 1 → 3 damage (Loaded Cache) · +3 Buffer · 3 damage to each other Daemon";
  await combo.locator(".roll-reveal", { hasText: finalRoll }).waitFor();
  assert.equal(await combo.locator(".roll-value").innerText(), "1 → 3 damage");
  assert.equal(
    await combo.locator(".driver-fired .driver-value").textContent(),
    "1 → 3 · Fork spent",
  );
  assert.equal(await combo.locator(".roll-bonus").innerText(), "+3 Buffer");
  await combo
    .locator('.foe[data-integrity="critical"] .lost-integrity')
    .first()
    .waitFor({ state: "attached" });
  await screen(combo, "clear");
  assert.match(
    await combo.locator(".driver-summary").innerText(),
    /Loaded Cache.*1 → 3 · Fork spent/s,
  );
  const comboSounds = await combo.evaluate(() =>
    window.cues.filter((name) =>
      ["reroll.ogg", "impact.ogg", "lowbonus.ogg"].includes(name),
    ),
  );
  assert.deepEqual(comboSounds, ["reroll.ogg", "impact.ogg", "lowbonus.ogg"]);
  assert.ok((await state(combo)).log.includes(finalRoll + "."));
  await combo.close();

  // Cross the same portrait threshold both ways so damage and healing
  // must update the image at impact time, before the next screen render.
  const stress = createGame("underground", 731);
  selectRoute(stress, "bell-buoy");
  stress.strain = 11;
  stress.gate = stress.gateMax = 9;
  const wound = { uid: stress.nextId++, id: "bloodkey", up: false };
  const heal = { uid: stress.nextId++, id: "graft", up: false };
  stress.deck.push(wound, heal);
  stress.hand = [wound.uid, heal.uid];
  assert.ok(enqueue(stress, wound.uid, "gate"));
  assert.ok(enqueue(stress, heal.uid, "self"));
  const injured = await load(stress, { mobile: true });
  const face = injured.locator(".runner-pane img");
  assert.equal(await face.getAttribute("data-portrait"), "strained");
  await click(injured, "execute");
  await injured
    .locator('.running .runner-pane img[data-portrait="critical"]')
    .waitFor();
  await injured
    .locator('.running .runner-pane img[data-portrait="strained"]')
    .waitFor();
  assert.ok(
    await face.evaluate(async (img) => {
      await img.decode();
      return (
        img.currentSrc.endsWith("/underground-strained.webp") &&
        img.naturalWidth > 0
      );
    }),
  );
  await injured.close();

  const archive = await load(encounter("offline", true), {
    mobile: true,
    fallback: true,
  });
  await click(archive, "execute");
  await archive.locator('[data-verdict="offline"] .board-verdict').waitFor();
  await archive.keyboard.press("Escape");
  await screen(archive, "clear");
  assert.equal(await archive.locator("[data-a=archivepatch]").count(), 3);
  assert.equal(
    await archive.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await capture(archive, "archive-mobile");
  const uid = Number(
    await archive
      .locator("[data-a=archivepatch]")
      .first()
      .getAttribute("data-v"),
  );
  await click(archive, "archivepatch");
  await screen(archive, "event");
  assert.ok((await state(archive)).deck.find((c) => c.uid === uid).up);
  await archive.close();

  for (const [ending, options] of [
    ["trace", { reducedMotion: "reduce" }],
    ["strain", { pace: 2 }],
  ]) {
    const loss = await load(encounter(ending), options);
    await click(loss, "execute");
    await screen(loss, "lost");
    assert.equal(
      await loss.getByRole("dialog").count(),
      0,
      "Execute commits a lethal queue in one click",
    );
    assert.equal(
      await loss.evaluate(() => window.stampSeen),
      false,
      "fast playback goes directly to the result",
    );
    const title = await loss.locator("h1").innerText();
    assert.equal(
      title,
      ending === "trace" ? "Position triangulated" : "Neural link severed",
    );
    await loss.reload();
    await click(loss, "resume");
    await screen(loss, "lost");
    assert.equal(await loss.locator("h1").innerText(), title);
    await loss.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Verified normal victory dwell, persistent payout, named interrupt, mobile archive, Escape, reduced motion, Instant and both run-loss results.",
  );
} finally {
  await browser.close();
}
