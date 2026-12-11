import { transmit, impact } from "./signal-fx.ts";
import { daemonPlan, fireEmitter, integrityBand } from "./daemon-intent.ts";
import { pulsePatch } from "./patch-bay.ts";
import {
  EFFECTS,
  effectsOf,
  lightArt,
  programArt,
  type Effect,
} from "./effect-art.ts";
import { CARDS, CARD_ROLLS, FOES } from "./content.ts";
import {
  card,
  execute,
  runnerLimits,
  rollText,
  rollChargeText,
} from "./engine.ts";
import type { Game, CombatBeat } from "./engine.ts";
import { cue, type Sound } from "./audio.ts";
import { pace, motionScale, outcome } from "./screen-flow.ts";
import { runnerPortrait } from "./runner-portrait.ts";
import { lightHardware } from "./gear-ui.ts";
import { lightDrivers, resident, setRuntime } from "./driver-ui.ts";

import { snapshot, names, foeStats, resources } from "./queue-forecast.ts";
import type { BoardState } from "./queue-forecast.ts";
type Frame = { e: CombatBeat; state: BoardState; target?: string | number };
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
  const number = label.match(/^[+−]?\d+/);
  if (number) {
    const amount = document.createElement("b");
    amount.textContent = number[0];
    tag.append(amount, document.createTextNode(label.slice(number[0].length)));
  } else tag.textContent = label;
  stack.append(tag);
}
// Parts in these drawings are catalogued in spatial order. Animate their causes first.
const actionOrder: Partial<Record<string, Effect[]>> = {
  audit: ["locks", "damage", "mask"],
  bloodkey: ["strain", "locks"],
  escrow: ["mask", "locks"],
  shutter: ["locks", "buffer"],
  smoke: ["damage", "mask"],
  discharge: ["damage", "runtime"],
};
function orderedEffects(id: string, up: boolean) {
  return actionOrder[id] ?? effectsOf(id, up);
}

const signed = (n: number) => (n > 0 ? "+" : "−") + Math.abs(n);
export async function playBattle(app: HTMLElement, g: Game) {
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
  const animate = motionScale() > 0;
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
    if (animate) hud.innerHTML = g.drivers.map((d) => resident(d)).join("");
    for (const frame of frames) {
      if (skip || !animate || document.hidden) break;
      const { e, state, target } = frame;
      const current = e.kind === "card" ? card(g, e.uid!) : undefined;
      const runtime = e.kind === "runtime";
      const source =
        e.kind === "renew"
          ? get('[data-resident="' + e.uid + '"]')
          : runtime
            ? hud
            : e.kind === "card"
              ? get('[data-queue-uid="' + e.uid + '"]')
              : e.uid !== undefined
                ? foeEl(e.uid)
                : e.kind === "watchdog"
                  ? get(".watch-live")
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
      const chamber =
        before.revolverShots !== state.revolverShots
          ? ((state.revolverShots - 1) % 3) + 1
          : undefined;
      if (chamber)
        for (const sprite of [art, previousArt]) {
          if (sprite?.dataset.card === "proxyrevolver")
            sprite.dataset.chamber = String(chamber);
        }
      // The resolver stays next to the board even when the hand is below the fold.
      if (current)
        caption.insertAdjacentHTML(
          "afterbegin",
          programArt(
            current.id,
            current.up,
            current.id === "proxyrevolver" ? chamber : undefined,
          ),
        );
      let mini = caption.querySelector<SVGSVGElement>(".program-art");
      source?.classList.add("fx-source");
      if (e.kind === "card") pulsePatch(app, e.uid!, true, pace === 1);
      await wait(e.kind === "card" ? 380 : 110);
      for (const roll of e.rolls ?? []) {
        if (skip) break;
        const label = rollText(roll);
        const receipt = document.createElement("strong");
        receipt.className = "roll-reveal";
        const range = CARD_ROLLS[roll.id]!;
        const ink = EFFECTS[range.effect].color;
        receipt.style.setProperty("--roll-ink", ink);
        if (e.replayOf === undefined && mini)
          caption.replaceChildren(mini, receipt);
        else {
          caption.querySelector(".roll-reveal")?.remove();
          caption.append(receipt);
        }
        const hand = app.querySelector<HTMLElement>(
          '[data-hand-uid="' + (e.replayOf ?? e.uid) + '"] .roll-badge',
        );
        if (roll.reroll) {
          cue("reroll");
          receipt.textContent =
            "Low " + roll.reroll.from + " · Loaded Cache rerolls";
          receipt.style.setProperty("--roll-ink", EFFECTS.replay.color);
          const cache = hud.querySelector<SVGSVGElement>(
            '[data-resident="' + roll.reroll.driverUid + '"] .program-art',
          );
          if (cache) lightArt(cache, "replay");
          if (hand) hand.textContent = "Low " + roll.reroll.from;
          await wait(520);
          if (skip) break;
          lightDrivers(
            hud,
            e.driverPulses?.filter((p) => p.reroll),
          );
          receipt.style.setProperty("--roll-ink", ink);
        }
        receipt.replaceChildren(
          document.createTextNode(CARDS[roll.id].name + " rolled "),
        );
        receipt.setAttribute("aria-label", label);
        const value = document.createElement("b");
        value.className = "roll-value";
        value.textContent =
          (roll.reroll ? roll.reroll.from + " → " : "") +
          roll.value +
          " " +
          range.unit;
        receipt.append(value);
        if (roll.reroll) receipt.append(" (Loaded Cache)");
        if (roll.lowBonus) {
          const bonus = document.createElement("span");
          bonus.className = "roll-bonus";
          bonus.textContent = "+" + roll.lowBonus + " Buffer";
          receipt.append(" · ", bonus);
        }
        if (roll.bankedCharge || roll.splash) {
          const charge = document.createElement("span");
          charge.className = "roll-charge";
          charge.textContent = rollChargeText(roll);
          receipt.append(charge);
          const indicator = get(".fork-charge");
          if (indicator) indicator.hidden = !roll.bankedCharge;
        }
        if (hand) {
          hand.textContent = "Rolled " + roll.value;
          hand.classList.add("revealed");
          hand.style.setProperty("--roll-ink", ink);
        }
        await wait(670);
      }
      if (skip) break;
      lightHardware(app, e.gearPulses);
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
            const unit = gate.querySelector(".gate-count .term");
            if (unit) unit.textContent = state.gate === 1 ? "lock" : "locks";
            gate
              .querySelectorAll(".locksegments i")
              .forEach((el, i) => el.classList.toggle("on", i < state.gate));
          },
        );
      }
      for (const k of resources) {
        const n =
          e.kind === "renew"
            ? k === e.driverPulses?.[0]?.effect
              ? e.renewed ?? 0
              : 0
            : state[k] -
              before[k] +
              (k === "trace"
                ? (state.pings - before.pings) * runnerLimits(g.runner).trace
                : 0);
        if (!n) continue;
        const el = resEl(k)!;
        if (k === "tags" && state.tags > 0) el.hidden = false;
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
            if (k === "strain") {
              const portrait = runnerPortrait(g.runner, state.strain);
              app
                .querySelectorAll<HTMLImageElement>("img[data-portrait]")
                .forEach((img) => {
                  if (img.dataset.portrait === portrait.state) return;
                  img.dataset.portrait = portrait.state;
                  img.src = portrait.src;
                  img.alt = portrait.alt;
                });
            }
            if (k === "pings") {
              el
                .querySelector(".pips")
                ?.setAttribute("aria-label", state.pings + " of 3 pings");
              el.querySelectorAll(".pips i").forEach((v, i) =>
                v.classList.toggle("lit", i < state.pings),
              );
            }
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
                  el.dataset.integrity = integrityBand(value, f.max);
                  if (delta < 0) {
                    const trail = document.createElement("span");
                    trail.className = "lost-integrity";
                    trail.style.left = bar.style.width;
                    trail.style.width = (-100 * delta) / f.max + "%";
                    trail.style.setProperty(
                      "--impact-color",
                      EFFECTS[effect].color,
                    );
                    bar
                      .parentElement!.querySelector(".lost-integrity")
                      ?.remove();
                    bar.after(trail);
                    trail.addEventListener(
                      "animationend",
                      () => trail.remove(),
                      { once: true },
                    );
                  }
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
            if (el) setRuntime(el, b?.time ?? 0);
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
      const copied = e.replayOf === undefined ? undefined : card(g, e.replayOf);
      const ordered = current
        ? [
            ...(CARDS[current.id].kind === "Driver"
              ? ["runtime" as const]
              : []),
            ...(copied
              ? ["replay" as const, ...orderedEffects(copied.id, copied.up)]
              : []),
            ...orderedEffects(current.id, current.up),
          ]
        : [];
      // Play the main cue when its packet lands. The low-roll shield has its
      // own confirmation, so a damage-plus-shield command can be heard in order.
      let mainSound: [Effect, Sound] | undefined;
      if (state.pings > before.pings) mainSound = ["trace", "ping"];
      else if (state.strain > before.strain) mainSound = ["strain", "strain"];
      else if (state.trace > before.trace) mainSound = ["trace", "report"];
      else if (
        state.drivers.some((d) => !before.drivers.some((p) => p.uid === d.uid))
      )
        mainSound = ["runtime", "install"];
      else if (
        state.foes.some(
          (f) => f.hp < (before.foes.find((x) => x.uid === f.uid)?.hp ?? f.hp),
        )
      )
        mainSound = [groups.has("damage") ? "damage" : "corruption", "impact"];
      else if (state.gate !== before.gate) mainSound = ["locks", "gate"];
      else if (state.buffer !== before.buffer) mainSound = ["buffer", "shield"];
      else if (state.mask !== before.mask) mainSound = ["mask", "shield"];
      const pendingDrivers = new Set(
        e.driverPulses?.filter((p) => !p.reroll).map((p) => p.uid),
      );
      for (const effect of new Set([...ordered, ...groups.keys()])) {
        const signals = groups.get(effect);
        if (!signals) continue;
        if (skip) break;
        layer.querySelectorAll(".signal-route").forEach((el) => el.remove());
        const emission =
          source && intent ? fireEmitter(source, intent, effect) : undefined;
        const driverOrigin =
          e.driverPulses?.some((p) => p.effect === effect) &&
          e.kind === "enemy";
        const sourceColor = driverOrigin ? effect : emission?.effect ?? effect;
        const pigment = sourceColor ? EFFECTS[sourceColor].color : "#b5b6c0";
        caption.style.color = pigment;
        source?.style.setProperty("--signal-ink", pigment);
        // Only the active instance is lit. Other copies of the same art share SVG defs.
        app.querySelectorAll(".lit-detail").forEach((el) => el.remove());
        app
          .querySelectorAll(".resolving-word")
          .forEach((el) => el.classList.remove("resolving-word"));
        const lit = new Map<SVGSVGElement, DOMPoint>();
        const origins = new Map<{ x: number; y: number }, number>();
        const drivers =
          e.driverPulses?.filter((p) => p.effect === effect) ?? [];
        if (effect) {
          const firing = drivers.filter((p) => pendingDrivers.delete(p.uid));
          if (firing?.length)
            lightDrivers(
              hud,
              e.driverPulses?.filter((p) =>
                firing.some((d) => d.uid === p.uid),
              ),
            );
          const activeArt = art?.dataset.effects?.split(" ").includes(effect)
            ? art
            : previousArt;
          const residentArts = [...new Set(drivers.map((p) => p.uid))].map(
            (uid) =>
              hud.querySelector<SVGSVGElement>(
                '[data-resident="' + uid + '"] .program-art',
              ),
          );
          const painted = activeArt?.dataset.effects
            ?.split(" ")
            .includes(effect)
            ? activeArt
            : residentArts.find((a) => a);
          if (painted && mini?.dataset.card !== painted.dataset.card) {
            mini?.remove();
            caption.insertAdjacentHTML(
              "afterbegin",
              programArt(
                painted.dataset.card!,
                painted.dataset.patched === "true",
                painted.dataset.card === "proxyrevolver" ? chamber : undefined,
              ),
            );
            mini = caption.querySelector<SVGSVGElement>(".program-art");
          }
          const images = [activeArt, ...residentArts, mini];
          for (const image of images) {
            if (!image) continue;
            const uid =
              image.closest<HTMLElement>("[data-resident]")?.dataset.resident;
            const shieldHit =
              effect === "buffer" &&
              drivers.some((p) => p.uid === Number(uid) && p.amount < 0);
            const point = lightArt(image, shieldHit ? "damage" : effect);
            if (point) {
              lit.set(image, point);
              if (uid) origins.set(point, Number(uid));
              image
                .closest(".pcard")
                ?.querySelectorAll('.card-copy [data-effect="' + effect + '"]')
                .forEach((el) => el.classList.add("resolving-word"));
            }
          }
        }
        const rect = jack?.getBoundingClientRect();
        // A card can supply the same resource as a module. Keep both origins,
        // and avoid sending a second hit for Fault consumed inside the first hit.
        const hardware = (e.gearPulses ?? [])
          .filter((p) => p.effect === effect && effect !== "fault")
          .flatMap((p) => {
            const slot = get(
              `[data-hardware="${p.id}"]`,
            )?.getBoundingClientRect();
            return slot
              ? [
                  {
                    x: slot.left + slot.width / 2,
                    y: slot.top + slot.height / 2,
                  },
                ]
              : [];
          });
        const point =
          (e.driverPulses?.some((p) => p.effect === effect) &&
          e.kind === "enemy"
            ? [...lit.values()][0]
            : undefined) ??
          emission?.point ??
          [...lit.values()].find(
            (p) =>
              p.x >= 0 && p.x <= innerWidth && p.y >= 0 && p.y <= innerHeight,
          ) ??
          (rect
            ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
            : undefined);
        for (const { el } of signals) {
          // A single Operator can grant Buffer and remove a Daemon's Buffer.
          // Only route each Driver to the target that received its effect.
          const foe = el.getAttribute("data-foe");
          const sentHere = (uid: number) =>
            drivers.some(
              (p) =>
                p.uid === uid &&
                (foe === null ? p.foe === undefined : p.foe === Number(foe)),
            );
          const direct = point && origins.get(point);
          if (
            point &&
            (direct === undefined
              ? !(
                  effect === "buffer" &&
                  foe &&
                  drivers.some((p) => p.foe === Number(foe))
                )
              : sentHere(direct)) &&
            (lit.size ||
              (!hardware.length && jack !== el && !source?.contains(el)))
          )
            transmit(layer, point, el, sourceColor, pace === 1);
          for (const origin of hardware)
            transmit(layer, origin, el, effect, pace === 1);
          for (const [origin, uid] of origins)
            if (origin !== point && current?.uid !== uid && sentHere(uid))
              transmit(layer, origin, el, effect, pace === 1);
        }
        await wait(245);
        if (skip) break;
        if (effect === "buffer" && e.rolls?.some((r) => r.lowBonus))
          cue("lowbonus");
        else if (mainSound && effect === mainSound[0]) cue(mainSound[1]);
        layer
          .querySelectorAll(".signal-packet,.signal-comet")
          .forEach((packet) => packet.remove());
        for (const { el, label, apply } of signals) {
          (el as HTMLElement).style.setProperty(
            "--impact-color",
            effect ? EFFECTS[effect].color : "#b5b6c0",
          );
          el.classList.add("fx-target");
          // A routine countdown already has its own live counter. Floating
          // labels here would cover the Driver's simultaneous contribution.
          if (!(runtime && effect === "runtime")) {
            if (effect) impact(layer, el, effect, label, pace === 1);
            callout(el, label, effect);
          }
          apply?.();
        }
        if (groups.size > 1) await wait(110);
      }
      if (skip) break;
      // Some actions spend the entire bonus in the same beat.
      if (pendingDrivers.size)
        lightDrivers(
          hud,
          e.driverPulses?.filter((p) => pendingDrivers.has(p.uid)),
        );
      // Keep time for reading meaningful hits. Routine expiry and already
      // suppressed actions need less dwell once their values are visible.
      const quiet = runtime || e.kind === "renew" || e.label === "Suppressed";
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
      before = state;
    }
  } finally {
    layer.remove();
  }
  return {
    game: resolved,
    rolls: frames.flatMap(({ e }) => e.rolls ?? []),
    instant: skip || !animate,
  };
}

export async function holdOutcome(app: HTMLElement, g: Game) {
  const lost = g.phase === "lost";
  cue(lost ? "loss" : "clear");
  const board = app.querySelector<HTMLElement>(".opponents");
  if (!board || skip || !motionScale()) return;
  const signal = outcome(g);
  board.dataset.verdict = signal.kind;
  app.style.setProperty("--verdict-color", signal.color);
  if (!lost) {
    lightHardware(
      app,
      g.gearEffects?.filter((p) => p.stage === "clear"),
    );
    const count = board.querySelector(".gate-count");
    const rule = board.querySelector(".gate-rule");
    if (count) count.textContent = signal.kind === "gate" ? "Open" : "Released";
    if (rule) rule.textContent = "Access granted";
  }
  const stamp = document.createElement("div");
  stamp.className = "board-verdict";
  const title = document.createElement("strong");
  title.textContent = signal.label;
  const detail = document.createElement("span");
  detail.textContent = lost
    ? "Connection lost"
    : g.phase === "won"
      ? "Root access granted"
      : "Layer clear";
  stamp.append(detail, title);
  board.append(stamp);
  await wait(g.phase === "clear" ? 1450 : 1950);
}
