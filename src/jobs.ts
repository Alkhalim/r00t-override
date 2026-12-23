import type { RunnerId } from "./content.ts";
import type { EventDef } from "./missions.ts";

// The workshop sells a single-use bundle. All bundles apply when entering Root.
export const support = {
  breach: "Open 1 Lock and gain 2 Buffer.",
  covert: "Open 1 Lock and gain 2 Mask.",
  escort: "Draw 1 extra card and gain 2 Buffer.",
  signal: "Draw 1 extra card and gain 2 Mask.",
};
export type Backup = keyof typeof support;
type Pick = EventDef["choices"][number] & { message:string; contact:string; backup:Backup };
type Job = Omit<EventDef,"choices"> & {runner:RunnerId; choices:Pick[]};
function path(title:string, op:string, detail:string, message:string, contact:string, backup:Backup):Pick {
  return {title,op,detail,message,contact,backup};
}

export const jobs:Job[] = [
  {id:"tower-ledger", runner:"corpo", name:"The missing shift", place:"Tower Nine · Payroll",
    body:"The cleaners clocked in. Payroll says they never left the lift. The night supervisor offers you his account for six minutes.",
    choices:[
      path("File for back pay","voucher","Earn 5 extra e-cash when you clear the next layer.",
        "The cleaners got paid. They’ve wedged a service door open for us. Now get the debt off their books.","Service key","breach"),
      path("Erase the camera log","cutTrace","Remove one card. Gain 2 Trace.",
        "The supervisor walked out clean. His badge still works on the executive floor. We can reach the original contracts.","Executive pass","covert"),
    ]},
  {id:"strike-fund", runner:"corpo", name:"The strike fund", place:"Tower Nine · Escrow",
    body:"Meridian froze the union account. The treasurer has one valid signature left. She’ll spend it if you can put it to work.",
    choices:[
      path("Unlock the petty cash","sellBox","Gain 4 e-cash.",
        "The pickets have food for another night. They’ve sent the freight lift up. The contracts are one floor higher.","Lift override","escort"),
      path("Forge an audit notice","quiet","Gain 4 Mask at the start of the next layer.",
        "The board is shredding its paper trail. Our auditor copied the loan book before they got to it. Only Root can void it.","Audit seal","covert"),
    ]},
  {id:"open-mic", runner:"underground", name:"One live mic", place:"East district · Radio booth",
    body:"A teenager has found a gap in the jammer. She can carry one transmission before Meridian triangulates the booth.",
    choices:[
      path("Broadcast the master key","rarePing","Gain a rare card and 1 confirmed ping.",
        "Half the district copied the key. Even the police radios are playing our station. Kill the jammer before they retune.","Pirate key","covert"),
      path("Loop a false location","quiet","Gain 4 Mask at the start of the next layer.",
        "Security just raided an empty lift. The kid is safe on the roof with a spare transmitter. She’s waiting for our signal.","Ghost carrier","signal"),
    ]},
  {id:"dead-air", runner:"underground", name:"The last cassette", place:"West district · Sound archive",
    body:"A police recorder holds the last copy of a banned live set. A basement club wants the music. A pirate engineer wants the recorder.",
    choices:[
      path("Play it at the club","sellBearing","Gain 4 e-cash and 2 Trace.",
        "They know every word. Three hundred voices singing through a concrete floor. The club patched its amps into our channel.","Bass stack","breach"),
      path("Strip the decoder","recoverCard","Recover a program from the recorder.",
        "Our engineer cracked the police band. We can hear the jammer operators swapping shifts. That’s our window.","Band splitter","escort"),
    ]},
  {id:"ghost-tags", runner:"specops", name:"Roll call", place:"Field network · Personnel",
    body:"Your old spotter is still wearing a live squad tag. Meridian is using the tag to train its hunter drones.",
    choices:[
      path("Pull him off the grid","burnTrace","Remove up to 4 Trace. Take 2 Strain.",
        "The spotter’s tag went dark. He’s on the roof counting drones for us. They still have the rest of the squad marked.","Spotter feed","signal"),
      path("Feed them decoy tags","buffer","Gain 4 Buffer at the start of the next layer.",
        "The drones are tracking a bag of tags on a night train. Your squad has six minutes to get clear of the launch site.","Decoy squad","breach"),
    ]},
  {id:"hunter-uplink", runner:"specops", name:"Grounded hunter", place:"Drone hangar · Telemetry",
    body:"One hunter is still in its charging cradle. The crew chief can give you its armour or let you ride its targeting link.",
    choices:[
      path("Salvage the plating","buffer","Gain 4 Buffer at the start of the next layer.",
        "The crew chief turned the plating into cover. The squad has reached the perimeter. That kill order still follows them.","Field cover","escort"),
      path("Hijack its optics","patchStrain","Patch a random eligible card. Take 1 Strain.",
        "We’ve got eyes inside the hangar. Your squad just slipped under the cameras. The launch order is still armed.","Hunter optics","covert"),
    ]},
  {id:"spare-lungs", runner:"biohacker", name:"Shared breath", place:"Free clinic · Respiratory ward",
    body:"The ward’s backup lung is running out of power. The night nurse can cycle it through your rig or borrow a battery from the lab.",
    choices:[
      path("Take the load","clearPing","Remove 1 confirmed ping. Take 3 Strain.",
        "The ward is breathing on your pulse. The nurse has a bypass ready. We need Root before your link drops.","Pulse bypass","breach"),
      path("Borrow the battery","heal3","Heal 3 Strain.",
        "The battery held. The nurse is reading to the children again. Midnight is close and their implants are still on the list.","Reserve cell","escort"),
    ]},
  {id:"gene-bank", runner:"biohacker", name:"Counterfeit tissue", place:"Free clinic · Culture bank",
    body:"A lab tech has one vial of licensed tissue left. She can grow a graft for you or print its signature onto the clinic’s network.",
    choices:[
      path("Grow a graft","heal2trace","Heal 2 Strain. Gain 2 Trace.",
        "Your cells took the graft. The lab grew a second one around our uplink. We can reach the shutdown switch through it.","Living relay","signal"),
      path("Print the signature","quiet","Gain 4 Mask at the start of the next layer.",
        "The whole clinic now scans as one licensed patient. The trick lasts until the midnight audit. We need that order revoked.","Tissue key","covert"),
    ]},
];

export function classJob(runner:RunnerId, seed:number) {
  const options=jobs.filter(j=>j.runner===runner);
  const index=Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0;
  return options[(index>>>8)%options.length];
}

export function contactFor(g:{runner:RunnerId;events:string[];jobChoice?:string}) {
  const job=jobs.find(j=>j.id===g.events[1] && j.runner===g.runner);
  const path=job?.choices.find(p=>p.op===g.jobChoice);
  return job && path ? {...path,art:job.id} : undefined;
}

export const updates:Record<RunnerId,string>={
  corpo:"Payroll just went live. Tower Nine is watching the deductions tick up. The original debt contracts are on Root.",
  underground:"I can hear a few voices through the static. The jammer is switching to full power. Get those districts back on air.",
  specops:"Your squad made the perimeter. The hunters are warming up. Get that kill order off Root before launch.",
  biohacker:"The clinic is on backup power. The shutdown order is still queued for midnight. They’re counting on us.",
};
