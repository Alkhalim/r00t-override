import { CARDS, driverUnits } from "./content.ts";
import { EFFECTS, lightArt, programArt } from "./effect-art.ts";
import type { Driver, DriverPulse, Game } from "./engine.ts";
import { motionScale } from "./screen-flow.ts";
import type { TriggerPlan } from "./trigger-forecast.ts";
import { planAttrs, planBadge, planValue } from "./trigger-ui.ts";

const names: Partial<Record<DriverPulse["effect"], string>> = {
  damage: "damage",
  buffer: "Buffer",
  corruption: "Corruption",
  mask: "Mask",
  recovery: "Strain",
  strain: "Strain cost",
  locks: "lock",
  trace: "Trace",
};
const when = { entry: "On entry", play: "Last queue", refresh: "Cycle start" };
const hint: Record<string, string> = {
  plate: "Cycle start",
  quietoffice: "Cycle start",
  respire: "Cycle end",
  backbeat: "First linked Operator",
  loopdeck: "First linked Operator",
  loadedcache: "First low roll",
  castlerook: "First lock",
  residue: "First hit",
  rangefinder: "First hit per card",
  limiter: "Full-cost Overload",
  deadair: "Masked reports",
};

// A replay, burst or group hit can fire one copy several times in a beat.
// Sum like effects, keeping the cycle-start refill separate from installation.
function totals(pulses: DriverPulse[]) {
  const groups = new Map<string, DriverPulse>();
  for (const p of pulses) {
    const key = p.plating ? "plating" : p.effect;
    const prev = groups.get(key);
    if (prev) prev.amount += p.amount;
    else groups.set(key, { ...p });
  }
  return [...groups.values()];
}

function value(p: DriverPulse) {
  if (p.reroll) {
    const { from, to } = p.reroll;
    return `${from} → ${to}`;
  }
  const label = p.plating ? "Plating" : names[p.effect];
  return (p.amount > 0 ? "+" : "−") + Math.abs(p.amount) + " " + label;
}
function ink(pulses: DriverPulse[]) {
  return totals(pulses)
    .map((p) => `<b style="color:${EFFECTS[p.effect].color}">${value(p)}</b>`)
    .join(" ");
}
function latest(pulses: DriverPulse[]) {
  return pulses.filter((p) => p.stage === pulses.at(-1)?.stage);
}
export function driverNote(pulses: DriverPulse[]) {
  return [...new Set(pulses.map((p) => p.stage))]
    .map(
      (stage) =>
        when[stage] +
        " " +
        totals(pulses.filter((p) => p.stage === stage))
          .map(value)
          .join(" · "),
    )
    .join(" / ");
}
export function driverList(g: Game) {
  const list = [...g.drivers];
  // Leave the final contribution readable for one queue, even on Instant.
  for (const { uid, id, up } of g.driverEffects ?? []) {
    if (g.spent.includes(uid) && !list.some((d) => d.uid === uid))
      list.push({ uid, id, up, time: 0 });
  }
  return list;
}

function timer(time: number, id: string) {
  return time ? `<b>${time}</b> ${driverUnits(id, time)}` : "Spent";
}
export function setRuntime(slot: HTMLElement, time: number) {
  slot.dataset.time = String(time);
  const counter = slot.querySelector(".driver-time")!;
  counter.innerHTML = timer(time, slot.dataset.driver!);
  const speed = motionScale();
  if (speed)
    counter.animate?.(
      [{ backgroundColor: "#77eee854" }, { backgroundColor: "transparent" }],
      { duration: 370 * speed },
    );
}
export function resident(
  d: Driver,
  effects: DriverPulse[] = [],
  plan?: TriggerPlan,
  installing = false,
) {
  const pulses = effects.filter((p) => p.uid === d.uid);
  const name = CARDS[d.id].name + (d.up ? "&nbsp;+" : "");
  return `<button type="button" class="resident" data-kind="Driver" ${installing ? 'data-install-plan data-a="planview"' : `data-a="driverview" data-v="${d.uid}" data-resident="${d.uid}"`} data-driver="${d.id}" data-time="${d.time}" data-last="${driverNote(pulses)}"${planAttrs(plan)}>
    ${programArt(d.id, d.up)}
    <span class="driver-copy"><strong>${name}</strong><span class="driver-value">${plan ? planValue(plan) : ink(latest(pulses)) || hint[d.id]}</span></span>
    <span class="driver-time">${installing ? "Queued" : timer(d.time, d.id)}</span>${planBadge(plan)}</button>`;
}

export function driverSummary(g: Game) {
  const pulses = g.driverEffects ?? [];
  if (!pulses.length) return "";
  return `<div class="driver-summary"><strong>Drivers</strong>${driverList(g)
    .map((d) => {
      const hits = pulses.filter((p) => p.uid === d.uid);
      if (!hits.length) return "";
      return `<span>${programArt(d.id, d.up)}${CARDS[d.id].name}${d.up ? " +" : ""} ${ink(hits)}</span>`;
    })
    .join("")}</div>`;
}

export function lightDrivers(root: HTMLElement, pulses: DriverPulse[] = []) {
  for (const uid of new Set(pulses.map((p) => p.uid))) {
    const slot = root.querySelector<HTMLElement>(`[data-resident="${uid}"]`);
    if (!slot) continue;
    const hits = latest(pulses.filter((p) => p.uid === uid));
    const first = hits[0];
    slot.style.setProperty("--fired", EFFECTS[first.effect].color);
    slot.classList.add("driver-fired");
    const label = slot.querySelector<HTMLElement>(".driver-value")!;
    label.innerHTML = ink(hits);
    const art = slot.querySelector<SVGSVGElement>(".program-art")!;
    const key =
      first.amount < 0 && first.effect === "buffer" ? "damage" : first.effect;
    lightArt(art, key);
    const speed = motionScale();
    if (speed)
      art.animate?.(
        [
          { transform: "scale(.94)" },
          { transform: "scale(1.15)", offset: 0.32 },
          { transform: "none" },
        ],
        { duration: 450 * speed, easing: "ease-out" },
      );
    // Ignore an older timeout when the same Driver retriggers.
    const tag = label.firstElementChild;
    window.setTimeout(
      () => {
        if (!slot.isConnected || label.firstElementChild !== tag) return;
        slot.classList.remove("driver-fired");
        art.querySelectorAll(".lit-detail").forEach((el) => el.remove());
      },
      speed === 0.5 ? 1050 : 1800,
    );
  }
}
