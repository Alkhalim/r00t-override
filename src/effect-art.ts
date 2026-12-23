import { CARD_ART, CARD_EMITTERS, cardEmitterPath, emitterMask } from "./card-emitters.ts";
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
    description: "Changes Trace or the strength of a report.",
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
    description: "Each direct hit gains 1 damage per Fault stack and spends 1 stack.",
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

const PATCH_PART: Partial<Record<string, Effect>> = {
  repeat: "buffer",
  imprint: "mask",
};

export function effectsOf(id: string, patched = false): Effect[] {
  return (Object.keys(CARD_EMITTERS[id].parts) as Effect[]).filter(
    (key) => patched || key !== PATCH_PART[id],
  );
}

let library: SVGDefsElement;
const loaded = new Set<string>();
function register(id: string) {
  if (loaded.has(id)) return;
  if (!library) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ink-library");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    library = document.createElementNS(
      svg.namespaceURI,
      "defs",
    ) as SVGDefsElement;
    svg.append(library);
    document.body.append(svg);
  }
  if (id === "proxyrevolver")
    library.insertAdjacentHTML(
      "beforeend",
      '<clipPath id="revolver-first"><path d="M144 72 151 30H194L199 72 172 86Z"/></clipPath><clipPath id="revolver-second"><path d="M117 91 146 75 171 87 166 125H117Z"/></clipPath>',
    );
  const [w, h] = CARD_EMITTERS[id].size;
  const image = (ref: string, url: string) =>
    `<image id="${ref}" href="./art/${CARD_ART}/${url}.webp" width="${w}" height="${h}"/>`;
  library.insertAdjacentHTML(
    "beforeend",
    effectsOf(id, true)
      .map((k) => {
        const ref = "card-ink-" + id + "-" + k;
        const path = cardEmitterPath(id, k);
        if (emitterMask(id, k) !== k)
          return `<mask id="${ref}-mask" style="mask-type:alpha">${image(ref + "-shape", path)}</mask><rect id="${ref}" width="${w}" height="${h}" fill="${EFFECTS[k].color}" mask="url(#${ref}-mask)"/>`;
        return image(ref, path);
      })
      .join(""),
  );
  loaded.add(id);
}

export function programArt(id: string, patched = false, chamber?: number) {
  register(id);
  const [w, h] = CARD_EMITTERS[id].size;
  const effects = effectsOf(id, patched);
  // Silver currency would otherwise take the same warm ink as the ivory casing.
  const accents = effects
    .filter((key) => key === "cash" || key === PATCH_PART[id] || emitterMask(id, key) !== key)
    .map((key) => `<use class="program-accent" href="#card-ink-${id}-${key}"/>`)
    .join("");
  const registers =
    id === "proxyrevolver"
      ? '<use class="register-dim" href="#card-ink-proxyrevolver-damage"/><use class="register-active" href="#card-ink-proxyrevolver-damage"/>'
      : "";
  return `<svg class="sprite program-art" ${chamber ? `data-chamber="${chamber}"` : ""} viewBox="0 0 ${w} ${h}" data-card="${id}" data-patched="${patched}" data-effects="${effects.join(" ")}" aria-hidden="true" focusable="false"><image class="program-shell" href="./art/${CARD_ART}/${id}.webp" width="${w}" height="${h}"/>${registers}${accents}</svg>`;
}

/** Play only the ink from the component that supplied this effect. */
export function lightArt(svg: SVGSVGElement, key: Effect) {
  if (!svg.dataset.effects?.split(" ").includes(key)) return;
  const id = svg.dataset.card!;
  let pixel = CARD_EMITTERS[id].parts[key]!;
  if (id === "proxyrevolver" && key === "damage") {
    if (svg.dataset.chamber === "1") pixel = [171, 60];
    if (svg.dataset.chamber === "2") pixel = [145, 100];
  }
  if (!svg.querySelector('[data-lit="' + key + '"]'))
    svg.insertAdjacentHTML(
      "beforeend",
      `<use class="lit-detail" data-lit="${key}" href="#card-ink-${id}-${key}" style="--pigment:${EFFECTS[key].color}"/>`,
    );
  const matrix = svg.getScreenCTM();
  if (matrix) return new DOMPoint(...pixel).matrixTransform(matrix);
}
