type Vitals = { strain: number; trace: number; pings: number };
type Limits = { strain: number; trace: number };

// Use committed values only. Projected changes belong to the striped bars
// and half-filled diamonds, even when a queued action could end the run.
export function runnerRisk(state: Vitals, limits: Limits) {
  const capacity = limits.strain - state.strain;
  const traceLeft = limits.trace - state.trace;
  const strain = capacity <= 0 ? "lost"
    : capacity <= 2 ? "last"
    : state.strain >= limits.strain * 0.8 ? "critical"
    : state.strain >= limits.strain * 0.6 ? "warning" : "";
  const pings = state.pings >= 3 ? "lost"
    : state.pings === 2 ? (traceLeft <= 2 ? "last" : "critical")
    : state.pings === 1 ? "warning" : "";
  const location = !state.pings ? "" : state.pings >= 3 ? "Position triangulated."
    : state.pings === 2 ? `Final ping in ${traceLeft} Trace.`
    : `Next ping in ${traceLeft} Trace. Two more pings end the run.`;
  return {
    strain: { level: strain, note: capacity <= 0 ? "Neural link severed." : `Link failure in ${capacity} Strain.` },
    trace: { level: state.pings === 2 ? pings : "", note: location },
    pings: { level: pings, note: location },
  };
}

export function syncRunnerRisk(root: HTMLElement, state: Vitals, limits: Limits) {
  for (const [id, { level, note }] of Object.entries(runnerRisk(state, limits))) {
    const stat = root.querySelector<HTMLElement>(`.topbar [data-res="${id}"]`);
    if (!stat) continue;
    if (level) {
      stat.dataset.risk = level;
      stat.setAttribute("aria-description", note);
    } else {
      delete stat.dataset.risk;
      stat.removeAttribute("aria-description");
    }
  }
}
