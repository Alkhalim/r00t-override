import { FOES } from "./content.ts";
import { FINAL_BOSSES, MINI_BOSSES, ROOT_PROFILES } from "./missions.ts";
import type { Game } from "./engine.ts";
import { DAEMON_ART } from "./daemon-emitters.ts";
import { motionScale } from "./screen-flow.ts";
import { cue } from "./audio.ts";

export function rankOf(id:string) {
  if(FINAL_BOSSES.some(k=>k===id)) return "Root boss";
  if(MINI_BOSSES.some(k=>k===id)) return "Mini-boss";
  return "";
}

export function miniRule(id:string, nodeId:string) {
  const vault = nodeId === "snapshot-vault" && id !== "purger" ? " In this vault, Mask blocks its hits before Buffer." : "";
  return FOES[id].about + vault;
}

export function threatBand(g:Game) {
  const boss=g.foes.find(f=>f.hp>0 && rankOf(f.id));
  if(!boss) {
    if(g.activeRoot==="relay" && g.foes.some(f=>f.id==="uplink" && f.hp>0))
      return `<div class="root-live" data-root-profile="relay"><strong>Trace Relay</strong> ${ROOT_PROFILES.relay.live}</div>`;
    return "";
  }
  const rank=rankOf(boss.id),info=FOES[boss.id];
  const rule=g.activeRoot ? ROOT_PROFILES[g.activeRoot].live : miniRule(boss.id, g.nodeId);
  const phase=g.activeRoot==="relay" && !g.foes.some(f=>f.id==="uplink" && f.hp>0)
    ? "Uplink offline. The gate no longer responds to reports."
    : g.activeRoot==="crown" && boss.hp<=Math.floor(boss.max/2)
    ? "Seals released. Crown Index reports 3 Trace, reduced to 1 with Fault or Corruption."
    : g.activeRoot==="choir" && g.foes.filter(f=>f.hp>0).length===1
      ? "No escorts left. The solo voice reports 3 Trace." : rule;
  return `<div class="threat-band root-live" data-chief="${boss.uid}" data-root-profile="${g.activeRoot??"mini"}">
    <strong>${rank} <b>${info.name}</b></strong>
    <div class="chief-track" aria-hidden="true"><i style="width:${100*boss.hp/boss.max}%"></i></div>
    <span>${phase}</span></div>`;
}

export function bossUnlock(g:Game) {
  const id=g.bossDiscoveries?.find(key=>g.depth===3?MINI_BOSSES.some(k=>key===k):FINAL_BOSSES.some(k=>key===k));
  if(!id)return "";
  return `<aside class="boss-discovery"><img src="./art/${DAEMON_ART}/${id}.webp" alt="">
    <div><small>${rankOf(id)} unlocked</small><h2>${FOES[id].name}</h2><span>${FOES[id].about}</span></div></aside>`;
}

// Play once on entry, never on a card edit, preview, or resume.
export function introduceBoss(app:HTMLElement,g:Game) {
  const boss=g.foes.find(f=>rankOf(f.id));
  const speed=motionScale();
  const arena=app.querySelector(".opponents");
  if(!boss||!speed||!arena)return;
  const plate=document.createElement("div");
  plate.className="boss-arrival";
  plate.setAttribute("aria-hidden","true");
  plate.innerHTML=`<div><img src="./art/${DAEMON_ART}/${boss.id}.webp" alt=""></div>
    <section><small>${rankOf(boss.id)} / Layer 0${g.depth+1}</small><strong>${FOES[boss.id].name}</strong></section>`;
  arena.append(plate);
  cue(g.activeRoot?"root":"charge");
  const a=plate.animate([
    {opacity:0,clipPath:"inset(48% 0)"},
    {opacity:1,clipPath:"inset(0)",offset:.15},
    {opacity:1,clipPath:"inset(0)",offset:.76},
    {opacity:0,clipPath:"inset(0 0 0 100%)"}
  ],{duration:1380*speed,easing:"ease-out"});
  const dismiss=()=>plate.remove();
  arena.addEventListener("pointerdown",dismiss,{once:true});
  a.oncancel=a.onfinish=()=>{dismiss();arena.removeEventListener("pointerdown",dismiss);};
}
