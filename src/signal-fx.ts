import { EFFECTS, type Effect } from "./effect-art.ts";

const ns = "http://www.w3.org/2000/svg";
type Point = { x: number; y: number };
function group(parent: Element, cls: string) {
  const g = document.createElementNS(ns, "g");
  g.setAttribute("class", cls);
  parent.append(g);
  return g;
}
function receiver(el: Element) {
  const part = el.matches(".foe")
    ? el.querySelector(".daemon-display")
    : el.matches(".gate")
      ? el.querySelector(".locksegments") ?? el.querySelector(".live-gate")
      : el.matches(".resident")
        ? el.querySelector(".program-art")
        : el.querySelector(".live-value");
  const rect = (part ?? el).getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export function transmit(
  layer: Element,
  origin: Point,
  el: Element,
  effect: Effect | undefined,
  fast: boolean,
) {
  const dest = receiver(el),
    dx = dest.x - origin.x,
    dy = dest.y - origin.y;
  // Shallow parallel tangents at each end leave the source and receiver visible.
  const horizontal = Math.abs(dx) > Math.abs(dy) * 1.6;
  const route = horizontal
    ? `M${origin.x} ${origin.y} C${origin.x + dx * 0.38} ${origin.y}, ${dest.x - dx * 0.32} ${dest.y}, ${dest.x} ${dest.y}`
    : `M${origin.x} ${origin.y} C${origin.x} ${origin.y + dy * 0.43}, ${dest.x} ${dest.y - dy * 0.48}, ${dest.x} ${dest.y}`;
  const pigment = effect ? EFFECTS[effect].color : "#b5b6c0";
  const g = group(layer, "signal-route");
  const oldArrival = layer.querySelector(".signal-arrival");
  if (oldArrival) layer.insertBefore(g, oldArrival);
  g.style.color = pigment;
  g.innerHTML = `<path class="signal-line" ${effect ? 'data-effect="' + effect + '"' : ""} d="${route}" style="stroke:${pigment}"/><circle class="signal-terminal" cx="${origin.x}" cy="${origin.y}" r="2.8"/><path class="signal-comet" d="${route}" pathLength="100" style="--flight:${fast ? 120 : 240}ms"/>`;
  const packet = group(g, "signal-packet");
  packet.innerHTML =
    '<path fill="currentColor" d="M-15 0 -3 -2 5 0 -3 2Z"/><path fill="#fff4e8" d="m-4 0 3-1.6L2 0l-3 1.6Z"/>';
  const move = document.createElementNS(ns, "animateMotion");
  move.setAttribute("path", route);
  move.setAttribute("rotate", "auto");
  move.setAttribute("dur", fast ? "0.12s" : "0.24s");
  move.setAttribute("begin", "indefinite");
  move.setAttribute("fill", "freeze");
  packet.append(move);
  move.beginElement();
}

// Each glyph has its own moving structure: shield facets close inward, tumblers
// separate, and faults propagate down a seam. Coordinates are local to the hit.
function piece(svg: string, from: string, to: string, delay = 0) {
  return `<g class="response-piece" style="--from:${from};--to:${to};--lag:${delay}">${svg}</g>`;
}
const line = (d: string) => `<path d="${d}"/>`;
const dot = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const solid = (d: string) => `<path class="response-fill" d="${d}"/>`;
function glyph(effect: Effect, spent: boolean) {
  switch (effect) {
    case "damage":
      return (
        piece(solid("M-26 16 -4 -4 19 -12 1 4Z"), "scale(.35)", "scale(1.25)") +
        [-48, -18, 28, 67]
          .map((r, i) =>
            piece(
              solid("M7 0 14 -1 19 0 12 1Z"),
              `rotate(${r}deg) scale(.5)`,
              `rotate(${r}deg) scale(1.7)`,
              i * 0.04,
            ),
          )
          .join("")
      );
    case "locks":
      return (
        piece(
          line("M-8 -3v-6a8 8 0 0116 0v5"),
          spent ? "translate(0,0)" : "translate(4px,-12px)",
          spent ? "translate(4px,-12px)" : "translate(0,0)",
        ) +
        piece(line("M-11 -3H11V12H-11Z M0 2v5"), "scale(.84)", "scale(1.08)") +
        [0, 1, 2]
          .map((i) =>
            piece(
              line("M-2 0h4"),
              `translate(${-18 + i * 6}px,12px)`,
              `translate(${-24 + i * 6}px,17px)`,
              i * 0.1,
            ),
          )
          .join("")
      );
    case "trace":
      return [0, 1, 2]
        .map((i) =>
          piece(
            line("M-14 -4a15 15 0 0119-10 M14 4A15 15 0 01-5 14"),
            spent ? "scale(1.65) rotate(-18deg)" : "scale(.4) rotate(-22deg)",
            spent ? "scale(.4) rotate(25deg)" : "scale(1.65) rotate(22deg)",
            i * 0.16,
          ),
        )
        .join("");
    case "buffer":
      return [-1, 0, 1]
        .map((n, i) =>
          piece(
            line("M0 -9 8 -4V4L0 9 -8 4V-4Z"),
            `translate(${n * (spent ? 9 : 24)}px,${spent ? 0 : -6}px)`,
            `translate(${n * (spent ? 24 : 9)}px,${spent ? -6 : 0}px)`,
            i * 0.08,
          ),
        )
        .join("");
    case "mask":
      return [-1, 1]
        .map((n) =>
          piece(
            line(
              n < 0
                ? "M-2 -12 -15 -8 -12 5 -2 12 M-11 -2l6 1"
                : "M2 -12 15 -8 12 5 2 12 M11 -2l-6 1",
            ),
            `translateX(${n * (spent ? 0 : 12)}px)`,
            `translateX(${n * (spent ? 12 : 0)}px)`,
          ),
        )
        .join("");
    case "corruption":
      return [0, 115, 238]
        .map((r, i) =>
          piece(
            line("M0 0 6 -4 12 -3 17 -8") + dot(17, -8, 3) + dot(7, 4, 1.8),
            `rotate(${r}deg) scale(.25)`,
            `rotate(${r}deg) scale(1.23)`,
            i * 0.08,
          ),
        )
        .join("");
    case "fault":
      return (
        piece(
          line("M-19 13 -7 2 -1 4 5 -3 2 -7 18 -15 M6 -4l8 3 6 -4"),
          "scale(.48)",
          "scale(1.3)",
        ) +
        piece(
          line("M-16 10 -11 10 M11 -11h5"),
          "translateX(0)",
          "translateX(5px)",
          0.15,
        )
      );
    case "recovery":
      return [-1, 0, 1]
        .map((n, i) =>
          piece(
            line("M-3 -4 3 4 M3 -4 -3 4"),
            `translate(${n * 17}px,${3 - n * 8}px) scale(.6)`,
            `translate(${n * 8}px,${-n * 3}px) scale(1.1)`,
            i * 0.09,
          ),
        )
        .join("");
    case "strain":
      return piece(
        line("M-24 0h9l4 -6 5 13 5 -22 5 24 6 -12 4 3h10"),
        "scaleX(.35)",
        "scaleX(1.1)",
      );
    case "cash":
      return [0, 1, 2]
        .map((n) =>
          piece(
            line("M-7 0 -3 -6H4L8 0 4 6H-3Z M0 -3v6"),
            `translate(${n * 7 - 7}px,8px) scaleX(.3)`,
            `translate(${n * 8 - 8}px,${-n * 4 - 5}px) scaleX(1)`,
            n * 0.09,
          ),
        )
        .join("");
    case "runtime":
      return (
        piece(
          line("M-10 8a13 13 0 1121 -2 M0 -8v9l6 3"),
          "rotate(-45deg) scale(.8)",
          "rotate(15deg) scale(1.18)",
        ) +
        [0, 1, 2]
          .map((n) =>
            piece(
              line("M0 -15v-4"),
              `rotate(${n * 36}deg)`,
              `rotate(${n * 36 + 35}deg)`,
              n * 0.08,
            ),
          )
          .join("")
      );
    case "replay":
      return [0, 1]
        .map((n) =>
          piece(
            line("M10 -6H-8l5 -5 M-8 -6l5 5 M-10 6H8l-5 5 M8 6l-5 -5"),
            `translateX(${7 + n * 6}px) scale(.7)`,
            `translateX(${-4 - n * 6}px) scale(1)`,
            n * 0.16,
          ),
        )
        .join("");
    case "jam":
      return [-1, 0, 1]
        .map((n, i) =>
          piece(
            line("M-12 0h8m5 0h10"),
            `translate(0,${n * 4}px)`,
            `translate(${n * 10}px,${n * 7}px) skewX(-18deg)`,
            i * 0.06,
          ),
        )
        .join("");
  }
}

export function impact(
  layer: Element,
  el: Element,
  effect: Effect,
  label: string,
  fast: boolean,
) {
  const { x, y } = receiver(el),
    groupEl = group(layer, "signal-arrival");
  groupEl.setAttribute("data-response", effect);
  groupEl.setAttribute(
    "transform",
    `translate(${x} ${y}) scale(${innerWidth < 560 ? 0.73 : 1})`,
  );
  groupEl.style.color = EFFECTS[effect].color;
  groupEl.style.setProperty("--response", fast ? "240ms" : "480ms");
  groupEl.innerHTML = glyph(effect, label.startsWith("−") || label === "Spent");
  if (effect === "damage" && el.matches(".foe")) {
    el
      .querySelector(".daemon-display")
      ?.animate(
        [
          { transform: "translate(0)" },
          { transform: "translate(3px,-1px)", offset: 0.2 },
          { transform: "translate(-1px,0)", offset: 0.62 },
          { transform: "translate(0)" },
        ],
        { duration: fast ? 110 : 220, easing: "ease-out" },
      );
  }
}
