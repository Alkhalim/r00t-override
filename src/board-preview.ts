import { span } from "./queue-forecast.ts";

// All projections describe the same end-of-cycle outcomes. Keep the current
// value live until the corresponding effect actually reaches the board.
export function projection(current: number, values: number[]) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const changed = low !== current || high !== current;
  const range = changed ? span(values) : "";

  function marker(index: number) {
    if (index < Math.min(current, low) || index >= Math.max(current, high))
      return "";
    return index >= low && index < high ? "possible" : "certain";
  }

  function bands(max: number) {
    const limit = (v: number) => Math.min(max, Math.max(0, v));
    const band = (from: number, to: number, kind: string) => {
      const start = limit(from);
      const end = limit(to);
      if (end <= start) return "";
      return `<span aria-hidden="true" class="preview-band ${kind} ${to <= current ? "decrease" : "increase"}" style="left:${(100 * start) / max}%;width:${(100 * (end - start)) / max}%"></span>`;
    };
    // Split a mixed outcome at the current value so that healing and harm
    // get the correct colours, even when both depend on the same roll.
    return (
      band(high, current, "certain") +
      band(current, low, "certain") +
      band(low, Math.min(current, high), "possible") +
      band(Math.max(current, low), high, "possible")
    );
  }

  return { low, high, changed, range, marker, bands };
}
