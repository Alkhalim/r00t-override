import { jobs, contactFor, support, updates } from "./jobs.ts";
import { musicTitle, musicVolume, setMusicVolume, syncMusic } from "./music.ts";
import { showVideoArchive } from "./video-archive.ts";
import { briefings, endingScene, gallery, incidentFile } from "./incidents.ts";
import { preloadIncident, playIncident, replayEnding } from "./incident-scene.ts";
import { playWarningMotion } from "./warning-motion.ts";
import { syncRunnerRisk } from "./runner-risk.ts";
import { syncModels } from "./daemon-motion.ts";
import { FAMILIES, familyMark, familyNote, familyManual } from "./daemon-families.ts";
import { bossUnlock, rankOf, miniRule, threatBand, introduceBoss } from "./boss-ui.ts";
import { beforeCards } from "./card-motion.ts";
import { wakePortraits } from "./portrait-motion.ts";
import { mountFoilLight } from "./foil-light.ts";
import { reveal, revealFoil, revealing } from "./reveal.ts";
import { directory, rewardPanel, nextReward, reactToPick } from "./directory.ts";
import { available, looks, facePath, dressed, worn, progress, foil, foilAt, skinAt, starters, rewards } from "./wardrobe.ts";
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
import { queueForecast, dropPreview, span } from "./queue-forecast.ts";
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
  getWarningVolume,
  setWarningVolume,
  startWarnings,
  stopWarnings,
  setVolume,
  insertCue,
  cue,
  soundOn,
  toggleSound,
} from "./audio.ts";
import { playBattle, holdOutcome, skipAnimation } from "./battle-fx.ts";
import {
  pace,
  paceLabel,
  changePace,
  motionScale,
  outcome,
  switchScreen,
} from "./screen-flow.ts";
import {
  CARDS,
  chainsAfter,
  DRAFT_PARTNERS,
  CARD_ROLLS,
  cardInfo,
  RUNNERS,
  FOES,
  EXCLUSIVE,
  driverUnits,
  runtimeOf,
  usesCharges,
} from "./content.ts";
import type { RunnerId, CardDef } from "./content.ts";
import {
  LAYERS,
  NODES,
  EVENTS, MINI_BOSSES,
  ROOT_PROFILES, ROOT_NODES,
  rootProfile,
  watchdog,
} from "./missions.ts";
import { GEAR, LOADOUTS, DIFFICULTIES } from "./gear.ts";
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
  splitDamage,
  runnerLimits,
  daemonLabel,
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
  checkProfile, assignBosses, recordedScene, recoverEndings,
  equipmentPool,
  maxRank,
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
for (const run of profile.finished) splitDamage(run.stats);
let g: Game | undefined = read<Game>(SAVE);
splitDamage(g?.stats);
if (g?.version !== 2) g = undefined;
else {
  g.character ??= g.phase === "won" || g.phase === "lost" ? 0 : worn(profile,g.runner);
  if (g.phase === "won") g.ending = endingScene(g)[1];
  restoreLibrary(g);
  resumeRefit(g);
}
// Preserve class access for people who played before class gates existed.
const needsMigration = !profile.legacyClasses;
if (needsMigration) {
  profile.legacyClasses = Array.from(new Set([...profile.finished.map(x=>x.runner), ...(g?[g.runner]:[])]));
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
if (recoverEndings(profile,g) || needsMigration) put(META,profile);
let lookPreview = -1, rewardTab = 0, rewardRunner = runner,
  rewardLook = 0, foilPreview = 0, inspectStarter = "";
let focusReturn: HTMLElement | null = null;
let connectionNote = "";
let inspectedPartition = "", liveChoice = "";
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
    !revealing() &&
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
function syncWarnings() {
  syncMusic(hangar ? undefined : g ?? undefined, soundOn() && !creditsOpen);
  const bar = app.querySelector<HTMLElement>(".topinner");
  // Retain a quiet visual reminder in silent play and between encounters.
  if (bar) bar.dataset.pulse = String(pace !== 2 &&
    (g?.phase !== "fight" || !soundOn() || !getVolume() || !getWarningVolume()));
  if (!hangar && g?.phase === "fight" && !playing && !modal && !revealing() && !document.hidden)
    startWarnings(g, playWarningMotion);
  else stopWarnings();
}
document.addEventListener("visibilitychange", () => {
  syncWarnings();
  if (document.hidden) {
    const t = performance.now();
    if (g && !hangar && !revealing() && g.phase !== "lost" && g.phase !== "won") {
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
    const got = checkProfile(profile, g).filter(label=>!/( runner| class| foil)$/.test(label));
    if (got.length) unlockFlash = "Unlocked · " + got.join(" / ");
    put(SAVE, g);
  }
  put(META, profile);
}
function showEarned() {
  const reward = profile.pendingReveals?.[0];
  if (!reward || playing || modal || revealing()) return;
  const action = (profile.pendingReveals?.length ?? 0)>1 ? "Next unlock" : "Continue";
  const done = () => {
    profile.pendingReveals!.shift();
    put(META,profile);
    lastTick = performance.now();
    showEarned();
    syncWarnings();
  };
  if ("card" in reward) showFoil(reward.runner,reward.card,action,done);
  else reveal(reward,action,done);
}
function showFoil(id:RunnerId,cardId:string,action:string,done:()=>void) {
  revealFoil(id,cardId,artCard(CARDS[cardId],{ sample:true }),action,done);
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
function header(possible?: Game[]) {
  const live = g && !hangar;
  const identity =
    live && g!.phase === "fight"
      ? battleStats(possible!) + gearRack(g!, currentPlans())
      : live ? btn("hangar", "← Runners", "navbtn") + (g!.phase === "loadout" ? "" : status()) : "";
  const actions = live
    ? btn("deck", "Program", "navbtn") +
      btn("rigview", "Rig", "navbtn") +
      btn("log", "Log", "navbtn")
    : btn("credits", "Videos", "navbtn", "", false, "Music videos") + btn("registry", "Unlocks", "navbtn");
  return `<header class="topbar"><div class="topinner">${identity}<nav aria-label="Game tools">${actions}${soundButton()}</nav></div></header>`;
}
function soundButton() {
  const enabled = soundOn();
  const speaker = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 9h4l6-5v16l-6-5H3z"/>${
    enabled
      ? '<path class="sound-waves" d="M16 8a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14"/>'
      : '<path class="mute-cut" d="m3 3 18 18"/><path class="mute-slash" d="m3 3 18 18"/>'
  }</svg>`;
  return `<button type="button" class="navbtn audio-control" data-a="audio" aria-label="Sound effects" aria-pressed="${enabled}" title="${enabled ? "Mute sound" : "Unmute sound"}">${speaker}</button>`;
}
function intro() {
  const r = RUNNERS[runner],
    finished = g?.phase === "lost" || g?.phase === "won";
  return `<div class="wrap lobby">
 ${g ? `<div class="resume"><div><b>${finished ? (g.phase === "won" ? "Root overridden" : "Connection lost") : "Run in progress"}</b><span>${looks[g.runner][g.character ?? 0][0]} · Stop ${stopIndex(g) + 1}/9 · ${DIFFICULTIES[g.rank].name}</span></div>${btn("resume", finished ? "View run result" : "Resume run", finished ? "btn" : "primary")}</div>` : ""}
 ${directory(profile,runner,rank,lookPreview,inspectStarter || r.deck[0])}</div>`;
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
  return `<div class="meter ${id}" role="group" data-res="${id}"><span class="window-title">${name}</span><div class="meter-body"><b><span class="live-value">${x[id]}</span><small>/${max}</small></b>${track}</div>${id === "strain" ? '<span class="vital-beat" aria-hidden="true"></span>' : ""}</div>`;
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
  return `<div class="ping-count" role="group" data-res="pings">Pings <span class="pips" aria-label="${x.pings} of 3 pings${next.changed ? ", projected " + next.range : ""}">${pips}</span><span class="radar-sweep" aria-hidden="true"><span></span></span></div>`;
}
function runnerFace() {
  const { state, src, alt } = runnerPortrait(g!.runner, g!.strain);
  return `${dressed(g!.runner,g!.character ?? 0,src,state,alt)}<b>${RUNNERS[g!.runner].name}</b>`;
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
  if (x.phase==="route") return `<div class="pathbar"><span class="difficulty">${DIFFICULTIES[x.rank].name}</span></div>`;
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
  const left = l.picks-rigPicks.length;
  const slots = [...l.fixed, ...rigPicks,...Array(left).fill("")];
  return `<div class="preflight"><aside class="rig-display">
    ${dressed(x.runner,x.character ?? 0,"./art/"+x.runner+".webp")}
    <h2>${looks[x.runner][x.character ?? 0][0]} · ${RUNNERS[x.runner].name}</h2>
    <div class="rig-connectors">${slots.map((id,i)=>id?
      `<div class="socket-ready">${sprite(GEAR_ART,id)}<span>${GEAR[id].name}${i<l.fixed.length?`<small>${GEAR[id].desc}</small>`:""}</span>${i<l.fixed.length?"":btn("unplug","×","tiny",id,false,"Remove "+GEAR[id].name)}</div>`:
      `<div class="socket-empty"><b>+</b> Open slot</div>`).join("")}</div></aside>
    <section class="configure">${screenIntro("",l.picks?"Assemble your rig":"Breach Rig ready", l.picks?"Choose "+l.picks+" of "+x.kitOffers.length+" modules for this run.":"Your hardware is installed. Buy more modules between layers.")}
    ${l.picks?`<div class="section-title slim"><h3>Field modules</h3>${chip(rigPicks.length+" / "+l.picks+" selected")}</div><div class="gear-grid">${x.kitOffers.map(id=>gearBox(id,"pickgear",rigPicks.includes(id))).join("")}</div>`:`<div class="hit-guide">${["Buffer","Lock","Mask"].map((item,i)=>`<div><small>Hit 0${i+1}</small><strong>1 ${item}</strong></div>`).join("")}</div>`}
    <div class="actions">${btn("equip",left?"Pick "+left+" more":"Connect to the Mesh →","primary","",left>0)}</div></section></div>`;
}
function scanLine(x: Game, id: string) {
  const s = openingScan(x, id);
  const delta = (n: number) => (n > 0 ? "+" + n : String(n));
  return `<span class="scan-line"><small>If you pass on cycle 1</small><strong>${delta(s.strain)} Strain · ${delta(s.trace)} Trace${s.lost ? " · Link lost" : ""}</strong></span>`;
}
function rootBrief(x: Game, art = true) {
  if (x.depth < NODES.length - 2) return "";
  const key = rootProfile(x.seed,x.finalBoss),
    profile = ROOT_PROFILES[key];
  const roster = art
    ? `<div class="root-roster">${profile.foes.map((id) => `<span>${daemonArt(id)}<small>${FOES[id].name}</small></span>`).join("")}</div>`
    : "";
  const opening =
    x.depth === NODES.length - 1 && x.phase === "edit"
      ? `<div class="root-opening">${scanLine(x, x.nodeId)}</div>`
      : "";
  return `<aside class="root-intel" data-root-profile="${key}" aria-label="Final encounter preview"><div><small>Layer 06 · ${ROOT_NODES[key].name}</small><h3>${profile.name}</h3><p>${profile.rule} ${profile.response}</p>${x.phase === "edit" ? `<p><b>Root Watchdog</b> · ${watchRule(5, ROOT_NODES[key].id, x.seed)}</p>` : ""}</div>${roster}${opening}</aside>`;
}
function missionBrief(update=false) {
  const x = g!;
  const contact=update ? contactFor(x) : undefined;
  const personal=x.runner==="corpo" && x.character===3;
  const label=personal ? "Personal log" : update ? "Mission update" : "Mission briefing";
  const message=update ? contact?.message ?? updates[x.runner] : briefings[x.runner];
  return `<aside class="mission-brief${update?" incoming-report":""}" aria-label="${label}">
    <div class="brief-feed"><img src="./art/john-runner.webp" alt=""></div>
    <div class="brief-message">
      <div class="brief-channel"><strong>John Runner</strong><span>${label}</span></div>
      <p>“${message}”</p>
      ${contact?`<small>Root workshop · ${contact.contact} · ₠3</small>`:""}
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
    ? "One offer per stop"
    : past
      ? x.services?.[depth]?.picked === id
        ? "Taken"
        : "Bypassed"
      : "Preview";
  const price = offer.price ? "₠ " + offer.price : "Free";
  const action = map.current
    ? btn(
        "service",
        (reason && offer.price > x.cash ? "Short ₠"+(offer.price-x.cash) : reason) ||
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
  return `${x.depth === 0 ? missionBrief() : ""}<div class="system-route">${map.markup}<article class="route-card map-inspector service-panel" aria-label="Service details">
    <h2 class="window-title">${offer.name}</h2>
    <div class="map-address">${status}</div>
    <div class="service-image">${sprite(offer.hardware ? GEAR_ART : EVENT_ART, offer.art)}</div>
    ${map.current && offer.price && !reason ? `<div class="service-quote"><b>${price}</b><span>After purchase ₠ ${x.cash-offer.price}</span></div>` : ""}
    <p>${offer.desc}</p>
    ${!map.current && !past ? "<small>Offers update on arrival based on your rig.</small>" : ""}
    <div class="map-connect">${action}${btn("mapfocus", "Back to map", "textbtn map-back")}</div>
  </article></div>${routeIntel(x)}`;
}
function routeIntel(x:Game) {
  if (x.depth<4) return "";
  return `<details class="root-note"><summary>Root preview · ${ROOT_PROFILES[rootProfile(x.seed,x.finalBoss)].name}</summary>${rootBrief(x,x.depth<5)}</details>`;
}
function route() {
  const x = g!;
  const map = systemMap(x, inspectedPartition, liveChoice);
  const { depth, selected: n } = map;
  const current = map.current;
  if (map.service) return servicePanel(x, map);
  const layer = LAYERS[depth];
  const watch = watchRule(depth, n.id, x.seed);
  const protocol = depth === 5 ? ROOT_PROFILES[rootProfile(x.seed,x.finalBoss)] : undefined;
  const action = current
    ? btn("route", "Connect", "primary", n.id)
    : btn("inspectnode", "Return to " + map.returnTitle, "btn", map.returnId);
  const chief=n.foes[0], rank=rankOf(chief);
  const rewards = n.vault ? vaultOffers(x, depth).map((id) => CARDS[id]) : [];
  return `${x.depth === 0 ? missionBrief() : ""}<div class="system-route">${map.markup}<article class="route-card map-inspector" aria-label="Partition details">
    ${current ? "" : `<div class="map-address">${x.path[depth]===n.id?"Cleared":depth<x.depth?"Bypassed":"Ahead"}</div>`}<h2 class="window-title">${n.name}${rank?`<small class="boss-rank">${rank}</small>`:""}</h2>
    <div class="route-art" style="background-image:url(./art/surfaces/${layer.toLowerCase()}.svg)">${n.foes.map((id) => `<figure><button data-a="scout" data-v="${id}" title="Inspect ${FOES[id].name} · ${FAMILIES[FOES[id].family].name}">${daemonArt(id)}</button><figcaption>${familyMark(id)}${FOES[id].name}<small>${FOES[id].hp + x.rank} Integrity</small></figcaption></figure>`).join("")}</div>
    ${rank && !protocol?`<p class="boss-rule"><b>${FOES[chief].name}</b> · ${miniRule(chief, n.id)}</p>`:""}
    ${reinforced(depth,n)?`<div class="tags">${chip("Reinforced ICE","gold")}</div>`:""}
    ${rewards.length ? `<details class="map-loot"><summary><b>Recover one</b>${rewards.map((d) => d.name).join(" or ")}</summary>${rewards.map((d) => `<p><b>${d.name}</b> · ${typeLabel(d)} · ${d.cost} ${d.cost === 1 ? "slot" : "slots"}<br>${d.text}</p>`).join("")}</details>` : ""}
    ${watch ? `<p class="map-watch"><b>Watchdog</b>${watch}</p>` : ""}
    ${protocol ? `<p class="map-watch"><b>${protocol.name}</b>${protocol.rule} ${protocol.response}</p>` : ""}
    ${current ? scanLine(x,n.id) : ""}
    <details class="briefing"><summary>${n.place}</summary><p>${n.brief}</p>${n.foes.map((id) => `<p><b>${FOES[id].name}</b> · ${FOES[id].about}</p>`).join("")}</details>
    <div class="map-connect">${action}${btn("mapfocus", "Back to map", "textbtn map-back")}</div></article></div>${routeIntel(x)}`;
}
for (const [key, effect] of Object.entries(EFFECTS)) {
  document.documentElement.style.setProperty("--effect-" + key, effect.color);
}
const typeIcon = '<i class="art-trace" aria-hidden="true"></i>';
function artField(c: CardDef, patched = false, badge = "", chamber?: number, sample = false) {
  const owner = EXCLUSIVE[c.id];
  const origin = owner ? RUNNERS[owner].name : "";
  const rare = c.tier === "rare";
  const insignia = owner || rare
    ? `<span class="card-origin" style="--origin:${owner ? RUNNERS[owner].color : "#ffca45"}" title="${origin || "Shared"}${rare ? " rare" : " exclusive"}">${rare ? "◆ " : ""}${origin || "Rare"}</span>`
    : "";
  return `<div class="card-art ${c.mark} ${!sample && foil(profile, hangar ? runner : g!.runner,c.id) ? "foil" : ""}" data-kind="${c.kind}">${programArt(c.id, patched, chamber)}${badge}${insignia}</div>`;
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
    ready?: boolean;
    shot?: number;
    roll?: string;
    sample?: boolean;
  } = {},
) {
  const upgraded = opt.up || false;
  const v = opt.uid ?? c.id;
  const copy = cardInfo(c, upgraded, !!opt.roll);
  // A roll already revealed in hand is fixed, including on Replay.
  const roll = CARD_ROLLS[c.id];
  const text = opt.roll && roll?.timing === "hand"
    ? copy.replace(/\d+–\d+/, opt.roll.split(" ")[0])
    : copy;
  const shot = opt.shot === undefined ? "" : "Shot " + opt.shot + "/3";
  const cost = c.cost + " slot" + (c.cost > 1 ? "s" : "");
  const rollPrefix =
    roll && opt.roll && opt.roll !== "Already paid"
      ? (roll.timing === "execute" ? "On execution" : "Roll") + " · "
      : "";
  const rollBadge =
    rollPrefix && roll
      ? `<small class="card-flag roll-badge" style="--die:${EFFECTS[roll.effect].color}"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="3" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="5" cy="5" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="11" cy="11" r="1.5"/></svg><span class="roll-prefix">${rollPrefix}</span>${opt.roll}</small>`
      : "";
  const lifetime = c.time ? runtimeOf(c, upgraded) + Number(!opt.sample && !hangar && !!g?.gear.includes("socket")) : 0;
  const lifeLabel = lifetime + " " + driverUnits(c.id, lifetime);
  const state = opt.queued
    ? "Position " + pad(opt.order!)
    : opt.selected
      ? "Selected"
      : c.time
        ? lifeLabel
        : "";
  const badge =
    rollBadge ||
    (opt.roll
      ? `<small class="card-flag roll-badge">${opt.roll}</small>`
      : shot
        ? `<small class="card-flag chamber" data-charged="${opt.shot === 3}">${shot}</small>`
        : c.time
          ? `<small class="card-flag">${lifeLabel}</small>`
          : "");
  const match=opt.act==="offer" ? g?.deck.find(owned=>
    DRAFT_PARTNERS[c.id]?.includes(owned.id)||DRAFT_PARTNERS[owned.id]?.includes(c.id)
  ) : undefined;
  const face = `
    <div class="window-title" data-kind="${c.kind}"><strong>${c.name}${upgraded ? "+" : ""}</strong>${typeIcon}${opt.order ? `<b class="order-badge" title="Drag to reorder">${pad(opt.order)}</b>` : ""}</div>
    ${artField(c, upgraded, badge, opt.shot, opt.sample)}
    <div class="card-copy"><p>${text}</p>${match?`<span class="draft-match">Pairs with <b>${CARDS[match.id].name}</b></span>`:""}</div>
    <div class="card-foot">${typeLabel(c)}<small>${cost}</small></div>
`;
  if (opt.sample) return `<div class="pcard ${c.mark}" data-kind="${c.kind}" data-cost="${c.cost}">${face}</div>`;
  return `<button type="button" data-cost="${c.cost}" data-kind="${c.kind}" data-target="${c.target}" ${opt.uid !== undefined ? `data-hand-uid="${opt.uid}"` : ""} ${opt.order ? `data-order="${opt.order}"` : ""} class="pcard ${c.mark} ${opt.ready ? "chain-ready" : ""} ${opt.queued ? "queued" : ""} ${opt.selected ? "selected" : ""}" aria-disabled="${!!opt.disabled}" aria-pressed="${!!opt.selected || !!opt.queued}" data-a="${opt.act || "info"}" data-v="${v}" aria-label="${escape(c.name + (c.tier === "rare" ? ", rare" : "") + (EXCLUSIVE[c.id] ? ", " + RUNNERS[EXCLUSIVE[c.id]].name + " exclusive" : "") + (upgraded ? " patched" : "") + ", " + c.kind + ", " + cost + ". " + text + " " + state + (opt.ready ? " Chain ready. " : " ") + rollPrefix + (opt.roll || shot))}">${face}  </button>`;
}
function daemonArt(id: string) {
  return sprite(DAEMON_ART, id, "daemon-art");
}
function enemy(f: Foe, possible: Game[], lane: number, planned?: DaemonPlan) {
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
  const damage = projected.low < f.hp
    ? span(health.map((hp) => Math.max(0, f.hp - hp))) + " damage"
    : "";
  const change = projected.changed
    ? `<span class="projected">→ ${projected.range}</span>`
    : "";
  const plan =
    planned ??
    inactivePlan(projected.high === 0 ? "Offline before action" : "No action");
  const move = plan.label;
  return `<button ${rankOf(f.id)?`data-chief-rank="${rankOf(f.id)}"`:""} data-family="${FOES[f.id].family}" class="foe ${targeting ? "targetable" : ""}" data-foe="${f.uid}" style="--lane:${lane}" data-integrity="${integrityBand(f.hp, f.max)}" data-a="${targeting ? "target" : "enemyinfo"}" data-v="${f.uid}" aria-label="${targeting ? "Target" : "Inspect"} ${FOES[f.id].name}, ${FAMILIES[FOES[f.id].family].name} family, ${f.hp} Integrity. ${projected.changed ? "Projected " + projected.range + ". " + (damage ? damage + ". " : "") : ""}${move}.">
    <div class="daemon-stage" data-program="${f.id}"><div class="daemon-carrier">${daemonFigure(f.id, plan, f)}</div></div>
    <div class="enemy-metrics"><div class="enemy-card"><h3 class="window-title">${familyMark(f.id)}${daemonLabel(x.foes, f)}</h3>
      <div class="integrity"><strong><b class="live-hp">${f.hp}</b>/${f.max}</strong>${change}<small>Integrity</small></div>
      <div class="hpbar" aria-hidden="true"><i style="width:${(100 * f.hp) / f.max}%"></i>${projected.bands(f.max)}</div>
    </div><span class="intent" data-intent="${plan.effect ?? "idle"}" style="--intent-ink:${plan.effect ? EFFECTS[plan.effect].color : "var(--muted)"}">${intentMarkup(plan)}</span><div class="foe-tags">${damage ? `<span class="chip projected foe-damage">${damage}</span>` : ""}${tags}</div></div>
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
        return `<div class="qslot awaiting-target" data-awaiting="${active!.uid}" data-cost="${d.cost}" data-kind="${d.kind}" style="--inserting:var(--wire)"><b class="order-badge">${pad(i + 1)}</b><strong>${d.name}</strong><small>Target?</small><i class="jack"></i></div>`;
      const prev = plan[i - 1];
      const isOperator = d.kind === "Operator",
        valid = prev && chainsAfter(d, CARDS[card(x,prev.uid).id]);
      const target =
        isOperator && valid && ["repeat", "imprint"].includes(d.id)
          ? prev.target
          : q.target;
      const outcome = pending ? undefined : steps[original];
      const chainLabel = valid ? "↳ " + pad(i) : "";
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
      return `<div class="qslot filled ${isOperator && !valid ? "broken" : ""} ${outcome && !outcome.reached ? "unreached" : ""}" ${valid ? `data-linked-to="${prev.uid}"` : ""} data-kind="${d.kind}" data-cost="${d.cost}" data-destination="${destination}" data-index="${original}" data-queue-uid="${c.uid}"><button type="button" class="qgrip" aria-label="Move ${d.name}, ${d.kind}, position ${i + 1}, ${dest}.${valid ? " Linked to " + CARDS[card(x, prev.uid).id].name + " at position " + i + "." : ""} Drag or use arrow keys." title="Drag to reorder · ↑ ↓"><b class="order-badge">${pad(i + 1)}</b><strong>${d.name}${c.up ? "+" : ""}</strong>${d.cost > 1 ? `<em>×${d.cost}</em>` : ""}<small>${chainLabel && dest !== chainLabel && outcome?.reached ? chainLabel + " · " : ""}${dest}</small></button><div class="qcon">${btn("pop", "×", "tiny", original, false, "Remove " + d.name)}</div><i class="jack" aria-hidden="true"></i></div>`;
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
    ? "Gate jam used"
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
    ? `<div class="picking" role="status"><b>${CARDS[active.id].name}</b> · Choose a target. ${btn("cancelTarget", "Cancel", "linkbtn")}</div>`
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
  const rank=rankOf(n.foes[0]);
  // Keep the surviving programs over their original sockets. Replicas use vacancies.
  const lanes = x.foes.slice(0, 3);
  for (const f of x.foes.slice(3)) {
    if (f.hp <= 0) continue;
    const vacant = lanes.findIndex(other => other.hp <= 0);
    if (vacant >= 0) lanes[vacant] = f;
  }
  const formation = x.foes.some(f => f.id === "fork") ? 3 : lanes.length;
  return `<section class="opponents" data-formation="${formation}" ${rank?`data-encounter="${rank}"`:""} style="--stage:url(./art/surfaces/${LAYERS[x.depth].toLowerCase()}.svg)" data-count="${alive(x).length}"><div class="runner-pane"><button class="status-runner" data-a="hangar" title="Runner directory" aria-label="Return to runner directory">${runnerFace()}</button></div>
    <div class="foes">${alive(x)
      .map((f) => enemy(f, possible, lanes.indexOf(f) + 1, daemons[f.uid]))
      .join("")}</div>
    <button class="gate ${gt ? "targetable" : ""}" data-a="${gt ? "target" : "gateinfo"}" data-v="gate"><span class="exit-label">Exit gate</span>
      <svg class="exit-portal" viewBox="0 0 116 56" fill="none" aria-hidden="true">
        <path d="M1 7h15l9 9h11m44 0h11l9-9h15M1 41h15l7-7h13m44 0h13l7 7h15M8 24h22m56 0h22" stroke="#36717c"/>
        <path d="M15 5h4v4h-4zM97 5h4v4h-4zM6 22h4v4H6zm100 0h4v4h-4z" fill="#73e8e4"/>
        <path d="M32 46V10l7-7h36l7 7v36L99 54H15z" fill="#123643" stroke="#58bfc2"/>
        <path d="M39 45V13l4-4h30l4 4v32z" fill="#081925" stroke="#86fff7" stroke-width="2"/>
        <path d="M33 10l6 4m38 0 5-4M33 20v17m49-17v17" stroke="#48aeb3" stroke-width="2"/>
        <path d="M45 45V15h26v30M47 45 30 54m39-9 17 9M24 50h68m-58-4h48" stroke="#417b87"/>
        <path d="m48 20 9 9-9 9m11-18 9 9-9 9" stroke="#98fffa" stroke-width="5"/>
        <path d="M29 43h10m38 0h10M48 54h20" stroke="#8dffef" stroke-width="2"/>
      </svg>
      <div class="locksegments" aria-hidden="true">${gates}</div>
      <strong class="gate-count"><b class="live-gate">${x.gate}</b>${remaining.changed ? `<span class="projected"> → ${remaining.range}</span>` : ""} <small>${x.gate === 1 ? "lock" : "locks"}</small></strong>
      <small class="gate-rule">${gateHint}</small>${alert}
    </button>
  </section>
  ${threatBand(x) || (rank ? `<div class="root-live defeated-chief">${FOES[n.foes[0]].name} offline</div>` : "")}
  ${x.watch ? `<div class="watch-live"><b>Watchdog</b><span>${watchRule(x.depth, n.id, x.seed)}</span><strong>${active ? "Select target" : odds.watchdog <= 0 ? "No pulse" : odds.watchdog >= 0.999999 ? "Pulse incoming" : Math.round(odds.watchdog * 100) + "% pulse"}</strong></div>` : ""}
  <section class="console" aria-label="Patch queue">
    <div class="queue-label"><h2>Queue</h2><b aria-label="${plannedCost} of ${capacity} slots ${pending ? "reserved" : "used"}">${plannedCost}/${capacity}</b></div>
    <div class="patch-rack"><div class="queuegrid">${slots}${empties}</div>
      <svg class="patch-cables" aria-hidden="true"></svg>
      <div class="receiver"><div class="inputs" aria-hidden="true">${receivers}</div>
      ${btn("execute", active ? "Target…" : x.queue.length ? "Execute" : "Pass", "primary execute", "", !!active)}${btn("skipfx", "Skip", "primary skipfx")}</div>
    </div>
    <div class="queue-side"><div class="commit">${previewText}</div><div class="fx-caption" role="status"></div><div class="utilities">
      ${btn("over", (x.over ? "Armed" : "Overload") + " · " + overloadCost(x) + " Strain", "btn overload " + (x.over ? "armed" : ""), "", false, "Add a fourth slot. Pay only when using it.")}
      ${btn("pace", paceLabel(), "navbtn pace", "", false, "Change playback speed")}
    </div></div>
  </section>
  <div class="hand-title"><h2>Hand</h2><b class="cycle-counter">Cycle ${pad(x.cycle)}</b>${connectionNote && x.cycle === 1 ? `<span class="connection-note">${escape(connectionNote)}</span>` : ""}<small>${notes.join(" · ") || (x.cycle === 1 && x.depth === 0 ? "Open the gate or disable all Daemons." : "")}</small><section class="rig-readout" aria-label="Installed Drivers" aria-live="polite">${dlist}</section>${btn("deck", "Draw " + x.draw.length + " · Discard " + x.discard.length, "textbtn")}</div>
 <div class="hand">${x.hand
   .map((uid) => {
     const c = card(x, uid),
       d = CARDS[c.id],
       queued = x.queue.some((q) => q.uid === uid),
       range = CARD_ROLLS[c.id];
     const last = x.queue.at(-1);
     return artCard(d, {
       uid,
       ready: !queued && !active && spare >= d.cost && !!last &&
         chainsAfter(d, CARDS[card(x,last.uid).id]),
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
  ${MINI_BOSSES.some(id=>node(x).foes.includes(id)) ? missionBrief(true) : ""}
  ${bossUnlock(x)}${nextReward(profile,x.runner)}
  ${archive ? `<section class="archive"><h2>Archive patch</h2>${patchChoices(x, "archivepatch")}</section>` : ""}
  ${loot.length ? `<section class="vault-reward"><h2>Recover one program</h2><div class="draft">${loot.map((id) => artCard(CARDS[id], { act: "salvage" })).join("")}</div></section>` : ""}
  <div class="actions">${btn("clear", loot.length ? "Leave both programs" : archive ? "Skip archive patch" : "Continue to " + (SERVICE_NAMES[x.depth + 1] ?? next.name) + " →", archive || loot.length ? "btn" : "primary")}</div>`;
}
function eventScreen() {
  const x = g!,
    e = EVENTS.find((e) => e.id === x.eventId)!;
  const job=jobs.find(j=>j.id===e.id);
  const choices=e.choices.filter(c=>c.op!=="leave");
  const first=choices.find(c=>!eventReason(x,c.op)) ?? choices[0];
  const options=choices.map(c=>{
    const path=job?.choices.find(p=>p.op===c.op);
    const why=eventReason(x,c.op);
    const card=c.op==="rarePing"?rareOffer(x):c.op==="recoverCard"?recoveredCard(x):undefined;
    return `<details name="event-offer" class="contact-offer" ${first===c?"open":""}>
      <summary>${c.title}</summary>
      <div><p>${c.detail}</p>
      ${path?`<p class="job-contact"><b>Root workshop · ₠3 · ${path.contact}</b><br>${support[path.backup]}</p>`:""}
      ${card?`<p class="rare-offer">${typeLabel(card)} <b>${card.name}</b> · ${card.text}</p>`:""}
      ${btn("event",why||"Accept","primary",c.op,!!why)}</div></details>`;
  }).join("");
  return `<div class="contact-window"><h2 class="window-title">${job?RUNNERS[x.runner].name+" / ":""}${e.place}</h2><div class="contact-body">
    <div class="interrupt-art">${sprite(EVENT_ART,e.id)}</div><div>
    ${screenIntro("",e.name,e.body)}<div class="event-options">${options}
    ${btn("event",job?"Decline · No contact":"Close channel","textbtn","leave")}</div></div></div></div>`;
}
function collectionRows(list: Card[], act = "") {
  if (!list.length) return '<p class="empty-note">No eligible cards.</p>';
  return `<div class="listcards">${list
    .map((c) => {
      const d = CARDS[c.id];
      return `<${act ? "button" : "div"} class="listcard ${d.mark} ${foil(profile,hangar ? runner : g!.runner,d.id)?"foil":""}" ${act ? `data-a="${act}" data-v="${c.uid}"` : ""}>${programArt(c.id, c.up)}<div><strong>${d.name}${c.up ? " +" : ""}</strong><p>${cardInfo(d, c.up)}</p></div><small>${typeLabel(d)} · ${d.cost} ${d.cost===1?"slot":"slots"}</small></${act ? "button" : "div"}>`;
    })
    .join("")}</div>`;
}
function patchChoices(x: Game, action: string) {
  const choices = patchOffer(x);
  if (!choices.length)
    return '<p class="empty-note">Every available card is already patched.</p>';
  function describe(c:CardDef,up:boolean) {
    // Compare amounts by occurrence, including ranges. Leave unmodified
    // values unaccented and preserve contiguous text for glossary links.
    const amounts=/\d+(?:[–-]\d+)?/g;
    const before=cardInfo(c).match(amounts)??[];
    let index=0;
    const copy=escape(cardInfo(c,up)).replace(amounts,n=>
      up && n!==before[index++] ? "<mark>"+n+"</mark>" : n);
    if(!c.time) return "<p>"+copy+"</p>";
    const runtime=runtimeOf(c,up)+(x.gear.includes("socket")?1:0);
    const value=up && runtimeOf(c,true)!==runtimeOf(c,false) ? "<mark>"+runtime+"</mark>" : runtime;
    if (usesCharges(c.id)) return "<p>"+copy+"</p><small>"+value+" "+driverUnits(c.id,runtime)+"</small>";
    return "<p>"+copy+"</p><small>Runtime · "+value+" cycles</small>";
  }
  return `<div class="patch-choices">${choices
    .map((c) => {
      const d = CARDS[c.id];
      return `<button class="patch-choice" data-a="${action}" data-v="${c.uid}"><div class="patch-name ${foil(profile,x.runner,d.id)?"foil":""}">${programArt(d.id, true)}<strong>${d.name}</strong><small>${typeLabel(d)} · ${d.cost} ${d.cost===1?"slot":"slots"}</small></div><div class="comparison"><div><b>Before</b>${describe(d, false)}</div><div><b>After</b>${describe(d, true)}</div></div></button>`;
    })
    .join("")}</div>`;
}
function shopScreen() {
  const x = g!;
  if (!x.shop.length && editKind(x) !== "patch") return "";
  return `<aside class="market">${x.shop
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
  const draft = `<div class="draft">${x.offers.map((id) => artCard(CARDS[id], { act: "offer", selected: offer === id, up: !!EXCLUSIVE[id] && x.depth >= 3 })).join("")}</div>${offer ? `<div class="actions">${btn("install", "Add " + CARDS[offer].name, "primary")}${btn("replace", required ? "Replace a starter" : "Replace a card", "btn", "", !replacementChoices(x).length)}</div>${partners.length ? `<p class="notice">Next library · ${partners.join(" or ")}</p>` : ""}` : ""}`;
  const prices = x.shop.filter(id=>!x.gear.includes(id)).map(id=>GEAR[id].price);
  if(patch && !x.paidPatch && patchOffer(x).length) prices.push(PATCH_PRICE);
  const minPrice=Math.min(...prices);
  const shop = x.shop.length || patch ? btn("market","Rig shop"+(prices.length?" · from ₠"+minPrice:"")+" ↗","btn shop-link") : "";
  return `<div class="refit-heading">${screenIntro("", patch ? "Patch compiler" : "Routine library", patch ? "Pick a card to apply its patch." : x.depth === 5 ? "Add or replace one card. Your pick starts in your opening hand." : "Select a card to add or swap into your deck.")}${shop}</div>${x.refit ? `<div class="build-count"><span>New cards <b>${growth.acquired}</b><small> / 5</small></span><span>Patches <b>${growth.upgraded}</b><small> / 3</small></span></div>` : ""}${rootBrief(x)}${x.depth !== NODES.length - 1 ? `<aside class="edit-scan"><b>${node(x).name}</b>${scanLine(x, x.nodeId)}${x.depth >= 3 ? `<span class="draft-watch"><b>Watchdog</b> ${watchRule(x.depth, x.nodeId, x.seed)}</span>` : ""}</aside>` : ""}<div class="edit-layout"><section class="workbench">${patch ? (x.freePatches || required ? patchChoices(x, "choosepatch") : "<p>No free patch kits left.</p>") : draft}<div class="edit-bottom">${exchange}${!patch && !required ? btn("preload", "Skip draft & preload", "btn", "", !preloadable(x).length) : ""}${required ? "" : btn("skipedit", x.refit && !patch ? "Keep deck" : "Keep deck and connect", "textbtn")}</div></section></div>`;
}
function finish() {
  const x = g!, won = x.phase === "won", s = x.stats;
  const signal = outcome(x), portrait = runnerPortrait(x.runner, x.strain);
  const cleared = won ? LAYERS.length : x.depth;
  const figures = [
    ["Damage dealt", s?.damage, EFFECTS.damage.color, "M14 2 4 14h7l-1 8 10-13h-7z"],
    ["Corruption damage", s?.corruption, EFFECTS.corruption.color, "M8 3h8v4h4v10h-4v4H8v-4H4V7h4zM8 10v3m8-3v3m-6 4h4"],
    ["Locks opened", s?.locks, EFFECTS.locks.color, "M7 11V7a5 5 0 0 1 10 0M5 11h14v10H5zM12 15v2"],
    ["Trace blocked", s?.traceBlocked, EFFECTS.trace.color, "M3 21 21 3M5 16A8 8 0 0 1 16 5m3 3A8 8 0 0 1 8 19M9 12a3 3 0 0 1 3-3m3 3a3 3 0 0 1-3 3"],
    ["Strain blocked", s?.strainBlocked, EFFECTS.buffer.color, "M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM7 12l3 3 7-7"],
    ["Strain healed", s?.healed, EFFECTS.recovery.color, "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"],
  ] as const;
  const [event, report] = endingScene(x);
  const title = won ? "Root overridden" : x.pings >= 3 ? "Position triangulated" : "Neural link severed";
  return `<main class="debrief" style="--signal:${won ? "#68f8d3" : signal.color}">
    <section class="end-scene last-contact">
      <button type="button" class="end-illustration" data-a="replayincident" aria-label="View scene · ${escape(event)}"><img src="${incidentFile(event)}" alt=""><span>${motionScale() ? "▶ Replay scene" : "View scene"}</span></button>
      <div class="end-face"><img alt="" src="${facePath(x.runner, x.character ?? 0, portrait.state, portrait.src)}"></div>
      <div class="end-copy">
        <div class="end-tag">${won ? "Run complete" : "Run failed"} <i></i> ${signal.label}</div>
        <h1>${title}</h1>
        <p><strong>${escape(event)}</strong> ${escape(report)}</p>
      </div>
      <div class="end-id"><strong>${looks[x.runner][x.character ?? 0][0]}</strong> / ${RUNNERS[x.runner].name}</div>
    </section>
    <div class="end-route" role="group" aria-label="${cleared} of 6 layers cleared">${LAYERS.map((name,i) =>
      `<span class="${i < cleared ? "passed" : i === x.depth ? "failed" : ""}"><i>${i <= x.depth ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${i < cleared ? "M5 12l5 5L19 7" : "M6 6l12 12M6 18 18 6"}"/></svg>` : pad(i+1)}</i>${name}</span>`).join("")}</div>
    <section class="end-data">
      <div class="end-summary"><b>${DIFFICULTIES[x.rank].name}</b><span>${cleared}/6 layers</span><span>${x.turns} cycles</span><span>${x.kills} Daemons offline</span><span>₠ ${x.earned} earned</span><time>${duration(x.activeMs)}</time></div>
      <dl>${figures.map(([label, amount, color, path],i) =>
        `<div style="--metric:${color};--order:${i}"><dt><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${label}</span></dt><dd>${amount ?? "—"}</dd></div>`).join("")}</dl>
      ${!s ? "<small>This run predates combat tracking.</small>" : s.partial ? "<small>Older save · Totals since the update.</small>" : ""}
      ${bossUnlock(x)}
      ${won && x.rank < 2 ? `<p class="end-rank">${DIFFICULTIES[x.rank + 1].name} is available for ${RUNNERS[x.runner].name}.</p>` : ""}
      ${flash || unlockFlash ? `<div class="end-notice" role="status">${escape(flash || unlockFlash)}</div>` : ""}
      <div class="end-controls">${nextReward(profile,x.runner)}${btn("deck", "Inspect final deck")}${btn("registry", "View unlocks")}${btn("hangar", "Runner directory →", "primary")}</div>
    </section>
  </main>`;
}
document.addEventListener("input", (event) => {
  const el = event.target;
  if (el instanceof HTMLInputElement && el.id === "music-volume") {
    setMusicVolume(Number(el.value));
    document.getElementById("music-level")!.textContent = musicVolume() + "%";
  }
  if (el instanceof HTMLInputElement && el.id === "warning-volume") {
    setWarningVolume(Number(el.value));
    document.getElementById("warning-level")!.textContent = getWarningVolume() + "%";
  }
  if (el instanceof HTMLInputElement && el.id === "mix-volume") {
    setVolume(Number(el.value));
    document.getElementById("mix-level")!.textContent = getVolume() + "%";
  }
});
function soundCheck() {
  return `<details class="sound-check"><summary>Sound check</summary><label>Music volume <input type="range" id="music-volume" min="0" max="100" value="${musicVolume()}"><output id="music-level" for="music-volume">${musicVolume()}%</output> <span class="playing-title">♫ ${musicTitle()}</span></label><label>Effects volume <input type="range" id="mix-volume" min="0" max="100" value="${getVolume()}"><output id="mix-level" for="mix-volume">${getVolume()}%</output></label><label>Heartbeat &amp; radar <input type="range" id="warning-volume" min="0" max="100" value="${getWarningVolume()}"><output id="warning-level" for="warning-volume">${getWarningVolume()}%</output></label>${soundOn() ? "" : "<p>Enable sound in the toolbar to preview cues.</p>"}<div>${Object.entries(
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
  const limits = runnerLimits(hangar || !g ? runner : g.runner);
  return `<div class="manual">${effectKey()}${artKey()}${familyManual()}${soundCheck()}
    <section><h3>Reach Root</h3>
      <p>Clear six layers of Meridian’s Mesh. Choose a partition at each layer. Between fights, visit a relay, a merchant and a workshop. Take one offer or pass at each stop.</p>
      <p>Open every lock or defeat all Daemons. The first time you open at least half the locks, the gate jam stops one Daemon for the cycle. Check Interlock to see who holds the last locks.</p>
    </section>
    <section><h3>Build your queue</h3>
      <p>Draw five cards. Click to queue one or drag its title or art onto a slot. Drop on a card to insert before it. Choose a highlighted target if prompted.</p>
      <p>Drag a strip or numbered badge to reorder. Use × to remove a card. You have three slots. A two-slot card acts once. Overload adds a fourth slot and only costs Strain if you use it.</p>
      <p>Place an Operator directly after a Command. Drivers activate immediately and carry across layers. Most spend 1 Runtime per cycle. Charged Drivers spend 1 Charge per cycle they trigger.</p>
    </section>
    <section><h3>Forecast and execute</h3>
      <p>Forecast shows outcomes and odds. A single roll value stays fixed this cycle. A range rolls on execution, including each Replay. A low roll can trigger bonuses even if you reroll it.</p>
      <p>Cards resolve in queue order. Hits on defeated targets are wasted. Surviving Daemons act from left to right, then Corruption ticks. Meet either Watchdog target to stop its pulse.</p>
    </section>
    <section><h3>Stay connected</h3>
      <p>At ${limits.strain} Strain or three pings, the run ends. Every ${limits.trace} Trace adds a ping. Strain, Trace and pings carry between layers. From cycle 6, each cycle you leave the layer uncleared adds 2 Trace.</p>
      <dl><dt>Buffer and Mask</dt><dd>Buffer absorbs Feedback. Mask blocks reports, Watchdog Trace and Purge. Both expire at cycle end.</dd>
      <dt>Plating and Fault</dt><dd>Plating reduces each hit by 1. Fault adds 1 damage per stack. Each hit spends one stack of each. Piercing hits bypass Plating and Buffer.</dd>
      <dt>Corruption and Tag</dt><dd>Corruption costs the target 1 Integrity per stack, then loses 1 stack. Tags strengthen reports until one gets through Mask.</dd></dl>
    </section>
    <section><h3>Build your deck</h3>
      <p>Clear a layer for 4 e-cash, plus 1 per Daemon defeated (up to 2 extra). Spend it before the run ends. Clear an Archive by cycle 3 for a free patch.</p>
      <p>At a library, add a card or replace a starter. If you’re ahead of the draft target, you can preload a card instead. Drafting a combo piece can bring its partner into the next library.</p>
      <p>Before layers 3, 5 and 6, choose a free patch from up to three cards. Enter Root with at least five acquired cards and three upgrades. Unlocked runners, foils, module options and difficulty ranks carry over.</p>
    </section>
    <section><h3>Controls and saves</h3><p>Press 1–6 to select a card. Use Tab and Enter to target or execute. Focus a queue grip and use the arrow keys to reorder. Escape cancels targeting or closes a panel. Resume your run from the directory in this browser.</p></section>
  </div>`;
}
function recentRuns() {
  if (!profile.finished.length) return "";
  return (
    '<h3 class="recent-title">Recent runs</h3><div class="milestones">' +
    profile.finished
      .slice(0, 6)
      .map(r => {
        const scene=recordedScene(r);
        return `<div class="mile"><div><b>${r.character===undefined?"":looks[r.runner][r.character][0]+" · "}${RUNNERS[r.runner].name} · ${DIFFICULTIES[r.rank].name}</b><p>${r.won ? "Root overridden" : r.nodes + " / 6 layers cleared"} · ${r.turns} cycles · ${duration(r.activeMs)}</p>
           ${r.stats ? `<details class="history-stats"><summary>${scene?.[0] ?? "Combat totals"}</summary>
             ${scene ? `<p>${escape(scene[1])}</p>` : ""}
             <p>${r.stats.partial ? "Since the update · " : ""}${r.stats.damage} direct damage · ${r.stats.corruption} Corruption damage · ${r.stats.locks} locks opened</p>
             <p>${r.stats.traceBlocked} Trace blocked · ${r.stats.strainBlocked} Strain blocked · ${r.stats.healed} Strain healed</p></details>` : ""}</div><small>₠ ${r.earned} earned</small></div>`;
      })
      .join("") +
    "</div>"
  );
}
function acknowledgeDaemon(figure: Element | null) {
  const scale = motionScale();
  if (!figure || !scale) return;
  figure.animate([
    { translate:"0 0", rotate:"0deg", easing:"ease-in" },
    { translate:"0 .6%", rotate:".2deg", offset:.13 },
    { translate:"0 2.4%", rotate:".7deg", offset:.27, easing:"ease-out" },
    { translate:"0 3.2%", rotate:"1deg", offset:.4 },
    { translate:"0 3.2%", rotate:"1deg", offset:.52, easing:"ease-in" },
    { translate:"0 1.7%", rotate:".45deg", offset:.73, easing:"ease-out" },
    { translate:"0 0", rotate:"0deg" },
  ], {duration:510*scale, id:"daemon-acknowledgement"});
}
function showModal(m: string, arg = "") {
  if (!modal) focusReturn = document.activeElement as HTMLElement;
  stopWarnings();
  modal = m;
  modalArg = arg;
  renderModal();
  if (m === "enemyinfo") acknowledgeDaemon(overlay.querySelector(".inspect-art .daemon-display"));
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
  syncWarnings();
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
    title = "Unlocks";
    body = rewardPanel(profile,rewardRunner,rewardTab,rewardLook,foilPreview,recentRuns());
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
        return `<div class="listcard driver-detail ${d.uid === selectedUid ? "picked" : ""}">${programArt(d.id, d.up)}<div><strong>${c.name}${d.up ? " +" : ""} · ${d.time ? d.time + " " + driverUnits(d.id, d.time) : "Spent"}</strong><p>${cardInfo(c, d.up)}</p>${planDetail(currentPlans()[driverKey(d.uid)])}${note ? `<small>${note}</small>` : ""}</div></div>`;
      })
      .join("");
    if (modal === "driverview") {
      title = "Drivers";
      body =
        "<p>Drivers spend 1 Runtime each cycle, including their first. Charged Drivers spend 1 Charge per cycle they trigger. At zero the Driver is spent.</p>" +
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
  if (modal === "scout" && x) {
    const d = FOES[modalArg];
    title = d.name;
    body = `<div class="scout-display">${daemonArt(modalArg)}<div>${familyNote(modalArg)}<b>${d.hp+x.rank} Integrity</b><p>${d.about}</p></div></div>`;
  }
  if (modal === "enemyinfo" && x) {
    const f = x.foes.find((v) => v.uid === Number(modalArg))!;
    title = FOES[f.id].name;
    const plan = queueForecast(x).daemons[f.uid] ?? inactivePlan("No action");
    body = `<div class="inspect-art">${daemonFigure(f.id, plan, f)}</div>${familyNote(f.id)}<p>${FOES[f.id].about}</p><p><b>${f.hp}/${f.max} Integrity</b> · ${intentMarkup(plan)}.</p><p class="muted">Choose a targeted card from your hand to act on this Daemon.</p>`;
  }
  if (modal === "gateinfo") {
    title = "Exit gate";
    body = `<div class="gate-help">${sprite(GEAR_ART, "lock")}<p>Open all locks or defeat all Daemons to advance. The first time you open half the locks, the gate jam stops one Daemon for this cycle.</p><p>Above half Integrity, a Warden holds 1 lock and a Root boss holds 2. A Mirror holds 1 while it has Buffer. Only the largest hold applies.</p></div>`;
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
  if (modal === "market" && x) {
    title = "Rig shop · ₠ "+x.cash;
    body = shopScreen()+btn("close","Return to "+(editKind(x)==="patch"?"patches":"draft"),"btn");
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
          CARDS[d.id].name + " · " + d.time + " " + driverUnits(d.id, d.time),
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
  if (modal === "registry") wakePortraits(overlay,rewardRunner);
  if (modal === "help") lightExamples();
}
function render(editReceipt = "", skipDeal = false) {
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
      connectionNote = editReceipt;
      cue("queue");
    }
    return switchScreen(app, next, () => {
      paint(skipDeal);
      if (next === "fight" && (previous === "route" || previous === "edit")) {
        introduceBoss(app,g!);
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
          ".debrief h1, .mission h1, .combat .hand-title h2, .lobby",
        );
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      }
    });
  }
  paint(skipDeal);
}
function paint(skipDeal: boolean) {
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
    };
    body =
      g.phase === "fight"
        ? `<div class="combat">${fight(forecast!)}</div>`
        : g.phase === "lost" || g.phase === "won" ? finish()
        : `<div class="wrap mission">${(screens[g.phase] || route)()}</div>`;
  }
  const previousActor = app.querySelector<HTMLElement>(".runner-pane .live-face");
  const showCards = beforeCards(app,hangar ? null : g,skipDeal);
  const ended = !hangar && (g?.phase === "lost" || g?.phase === "won");
  app.innerHTML =
    (hangar || ended ? "" : header(forecast?.possible)) +
    body +
    (hangar ? header() : "") +
    `<footer><span class="os-id"><i></i>Night Shift</span>${hangar ? '<span class="region">Meridian / Neural Mesh</span>' : ended ? "" : pathbar()}<span class="saved">${storageOK ? "Local save" : "Saving unavailable"}</span>${ended ? btn("credits", "Videos", "textbtn") + btn("rigview", "Rig", "textbtn") + btn("log", "Log", "textbtn") + soundButton() : ""}${btn("help", "Help", "textbtn", "", false, "Game help")}</footer>` +
    (!ended && (flash || unlockFlash)
      ? `<div class="toast" role="status">${escape(flash || unlockFlash)}${btn("dismiss", "×", "tiny", "", false, "Dismiss")}</div>`
      : "");
  const limits = runnerLimits(hangar || !g ? runner : g.runner);
  setRunnerTerms(limits);
  if (!hangar && g) syncRunnerRisk(app, g, limits);
  decorateTerms(app);
  if (selected === null) insertion = undefined;
  wakePortraits(app,currentRunner,previousActor);
  if (forecast) syncModels(app);
  mountPatchBay(app);
  showCards?.();
  renderModal();
  showEarned();
  syncWarnings();
}
function newRun() {
  inspectedPartition = liveChoice = "";
  lastTick = performance.now();
  const ar = new Uint32Array(1);
  crypto.getRandomValues(ar);
  g = createGame(runner, ar[0]);
  assignBosses(profile,g);
  g.character = worn(profile,runner);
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
    let shown=false;
    if (result.phase !== "fight") {
      syncMusic(result,soundOn());
      const plate=(result.phase==="lost" || result.phase==="won") && !instant ? preloadIncident(result) : null;
      const showScene=await holdOutcome(app, result);
      if (plate && showScene) {
        await playIncident(result,plate,()=>{
          paint(true);
          window.scrollTo(0,0);
          shown=true;
        });
      }
    }
    if (!shown) await render("",instant);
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
            ? "Root overridden."
            : outcome(result).label +
              ". Contract paid, " +
              result.lastPay +
              " e-cash.",
    );
  } finally {
    playing = false;
    app.classList.remove("running");
    app.removeAttribute("aria-busy");
    showEarned();
    syncWarnings();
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
bindQueueDrag(app, moveQueued, (uid, index, target) => {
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
  if (target !== undefined) {
    if (!validTargets(g, card(g, uid)).some(v=>String(v)===target)) return;
    selected=uid;
    insertion=undefined;
    action("target",target);
  } else action("hand", String(uid), index);
}, (uid,index,target) => g ? dropPreview(g,uid,index??g.queue.length,target) : "");
function clearRoute() {
  app.querySelectorAll<HTMLElement>("[data-aim]").forEach(el => {
    delete el.dataset.aim;
    el.style.removeProperty("--aim-color");
  });
  app
    .querySelectorAll(".link-lit")
    .forEach((n) => n.classList.remove("link-lit"));
}
function highlightIntent(foe: HTMLElement) {
  const plan = visibleForecast?.targets[Number(foe.dataset.foe)];
  if (!plan) return;
  for (const token of [...plan.certain, ...plan.possible]) {
    const [effect,id] = token.split("@");
    const selector = id === "gate" || id === "foes" ? "."+id
      : id.startsWith("driver-") ? '[data-resident="'+id.slice(7)+'"]'
      : /^\d+$/.test(id) ? '[data-foe="'+id+'"] .enemy-metrics'
      : '[data-res="'+id+'"]';
    const target = app.querySelector<HTMLElement>(selector)
      ?? (id.startsWith("driver-") ? app.querySelector<HTMLElement>('[data-hand-uid="'+id.slice(7)+'"]') : null);
    if (!target || target.dataset.aim === "certain") continue;
    target.style.setProperty("--aim-color", EFFECTS[effect as Effect].color);
    target.dataset.aim = plan.certain.includes(token) ? "certain" : "possible";
  }
}
function highlightLink(event: Event) {
  if (
    playing ||
    modal ||
    hangar ||
    g?.phase !== "fight" ||
    !(event.target instanceof Element)
  )
    return;
  const origin = event.target.closest<HTMLElement>(
    ".qslot.filled,.hand .queued,.foe,.gate,[data-plan-key]",
  );
  clearRoute();
  if (!origin) return;
  if (origin.matches(".foe")) highlightIntent(origin);
  if (!g.queue.length) return;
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
function inspectProgram(id:string) {
  const panel = app.querySelector<HTMLElement>(".deck-readout");
  if (!panel || !CARDS[id]) return;
  const c = CARDS[id];
  panel.innerHTML = `<b>${c.name}</b> · ${c.kind} · ${c.cost} slot${c.cost>1?"s":""} &nbsp; ${c.text}`;
  decorateTerms(panel);
  app.querySelectorAll<HTMLElement>(".deck-strip button").forEach(el=>
    el.setAttribute("aria-pressed",String(el.dataset.v===id)));
}
app.addEventListener("pointerover",e=>{
  if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
  const item=e.target.closest<HTMLElement>(".deck-strip button");
  if (item && item.dataset.v && !item.contains(e.relatedTarget as Node)) inspectProgram(item.dataset.v);
});
app.addEventListener("focusin",e=>{
  if (e.target instanceof HTMLElement && e.target.matches(".deck-strip button")) inspectProgram(e.target.dataset.v!);
});
let screening = false;
let archiveOpen = false;
let creditsOpen = false;
function showCredits(){
  if(archiveOpen || modal || screening || revealing())return;
  archiveOpen=true;
  cue("touch");
  showVideoArchive(profile, hangar ? runner : g!.runner, playVideo, ()=>{
    archiveOpen=false;
    cue("touch");
    lastTick=performance.now();
  });
}
function playVideo(title:string, file:string){
  if(creditsOpen || !archiveOpen)return;
  creditsOpen=true;
  syncWarnings();
  // Give the player the decoder and compositor while the archive is covered.
  const background=Array.from(app.querySelectorAll<HTMLVideoElement>(".portrait-film video"))
    .filter(clip=>!clip.paused && !clip.ended);
  for(const clip of background)clip.pause();
  const dialog=document.createElement("dialog");
  dialog.className="credits-film";
  dialog.setAttribute("aria-label","Make-believe credits");
  dialog.innerHTML=`<div class="credits-bar"><b>Make-believe credits</b><span>${escape(title)}</span>
      <button type="button" class="navbtn" aria-label="Close credits">Close ×</button></div>
    <video controls playsinline aria-label="${escape(title)} music video"></video>
    <a hidden href="${escape(file)}">Open the credits video directly</a>`;
  const video=dialog.querySelector("video")!;
  video.volume=musicVolume()/100;
  video.muted=!soundOn() || !musicVolume();
  let idleTimer=0;
  function showControls(){
    dialog.classList.remove("clean-frame");
    window.clearTimeout(idleTimer);
    if(!video.paused)idleTimer=window.setTimeout(()=>dialog.classList.add("clean-frame"),1800);
  }
  video.onplaying=video.onpause=showControls;
  dialog.onpointermove=dialog.onpointerdown=dialog.onkeydown=showControls;
  video.onerror=()=>{dialog.querySelector("a")!.hidden=false;showControls()};
  video.src=file;
  dialog.querySelector("button")!.onclick=()=>dialog.close();
  const hide=()=>{if(document.hidden)video.pause()};
  document.addEventListener("visibilitychange",hide);
  dialog.onclose=()=>{
    document.removeEventListener("visibilitychange",hide);
    window.clearTimeout(idleTimer);
    video.onplaying=video.onpause=null;
    video.pause();
    video.onerror=null;
    video.removeAttribute("src");
    video.load();
    dialog.remove();
    creditsOpen=false;
    for(const clip of background)if(clip.isConnected)void clip.play().catch(()=>{});
    lastTick=performance.now();
    syncWarnings();
  };
  document.body.append(dialog);
  dialog.showModal();
  video.focus({preventScroll:true});
  void video.play().catch(()=>{}); // Native controls stay available if autoplay is blocked.
}
function action(a: string, v: string, position?: number) {
  if (archiveOpen || creditsOpen) return;
  if (a === "credits") return showCredits();
  if (a === "replayfoil") {
    const i=starters(rewardRunner).indexOf(v);
    if (modal==="registry" && i>=0 && progress(profile,rewardRunner)>=foilAt[i])
      showFoil(rewardRunner,v,"Back",()=>{lastTick=performance.now()});
    return;
  }
  if (a === "reveal") {
    const id = modal==="registry" ? rewardRunner : runner;
    if (available(profile,id) && progress(profile,id)>=skinAt[+v])
      reveal({runner:id,character:+v}, "Back", ()=>{ lastTick=performance.now(); });
    return;
  }
  if (a === "showcolor" || a === "skipfx") cue("touch");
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
  if (modal === "registry" && rewardTab === 5 && a === "galleryfilter") {
    const grid = overlay.querySelector<HTMLElement>(".ending-grid");
    if (grid) {
      cue("move",.65);
      grid.dataset.filter = v;
      overlay.querySelector(".dialog-body")?.scrollTo(0,0);
    }
    for (const item of overlay.querySelectorAll<HTMLElement>('[data-a="galleryfilter"]'))
      item.setAttribute("aria-pressed", String(item.dataset.v === v));
    return;
  }
  if (modal === "registry" && rewardTab === 5 && a === "watchending") {
    const entry = gallery.find(item=>item.id===v);
    if (!screening && entry && profile.endings?.includes(v)) {
      cue("touch");
      screening = true;
      void replayEnding(entry).finally(()=>{ screening=false; lastTick=performance.now(); });
    }
    return;
  }
  if (a === "replayincident" && (g?.phase === "lost" || g?.phase === "won")) {
    void playIncident(g);
    return;
  }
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
  // Actions with a physical sound already give feedback at their point of impact.
  if (!["trylook","wear","rewardrunner","rewardtab","foil","foilpreview","peek","runner",
        "pickgear","unplug","offer","execute","hand","target","pop","commit"].includes(a)) {
    if (["close","hangar","cancelTarget","skipedit"].includes(a)) cue("back");
    else if (["start","equip","install","route","newconfirmed","choosepatch","doreplace","buygear","service","exchange","dopaid"].includes(a)) cue("accept");
    else cue("touch");
  }
  if (a === "pace") {
    changePace();
    render();
    return;
  }
  clockActive();
  if (["registry","looks","nextreward"].includes(a)) {
    rewardRunner = hangar ? runner : g!.runner;
    const next = rewards(rewardRunner).find(x => x.at > progress(profile,rewardRunner));
    rewardTab = a === "nextreward" && next?.kind === "Foil" ? 1 : 0;
    foilPreview = Math.max(0,foilAt.indexOf(next?.at ?? 0));
    rewardLook = a === "looks" && lookPreview >= 0 ? lookPreview :
      a === "nextreward" && next?.kind === "Runner" ? skinAt.indexOf(next.at) : worn(profile,rewardRunner);
    showModal("registry");
    return;
  }
  if (["trylook","wear","rewardrunner","rewardtab","foil","foilpreview","peek"].includes(a)) {
    const inPanel = modal === "registry";
    const view = inPanel ? overlay : app;
    // Confirming the preview updates its controls without restarting the portrait.
    const previewStage = a === "wear" ? view.querySelector(".portrait-stage") : null;
    const id = inPanel ? rewardRunner : runner;
    if (a === "rewardrunner") {
      if (!available(profile,v as RunnerId)) return;
      rewardRunner = v as RunnerId;
      rewardLook = worn(profile,rewardRunner);
      foilPreview = 0;
    } else if (a === "rewardtab") rewardTab = +v;
    else if (a === "trylook") {
      if (inPanel) rewardLook = +v;
      else lookPreview = +v;
    } else if (a === "wear" && skinAt[+v] <= progress(profile,id)) {
      (profile.outfits ??= {})[id] = +v;
      if (id === runner) lookPreview = -1;
      put(META,profile);
    } else if (a === "foilpreview") foilPreview = +v;
    else if (a === "foil" && foilAt[starters(id).indexOf(v)] <= progress(profile,id)) {
      const key = id+"/"+v;
      profile.plain = profile.plain?.includes(key)
        ? profile.plain.filter(x=>x!==key) : [...(profile.plain ?? []), key];
      put(META,profile);
    } else if (a === "peek") {
      inspectStarter = v;
      inspectProgram(v);
      cue("move",.4);
      return;
    }
    cue(a==="wear"||a==="foil"?"install":"move",.65);
    const scroll = overlay.querySelector(".dialog-body")?.scrollTop ?? 0;
    if (inPanel && a!=="wear" && a!=="foil") renderModal();
    else render();
    if (previewStage) view.querySelector(".portrait-stage")?.replaceWith(previewStage);
    if (a === "trylook" || a === "rewardrunner")
      void reactToPick(view, profile, inPanel ? rewardRunner : runner, inPanel ? rewardLook : +v);
    const panel = overlay.querySelector(".dialog-body");
    if (panel && a!=="rewardtab") panel.scrollTop = scroll;
    if (keyboardMode) (inPanel?overlay:app).querySelector<HTMLElement>(
      '[data-a="'+a+'"][data-v="'+v+'"]')?.focus({preventScroll:true});
    return;
  }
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
      "starter",
      "deck",
      "rigview",
      "driverview",
      "log",
      "enemyinfo",
      "scout",
      "gateinfo",
      "replace",
      "market",
      "paidpatch",
      "preload",
      "planview",
    ].includes(a)
  ) {
    showModal(a, v);
    return;
  }
  if (a === "skin") {
    if (!availableSkins(profile).includes(v)) return;
    profile.skin = v;
    put(META, profile);
    render();
    return;
  }
  if (a === "runner") {
    if (!available(profile,v as RunnerId)) return;
    runner = v as RunnerId;
    lookPreview = -1;
    inspectStarter = "";
    cue("move");
    rank = Math.min(rank, maxRank(profile, runner));
    render();
    void reactToPick(app, profile, runner, worn(profile,runner));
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
    lookPreview = -1;
    inspectStarter = "";
    selected = null;
    flash = "";
    closeModal();
    render();
    return;
  }
  if (a === "resume") {
    if (!g) return;
    runner = g.runner;
    rank = g.rank;
    inspectStarter = "";
    lookPreview = -1;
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
  let confirmedFoe: number | undefined;
  switch (a) {
    case "unplug":
    case "pickgear":
      cue(rigPicks.includes(v)?"remove":"queue");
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
        inspectedPartition = liveChoice = "";
        tell(x.history.at(-1)!);
      }
      break;
    case "route":
      selectRoute(x, v);
      inspectedPartition = liveChoice = "";
      offer = "";

      break;
    case "inspectstop":
    case "inspectnode":
      if (x.phase !== "route") return;
      const selectedLive = Array.from(app.querySelectorAll<HTMLElement>(".mesh-node.live"))
        .some(el=>el.dataset.v===v);
      if (selectedLive) liveChoice = v;
      inspectedPartition = v;
      render();
      if (keyboardMode)
        app
          .querySelector<HTMLElement>(a==="inspectstop" ? '.bus-stop[aria-pressed="true"]' : '.mesh-node[aria-pressed="true"]')
          ?.focus({preventScroll:true});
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
        if (x.queue.length === len) cue(selected === +v ? "aim" : "touch");
      }
      break;
    case "target":
      if (selected !== null) {
        const target = v === "gate" || v === "self" ? v : +v;
        if (enqueue(x, selected, target, insertion)) {
          insertCue(CARDS[card(x, selected).id].cost, target);
          if (v !== "gate" && v !== "self") confirmedFoe = +v;
        }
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
        cue("touch");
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
        inspectedPartition = liveChoice = "";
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
      cue("queue");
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
  if (confirmedFoe !== undefined)
    acknowledgeDaemon(app.querySelector('[data-foe="'+confirmedFoe+'"] .daemon-display'));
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
  if (!el && (event.target as Element).closest("summary")) cue("touch");
  if (el && !el.hasAttribute("disabled"))
    action(el.dataset.a!, el.dataset.v || "");
  else if ((event.target as Element).classList.contains("scrim")) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (archiveOpen || creditsOpen || revealing()) return;
  if (
    !modal &&
    g?.phase === "route" &&
    event.target instanceof HTMLElement &&
    event.target.matches(".mesh-node,.bus-stop") &&
    ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)
  ) {
    const port = event.target;
    const stops = port.matches(".bus-stop");
    const list = Array.from(app.querySelectorAll<HTMLElement>(stops?".bus-stop":".mesh-node"));
    const step = event.key==="ArrowRight" || event.key==="ArrowDown" ? 1 : -1;
    const next = list[list.indexOf(port)+step];
    event.preventDefault();
    if (next) action(stops?"inspectstop":"inspectnode",next.dataset.v!);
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
mountFoilLight();
render();
