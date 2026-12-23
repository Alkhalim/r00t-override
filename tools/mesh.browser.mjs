import { jobs, classJob } from "../src/jobs.ts";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import {
  createGame,
  applyEdit,
  routeOptions,
  vaultOffers,
  selectRoute,
} from "../src/engine.ts";
import {
  EVENTS,
  LAYERS,
  NODES,
  ROOT_PROFILES,
  rootProfile,
} from "../src/missions.ts";
import { CARDS, FOES } from "../src/content.ts";
import { GEAR } from "../src/gear.ts";
import { EVENT_ART, GEAR_ART } from "../src/mesh-art.ts";
import { CARD_ART, CARD_EMITTERS, cardEmitterPath } from "../src/card-emitters.ts";
import { DAEMON_ART, EMITTERS } from "../src/daemon-emitters.ts";
import { EFFECTS, effectsOf } from "../src/effect-art.ts";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const url = new URL(
    process.env.BUILD_DIR === "dist" ? "../dist/index.html" : "../index.html",
    import.meta.url,
  ).href,
  save = "drossfront.root.run.2";
const launch = () =>
  chromium.launch({
    executablePath: process.env.BROWSER_PATH || undefined,
    headless: true,
    args: ["--disable-background-networking", "--disable-breakpad"],
  });
const hit = (p, a, v) =>
  p
    .locator(
      '[data-a="' + a + '"]' + (v === undefined ? "" : '[data-v="' + v + '"]'),
    )
    .first()
    .click();

const browser = await launch();
const bad = [];
const tested = new Set();
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 840 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => bad.push(e.message));
  p.on("requestfailed", (r) => {
    if (!r.failure()?.errorText.includes("ABORTED")) bad.push(r.url());
  });
  await p.addInitScript(() => {
    const saved = sessionStorage.getItem("next-run");
    if (saved) {
      localStorage.setItem("drossfront.root.run.2", saved);
      sessionStorage.removeItem("next-run");
    }
    window.heard = [];
    const original = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      const a = this;
      a.onended = () =>
        window.heard.push({
          file: a.src.split("/").pop(),
          duration: a.duration,
          volume: a.volume,
        });
      return original.apply(this, args);
    };
  });
  await p.goto(url);
  const skins = [
    ...["corpo", "underground", "specops", "biohacker"].flatMap((id) => [
      id,
      ...["tense", "strained", "critical", "redline"].map(
        (state) => "runners/" + id + "-" + state,
      ),
    ]),
    "john-runner",
    ...Object.keys(CARDS).map((k) => CARD_ART + "/" + k),
    ...Object.keys(FOES).map((k) => DAEMON_ART + "/" + k),
    ...Object.entries(CARD_EMITTERS).flatMap(([id, drawing]) =>
      Object.keys(drawing.parts).map(
        (key) => CARD_ART + "/" + cardEmitterPath(id, key),
      ),
    ),
    ...Object.entries(EMITTERS).flatMap(([id, regions]) =>
      Object.keys(regions).map(
        (key) => DAEMON_ART + "/emitters/" + id + "-" + key,
      ),
    ),
    ...[...EVENTS.map((e) => e.id), "layer", "alert"].map(
      (id) => EVENT_ART + "/" + id,
    ),
    ...[...Object.keys(GEAR), "folder", "floppy", "gateopen", "lock"].map(
      (id) => GEAR_ART + "/" + id,
    ),
  ];
  assert.deepEqual(
    await p.evaluate(
      async (paths) => {
        const missing = [];
        for (const path of paths) {
          const i = new Image();
          i.src = "./art/" + path;
          try {
            await i.decode();
            if (i.naturalWidth < 40 || i.naturalHeight < 40) missing.push(path);
          } catch {
            missing.push(path);
          }
        }
        return missing;
      },
      [
        ...skins.map((s) => s + ".webp"),
        ...LAYERS.map((l) => "surfaces/" + l.toLowerCase() + ".svg"),
      ],
    ),
    [],
  );
  await hit(p, "help");
  const guide=p.locator(".family-manual");
  await guide.locator("summary").click();
  assert.equal(await guide.locator(".family-mark").count(),5);
  await guide.locator("img").evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
  assert.ok(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  if(process.env.PREVIEW_DIR) await guide.screenshot({path:process.env.PREVIEW_DIR+"/manual.png"});
  await guide.locator("summary").click();
  await p.locator(".effect-key summary").click();
  assert.ok(await p.locator('.effect-demo [data-lit="damage"]').count());
  for (const effect of Object.keys(EFFECTS)) {
    await hit(p, "showcolor", effect);
    const examples = await p
      .locator(".effect-demo .program-art")
      .evaluateAll((images) => images.map((image) => image.dataset.card));
    assert.equal(
      await p.locator(`.effect-demo [data-lit="${effect}"]`).count(),
      examples.length,
    );
    if (effect === "cash") {
      assert.equal(
        await p.locator('.effect-demo .program-accent[href$="-cash"]').count(),
        examples.length,
      );
    }
    assert.ok(
      examples.length > 0 &&
        examples.every((id) => effectsOf(id).includes(effect)),
      effect,
    );
    assert.equal(
      await p
        .locator('.effect-pick[aria-pressed="true"]')
        .getAttribute("data-v"),
      effect,
    );
  }
  await p.locator(".effect-key summary").click();
  await p.locator(".sound-check summary").click();
  await p.locator("#mix-volume").fill("31");
  await p.locator("#warning-volume").fill("40");
  await p.waitForTimeout(200);
  await p.evaluate(()=>{window.heard.length=0});
  let count = 0;
  const keys = await p
    .locator("[data-a=audition]")
    .evaluateAll((btns) => btns.map((b) => b.dataset.v));
  for (const id of [...keys, "queue", "queue", "impact"]) {
    await hit(p, "audition", id);
    count++;
    await p.waitForFunction((n) => window.heard.length === n, count, {
      timeout: 3200,
    });
    const v = await p.evaluate(() => window.heard.at(-1));
    assert.ok(v.volume > 0 && v.volume <= 0.31);
    if (["heartbeat", "radar"].includes(id)) assert.ok(Math.abs(v.volume - .31 * .4 * .92) < .001);
    assert.ok(v.duration > 0.06 && v.duration < 0.9);
    tested.add(v.file);
  }
  assert.equal(tested.size, keys.length + 3);
  await p.reload();
  const sound = p.getByRole("button", { name: "Sound effects" });
  assert.equal(await sound.innerText(), "");
  assert.equal(await sound.locator(".sound-waves").count(), 1);
  assert.equal(await p.locator("header [data-a=help]").count(), 0);
  await hit(p, "audio");
  await p.reload();
  assert.equal(await sound.locator(".mute-slash").count(), 1);
  assert.equal(
    await p.locator("[data-a=audio]").getAttribute("aria-pressed"),
    "false",
  );
  await hit(p, "help");
  assert.equal(await p.locator("#mix-volume").inputValue(), "31");
  assert.equal(await p.locator("#warning-volume").inputValue(), "40");
  assert.equal(await p.locator("[data-a=audition]").first().isDisabled(), true);
  // Seeded mid-run saves can cross multiple career milestones on the next action.
  await p.addLocatorHandler(p.locator("dialog.decryption"),async dialog=>{
    while (await dialog.isVisible()) await dialog.locator("button.primary").click();
  });
  async function resume(g) {
    await p.evaluate(
      ([k, v]) => sessionStorage.setItem("next-run", JSON.stringify(v)),
      [save, g],
    );
    await p.reload();
    await hit(p, "resume");
    await p.locator('#app[data-screen="' + g.phase + '"]').waitFor();
  }
  {
    const service = createGame("specops", 91357);
    service.depth = 2;
    service.nodeId = routeOptions(service)[0].id;
    service.phase = "clear";
    service.cash = 30;
    await resume(service);
    await hit(p, "clear");
    const merchant = p.locator(".service-options button");
    await merchant.first().waitFor();
    assert.equal(await merchant.count(), 3);
    const stock = await merchant.allTextContents();
    await p.reload();
    await hit(p, "resume");
    assert.deepEqual(await merchant.allTextContents(), stock);
    await merchant.nth(1).click();
    const buy = p.locator('.service-panel [data-a="service"].primary');
    const choice = await buy.getAttribute("data-v");
    await buy.click();
    const purchased = await p.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)),
      save,
    );
    assert.equal(purchased.services[3].picked, choice);
    assert.equal(purchased.cash, 30 - GEAR[choice.slice(5)].price);
    assert.equal(await p.locator(".service-panel").count(), 0);
    assert.equal(await p.locator(".mesh-node.live").count(), 3);
  }
  {
    const g = createGame("underground", 91357);
    g.depth = 3;
    g.path = [0, 1, 2].map((depth) => routeOptions({ ...g, depth })[0].id);
    await resume(g);
    const map = p.locator(".mesh-map");
    const sockets = map.locator(".mesh-node");
    assert.equal(await sockets.count(), 3);
    assert.equal(await p.locator(".bus-stop").count(),9);
    assert.equal(await p.locator(".bus-stop.support").count(),3);
    assert.equal(await p.locator(".bus-stop.visited").count(),5);
    assert.equal(await p.locator(".map-inspector").count(),1);
    assert.equal(await map.locator(".mesh-node.live").count(), 3);
    const saved = () =>
      p.evaluate((k) => JSON.parse(localStorage.getItem(k)), save);
    const untouched = await saved();
    await hit(p,"inspectnode","snapshot-vault");
    await hit(p,"inspectstop","black-pylon");
    assert.equal(await sockets.count(),1);
    assert.equal(await p.locator('[data-a="route"]').count(), 0);
    assert.deepEqual((await saved()).path, untouched.path);
    await p.setViewportSize({ width: 1320, height: 840 });
    await hit(p,"inspectnode","snapshot-vault");
    const port = map.locator('[data-v="snapshot-vault"]');
    assert.equal(await port.getAttribute("aria-pressed"),"true");
    await port.focus();
    await p.keyboard.press("ArrowLeft");
    assert.equal(await port.getAttribute("aria-pressed"), "false");
    assert.equal(await p.locator(".map-inspector .scan-line").count(),1);
    await p.keyboard.press("ArrowRight");
    assert.equal(await port.getAttribute("aria-pressed"), "true");
    assert.deepEqual((await saved()).path, untouched.path);
    await p.keyboard.press("Enter");
    assert.match(
      await p.locator(".map-inspector .window-title").innerText(),
      /snapshot vault/i,
    );
    for (const id of vaultOffers(g, 3))
      assert.ok(
        (await p.locator(".map-loot").innerText()).includes(CARDS[id].name),
      );
    if (process.env.MAP_PREVIEW) {
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: process.env.MAP_PREVIEW });
    }
    await p.setViewportSize({ width: 320, height: 820 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    await hit(p, "mapfocus");
    assert.equal(
      await port.evaluate((el) => el === document.activeElement),
      true,
    );
    await hit(p, "route", "snapshot-vault");
    assert.equal((await saved()).nodeId, "snapshot-vault");
    assert.equal((await saved()).phase, "edit");
    await resume({ ...g, phase: "clear", nodeId: "snapshot-vault", gate: 0 });
    const pick = vaultOffers(g, 3)[0];
    await hit(p, "salvage", pick);
    assert.equal((await saved()).phase, "event");
    assert.equal((await saved()).deck.at(-1).id, pick);
    await p.setViewportSize({ width: 390, height: 840 });
  }
  for (let i = 0; i < LAYERS.length; i++) {
    const g = createGame("specops", 999);
    g.depth = i;
    g.path = NODES.slice(0, i).map((row) => row[0].id);
    await resume(g);
    assert.equal(await p.locator(".mission-brief").count(), i === 0 ? 1 : 0);
    if (i === 0) {
      assert.match(
        await p.locator(".mission-brief").textContent(),
        /John Runner/,
      );
      assert.ok(
        await p.locator(".brief-feed img").evaluate(async (img) => {
          await img.decode();
          return (
            img.naturalWidth > 0 &&
            document.documentElement.scrollWidth === innerWidth
          );
        }),
      );
    }
    selectRoute(g, routeOptions(g)[0].id);
    if (i) applyEdit(g, "pass");
    await resume(g);
    assert.equal(
      await p.locator("#app").getAttribute("data-screen"),
      "fight",
      "Resume layer " + i + " · " + bad.join(", "),
    );
    assert.deepEqual(bad, []);
    if (!i) {
      for (const selector of [
        ".program-shell",
        ".daemon-shell",
        ".runner-pane img",
      ]) {
        assert.match(
          await p
            .locator(selector)
            .first()
            .evaluate((el) => getComputedStyle(el).filter),
          /#night-shift/,
        );
      }
      await hit(p, "gateinfo");
      assert.equal(
        await p.locator(".gate-help img").getAttribute("src"),
        `./art/${GEAR_ART}/lock.webp`,
      );
      await hit(p, "close");
    }
    assert.match(
      await p.locator(".pathbar").textContent(),
      new RegExp(LAYERS[i]),
    );
    assert.ok(
      await p
        .locator(".opponents")
        .evaluate(
          (el, name) =>
            getComputedStyle(el, "::before").backgroundImage.includes(
              name + ".svg",
            ),
          LAYERS[i].toLowerCase(),
        ),
    );
    assert.equal(
      await p
        .locator(".daemon-stage")
        .first()
        .evaluate((el) => getComputedStyle(el, "::after").animationName),
      "none",
    );
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
  }
  for (const seed of [0, 2]) {
    const g = createGame("corpo", seed);
    g.cash = 12;
    const profileId = rootProfile(seed),
      profile = ROOT_PROFILES[profileId];
    g.depth = 3;
    await resume(g);
    assert.equal(await p.locator(".root-intel").count(), 0);
    g.depth = 4;
    await resume(g);
    const panel = p.locator(".root-intel");
    assert.equal(await panel.getAttribute("data-root-profile"), profileId);
    assert.deepEqual(
      await panel.locator(".root-roster small").allTextContents(),
      profile.foes.map((id) => FOES[id].name),
    );
    await hit(p, "route");
    assert.equal(await panel.getAttribute("data-root-profile"), profileId);
    // A runner at the last library normally carries four earlier acquisitions
    // and two patched copies. The fifth pick must survive the final compiler.
    for (const id of ["crack", "repeat", "splice", "plate"])
      g.deck.push({ id, uid: g.nextId++, up: false });
    g.deck[0].up = g.deck[1].up = true;
    g.depth = 5;
    await resume(g);
    assert.equal(await panel.getAttribute("data-root-profile"), profileId);
    await hit(p, "route");
    assert.match(await panel.innerText(), new RegExp(profile.name));
    const library = await p.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)),
      save,
    );
    const pick = library.offers.find((id) => profile.answers.includes(id));
    await hit(p, "offer", pick);
    await p.setViewportSize({ width: 320, height: 820 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    if (process.env.ROOT_PREVIEW && profileId === "shell") {
      await p.setViewportSize({ width: 1200, height: 840 });
      await p.waitForLoadState("networkidle");
      await p.screenshot({ path: process.env.ROOT_PREVIEW });
    }
    await hit(p, "install");
    assert.ok((await p.locator('[data-a="choosepatch"]').count()) > 0);
    await hit(p, "choosepatch");
    const fight = await p.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)),
      save,
    );
    assert.deepEqual(
      fight.foes.map((f) => f.id),
      profile.foes,
    );
    assert.equal(fight.deck.find((c) => c.uid === library.nextId).id, pick);
    assert.ok(fight.hand.includes(library.nextId));
    assert.equal(
      await p.locator(".root-live").getAttribute("data-root-profile"),
      profileId,
    );
    await p.setViewportSize({ width: 390, height: 840 });
  }
  for (const e of EVENTS) {
    const job=jobs.find(j=>j.id===e.id);
    let seed=15;
    while(job && seed<150 && classJob(job.runner,seed)!==job) seed++;
    const g = createGame(job?.runner ?? "corpo",seed);
    g.phase = "event";
    g.eventId = e.id;
    g.depth = 1;
    await resume(g);
    const artwork = p.locator(".interrupt-art img");
    assert.equal(
      await artwork.getAttribute("src"),
      `./art/${EVENT_ART}/${e.id}.webp`,
    );
    assert.ok(
      await artwork.evaluate(async (img) => {
        await img.decode();
        return (
          img.height >= 100 &&
          document.documentElement.scrollWidth === innerWidth
        );
      }),
    );
    assert.equal(
      await p
        .locator(".contact-window h1")
        .innerText()
        .then((v) => v.toLowerCase()),
      e.name.toLowerCase(),
    );
    await hit(p, "event", "leave");
    assert.ok((await p.locator(".route-card").count()) > 0);
  }
  assert.deepEqual(bad, []);
  console.log(
    `Decoded sprites and emitter layers, resumed six layers and ${EVENTS.length} interrupts, and verified mobile width, reduced motion, mute, saved volume and playback of all ${tested.size} audio files.`,
  );
} finally {
  await browser.close();
}
