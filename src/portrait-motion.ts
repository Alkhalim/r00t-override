import type { RunnerId } from "./content.ts";
import { motionScale } from "./screen-flow.ts";

type Beat = "pick" | "takedown" | "clear";
type Clip = "idle" | "nod" | "lift" | "greet";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const players = new WeakMap<HTMLElement, ReturnType<typeof player>>();

function player(art:HTMLElement, base:HTMLImageElement, runner:RunnerId) {
  const who = runner+"-"+(base.dataset.character ?? "0")+"-"+(base.dataset.portrait ?? "steady");
  const frame = document.createElement("span");
  frame.className = "portrait-film";
  frame.setAttribute("aria-hidden","true");
  art.append(frame);
  const films = new Map<Clip,HTMLVideoElement>();
  function film(name:Clip) {
    const cached = films.get(name);
    if (cached) return cached;
    const v = document.createElement("video");
    v.muted = v.defaultMuted = v.playsInline = true;
    v.loop = name==="idle";
    v.preload = "auto";
    v.dataset.clip = name;
    v.disablePictureInPicture = true;
    v.src = "./art/runners/motion/"+who+"-"+name+".webm";
    frame.append(v);
    films.set(name,v);
    return v;
  }
  const idle = film("idle");
  let active: HTMLVideoElement | undefined;
  let generation = 0;
  let disposed = false;
  const label = art.closest(".portrait-stage")?.querySelector("small");
  const original = label?.textContent ?? "";

  function reveal(v:HTMLVideoElement) {
    const ratio = base.naturalWidth ? base.naturalWidth/base.naturalHeight
      : v.videoWidth*1.06/(v.videoHeight*1.14);
    frame.style.setProperty("--portrait-ratio",String(ratio));
    for (const other of films.values()) other.classList.toggle("on-air",v===other);
    art.classList.add("film-ready");
  }

  function rest() {
    generation++;
    active?.pause();
    active = undefined;
    art.classList.remove("reacting");
    delete art.dataset.beat;
    delete art.dataset.pose;
    if (label) label.textContent = original;
    if (disposed || reduced.matches || !art.isConnected) return;
    if (idle.readyState >= 2 && !idle.error) reveal(idle);
    else art.classList.remove("film-ready");
    // All tracks start and finish in the identical neutral pose.
    void idle.play().catch(()=>{if (!active) art.classList.remove("film-ready");});
  }

  idle.onplaying = () => {if (!active && !disposed && art.isConnected) reveal(idle);};
  idle.onerror = () => {if (!active) art.classList.remove("film-ready");};
  if (art.closest(".runner-pane") && motionScale()) {
    film("nod");
    film("lift");
  }
  rest();

  async function react(name:Clip, beat:Beat, speed:number, quote:string) {
    const token = ++generation;
    const v = film(name);
    if (active && active!==v) active.pause();
    active = v;
    v.currentTime = 0;
    v.playbackRate = speed;
    const finish = () => { if (!disposed && generation===token) rest(); };
    v.onended = v.onerror = finish;
    try {
      await v.play();
      if (disposed || generation!==token || !art.isConnected) return;
      idle.pause();
      idle.currentTime = 0;
      reveal(v);
      art.classList.add("reacting");
      art.dataset.beat = beat;
      art.dataset.pose = beat==="clear" ? "clear" : name;
      if (label && quote) label.textContent = "“"+quote+"”";
    } catch { finish(); }
  }
  function dispose() {
    disposed = true;
    rest();
    for (const v of films.values()) {
      v.onplaying = v.onerror = v.onended = null;
      v.pause();
      v.removeAttribute("src");
      v.load();
    }
    frame.remove();
    art.classList.remove("film-ready");
  }
  return {react,dispose};
}

function mount(base:HTMLImageElement, runner:RunnerId) {
  const art = base.parentElement!;
  players.get(art)?.dispose();
  players.delete(art);
  if (!reduced.matches && !art.classList.contains("cipher"))
    players.set(art,player(art,base,runner));
}

export function updatePortrait(base:HTMLImageElement,runner:RunnerId) {
  if (base.parentElement?.classList.contains("live-face")) mount(base,runner);
}

export function wakePortraits(root:HTMLElement, runner:RunnerId, previous?:HTMLElement|null) {
  for (const base of root.querySelectorAll<HTMLImageElement>(
    ".portrait-stage .face-base,.runner-pane .face-base,.rig-display .face-base,.loadout-portrait .face-base")) {
    const art = base.parentElement!;
    // Keep the video clock intact when a queue edit redraws the board.
    if (previous && art.closest(".runner-pane") && previous.querySelector<HTMLImageElement>(".face-base")?.src===base.src) {
      art.replaceWith(previous);
      continue;
    }
    art.classList.add("live-face");
    art.dataset.actor = runner;
    mount(base,runner);
  }
}

reduced.addEventListener("change",()=>{
  document.querySelectorAll<HTMLImageElement>(".live-face[data-actor] .face-base")
    .forEach(img=>mount(img,img.parentElement!.dataset.actor as RunnerId));
});

export async function playPose(art:HTMLElement, beat:Beat, quote = "") {
  const scale = beat==="pick" ? 1 : motionScale();
  if (!scale || reduced.matches) return;
  // Greetings are recorded for the undamaged directory portraits. Combat
  // reactions always use the current Strain-specific tracks.
  const clip = beat==="pick" ? "greet" : beat==="takedown" ? "nod" : "lift";
  const rate = beat==="pick" ? 1 : beat==="clear" ? 1.32 : 1.38;
  await players.get(art)?.react(clip,beat,rate/scale,quote);
}
