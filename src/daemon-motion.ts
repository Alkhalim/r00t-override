import type { Foe } from "./engine.ts";
import { EFFECTS } from "./effect-art.ts";
import { motionScale } from "./screen-flow.ts";

type Mark = "buffer" | "plate" | "fault" | "rot" | "amp" | "mute" | "skip";
const inks = {
  buffer: "buffer", plate: "buffer", fault: "fault", rot: "corruption",
  amp: "damage", mute: "trace", skip: "jam"
} as const;

// Reuse the shell's viewBox so a hit and its persistent mark cannot separate.
// The chips retain exact counts. The drawing changes density up to three stacks.
function drawing(key: Mark, n: number) {
  const count = Math.min(3,n);
  switch(key) {
    case "buffer": return `
      <path d="M50 4 88 16 93 47 82 73 50 96 18 73 7 47 12 16Z" fill="currentColor" fill-opacity=".08" stroke-opacity=".62"/>
      <path class="field-edge" stroke-width="2.1" d="M50 4 88 16 93 47 82 73 50 96 18 73 7 47 12 16Z" stroke-dasharray="18 10 2 4"/>
      <path class="field-tiles" d="M8 47l5-8h9l5 8-5 8h-9ZM14 56l5 9h9l5-9-5-8M92 47l-5-8h-9l-5 8 5 8h9ZM86 56l-5 9h-9l-5-9 5-8" fill="currentColor" fill-opacity=".24"/>
      ${Array.from({length:count},(_,i)=>`<path d="M${39+8*i} 11l2-4h5l-2 4Z" fill="#e1faff" stroke-width=".7"/>`).join("")}`;
    case "plate": return [-1,1].map(side=>`<g transform="translate(50 0) scale(${side} 1)">
      <path fill="#131f37" d="M23 18 45 26 47 40 39 38 37 31 26 27Z M42 62 34 80 20 85 23 76 31 72 35 62Z"/>
      <path stroke="#bce6ff" stroke-width="2.4" d="M25 21 42 27 44 34M39 64 32 77 25 80"/>
      </g>`).join("");
    case "fault": return `<path class="fault-under" stroke="#351017" stroke-width="4" d="M65 13 51 39 59 42 38 64 43 66 31 86"/>
      <path class="fault-fissure" stroke-width="2.3" d="M65 13 51 39 59 42 38 64 43 66 31 86 M52 37 40 32 36 22${count>1?" M47 55 60 59 73 54":""}${count>2?" M41 68 51 71 55 82":""}"/>
      <path stroke="#fff3cd" stroke-width="1" d="M60 23 51 39 59 42 46 55"/>
      <path class="fault-spark" fill="#fff3cd" d="M51 31 53 37 60 39 53 41 51 47 49 41 43 39 49 37Z"/>`;
    case "rot": return `<path class="rot-net" stroke-width="1.6" d="M15 61H27L35 69V78L42 85H57 M23 77V68H35L47 56V51 M35 74H49L55 68H64"/>
      ${Array.from({length:count*3+4},(_,i)=>`<rect class="rot-bit" x="${13+(17*i)%49}" y="${55+(i*13)%31}" width="${2+i%4}" height="${2+i%3}" fill="currentColor" style="animation-delay:-${i*.23}s"/>`).join("")}`;
    case "amp": return `<path stroke-width="3" d="M36 17 50 10 64 17 M39 23 50 18 61 23"/>`;
    case "mute": return `<path stroke-width="2" d="M75 26v6m4-10v12m4-15v17m4-14v11m4-8v6M72 38 93 16"/>`;
    case "skip": return `<path stroke-width="2.5" d="M11 30H90 M11 70H90 M44 41v18m12-18v18" stroke-dasharray="9 3"/>`;
  }
}
function mark(key:Mark,amount:number) {
  return `<g class="model-mark" data-mark="${key}" data-stacks="${amount}" style="color:${EFFECTS[inks[key]].color}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">${drawing(key,amount)}</g>`;
}
export function statusArt(foe?:Foe) {
  return `<g class="model-state">${foe ? (Object.keys(inks) as Mark[]).map(k=>foe[k]?mark(k,Number(foe[k])):"").join("") : ""}</g>`;
}

export function changeMark(foe:Element,key:Mark,n:number) {
  const layer=foe.querySelector(".model-state");
  if (!layer) return;
  const old=layer.querySelector('[data-mark="'+key+'"]');
  old?.remove();
  if (n>0) {
    layer.insertAdjacentHTML("beforeend",mark(key,n));
    if (motionScale()) layer.lastElementChild?.animate([
      {opacity:.25,filter:"brightness(2.5)"}, {opacity:1,filter:"brightness(1)"}
    ],{duration:270*motionScale()});
  }
}

// A queue edit recreates the board. Resume each floating model at the same
// point on its own clock instead of restarting every loop in lockstep.
export function syncModels(root:HTMLElement) {
  const time=Number(document.timeline.currentTime ?? 0);
  root.querySelectorAll<HTMLElement>(".foe .daemon-carrier").forEach(body=>{
    const seed=Number(body.closest<HTMLElement>(".foe")?.dataset.foe);
    body.style.animationDelay=-(time+(seed*953)%4801)+"ms";
  });
}

// Kick away from the contact, catch the weight, then settle once. The
// underlying carrier keeps the family loop separate from this short motion.
export function recoil(foe:Element, amount:number, blocked=false) {
  const view=foe.querySelector(".daemon-display");
  const scale=motionScale();
  if(!view || !scale) return;
  const family=foe.getAttribute("data-family");
  const strength=blocked ? .38:Math.min(1.38,.68+amount*.14);
  const distance=Math.min(9,view.getBoundingClientRect().height*.048)*strength;
  const lean=family==="bastion" ? .65:family==="siphon"?4:family==="kiln"?2.7:1.55;
  const x=distance*(family==="archive" ? .3:family==="signal"?1.5:1);
  const y=distance*(family==="archive"?-1.6:family==="kiln" ? .68:-.5);
  const angle=lean*strength;
  view.getAnimations().filter(a=>a.id==="recoil").forEach(a=>a.cancel());
  view.animate([0,1,.78,-.26,.07,0].map((k,i)=>({
    offset:[0,.13,.24,.53,.76,1][i],
    transform:"translate("+k*x+"px,"+k*y+"px) rotate("+k*angle+"deg)",
    easing:"ease-out"
  })),{duration:(blocked?225:amount>=4?370:295)*scale,id:"recoil"});
  const shell=view.querySelector(".daemon-shell");
  shell?.animate([{opacity:1},{opacity:blocked ? .82:.4,offset:.21},{opacity:1}],
    {duration:185*scale,easing:"ease-out"});
}

