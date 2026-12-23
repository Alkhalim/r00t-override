import { motionScale } from "./screen-flow.ts";

// Every connected program owns one input on the execution block. A two-slot
// program still has just one cable. Socket centers are measured in SVG units.
const ns = "http://www.w3.org/2000/svg";
let mounted: HTMLElement | null = null;
let resize: ResizeObserver | undefined;
let pending = 0;
function schedule() {
  if (!pending)
    pending = requestAnimationFrame(() => {
      pending = 0;
      drawPatchCables();
    });
}
export function mountPatchBay(root: HTMLElement) {
  resize?.disconnect();
  const previous = Array.from(
    mounted?.querySelectorAll<HTMLElement>(".qslot.filled") ?? [],
    (el) => el.dataset.queueUid,
  );
  mounted = root.querySelector<HTMLElement>(".patch-rack");
  if (!mounted) return;
  resize = new ResizeObserver(schedule);
  mounted
    .querySelectorAll(".queuegrid,.receiver,.qslot,.in-row")
    .forEach((n) => resize!.observe(n));
  resize.observe(mounted);
  drawPatchCables(previous);
}
// Paint shared fittings once. All dimensions below are local to the socket
// centre, so a mirrored connector and a moving one have the same contact point.
const fittings = `<defs>
  <linearGradient id="bay-prism">
    <stop stop-color="#aa79ff" stop-opacity="0"/>
    <stop offset=".24" stop-color="#bc74ff"/><stop offset=".43" stop-color="#ff89bc"/>
    <stop offset=".58" stop-color="#ffe692"/><stop offset=".73" stop-color="#80ffca"/>
    <stop offset=".9" stop-color="#65dfff"/><stop offset="1" stop-color="#fff"/>
  </linearGradient>
  <linearGradient id="bay-metal" x2="0" y2="1">
    <stop stop-color="#29283a"/><stop offset=".12" stop-color="#9295a0"/>
    <stop offset=".24" stop-color="#fff1d7"/><stop offset=".4" stop-color="#b1afad"/>
    <stop offset=".55" stop-color="#555563"/><stop offset=".78" stop-color="#242432"/>
    <stop offset=".94" stop-color="#777588"/><stop offset="1" stop-color="#383241"/>
  </linearGradient>
  <linearGradient id="bay-rubber" x2="0" y2="1">
    <stop stop-color="#171825"/><stop offset=".22" stop-color="#515260"/>
    <stop offset=".44" stop-color="#2c2e3e"/><stop offset=".85" stop-color="#0a0c15"/>
    <stop offset="1" stop-color="#373345"/>
  </linearGradient>
  <linearGradient id="bay-sleeve" x2="0" y2="1">
    <stop stop-color="#090510" stop-opacity=".34"/>
    <stop offset=".25" stop-color="#fff" stop-opacity=".46"/>
    <stop offset=".45" stop-color="#fff" stop-opacity="0"/>
    <stop offset=".82" stop-color="#0c0b15" stop-opacity=".6"/>
    <stop offset="1" stop-color="#120c19" stop-opacity=".22"/>
  </linearGradient>
  <pattern id="bay-braid" width="6" height="6" patternUnits="userSpaceOnUse">
    <path d="M-3 3 3 -3M0 6 6 0M3 9 9 3" stroke="#0b0714" stroke-width="1.55" opacity=".54"/>
    <path d="M-3 3 3 9M0 0 6 6M3 -3 9 3" stroke="#fff6e0" stroke-width=".85" opacity=".42"/>
  </pattern>
  <g id="bay-plug">
    <path d="M-4 -4H5L8 -8H22L25 -6.5H31L36 -5H41V5H36L31 6.5H25L22 8H8L5 4H-4Z" stroke="#060512" stroke-width="2" fill="url(#bay-rubber)"/>
    <rect x="-4.5" y="-4.1" width="12" height="8.2" rx="1.5" fill="url(#bay-metal)"/>
    <path d="M-1 -4V4M4 -4V4" stroke="#262432" stroke-width="1.4"/>
    <rect x="6" y="-7" width="4" height="14" rx="1.2" fill="url(#bay-metal)"/>
    <rect x="10" y="-7" width="12.5" height="14" rx="1.3" fill="currentColor"/>
    <rect x="10" y="-7" width="12.5" height="14" rx="1.3" fill="url(#bay-sleeve)"/>
    <path d="M11 -7V7M21 -7V7" stroke="#251c29" opacity=".6"/>
    <path d="M12 -2H20V2H12Z" fill="#0c0f18"/>
    <path d="M13 0H19" stroke="currentColor" stroke-width="1.65"/>
    <rect x="22" y="-7.5" width="3.3" height="15" rx=".8" fill="url(#bay-metal)"/>
    <path d="M27 -6V6M30 -6V6M33 -5V5M36 -5V5" stroke="#090a11" stroke-width="1.7"/>
    <rect x="38" y="-5.3" width="3.1" height="10.6" rx=".7" fill="currentColor"/>
    <rect x="38" y="-5.3" width="3.1" height="10.6" rx=".7" fill="url(#bay-sleeve)"/>
  </g>
</defs>`;

function plug(x: number, y: number, dir: number, size: number, gauge: number) {
  return `<g class="plug" transform="translate(${x} ${y}) scale(${dir * size} ${gauge})"><use href="#bay-plug"/><path class="plug-led" d="M13 0H19" stroke-width="1.7" stroke="#fff"/></g>`;
}

function jacket(d: string, heavy: boolean) {
  const w = heavy ? 14 : 9;
  const stroke = (
    color: string,
    width: number,
    dy: number,
    opacity: number,
    name = "",
  ) =>
    `<path class="${name}" d="${d}" stroke="${color}" stroke-width="${width}" transform="translate(0 ${dy})" opacity="${opacity}"/>`;
  return [
    stroke("#03040a", w + 4, 1.6, 0.74),
    stroke("#060813", w + 2.5, 0, 1),
    stroke("currentColor", w, 0, 1, "sheath"),
    stroke("#0a0a1b", w * 0.7, w * 0.15, 0.39),
    stroke("url(#bay-braid)", w - 0.6, 0, 1),
    stroke("#0f0d23", 1.8, w * 0.34, 0.48),
    stroke("#fff8ec", 1.1, -w * 0.32, 0.65),
    stroke("currentColor", heavy ? 3.8 : 2, 0, 0.95),
    stroke("#fff9df", heavy ? 1.4 : 0.8, -0.4, 0.62),
    `<path class="wire-signal signal-tail" d="${d}" pathLength="100"/><path class="wire-signal" d="${d}" pathLength="100"/>`,
  ].join("");
}
export function drawPatchCables(previous?: (string | undefined)[]) {
  if (!mounted?.isConnected) return;
  const svg = mounted.querySelector<SVGSVGElement>(".patch-cables")!;
  const rect = svg.getBoundingClientRect();
  if (rect.width < 1) return;
  svg.setAttribute("viewBox", "0 0 " + rect.width + " " + rect.height);
  const pos = (n: Element) => {
    const b = n.getBoundingClientRect();
    return [b.left + b.width / 2 - rect.left, b.top + b.height / 2 - rect.top];
  };
  const programs = mounted.querySelectorAll<HTMLElement>(".qslot.filled");
  if (!svg.firstElementChild) svg.innerHTML = fittings;
  programs.forEach((src, i) => {
    const uid = src.dataset.queueUid!;
    const from = src.querySelector(".jack")!,
      to = mounted!.querySelector('[data-input="' + uid + '"] .jack')!;
    const [x, y] = pos(from),
      [X, Y] = pos(to);
    const heavy = src.dataset.cost === "2";
    const span = X - x,
      sz = Math.min(heavy ? 1.14 : 1, span / 132),
      gauge = heavy ? 1.33 : 1,
      a = x + 38 * sz,
      b = X - 38 * sz,
      length = b - a;
    // Straight strain relief on both ends, with a little more slack in the
    // middle leads. Pulling a plug vertically takes up some of that slack.
    const slack =
      Math.min(14, span * 0.047) *
      (heavy ? 0.77 : [0.86, 1, 0.87, 0.67][i] ?? 0.86);
    const sag = Math.max(1, slack - Math.abs(Y - y) * 0.25);
    const mid = a + length * (i % 2 ? 0.55 : 0.46);
    const drop = (y + Y) / 2 + sag;
    const route = (height: number) =>
      `M ${x} ${y} H ${a} C ${a + length * 0.17} ${y} ${mid - length * 0.21} ${height} ${mid} ${height} S ${b - length * 0.17} ${Y} ${b} ${Y} H ${X}`;
    const d = route(drop);
    let g = svg.querySelector<SVGGElement>('[data-wire="' + uid + '"]');
    if (!g) {
      g = document.createElementNS(ns, "g");
      g.dataset.wire = uid;
      g.dataset.kind = src.dataset.kind;
      g.dataset.cost = src.dataset.cost;
      svg.append(g);
    }
    if (src.classList.contains("dragging") && g !== svg.lastElementChild)
      svg.append(g);
    if (g.dataset.route === d) return;
    g.dataset.route = d;
    g.innerHTML =
      jacket(d, heavy) + plug(x, y, 1, sz, gauge) + plug(X, Y, -1, sz, gauge);
    // Only the free section settles. Drag and resize redraws follow the
    // actual socket positions immediately and never start a second bounce.
    if (
      previous &&
      previous[i] !== uid &&
      motionScale() &&
      CSS.supports("d", 'path("M0 0H1")')
    ) {
      const frames = [-0.55, 0.22, -0.08, 0].map((offset) => ({
        d: `path("${route(drop + sag * offset)}")`,
        easing: "ease-in-out",
      }));
      const duration = (heavy ? 490 : 380) * motionScale();
      g.querySelectorAll(":scope > path").forEach((path) =>
        path.animate(frames, { duration }),
      );
    }
  });
}
// Use the measured route, including the straight runs into both jacks.
function prismPulse(wire: SVGGElement, fast: boolean) {
  const pulse = document.createElementNS(ns,"g");
  pulse.classList.add("prism-pulse");
  const width = Math.min(1, wire.querySelector<SVGPathElement>(".sheath")!.getTotalLength()/245);
  const height = wire.dataset.cost === "2" ? 1.34 : 1;
  pulse.innerHTML = `<g transform="scale(${width} ${height})">
    <path d="M-78 0L-18 -5 1 -3 8 0 1 3 -18 5Z" fill="url(#bay-prism)"/>
    <path d="M-57 -6L-8 -8 -2 -5 -40 -4ZM-51 8L-11 5 -4 7 -25 9Z" fill="url(#bay-prism)" opacity=".83"/>
    <path d="M-41 0L-4 -1 0 -12 3 -2 17 0 3 2 0 12 -4 1Z" fill="#ffffec"/>
  </g>`;
  const travel = document.createElementNS(ns,"animateMotion");
  travel.setAttribute("path",wire.dataset.route!);
  travel.setAttribute("rotate","auto");
  travel.setAttribute("dur",fast ? "190ms" : "380ms");
  travel.setAttribute("begin","indefinite");
  travel.setAttribute("fill","freeze");
  pulse.append(travel);
  wire.append(pulse);
  travel.beginElement();
}

export function pulsePatch(
  root: HTMLElement,
  uid: number,
  active: boolean,
  fast: boolean,
  foil = false,
) {
  const wire = root.querySelector<SVGGElement>('[data-wire="' + uid + '"]');
  if (!wire) return;
  wire.style.setProperty("--transit", fast ? "190ms" : "380ms");
  wire.querySelector(".prism-pulse")?.remove();
  if (active && foil) prismPulse(wire, fast);
  for (const el of [
    wire,
    root.querySelector('[data-input="' + uid + '"]'),
    root.querySelector('[data-hand-uid="' + uid + '"]'),
  ]) {
    el?.classList.toggle("transmitting", active);
    if (!active) el?.classList.add("sent");
  }
}
