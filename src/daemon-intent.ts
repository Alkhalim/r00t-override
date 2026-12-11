import { intentText, type Foe, type Move } from "./engine.ts";
import type { BoardState } from "./queue-forecast.ts";
import { EFFECTS, type Effect } from "./effect-art.ts";
import { DAEMON_ART, EMITTERS } from "./daemon-emitters.ts";

type Part =
  | "trace"
  | "damage"
  | "amp"
  | "locks"
  | "mask"
  | "recovery"
  | "buffer"
  | "runtime"
  | "replay";
export type DaemonPlan = {
  alternatives?: DaemonPlan[];
  label: string;
  channels: { part: Part; text: string; effect?: Effect }[];
  effect?: Effect;
};
const paint = (part: Part): Effect => (part === "amp" ? "damage" : part);
export const inactivePlan = (label: string, effect?: Effect): DaemonPlan => ({
  label,
  channels: [],
  effect,
});

export function daemonPlan(
  f: Foe,
  m: Move,
  state: Pick<BoardState, "foes" | "drivers" | "buffer" | "mask">,
  suppressed = f.skip,
): DaemonPlan {
  if (suppressed) return inactivePlan("Jammed", "jam");
  const channels: DaemonPlan["channels"] = [];
  const add = (part: Part, text = intentText(m)) =>
    channels.push({ part, text });
  switch (m.kind) {
    case "trace":
    case "tag":
    case "survey":
    case "countdown":
      add("trace");
      if (m.relayLocks)
        channels.push({
          part: "trace",
          effect: "locks",
          text:
            (m.relayLocks > 0 ? "Relock " : "Open ") + Math.abs(m.relayLocks),
        });
      break;
    case "hit":
    case "mirror":
      add("damage");
      break;
    case "amp":
      add("amp");
      break;
    case "repair":
      add("locks");
      break;
    case "protect":
      add("buffer");
      break;
    case "spawn":
      if (state.foes.filter((a) => a.hp > 0).length >= 3)
        return inactivePlan("No replication slot");
      add("replay");
      break;
    case "drain":
      if (state.drivers.length) add("runtime", "Drain 1 Runtime");
      else add("damage", "Feedback " + (m.times ?? 2));
      break;
    case "mend":
      if (state.foes.some((a) => a.uid !== f.uid && a.hp > 0)) add("recovery");
      else add("buffer", "Buffer +" + m.n);
      break;
    case "ground": {
      const covered = Math.min(state.mask, m.n);
      if (covered) add("mask", "Drain " + covered + " Mask");
      if (covered < m.n) add("damage", "Feedback " + (m.n - covered));
      break;
    }
    case "leech": {
      add("damage");
      const heal = Math.min(f.max - f.hp, Math.max(0, m.n - state.buffer));
      if (heal) add("recovery", "Mend " + heal);
      break;
    }
  }
  return {
    label: channels.map((c) => c.text).join(" · ") || intentText(m),
    channels,
    effect: channels[0] && paint(channels[0].part),
  };
}

export function intentMarkup(plan: DaemonPlan): string {
  if (plan.alternatives) return plan.alternatives.map(intentMarkup).join(" / ");
  if (!plan.channels.length) return plan.label;
  return plan.channels
    .map(
      (c) =>
        `<span data-intent-effect="${c.effect ?? paint(c.part)}" style="color:${EFFECTS[c.effect ?? paint(c.part)].color}">${c.text}</span>`,
    )
    .join(" · ");
}

export function integrityBand(hp: number, max: number) {
  return hp <= max / 4 ? "critical" : hp <= max / 2 ? "frayed" : "intact";
}

export function daemonFigure(id: string, plan: DaemonPlan) {
  const regions = EMITTERS[id];
  const layers = Object.keys(regions)
    .map((part) => {
      const ready = plan.channels.some((c) => c.part === part);
      return `<image href="./art/${DAEMON_ART}/emitters/${id}-${part}.webp" width="100" height="100" class="daemon-emitter${ready ? " ready" : ""}" data-part="${part}" style="--emission:${EFFECTS[paint(part as Part)].color}"/>`;
    })
    .join("");
  const ink = plan.effect ? EFFECTS[plan.effect].color : "#8cbacf";
  return `<svg class="daemon-display" data-daemon="${id}" viewBox="0 0 100 100" aria-hidden="true" focusable="false" style="--scan:${ink}">
    <g class="daemon-scan" fill="none" stroke="currentColor">
      <circle cx="50" cy="50" r="42" stroke-width=".45" stroke-dasharray="55 11" transform="rotate(8 50 50)"/>
      <circle cx="50" cy="50" r="39" stroke-width="1.4" stroke-dasharray=".45 3.38"/>
      <path d="M50 4v6m0 80v6M4 50h6m80 0h6M17 17l5 5m56 56 5 5m0-66-5 5M22 78l-5 5" stroke-width=".8"/>
      <path d="M36 10a42 42 0 0 1 28 0M36 90a42 42 0 0 0 28 0" stroke-width="1.5"/>
    </g>
    <image class="daemon-shell" href="./art/${DAEMON_ART}/${id}.webp" width="100" height="100"/>${layers}</svg>`;
}

// A short emission shows what left the program, even if the rig absorbs it.
const waveforms: Record<Part, string> = {
  trace:
    "M-4-5a6.4 6.4 0 0 0 0 10m8 0a6.4 6.4 0 0 0 0-10M-6-8a10 10 0 0 0 0 16m12 0a10 10 0 0 0 0-16",
  damage: "M-10 0h6l2-6 4 12 2-6h6M-7-3l-4-3m18 9 4 3",
  amp: "M-7 1 0-4 7 1M-7 6 0 1 7 6",
  locks: "M-6-1H6V7H-6ZM-4-1V-4a4 4 0 0 1 8 0v3M0 1v3",
  mask: "M-9-3Q0-7 9-3L7 4 3 5 0 2-3 5-7 4ZM-5 0h2m6 0h2",
  recovery: "M-2-7H2V-2H7V2H2V7H-2V2H-7V-2H-2Z",
  buffer: "M0-8 7-5V2L0 8-7 2V-5ZM-3-2 0-4 3-2",
  runtime: "M-6-7H6L-5 7H5L-6-7ZM-2 5H2",
  replay: "M-7-4A8 8 0 0 1 7-4L8-8M7 4A8 8 0 0 1-7 4L-8 8",
};

// Light the actual painted component. The outcome color can differ when a
// report spends Mask, or a feedback strike is absorbed by Buffer.
export function fireEmitter(
  foe: HTMLElement,
  plan: DaemonPlan,
  outcome?: Effect,
) {
  const channel =
    plan.channels.find((c) => (c.effect ?? paint(c.part)) === outcome) ??
    (outcome === "strain" || outcome === "buffer"
      ? plan.channels.find((c) => c.part === "damage")
      : undefined) ??
    plan.channels[0];
  const svg = foe.querySelector<SVGSVGElement>(".daemon-display");
  if (!channel || !svg) return;
  const { part } = channel;
  svg
    .querySelectorAll(".firing")
    .forEach((el) => el.classList.remove("firing"));
  svg.querySelector('[data-part="' + part + '"]')?.classList.add("firing");
  const [x, y] = EMITTERS[svg.dataset.daemon!][part];
  const pigment = channel.effect ?? paint(part);
  const old = svg.querySelector<SVGGElement>(".emission-wave");
  if (old?.dataset.channel !== pigment) {
    old?.remove();
    const wave = document.createElementNS("http://www.w3.org/2000/svg", "g");
    wave.dataset.channel = pigment;
    wave.setAttribute("class", "emission-wave");
    wave.setAttribute("transform", `translate(${x} ${y})`);
    wave.setAttribute("stroke", EFFECTS[pigment].color);
    wave.innerHTML = `<path d="${waveforms[channel.effect === "locks" ? "locks" : part]}"/>`;
    svg.append(wave);
  }
  const matrix = svg.getScreenCTM();
  if (matrix)
    return {
      point: new DOMPoint(x, y).matrixTransform(matrix),
      effect: pigment,
    };
}
