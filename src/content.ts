export type RunnerId = "corpo" | "underground" | "specops" | "biohacker";
export const SECTOR_SPLASH = 2;
export type CardKind = "Command" | "Operator" | "Driver";
export type Target = "hybrid" | "foe" | "self" | "gate" | "driver";
export type Mark =
  | "breach"
  | "attack"
  | "guard"
  | "cloak"
  | "operator"
  | "driver"
  | "corrupt";
export type CardDef = {
  id: string;
  name: string;
  kind: CardKind;
  cost: number;
  target: Target;
  mark: Mark;
  text: string;
  patch: string;
  group: string;
  tier: "base" | "field" | "rare";
  time?: number;
};
// Immediate queue neighbors only. A Driver can prime Sideband or Overprint without
// becoming a Command that Repeat or another Operator could replay.
export function chainsAfter(card: CardDef, prior?: CardDef) {
  if (!prior) return false;
  if (card.kind === "Operator") return prior.kind === "Command";
  return (card.id === "sideband" || card.id === "overprint") &&
    (prior.kind === "Operator" || prior.kind === "Driver");
}
export type Runner = {
  limits: { strain: number; trace: number };
  name: string;
  role: string;
  color: string;
  deck: string[];
  signature: string;
  portrait: string;
};
export const RUNNERS: Record<RunnerId, Runner> = {
  corpo: {
    limits: { strain: 17, trace: 8 },
    name: "Corpo",
    role: "Registry auditor",
    color: "#c8de83",
    signature: "Quiet Channel",
    portrait: "corpo",
    deck: [
      "settlement",
      "proxyrevolver",
      "brace",
      "repeat",
      "quietoffice",
      "audit",
      "pawnadvance",
      "audit",
      "proxyrevolver",
      "crack",
      "indemnity",
      "crack",
    ],
  },
  underground: {
    limits: { strain: 15, trace: 9 },
    name: "Underground",
    role: "Signal pirate · Replay and reroll",
    color: "#f5a45f",
    signature: "Loop Deck",
    portrait: "underground",
    deck: [
      "crack",
      "badsector",
      "sideband",
      "repeat",
      "loopdeck",
      "splice",
      "ghostbeat",
      "afterimage",
      "sideband",
      "badsector",
      "counterfeit",
      "crack",
    ],
  },
  specops: {
    limits: { strain: 21, trace: 6 },
    name: "Spec Ops",
    role: "Signal specialist",
    color: "#86dce5",
    signature: "Phase Lock",
    portrait: "specops",
    deck: [
      "crack",
      "mask",
      "repeat",
      "harness",
      "rangefinder",
      "mark",
      "keyscope",
      "salvage",
      "salvage",
      "mark",
      "smoke",
      "crack",
    ],
  },
  biohacker: {
    limits: { strain: 19, trace: 7 },
    name: "Biohacker",
    role: "Wetware specialist",
    color: "#c6a2ee",
    signature: "Residue",
    portrait: "biohacker",
    deck: [
      "crack",
      "bloodkey",
      "jab",
      "mask",
      "residue",
      "culture",
      "culture",
      "biopsy",
      "biopsy",
      "sutures",
      "genehook",
      "crack",
    ],
  },
};
const catalog: CardDef[] = [];
export const CARD_ROLLS: Partial<
  Record<
    string,
    {
      min: number;
      patchedMin: number;
      unit: string;
      effect: "damage" | "trace" | "locks" | "cash";
      timing: "hand" | "execute";
    }
  >
> = {
  sideband: {
    min: 1,
    patchedMin: 2,
    unit: "damage",
    effect: "damage",
    timing: "hand",
  },
  counterfeit: {
    min: 2,
    patchedMin: 2,
    unit: "₠",
    effect: "cash",
    timing: "execute",
  },
  badsector: {
    min: 1,
    patchedMin: 2,
    unit: "damage",
    effect: "damage",
    timing: "execute",
  },
  lever: {
    min: 2,
    patchedMin: 3,
    unit: "locks",
    effect: "locks",
    timing: "execute",
  },
  wash: {
    min: 2,
    patchedMin: 4,
    unit: "Trace",
    effect: "trace",
    timing: "hand",
  },
};
function define(
  id: string,
  name: string,
  kind: CardKind,
  cost: number,
  target: Target,
  mark: Mark,
  text: string,
  patch: string,
  group = "Neutral",
  tier: CardDef["tier"] = "field",
  time?: number,
) {
  catalog.push({
    id,
    name,
    kind,
    cost,
    target,
    mark,
    text,
    patch,
    group,
    tier,
    time,
  });
}
define(
  "crack",
  "Crack",
  "Command",
  1,
  "hybrid",
  "breach",
  "Open 1 lock or hit for 1.",
  "Open 2 locks or hit for 2.",
  "Neutral",
  "base",
);
define(
  "ram",
  "Ram",
  "Command",
  2,
  "foe",
  "attack",
  "Hit for 3.",
  "Hit for 5.",
  "Neutral",
  "base",
);
define(
  "jab",
  "Impulse",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2.",
  "Hit for 3.",
  "Neutral",
  "base",
);
define(
  "brace",
  "Brace",
  "Command",
  1,
  "self",
  "guard",
  "Gain 3 Buffer.",
  "Gain 5 Buffer.",
  "Neutral",
  "base",
);
define(
  "mask",
  "Mask",
  "Command",
  1,
  "self",
  "cloak",
  "Gain 2 Mask.",
  "Gain 4 Mask.",
  "Neutral",
  "base",
);
define(
  "repeat",
  "Repeat",
  "Operator",
  1,
  "self",
  "operator",
  "Replay the previous Command.",
  "Replay the previous Command. Gain 1 Buffer.",
  "Neutral",
);
define(
  "lever",
  "Unseal",
  "Command",
  2,
  "gate",
  "breach",
  "Open 2–4 locks.",
  "Open 3–5 locks.",
  "Underground",
);
define(
  "audit",
  "Audit Trail",
  "Command",
  1,
  "hybrid",
  "cloak",
  "Open 1 lock or hit for 1. Gain 1 Mask.",
  "Open 1 lock or hit for 1. Gain 2 Mask.",
  "Corpo",
);
define(
  "filing",
  "Audit Stack",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock, plus 1 if you have Mask.",
  "Open 2 locks, plus 1 if you have Mask.",
  "Corpo",
);
define(
  "mandate",
  "Expense Account",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. Once per layer, sell up to 2 Mask for 2 e-cash each.",
  "Open 2 locks. Once per layer, sell up to 2 Mask for 2 e-cash each.",
  "Corpo",
);
define(
  "indemnity",
  "Indemnity",
  "Command",
  1,
  "self",
  "cloak",
  "Gain 2 Mask and 1 Buffer. Gain 1 extra Buffer if you have a ping or killed a Daemon this cycle.",
  "Gain 3 Mask and 1 Buffer. Gain 1 extra Buffer if you have a ping or killed a Daemon this cycle.",
  "Corpo",
);
define(
  "splice",
  "Splice",
  "Operator",
  1,
  "self",
  "operator",
  "After a Command, gain 1 Mask and 2 Buffer.",
  "After a Command, gain 2 Mask and 3 Buffer.",
  "Underground",
);
define(
  "overprint",
  "Overprint",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock, or 2 after an Operator or Driver.",
  "Open 2 locks, or 3 after an Operator or Driver.",
  "Underground",
);
define(
  "counterfeit",
  "Counterfeit",
  "Command",
  1,
  "self",
  "cloak",
  "Gain 1 Mask. First use each layer earns 2–4 e-cash.",
  "Gain 3 Mask. First use each layer earns 2–4 e-cash.",
  "Underground",
);
define(
  "mark",
  "Fault Line",
  "Command",
  1,
  "foe",
  "attack",
  "Apply 2 Fault.",
  "Apply 3 Fault.",
  "Spec Ops",
);
define(
  "burst",
  "Twin Pulse",
  "Command",
  2,
  "foe",
  "attack",
  "Hit for 1, then for 2.",
  "Hit for 1, then for 3.",
  "Spec Ops",
);
define(
  "slug",
  "Dense Packet",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2, or 5 against Plating.",
  "Hit for 3, or 6 against Plating.",
  "Spec Ops",
);
define(
  "harness",
  "Pulse Guard",
  "Command",
  1,
  "self",
  "guard",
  "Gain 2 Buffer. Commands this cycle raise it to 4 for targeting a Daemon or 6 for opening a gate lock.",
  "Gain 3 Buffer. Commands this cycle raise it to 5 for targeting a Daemon or 7 for opening a gate lock.",
  "Spec Ops",
);
define(
  "spore",
  "Spore",
  "Command",
  1,
  "foe",
  "corrupt",
  "Apply 2 Corruption.",
  "Apply 2 Corruption, or 3 if the target has none.",
  "Biohacker",
);
define(
  "culture",
  "Culture",
  "Command",
  1,
  "foe",
  "corrupt",
  "Hit for 1. If the target was corrupted, heal 1 Strain.",
  "Hit for 2. If the target was corrupted, heal 1 Strain.",
  "Biohacker",
);
define(
  "biopsy",
  "Biopsy",
  "Command",
  1,
  "foe",
  "corrupt",
  "Apply 1 Corruption, or 3 at 8+ Strain.",
  "Apply 2 Corruption, or 4 at 8+ Strain.",
  "Biohacker",
);
define(
  "sutures",
  "Live Sutures",
  "Command",
  1,
  "self",
  "guard",
  "Gain 3 Buffer. Heal 1 Strain if any Daemon is corrupted.",
  "Gain 4 Buffer. Heal 1 Strain if any Daemon is corrupted.",
  "Biohacker",
);
define(
  "dividend",
  "Relay Dividend",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. Earn 2 e-cash on first use each layer and 2 more if this triggers the gate jam.",
  "Open 2 locks. Earn 3 e-cash on first use each layer and 2 more if this triggers the gate jam.",
  "Neutral",
);
define(
  "discharge",
  "Discharge",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 1. With a Driver, spend 1 Runtime from the oldest to hit for 4 instead.",
  "Hit for 2. With a Driver, spend 1 Runtime from the oldest to hit for 5 instead.",
  "Neutral",
);
define(
  "quietoffice",
  "Quiet Channel",
  "Driver",
  1,
  "self",
  "driver",
  "Gain 1 Mask each cycle, starting now.",
  "Gain 2 Mask each cycle, starting now.",
  "Corpo",
  "field",
  3,
);
define(
  "loopdeck",
  "Loop Deck",
  "Driver",
  1,
  "self",
  "driver",
  "Your first linked Operator each cycle opens 1 lock.",
  "Your first linked Operator each cycle opens 1 lock.",
  "Underground",
  "field",
  3,
);
define(
  "rangefinder",
  "Phase Lock",
  "Driver",
  1,
  "self",
  "driver",
  "The first hit per queued card deals +1 damage. Replays from one Operator share the bonus.",
  "The first hit per queued card deals +1 damage. Replays from one Operator share the bonus.",
  "Spec Ops",
  "field",
  2,
);
define(
  "residue",
  "Residue",
  "Driver",
  1,
  "self",
  "driver",
  "Your first hit each cycle applies 1 Corruption before damage.",
  "Your first hit each cycle applies 2 Corruption before damage.",
  "Biohacker",
  "field",
  3,
);
define(
  "plate",
  "Parity Wall",
  "Driver",
  1,
  "self",
  "driver",
  "Gain 2 Buffer each cycle, starting now.",
  "Gain 2 Buffer each cycle, starting now.",
  "Neutral",
  "field",
  3,
);
define(
  "limiter",
  "Surge Limiter",
  "Driver",
  1,
  "self",
  "driver",
  "Starting next cycle, spend 1 Charge to cut Overload from 2 Strain to 1.",
  "Starting next cycle, spend 1 Charge to cut Overload from 2 Strain to 1.",
  "Neutral",
  "field",
  2,
);
define(
  "wash",
  "Signal Wash",
  "Command",
  1,
  "self",
  "cloak",
  "Remove 2–4 Trace.",
  "Remove 4–6 Trace.",
  "Corpo",
);
define(
  "cutout",
  "Cutout",
  "Command",
  1,
  "foe",
  "cloak",
  "Reduce the target’s next report by 2. Hit for 1.",
  "Reduce the target’s next report by 3. Hit for 2.",
  "Corpo",
);
define(
  "echo",
  "Echo Key",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock, or 3 after an Operator.",
  "Open 2 locks, or 3 after an Operator.",
  "Underground",
);
define(
  "forkshot",
  "Fork Signal",
  "Command",
  2,
  "self",
  "attack",
  "Hit all Daemons for 2.",
  "Hit all Daemons for 3.",
  "Spec Ops",
);
define(
  "caustic",
  "Dissolve",
  "Command",
  2,
  "foe",
  "corrupt",
  "Apply 2 Corruption, then trigger one immediate tick.",
  "Apply 3 Corruption, then trigger one immediate tick.",
  "Biohacker",
);
define(
  "bloodkey",
  "Blood Key",
  "Command",
  1,
  "gate",
  "breach",
  "Take 1 Strain to open 3 locks.",
  "Take 1 Strain to open 4 locks.",
  "Biohacker",
);
define(
  "proxy",
  "Proxy Pass",
  "Command",
  2,
  "gate",
  "cloak",
  "Open 2 locks and gain 2 Mask.",
  "Open 3 locks and gain 2 Mask.",
  "Corpo",
);
define(
  "afterimage",
  "Afterimage",
  "Operator",
  1,
  "self",
  "operator",
  "After a Command, gain 2 Buffer and open 1 lock.",
  "After a Command, gain 2 Buffer and open 2 locks.",
  "Underground",
);
define(
  "pierce",
  "Phase Pierce",
  "Command",
  1,
  "foe",
  "attack",
  "Deal a piercing hit for 2.",
  "Deal a piercing hit for 3.",
  "Spec Ops",
);
define(
  "graft",
  "Live Graft",
  "Command",
  1,
  "self",
  "corrupt",
  "Heal 3 Strain. Add 1 Trace.",
  "Heal 4 Strain. Add 1 Trace.",
  "Biohacker",
);
define(
  "relaykey",
  "Master Key",
  "Command",
  2,
  "gate",
  "breach",
  "Open 4 locks. Add 1 Trace.",
  "Open 5 locks. Add 1 Trace.",
  "Neutral",
  "rare",
);
define(
  "blackout",
  "Blackout",
  "Command",
  2,
  "foe",
  "cloak",
  "Jam the target. Open 1 lock.",
  "Jam the target. Open 2 locks.",
  "Neutral",
  "rare",
);
define(
  "hotwire",
  "Bridge",
  "Command",
  1,
  "hybrid",
  "attack",
  "Open 2 locks or hit for 3. Add 1 Trace.",
  "Open 3 locks or hit for 4. Add 1 Trace.",
  "Neutral",
  "rare",
);
define(
  "imprint",
  "Double Exposure",
  "Operator",
  2,
  "self",
  "operator",
  "Replay the previous Command twice.",
  "Replay the previous Command twice. Gain 2 Mask.",
  "Underground",
  "rare",
);
define(
  "respire",
  "Reflow",
  "Driver",
  1,
  "self",
  "driver",
  "Heal 1 Strain at cycle end, even if you clear the layer.",
  "Heal 1 Strain at cycle end, even if you clear the layer.",
  "Biohacker",
  "rare",
  3,
);
define(
  "deadair",
  "Dead Air",
  "Driver",
  1,
  "self",
  "driver",
  "Remove 1 Trace per report fully blocked with Mask. Spend 1 Charge per cycle you remove Trace this way.",
  "Remove 1 Trace per report fully blocked with Mask. Spend 1 Charge per cycle you remove Trace this way.",
  "Corpo",
  "rare",
  1,
);
define(
  "executioner",
  "Terminate",
  "Command",
  2,
  "foe",
  "attack",
  "Hit for 5. If this kills the target, open 2 locks.",
  "Hit for 6. If this kills the target, open 2 locks.",
  "Spec Ops",
  "rare",
);
define(
  "settlement",
  "Settlement",
  "Command",
  1,
  "foe",
  "attack",
  "Spend up to 2 Mask. Hit for 1, plus 2 per Mask spent.",
  "Spend up to 2 Mask. Hit for 2, plus 2 per Mask spent.",
  "Corpo",
);
define(
  "retainer",
  "Retainer",
  "Command",
  1,
  "self",
  "cloak",
  "Gain 2 Mask. Once per layer, give your oldest Driver 1 Runtime.",
  "Gain 3 Mask. Once per layer, give your oldest Driver 1 Runtime.",
  "Corpo",
  "rare",
);
define(
  "loadedcache",
  "Loaded Cache",
  "Driver",
  1,
  "self",
  "driver",
  "Spend 1 Charge to reroll the first low roll each cycle. Hit a random Daemon for the new value.",
  "Spend 1 Charge to reroll the first low roll each cycle. Hit a random Daemon for the new value.",
  "Underground",
  "field",
  1,
);
define(
  "badsector",
  "Bad Sector",
  "Command",
  1,
  "foe",
  "attack",
  `Roll 1–3 damage. If you’ve had a low roll this cycle, gain 3 Buffer and hit all other Daemons for ${SECTOR_SPLASH}.`,
  `Roll 2–4 damage. If you’ve had a low roll this cycle, gain 3 Buffer and hit all other Daemons for ${SECTOR_SPLASH}.`,
  "Underground",
);
define(
  "backbeat",
  "Backbeat",
  "Driver",
  1,
  "self",
  "driver",
  "Your first linked Operator each cycle hits the weakest Daemon for 2.",
  "Your first linked Operator each cycle hits the weakest Daemon for 3.",
  "Underground",
  "field",
  3,
);
define(
  "sideband",
  "Sideband",
  "Command",
  1,
  "foe",
  "operator",
  "Hit for 1–3. After an Operator or Driver, +2 damage and +1 Mask.",
  "Hit for 2–4. After an Operator or Driver, +2 damage and +1 Mask.",
  "Underground",
);
define(
  "salvage",
  "Reclaim",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2. Your first kill with Reclaim each layer earns 3 e-cash.",
  "Hit for 3, or 4 against Fault. Your first kill with Reclaim each layer earns 3 e-cash.",
  "Spec Ops",
);
define(
  "smoke",
  "Ghost Field",
  "Command",
  2,
  "self",
  "cloak",
  "Hit all Daemons for 1. After the gate jam, hit lock holders for 2 instead. Gain 3 Mask.",
  "Hit all Daemons for 1. After the gate jam, hit lock holders for 2 instead. Gain 4 Mask.",
  "Spec Ops",
);
define(
  "harvest",
  "Harvest",
  "Command",
  1,
  "foe",
  "corrupt",
  "Remove up to 2 Corruption. Heal 1 Strain and open 1 lock per stack removed.",
  "Remove up to 3 Corruption. Heal 1 Strain and open 1 lock per stack removed.",
  "Biohacker",
);
define(
  "bloom",
  "Cross Culture",
  "Command",
  2,
  "self",
  "corrupt",
  "Apply 1 Corruption to all Daemons, or 2 each if any is already corrupted.",
  "Apply 2 Corruption to all Daemons, or 3 each if any is already corrupted.",
  "Biohacker",
);
define(
  "escrow",
  "Escrow Key",
  "Command",
  1,
  "gate",
  "breach",
  "Spend up to 2 Mask. Open 1 lock plus 1 per Mask spent.",
  "Spend up to 3 Mask. Open 1 lock plus 1 per Mask spent.",
  "Corpo",
  "rare",
);
define(
  "ghostbeat",
  "Ghost Beat",
  "Operator",
  1,
  "self",
  "operator",
  "If the previous Command targeted a Daemon, hit all Daemons for 2. Otherwise, open 2 locks.",
  "If the previous Command targeted a Daemon, hit all Daemons for 2. Otherwise, open 3 locks.",
  "Underground",
);
define(
  "spotweld",
  "Bit Stitch",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2. If the target survives at half Integrity or lower, apply 2 Fault.",
  "Hit for 3. If the target survives at half Integrity or lower, apply 3 Fault.",
  "Spec Ops",
);
define(
  "mitosis",
  "Mitosis",
  "Command",
  1,
  "foe",
  "corrupt",
  "Copy up to 2 Corruption from the target to all other Daemons. Then apply 1 more to the target.",
  "Copy up to 3 Corruption from the target to all other Daemons. Then apply 1 more to the target.",
  "Biohacker",
);
define(
  "shutter",
  "Occlude",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. Gain 1 Buffer, or 3 after the gate jam.",
  "Open 2 locks. Gain 1 Buffer, or 3 after the gate jam.",
);
define(
  "pullfuse",
  "Interrupt",
  "Command",
  1,
  "gate",
  "driver",
  "Open 1 lock. With a Driver, spend 1 Runtime from the oldest to open 3 locks instead.",
  "Open 1 lock. With a Driver, spend 1 Runtime from the oldest to open 4 locks instead.",
);
define(
  "groundwire",
  "Ground Loop",
  "Command",
  1,
  "self",
  "guard",
  "Spend up to 2 Buffer. Gain 1 Mask plus 2 per Buffer spent.",
  "Spend up to 3 Buffer. Gain 1 Mask plus 2 per Buffer spent.",
);
define(
  "splitwave",
  "Split Wave",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2. Apply 2 Fault to the weakest other Daemon.",
  "Hit for 3. Apply 2 Fault to the weakest other Daemon.",
);
define(
  "proxyrevolver",
  "Proxy Revolver",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2. Every third shot pierces for 5 instead. Fault skips straight to shot 3.",
  "Hit for 3. Every third shot pierces for 5 instead. Fault skips straight to shot 3.",
  "Corpo",
);
define(
  "pawnadvance",
  "Pawn Advance",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. Gain 1 Mask if queued first.",
  "Open 2 locks. Gain 1 Mask if queued first.",
  "Corpo",
);
define(
  "knightfork",
  "Knight Fork",
  "Operator",
  1,
  "self",
  "operator",
  "If the previous Command targeted a Daemon, apply 2 Fault to all Daemons. Otherwise, open 1 lock.",
  "If the previous Command targeted a Daemon, apply 3 Fault to all Daemons. Otherwise, open 2 locks.",
  "Corpo",
);
define(
  "castlerook",
  "Castle Rook",
  "Driver",
  1,
  "self",
  "driver",
  "Gain 2 Buffer the first time you open a lock each cycle.",
  "Gain 3 Buffer the first time you open a lock each cycle.",
  "Corpo",
  "field",
  3,
);
define(
  "chessblade",
  "Chess Blade",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2. If the target had Fault, follow up with a hit for 2 on all Daemons.",
  "Hit for 3. If the target had Fault, follow up with a hit for 2 on all Daemons.",
  "Corpo",
);
define(
  "scratchpad",
  "Scratchpad",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2, or 4 after a low roll this cycle.",
  "Hit for 3, or 5 after a low roll this cycle.",
  "Underground",
  "field",
);
define(
  "crossfade",
  "Crossfade",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. After an Operator, gain 2 Mask.",
  "Open 2 locks. After an Operator, gain 2 Mask.",
  "Underground",
  "field",
);
define(
  "jackpot",
  "Jackpot",
  "Command",
  1,
  "gate",
  "breach",
  "Open 2 locks, or 4 after a low roll this cycle.",
  "Open 3 locks, or 5 after a low roll this cycle.",
  "Underground",
  "rare",
);
define(
  "dubplate",
  "Dubplate",
  "Command",
  1,
  "self",
  "attack",
  "Hit all Daemons for 2. After an Operator, gain 3 Buffer.",
  "Hit all Daemons for 3. After an Operator, gain 3 Buffer.",
  "Underground",
  "rare",
);
define(
  "breachpin",
  "Breach Pin",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 1. If a gate Command opened a lock this cycle, apply 2 Fault.",
  "Hit for 2. If a gate Command opened a lock this cycle, apply 2 Fault.",
  "Spec Ops",
  "field",
);
define(
  "keyscope",
  "Key Scope",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock, plus 2 if any Daemon has Fault.",
  "Open 2 locks, plus 2 if any Daemon has Fault.",
  "Spec Ops",
  "field",
);
define(
  "baffle",
  "Baffle",
  "Command",
  1,
  "self",
  "guard",
  "Gain 2 Buffer. If you already had Buffer, also gain 2 Mask.",
  "Gain 3 Buffer. If you already had Buffer, also gain 2 Mask.",
  "Spec Ops",
  "field",
);
define(
  "relaytap",
  "Relay Tap",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. If the gate jam has triggered, gain 2 Mask.",
  "Open 2 locks. If the gate jam has triggered, gain 2 Mask.",
  "Spec Ops",
  "field",
);
define(
  "nullvector",
  "Null Vector",
  "Command",
  1,
  "foe",
  "attack",
  "Deal a piercing hit for 3. If the target survives, apply 2 Fault.",
  "Deal a piercing hit for 4. If the target survives, apply 2 Fault.",
  "Spec Ops",
  "rare",
);
define(
  "deadbolt",
  "Deadbolt",
  "Command",
  1,
  "gate",
  "breach",
  "Open 2 locks. Gain 3 Buffer and 1 Mask.",
  "Open 3 locks. Gain 3 Buffer and 1 Mask.",
  "Spec Ops",
  "rare",
);
define(
  "membrane",
  "Membrane",
  "Command",
  1,
  "self",
  "guard",
  "Gain 2 Buffer. Gain 1 Mask, or 2 at 8+ Strain.",
  "Gain 3 Buffer. Gain 1 Mask, or 2 at 8+ Strain.",
  "Biohacker",
  "field",
);
define(
  "vector",
  "Vector",
  "Command",
  1,
  "foe",
  "corrupt",
  "Apply 1 Corruption. Gain 2 Buffer if the target was already corrupted.",
  "Apply 2 Corruption. Gain 2 Buffer if the target was already corrupted.",
  "Biohacker",
  "field",
);
define(
  "genehook",
  "Gene Hook",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock, plus 1 if any Daemon is corrupted.",
  "Open 2 locks, plus 1 if any Daemon is corrupted.",
  "Biohacker",
  "field",
);
define(
  "pulsekey",
  "Pulse Key",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. At 8+ Strain, heal 2 Strain.",
  "Open 2 locks. At 8+ Strain, heal 2 Strain.",
  "Biohacker",
  "field",
);
define(
  "symbiont",
  "Symbiont",
  "Command",
  1,
  "foe",
  "corrupt",
  "Apply 2 Corruption. Heal 2 Strain.",
  "Apply 3 Corruption. Heal 2 Strain.",
  "Biohacker",
  "rare",
);
define(
  "helix",
  "Helix",
  "Command",
  1,
  "gate",
  "breach",
  "Open 2 locks, plus 1 per corrupted Daemon.",
  "Open 3 locks, plus 1 per corrupted Daemon.",
  "Biohacker",
  "rare",
);
export const CARDS: Record<string, CardDef> = Object.fromEntries(
  catalog.map((c) => [c.id, c]),
);
// A library purchase can seed one complementary, unowned field card at the next library.
export const DRAFT_PARTNERS: Partial<Record<string, string[]>> = {
  proxyrevolver: ["knightfork"],
  pawnadvance: ["castlerook"],
  knightfork: ["chessblade", "proxyrevolver"],
  chessblade: ["knightfork"],
  castlerook: ["shutter"],
  backbeat: ["ghostbeat"],
  ghostbeat: ["backbeat"],
  sideband: ["ghostbeat", "loopdeck", "loadedcache"],
  badsector: ["loadedcache", "lever"],
  loadedcache: ["badsector", "lever"],
  lever: ["loadedcache", "badsector"],
  counterfeit: ["loadedcache", "badsector"],
  afterimage: ["overprint", "echo"],
  overprint: ["afterimage", "echo"],
  spotweld: ["splitwave", "pierce"],
  salvage: ["splitwave", "spotweld"],
  smoke: ["forkshot", "spotweld"],
  rangefinder: ["forkshot"],
  harvest: ["mitosis", "caustic"],
  mitosis: ["caustic", "bloom"],
  bloom: ["mitosis", "caustic"],
  bloodkey: ["graft"],
  sutures: ["graft", "caustic"],
  splitwave: ["chessblade", "spotweld", "pierce"],
  caustic: ["mitosis", "spore"],
  echo: ["afterimage", "repeat"],
  groundwire: ["proxy"],
  pullfuse: ["plate", "castlerook"],
};
// Group is an affinity for themed offers. Only entries here require a specific runner.
export const EXCLUSIVE: Record<string, RunnerId> = {
  scratchpad: "underground",
  crossfade: "underground",
  jackpot: "underground",
  dubplate: "underground",
  breachpin: "specops",
  keyscope: "specops",
  baffle: "specops",
  relaytap: "specops",
  nullvector: "specops",
  deadbolt: "specops",
  membrane: "biohacker",
  vector: "biohacker",
  genehook: "biohacker",
  pulsekey: "biohacker",
  symbiont: "biohacker",
  helix: "biohacker",
  proxyrevolver: "corpo",
  pawnadvance: "corpo",
  knightfork: "corpo",
  castlerook: "corpo",
  chessblade: "corpo",
  escrow: "corpo",
  ghostbeat: "underground",
  spotweld: "specops",
  mitosis: "biohacker",
  settlement: "corpo",
  retainer: "corpo",
  backbeat: "underground",
  badsector: "underground",
  loadedcache: "underground",
  sideband: "underground",
  salvage: "specops",
  smoke: "specops",
  harvest: "biohacker",
  bloom: "biohacker",
  quietoffice: "corpo",
  audit: "corpo",
  filing: "corpo",
  cutout: "corpo",
  mandate: "corpo",
  indemnity: "corpo",
  deadair: "corpo",
  loopdeck: "underground",
  lever: "underground",
  afterimage: "underground",
  overprint: "underground",
  counterfeit: "underground",
  imprint: "underground",
  rangefinder: "specops",
  mark: "specops",
  burst: "specops",
  slug: "specops",
  harness: "specops",
  executioner: "specops",
  residue: "biohacker",
  culture: "biohacker",
  bloodkey: "biohacker",
  biopsy: "biohacker",
  sutures: "biohacker",
  respire: "biohacker",
};
export function cardInfo(c: CardDef, up = false, inHand = false) {
  const copy = up ? c.patch : c.text;
  const roll = CARD_ROLLS[c.id];
  if (!roll || inHand) return copy;
  return copy + (roll.timing === "hand" ? " Rolled on draw." : " Rolled on execution.");
}

export function usesCharges(id: string) {
  return id === "loadedcache" || id === "deadair" || id === "limiter";
}

export function driverUnits(id: string, n: number) {
  return usesCharges(id) ? (Math.abs(n) === 1 ? "Charge" : "Charges") : "Runtime";
}

export function runtimeOf(d: CardDef, up: boolean) {
  if (usesCharges(d.id)) return (d.time ?? 1) + Number(up);
  return (
    (d.time || 0) +
    (up &&
    [
      "loopdeck",
      "rangefinder",
      "plate",
      "respire",
    ].includes(d.id)
      ? 2
      : 0)
  );
}
export type Family = "signal" | "archive" | "siphon" | "bastion" | "kiln";
export type FoeDef = { family: Family; name: string; hp: number; role: string; about: string };
export const FOES: Record<string, FoeDef> = {
  beacon: { family: "signal",
    name: "Beacon",
    hp: 12,
    role: "Transmitter",
    about:
      "Charges for two cycles, then reports 5 Trace on the third. Time a gate jam or build Mask for the broadcast.",
  },
  surveyor: { family: "signal",
    name: "Surveyor",
    hp: 10,
    role: "Tracker",
    about:
      "Reports 1 Trace, or 3 if you execute three or more slots. Mask blocks the scan.",
  },
  spooler: { family: "archive",
    name: "Spooler",
    hp: 10,
    role: "Maintenance",
    about:
      "Alternates restoring 3 Integrity to the most damaged ally and hitting for 2. Alone, its repair grants itself 3 Buffer.",
  },
  medusa: { family: "siphon",
    name: "Medusa",
    hp: 10,
    role: "Discharger",
    about:
      "Alternates draining 2 Mask and reporting 2 Trace. Missing Mask becomes direct damage that Buffer can absorb.",
  },
  sentry: { family: "signal",
    name: "Sentry",
    hp: 9,
    role: "Session monitor",
    about: "Alternates neural feedback and a position report.",
  },
  spotter: { family: "signal",
    name: "Spotter",
    hp: 6,
    role: "Observer",
    about:
      "Adds 1 Tag. When alone or when you already have 2 Tags, it reports instead. Each Tag adds 1 to the incoming report.",
  },
  uplink: { family: "signal",
    name: "Uplink",
    hp: 10,
    role: "Reporter",
    about: "Broadcasts your position every cycle. Tags strengthen the report.",
  },
  bulwark: { family: "bastion",
    name: "Bulwark",
    hp: 13,
    role: "Shield",
    about:
      "Starts with Plating. Each pair of cycles contains one feedback pulse and one shield. Their order is rolled at the start of the pair.",
  },
  coil: { family: "kiln",
    name: "Feedback Coil",
    hp: 9,
    role: "Striker",
    about:
      "Charges Amplify, then strikes twice. Amplify persists until disabled.",
  },
  reaper: { family: "siphon",
    name: "Reaper",
    hp: 9,
    role: "Disruptor",
    about:
      "Drains the oldest active Driver. Without a Driver it strikes instead.",
  },
  fork: { family: "archive",
    name: "Fork",
    hp: 4,
    role: "Replicator",
    about:
      "Alternates a report and replication, up to three live Daemons total.",
  },
  ledger: { family: "archive",
    name: "Ledger",
    hp: 9,
    role: "Auditor",
    about:
      "Alternates a report with gate repair. Restores 3 locks at half the gate or below, otherwise 1.",
  },
  leech: { family: "siphon",
    name: "Leech",
    hp: 9,
    role: "Parasite",
    about:
      "Rolls 1–3 feedback each cycle. Its intent shows the roll. Repairs itself for damage that gets through.",
  },
  warden: { family: "archive",
    name: "Warden",
    hp: 12,
    role: "Interlock",
    about:
      "Holds the final lock while above half Integrity. Alternates a hit and a report.",
  },
  mirror: { family: "bastion",
    name: "Mirror",
    hp: 8,
    role: "Reflector",
    about:
      "Alternates gaining 2 Buffer and reflecting 1 damage per queued card (minimum 1). Gate targeting adds 2 damage. Its Buffer holds the final lock until spent or expired.",
  },
  votive: { family: "siphon", name:"Votive", hp:15, role:"Mini-boss",
    about:"Odd cycles heal 1 Strain and report 3 Trace. Even cycles deal 4 Feedback." },
  clamp: { family: "bastion", name:"Clamp", hp:14, role:"Mini-boss",
    about:"Steals 1 Buffer if available, then deals 2 Feedback." },
  vise: { family: "kiln", name:"Vise", hp:15, role:"Mini-boss",
    about:"Deals 1 Feedback per queued Command (minimum 1). Operators and Drivers add no hits." },
  purger: { family: "siphon", name:"Purger", hp:15, role:"Mini-boss",
    about:"Purge converts 1 partial Trace into 3 Strain. At zero Trace it deals 2. Only Mask blocks it." },
  furnace: { family: "kiln", name:"Glass Furnace", hp:19, role:"Root boss",
    about:"Deals 4 Feedback, reduced to 3 with 3+ Mask. Every 2 blocked trigger 1 Trace." },
  janus: { family: "siphon", name:"Janus", hp:20, role:"Root boss",
    about:"Target it to heal 1 Strain and face 5 Trace. Otherwise it clears 1 partial Trace and deals 4 Feedback." },
  arbiter: { family: "kiln", name:"Arbiter",hp:15,role:"Mini-boss",
    about:"Alternates 3 Feedback and 4 Trace. Finish with an Operator linked to a Command to reduce either to 1." },
  undertow: { family: "signal", name:"Undertow",hp:15,role:"Mini-boss",
    about:"Use up to 2 slots to face 2 Trace. Use 3 or more to face 3 Feedback instead." },
  pendulum: { family: "kiln", name:"Pendulum",hp:15,role:"Mini-boss",
    about:"Odd cycles deal 2 Trace. Even cycles deal 4 Feedback. Interrupt a strike with the gate jam to Jam an escort too." },
  choir: { family: "kiln", name:"Red Choir",hp:18,role:"Root boss",
    about:"Deals 1 Feedback plus 2 per escort, reduced by 1 with Fault. Alone it reports 3 Trace." },
  crown: { family: "archive", name:"Crown Index",hp:21,role:"Root boss",
    about:"Restores 2 locks unless you open 2 this cycle. Then it hits for 3. At half Integrity it reports 3 Trace, or 1 with Fault or Corruption." },
  moth: { family: "archive",name:"Latch Moth",hp:10,role:"Locksmith",
    about:"Reports 2 Trace while the gate is over half locked. Restores 2 locks once half the gate is open."},
  hound: { family: "bastion",name:"Wirehound",hp:10,role:"Interceptor",
    about:"Hits for 2 Feedback when targeted by a card. Otherwise grants the first ally 2 Buffer. Always attacks when alone."},
  shunt: { family: "bastion", name:"Shunt",hp:9,role:"Escort",
    about:"Shields the first ally for 3 Buffer on odd cycles. Stings for 2 Feedback on even cycles or when alone." },
  pylon: { family: "bastion",
    name: "Black Pylon",
    hp: 18,
    role: "Anchor",
    about:
      "Holds the final two locks while above half Integrity. Cycles through a report, a double hit and a gate repair.",
  },
};
