type Hardware = {
  id: string;
  name: string;
  desc: string;
  slot: "fixed" | "field";
  price: number;
};

type Loadout = {
  fixed: string[];
  picks: number;
  offerCount: number;
};

type Milestone = {
  id: string;
  name: string;
  desc: string;
  gear?: string;
  skin?: string;
};

export const GEAR: Record<string, Hardware> = {
  diplomatic: {
    id: "diplomatic",
    name: "Diplomatic Seal",
    slot: "fixed",
    price: 0,
    desc: "Gain 1 Mask at the start of every cycle.",
  },
  breachrig: {
    id: "breachrig",
    name: "Breach Rig",
    slot: "fixed",
    price: 0,
    desc: "Your first two direct hits each cycle open 1 lock each. The second hit also grants 1 Mask.",
  },
  biolink: {
    id: "biolink",
    name: "Somatic Link",
    slot: "fixed",
    price: 0,
    desc: "Gain 2 Mask the first time you apply Corruption each cycle. Clear a layer to recover 1 Strain.",
  },
  filter: {
    id: "filter",
    name: "Ghost Filter",
    slot: "field",
    price: 5,
    desc: "Enter each layer with 2 Mask.",
  },
  ceramic: {
    id: "ceramic",
    name: "Ceramic Liner",
    slot: "field",
    price: 6,
    desc: "Enter each layer with 3 Buffer.",
  },
  credit: {
    id: "credit",
    name: "Metering Chip",
    slot: "field",
    price: 7,
    desc: "Earn 2 extra e-cash for each layer you clear.",
  },
  socket: {
    id: "socket",
    name: "Clock Socket",
    slot: "field",
    price: 8,
    desc: "Every Driver you install starts with 1 extra Runtime.",
  },
  coilpack: {
    id: "coilpack",
    name: "Surge Coil",
    slot: "field",
    price: 8,
    desc: "Your first Overload each layer costs 1 less Strain, to a minimum of 1.",
  },
  lockpick: {
    id: "lockpick",
    name: "Service Key",
    slot: "field",
    price: 8,
    desc: "Open 1 gate lock when you enter a layer.",
  },
  lens: {
    id: "lens",
    name: "Survey Lens",
    slot: "field",
    price: 9,
    desc: "Your first direct hit each layer applies 2 Fault before it deals damage.",
  },
  bandage: {
    id: "bandage",
    name: "Triage Wrap",
    slot: "field",
    price: 8,
    desc: "Recover 1 Strain each time you clear a layer.",
  },
  reserve: {
    id: "reserve",
    name: "Spare Register",
    slot: "field",
    price: 10,
    desc: "Draw 1 extra card in the opening hand of each layer.",
  },
  archivekey: {
    id: "archivekey",
    name: "Commit Seal",
    slot: "field",
    price: 7,
    desc: "Clear a layer in 2 cycles or fewer to earn 3 extra e-cash.",
  },
};

export const LOADOUTS: Record<string, Loadout> = {
  corpo: { fixed: ["diplomatic"], picks: 1, offerCount: 3 },
  underground: { fixed: [], picks: 3, offerCount: 5 },
  specops: { fixed: ["breachrig"], picks: 0, offerCount: 0 },
  biohacker: { fixed: ["biolink"], picks: 1, offerCount: 3 },
};

export const MILESTONES: Milestone[] = [
  {
    id: "firstClear",
    name: "First Contact",
    desc: "Clear your first layer.",
    skin: "phosphor",
  },
  {
    id: "threeKills",
    name: "Dead Reckoning",
    desc: "Disable 3 Daemons in one run.",
    gear: "lens",
  },
  {
    id: "threeOverloads",
    name: "Redline",
    desc: "Overload 3 times in one run.",
    gear: "bandage",
  },
  {
    id: "twoDrivers",
    name: "Resident Memory",
    desc: "Install 2 Drivers in one run.",
    gear: "reserve",
  },
  {
    id: "paidPing",
    name: "Signed Session",
    desc: "Accept a confirmed ping in exchange for a rare card.",
    skin: "thermal",
  },
  {
    id: "firstWin",
    name: "Root Access",
    desc: "Finish a run by clearing the final gate.",
    skin: "cobalt",
  },
  {
    id: "cash20",
    name: "Cash on Hand",
    desc: "Hold 20 e-cash at once.",
    skin: "brass",
  },
  {
    id: "archive",
    name: "Carbon Copy",
    desc: "Recover an archive before its lockout expires.",
    gear: "archivekey",
  },
  {
    id: "cleanWin",
    name: "No Forwarding Address",
    desc: "Finish a run with zero confirmed pings.",
    skin: "silver",
  },
];

export const SKINS: Record<string, { name: string; filter: string }> = {
  stock: { name: "Night Shift", filter: "none" },
  phosphor: {
    name: "Longwave Green",
    filter: "hue-rotate(-48deg) saturate(.9)",
  },
  thermal: {
    name: "Thermal Violet",
    filter: "hue-rotate(134deg) saturate(.95)",
  },
  cobalt: { name: "Relay Blue", filter: "hue-rotate(52deg) saturate(1.15)" },
  brass: {
    name: "Foundry Amber",
    filter: "sepia(.75) hue-rotate(-17deg) saturate(1.35)",
  },
  silver: { name: "Silver Halide", filter: "grayscale(1) contrast(1.07)" },
};

export const DIFFICULTIES: { name: string; desc: string }[] = [
  {
    name: "Perimeter",
    desc: "Standard Daemon Integrity, gate locks, and Trace reports.",
  },
  {
    name: "Hardpoint",
    desc: "Every Daemon has +1 Integrity. Each gate has 1 extra lock.",
  },
  {
    name: "Black Site",
    desc: "Every Daemon has +2 Integrity. Each gate has 1 extra lock. The first report at each ordinary layer gains +1 Trace. Reinforced layers already apply their own bonus.",
  },
];
