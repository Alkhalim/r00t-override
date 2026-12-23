import { motionScale } from "./screen-flow.ts";

// The sound is always real-time, including at 2× combat playback.
export function playWarningMotion(id: "heartbeat" | "radar", elapsedMs: number) {
  if (!motionScale()) return;
  const layer = document.querySelector<HTMLElement>(
    id === "heartbeat" ? ".battle-stats .vital-beat" : ".battle-stats .radar-sweep",
  );
  if (!layer?.animate || !layer.parentElement?.dataset.risk) return;
  function play(el: Element, frames: Keyframe[], duration: number, delay = 0) {
    const anim = el.animate(frames, { duration, delay, id: "warning-" + id });
    anim.currentTime = elapsedMs;
  }
  if (id === "heartbeat") {
    // Match the second, softer valve closure at 163 ms in soundbank.py.
    play(layer, [
      { opacity: 0 }, { opacity: 1, offset: .055 }, { opacity: .08, offset: .42 },
      { opacity: .72, offset: .49 }, { opacity: 0 },
    ], 368);
    return;
  }
  play(layer, [{ opacity: 0 }, { opacity: 1, offset: .06 },
    { opacity: .94, offset: .73 }, { opacity: 0 }], 720);
  play(layer.firstElementChild!, [
    { transform: "rotate(-85deg)" }, { transform: "rotate(122deg)" },
  ], 710);
  layer.parentElement.querySelectorAll(".pips i").forEach((pip, i) => {
    play(pip, [{ filter: "brightness(1)" },
      { filter: "brightness(2) drop-shadow(0 0 3px #fff)", offset: .2 },
      { filter: "brightness(1)" }], 180, 335 + 64 * i);
  });
}
