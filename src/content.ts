export type RunnerId = "corpo" | "underground" | "specops" | "biohacker";
export const CACHE_DAMAGE = 3;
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
      "cutout",
      "mandate",
      "indemnity",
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
      "overprint",
      "counterfeit",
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
      "dividend",
      "rangefinder",
      "mark",
      "burst",
      "slug",
      "salvage",
      "harness",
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
      "crack",
      "jab",
      "mask",
      "residue",
      "spore",
      "culture",
      "bloodkey",
      "biopsy",
      "sutures",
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
  "Hit one Daemon for 3.",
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
  "Gain 2 Buffer.",
  "Gain 4 Buffer.",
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
  "Replay the preceding Command on the same target.",
  "Replay the preceding Command on the same target. Gain 1 Buffer.",
  "Neutral",
);
define(
  "lever",
  "Unseal",
  "Command",
  2,
  "gate",
  "breach",
  "Roll on execution. Open 2–4 locks.",
  "Roll on execution. Open 3–5 locks.",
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
  "Gain 2 Mask and 1 Buffer. Gain 3 Buffer instead after a kill this cycle or with a confirmed ping.",
  "Gain 3 Mask and 1 Buffer. Gain 3 Buffer instead after a kill this cycle or with a confirmed ping.",
  "Corpo",
);
define(
  "splice",
  "Splice",
  "Operator",
  1,
  "self",
  "operator",
  "After a Command, gain 1 Mask and 1 Buffer.",
  "After a Command, gain 2 Mask and 2 Buffer.",
  "Underground",
);
define(
  "overprint",
  "Overprint",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock, or 3 if the preceding card was an Operator.",
  "Open 2 locks, or 4 after an Operator.",
  "Underground",
);
define(
  "counterfeit",
  "Counterfeit",
  "Command",
  1,
  "self",
  "cloak",
  "Gain 1 Mask. First use per layer rolls for 2–4 e-cash on execution.",
  "Gain 3 Mask. First use per layer rolls for 2–4 e-cash on execution.",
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
  "Hit for 1, then hit for 2.",
  "Hit for 2, then hit for 3.",
  "Spec Ops",
);
define(
  "slug",
  "Dense Packet",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2. Add 2 damage if the target has Plating.",
  "Hit for 3, or 5 against Plating.",
  "Spec Ops",
);
define(
  "harness",
  "Pulse Guard",
  "Command",
  1,
  "self",
  "guard",
  "Gain 2 Buffer. Gain 4 instead after a Daemon-targeting Command, or 5 after a gate-targeting Command opened a lock this cycle.",
  "Gain 3 Buffer. Gain 5 instead after a Daemon-targeting Command, or 6 after a gate-targeting Command opened a lock this cycle.",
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
  "Apply 3 Corruption.",
  "Biohacker",
);
define(
  "culture",
  "Culture",
  "Command",
  1,
  "foe",
  "corrupt",
  "Hit for 1. If target is corrupted, heal 1 Strain.",
  "Hit for 2. If the target is corrupted, heal 1 Strain.",
  "Biohacker",
);
define(
  "biopsy",
  "Biopsy",
  "Command",
  1,
  "foe",
  "corrupt",
  "Apply 1 Corruption, or 3 if your Strain is 5 or higher.",
  "Apply 2 Corruption, or 4 at 5 or more Strain.",
  "Biohacker",
);
define(
  "sutures",
  "Live Sutures",
  "Command",
  1,
  "self",
  "guard",
  "Gain 2 Buffer. Heal 1 Strain if any online Daemon has Corruption.",
  "Gain 3 Buffer. Heal 1 Strain if any online Daemon has Corruption.",
  "Biohacker",
);
define(
  "dividend",
  "Relay Dividend",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. First use pays 2 e-cash per layer. Trigger the gate jam for 2 more.",
  "Open 2 locks. First use pays 3 e-cash per layer. Trigger the gate jam for 2 more.",
  "Neutral",
);
define(
  "discharge",
  "Discharge",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 1. With an active Driver, burn 1 Runtime from the oldest to hit for 4.",
  "Hit for 2. With an active Driver, burn 1 Runtime from the oldest to hit for 5.",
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
  "First valid Operator each cycle opens 1 lock.",
  "The first valid Operator each cycle also opens 1 lock.",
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
  "The first direct hit of each queued card deals +1 damage. Replay counts separately.",
  "The first direct hit of each queued card deals +1 damage. Replay counts separately.",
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
  "Your first direct hit each cycle applies 1 Corruption before damage.",
  "Your first direct hit each cycle applies 2 Corruption before damage.",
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
  "Overload costs 1 less Strain while installed (minimum 1).",
  "Overload costs 1 less Strain while installed (minimum 1).",
  "Neutral",
  "field",
  3,
);
define(
  "wash",
  "Signal Wash",
  "Command",
  2,
  "self",
  "cloak",
  "Remove 2–4 partial Trace.",
  "Remove 4–6 partial Trace.",
  "Corpo",
);
define(
  "cutout",
  "Cutout",
  "Command",
  1,
  "foe",
  "cloak",
  "Weaken this Daemon's next report by 2. Also hit for 1.",
  "Weaken this Daemon's next report by 3. Also hit for 2.",
  "Corpo",
);
define(
  "echo",
  "Echo Key",
  "Command",
  1,
  "gate",
  "breach",
  "Open 2 locks if preceded by an Operator, otherwise 1.",
  "Open 3 locks if preceded by an Operator, otherwise 1.",
  "Underground",
);
define(
  "forkshot",
  "Fork Signal",
  "Command",
  2,
  "self",
  "attack",
  "Hit every online Daemon for 2.",
  "Hit every online Daemon for 3.",
  "Spec Ops",
);
define(
  "caustic",
  "Dissolve",
  "Command",
  2,
  "foe",
  "corrupt",
  "Apply 2 Corruption, then trigger one Corruption tick immediately.",
  "Apply 3 Corruption, then trigger one Corruption tick immediately.",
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
  "After a Command, gain 3 Buffer and open 2 locks.",
  "Underground",
);
define(
  "pierce",
  "Phase Pierce",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2, ignoring Buffer and Plating.",
  "Hit for 3, ignoring Buffer and Plating.",
  "Spec Ops",
);
define(
  "graft",
  "Live Graft",
  "Command",
  2,
  "self",
  "corrupt",
  "Heal 2 Strain. Add 1 partial Trace.",
  "Heal 3 Strain. Add 1 partial Trace.",
  "Biohacker",
);
define(
  "relaykey",
  "Master Key",
  "Command",
  2,
  "gate",
  "breach",
  "Open 4 locks. Add 1 partial Trace.",
  "Open 5 locks. Add 1 partial Trace.",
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
  "Cancel the target's next action this cycle. Open 1 lock.",
  "Cancel the target's next action this cycle. Open 2 locks.",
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
  "Open 2 locks or hit for 3. Add 1 partial Trace.",
  "Open 3 locks or hit for 4. Add 1 partial Trace.",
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
  "Replay the previous Command twice on its original target.",
  "Replay the preceding Command twice on its original target. Gain 2 Mask.",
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
  "At cycle end heal 1 Strain, including when a layer clears.",
  "At cycle end heal 1 Strain, including when a layer clears.",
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
  "Fully masked reports subtract 1 partial Trace.",
  "Fully masked reports subtract 1 partial Trace.",
  "Corpo",
  "rare",
  3,
);
define(
  "executioner",
  "Terminate",
  "Command",
  2,
  "foe",
  "attack",
  "Hit for 5. If it goes offline, open 2 locks.",
  "Hit for 6. If it goes offline, open 2 locks.",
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
  "Spend up to 2 unused Mask. Hit for 1, plus 2 for each Mask spent.",
  "Spend up to 2 unused Mask. Hit for 2, plus 2 for each Mask spent.",
  "Corpo",
);
define(
  "retainer",
  "Retainer",
  "Command",
  1,
  "self",
  "cloak",
  "Gain 2 Mask. Once per layer, extend your oldest online Driver by 1 Runtime.",
  "Gain 3 Mask. Once per layer, extend your oldest online Driver by 1 Runtime.",
  "Corpo",
);
define(
  "loadedcache",
  "Loaded Cache",
  "Driver",
  1,
  "self",
  "driver",
  "Reroll the first low roll each cycle to bank a Fork charge for Bad Sector. Holds 1.",
  "Reroll the first low roll each cycle to bank a Fork charge for Bad Sector. Holds 1.",
  "Underground",
  "field",
  3,
);
define(
  "badsector",
  "Bad Sector",
  "Command",
  1,
  "foe",
  "attack",
  `Roll 1–3 damage. A low roll this cycle grants 3 Buffer. Spend a Fork charge to hit each other Daemon for ${CACHE_DAMAGE}.`,
  `Roll 2–4 damage. A low roll this cycle grants 3 Buffer. Spend a Fork charge to hit each other Daemon for ${CACHE_DAMAGE}.`,
  "Underground",
);
define(
  "backbeat",
  "Backbeat",
  "Driver",
  1,
  "self",
  "driver",
  "Your first valid Operator each cycle also hits the weakest Daemon for 2.",
  "Your first valid Operator each cycle also hits the weakest Daemon for 3.",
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
  "Hit for 1–3. After an Operator, add 2 damage and gain 2 Mask.",
  "Hit for 2–4. After an Operator, add 2 damage and gain 2 Mask.",
  "Underground",
);
define(
  "salvage",
  "Reclaim",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2. First Daemon disabled by Reclaim per layer pays 3 e-cash.",
  "Hit for 3. First Daemon disabled by Reclaim per layer pays 3 e-cash.",
  "Spec Ops",
);
define(
  "smoke",
  "Ghost Field",
  "Command",
  2,
  "self",
  "cloak",
  "Hit every Daemon for 1. Once the half-gate relay trips, hit Daemons holding locks for 4 instead. Gain 3 Mask.",
  "Hit every Daemon for 1. Once the half-gate relay trips, hit Daemons holding locks for 4 instead. Gain 4 Mask.",
  "Spec Ops",
);
define(
  "harvest",
  "Harvest",
  "Command",
  1,
  "foe",
  "corrupt",
  "Remove up to 2 Corruption from the target. Heal that much Strain, then hit for 2.",
  "Remove up to 2 Corruption from the target. Heal that much Strain, then hit for 3.",
  "Biohacker",
);
define(
  "bloom",
  "Cross Culture",
  "Command",
  2,
  "self",
  "corrupt",
  "Apply 1 Corruption to every Daemon, or 2 each if any is already corrupted.",
  "Apply 2 Corruption to every Daemon, or 3 each if any is already corrupted.",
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
);
define(
  "ghostbeat",
  "Ghost Beat",
  "Operator",
  1,
  "self",
  "operator",
  "After a Command aimed at a Daemon, hit all Daemons for 2. After any other Command, open 2 locks.",
  "After a Command aimed at a Daemon, hit all Daemons for 3. After any other Command, open 3 locks.",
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
  "Copy up to 2 of this target’s Corruption to every other Daemon. Add 1 to the target.",
  "Copy up to 3 of this target’s Corruption to every other Daemon. Add 1 to the target.",
  "Biohacker",
);
define(
  "shutter",
  "Occlude",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. Gain 1 Buffer, or 3 if the half-gate relay has tripped.",
  "Open 2 locks. Gain 1 Buffer, or 3 if the half-gate relay has tripped.",
);
define(
  "pullfuse",
  "Interrupt",
  "Command",
  1,
  "gate",
  "driver",
  "Open 1 lock. With a Driver online, spend 1 Runtime from the oldest to open 2 locks instead.",
  "Open 1 lock. With a Driver online, spend 1 Runtime from the oldest to open 3 locks instead.",
);
define(
  "groundwire",
  "Ground Loop",
  "Command",
  1,
  "self",
  "guard",
  "Spend up to 2 Buffer. Gain 1 Mask plus 2 Mask per Buffer spent.",
  "Spend up to 3 Buffer. Gain 1 Mask plus 2 Mask per Buffer spent.",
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
  "Hit for 2. Every third shot pierces for 5. Fault primes it immediately.",
  "Hit for 3. Every third shot pierces for 6. Fault primes it immediately.",
  "Corpo",
);
define(
  "pawnadvance",
  "Pawn Advance",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. Gain 2 Mask if queued first.",
  "Open 2 locks. Gain 2 Mask if queued first.",
  "Corpo",
);
define(
  "knightfork",
  "Knight Fork",
  "Operator",
  1,
  "self",
  "operator",
  "After a Command, open 1 lock. Give its target 2 Fault if it is a live Daemon.",
  "After a Command, open 2 locks. Give its target 2 Fault if it is a live Daemon.",
  "Corpo",
);
define(
  "castlerook",
  "Castle Rook",
  "Driver",
  1,
  "self",
  "driver",
  "Once per cycle, opening a lock grants 2 Buffer.",
  "Once per cycle, opening a lock grants 3 Buffer.",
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
  "Hit for 2. If the target had Fault, open 2 locks.",
  "Hit for 3. If the target had Fault, open 2 locks.",
  "Corpo",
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
  castlerook: ["escrow", "shutter"],
  escrow: ["castlerook"],
  settlement: ["retainer"],
  retainer: ["settlement", "escrow"],
  backbeat: ["ghostbeat"],
  ghostbeat: ["backbeat"],
  sideband: ["ghostbeat"],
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
export function runtimeOf(d: CardDef, up: boolean) {
  return (
    (d.time || 0) +
    (up &&
    [
      "loopdeck",
      "loadedcache",
      "rangefinder",
      "plate",
      "limiter",
      "respire",
      "deadair",
    ].includes(d.id)
      ? 2
      : 0)
  );
}
export type FoeDef = { name: string; hp: number; role: string; about: string };
export const FOES: Record<string, FoeDef> = {
  beacon: {
    name: "Beacon",
    hp: 12,
    role: "Transmitter",
    about:
      "Charges for two cycles, then reports 5 Trace on the third. Time a gate jam or build Mask for the broadcast.",
  },
  surveyor: {
    name: "Surveyor",
    hp: 10,
    role: "Tracker",
    about:
      "Reports 1 Trace, or 3 if you execute three or more slots. Mask blocks the scan.",
  },
  spooler: {
    name: "Spooler",
    hp: 10,
    role: "Maintenance",
    about:
      "Alternates restoring 3 Integrity to the most damaged ally and hitting for 2. Alone, its repair grants itself 3 Buffer.",
  },
  medusa: {
    name: "Medusa",
    hp: 10,
    role: "Discharger",
    about:
      "Alternates draining 2 Mask and reporting 2 Trace. Missing Mask becomes direct damage that Buffer can absorb.",
  },
  sentry: {
    name: "Sentry",
    hp: 9,
    role: "Session monitor",
    about: "Alternates neural feedback and a position report.",
  },
  spotter: {
    name: "Spotter",
    hp: 6,
    role: "Observer",
    about:
      "Adds 1 Tag. When alone or when you already have 2 Tags, it reports instead. Each Tag adds 1 to the incoming report.",
  },
  uplink: {
    name: "Uplink",
    hp: 10,
    role: "Reporter",
    about: "Broadcasts your position every cycle. Tags strengthen the report.",
  },
  bulwark: {
    name: "Bulwark",
    hp: 13,
    role: "Shield",
    about:
      "Starts with Plating. Each pair of cycles contains one feedback pulse and one shield. Their order is rolled at the start of the pair.",
  },
  coil: {
    name: "Feedback Coil",
    hp: 9,
    role: "Striker",
    about:
      "Charges Amplify, then strikes twice. Amplify persists until disabled.",
  },
  reaper: {
    name: "Reaper",
    hp: 9,
    role: "Disruptor",
    about:
      "Drains the oldest active Driver. Without a Driver it strikes instead.",
  },
  fork: {
    name: "Fork",
    hp: 4,
    role: "Replicator",
    about:
      "Alternates a report and replication, up to three live Daemons total.",
  },
  ledger: {
    name: "Ledger",
    hp: 9,
    role: "Auditor",
    about:
      "Alternates a report with gate repair. Restores 3 locks at half the gate or below, otherwise 1.",
  },
  leech: {
    name: "Leech",
    hp: 9,
    role: "Parasite",
    about:
      "Rolls 1–3 feedback each cycle. Its intent shows the roll. Repairs itself for damage that gets through.",
  },
  warden: {
    name: "Warden",
    hp: 12,
    role: "Interlock",
    about:
      "Holds the final lock while above half Integrity. Alternates a hit and a report.",
  },
  mirror: {
    name: "Mirror",
    hp: 8,
    role: "Reflector",
    about:
      "Alternates gaining 2 Buffer and reflecting 1 damage per queued card (minimum 1). Gate targeting adds 2 damage. Its Buffer holds the final lock until spent or expired.",
  },
  pylon: {
    name: "Black Pylon",
    hp: 18,
    role: "Anchor",
    about:
      "Holds the final two locks while above half Integrity. Cycles through a report, a double hit and a gate repair.",
  },
};
