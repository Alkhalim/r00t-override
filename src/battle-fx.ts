import { daemonPlan, fireEmitter } from "./daemon-intent.ts";
import { pulsePatch } from "./patch-bay.ts";
import { EFFECTS, lightArt, programArt, type Effect } from "./effect-art.ts";
import { FOES } from "./content.ts";
import { card, execute, runnerLimits } from "./engine.ts";
import type { Game, CombatBeat } from "./engine.ts";
import { cue } from "./audio.ts";

import { snapshot, names, foeStats, resources } from "./queue-forecast.ts";
import type { BoardState } from "./queue-forecast.ts";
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
  origin: { x: number; y: number },
  dest: Element,
  effect?: Effect,
) {
  const b = dest.getBoundingClientRect();
  const { x, y } = origin;
  const dx = b.left + b.width / 2,
    dy = b.top + b.height / 2;
  const ns = "http://www.w3.org/2000/svg";
  const path = document.createElementNS(ns, "path");
  const mid = Math.round((y + dy) / 2);
  const route = `M${x} ${y} V${mid} H${dx} V${dy}`;
  path.setAttribute("d", route);
  const pigment = effect ? EFFECTS[effect].color : "#b5b6c0";
  path.style.stroke = pigment;
  if (effect) path.dataset.effect = effect;
  layer.append(path);
  const pin = document.createElementNS(ns, "circle");
  pin.setAttribute("cx", String(x));
  pin.setAttribute("cy", String(y));
  pin.setAttribute("r", "3.5");
  pin.setAttribute("fill", pigment);
  pin.setAttribute("stroke", "#111528");
  layer.append(pin);
  const packet = document.createElementNS(ns, "rect");
  packet.setAttribute("width", "10");
  packet.setAttribute("height", "10");
  packet.setAttribute("x", "-5");
  packet.setAttribute("y", "-5");
  packet.setAttribute("fill", pigment);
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
function callout(el: Element, label: string, effect?: Effect) {
  let stack = el.querySelector<HTMLElement>(":scope > .fx-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "fx-stack";
    stack.setAttribute("aria-hidden", "true");
    el.append(stack);
  }
  const tag = document.createElement("span");
  tag.className = "fx-float";
  if (effect) {
    tag.dataset.effect = effect;
    tag.style.setProperty("--pigment", EFFECTS[effect].color);
  }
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
      const current = e.kind === "card" ? card(g, e.uid!) : undefined;
      const runtime = e.kind === "runtime";
      if (state.drivers.length && !hud.children.length)
        hud.innerHTML = state.drivers.map(resident).join("");
      const source = runtime
        ? hud
        : e.kind === "card"
          ? get('[data-queue-uid="' + e.uid + '"]')
          : e.uid !== undefined
            ? foeEl(e.uid)
            : e.kind === "sweep"
              ? resEl("trace")
              : get(".overload");
      const sourceName =
        e.kind === "enemy"
          ? FOES[before.foes.find((f) => f.uid === e.uid)!.id].name
          : "";
      const actor = e.move && before.foes.find((f) => f.uid === e.uid);
      const intent =
        e.move && actor
          ? daemonPlan(actor, e.move, before, e.label === "Suppressed")
          : undefined;
      caption.textContent = sourceName
        ? sourceName + " · " + (intent?.label ?? e.label)
        : e.label;
      if (source && intent) {
        fireEmitter(source, intent);
        if (intent.effect) {
          source.style.setProperty(
            "--signal-ink",
            EFFECTS[intent.effect].color,
          );
          caption.style.color = EFFECTS[intent.effect].color;
        }
      }
      const handArt = (uid: number | undefined) =>
        uid === undefined
          ? null
          : app.querySelector<SVGSVGElement>(
              '[data-hand-uid="' + uid + '"] .program-art',
            );
      const art = handArt(current?.uid),
        previousArt = handArt(e.replayOf);
      // The resolver stays next to the board even when the hand is below the fold.
      if (current)
        caption.insertAdjacentHTML(
          "afterbegin",
          programArt(current.id, current.up),
        );
      const mini = caption.querySelector<SVGSVGElement>(".program-art");
      source?.classList.add("fx-source");
      if (e.kind === "card") pulsePatch(app, e.uid!, true, pace === 1);
      await wait(e.kind === "card" ? 380 : 110);
      if (skip) break;
      const affected = new Set<Element>();
      type Signal = { el: Element; label: string; apply?: () => void };
      const groups = new Map<Effect | undefined, Signal[]>();
      const signal = (
        el: Element | null,
        label: string,
        effect?: Effect,
        apply?: () => void,
      ) => {
        if (!el) return;
        affected.add(el);
        const batch = groups.get(effect) ?? [];
        batch.push({ el, label, apply });
        groups.set(effect, batch);
      };
      if (e.replayOf !== undefined)
        signal(
          get('[data-queue-uid="' + e.replayOf + '"]'),
          "Replay",
          "replay",
        );
      if (state.gate !== before.gate) {
        const n = state.gate - before.gate;
        signal(
          gate,
          signed(n) + " lock" + (Math.abs(n) === 1 ? "" : "s"),
          "locks",
          () => {
            const gateNum = gate.querySelector(".live-gate");
            if (gateNum) gateNum.textContent = String(state.gate);
            gate
              .querySelectorAll(".locksegments i")
              .forEach((el, i) => el.classList.toggle("on", i < state.gate));
          },
        );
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
          k === "pings" || k === "tags"
            ? "trace"
            : k === "strain" && n < 0
              ? "recovery"
              : k,
          () => {
            const value = resEl(k)?.querySelector(".live-value");
            if (value) value.textContent = String(state[k]);
            const bar = el.querySelector("progress");
            if (bar) bar.value = state[k];
            if (k === "pings")
              el.querySelectorAll(".pips i").forEach((v, i) =>
                v.classList.toggle("lit", i < state.pings),
              );
          },
        );
      }
      for (const f of state.foes) {
        const old = before.foes.find((x) => x.uid === f.uid),
          el = foeEl(f.uid);
        if (!old) {
          signal(source, "Replicated", "replay");
          continue;
        }
        if (!el) continue;
        for (const k of foeStats) {
          const n = f[k] - old[k];
          if (!n) continue;
          if (k === "hp") {
            const tick =
              e.kind === "corruption" ? -n : e.corruptionDamage?.[f.uid] ?? 0;
            const changeHP = (delta: number, effect: Effect) => {
              signal(
                el,
                signed(delta) + (!f.hp ? " · Offline" : " Integrity"),
                effect,
                () => {
                  const hp = el.querySelector(".live-hp")!;
                  const value = Number(hp.textContent) + delta;
                  hp.textContent = String(value);
                  const bar = el.querySelector<HTMLElement>(".hpbar i")!;
                  bar.style.width = (100 * value) / f.max + "%";
                  if (value === 0) el.classList.add("fx-offline");
                },
              );
            };
            if (tick > 0) changeHP(-tick, "corruption");
            if (n + tick) changeHP(n + tick, n > 0 ? "recovery" : "damage");
          } else {
            const effects = {
              buffer: "buffer",
              rot: "corruption",
              fault: "fault",
              plate: "buffer",
              amp: "damage",
              mute: "trace",
            } as const;
            signal(
              el,
              signed(k === "mute" ? -n : n) + " " + names[k],
              effects[k],
              () => {
                const chip = el.querySelector<HTMLElement>(
                  '[data-foe-stat="' + k + '"]',
                );
                if (chip) {
                  chip.hidden = !f[k];
                  chip.querySelector("b")!.textContent = String(f[k]);
                }
              },
            );
          }
        }
        if (
          current &&
          f.hp === old.hp &&
          (f.buffer < old.buffer || f.plate < old.plate) &&
          (art?.dataset.effects?.split(" ").includes("damage") ||
            previousArt?.dataset.effects?.split(" ").includes("damage"))
        ) {
          signal(el, "Hit blocked", "damage");
        }
        if (f.skip && !old.skip) signal(el, "Jammed", "jam");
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
          "runtime",
          () => {
            const time = el?.querySelector("span");
            if (time) time.textContent = b ? b.time + " Runtime" : "Spent";
          },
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
          e.label === "Suppressed" ? "jam" : undefined,
        );
      } else if (!affected.size && source) {
        let localLabel = intent?.label ?? e.label;
        if (e.move && e.label !== "Suppressed") {
          if (e.move.kind === "countdown") localLabel = "Charging";
          else if (e.move.kind === "trace" || e.move.kind === "survey")
            localLabel = "Report dampened";
          else if (e.move.kind === "repair") localLabel = "Gate full";
          else if (e.move.kind === "mend") localLabel = "At full Integrity";
        }
        signal(
          source,
          localLabel,
          intent?.effect ?? (e.label === "Suppressed" ? "jam" : undefined),
        );
      }
      const jack = current
        ? get('[data-input="' + current.uid + '"] .jack')
        : source;
      for (const [effect, signals] of groups) {
        if (skip) break;
        layer.replaceChildren();
        const emission =
          source && intent ? fireEmitter(source, intent, effect) : undefined;
        const sourceColor = emission?.effect ?? effect;
        const pigment = sourceColor ? EFFECTS[sourceColor].color : "#b5b6c0";
        caption.style.color = pigment;
        source?.style.setProperty("--signal-ink", pigment);
        // Only the active instance is lit. Other copies of the same art share SVG defs.
        app.querySelectorAll(".lit-detail").forEach((el) => el.remove());
        app
          .querySelectorAll(".resolving-word")
          .forEach((el) => el.classList.remove("resolving-word"));
        const lit = new Map<SVGSVGElement, DOMPoint>();
        if (effect) {
          const activeArt = art?.dataset.effects?.split(" ").includes(effect)
            ? art
            : previousArt;
          const images = [activeArt, mini];
          if (runtime && effect === "recovery")
            images.push(hud.querySelector('.program-art[data-card="respire"]'));
          for (const image of images) {
            if (!image) continue;
            const point = lightArt(image, effect);
            if (point) {
              lit.set(image, point);
              image
                .closest(".pcard")
                ?.querySelectorAll('.card-copy [data-effect="' + effect + '"]')
                .forEach((el) => el.classList.add("resolving-word"));
            }
          }
        }
        const rect = jack?.getBoundingClientRect();
        const point =
          emission?.point ??
          [...lit.values()].find(
            (p) =>
              p.x >= 0 && p.x <= innerWidth && p.y >= 0 && p.y <= innerHeight,
          ) ??
          (rect
            ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
            : undefined);
        for (const { el } of signals) {
          if (point && (lit.size || (jack !== el && !source?.contains(el))))
            connect(layer, point, el, sourceColor);
        }
        await wait(245);
        if (skip) break;
        layer.querySelectorAll("rect").forEach((packet) => packet.remove());
        for (const { el, label, apply } of signals) {
          (el as HTMLElement).style.setProperty(
            "--impact-color",
            effect ? EFFECTS[effect].color : "#b5b6c0",
          );
          el.classList.add("fx-target");
          callout(el, label, effect);
          apply?.();
        }
        if (groups.size > 1) await wait(110);
      }
      if (skip) break;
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
      // Keep time for reading meaningful hits. Routine expiry and already
      // suppressed actions need less dwell once their values are visible.
      const quiet = runtime || e.label === "Suppressed";
      const consequential =
        state.pings > before.pings ||
        state.strain > before.strain ||
        state.foes.some(
          (f) =>
            f.hp === 0 &&
            (before.foes.find((v) => v.uid === f.uid)?.hp ?? 0) > 0,
        );
      await wait(quiet && !consequential ? 185 : consequential ? 620 : 465);
      if (intent && source) {
        source.querySelector(".firing")?.classList.remove("firing");
        source.querySelector(".emission-wave")?.remove();
        source.querySelector(".daemon-display")?.classList.add("acted");
      }
      source?.classList.remove("fx-source");
      source?.style.removeProperty("--signal-ink");
      caption.style.removeProperty("color");
      if (e.kind === "card") {
        source?.classList.add("ran");
        pulsePatch(app, e.uid!, false, pace === 1);
      }
      for (const el of affected) {
        el.classList.remove("fx-target");
        (el as HTMLElement).style.removeProperty("--impact-color");
      }
      app.querySelectorAll(".lit-detail").forEach((el) => el.remove());
      app
        .querySelectorAll(".resolving-word")
        .forEach((el) => el.classList.remove("resolving-word"));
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
