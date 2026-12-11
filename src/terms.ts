import { EFFECTS, type Effect } from "./effect-art.ts";
import { GEAR } from "./gear.ts";
import { CARDS } from "./content.ts";
const definitions = {
  Watchdog:
    "A layer countermeasure. It checks actual locks opened and Integrity damage dealt across the entire cycle, including Corruption. Meeting either threshold cancels its pulse. Its check follows the Daemons and Corruption.",
  "Fork charge":
    "Loaded Cache banks one on a reroll. The next Bad Sector against a group spends it, even on Replay. Against one Daemon it stays banked. It carries across layers and survives Driver expiry.",
  "Low roll":
    "Rolling the minimum when a Command fires. It counts for the rest of the cycle, even if Loaded Cache rerolls it. Dice revealed in hand are already fixed.",
  Roll: "A single value is fixed for this cycle. A range marked On execution rolls when the Command fires and rolls again on Replay. Each face is equally likely.",
  Hit: "A direct attack against Daemon Integrity. Buffer and Plating can absorb damage.",
  Heal: "Remove Strain from your runner, down to zero.",
  Replay: "Run the preceding Command again on its original target.",
  Jam: "Skip one Daemon action. The first time you open half the gate, the first available Daemon is jammed for this cycle.",
  Archive:
    "Clear this layer by the end of cycle 3 to choose a free patch from up to three cards.",
  Reinforced:
    "This layer adds 1 to standard Daemon hits and reports. The intent shows the increased value.",
  Scan: "The Surveyor reports 1 Trace, or 3 if you use at least three slots. Mask absorbs the report.",
  Mend: "The Spooler restores Integrity to its most damaged ally. When alone it gains Buffer.",
  Drain:
    "A Reaper spends Runtime from your oldest Driver. Medusa spends your Mask and deals a hit for the remainder.",
  Siphon: "A Leech repairs itself for each point of Strain it deals.",
  Reflect:
    "Mirror hits for 1 per queued card (minimum 1), plus 2 if any card targets the gate.",
  Pierces: "A piercing hit ignores the target’s Buffer and Plating.",
  Replicate:
    "Adds a Fork if the layer has fewer than three online Daemons. The new Fork acts next cycle.",
  Mask: "Each point blocks 1 Trace from a Daemon report or a Watchdog pulse. Unused Mask expires after this cycle.",
  Buffer:
    "Each point absorbs 1 damage from a direct hit. Your unused Buffer expires after this cycle.",
  Feedback:
    "Incoming damage through the neural link. Each point beyond your Buffer adds 1 Strain.",
  Daemon:
    "A security program defending this layer. It takes one action per cycle while online. At zero Integrity it goes offline.",
  ICE: "The security around a Mesh layer. Its Daemons and gate stand between you and the next layer.",
  Subroutine:
    "A Daemon’s queued action. The board shows what each surviving Daemon will do after your queue resolves.",
  Driver:
    "Install this card to keep its effect active across cycles and layers. At zero Runtime it is spent for the run.",
  Runtime:
    "Cycles remaining on an installed Driver. Installation counts as its first cycle. Each cycle end spends 1 Runtime.",
  Command:
    "A card that acts once when its place in the queue resolves. An Operator immediately after it can use that Command.",
  Operator:
    "Requires a Command in the preceding queue position. Without one it spends its slots and does nothing.",
  Integrity:
    "A Daemon’s remaining health. Direct hits and Corruption reduce it. At zero the Daemon stops acting.",
  Lock: "One unit of the exit gate. Open all locks to advance immediately, even with Daemons online. Taking every Daemon offline also clears the layer.",
  Interlock:
    "A Warden holds one lock and a Black Pylon holds two until reduced to half Integrity. Mirror holds one while it has Buffer.",
  Overload:
    "Arms a fourth queue slot. You pay the displayed Strain only when executing a queue using all four slots.",
  Strain:
    "Physical stress on your runner. Reaching your limit ends the run. It carries between layers.",
  Trace:
    "Progress toward locating your runner. Filling the bar confirms a ping. Excess Trace carries over.",
  Ping: "One confirmed fix on your position. The third ping ends the run. Some encounters let you remove one.",
  Tag: "Adds 1 Trace to the next report per stack. Tags are consumed when a report gets through your Mask.",
  Corruption:
    "After Daemons act, the target loses Integrity equal to its stacks, then loses 1 stack.",
  Plating:
    "Spends 1 stack to reduce a direct hit by 1. Piercing hits ignore Plating and Buffer.",
  Fault:
    "The next direct hit spends all Fault on this Daemon for 1 bonus damage per stack.",
  Amplify:
    "Each stack permanently adds 1 damage to each of the Feedback Coil’s two hits.",
  Report:
    "A Daemon attempts to add the displayed Trace. Your Mask absorbs points before they reach the Trace meter.",
  Relock:
    "Restores the indicated number of gate locks, up to the gate’s starting total.",
  Slot: "Queue capacity. Each card costs one or two slots. You normally have three each cycle.",
  "e-cash":
    "Spend run currency on hardware or an extra card patch at service stops.",
};
type Term = keyof typeof definitions;
const aliases: Record<string, Term> = {};
for (const name of Object.keys(definitions) as Term[])
  aliases[name.toLowerCase()] = name;
Object.assign(aliases, {
  rolls: "Roll",
  jammed: "Jam",
  cancel: "Jam",
  cancels: "Jam",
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
  Replay: "replay",
  "Low roll": "replay",
  "Fork charge": "damage",
  Jam: "jam",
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
  definitions.Strain = `At ${limits.strain} Strain, your neural link fails and the run ends. Strain carries between layers.`;
  definitions.Trace = `Every ${limits.trace} Trace confirms a ping. Excess Trace carries over. The third ping ends the run.`;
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
        "svg,.term,nav,.brand,.qgrip strong,footer,.mast,.toast,.tiny,script,.rig-readout,.driver-summary",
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
      if (
        /^cancels?$/i.test(match[0]) &&
        !n.parentElement?.closest(".card-copy,.listcard,.comparison")
      )
        continue;
      fragment.append(value.slice(end, match.index));
      const mark = document.createElement("span");
      mark.className = "term";
      const term = aliases[match[0].toLowerCase()];
      mark.dataset.term = term;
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
    body.textContent = definitions[k];
    row.append(name, body);
    return row;
  });
  tip.replaceChildren(...rows);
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
            ? time + " Runtime"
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
document.addEventListener("scroll", hide, true);
