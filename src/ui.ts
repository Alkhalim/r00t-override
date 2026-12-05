import { mountPatchBay } from "./patch-bay.ts";
import { bindQueueDrag } from "./queue-drag.ts";
import { decorateTerms, setRunnerTerms } from "./terms.ts";
import { cue, soundOn, toggleSound } from "./audio.ts";
import {
  playBattle,
  paceLabel,
  changePace,
  skipAnimation,
} from "./battle-fx.ts";
import { CARDS, RUNNERS, FOES, EXCLUSIVE, runtimeOf } from "./content.ts";
import type { RunnerId, CardDef } from "./content.ts";
import { NODES, EVENTS } from "./missions.ts";
import { GEAR, LOADOUTS, MILESTONES, SKINS, DIFFICULTIES } from "./gear.ts";
import {
  runnerLimits,
  PATCH_PRICE,
  createGame,
  prepareRig,
  equipRig,
  selectRoute,
  routeOptions,
  reinforced,
  node,
  card,
  alive,
  intent,
  intentText,
  validTargets,
  usedSlots,
  slotCapacity,
  overloadCost,
  enqueue,
  preview,
  takeClear,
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
  serviceKind,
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
let runner: RunnerId = g?.runner || "corpo",
  rank = 0,
  hangar = true,
  selected: number | null = null,
  rigPicks: string[] = [],
  modal = "",
  offer = "",
  modalArg = "",
  flash = "",
  unlockFlash = "",
  storageOK = true;
let focusReturn: HTMLElement | null = null;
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
const logo = () => "<span>R00T OVERRIDE</span>";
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
    route: "Route selector",
    edit: serviceKind(g.depth) === "patch" ? "Patch bench" : "Card exchange",
    clear: "Node clear",
    event: "Street contact",
    won: "Root access",
    lost: "Connection lost",
  };
  return labels[g.phase];
}
function header() {
  const live = g && !hangar;
  const cycle =
    live && g!.phase === "fight"
      ? `<span class="cycle">Cycle ${String(g!.cycle).padStart(2, "0")}</span>`
      : "";
  const actions = live
    ? btn("deck", "Program", "navbtn") +
      btn("rigview", "Rig", "navbtn") +
      btn("log", "Log", "navbtn")
    : btn("registry", "Unlocks", "navbtn");
  return `<header class="topbar"><div class="topinner">${btn("hangar", logo(), "brand", "", false, "Runner directory")}<span class="location">${titleContext()}</span>${cycle}<nav aria-label="Game tools">${actions}${btn("help", "Help", "navbtn")}<button type="button" class="navbtn audio-control" data-a="audio" aria-label="Sound effects" aria-pressed="${soundOn()}">${soundOn() ? "Sound on" : "Sound off"}</button></nav></div></header>`;
}
function intro() {
  const r = RUNNERS[runner],
    resume = !!g && g.phase !== "lost" && g.phase !== "won";
  const portraits = (Object.keys(RUNNERS) as RunnerId[])
    .map((id) => {
      const x = RUNNERS[id];
      return `<button data-a="runner" data-v="${id}" type="button" aria-pressed="${runner === id}" class="dossier ${runner === id ? "active" : ""}" style="--class:${color(id)}"><div class="window-title"><strong>${x.name}</strong>${runner === id ? '<i class="selection-dot" aria-label="Selected"></i>' : ""}</div><div class="portrait"><img class="sprite" alt="" src="./art/${x.portrait}.webp"></div><div class="dossier-caption">${x.role}</div></button>`;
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
 ${resume ? `<div class="resume"><div><b>Run in progress</b><span>${RUNNERS[g!.runner].name} · Node ${g!.depth + 1}/6 · ${DIFFICULTIES[g!.rank].name}</span></div>${btn("resume", "Resume run", "primary")}</div>` : ""}
 <div class="dossier-grid" aria-label="Select your runner">${portraits}</div>
 <section class="launch-panel" style="--class:${color(runner)}"><div class="launch-icon">${sprite("gear", LOADOUTS[runner].fixed[0] || "folder")}</div><div class="launch-desc">${runner === "corpo" ? "<small>Marseille, France</small>" : ""}<h3>${r.name} rig</h3><small class="base-stats">Strain limit <b>${r.limits.strain}</b> · Trace per ping <b>${r.limits.trace}</b></small><p>${escape(kitLabel(runner))}</p><small>${LOADOUTS[runner].fixed.map((id) => GEAR[id].desc).join(" ") || "A fresh selection of modules every run."}</small></div><div class="launch-actions"><span class="eyebrow">Security level</span><div class="ranks">${ranks}</div><div class="launch-buttons">${btn("starter", "View deck", "btn")}${btn("start", "Configure rig", "primary")}</div></div></section></div>`;
}
function resource(key: "buffer" | "mask" | "tags" | "cash", name: string) {
  return `<span class="rig-stat" data-res="${key}">${name} <b class="live-value">${g![key]}</b></span>`;
}
function meter(id: "strain" | "trace", name: string) {
  const x = g!;
  return `<div class="meter ${id}" data-res="${id}"><span class="window-title">${name}</span><div class="meter-body"><b><span class="live-value">${x[id]}</span><small>/${runnerLimits(x.runner)[id]}</small></b><progress style="--n:${runnerLimits(x.runner)[id]}" aria-label="${name}" max="${runnerLimits(x.runner)[id]}" value="${x[id]}"></progress></div></div>`;
}
function status(combat = false) {
  const x = g!;
  const pips = Array.from(
    { length: 3 },
    (_, i) => `<i class="${i < x.pings ? "lit" : ""}"></i>`,
  ).join("");
  const ping = `<div class="ping-count" data-res="pings">Pings <span class="pips" aria-label="${x.pings} of 3 pings">${pips}</span></div>`;
  const face = `<div class="status-runner"><img alt="" class="sprite" src="./art/${x.runner}.webp"><b>${RUNNERS[x.runner].name}</b></div>`;
  const meters = meter("strain", "Strain") + meter("trace", "Trace");
  if (combat)
    return `<section class="runner-pane" aria-label="Runner status">${face}<div class="instruments">${meters}</div><div class="ward-row">${ping}${resource("buffer", "Buffer")}${resource("mask", "Mask")}${x.tags ? resource("tags", "Tags") : ""}</div></section>`;
  return `<section class="statusline" aria-label="Runner status">${face}${meters}${ping}${resource("cash", "₠")}</section>`;
}
function pathbar() {
  const x = g!;
  return `<div class="pathbar"><div aria-label="Node ${x.depth + 1} of 6" class="track">${NODES.map((_, i) => `<span class="${i < x.depth ? "done" : i === x.depth ? "current" : ""}"></span>`).join("")}</div><span>Node ${x.depth + 1} / 6</span><span class="difficulty">${DIFFICULTIES[x.rank].name}</span></div>`;
}
function screenIntro(_eye: string, title: string, body: string) {
  return `<div class="screen-intro"><h1>${title}</h1><p>${body}</p></div>`;
}
function gearBox(id: string, action: string, chosen = false, suffix = "") {
  const h = GEAR[id];
  const tag = action ? "button" : "div";
  return `<${tag} class="gear-box ${chosen ? "chosen" : ""}" ${action ? `data-a="${action}" data-v="${id}" aria-pressed="${chosen}"` : ""}>${sprite("gear", id)}<div><strong>${h.name}</strong><small>${h.desc}</small>${suffix ? `<em>${suffix}</em>` : ""}</div></${tag}>`;
}
function loadout() {
  const x = g!,
    l = LOADOUTS[x.runner];
  return `${screenIntro("Preflight / " + RUNNERS[x.runner].name, "Assemble your rig", l.picks ? "Choose " + l.picks + " field module" + (l.picks > 1 ? "s" : "") + " for this run." : "Your Breach Rig comes fully fitted. You can buy field modules between nodes.")}<div class="loadout-layout"><aside class="loadout-portrait"><img class="sprite" src="./art/${x.runner}.webp" alt=""><h2>${RUNNERS[x.runner].name}</h2></aside><div>${l.fixed.length ? `<span class="eyebrow">Standard issue</span><div class="gear-grid fixed">${l.fixed.map((id) => gearBox(id, "")).join("")}</div>` : ""}${l.picks ? `<div class="section-title slim"><h3>Field modules</h3>${chip(rigPicks.length + " / " + l.picks + " selected")}</div><div class="gear-grid">${x.kitOffers.map((id) => gearBox(id, "pickgear", rigPicks.includes(id))).join("")}</div>` : ""}<div class="actions">${btn("equip", "Enter the Mesh", "primary", "", rigPicks.length !== l.picks)}</div></div></div>`;
}
function route() {
  const x = g!;
  return `${screenIntro("Routing / " + DIFFICULTIES[x.rank].name, x.depth === 5 ? "Approach the Black Pylon" : "Choose your next node", x.depth ? "Choose which Daemons to face." : "Open every lock or disable every Daemon to clear a node.")}<div class="route-grid">${routeOptions(
    x,
  )
    .map(
      (n, i) =>
        `<article class="route-card"><h2 class="window-title">${n.name}</h2><div class="route-art">${n.foes.map((f) => daemonArt(f)).join("")}</div><details class="briefing"><summary>${n.place}</summary><p>${n.brief}</p></details><div class="tags">${x.depth ? chip(serviceKind(x.depth) === "patch" ? "Patch bench" : "Card exchange", "lime") : ""}${chip(n.gate + (x.rank ? 1 : 0) + " locks")}${n.foes.map((f) => chip(FOES[f].name)).join("")}${n.hazard ? chip("Optional archive", "gold") : ""}${reinforced(x.depth, n) ? chip("Reinforced ICE", "gold") : ""}${n.bonus ? chip(n.bonus === "bounty" ? "Bounty · ₠ +3" : "Clinic · heal 2 Strain", "lime") : ""}</div>${btn("route", "Choose " + n.name, "primary", n.id)}</article>`,
    )
    .join("")}</div>`;
}
const cardInfo = (c: CardDef, up = false) => (up ? c.patch : c.text);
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
  } = {},
) {
  const upgraded = opt.up || false;
  const v = opt.uid ?? c.id;
  const text = cardInfo(c, upgraded);
  const cost = c.cost + " slot" + (c.cost > 1 ? "s" : "");
  const state = opt.queued
    ? "Position " + pad(opt.order!)
    : opt.selected
      ? "Selected"
      : c.time
        ? runtimeOf(c, upgraded) + " Runtime"
        : opt.act === "offer" && EXCLUSIVE[c.id]
          ? RUNNERS[EXCLUSIVE[c.id]].name
          : "";
  return `<button type="button" data-kind="${c.kind}" ${opt.uid !== undefined ? `data-hand-uid="${opt.uid}"` : ""} ${opt.order ? `data-order="${opt.order}"` : ""} class="pcard ${c.mark} ${opt.queued ? "queued" : ""} ${opt.selected ? "selected" : ""}" aria-disabled="${!!opt.disabled}" aria-pressed="${!!opt.selected || !!opt.queued}" data-a="${opt.act || "info"}" data-v="${v}" aria-label="${escape(c.name + (upgraded ? " patched" : "") + ", " + c.kind + ", " + cost + ". " + text + " " + state)}">
    <div class="window-title"><strong>${c.name}${upgraded ? "+" : ""}</strong>${opt.order ? `<b class="order-badge" title="Drag to reorder">${pad(opt.order)}</b>` : ""}</div>
    <div class="card-art">${sprite("cards", c.id)}</div>
    <div class="card-copy"><p>${text}</p></div>
    <div class="card-foot">${typeLabel(c)}<small>${cost}</small></div>${c.time ? `<small class="card-flag">${runtimeOf(c, upgraded)} Runtime</small>` : opt.act === "offer" && EXCLUSIVE[c.id] ? `<small class="card-flag">${state}</small>` : ""}
  </button>`;
}
function daemonArt(id: string) {
  return sprite("daemons", id, "daemon-art");
}
function enemy(f: Foe, p: Game) {
  const x = g!,
    m = intent(x, f),
    hp = p.foes.find((v) => v.uid === f.uid)?.hp ?? f.hp;
  const targeting =
    selected !== null &&
    validTargets(x, card(x, selected)).some((v) => v === f.uid);
  const stats = [
    f.plate && "Plating " + f.plate,
    f.buffer && "Buffer " + f.buffer,
    f.amp && "Amplify " + f.amp,
    f.rot && "Corruption " + f.rot,
    f.fault && "Fault " + f.fault,
  ].filter(Boolean);
  const change =
    x.queue.length && hp !== f.hp
      ? `<span class="projected">${hp < f.hp ? "−" : "+"}${Math.abs(hp - f.hp)}</span>`
      : "";
  const move = f.skip ? "Jammed" : intentText(m);
  return `<button class="foe ${targeting ? "targetable" : ""}" data-foe="${f.uid}" data-a="${targeting ? "target" : "enemyinfo"}" data-v="${f.uid}" aria-label="${targeting ? "Target" : "Inspect"} ${FOES[f.id].name}, ${f.hp} Integrity. ${move}.">
    <div class="daemon-stage">${daemonArt(f.id)}</div>
    <div class="enemy-metrics"><div class="enemy-card"><h3 class="window-title">${FOES[f.id].name}</h3>
      <div class="integrity"><strong><b class="live-hp">${f.hp}</b>/${f.max}</strong>${change}<small>Integrity</small></div>
      <div class="hpbar" style="--n:${f.max}" aria-hidden="true"><i style="width:${(100 * f.hp) / f.max}%"></i>${x.queue.length && hp < f.hp ? `<b style="left:${(100 * hp) / f.max}%;width:${(100 * (f.hp - hp)) / f.max}%"></b>` : ""}</div>
    </div><span class="intent ${m.kind}">${escape(move)}</span>${stats.length ? `<div class="foe-tags">${stats.map((v) => chip(String(v))).join("")}</div>` : ""}</div>
  </button>`;
}
function previewLine(p: Game) {
  const x = g!;
  if (p.phase === "lost")
    return `<b class="danger">Fatal outcome</b> · ${escape(p.ending)}`;
  const dif = (n: number) => (n > 0 ? "+" + n : "" + n);
  const out: string[] = [];
  if (p.phase === "clear" || p.phase === "won")
    out.push('<b class="good">Node clear</b>');
  else if (p.gate !== x.gate) out.push(x.gate + " → " + p.gate + " locks");
  const dmg = x.foes.reduce(
    (n, f) =>
      n + Math.max(0, f.hp - (p.foes.find((v) => v.uid === f.uid)?.hp ?? f.hp)),
    0,
  );
  if (dmg > 0) out.push("Integrity −" + dmg);
  const gone = alive(x).length - alive(p).length;
  if (gone > 0) out.push(gone + " offline");
  if (p.strain !== x.strain) out.push("Strain " + dif(p.strain - x.strain));
  if (p.pings !== x.pings)
    out.push('<b class="warn">Ping +' + (p.pings - x.pings) + "</b>");
  const traceDelta =
    p.trace - x.trace + (p.pings - x.pings) * runnerLimits(x.runner).trace;
  if (traceDelta) out.push("Trace " + dif(traceDelta));
  if (p.cash !== x.cash) out.push("₠ " + dif(p.cash - x.cash));
  return out.join(" <i>·</i> ") || "Vitals stable";
}
function resident(d: Game["drivers"][number]) {
  return `<button class="resident" data-kind="Driver" data-resident="${d.uid}" data-a="rigview">${sprite("cards", d.id)}<b>${CARDS[d.id].name}</b><span>${d.time} Runtime</span></button>`;
}
function fight() {
  const x = g!,
    n = node(x),
    active = selected !== null ? card(x, selected) : undefined,
    forecast = preview(x);
  const gt = !!active && validTargets(x, active).some((v) => v === "gate");
  const held = Math.max(0, ...alive(x).map(interlock));
  const gates = Array.from(
    { length: x.gateMax },
    (_, i) =>
      `<i class="${i < x.gate ? "on" : ""} ${i < held ? "held" : ""}">${sprite("gear", "lock")}</i>`,
  ).join("");
  const slots = x.queue
    .map((q, i) => {
      const c = card(x, q.uid),
        d = CARDS[c.id];
      const prev = x.queue[i - 1];
      const isOperator = d.kind === "Operator",
        valid = prev && CARDS[card(x, prev.uid).id].kind === "Command";
      const target =
        isOperator && valid && ["repeat", "imprint"].includes(d.id)
          ? prev.target
          : q.target;
      const dest =
        isOperator && !valid
          ? "Needs Command"
          : typeof target === "number"
            ? FOES[x.foes.find((f) => f.uid === target)!.id].name
            : target === "gate"
              ? "Gate"
              : isOperator
                ? "Chain"
                : "Rig";
      return `<div class="qslot filled ${isOperator && !valid ? "broken" : ""}" data-kind="${d.kind}" data-index="${i}" data-queue-uid="${c.uid}"><button type="button" class="qgrip" aria-label="Move ${d.name}, ${d.kind}, position ${i + 1}, ${dest}. Drag or use arrow keys." title="Drag to reorder · ↑ ↓"><b class="order-badge">${pad(i + 1)}</b><strong>${d.name}${c.up ? "+" : ""}</strong>${d.cost > 1 ? `<em>×${d.cost}</em>` : ""}<small>${dest}</small></button><div class="qcon">${btn("pop", "×", "tiny", i, false, "Remove " + d.name)}</div><i class="jack" aria-hidden="true"></i></div>`;
    })
    .join("");
  const capacity = slotCapacity(x),
    spare = Math.max(0, capacity - usedSlots(x));
  const empties = Array.from(
    { length: spare },
    (_, i) =>
      `<div class="qslot empty" aria-label="Empty slot"><b class="order-badge">${pad(x.queue.length + i + 1)}</b>—<i class="jack" aria-hidden="true"></i></div>`,
  ).join("");
  const receivers = Array.from({ length: x.queue.length + spare }, (_, i) => {
    const q = x.queue[i];
    return `<div class="in-row" ${q ? `data-input="${q.uid}" data-kind="${CARDS[card(x, q.uid).id].kind}"` : ""}><i class="jack"></i></div>`;
  }).join("");
  const dlist = x.drivers.map((d) => resident(d)).join("");
  const guard = alive(x).find((f) => interlock(f) > 0);
  const alert = guard
    ? `<small class="interlock">${held} held · lower ${FOES[guard.id].name} to ${Math.floor(guard.max / 2)} Integrity</small>`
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
    ? `<div class="picking" role="status"><b>${CARDS[active.id].name}</b> · Choose a target. ${btn("cancelTarget", "Cancel", "linkbtn")}</div>`
    : `<span class="forecast-label">${x.queue.length ? "Forecast" : "On pass"}</span><span>${previewLine(forecast)}</span>`;
  return `<section class="opponents" data-count="${alive(x).length}">${status(true)}
    <div class="foes">${alive(x)
      .map((f) => enemy(f, forecast))
      .join("")}</div>
    <button class="gate ${gt ? "targetable" : ""}" data-a="${gt ? "target" : "gateinfo"}" data-v="gate"><div class="window-title">Exit gate</div>
      <div class="locksegments" aria-hidden="true">${gates}</div>
      <strong class="gate-count"><b class="live-gate">${x.gate}</b> ${x.gate === 1 ? "lock" : "locks"}</strong>
      <small class="gate-rule">${gateHint}</small>${alert}
    </button>
  </section>
  <div class="rig-readout">${dlist}</div>
  <section class="console" aria-label="Patch queue">
    <div class="queue-label"><h2>Queue</h2><b aria-label="${usedSlots(x)} of ${capacity} slots used">${usedSlots(x)}/${capacity}</b></div>
    <div class="patch-rack"><div class="queuegrid">${slots}${empties}</div>
      <svg class="patch-cables" aria-hidden="true"></svg>
      <div class="receiver"><div class="inputs" aria-hidden="true">${receivers}</div>
      ${btn("execute", x.queue.length ? "Execute" : "Pass", "primary execute")}${btn("skipfx", "Skip", "primary skipfx")}</div>
    </div>
    <div class="queue-side"><div class="commit">${previewText}</div><div class="fx-caption" role="status"></div><div class="utilities">
      ${btn("over", (x.over ? "Armed" : "Overload") + " · " + overloadCost(x) + " Strain", "btn overload " + (x.over ? "armed" : ""), "", false, "Add a fourth slot. Pay only when using it.")}
      ${btn("pace", paceLabel(), "navbtn pace", "", false, "Change playback speed")}
    </div></div>
  </section>
  <div class="hand-title"><h2>Hand</h2><small>${notes.join(" · ") || (x.cycle === 1 && x.depth === 0 ? "Open all locks or disable every Daemon." : "")}</small>${btn("deck", "Draw " + x.draw.length + " · Discard " + x.discard.length, "textbtn")}</div>
 <div class="hand">${x.hand
   .map((uid) => {
     const c = card(x, uid),
       d = CARDS[c.id],
       queued = x.queue.some((q) => q.uid === uid);
     return artCard(d, {
       uid,
       up: c.up,
       queued,
       order: x.queue.findIndex((q) => q.uid === uid) + 1,
       selected: uid === selected,
       act: "hand",
       disabled: !queued && usedSlots(x) + d.cost > slotCapacity(x),
     });
   })
   .join("")}</div>`;
}

function clearScreen() {
  const x = g!;
  const archive = x.lastArchive && patchOffer(x).length > 0;
  return `<div class="result-banner">${sprite("gear", "gateopen")}<div><h1>${node(x).name} cleared</h1><p>${x.gate <= 0 ? "Exit gate open." : "All Daemons offline."}</p></div></div>
  <div class="result-stats"><div><span>Cycles</span><b>${x.cycle}</b></div><div><span>Contract pay</span><b>₠ ${x.lastPay}</b></div><div><span>Confirmed pings</span><b>${x.pings} / 3</b></div></div>
  ${archive ? `<section class="archive"><h2>Archive patch</h2>${patchChoices(x, "archivepatch")}</section>` : ""}
  <div class="actions">${btn("clear", archive ? "Skip archive patch" : "Continue", archive ? "btn" : "primary")}</div>`;
}
function eventScreen() {
  const x = g!,
    e = EVENTS.find((e) => e.id === x.eventId)!;
  return `<div class="contact-window"><h2 class="window-title">${e.place}</h2><div class="contact-body">${sprite("events", e.id)}<div>${screenIntro("", e.name, e.body)}<div class="event-options">${e.choices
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
      return `<${act ? "button" : "div"} class="listcard ${d.mark}" ${act ? `data-a="${act}" data-v="${c.uid}"` : ""}>${sprite("cards", c.id)}<div><strong>${d.name}${c.up ? " +" : ""}</strong><p>${cardInfo(d, c.up)}</p></div><small>${typeLabel(d)} · ${d.cost} SL</small></${act ? "button" : "div"}>`;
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
      return `<button class="patch-choice" data-a="${action}" data-v="${c.uid}"><div class="patch-name">${sprite("cards", d.id)}<strong>${d.name}</strong><small>${typeLabel(d)} · ${d.cost} SL</small></div><div class="comparison"><div><b>Before</b>${describe(d, false)}</div><div><b>After</b>${describe(d, true)}</div></div></button>`;
    })
    .join("")}</div>`;
}
function shopScreen() {
  const x = g!;
  return `<aside class="market"><div class="section-title slim"><span class="eyebrow">Hardware counter</span><b>₠ ${x.cash}</b></div>${x.shop
    .map((id) => {
      const h = GEAR[id],
        owned = x.gear.includes(id);
      return `<div class="shoprow">${sprite("gear", id)}<div><b>${h.name}</b><small>${h.desc}</small></div>${btn("buygear", owned ? "Fitted" : "₠ " + h.price, "price", id, owned || x.cash < h.price, "Buy " + h.name)}</div>`;
    })
    .join(
      "",
    )}${serviceKind(x.depth) === "patch" ? `<div class="shoprow">${sprite("gear", "floppy")}<div><b>Extra patch</b><small>One per bench.</small></div>${btn("paidpatch", x.paidPatch ? "Used" : "₠ " + PATCH_PRICE, "price", "", x.cash < PATCH_PRICE || x.paidPatch || !patchOffer(x).length)}</div>` : ""}</aside>`;
}
function edit() {
  const x = g!,
    patch = serviceKind(x.depth) === "patch";
  const draft = `<div class="draft">${x.offers.map((id) => artCard(CARDS[id], { act: "offer", selected: offer === id, up: !!EXCLUSIVE[id] && x.depth >= 3 })).join("")}</div>${offer ? `<div class="actions">${btn("install", "Add " + CARDS[offer].name, "primary")}${btn("replace", "Replace a card", "btn")}</div>` : ""}`;
  return `${screenIntro("", patch ? "Patch bench" : "Card exchange", patch ? "Use a patch kit on one card. Extra patches cost ₠ " + PATCH_PRICE + "." : "Choose one instruction to add or swap into your program.")}<div class="edit-layout"><section class="workbench">${patch ? (x.freePatches ? patchChoices(x, "choosepatch") : "<p>No free patch kits left.</p>") : draft}<div class="edit-bottom">${btn("skipedit", "Keep deck and enter node", "textbtn")}</div></section>${shopScreen()}</div>`;
}
function finish() {
  const x = g!,
    won = x.phase === "won";
  return `<div class="result-banner final ${won ? "victory" : "defeat"}">${sprite("events", won ? "ferry" : "alert")}<div><h1>${won ? "Root access granted" : x.pings >= 3 ? "Position triangulated" : "Neural link severed"}</h1><p>${escape(x.ending)}</p></div></div><div class="result-stats"><div><span>Runner</span><b>${RUNNERS[x.runner].name}</b></div><div><span>Nodes cleared</span><b>${won ? 6 : Math.max(0, x.path.length - 1)} / 6</b></div><div><span>Cycles</span><b>${x.turns}</b></div><div><span>Active play</span><b>${duration(x.activeMs)}</b></div><div><span>Earned</span><b>₠ ${x.earned}</b></div></div><p class="notice">${won && x.rank < 2 ? DIFFICULTIES[x.rank + 1].name + " is available for " + RUNNERS[x.runner].name + ". " : ""}Registry progress and skins are saved in this browser.</p><div class="actions">${btn("hangar", "Runner directory", "primary")}${btn("registry", "View unlocks", "btn")}${btn("deck", "Inspect final deck", "btn")}</div>`;
}
function glossary() {
  return `<div class="manual"><section><h3>One job, six nodes</h3><p>Open the gate by removing all its locks, or take every Daemon to zero Integrity. A Warden holds the last lock and a Black Pylon holds the last two while above half Integrity. Opening half the gate jams the first online Daemon once per node. Clear the Black Pylon node to win.</p></section><section><h3>One cycle</h3><p>Draw five. Click a card and, if needed, a highlighted target. Fill up to three slots. Queued cards resolve in numbered order, then surviving Daemons act in screen order. The forecast shows the exact result for this cycle. To reorder a queued card, drag its strip in the patch panel or its numbered badge in the hand. With a grip focused, use the arrow keys. Each cable connects one program to Execute. A two-slot card takes one position and spends two slots. Use × to remove a card.</p><p>Overload arms a fourth slot. You pay its Strain cost when executing a four-slot queue. Operators need a Command immediately before them. If a target is already offline, the hit is spent.</p></section><section><h3>Trace, pings and Strain</h3><p>Every ${runnerLimits(hangar || !g ? runner : g.runner).trace} partial Trace confirms a ping. The third ping loses the run. Strain reaches its limit at ${runnerLimits(hangar || !g ? runner : g.runner).strain}. Both carry between nodes. Unused Mask and Buffer expire each cycle. Starting at cycle 6, every unresolved cycle adds 2 Trace from a Mesh sweep.</p></section><section><h3>Drivers and counters</h3><p>Drivers work immediately. At cycle end, each loses 1 Runtime, including the installation cycle. Remaining Runtime carries to the next node. At zero the Driver is spent for the run. A Driver can also be drained by a Reaper or Discharge.</p><dl><dt>Buffer / Mask</dt><dd>Block direct damage / incoming reports. Neither absorbs Overload.</dd><dt>Plating / Fault</dt><dd>Plating spends a stack to reduce each direct hit by 1. The next direct hit spends all Fault for bonus damage.</dd><dt>Corruption / Amplify</dt><dd>After Daemons act, Corruption deals its stacks as Integrity damage and decays by 1. Amplify raises a Coil’s damage per hit.</dd><dt>Tagged</dt><dd>Add the accumulated Tags to the next report. An unblocked report spends them.</dd></dl></section><section><h3>Economy and progression</h3><p>Node pay is 4 e-cash plus 1 per Daemon disabled, up to 2 extra. Some route contracts offer bonus pay or a clinic visit. Some cards and hardware earn more. Card exchanges offer one signature and two shared cards. Patch benches offer one of three upgrades from your program, plus one paid patch. Hardware is available at both. Some street contacts remove cards. On reinforced routes, hostile hits and reports have +1 strength, already included in their displayed values. An archive cleared by cycle 3 offers a free patch. Run money resets. Cosmetics, new module choices, and class-specific difficulty ranks stay in your registry.</p></section><section><h3>Keyboard and saving</h3><p>1–6 select a hand card. Use Tab and Enter to target, rearrange, or execute. Escape cancels targeting or closes a panel. Progress saves after actions in this browser. You can leave a run and resume from the runner directory.</p></section></div>`;
}
function recentRuns() {
  if (!profile.finished.length) return "";
  return (
    '<h3 class="recent-title">Recent runs</h3><div class="milestones">' +
    profile.finished
      .slice(0, 6)
      .map(
        (r) =>
          `<div class="mile"><div><b>${RUNNERS[r.runner].name} · ${DIFFICULTIES[r.rank].name}</b><p>${r.won ? "Route certified" : r.nodes + " / 6 nodes cleared"} · ${r.turns} cycles · ${duration(r.activeMs)}</p></div><small>₠ ${r.earned} earned</small></div>`,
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
  if (modal === "rigview" && x) {
    title = "Installed hardware";
    body =
      x.gear.map((id) => gearBox(id, "")).join("") +
      (x.drivers.length
        ? "<h3>Online Drivers</h3>" +
          x.drivers
            .map(
              (d) =>
                "<p><b>" +
                CARDS[d.id].name +
                " · " +
                d.time +
                " Runtime</b><br>" +
                cardInfo(CARDS[d.id], d.up) +
                "</p>",
            )
            .join("")
        : "");
  }
  if (modal === "log" && x) {
    title = "Run log";
    body = `<h3>Program changes</h3><ul>${(x.history.length ? x.history : ["Starting program loaded."]).map((l) => "<li>" + escape(l) + "</li>").join("")}</ul><h3>Combat record</h3><ul>${x.log
      .slice(-35)
      .reverse()
      .map((l) => "<li>" + escape(l) + "</li>")
      .join("")}</ul>`;
  }
  if (modal === "enemyinfo" && x) {
    const f = x.foes.find((v) => v.uid === Number(modalArg))!;
    title = FOES[f.id].name;
    body = `<div class="inspect-art">${daemonArt(f.id)}</div><p>${FOES[f.id].about}</p><p><b>${f.hp}/${f.max} Integrity</b> · Next: ${intentText(intent(x, f))}.</p><p class="muted">Choose a targeted card from your hand to act on this Daemon.</p>`;
  }
  if (modal === "gateinfo") {
    title = "Exit gate";
    body =
      "<p>Play a lock-opening card on the gate, or disable every Daemon. A Warden protects one lock and a Black Pylon protects two until it reaches half Integrity. Opening half the gate jams the first acting Daemon once per node.</p>";
  }
  if (modal === "replace" && x) {
    title = "Replace with " + CARDS[offer].name;
    body = collectionRows(
      x.deck.filter((c) => !x.drivers.some((d) => d.uid === c.uid)),
      "doreplace",
    );
  }
  if (modal === "paidpatch" && x) {
    title = "Buy an extra patch · ₠ " + PATCH_PRICE;
    body = patchChoices(x, "dopaid");
  }
  if (modal === "benchPatch" && x) {
    title = "Machine a connector · ₠ 3";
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
  if (modal === "fatal") {
    title = "Execute a fatal queue?";
    body =
      '<p>This forecast ends the run. You can still change cards or turn off Overload.</p><div class="actions">' +
      btn("close", "Keep planning", "primary") +
      btn("commit", "Execute anyway", "btn") +
      "</div>";
  }
  document.body.classList.add("modalopen");
  app.inert = true;
  overlay.innerHTML = `<div class="scrim"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="dialog-top"><h2 id="modal-title">${title}</h2>${btn("close", "×", "closebtn", "", false, "Close panel")}</div><div class="dialog-body">${body}</div></section></div>`;
  decorateTerms(overlay);
}
function render() {
  document.documentElement.dataset.runner = hangar ? runner : g!.runner;
  document.documentElement.dataset.skin = profile.skin;
  app.dataset.screen = hangar ? "lobby" : g!.phase;
  let body = "";
  if (hangar || !g) body = intro();
  else {
    const screens: Record<string, () => string> = {
      loadout,
      route,
      fight,
      clear: clearScreen,
      event: eventScreen,
      edit,
      won: finish,
      lost: finish,
    };
    body =
      g.phase === "fight"
        ? `<div class="combat">${fight()}</div>`
        : `<div class="wrap mission">${status()}${(screens[g.phase] || route)()}</div>`;
  }
  app.innerHTML =
    header() +
    body +
    `<footer><span class="os-id"><i></i>Night Shift</span>${hangar ? '<span class="region">Venice Lagoon</span>' : pathbar()}${!hangar && g?.phase === "fight" ? resource("cash", "₠") : ""}<span class="saved">${storageOK ? "Local save" : "Saving unavailable"}</span></footer>` +
    (flash || unlockFlash
      ? `<div class="toast" role="status">${escape(flash || unlockFlash)}${btn("dismiss", "×", "tiny", "", false, "Dismiss")}</div>`
      : "");
  setRunnerTerms(runnerLimits(hangar || !g ? runner : g.runner));
  decorateTerms(app);
  mountPatchBay(app);
  renderModal();
}
function newRun() {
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
  window.scrollTo(0, 0);
}
function pickHand(uid: number) {
  const x = g!;
  if (x.phase !== "fight") return;
  if (x.queue.some((q) => q.uid === uid)) {
    x.queue = x.queue.filter((q) => q.uid !== uid);
    selected = null;
    return;
  }
  if (selected === uid) {
    selected = null;
    return;
  }
  const c = card(x, uid);
  if (!c || usedSlots(x) + CARDS[c.id].cost > slotCapacity(x)) return;
  const legal = validTargets(x, c);
  if (legal.length === 1) {
    enqueue(x, uid, legal[0]);
    selected = null;
  } else {
    selected = uid;
    speak("Choose a target for " + CARDS[c.id].name);
  }
}
async function playQueue() {
  if (playing || !g || g.phase !== "fight") return;
  playing = true;
  closeModal();
  app.classList.add("running");
  app.setAttribute("aria-busy", "true");
  try {
    const start = g;
    const result = await playBattle(app, start, resident);
    clockActive();
    result.activeMs = start.activeMs;
    g = result;
    selected = null;
    flash = "";
    persist();
    render();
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
          : "Node clear",
    );
    if (result.phase !== "fight") window.scrollTo(0, 0);
  } finally {
    playing = false;
    app.classList.remove("running");
    app.removeAttribute("aria-busy");
  }
}
function moveQueued(from: number, to: number) {
  if (playing || !g || !reorderQueue(g, from, to)) return;
  selected = null;
  cue("queue");
  persist();
  render();
  speak("Moved to position " + (to + 1));
  if (keyboardMode)
    app
      .querySelector<HTMLElement>('.qslot[data-index="' + to + '"] .qgrip')
      ?.focus({ preventScroll: true });
}
bindQueueDrag(app, moveQueued);
function action(a: string, v: string) {
  if (a === "skipfx") {
    skipAnimation();
    return;
  }
  if (playing) return;
  if (a === "audio") {
    toggleSound();
    render();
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
      "log",
      "enemyinfo",
      "gateinfo",
      "replace",
      "paidpatch",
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
    window.scrollTo(0, 0);
    return;
  }
  if (a === "resume") {
    if (!g) return;
    hangar = false;
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (!g) return;
  const x = g,
    phase = x.phase;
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
    case "route":
      selectRoute(x, v);
      offer = "";

      break;
    case "hand":
      {
        const len = x.queue.length;
        pickHand(+v);
        if (x.queue.length > len) cue("queue");
      }
      break;
    case "target":
      if (selected !== null) {
        if (enqueue(x, selected, v === "gate" ? "gate" : +v)) cue("queue");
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
      x.queue.splice(+v, 1);
      selected = null;
      break;
    case "execute":
      if (!x.queue.length) {
        showModal("pass");
        return;
      }
      if (preview(x).phase === "lost") {
        showModal("fatal");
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
    case "archivepatch":
      takeClear(x, +v);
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
      if (applyEvent(x, "benchPatch", +v)) tell(x.history.at(-1)!);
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
      break;
    case "doreplace":
      closeModal();
      applyEdit(x, "replace", +v, offer);
      break;
    case "choosepatch":
      applyEdit(x, "patch", +v);
      break;
    case "choosecut":
      applyEdit(x, "cut", +v);
      break;
    case "skipedit":
      applyEdit(x, "pass");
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
  persist();
  render();
  if (phase !== x.phase) {
    window.scrollTo(0, 0);
    return;
  }
  if (a === "hand" && selected !== null) {
    const t = app.querySelector<HTMLElement>('[data-a="target"]');
    if (keyboardMode) t?.focus();
    else if (t && t.getBoundingClientRect().bottom < 0)
      t.scrollIntoView({ block: "center" });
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
