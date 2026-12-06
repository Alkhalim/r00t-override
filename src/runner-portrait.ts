import { RUNNERS, type RunnerId } from "./content.ts";

const thresholds = [
  [90, "redline"],
  [75, "critical"],
  [50, "strained"],
  [25, "tense"],
] as const;

export function runnerPortrait(runner: RunnerId, strain: number) {
  const limit = RUNNERS[runner].limits.strain;
  const state =
    thresholds.find(([percent]) => strain * 100 >= limit * percent)?.[1] ??
    "steady";
  const src =
    state === "steady"
      ? "./art/" + runner + ".webp"
      : "./art/runners/" + runner + "-" + state + ".webp";
  return { state, src, alt: RUNNERS[runner].name + " · " + state };
}
