import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { createGame, enqueue, selectRoute, preview } from "../src/engine.ts";
import { CARDS } from "../src/content.ts";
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
async function drag(p, start, end, { cancel = false, touch = false } = {}) {
  const a = await point(p, start),
    z = end ? await point(p, end) : { x: 0, y: 0 };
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
  await wired(p);
}
const errors = [],
  b = await launch();
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 840 } });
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
  await seed(t, initial);
  await drag(t, row(3), row(0), { touch: true, cancel: true });
  assert.deepEqual(await queue(t), list);
  await drag(t, row(0), row(3), { touch: true });
  assert.deepEqual(await queue(t), [list[1], list[2], list[3], list[0]]);
  await drag(t, badge(3), row(0), { touch: true });
  assert.deepEqual(await queue(t), list);
  await t.locator(".card-copy [data-term=Command]").first().tap();
  await t.locator("#rule-tip strong[data-kind=Command]").waitFor();
  await hit(t, "execute");
  assert.equal(await qty(t), 0);
  assert.equal((await read(t)).strain, expected.strain);
  assert.deepEqual(errors, []);
  console.log(
    "Passed socket and plug geometry, 0–4 cables, duplicate programs, two-slot programs, colors, live drag, keyboard, touch, cancellation, resume, animation order, skip and reduced motion.",
  );
} finally {
  await b.close();
}
