import { FOES, type Family } from "./content.ts";
import { DAEMON_ART } from "./daemon-emitters.ts";

// The family describes the program's role. Its individual intent still
// determines the effect color and which painted region lights up.
export const FAMILIES = {
  signal: {
    name: "Signal", focus: "Tracking", color: "#59f7aa", example: "spotter",
    tip: "These programs tag you or report your position. Save Mask for the strongest report.",
    icon: "M2 12h2m2-5v10M10 3v18M14 7v10M18 5v14M22 10v4",
    scan: '<path d="M7 6v86m8-74v62M27 5v88M40 11v78m22-71v78M74 6v85M86 10v74M94 3v76" stroke-dasharray="2 2 6 3 1 4 3 1" stroke-width="1.5"/><path d="M3 23h6m-6 55h6M90 23h7m-7 55h7"/>',
  },
  bastion: {
    name: "Bastion", focus: "Protection", color: "#62dfff", example: "bulwark",
    tip: "Look for Buffer, Plating or held locks. Remove the shield provider or pierce its defenses.",
    icon: "M12 2 21 6v8l-9 8-9-8V6ZM7 9h10m-5 0v7",
    scan: '<path d="M3 28 26 6h48l23 22v44L74 94H26L3 72Z" stroke-dasharray="18 3 5 2"/><path d="M7 32v36M93 32v36M32 10h36M32 90h36" stroke-width="2.4"/>',
  },
  archive: {
    name: "Archive", focus: "Restoration", color: "#ffd579", example: "spooler",
    tip: "These programs hold or restore locks, repair allies or replicate. Interrupt upkeep before it undoes your work.",
    icon: "M12 2 22 7 12 12 2 7ZM2 12l10 5 10-5M2 17l10 5 10-5",
    scan: '<path d="M50 2 96 26v48L50 98 4 74V26ZM4 26l46 24 46-24M50 50v48M4 36l46 24 46-24M4 64l46 24 46-24" stroke-dasharray="12 3 1 2"/>',
  },
  siphon: {
    name: "Siphon", focus: "Resource drain", color: "#d7a1ff", example: "leech",
    tip: "A drain can fuel a hit, a report or a repair. Check the exchange in the forecast before you commit.",
    icon: "M12 2c-2 5-8 9-8 13a8 7 0 0 0 16 0c0-4-6-8-8-13ZM8 14q0 4 4 4",
    scan: '<path d="M4 62C-4 22 42-1 75 13S95 89 47 82 22 22 67 31M96 38C104 78 58 101 25 87S5 11 53 18 78 78 33 69" stroke-dasharray="46 5 2 3"/>',
  },
  kiln: {
    name: "Kiln", focus: "Feedback", color: "#ff8968", example: "coil",
    tip: "Watch for charged hits, combos and multi-hit attacks. Build Buffer or time a Jam for the strongest cycle.",
    icon: "M2 13h5L10 3l4 18 3-10h5",
    scan: '<circle cx="50" cy="50" r="44" stroke-width="1.2" stroke-dasharray="55 14"/><circle cx="50" cy="50" r="40" stroke-width="3" stroke-dasharray="1 3"/><path d="M50 2v12m0 72v12M2 50h12m72 0h12"/>',
  },
} satisfies Record<Family, {name:string; focus:string; color:string; example:string; tip:string; icon:string; scan:string}>;

export function familyMark(id:string) {
  const family=FOES[id].family;
  const item=FAMILIES[family];
  return `<svg class="family-mark" data-family="${family}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linejoin="round" aria-hidden="true"><title>${item.name} · ${item.focus}</title><path d="${item.icon}"/></svg>`;
}

export function familyNote(id:string) {
  const item=FAMILIES[FOES[id].family];
  return `<div class="family-note" style="--lineage:${item.color}"><b>${familyMark(id)}${item.name}</b> <span>${item.focus}</span></div>`;
}

export function familyManual() {
  const rows=Object.values(FAMILIES).map(f=>
    `<div><img loading="lazy" src="./art/${DAEMON_ART}/${f.example}.webp" alt="${FOES[f.example].name}"><div>${familyNote(f.example)}<p>${f.tip}</p></div></div>`
  ).join("");
  return `<details class="family-manual"><summary>Daemon families</summary>${rows}</details>`;
}
