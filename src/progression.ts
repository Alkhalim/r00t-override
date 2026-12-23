import { endingScene, incident, sceneId, victories, victoryMethod, type VictoryMethod } from "./incidents.ts";
import { looks, recordLayers } from "./wardrobe.ts";
import { GEAR, LOADOUTS, MILESTONES, SKINS } from "./gear.ts";

import { MINI_BOSSES, FINAL_BOSSES } from "./missions.ts";
import { FOES } from "./content.ts";
import type { RunnerId } from "./content.ts";
import type { Game } from "./engine.ts";
export interface RecordEntry {
  seed: number;
  runner: RunnerId;
  character?: number;
  rank: number;
  won: boolean;
  victory?: VictoryMethod;
  stats?: Game['stats'];
  pings?: number;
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
  endings?: string[];
  videos?: string[];
  skin: string;
  credits: number;
  layers?: Partial<Record<RunnerId,number>>;
  active?: {key:string;count:number};
  outfits?: Partial<Record<RunnerId,number>>;
  pendingReveals?: ({ runner: RunnerId; character: number } | { runner: RunnerId; card: string })[];
  defeated?: string[];
  legacyClasses?: RunnerId[];
  plain?: string[];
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
export function recordedScene(r:RecordEntry) {
  if (r.won) return r.victory ? victories[r.runner]?.[r.victory] : undefined;
  if (r.pings === undefined || !Number.isFinite(r.seed)) return;
  return incident({...r,pings:r.pings});
}

// A class rank cannot tell us which of its named runners won the run.
export function videoUnlocked(p:Profile, runner:RunnerId, character:number):boolean {
  return p.videos?.includes(runner + "/" + character) ?? false;
}

function recordVideo(p:Profile, runner:RunnerId, character = 0) {
  if (!Number.isInteger(character) || !looks[runner]?.[character] ||
      videoUnlocked(p, runner, character)) return false;
  (p.videos ??= []).push(runner + "/" + character);
  return true;
}

// Older profiles only retained 40 runs. Keep discoveries independent of that limit.
export function recoverEndings(p:Profile, current?:Game) {
  const seen = new Set(p.endings);
  const before = p.videos?.length;
  for (const run of p.finished) {
    if (run.won) recordVideo(p, run.runner, run.character);
    const scene = recordedScene(run);
    if (scene) seen.add(sceneId(scene[0]));
  }
  if (current?.phase === "won" || current?.phase === "lost")
    seen.add(sceneId(endingScene(current)[0]));
  if (current?.phase === "won") recordVideo(p, current.runner, current.character);
  if (seen.size === p.endings?.length && before === p.videos?.length) return false;
  p.endings = [...seen];
  return true;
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
// Pin both encounters at creation. Unlocks earned while connected should
// never change a map preview or a resumed fight.
export function assignBosses(p:Profile,g:Game) {
  const beaten=p.defeated??[];
  function choose<T extends string>(pool:readonly T[],salt:number):T {
    const next=pool.find(id=>!beaten.includes(id) &&
      !(id==="pylon" && Object.keys(p.wins).length>0));
    const hash=Math.imul(g.seed^(g.seed>>>16),salt)>>>0;
    return next ?? pool[((hash ^ (hash >>> 16)) >>> 0) % pool.length];
  }
  g.miniBoss=choose(MINI_BOSSES,0x45d9f3b);
  g.finalBoss=choose(FINAL_BOSSES,0x9e3779b9);
}

export function recordBoss(p:Profile,g:Game) {
  const pool:readonly string[]=g.depth===3?MINI_BOSSES:g.depth===5?FINAL_BOSSES:[];
  const actor=g.foes[0];
  if(!actor||!pool.includes(actor.id)||p.defeated?.includes(actor.id))return;
  const cleared=g.phase==="clear"||g.phase==="won";
  if(!cleared && !((g.phase==="fight"||g.phase==="lost")&&actor.hp<=0))return;
  (p.defeated??=[]).push(actor.id);
  const next=pool[pool.indexOf(actor.id)+1];
  if(next)(g.bossDiscoveries??=[]).push(next);
  return next;
}

export function checkProfile(p: Profile, g: Game): string[] {
  const next=recordBoss(p,g);
  const won = g.phase === "won",
    count = g.phase === "clear" || won ? g.path.length : g.depth;
  const cosmetics = recordLayers(p,g.runner,g.runner+"/"+g.seed+"/"+g.started,count);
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
    const id = sceneId(endingScene(g)[0]);
    if (!(p.endings ??= []).includes(id)) p.endings.unshift(id);
    const character = g.character ?? 0;
    if (won && recordVideo(p, g.runner, character)) {
      const label = g.runner === "corpo" && character === 0 ? "Music video" : "Video slot";
      cosmetics.push(label + " · " + looks[g.runner][character][0]);
    }
    p.finished.unshift({
      seed: g.seed,
      runner: g.runner,
      character: g.character,
      rank: g.rank,
      won,
      victory: won ? victoryMethod(g) : undefined,
      stats: g.stats && {...g.stats},
      pings: g.pings,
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
  return [...got.map((m) => m.name), ...cosmetics,...(next?[FOES[next].name]:[])];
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
