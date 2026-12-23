import type { Game } from "./engine.ts";
import { MINI_BOSSES, FINAL_BOSSES, type MiniBoss, type FinalBoss } from "./missions.ts";

type Track = MiniBoss | FinalBoss | "ingress" | "consensus" | "night" | "restored" | "severed";
const bosses = [...FINAL_BOSSES, ...MINI_BOSSES];

export function theme(g?:Game):Track {
  if(g?.phase==="won") return "restored";
  if(g?.phase==="lost") return "severed";
  if(g?.phase!=="fight") return "night";
  // A preassigned boss must not leak into earlier battles. Keep its music
  // until the last escort falls, even if the boss itself is already down.
  return bosses.find(id=>g.foes.some(f=>f.id===id)) ?? (g.depth<2 ? "ingress" : "consensus");
}

type Recording = {
  title:string; gain:number; file?:string; once?:boolean;
  audio?:HTMLAudioElement; run?:number; failed?:boolean; fade?:number; target?:number;
};
// Playback trims match the original stereo masters at -16.2 LUFS before
// the game volume control. Leave each recording's dynamics intact.
const recordings:Record<Track,Recording> = {
  night:     {title:"Worn Electric Piano", gain:.8035, file:"worn-electric-piano"},
  restored:  {title:"The Glowing Epilogue", gain:.8222, file:"the-glowing-epilogue", once:true},
  severed:   {title:"The Last Reply", gain:.9226, file:"the-last-reply", once:true},
  ingress:   {title:"Under Glass", gain:0.881, file:"ingress"},
  consensus: {title:"Quorum", gain:0.7943},
  arbiter:   {title:"Casting Vote", gain:0.881},
  undertow:  {title:"Below the Cut", gain:0.871},
  pendulum:  {title:"Dead Centre", gain:1},
  votive:    {title:"Light a Candle", gain:0.871},
  clamp:     {title:"Pressure Seal", gain:0.9226},
  vise:      {title:"Ratchet Teeth", gain:0.9333},
  purger:    {title:"Exchange Transfusion", gain:0.871},
  pylon:     {title:"Black Monolith", gain:0.8414},
  choir:     {title:"Litany in Red", gain:0.8222},
  crown:     {title:"Throne of Mirrors", gain:0.7943},
  furnace:   {title:"White Heat", gain:0.955},
  janus:     {title:"Both Faces", gain:0.8414},
};
const streams = Object.values(recordings);
let requested:Track="night", run:number|undefined;
let enabled=true, engaged=false, hidden=false;
let level=38, duckLevel=1, duckTimer=0;
try {
  const saved=localStorage.getItem("r00t.musicVolume");
  if(saved!==null && +saved>=0 && +saved<=100) level=+saved;
} catch {}
export const musicVolume=()=>level;
export const musicTitle=()=>recording()?.title ?? "Music unavailable";

function recording(){
  const track=recordings[requested];
  if(!track.failed) return track;
  // A missing file should not take the whole score down with it.
  if(!track.once && requested!=="night" && !recordings.ingress.failed)return recordings.ingress;
  if(!recordings.night.failed)return recordings.night;
}

// Retain the old menu level at the same slider position, with room for SFX.
const volume=(track:Recording)=>level*.0056*track.gain*duckLevel;
function pause(track:Recording){
  if(track.fade)cancelAnimationFrame(track.fade);
  track.target=0;
  if(track.audio){
    track.audio.volume=0;
    track.audio.pause();
  }
}
function fadeTo(track:Recording,target:number,ms:number){
  const audio=track.audio;
  if(!audio || target===track.target)return;
  if(track.fade)cancelAnimationFrame(track.fade);
  track.target=target;
  const from=audio.volume, start=performance.now();
  const fade=(now:number)=>{
    const t=Math.max(0,Math.min(1,(now-start)/ms));
    audio.volume=from+(target-from)*t;
    if(t<1)track.fade=requestAnimationFrame(fade);
    else if(!target)audio.pause();
  };
  track.fade=requestAnimationFrame(fade);
}

function mix(){
  if(!enabled || !level || hidden || document.hidden){
    streams.forEach(pause);
    return;
  }
  if(!engaged)return;
  const track=recording();
  for(const other of streams)if(other!==track && other.target)fadeTo(other,0,390);
  if(!track)return;

  const fallback=()=>{
    if(track.failed)return;
    track.failed=true;
    pause(track);
    mix();
  };
  if(!track.audio){
    const audio=track.audio=new Audio();
    audio.loop=!track.once;
    audio.volume=0;
    audio.onerror=fallback;
    audio.src="./art/sound/"+(track.file ?? requested)+".mp3";
  }
  const audio=track.audio;
  // Keep the piano across the whole session. Battle tracks resume across
  // rooms and trips to the hangar, but start fresh on the next run.
  if(track!==recordings.night && track.run!==run){
    track.run=run;
    if(audio.currentTime || audio.ended)audio.currentTime=0;
  }
  if(audio.ended)return;
  if(audio.paused)void audio.play().catch(err=>{
    if(err.name!=="AbortError" && err.name!=="NotAllowedError")fallback();
  });
  fadeTo(track,volume(track),track.target?95:480);
}

export function syncMusic(g:Game|undefined,sound:boolean){
  enabled=sound;
  requested=theme(g);
  run=g?.started;
  mix();
}
export function setMusicVolume(value:number) {
  if(!Number.isFinite(value))return;
  level=Math.min(100,Math.max(0,value));
  try {localStorage.setItem("r00t.musicVolume",String(level))} catch {}
  mix();
}
export function duckMusic(ms:number,gain=.56){
  if(!enabled || !engaged || !level || hidden || document.hidden)return;
  duckLevel=gain;
  for(const track of streams)if(track.target)fadeTo(track,volume(track),55);
  window.clearTimeout(duckTimer);
  duckTimer=window.setTimeout(()=>{
    duckLevel=1;
    for(const track of streams)if(track.target)fadeTo(track,volume(track),360);
  },ms);
}
function engage(e:Event) {
  if(!e.isTrusted)return;
  const audio=recording()?.audio;
  if(engaged && !(audio?.paused && !audio.ended))return;
  engaged=true;
  mix();
}
for(const type of ["pointerdown","click","keydown"])document.addEventListener(type,engage,true);
window.addEventListener("pagehide",()=>{hidden=true;mix()});
window.addEventListener("pageshow",()=>{hidden=false;mix()});
