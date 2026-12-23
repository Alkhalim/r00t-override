import { duckMusic } from "./music.ts";
import { warningPattern, type LastWarnings } from "./warning-audio.ts";
import type { Game } from "./engine.ts";
import { RUNNERS } from "./content.ts";

export const AUDITIONS = {
  decrypt: "Runner decrypted",
  touch: "Select",
  accept: "Confirm",
  back: "Back",
  resident: "Driver pulse",
  plating: "Plating",
  aim: "Choose target",
  "to-daemon": "Connect to daemon",
  "to-gate": "Connect to gate",
  queue: "Connect",
  heavy: "Double slot",
  move: "Reorder",
  remove: "Disconnect",
  execute: "Execute",
  dispatch: "Command",
  link: "Operator",
  charge: "Daemon charge",
  dice: "Roll",
  fracture: "Heavy hit",
  offline: "Daemon offline",
  unlock: "Gate breach",
  root: "Root access",
  gate: "Lock",
  impact: "Damage",
  shield: "Buffer",
  mask: "Mask",
  cash: "E-cash",
  corruption: "Corruption",
  fault: "Fault",
  recovery: "Recovery",
  jam: "Jam",
  replay: "Replay",
  reroll: "Cache reroll",
  lowbonus: "Low-roll Buffer",
  install: "Driver install",
  strain: "Strain",
  report: "Trace",
  ping: "Ping",
  heartbeat: "Heartbeat",
  radar: "Radar",
  clear: "Access",
  loss: "Link lost",
} as const;
export type Sound = keyof typeof AUDITIONS;
const variants: Partial<Record<Sound, string[]>> = {
  queue: ["queue", "queue-b", "queue-c"],
  impact: ["impact", "impact-b"],
};
const rotations: Partial<Record<Sound, number>> = {};
const cache = new Map<string, HTMLAudioElement>();
const active = new Set<HTMLAudioElement>();
let enabled = true,
  volume = 65,
  warningVolume = 55;
try {
  enabled = localStorage.getItem("r00t.audio") !== "off";
  const level = localStorage.getItem("r00t.warningVolume");
  if (level !== null && +level >= 0 && +level <= 100) warningVolume = +level;
  const v = localStorage.getItem("r00t.volume");
  if (v !== null && Number.isFinite(+v) && +v >= 0 && +v <= 100) volume = +v;
} catch {}
// Warning voices never evict a command or impact from the four SFX channels.
const timers = new Set<number>();
let currentCycle = "";
const last: LastWarnings = {};
const warningIds = ["heartbeat", "radar"] as const;
function refreshWarnings() {
  for (const id of warningIds) {
    const sound = cache.get(id);
    if (sound) sound.volume = volume * warningVolume / 10000 * Number(sound.dataset.gain);
  }
}
export const getWarningVolume = () => warningVolume;
export function setWarningVolume(value: number) {
  if (!Number.isFinite(value)) return;
  warningVolume = Math.max(0, Math.min(100, value));
  if (warningVolume) refreshWarnings();
  else stopWarnings();
  try { localStorage.setItem("r00t.warningVolume", String(warningVolume)); } catch {}
}
export function stopWarnings() {
  currentCycle = "";
  for (const timer of timers) window.clearTimeout(timer);
  timers.clear();
  for (const id of warningIds) {
    const sound = cache.get(id);
    if (sound) {
      sound.onplaying = null;
      sound.pause();
    }
  }
}

type WarningStart = (id: typeof warningIds[number], elapsedMs: number) => void;

export function startWarnings(g: Game, onStart: WarningStart) {
  if (!enabled || !volume || !warningVolume || document.hidden || g.phase !== "fight") return;
  const key = [g.seed, g.turns, g.depth, g.strain, g.trace, g.pings].join("/");
  if (currentCycle === key) return;
  stopWarnings();
  currentCycle = key;
  const now = performance.now();
  for (const event of warningPattern(g, RUNNERS[g.runner].limits, now, last)) {
    const timer = window.setTimeout(() => {
      timers.delete(timer);
      // A stalled frame should never replay a backlog of beats.
      const time = performance.now();
      if (document.hidden || time - now - event.at > 250) return;
      last[event.id] = time;
      cue(event.id, event.gain, onStart);
    }, event.at);
    timers.add(timer);
  }
}
function stop() {
  stopWarnings();
  for (const a of active) a.pause();
  active.clear();
}
window.addEventListener("pagehide", stop);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
export const soundOn = () => enabled;
export const getVolume = () => volume;
export function setVolume(v: number) {
  if (!Number.isFinite(v)) return;
  volume = Math.max(0, Math.min(100, v));
  if (volume) refreshWarnings();
  else stopWarnings();
  for (const a of active) a.volume = (volume / 100) * Number(a.dataset.gain);
  try {
    localStorage.setItem("r00t.volume", String(volume));
  } catch {}
}
export function toggleSound() {
  enabled = !enabled;
  try {
    localStorage.setItem("r00t.audio", enabled ? "on" : "off");
  } catch {}
  if (!enabled) stop();
  else cue("queue");
}
export function insertCue(cost: number, target?: number | string) {
  if (target === "gate" || typeof target === "number") {
    cue(target === "gate" ? "to-gate" : "to-daemon", cost > 1 ? 1 : .82);
  } else cue(cost > 1 ? "heavy" : "queue");
}
export function audition(key: string) {
  if (Object.prototype.hasOwnProperty.call(AUDITIONS, key)) cue(key as Sound);
}
export function cue(id: Sound, gain = 1, onStart?: WarningStart) {
  if (!enabled || document.hidden || !volume) return;
  const warning = id === "heartbeat" || id === "radar";
  if (warning && !warningVolume) return;
  if (warning) {
    // Bridge consecutive heartbeats to keep the bass from pumping between beats.
    duckMusic(id === "heartbeat" ? 675 : 465, id === "heartbeat" ? .33 : .5);
  } else if (["loss","clear","root","decrypt","offline","ping","unlock"].includes(id)) {
    duckMusic(625);
  }
  const files = variants[id] || [id],
    index = rotations[id] || 0;
  const name = files[index];
  rotations[id] = (index + 1) % files.length;
  let a = cache.get(name);
  if (!a) {
    a = new Audio("./art/audio/" + name + ".ogg");

    cache.set(name, a);
  }
  for (const el of active)
    if (el.paused || el.ended || el === a) active.delete(el);
  if (!warning && active.size >= 4) {
    const oldest = active.values().next().value;
    if (oldest) {
      oldest.pause();
      active.delete(oldest);
    }
  }
  if (a.currentTime) a.currentTime = 0;
  a.dataset.gain = String(gain * (["queue", "move", "remove"].includes(id) ? .75 : .92));
  a.volume = (volume / 100) * Number(a.dataset.gain) * (warning ? warningVolume / 100 : 1);
  if (warning) {
    // Use real playback, including first-use decoding latency. Auditions
    // and a second "playing" event after buffering should not animate.
    const sound = a;
    sound.onplaying = onStart ? () => {
      sound.onplaying = null;
      onStart(id, sound.currentTime * 1000);
    } : null;
  } else active.add(a);
  void a.play().catch(() => {});
}
