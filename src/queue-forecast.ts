import { daemonPlan, type DaemonPlan } from "./daemon-intent.ts";
import { CARDS, FOES } from "./content.ts";
import { card, execute, runnerLimits } from "./engine.ts";
import type { Game } from "./engine.ts";

export const resources = [
  "strain",
  "trace",
  "pings",
  "cash",
  "buffer",
  "mask",
  "tags",
] as const;
export const foeStats = [
  "hp",
  "buffer",
  "rot",
  "fault",
  "plate",
  "amp",
  "mute",
] as const;
export const names = {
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
export const snapshot = (g: Game) => ({
  gate: g.gate,
  revolverShots: g.revolverShots ?? 0,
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
export type BoardState = ReturnType<typeof snapshot>;

export type CardOutcome = {
  uid: number;
  predecessor?: number;
  reached: boolean;
  shot?: number;
  note: string;
  changes: string[];
};
const signed = (n: number) => (n > 0 ? "+" + n : String(n));

function changes(before: BoardState, after: BoardState, traceLimit: number) {
  const list: string[] = [];
  const locks = before.gate - after.gate;
  if (locks)
    list.push(locks + " " + (locks === 1 ? "lock opened" : "locks opened"));
  for (const key of resources) {
    const n =
      after[key] -
      before[key] +
      (key === "trace" ? (after.pings - before.pings) * traceLimit : 0);
    if (n) list.push(names[key] + " " + signed(n));
  }
  for (const f of after.foes) {
    const was = before.foes.find((v) => v.uid === f.uid);
    if (!was) continue;
    const label = FOES[f.id].name;
    for (const k of foeStats) {
      const diff = f[k] - was[k];
      if (diff)
        list.push(
          label + " " + names[k] + " " + signed(k === "mute" ? -diff : diff),
        );
    }
    if (f.hp === 0 && was.hp > 0) list.push(label + " offline");
    if (f.skip && !was.skip) list.push(label + " jammed");
  }
  for (const d of after.drivers) {
    const old = before.drivers.find((v) => v.uid === d.uid);
    if (!old)
      list.push(CARDS[d.id].name + " installed · " + d.time + " Runtime");
    else if (d.time !== old.time)
      list.push(CARDS[d.id].name + " Runtime " + signed(d.time - old.time));
  }
  for (const d of before.drivers)
    if (!after.drivers.some((v) => v.uid === d.uid))
      list.push(CARDS[d.id].name + " exhausted");
  return list;
}
export function queueForecast(g: Game) {
  const final = structuredClone(g);
  let before = snapshot(g);
  const daemons: Record<number, DaemonPlan> = {};
  const steps = g.queue.map((q, i): CardOutcome => {
    const d = CARDS[card(g, q.uid).id];
    const previous = i > 0 ? g.queue[i - 1] : undefined;
    const predecessor =
      d.kind === "Operator" &&
      previous &&
      CARDS[card(g, previous.uid).id].kind === "Command"
        ? previous.uid
        : undefined;
    return { uid: q.uid, predecessor, reached: false, note: "", changes: [] };
  });
  execute(final, (state, beat) => {
    const after = snapshot(state);
    if (beat.kind === "enemy" && beat.move) {
      const actor = before.foes.find((f) => f.uid === beat.uid)!;
      daemons[actor.uid] = daemonPlan(
        actor,
        beat.move,
        before,
        beat.label === "Suppressed",
      );
    }
    if (beat.kind === "card") {
      const i = steps.findIndex((s) => s.uid === beat.uid),
        step = steps[i];
      if (step) {
        step.reached = true;
        const q = g.queue[i],
          d = CARDS[card(g, q.uid).id];
        const target =
          d.kind === "Operator" &&
          (d.id === "repeat" || d.id === "imprint") &&
          step.predecessor !== undefined
            ? g.queue[i - 1].target
            : q.target;
        if (
          d.id === "proxyrevolver" &&
          before.revolverShots !== after.revolverShots
        )
          step.shot = ((after.revolverShots - 1) % 3) + 1;
        step.changes = changes(before, after, runnerLimits(g.runner).trace);
        if (d.kind === "Operator" && step.predecessor === undefined)
          step.note = "Needs a preceding Command";
        else if (
          typeof target === "number" &&
          before.foes.some((f) => f.uid === target && f.hp <= 0)
        )
          step.note = "Target already offline";
        else if (!step.changes.length) step.note = "No change to the board";
      }
    }
    before = after;
  });
  for (const s of steps)
    if (!s.reached)
      s.note =
        final.phase === "lost"
          ? "Link lost before this slot"
          : "Layer cleared before this slot";
  return { final, steps, daemons };
}
