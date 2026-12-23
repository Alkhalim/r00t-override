import { CARDS, RUNNERS, type RunnerId } from "./content.ts";
import type { Profile } from "./progression.ts";

export const looks = {
  corpo: [
    ["Claire Moreau", "The Marseille registry still issues this coat to auditors. The badge inside belongs to a department that closed six years ago.", "#c8de83"],
    ["Émile Vert", "Émile’s green lens flags forged signatures. On the night shift, almost every page lights up.", "#75ffc3"],
    ["Alix Marchand", "Alix stole the last sealed mask from the corporate archive. Dust from the old paper contracts still clogs the filters.", "#ff9276"],
    ["John Runner", "John used to sign off on Meridian’s night audits. Tonight he’s wearing his old field jacket and using the one account they forgot to close.", "#ffd15d"],
  ],
  underground: [
    ["Inès Vidal", "Her first broadcast came from a repair booth under the relay station. The booth is gone. The frequency is still hers.", "#f5a45f"],
    ["Milo Bass", "Milo wired the club so the dance floor feeds a second channel into these lenses. Every bass hit hides another signal on the Mesh.", "#ff75c7"],
    ["Nora Dial", "Nora’s mask shreds her voice into samples from a thousand callers. Sometimes an old friend recognises a laugh.", "#66e7ff"],
    ["Sol Vega", "When the public relay went dark, the districts built their own. Each light in the crown marks a rooftop still broadcasting.", "#ff683e"],
  ],
  specops: [
    ["Marc Kern", "The serial number is filed off. The quartermaster could still identify the unit by the dent over his left eye.", "#86dce5"],
    ["Anja Weiss", "Anja’s optics map every door her patrol ever opened. One route through the perimeter still ends at a blank wall.", "#86baff"],
    ["Idris Stahl", "City security issued the sealed helmets during the grid failure. Idris’s still plays the last order to hold the line.", "#ffb249"],
    ["Otto Falk", "Otto kept the command beacon when his detail disbanded. Six retired sentries still salute him when he connects.", "#bb94ff"],
  ],
  biohacker: [
    ["Lou Bellon", "The clinic grew the first link around a damaged nerve. It still sends a second pulse when the Mesh gets quiet.", "#c6a2ee"],
    ["Rémi Lin", "Rémi’s lenses translate corruption into colonies of light. By the time the patterns bloom, the host has already changed.", "#95ff89"],
    ["Sana Nyx", "A living filter cultures whatever the network sends back. The clinic pays Sana extra for samples collected beyond layer five.", "#fb749e"],
    ["Elio Marin", "Three grafts woke up during Elio’s last deep connection. Each time he remembers the dive, a new branch lights up.", "#41f0cb"],
  ],
} satisfies Record<RunnerId, string[][]>;

export const skinAt = [0, 3, 12, 30];
export const foilAt = [1, 5, 7, 9, 15, 18, 21, 24, 27];
export const starters = (r: RunnerId) => [...new Set(RUNNERS[r].deck)];
export const progress = (p: Profile, r: RunnerId) =>
  p.layers?.[r] ?? p.finished.filter(x => x.runner === r).reduce((n,x) => n+x.nodes,0);
export function worn(p: Profile, r: RunnerId) {
  const i = p.outfits?.[r] ?? 0;
  return skinAt[i] <= progress(p,r) ? i : 0;
}
export function foil(p: Profile, r: RunnerId, id: string) {
  const i = starters(r).indexOf(id);
  return i >= 0 && progress(p,r) >= foilAt[i] && !p.plain?.includes(r + "/" + id);
}
export function rewards(r: RunnerId) {
  return [
    ...looks[r].slice(1).map(([name],i)=>({name, at:skinAt[i+1], kind:"Runner"})),
    ...starters(r).map((id,i)=>({name:CARDS[id].name, at:foilAt[i], kind:"Foil"})),
  ].sort((a,b)=>a.at-b.at);
}

export function recordLayers(p: Profile, r: RunnerId, key: string, count: number) {
  // Seed the lifetime totals before the capped history drops its oldest entry.
  p.layers ??= Object.fromEntries((Object.keys(RUNNERS) as RunnerId[]).map(id=>[id,progress(p,id)]));
  const seen = p.active?.key === key ? p.active.count :
    p.finished.some(x => r + "/" + x.seed + "/" + x.ended === key) ? count : 0;
  if (count <= seen) return [];
  const prev = progress(p,r);
  const next = prev + count - seen;
  p.active = { key, count };
  // Check access before advancing the total, including grandfathered classes.
  const locked = classIds.filter(id=>!available(p,id));
  p.layers[r] = next;
  const classes = locked.filter(id=>totalLayers(p)>=classAt[id]);
  // Character zero is the first runner recruited with a class.
  skinAt.forEach((at, character)=>{
    if (at>prev && at<=next) (p.pendingReveals ??= []).push({runner:r,character});
  });
  for (const runner of classes) (p.pendingReveals ??= []).push({runner,character:0});
  starters(r).forEach((card,i)=>{
    if (foilAt[i]>prev && foilAt[i]<=next) (p.pendingReveals ??= []).push({runner:r,card});
  });
  return [...classes.map(id=>RUNNERS[id].name+" class"), ...rewards(r).filter(x=>x.at>prev && x.at<=next).map(x=>x.name+" "+x.kind.toLowerCase())];
}

export const classAt = {corpo:0, underground:6, specops:12, biohacker:18};
const classIds = Object.keys(classAt) as RunnerId[];
export const totalLayers = (p:Profile) => classIds.reduce((n,id)=>n+progress(p,id),0);
export const available = (p:Profile,r:RunnerId) =>
  totalLayers(p)>=classAt[r] || progress(p,r)>0 || p.wins[r]!==undefined || !!p.legacyClasses?.includes(r);

export function facePath(r:RunnerId,i:number,stage:string,base:string) {
  return i ? "./art/runners/"+r+"-"+i+"-"+stage+".webp" : base;
}
export function dressed(r:RunnerId, i:number, portrait:string, stage="steady", alt="") {
  return `<span class="look-art"><img class="sprite face-base" data-character="${i}" ${alt ? 'data-portrait="'+stage+'"' : ''} alt="${alt}" src="${facePath(r,i,stage,portrait)}"></span>`;
}
