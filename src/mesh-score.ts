import type {ScoreBar} from "./score.ts";

type Cell = readonly [onset:number, pitch:number, duration:number, accent?:number];
type Phrase = readonly Cell[];
type Voice = Parameters<ScoreBar["note"]>[0];

// The lower floors. Each row is a chord, a foreground phrase, and
// (occasionally) a separate answer in the lower octave. Numbers in
// the form are rows. The order and duration of returns vary by room.
// The meter the player hears lives in the rhythm sections below.
type Episode = readonly [bass:number, tune:Phrase, reply?:Phrase];
type Room = {
  lead:Voice; answer:Voice; color:Voice; swing:number;
  lines:Episode[]; form:number[]; rests:number[];
};
const rooms = {
  // A falling fourth, answered by a rise a whole tone short of home.
  // Leave the last F# hanging over D before the rhythm starts again.
  ingress:{
    lead:"wire",answer:"reed",color:"pad",swing:.19,
    lines:[
      [0,[[2,7,5],[7,2,1.8,.78],[10,3,6]]],
      [0,[[1,2,4.2],[6,-5,4.6,.7]],[[10,3,2],[13,5,3]]],
      [-4,[[2,7,4],[7,3,2],[10,0,6]]],
      [-2,[],[[1,5,4],[6,2,3],[10,-2,4.5]]],
      [3,[[0,10,7],[7,7,1.8],[10,5,3.8],[14,3,3]]],
      [5,[[3,0,5],[11,3,3],[14,2,2]]],
      [-4,[[0,0,10]],[[8,7,3],[12,3,6]]],
      [-5,[[2,2,6],[9,-1,4.5,.71]]],
      [0,[],[[0,7,5],[5,2,1.9],[8,3,4]]],
      [-4,[[3,3,3],[7,2,3],[11,0,7]]],
    ],
    form:[0,1,2,3,0,1,4,5,6,7,8,3,2,3,4,5,0,1,2,9],rests:[3,9,10,19],
  },
  // Back-and-forth clipped syllables. In the B section two voices
  // trade identities, playing the same five pitches across the bar.
  identity:{
    lead:"tine",answer:"wire",color:"vocal",swing:.085,
    lines:[
      [0,[[3,0,2],[6,3,1.6],[11,7,3.4],[14,5,1.8,.63]]],
      [-5,[[0,2,5.7]],[[6,7,1.8],[9,5,1.2],[12,2,3.3]]],
      [0,[[3,0,2],[6,3,1.6],[11,7,2],[14,10,3]]],
      [5,[[2,8,6],[10,5,4]],[[14,3,2]]],
      [-4,[],[[3,0,2],[6,3,1.6],[11,7,3],[14,5,1.8]]],
      [-2,[[6,7,1.8],[9,5,1.2],[12,2,3.3]],[[0,2,5.7]]],
      [3,[[0,3,8.5],[10,2,3],[14,0,1.9]]],
      [-5,[[0,-5,5]],[[6,2,1.8],[9,-1,5]]],
      [0,[[0,0,10]],[[12,3,2],[14,5,2]]],
    ],
    form:[0,1,2,3,0,1,4,5,6,7,4,5,2,3,6,7,8,1],rests:[5,9,16],
  },
  // Distant suspended line over a descending foundation in 12/8.
  memory:{
    lead:"reed",answer:"chime",color:"choir",swing:0,
    lines:[
      [0,[[0,7,8],[9.33,10,2.4],[12,7,6]]],
      [-2,[[2.67,5,5],[8,2,9]],[[12,10,1.9],[14.67,7,3]]],
      [-4,[[1.33,3,8.9],[10.67,2,2],[13.33,0,4]]],
      [-4,[],[[2.67,7,4],[8,3,3],[12,0,7]]],
      [0,[[0,7,8],[9.33,10,2.4],[12,12,6]]],
      [3,[[2.67,10,9],[12,7,4]]],
      [5,[[0,8,5],[5.33,7,2.4],[8,5,8]]],
      [-5,[[0,2,8.3],[10.67,-1,5]]],
      [0,[[0,0,13]],[[8,7,2.4],[10.67,10,5]]],
      [-2,[],[[0,5,2.4],[2.67,2,5],[8,-2,4]]],
    ],
    form:[0,1,2,3,4,5,6,7,8,9,2,3,6,7,0,1,2,3,4,5,6,7,8,3],rests:[3,8,9,13,23],
  },
  // A vote that never resolves. The off-axis fifth beat is gradually
  // absorbed into the downbeat, then displaced by a flat second.
  consensus:{
    lead:"brass",answer:"arc",color:"reed",swing:.025,
    lines:[
      [0,[[0,0,2.7],[5,0,2.7],[10,7,4],[14,3,2]]],
      [1,[[0,1,5.8]],[[5,5,2],[10,1,2],[14,-4,2]]],
      [0,[[0,0,2.7],[5,0,2.7],[10,3,2],[12,7,3]]],
      [-2,[[0,5,3.3],[5,2,3],[10,-2,5]]],
      [-4,[],[[0,8,5],[5,7,5],[10,3,5]]],
      [1,[[5,8,5.8],[12,5,4]]],
      [0,[[0,7,9],[10,0,4]]],
      [1,[[0,1,4]],[[5,5,3],[10,1,3]]],
    ],
    form:[0,1,2,3,0,1,4,5,6,7,2,3,4,5,6,7],rests:[3,7,8,15],
  },
  // Three low blows. The horn eventually supplies a long fourth.
  arbiter:{
    lead:"brass",answer:"reed",color:"pad",swing:.035,
    lines:[
      [0,[[0,-5,2],[3,0,3],[7,1,6.6]]],
      [0,[[0,0,8]],[[7,7,3],[11,3,5]]],
      [1,[[0,-4,2],[3,1,3],[7,5,5.6]]],
      [-2,[[0,2,10.5],[11,-2,3.6]]],
      [0,[[0,-5,2],[3,0,3],[7,1,4],[11,7,6]]],
      [1,[[3,8,6],[10,5,4.7]]],
      [-4,[],[[0,7,4],[4,3,6],[11,0,6]]],
      [-5,[[3,2,6],[10,-1,5]]],
      [0,[[0,0,12]],[[11,7,2],[14,3,2]]],
    ],
    form:[0,1,2,3,4,5,6,7,8,6,2,3,0,1,4,5,6,7,8,3],rests:[3,8,9,19],
  },
  // Submerged waltz, three slow pulses against four deep kicks.
  undertow:{
    lead:"mono",answer:"wire",color:"vocal",swing:0,
    lines:[
      [0,[[2,3,3],[5.33,2,2.2],[8,0,9]]],
      [-2,[[2,2,3],[5.33,0,2.2],[8,-2,9]],[[10.67,5,3.7]]],
      [-4,[[2,0,3],[5.33,-2,2.2],[8,-4,7]]],
      [-5,[],[[0,-5,2.2],[2.67,2,5],[8,7,8]]],
      [0,[[2,3,3],[5.33,2,2.2],[8,7,9]]],
      [5,[[2,8,6],[8,5,6]]],
      [-4,[[0,3,10]],[[10.67,0,3],[14,-4,3]]],
      [-5,[[2,2,4],[8,-1,6]]],
      [0,[[0,0,11]],[[10.67,3,3],[14,7,3]]],
    ],
    form:[0,1,2,3,4,5,6,7,8,5,2,3,4,5,6,7,8,3],rests:[3,8,12,17],
  },
  // Oscillating octaves are the clock, answered with an elongated
  // broken descending scale. Take one beat out of the return.
  pendulum:{
    lead:"wire",answer:"tine",color:"pad",swing:0,
    lines:[
      [0,[[0,-12,3],[4,0,3],[8,-11,2],[12,1,5]]],
      [-5,[[2,0,2],[4,-2,5]],[[10,7,3],[14,2,2]]],
      [0,[[0,-12,3],[4,0,3],[8,-9,2],[12,3,5]]],
      [5,[[2,1,3],[6,0,6]],[[12,5,3]]],
      [-4,[[0,8,6],[6,7,4],[12,3,6]]],
      [3,[[4,7,6],[10,3,6]]],
      [1,[[0,1,7]],[[8,8,3],[12,5,3]]],
      [0,[[0,0,6],[8,-12,3],[12,0,3]]],
      [1,[],[[0,8,5],[6,5,5],[12,1,4]]],
    ],
    form:[0,1,2,3,0,1,4,5,6,7,8,0,1,4,5,6,7,8,6],rests:[3,9,10,18],
  },
  votive:{
    lead:"choir",answer:"chime",color:"vocal",swing:.12,
    lines:[
      [0,[[0,7,10],[11,10,5]]],
      [-4,[[0,12,7],[8,7,8]],[[11,3,3],[14,0,3]]],
      [3,[[0,10,7],[8,7,4],[12,5,5]]],
      [-2,[[2,2,11]],[[10,5,4],[14,2,3]]],
      [5,[[0,5,6],[6,8,5],[11,12,6]]],
      [-4,[[2,7,6],[8,3,6]]],
      [0,[[0,0,13]],[[3,7,7],[11,3,5]]],
      [-5,[],[[2,2,7],[10,-1,5]]],
      [3,[[0,7,6],[6,10,5],[11,15,7]]],
      [-2,[[3,14,7],[10,10,5]]],
    ],
    form:[0,1,2,3,4,5,6,7,0,1,8,9,4,5,6,7,6,7],rests:[0,6,7,15],
  },
  // Shrinking pitch space against a clipped low synth.
  clamp:{
    lead:"drive",answer:"wire",color:"reed",swing:.076,
    lines:[
      [0,[[0,-12,1.3],[2,-12,3.2],[7,-5,4],[12,-6,3]]],
      [0,[[0,-9,4],[5,-11,2],[8,-12,4]],[[10,7,2],[13,3,3]]],
      [-2,[[0,-14,1.3],[2,-14,3.2],[7,-7,4],[12,-10,3]]],
      [0,[[0,-12,3.3]],[[4,7,3],[8,3,3],[12,0,4]]],
      [-4,[],[[0,0,3],[3,3,3],[7,7,6]]],
      [1,[[0,-11,2],[3,-11,2],[6,-11,2],[9,-11,2],[12,-11,2]]],
      [0,[[0,-12,7.5],[10,-9,3],[14,-5,2]]],
      [1,[[0,-4,4],[7,-7,3],[12,-11,3]]],
    ],
    form:[0,1,2,3,0,1,4,5,6,7,2,3,4,5,0,1,6,7],rests:[3,6,11,12],
  },
  vise:{
    lead:"arc",answer:"brass",color:"pad",swing:.024,
    lines:[
      [0,[[0,3,1.8],[3,7,1.8],[6,3,1.8],[9,0,3.6],[14,-2,2]]],
      [3,[[0,3,1.8],[3,7,1.8],[6,10,5.4]],[[12,7,3.8]]],
      [0,[[0,3,1.8],[3,7,1.8],[6,3,1.8],[9,0,5]]],
      [1,[[0,1,6],[6,5,3]],[[10,8,4]]],
      [-2,[[0,5,6],[6,2,3.6],[10,-2,4.8]]],
      [-4,[],[[0,3,2],[3,7,2],[6,3,2],[9,0,5]]],
      [1,[[0,8,6],[6,5,6],[12,1,4]]],
      [0,[[0,0,10]],[[10,3,2],[13,7,2]]],
    ],
    form:[0,1,2,3,0,1,4,4,5,3,5,6,7,3,0,1,2,3,0,1,6,4,7,3],rests:[7,8,12,23],
  },
  // Split pulse. The reply returns as the principal voice when
  // the dotted rhythm crosses from one side to the other.
  purger:{
    lead:"tine",answer:"mono",color:"choir",swing:.127,
    lines:[
      [0,[[2,0,1.5],[4,1,4],[9,-5,3],[13,-6,3]]],
      [0,[[2,-5,3],[5,-9,4],[10,-11,4]],[[13,0,3]]],
      [-5,[],[[2,7,2],[4,10,4],[9,7,3],[13,5,3]]],
      [-4,[[0,3,7],[10,0,4]],[[7,7,3],[11,3,5]]],
      [0,[[2,7,2],[4,10,4],[9,7,3],[13,5,3]]],
      [1,[[2,5,2],[4,8,4],[9,5,3],[13,1,3]]],
      [-2,[[0,2,7],[10,-2,3]],[[4,5,3],[9,2,5]]],
      [0,[[0,0,12]],[[12,-5,2],[14,-2,2]]],
    ],
    form:[0,1,2,3,0,1,5,6,4,5,2,3,4,5,6,7,0,1,2,3,5,6],rests:[2,7,11,15,21],
  },
} satisfies Record<string,Room>;

// Close spacing in the middle voices keeps the bed moving by steps
// even as the sub jumps an octave. The fifth chord gets its leading
// tone only at the end of the bar so a natural seventh can rub past.
const harmony:Record<number,[number,number,number]>={
  0:[19,27,31], 1:[17,25,32], 3:[19,27,34], 5:[20,24,29],
  [-2]:[17,26,34],[-4]:[20,27,36],[-5]:[19,26,31],
};
type Floor = keyof typeof rooms;
export function meshEncounter(c:ScoreBar) {
  const id=c.id as Floor;
  const room:Room=rooms[id];
  if(!room)return;
  const {index,mode,focus,seat,note,kit,wide}=c;
  const {lines,form,rests,swing}=room;
  const m=index%form.length, turn=Math.floor(index/form.length), odd=index%2===1;
  const [r,tune,reply]=lines[form[m]], [low,mid,high]=harmony[r];
  const next=lines[form[(m+1)%form.length]][0];
  const boss=!["ingress","identity","memory","consensus"].includes(id);
  const gate=focus==="gate", attack=focus==="attack";
  const probe=mode==="probe", finish=mode==="finish", danger=mode==="danger";
  const first=index===0, shift=c.modeBar===0 && !first;
  const cut=rests.includes(m) && !shift && !(finish && c.modeBar<3);
  const returning=m>0 && rests.includes(m-1) && !cut;
  const pickUp=rests.includes((m+1)%form.length) && !cut;
  const side=odd?-.46:.46;
  const late=(t:number)=>t+(t%2===1?swing:0);
  const energy=finish?1:danger? .93:probe? .49:.76;
  const stress=danger||finish||c.progress>.7;
  const push=attack||stress||(!probe&&boss);
  const level=energy*(cut? .39:first? .8:1);
  // Trade the statement and its reply on later visits. The more
  // exposed upper voice is saved for the very end of a breach.
  const invert=(turn%2===1 && m<form.length/2) || (gate && m>=form.length/2 && !!reply);
  const lead=invert?room.answer:room.lead;
  const response=invert?room.lead:room.answer;
  const sustain=id==="votive"||id==="memory"||id==="undertow";
  const strike=(t:number,p:number,g=1)=>seat("pulseBow",late(t)+.055,p,2.7,.496*g,.39,0,index+Math.floor(t));
  const drop=(t:number,g=1)=>{
    c.breathe(t);
    kit("kick",t,.49*g*(.5+.5*energy));
  };
  const kicks=(steps:number[])=>steps.forEach((s,j)=>drop(late(s),j===0?1:.87));
  const snare=(t:number,g=1)=>{
    const vol=g*(.4+.6*energy);
    kit("snare",t+.06,.369*vol,-.022,"dry",sustain?31:34);
    kit("tail",t+.14,.215*vol,-.64,"wet",32);
    if(push)kit("tail",t+.19,.196*vol,.65,"wet",34);
  };
  const hats=(steps:number[])=>steps.forEach((t,j)=>{
    if(!probe || j%2===0)kit("hat",late(t)+.034,(j%2? .062:.108)*level,side*.73,"dry",j%2?33:37);
  });
  const machine=(steps:number[],len:number,voice:Voice="pulse",double=false)=>{
    for(const [j,t] of steps.entries()){
      const n=12+(t>=14 && pickUp?next:r);
      const vol=j===0?1:.76;
      note(voice,late(t)+.034,n,len,(voice==="rotor"? .114:.151)*vol*level,.025,"bass");
      if(double&&push)strike(t,n,.83*vol);
    }
  };

  // Pendulum starts with nothing in the centre. The viola doubles
  // the escapement in octaves, then the synth catches up to it.
  const clock=id==="pendulum";
  if(clock && (!cut || first)){
    for(const t of [0,4,8,12]){
      const left=t%8===0, pan=left?-.65:.65;
      kit("rim",t,first? .395:.22,pan,"dry",left?30:37);
      kit("hat",t+.027,first? .117:.068,pan,"dry",left?28:40);
      if(first)seat("viola",t+.04,36+tune[t/4][1],3.05,.54,pan*.59,0,t/4);
    }
    if(first)return;
  }
  if((shift && !probe)||returning||(first && sustain)) {
    if(boss)seat("drum",0,6,9,.397,.05,0,index);
    kit("wash",0,first? .087:.139,-.29,"wet",33);
    if(finish||returning)kit("impact",0,.154,-.04,"wet",32);
  }
  // The downbeat at a new table is deliberately bare. Another player
  // only joins after the first voice has a chance to state the theme.
  if(!(first && !sustain)){
    const start=(cut||returning)?1.05:.1;
    wide("pad",start,mid,15.7,(clock? .051:sustain? .097:.084)*(cut? .71:1),"bed");
    if(!clock)wide(room.color,start+.19,high,16.3,sustain? .075:.06,"wet");
    if(!cut&&!probe)seat("bow",.18,low,15,.258,-.36,.55);
    if(r===-5 && next===0)seat("high",9.94,35,5.75,.28,.35,.32);
  }
  // Almost all of the tune is played by one voice. Longer notes can
  // open into a natural bow or horn instead of always adding layers.
  for(const [j,[t,n,d,v=1]] of tune.entries()){
    const at=late(t)+.024, pitch=36+n;
    const gain=(lead==="brass"||lead==="drive"||lead==="mono"? .147:lead==="wire"? .203:.182)*v;
    note(lead,at,pitch,d,gain,j%2? .073:-.135,lead==="drive"?"dry":"echo");
    if((boss&&d>4.5&&(!probe||sustain)) || (finish&&d>3)) {
      const wind=id==="arbiter"||id==="clamp"||id==="consensus";
      seat(wind?"horn":"high",at+.053,pitch+(wind&&n>=0?-12:0),d*.97,wind? .31:.294,.27,.12);
    }
    if(finish&&j===0&&d>2)wide("arc",at+.087,n+(n>7?36:48),d*.8,.064,"wet");
  }
  if(reply)for(const [t,n,d,v=1] of reply){
    const p=24+n;
    note(response,late(t)+.062,p,d,.171*v,-side,"echo");
    if((sustain||gate)&&d>3)seat("bow",late(t)+.08,p,d,.274,side,.15);
  }
  // Hard cuts and false endings keep the space audible. Even in
  // danger, the pickup gets at least a beat to itself.
  const sub=c.key+r<25?r+12:r;
  if(cut){
    if(!rests.includes(m-1)){
      drop(0,.82);
      note("sub",0,sub,5,.149,0,"bass");
      if(boss)wide("rotor",.07,12+r,3.8,.062,"wet");
    }
    if(!rests.includes(m+1)){
      kit("swell",7,.117,-side,"wet",33);
      if(!sustain)note("pulse",late(15),12+next,.72,.101,0,"bass");
    }
    return;
  }
  note("sub",.018,sub,pickUp?10.4:sustain?15.7:13.6,.151,0,"bass");
  if(first && !sustain){
    // State each room's rhythm before bringing in the full kit.
    switch(id){
      case "ingress":
        drop(0);
        wide("rotor",.09,12,5.3,.092,"wet");
        kit("metal",11.09,.076,side,"echo",27);
        break;
      case "identity":
        note("tine",0,19,6,.193,-.29,"echo");
        note("tine",.07,27,5,.149,.38,"wet");
        kit("rim",late(11),.26,-.32,"echo",29);
        break;
      case "consensus":
        for(const t of [0,5,10]){
          drop(late(t),.84);
          strike(t,12,t===0?1:.75);
        }
        break;
      case "arbiter":
        seat("drum",0,4,9,.61,.09);
        seat("bone",0,7,3,.43,-.32);
        seat("bone",3,12,4,.46,-.32);
        seat("horn",7,25,7,.39,.24,.13);
        break;
      case "clamp":
        drop(0);
        for(const t of [0,2,7])seat("iron",t,.5,3,.119,-.31);
        kit("swell",7,.184,.3,"wet",37);
        break;
      case "vise":
        for(const t of [0,3,6,9,14])strike(t,12,.89);
        drop(9);
        break;
      case "purger":
        for(const t of [0,8]){
          drop(t);
          kit("tom",t+1.94,.39,t===0? .35:-.35,"wet",31);
        }
        break;
    }
    return;
  }
  switch(id) {
    case "ingress":
      kicks(odd?[0,5,10,14]:[0,7,10]);
      machine(odd?[0,10,14]:[0,7,10],2.96);
      kit("rim",4.08,.245,-.12,"wet",32);
      if(probe || (odd && !stress))kit("rim",12.06,.312,.08,"dry",35);
      else snare(12,.72);
      if(!probe && !odd)kit("rim",10.85,.111,.24,"dry",29);
      hats([2,3,6,7,9,10,14,15]);
      if(odd)note("drive",late(5),12+r,3,.094*level,.23,"bass");
      break;
    case "identity":
      kicks(odd?[0,6,11]:[0,6,10,14]);snare(8);
      machine([0,3,6,11,14],1.51);
      hats([3,5,6,7,11,13,14]);
      if(!probe)for(const t of [3,11]){
        note("wire",late(t),mid,1.38,.118,-side,"echo");
        note("reed",late(t)+.07,low,1.6,.091,side,"wet");
      }
      break;
    case "memory":
      kicks(odd?[0,5.33,10.67]:[0,6.67,10.67]);snare(8,.74);
      hats([2.67,5.33,9.33,12,13.33,14.67]);
      if(!probe)for(const [j,t] of [2.67,5.33,10.67,13.33].entries())
        note("arc",t,[mid,low,mid,high][j],2,.098*level,j%2? .55:-.55,"echo");
      if(push)machine([0,10.67],4.6,"rotor");
      break;
    case "consensus":
      kicks(odd?[0,5,10,14]:[0,5,10]);snare(8);
      machine([0,5,10],2.67,"drive",true);
      hats([2,4,7,9,12,14,15]);
      if(odd&&push)kit("metal",14.06,.124,.23,"wet",19);
      break;
    case "arbiter":
      kicks(odd?[0,7,11]:[0,3,7,11]);snare(8);
      machine([0,3,7,11],2.02,"pulse",true);
      if(!odd)seat("bone",0,12+r,4,.34,-.43,.04);
      hats([2,3,6,10,11,14]);
      if(push)seat("iron",late(11),-1,4,.082,.48);
      break;
    case "undertow":
      kicks(push?[0,4,8,12]:[0,8]);snare(8,.62);
      hats([1.33,2.67,5.33,6.67,9.33,10.67,13.33,14.67]);
      for(const [j,t] of [0,5.33,10.67].entries()){
        kit("tom",t,.194*level,j===1?-.25:.16,"wet",[29,33,30][j]);
        note("rotor",t+.059,12+r,4.7,.107*level,.08,"bass");
      }
      break;
    case "pendulum":
      kicks(odd?[0,4,10]:[0,6,10,12]);snare(8);
      machine(odd?[0,4,8,12]:[0,4,10,12],2.65);
      for(const t of [0,4,8,12]){
        const left=t%8===0;
        seat("viola",t+.054,left?mid:low,2.8,.356*level,left?-.52:.52,0,t/4+index);
      }
      if(push)hats([2,6,10,14]);
      break;
    case "votive":
      kicks(odd?[0,8,11]:[0,8]);
      seat("drum",8,5,6,.45*level,.26,0,index+1);
      if(push){machine([0,8,11],3.9,"rotor");snare(8,.6)}
      for(const t of [3,7,11,15])note("chime",late(t),t%8===3?mid:high,2.96,.083*level,side,"echo");
      if(!probe)hats([2,6,10,11,14]);
      break;
    case "clamp":
      kicks(odd?[0,5,10,15]:[0,2,7,12]);snare(8);
      hats([1,3,6,7,9,11,14]);
      if(push)for(const t of [0,2,7,10])strike(t,12+r,.91);
      if(odd)wide("rotor",.06,12+r,6,.073,"bass");
      kit("metal",late(7),.092,-side,"wet",23);
      break;
    case "vise":
      kicks(odd?[0,3,6,10,13]:[0,3,6,9,14]);snare(4,.78);snare(12);
      machine(odd?[0,3,6,10,13]:[0,3,6,9,14],1.64,"pulse",true);
      hats([2,4,6,7,10,12,14,15]);
      if(odd&&push)seat("iron",late(13),0,3,.094,-.46);
      break;
    case "purger":
      kicks(odd?[0,5,8,13]:[0,5,8,14]);snare(8);
      machine([0,5,8,13],3.05,"rotor");
      hats([2,5,7,10,13,15]);
      for(const t of [2,10]){
        kit("tom",t,.195*level,-side,"wet",32);
        if(push)kit("tom",t+1.12,.121*level,side,"wet",27);
      }
      break;
  }
  // A circulating treble answer when the player opens locks. In
  // attack it changes into a low pickup that follows the next root.
  if(gate || c.trace>.55){
    const timing=id==="memory"||id==="undertow"?[2.67,6.67,10.67,14.67]:[2,6,10,14];
    for(const [j,t] of timing.entries()) {
      if((!stress&&j%2===0)||(!gate&&j<2))continue;
      note("wire",t+.036,[mid,high,mid,low][j]+12,1.62,.08+.051*c.trace,j%2?-.49:.49,"wet");
    }
  } else if(attack || c.strain>.58){
    if(!sustain)strike(11,12+r,.81);
    note("drive",14.05,12+next,1.63,.092+.041*c.strain,0,"bass");
  }
  if(pickUp&&push)for(const [j,t] of [10,12,13,14].entries())
    kit("tom",late(t),.083+j*.027,side*(j-1.6),"wet",36-j*3);
  if(c.moment==="kill")seat("drum",0,1,7,.38,.16,0,index);
  else if(c.moment==="ping")note("chime",.06,high+12,7,.094,.36,"echo");
  else if(c.moment==="recover")wide("vocal",.04,mid,18,.092,"wet");
}
