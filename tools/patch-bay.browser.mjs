import { createRequire } from "node:module";
import assert from "node:assert/strict";
import {
  createGame,
  enqueue,
  selectRoute,
  routeOptions,
  preview,
} from "../src/engine.ts";
import { CARDS } from "../src/content.ts";
import { CARD_EMITTERS } from "../src/card-emitters.ts";
import { EMITTERS } from "../src/daemon-emitters.ts";
import { EFFECTS } from "../src/effect-art.ts";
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
const read = (p) =>
  p.evaluate((k) => JSON.parse(localStorage.getItem(k)), save);
const step = (p) =>
  p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
function board(ids = ["crack", "jab", "repeat", "splice", "loopdeck"]) {
  const g = createGame("underground", 613);
  selectRoute(g, "bell-buoy");
  g.cycle = 2;
  g.strain = 2;
  g.trace = 1;
  g.gate = 5;
  g.deck = ids.map((id, i) => ({ id, uid: 101 + i, up: false }));
  g.hand = g.deck.map((c) => c.uid);
  g.draw = [];
  g.discard = [];
  g.gear = [];
  return g;
}
async function seed(p, g) {
  await p.goto(url);
  await p.evaluate(
    ([k, v]) => sessionStorage.setItem("sample", JSON.stringify(v)),
    [save, g],
  );
  await p.addInitScript((k) => {
    const t = sessionStorage.getItem("sample");
    if (t) {
      sessionStorage.removeItem("sample");
      localStorage.setItem(k, t);
    }
  }, save);
  await p.reload();
  await hit(p, "resume");
  await step(p);
}
// A 2× pulse can begin and end between locator retries. Capture the
// visible element on its animation frame before the next effect fires.
const visibleFrame = (page, selector) => page.waitForFunction(selector => {
  const el = document.querySelector(selector);
  if (!el || getComputedStyle(el).visibility === "hidden") return;
  const rect = el.getBoundingClientRect();
  if (rect.width && rect.height) return el;
}, selector, { polling: "raf" });

const qty = (p) => p.locator("[data-wire]").count();

// Verify SVG endpoint positions in screen space.
async function wired(p, dragging = false) {
  await step(p);
  const g = await read(p);
  const kinds = g.queue.map(
    (v) => CARDS[g.deck.find((c) => c.uid === v.uid).id].kind,
  );
  const errors = await p.evaluate(
    ({ queue, kinds, dragging }) => {
      const errors = [],
        $ = (s) => document.querySelector(s),
        count = (s) => document.querySelectorAll(s).length;
      const bg = (n) => getComputedStyle(n).backgroundColor;
      const colors = {
        Command: "rgb(255, 189, 61)",
        Operator: "rgb(64, 226, 223)",
        Driver: "rgb(234, 165, 255)",
      };
      if (document.documentElement.scrollWidth > innerWidth)
        errors.push("horizontal overflow");
      for (const s of [
        "[data-wire]",
        "[data-input]",
        ".qslot.filled",
        ".hand .order-badge",
      ])
        if (count(s) !== queue.length) errors.push("count " + s);
      let last = -Infinity;
      queue.forEach(({ uid }, i) => {
        const wire = $('[data-wire="' + uid + '"]'),
          row = $('[data-queue-uid="' + uid + '"]'),
          input = $('[data-input="' + uid + '"]'),
          card = $('[data-hand-uid="' + uid + '"]'),
          order = ("0" + (i + 1)).slice(-2),
          kind = kinds[i];
        for (const block of [row, card])
          if (block.querySelector(".order-badge").textContent !== order)
            errors.push("order " + uid);
        if (row.dataset.index != i || card.dataset.order != i + 1)
          errors.push("index mismatch " + uid);
        const color = colors[kind],
          path = wire.querySelector(".sheath");
        if (
          getComputedStyle(path).stroke !== color ||
          bg(card.querySelector(".type-label")) !== color ||
          bg(row.querySelector(".order-badge")) !== color
        )
          errors.push("color " + uid);
        const matrix = path.getScreenCTM(),
          len = path.getTotalLength(),
          plugs = wire.querySelectorAll(".plug");
        if (plugs.length !== 2) errors.push("plugs " + uid);
        if (
          wire.querySelectorAll(".wire-signal").length !== 2 ||
          [...plugs].some((p) => p.querySelector("use").getBBox().width < 30)
        )
          errors.push("missing cable hardware " + uid);
        [row, input].forEach((el, end) => {
          const b = el.querySelector(".jack").getBoundingClientRect(),
            x = b.x + b.width / 2,
            y = b.y + b.height / 2;
          const socket = path
              .getPointAtLength(end ? len : 0)
              .matrixTransform(matrix),
            plug = new DOMPoint().matrixTransform(plugs[end].getScreenCTM());
          if (
            Math.hypot(socket.x - x, socket.y - y) > 0.6 ||
            Math.hypot(plug.x - x, plug.y - y) > 0.6
          )
            errors.push("unseated plug " + uid + " " + end);
        });
        const mid = path.getPointAtLength(len / 2).matrixTransform(matrix).y;
        if (!dragging && mid - last < 12) errors.push("overlapping leads");
        last = mid;
      });
      for (const c of document.querySelectorAll(".hand .pcard")) {
        const type = c.querySelector(".type-label");
        if (
          type.textContent !== c.dataset.kind ||
          !type.getBoundingClientRect().height
        )
          errors.push("missing type");
      }
      for (const k of Object.keys(colors))
        for (const el of document.querySelectorAll('[data-term="' + k + '"]'))
          if (bg(el) !== colors[k]) errors.push("wrong keyword " + k);
      return errors;
    },
    { queue: g.queue, kinds, dragging },
  );
  assert.deepEqual(errors, []);
}
async function point(p, selector) {
  const box = await p.locator(selector).boundingBox();
  return {
    x: Math.round(box.x + box.width * 0.45),
    y: Math.round(box.y + box.height * 0.5),
  };
}
const row = (i) => '.qslot[data-index="' + i + '"] .qgrip',
  badge = (i) => '.hand [data-order="' + (i + 1) + '"] .order-badge';
const queue = async (p) => (await read(p)).queue;
async function drag(
  p,
  start,
  end,
  { cancel = false, touch = false, fraction = 0.5 } = {},
) {
  const a = await point(p, start),
    z = end ? await point(p, end) : { x: 0, y: 0 };
  if (fraction !== 0.5 && end) {
    const box = await p.locator(end).boundingBox();
    z.y = Math.round(box.y + box.height * fraction);
  }
  if (touch) {
    const cdp = await p.context().newCDPSession(p);
    for (const [type, touchPoints] of [
      ["touchStart", [a]],
      ["touchMove", [z]],
      [cancel ? "touchCancel" : "touchEnd", []],
    ])
      await cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await cdp.detach();
  } else {
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(z.x, z.y, { steps: 6 });
    await wired(p, true);
    if (cancel) await p.keyboard.press("Escape");
    await p.mouse.up();
  }
  if (!(await p.locator(".awaiting-target").count())) await wired(p);
}
async function daemonSignals(p) {
  const g = board(["crack", "mask", "spore", "repeat", "plate"]);
  g.mask = 0;
  g.foes[0].born = 0;
  g.cycle = 2;
  g.foes[0].id = "sentry";
  await seed(p, g);
  await p.setViewportSize({ width: 1140, height: 770 });
  const foe = p.locator(".foe").first();
  const part = (key) => foe.locator('.daemon-emitter[data-part="' + key + '"]');
  assert.equal(await foe.locator(".intent").textContent(), "Report +2");
  assert.equal(
    await foe.locator(".intent").evaluate((el) => getComputedStyle(el).color),
    "rgb(250, 82, 172)",
  );
  assert.match(await part("trace").getAttribute("class"), /ready/);
  assert.doesNotMatch(await part("damage").getAttribute("class"), /ready/);
  if (process.env.DAEMON_PREVIEW)
    await p
      .locator(".opponents")
      .screenshot({ path: process.env.DAEMON_PREVIEW + "-intent.png" });
  async function checkEmission(outcome) {
    await hit(p, "execute");
    await hit(p, "commit");
    const firing = foe.locator('.daemon-emitter.firing[data-part="trace"]');
    await firing.waitFor({ state: "attached" });
    assert.equal(
      await foe.locator('.emission-wave[data-channel="trace"] path').count(),
      1,
    );
    await visibleFrame(p,'.fx-float[data-effect="' + outcome + '"]');
    assert.equal(
      await p.locator(".fx-wires path").first().getAttribute("data-effect"),
      "trace",
    );
    const delta = await firing.evaluate((el, xy) => {
      const pos = new DOMPoint(...xy).matrixTransform(
        el.ownerSVGElement.getScreenCTM(),
      );
      const pin = document.querySelector(".fx-wires circle");
      return Math.hypot(
        pos.x - Number(pin.getAttribute("cx")),
        pos.y - Number(pin.getAttribute("cy")),
      );
    }, EMITTERS.sentry.trace);
    assert.ok(delta < 1, "Signal starts on the painted lens");
    if (process.env.DAEMON_PREVIEW && outcome === "trace")
      await p
        .locator(".opponents")
        .screenshot({ path: process.env.DAEMON_PREVIEW + "-fire.png" });
    await p.locator("#app.running").waitFor({ state: "detached" });
  }
  await checkEmission("trace");
  assert.equal(await read(p).then((g) => g.trace), 3);
  assert.match(await part("damage").getAttribute("class"), /ready/);
  g.mask = 2;
  await p.setViewportSize({ width: 360, height: 800 });
  await seed(p, g);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth === innerWidth),
  );
  await checkEmission("mask");
  assert.equal(await read(p).then((g) => g.trace), 1);
  g.foes[0].skip = true;
  await seed(p, g);
  assert.equal(await foe.locator(".daemon-emitter.ready").count(), 0);
  assert.equal(await foe.locator(".intent").textContent(), "Jammed");
  await hit(p, "execute");
  await hit(p, "commit");
  await visibleFrame(p,'.fx-float[data-effect="jam"]');
  assert.equal(await foe.locator(".daemon-emitter.firing").count(), 0);
  await p.locator("#app.running").waitFor({ state: "detached" });
  g.foes[0].id = "medusa";
  g.cycle = 1;
  g.mask = 1;
  g.foes[0].skip = false;
  await seed(p, g);
  assert.equal(await foe.locator(".daemon-emitter.ready").count(), 2);
  await hit(p, "execute");
  await hit(p, "commit");
  await p.waitForFunction(() => document.querySelector('.fx-wires path[data-effect="damage"]'));
  assert.match(await part("damage").getAttribute("class"), /firing/);
  await p.waitForFunction(() => document.querySelector('.fx-wires path[data-effect="mask"]'));
  assert.match(await part("mask").getAttribute("class"), /firing/);
  await p.locator("#app.running").waitFor({ state: "detached" });
}

async function effectSignals(p) {
  const g = board(["crack", "splice", "graft", "retainer", "loopdeck"]);
  enqueue(g, 101, "gate");
  enqueue(g, 102, "self");
  await seed(p, g);
  const cssColor = (key) =>
    "rgb(" +
    EFFECTS[key].color
      .slice(1)
      .match(/../g)
      .map((s) => parseInt(s, 16))
      .join(", ") +
    ")";
  for (const [id, term, key] of [
    [101, "Hit", "damage"],
    [101, "Lock", "locks"],
    [102, "Buffer", "buffer"],
    [102, "Mask", "mask"],
    [103, "Strain", "recovery"],
    [103, "Trace", "trace"],
  ]) {
    const keyword = p
      .locator(
        '[data-hand-uid="' + id + '"] .card-copy [data-term="' + term + '"]',
      )
      .first();
    assert.equal(
      await keyword.evaluate((el) => getComputedStyle(el).color),
      cssColor(key),
    );
  }
  for (const width of [320, 1280]) {
    await p.setViewportSize({ width, height: 820 });
    assert.ok(
      await p.locator(".hand .pcard").evaluateAll((cards) =>
        cards.every((card) => {
          const title = card
            .querySelector(".window-title")
            .getBoundingClientRect();
          const icon = card
            .querySelector(".window-title .art-trace")
            .getBoundingClientRect();
          const name = card
            .querySelector(".window-title strong")
            .getBoundingClientRect();
          return (
            icon.right <= title.right &&
            title.right - icon.right < 12 &&
            icon.left >= name.right &&
            icon.top >= title.top &&
            icon.bottom <= title.bottom
          );
        }),
      ),
    );
  }
  async function observe() {
    await p.evaluate((drawings) => {
      window.pigments = [];
      const observer = new MutationObserver(() => {
        const uid =
          document.querySelector(".qslot.fx-source")?.dataset.queueUid;
        if (!uid) return;
        for (const tag of document.querySelectorAll(".fx-float[data-effect]")) {
          const key = tag.dataset.effect;
          const path = document.querySelector(
            '.fx-wires path[data-effect="' + key + '"]',
          );
          // Blocked damage arrives on the damage route. Buffer now
          // breaks at the defender instead of coming from the queue.
          if (!path && key === "buffer" && tag.closest(".foe")) {
            const response = document.querySelector('.signal-arrival[data-response="buffer"] .response-piece');
            if (response && document.querySelector('.signal-line[data-effect="damage"]') &&
                !window.pigments.some(r => r.uid === uid && r.key === key && r.absorbed)) {
              const style = getComputedStyle(tag);
              window.pigments.push({uid, key, absorbed:tag.textContent,
                paint:style.color, readable:style.color !== style.backgroundColor});
            }
          }
          if (!path) continue;
          const art = document.querySelector(
            '.hand .program-art:has(>[data-lit="' + key + '"])',
          );
          const use = art?.querySelector('[data-lit="' + key + '"]'),
            source = use && drawings[art.dataset.card].parts[key];
          const origin =
            source &&
            new DOMPoint(...source).matrixTransform(art.getScreenCTM());
          const pin = path.parentElement.querySelector(".signal-terminal");
          const inView =
            origin &&
            origin.x >= 0 &&
            origin.x <= innerWidth &&
            origin.y >= 0 &&
            origin.y <= innerHeight;
          const positioned =
            !inView ||
            Math.hypot(
              origin.x - Number(pin.getAttribute("cx")),
              origin.y - Number(pin.getAttribute("cy")),
            ) < 1;
          const painted =
            use?.getAttribute("href") ===
            "#card-ink-" + art?.dataset.card + "-" + key;
          const impact = Boolean(
            document.querySelector(
              '.signal-arrival[data-response="' + key + '"] .response-piece',
            ),
          );
          const pulse = document.querySelector('[data-wire="'+uid+'"] .prism-pulse animateMotion');
          const foilPath = pulse && pulse.getAttribute("path") === pulse.closest("[data-wire]").dataset.route;
          const glint = !!document.querySelector('.signal-arrival[data-response="'+key+'"] + .foil-arrival .prism-glint');
          const paint = getComputedStyle(tag).color;
          const word = art?.closest(".pcard").querySelector(".resolving-word");
          if (!window.pigments.some((r) => r.uid === uid && r.key === key))
            window.pigments.push({
              uid,
              key,
              card: art?.dataset.card,
              painted,
              positioned,
              impact,
              foilPath: !!foilPath,
              glint,
              paint,
              wire: getComputedStyle(path).stroke,
              readable:
                !word ||
                getComputedStyle(word).color !==
                  getComputedStyle(word).backgroundColor,
            });
        }
      });
      observer.observe(document.querySelector("#app"), {
        subtree: true,
        childList: true,
      });
    }, CARD_EMITTERS);
  }
  await observe();
  await hit(p, "execute");
  if (process.env.SIGNAL_PREVIEW) {
    await visibleFrame(p,'.fx-float[data-effect="mask"]');
    await p.waitForTimeout(70);
    await p.screenshot({ path: process.env.SIGNAL_PREVIEW });
  }
  await p
    .locator("#app.running")
    .waitFor({ state: "detached", timeout: 14000 });
  const first = await p.evaluate(() => window.pigments);
  const matched = (rows, uid, key, id) =>
    rows.some(
      (v) =>
        v.uid === String(uid) &&
        v.key === key &&
        v.card === id &&
        v.painted &&
        v.positioned &&
        v.impact &&
        v.paint === cssColor(key) &&
        v.wire === v.paint,
    );
  assert.ok(first.every((row) => row.readable));
  for (const effect of ["locks","mask","buffer"]) {
    assert.ok(first.some(row=>row.key===effect && row.foilPath && row.glint), "Missing foil on "+effect);
  }
  assert.equal(await p.locator(".prism-pulse,.foil-arrival").count(),0);
  assert.ok(matched(first, 101, "locks", "crack"));
  assert.ok(!first.some((v) => v.uid === "101" && v.key === "damage"));
  assert.ok(matched(first, 102, "mask", "splice"));
  assert.ok(matched(first, 102, "buffer", "splice"));
  assert.ok(
    first.findIndex((row) => row.uid === "102" && row.key === "mask") <
      first.findIndex((row) => row.uid === "102" && row.key === "buffer"),
  );
  const next = board(["caustic", "repeat", "jab", "brace", "mask"]);
  next.foes[0].hp = next.foes[0].max = 30;
  enqueue(next, 101, next.foes[0].uid);
  enqueue(next, 102, "self");
  await seed(p, next);
  await observe();
  await hit(p, "execute");
  await p
    .locator("#app.running")
    .waitFor({ state: "detached", timeout: 14000 });
  const replay = await p.evaluate(() => window.pigments);
  assert.ok(matched(replay, 101, "corruption", "caustic"));
  assert.ok(replay.some(row=>row.uid==="101" && !row.foilPath && !row.glint));
  assert.ok(replay.some(row=>row.uid==="102" && row.foilPath && row.glint));
  assert.ok(matched(replay, 102, "replay", "repeat"));
  assert.ok(matched(replay, 102, "corruption", "caustic"));
  assert.ok(!replay.some((row) => row.key === "damage"));
  const blocked = board(["crack", "graft", "retainer", "bloodkey", "splice"]);
  blocked.foes[0].buffer = 3;
  blocked.strain = 0;
  enqueue(blocked, 101, blocked.foes[0].uid);
  enqueue(blocked, 102, "self");
  await seed(p, blocked);
  await observe();
  await hit(p, "execute");
  await p
    .locator("#app.running")
    .waitFor({ state: "detached", timeout: 14000 });
  const spent = await p.evaluate(() => window.pigments);
  assert.ok(matched(spent, 101, "damage", "crack"));
  assert.ok(spent.some((r) => r.uid === "101" && r.key === "buffer" &&
    r.absorbed === "−1 Buffer" && r.readable && r.paint === cssColor("buffer")));
  assert.ok(!spent.some((r) => r.uid === "101" && r.key === "locks"));
  assert.ok(matched(spent, 102, "trace", "graft"));
  assert.ok(!spent.some((r) => r.uid === "102" && r.key === "recovery"));
}
const errors = [],
  b = await launch();
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 840 } });
  await p.addLocatorHandler(p.locator("dialog.decryption"),async dialog=>{
    while (await dialog.isVisible()) await dialog.locator("button.primary").click();
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(4000);
  const start = board();
  await seed(p, start);
  await wired(p);
  for (const uid of [102, 103, 105]) {
    await hit(p, "hand", uid);
    await wired(p);
  }
  assert.equal(await qty(p), 3);
  await hit(p, "over");
  await hit(p, "hand", 101);
  await hit(p, "target", "gate");
  await wired(p);
  assert.equal(await qty(p), 4);
  const initial = await read(p),
    list = initial.queue;
  await p.mouse.move(0, 0);
  await p.locator(row(0)).focus();
  assert.equal(await p.locator(".foe.link-lit").count(), 1);
  assert.equal(await p.locator(".hand .link-lit").count(), 2);
  assert.equal(await p.locator("[data-wire].link-lit").count(), 2);
  await p.locator(".gate").hover();
  assert.equal(await p.locator("[data-wire].link-lit").count(), 1);
  assert.equal(await p.locator(".foe.link-lit").count(), 0);
  assert.equal(await p.locator('[data-hand-uid="101"].link-lit').count(), 1);
  await p.mouse.move(0, 0);
  assert.equal(await p.locator(".link-lit").count(), 0);
  assert.deepEqual(await queue(p), list);
  for (const width of [320, 390, 560, 720, 748, 940, 1280, 1630]) {
    await p.setViewportSize({ width, height: 820 });
    await wired(p);
  }
  for (const kind of ["Command", "Operator", "Driver"]) {
    const term = p.locator('.type-label [data-term="' + kind + '"]').first();
    await term.hover();
    await p.locator('#rule-tip strong[data-kind="' + kind + '"]').waitFor();
  }
  await drag(p, row(0), row(3), { cancel: true });
  assert.deepEqual(await queue(p), list);
  await drag(p, row(0), null);
  assert.deepEqual(await queue(p), list);
  await drag(p, row(0), row(3));
  assert.deepEqual(await queue(p), [list[1], list[2], list[3], list[0]]);
  await drag(p, badge(3), badge(0));
  assert.deepEqual(await queue(p), list);
  await p.locator(row(3)).press("ArrowUp");
  await wired(p);
  assert.deepEqual(await queue(p), [list[0], list[1], list[3], list[2]]);
  await p.locator(row(2)).press("ArrowRight");
  await wired(p);
  assert.deepEqual(await queue(p), list);
  await p.reload();
  await hit(p, "resume");
  await wired(p);
  assert.deepEqual(await queue(p), list);
  await hit(p, "pop", 2);
  await wired(p);
  assert.deepEqual(await queue(p), [list[0], list[1], list[3]]);
  await hit(p, "over");
  await wired(p);
  assert.equal((await read(p)).over, false);
  await hit(p, "hand", 102);
  assert.equal(await qty(p), 2);
  // Four identical cards still have separate endpoints.
  const copies = board(["jab", "jab", "jab", "jab", "repeat"]);
  copies.over = true;
  for (const uid of copies.hand.slice(0, 4))
    enqueue(copies, uid, copies.foes[0].uid);
  await seed(p, copies);
  await wired(p);
  await drag(p, row(3), row(0));
  assert.equal((await queue(p))[0].uid, 104);
  const heavy = board(["ram", "lever"]);
  heavy.over = true;
  enqueue(heavy, 101, heavy.foes[0].uid);
  enqueue(heavy, 102, "gate");
  await seed(p, heavy);
  await wired(p);
  assert.equal(await qty(p), 2);
  assert.equal(await p.locator(".queue-label b").innerText(), "4/4");
  await drag(p, row(0), row(1));
  const gamble = board([
    "badsector",
    "lever",
    "repeat",
    "splice",
    "loadedcache",
  ]);
  gamble.trace = 8;
  gamble.nodeFlags.push("gateJam");
  enqueue(gamble, 101, gamble.foes[0].uid);
  enqueue(gamble, 102, "gate");
  await seed(p, gamble);
  assert.equal(await p.locator(".hpbar .possible").count(), 1);
  assert.equal(await p.locator(".hpbar .certain").count(), 1);
  assert.equal(
    await p.locator('.locksegments [data-preview="possible"]').count(),
    2,
  );
  assert.equal(
    await p.locator('.locksegments [data-preview="certain"]').count(),
    2,
  );
  assert.equal(await p.locator('.pips [data-preview="certain"]').count(), 1);
  assert.equal(await p.locator(".trace .preview-band.decrease").count(), 0);
  for (const [width, height] of [
    [320, 680],
    [390, 844],
    [930, 690],
    [1280, 720],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    await wired(p);
    const overlap = await p.evaluate(() => {
      function intersects(a, b) {
        const x = a.getBoundingClientRect(),
          y = b.getBoundingClientRect();
        return (
          x.left < y.right &&
          y.left < x.right &&
          x.top < y.bottom &&
          y.top < x.bottom
        );
      }
      return (
        intersects(
          document.querySelector(".gate"),
          document.querySelector(".enemy-metrics"),
        ) ||
        [...document.querySelectorAll(".hand .queued")].some((el) =>
          intersects(
            el.querySelector(".order-badge"),
            el.querySelector(".roll-badge"),
          ),
        ) ||
        [...document.querySelectorAll(".hand .card-foot")].some(
          (el) => el.scrollWidth > el.clientWidth + 1,
        )
      );
    });
    assert.ok(!overlap, "Visible forecast, slot numbers and costs at " + width);
  }
  // Observe every program transmitting in queue order, then verify forecast parity.
  await seed(p, initial);
  await hit(p, "pace");
  const expected = preview(initial);
  await p.evaluate(() => {
    window.seen = [];
    new MutationObserver(() => {
      const n = document.querySelector("[data-wire].transmitting");
      if (n && window.seen.at(-1) !== +n.dataset.wire)
        window.seen.push(+n.dataset.wire);
    }).observe(document.querySelector(".patch-cables"), {
      attributes: true,
      subtree: true,
    });
  });
  await hit(p, "execute");
  await p
    .locator("[data-wire].transmitting")
    .first()
    .waitFor({ state: "attached" });
  await p
    .locator("#app.running")
    .waitFor({ state: "detached", timeout: 12000 });
  assert.deepEqual(
    await p.evaluate(() => window.seen),
    list.map((c) => c.uid),
  );
  const actual = await read(p);
  for (const k of [
    "foes",
    "gate",
    "trace",
    "pings",
    "strain",
    "drivers",
    "cycle",
    "phase",
  ])
    assert.deepEqual(actual[k], expected[k]);
  assert.equal(await qty(p), 0);
  await seed(p, initial);
  await hit(p, "execute");
  await hit(p, "skipfx");
  await p.locator("#app.running").waitFor({ state: "detached" });
  assert.equal(await qty(p), 0);
  const t = await b.newPage({
    viewport: { width: 390, height: 900 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  t.setDefaultTimeout(3500);
  t.on("pageerror", (e) => errors.push(e.message));

  // Hand-to-strip drops, provisional targets, and mixed-width hit tests.
  const hand = (id) => '[data-hand-uid="' + id + '"] .card-art';
  const first = ".queuegrid>.qslot:first-child";
  const last = ".queuegrid>.qslot:last-child";
  async function palette(page, cls) {
    const stripColor = await page
      .locator(".runner-pane")
      .evaluate((e) => getComputedStyle(e, "::before").backgroundColor);
    assert.equal(stripColor, cls);
  }
  for (const [page, touch] of [
    [p, false],
    [t, true],
  ]) {
    await page.addInitScript(()=>{
      const k="drossfront.root.profile.1";
      const pr=JSON.parse(localStorage.getItem(k)) || {version:1,wins:{},goals:[],finished:[],skin:"stock",credits:0};
      pr.layers={underground:30};
      localStorage.setItem(k,JSON.stringify(pr));
    });
    await seed(page, board());
    await palette(page, "rgb(245, 164, 95)");
    const foilCard=page.locator(hand(101));
    assert.ok(await foilCard.evaluate(e=>e.classList.contains("foil")));
    assert.equal(await page.locator(hand(102)+".foil").count(),0);
    if (!touch) {
      const spot=async(x,y)=>{
        await foilCard.hover({position:{x,y}});
        await step(page);
        return foilCard.evaluate(e=>["--glint-x","--glint-y","--band"].map(prop=>parseFloat(e.style.getPropertyValue(prop))));
      };
      const a=await spot(20,25), b=await spot(110,75);
      assert.ok(a.every((v,i)=>v<b[i]));
      await page.locator(hand(102)).hover();
      await step(page);
      assert.equal(await page.locator(".foil-lit").count(),0);
      await page.emulateMedia({reducedMotion:"reduce"});
      await foilCard.hover();
      await step(page);
      assert.equal(await page.locator(".foil-lit").count(),0);
      await page.emulateMedia({reducedMotion:"no-preference"});
    }
    const move = (id, dest, cancel = false) =>
      drag(page, hand(id), dest, { touch, cancel });
    await move(102, first, true);
    assert.equal(await qty(page), 0);
    await move(102, null);
    assert.equal(await qty(page), 0);
    await move(103, first);
    assert.deepEqual(
      (await queue(page)).map((x) => x.uid),
      [103],
    );
    await move(102, first);
    assert.deepEqual(
      (await queue(page)).map((x) => x.uid),
      [102, 103],
    );
    // A multi-target card is only persisted after its target is selected.
    await move(101, row(1));
    assert.equal(await qty(page), 2);
    assert.equal(
      await page.locator(".awaiting-target .order-badge").innerText(),
      "02",
    );
    assert.ok(await page.locator("[data-a=execute]").isDisabled());
    await hit(page, "cancelTarget");
    await wired(page);
    assert.equal(await qty(page), 2);
    await move(101, row(1));
    await hit(page, "target", "gate");
    await wired(page);
    assert.deepEqual((await queue(page))[1], { uid: 101, target: "gate" });
    const before = await queue(page);
    await move(105, first);
    assert.deepEqual(await queue(page), before);
    await hit(page, "over");
    // Wait for the expanded queue to lay out before measuring the fourth slot.
    await wired(page);
    await move(105, last);
    assert.equal(await qty(page), 4);
    await seed(page, board(["jab", "ram", "repeat", "lever", "crack"]));
    await move(101, first);
    await move(102, last);
    assert.equal(await qty(page), 2);
    const sizes = await page.evaluate(() =>
      [101, 102].map((id) => {
        const row = document.querySelector('[data-queue-uid="' + id + '"]'),
          input = document.querySelector('[data-input="' + id + '"]');
        const wire = document.querySelector('[data-wire="' + id + '"]');
        return [
          row.offsetHeight,
          input.offsetHeight,
          parseFloat(
            getComputedStyle(wire.querySelector(".sheath")).strokeWidth,
          ),
          row.querySelector(".jack").offsetWidth,
          wire.querySelectorAll(".plug")[1].getBoundingClientRect().height,
        ];
      }),
    );
    const [n, h] = sizes;
    assert.ok(
      h[0] >= 2 * n[0] &&
        h[1] === h[0] &&
        h[2] > n[2] &&
        h[3] > n[3] &&
        h[4] > n[4],
    );
    await drag(page, row(1), row(0), { touch });
    assert.equal((await queue(page))[0].uid, 102);
    await hit(page, "over");
    // Lower portion of the tall first strip must insert before it, too.
    await drag(page, hand(103), row(0), { touch, fraction: 0.85 });
    assert.deepEqual(
      (await queue(page)).map((q) => q.uid),
      [103, 102, 101],
    );
    await page.reload();
    await hit(page, "resume");
    await wired(page);
    await hit(page, "pop", 1);
    assert.equal(await page.locator(".empty.qslot").count(), 2);
    // Upper portion and receiver-side drop. Drag on art, tap anywhere to queue as before.
    await move(104, ".inputs .in-row:last-child");
    assert.equal((await queue(page)).at(-1).uid, 104);
  }

  await seed(t, initial);
  await drag(t, row(3), row(0), { touch: true, cancel: true });
  assert.deepEqual(await queue(t), list);
  await drag(t, row(0), row(3), { touch: true });
  assert.deepEqual(await queue(t), [list[1], list[2], list[3], list[0]]);
  await drag(t, badge(3), row(0), { touch: true });
  assert.deepEqual(await queue(t), list);
  await t.locator(".card-copy [data-term=Command]").first().tap();
  await t.locator("#rule-tip strong[data-kind=Command]").waitFor();
  assert.match(await t.locator("#rule-tip small").innerText(), /artwork/);
  await hit(t, "execute");
  assert.equal(await qty(t), 0);
  assert.equal((await read(t)).strain, expected.strain);
  const chainBoard = board(["crack", "splice", "mask", "spore", "loopdeck"]);
  enqueue(chainBoard, 101, "gate");
  enqueue(chainBoard, 102, "self");
  await seed(t, chainBoard);
  await t.setViewportSize({ width: 320, height: 780 });
  await hit(t, "planview");
  assert.match(await t.locator(".plan-list").textContent(), /Linked to Crack/);
  assert.match(await t.locator(".plan-list").textContent(), /Buffer \+2 · Mask \+1/);
  await hit(t, "close");
  assert.equal(await t.locator(".hand .window-title > .art-trace").count(), 5);
  const passive = board(["crack", "splice", "mask", "ram", "jab"]);
  passive.deck.push({ uid: 210, id: "residue", up: false });
  passive.drivers = [{ uid: 210, id: "residue", up: false, time: 3 }];
  enqueue(passive, 101, passive.foes[0].uid);
  await seed(p, passive);
  await hit(p, "execute");
  const layer = await visibleFrame(p,'[data-resident="210"] .lit-detail[data-lit="corruption"]');
  assert.equal(await layer.evaluate(el=>el.getAttribute("href")), "#card-ink-residue-corruption");
  await hit(p, "skipfx");
  await p.locator("#app.running").waitFor({ state: "detached" });
  const corpo = board([
    "proxyrevolver",
    "pawnadvance",
    "knightfork",
    "castlerook",
    "chessblade",
  ]);
  corpo.runner = "corpo";
  corpo.revolverShots = 2;
  corpo.cash = 11;
  corpo.mask = 2;
  corpo.pings = 1;
  await seed(p, corpo);
  for (const width of [320, 390, 720, 940, 1280]) {
    await p.setViewportSize({ width, height: 820 });
    assert.equal(
      await p
        .locator(
          "header .brand, header .location, header .cycle, .opponents [data-res], footer [data-res]",
        )
        .count(),
      0,
    );
    for (const key of ["strain", "trace", "pings", "buffer", "mask", "cash"]) {
      const metric = p.locator('header [data-res="' + key + '"]');
      assert.equal(await metric.count(), 1);
      const rect = await metric.boundingBox();
      assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= width);
    }
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
  }
  assert.equal(
    await p.locator('[data-hand-uid="101"] .chamber').textContent(),
    "Shot 3/3",
  );
  const spindle = p.locator('[data-hand-uid="101"] .program-art');
  assert.equal(await spindle.getAttribute("data-chamber"), "3");
  assert.equal(
    await spindle
      .locator(".register-active")
      .evaluate((el) => getComputedStyle(el).clipPath),
    "none",
  );
  if (process.env.CORPO_PREVIEW) {
    await p.waitForLoadState("networkidle");
    await p.screenshot({ path: process.env.CORPO_PREVIEW });
  }
  const registers = [await spindle.screenshot()];
  for (const [cursor, clip] of [
    [0, "revolver-first"],
    [1, "revolver-second"],
  ]) {
    await seed(p, { ...corpo, revolverShots: cursor });
    assert.equal(
      await spindle.getAttribute("data-chamber"),
      String(cursor + 1),
    );
    assert.ok(
      (
        await spindle
          .locator(".register-active")
          .evaluate((el) => getComputedStyle(el).clipPath)
      ).includes(clip),
    );
    registers.push(await spindle.screenshot());
  }
  assert.equal(
    new Set(registers.map((png) => png.toString("base64"))).size,
    3,
    "three visually distinct chamber states",
  );
  const marked = structuredClone(corpo);
  marked.revolverShots = 0;
  marked.foes[0].fault = 2;
  assert.ok(enqueue(marked, 101, marked.foes[0].uid));
  await seed(p, marked);
  assert.equal(await spindle.getAttribute("data-chamber"), "3");
  await seed(p, corpo);
  await hit(p, "hand", 102);
  await hit(p, "execute");
  await visibleFrame(p,'header [data-res="mask"] .fx-float[data-effect="mask"]');
  assert.equal(
    await p.locator('header [data-res="mask"] .live-value').textContent(),
    String(corpo.mask + 1),
  );
  await hit(p, "skipfx");
  await p.locator("#app.running").waitFor({ state: "detached" });
  await hit(p, "hangar");
  await p.locator('[data-a="resume"]').waitFor();
  const library = createGame("corpo", 2);
  library.depth = 1;
  library.cash = 7;
  assert.ok(selectRoute(library, routeOptions(library)[0].id));
  await seed(p, library);
  await p.setViewportSize({ width: 320, height: 820 });
  const exchangeButton = p.locator('[data-a="exchange"]');
  assert.ok(await exchangeButton.isVisible());
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  await exchangeButton.click();
  assert.equal((await read(p)).cash, 4);
  assert.equal(await exchangeButton.count(), 0);
  await p.setViewportSize({ width: 1280, height: 820 });
  await effectSignals(p);
  await daemonSignals(p);
  assert.deepEqual(errors, []);
  console.log(
    "Passed socket and plug geometry, 0–4 cables, duplicate programs, two-slot programs, colors, foil pulse and impact, live drag, keyboard, touch, cancellation, resume, animation order, skip and reduced motion.",
  );
} finally {
  await b.close();
}
