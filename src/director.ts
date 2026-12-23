import type { Game } from "./engine.ts";
import { RUNNERS } from "./content.ts";

export interface Direction {
  mode: "probe" | "engage" | "danger" | "finish";
  modeBar: number;
  focus: "gate" | "attack" | "even";
  progress: number;
  moment: "none" | "hit" | "lock" | "kill" | "ping" | "recover";
}

const priority = { none: 0, hit: 1, lock: 2, recover: 3, kill: 4, ping: 5 };
const fraction = (left: number, max: number) =>
  max > 0 ? Math.min(1, Math.max(0, 1 - left / max)) : 0;

function readBoard(g: Game) {
  const hp = new Map(g.foes.map(f => [f.uid, Math.max(0, f.hp)]));
  const remaining = g.foes.reduce((sum, f) => sum + Math.max(0, f.hp), 0);
  const attack = fraction(remaining, g.foes.reduce((sum, f) => sum + f.max, 0));
  const gate = fraction(g.gate, g.gateMax);
  return {
    id: [g.started, g.seed, g.runner, g.depth, g.nodeId].join("/"),
    hp, remaining, attack, gate, locks: g.gate, cycle: g.cycle,
    progress: Math.max(attack, gate),
    strain: g.strain / RUNNERS[g.runner].limits.strain, pings: g.pings,
  };
}

type Board = ReturnType<typeof readBoard>;

function accent(prev: Board, next: Board): Direction["moment"] {
  if (next.pings > prev.pings) return "ping";
  let hit = false;
  for (const [id, hp] of next.hp) {
    if ((prev.hp.get(id) ?? 0) <= hp) continue;
    if (hp === 0) return "kill";
    hit = true;
  }
  if (next.pings < prev.pings || next.strain < prev.strain) return "recover";
  if (next.locks < prev.locks) return "lock";
  return hit ? "hit" : "none";
}

// Read only played combat frames. Music has its own clock, independent of
// UI refresh, queue length and the number of events in a multi-hit card.
export class Director {
  private board?: Board;
  private pending: Direction["moment"] = "none";
  private last?: Direction;
  private lastBar = -1;
  private danger = false;
  private close = false;
  private engaged = false;

  sync(g: Game | undefined) {
    const next = g?.phase === "fight" ? readBoard(g) : undefined;
    const prev = this.board;
    this.board = next;
    if (!next || prev?.id !== next.id || next.cycle < prev.cycle) {
      this.last = undefined;
      this.pending = "none";
      this.engaged = this.close = this.danger = false;
    } else {
      const cue = accent(prev, next);
      if (priority[cue] > priority[this.pending]) this.pending = cue;
      if (cue !== "none" || next.strain > prev.strain) this.engaged = true;
    }
    if (!next) return;
    if (next.cycle > 1 || next.progress > 0) this.engaged = true;
    this.danger = next.pings >= 2 || next.strain >= (this.danger ? 0.68 : 0.8);
    this.close = next.progress >= (this.close ? 0.62 : 0.78) ||
      next.locks === 1 || (next.remaining > 0 && next.remaining <= 2);
  }

  frame(index: number): Direction {
    const b = this.board;
    if (!b) return { mode: "probe", modeBar: index, focus: "even", progress: 0, moment: "none" };
    const last = this.last;
    if (last && this.lastBar === index) return { ...last };
    const elapsed = last ? last.modeBar + Math.max(1, index - this.lastBar) : 0;
    // Let the opening phrase resolve even if the player is still thinking.
    if (last?.mode === "probe" && elapsed >= 4) this.engaged = true;
    let mode: Direction["mode"] = this.close ? "finish" : this.danger ? "danger" :
      this.engaged ? "engage" : "probe";
    // Escalate on the downbeat. Give a crisis at least two bars before release.
    if (last && elapsed < 2 && (last.mode === "danger" || last.mode === "finish")
        && (mode === "probe" || mode === "engage")) mode = last.mode;
    const bias = b.attack - b.gate;
    const focus = bias >= (last?.focus === "attack" ? 0.03 : 0.08) ? "attack" :
      bias <= (last?.focus === "gate" ? -0.03 : -0.08) ? "gate" : "even";
    this.last = {
      mode, modeBar: last?.mode === mode ? elapsed : 0, focus,
      progress: b.progress, moment: this.pending,
    };
    this.lastBar = index;
    this.pending = "none";
    return { ...this.last };
  }
}
