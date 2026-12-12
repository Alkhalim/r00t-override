import {
  daemonFigure,
  integrityBand,
  intentMarkup,
  inactivePlan,
  type DaemonPlan,
} from "./daemon-intent.ts";
import {
  EFFECTS,
  effectsOf,
  lightArt,
  programArt,
  type Effect,
} from "./effect-art.ts";
import { queueForecast, span } from "./queue-forecast.ts";
import { driverKey, gearKey, type TriggerPlans } from "./trigger-forecast.ts";
import { planDetail, planLegend, planLines } from "./trigger-ui.ts";
import { projection } from "./board-preview.ts";
import { systemMap } from "./system-map.ts";
import { mountPatchBay } from "./patch-bay.ts";
import { DAEMON_ART } from "./daemon-emitters.ts";
import { runnerPortrait } from "./runner-portrait.ts";
import { bindQueueDrag } from "./queue-drag.ts";
import { decorateTerms, setRunnerTerms } from "./terms.ts";
import {
  AUDITIONS,
  audition,
  getVolume,
  setVolume,
  insertCue,
  cue,
  soundOn,
  toggleSound,
} from "./audio.ts";
import { playBattle, holdOutcome, skipAnimation } from "./battle-fx.ts";
import {
  paceLabel,
  changePace,
  motionScale,
  outcome,
  switchScreen,
} from "./screen-flow.ts";
import {
  CARDS,
  CARD_ROLLS,
  RUNNERS,
  FOES,
  EXCLUSIVE,
  runtimeOf,
} from "./content.ts";
import type { RunnerId, CardDef } from "./content.ts";
import {
  LAYERS,
  NODES,
  EVENTS,
  ROOT_PROFILES,
  rootProfile,
  watchdog,
} from "./missions.ts";
import { GEAR, LOADOUTS, MILESTONES, SKINS, DIFFICULTIES } from "./gear.ts";
import { EVENT_ART, GEAR_ART } from "./mesh-art.ts";
import { gearNote, gearRack, gearSummary, lightHardware } from "./gear-ui.ts";
import {
  driverList,
  driverNote,
  driverSummary,
  lightDrivers,
  resident,
} from "./driver-ui.ts";
import {
  restoreLibrary,
  runnerLimits,
  PATCH_PRICE,
  createGame,
  prepareRig,
  preloadable,
  draftPartners,
  alternateSignature,
  exchangeSignature,
  EXCHANGE_PRICE,
  openingScan,
  equipRig,
  selectRoute,
  vaultOffers,
  reinforced,
  node,
  card,
  cardRoll,
  rollText,
  alive,
  validTargets,
  usedSlots,
  slotCapacity,
  overloadCost,
  enqueue,
  takeClear,
  SERVICE_NAMES,
  COMBAT_STOPS,
  stopIndex,
  serviceInfo,
  serviceOffers,
  serviceReason,
  takeService,
  applyEvent,
  rareOffer,
  eventReason,
  applyEdit,
  buyHardware,
  buyPatch,
  removable,
  patchOffer,
  reorderQueue,
  interlock,
  editKind,
  deckGrowth,
  requiredPick,
  replacementChoices,
  resumeRefit,
  recoveredCard,
} from "./engine.ts";
import type { Game, Card, Foe } from "./engine.ts";
import {
  emptyProfile,
  checkProfile,
  equipmentPool,
  maxRank,
  kitLabel,
  availableSkins,
} from "./progression.ts";
import type { Profile } from "./progression.ts";

const app = document.querySelector<HTMLElement>("#app")!;
const overlay = document.querySelector<HTMLElement>("#overlay")!;
const SAVE = "drossfront.root.run.2",
  META = "drossfront.root.profile.1";
function read<T>(key: string): T | undefined {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || undefined;
  } catch {
    return undefined;
  }
}
let profile: Profile = read<Profile>(META) || emptyProfile();
let g: Game | undefined = read<Game>(SAVE);
if (g?.version !== 2) g = undefined;
else {
  restoreLibrary(g);
  resumeRefit(g);
}
let runner: RunnerId = g?.runner || "corpo",
  rank = 0,
  hangar = true,
  selected: number | null = null,
  insertion: number | undefined,
  rigPicks: string[] = [],
  modal = "",
  offer = "",
  modalArg = "",
  flash = "",
  unlockFlash = "",
  storageOK = true;
let focusReturn: HTMLElement | null = null;
let connectionNote = "";
let inspectedPartition = "";
let visibleForecast: ReturnType<typeof queueForecast> | undefined;
function currentPlans(): TriggerPlans {
  return selected === null && !playing ? visibleForecast?.triggers ?? {} : {};
}
let keyboardMode = false,
  lastTick = performance.now();
function clockActive() {
  const t = performance.now();
  if (
    g &&
    !hangar &&
    !document.hidden &&
    g.phase !== "lost" &&
    g.phase !== "won"
  )
    g.activeMs = (g.activeMs || 0) + Math.max(0, t - lastTick);
  lastTick = t;
}
function duration(ms: number) {
  const sec = Math.floor((ms || 0) / 1000);
  return Math.floor(sec / 60) + "m " + String(sec % 60).padStart(2, "0") + "s";
}
window.addEventListener("pagehide", () => {
  clockActive();
  if (g) put(SAVE, g);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    const t = performance.now();
    if (g && !hangar && g.phase !== "lost" && g.phase !== "won") {
      g.activeMs = (g.activeMs || 0) + Math.max(0, t - lastTick);
      put(SAVE, g);
    }
    lastTick = t;
  } else lastTick = performance.now();
});
document.addEventListener(
  "pointerdown",
  () => {
    keyboardMode = false;
  },
  { passive: true },
);
document.addEventListener(
  "keydown",
  () => {
    keyboardMode = true;
  },
  true,
);
const color = (r: RunnerId) => RUNNERS[r].color;

let playing = false;
const escape = (s: unknown) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function put(key: string, data: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    storageOK = false;
  }
}
function persist() {
  if (g) {
    const got = checkProfile(profile, g);
    if (got.length) unlockFlash = "Unlocked · " + got.join(" / ");
    put(SAVE, g);
  }
  put(META, profile);
}
function speak(s: string) {
  document.querySelector<HTMLElement>("#announcer")!.textContent = s;
}
function tell(s: string) {
  flash = s;
  speak(s);
}
const sprite = (group: string, id: string, cls = "") =>
  `<img alt="" draggable="false" class="sprite ${cls}" src="./art/${group}/${id}.webp">`;
const logo = () =>
  '<svg class="mesh-mark" width="36" height="28" viewBox="0 0 36 28" aria-hidden="true"><path fill="#559fa6" d="m1 18 32-4-7 9-17 2zM4 26l23-3-3 3-18 2z"/><path fill="#f3c477" d="m3 16 31-4-7 8-17 2zM8 11l4-1V6l3-.5v4l4-.5V3l3-.5v6l4-.5v4l-18 2z"/><path fill="#141726" d="m12 11 3-.4v1.5l-3 .4zm6-.9 3-.4v1.5l-3 .4z"/></svg><span>R00T OVERRIDE</span>';
const pad = (n: number) => String(n).padStart(2, "0");
const typeLabel = (d: CardDef) =>
  '<span class="type-label" data-kind="' + d.kind + '">' + d.kind + "</span>";
const btn = (
  a: string,
  label: string,
  cls = "btn",
  v: unknown = "",
  disabled = false,
  title = "",
) =>
  `<button type="button" class="${cls}" data-a="${a}" data-v="${escape(v)}" ${disabled ? "disabled" : ""} ${title ? 'title="' + escape(title) + '"' : ""}>${label}</button>`;
const chip = (s: string, cls = "") =>
  `<span class="chip ${cls}">${escape(s)}</span>`;
function titleContext() {
  if (!g || hangar) return "Select runner";
  if (g.phase === "fight") return node(g).name;
  const labels = {
    loadout: "Rig setup",
    route: g.servicePending ? SERVICE_NAMES[g.depth] : "Partition selector",
    edit: editKind(g) === "patch" ? "Patch compiler" : "Routine library",
    clear: "Layer clear",
    event: "Service interrupt",
    won: "Root access",
    lost: "Connection lost",
  };
  return labels[g.phase];
}
function header(possible?: Game[]) {
  const live = g && !hangar;
  const identity =
    live && g!.phase === "fight"
      ? battleStats(possible!) + gearRack(g!, currentPlans())
      : btn("hangar", logo(), "brand", "", false, "Runner directory") +
        '<span class="location">' +
        titleContext() +
        "</span>";
  const actions = live
    ? btn("deck", "Program", "navbtn") +
      btn("rigview", "Rig", "navbtn") +
      btn("log", "Log", "navbtn")
    : btn("registry", "Unlocks", "navbtn");
  const enabled = soundOn();
  const speaker = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 9h4l6-5v16l-6-5H3z"/>${
    enabled
      ? '<path class="sound-waves" d="M16 8a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14"/>'
      : '<path class="mute-cut" d="m3 3 18 18"/><path class="mute-slash" d="m3 3 18 18"/>'
  }</svg>`;
  return `<header class="topbar"><div class="topinner">${identity}<nav aria-label="Game tools">${actions}<button type="button" class="navbtn audio-control" data-a="audio" aria-label="Sound effects" aria-pressed="${enabled}" title="${enabled ? "Mute sound" : "Unmute sound"}">${speaker}</button></nav></div></header>`;
}
function intro() {
  const r = RUNNERS[runner],
    finished = g?.phase === "lost" || g?.phase === "won";
  const portraits = (Object.keys(RUNNERS) as RunnerId[])
    .map((id) => {
      const x = RUNNERS[id];
      return `<button data-a="runner" data-v="${id}" type="button" aria-pressed="${runner === id}" class="dossier ${runner === id ? "active" : ""}" style="--class:${color(id)}"><div class="window-title"><strong>${x.name}</strong>${runner === id ? '<i class="selection-dot" aria-label="Selected"></i>' : ""}</div><div class="portrait"><img class="sprite" alt="" src="./art/${x.portrait}.webp"></div><div class="dossier-caption">${x.role}</div>
        <div class="runner-limits"><span>Strain <b>${x.limits.strain}</b></span><span>Trace / ping <b>${x.limits.trace}</b></span></div></button>`;
    })
    .join("");
  const ranks = DIFFICULTIES.map((d, i) =>
    btn(
      "rank",
      escape(d.name),
      "rank " + (rank === i ? "picked" : ""),
      i,
      i > maxRank(profile, runner),
      i > maxRank(profile, runner)
        ? "Win the previous rank with this runner."
        : d.desc,
    ),
  ).join("");
  return `<div class="wrap lobby">
 ${g ? `<div class="resume"><div><b>${finished ? (g.phase === "won" ? "Registry restored" : "Connection lost") : "Run in progress"}</b><span>${RUNNERS[g.runner].name} · Stop ${stopIndex(g) + 1}/9 · ${DIFFICULTIES[g.rank].name}</span></div>${btn("resume", finished ? "View run result" : "Resume run", finished ? "btn" : "primary")}</div>` : ""}
 <div class="dossier-grid" aria-label="Select your runner">${portraits}</div>
 <section class="launch-panel" style="--class:${color(runner)}"><div class="launch-icon">${sprite(GEAR_ART, LOADOUTS[runner].fixed[0] || "folder")}</div><div class="launch-desc">${runner === "corpo" ? "<small>Marseille, France</small>" : ""}<h3>${r.name} rig</h3><p>${escape(kitLabel(runner))}</p><small>${LOADOUTS[runner].fixed.map((id) => GEAR[id].desc).join(" ") || "A fresh selection of modules every run."}</small></div><div class="launch-actions"><span class="eyebrow">Security level</span><div class="ranks">${ranks}</div><div class="launch-buttons">${btn("starter", "View deck", "btn")}${btn("start", "Configure rig", "primary")}</div></div></section></div>`;
}
function resource(key: "buffer" | "mask" | "tags" | "cash", name: string) {
  return `<span class="rig-stat" data-res="${key}" ${key === "tags" && !g!.tags ? "hidden" : ""}>${name} <b class="live-value">${g![key]}</b></span>`;
}
function meter(id: "strain" | "trace", name: string, possible?: Game[]) {
  const x = g!;
  const max = runnerLimits(x.runner)[id];
  const bar = `<progress aria-label="${name}" max="${max}" value="${x[id]}"></progress>`;
  // Fill the current Trace bar through a rollover. The new ping is marked
  // separately, and the label reports the actual remainder.
  const track = possible
    ? `<span class="meter-track" title="${name} after cycle · ${span(possible.map((p) => p[id]))}/${max}">${bar}${projection(
        x[id],
        possible.map(
          (p) => p[id] + (id === "trace" ? (p.pings - x.pings) * max : 0),
        ),
      ).bands(max)}</span>`
    : bar;
  return `<div class="meter ${id}" data-res="${id}"><span class="window-title">${name}</span><div class="meter-body"><b><span class="live-value">${x[id]}</span><small>/${max}</small></b>${track}</div></div>`;
}
function pingMeter(possible?: Game[]) {
  const x = g!;
  const next = projection(
    x.pings,
    (possible ?? [x]).map((p) => p.pings),
  );
  const pips = Array.from(
    { length: 3 },
    (_, i) =>
      `<i class="${i < x.pings ? "lit" : ""}" data-preview="${next.marker(i)}"></i>`,
  ).join("");
  return `<div class="ping-count" data-res="pings">Pings <span class="pips" aria-label="${x.pings} of 3 pings${next.changed ? ", projected " + next.range : ""}">${pips}</span></div>`;
}
function runnerFace() {
  const { state, src, alt } = runnerPortrait(g!.runner, g!.strain);
  return `<img class="sprite" data-portrait="${state}" src="${src}" alt="${alt}"><b>${RUNNERS[g!.runner].name}</b>`;
}
function battleStats(possible: Game[]) {
  return (
    '<section class="battle-stats" aria-label="Runner status"><div class="vital-meters">' +
    meter("strain", "Strain", possible) +
    meter("trace", "Trace", possible) +
    '</div><div class="ward-row">' +
    pingMeter(possible) +
    resource("buffer", "Buffer") +
    resource("mask", "Mask") +
    resource("cash", "E-cash") +
    resource("tags", "Tags") +
    "</div></section>"
  );
}
function status() {
  const meters = meter("strain", "Strain") + meter("trace", "Trace");
  return `<section class="statusline" aria-label="Runner status"><div class="status-runner">${runnerFace()}</div>${meters}${pingMeter()}${resource("cash", "₠")}</section>`;
}
function pathbar() {
  const x = g!;
  const index = stopIndex(x);
  const stops = LAYERS.flatMap((layer, i) =>
    SERVICE_NAMES[i] ? [SERVICE_NAMES[i], layer] : [layer],
  );
  return `<div class="pathbar"><div aria-label="Stop ${index + 1} of 9" class="track">${stops.map((name, i) => `<span title="${name}" class="${i < index ? "done" : i === index ? "current" : ""} ${COMBAT_STOPS.includes(i) ? "" : "service-mark"}"></span>`).join("")}</div><span>Stop ${pad(index + 1)} / ${stops[index]}</span><span class="difficulty">${DIFFICULTIES[x.rank].name}</span></div>`;
}
function screenIntro(_eye: string, title: string, body: string) {
  return `<div class="screen-intro"><h1>${title}</h1><p>${body}</p></div>`;
}
function gearBox(id: string, action: string, chosen = false, suffix = "") {
  const h = GEAR[id];
  const tag = action ? "button" : "div";
  return `<${tag} class="gear-box ${chosen ? "chosen" : ""}" ${action ? `data-a="${action}" data-v="${id}" aria-pressed="${chosen}"` : ""}>${sprite(GEAR_ART, id)}<div><strong>${h.name}</strong><small>${h.desc}</small>${suffix ? `<em>${suffix}</em>` : ""}</div></${tag}>`;
}
function loadout() {
  const x = g!,
    l = LOADOUTS[x.runner];
  return `${screenIntro("Preflight / " + RUNNERS[x.runner].name, "Assemble your rig", l.picks ? "Choose " + l.picks + " field module" + (l.picks > 1 ? "s" : "") + " for this run." : "Your Breach Rig comes fully fitted. You can buy field modules between layers.")}<div class="loadout-layout"><aside class="loadout-portrait"><img class="sprite" src="./art/${x.runner}.webp" alt=""><h2>${RUNNERS[x.runner].name}</h2></aside><div>${l.fixed.length ? `<span class="eyebrow">Standard issue</span><div class="gear-grid fixed">${l.fixed.map((id) => gearBox(id, "")).join("")}</div>` : ""}${l.picks ? `<div class="section-title slim"><h3>Field modules</h3>${chip(rigPicks.length + " / " + l.picks + " selected")}</div><div class="gear-grid">${x.kitOffers.map((id) => gearBox(id, "pickgear", rigPicks.includes(id))).join("")}</div>` : ""}<div class="actions">${btn("equip", "Connect to the Mesh", "primary", "", rigPicks.length !== l.picks)}</div></div></div>`;
}
function scanLine(x: Game, id: string) {
  const s = openingScan(x, id);
  const delta = (n: number) => (n > 0 ? "+" + n : String(n));
  return `<span class="scan-line"><small>Opening cycle · empty queue</small><strong>${delta(s.strain)} Strain · ${delta(s.trace)} Trace${s.lost ? " · Link lost" : ""}</strong></span>`;
}
function rootBrief(x: Game, art = true) {
  if (x.depth < NODES.length - 2) return "";
  const key = rootProfile(x.seed),
    profile = ROOT_PROFILES[key];
  const roster = art
    ? `<div class="root-roster">${profile.foes.map((id) => `<span>${daemonArt(id)}<small>${FOES[id].name}</small></span>`).join("")}</div>`
    : "";
  const opening =
    x.depth === NODES.length - 1 && x.phase === "edit"
      ? `<div class="root-opening">${scanLine(x, x.nodeId)}</div>`
      : "";
  return `<aside class="root-intel" data-root-profile="${key}" aria-label="Final encounter preview"><div><small>Layer 06 · Black Pylon</small><h3>${profile.name}</h3><p>${profile.rule} ${profile.response}</p>${x.phase === "edit" ? `<p><b>Root Watchdog</b> · ${watchRule(5, "black-pylon", x.seed)}</p>` : ""}</div>${roster}${opening}</aside>`;
}
function missionBrief() {
  return `<aside class="mission-brief" aria-label="Mission briefing">
    <div class="brief-feed"><img src="./art/john-runner.webp" alt=""></div>
    <div class="brief-message">
      <div class="brief-channel"><strong>John Runner</strong><span>Mission briefing</span></div>
      <p>“At dawn, Meridian wipes the independent ferries off the timetable. Get through six layers of ICE and restore the routes at root. Leave the pilots’ names out of it.”</p>
    </div>
    <svg class="brief-signal" aria-hidden="true" viewBox="0 0 226 60" fill="none" stroke="currentColor">
      <path opacity=".35" d="M0 30H226M18 8H22M20 6V10M204 52H208M206 50V54"/>
      <path stroke-width="2.5" d="M16 28v4m6-6v8m6-6v4m6-9v14m6-19v24m6-31v38m6-29v20m6-13v6m6-8v10m6-6v2m6-5v8m6-16v24m6-36v48m6-39v30m6-25v20m6-28v36m6-25v14m6-11v8m6-6v4m6-5v6m6-5v4m6-9v14m6-21v28m6-25v22m6-29v36m6-30v24m6-16v8m6-10v12m6-8v4m6-5v6m6-5v4"/>
    </svg>
  </aside>`;
}
function watchRule(depth: number, id: string, seed: number) {
  const w = watchdog(depth, id, seed);
  if (!w) return "";
  return `Open ${w.locks} locks or deal ${w.damage} Integrity damage this cycle to prevent ${w.strength} ${w.report ? "Trace (Mask blocks)" : "Feedback (Buffer blocks)"}.`;
}
function servicePanel(x: Game, map: ReturnType<typeof systemMap>) {
  const { depth, id } = map.service!;
  const offer = serviceInfo(x, depth, id);
  const reason = map.current ? serviceReason(x, id) : "";
  const past = depth <= x.depth && !map.current;
  const status = map.current
    ? "Choose one"
    : past
      ? x.services?.[depth]?.picked === id
        ? "Taken"
        : "Bypassed"
      : "Preview";
  const price = offer.price ? "₠ " + offer.price : "Free";
  const action = map.current
    ? btn(
        "service",
        reason ||
          (offer.hardware
            ? "Fit module"
            : id === "benchPatch"
              ? "Choose card"
              : offer.name),
        "primary",
        id,
        !!reason,
      ) + btn("service", "Pass", "btn", "leave")
    : btn("inspectnode", "Return to " + map.returnTitle, "btn", map.returnId);
  return `<div class="system-route">${map.markup}<article class="route-card map-inspector service-panel" aria-label="Service details">
    <div class="map-address">${SERVICE_NAMES[depth]} / ${status}</div>
    <h2 class="window-title">${offer.name}</h2>
    <div class="service-image">${sprite(offer.hardware ? GEAR_ART : EVENT_ART, offer.art)}</div>
    <div class="service-quote"><b>${price}</b><span>Balance ₠ ${x.cash}</span></div>
    <p>${offer.desc}</p>
    ${
      map.current
        ? `<div class="route-comparison service-options">${serviceOffers(
            x,
            depth,
          )
            .map((key) => {
              const option = serviceInfo(x, depth, key);
              return `<button data-a="inspectnode" data-v="service-${depth}-${key}" aria-pressed="${key === id}">${sprite(option.hardware ? GEAR_ART : EVENT_ART, option.art)}<span>${option.name}</span><b>${option.price ? "₠ " + option.price : "Free"}</b></button>`;
            })
            .join("")}</div>`
        : ""
    }
    ${!map.current && !past ? "<small>Offers update on arrival based on your rig.</small>" : ""}
    <div class="map-connect">${action}${btn("mapfocus", "Back to map", "textbtn map-back")}</div>
  </article></div>${rootBrief(x, x.depth < 5)}`;
}
function route() {
  const x = g!;
  const map = systemMap(x, inspectedPartition);
  const { depth, selected: n } = map;
  const current = map.current;
  if (map.service) return servicePanel(x, map);
  const layer = LAYERS[depth];
  const watch = watchRule(depth, n.id, x.seed);
  const protocol = depth === 5 ? ROOT_PROFILES[rootProfile(x.seed)] : undefined;
  const action = current
    ? btn("route", "Connect to " + n.name, "primary", n.id)
    : btn("inspectnode", "Return to " + map.returnTitle, "btn", map.returnId);
  const rewards = n.vault ? vaultOffers(x, depth).map((id) => CARDS[id]) : [];
  return `${x.depth === 0 ? missionBrief() : ""}<div class="system-route">${map.markup}<article class="route-card map-inspector" aria-label="Partition details">
    <div class="map-address">${layer} / ${current ? "Available" : x.path[depth] === n.id ? "Cleared" : depth < x.depth ? "Bypassed" : "Ahead"}</div><h2 class="window-title">${n.name}</h2>
    <div class="route-art" style="background-image:url(./art/surfaces/${layer.toLowerCase()}.svg)">${n.foes.map((id) => `<figure>${daemonArt(id)}<figcaption>${FOES[id].name}<small>${FOES[id].hp + x.rank} Integrity</small></figcaption></figure>`).join("")}</div>
    <div class="tags">${chip(n.gate + (x.rank ? 1 : 0) + " locks")}${n.hazard ? chip("Archive patch", "gold") : ""}${reinforced(depth, n) ? chip("Reinforced ICE", "gold") : ""}${n.bonus ? chip(n.bonus === "bounty" ? "₠ +3 bounty" : "Recover 2 Strain", "lime") : ""}</div>
    ${rewards.length ? `<details class="map-loot"><summary><b>Recover one</b>${rewards.map((d) => d.name).join(" or ")}</summary>${rewards.map((d) => `<p><b>${d.name}</b> · ${typeLabel(d)} · ${d.cost} ${d.cost === 1 ? "slot" : "slots"}<br>${d.text}</p>`).join("")}</details>` : ""}
    ${watch ? `<p class="map-watch"><b>Watchdog</b>${watch}</p>` : ""}
    ${protocol && x.depth < 4 ? `<p class="map-watch"><b>${protocol.name}</b>${protocol.rule} ${protocol.response}</p>` : ""}
    ${
      current
        ? `<div class="route-comparison"><small>Opening cycle · empty queue</small>${map.openings
            .map(({ node: option, scan }) => {
              return `<button data-a="inspectnode" data-v="${option.id}" aria-pressed="${option.id === n.id}"><span>${option.name}</span><b>${scan.strain} Strain</b><b>${scan.trace} Trace</b>${scan.lost ? "<strong>Link lost</strong>" : ""}</button>`;
            })
            .join("")}</div>`
        : ""
    }
    <details class="briefing"><summary>${n.place}</summary><p>${n.brief}</p>${n.foes.map((id) => `<p><b>${FOES[id].name}</b> · ${FOES[id].about}</p>`).join("")}</details>
    <div class="map-connect">${action}${btn("mapfocus", "Back to map", "textbtn map-back")}</div></article></div>${rootBrief(x, x.depth < 5)}`;
}
for (const [key, effect] of Object.entries(EFFECTS)) {
  document.documentElement.style.setProperty("--effect-" + key, effect.color);
}
const typeIcon = '<i class="art-trace" aria-hidden="true"></i>';
const cardInfo = (c: CardDef, up = false) => (up ? c.patch : c.text);
function artField(c: CardDef, patched = false, badge = "", chamber?: number) {
  return `<div class="card-art ${c.mark}" data-kind="${c.kind}">${programArt(c.id, patched, chamber)}${badge}</div>`;
}
function artCard(
  c: CardDef,
  opt: {
    uid?: number;
    up?: boolean;
    order?: number;
    queued?: boolean;
    selected?: boolean;
    act?: string;
    disabled?: boolean;
    shot?: number;
    roll?: string;
  } = {},
) {
  const upgraded = opt.up || false;
  const v = opt.uid ?? c.id;
  const text = cardInfo(c, upgraded);
  const shot = opt.shot === undefined ? "" : "Shot " + opt.shot + "/3";
  const cost = c.cost + " slot" + (c.cost > 1 ? "s" : "");
  const roll = CARD_ROLLS[c.id];
  const rollPrefix =
    roll && opt.roll && opt.roll !== "Already paid"
      ? (roll.timing === "execute" ? "On execution" : "Roll") + " · "
      : "";
  const rollBadge =
    rollPrefix && roll
      ? `<small class="card-flag roll-badge" style="--die:${EFFECTS[roll.effect].color}"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="3" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="5" cy="5" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="11" cy="11" r="1.5"/></svg><span class="roll-prefix">${rollPrefix}</span>${opt.roll}</small>`
      : "";
  const state = opt.queued
    ? "Position " + pad(opt.order!)
    : opt.selected
      ? "Selected"
      : c.time
        ? runtimeOf(c, upgraded) + " Runtime"
        : opt.act === "offer" && EXCLUSIVE[c.id]
          ? RUNNERS[EXCLUSIVE[c.id]].name
          : "";
  const badge =
    rollBadge ||
    (opt.roll
      ? `<small class="card-flag roll-badge">${opt.roll}</small>`
      : shot
        ? `<small class="card-flag chamber" data-charged="${opt.shot === 3}">${shot}</small>`
        : c.time
          ? `<small class="card-flag">${runtimeOf(c, upgraded)} Runtime</small>`
          : opt.act === "offer" && EXCLUSIVE[c.id]
            ? `<small class="card-flag">${state}</small>`
            : "");
  return `<button type="button" data-cost="${c.cost}" data-kind="${c.kind}" ${opt.uid !== undefined ? `data-hand-uid="${opt.uid}"` : ""} ${opt.order ? `data-order="${opt.order}"` : ""} class="pcard ${c.mark} ${opt.queued ? "queued" : ""} ${opt.selected ? "selected" : ""}" aria-disabled="${!!opt.disabled}" aria-pressed="${!!opt.selected || !!opt.queued}" data-a="${opt.act || "info"}" data-v="${v}" aria-label="${escape(c.name + (upgraded ? " patched" : "") + ", " + c.kind + ", " + cost + ". " + text + " " + state + " " + rollPrefix + (opt.roll || shot))}">
    <div class="window-title" data-kind="${c.kind}"><strong>${c.name}${upgraded ? "+" : ""}</strong>${typeIcon}${opt.order ? `<b class="order-badge" title="Drag to reorder">${pad(opt.order)}</b>` : ""}</div>
    ${artField(c, upgraded, badge, opt.shot)}
    <div class="card-copy"><p>${text}</p></div>
    <div class="card-foot">${typeLabel(c)}<small>${cost}</small></div>
  </button>`;
}
function daemonArt(id: string) {
  return sprite(DAEMON_ART, id, "daemon-art");
}
function enemy(f: Foe, possible: Game[], planned?: DaemonPlan) {
  const x = g!,
    health = possible.map(
      (p) => p.foes.find((v) => v.uid === f.uid)?.hp ?? f.hp,
    ),
    projected = projection(f.hp, health);
  const targeting =
    selected !== null &&
    validTargets(x, card(x, selected)).some((v) => v === f.uid);
  const stats = {
    plate: "Plating",
    buffer: "Buffer",
    amp: "Amplify",
    rot: "Corruption",
    fault: "Fault",
    mute: "Report dampening",
  } as const;
  const tags = (Object.keys(stats) as (keyof typeof stats)[])
    .map(
      (k) =>
        `<span class="chip" data-foe-stat="${k}" ${f[k] ? "" : "hidden"}>${stats[k]} <b>${f[k]}</b></span>`,
    )
    .join("");
  const change = projected.changed
    ? `<span class="projected">→ ${projected.range}</span>`
    : "";
  const plan =
    planned ??
    inactivePlan(projected.high === 0 ? "Offline before action" : "No action");
  const move = plan.label;
  return `<button class="foe ${targeting ? "targetable" : ""}" data-foe="${f.uid}" data-integrity="${integrityBand(f.hp, f.max)}" data-a="${targeting ? "target" : "enemyinfo"}" data-v="${f.uid}" aria-label="${targeting ? "Target" : "Inspect"} ${FOES[f.id].name}, ${f.hp} Integrity. ${projected.changed ? "Projected " + projected.range + ". " : ""}${move}.">
    <div class="daemon-stage" data-program="${f.id}">${daemonFigure(f.id, plan)}</div>
    <div class="enemy-metrics"><div class="enemy-card"><h3 class="window-title">${FOES[f.id].name}</h3>
      <div class="integrity"><strong><b class="live-hp">${f.hp}</b>/${f.max}</strong>${change}<small>Integrity</small></div>
      <div class="hpbar" aria-hidden="true"><i style="width:${(100 * f.hp) / f.max}%"></i>${projected.bands(f.max)}</div>
    </div><span class="intent" data-intent="${plan.effect ?? "idle"}" style="--intent-ink:${plan.effect ? EFFECTS[plan.effect].color : "var(--muted)"}">${intentMarkup(plan)}</span><div class="foe-tags">${tags}</div></div>
  </button>`;
}
function previewLine(
  possible: Game[],
  odds: { clear: number; loss: number },
  compact = false,
) {
  const x = g!;
  if (possible.every((p) => p.phase === "lost" && p.pings >= 3))
    return '<b class="danger">3/3 pings</b> · Position triangulated';
  if (possible.every((p) => p.phase === "lost" && p.pings < 3))
    return `<b class="danger">${runnerLimits(x.runner).strain}/${runnerLimits(x.runner).strain} Strain</b> · Link severed`;
  const out: string[] = [];
  const clears = possible.filter(
    (p) => p.phase === "clear" || p.phase === "won",
  ).length;
  if (clears === possible.length) out.push('<b class="good">Layer clear</b>');
  else {
    if (clears)
      out.push(
        '<b class="good">' + Math.round(odds.clear * 100) + "% clear</b>",
      );
  }
  if (possible.some((p) => p.phase === "lost"))
    out.push(
      '<b class="danger">' + Math.round(odds.loss * 100) + "% link loss</b>",
    );
  if (compact && possible.length > 1 && out.length) return out.join(" ");
  if (clears !== possible.length && possible.some((p) => p.gate !== x.gate))
    out.push(
      x.gate +
        " → " +
        span(possible.map((p) => p.gate)) +
        (possible.every((p) => p.gate === 1) ? " lock" : " locks"),
    );
  const delta = (label: string, value: (p: Game) => number, count = false) => {
    const values = possible.map(value);
    if (values.every((n) => n === 0)) return;
    if (count) {
      out.push(span(values) + " " + label);
      return;
    }
    out.push(label + " " + (Math.min(...values) > 0 ? "+" : "") + span(values));
  };
  delta(
    "damage",
    (p) =>
      x.foes.reduce(
        (n, f) =>
          n +
          Math.max(0, f.hp - (p.foes.find((v) => v.uid === f.uid)?.hp ?? f.hp)),
        0,
      ),
    true,
  );
  delta("offline", (p) => Math.max(0, alive(x).length - alive(p).length), true);
  delta("Strain", (p) => p.strain - x.strain);
  delta("Ping", (p) => p.pings - x.pings);
  if (possible.some((p) => p.pings !== x.pings))
    out.push(
      "Trace → " +
        span(possible.map((p) => p.trace)) +
        "/" +
        runnerLimits(x.runner).trace,
    );
  else delta("Trace", (p) => p.trace - x.trace);
  delta("₠", (p) => p.cash - x.cash);
  if (!out.length) return "Vitals stable";
  return compact
    ? out.map((item) => `<span class="forecast-item">${item}</span>`).join(" ")
    : out.join(" <i>·</i> ");
}
function fight(forecast: ReturnType<typeof queueForecast>) {
  const x = g!,
    n = node(x),
    active = selected !== null ? card(x, selected) : undefined,
    { possible, steps, daemons, odds } = forecast;
  const gt = !!active && validTargets(x, active).some((v) => v === "gate");
  const held = Math.max(0, ...alive(x).map(interlock));
  const remaining = projection(
    x.gate,
    possible.map((p) => p.gate),
  );
  const gates = Array.from(
    { length: x.gateMax },
    (_, i) =>
      `<i class="${i < x.gate ? "on" : ""} ${i < held ? "held" : ""}" data-preview="${remaining.marker(i)}"></i>`,
  ).join("");
  const pending = active && insertion !== undefined;
  const plan = [...x.queue];
  if (pending)
    plan.splice(insertion!, 0, { uid: active.uid, target: "pending" });
  const plannedCost = usedSlots(x) + (pending ? CARDS[active.id].cost : 0);
  const slots = plan
    .map((q, i) => {
      const c = card(x, q.uid),
        d = CARDS[c.id];
      const original = x.queue.indexOf(q);
      if (original < 0)
        return `<div class="qslot awaiting-target" data-cost="${d.cost}" data-kind="${d.kind}" style="--inserting:var(--wire)"><b class="order-badge">${pad(i + 1)}</b><strong>${d.name}</strong><small>Target?</small><i class="jack"></i></div>`;
      const prev = plan[i - 1];
      const isOperator = d.kind === "Operator",
        valid = prev && CARDS[card(x, prev.uid).id].kind === "Command";
      const target =
        isOperator && valid && ["repeat", "imprint"].includes(d.id)
          ? prev.target
          : q.target;
      const outcome = pending ? undefined : steps[original];
      const chainLabel = valid && isOperator ? "↳ " + pad(i) : "";
      const dest =
        outcome && !outcome.reached
          ? "Skipped"
          : outcome?.note === "Target already offline"
            ? "Offline"
            : isOperator && !valid
              ? "Needs Command"
              : typeof target === "number"
                ? FOES[x.foes.find((f) => f.uid === target)!.id].name
                : target === "pending"
                  ? "Target?"
                  : target === "gate"
                    ? "Gate"
                    : isOperator
                      ? chainLabel
                      : "Rig";
      const destination = outcome?.destinations.join(" ") ?? "";
      return `<div class="qslot filled ${isOperator && !valid ? "broken" : ""} ${outcome && !outcome.reached ? "unreached" : ""}" ${isOperator && valid ? `data-linked-to="${prev.uid}"` : ""} data-kind="${d.kind}" data-cost="${d.cost}" data-destination="${destination}" data-index="${original}" data-queue-uid="${c.uid}"><button type="button" class="qgrip" aria-label="Move ${d.name}, ${d.kind}, position ${i + 1}, ${dest}.${isOperator && valid ? " Linked to " + CARDS[card(x, prev.uid).id].name + " at position " + i + "." : ""} Drag or use arrow keys." title="Drag to reorder · ↑ ↓"><b class="order-badge">${pad(i + 1)}</b><strong>${d.name}${c.up ? "+" : ""}</strong>${d.cost > 1 ? `<em>×${d.cost}</em>` : ""}<small>${chainLabel && dest !== chainLabel && outcome?.reached ? chainLabel + " · " : ""}${dest}</small></button><div class="qcon">${btn("pop", "×", "tiny", original, false, "Remove " + d.name)}</div><i class="jack" aria-hidden="true"></i></div>`;
    })
    .join("");
  const capacity = slotCapacity(x),
    spare = Math.max(0, capacity - plannedCost);
  const empties = Array.from(
    { length: spare },
    (_, i) =>
      `<div class="qslot empty" aria-label="Empty slot"><b class="order-badge">${pad(plan.length + i + 1)}</b><small>${i === 0 ? "Drop card" : "—"}</small><i class="jack" aria-hidden="true"></i></div>`,
  ).join("");
  const receivers = Array.from({ length: plan.length + spare }, (_, i) => {
    const q = plan[i];
    return `<div class="in-row" data-cost="${q ? CARDS[card(x, q.uid).id].cost : 1}" ${q && q.target !== "pending" ? `data-input="${q.uid}" data-kind="${CARDS[card(x, q.uid).id].kind}"` : ""}><i class="jack"></i></div>`;
  }).join("");
  const plans = currentPlans();
  const dlist =
    driverList(x)
      .map((d) => resident(d, x.driverEffects, plans[driverKey(d.uid)]))
      .join("") +
    x.queue
      .map((q) => {
        const p = plans[driverKey(q.uid)];
        return p ? resident({ ...card(x, q.uid), time: 0 }, [], p, true) : "";
      })
      .join("");
  const guards = alive(x).filter((f) => interlock(f) > 0);
  const releases = guards.map((f) =>
    f.id === "mirror"
      ? "break Mirror’s Buffer"
      : "lower " +
        FOES[f.id].name +
        " to " +
        Math.floor(f.max / 2) +
        " Integrity",
  );
  const alert = held
    ? `<small class="interlock" title="${releases.join(" and ")}">${held} held · ${guards.length === 1 ? releases[0] : guards.map((f) => FOES[f.id].name).join(" + ")}</small>`
    : "";
  const gateHint = x.nodeFlags.includes("gateJam")
    ? "Relay spent"
    : Math.floor(x.gateMax / 2) + " left → Jam";
  const notes = [
    reinforced(x.depth, n) ? "Reinforced ICE" : "",
    x.archive
      ? x.cycle <= 3
        ? "Archive · through cycle 3"
        : "Archive sealed"
      : "",
    x.cycle >= 5 ? "Cycle 6+ · sweep +2 Trace" : "",
  ].filter(Boolean);

  const previewText = active
    ? `<div class="picking" role="status"><b>${pending ? pad(insertion! + 1) + " · " : ""}${CARDS[active.id].name}</b> · Choose a target. ${btn("cancelTarget", "Cancel", "linkbtn")}</div>`
    : x.queue.length
      ? btn(
          "planview",
          `<span class="forecast-label">Forecast <i aria-hidden="true">↗</i></span><span class="forecast-items">${previewLine(possible, odds, true)}</span>${planLegend(plans)}`,
          "forecast-action",
          "",
          false,
          "Inspect the effects of each queued card",
        )
      : `<span class="forecast-label">On pass</span><span class="forecast-items">${previewLine(possible, odds, true)}</span>`;
  return `<section class="opponents" style="--stage:url(./art/surfaces/${LAYERS[x.depth].toLowerCase()}.svg)" data-count="${alive(x).length}"><div class="runner-pane"><button class="status-runner" data-a="hangar" title="Runner directory" aria-label="Return to runner directory">${runnerFace()}</button></div>
    <div class="foes">${alive(x)
      .map((f) => enemy(f, possible, daemons[f.uid]))
      .join("")}</div>
    <button class="gate ${gt ? "targetable" : ""}" data-a="${gt ? "target" : "gateinfo"}" data-v="gate"><div class="window-title">Exit gate</div>
      <div class="locksegments" aria-hidden="true">${gates}</div>
      <strong class="gate-count"><b class="live-gate">${x.gate}</b>${remaining.changed ? `<span class="projected"> → ${remaining.range}</span>` : ""} <small>${x.gate === 1 ? "lock" : "locks"}</small></strong>
      <small class="gate-rule">${gateHint}</small>${alert}
    </button>
  </section>
  ${x.activeRoot ? `<div class="root-live" data-root-profile="${x.activeRoot}">${x.watch ? ROOT_PROFILES[x.activeRoot].live : ROOT_PROFILES[x.activeRoot].rule}</div>` : ""}
  ${x.watch ? `<div class="watch-live"><b>Watchdog</b><span>${watchRule(x.depth, n.id, x.seed)}</span><strong>${active ? "Select target" : odds.watchdog <= 0 ? "No pulse" : odds.watchdog >= 0.999999 ? "Pulse incoming" : Math.round(odds.watchdog * 100) + "% pulse"}</strong></div>` : ""}
  <section class="rig-readout" aria-label="Installed Drivers" aria-live="polite">${dlist}</section>
  <section class="console" aria-label="Patch queue">
    <div class="queue-label"><h2>Queue</h2><b aria-label="${plannedCost} of ${capacity} slots ${pending ? "reserved" : "used"}">${plannedCost}/${capacity}</b></div>
    <div class="patch-rack"><div class="queuegrid">${slots}${empties}</div>
      <svg class="patch-cables" aria-hidden="true"></svg>
      <div class="receiver"><div class="inputs" aria-hidden="true">${receivers}</div>
      ${btn("execute", x.queue.length ? "Execute" : "Pass", "primary execute", "", !!pending)}${btn("skipfx", "Skip", "primary skipfx")}</div>
    </div>
    <div class="queue-side"><div class="commit">${previewText}</div><div class="fx-caption" role="status"></div><div class="utilities">
      ${btn("over", (x.over ? "Armed" : "Overload") + " · " + overloadCost(x) + " Strain", "btn overload " + (x.over ? "armed" : ""), "", false, "Add a fourth slot. Pay only when using it.")}
      ${btn("pace", paceLabel(), "navbtn pace", "", false, "Change playback speed")}
    </div></div>
  </section>
  <div class="hand-title"><h2>Hand</h2>${connectionNote && x.cycle === 1 ? `<span class="connection-note">${escape(connectionNote)}</span>` : ""}<small>${notes.join(" · ") || (x.cycle === 1 && x.depth === 0 ? "Open all locks or disable every Daemon." : "")}</small>${btn("deck", "Draw " + x.draw.length + " · Discard " + x.discard.length, "textbtn")}</div>
 <div class="hand">${x.hand
   .map((uid) => {
     const c = card(x, uid),
       d = CARDS[c.id],
       queued = x.queue.some((q) => q.uid === uid),
       range = CARD_ROLLS[c.id];
     return artCard(d, {
       uid,
       up: c.up,
       roll: range
         ? c.id === "counterfeit" && x.nodeFlags.includes("counterfeit")
           ? "Already paid"
           : range.timing === "execute"
             ? span(
                 [0, 2].map((n) => n + (c.up ? range.patchedMin : range.min)),
               ) +
               " " +
               range.unit
             : cardRoll(x, c) + " " + range.unit
         : undefined,
       queued,
       order: plan.findIndex((q) => q.uid === uid) + 1,
       selected: uid === selected,
       act: "hand",
       shot:
         c.id === "proxyrevolver"
           ? queued
             ? steps.find((step) => step.uid === uid)?.shot
             : possible.every(
                   (p) => p.revolverShots === possible[0].revolverShots,
                 )
               ? ((possible[0].revolverShots ?? 0) % 3) + 1
               : undefined
           : undefined,
       disabled: !queued && usedSlots(x) + d.cost > slotCapacity(x),
     });
   })
   .join("")}</div>`;
}

function resultBanner(title: string, description: string, art: string) {
  const x = g!,
    signal = outcome(x);
  const cleared = x.depth + Number(x.phase !== "lost");
  const bonuses = gearSummary(
    x.gearEffects?.filter((p) => p.stage === "clear") ?? [],
  );
  return `<div class="result-banner" style="--verdict-color:${signal.color}">
    ${art === "layer" && signal.kind === "gate" ? sprite(GEAR_ART, "gateopen") : sprite(EVENT_ART, art)}<div class="result-copy">
    <div class="result-path"><span class="result-track" aria-hidden="true">${LAYERS.map((_, i) => `<i class="${i < cleared ? "done" : ""} ${i === x.depth ? "latest" : ""}"></i>`).join("")}</span><span>Layer ${pad(x.depth + 1)} / ${LAYERS[x.depth]}</span></div>
    <h1>${escape(title)}</h1><p>${escape(description)}</p>${bonuses ? `<div class="gear-payout" aria-label="Hardware bonuses">${bonuses}</div>` : ""}${driverSummary(x)}</div></div>`;
}
function clearScreen() {
  const x = g!;
  const archive = x.lastArchive && patchOffer(x).length > 0;
  const next = EVENTS.find((e) => e.id === x.events[x.depth])!;
  const loot = node(x).vault ? vaultOffers(x, x.depth) : [];
  return `${resultBanner(node(x).name + " cleared", outcome(x).label + ".", "layer")}
  <div class="result-stats"><div class="payout"><span>Contract paid</span><b>+₠ ${x.lastPay}</b></div><div><span>Cycles</span><b>${x.cycle}</b></div><div><span>Confirmed pings</span><b>${x.pings} / 3</b></div></div>
  ${archive ? `<section class="archive"><h2>Archive patch</h2>${patchChoices(x, "archivepatch")}</section>` : ""}
  ${loot.length ? `<section class="vault-reward"><h2>Recover one program</h2><div class="draft">${loot.map((id) => artCard(CARDS[id], { act: "salvage" })).join("")}</div></section>` : ""}
  <div class="actions">${btn("clear", loot.length ? "Leave both programs" : archive ? "Skip archive patch" : "Continue to " + (SERVICE_NAMES[x.depth + 1] ?? next.name) + " →", archive || loot.length ? "btn" : "primary")}</div>`;
}
function eventScreen() {
  const x = g!,
    e = EVENTS.find((e) => e.id === x.eventId)!;
  return `<div class="contact-window"><h2 class="window-title">${e.place}</h2><div class="contact-body"><div class="interrupt-art">${sprite(EVENT_ART, e.id)}</div><div>${screenIntro("", e.name, e.body)}<div class="event-options">${e.choices
    .map((c) => {
      const why = eventReason(x, c.op);
      return `<button class="event-choice ${c.op === "leave" ? "leave" : ""}" data-a="event" data-v="${c.op}" ${why ? "disabled" : ""}><span class="choice-symbol">${c.op === "leave" ? "↳" : c.op === "rarePing" ? "◇" : c.op === "clearPing" ? "⌁" : "+"}</span><div><strong>${c.title}</strong><p>${c.detail}</p>${c.op === "rarePing" ? `<p class="rare-offer">${typeLabel(rareOffer(x))} <b>${rareOffer(x).name}</b> · ${rareOffer(x).text}</p>` : ""}${c.op === "recoverCard" ? `<p class="rare-offer">${typeLabel(recoveredCard(x))} <b>${recoveredCard(x).name}</b> · ${recoveredCard(x).text}</p>` : ""}${why ? `<small>${why}</small>` : ""}</div></button>`;
    })
    .join("")}</div></div></div></div>`;
}
function collectionRows(list: Card[], act = "") {
  if (!list.length) return '<p class="empty-note">No eligible cards.</p>';
  return `<div class="listcards">${list
    .map((c) => {
      const d = CARDS[c.id];
      return `<${act ? "button" : "div"} class="listcard ${d.mark}" ${act ? `data-a="${act}" data-v="${c.uid}"` : ""}>${programArt(c.id, c.up)}<div><strong>${d.name}${c.up ? " +" : ""}</strong><p>${cardInfo(d, c.up)}</p></div><small>${typeLabel(d)} · ${d.cost} SL</small></${act ? "button" : "div"}>`;
    })
    .join("")}</div>`;
}
function patchChoices(x: Game, action: string) {
  const choices = patchOffer(x);
  if (!choices.length)
    return '<p class="empty-note">Every available card is already patched.</p>';
  const describe = (c: CardDef, up: boolean) =>
    `<p>${cardInfo(c, up)}</p>${c.time ? "<small>Runtime · " + (runtimeOf(c, up) + (x.gear.includes("socket") ? 1 : 0)) + " cycles</small>" : ""}`;
  return `<p class="muted">Choose one of ${choices.length} from your deck.</p><div class="patch-choices">${choices
    .map((c) => {
      const d = CARDS[c.id];
      return `<button class="patch-choice" data-a="${action}" data-v="${c.uid}"><div class="patch-name">${programArt(d.id, true)}<strong>${d.name}</strong><small>${typeLabel(d)} · ${d.cost} SL</small></div><div class="comparison"><div><b>Before</b>${describe(d, false)}</div><div><b>After</b>${describe(d, true)}</div></div></button>`;
    })
    .join("")}</div>`;
}
function shopScreen() {
  const x = g!;
  if (!x.shop.length && editKind(x) !== "patch") return "";
  return `<aside class="market"><div class="section-title slim"><span class="eyebrow">Rig modules</span><b>₠ ${x.cash}</b></div>${x.shop
    .map((id) => {
      const h = GEAR[id],
        owned = x.gear.includes(id);
      return `<div class="shoprow">${sprite(GEAR_ART, id)}<div><b>${h.name}</b><small>${h.desc}</small></div>${btn("buygear", owned ? "Fitted" : "₠ " + h.price, "price", id, owned || x.cash < h.price, "Buy " + h.name)}</div>`;
    })
    .join(
      "",
    )}${editKind(x) === "patch" ? `<div class="shoprow">${sprite(GEAR_ART, "floppy")}<div><b>Extra patch</b><small>One per build.</small></div>${btn("paidpatch", x.paidPatch ? "Used" : "₠ " + PATCH_PRICE, "price", "", x.cash < PATCH_PRICE || x.paidPatch || !patchOffer(x).length)}</div>` : ""}</aside>`;
}
function edit() {
  const x = g!,
    patch = editKind(x) === "patch";
  const required = requiredPick(x),
    growth = deckGrowth(x);
  const partners =
    offer && x.depth < 5
      ? draftPartners(x, offer).map((card) => card.name)
      : [];
  const alternate = alternateSignature(x);
  const exchange = alternate
    ? btn(
        "exchange",
        "Swap " +
          CARDS[alternate.current].name +
          " for " +
          CARDS[alternate.next].name +
          " · ₠ " +
          EXCHANGE_PRICE +
          " · once per run",
        "btn",
        "",
        x.cash < EXCHANGE_PRICE,
        "Both shared offers stay available.",
      )
    : "";
  const draft = `<div class="draft">${x.offers.map((id) => artCard(CARDS[id], { act: "offer", selected: offer === id, up: !!EXCLUSIVE[id] && x.depth >= 3 })).join("")}</div>${offer ? `<div class="actions">${btn("install", "Add " + CARDS[offer].name, "primary")}${btn("replace", required ? "Replace a starter" : "Replace a card", "btn", "", !replacementChoices(x).length)}</div>${partners.length ? `<p class="notice">Next library pairing · ${partners.join(" or ")}</p>` : ""}` : ""}`;
  return `${screenIntro("", patch ? "Patch compiler" : "Routine library", patch ? "Choose one free upgrade." : x.depth === 5 ? "Add or replace one card. Your pick starts in your opening hand." : "Add one card or replace a starter to keep your deck lean.")}${x.refit ? `<div class="build-count"><span>Acquired <b>${growth.acquired}</b><small> / 5 minimum</small></span><span>Upgraded <b>${growth.upgraded}</b><small> / 3 minimum</small></span></div>` : ""}${rootBrief(x)}${x.depth !== NODES.length - 1 ? `<aside class="edit-scan"><b>${node(x).name}</b>${scanLine(x, x.nodeId)}${x.depth >= 3 ? `<span class="draft-watch"><b>Watchdog</b> ${watchRule(x.depth, x.nodeId, x.seed)}</span>` : ""}</aside>` : ""}<div class="edit-layout"><section class="workbench">${patch ? (x.freePatches || required ? patchChoices(x, "choosepatch") : "<p>No free patch kits left.</p>") : draft}<div class="edit-bottom">${exchange}${!patch && !required ? btn("preload", "Skip draft & preload", "btn", "", !preloadable(x).length) : ""}${required ? "" : btn("skipedit", x.refit && !patch ? "Keep deck" : "Keep deck and connect", "textbtn")}</div></section>${shopScreen()}</div>`;
}
function finish() {
  const x = g!,
    won = x.phase === "won";
  return `${resultBanner(won ? "Registry restored" : x.pings >= 3 ? "Position triangulated" : "Neural link severed", x.ending, won ? "ferry" : "alert")}<div class="result-stats"><div><span>Runner</span><b>${RUNNERS[x.runner].name}</b></div><div><span>Layers cleared</span><b>${won ? 6 : x.depth} / 6</b></div><div><span>Cycles</span><b>${x.turns}</b></div><div><span>Active play</span><b>${duration(x.activeMs)}</b></div><div><span>Earned</span><b>₠ ${x.earned}</b></div></div><p class="notice">${won && x.rank < 2 ? DIFFICULTIES[x.rank + 1].name + " is available for " + RUNNERS[x.runner].name + ". " : ""}Registry progress and skins are saved in this browser.</p><div class="actions">${btn("hangar", "Runner directory", "primary")}${btn("registry", "View unlocks", "btn")}${btn("deck", "Inspect final deck", "btn")}</div>`;
}
document.addEventListener("input", (event) => {
  const el = event.target;
  if (el instanceof HTMLInputElement && el.id === "mix-volume") {
    setVolume(Number(el.value));
    document.getElementById("mix-level")!.textContent = getVolume() + "%";
  }
});
function soundCheck() {
  return `<details class="sound-check"><summary>Sound check</summary><label>Effects volume <input type="range" id="mix-volume" min="0" max="100" value="${getVolume()}"><output id="mix-level" for="mix-volume">${getVolume()}%</output></label>${soundOn() ? "" : "<p>Enable sound in the toolbar to preview cues.</p>"}<div>${Object.entries(
    AUDITIONS,
  )
    .map(([id, name]) => btn("audition", name, "btn", id, !soundOn()))
    .join("")}</div></details>`;
}
const colorExamples: Record<Effect, string[]> = {
  damage: ["ram", "crack", "culture"],
  locks: ["lever", "crack", "bloodkey"],
  trace: ["wash", "graft", "cutout"],
  buffer: ["brace", "splice", "shutter"],
  mask: ["mask", "splice", "settlement"],
  corruption: ["spore", "caustic", "mitosis"],
  fault: ["mark", "spotweld", "splitwave"],
  recovery: ["respire", "graft", "harvest"],
  strain: ["limiter", "bloodkey"],
  cash: ["dividend", "counterfeit", "mandate"],
  runtime: ["retainer", "discharge", "pullfuse"],
  replay: ["repeat", "imprint"],
  jam: ["blackout"],
};
let guideEffect: Effect = "damage";
function lightExamples() {
  overlay
    .querySelectorAll<SVGSVGElement>(".effect-demo .program-art")
    .forEach((art) => lightArt(art, guideEffect));
}
function effectExamples(key: Effect) {
  const effect = EFFECTS[key];
  return `<p><b>${effect.name} · ${effect.label}</b> ${effect.description}</p><div class="effect-examples">${colorExamples[
    key
  ]
    .map((id) => {
      const d = CARDS[id];
      return `<figure>${artField(d)}<figcaption><strong>${d.name}</strong><small>${effectsOf(
        id,
      )
        .map((k) => EFFECTS[k].label)
        .join(" · ")}</small></figcaption></figure>`;
    })
    .join("")}</div>`;
}
function effectKey() {
  const keys = Object.keys(EFFECTS) as Effect[];
  return `<details class="effect-key"><summary>Artwork colors</summary><p>Follow a colored keyword from the lit detail on a program to the matching value in battle.</p><div class="effect-palette" role="group" aria-label="Choose an effect">${keys.map((k) => `<button type="button" class="effect-pick" data-a="showcolor" data-v="${k}" aria-pressed="${k === guideEffect}" style="--pigment:${EFFECTS[k].color}"><i aria-hidden="true"></i>${EFFECTS[k].label}</button>`).join("")}</div><div class="effect-demo" aria-live="polite">${effectExamples(guideEffect)}</div></details>`;
}
function artKey() {
  const groups = [
    {
      type: "Command",
      rule: "Arrow · executes once",
      ids: ["crack", "mask", "spore"],
    },
    {
      type: "Operator",
      rule: "Linked ports · follows a Command",
      ids: ["repeat", "splice", "afterimage"],
    },
    {
      type: "Driver",
      rule: "Dial · spends Runtime",
      ids: ["loopdeck", "residue", "plate"],
    },
  ];
  return `<details class="art-key"><summary>Read the card art</summary><div class="art-key-grid">${groups.map((g) => `<figure data-kind="${g.type}"><figcaption><b class="type-key-title" data-kind="${g.type}">${g.type}${typeIcon}</b><small>${g.rule}</small></figcaption><div class="key-examples">${g.ids.map((id) => `<div>${artField(CARDS[id])}<span>${CARDS[id].name}</span></div>`).join("")}</div></figure>`).join("")}</div></details>`;
}
function glossary() {
  return `<div class="manual">${effectKey()}${artKey()}${soundCheck()}<section><h3>One job, six layers</h3><p>Your deck is the program running inside Meridian’s Neural Mesh. Choose one partition in each layer. Visit a relay after Ingress, a merchant after Memory and a workshop before Root. Take one offer or pass at each stop. Feedback from security programs travels through your neural link and adds Strain after Buffer. Open the gate by removing all its locks, or take every Daemon to zero Integrity. A Warden holds the last lock and a Black Pylon holds the last two while above half Integrity. Opening half the gate jams the first online Daemon once per layer. Clear the root partition to win.</p></section><section><h3>One cycle</h3><p>Draw five. Drag a card onto a queue strip or click it to append it. Dropping on a filled strip inserts before it. An empty strip adds the card to the next free position. On touch, drag the artwork or title. If prompted, choose a highlighted target to connect the cable. Fill up to three slots. Queued cards resolve in numbered order, then surviving Daemons act in screen order. Forecast shows the possible outcomes for this cycle and the odds when a Command rolls on execution. To reorder a queued card, drag its strip in the patch panel or its numbered badge in the hand. With a grip focused, use the arrow keys. Each cable connects one program to Execute. A two-slot card has a double-height strip and a heavy cable. It executes once. Use × to remove a card.</p><p>Overload arms a fourth slot. You pay its Strain cost when executing a four-slot queue. Operators need a Command immediately before them. The linked slot number appears on their strip. Select Forecast to inspect each card’s effects and any unused slots. If a target is already offline, the hit is spent.</p></section><section><h3>Trace, pings and Strain</h3><p>Every ${runnerLimits(hangar || !g ? runner : g.runner).trace} partial Trace confirms a ping. The third ping loses the run. Strain reaches its limit at ${runnerLimits(hangar || !g ? runner : g.runner).strain}. Both carry between layers. Unused Mask and Buffer expire each cycle. Starting at cycle 6, every unresolved cycle adds 2 Trace from a Mesh sweep.</p></section><section><h3>Drivers and counters</h3><p>Drivers work immediately. At cycle end, each loses 1 Runtime, including the installation cycle. Remaining Runtime carries to the next layer. At zero the Driver is spent for the run. A Driver can also be drained by a Reaper or Discharge.</p><dl><dt>Buffer / Mask</dt><dd>Block direct damage / incoming reports. Neither absorbs Overload.</dd><dt>Plating / Fault</dt><dd>Plating spends a stack to reduce each direct hit by 1. The next direct hit spends all Fault for bonus damage.</dd><dt>Corruption / Amplify</dt><dd>After Daemons act, Corruption deals its stacks as Integrity damage and decays by 1. Amplify raises a Coil’s damage per hit.</dd><dt>Tagged</dt><dd>Add the accumulated Tags to the next report. An unblocked report spends them.</dd></dl></section><section><h3>Economy and progression</h3><p>Layer pay is 4 e-cash plus 1 per Daemon disabled, up to 2 extra. Some partitions offer bonus pay or link recovery. Some cards and hardware earn more. Routine libraries offer one signature and two shared cards, spanning at least two types. Drafting a card with a known partner brings an eligible partner into the next library if your deck is missing it. Every cleared layer earns a draft. Add a card or replace a starter. If earlier rewards put you ahead of the current target, you can skip and preload an existing card. Before layers 3, 5 and 6, the compiler offers a free upgrade from up to three cards. You enter Root with at least five acquired copies and three upgraded copies in your program. Hardware is available at both. Some service interrupts remove cards. On reinforced partitions, hostile hits and reports have +1 strength, already included in their displayed values. An archive cleared by cycle 3 offers a free patch. Run money resets. Cosmetics, new module choices, and class-specific difficulty ranks stay in your registry.</p></section><section><h3>Keyboard and saving</h3><p>1–6 select a hand card. Use Tab and Enter to target, rearrange, or execute. Escape cancels targeting or closes a panel. Progress saves after actions in this browser. You can leave a run and resume from the runner directory.</p></section></div>`;
}
function recentRuns() {
  if (!profile.finished.length) return "";
  return (
    '<h3 class="recent-title">Recent runs</h3><div class="milestones">' +
    profile.finished
      .slice(0, 6)
      .map(
        (r) =>
          `<div class="mile"><div><b>${RUNNERS[r.runner].name} · ${DIFFICULTIES[r.rank].name}</b><p>${r.won ? "Registry restored" : r.nodes + " / 6 layers cleared"} · ${r.turns} cycles · ${duration(r.activeMs)}</p></div><small>₠ ${r.earned} earned</small></div>`,
      )
      .join("") +
    "</div>"
  );
}
function registry() {
  return `<p class="registry-summary">${profile.goals.length} / ${MILESTONES.length} milestones · ₠ ${profile.credits} earned in finished runs</p><div class="section-title slim"><h3>Interface skins</h3><span>${availableSkins(profile).length} available</span></div><div class="tabs wraptabs">${availableSkins(
    profile,
  )
    .map((id) =>
      btn(
        "skin",
        SKINS[id].name,
        "tab " + (profile.skin === id ? "picked" : ""),
        id,
      ),
    )
    .join(
      "",
    )}</div><div class="milestones">${MILESTONES.map((m) => `<div class="mile ${profile.goals.includes(m.id) ? "done" : ""}"><span>${profile.goals.includes(m.id) ? "◆" : "◇"}</span><div><b>${m.name}</b><p>${m.desc}</p></div><small>${m.gear ? GEAR[m.gear].name : SKINS[m.skin!].name}</small></div>`).join("")}</div><h3>Security clearance</h3><div class="rankrows">${(Object.keys(RUNNERS) as RunnerId[]).map((r) => `<div><b>${RUNNERS[r].name}</b> · ${DIFFICULTIES[maxRank(profile, r)].name}</div>`).join("")}</div>${recentRuns()}`;
}
function showModal(m: string, arg = "") {
  if (!modal) focusReturn = document.activeElement as HTMLElement;
  modal = m;
  modalArg = arg;
  renderModal();
  const scale = motionScale();
  if (scale)
    overlay.querySelector(".dialog")?.animate(
      [
        { opacity: 0.4, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 180 * scale, easing: "ease-out" },
    );
  requestAnimationFrame(() =>
    overlay.querySelector<HTMLElement>("button")?.focus(),
  );
}
function closeModal() {
  modal = "";
  overlay.innerHTML = "";
  document.body.classList.remove("modalopen");
  app.inert = false;
  focusReturn?.focus();
  focusReturn = null;
}
function renderModal() {
  if (!modal) {
    overlay.innerHTML = "";
    document.body.classList.remove("modalopen");
    app.inert = false;
    return;
  }
  let title = "",
    body = "";
  const x = g;
  if (modal === "planview" && x) {
    title = "Execution forecast";
    const { steps, possible, odds, triggers } =
      visibleForecast ?? queueForecast(x);
    body = `<ol class="plan-list">${steps
      .map((step, i) => {
        const instance = card(x, step.uid),
          def = CARDS[instance.id];
        const prev =
          step.predecessor !== undefined
            ? CARDS[card(x, step.predecessor).id].name
            : "";
        return `<li data-kind="${def.kind}" class="${step.reached ? "" : "unreached"}"><b class="order-badge">${pad(i + 1)}</b>${programArt(def.id, instance.up)}<div><strong>${def.name}${instance.up ? "+" : ""}</strong>${prev ? `<small>Linked to ${prev}</small>` : ""}<p>${[step.rollRange, step.note, ...step.changes].filter(Boolean).map(escape).join(" · ")}</p>${planLines(triggers, step.uid)}</div></li>`;
      })
      .join(
        "",
      )}</ol>${planLines(triggers)}<p class="plan-total"><b>After the cycle</b> ${previewLine(possible, odds)}</p>
      <div class="preview-key"><span><i class="preview-band certain"></i>Guaranteed change</span><span><i class="preview-band possible"></i>Depends on the roll</span></div>`;
  }
  if (modal === "help") {
    title = "Field manual";
    body = glossary();
  }
  if (modal === "registry") {
    title = "Runner registry";
    body = registry();
  }
  if (modal === "starter") {
    title = RUNNERS[runner].name + " · starting program";
    body = collectionRows(
      RUNNERS[runner].deck.map((id, i) => ({ id, uid: i, up: false })),
    );
  }
  if (modal === "deck" && x) {
    title = "Program / " + x.deck.length + " cards";
    body =
      `<p class="muted">Draw ${x.draw.length} · Discard ${x.discard.length} · Installed ${x.drivers.length} · Spent ${x.spent.length}</p>` +
      collectionRows(x.deck) +
      (x.spent.length
        ? "<p>Spent for this run: " +
          x.spent
            .map((u) => x.deck.find((c) => c.uid === u))
            .filter(Boolean)
            .map((c) => CARDS[c!.id].name)
            .join(", ") +
          "</p>"
        : "");
  }
  if ((modal === "rigview" || modal === "driverview") && x) {
    const drivers = driverList(x);
    const selectedUid = Number(modalArg);
    const details = drivers
      .sort(
        (a, b) => Number(b.uid === selectedUid) - Number(a.uid === selectedUid),
      )
      .map((d) => {
        const c = CARDS[d.id];
        const note = driverNote(
          x.driverEffects?.filter((p) => p.uid === d.uid) ?? [],
        );
        return `<div class="listcard driver-detail ${d.uid === selectedUid ? "picked" : ""}">${programArt(d.id, d.up)}<div><strong>${c.name}${d.up ? " +" : ""} · ${d.time ? d.time + " Runtime" : "Spent"}</strong><p>${cardInfo(c, d.up)}</p>${planDetail(currentPlans()[driverKey(d.uid)])}${note ? `<small>${note}</small>` : ""}</div></div>`;
      })
      .join("");
    if (modal === "driverview") {
      title = "Drivers";
      body =
        "<p>Each cycle spends 1 Runtime, including the cycle of installation. At zero the Driver is spent.</p>" +
        details;
    } else {
      title = "Installed hardware";
      body =
        [...x.gear]
          .sort((a, b) => Number(b === modalArg) - Number(a === modalArg))
          .map((id) =>
            gearBox(
              id,
              "",
              id === modalArg,
              gearNote(x, id) + planDetail(currentPlans()[gearKey(id)]),
            ),
          )
          .join("") + (details ? "<h3>Drivers</h3>" + details : "");
    }
  }
  if (modal === "log" && x) {
    title = "Run log";
    body = `<h3>Program changes</h3><ul>${(x.history.length ? x.history : ["Starting program loaded."]).map((l) => "<li>" + escape(l) + "</li>").join("")}</ul><h3>Combat record</h3><ul class="combat-record">${x.log
      .slice(-35)
      .reverse()
      .map((l) => "<li>" + escape(l) + "</li>")
      .join("")}</ul>`;
  }
  if (modal === "enemyinfo" && x) {
    const f = x.foes.find((v) => v.uid === Number(modalArg))!;
    title = FOES[f.id].name;
    const plan = queueForecast(x).daemons[f.uid] ?? inactivePlan("No action");
    body = `<div class="inspect-art">${daemonFigure(f.id, plan)}</div><p>${FOES[f.id].about}</p><p><b>${f.hp}/${f.max} Integrity</b> · ${intentMarkup(plan)}.</p><p class="muted">Choose a targeted card from your hand to act on this Daemon.</p>`;
  }
  if (modal === "gateinfo") {
    title = "Exit gate";
    body = `<div class="gate-help">${sprite(GEAR_ART, "lock")}<p>Play a lock-opening card on the gate, or disable every Daemon. A Warden protects one lock and a Black Pylon protects two until it reaches half Integrity. Opening half the gate jams the first acting Daemon once per layer.</p></div>`;
    if (x?.activeRoot) {
      const profile = ROOT_PROFILES[x.activeRoot];
      body += `<p><b>${profile.name}</b> · ${profile.rule} ${profile.response}</p>`;
    }
  }
  if (modal === "preload" && x) {
    title = "Preload an opening card";
    body =
      "<p>Skip this draft. Choose one card from your program to draw in the next opening hand. Hand size stays the same.</p>" +
      collectionRows(preloadable(x), "stagecard");
  }
  if (modal === "replace" && x) {
    title = "Replace with " + CARDS[offer].name;
    body = collectionRows(replacementChoices(x), "doreplace");
  }
  if (modal === "paidpatch" && x) {
    title = "Buy an extra patch · ₠ " + PATCH_PRICE;
    body = patchChoices(x, "dopaid");
  }
  if (modal === "benchPatch" && x) {
    title = "Compile a patch · ₠ 3";
    body = patchChoices(x, "eventpatch");
  }
  if (modal === "cutTrace" && x) {
    title = "Choose a card to surrender";
    body = collectionRows(removable(x), "eventcut");
  }
  if (modal === "runtime" && x) {
    title = "Extend an installed Driver";
    body = x.drivers
      .map((d) =>
        btn(
          "eventruntime",
          CARDS[d.id].name + " · " + d.time + " Runtime",
          "btn",
          d.uid,
        ),
      )
      .join(" ");
  }
  if (modal === "abandon") {
    title = "Replace your saved run?";
    body =
      '<p>Your current run will end. Registry unlocks stay with this browser.</p><div class="actions">' +
      btn("newconfirmed", "Start new run", "primary") +
      btn("close", "Keep current run", "btn") +
      "</div>";
  }
  if (modal === "pass") {
    title = "Pass this cycle?";
    body =
      '<p>Your queue is empty. The forecasted Daemon actions will resolve and you will draw a new hand.</p><div class="actions">' +
      btn("commit", "Pass cycle", "primary") +
      btn("close", "Keep planning", "btn") +
      "</div>";
  }
  document.body.classList.add("modalopen");
  app.inert = true;
  overlay.innerHTML = `<div class="scrim"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="dialog-top"><h2 id="modal-title">${title}</h2>${btn("close", "×", "closebtn", "", false, "Close panel")}</div><div class="dialog-body">${body}</div></section></div>`;
  decorateTerms(overlay);
  if (modal === "help") lightExamples();
}
function render(editReceipt = "") {
  const next = hangar || !g ? "lobby" : g.phase;
  const previous = app.dataset.screen;
  document.documentElement.style.setProperty(
    "--ui-tempo",
    String(motionScale()),
  );
  if (previous && previous !== next) {
    connectionNote = "";
    if (
      g &&
      next === "fight" &&
      (previous === "route" || previous === "edit")
    ) {
      connectionNote = [editReceipt, "Connected to " + node(g).name]
        .filter(Boolean)
        .join(" · ");
      cue("queue");
    }
    return switchScreen(app, next, () => {
      paint();
      if (next === "fight" && (previous === "route" || previous === "edit")) {
        lightHardware(
          app,
          g?.gearEffects?.filter((p) => p.stage === "entry"),
        );
        lightDrivers(
          app,
          g?.driverEffects?.filter((p) => p.stage === "entry"),
        );
      }
      if (keyboardMode) {
        const heading = app.querySelector<HTMLElement>(
          ".mission h1, .combat .hand-title h2, .lobby",
        );
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      }
    });
  }
  paint();
}
function paint() {
  const currentRunner = hangar ? runner : g!.runner;
  document.documentElement.dataset.runner = currentRunner;
  document.documentElement.style.setProperty("--class", color(currentRunner));
  document.documentElement.dataset.skin = profile.skin;
  app.dataset.screen = hangar ? "lobby" : g!.phase;
  const forecast =
    !hangar && g?.phase === "fight" ? queueForecast(g) : undefined;
  visibleForecast = forecast;
  let body = "";
  if (hangar || !g) body = intro();
  else {
    const screens: Record<string, () => string> = {
      loadout,
      route,
      clear: clearScreen,
      event: eventScreen,
      edit,
      won: finish,
      lost: finish,
    };
    body =
      g.phase === "fight"
        ? `<div class="combat">${fight(forecast!)}</div>`
        : `<div class="wrap mission">${status()}${(screens[g.phase] || route)()}</div>`;
  }
  app.innerHTML =
    header(forecast?.possible) +
    body +
    `<footer><span class="os-id"><i></i>Night Shift</span>${hangar ? '<span class="region">Meridian / Neural Mesh</span>' : pathbar()}<span class="saved">${storageOK ? "Local save" : "Saving unavailable"}</span>${btn("help", "Help", "textbtn", "", false, "Game help")}</footer>` +
    (flash || unlockFlash
      ? `<div class="toast" role="status">${escape(flash || unlockFlash)}${btn("dismiss", "×", "tiny", "", false, "Dismiss")}</div>`
      : "");
  setRunnerTerms(runnerLimits(hangar || !g ? runner : g.runner));
  decorateTerms(app);
  if (selected === null) insertion = undefined;
  mountPatchBay(app);
  renderModal();
}
function newRun() {
  inspectedPartition = "";
  lastTick = performance.now();
  const ar = new Uint32Array(1);
  crypto.getRandomValues(ar);
  g = createGame(runner, ar[0]);
  prepareRig(g, rank, equipmentPool(profile));
  hangar = false;
  rigPicks = [];
  selected = null;
  flash = "";
  unlockFlash = "";
  closeModal();
  persist();
  render();
}
function pickHand(uid: number, position?: number) {
  const x = g!;
  if (x.phase !== "fight") return;
  if (x.queue.some((q) => q.uid === uid)) {
    x.queue = x.queue.filter((q) => q.uid !== uid);
    selected = null;
    return;
  }
  if (selected === uid && position === undefined) {
    selected = null;
    return;
  }
  const c = card(x, uid);
  if (!c || usedSlots(x) + CARDS[c.id].cost > slotCapacity(x)) return;
  const legal = validTargets(x, c);
  if (legal.length === 1) {
    enqueue(x, uid, legal[0], position);
    selected = null;
  } else {
    selected = uid;
    insertion = position;
    speak("Choose a target for " + CARDS[c.id].name);
  }
}
async function playQueue() {
  if (playing || !g || g.phase !== "fight") return;
  playing = true;
  clearRoute();
  closeModal();
  app.classList.add("running");
  app.setAttribute("aria-busy", "true");
  try {
    const start = g;
    const { game: result, rolls, instant } = await playBattle(app, start);
    clockActive();
    result.activeMs = start.activeMs;
    g = result;
    selected = null;
    flash = "";
    persist();
    if (rolls.length)
      flash = [...rolls.map(rollText), unlockFlash].filter(Boolean).join(" · ");
    if (result.phase !== "fight") await holdOutcome(app, result);
    await render();
    if (result.phase === "fight") {
      lightHardware(
        app,
        result.gearEffects?.filter((p) => instant || p.stage === "refresh"),
      );
      if (instant) lightDrivers(app, result.driverEffects);
    }
    speak(
      result.phase === "fight"
        ? "Cycle " +
            result.cycle +
            ". Strain " +
            result.strain +
            ". Trace " +
            result.trace +
            "."
        : result.phase === "lost"
          ? result.ending
          : result.phase === "won"
            ? "Registry restored."
            : outcome(result).label +
              ". Contract paid, " +
              result.lastPay +
              " e-cash.",
    );
  } finally {
    playing = false;
    app.classList.remove("running");
    app.removeAttribute("aria-busy");
  }
}
function moveQueued(from: number, to: number) {
  if (playing || !g || !reorderQueue(g, from, to)) return;
  selected = null;
  cue("move");
  persist();
  render();
  speak("Moved to position " + (to + 1));
  if (keyboardMode)
    app
      .querySelector<HTMLElement>('.qslot[data-index="' + to + '"] .qgrip')
      ?.focus({ preventScroll: true });
}
bindQueueDrag(app, moveQueued, (uid, index) => {
  if (
    playing ||
    hangar ||
    !g ||
    modal ||
    g.phase !== "fight" ||
    !g.hand.includes(uid) ||
    g.queue.some((q) => q.uid === uid)
  )
    return;
  action("hand", String(uid), index);
});
function clearRoute() {
  app
    .querySelectorAll(".link-lit")
    .forEach((n) => n.classList.remove("link-lit"));
}
function highlightLink(event: Event) {
  if (
    playing ||
    modal ||
    hangar ||
    !g?.queue.length ||
    !(event.target instanceof Element)
  )
    return;
  const origin = event.target.closest<HTMLElement>(
    ".qslot.filled,.hand .queued,.foe,.gate,[data-plan-key]",
  );
  clearRoute();
  if (!origin) return;
  const { queueUid, handUid, v } = origin.dataset;
  const uid = queueUid ?? handUid;
  const moduleSlots = origin.hasAttribute("data-plan-key")
    ? new Set((origin.dataset.planSlots ?? "").split(" "))
    : undefined;
  const rows = Array.from(
    app.querySelectorAll<HTMLElement>(".qslot[data-queue-uid]"),
  );
  const parent = rows.find((n) => n.dataset.queueUid === uid)?.dataset.linkedTo;
  for (const row of rows) {
    const { queueUid: id, linkedTo, destination } = row.dataset;
    const destinations = destination ? destination.split(" ") : [];
    const matches = moduleSlots
      ? moduleSlots.has(id!)
      : uid
        ? id === uid || linkedTo === uid || id === parent
        : destinations.includes(v!);
    if (!matches) continue;
    if (uid === id || moduleSlots)
      app
        .querySelectorAll<HTMLElement>(`[data-plan-slots~="${id}"]`)
        .forEach((el) => {
          if (!moduleSlots || el === origin) el.classList.add("link-lit");
        });
    row.classList.add("link-lit");
    app.querySelector(`[data-hand-uid="${id}"]`)?.classList.add("link-lit");
    app.querySelector(`[data-wire="${id}"]`)?.classList.add("link-lit");
    for (const targetId of destinations) {
      const target =
        targetId === "self"
          ? ".runner-pane"
          : `.opponents [data-v="${targetId}"]`;
      app.querySelector(target)?.classList.add("link-lit");
    }
  }
}
app.addEventListener("pointerover", highlightLink);
app.addEventListener("focusin", highlightLink);
app.addEventListener("pointerleave", clearRoute);
app.addEventListener("focusout", clearRoute);
function action(a: string, v: string, position?: number) {
  if (a === "showcolor" && modal === "help" && Object.hasOwn(EFFECTS, v)) {
    guideEffect = v as Effect;
    const demo = overlay.querySelector<HTMLElement>(".effect-demo");
    if (demo) {
      demo.innerHTML = effectExamples(guideEffect);
      decorateTerms(demo);
      lightExamples();
    }
    overlay
      .querySelectorAll<HTMLElement>(".effect-pick")
      .forEach((el) =>
        el.setAttribute("aria-pressed", String(el.dataset.v === v)),
      );
    return;
  }
  if (a === "skipfx") {
    skipAnimation();
    return;
  }
  if (playing || (app.inert && !modal)) return;
  if (a === "audition") {
    audition(v);
    return;
  }
  if (a === "audio") {
    toggleSound();
    render();
    if (keyboardMode)
      app
        .querySelector<HTMLButtonElement>(".audio-control")
        ?.focus({ preventScroll: true });
    return;
  }
  if (a === "pace") {
    changePace();
    render();
    return;
  }
  clockActive();
  if (a === "dismiss") {
    flash = "";
    unlockFlash = "";
    render();
    return;
  }
  if (a === "close") {
    closeModal();
    return;
  }
  if (
    [
      "help",
      "registry",
      "starter",
      "deck",
      "rigview",
      "driverview",
      "log",
      "enemyinfo",
      "gateinfo",
      "replace",
      "paidpatch",
      "preload",
      "planview",
    ].includes(a)
  ) {
    showModal(a, v);
    return;
  }
  if (a === "skin") {
    profile.skin = v;
    put(META, profile);
    render();
    return;
  }
  if (a === "runner") {
    runner = v as RunnerId;
    rank = Math.min(rank, maxRank(profile, runner));
    render();
    return;
  }
  if (a === "rank") {
    if (+v <= maxRank(profile, runner)) rank = +v;
    render();
    return;
  }
  if (a === "start") {
    if (g && g.phase !== "won" && g.phase !== "lost") showModal("abandon");
    else newRun();
    return;
  }
  if (a === "newconfirmed") {
    newRun();
    return;
  }
  if (a === "hangar") {
    hangar = true;
    selected = null;
    flash = "";
    closeModal();
    render();
    return;
  }
  if (a === "resume") {
    if (!g) return;
    hangar = false;
    render();
    return;
  }
  if (!g) return;
  const x = g,
    phase = x.phase,
    previousService = phase === "edit" ? editKind(x) : undefined,
    historyLength = x.history.length;
  flash = "";
  unlockFlash = "";
  switch (a) {
    case "pickgear":
      if (rigPicks.includes(v)) rigPicks = rigPicks.filter((k) => k !== v);
      else if (rigPicks.length < LOADOUTS[x.runner].picks) rigPicks.push(v);
      else if (LOADOUTS[x.runner].picks === 1) rigPicks = [v];
      else tell("Remove one selected module first.");
      break;
    case "equip":
      equipRig(x, rigPicks);
      break;
    case "service":
      if (v === "benchPatch") {
        showModal("benchPatch");
        return;
      }
      if (takeService(x, v)) {
        inspectedPartition = "";
        tell(x.history.at(-1)!);
      }
      break;
    case "route":
      selectRoute(x, v);
      inspectedPartition = "";
      offer = "";

      break;
    case "inspectnode":
      if (x.phase !== "route") return;
      inspectedPartition = v;
      render();
      if (keyboardMode)
        app
          .querySelector<HTMLElement>('.mesh-node[aria-pressed="true"]')
          ?.focus();
      else if (matchMedia("(max-width: 760px)").matches)
        app
          .querySelector(".map-inspector")
          ?.scrollIntoView({ block: "nearest" });
      return;
    case "mapfocus":
      app
        .querySelector<HTMLElement>('.mesh-node[aria-pressed="true"]')
        ?.focus();
      return;
    case "hand":
      {
        const len = x.queue.length;
        pickHand(+v, position);
        if (x.queue.length > len) insertCue(CARDS[card(x, +v).id].cost);
        if (x.queue.length < len) cue("remove");
      }
      break;
    case "target":
      if (selected !== null) {
        if (enqueue(x, selected, v === "gate" ? "gate" : +v, insertion))
          insertCue(CARDS[card(x, selected).id].cost);
        selected = null;
      }
      break;
    case "cancelTarget":
      selected = null;
      break;
    case "over":
      if (x.over && usedSlots(x) > 3) {
        tell("Remove a queued card before disarming Overload.");
        break;
      }
      x.over = !x.over;
      selected = null;
      break;
    case "pop":
      if (x.queue.splice(+v, 1).length) cue("remove");
      selected = null;
      break;
    case "execute":
      if (!x.queue.length) {
        showModal("pass");
        return;
      }
      void playQueue();
      return;
    case "commit":
      void playQueue();
      return;
    case "clear":
      takeClear(x, null);
      break;
    case "salvage":
      if (takeClear(x, null, v)) tell(x.history.at(-1)!);
      break;
    case "archivepatch":
      if (takeClear(x, +v)) tell(x.history.at(-1)!);
      break;
    case "event":
      if (v === "cutTrace" || v === "runtime" || v === "benchPatch") {
        showModal(v);
        return;
      }
      if (applyEvent(x, v)) tell(x.history.at(-1)!);
      break;
    case "eventpatch":
      closeModal();
      if (
        x.servicePending
          ? takeService(x, "benchPatch", +v)
          : applyEvent(x, "benchPatch", +v)
      ) {
        inspectedPartition = "";
        tell(x.history.at(-1)!);
      }
      break;
    case "eventcut":
    case "eventruntime":
      closeModal();
      if (applyEvent(x, a === "eventcut" ? "cutTrace" : "runtime", +v))
        tell(x.history.at(-1)!);
      break;
    case "offer":
      offer = v;
      break;
    case "install":
      applyEdit(x, "install", undefined, offer);
      offer = "";
      break;
    case "doreplace":
      closeModal();
      applyEdit(x, "replace", +v, offer);
      offer = "";
      break;
    case "choosepatch":
      applyEdit(x, "patch", +v);
      break;
    case "choosecut":
      applyEdit(x, "cut", +v);
      break;
    case "stagecard":
      closeModal();
      applyEdit(x, "preload", +v);
      break;
    case "skipedit":
      applyEdit(x, "pass");
      break;
    case "exchange":
      if (exchangeSignature(x)) {
        if (!x.offers.includes(offer)) offer = "";
        tell("Signature exchanged.");
      }
      break;
    case "buygear":
      if (buyHardware(x, v)) tell(GEAR[v].name + " fitted.");
      break;
    case "dopaid":
      closeModal();
      if (buyPatch(x, +v))
        tell("Paid patch applied. Your free edit is still available.");
      break;
  }
  const nextService = x.phase === "edit" ? editKind(x) : undefined;
  const changedService =
    previousService && nextService && previousService !== nextService;
  if (changedService && x.history.length > historyLength)
    tell(x.history.at(-1)!);
  persist();
  render(
    phase === "edit" && x.history.length > historyLength
      ? x.history.at(-1)
      : "",
  );
  if ((a === "service" || a === "eventpatch") && x.phase === "route") {
    const port = app.querySelector<HTMLElement>(
      ".mesh-node.live[aria-pressed=true]",
    );
    port?.scrollIntoView({ block: "nearest" });
    if (keyboardMode) port?.focus();
    return;
  }
  if (changedService) {
    const heading = app.querySelector<HTMLElement>(".screen-intro h1");
    heading?.scrollIntoView({ block: "nearest" });
    if (keyboardMode && heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    if (motionScale())
      app
        .querySelector(".workbench")
        ?.animate([{ opacity: 0.6 }, { opacity: 1 }], {
          duration: 230 * motionScale(),
          easing: "ease-out",
        });
  }
  if (phase !== x.phase) return;
  if (a === "hand" && selected !== null) {
    const t = app.querySelector<HTMLElement>('[data-a="target"]');
    if (keyboardMode) t?.focus();
    else t?.closest(".opponents")?.scrollIntoView({ block: "nearest" });
  } else if (keyboardMode && !modal) {
    const candidates = Array.from(
      app.querySelectorAll<HTMLElement>("[data-a]"),
    );
    const next =
      a === "target"
        ? candidates.find(
            (e) => e.dataset.a === "hand" && !e.hasAttribute("disabled"),
          )
        : candidates.find(
            (e) =>
              e.dataset.a === a &&
              e.dataset.v === v &&
              !e.hasAttribute("disabled"),
          );
    next?.focus({ preventScroll: true });
  }
}
document.addEventListener("click", (event) => {
  const el = (event.target as Element).closest<HTMLElement>("[data-a]");
  if (el && !el.hasAttribute("disabled"))
    action(el.dataset.a!, el.dataset.v || "");
  else if ((event.target as Element).classList.contains("scrim")) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (
    !modal &&
    g?.phase === "route" &&
    event.target instanceof HTMLElement &&
    event.target.matches(".mesh-node") &&
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
  ) {
    const port = event.target;
    const nodes = Array.from(app.querySelectorAll<HTMLElement>(".mesh-node"));
    const row = nodes.filter((n) => n.offsetTop === port.offsetTop);
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
    const horizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
    const next = horizontal
      ? row[row.indexOf(port) + step]
      : nodes
          .filter((n) => (n.offsetTop - port.offsetTop) * step > 0)
          .sort(
            (a, b) =>
              step * (a.offsetTop - b.offsetTop) ||
              Math.abs(a.offsetLeft - port.offsetLeft) -
                Math.abs(b.offsetLeft - port.offsetLeft),
          )[0];
    event.preventDefault();
    if (next) action("inspectnode", next.dataset.v!);
    return;
  }
  if (event.key === "Escape") {
    if (playing) {
      skipAnimation();
      return;
    }
    if (modal) closeModal();
    else if (selected !== null) {
      selected = null;
      render();
    }
    return;
  }
  if (modal && event.key === "Tab") {
    const list = Array.from(
      overlay.querySelectorAll<HTMLElement>(
        "button:not(:disabled),[tabindex='0']",
      ),
    );
    if (!list.length) return;
    if (event.shiftKey && document.activeElement === list[0]) {
      event.preventDefault();
      list.at(-1)!.focus();
    } else if (!event.shiftKey && document.activeElement === list.at(-1)) {
      event.preventDefault();
      list[0].focus();
    }
    return;
  }
  if (
    !modal &&
    !hangar &&
    g?.phase === "fight" &&
    /^[1-6]$/.test(event.key) &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey
  ) {
    const uid = g.hand[+event.key - 1];
    if (uid !== undefined) {
      event.preventDefault();
      action("hand", String(uid));
    }
  }
});
render();
