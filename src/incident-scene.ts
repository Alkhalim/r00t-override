import type { Game } from "./engine.ts";
import { endingScene, incidentFile, victoryMethod, type GalleryEntry, type Incident, type EndingKind } from "./incidents.ts";
import { animatePlate, shots, type Action } from "./incident-motion.ts";
import { RUNNERS } from "./content.ts";
import { motionScale } from "./screen-flow.ts";
import { cue, type Sound } from "./audio.ts";

const accents:Record<Action,Sound>={
  crown:"cash", broadcast:"link", watchtower:"plating", bloom:"recovery",
  seal:"accept", paint:"mask", channel:"unlock", wings:"decrypt",
  glass:"fracture", blast:"offline", breach:"heavy", arc:"fault", gas:"mask",
  beam:"report", flood:"charge", orbit:"ping", swarm:"dice", grind:"plating",
  scope:"impact", fall:"offline", torch:"fracture", siren:"report", fault:"fault",
  scan:"mask", pulse:"heartbeat", ice:"mask", surge:"strain", cells:"corruption",
  split:"offline", steam:"charge", burst:"impact",
};

export function preloadIncident(g: Game) {
  const img = new Image();
  img.src=incidentFile(endingScene(g)[0]);
  return img;
}

// A new ending advances automatically. On replay the last frame remains
// available for reading. A missing plate must never block the debrief.
export async function playIncident(g: Game, still=preloadIncident(g), revealResults?:()=>void) {
  const kind = g.phase==="won" ? victoryMethod(g) : g.pings>=3 ? "trace" : "strain";
  return project(endingScene(g), kind, g.runner, still, "Back to results", revealResults);
}

export function replayEnding(entry:GalleryEntry) {
  const still = new Image();
  still.src = incidentFile(entry.scene[0]);
  return project(entry.scene, entry.kind, entry.runner, still, "Back to gallery");
}

async function project([title,report]:Incident, outcome:EndingKind, runner:GalleryEntry["runner"],
                       still:HTMLImageElement, back:string, revealResults?:()=>void) {
  const replay=!revealResults;
  const speed=motionScale();
  const won=outcome==="gate" || outcome==="offline";
  const duration=(replay?1:speed)*(won?5500:4900);
  const label=won && runner!=="any" ? RUNNERS[runner].name+" · "+(outcome==="gate"?"Exit gate opened":"Root offline")
    : outcome==="trace"?"Third ping confirmed":"Strain limit reached";
  const [kind,x,y,ink]=shots[title];
  const allowMotion=speed>0 && !document.hidden;
  if(!replay && !allowMotion) return revealResults?.();
  try {
    await Promise.race([still.decode(),new Promise(resolve=>setTimeout(resolve,700))]);
  } catch { return revealResults?.(); }
  if(!still.naturalWidth || document.hidden) return revealResults?.();
  const film=document.createElement("dialog");
  film.className=won?"incident-film victory-film":"incident-film";
  film.setAttribute("aria-labelledby","incident-title");
  film.setAttribute("aria-describedby","incident-text");
  film.style.setProperty("--flare",ink);
  film.style.setProperty("--origin",x+"% "+y+"%");
  film.style.setProperty("--span",duration+"ms");
  film.innerHTML=`<article>
    <div class="incident-meta"><span>${label}</span><i></i>
    <button type="button" autofocus>${replay?back:"Skip"} <kbd>Esc</kbd></button></div>
    <div class="incident-frame"><div class="incident-camera"><canvas aria-hidden="true"></canvas></div></div>
    <div class="incident-caption"><h2 id="incident-title"></h2><p id="incident-text"></p></div>
    </article>`;
  film.querySelector("h2")!.textContent=title;
  film.querySelector("p")!.textContent=report;
  still.alt="";
  film.querySelector(".incident-camera")!.prepend(still);
  document.body.append(film);
  document.body.classList.add("watching-incident");
  film.showModal();
  const button=film.querySelector("button")!;
  const cleanup=new AbortController();
  const {signal}=cleanup;
  let stop=()=>{}, timer=0, sound=0;
  if(allowMotion) {
    film.classList.add("projecting");
    stop=animatePlate(film.querySelector("canvas")!,title,duration,won);
    sound=window.setTimeout(()=>cue(accents[kind],.67),duration*.25);
  }
  await new Promise<void>(resolve=>{
    function close(){
      cleanup.abort();
      clearTimeout(timer);
      clearTimeout(sound);
      stop();
      resolve();
    }
    button.addEventListener("click",close,{signal});
    film.addEventListener("cancel",e=>{e.preventDefault();close()},{signal});
    film.addEventListener("keydown",e=>{
      e.stopPropagation();
      if(e.key==="Escape"){e.preventDefault();close()}
    },{signal});
    document.addEventListener("visibilitychange",()=>{if(document.hidden)close()},{signal});
    if(!replay)timer=window.setTimeout(close,duration);
  });
  try {
    revealResults?.();
    if(allowMotion && !document.hidden) {
      await film.animate([{opacity:1},{opacity:0}],{duration:185*speed,fill:"both"}).finished.catch(()=>{});
    }
  } finally {
    film.close();
    film.remove();
    document.body.classList.remove("watching-incident");
  }
}

