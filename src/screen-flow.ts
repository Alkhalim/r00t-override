import { EFFECTS } from "./effect-art.ts";
import type { Game } from "./engine.ts";

export let pace = 0;
try {
  const saved = Number(localStorage.getItem("r00t.pace"));
  if (saved === 1 || saved === 2) pace = saved;
} catch {}
export const paceLabel = () => ["1×", "2×", "Instant"][pace];
export function changePace() {
  pace = (pace + 1) % 3;
  try {
    localStorage.setItem("r00t.pace", String(pace));
  } catch {}
}
export function motionScale() {
  return document.hidden ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : [1, 0.5, 0][pace];
}

export function outcome(g: Game) {
  if (g.phase === "lost")
    return g.pings >= 3
      ? {
          kind: "trace",
          label: "Third ping confirmed",
          color: EFFECTS.trace.color,
        }
      : {
          kind: "strain",
          label: "Strain limit reached",
          color: EFFECTS.strain.color,
        };
  return g.gate <= 0
    ? { kind: "gate", label: "Exit gate opened", color: EFFECTS.locks.color }
    : { kind: "offline", label: "All Daemons offline", color: "#87e6cc" };
}

// Keep ordinary hand, queue and shop updates synchronous. Only navigation
// captures the outgoing screen, so input and drag targets stay in place.
export function switchScreen(app: HTMLElement, destination: string, paint: () => void) {
  const scale = motionScale();
  const swap = () => {
    paint();
    window.scrollTo(0, 0);
    if (scale) app.querySelector(".mission, .debrief")?.classList.add("screen-arrival");
  };
  const doc = document as Document & {
    startViewTransition?: (update: () => void) => {
      ready: Promise<void>;
      updateCallbackDone: Promise<void>;
    };
  };
  // Chromium retargets pointer events during a document snapshot. Fade in
  // the live combat board so its sockets accept drags from the first frame.
  if (scale && destination !== "fight" && doc.startViewTransition) {
    app.inert = true;
    const transition = doc.startViewTransition(swap);
    // Resizing or backgrounding the window can cancel the visual snapshot.
    void transition.ready.catch(() => {});
    return transition.updateCallbackDone;
  }
  swap();
  if (scale)
    app
      .querySelector(".wrap, .combat")
      ?.animate([{ opacity: 0.35 }, { opacity: 1 }], {
        duration: 250 * scale,
        easing: "ease-out",
      });
}
