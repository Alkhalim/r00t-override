import type { CombatBeat, DriverPulse, GearEffect, Game } from "./engine.ts";
import { CARDS, driverUnits, FOES, usesCharges } from "./content.ts";
import { GEAR } from "./gear.ts";

type Receipt = DriverPulse | GearEffect;
export type TriggerEvent = { at: string; receipt: Receipt };
export type TriggerMoment = {
  at: string;
  label: string;
  chance: number;
  certain: boolean;
  amounts: string[];
};
export type TriggerPlan = {
  key: string;
  slots: number[];
  charge?: boolean;
  name: string;
  chance: number;
  certain: boolean;
  moments: TriggerMoment[];
};
export type TriggerPlans = Record<string, TriggerPlan>;
export const driverKey = (uid: number) => "d-" + uid;
export const gearKey = (id: string) => "g-" + id;
export const slotKey = (uid: number) => "slot-" + uid;
export const triggerPercent = (chance: number) =>
  chance < 0.01
    ? "<1%"
    : chance > 0.99
      ? ">99%"
      : Math.round(chance * 100) + "%";

export function collectTriggers(events: TriggerEvent[], beat: CombatBeat) {
  const at =
    beat.kind === "card"
      ? slotKey(beat.uid!)
      : beat.kind === "enemy"
        ? "ice-" + beat.uid
        : beat.kind === "runtime"
          ? "end"
          : beat.kind === "renew"
            ? "refresh"
            : beat.kind;
  for (const receipt of beat.driverPulses ?? []) events.push({ at, receipt });
  for (const receipt of beat.gearPulses ?? []) events.push({ at, receipt });
}
// Closing rewards and hardware refills are paid outside the card beats.
export function finishTriggers(events: TriggerEvent[], final: Game) {
  for (const receipt of final.gearEffects ?? [])
    if (receipt.stage === "clear" || receipt.stage === "refresh")
      events.push({ at: receipt.stage, receipt });
}
function timing(g: Game, at: string) {
  if (at.startsWith("slot-")) {
    const index = g.queue.findIndex((q) => slotKey(q.uid) === at);
    const c = g.deck.find((c) => c.uid === g.queue[index].uid)!;
    return String(index + 1).padStart(2, "0") + " · " + CARDS[c.id].name;
  }
  if (at.startsWith("ice-")) {
    const foe = g.foes.find((f) => "ice-" + f.uid === at);
    return foe ? FOES[foe.id].name + " acts" : "Daemon action";
  }
  return (
    (
      {
        overload: "Overload",
        end: "Cycle end",
        refresh: "Next cycle",
        clear: "On clear",
      } as Record<string, string>
    )[at] ?? "Cycle end"
  );
}
function unit(p: Receipt) {
  if ("driverId" in p && p.driverId) return driverUnits(p.driverId, p.amount);
  if ("plating" in p && p.plating) return "enemy Plating";
  if ("foe" in p && p.foe !== undefined && p.effect === "buffer")
    return "enemy Buffer";
  return (
    (
      {
        mask: "Mask",
        buffer: "Buffer",
        draw: "card",
        damage: "damage",
        trace: "Trace",
        strain: "Strain cost",
        recovery: "Strain",
        corruption: "Corruption",
        cash: "₠",
        locks: "lock",
        replay: "reroll",
        runtime: "Runtime",
        fault: "Fault",
      } as Record<string, string>
    )[p.effect] ?? p.effect
  );
}
const signed = (n: number) => (n > 0 ? "+" + n : String(n).replace("-", "−"));
function describe(label: string, low: number, high: number) {
  const range = low === high ? signed(low) : signed(low) + "…" + signed(high);
  return (
    range +
    " " +
    label +
    (["lock", "card", "reroll"].includes(label) &&
    Math.max(Math.abs(low), Math.abs(high)) > 1
      ? "s"
      : "")
  );
}

// Each probability belongs to an entire execution path. A multi-hit, replay,
// or refresh can add to a contribution but never to its chance of occurring.
export function triggerPlans(
  g: Game,
  branches: { events: TriggerEvent[]; probability: number }[],
): TriggerPlans {
  if (!g.queue.length) return {};
  type Values = { min: number; max: number; count: number };
  type Moment = { chance: number; paths: number; values: Map<string, Values> };
  const totals = new Map<
    string,
    {
      name: string;
      charge: boolean;
      chance: number;
      paths: number;
      moments: Map<string, Moment>;
    }
  >();
  for (const { events, probability } of branches) {
    const path = new Map<string, Map<string, Map<string, number>>>();
    for (const { at, receipt: p } of events) {
      const driver = "uid" in p;
      const key = driver ? driverKey(p.uid) : gearKey(p.id);
      if (!totals.has(key))
        totals.set(key, {
          charge: driver && usesCharges(p.id),
          name: driver
            ? CARDS[p.id].name + (p.up ? " +" : "")
            : GEAR[p.id].name,
          chance: 0,
          paths: 0,
          moments: new Map(),
        });
      if (!path.has(key)) path.set(key, new Map());
      const times = path.get(key)!;
      if (!times.has(at)) times.set(at, new Map());
      const amounts = times.get(at)!,
        label = unit(p);
      amounts.set(label, (amounts.get(label) ?? 0) + p.amount);
    }
    for (const [key, times] of path) {
      const item = totals.get(key)!;
      item.chance += probability;
      item.paths++;
      for (const [at, amounts] of times) {
        if (!item.moments.has(at))
          item.moments.set(at, { chance: 0, paths: 0, values: new Map() });
        const m = item.moments.get(at)!;
        m.chance += probability;
        m.paths++;
        for (const [label, amount] of amounts) {
          const v = m.values.get(label) ?? {
            min: amount,
            max: amount,
            count: 0,
          };
          v.min = Math.min(v.min, amount);
          v.max = Math.max(v.max, amount);
          v.count++;
          m.values.set(label, v);
        }
      }
    }
  }
  const order = (at: string) =>
    at === "overload"
      ? -1
      : at.startsWith("slot-")
        ? g.queue.findIndex((q) => slotKey(q.uid) === at)
        : at.startsWith("ice-")
          ? 10 + g.foes.findIndex((f) => "ice-" + f.uid === at)
          : at === "end"
            ? 100
            : 101;
  const result: TriggerPlans = {};
  const costOf = (uid: number) =>
    CARDS[g.deck.find((c) => c.uid === uid)!.id].cost;
  let cost = 0;
  const overloadSlot = g.queue.find((q) => (cost += costOf(q.uid)) > 3)?.uid;
  for (const [key, item] of totals) {
    const slots = g.queue
      .filter(
        (q) =>
          item.moments.has(slotKey(q.uid)) ||
          key === driverKey(q.uid) ||
          (q.uid === overloadSlot && item.moments.has("overload")),
      )
      .map((q) => q.uid);
    result[key] = {
      key,
      slots,
      ...(item.charge ? { charge: true } : {}),
      name: item.name,
      chance: item.chance,
      certain: item.paths === branches.length,
      moments: [...item.moments]
        .sort(([a], [b]) => order(a) - order(b))
        .map(([at, m]) => ({
          at,
          label: timing(g, at),
          chance: m.chance,
          certain: m.paths === branches.length,
          amounts: [...m.values].map(([label, v]) =>
            describe(
              label,
              Math.min(v.min, v.count < m.paths ? 0 : v.min),
              Math.max(v.max, v.count < m.paths ? 0 : v.max),
            ),
          ),
        })),
    };
  }
  return result;
}
