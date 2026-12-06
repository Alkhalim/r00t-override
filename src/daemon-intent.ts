import { intentText, type Foe, type Move } from "./engine.ts";
import type { BoardState } from "./queue-forecast.ts";
import { EFFECTS, type Effect } from "./effect-art.ts";
import { EMITTERS } from "./daemon-emitters.ts";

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
      return `<image href="./art/daemons/emitters/${id}-${part}.webp" width="100" height="100" class="daemon-emitter${ready ? " ready" : ""}" data-part="${part}" style="--emission:${EFFECTS[paint(part as Part)].color}"/>`;
    })
    .join("");
  return `<svg class="daemon-display" data-daemon="${id}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><image class="daemon-shell" href="./art/daemons/${id}.webp" width="100" height="100"/>${layers}</svg>`;
}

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
  let wave = svg.querySelector<SVGCircleElement>(".emission-wave");
  if (!wave) {
    wave = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    wave.setAttribute("class", "emission-wave");
    wave.setAttribute("r", "6");
    svg.append(wave);
  }
  wave.setAttribute("cx", String(x));
  wave.setAttribute("cy", String(y));
  const pigment = channel.effect ?? paint(part);
  wave.setAttribute("stroke", EFFECTS[pigment].color);
  const matrix = svg.getScreenCTM();
  if (matrix)
    return {
      point: new DOMPoint(x, y).matrixTransform(matrix),
      effect: pigment,
    };
}
