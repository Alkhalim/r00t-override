type Sound =
  | "queue"
  | "execute"
  | "impact"
  | "gate"
  | "report"
  | "strain"
  | "clear"
  | "loss";
let enabled = true;
try {
  enabled = localStorage.getItem("r00t.audio") !== "off";
} catch {}
const channels: HTMLAudioElement[] = [];
export const soundOn = () => enabled;
export function toggleSound() {
  enabled = !enabled;
  try {
    localStorage.setItem("r00t.audio", enabled ? "on" : "off");
  } catch {}
  if (!enabled) for (const a of channels) a.pause();
  else cue("queue");
}
export function cue(id: Sound) {
  if (!enabled || document.hidden) return;
  const audio = new Audio("./art/audio/" + id + ".ogg");
  audio.volume = id === "queue" ? 0.38 : 0.58;
  for (let i = channels.length - 1; i >= 0; i--)
    if (channels[i].paused || channels[i].ended) channels.splice(i, 1);
  if (channels.length >= 5) channels.shift()?.pause();
  channels.push(audio);
  void audio.play().catch(() => {});
}
