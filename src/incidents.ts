import type { Game } from "./engine.ts";
import type { RunnerId } from "./content.ts";

export type Incident = readonly [title: string, report: string];
type Pool = Record<RunnerId | "any", Incident[]>;

const traced: Pool = {
  any: [
    ["Window seat", "A smart missile threaded the gap between two tram cars. It came in through your kitchen window."],
    ["Urban renewal", "The cadastral map marked your block as vacant. By the time the demolition train left, it was right."],
    ["Quiet entry", "A Mesh tactical unit cut through the flat above. Your door camera recorded an empty landing for the next six hours."],
    ["Live wire", "The district substation sent a phase surge down your service line. The fire stopped at your front door."],
    ["Clean room", "Building control sealed your flat and flooded it with fire suppressant. The alarm went to an empty desk."],
    ["Signed for", "A courier drone asked for a retinal signature. The last image in its delivery log shows you leaning closer."],
    ["High water", "The flood gates opened on your basement relay. The pumps waited until your pulse dropped off the Mesh."],
    ["Pinned location", "An orbital survey laser held your coordinates for eleven seconds. The roof tiles fused into green glass."],
    ["Pest control", "The maintenance swarm came up the drain. Every cutter in it had the same tiny map of your spinal port."],
    ["Right of way", "Your escape tram skipped three stops, switched to a dead siding and kept accelerating."],
    ["Party line", "Meridian auctioned your coordinates on the bounty exchange. Three crews claimed the kill in the same second."],
    ["Emergency descent", "The lift recognised your face and locked the doors. The brakes checked themselves back in at ground level."],
    ["Thermal audit", "A municipal heat lance followed the glow of your deck through two walls. The neighbour’s smart meter billed them for it."],
    ["Night service", "An ambulance arrived before you called. The medics brought a portable organ exchange and no resuscitation kit."],
  ],
  corpo: [
    ["Exit interview", "Your access badge called executive security. The board signed off on your termination while you were still in the chair."],
    ["Asset recovery", "A company drone collected the leased cortex in your skull. Payroll charged the extraction to your estate."],
    ["Corner office", "Facilities cleared the executive floor and vented your office through the smart glass. Forty storeys of city lights went past."],
  ],
  underground: [
    ["Dead drop", "Your pirate relay sold the address behind your alias to settle its hosting bill. The collection crew took the stairs."],
    ["House edge", "The local betting ring opened a market on your survival. A syndicate sniper made sure the favourite lost."],
    ["Last broadcast", "The pirate station carried your signal one song too long. A hunter drone rode it all the way back to the booth."],
  ],
  specops: [
    ["Blue on blue", "Meridian rewrote your squad beacon as a hostile designator. Your own overwatch drone took the shot."],
    ["Recall order", "A retired command key woke the disposal charge inside your field rig. Your unit had been disbanded for nine years."],
    ["Clear sector", "Your old breach team still knew the safehouse layout. The flash charge came through the armoured wall behind you."],
  ],
  biohacker: [
    ["Cold chain", "A patent enforcement team followed your graft signature home. The culture survived the trip back to the lab."],
    ["Spoiled batch", "The lab traced the serial number of your lung graft. A remote sterilisation order reached it before you could disconnect."],
    ["Quarantine", "A containment van sealed the clinic from outside. Your modified cells were the only life signs the sweep was ordered to erase."],
  ],
};

const burned: Pool = {
  any: [
    ["Flatline", "Your heart tried to follow the clock of the overdriven bus. The rhythm broke and never came back."],
    ["White matter", "A feedback spike crossed the cortical bridge. The trauma scan found no surviving activity on either side."],
    ["Pressure loss", "The pressure regulator jammed open. By the time the rig reported internal bleeding, your circulation had collapsed."],
    ["Common ground", "A short in the implant rail put every internal aug on the same live circuit. The breakers were outside your body."],
    ["Manual breathing", "The last interrupt overwrote the reflex that kept you breathing. You were still inside the Mesh when the oxygen ran out."],
    ["Heat soak", "Your neural coolant boiled in the return line. The temperature sensor kept reporting a pleasant twenty degrees."],
    ["Zero reserve", "Your adrenal pump emptied its entire emergency cartridge in a single beat. The next beat never came."],
    ["Ghost limb", "Motor feedback locked every muscle at once. The emergency release needed two fingers and a thumb."],
    ["Checksum error", "Your memory prosthesis restored a clean copy of you. It was missing the part that ran the brainstem."],
    ["Silent alarm", "A vessel ruptured behind your optical jack. The visual cortex went dark before you could read the warning."],
    ["Sleep mode", "The pain governor kept raising the anaesthetic dose to match the feedback. It never received a stop signal."],
    ["Split second", "Your two hemispheres lost synchronisation. The seizure outlasted the battery in the crash cart."],
    ["False positive", "The blood filter mistook oxygenated cells for contaminated packets. It was exceptionally fast."],
    ["Black ice", "The spinal heat sink froze solid against the cord. Your breathing stopped halfway through the disconnect tone."],
  ],
  corpo: [
    ["Terms of service", "The executive safety implant requested permission to restart your heart. Your benefits had expired at midnight."],
    ["Hard deadline", "The compliance chip kept you conscious through three successive strokes. The meeting reminder arrived on time."],
    ["Golden parachute", "Your backup cortex tried to take over. Both halves demanded administrator rights as your organs shut down."],
  ],
  underground: [
    ["Double or nothing", "The reroll board pulled its last charge from your cardiac assist. The new number was perfect."],
    ["Grey market", "The fuse in your street-built deck was a strip of copper foil. Your optic nerves gave out first."],
    ["Borrowed time", "Three second-hand stimulators shared a counterfeit safety certificate. All three fired into the same nerve."],
  ],
  specops: [
    ["Combat ready", "The combat harness read feedback as a spinal injury. It tightened its stabilisers until your chest could no longer expand."],
    ["Last stand", "Your field implant kept pouring stimulants into a failing heart. Mission control read the spike as a recovery."],
    ["Friendly fire", "The targeting coprocessor vented its heat into your visual cortex. The thermal damage reached your brainstem in seconds."],
  ],
  biohacker: [
    ["Runaway culture", "The repair colony kept growing after it sealed the wound. In minutes it had closed the artery too."],
    ["Host rejected", "The grafts voted your original tissue out of the immune registry. Your heart was the first organ targeted."],
    ["Second pulse", "Your auxiliary heart fell half a beat behind the original. The opposing pressure waves tore the bypass apart."],
  ],
};

// Local hash keeps reopened saves consistent and never advances the combat RNG.
export function incident(g: Pick<Game, "runner" | "seed" | "pings">): Incident {
  const pool = g.pings >= 3 ? traced : burned;
  let n = g.seed >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  n = (n ^ (n >>> 16)) >>> 0;
  const choices = n % 3 === 0 ? pool[g.runner] : pool.any;
  return choices[Math.floor(n / 3) % choices.length];
}

// The artwork slug is also the persistent gallery key.
export const sceneId = (title:string) =>
  title === "False positive" ? "dry-dock" : title.toLowerCase().replaceAll(" ", "-");
export function incidentFile(title:string) {
  return "./art/incidents/" + sceneId(title) + ".webp";
}

export type VictoryMethod = "offline" | "gate";

// Match the board verdict even when a single command both kills and opens locks.
export const victoryMethod = (g: Pick<Game,"gate">): VictoryMethod =>
  g.gate <= 0 ? "gate" : "offline";

export const briefings: Record<RunnerId, string> = {
  corpo: "Meridian takes every cent Tower Nine earns to service a debt that never shrinks. Get into Root and tear up those contracts before payroll.",
  underground: "Meridian jammed every independent station in the city. Get through to Root and put the districts back on air before curfew.",
  specops: "Meridian put your old squad on the kill list. The hunter drones launch at dawn. Reach Root and get your people out.",
  biohacker: "At midnight Meridian switches off every unlicensed implant. Half the clinic is breathing through borrowed lungs. Stop that order at Root.",
};

export const victories: Record<RunnerId, Record<VictoryMethod, Incident>> = {
  corpo: {
    offline: ["Last move", "Root falls. Meridian’s debt portfolio goes to auction. You admit a single bidder. For one e-cash, the workers of Tower Nine buy back their lives."],
    gate: ["Fine print", "You slip one clause under Meridian’s seal. Every hour worked counts as a repayment. By payday, Meridian owes Tower Nine twelve years of back pay."],
  },
  underground: {
    offline: ["Open frequency", "You wire your rooftop mixer into the dead jammer. A voice breaks through from the east district. By curfew, the whole city is singing the chorus."],
    gate: ["Follow the paint", "Your patch turns every streetlight into a relay. Wherever the painted microphones glow, anyone can speak to the city. Meridian’s scanners hear only the hum of lamps."],
  },
  specops: {
    offline: ["Blind spot", "The command tower goes blind. A dozen hunter drones drop onto the concrete. Your squad walks home between the wrecks."],
    gate: ["Green corridor", "One signed amendment turns the kill order into an extraction order. The checkpoints go green. Meridian’s own drones escort your squad to safety."],
  },
  biohacker: {
    offline: ["Second spring", "Your culture blooms in the wreckage of Root. Every graft grows its own power supply. Midnight passes. The clinic keeps breathing."],
    gate: ["Borrowed prints", "You grow a surgeon’s fingerprint for one perfect second. The last licence clears as the print dissolves. Nobody in the ward even wakes up."],
  },
};

export function endingScene(g: Pick<Game,"phase"|"gate"|"runner"|"seed"|"pings">):Incident {
  return g.phase === "won" ? victories[g.runner][victoryMethod(g)] : incident(g);
}

export type EndingKind = VictoryMethod | "trace" | "strain";
export interface GalleryEntry {
  id: string;
  kind: EndingKind;
  runner: RunnerId | "any";
  scene: Incident;
}

function catalogue() {
  const entries: GalleryEntry[] = [];
  function add(scene:Incident, kind:EndingKind, runner:GalleryEntry["runner"]) {
    entries.push({id:sceneId(scene[0]), scene, kind, runner});
  }
  const classes = Object.keys(victories) as RunnerId[];
  for (const runner of classes) {
    add(victories[runner].offline,"offline",runner);
    add(victories[runner].gate,"gate",runner);
  }
  for (const [kind,pool] of [["trace",traced],["strain",burned]] as const) {
    for (const scene of pool.any) add(scene,kind,"any");
    for (const runner of classes) for (const scene of pool[runner]) add(scene,kind,runner);
  }
  return entries;
}
export const gallery = catalogue();
