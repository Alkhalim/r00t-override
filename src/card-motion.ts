import type { Game } from "./engine.ts";
import { motionScale } from "./screen-flow.ts";

// The controls stay in their final positions. Only decorative copies travel,
// so a player can grab the next card before the deal finishes.
const back = `<svg viewBox="0 0 120 164" aria-hidden="true" fill="none" stroke="currentColor">
  <g stroke-width="1.25"><path d="M8 28V8H30M90 8h22v20M8 136v20h22M90 156h22v-20"/>
  <path opacity=".6" d="M12 52V32l20-20h56l20 20v20M12 112v20l20 20h56l20-20v-20"/>
  <path d="M4 54h13l12 12M4 61h11l10 10M116 54h-13L91 66M116 61h-11L95 71M4 110h13l12-12M116 110h-13L91 98"/>
  <path d="M56 18v12L44 42v8M64 18v12l12 12v8M56 146v-12l-12-12v-8M64 146v-12l12-12v-8"/>
  <circle cx="60" cy="82" r="44" stroke-dasharray="1 4"/>
  <circle cx="60" cy="82" r="36" stroke-dasharray="44 13" stroke-width="2"/>
  <path d="M60 51 87 66v32l-27 15-27-15V66Z" stroke-width="2"/></g>
  <path fill="currentColor" fill-rule="evenodd" d="M60 61l18 11v20l-18 11-18-11V72ZM56 81a7 7 0 1 1 8 0l3 13H53Z"/>
  <path d="M15 14h10m70 0h10M15 150h10m70 0h10" stroke-width="3"/>
</svg>`;

const middle = (b:DOMRect) => [b.left+b.width/2,b.top+b.height/2];
const visible = (b:DOMRect) => b.height>0 && b.bottom>0 && b.top<innerHeight;
function prop(name:string, rect:DOMRect, kind?:string) {
  const el = document.createElement("div");
  el.className = "card-prop "+name;
  el.setAttribute("aria-hidden","true");
  if (kind) el.dataset.kind = kind;
  el.style.cssText = "width:"+rect.width+"px;height:"+rect.height+"px;left:"+rect.x+"px;top:"+rect.y+"px";
  document.body.append(el);
  return el;
}
function fly(el:HTMLElement, frames:Keyframe[], duration:number, delay=0) {
  const a = el.animate(frames,{duration,delay,fill:"both",easing:"linear"});
  a.onfinish = a.oncancel = () => el.remove();
}

function shine(card:HTMLElement,delay:number,scale:number) {
  const light = document.createElement("i");
  light.className = "edge-glint";
  light.setAttribute("aria-hidden","true");
  card.append(light);
  fly(light,[{translate:"-130% 0",opacity:0},{opacity:1,offset:.36},
    {translate:"130% 0",opacity:0}],360*scale,delay);
}
// Sample one curved path in both directions. The card leaves the pile
// face down, arcs to its slot, then turns edge-on for the face handoff.
function deckPath(dx:number, dy:number) {
  const tilt = Math.sign(dx||1);
  return Array.from({length:25},(_,i)=>{
    const t=i/24;
    const u=Math.min(1,t/.87);
    const travel=1-(1-u)**2;
    const lift=Math.sin(u*Math.PI);
    const x=dx*(1-travel);
    const y=dy*(1-travel)-lift*36;
    const roll=tilt*(19*(1-travel)-6*lift);
    const yaw=90*Math.max(0,(t-.63)/.37)**1.5;
    const size=.1+.9*(t*t*(3-2*t));
    return {
      opacity:Math.min(1,t*5),
      transform:`perspective(760px) translate(${x}px,${y}px) rotateZ(${roll}deg) rotateY(${yaw}deg) scale(${size})`
    };
  });
}
function deal(card:HTMLElement, origin:DOMRect, index:number, scale:number, redeal:boolean) {
  const box = card.getBoundingClientRect();
  if (!visible(box)) return;
  const [x,y] = middle(box), [ox,oy] = middle(origin);
  const delay = ((redeal?95:0)+index*53)*scale;
  const propBack = prop("program-back",box);
  propBack.innerHTML = back;
  fly(propBack,deckPath(ox-x,oy-y),285*scale,delay);
  const face = card.animate([{opacity:0},{opacity:1}],{
    duration:64*scale,delay:delay+272*scale,fill:"backwards"
  });
  const art = card.animate([
    {transform:"perspective(760px) rotateY(-88deg) translateZ(0)"},
    {transform:"perspective(760px) rotateY(-56deg) translateY(-4px)",offset:.16},
    {transform:"perspective(760px) rotateY(-17deg) translateY(-5px)",offset:.4},
    {transform:"perspective(760px) rotateY(3deg) translateY(1px)",offset:.7},
    {transform:"perspective(760px) rotateY(0deg)"},
  ],{duration:225*scale,delay:delay+274*scale});
  // Do not wait for a visual reveal to inspect a card.
  const reveal = () => {
    if(face.playState==="running") face.finish();
    if(art.playState==="running") art.finish();
    propBack.remove();
  };
  card.addEventListener("pointerdown",reveal,{once:true});
  card.addEventListener("focus",reveal,{once:true});
  shine(card,delay+310*scale,scale);
}

function travel(card:HTMLElement,slot:HTMLElement,reverse:boolean,scale:number) {
  const image = card.querySelector(".program-art");
  if (!image) return;
  const art = image.getBoundingClientRect(), patch = slot.getBoundingClientRect();
  if (!visible(art) || !visible(patch)) return;
  const [x,y]=middle(art);
  const dx=patch.x + Math.min(42,patch.width*.22)-x, dy=patch.y+patch.height/2-y;
  const chip = prop("program-chip",art,card.dataset.kind);
  chip.append(image.cloneNode(true));
  const path=Array.from({length:23},(_,i)=>{
    const t=i/22, u=t*t*(3-2*t), lift=Math.sin(t*Math.PI);
    const size=.78-.64*u+.15*lift;
    return {
      opacity:Math.min(1,t*6,(1-t)*7),
      transform:`translate(${dx*u}px,${dy*u-36*lift}px) scale(${size}) rotate(${Math.sign(dx)*6*lift}deg)`
    };
  });
  fly(chip,reverse?path.reverse():path,315*scale);
  if (!reverse) slot.animate([
    {boxShadow:"inset 0 0 0 transparent"},{boxShadow:"inset 0 0 22px var(--wire)"},{boxShadow:"inset 0 0 0 transparent"}
  ],{duration:245*scale,delay:145*scale});
  shine(card,0,scale);
}

export function dischargeCard(el:HTMLElement | null) {
  const scale=motionScale();
  const panel=el?.querySelector<HTMLElement>(".card-art");
  if (!panel || !visible(panel.getBoundingClientRect()) || !scale) return;
  const kind=el!.dataset.kind;
  const burst=document.createElement("span");
  burst.className="card-dispatch";
  burst.setAttribute("aria-hidden","true");
  panel.append(burst);
  // Commands radiate out, Operators cross streams, Drivers latch into place.
  for(let i=0;i<12;i++){
    const spark=document.createElement("i");
    const angle=i*Math.PI/6;
    const radial=kind==="Command";
    const side=i%2===0?1:-1;
    const x=radial ? Math.cos(angle)*49 : kind==="Driver" ? (i-5.5)*7 : side*46;
    const y=radial ? Math.sin(angle)*46 : kind==="Driver" ? -45 : (i-5.5)*7;
    const tilt=radial?i*30:kind==="Driver"?90:-side*20;
    spark.style.rotate=tilt+"deg";
    burst.append(spark);
    const start=kind==="Driver"?[x,46]:radial?[x*.22,y*.22]:[-x,y+side*25];
    spark.animate([
      {left:50+start[0]+"%",top:50+start[1]+"%",opacity:0,scale:".3 1"},
      {opacity:.95,scale:"1.2 1",offset:.42},
      {left:50+x+"%",top:50+y+"%",opacity:0,scale:".35 1"}
    ],{duration:340*scale,delay:(i%4)*27*scale,easing:"ease-out",fill:"both"});
  }
  window.setTimeout(()=>burst.remove(),460*scale);
}

const queue = (app:HTMLElement) => new Map(Array.from(app.querySelectorAll<HTMLElement>(".qslot[data-queue-uid]"),
  el=>[el.dataset.queueUid!,el] as const));
export function beforeCards(app:HTMLElement,g:Game|null|undefined,skipDeal:boolean) {
  const scale=skipDeal ? 0 : motionScale();
  const old=app.querySelector<HTMLElement>(".hand");
  const turn=g?.phase==="fight"?[g.seed,g.depth,g.cycle].join("/"):"";
  if(!scale) {
    document.querySelectorAll(".card-prop").forEach(el=>el.remove());
    return ()=>{
      const hand=app.querySelector<HTMLElement>(".hand");
      if(hand) hand.dataset.deal=turn;
    };
  }
  // A queue edit can interrupt the staggered deal. Never leave card
  // backs flying over a newly painted hand or a different screen.
  document.querySelectorAll(".program-back").forEach(el=>el.remove());
  const fresh=old?.dataset.deal!==turn;
  // A drag already carries the illustration, including a provisional
  // multi-target insertion. Only play a hand-to-rack flight for clicks.
  const transferring=document.querySelector<HTMLElement>(".drag-chip[data-transfer]")?.dataset.transfer;
  const waiting=app.querySelector<HTMLElement>(".awaiting-target")?.dataset.awaiting;
  const previous=queue(app);
  if (old && g?.phase==="fight" && !fresh) {
    for(const [id,slot] of previous) {
      if(g.queue.some(q=>String(q.uid)===id)) continue;
      const card=old.querySelector<HTMLElement>('[data-hand-uid="'+id+'"]');
      if(card) travel(card,slot,true,scale);
    }
  }
  if(old && fresh && turn && app.classList.contains("running")) {
    const dock=app.querySelector(".hand-title .textbtn")!.getBoundingClientRect();
    const [ox,oy]=middle(dock);
    old.querySelectorAll<HTMLElement>(".pcard").forEach((el,i)=>{
      const box=el.getBoundingClientRect();
      if(!visible(box))return;
      const [x,y]=middle(box);
      const backEl=prop("program-back recycling",box);
      backEl.innerHTML=back;
      fly(backEl,deckPath(ox-x,oy-y).reverse(),215*scale,i*14*scale);
    });
  }
  const lastDraft = app.querySelector(".draft")?.textContent;
  return ()=>{
    const hand=app.querySelector<HTMLElement>(".hand");
    if (hand) {
      hand.dataset.deal=turn;
      const dock=app.querySelector(".hand-title .textbtn")!.getBoundingClientRect();
      const slots=queue(app);
      hand.querySelectorAll<HTMLElement>(".pcard").forEach((el,i)=>{
        const id=el.dataset.handUid!;
        if(fresh) deal(el,dock,i,scale,!!old);
        else if(slots.has(id) && !previous.has(id)) {
          if (id===transferring || id===waiting) shine(el,0,scale);
          else travel(el,slots.get(id)!,false,scale);
        }
        else if(slots.has(id) && previous.has(id)) {
          const slot=slots.get(id)!;
          const delta=Number(previous.get(id)!.dataset.index)-Number(slot.dataset.index);
          if(delta) {
            // Animate the label, keeping the drag handle and both sockets anchored.
            slot.querySelector(".qgrip strong")?.animate([
              {opacity:.4,translate:"0 "+Math.sign(delta)*9+"px"},{opacity:1,translate:"0 0"}
            ],{duration:190*scale,easing:"ease-out"});
            el.querySelector(".order-badge")?.animate([
              {scale:".8"},{scale:"1.2",boxShadow:"0 0 7px var(--wire)"},{scale:"1"}
            ],{duration:265*scale});
          }
        }
      });
    }
    const draft=app.querySelector(".draft");
    if(draft && draft.textContent!==lastDraft) {
      draft.querySelectorAll<HTMLElement>(".pcard").forEach((el,i)=>{
        el.animate([{opacity:0,transform:"perspective(650px) rotateX(-15deg) translateY(18px)"},{opacity:1,transform:"none"}],
          {duration:300*scale,delay:65*i*scale,fill:"backwards",easing:"ease-out"});
        shine(el,(100+65*i)*scale,scale);
      });
    }
  };
}

