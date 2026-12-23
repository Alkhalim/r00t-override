import { jobs } from "./jobs.ts";
export interface NodeDef {
  id: string;
  name: string;
  place: string;
  brief: string;
  gate: number;
  foes: string[];
  hazard?: string;
  bonus?: "bounty" | "rest";
  vault?: boolean;
}

export interface EventDef {
  id: string;
  name: string;
  place: string;
  body: string;
  choices: { title: string; detail: string; op: string }[];
}

// Persisted partition and event IDs stay stable across display revisions.
export const LAYERS = [
  "Ingress",
  "Identity",
  "Memory",
  "Replication",
  "Consensus",
  "Root",
] as const;
export const NODES: NodeDef[][] = [
  [
    {
      id: "bell-buoy",
      name: "Handshake Filter",
      place: "Session admission",
      brief:
        "Your link resolves inside Meridian’s Neural Mesh. The first filter checks every incoming command.",
      gate: 6,
      foes: ["sentry"],
    },
    {
      id: "ticket-window",
      name: "Session Relay",
      place: "Session admission",
      brief:
        "An abandoned service channel still has a direct link to Root. Something is listening.",
      gate: 6,
      foes: ["uplink"],
    },
  ],
  [
    {
      id: "pump-gallery",
      name: "Credential Stack",
      place: "Operator permissions",
      brief:
        "Your borrowed credentials still work. Meridian is about to rotate the keys.",
      gate: 7,
      foes: ["bulwark", "sentry"],
      bonus: "bounty",
    },
    {
      id: "witness-buoy",
      name: "Witness Index",
      place: "Identity correlation",
      brief:
        "Every lookup leaves a copy of your signature in the witness index.",
      gate: 7,
      foes: ["spotter", "uplink"],
    },
    {
      id: "dispensary",
      name: "Revocation Queue",
      place: "Expired credentials",
      brief:
        "Expired credentials wait for deletion. One process keeps renewing its own entry.",
      gate: 7,
      foes: ["leech", "sentry"],
      bonus: "rest",
    },
  ],
  [
    {
      id: "drydock-spine",
      name: "Pulse Cache",
      place: "Volatile records",
      brief:
        "A cached access token is still valid. Feedback builds each time the cache refreshes.",
      gate: 9,
      foes: ["coil", "leech", "sentry"],
      bonus: "bounty",
    },
    {
      id: "carbon-archive",
      name: "Delta Journal",
      place: "Revision history",
      brief:
        "Two versions differ by a single field. Your access level has changed from guest to intruder.",
      gate: 9,
      foes: ["ledger", "warden", "fork"],
      hazard: "shutter",
    },
    {
      id: "net-loft",
      name: "Heap Monitor",
      place: "Runtime inspection",
      brief:
        "A copy of the original record survives in working memory. The monitor measures the size of your execution queue.",
      gate: 9,
      foes: ["reaper", "surveyor"],
    },
  ],
  [
    {
      id: "lantern-chain",
      name: "Echo Array",
      place: "Replica propagation",
      brief:
        "Each mirror holds a copy of your signature. A reflected command can expose your queue.",
      gate: 10,
      foes: ["fork", "mirror"],
    },
    {
      id: "inspection-pier",
      name: "Broadcast Spine",
      place: "Update propagation",
      brief:
        "The directive is queued for broadcast to every public terminal. A Beacon counts down to its report.",
      gate: 10,
      foes: ["beacon", "reaper", "uplink"],
      bonus: "bounty",
    },
    {
      id: "bonded-cargo",
      name: "Replica Pool",
      place: "Record recovery",
      brief:
        "Maintenance keeps restoring the flagged version from its peers. The original is still in the archive.",
      gate: 10,
      foes: ["spooler", "ledger", "uplink"],
      hazard: "shutter",
    },
    {
      id: "snapshot-vault",
      name: "Snapshot Vault",
      place: "Version storage",
      brief:
        "A frozen replica preserves an old access key. A Mirror reflects gate traffic while a Coil charges.",
      gate: 12,
      foes: ["mirror", "coil", "ledger"],
      vault: true,
    },
  ],
  [
    {
      id: "copy-room",
      name: "Quorum Mirror",
      place: "Version agreement",
      brief:
        "The validators agree on the key. They disagree on who has the right to use it.",
      gate: 11,
      foes: ["mirror", "ledger", "warden"],
      hazard: "shutter",
    },
    {
      id: "breakwater-bus",
      name: "Policy Engine",
      place: "Directive validation",
      brief:
        "One rule suppresses every operator outside Meridian’s register. Its validator sends feedback through the link.",
      gate: 11,
      foes: ["bulwark", "coil", "reaper"],
      bonus: "rest",
    },
    {
      id: "dredger",
      name: "Signature Tree",
      place: "Record attestation",
      brief:
        "An administrator’s signature lies buried under Meridian’s override. A final seal keeps it out of reach.",
      gate: 11,
      foes: ["warden", "medusa", "spotter"],
      bonus: "bounty",
    },
    {
      id: "escrow-kernel",
      name: "Escrow Kernel",
      place: "Signing enclave",
      brief:
        "The signers left two programs in escrow. A Warden holds the last lock while the Beacon counts down.",
      gate: 13,
      foes: ["warden", "medusa", "beacon"],
      vault: true,
    },
  ],
  [
    {
      id: "black-pylon",
      name: "Black Pylon",
      place: "Registry commit",
      brief:
        "The root process controls the entire Mesh. Break its seals or take its defenders offline.",
      gate: 11,
      foes: ["pylon", "spotter", "uplink"],
    },
  ],
];

export const SHELL_BUFFER = 4;
export const RELAY_REPAIR = 3;
export const RELAY_BREACH = 2;
export const MINI_BOSSES = ["arbiter","undertow","pendulum","votive","clamp","vise","purger"] as const;
export type MiniBoss = typeof MINI_BOSSES[number];
export const FINAL_BOSSES = ["pylon","choir","crown","furnace","janus"] as const;
export type FinalBoss = typeof FINAL_BOSSES[number];

export function replication(n:NodeDef,mini?:MiniBoss):NodeDef {
  if(!mini) return n;
  // Retain each branch's signature threat and reward. A boss replaces
  // a regular defender instead of adding a fourth action.
  // Mirror belongs to Echo Array. Keep the vault a different matchup,
  // even when both branches share the same mini-boss.
  if (n.id === "snapshot-vault") return {
    ...n, foes: [mini, "warden", "coil"],
    brief: "A Warden holds the last lock in this replica while a Coil charges behind it.",
  };
  const escorts=n.id==="lantern-chain" ? ["mirror"] : n.foes.slice(0,-1);
  return {...n,gate:n.gate+Number(!n.vault),foes:[mini,...escorts]};
}

export const ROOT_PROFILES = {
  furnace: {
    name: "Heat exchange",
    foes: ["furnace","uplink","hound"],
    rule: "Glass Furnace deals 4 Feedback, or 3 if you have at least 3 Mask.",
    live: "3+ Mask reduces Feedback from 4 to 3. Every 2 blocked trigger a report for 1 Trace.",
    response: "Each 2 Feedback blocked trigger 1 Trace. Mask blocks the report.",
    answers: ["plate","splice","proxy"],
  },
  janus: {
    name: "Double bind",
    foes: ["janus","sentry","surveyor"],
    rule: "Target Janus to heal 1 Strain and face 5 Trace. Otherwise it clears 1 partial Trace and deals 4 Feedback.",
    live: "Target Janus for −1 Strain and 5 Trace. Otherwise face 4 Feedback and clear 1 partial Trace.",
    response: "Pick the face your defenses can handle. Area hits do not target Janus.",
    answers: ["proxy","plate","splice"],
  },
  choir: {
    name: "Dissonance",
    foes: ["choir","shunt","spotter"],
    rule: "Red Choir deals 1 Feedback plus 2 per escort. Alone it reports 3 Trace.",
    live: "Each escort adds 2 Feedback. Fault cuts the hit by 1. Alone it reports 3 Trace.",
    response: "Fault reduces the hit by 1. Remove Shunt to stop its shields.",
    answers: ["forkshot","splitwave","spore"],
  },
  crown: {
    name: "Royal decree",
    foes: ["crown","surveyor","moth"],
    rule: "Crown Index restores 2 locks unless you open 2 this cycle. Opening 2 provokes 3 Feedback.",
    live: "Open 2 locks to trade repairs for 3 Feedback. At half Integrity it reports 3 Trace, or 1 with Fault or Corruption.",
    response: "At half Integrity it reports 3 Trace. Fault or Corruption reduces that to 1.",
    answers: ["shutter","wash","proxy"],
  },
  shell: {
    name: "Refresh Shell",
    foes: ["pylon", "mirror", "uplink"],
    rule: `Black Pylon starts every cycle with ${SHELL_BUFFER} Buffer.`,
    live: `Break Black Pylon’s ${SHELL_BUFFER} Buffer to Jam it and silence the Watchdog this cycle.`,
    response:
      "Breaking the shield Jams Black Pylon and silences the Watchdog for the cycle. Piercing hits and Corruption bypass the shield.",
    answers: ["pierce", "spore", "caustic"],
  },
  relay: {
    name: "Trace Relay",
    foes: ["pylon", "spotter", "uplink"],
    rule: `Uplink restores ${RELAY_REPAIR} locks when a report gets through. Fully masking its report opens ${RELAY_BREACH} locks.`,
    live: `Fully block Uplink’s report to open ${RELAY_BREACH} locks and silence the Watchdog. A report that gets through restores ${RELAY_REPAIR} locks.`,
    response:
      "Fully blocking Uplink’s report also silences the Watchdog for the cycle. Weaken the report to cover it with less Mask.",
    answers: ["groundwire", "proxy", "splice"],
  },
} as const;
export type RootProfile = keyof typeof ROOT_PROFILES;
const root = NODES[NODES.length - 1][0];
export const ROOT_NODES: Record<RootProfile, NodeDef> = {
  furnace: { ...root, id:"glass-furnace", name:"Glass Furnace", place:"Thermal exchange",
    brief:"The cooling network exposes every shield it touches. Keep an eye on the heat signature.",foes:[...ROOT_PROFILES.furnace.foes] },
  janus: { ...root, id:"janus", name:"Janus", place:"Identity exchange",
    brief:"Two faces share a signature. A direct connection wakes the second face.",foes:[...ROOT_PROFILES.janus.foes] },
  choir: { ...root, id:"red-choir", name:"Red Choir", place:"Voice authentication",
    brief:"The registry accepts a chorus of matching signatures. Silence its voices one at a time.",foes:[...ROOT_PROFILES.choir.foes] },
  crown: { ...root, id:"crown-index", name:"Crown Index", place:"Authority transfer",
    brief:"The index rewrites its seals every cycle. Break the decree before it traces your link.",foes:[...ROOT_PROFILES.crown.foes] },
  shell: { ...root, foes: [...ROOT_PROFILES.shell.foes] },
  relay: { ...root, foes: [...ROOT_PROFILES.relay.foes] },
};
export function rootProfile(seed: number, boss?:FinalBoss): RootProfile {
  if(boss && boss!=="pylon") return boss;
  const mixed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  return ((mixed ^ (mixed >>> 16)) & 1) === 0 ? "shell" : "relay";
}
// Replication and Consensus each expose a choice between physical feedback
// and a trace report. Both listen for throughput across a whole cycle.
export function watchdog(depth: number, partition: string, seed: number) {
  if (depth < 3 || depth > 5) return;
  const report =
    depth === 5
      ? partition==="glass-furnace" || partition==="red-choir" || (partition==="black-pylon" && rootProfile(seed)==="relay")
      : [
          "lantern-chain",
          "bonded-cargo",
          "copy-room",
          "dredger",
          "escrow-kernel",
        ].includes(partition);
  return {
    report,
    locks: [3, 4, 4][depth - 3],
    damage: [4, 6, 6][depth - 3],
    strength: partition==="snapshot-vault" ? 2 : 3,
  };
}
export const SHARED_EVENTS: EventDef[] = [
  {
    id: "locksmith",
    name: "Patch Compiler",
    place: "Build service",
    body: "The compiler has one build window left. It can optimize an instruction already in memory.",
    choices: [
      {
        title: "Compile a patch",
        detail: "Choose one of three cards to patch for 3 e-cash.",
        op: "benchPatch",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "blackbox",
    name: "Sealed Payload",
    place: "Recovery cache",
    body: "An abandoned session left a readable instruction inside a sealed payload. A broker has posted a bid.",
    choices: [
      {
        title: "Import the instruction",
        detail: "Install the recovered card shown below.",
        op: "recoverCard",
      },
      {
        title: "Sell the payload",
        detail: "Earn 4 e-cash.",
        op: "sellBox",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "diver",
    name: "Index Snapshot",
    place: "Memory service",
    body: "A snapshot exposes two expired seals in the next partition. The index charges per read.",
    choices: [
      {
        title: "Resolve the snapshot",
        detail: "Pay 3 e-cash. Begin the next layer with 2 locks open.",
        op: "mapping",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "warm-cup",
    name: "Idle Thread",
    place: "Scheduler",
    body: "A thread has gone quiet. Its idle cycles can cool your neural link or prefetch an instruction.",
    choices: [
      {
        title: "Cool the link",
        detail: "Recover 3 Strain.",
        op: "heal3",
      },
      {
        title: "Prefetch",
        detail: "Draw 1 extra card at the next layer’s opening.",
        op: "scout",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "odd-fare",
    name: "Metered Channel",
    place: "Exchange protocol",
    body: "A private feed offers a signature routine. The receipt includes a confirmed location sample. Its traffic metadata also has a buyer.",
    choices: [
      {
        title: "Accept the receipt",
        detail: "Gain 1 confirmed ping and a rare card for your class.",
        op: "rarePing",
      },
      {
        title: "Sell the metadata",
        detail: "Gain 4 e-cash and 2 Trace.",
        op: "sellBearing",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "empty-chair",
    name: "Stale Witness",
    place: "Correlation cache",
    body: "A witness record persists after its source has expired. Breaking the association sends feedback through your link.",
    choices: [
      {
        title: "Invalidate the witness",
        detail: "Take 3 Strain to remove 1 confirmed ping.",
        op: "clearPing",
      },
      {
        title: "Flush partial samples",
        detail: "Remove up to 2 Trace.",
        op: "scrub",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "spare-lead",
    name: "Runtime Lease",
    place: "Driver service",
    body: "A suspended process releases its allocation. A recovery image of your last spent Driver is still addressable.",
    choices: [
      {
        title: "Extend a lease",
        detail: "Give one installed Driver 2 Runtime or 2 Charges.",
        op: "runtime",
      },
      {
        title: "Restore from image",
        detail:
          "Pay 2 e-cash to return your most recently spent Driver to your deck.",
        op: "reboot",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "lost-property",
    name: "Orphan Block",
    place: "Allocation table",
    body: "An orphan block can absorb a discarded instruction. The allocator records the write, or pays you to reclaim the block in the next partition.",
    choices: [
      {
        title: "Discard an instruction",
        detail: "Choose a card to remove. Gain 2 Trace.",
        op: "cutTrace",
      },
      {
        title: "Reserve reclamation",
        detail: "The next layer pays 5 extra e-cash if you clear it.",
        op: "voucher",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "low-ceiling",
    name: "Compression Fault",
    place: "Telemetry service",
    body: "Two streams share one compressed block. You can discard position samples at a cost to your link, or let telemetry run while the link recovers.",
    choices: [
      {
        title: "Drop the samples",
        detail: "Take 2 Strain to remove up to 4 Trace.",
        op: "burnTrace",
      },
      {
        title: "Stabilize the link",
        detail: "Heal 2 Strain. Gain 2 Trace.",
        op: "heal2trace",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "spare-seat",
    name: "Unused Context",
    place: "Session scheduler",
    body: "A dormant session has spare capacity. Assign it to link recovery or use its empty profile as cover.",
    choices: [
      {
        title: "Recover bandwidth",
        detail: "Recover 3 Strain.",
        op: "heal3",
      },
      {
        title: "Borrow the profile",
        detail: "Begin the next layer with 4 extra Mask.",
        op: "quiet",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "rain-test",
    name: "Parity Check",
    place: "Diagnostic process",
    body: "A diagnostic offers one clean allocation. Feed it to a running Driver or reserve it for incoming feedback.",
    choices: [
      {
        title: "Extend Runtime",
        detail: "Give one installed Driver 2 Runtime or 2 Charges.",
        op: "runtime",
      },
      {
        title: "Seed Buffer",
        detail: "Begin the next layer with 4 extra Buffer.",
        op: "buffer",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "small-print",
    name: "Retention Clause",
    place: "Policy service",
    body: "A broker pays for processing a bulky record. Its retention policy also permits one logged deletion from your program.",
    choices: [
      {
        title: "Process the record",
        detail: "Earn 6 e-cash. Take 2 Strain from feedback.",
        op: "manifest",
      },
      {
        title: "Log a deletion",
        detail: "Choose a card to remove. Gain 2 Trace.",
        op: "cutTrace",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
  {
    id: "window-light",
    name: "Recovery Window",
    place: "Link monitor",
    body: "The public recovery channel samples your position. A metered private channel keeps telemetry closed.",
    choices: [
      {
        title: "Use public recovery",
        detail: "Heal 2 Strain. Gain 2 Trace.",
        op: "heal2trace",
      },
      {
        title: "Use private recovery",
        detail: "Pay 4 e-cash to recover 4 Strain.",
        op: "clinic",
      },
      {
        title: "Close channel",
        detail: "Continue without a change.",
        op: "leave",
      },
    ],
  },
];

export const EVENTS:EventDef[] = [
  ...SHARED_EVENTS,
  ...jobs.map(job=>({...job,choices:[
    ...job.choices,
    {title:"Close channel",detail:"Continue without a contact.",op:"leave"},
  ]})),
];
