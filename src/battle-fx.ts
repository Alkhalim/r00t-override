import { pulsePatch } from "./patch-bay.ts";
import { FOES } from "./content.ts";
import { execute, runnerLimits } from "./engine.ts";
import type { Game, CombatBeat } from "./engine.ts";
import { cue } from "./audio.ts";

const resources = [
  "strain",
  "trace",
  "pings",
  "cash",
  "buffer",
  "mask",
  "tags",
] as const;
const foeStats = [
  "hp",
  "buffer",
  "rot",
  "fault",
  "plate",
  "amp",
  "mute",
] as const;
const names = {
  hp: "Integrity",
  buffer: "Buffer",
  rot: "Corruption",
  fault: "Fault",
  plate: "Plating",
  amp: "Amplify",
  mute: "Report strength",
  strain: "Strain",
  trace: "Trace",
  pings: "Ping",
  cash: "₠",
  mask: "Mask",
  tags: "Tag",
};
const snapshot = (g: Game) => ({
  gate: g.gate,
  strain: g.strain,
  trace: g.trace,
  pings: g.pings,
  cash: g.cash,
  buffer: g.buffer,
  mask: g.mask,
  tags: g.tags,
  foes: g.foes.map((f) => ({ ...f })),
  drivers: g.drivers.map((d) => ({ ...d })),
});
type BoardState = ReturnType<typeof snapshot>;
type Frame = { e: CombatBeat; state: BoardState; target?: string | number };
let pace = 0;
try {
  pace = Math.max(
    0,
    Math.min(2, Number(localStorage.getItem("r00t.pace")) || 0),
  );
} catch {}
export const paceLabel = () => ["1×", "2×", "Instant"][pace];
export function changePace() {
  pace = (pace + 1) % 3;
  try {
    localStorage.setItem("r00t.pace", String(pace));
  } catch {}
}
let skip = false;
export function skipAnimation() {
  skip = true;
}
function wait(ms: number) {
  return new Promise<void>((resolve) => {
    const end = performance.now() + ms / (pace === 1 ? 2 : 1);
    function check() {
      if (skip || document.hidden || performance.now() >= end) resolve();
      else setTimeout(check, 40);
    }
    check();
  });
}
function connect(
  layer: Element,
  source: Element,
  dest: Element,
  enemy: boolean,
) {
  if (source === dest) return;
  const a = source.getBoundingClientRect(),
    b = dest.getBoundingClientRect();
  const x = a.left + a.width / 2,
    y = a.top + a.height / 2,
    dx = b.left + b.width / 2,
    dy = b.top + b.height / 2;
  const ns = "http://www.w3.org/2000/svg";
  const path = document.createElementNS(ns, "path");
  const mid = Math.round((y + dy) / 2);
  const route = `M${x} ${y} V${mid} H${dx} V${dy}`;
  path.setAttribute("d", route);
  path.setAttribute("class", enemy ? "hostile-wire" : "friendly-wire");
  layer.append(path);
  const packet = document.createElementNS(ns, "rect");
  packet.setAttribute("width", "10");
  packet.setAttribute("height", "10");
  packet.setAttribute("x", "-5");
  packet.setAttribute("y", "-5");
  packet.setAttribute("fill", enemy ? "#ff8061" : "#ffce43");
  packet.setAttribute("stroke", "#111528");
  packet.setAttribute("stroke-width", "2");
  const motion = document.createElementNS(ns, "animateMotion");
  motion.setAttribute("path", route);
  motion.setAttribute("dur", pace === 1 ? "0.12s" : "0.24s");
  motion.setAttribute("begin", "indefinite");
  motion.setAttribute("fill", "freeze");
  packet.append(motion);
  layer.append(packet);
  motion.beginElement();
}
function callout(el: Element, label: string, tone: string) {
  let stack = el.querySelector<HTMLElement>(":scope > .fx-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "fx-stack";
    stack.setAttribute("aria-hidden", "true");
    el.append(stack);
  }
  const tag = document.createElement("span");
  tag.className = "fx-float " + tone;
  tag.textContent = label;
  stack.append(tag);
}
const signed = (n: number) => (n > 0 ? "+" : "−") + Math.abs(n);
export async function playBattle(
  app: HTMLElement,
  g: Game,
  resident: (d: Game["drivers"][number]) => string,
) {
  const resolved = structuredClone(g),
    frames: Frame[] = [];
  let before = snapshot(g);
  execute(resolved, (state, e) => {
    frames.push({
      e,
      state: snapshot(state),
      target: g.queue.find((q) => q.uid === e.uid)?.target,
    });
  });
  skip = false;
  cue("execute");
  if (window.scrollY > 50) app.scrollIntoView({ block: "start" });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const get = (s: string) => app.querySelector<HTMLElement>(s);
  const foeEl = (uid: number) => get('[data-foe="' + uid + '"]');
  const resEl = (id: string) => get('[data-res="' + id + '"]');
  const gate = get(".gate")!,
    hud = get(".rig-readout")!,
    caption = get(".fx-caption")!;
  const layer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  layer.setAttribute("class", "fx-wires");
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  try {
    for (const frame of frames) {
      if (skip || pace === 2 || reduced || document.hidden) break;
      const { e, state, target } = frame;
      const hostile = e.kind === "enemy" || e.kind === "sweep";
      const runtime = e.kind === "runtime";
      if (state.drivers.length && !hud.children.length)
        hud.innerHTML = state.drivers.map(resident).join("");
      const source = runtime
        ? hud
        : e.kind === "card"
          ? get('[data-queue-uid="' + e.uid + '"]')
          : e.uid !== undefined
            ? foeEl(e.uid)
            : get(".overload");
      const sourceName =
        e.kind === "enemy"
          ? FOES[before.foes.find((f) => f.uid === e.uid)!.id].name
          : "";
      caption.textContent = sourceName ? sourceName + " · " + e.label : e.label;
      source?.classList.add("fx-source");
      if (e.kind === "card") pulsePatch(app, e.uid!, true, pace === 1);
      await wait(e.kind === "card" ? 380 : 110);
      if (skip) break;
      const affected = new Set<Element>();
      const updates: (() => void)[] = [];
      const signal = (el: Element | null, label: string, tone = "gain") => {
        if (el) {
          affected.add(el);
          updates.push(() => callout(el, label, tone));
        }
      };
      if (state.gate !== before.gate) {
        const n = state.gate - before.gate;
        signal(
          gate,
          signed(n) + " lock" + (Math.abs(n) === 1 ? "" : "s"),
          n < 0 ? "gain" : "harm",
        );
        updates.push(() => {
          const gateNum = gate.querySelector(".live-gate");
          if (gateNum) gateNum.textContent = String(state.gate);
          gate
            .querySelectorAll(".locksegments i")
            .forEach((el, i) => el.classList.toggle("on", i < state.gate));
        });
      }
      for (const k of resources) {
        const n =
          state[k] -
          before[k] +
          (k === "trace"
            ? (state.pings - before.pings) * runnerLimits(g.runner).trace
            : 0);
        if (!n) continue;
        const el = resEl(k) || get(".ward-row")!;
        signal(
          el,
          signed(n) + " " + names[k],
          (["strain", "trace", "pings", "tags"].includes(k) ? n > 0 : n < 0)
            ? "harm"
            : "gain",
        );
        updates.push(() => {
          const value = resEl(k)?.querySelector(".live-value");
          if (value) value.textContent = String(state[k]);
          const bar = el.querySelector("progress");
          if (bar) bar.value = state[k];
          if (k === "pings")
            el.querySelectorAll(".pips i").forEach((v, i) =>
              v.classList.toggle("lit", i < state.pings),
            );
        });
      }
      for (const f of state.foes) {
        const old = before.foes.find((x) => x.uid === f.uid),
          el = foeEl(f.uid);
        if (!old) {
          signal(source, "Replicated");
          continue;
        }
        if (!el) continue;
        for (const k of foeStats) {
          const n = f[k] - old[k];
          if (!n) continue;
          signal(
            el,
            k === "hp" && !f.hp
              ? "Offline · " + signed(n)
              : signed(k === "mute" ? -n : n) + " " + names[k],
            k === "hp" && n < 0 ? "impact" : "status",
          );
        }
        updates.push(() => {
          const hp = el.querySelector(".live-hp");
          if (hp) hp.textContent = String(f.hp);
          const bar = el.querySelector<HTMLElement>(".hpbar i");
          if (bar) bar.style.width = (100 * f.hp) / f.max + "%";
          if (f.hp === 0) el.classList.add("fx-offline");
        });
        if (f.skip && !old.skip) signal(el, "Jammed", "status");
      }
      for (const uid of new Set(
        [...before.drivers, ...state.drivers].map((d) => d.uid),
      )) {
        const a = before.drivers.find((d) => d.uid === uid),
          b = state.drivers.find((d) => d.uid === uid);
        if (a?.time === b?.time) continue;
        let el = get('[data-resident="' + uid + '"]');
        if (!el && b) {
          hud.insertAdjacentHTML("beforeend", resident(b));
          el = get('[data-resident="' + uid + '"]');
        }
        signal(
          el || hud,
          b ? (a ? signed(b.time - a.time) : b.time) + " Runtime" : "Spent",
          "status",
        );
      }
      if (!affected.size && target !== undefined) {
        signal(
          typeof target === "number"
            ? foeEl(target)
            : target === "gate"
              ? gate
              : source,
          e.label === "Suppressed" ? "Suppressed" : "No change",
          "status",
        );
      } else if (!affected.size && source) signal(source, e.label, "status");
      const origin =
        e.kind === "card" ? get('[data-input="' + e.uid + '"] .jack') : source;
      for (const el of affected) {
        if (origin && !source?.contains(el))
          connect(layer, origin, el, hostile);
      }
      await wait(250);
      if (skip) break;
      for (const el of affected) el.classList.add("fx-target");
      for (const update of updates) update();
      layer.replaceChildren();
      const tookHit = state.foes.some(
        (f) => f.hp < (before.foes.find((x) => x.uid === f.uid)?.hp ?? f.hp),
      );
      if (state.pings > before.pings) cue("ping");
      else if (state.strain > before.strain) cue("strain");
      else if (
        state.trace + state.pings * runnerLimits(g.runner).trace >
        before.trace + before.pings * runnerLimits(g.runner).trace
      )
        cue("report");
      else if (
        state.drivers.some((d) => !before.drivers.some((p) => p.uid === d.uid))
      )
        cue("install");
      else if (tookHit) cue("impact");
      else if (state.gate !== before.gate) cue("gate");
      else if (state.buffer !== before.buffer || state.mask !== before.mask)
        cue("shield");
      await wait(620);
      source?.classList.remove("fx-source");
      if (e.kind === "card") {
        source?.classList.add("ran");
        pulsePatch(app, e.uid!, false, pace === 1);
      }
      for (const el of affected) el.classList.remove("fx-target");
      app.querySelectorAll(".fx-stack").forEach((el) => el.remove());
      layer.replaceChildren();
      hud.innerHTML = state.drivers.map(resident).join("");
      before = state;
    }
  } finally {
    layer.remove();
  }
  if (resolved.phase === "clear" || resolved.phase === "won") cue("clear");
  else if (resolved.phase === "lost") cue("loss");
  return resolved;
}
