import { EFFECTS } from "./effect-art.ts";
import type { Game, GearEffect } from "./engine.ts";
import { GEAR } from "./gear.ts";
import { GEAR_ART } from "./mesh-art.ts";
import { motionScale } from "./screen-flow.ts";
import { gearKey, type TriggerPlans } from "./trigger-forecast.ts";
import { planAttrs, planBadge } from "./trigger-ui.ts";

const labels = {
  locks: "lock",
  mask: "Mask",
  buffer: "Buffer",
  draw: "card",
  runtime: "Runtime",
  strain: "Strain cost",
  recovery: "Strain",
  cash: "₠",
  fault: "Fault",
};
const color = (p: GearEffect) =>
  p.effect === "draw" ? "var(--cream)" : EFFECTS[p.effect].color;
const value = ({ amount, effect }: GearEffect) =>
  (amount > 0 ? "+" : "−") +
  Math.abs(amount) +
  " " +
  labels[effect] +
  (effect === "locks" && Math.abs(amount) > 1 ? "s" : "");

function icon(id: string) {
  return `<img class="sprite" src="./art/${GEAR_ART}/${id}.webp" alt="" draggable="false">`;
}

export function gearNote(g: Game, id: string) {
  const last = g.gearEffects?.filter((p) => p.id === id);
  if (!last?.length) return "";
  const stage = {
    entry: "On entry",
    play: "Last queue",
    refresh: "Cycle start",
    clear: "On clear",
  };
  return last
    .map(
      (p, i) =>
        (last[i - 1]?.stage === p.stage ? "" : stage[p.stage] + " ") + value(p),
    )
    .join(" · ");
}

export function gearRack(g: Game, plans: TriggerPlans = {}) {
  if (!g.gear.length) return "";
  return `<section class="gear-rack" aria-label="Equipped hardware">${g.gear
    .map((id) => {
      const spent =
        ["filter", "ceramic", "reserve", "lockpick"].includes(id) ||
        (id === "coilpack" && g.nodeFlags.includes("overload")) ||
        (id === "lens" && g.nodeFlags.includes("lens")) ||
        (id === "archivekey" && g.cycle > 2);
      const plan = plans[gearKey(id)];
      return `<button class="gear-slot" type="button" data-hardware="${id}" data-a="rigview" data-v="${id}" aria-label="${GEAR[id].name}" data-last="${gearNote(g, id)}" data-spent="${spent}"${planAttrs(plan)}>${icon(id)}${planBadge(plan)}</button>`;
    })
    .join("")}</section>`;
}

export function gearSummary(pulses: GearEffect[]) {
  if (!pulses.length) return "";
  const ids = [...new Set(pulses.map((p) => p.id))];
  return ids
    .map((id) => {
      const effects = pulses.filter((p) => p.id === id);
      const name = GEAR[id].name;
      return `<span class="gear-bonus">${icon(id)}<span class="${ids.length > 1 ? "sr" : "gear-name"}">${name}</span>${effects.map((p) => `<b style="color:${color(p)}">${value(p)}</b>`).join("")}</span>`;
    })
    .join("");
}

// Attach each receipt to the current header only. A repaint or the next
// activation replaces it without leaving a timer that can clear a newer one.
export function lightHardware(app: HTMLElement, pulses: GearEffect[] = []) {
  const rack = app.querySelector<HTMLElement>(".gear-rack");
  if (!rack || !pulses.length) return;
  const header = rack.parentElement!;
  const speed = motionScale();
  header.querySelector(".gear-notice")?.remove();
  const ordered: GearEffect[] = [];
  for (const slot of Array.from(
    rack.querySelectorAll<HTMLElement>("[data-hardware]"),
  )) {
    const active = pulses.filter((p) => p.id === slot.dataset.hardware);
    slot.classList.toggle("triggered", !!active.length);
    if (!active.length) continue;
    ordered.push(...active);
    slot.style.setProperty("--trigger", color(active[0]));
    slot.style.setProperty("--secondary", color(active[active.length - 1]));
    // Two Driver installs can fire the same socket before its glow expires.
    if (speed)
      slot
        .querySelector("img")
        ?.animate?.(
          [
            { transform: "scale(.95)" },
            { transform: "scale(1.18)", offset: 0.34 },
            { transform: "scale(1)" },
          ],
          { duration: 480 * speed, easing: "ease-out" },
        );
  }
  const notice = document.createElement("div");
  notice.className = "gear-notice";
  notice.setAttribute("role", "status");
  notice.innerHTML = gearSummary(ordered);
  header.append(notice);
  const center = rack.offsetLeft + rack.offsetWidth / 2;
  notice.style.left =
    Math.max(
      0,
      Math.min(
        center - notice.offsetWidth / 2,
        header.clientWidth - notice.offsetWidth,
      ),
    ) + "px";
  window.setTimeout(
    () => {
      if (!notice.isConnected) return;
      notice.remove();
      rack
        .querySelectorAll(".triggered")
        .forEach((el) => el.classList.remove("triggered"));
    },
    speed === 0.5 ? 1100 : 1800,
  );
}
