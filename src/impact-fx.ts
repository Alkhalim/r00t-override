import { EFFECTS } from "./effect-art.ts";
import { motionScale } from "./screen-flow.ts";

// All overlays live in the affected component, never the document body.
// Removing the board on skip or navigation also removes any unfinished effect.
function overlay(parent: Element, name: string, duration: number) {
  const box = document.createElement("span");
  box.className = "combat-overlay " + name;
  box.setAttribute("aria-hidden", "true");
  box.style.setProperty("--life", duration * motionScale() + "ms");
  parent.append(box);
  const remove = (e: AnimationEvent) => {
    if (e.target === box) box.remove();
  };
  box.addEventListener("animationend", remove);
  box.addEventListener("animationcancel", remove);
  return box;
}

export function integrityFX(el: HTMLElement, amount: number, killed: boolean, color: string) {
  const stage = el.querySelector(".daemon-stage");
  const shell = stage?.querySelector(".daemon-shell");
  if (!stage || !shell || !motionScale()) return;
  const heavy = amount >= 4;
  // Match the exact family pose that received the hit.
  const fx = overlay(stage.querySelector(".daemon-carrier") ?? stage, killed ? "disconnect" : heavy ? "rupture" : "graze",
    killed ? 590 : heavy ? 395 : 270);
  fx.style.color = color;
  // Split the actual shell into interleaved bands. Keep the emitter and
  // scan layers on the original drawing so they stay aligned on a hit.
  if (heavy || killed) {
    const slices = killed ? 11 : 5;
    const paint = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    paint.setAttribute("viewBox", "0 0 100 100");
    for (let i = 0; i < slices; i++) {
      const strip = shell.cloneNode(false) as SVGImageElement;
      strip.setAttribute("class", "data-strip");
      strip.style.clipPath = `inset(${100*i/slices}% 0 ${100*(slices-i-1)/slices}% 0)`;
      strip.style.setProperty("--dx", (i%2 ? -1 : 1) * (killed ? 13 + i*7%22 : 4 + i%3) + "px");
      strip.style.setProperty("--dy", killed ? (i-5)*1.6+"px" : "0px");
      strip.style.setProperty("--lag", String((5*i%7)*.016));
      paint.append(strip);
    }
    fx.append(paint);
  }
  fx.insertAdjacentHTML("beforeend", '<i class="carrier-cut"></i>');
}

export function lockFX(gate: Element, left: number, previous: number) {
  if (previous <= left || !motionScale()) return;
  const locks = gate.querySelectorAll<HTMLElement>(".locksegments i");
  const step = Math.min(54, 168 / (previous-left));
  locks.forEach((lock, i) => {
    if (i < left || i >= previous) return;
    const shard = document.createElement("b");
    shard.className = "lock-pop";
    shard.setAttribute("aria-hidden", "true");
    shard.style.setProperty("--lag", (previous-i-1)*step*motionScale()+"ms");
    lock.append(shard);
    shard.addEventListener("animationend", () => shard.remove(), {once:true});
  });
  const fx = overlay(gate, left ? "gate-tick" : "gate-open", left ? 345 : 580);
  fx.style.color = EFFECTS.locks.color;
}

export function feedbackFX(app: HTMLElement, mode: "ping" | "trace" | "strain" | "recovery") {
  const pane = app.querySelector(".runner-pane");
  if (!pane || !motionScale()) return;
  const fx = overlay(pane, "feedback-" + mode, mode === "ping" ? 615 : 450);
  fx.style.color = EFFECTS[mode === "ping" ? "trace" : mode].color;
  if (mode === "ping" || mode === "trace") {
    fx.innerHTML = `<svg viewBox="0 0 180 140" fill="none" stroke="currentColor">
      <g class="trace-finder"><circle cx="79" cy="64" r="44" stroke-dasharray="27 4 2 4"/>
      <circle cx="79" cy="64" r="39" stroke-width="2" stroke-dasharray=".8 6"/>
      <path d="M79 9v20m0 70v20M24 64h20m70 0h20"/></g>
      ${mode === "ping" ? '<path class="triangulate" d="M79 9 31 96H127Z M31 96 79 64 127 96 M79 9V64"/>' : ""}
    </svg>`;
  }
  if (mode === "strain") {
    pane.querySelector("img")?.animate([
      {transform:"translateX(0)"}, {transform:"translateX(-5px)",offset:.14},
      {transform:"translateX(2px)",offset:.38}, {transform:"translateX(0)"}
    ], {duration:255*motionScale(), easing:"ease-out"});
  }
}

export function verdictFX(board: HTMLElement, lost: boolean) {
  const fx = overlay(board, "verdict-bus", 1200);
  fx.style.color = "var(--verdict-color)";
  fx.innerHTML = `<svg viewBox="0 0 1000 200" preserveAspectRatio="none" fill="none" stroke="currentColor">
    ${[false,true].map(flip => `<g transform="${flip ? "translate(1000 0) scale(-1 1)" : ""}">
      ${[0,1,2,3].map(i=>`<path pathLength="1" style="--row:${i}" d="M0 ${42+i*10} H${155+i*24} l86 86 H490" />`).join("")}
    </g>`).join("")}</svg>`;
  if (lost) fx.classList.add("severed");
}
