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

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_PATH || undefined,
  headless: true,
});
const save = "drossfront.root.run.2";
const url = process.env.RUN_URL || new URL("../index.html", import.meta.url).href;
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
    character = 0,
  } = {},
) {
  const p = await browser.newPage({
    reducedMotion,
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1180, height: 800 },
  });
  await p.addLocatorHandler(p.locator("dialog.foil-award"),async panel=>{
    while (await panel.isVisible()) await panel.locator("button.primary").click();
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(
    ({ g, pace, save, fallback, character }) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem(save, JSON.stringify(g));
        if (character) localStorage.setItem("drossfront.root.profile.1",JSON.stringify({
          version:1, goals:[], wins:{}, finished:[], skin:"stock", credits:0,
          layers:{[g.runner]:30}, outfits:{[g.runner]:character}
        }));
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
    { g, pace, save, fallback, character },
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
  const mix = encounter("offline");
  mix.foes[0].hp = mix.foes[0].max = 18;
  for (const id of ["splice","residue"]) {
    const c = {uid:mix.nextId++,id,up:false};
    mix.deck.push(c);
    mix.hand.push(c.uid);
    assert.ok(enqueue(mix,c.uid,validTargets(mix,c)[0]));
  }
  const mixer = await load(mix, {pace:1});
  await click(mixer,"execute");
  await mixer.waitForFunction(()=>window.cues.includes("install.ogg"),null,{timeout:9000});
  const sounds = await mixer.evaluate(()=>window.cues);
  for(const name of ["dispatch","impact","link","mask","shield","resident","install"])
    assert.ok(sounds.includes(name+".ogg"),name+" missing from "+sounds.join(", "));
  await mixer.close();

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
  assert.ok(await p.evaluate(() => window.cues.includes("unlock.ogg")));
  assert.ok(await p.evaluate(() => window.cues.includes("dice.ogg")));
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

  assert.ok(
    (await p.locator('[data-a="clear"]').innerText()).includes("Relay"),
  );
  await click(p, "clear");
  await screen(p, "route");
  assert.equal(
    (await state(p)).cash,
    expected.cash,
    "reloading or continuing cannot pay twice",
  );
  assert.ok((await state(p)).servicePending);
  await click(p, "service");
  assert.ok(!(await state(p)).servicePending);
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
    assert.match(notice, /Breach Rig\+1 Buffer.*Survey Lens\+2 Fault/);
    assert.doesNotMatch(notice, /lock|Mask/);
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

  const chess = createGame("corpo", 731);
  selectRoute(chess, "bell-buoy");
  const lead = chess.foes[0];
  Object.assign(lead, { hp: 20, max: 20, buffer: 0, plate: 0 });
  chess.foes.push({ ...lead, uid: chess.nextId++, buffer: 1 });
  const pieces = ["proxyrevolver", "knightfork", "chessblade"].map(id => ({
    id, uid: chess.nextId++, up: false,
  }));
  chess.deck.push(...pieces);
  chess.hand = pieces.map(c => c.uid);
  for (const piece of pieces)
    assert.ok(enqueue(chess, piece.uid, piece.id === "knightfork" ? "self" : lead.uid));
  const game = await load(chess);
  assert.deepEqual(await game.locator(".foe-damage").allTextContents(), ["9 damage", "3 damage"]);
  await click(game, "planview");
  const moves = await game.locator(".plan-list li").allTextContents();
  assert.match(moves[1], /Sentry #1 Fault [+]2.*Sentry #2 Fault [+]2/);
  assert.match(moves[2], /Sentry #1 7 damage.*consumed 2 Fault.*Sentry #2 3 damage.*consumed 1 Fault/);
  await click(game, "close");
  await click(game, "execute");
  const marks = game.locator('.foe [data-foe-stat="fault"]:visible');
  await marks.nth(1).waitFor({ timeout: 8000 });
  assert.deepEqual(await marks.allTextContents(), ["Fault 2", "Fault 2"]);
  await capture(game, "fork");
  await game.locator('.foe .fx-float', { hasText: '2 Fault spent' }).waitFor({ timeout: 5000 });
  assert.deepEqual(await marks.allTextContents(), ["Fault 1"]);
  await game.locator('.foe .live-hp', { hasText: /^11$/ }).waitFor();
  assert.deepEqual(await game.locator(".foe .live-hp").allTextContents(), ["11", "17"]);
  await capture(game, "sweep");
  await game.close();

  // A queued heal and a second Ping should change the alarm only on resolution.
  const alert = createGame("corpo", 731);
  selectRoute(alert, "bell-buoy");
  Object.assign(alert, { gear: [], strain: 15, trace: 7, pings: 1, mask: 0 });
  alert.foes[0].id = "uplink";
  const graft = { uid: alert.nextId++, id: "graft", up: false };
  alert.deck.push(graft);
  alert.hand = [graft.uid];
  assert.ok(enqueue(alert, graft.uid, "self"));
  for (const options of [{}, { mobile: true, reducedMotion: "reduce" }, { pace: 2 }]) {
    const view = await load(alert, options);
    const strain = view.locator('.topbar [data-res="strain"]');
    const pings = view.locator('.topbar [data-res="pings"]');
    assert.equal(await strain.getAttribute("data-risk"), "last");
    assert.equal(await pings.getAttribute("data-risk"), "warning");
    assert.equal(await strain.evaluate(el => getComputedStyle(el, "::after").animationName),
      "none");
    await strain.locator(".term").hover();
    assert.match(await view.locator("#rule-tip").innerText(), /Link failure in 2 Strain/);
    const rects = () => view.locator(".battle-stats [data-res]").evaluateAll(els =>
      els.map(el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height] }));
    const before = await rects();
    await click(view, "execute");
    await view.locator('.topbar [data-res="pings"][data-risk="critical"]').waitFor({ timeout: 5000 });
    await view.locator("#app:not(.running)").waitFor();
    assert.equal(await strain.getAttribute("data-risk"), "warning");
    assert.equal(await view.locator('.topbar [data-res="trace"]').getAttribute("data-risk"), "critical");
    assert.equal(await pings.locator(".pips .lit").count(), 2);
    assert.deepEqual(await rects(), before);
    await view.close();
  }

  const surge = createGame("corpo", 731);
  selectRoute(surge, "bell-buoy");
  surge.gear = [];
  const limiter = { uid: surge.nextId++, id: "limiter", up: true };
  surge.deck.push(limiter);
  surge.drivers = [{ ...limiter, time: 3 }];
  surge.over = true;
  surge.hand = ["brace", "mask", "brace", "mask"].map(id => {
    const uid = surge.nextId++;
    surge.deck.push({ id, uid, up: false });
    return uid;
  });
  for (const uid of surge.hand) assert.ok(enqueue(surge, uid, "self"));
  const discounted = await load(surge, { pace: 2 });
  const rig = discounted.locator(`[data-resident="${limiter.uid}"]`);
  assert.match(await rig.getAttribute("data-plan-note"), /−1 Charge.*−1 Strain cost/s);
  assert.match(await rig.textContent(), /3 Charges/);
  await click(discounted, "execute");
  await discounted.locator('[data-driver="limiter"][data-time="2"]').waitFor();
  assert.match(await rig.textContent(), /−1 Strain cost.*2 Charges/s);
  assert.equal((await state(discounted)).strain, 1);
  await discounted.close();

  const corpo = createGame("corpo", 731);
  selectRoute(corpo, "bell-buoy");
  corpo.foes[0].id = "uplink";
  corpo.gear = [];
  corpo.trace = 2;
  corpo.mask = 2;
  const air = { uid: corpo.nextId++, id: "deadair", up: true };
  corpo.deck.push(air);
  corpo.hand = [air.uid];
  assert.ok(enqueue(corpo, air.uid, "self"));
  const masked = await load(corpo, { pace: 2 });
  const queuedAir = masked.locator('[data-install-plan][data-driver="deadair"]');
  assert.match(await queuedAir.getAttribute("data-plan-note"), /Will trigger.*−1 Charge.*−1 Trace/s);
  await click(masked, "execute");
  const runningAir = masked.locator(`[data-resident="${air.uid}"][data-time="1"]`);
  await runningAir.waitFor();
  assert.match(await runningAir.textContent(), /−1 Trace.*1 Charge/s);
  assert.equal((await state(masked)).trace, 1);
  await masked.close();

  const gamble = createGame("underground", 731);
  selectRoute(gamble, "bell-buoy");
  gamble.foes[0].hp = gamble.foes[0].max = 3;
  gamble.foes.push({ ...gamble.foes[0], uid: gamble.nextId++, hp: 2 });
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
    /17% clear/,
  );
  await click(combo, "planview");
  const plan = await combo.getByRole("dialog").innerText();
  assert.match(plan, /33% cache reroll \(−1 Charge\)/);
  assert.match(plan, /Loaded Cache hits one random Daemon .*Sentry #1, Sentry #2.*for 1–3 damage on reroll/);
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
    "Bad Sector rolled 1 → 3 damage (Loaded Cache) · +3 Buffer · 2 damage to each other Daemon · Sentry #1 hit for 3";
  await combo.locator(".roll-reveal", { hasText: finalRoll }).waitFor();
  assert.equal(await combo.locator(".roll-value").innerText(), "1 → 3 damage");
  assert.equal(await combo.locator(".cache-target").getAttribute("data-foe"), String(gamble.foes[0].uid));
  assert.equal(
    await combo.locator(".driver-fired .driver-value").textContent(),
    "1 → 3",
  );
  assert.equal(await combo.locator(".roll-bonus").innerText(), "+3 Buffer");
  await capture(combo, "cache-hit");
  await combo
    .locator('.foe[data-integrity="critical"] .lost-integrity')
    .first()
    .waitFor({ state: "attached" });
  await screen(combo, "clear");
  assert.equal((await state(combo)).drivers.length, 0);
  assert.match(
    await combo.locator(".driver-summary").innerText(),
    /Loaded Cache.*1 → 3/s,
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
  const injured = await load(stress, { mobile: true, character:2 });
  const face = injured.locator(".runner-pane img");
  assert.equal(await face.getAttribute("data-portrait"), "strained");
  await click(injured, "execute");
  await injured
    .locator('.running .runner-pane video.on-air[src$="underground-2-critical-idle.webm"]')
    .waitFor();
  await injured
    .locator('.running .runner-pane video.on-air[src$="underground-2-strained-idle.webm"]')
    .waitFor();
  assert.ok(
    await face.evaluate(async (img) => {
      await img.decode();
      return (
        img.currentSrc.endsWith("/underground-2-strained.webp") &&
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
  await archive.locator(".disconnect .data-strip").first().waitFor({state:"attached"});
  await capture(archive, "disconnect");
  await archive.locator('[data-verdict="offline"] .board-verdict').waitFor();
  assert.ok(await archive.evaluate(() => window.cues.includes("offline.ogg")));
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
  await screen(archive, "route");
  assert.ok((await state(archive)).servicePending);
  assert.ok((await state(archive)).deck.find((c) => c.uid === uid).up);
  await archive.close();

  const ping = await load(encounter("trace"));
  await click(ping, "execute");
  await ping.locator(".feedback-ping .triangulate").waitFor({state:"attached"});
  await capture(ping, "triangulation");
  await screen(ping, "lost");
  assert.ok(await ping.evaluate(() => window.cues.includes("ping.ogg")));
  assert.equal(await ping.locator(".combat-overlay").count(), 0);
  await ping.close();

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
    "Verified normal victory dwell, persistent payout, relay arrival, mobile archive, Escape, reduced motion, Instant and both run-loss results.",
  );
} finally {
  await browser.close();
}
