import { endingGallery } from "./ending-gallery.ts";
import { playPose } from "./portrait-motion.ts";
import { RUNNERS, CARDS, cardInfo, type RunnerId } from "./content.ts";
import { GEAR, LOADOUTS, MILESTONES, SKINS, DIFFICULTIES } from "./gear.ts";
import { programArt } from "./effect-art.ts";
import { maxRank, kitLabel, type Profile } from "./progression.ts";
import { available, classAt, totalLayers, facePath, looks, skinAt, foilAt, progress, worn, starters, rewards, dressed, foil } from "./wardrobe.ts";

const ids = Object.keys(RUNNERS) as RunnerId[];
export const tactics = {
  corpo:"Build Mask with Audit Trail. Spend it on Settlement for a bigger hit.",
  underground:"Chain Commands and Operators. Use low rolls to power Bad Sector.",
  specops:"Mark a Daemon with Fault. Open extra locks with Key Scope or hit harder.",
  biohacker:"Spread Corruption and heal from it. At 8 Strain, Biopsy grows stronger.",
};
const art = (r:RunnerId,i:number)=>dressed(r,i,"./art/"+r+".webp");
const meter = (current:number,goal:number) =>
  `<span class="rep-track"><i style="width:${Math.min(100,100*current/goal)}%"></i></span>`;
const gear = (id:string)=>`<img alt="" src="./art/gear/mesh/${id}.webp">`;
function cipher(r:RunnerId,i:number) {
  const path=facePath(r,i,"steady","./art/"+r+".webp");
  return `<span aria-hidden="true" class="look-art cipher" ><img class="sprite" alt="" src="${path}"><img class="sprite glitch" alt="" src="${path}"></span>`;
}
const hidden = "Encrypted";

const replies: Record<RunnerId, string[]> = {
  corpo: ["I’ve seen this ledger.", "Another forgery.", "Seal the vault.", "My login still works."],
  underground: ["You’re on my frequency.", "Wait for the bass.", "Pick a voice.", "Every roof is live."],
  specops: ["Channel clear.", "I know a way in.", "Holding the line.", "They still salute."],
  biohacker: ["There’s that pulse.", "Watch it bloom.", "I’ll take a sample.", "The grafts remember."],
};

// Keep reactions out of the damage portrait pipeline and the encrypted previews.
export async function reactToPick(root: HTMLElement, p: Profile, r: RunnerId, i: number) {
  if (!available(p,r) || !(progress(p,r) >= skinAt[i])) return;
  const stage = root.querySelector<HTMLElement>(".portrait-stage");
  const art = stage?.querySelector<HTMLElement>(".look-art:not(.cipher)");
  if (art) await playPose(art,"pick",replies[r][i]);
}
function story(p:Profile,r:RunnerId,i:number) {
  return progress(p,r)<skinAt[i] ? "Clear "+skinAt[i]+" layers as "+RUNNERS[r].name+" to decrypt this runner." : looks[r][i][1];
}
function runnerTabs(p:Profile,r:RunnerId,mini=false) {
  return `<div class="runner-tabs" aria-label="Classes">${ids.map(id=> !available(p,id) ? `<button class="sealed" disabled title="Clear ${classAt[id]} layers across all classes"><span class="threshold">${totalLayers(p)}/${classAt[id]}</span>${cipher(id,0)}<b>${hidden}</b></button>` :
    `<button data-a="${mini?"rewardrunner":"runner"}" data-v="${id}" style="--identity:${RUNNERS[id].color}" aria-pressed="${id===r}">${art(id,worn(p,id))}<b>${RUNNERS[id].name}</b></button>`).join("")}</div>`;
}
function showcase(p:Profile,r:RunnerId,i:number) {
  const locked = progress(p,r)<skinAt[i];
  const [name,,color] = looks[r][i];
  return `<div class="portrait-stage" style="--signal:${color}">
    <svg class="stage-grid" viewBox="0 0 500 500" fill="none" stroke="currentColor" aria-hidden="true">
      <g class="track-orbit"><circle cx="250" cy="250" r="209" stroke-width="9" stroke-dasharray="1 9"/>
      <circle cx="250" cy="250" r="198" stroke-width="3" stroke-dasharray="90 12 4 14 150 40"/>
      <circle cx="250" cy="250" r="223" stroke-dasharray="380 14 46 132"/></g>
      <path d="M12 167h84l50-50h104M0 347h98l42 42h180M500 285H375l-54 54H210M500 295H385l-55 55H225"/>
      <path stroke-width="4" d="M12 56V12H56M444 12H488V56M12 444v44H56M444 488H488V444"/>
    </svg>
    <div class="portrait-index" aria-hidden="true">0${ids.indexOf(r)+1}</div>
    ${locked?cipher(r,i):art(r,i)}
    ${locked || (r==="corpo" && !i) ? "" : `<button class="replay-reveal" data-a="reveal" data-v="${i}" aria-label="Replay reveal for ${name}">▶ Replay</button>`}
    <div class="look-name"><small>Runner / 0${i+1}</small><strong>${locked?hidden:name}</strong></div>
  </div>`;
}
function skinTabs(p:Profile,r:RunnerId,i:number) {
  const n=progress(p,r);
  return `<div class="look-tabs">${looks[r].map(([name,,color],j)=>
    `<button data-a="trylook" data-v="${j}" aria-pressed="${i===j}" aria-label="Preview ${n<skinAt[j]?hidden:name}" title="${n<skinAt[j]?hidden:name}" style="--signal:${color}">
      ${n<skinAt[j]?cipher(r,j):art(r,j)}<b>${j===worn(p,r)?"✓":n<skinAt[j]?skinAt[j]:""}</b></button>`).join("")}</div>`;
}
export function nextReward(p:Profile,r:RunnerId) {
  const n=progress(p,r), next=rewards(r).find(x=>x.at>n);
  return `<div class="next-reward">${next?`<span>Next ${next.kind.toLowerCase()} · <b>${next.kind==="Runner"?hidden:next.name}</b></span><strong>${n} / ${next.at} ${next.at===1?"layer":"layers"}</strong>${meter(n,next.at)}`:`<b>All 12 rewards unlocked</b><strong>${n} layers</strong>`}</div>`;
}
export function directory(p:Profile,r:RunnerId,rank:number,preview:number,focusId:string) {
  const runner=RUNNERS[r], n=progress(p,r), i=preview<0?worn(p,r):preview;
  const fixed=LOADOUTS[r].fixed[0], copies=runner.deck;
  const info=CARDS[focusId];
  return `<div class="directory">
    <section class="identity-panel">
      ${showcase(p,r,i)}
      <div class="preview-tools">${skinTabs(p,r,i)}
      ${i===worn(p,r)?'<span class="equipped">✓ Selected</span>':n<skinAt[i]?`<button class="view-goal" data-a="looks">${n} / ${skinAt[i]} layers ↗</button>`:`<button class="primary" data-a="wear" data-v="${i}">Select</button>`}</div>
      <p class="look-story">${story(p,r,i)}</p>
    </section>
    <section class="runner-console">
      <div class="class-rail">${runnerTabs(p,r)}${ids.some(id=>!available(p,id))?'<small>Class access · Clear layers with any runner. Losses count.</small>':""}</div>
      <div class="class-heading"><h1>${runner.name}</h1>
        <div><small>Max Strain</small><b>${runner.limits.strain}</b></div>
        <div><small>Trace / ping</small><b>${runner.limits.trace}</b></div>
      </div>
      <p class="tactic">${tactics[r]}</p>
      <section class="starting-kit">${gear(fixed || "folder")}<div><b>${kitLabel(r)}</b><p>${fixed?GEAR[fixed].desc:"Choose from a different set of hardware each run."}</p></div></section>
      <div class="deck-caption"><b>Starting deck · 12</b><button data-a="starter">View deck ↗</button></div>
      <div class="deck-strip">${starters(r).map(id=>{
        const count=copies.filter(x=>x===id).length;
        return `<button data-a="peek" data-v="${id}" class="${foil(p,r,id)?"foil":""}" aria-pressed="${focusId===id}" aria-label="${CARDS[id].name}, ${count} copies">${programArt(id)}${count===2?"<b>×2</b>":""}</button>`;
      }).join("")}</div>
      <div class="deck-readout" aria-live="polite">${info?`<b>${info.name}</b> · ${info.kind} · ${info.cost} slot${info.cost>1?"s":""} &nbsp; ${cardInfo(info)}`:"Select a card to inspect its effect."}</div>
      <div class="rank-line"><b>Security</b>${DIFFICULTIES.map((d,k)=>
        `<button class="rank ${rank===k?"picked":""}" data-a="rank" data-v="${k}" aria-pressed="${rank===k}" title="${k>maxRank(p,r)?"Win "+DIFFICULTIES[k-1].name+" with "+runner.name:d.desc}" ${k>maxRank(p,r)?"disabled":""}>${d.name}</button>`).join("")}</div>
      ${rank?`<p class="rank-hint">${DIFFICULTIES[rank].desc}</p>`:""}<div class="enter-mesh"><button data-a="nextreward" class="progress-link">${nextReward(p,r)}</button>
        <button data-a="start" class="primary">Configure rig →</button></div>
    </section>
  </div>`;
}

export const sections=["Runners","Foils","Hardware","Interface","History","Endings"];
export function rewardPanel(p:Profile,r:RunnerId,tab:number,i:number,selected:number,history:string){
  const n=progress(p,r), equipped=worn(p,r);
  const title=`<div class="reward-tabs">${sections.map((s,k)=>`<button data-a="rewardtab" data-v="${k}" aria-pressed="${k===tab}">${s}</button>`).join("")}</div>`;
  let body="";
  if(tab<2){
    body=runnerTabs(p,r,true)+`<div class="reward-count"><b>${n} layer${n===1?"":"s"} cleared</b><span>Clear layers as ${RUNNERS[r].name} to earn rewards. Losses count.</span></div>`;
    if(!tab){
      body+=`<div class="wardrobe-view">${showcase(p,r,i)}<div>
        ${looks[r].map(([name],j)=>`<button class="look-choice" aria-pressed="${i===j}" data-a="trylook" data-v="${j}">${n<skinAt[j]?cipher(r,j):art(r,j)}<strong>${n<skinAt[j]?hidden:name}</strong><small>${j===equipped?"Selected":n>=skinAt[j]?"Available":n+" / "+skinAt[j]+" layers"}</small>${n<skinAt[j]?meter(n,skinAt[j]):""}</button>`).join("")}
        <p class="look-story">${story(p,r,i)}</p>
        ${i===equipped?'<b class="equipped">✓ Selected</b>':n<skinAt[i]?`<b class="remaining">Clear ${skinAt[i]-n} more layer${skinAt[i]-n===1?"":"s"}</b>`:`<button data-a="wear" data-v="${i}" class="primary">Select ${looks[r][i][0]}</button>`}
      </div></div>`;
    }else{
      const cards=starters(r), id=cards[selected], c=CARDS[id], unlocked=n>=foilAt[selected], on=foil(p,r,id);
      body+=`<div class="foil-view"><div><div class="foil-sample ${on||!unlocked?"foil":""}"><strong>${c.name}</strong>${programArt(id)}<p>${c.text}</p></div>
      ${unlocked?`<button data-a="foil" data-v="${id}" class="btn">${on?"Use standard finish":"Apply foil"}</button> <button class="btn" data-a="replayfoil" data-v="${id}">▶ Replay</button>`:`<p>Preview · ${foilAt[selected]-n} layer${foilAt[selected]-n===1?"":"s"} left</p>`}</div>
      <div class="foil-grid">${cards.map((key,k)=>`<button data-a="foilpreview" data-v="${k}" aria-pressed="${selected===k}" class="${foil(p,r,key)?"foil":""}">${programArt(key)}<b>${CARDS[key].name}</b><small>${n<foilAt[k]?foilAt[k]+(foilAt[k]===1?" layer":" layers"):foil(p,r,key)?"Foil on":"Unlocked"}</small></button>`).join("")}</div></div>
      <p>Foils apply to every copy of a card when playing this runner. Card effects stay the same.</p>`;
    }
  }else if(tab===5){
    body=endingGallery(p);
  }else if(tab===4){
    body=`<div class="reward-count"><b>₠ ${p.credits} earned</b><span>Highest unlocked security level</span></div><div class="clearance-list">${ids.map(id=>`<div style="--identity:${RUNNERS[id].color}"><b>${RUNNERS[id].name}</b><small>${DIFFICULTIES[maxRank(p,id)].name}</small></div>`).join("")}</div>${history||"<p>Finish your first run to see its results here.</p>"}`;
  }else{
    const hardware=tab===2;
    const entries=MILESTONES.filter(m=>hardware?m.gear:m.skin);
    body=`<p>${hardware?"Complete a challenge once to add that module to the starting equipment pool.":"Choose a color scheme for the interface. Runner skins are separate."}</p><div class="challenge-grid">${(hardware?entries:[{id:"stock",name:"Default",desc:"Available from the start.",skin:"stock",gear:undefined},...entries]).map(m=>{
      const done=m.id==="stock"||p.goals.includes(m.id), h=m.gear?GEAR[m.gear]:null, look=SKINS[m.skin!];
      return `<article class="challenge ${done?"earned":""}">${h?gear(h.id):`<i style="filter:${look.filter}"></i>`}<div><small>${done?"✓ Unlocked":"Locked"} · ${m.name}</small><h3>${h?h.name:look.name}</h3>
      <p>${m.desc}</p>${h?`<p class="benefit">${h.desc}</p>`:done?`<button data-a="skin" data-v="${m.skin}" aria-pressed="${p.skin===m.skin}">${p.skin===m.skin?"Selected":"Apply"}</button>`:""}</div></article>`;
    }).join("")}</div>`;
  }
  return `<div class="rewards" style="--class:${RUNNERS[r].color}">${title}${body}</div>`;
}
