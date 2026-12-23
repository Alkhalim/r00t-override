import { EFFECTS, type Effect } from "./effect-art.ts";
import { GEAR } from "./gear.ts";
import { CARDS, driverUnits } from "./content.ts";
const definitions = {
  "Gate jam": "The first time you open at least half the locks, the first unjammed Daemon skips its action. The bonus stays active for the layer, even if locks return.",
  Reroll: "Roll again in the same range and use the new value. It can match the first roll.",
  Weakest: "The Daemon with the least Integrity. Ties go to the first in action order.",
  "On execution": "Roll when this Command resolves. Replay rolls again. The forecast shows the possible outcomes.",
  Watchdog: "Meet either target this cycle to stop the pulse. Only locks actually opened and Integrity lost count. Corruption counts before the check.",
  "Low roll": "Roll the minimum on execution. It counts for that card and the rest of the cycle, even after a reroll. Fixed rolls in hand don’t count.",
  Roll: "Every value is equally likely. A single value is fixed for this cycle. An execution roll is fresh each time, even on Replay.",
  Hit: "Deal direct damage to a Daemon. Plating reduces the hit first, then Buffer absorbs what it can.",
  Heal: "Remove Strain, down to zero.",
  Replay: "Repeat the Command immediately before this card on the same target. If the target is down, the hit is wasted.",
  Purge: "Clears 1 partial Trace to deal 3 Strain. At zero Trace it deals 2. Mask blocks 1 per point. Buffer cannot block it. Pings stay.",
  Jam: "The target skips its action this cycle. Jamming it twice has no extra effect.",
  Archive: "Clear this layer by the end of cycle 3 for a free patch. Choose one of up to three cards.",
  Reinforced: "Regular Daemons add 1 to hits and reports. Bosses keep their base values. Intents include the bonus.",
  Scan: "The Surveyor reports 1 Trace, or 3 if you use at least 3 slots. Mask blocks it.",
  Mend: "The Spooler repairs its most damaged ally. If alone, it gains Buffer.",
  Drain: "A Reaper removes Runtime from your oldest Driver. Medusa takes Mask first, then hits for the rest.",
  Siphon: "The Leech recovers 1 Integrity per Strain it deals.",
  Reflect: "Mirror hits for 1 per queued card (minimum 1), plus 2 if any card targets the gate.",
  Pierces: "Ignore both Plating and Buffer.",
  Replicate: "If fewer than three Daemons remain, spawn a Fork. It acts next cycle.",
  Mask: "Block 1 Trace from a report or Watchdog pulse, or 1 Strain from Purge, per point. Expires at cycle end. Cards and Mesh sweeps bypass Mask.",
  Buffer: "Absorb 1 damage per point from hits. Your Buffer expires at cycle end. Direct Strain costs bypass it.",
  Feedback: "Each point of damage that gets past your Buffer adds 1 Strain.",
  Daemon: "A security program. It acts once per cycle until its Integrity reaches zero.",
  ICE: "The Daemons and gate defending this layer of the Mesh.",
  Subroutine: "A Daemon’s planned action. Surviving Daemons act after your queue resolves.",
  Driver: "Starts working when installed and stays active across layers. At zero Runtime or Charges, it’s spent for this run.",
  Runtime: "Most Drivers lose 1 each cycle, starting on install. Runtime bonuses and drains also affect Charges.",
  Charge: "Each copy spends 1 at cycle end if it triggered. Surge Limiter pays only when it reduces Overload cost. Unused Charges carry across layers.",
  Command: "Resolves once in queue order. Put an Operator directly after it to link the two.",
  Operator: "Only works directly after a Command. An unlinked Operator still uses its slots.",
  Integrity: "A Daemon’s health. At zero, it stops acting and releases any locks it holds.",
  Lock: "Open every lock to clear the layer immediately. You can also clear it by defeating all Daemons.",
  Interlock: "Above half Integrity, a Warden holds 1 lock and a Root boss holds 2. A Mirror holds 1 while it has Buffer. Only the largest hold applies.",
  Overload: "Pay 2 Strain before a four-slot queue resolves. Surge Coil or an installed Surge Limiter reduces the cost to 1. Surge Coil takes priority.",
  Strain: "Physical stress that carries between layers. Reaching your limit ends the run.",
  Trace: "Filling the bar adds a ping. Excess Trace carries over. Three pings end the run.",
  Ping: "One fix on your position. Three pings end the run. Removing Trace leaves confirmed pings intact.",
  Tag: "Each stack adds 1 Trace to reports. The first report that gets past Mask clears all Tags.",
  Corruption: "After Daemons act, the target loses 1 Integrity per stack, then sheds 1 stack. This bypasses Buffer and Plating.",
  Plating: "Spend 1 stack per hit to reduce its damage by 1 before Buffer. Piercing hits bypass both.",
  Fault: "Each hit deals 1 extra damage per stack, then spends 1 stack, even if the hit is blocked.",
  Amplify: "Each stack adds 1 damage to both hits of the Feedback Coil.",
  Report: "Adds the displayed Trace, minus any blocked by Mask.",
  Relock: "Restore locks up to the gate’s starting total.",
  Slot: "Cards use 1 or 2 slots. You start each cycle with 3.",
  "e-cash": "Spend it on hardware, patches and services. Unspent e-cash expires at the end of the run.",
};
type Term = keyof typeof definitions;
const aliases: Record<string, Term> = {};
for (const name of Object.keys(definitions) as Term[])
  aliases[name.toLowerCase()] = name;
Object.assign(aliases, {
  charges: "Charge",
  rolls: "Roll",
  jammed: "Jam",
  jams: "Jam",
  "low rolls": "Low roll",
  rerolls: "Reroll",
  piercing: "Pierces",
  "lock holders": "Interlock",
  int: "Integrity",
  damage: "Hit",
  hits: "Hit",
  healing: "Heal",
  heals: "Heal",
  recovery: "Heal",
  replays: "Replay",
  masked: "Mask",
  daemons: "Daemon",
  drivers: "Driver",
  commands: "Command",
  operators: "Operator",
  locks: "Lock",
  pings: "Ping",
  tags: "Tag",
  tagged: "Tag",
  amplified: "Amplify",
  amp: "Amplify",
  reports: "Report",
  slots: "Slot",
  subroutines: "Subroutine",
  corrupted: "Corruption",
});
// The text and the animation read the pigments from the same palette as the illustrations.
const pigments: Partial<Record<Term, Effect>> = {
  Hit: "damage",
  Integrity: "damage",
  Feedback: "damage",
  Reflect: "damage",
  Pierces: "damage",
  Amplify: "damage",
  Lock: "locks",
  Interlock: "locks",
  Relock: "locks",
  Report: "trace",
  Trace: "trace",
  Ping: "trace",
  Tag: "trace",
  Scan: "trace",
  Buffer: "buffer",
  Plating: "buffer",
  Mask: "mask",
  Fault: "fault",
  Corruption: "corruption",
  Heal: "recovery",
  Mend: "recovery",
  Strain: "strain",
  "e-cash": "cash",
  Runtime: "runtime",
  Charge: "runtime",
  Replay: "replay",
  "Low roll": "replay",
  Jam: "jam",
  "Gate jam": "jam",
  Reroll: "replay",
};
const pattern = new RegExp(
  "\\b(?:" +
    Object.keys(aliases)
      .sort((a, b) => b.length - a.length)
      .join("|") +
    ")\\b",
  "gi",
);
const tip = document.createElement("aside");
tip.id = "rule-tip";
tip.setAttribute("role", "tooltip");
tip.hidden = true;
document.body.append(tip);
let anchor: HTMLElement | null = null;
let openedBy: "hover" | "focus" | "tap" = "hover";
let timer: ReturnType<typeof setTimeout>;
function hide() {
  clearTimeout(timer);
  if (anchor?.getAttribute("aria-describedby") === tip.id)
    anchor.removeAttribute("aria-describedby");
  anchor = null;
  tip.hidden = true;
}
export function setRunnerTerms(limits: { strain: number; trace: number }) {
  definitions.Strain = `At ${limits.strain} Strain, the run ends. Strain carries between layers.`;
  definitions.Trace = `Every ${limits.trace} Trace adds a ping. Excess Trace carries over. Three pings end the run.`;
}
export function decorateTerms(root: HTMLElement) {
  hide();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const n = walker.currentNode as Text;
    if (
      n.parentElement &&
      !n.parentElement.closest(
        "svg,.term,nav,.brand,.ending-gallery,.replay-reveal,.end-illustration,.end-copy p,.look-name,.window-title strong,.qgrip strong,footer,.mast,.toast,.tiny,script,.rig-readout,.driver-summary",
      ) &&
      n.textContent?.match(pattern)
    )
      nodes.push(n);
  }
  for (const n of nodes) {
    const value = n.data,
      fragment = document.createDocumentFragment();
    let end = 0;
    for (const match of value.matchAll(pattern)) {
      fragment.append(value.slice(end, match.index));
      const mark = document.createElement("span");
      mark.className = "term";
      const term = aliases[match[0].toLowerCase()];
      mark.dataset.term = term;
      // “After an Operator” checks only the adjacent card, even if it was unlinked.
      if ((term === "Operator" || term === "Driver") && /after an Operator or Driver/i.test(value))
        mark.dataset.afterSupport = "true";
      else if (term === "Operator" && /after an $/i.test(value.slice(0, match.index)))
        mark.dataset.afterOperator = "true";
      if (term === "Jam" && n.parentElement?.closest(".gate-rule"))
        mark.dataset.term = "Gate jam";
      let effect = pigments[term];
      if (
        term === "Strain" &&
        (/\bheal(?:s)?\s+(?:(?:\d+|that much)\s+)?$/i.test(
          value.slice(0, match.index),
        ) ||
          /^\s*[−-]\d/.test(value.slice(match.index! + match[0].length)))
      )
        effect = "recovery";
      if (effect) {
        mark.dataset.effect = effect;
        mark.style.setProperty("--pigment", EFFECTS[effect].color);
      }
      mark.textContent = match[0];
      if (!n.parentElement?.closest("button")) mark.tabIndex = 0;
      fragment.append(mark);
      end = match.index! + match[0].length;
    }
    fragment.append(value.slice(end));
    n.replaceWith(fragment);
  }
}
function show(el: HTMLElement, terms: Term[], by: typeof openedBy) {
  hide();
  const gear = GEAR[el.dataset.hardware ?? ""];
  const driver = CARDS[el.dataset.driver ?? ""];
  if (!terms.length && !gear && !driver) return;
  anchor = el;
  openedBy = by;
  const rows = terms.map((k) => {
    const row = document.createElement("div"),
      name = document.createElement("strong"),
      body = document.createElement("p");
    name.textContent = k;
    name.dataset.kind = k;
    if (pigments[k]) name.style.color = EFFECTS[pigments[k]!].color;
    body.textContent = el.dataset.afterSupport
      ? "Queue this card directly after an Operator or a newly installed Driver. A Driver already running does not count."
      : k === "Operator" && el.dataset.afterOperator
      ? "The bonus applies if the previous card was an Operator, even if it was unlinked."
      : definitions[k];
    row.append(name, body);
    return row;
  });
  tip.replaceChildren(...rows);
  const warning = el.closest("[data-risk]")?.getAttribute("aria-description");
  if (warning) {
    const note = document.createElement("small");
    note.textContent = warning;
    tip.append(note);
  }
  if (gear || driver) {
    const name = document.createElement("strong");
    const body = document.createElement("p");
    if (driver) {
      const up =
        el.querySelector(".program-art")?.getAttribute("data-patched") ===
        "true";
      const time = Number(el.dataset.time);
      name.textContent =
        driver.name +
        (up ? " +" : "") +
        " · " +
        (el.hasAttribute("data-install-plan")
          ? "Queued for install"
          : time
            ? time + " " + driverUnits(driver.id, time)
            : "Spent");
      body.textContent = up ? driver.patch : driver.text;
    } else {
      name.textContent = gear.name;
      body.textContent = gear.desc;
    }
    tip.append(name, body);
    if (el.dataset.planNote && !el.closest(".running")) {
      const plan = document.createElement("small");
      plan.className = "trigger-note";
      plan.textContent = el.dataset.planNote;
      tip.append(plan);
    }
    const detail = [
      el.dataset.last,
      el.dataset.spent === "true" ? "Inactive until next layer" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    if (detail) {
      const note = document.createElement("small");
      note.textContent = detail;
      tip.append(note);
    }
  }
  if (by === "tap") {
    const card = el.closest(".hand .pcard");
    if (card && card.getAttribute("aria-disabled") !== "true") {
      const hint = document.createElement("small");
      hint.textContent = card.classList.contains("queued")
        ? "Tap the artwork to unqueue this card."
        : card.classList.contains("selected")
          ? "Choose a highlighted target."
          : "Tap the artwork to play this card.";
      tip.append(hint);
    }
  }
  tip.hidden = false;
  el.setAttribute("aria-describedby", tip.id);
  tip.scrollTop = 0;
  const r = el.getBoundingClientRect(),
    w = tip.offsetWidth,
    h = tip.offsetHeight;
  tip.style.left =
    Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) +
    "px";
  tip.style.top =
    (r.bottom + h + 10 < innerHeight
      ? r.bottom + 7
      : Math.max(7, r.top - h - 7)) + "px";
}
const find = (e: Event) => (e.target as Element).closest<HTMLElement>(".term");
document.addEventListener("pointerover", (e) => {
  const slot = (e.target as Element).closest<HTMLElement>(
    "[data-hardware],[data-resident],[data-install-plan]",
  );
  if (slot && e.pointerType !== "touch") return show(slot, [], "hover");
  const el = find(e);
  if (el && e.pointerType !== "touch")
    show(el, [el.dataset.term as Term], "hover");
});
document.addEventListener("pointerout", (e) => {
  if (
    openedBy === "hover" &&
    (find(e) ||
      (e.target as Element).closest(
        "[data-hardware],[data-resident],[data-install-plan]",
      ))
  )
    timer = setTimeout(hide, 180);
});
tip.addEventListener("pointerenter", () => clearTimeout(timer));
tip.addEventListener("pointerleave", hide);
document.addEventListener("focusin", (e) => {
  const el = e.target as HTMLElement;
  if (!el.matches(":focus-visible")) return;
  const terms = el.dataset.term
    ? [el.dataset.term]
    : Array.from(
        el.querySelectorAll<HTMLElement>(".term"),
        (n) => n.dataset.term!,
      );
  if (terms.length || el.dataset.hardware || el.dataset.driver)
    show(el, [...new Set(terms)] as Term[], "focus");
  else hide();
});
document.addEventListener("focusout", () => {
  if (openedBy === "focus") hide();
});
// Handle taps directly so the explanation still opens if no click follows a drag.
let touchTerm: HTMLElement | null = null;
let handled: HTMLElement | null = null;
document.addEventListener(
  "pointerdown",
  (e) => {
    handled = null;
    touchTerm = null;
    const target = find(e);
    if (!target && !tip.contains(e.target as Node)) hide();
    if (!target || !["touch", "pen"].includes(e.pointerType)) return;
    if (
      target.closest("button") &&
      !target.closest(
        ".card-copy,.card-foot,.gate-rule,.comparison,.gear-box small,.foe-tags,.intent,.event-choice p",
      )
    )
      return;
    touchTerm = target;
  },
  true,
);
document.addEventListener(
  "pointercancel",
  () => {
    touchTerm = null;
  },
  true,
);
document.addEventListener(
  "pointerup",
  (e) => {
    const el = touchTerm;
    touchTerm = null;
    if (!el || !el.contains(document.elementFromPoint(e.clientX, e.clientY)))
      return;
    if (openedBy === "tap" && el === anchor) {
      hide();
      return;
    }
    handled = el;
    show(el, [el.dataset.term as Term], "tap");
  },
  true,
);
document.addEventListener(
  "click",
  (e) => {
    if (e.detail && handled && (e.target as Element).contains(handled)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    handled = null;
  },
  true,
);
document.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "Escape" && !tip.hidden) {
      hide();
      e.stopImmediatePropagation();
    }
  },
  true,
);
window.addEventListener("resize", hide);
document.addEventListener("scroll", e => { if (e.target !== tip) hide(); }, true);
