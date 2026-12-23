import { runnerRisk } from "./runner-risk.ts";

type Warning = "heartbeat" | "radar";
type Signal = { id: Warning; at: number; gain: number };
export type LastWarnings = Partial<Record<Warning, number>>;

// Times are real milliseconds. A slow reader gets silence after a few
// reminders. The next cycle can re-arm them without undoing the cooldown.
export function warningPattern(
  state: Parameters<typeof runnerRisk>[0],
  limits: Parameters<typeof runnerRisk>[1],
  now: number,
  last: LastWarnings,
) {
  const { strain, pings } = runnerRisk(state, limits);
  const signals: Signal[] = [];
  if (strain.level === "lost" || pings.level === "lost") return signals;
  const since = (id: Warning) => now - (last[id] ?? -Infinity);
  const dose = state.strain / limits.strain;
  const urgent = strain.level === "last";
  const high = strain.level === "critical";
  if (strain.level && since("heartbeat") >= (urgent ? 3800 : high ? 6500 : 18000)) {
    const bpm = 68 + 160 * (dose - 0.6);
    const beats = urgent ? 4 : high ? 3 : 2;
    const gain = urgent ? 1 : high ? 0.85 : 0.7;
    for (let i = 0; i < beats - 1; i++) {
      for (let beat = 0; beat < beats; beat++) {
        signals.push({
          id: "heartbeat",
          at: Math.round(650 + i * (urgent ? 8200 : 12000) + beat * 60000 / bpm),
          gain: gain * 0.78 ** i,
        });
      }
    }
  }
  const finalBar = state.pings === 2;
  if (pings.level && since("radar") >= (finalBar ? 4200 : 25000)) {
    const gap = Math.round(11000 - 6000 * state.trace / limits.trace);
    const count = !finalBar ? 1 : pings.level === "last" ? 3 : 2;
    for (let i = 0; i < count; i++) {
      let at = (signals.length ? 2850 : 900) + i * gap;
      // Leave space for the double thump, including on later reminders.
      for (const pulse of signals) {
        if (pulse.id === "heartbeat" && at > pulse.at - 740 && at < pulse.at + 500)
          at = pulse.at + 500;
      }
      signals.push({ id: "radar", at, gain: (finalBar ? 0.96 : 0.63) * 0.8 ** i });
    }
  }
  return signals.sort((a, b) => a.at - b.at);
}
