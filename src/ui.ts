import marks from "../art/marks/marks.svg?raw";
import { CARDS, RUNNERS, FOES, EXCLUSIVE, runtimeOf } from "./content.ts";
import type { RunnerId, CardDef } from "./content.ts";
import { NODES, EVENTS } from "./missions.ts";
import { GEAR, LOADOUTS, MILESTONES, SKINS, DIFFICULTIES } from "./gear.ts";
import {
  LIMITS,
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
  overloadCost,
  enqueue,
  preview,
  execute,
  takeClear,
  applyEvent,
  rareOffer,
  eventReason,
  applyEdit,
  buyHardware,
  buyPatch,
  removable,
  patchable,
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
document.body.insertAdjacentHTML("afterbegin", marks);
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
  editMode = "install",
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
const cardArt: Record<string, string> = {
  crack: "breach",
  ram: "ram",
  jab: "burst",
  brace: "brace",
  mask: "mask",
  repeat: "repeat",
  lever: "breach",
  audit: "audit",
  filing: "audit",
  splice: "hotwire",
  mark: "fault",
  burst: "burst",
  spore: "corrupt",
  culture: "corrupt",
  discharge: "hotwire",
  quietoffice: "audit",
  loopdeck: "repeat",
  rangefinder: "fault",
  residue: "corrupt",
  plate: "brace",
  limiter: "driver",
  wash: "mask",
  cutout: "hotwire",
  echo: "repeat",
  forkshot: "burst",
  caustic: "corrupt",
  bloodkey: "hotwire",
  proxy: "audit",
  afterimage: "repeat",
  pierce: "ram",
  graft: "corrupt",
  relaykey: "breach",
  blackout: "mask",
  hotwire: "hotwire",
  imprint: "repeat",
  respire: "driver",
  deadair: "mask",
  executioner: "ram",
  mandate: "cash",
  indemnity: "brace",
  overprint: "audit",
  counterfeit: "cash",
  slug: "ram",
  harness: "brace",
  biopsy: "corrupt",
  sutures: "driver",
  dividend: "cash",
  settlement: "audit",
  retainer: "driver",
  backbeat: "repeat",
  sideband: "burst",
  salvage: "cash",
  smoke: "mask",
  harvest: "corrupt",
  bloom: "corrupt",
};
let previousResult = "";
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
const glyph = (id: string, cls = "") =>
  `<svg class="glyph ${cls}" viewBox="0 0 96 64" aria-hidden="true"><use href="#${escape(id)}"></use></svg>`;
const logo = () =>
  '<img class="brand-mark" alt="" src="./art/insignia.svg"><span>R<span class="zero">00</span>T <b>OVERRIDE</b></span>';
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
const guideBtn = () => btn("help", "Field manual", "navbtn");
function header() {
  const live = g && !hangar;
  return `<header class="topbar"><div class="topinner">${btn("hangar", logo(), "brand", "", false, "Runner selection")}<span class="top-divider"></span><span class="subbrand">DrossFront <i>/</i> Neural Mesh</span><nav aria-label="Game tools">${live ? btn("deck", "Program <em>" + g!.deck.length + "</em>", "navbtn") : ""}${live ? btn("rigview", "Rig", "navbtn") : ""}${hangar ? btn("registry", "Unlocks", "navbtn") : ""}${guideBtn()}${live ? btn("log", "Log", "navbtn") : ""}</nav></div></header>`;
}
function intro() {
  const r = RUNNERS[runner],
    resume = !!g && g.phase !== "lost" && g.phase !== "won";
  const portraits = (Object.keys(RUNNERS) as RunnerId[])
    .map((id) => {
      const x = RUNNERS[id];
      return `<button data-a="runner" data-v="${id}" type="button" aria-pressed="${runner === id}" class="dossier ${runner === id ? "active" : ""}" style="--class:${color(id)}"><div class="portrait"><img src="./art/${x.portrait}.webp" alt=""><span class="class-dot"></span></div><div class="dossier-caption"><strong>${x.name}</strong><span>${x.role}</span></div></button>`;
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
  return `<div class="wrap lobby"><section class="mast"><div class="mast-text"><div class="kicker"><i></i> DrossFront / Venice Lagoon</div><h1>R<span>00</span>T<br>OVERRIDE<span class="blockcursor"></span></h1><p>A solo deckbuilder inside Meridian’s Neural Mesh.</p></div><span class="mast-coordinate">BLACK PYLON &nbsp; / &nbsp; 45°26′ N</span></section>
 <div class="briefline"><div><span class="eyebrow">Contract</span><strong>The return route</strong></div><p>Certify the ferry corridor before high water. Keep the pilots’ unregistered landing off Meridian’s chart.</p><span class="quiet mono">6 nodes</span></div>
 ${resume ? `<div class="resume"><div><b>Run in progress</b><span>${RUNNERS[g!.runner].name} · Node ${g!.depth + 1}/6 · ${DIFFICULTIES[g!.rank].name}</span></div>${btn("resume", "Resume run", "primary")}</div>` : ""}
 <div class="section-title"><div><span class="eyebrow">Runner dossiers</span><h2>Select your runner</h2></div>${btn("registry", "Registry · " + profile.goals.length + "/" + MILESTONES.length, "textbtn")}</div><div class="dossier-grid">${portraits}</div>
 <section class="launch-panel" style="--class:${color(runner)}"><div class="launch-desc"><span class="eyebrow">${r.name} / innate trait</span><h3>${r.trait}</h3><p>${r.passive}</p><small>Starting rig · ${escape(kitLabel(runner))}</small></div><div class="launch-actions"><span class="eyebrow">Security level</span><div class="ranks">${ranks}</div><div class="launch-buttons">${btn("starter", "View deck", "btn")}${btn("start", "Configure rig", "primary")}</div></div></section></div>`;
}
function status() {
  const x = g!;
  const pips = Array.from(
    { length: 3 },
    (_, i) => `<i class="${i < x.pings ? "lit" : ""}"></i>`,
  ).join("");
  return `<div class="statusline"><div class="status-runner"><img alt="" src="./art/${x.runner}.webp"><div><span class="eyebrow">Runner</span><b>${RUNNERS[x.runner].name}</b></div></div><div class="meter strain"><div><span>Strain</span><b>${x.strain}<small> / ${LIMITS.strain}</small></b></div><progress aria-label="Strain" max="${LIMITS.strain}" value="${x.strain}"></progress></div><div class="meter trace"><div><span>Trace</span><b>${x.trace}<small> / ${LIMITS.trace}</small></b></div><progress aria-label="Trace" max="${LIMITS.trace}" value="${x.trace}"></progress></div><div class="ping-count" title="The third confirmed ping ends the run"><span>Pings</span><div class="pips" aria-label="${x.pings} of 3 pings">${pips}</div></div><div class="money"><span>e-cash</span><b>₠ ${x.cash}</b></div></div>`;
}
function pathbar() {
  const x = g!;
  return `<div class="pathbar"><span class="mono">VENICE LAGOON</span><div aria-label="Node ${x.depth + 1} of 6" class="track">${NODES.map((_, i) => `<span class="${i < x.depth ? "done" : i === x.depth ? "current" : ""}"></span>`).join("")}</div><span>Node ${x.depth + 1} / 6</span><span class="difficulty">${DIFFICULTIES[x.rank].name}</span></div>`;
}
function screenIntro(eye: string, title: string, body: string) {
  return `<div class="screen-intro"><span class="eyebrow">${eye}</span><h1>${title}</h1><p>${body}</p></div>`;
}
function gearBox(id: string, action: string, chosen = false, suffix = "") {
  const h = GEAR[id];
  return `<button class="gear-box ${chosen ? "chosen" : ""}" data-a="${action}" data-v="${id}" ${action ? "" : "disabled"}><div class="gear-face">${glyph(h.slot === "fixed" ? "driver" : ({ ceramic: "guard", lens: "attack", lockpick: "breach", filter: "cloak", bandage: "corrupt", coilpack: "operator" } as Record<string, string>)[id] || "driver")}</div><div><strong>${h.name}</strong><small>${h.desc}</small>${suffix ? `<em>${suffix}</em>` : ""}</div></button>`;
}
function loadout() {
  const x = g!,
    l = LOADOUTS[x.runner];
  return `${screenIntro("Preflight / " + RUNNERS[x.runner].name, "Assemble your rig", l.picks ? "Choose " + l.picks + " field module" + (l.picks > 1 ? "s" : "") + " for this run. Your deck can still branch into any shared card family." : "Your Breach Rig comes fully fitted. You can buy field modules between nodes.")}<div class="loadout-layout"><aside class="loadout-portrait"><img src="./art/${x.runner}.webp" alt=""><h2>${RUNNERS[x.runner].name}</h2><p>${RUNNERS[x.runner].passive}</p></aside><div>${l.fixed.length ? `<span class="eyebrow">Standard issue</span><div class="gear-grid fixed">${l.fixed.map((id) => gearBox(id, "")).join("")}</div>` : ""}${l.picks ? `<div class="section-title slim"><h3>Field modules</h3>${chip(rigPicks.length + " / " + l.picks + " selected")}</div><div class="gear-grid">${x.kitOffers.map((id) => gearBox(id, "pickgear", rigPicks.includes(id))).join("")}</div>` : ""}<div class="actions">${btn("equip", "Enter the Mesh", "primary", "", rigPicks.length !== l.picks)}</div></div></div>`;
}
function route() {
  const x = g!;
  return `${screenIntro("Routing / " + DIFFICULTIES[x.rank].name, x.depth === 5 ? "Approach the Black Pylon" : "Choose your next node", x.depth ? "Inspect the Daemons before you commit. You’ll get a deck edit and a hardware shop before connecting." : "Open every lock or disable every Daemon to clear a node. Your program starts with a hand of five.")}<div class="route-grid">${routeOptions(
    x,
  )
    .map(
      (n, i) =>
        `<article class="route-card"><div class="route-top"><span class="eyebrow">${n.place}</span><span class="route-num">0${x.depth + 1}.${String.fromCharCode(65 + i)}</span></div><div class="route-art">${n.foes.map((f) => glyph(f)).join("")}</div><h2>${n.name}</h2><p>${n.brief}</p><div class="tags">${chip(n.gate + (x.rank ? 1 : 0) + " locks")}${n.foes.map((f) => chip(FOES[f].name)).join("")}${n.hazard ? chip("Optional archive", "gold") : ""}${reinforced(x.depth, n) ? chip("Reinforced ICE", "gold") : ""}${n.bonus ? chip(n.bonus === "bounty" ? "Bounty · ₠ +3" : "Clinic · heal 2 Strain", "lime") : ""}</div>${btn("route", "Choose " + n.name, "primary", n.id)}</article>`,
    )
    .join("")}</div>`;
}
const cardInfo = (c: CardDef, up = false) =>
  up ? `${c.text} <b class="patchline">Patched · ${c.patch}</b>` : c.text;
function artCard(
  c: CardDef,
  opt: {
    uid?: number;
    up?: boolean;
    queued?: boolean;
    selected?: boolean;
    act?: string;
    disabled?: boolean;
    index?: number;
    label?: string;
  } = {},
) {
  const upgraded = opt.up || false;
  const v = opt.uid ?? c.id;
  const text = cardInfo(c, upgraded);
  return `<button class="pcard ${c.mark} ${opt.queued ? "queued" : ""} ${opt.selected ? "selected" : ""}" ${opt.disabled ? "disabled" : ""} data-a="${opt.act || "info"}" data-v="${v}" title="${escape(c.name + " · " + c.cost + " slot" + (c.cost > 1 ? "s" : ""))}"><div class="card-micro"><span>${c.kind}</span><em aria-label="${c.cost} slots">${"▰".repeat(c.cost)}</em></div><div class="card-art"><img alt="" src="./art/cards/${cardArt[c.id] || "driver"}.webp"><span class="mark-corner">${glyph(c.mark)}</span></div><div class="card-copy"><h3>${c.name}${upgraded ? " <sup>+</sup>" : ""}</h3><p>${text}</p></div><div class="card-foot"><span>${opt.label || (c.time ? runtimeOf(c, upgraded) + " Runtime" : EXCLUSIVE[c.id] ? RUNNERS[EXCLUSIVE[c.id]].name + " issue" : c.tier === "rare" ? "Rare" : "Field code")}</span><span>${opt.queued ? "QUEUED" : opt.selected ? "TARGET…" : opt.index !== undefined ? "[" + opt.index + "]" : c.cost + " SL"}</span></div></button>`;
}
function enemy(f: Foe, p: Game) {
  const x = g!,
    m = intent(x, f);
  const next = p.foes.find((v) => v.uid === f.uid);
  const hp = next?.hp ?? f.hp;
  const targeting =
    selected !== null &&
    validTargets(x, card(x, selected)).some((v) => v === f.uid);
  return `<div class="foe ${targeting ? "targetable" : ""}"><button type="button" class="enemy-main" data-a="${targeting ? "target" : "enemyinfo"}" data-v="${f.uid}" title="${targeting ? "Target " : "Inspect "}${FOES[f.id].name}"><div class="foe-label"><span>${FOES[f.id].role}</span><strong>${x.queue.length && hp !== f.hp ? `<span class="projected" title="Forecast Integrity">${f.hp} → ${hp}</span>` : f.hp}<small>/${f.max} INT</small></strong></div><div class="foe-mid">${glyph(f.id)}<div><h3>${FOES[f.id].name}</h3><span class="intent ${m.kind}">${escape(intentText(m))}</span></div><p class="foe-explain">${FOES[f.id].about}</p></div><div class="hpbar" aria-hidden="true"><i style="width:${(100 * f.hp) / f.max}%"></i>${x.queue.length && hp < f.hp ? `<b style="left:${(100 * hp) / f.max}%;width:${(100 * (f.hp - hp)) / f.max}%"></b>` : ""}</div></button><div class="foe-tags">${f.plate ? chip("Plating " + f.plate) : ""}${f.buffer ? chip("Buffer " + f.buffer) : ""}${f.amp ? chip("Amp " + f.amp) : ""}${f.rot ? chip("Corruption " + f.rot, "lime") : ""}${f.fault ? chip("Fault " + f.fault) : ""}${["warden", "pylon"].includes(f.id) ? chip("Interlock " + (f.id === "pylon" ? 2 : 1), "gold") : ""}</div></div>`;
}
function previewLine(p: Game) {
  const x = g!;
  if (p.phase === "lost")
    return `<b class="danger">Fatal outcome</b> · ${escape(p.ending)}`;
  const dif = (n: number) => (n > 0 ? "+" + n : "" + n);
  const out: string[] = [];
  if (p.phase === "clear" || p.phase === "won")
    out.push('<b class="good">Node clear</b>');
  else out.push("Gate " + p.gate + "/" + x.gateMax);
  const gone = alive(x).length - alive(p).length;
  if (gone > 0) out.push(gone + " offline");
  if (p.strain !== x.strain) out.push("Strain " + dif(p.strain - x.strain));
  if (p.pings !== x.pings)
    out.push('<b class="warn">Ping +' + (p.pings - x.pings) + "</b>");
  if (p.trace !== x.trace) out.push("Trace " + dif(p.trace - x.trace));
  if (p.cash !== x.cash) out.push("₠ " + dif(p.cash - x.cash));
  return out.join(" <i>·</i> ");
}
function fight() {
  const x = g!,
    n = node(x),
    active = selected !== null ? card(x, selected) : undefined,
    forecast = preview(x);
  const gt = !!active && validTargets(x, active).some((v) => v === "gate");
  const gates =
    x.gateMax > 11
      ? ""
      : Array.from(
          { length: x.gateMax },
          (_, i) => `<i class="${i < x.gate ? "on" : ""}"></i>`,
        ).join("");
  const slots = x.queue
    .map((q, i) => {
      const c = card(x, q.uid),
        d = CARDS[c.id];
      const dest =
        typeof q.target === "number"
          ? FOES[x.foes.find((f) => f.uid === q.target)!.id].name
          : q.target === "gate"
            ? "Gate"
            : "Rig";
      return `<div class="qslot filled cost${d.cost}"><div><small>${d.cost} SL · ${dest}</small><b>${d.name}${c.up ? "+" : ""}</b></div><div class="qcon">${i > 0 ? btn("left", "‹", "tiny", i, false, "Move left") : ""}${btn("pop", "×", "tiny", i, false, "Remove " + d.name)}</div></div>`;
    })
    .join("");
  const empties = Array.from(
    { length: Math.max(0, (x.over ? 4 : 3) - usedSlots(x)) },
    (_, i) =>
      `<div class="qslot empty"><span>0${usedSlots(x) + i + 1}</span> Empty</div>`,
  ).join("");
  const dlist = x.drivers
    .map((d) => chip(CARDS[d.id].name + " · " + d.time + " RT", "gold"))
    .join("");
  return `<div class="combat-head"><div><span class="eyebrow">${n.place} / ICE layer</span><h1>${n.name}</h1></div><div class="cycle">Cycle <b>${String(x.cycle).padStart(2, "0")}</b></div></div>
 <section class="opponents"><button class="gate ${gt ? "targetable" : ""}" data-a="${gt ? "target" : "gateinfo"}" data-v="gate"><div class="eyebrow">Access gate</div><div class="gate-title">${glyph("breach")}<strong>${x.gate}<small>/${x.gateMax}</small></strong></div><div class="locksegments">${gates}</div><span>Locks remaining</span></button><div class="foes">${alive(
   x,
 )
   .map((f) => enemy(f, forecast))
   .join("")}</div></section>
 <div class="fight-notes">${reinforced(x.depth, n) ? chip("Reinforced · +1 hostile hit / report", "gold") : ""}${x.rank === 2 && !reinforced(x.depth, n) && !x.nodeFlags.includes("hardreport") ? chip("First report +1", "gold") : ""}${x.archive ? chip(x.cycle <= 3 ? "Archive seals after cycle 3" : "Archive sealed", "gold") : ""}${x.tags ? chip("Tagged " + x.tags, "gold") : ""}${x.mask ? chip("Mask " + x.mask) : ""}${x.buffer ? chip("Buffer " + x.buffer) : ""}${dlist}${x.cycle >= 5 ? chip("Cycle 6+ · sweep adds 2 Trace", "gold") : ""}</div>
 <section class="console"><div class="console-top"><div><span class="eyebrow">Execution queue</span><h2>${usedSlots(x)} <small>/ ${x.over ? 4 : 3} slots</small></h2></div><div class="queue-buttons">${btn("over", (x.over ? "Overload armed" : "Overload +1 slot") + '<span class="mobile-cost"> · ' + overloadCost(x) + " Strain</span>", "btn overload " + (x.over ? "armed" : ""), "", false, "Costs " + overloadCost(x) + " Strain only if you execute a fourth slot.")}<span class="overprice">Cost: ${overloadCost(x)} Strain</span></div></div>
 <div class="queuegrid ${x.over ? "four" : ""}">${slots}${empties}</div>
 <div class="commit"><div><span class="eyebrow">Cycle forecast</span><p>${!x.queue.length ? '<span class="pass-label">Pass · </span>' : ""}${previewLine(forecast)}</p></div>${btn("execute", x.queue.length ? "Execute queue" : "Pass cycle", "primary execute")}</div></section>
 ${previousResult ? `<button data-a="log" class="cycle-recap"><span>Last cycle</span> ${escape(previousResult)} <em>Log</em></button>` : ""}<div class="section-title hand-title"><div><span class="eyebrow">Program memory</span><h2>Your hand</h2></div>${btn("deck", "Draw " + x.draw.length + " · Discard " + x.discard.length, "textbtn")}</div>
 <div class="target-help ${active ? "picking" : ""}" role="status">${active ? `<b>${CARDS[active.id].name}</b> · Choose a highlighted target. ${btn("cancelTarget", "Cancel", "linkbtn")}` : x.cycle === 1 && x.depth === 0 ? "Select a card, then its target. Commands run left to right. Repeat needs a Command directly before it." : "Select cards to queue them. Click a Daemon to inspect its behavior."}</div>
 <div class="hand">${x.hand
   .map((uid, i) => {
     const c = card(x, uid),
       d = CARDS[c.id],
       queued = x.queue.some((q) => q.uid === uid);
     return artCard(d, {
       uid,
       up: c.up,
       queued,
       selected: uid === selected,
       index: i + 1,
       act: "hand",
       disabled: !queued && usedSlots(x) + d.cost > (x.over ? 4 : 3),
     });
   })
   .join("")}</div>`;
}

function clearScreen() {
  const x = g!;
  return `<div class="result-banner"><div>${glyph("breach")}<span class="eyebrow">Channel acquired</span><h1>${node(x).name} cleared</h1><p>${x.gate <= 0 ? "You opened the gate before the next sweep." : "Every Daemon went offline. The gate released."}</p></div></div><div class="result-stats"><div><span>Cycles</span><b>${x.cycle}</b></div><div><span>Contract pay</span><b>₠ ${x.lastPay}</b></div><div><span>Confirmed pings</span><b>${x.pings} / 3</b></div></div>${x.lastArchive ? '<p class="notice">Archive recovered. A random available card receives a free patch on exit.</p>' : ""}<div class="actions">${btn("clear", "Continue through the district", "primary")}</div>`;
}
function eventScreen() {
  const x = g!,
    e = EVENTS.find((e) => e.id === x.eventId)!;
  return `${screenIntro("Street contact / " + e.place, e.name, e.body)}<div class="event-options">${e.choices
    .map((c) => {
      const why = eventReason(x, c.op);
      return `<button class="event-choice ${c.op === "leave" ? "leave" : ""}" data-a="event" data-v="${c.op}" ${why ? "disabled" : ""}><span class="choice-symbol">${c.op === "leave" ? "↳" : c.op === "rarePing" ? "◇" : c.op === "clearPing" ? "⌁" : "+"}</span><div><strong>${c.title}</strong><p>${c.detail}</p>${c.op === "rarePing" ? `<p class="rare-offer"><b>${rareOffer(x).name}</b> · ${rareOffer(x).text}</p>` : ""}${why ? `<small>${why}</small>` : ""}</div></button>`;
    })
    .join("")}</div>`;
}
function collectionRows(list: Card[], act = "", showPatch = false) {
  if (!list.length) return '<p class="empty-note">No eligible cards.</p>';
  return `<div class="listcards">${list
    .map((c) => {
      const d = CARDS[c.id];
      return `<${act ? "button" : "div"} class="listcard ${d.mark}" ${act ? `data-a="${act}" data-v="${c.uid}"` : ""}>${glyph(d.mark)}<div><strong>${d.name}${c.up ? " +" : ""}</strong><p>${showPatch && !c.up ? d.patch : cardInfo(d, c.up)}</p></div><small>${d.cost} SL</small></${act ? "button" : "div"}>`;
    })
    .join("")}</div>`;
}
function shopScreen() {
  const x = g!;
  return `<aside class="market"><div class="section-title slim"><span class="eyebrow">Hardware counter</span><b>₠ ${x.cash}</b></div><p>Purchases leave your free deck edit available.</p>${x.shop
    .map((id) => {
      const h = GEAR[id],
        owned = x.gear.includes(id);
      return `<div class="shoprow"><div><b>${h.name}</b><small>${h.desc}</small></div>${btn("buygear", owned ? "Fitted" : "₠ " + h.price, "price", id, owned || x.cash < h.price, "Buy " + h.name)}</div>`;
    })
    .join(
      "",
    )}<div class="shoprow"><div><b>Extra patch</b><small>Upgrade one available card. Once per stop.</small></div>${btn("paidpatch", x.paidPatch ? "Used" : "₠ " + PATCH_PRICE, "price", "", x.cash < PATCH_PRICE || x.paidPatch || !patchable(x).length)}</div></aside>`;
}
function edit() {
  const x = g!,
    tabs = [
      ["install", "Install"],
      ["patch", "Patch · " + x.freePatches + " kits"],
      ["cut", "Cut"],
    ];
  let content = "";
  if (editMode === "install")
    content = `<p class="muted">Pick an instruction to install or swap into your deck. The first is a ${RUNNERS[x.runner].name} signature.${x.depth >= 3 ? " This late-node signature comes pre-patched." : ""}</p><div class="draft">${x.offers.map((id) => artCard(CARDS[id], { act: "offer", selected: offer === id, up: !!EXCLUSIVE[id] && x.depth >= 3 })).join("")}</div>${offer ? `<div class="actions">${btn("install", "Add " + CARDS[offer].name, "primary")}${btn("replace", "Replace a card", "btn")}</div>` : ""}`;
  if (editMode === "patch")
    content =
      '<p class="muted">Spend one of your two free patch kits to apply the printed upgrade.</p>' +
      collectionRows(patchable(x), "choosepatch", true);
  if (editMode === "cut")
    content =
      '<p class="muted">Remove one instruction to draw the rest more often. Keep at least five cards.</p>' +
      collectionRows(removable(x), "choosecut");
  return `${screenIntro("Service interval / before " + node(x).name, "Rewrite your program", "Make one free edit before you connect. Spend any earned e-cash on hardware or an additional patch first.")}<div class="edit-layout"><section class="workbench"><div class="tabs">${tabs.map(([k, v]) => btn("edittab", v, "tab " + (editMode === k ? "picked" : ""), k, k === "patch" && !x.freePatches)).join("")}</div>${content}<div class="edit-bottom">${btn("skipedit", "Keep deck and enter node", "textbtn")}</div></section>${shopScreen()}</div>`;
}
function finish() {
  const x = g!,
    won = x.phase === "won";
  return `<div class="result-banner final ${won ? "victory" : "defeat"}"><div><span class="eyebrow">Contract / The return route</span><h1>${won ? "Root access granted" : x.pings >= 3 ? "Position triangulated" : "Neural link severed"}</h1><p>${escape(x.ending)}</p></div></div><div class="result-stats"><div><span>Runner</span><b>${RUNNERS[x.runner].name}</b></div><div><span>Nodes cleared</span><b>${won ? 6 : Math.max(0, x.path.length - 1)} / 6</b></div><div><span>Cycles</span><b>${x.turns}</b></div><div><span>Active play</span><b>${duration(x.activeMs)}</b></div><div><span>Earned</span><b>₠ ${x.earned}</b></div></div><p class="notice">${won && x.rank < 2 ? DIFFICULTIES[x.rank + 1].name + " is available for " + RUNNERS[x.runner].name + ". " : ""}Registry progress and skins are saved in this browser.</p><div class="actions">${btn("hangar", "Return to dossiers", "primary")}${btn("registry", "View unlocks", "btn")}${btn("deck", "Inspect final deck", "btn")}</div>`;
}
function glossary() {
  return `<div class="manual"><section><h3>One job, six nodes</h3><p>Open the gate by removing all its locks, or take every Daemon to zero Integrity. A Warden holds the last lock and a Black Pylon holds the last two while online. Clear the Black Pylon node to win.</p></section><section><h3>One cycle</h3><p>Draw five. Click a card and, if needed, a highlighted target. Fill up to three slots. Commands resolve left to right, then surviving Daemons act in screen order. The forecast shows the exact result for this cycle. Use ‹ to move a queued card left or × to remove it.</p><p>Overload arms a fourth slot. You pay its Strain cost when executing a four-slot queue. Operators need a Command immediately before them. If a target is already offline, the hit is spent.</p></section><section><h3>Trace, pings and Strain</h3><p>Every ${LIMITS.trace} partial Trace confirms a ping. The third ping loses the run. Strain reaches its limit at ${LIMITS.strain}. Both carry between nodes. Unused Mask and Buffer expire each cycle. Starting at cycle 6, every unresolved cycle adds 2 Trace from a Mesh sweep.</p></section><section><h3>Drivers and counters</h3><p>Drivers work immediately; at cycle end, each loses 1 Runtime, including the installation cycle. Remaining Runtime carries to the next node. At zero the Driver is spent for the run. A Driver can also be drained by a Reaper or Discharge.</p><dl><dt>Buffer / Mask</dt><dd>Block direct damage / incoming reports. Neither absorbs Overload.</dd><dt>Plating / Fault</dt><dd>Plating spends a stack to reduce each direct hit by 1. The next direct hit spends all Fault for bonus damage.</dd><dt>Corruption / Amplify</dt><dd>After Daemons act, Corruption deals its stacks as Integrity damage and decays by 1. Amplify raises a Coil’s damage per hit.</dd><dt>Tagged</dt><dd>Add the accumulated Tags to the next report. An unblocked report spends them.</dd></dl></section><section><h3>Economy and progression</h3><p>Node pay is 4 e-cash plus 1 per Daemon disabled, up to 2 extra. Some route contracts offer bonus pay or a clinic visit. Some cards and hardware earn more. Each service stop offers hardware and a paid patch before your free edit. You have two free patch kits per run. Installing, replacing, and cutting cards use no kit. On reinforced routes, hostile hits and reports have +1 strength, already included in their displayed values. An archive cleared by cycle 3 patches an available card. Run money resets; cosmetics, new module choices, and class-specific difficulty ranks stay in your registry.</p></section><section><h3>Keyboard and saving</h3><p>1–6 select a hand card. Use Tab and Enter to target, rearrange, or execute. Escape cancels targeting or closes a panel. Progress saves after actions in this browser. You can leave a run and resume from the dossiers.</p></section></div>`;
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
      "<p>" +
      RUNNERS[x.runner].passive +
      "</p>" +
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
    body = `<div class="inspect-art">${glyph(f.id)}</div><p>${FOES[f.id].about}</p><p><b>${f.hp}/${f.max} Integrity</b> · Next: ${intentText(intent(x, f))}.</p><p class="muted">Choose a targeted card from your hand to act on this Daemon.</p>`;
  }
  if (modal === "gateinfo") {
    title = "Access gate";
    body =
      "<p>Play a lock-opening card on the gate, or disable every Daemon. When a Warden or Black Pylon is online its interlock protects the last one or two locks.</p>";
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
    body = collectionRows(patchable(x), "dopaid", true);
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
}
function render() {
  document.documentElement.style.setProperty(
    "--skin",
    SKINS[profile.skin]?.filter || "none",
  );
  const accents: Record<string, string> = {
    stock: "#c8ed83",
    phosphor: "#9ffab4",
    thermal: "#e4baf6",
    cobalt: "#90d8f8",
    brass: "#efc17d",
    silver: "#d0d5d6",
  };
  document.documentElement.style.setProperty(
    "--lime",
    accents[profile.skin] || accents.stock,
  );
  document.documentElement.style.setProperty(
    "--class",
    color(hangar ? runner : g!.runner),
  );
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
    body = `<div class="wrap mission">${status()}${pathbar()}${(screens[g.phase] || route)()}</div>`;
  }
  app.innerHTML =
    header() +
    body +
    `<footer><span>DrossFront <i>/</i> R00T Override</span><span>${storageOK ? "Browser-local save" : "Local saving unavailable"}</span></footer>` +
    (flash || unlockFlash
      ? `<div class="toast" role="status">${escape(flash || unlockFlash)}${btn("dismiss", "×", "tiny", "", false, "Dismiss")}</div>`
      : "");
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
  if (!c || usedSlots(x) + CARDS[c.id].cost > (x.over ? 4 : 3)) return;
  const legal = validTargets(x, c);
  if (legal.length === 1) {
    enqueue(x, uid, legal[0]);
    selected = null;
  } else {
    selected = uid;
    speak("Choose a target for " + CARDS[c.id].name);
  }
}
function committed() {
  const x = g!;
  const before = {
    strain: x.strain,
    pings: x.pings,
    trace: x.trace,
    gate: x.gate,
    kills: x.kills,
    hp: new Map(alive(x).map((f) => [f.uid, f.hp])),
  };
  closeModal();
  execute(x);
  const dmg = x.foes.reduce(
    (s, f) => s + Math.max(0, (before.hp.get(f.uid) ?? f.hp) - f.hp),
    0,
  );
  const bits = [
    x.gate < before.gate ? before.gate - x.gate + " locks opened" : "",
    dmg > 0 ? dmg + " Integrity damage" : "",
    x.kills > before.kills ? x.kills - before.kills + " offline" : "",
    x.strain > before.strain
      ? "+" + (x.strain - before.strain) + " Strain"
      : "",
    x.pings > before.pings ? "Confirmed ping" : "",
    x.trace > before.trace ? "+" + (x.trace - before.trace) + " Trace" : "",
  ].filter(Boolean);
  previousResult = bits.join(" · ") || "Cycle resolved.";
  selected = null;
  flash = "";
  if (x.phase === "fight")
    speak(
      "Cycle " + x.cycle + ". Strain " + x.strain + ". Trace " + x.trace + ".",
    );
}
async function playQueue() {
  if (playing || !g || g.phase !== "fight") return;
  playing = true;
  closeModal();
  const x = g;
  app.setAttribute("aria-busy", "true");
  app.classList.add("running");
  try {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const slots = Array.from(
        app.querySelectorAll<HTMLElement>(".qslot.filled"),
      );
      for (const slot of slots) {
        slot.classList.add("firing");
        await new Promise((r) => setTimeout(r, 140));
        slot.classList.remove("firing");
        slot.classList.add("ran");
      }
      if (preview(x).phase === "fight") {
        app.querySelector(".opponents")?.classList.add("responding");
        await new Promise((r) => setTimeout(r, 160));
      }
    }
    committed();
    persist();
    render();
    if (x.phase !== "fight") window.scrollTo(0, 0);
  } finally {
    playing = false;
    app.classList.remove("running");
    app.removeAttribute("aria-busy");
  }
}
function action(a: string, v: string) {
  if (playing) return;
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
      editMode = "install";
      offer = "";
      previousResult = "";
      break;
    case "hand":
      pickHand(+v);
      break;
    case "target":
      if (selected !== null) {
        enqueue(x, selected, v === "gate" ? "gate" : +v);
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
    case "left": {
      const i = +v;
      if (i > 0 && i < x.queue.length)
        [x.queue[i - 1], x.queue[i]] = [x.queue[i], x.queue[i - 1]];
      selected = null;
      break;
    }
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
      takeClear(x);
      break;
    case "event":
      if (v === "cutTrace" || v === "runtime") {
        showModal(v);
        return;
      }
      if (applyEvent(x, v)) tell(x.history.at(-1)!);
      break;
    case "eventcut":
    case "eventruntime":
      closeModal();
      if (applyEvent(x, a === "eventcut" ? "cutTrace" : "runtime", +v))
        tell(x.history.at(-1)!);
      break;
    case "edittab":
      editMode = v;
      offer = "";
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
