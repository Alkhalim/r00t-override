export interface NodeDef {
  id: string;
  name: string;
  place: string;
  brief: string;
  gate: number;
  foes: string[];
  hazard?: string;
  bonus?: "bounty" | "rest";
}

export interface EventDef {
  id: string;
  name: string;
  place: string;
  body: string;
  choices: { title: string; detail: string; op: string }[];
}

// Each row is a depth. The runner visits one node per row.
export const NODES: NodeDef[][] = [
  [
    {
      id: "bell-buoy",
      name: "Bell Buoy",
      place: "Lagoon entrance",
      brief:
        "The pilots agree to share the channel soundings. One condition: the unlisted landing stays off Meridian’s chart.",
      gate: 4,
      foes: ["sentry"],
    },
    {
      id: "ticket-window",
      name: "Ticket Window",
      place: "Ferry office",
      brief:
        "A pilot slips you the tide sheet through a shutter. The next printed copy will carry Meridian’s stamp.",
      gate: 4,
      foes: ["uplink"],
    },
  ],
  [
    {
      id: "pump-gallery",
      name: "Pump Gallery",
      place: "Tidal sluice",
      brief:
        "The water rises past a line of blue paint. The pump station has its own reading of the tide and a stubborn little guard.",
      gate: 5,
      foes: ["bulwark", "sentry"],
      bonus: "bounty",
    },
    {
      id: "witness-buoy",
      name: "Witness Buoy",
      place: "East channel",
      brief:
        "A buoy has logged the ferry’s draft. Two lights blink on its mast: one for a sighting, one for a report.",
      gate: 5,
      foes: ["spotter", "uplink"],
    },
    {
      id: "dispensary",
      name: "Dispensary Float",
      place: "Mobile clinic",
      brief:
        "A medic will cool your neural contacts if you bring the supply skiff onto her chart. A toll daemon still owns the berth.",
      gate: 5,
      foes: ["leech", "sentry"],
      bonus: "rest",
    },
  ],
  [
    {
      id: "drydock-spine",
      name: "Drydock Spine",
      place: "Old repair berth",
      brief:
        "Under a welding blanket, an old yard console still carries a working copy of the channel plan. Its load meter is climbing.",
      gate: 6,
      foes: ["coil", "leech", "sentry"],
      bonus: "bounty",
    },
    {
      id: "carbon-archive",
      name: "Carbon Archive",
      place: "Harbour records",
      brief:
        "A clerk kept both versions of the survey. Her marginal notes are in the archive drawer with the closing timer.",
      gate: 6,
      foes: ["ledger", "warden", "fork"],
      hazard: "shutter",
    },
    {
      id: "net-loft",
      name: "Net Loft",
      place: "Salt warehouse",
      brief:
        "The net menders rent their roof to a Meridian antenna. Rent is four months overdue. They have a spare key to the service hatch.",
      gate: 6,
      foes: ["reaper", "uplink"],
    },
  ],
  [
    {
      id: "lantern-chain",
      name: "Lantern Chain",
      place: "Outer moorings",
      brief:
        "Each lantern repeats the last one’s bearing. A single icon in the pilot’s display becomes a chain stretching across the water.",
      gate: 7,
      foes: ["fork", "mirror"],
    },
    {
      id: "inspection-pier",
      name: "Inspection Pier",
      place: "Customs float",
      brief:
        "The ferry passes under an empty inspection booth. The booth sends Meridian a neat little report anyway.",
      gate: 7,
      foes: ["reaper", "spotter", "uplink"],
      bonus: "bounty",
    },
    {
      id: "bonded-cargo",
      name: "Bonded Cargo",
      place: "Freight lighter",
      brief:
        "The pilot knows which crate holds the authentic sounding sheet. Its seal calls the harbour office every time the tide changes.",
      gate: 7,
      foes: ["mirror", "ledger", "uplink"],
      hazard: "shutter",
    },
  ],
  [
    {
      id: "copy-room",
      name: "Copy Room",
      place: "Meridian chart office",
      brief:
        "Two versions of the route wait for a signature. The pilots’ copy ends at open water. The office copy adds a landing.",
      gate: 8,
      foes: ["mirror", "ledger", "warden"],
      hazard: "shutter",
    },
    {
      id: "breakwater-bus",
      name: "Breakwater Bus",
      place: "Pylon service quay",
      brief:
        "Someone has marked the dry rungs on the pylon ladder in yellow. The lowest mark is underwater now.",
      gate: 8,
      foes: ["bulwark", "coil", "reaper"],
      bonus: "rest",
    },
    {
      id: "dredger",
      name: "Sunken Dredger",
      place: "North approach",
      brief:
        "The wreck still reports its position twice a shift. A salvage crew will pay for a route wide enough to lift its bucket chain.",
      gate: 8,
      foes: ["warden", "leech", "spotter"],
      bonus: "bounty",
    },
  ],
  [
    {
      id: "black-pylon",
      name: "Black Pylon",
      place: "Meridian root",
      brief:
        "The courier is waiting for one blue stamp. Certify the open channel and leave the last few metres in the pilots’ hands.",
      gate: 9,
      foes: ["pylon", "spotter", "uplink"],
    },
  ],
];

const leave = () => ({
  title: "Keep moving",
  detail: "Continue without a change.",
  op: "leave",
});

export const EVENTS: EventDef[] = [
  {
    id: "warm-cup",
    name: "A Cup in Both Hands",
    place: "Pilot station",
    body: "The pilot takes one look at your hands and turns your cup so you can hold it by the rim. She has a spare tide chart, too.",
    choices: [
      { title: "Sit with the pilot", detail: "Recover 3 Strain.", op: "heal3" },
      {
        title: "Take the tide chart",
        detail: "Draw 1 extra card at the next node’s opening.",
        op: "scout",
      },
      leave(),
    ],
  },
  {
    id: "odd-fare",
    name: "The Fare Collector",
    place: "Floating market",
    body: "A broker has a piece of software meant for your rig. For payment she wants a confirmed position fix, with your name on it.",
    choices: [
      {
        title: "Pay in coordinates",
        detail: "Gain 1 confirmed ping and a rare card for your class.",
        op: "rarePing",
      },
      {
        title: "Buy the cheap patch",
        detail: "Take 1 Strain to upgrade a random unpatched card.",
        op: "patchStrain",
      },
      leave(),
    ],
  },
  {
    id: "empty-chair",
    name: "An Empty Chair",
    place: "Shift office",
    body: "A Meridian specialist left her chair spinning. Her console has one confirmed sighting open for review. The rig hums against your teeth.",
    choices: [
      {
        title: "Dispute a sighting",
        detail: "Take 3 Strain to remove 1 confirmed ping.",
        op: "clearPing",
      },
      {
        title: "Clear the rough notes",
        detail: "Remove up to 2 partial Trace.",
        op: "scrub",
      },
      leave(),
    ],
  },
  {
    id: "spare-lead",
    name: "Spare Lead",
    place: "Service launch",
    body: "The mechanic offers you a plug from her charging board. One socket is regulated. The other has a handwritten warning.",
    choices: [
      {
        title: "Use the clean socket",
        detail: "Add 2 Runtime to one installed Driver.",
        op: "runtime",
      },
      {
        title: "Try the marked socket",
        detail: "Take 1 Strain to upgrade a random unpatched card.",
        op: "patchStrain",
      },
      leave(),
    ],
  },
  {
    id: "lost-property",
    name: "Lost Property",
    place: "Freight shed",
    body: "A tariff inspector offers to take an instruction off your hands. He insists on writing a receipt for absolutely everything.",
    choices: [
      {
        title: "Surrender a card",
        detail: "Choose a card to remove. Gain 2 partial Trace.",
        op: "cutTrace",
      },
      {
        title: "Read his freight chart",
        detail: "Draw 1 extra card at the next node’s opening.",
        op: "scout",
      },
      leave(),
    ],
  },
  {
    id: "low-ceiling",
    name: "Under the Arch",
    place: "Stone bridge",
    body: "For a moment the stone cuts off the pylon’s view. The runner on the tiller can hold the launch here, but the rig will strain to keep contact.",
    choices: [
      {
        title: "Stay in the shadow",
        detail: "Take 2 Strain to remove up to 4 partial Trace.",
        op: "burnTrace",
      },
      {
        title: "Catch your breath",
        detail: "Recover 2 Strain. Gain 2 partial Trace.",
        op: "heal2trace",
      },
      leave(),
    ],
  },
  {
    id: "spare-seat",
    name: "The Relief Pilot",
    place: "Lagoon crossing",
    body: "A relief pilot boards with a dry jacket and a dead colleague’s credentials. He offers the jacket without asking who you are.",
    choices: [
      { title: "Take the break", detail: "Recover 3 Strain.", op: "heal3" },
      {
        title: "Borrow the credentials",
        detail: "Take 3 Strain to remove 1 confirmed ping.",
        op: "clearPing",
      },
      leave(),
    ],
  },
  {
    id: "rain-test",
    name: "Rain Test",
    place: "Covered slipway",
    body: "A woman repairing a roof has hung old Mesh boards under the leaks. Against all good sense, one of them is still ticking.",
    choices: [
      {
        title: "Salvage its clock",
        detail: "Add 2 Runtime to one installed Driver.",
        op: "runtime",
      },
      {
        title: "Read the loose contacts",
        detail: "Remove up to 2 partial Trace.",
        op: "scrub",
      },
      leave(),
    ],
  },
  {
    id: "small-print",
    name: "The Small Print",
    place: "Meridian tender",
    body: "A contractor will license you one rare instruction. The receipt includes a single use of your location, payable immediately.",
    choices: [
      {
        title: "Sign the receipt",
        detail: "Gain 1 confirmed ping and a rare card for your class.",
        op: "rarePing",
      },
      {
        title: "Return a license",
        detail: "Choose a card to remove. Gain 2 partial Trace.",
        op: "cutTrace",
      },
      leave(),
    ],
  },
  {
    id: "window-light",
    name: "Light in the Window",
    place: "Waterfront dispensary",
    body: "The dispensary light is visible from the pylon. Inside, a nurse has set out clean contacts, pain relief, and a patched extension lead.",
    choices: [
      {
        title: "Let her tend the burns",
        detail: "Recover 2 Strain. Gain 2 partial Trace.",
        op: "heal2trace",
      },
      {
        title: "Tune the contacts",
        detail: "Take 1 Strain to upgrade a random unpatched card.",
        op: "patchStrain",
      },
      leave(),
    ],
  },
];
