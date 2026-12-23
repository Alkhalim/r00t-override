import type {ScoreBar} from "./score.ts";

// The message left on the line. The first three pitches survive both
// endings. The last note depends on who is still there to answer.
type Line = [tick:number, pitch:number, hold:number, touch?:number][];
const call:Line = [[0,26,4.7],[5.55,24,2.1,.86],[8,19,7]];
const reply:Line = [[2.3,22,1.3,.7],[4,24,5.3],[11.3,19,2.6,.74],[14,15,2.3,.68]];
const question:Line = [[0,17,5.8],[6.18,19,1.7],[8,22,4],[12.15,26,2.2],[14.5,24,1.4,.74]];
const held:Line = [[0,23,10],[13,19,2.2,.53]];
const map:Line[]=[
  call, reply, [[0,14,9]], [[9.45,15,2.2],[12,17,3.8]],
  call, [[0,22,7],[8.2,19,3],[11.55,15,3.3]], question, held,
  [[0,26,4.7],[5.5,24,2.1],[8,31,7.8]], [[0,29,4.6],[5.5,27,2],[8,26,5],[14,24,2]],
  [[0,22,9],[10.45,19,2.7],[13.2,17,2.4]], [[0,15,10.5]],
  [[2,19,3.4],[5.55,22,2],[8,26,4.4],[13.6,27,2]],
  [[0,24,7.1],[8,19,7.5]], [[0,17,4.4],[5.55,15,2],[8,14,5.6]], [],
  [[0,31,8],[9.9,27,5.6]], [[0,26,7.5],[8.2,24,3],[11.5,22,4.2]],
  [[0,19,11.4]], [[10.5,15,1.5],[12,19,1.8],[14,22,1.9]],
  call, [[2.3,22,1.3],[4,24,10.7]], [], [[10,14,1.5,.57],[12.6,19,1.6,.64]],
];
// Root under distinct inner voices, kept close enough to hear the suspensions.
const chord={
  f:[0,12,15,19,26], d:[-4,12,15,22,26], e:[-2,10,14,17,24],
  a:[3,10,15,19,24], b:[5,12,17,20,26], c:[7,11,17,19,23],
  fm:[0,12,16,19,26], dm:[-4,12,15,19,24], h:[1,13,17,20,24],
  fs:[0,12,19,24], em:[-2,10,14,17,22],
};
type Chord = keyof typeof chord;
const night:Chord[]=["f","d","e","a", "d","f","b","c", "d","a","e","f",
  "b","d","c","c", "d","e","f","a", "f","d","fs","fs"];
const dawn:Chord[]=["a","em","f","d","b","e","a","a","d","e","f","fm"];
const dark:Chord[]=["fs","h","d","c","f","d","h","fs","fs","fs"];
const open:Line[]=[
  call, [[0,26,6],[6.2,29,1.5],[8,31,7.5]], [[0,27,9],[10.2,26,5]],
  [[0,24,13]], [[0,17,4],[4.3,19,1.4],[6,22,6],[12,26,3.7]],
  [[0,29,7],[8,26,3],[11.5,24,3.7]], [[0,27,11]], [[8,19,4],[12,24,3]],
  call, [[0,17,4],[5.5,19,2],[8,22,6]], [[0,24,11]], []
];
const lost:Line[]=[
  [[0,26,5],[5.55,24,2.1,.8],[8,19,2,.56]], [], [[4,15,5],[10.2,14,4]],
  [[0,11,8]], [[0,14,5],[5.55,12,2.1],[8,7,5]], [], [[0,13,10]],
  [[0,12,9]], [], []
];

function harmony(c:ScoreBar,name:Chord,level:number,space=false){
  const [r,...notes]=chord[name];
  c.note("sub",.08,r,space?7.3:13.6,.158*level,0,"bass");
  if(!space)c.note("rotor",.04,12+r,6.45,.05*level,.16,"bed");
  for(const [j,n] of notes.entries()){
    if(space&&j%2)continue;
    c.wide(j===1?"vocal":"pad",.07*j,n,space?9:16.55,(j===3?.036:.054)*level);
    c.note("tine",.14*j,n,5.6,.083*level,j%2?-.46:.42,"wet");
  }
}
function say(c:ScoreBar,line:Line,voice:"tine"|"mono"|"wire",level:number,octave=0){
  for(const [t,n,len,touch=1] of line){
    c.note(voice,t,n+octave,len,touch*level,-.105,"echo");
    if(voice!=="wire")c.note("chime",t+.026,n+12,len*.85,.26*touch*level,.38,"wet");
  }
}

function ending(c:ScoreBar,win:boolean){
  const changes=win?dawn:dark;
  const b=c.index%changes.length;
  if(!c.index){
    c.kit("impact",0,.43,0,"wet",win?36:29);
    c.kit(win?"wash":"metal",.12,.14,-.38,"echo",win?35:18);
    c.wide(win?"choir":"drive",.07,win?27:12,win?11:1.75,win?.13:.084,"wet");
  }
  if(win){
    harmony(c,dawn[b],1.09);
    say(c,open[b],b<4?"mono":"tine",b<4?.163:.272);
    if(b<7)c.seat(b<4?"horn":"bow",.08,chord[dawn[b]][3],15,.28,-.38,.67);
    if(b===3||b===7)say(c,reply,"tine",.181,12);
  } else {
    if(b!==9)harmony(c,dark[b],b>6?.65:.93,b===1||b>=7);
    say(c,lost[b],"tine",.23);
    if(b===1||b===3||b===6)c.seat("bow",0,chord[dark[b]][2],16.5,.34,.3,.76);
    if(b===8)c.note("wire",.2,19,6,.097,.37,"echo");
  }
}

export function afterHours(c:ScoreBar){
  if(c.id!=="night")return ending(c,c.id==="restored");
  const b=c.index%24, second=c.index%48>=24;
  const deep=c.progress>=.6;
  const silent=b===15||b>=22;
  const lead=b>=8&&b<15||deep&&b>=16&&b<20;
  const groove=!silent&&(b>=4||deep||second);
  if(b!==15)harmony(c,night[b],1,b>=22);
  say(c,map[b],lead?"mono":second?"wire":"tine",lead?.15:second?.206:.26);
  if(b===2||b===11||b===22)say(c,reply,"wire",.123,12);
  if(b===7||b===14||b===19)c.note("swell",7,6,9,.096,.2,"wet");
  if(b===15)c.note("tine",11,23,4,.151,-.42,"echo");
  if(deep||b>=16&&b<=19){
    c.seat("bow",.12,chord[night[b]][2],15,.214,.3,.66);
    if(deep&&!silent)c.note("pulse",10.35,chord[night[b]][0]+12,2,.086,-.19,"echo");
  }
  if(!groove)return;
  // A lazy backbeat. Ghost notes fall behind the quarter, while
  // the kick anticipates the change of harmony every second bar.
  const kicks=b===14?[0,3,6]:b%2?[0,6.27,11.9,14.4]:[0,7.32,10.45];
  for(const t of kicks){
    c.kit("kick",t,t===0?.37:.25,0,"dry",34);
    c.breathe(t);
  }
  if(b!==14){
    c.kit("rim",8.17,.251,-.28,"echo",31);
    if(lead||deep)c.kit("snare",8.12,.122,.16,"wet",29);
  }
  if(lead||deep||second){
    for(const [i,t] of [2.28,5.36,6.3,10.36,13.4,14.32].entries())
      c.kit("hat",t,i%3?.04:.088,i%2?-.41:.45,"wet",i%2?28:34);
  }
}
