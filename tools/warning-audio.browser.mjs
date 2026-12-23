import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createGame, enqueue, selectRoute } from "../src/engine.ts";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || undefined });
const url = process.env.RUN_URL || new URL("../index.html", import.meta.url).href;
const errors = [];
const click = (p, a) => p.locator(`[data-a="${a}"]`).first().click();
const heard = p => p.evaluate(() => window.signals);
async function fight(strain, pings, trace, volume = 55, reducedMotion = 'no-preference') {
  const g = createGame("corpo", 731);
  selectRoute(g, "bell-buoy");
  Object.assign(g, { gear: [], strain, trace, pings, mask: 8 });
  g.foes[0].id = "uplink";
  const heal = { uid: g.nextId++, id: "graft", up: true };
  g.deck.push(heal);
  g.hand = [heal.uid];
  assert.ok(enqueue(g, heal.uid, "self"));
  const p = await browser.newPage({ reducedMotion });
  p.setDefaultTimeout(7500);
  p.on("pageerror", e => errors.push(e.message));
  await p.addInitScript(({ g, volume }) => {
    localStorage.setItem("drossfront.root.run.2", JSON.stringify(g));
    localStorage.setItem("r00t.warningVolume", String(volume));
    window.signals = [];
    window.lights = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function(frames, opts) {
      if (opts?.id?.startsWith("warning-") && this.matches(".vital-beat, .radar-sweep"))
        window.lights.push({ id: opts.id, at: performance.now() });
      return animate.call(this, frames, opts);
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      const file = this.src.split("/").pop();
      if (["heartbeat.ogg", "radar.ogg"].includes(file))
        this.addEventListener("playing", () => {
          window.signals.push({ file, volume: this.volume, at: performance.now() });
        }, { once: true });
      return play.apply(this, args);
    };
  }, { g, volume });
  await p.goto(url);
  await click(p, "resume");
  await p.locator("#app[data-screen=fight]").waitFor();
  return p;
}
try {
  const p = await fight(16, 2, 7);
  await p.waitForFunction(() => window.signals.some(s => s.file === "radar.ogg"));
  const first = await heard(p);
  assert.deepEqual(first.map(s => s.file), [...Array(4).fill("heartbeat.ogg"), "radar.ogg"]);
  assert.ok(first[0].volume > 0 && first[0].volume < .36);
  assert.ok(first[3].at - first[0].at < 2100);
  const lights = await p.evaluate(() => window.lights);
  assert.equal(lights.length, first.length);
  for (const [i, signal] of first.entries()) {
    assert.equal(lights[i].id, "warning-" + signal.file.split(".")[0]);
    assert.ok(Math.abs(lights[i].at - signal.at) < 40, "Animation must start on playback");
  }
  await click(p, "audio");
  assert.equal(await p.locator(".strain").first().evaluate(el => getComputedStyle(el,"::after").animationName), "vital-pulse");
  await p.waitForTimeout(6200);
  assert.deepEqual(await heard(p), first);
  await p.close();

  const modal = await fight(15, 2, 4);
  await click(modal, "help");
  const count = (await heard(modal)).length;
  await modal.waitForTimeout(3100);
  assert.equal((await heard(modal)).length, count);
  await modal.close();

  const quiet = await fight(16, 2, 7, 0);
  await quiet.waitForTimeout(3100);
  assert.deepEqual(await heard(quiet), []);
  await quiet.close();

  const recovery = await fight(12, 0, 0, 55, "reduce");
  await recovery.waitForFunction(() => window.signals.length === 1);
  assert.deepEqual(await recovery.evaluate(() => window.lights), []);
  await click(recovery, "execute");
  await recovery.locator('.meter.strain:not([data-risk])').waitFor();
  const after = await heard(recovery);
  await recovery.waitForTimeout(1300);
  assert.deepEqual(await heard(recovery), after);
  await recovery.close();
  assert.deepEqual(errors, []);
  console.log("Verified real heartbeat and radar playback, volume, mute, Help and recovery.");
} finally {
  await browser.close();
}
