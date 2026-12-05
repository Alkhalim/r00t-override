export type RunnerId = "corpo" | "underground" | "specops" | "biohacker";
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
  name: string;
  role: string;
  passive: string;
  trait: string;
  color: string;
  deck: string[];
  signature: string;
  portrait: string;
};
export const RUNNERS: Record<RunnerId, Runner> = {
  corpo: {
    name: "Corpo",
    role: "Counterintelligence",
    trait: "Plausible denial",
    passive: "The first report you fully mask each cycle opens 1 lock.",
    color: "#c8de83",
    signature: "Quiet Office",
    portrait: "corpo",
    deck: [
      "crack",
      "ram",
      "brace",
      "repeat",
      "quietoffice",
      "audit",
      "filing",
      "cutout",
      "mandate",
      "indemnity",
    ],
  },
  underground: {
    name: "Underground",
    role: "Signal pirate",
    trait: "Bootleg sequence",
    passive:
      "The first valid Operator you execute each cycle opens 1 extra lock.",
    color: "#f5a45f",
    signature: "Loop Deck",
    portrait: "underground",
    deck: [
      "crack",
      "jab",
      "jab",
      "repeat",
      "loopdeck",
      "splice",
      "lever",
      "afterimage",
      "overprint",
      "counterfeit",
    ],
  },
  specops: {
    name: "Spec Ops",
    role: "Field interdiction",
    trait: "Forced entry",
    passive: "The first Daemon you disable each cycle opens 1 lock.",
    color: "#86dce5",
    signature: "Rangefinder",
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
      "slug",
      "harness",
    ],
  },
  biohacker: {
    name: "Biohacker",
    role: "Wetware specialist",
    trait: "Metabolism",
    passive:
      "The first corrupted Daemon disabled each cycle heals 1 Strain and clears 1 partial Trace.",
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
  "Open 1 lock or hit a Daemon for 1.",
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
  "Jab",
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
  "Gain 2 Buffer against hits this cycle.",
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
  "Block the next 2 Trace this cycle.",
  "Block the next 4 Trace.",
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
  "Replay the Command immediately before this, on its original target.",
  "Replay it and gain 1 Buffer.",
  "Neutral",
);
define(
  "lever",
  "Latchkey",
  "Command",
  2,
  "gate",
  "breach",
  "Open 3 locks.",
  "Open 4 locks.",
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
  "Also gain 1 extra Mask.",
  "Corpo",
);
define(
  "filing",
  "Paper Trail",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. Open 1 more if you have Mask available.",
  "Open 1 additional lock.",
  "Corpo",
);
define(
  "mandate",
  "Expense Account",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. The first Expense Account each node earns 2 e-cash.",
  "Open 2 locks instead.",
  "Corpo",
);
define(
  "indemnity",
  "Indemnity",
  "Command",
  1,
  "self",
  "cloak",
  "Gain 2 Mask and 1 Buffer. Gain 3 Buffer instead if you have a confirmed ping.",
  "Gain 3 Mask instead.",
  "Corpo",
);
define(
  "splice",
  "Splice",
  "Operator",
  1,
  "self",
  "operator",
  "If preceded by a Command, gain 1 Mask and 1 Buffer.",
  "Gain 2 of each instead.",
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
  "Gain 1 Mask. The first Counterfeit each node earns 3 e-cash.",
  "Gain 3 Mask instead.",
  "Underground",
);
define(
  "mark",
  "Fault Line",
  "Command",
  1,
  "foe",
  "attack",
  "Apply 2 Fault. The next direct hit spends it for bonus damage.",
  "Apply 3 Fault.",
  "Spec Ops",
);
define(
  "burst",
  "Double Tap",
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
  "Tungsten Slug",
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
  "Recoil Harness",
  "Command",
  1,
  "self",
  "guard",
  "Gain 2 Buffer, or 4 if an earlier Command in this queue targeted a Daemon.",
  "Gain 3 Buffer, or 5 after a targeted Command.",
  "Spec Ops",
);
define(
  "spore",
  "Spore",
  "Command",
  1,
  "foe",
  "corrupt",
  "Apply 2 Corruption. It ticks after Daemons act, then decays by 1.",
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
  "Hit for 2 instead.",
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
  "Gain 3 Buffer instead.",
  "Biohacker",
);
define(
  "dividend",
  "Relay Dividend",
  "Command",
  1,
  "gate",
  "breach",
  "Open 1 lock. The first Relay Dividend each node earns 2 e-cash.",
  "Earn 3 e-cash instead.",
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
  "Hit for 2 or 5.",
  "Neutral",
);
define(
  "quietoffice",
  "Quiet Office",
  "Driver",
  1,
  "self",
  "driver",
  "Gain 1 Mask on install and at the start of each later cycle.",
  "Gain 2 Mask instead.",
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
  "The first valid Operator each cycle also opens 1 lock.",
  "Lasts 5 cycles.",
  "Underground",
  "field",
  3,
);
define(
  "rangefinder",
  "Rangefinder",
  "Driver",
  1,
  "self",
  "driver",
  "Every direct hit deals +1 damage.",
  "Lasts 4 cycles.",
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
  "Apply 2 Corruption instead.",
  "Biohacker",
  "field",
  3,
);
define(
  "plate",
  "Ballast",
  "Driver",
  1,
  "self",
  "driver",
  "Gain 2 Buffer on install and at the start of each later cycle.",
  "Lasts 5 cycles.",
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
  "Lasts 5 cycles.",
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
  "Remove 3 partial Trace. Confirmed pings stay.",
  "Remove 5 partial Trace.",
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
  "Weaken by 3 and hit for 2.",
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
  "Open 3 after an Operator.",
  "Underground",
);
define(
  "forkshot",
  "Fork Shot",
  "Command",
  2,
  "self",
  "attack",
  "Hit every online Daemon for 2.",
  "Hit each for 3.",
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
  "Apply 3 before triggering.",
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
  "Open 4 locks for the same cost.",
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
  "Gain 3 Buffer and open 2 locks.",
  "Underground",
);
define(
  "pierce",
  "Piercer",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2, ignoring Buffer and Plating.",
  "Hit for 3.",
  "Spec Ops",
);
define(
  "graft",
  "Wet Patch",
  "Command",
  2,
  "self",
  "corrupt",
  "Heal 2 Strain. Add 1 partial Trace.",
  "Heal 3 Strain.",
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
  "Open 5 locks.",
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
  "Also open a second lock.",
  "Neutral",
  "rare",
);
define(
  "hotwire",
  "Hotwire",
  "Command",
  1,
  "hybrid",
  "attack",
  "Open 2 locks or hit for 3. Add 1 partial Trace.",
  "Open 3 locks or hit for 4.",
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
  "Also gain 2 Mask.",
  "Underground",
  "rare",
);
define(
  "respire",
  "Second Lung",
  "Driver",
  1,
  "self",
  "driver",
  "At cycle end heal 1 Strain, including on a node exit.",
  "Lasts 5 cycles.",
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
  "Lasts 5 cycles.",
  "Corpo",
  "rare",
  3,
);
define(
  "executioner",
  "Breach Charge",
  "Command",
  2,
  "foe",
  "attack",
  "Hit for 5. On a kill open 2 locks.",
  "Hit for 6.",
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
  "Base hit rises to 2.",
  "Corpo",
);
define(
  "retainer",
  "Retainer",
  "Command",
  1,
  "self",
  "cloak",
  "Gain 2 Mask. Once per node, extend your oldest online Driver by 1 Runtime.",
  "Gain 3 Mask instead.",
  "Corpo",
);
define(
  "backbeat",
  "Backbeat",
  "Driver",
  1,
  "self",
  "driver",
  "Your first valid Operator each cycle also hits the weakest Daemon for 2.",
  "Hit for 3 instead.",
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
  "Hit for 2. If the preceding card was an Operator, gain 2 Mask.",
  "Hit for 3.",
  "Underground",
);
define(
  "salvage",
  "Field Strip",
  "Command",
  1,
  "foe",
  "attack",
  "Hit for 2. The first kill by Field Strip in a node pays 3 e-cash.",
  "Hit for 3.",
  "Spec Ops",
);
define(
  "smoke",
  "Smoke Screen",
  "Command",
  2,
  "self",
  "cloak",
  "Hit every online Daemon for 1, then gain 3 Mask.",
  "Gain 4 Mask instead.",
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
  "Hit for 3 after healing.",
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
  "Apply 1 additional stack to each.",
  "Biohacker",
);
export const CARDS: Record<string, CardDef> = Object.fromEntries(
  catalog.map((c) => [c.id, c]),
);
// Group is an affinity for themed offers. Only entries here require a specific runner.
export const EXCLUSIVE: Record<string, RunnerId> = {
  settlement: "corpo",
  retainer: "corpo",
  backbeat: "underground",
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
  sentry: {
    name: "Sentry",
    hp: 4,
    role: "Patrol",
    about: "Alternates physical feedback and a position report.",
  },
  spotter: {
    name: "Spotter",
    hp: 3,
    role: "Observer",
    about:
      "Marks you. The next unblocked report consumes all Tags for extra Trace.",
  },
  uplink: {
    name: "Uplink",
    hp: 5,
    role: "Reporter",
    about: "Broadcasts your position every cycle. Tags strengthen the report.",
  },
  bulwark: {
    name: "Bulwark",
    hp: 6,
    role: "Shield",
    about:
      "Starts with Plating. Alternates a physical hit and shielding an ally.",
  },
  coil: {
    name: "Feedback Coil",
    hp: 4,
    role: "Striker",
    about:
      "Charges Amplify, then strikes twice. Amplify persists until disabled.",
  },
  reaper: {
    name: "Reaper",
    hp: 5,
    role: "Disruptor",
    about:
      "Drains the oldest active Driver. Without a Driver it strikes instead.",
  },
  fork: {
    name: "Fork",
    hp: 2,
    role: "Replicator",
    about:
      "Alternates a report and replication, up to three live Daemons total.",
  },
  ledger: {
    name: "Ledger",
    hp: 5,
    role: "Auditor",
    about:
      "Alternates reporting your position and restoring damaged gate locks.",
  },
  leech: {
    name: "Leech",
    hp: 4,
    role: "Parasite",
    about:
      "Deals physical feedback and repairs itself when damage gets through.",
  },
  warden: {
    name: "Warden",
    hp: 6,
    role: "Interlock",
    about:
      "While online, holds the gate's final lock. Alternates a hit and a report.",
  },
  mirror: {
    name: "Mirror",
    hp: 4,
    role: "Reflector",
    about:
      "Alternates gaining Buffer and a feedback hit that grows with your queue length.",
  },
  pylon: {
    name: "Black Pylon",
    hp: 10,
    role: "Anchor",
    about:
      "Holds the last two locks. Cycles through a report, a double hit and a gate repair.",
  },
};
