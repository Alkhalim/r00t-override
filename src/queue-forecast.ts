import { daemonPlan, intentTargets, inactivePlan, type DaemonPlan } from "./daemon-intent.ts";
import { CARDS, CARD_ROLLS, chainsAfter, driverUnits } from "./content.ts";
import { card, daemonLabel, execute, runnerLimits, enqueue, validTargets } from "./engine.ts";
import type { Game, RollReceipt } from "./engine.ts";
import {
  collectTriggers,
  finishTriggers,
  triggerPlans,
  type TriggerEvent,
} from "./trigger-forecast.ts";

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
  destinations: string[];
  rollRange?: string;
};
type SlotFrame = {
  before: BoardState;
  after: BoardState;
  rolls: RollReceipt[];
};
export function span(values: number[]) {
  const low = Math.min(...values),
    high = Math.max(...values);
  const number = (n: number) => String(n).replace("-", "−");
  return low === high
    ? number(low)
    : number(low) + (low < 0 ? "…" : "–") + number(high);
}
const signed = (n: number) => (n > 0 ? "+" + n : String(n));

function changes(before: BoardState, after: BoardState, traceLimit: number) {
  const list: string[] = [];
  const destinations = new Set<string>();
  const locks = before.gate - after.gate;
  if (locks) {
    destinations.add("gate");
    list.push(locks + " " + (locks === 1 ? "lock opened" : "locks opened"));
  }
  for (const key of resources) {
    const n =
      after[key] -
      before[key] +
      (key === "trace" ? (after.pings - before.pings) * traceLimit : 0);
    if (n) {
      destinations.add("self");
      list.push(names[key] + " " + signed(n));
    }
  }
  for (const f of after.foes) {
    const was = before.foes.find((v) => v.uid === f.uid);
    if (!was) continue;
    const start = list.length;
    const label = daemonLabel(after.foes, f);
    for (const k of foeStats) {
      const diff = f[k] - was[k];
      if (k === "hp" && diff < 0) list.push(label + " " + -diff + " damage");
      else if (k === "fault" && diff < 0)
        list.push(label + " consumed " + -diff + " Fault");
      else if (diff)
        list.push(
          label + " " + names[k] + " " + signed(k === "mute" ? -diff : diff),
        );
    }
    if (f.hp === 0 && was.hp > 0) list.push(label + " offline");
    if (f.skip && !was.skip) list.push(label + " jammed");
    if (list.length !== start) destinations.add(String(f.uid));
  }
  const beforeDrivers = list.length;
  for (const d of after.drivers) {
    const old = before.drivers.find((v) => v.uid === d.uid);
    if (!old)
      list.push(CARDS[d.id].name + " installed · " + d.time + " " + driverUnits(d.id, d.time));
    else if (d.time !== old.time)
      list.push(CARDS[d.id].name + " " + driverUnits(d.id, d.time - old.time) + " " + signed(d.time - old.time));
  }
  for (const d of before.drivers)
    if (!after.drivers.some((v) => v.uid === d.uid))
      list.push(CARDS[d.id].name + " exhausted");
  if (list.length !== beforeDrivers) destinations.add("self");
  return { changes: list, destinations: Array.from(destinations) };
}
function simulate(g: Game, sampleFace: (faces?: number) => number) {
  const final = structuredClone(g);
  const events: TriggerEvent[] = [];
  let watchFired = false;
  let before = snapshot(g);
  const daemons: Record<number, DaemonPlan> = {};
  const targets: Record<number, {certain:string[]; possible:string[]}> = {};
  const frames: (SlotFrame | undefined)[] = [];
  const steps = g.queue.map((q, i): CardOutcome => {
    const d = CARDS[card(g, q.uid).id];
    const previous = i > 0 ? g.queue[i - 1] : undefined;
    const predecessor =
      previous && chainsAfter(d,CARDS[card(g, previous.uid).id])
        ? previous.uid
        : undefined;
    return {
      uid: q.uid,
      predecessor,
      reached: false,
      note: "",
      changes: [],
      destinations: [],
    };
  });
  execute(
    final,
    (state, beat) => {
      if (beat.watchFired) watchFired = true;
      if (g.queue.length) collectTriggers(events, beat);
      const after = snapshot(state);
      if (beat.kind === "enemy" && beat.move) {
        const actor = before.foes.find((f) => f.uid === beat.uid)!;
        const plan = daemonPlan(
          actor,
          beat.move,
          before,
          beat.label === "Suppressed",
        );
        targets[actor.uid] = {certain:intentTargets(actor, beat.move, before, after, plan), possible:[]};
        daemons[actor.uid] = plan;
      }
      if (beat.kind === "card") {
        const i = steps.findIndex((s) => s.uid === beat.uid),
          step = steps[i];
        if (step) {
          frames[i] = { before, after, rolls: beat.rolls ?? [] };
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
          Object.assign(
            step,
            changes(before, after, runnerLimits(g.runner).trace),
          );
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
    },
    sampleFace,
  );
  for (const s of steps)
    if (!s.reached)
      s.note =
        final.phase === "lost"
          ? "Link lost before this slot"
          : "Layer cleared before this slot";
  if (g.queue.length) finishTriggers(events, final);
  return { final, steps, daemons, targets, frames, events, watchFired };
}

// Used by both the player's forecast and the playtester. Only dice that
// actually resolve contribute to the probability of a path.
export function* rollBranches<T>(resolve: (draw: (faces?: number) => number) => T) {
  const pending: number[][] = [[]];
  while (pending.length) {
    const path = pending.pop()!;
    let at = 0;
    let probability = 1;
    const result = resolve((faces = 3) => {
      probability /= faces;
      if (at === path.length) {
        for (let i = 1; i < faces; i++) pending.push([...path, i]);
        path.push(0);
      }
      return path[at++];
    });
    // A reroll may have any number of living targets. Only reached choices count.
    yield { result, probability };
  }
}

export function queueForecast(g: Game) {
  type Branch = ReturnType<typeof simulate> & { probability: number };
  const branches: Branch[] = [];
  const odds = { clear: 0, loss: 0, watchdog: 0 };
  for (const { result: branch, probability } of rollBranches((draw) =>
    simulate(g, draw),
  )) {
    branches.push({ ...branch, probability });
    if (branch.watchFired) odds.watchdog += probability;
    if (branch.final.phase === "lost") odds.loss += probability;
    if (branch.final.phase === "clear" || branch.final.phase === "won")
      odds.clear += probability;
  }
  const { final, steps, daemons, targets } = branches[0];
  const possible = branches.map((b) => b.final);
  const triggers = triggerPlans(g, branches);
  if (branches.length === 1)
    return { final, possible, steps, daemons, targets, odds, triggers };

  for (const [i, step] of steps.entries()) {
    const variants = branches.map((b) => b.steps[i]);
    // Include secondary effects even when only a subset of rolls produces them.
    step.destinations = [...new Set(variants.flatMap((s) => s.destinations))];
    const frames = branches.flatMap((b) => (b.frames[i] ? [b.frames[i]!] : []));
    if (!frames.length) continue;
    const reached = frames.length === branches.length;
    const rolls = frames.flatMap((f) => f.rolls);
    if (rolls.length) {
      const count = frames.map((f) => f.rolls.length);
      const prefix =
        Math.max(...count) > 1 ? span(count) + " rolls of " : "Roll ";
      step.rollRange =
        prefix +
        span(rolls.map((r) => r.value)) +
        " " +
        CARD_ROLLS[rolls[0].id]!.unit;
    }
    const notes = new Set(variants.map((s) => s.note));
    step.note = !reached
      ? "May be skipped"
      : notes.size === 1
        ? step.note
        : "Depends on the roll";
    step.reached = true;
    if (variants.some((s) => s.shot !== step.shot)) step.shot = undefined;
    const common = step.changes.filter((c) =>
      variants.every((s) => s.changes.includes(c)),
    );
    if (rolls.length) {
      const chance = (matches: (r: RollReceipt) => boolean) =>
        Math.round(
          100 *
            branches.reduce(
              (sum, b) =>
                sum + (b.frames[i]?.rolls.some(matches) ? b.probability : 0),
              0,
            ),
        );
      const reroll = chance((r) => !!r.reroll);
      const bonus = chance((r) => !!r.lowBonus);
      const splash = chance((r) => !!r.splash);
      if (reroll) {
        common.push(reroll + "% cache reroll (−1 Charge)");
        const hits = rolls.filter((roll) => roll.cacheHit);
        if (hits.length) {
          const targets = [...new Set(hits.map((roll) => roll.cacheHit!.name))];
          const target = targets.length === 1 ? targets[0] : "one random Daemon (" + targets.join(", ") + ")";
          common.push("Loaded Cache hits " + target + " for " + span(hits.map((r) => r.value)) + " damage on reroll");
        }
      }
      if (bonus) common.push(bonus + "% low-roll bonus");
      if (splash) common.push(splash + "% to hit each other Daemon");
    }
    const varying = (label: string, delta: (f: SlotFrame) => number) => {
      const values = frames.map(delta);
      if (!reached) values.push(0);
      if (Math.min(...values) !== Math.max(...values))
        common.push(label + " " + span(values));
    };
    varying("Locks opened", (f) => f.before.gate - f.after.gate);
    for (const key of resources)
      varying(
        names[key],
        (f) =>
          f.after[key] -
          f.before[key] +
          (key === "trace"
            ? (f.after.pings - f.before.pings) * runnerLimits(g.runner).trace
            : 0),
      );
    for (const foe of g.foes)
      varying(
        daemonLabel(g.foes, foe) + " damage",
        (f) =>
          (f.before.foes.find((a) => a.uid === foe.uid)?.hp ?? 0) -
          (f.after.foes.find((a) => a.uid === foe.uid)?.hp ?? 0),
      );
    step.changes = common;
  }
  for (const f of g.foes) {
    const variants = branches.map(
      (b) => b.daemons[f.uid] ?? inactivePlan("No action"),
    );
    const unique = [...new Map(variants.map((p) => [p.label, p])).values()];
    if (unique.length > 1) {
      const channels = unique.flatMap((p) => p.channels);
      daemons[f.uid] = {
        label: unique.map((p) => p.label).join(" / "),
        channels,
        effect: unique.find((p) => p.effect)?.effect,
        alternatives: unique,
      };
    }
    // Two branches can display the same intent while hitting different
    // allies or different layers of the runner's defenses.
    const options = branches.map(b => b.targets[f.uid]?.certain ?? []);
    const union = [...new Set(options.flat())];
    const certain = union.filter(a => options.every(option=>option.includes(a)));
    targets[f.uid] = {certain, possible:union.filter(a=>!certain.includes(a))};
  }
  return { final, possible, steps, daemons, targets, odds, triggers };
}

// Describe just this card. Simulate on a private queue so hovering never
// commits a target, spends a roll or changes an existing command.
export function dropPreview(g: Game, uid: number, position: number, aim?: string) {
  const valid = validTargets(g, card(g,uid));
  const target = aim==null && valid.length===1 ? valid[0] : valid.find(t=>String(t)===aim);
  if(target===undefined) return "Choose target next";
  const draft = {...g,queue:[...g.queue]};
  if(!enqueue(draft,uid,target,position)) return "";
  const {steps,odds}=queueForecast(draft);
  const step=steps[position];
  // An insertion can interrupt an existing Command → Operator pair.
  const next=steps[position+1];
  if(next && next.note==="Needs a preceding Command" && position>0 &&
      CARDS[card(g,g.queue[position-1].uid).id].kind==="Command")
    return "Breaks "+CARDS[card(g,next.uid).id].name+" link";
  if(odds.loss>0) return Math.round(odds.loss*100)+"% link loss";
  if(!step.reached) return step.note;
  if(odds.clear>=.999999) return "Layer clear";
  if(step.rollRange) return step.rollRange;
  return step.changes.slice(0,2).join(" · ") || step.note;
}
