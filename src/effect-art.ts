// Gameplay colors are applied to the sprite at display time. Coordinates refer
// to the original drawing so lighting stays on the same part in every view.
export const EFFECTS = {
  damage: {
    label: "Direct damage",
    color: "#ff5e4d",
    name: "Vermilion",
    description: "A direct hit to Daemon Integrity.",
  },
  locks: {
    label: "Locks",
    color: "#ffca45",
    name: "Amber",
    description: "Opens gate locks.",
  },
  trace: {
    label: "Trace & reports",
    color: "#fa52ac",
    name: "Magenta",
    description: "Changes partial Trace or the strength of a report.",
  },
  buffer: {
    label: "Buffer",
    color: "#58a9ff",
    name: "Blue",
    description: "Gains or spends protection against damage.",
  },
  mask: {
    label: "Mask",
    color: "#ab79ff",
    name: "Violet",
    description: "Gains or spends cover against reports.",
  },
  corruption: {
    label: "Corruption",
    color: "#abe447",
    name: "Acid green",
    description: "Applies, spreads, triggers or consumes Corruption.",
  },
  fault: {
    label: "Fault",
    color: "#ff933d",
    name: "Orange",
    description: "Marks a Daemon to take bonus damage.",
  },
  recovery: {
    label: "Recovery",
    color: "#4adcb1",
    name: "Jade",
    description: "Heals the runner’s Strain.",
  },
  strain: {
    label: "Strain cost",
    color: "#ff8a93",
    name: "Rose",
    description: "Adds Strain or changes its cost.",
  },
  cash: {
    label: "E-cash",
    color: "#e2e8ef",
    name: "Silver",
    description: "Earns run currency.",
  },
  runtime: {
    label: "Runtime",
    color: "#4ddfe3",
    name: "Turquoise",
    description: "Spends or extends an installed Driver’s Runtime.",
  },
  replay: {
    label: "Replay",
    color: "#8395ff",
    name: "Periwinkle",
    description: "Repeats a preceding Command.",
  },
  jam: {
    label: "Jam",
    color: "#e7ee6b",
    name: "Sulfur yellow",
    description: "Cancels a Daemon’s action.",
  },
} as const;
export type Effect = keyof typeof EFFECTS;
type Paint = Effect | `?${Effect}`;
type Area = readonly [Paint, number, number, number, number, number?];
type Lighting = {
  size: readonly [number, number];
  areas: readonly Area[];
  backlit?: readonly Effect[];
};
// x, y, horizontal and vertical radii, optional angle. Units are percent of
// the source drawing. A '?' illuminates that detail only on a patched card.
// Dark linework needs a brighter shadow floor where it represents an active signal.
// prettier-ignore
const LIGHTING: Record<string, Lighting> = {
  crack: { size: [210, 245], areas: [["locks", 52, 28, 57, 42], ["damage", 52, 56, 70, 17, -16]] },
  ram: { size: [254, 174], areas: [["damage", 67, 48, 42, 60]] },
  jab: { size: [240, 245], areas: [["damage", 49, 51, 84, 19, -46]] },
  brace: { size: [254, 208], areas: [["buffer", 52, 19, 75, 29, -15], ["buffer", 45, 76, 63, 21]] },
  mask: { size: [223, 245], areas: [["mask", 77, 51, 45, 49]] },
  repeat: { size: [254, 231], areas: [["replay", 53, 53, 64, 41, -41], ["?buffer", 83, 63, 24, 48]] },
  lever: { size: [254, 200], areas: [["locks", 53, 60, 64, 39]] },
  audit: { size: [240, 245], areas: [["locks", 33, 72, 44, 31, -32], ["mask", 55, 46, 40, 22, -41], ["damage", 83, 15, 20, 24]] },
  filing: { size: [242, 245], areas: [["locks", 47, 60, 66, 40, -32]] },
  mandate: { size: [250, 245], areas: [["locks", 23, 48, 30, 55, 18], ["mask", 65, 23, 37, 25, 21], ["cash", 63, 61, 24, 38, 25]] },
  indemnity: { size: [254, 223], areas: [["mask", 49, 28, 70, 44], ["buffer", 51, 73, 28, 43]] },
  splice: { size: [254, 213], areas: [["mask", 47, 46, 74, 23, 38], ["buffer", 52, 51, 82, 22, -38]] },
  overprint: { size: [254, 240], areas: [["locks", 42, 48, 46, 65, 13]] },
  counterfeit: { size: [250, 245], areas: [["mask", 33, 46, 39, 61], ["cash", 78, 55, 30, 46]] },
  mark: { size: [254, 241], areas: [["fault", 52, 51, 85, 33, -39]] },
  burst: { size: [254, 210], areas: [["damage", 56, 53, 64, 46]] },
  slug: { size: [254, 230], areas: [["damage", 54, 48, 40, 60, -27]] },
  harness: { size: [254, 234], areas: [["buffer", 30, 50, 42, 65]] },
  spore: { size: [254, 235], areas: [["corruption", 46, 54, 64, 60, -31]] },
  culture: { size: [254, 199], areas: [["damage", 74, 46, 38, 34, -24], ["recovery", 31, 69, 44, 31, -25]] },
  biopsy: { size: [254, 232], areas: [["corruption", 21, 82, 33, 25, -37]] },
  sutures: { size: [254, 206], backlit: ["buffer"], areas: [["buffer", 49, 53, 80, 31, -26], ["recovery", 53, 49, 32, 18, -34]] },
  dividend: { size: [254, 185], areas: [["locks", 30, 53, 43, 55], ["cash", 76, 49, 39, 51]] },
  discharge: { size: [254, 241], areas: [["runtime", 21, 51, 27, 60], ["damage", 65, 52, 57, 48]] },
  quietoffice: { size: [189, 245], areas: [["mask", 47, 47, 41, 61]] },
  loopdeck: { size: [254, 140], areas: [["locks", 48, 55, 76, 28, 8]] },
  rangefinder: { size: [236, 245], areas: [["damage", 54, 47, 31, 57, 27]] },
  residue: { size: [254, 211], areas: [["corruption", 56, 65, 64, 41, 18]] },
  plate: { size: [254, 190], areas: [["buffer", 50, 27, 61, 47]] },
  limiter: { size: [254, 230], areas: [["strain", 50, 48, 36, 62]] },
  wash: { size: [247, 245], areas: [["trace", 47, 55, 68, 39, 41]] },
  cutout: { size: [254, 162], areas: [["trace", 64, 48, 32, 51], ["damage", 28, 52, 39, 36]] },
  echo: { size: [254, 222], areas: [["locks", 32, 42, 35, 62, 32]] },
  forkshot: { size: [210, 245], areas: [["damage", 52, 45, 58, 51]] },
  caustic: { size: [254, 240], areas: [["corruption", 66, 47, 51, 66, 26]] },
  bloodkey: { size: [254, 112], areas: [["locks", 40, 53, 52, 29], ["strain", 82, 43, 26, 48]] },
  proxy: { size: [254, 203], areas: [["locks", 45, 35, 56, 39, -14], ["mask", 68, 75, 60, 26, 6]] },
  afterimage: { size: [254, 220], areas: [["buffer", 29, 47, 38, 57, 21], ["locks", 74, 45, 38, 48, 23]] },
  pierce: { size: [254, 185], areas: [["damage", 50, 48, 75, 14, 2]] },
  graft: { size: [248, 245], areas: [["recovery", 75, 30, 44, 43, -36], ["trace", 25, 79, 42, 26, -41]] },
  relaykey: { size: [254, 245], areas: [["locks", 48, 47, 45, 48], ["trace", 78, 39, 34, 47]] },
  blackout: { size: [254, 214], areas: [["jam", 30, 46, 42, 63], ["locks", 77, 54, 44, 22, -6]] },
  hotwire: { size: [254, 220], areas: [["locks", 12, 35, 23, 46], ["damage", 86, 31, 24, 43], ["trace", 50, 44, 34, 22]] },
  imprint: { size: [247, 245], areas: [["replay", 56, 48, 59, 59], ["?mask", 75, 43, 32, 49]] },
  respire: { size: [254, 234], areas: [["recovery", 53, 52, 56, 52]] },
  deadair: { size: [254, 233], backlit: ["trace"], areas: [["trace", 54, 19, 66, 29]] },
  executioner: { size: [253, 245], backlit: ["locks", "damage"], areas: [["damage", 48, 48, 19, 67], ["locks", 72, 52, 43, 24, -14]] },
  settlement: { size: [254, 233], areas: [["mask", 24, 66, 25, 35], ["damage", 78, 61, 25, 42]] },
  retainer: { size: [157, 245], areas: [["mask", 50, 25, 39, 35], ["runtime", 51, 74, 37, 37]] },
  backbeat: { size: [254, 159], areas: [["damage", 47, 64, 63, 37, -9]] },
  sideband: { size: [254, 131], areas: [["damage", 43, 50, 57, 41], ["mask", 82, 27, 34, 32, -24]] },
  salvage: { size: [218, 245], areas: [["damage", 52, 39, 53, 47], ["cash", 48, 84, 59, 22]] },
  smoke: { size: [254, 208], areas: [["mask", 37, 48, 47, 56], ["damage", 78, 56, 40, 33]] },
  harvest: { size: [248, 245], areas: [["corruption", 35, 23, 43, 26, -27], ["recovery", 29, 66, 28, 47, 25], ["damage", 77, 74, 31, 39]] },
  bloom: { size: [254, 174], areas: [["corruption", 54, 58, 66, 50]] },
  escrow: { size: [254, 228], areas: [["locks", 50, 18, 42, 25], ["mask", 54, 60, 30, 43]] },
  ghostbeat: { size: [254, 172], backlit: ["locks"], areas: [["locks", 24, 61, 41, 46], ["damage", 76, 48, 32, 53]] },
  spotweld: { size: [239, 245], areas: [["damage", 49, 54, 25, 34, -24], ["fault", 75, 72, 43, 30, 30]] },
  mitosis: { size: [254, 172], areas: [["corruption", 58, 48, 68, 46]] },
  shutter: { size: [254, 231], areas: [["buffer", 45, 38, 59, 46], ["locks", 55, 57, 31, 35]] },
  pullfuse: { size: [233, 245], areas: [["runtime", 53, 29, 28, 48, 26], ["locks", 51, 76, 58, 29]] },
  groundwire: { size: [192, 245], areas: [["buffer", 46, 32, 42, 36, 8], ["mask", 52, 77, 51, 40]] },
  splitwave: { size: [254, 202], areas: [["damage", 25, 44, 44, 57, -13], ["fault", 80, 61, 31, 51, 7]] },
};
export function effectsOf(id: string, patched = false): Effect[] {
  return [
    ...new Set(
      LIGHTING[id].areas
        .filter(([k]) => patched || !k.startsWith("?"))
        .map(([k]) => k.replace(/^\?/, "") as Effect),
    ),
  ];
}

let library: SVGDefsElement | undefined;
const sprites = new Set<string>();

function paletteFilter(key: Effect, backlit = false) {
  const color = EFFECTS[key].color;
  // Drive the hue from the painted light and preserve etched white highlights.
  const channels = ["R", "G", "B"]
    .map((channel, i) => {
      const value = parseInt(color.slice(1 + i * 2, 3 + i * 2), 16) / 255;
      const ramp = [
        backlit ? 0.37 * value : 0.01,
        (backlit ? 0.49 : 0.19) * value,
        (backlit ? 0.63 : 0.47) * value,
        0.76 * value,
        0.96 * value,
        value + 0.16 * (1 - value),
        value + 0.52 * (1 - value),
        0.94 + 0.06 * value,
      ];
      return `<feFunc${channel} type="table" tableValues="${ramp.map((n) => n.toFixed(3)).join(" ")}"/>`;
    })
    .join("");
  return `<filter id="ink-${key}${backlit ? "-lit" : ""}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".31 .45 .24 0 0 .31 .45 .24 0 0 .31 .45 .24 0 0 0 0 0 1 0"/><feComponentTransfer>${channels}</feComponentTransfer></filter>`;
}
function artLibrary() {
  if (library) return library;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "ink-library");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.innerHTML = `<defs><filter id="ink-material" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".43"/></filter>
  <radialGradient id="ink-feather"><stop offset="0" stop-color="white"/><stop offset=".56" stop-color="white"/><stop offset=".8" stop-color="white" stop-opacity=".87"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
  ${(Object.keys(EFFECTS) as Effect[]).map((key) => paletteFilter(key)).join("")}</defs>`;
  document.body.append(svg);
  library = svg.querySelector("defs")!;
  return library;
}

function defineDrawing(id: string, patched: boolean) {
  const {
    size: [w, h],
    areas,
    backlit,
  } = LIGHTING[id];
  const variant = patched && areas.some(([key]) => key.startsWith("?"));
  const ref = "program-" + id + (variant ? "-patch" : "");
  if (sprites.has(ref)) return ref;
  const defs = artLibrary(),
    source = "source-" + id;
  if (!document.getElementById(source)) {
    defs.insertAdjacentHTML(
      "beforeend",
      `<image id="${source}" href="./art/cards/${id}.webp" width="100" height="100" preserveAspectRatio="none"/>`,
    );
  }
  const scale = `scale(${w / 100} ${h / 100})`;
  let layers = `<use href="#${source}" filter="url(#ink-material)"/>`;
  for (const key of effectsOf(id, patched)) {
    const mask = ref + "-" + key;
    const painted = areas
      .filter(([k]) => k === key || (patched && k === "?" + key))
      .map(
        ([, x, y, rx, ry, angle = 0]) =>
          `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${angle} ${x} ${y})" fill="url(#ink-feather)"/>`,
      )
      .join("");
    defs.insertAdjacentHTML(
      "beforeend",
      `<mask id="${mask}" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="100" height="100" style="mask-type:alpha">${painted}</mask>`,
    );
    const lit = backlit?.includes(key),
      filter = `ink-${key}${lit ? "-lit" : ""}`;
    if (lit && !document.getElementById(filter))
      defs.insertAdjacentHTML("beforeend", paletteFilter(key, true));
    defs.insertAdjacentHTML(
      "beforeend",
      `<g id="${mask}-detail"><use href="#${source}" filter="url(#${filter})" mask="url(#${mask})"/></g>`,
    );
    layers += `<use href="#${mask}-detail"/>`;
  }
  defs.insertAdjacentHTML(
    "beforeend",
    `<g id="${ref}" transform="${scale}">${layers}</g>`,
  );
  sprites.add(ref);
  return ref;
}

// Inline SVG can reference the original local WebP directly, including when
// the game opens from file://. Color rendering requires no pixel readback.
export function programArt(id: string, patched = false) {
  const [w, h] = LIGHTING[id].size,
    ref = defineDrawing(id, patched);
  return `<svg class="sprite program-art" viewBox="0 0 ${w} ${h}" data-card="${id}" data-effects="${effectsOf(id, patched).join(" ")}" aria-hidden="true" focusable="false"><use href="#${ref}"/></svg>`;
}

/** Illuminate the original painted layer and return its position on screen. */
export function lightArt(svg: SVGSVGElement, key: Effect) {
  const id = svg.dataset.card!;
  if (!svg.dataset.effects?.split(" ").includes(key)) return;
  const area = LIGHTING[id].areas.find(([k]) => k === key || k === "?" + key)!;
  const [w, h] = LIGHTING[id].size;
  const ref = svg.querySelector("use")!.getAttribute("href");
  if (!svg.querySelector('[data-lit="' + key + '"]')) {
    svg.insertAdjacentHTML(
      "beforeend",
      `<use class="lit-detail" data-lit="${key}" href="${ref}-${key}-detail" transform="scale(${w / 100} ${h / 100})" style="--pigment:${EFFECTS[key].color}"/>`,
    );
  }
  const screen = svg.getScreenCTM();
  if (screen)
    return new DOMPoint(
      (w * area[1]) / 100,
      (h * area[2]) / 100,
    ).matrixTransform(screen);
}
