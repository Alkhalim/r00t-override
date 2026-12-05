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
  mounted = root.querySelector<HTMLElement>(".patch-rack");
  if (!mounted) return;
  resize = new ResizeObserver(schedule);
  mounted
    .querySelectorAll(".queuegrid,.receiver,.qslot,.in-row")
    .forEach((n) => resize!.observe(n));
  resize.observe(mounted);
  drawPatchCables();
}
function plug(x: number, y: number, dir: number, size: number, gauge: number) {
  return (
    '<g class="plug" transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    dir * size +
    " " +
    gauge +
    ')"><path fill="#181522" stroke="#090a0f" stroke-width="2" d="M-2 -3H6L8 -6H17V-4H23V4H17V6H8L6 3H-2Z"/><path fill="currentColor" d="M-3 -2.8H6L8 -5H16L18 -2.8H25V2.8H18L16 4.8H8L6 2.8H-3Z"/><path fill="none" stroke="#12131b" stroke-width=".9" d="M10 -3l2 7m0 -7l2 7m0 -7l2 7"/><path fill="none" stroke="#fff6d8" stroke-width="1.1" d="M0 -2h5m3 -3h8"/></g>'
  );
}
export function drawPatchCables() {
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
  programs.forEach((src) => {
    const uid = src.dataset.queueUid!;
    const from = src.querySelector(".jack")!,
      to = mounted!.querySelector('[data-input="' + uid + '"] .jack')!;
    const [x, y] = pos(from),
      [X, Y] = pos(to);
    const heavy = src.dataset.cost === "2";
    const span = X - x,
      sz = Math.min(heavy ? 1.58 : 1.3, span / 85),
      gauge = heavy ? 1.84 : 1.3,
      a = x + 19 * sz,
      b = X - 19 * sz,
      mid = (a + b) / 2;
    const bend = Math.min(12, Math.max(3, span * 0.06)),
      m = (y + Y) * 0.5 + bend;
    const d =
      "M " +
      x +
      " " +
      y +
      " L " +
      a +
      " " +
      y +
      " C " +
      (a + (b - a) * 0.23) +
      " " +
      y +
      " " +
      (mid - (b - a) * 0.18) +
      " " +
      m +
      " " +
      mid +
      " " +
      m +
      " S " +
      (b - (b - a) * 0.2) +
      " " +
      Y +
      " " +
      b +
      " " +
      Y +
      " L " +
      X +
      " " +
      Y;
    let g = svg.querySelector<SVGGElement>('[data-wire="' + uid + '"]');
    if (!g) {
      g = document.createElementNS(ns, "g");
      g.dataset.wire = uid;
      g.dataset.kind = src.dataset.kind;
      g.dataset.cost = src.dataset.cost;
      svg.append(g);
    }
    if (g.dataset.route === d) return;
    g.dataset.route = d;
    g.innerHTML =
      '<path d="' +
      d +
      '" stroke="#06070c" stroke-width="' +
      (heavy ? 16 : 11) +
      '" transform="translate(0 1)"/><path class="sheath" d="' +
      d +
      '" stroke="currentColor" stroke-width="' +
      (heavy ? 12.6 : 7.6) +
      '"/><path d="' +
      d +
      '" stroke="#07060a" stroke-width="1.3" opacity=".4" transform="translate(0 ' +
      (heavy ? 4 : 2) +
      ')"/><path d="' +
      d +
      '" stroke="#fff4de" stroke-width="1.2" opacity=".74" transform="translate(0 ' +
      (heavy ? -3.5 : -1.6) +
      ')"/><path class="wire-signal" d="' +
      d +
      '" pathLength="100"/>' +
      plug(x, y, 1, sz, gauge) +
      plug(X, Y, -1, sz, gauge);
  });
}
export function pulsePatch(
  root: HTMLElement,
  uid: number,
  active: boolean,
  fast: boolean,
) {
  const wire = root.querySelector<SVGGElement>('[data-wire="' + uid + '"]');
  if (!wire) return;
  wire.style.setProperty("--transit", fast ? "190ms" : "380ms");
  for (const el of [
    wire,
    root.querySelector('[data-input="' + uid + '"]'),
    root.querySelector('[data-hand-uid="' + uid + '"]'),
  ]) {
    el?.classList.toggle("transmitting", active);
    if (!active) el?.classList.add("sent");
  }
}
