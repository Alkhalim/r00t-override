import { RUNNERS } from "./content.ts";
import { gallery, incidentFile, type GalleryEntry } from "./incidents.ts";
import type { Profile } from "./progression.ts";
import { available } from "./wardrobe.ts";

const filters = {all:"All", victory:"Victories", trace:"Triangulated", strain:"Strain"};
const labels = {offline:"Root offline",gate:"Gate opened",trace:"Triangulated",strain:"Strain"};
function group({kind}:GalleryEntry) {
  return kind==="offline" || kind==="gate" ? "victory" : kind;
}

export function endingGallery(profile:Profile) {
  const seen = new Set(profile.endings);
  const known = (item:GalleryEntry) => seen.has(item.id);
  const controls = Object.entries(filters).map(([key,label])=>{
    const pool = gallery.filter(item=>key==="all" || group(item)===key);
    return `<button data-a="galleryfilter" data-v="${key}" aria-pressed="${key==="all"}">${label} <small>${pool.filter(known).length}/${pool.length}</small></button>`;
  }).join("");
  const tiles = gallery.map((entry,index)=>{
    const {id,runner,scene,kind} = entry;
    const unlocked = known(entry);
    const who = runner==="any" ? "Any class" : unlocked || available(profile,runner) ? RUNNERS[runner].name : "";
    const number = String(index+1).padStart(2,"0");
    const detail = `<small>${labels[kind]}${who ? " · "+who : ""}</small>`;
    if (!unlocked) return `<div class="ending-tile sealed" data-group="${group(entry)}" style="--offset:${index*47}px">
      <div class="ending-art"><i>#${number}</i>
      <svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M10 14V9a6 6 0 0 1 12 0v5M6 14H26V25L23 28H6Z"/><path d="M16 19v5" stroke-width="3"/>
      </svg></div>
      <strong>Encrypted</strong>${detail}</div>`;
    return `<button class="ending-tile" data-a="watchending" data-v="${id}" data-group="${group(entry)}" aria-label="Replay ${scene[0]} · ${labels[kind]} · ${who}">
      <div class="ending-art"><img loading="lazy" src="${incidentFile(scene[0])}" alt=""><i>#${number}</i>
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><path fill="currentColor" d="M11 7l14 9-14 9Z"/></svg></div>
      <strong>${scene[0]}</strong>${detail}</button>`;
  });
  return `<section class="ending-gallery" aria-label="Endings gallery">
    <div class="ending-filters" role="group" aria-label="Filter endings">${controls}</div>
    <div class="ending-grid" data-filter="all">${tiles.join("")}</div></section>`;
}
