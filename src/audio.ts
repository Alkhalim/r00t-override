export const AUDITIONS = {
  queue: "Connect",
  heavy: "Double slot",
  move: "Reorder",
  remove: "Disconnect",
  execute: "Execute",
  gate: "Lock",
  impact: "Integrity",
  shield: "Defense",
  reroll: "Cache reroll",
  lowbonus: "Low-roll Buffer",
  install: "Driver",
  strain: "Strain",
  report: "Trace",
  ping: "Ping",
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
  volume = 65;
try {
  enabled = localStorage.getItem("r00t.audio") !== "off";
  const v = localStorage.getItem("r00t.volume");
  if (v !== null && Number.isFinite(+v) && +v >= 0 && +v <= 100) volume = +v;
} catch {}
function stop() {
  for (const a of active) a.pause();
  active.clear();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
export const soundOn = () => enabled;
export const getVolume = () => volume;
export function setVolume(v: number) {
  if (!Number.isFinite(v)) return;
  volume = Math.max(0, Math.min(100, v));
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
export function insertCue(cost: number) {
  cue(cost > 1 ? "heavy" : "queue");
}
export function audition(key: string) {
  if (Object.prototype.hasOwnProperty.call(AUDITIONS, key)) cue(key as Sound);
}
export function cue(id: Sound) {
  if (!enabled || document.hidden || !volume) return;
  const files = variants[id] || [id],
    index = rotations[id] || 0;
  const name = files[index];
  rotations[id] = (index + 1) % files.length;
  let a = cache.get(name);
  if (!a) {
    a = new Audio("./art/audio/" + name + ".ogg");
    a.dataset.gain = String(
      ["queue", "remove", "move"].includes(id) ? 0.72 : 0.94,
    );
    cache.set(name, a);
  }
  for (const el of active)
    if (el.paused || el.ended || el === a) active.delete(el);
  if (active.size >= 2) {
    const oldest = active.values().next().value;
    if (oldest) {
      oldest.pause();
      active.delete(oldest);
    }
  }
  if (a.currentTime) a.currentTime = 0;
  a.volume = (volume / 100) * Number(a.dataset.gain);
  active.add(a);
  void a.play().catch(() => {});
}
