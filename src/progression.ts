import { GEAR, LOADOUTS, MILESTONES, SKINS } from "./gear.ts";

import type { RunnerId } from "./content.ts";
import type { Game } from "./engine.ts";
export interface RecordEntry {
  seed: number;
  runner: RunnerId;
  rank: number;
  won: boolean;
  turns: number;
  nodes: number;
  earned: number;
  ended: number;
  activeMs: number;
}
export interface Profile {
  version: number;
  goals: string[];
  wins: Record<string, number>;
  finished: RecordEntry[];
  skin: string;
  credits: number;
}
export function emptyProfile(): Profile {
  return {
    version: 1,
    goals: [],
    wins: {},
    finished: [],
    skin: "stock",
    credits: 0,
  };
}
export function equipmentPool(p: Profile) {
  const locked = new Set(
    MILESTONES.filter((m) => m.gear && !p.goals.includes(m.id)).map(
      (m) => m.gear,
    ),
  );
  return Object.values(GEAR)
    .filter((h) => h.slot === "field" && !locked.has(h.id))
    .map((h) => h.id);
}
export function availableSkins(p: Profile) {
  return Object.keys(SKINS).filter(
    (id) =>
      id === "stock" ||
      MILESTONES.some((m) => m.skin === id && p.goals.includes(m.id)),
  );
}
export function maxRank(p: Profile, r: RunnerId) {
  return Math.min(2, (p.wins[r] ?? -1) + 1);
}
export function checkProfile(p: Profile, g: Game): string[] {
  const won = g.phase === "won",
    count = g.phase === "clear" || won ? g.path.length : g.depth;
  const conditions: Record<string, boolean> = {
    firstClear: count >= 1,
    threeKills: g.kills >= 3,
    threeOverloads: g.overloads >= 3,
    twoDrivers: g.installs >= 2,
    paidPing: g.pingDeals > 0,
    firstWin: won,
    cash20: g.cash >= 20,
    archive: g.archives > 0,
    cleanWin: won && g.pings === 0,
  };
  const got = MILESTONES.filter(
    (m) => conditions[m.id] && !p.goals.includes(m.id),
  );
  p.goals.push(...got.map((m) => m.id));
  if (
    (won || g.phase === "lost") &&
    !p.finished.some(
      (r) =>
        r.seed === g.seed && r.runner === g.runner && r.ended === g.started,
    )
  ) {
    p.finished.unshift({
      seed: g.seed,
      runner: g.runner,
      rank: g.rank,
      won,
      turns: g.turns,
      nodes: Math.max(0, count),
      earned: g.earned,
      ended: g.started,
      activeMs: g.activeMs || 0,
    });
    p.finished = p.finished.slice(0, 40);
    p.credits += g.earned;
    if (won) p.wins[g.runner] = Math.max(p.wins[g.runner] ?? -1, g.rank);
  }
  return got.map((m) => m.name);
}
export function kitLabel(r: RunnerId) {
  const a = LOADOUTS[r];
  return [
    a.fixed.map((id) => GEAR[id].name).join(" + "),
    a.picks
      ? a.picks + (a.picks === 1 ? " module" : " modules") + " of choice"
      : "",
  ]
    .filter(Boolean)
    .join(" + ");
}
