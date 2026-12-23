import type {ScoreBar} from "./score.ts";

// Motifs use the same local tonic as the synth rack. A phrase can cross a
// gameplay transition: state decides the instrumentation, not the downbeat.
type Line = [start:number, pitch:number, duration:number][];
type Desk = Parameters<ScoreBar["seat"]>[0];
const pan = {high:-.58,horn:-.26,bone:.23,bow:.44,viola:.34,pulseBow:.31,flutter:-.33,iron:.41,drum:0};

// Fixed player timing and different lengths on consecutive strokes. There
// is no random number stream in the score, including on repeated attacks.
function player(c:ScoreBar, part:Desk, line:Line, octave:number, gain:number, side=pan[part], delay=0){
  line.forEach(([t,n,d],j)=>{
    if(t+delay>=16)return;
    const short=part==="pulseBow"||part==="viola";
    const alt=j+c.index;
    const offset=short?[.035,.001,.076,.02][alt%4]:.016;
    const emphasis=t===0?1:t%4===0? .95:short? .73:.87;
    c.seat(part,Math.min(15.96,t+delay+offset),octave+n,d+(short?0:.46),
      gain*emphasis,side,short?0:d>7? .28:.06,alt);
  });
}
function air(c:ScoreBar,line:Line,octave:number,amp:number,side:number){
  for(const [t,n,d] of line){
    c.note("chime",t+.014,n+octave,d,amp*.72,side,"echo");
    c.note("wire",t+.063,n+octave-12,d+.43,amp,-side*.52,"wet");
  }
}
function down(c:ScoreBar,t:number,volume:number,distant=false){
  c.breathe(t);
  c.kit("kick",t,volume*(distant? .24:.46));
  c.seat("drum",t,distant?4:8,15,.95*volume,distant?-.21:.12,0,c.index);
}
function crack(c:ScoreBar,t:number,vol:number){
  const room=t>8||t<4? .14:(c.index+(t===12?1:0))%2? .27:.54;
  c.kit("snare",t+.055,vol,.05,"dry",33);
  c.kit("tail",t+.095,vol*room,-.76,"wet",32);
  c.kit("tail",t+.16,vol*room*.86,.76,"wet",35);
}

// White Heat — hammer and glass. B–F–E is exposed as a bent metal
// overtone, then enlarged into the trombone line. The four-bar ascent
// near the end quotes the same semitone in double time above the press.
const furnaceLead:Line[]=[
  [[3,7,3],[6,13,4],[10,12,6]], [[0,7,9],[12,3,3]],
  [[0,1,7],[8,0,3],[11,1,5]], [[0,8,7],[9,7,4]],
  [[0,7,5.4],[6,13,4],[10,12,5.8]], [[0,7,5],[6,3,4],[10,2,2],[12,0,4]],
  [[0,13,6],[6,12,4],[10,8,6]], [[0,7,8],[9,3,6]],
  [[0,5,6],[6,12,4],[10,15,6]], [[0,14,9],[10,10,5]],
  [[0,11,5],[6,8,4],[10,7,6]], [[0,7,10]],
  [[0,3,3],[3,7,3],[6,12,6],[12,10,4]], [[0,5,3],[3,10,3],[6,14,6],[12,12,4]],
  [[0,8,3],[3,12,3],[6,13,6],[12,12,4]], [[0,11,7]],
  [[0,7,6],[6,13,4],[10,12,6]], [[0,19,10],[10,15,6]],
  [[0,17,7],[8,15,3],[11,14,5]], [[0,12,11]],
  [[2,7,4],[6,13,4],[10,12,5]], [[0,7,9]],
  [[2,5,4],[6,3,4],[10,2,6]], [[0,0,7]],
];
const forgeBass=[0,0,1,1,0,0,1,-4,5,-2,7,7,-4,-2,1,7,0,-4,-2,0,0,-4,5,7];
function furnace(c:ScoreBar) {
  const b=c.index%24, a=Math.floor(c.index/24)%2;
  const r=forgeBass[b], low=r<-3?r+12:r, line=furnaceLead[b];
  const gate=c.focus==="gate", volatile=c.mode==="danger", finish=c.mode==="finish";
  const rise=b>=12&&b<16;
  const lone=b>=20||b===10||b===11;
  const breakAt=b===15?7:b===19?11:b===23?8:16;
  const body=b>=4&&b<20&&!lone;
  const idle=c.mode==="probe" && !a;
  const opening=b<4&&!a&&!finish&&!volatile;
  const assault=c.focus==="attack";
  const force=finish?1:volatile? .91:idle? .52:.79;
  const stoke=body||finish||volatile&&b<10;
  const handed=c.modeBar===0 && c.index!==0;
  const heat=c.strain*.8+(assault? .2:0);

  // The press turns in a 3+3+2 pattern, with three missing teeth. Its
  // second revolution is displaced against the half-time electronic kit.
  const teeth=opening?[[0,6],[0],[0,6,10],[]][b]:b%2===0?[0,3,6,10,12]:[0,4,6,9,12,15];
  if(!lone || finish) {
    for(const [i,t] of teeth.entries()){
      if(t>=breakAt||(!opening&&!stoke&&i%3===1)||idle&&t===15)continue;
      const accent=t===0?1:t===6? .87:t===12? .71:.55;
      const n=r+12+(i===3&&!rise?7:0);
      c.note("drive",t+.04,n,t===0?2.45:1.04,(opening? .059:.082+.029*heat)*accent,0,"bass");
      if(stoke) {
        c.seat("pulseBow",t+(i%2? .064:.017),n,3.55,(.4+.23*force)*accent,.38,0,i+c.index);
        c.note("pulse",t+.105,n+12,1.05,(gate? .065:.089)*accent,-.28,"wet");
      }
    }
    const stamps=opening&&b===3?[]:!stoke?[0]:b%2?[0,6,12]:[0,3,10];
    for(const t of stamps)if(t<breakAt){
      if(!t&&(b%4===0||handed)) down(c,0,.92);
      else {
        c.kit("kick",t,(t===0? .45:.31)*force);
        c.breathe(t);
      }
    }
    c.note("sub",.08,low,Math.min(6.7,breakAt),.164,0,"bass");
    if(breakAt>11&&!opening)c.note("sub",9.97,low,4.63,.133*force,0,"bass");
    if(opening&&b===3){
      c.note("swell",4.84,15,11.1,.195,.16,"wet");
      c.kit("kick",14,.228,0,"dry",32);
      c.note("sub",14,0,1.7,.123,0,"bass");
    }
    if(stoke&&breakAt>8) {
      if(b===6||b===13||b===18){
        c.seat("drum",8,5,7,.442,-.26,0,b);
        crack(c,8,.192*force);
      }else crack(c,8,.343*force);
      if(volatile&&rise&&b<15)crack(c,14,.123);
      for(const [j,t] of [2,5,7,10,13,14].entries())if(t<breakAt && (j%2 || !idle))
        c.kit("hat",t+(j%2? .073:.021),[.11,.062,.047,.094,.048,.083][j]*force,-.26,"dry",34);
    }
    if(b===0||b===4||b===16||handed){
      c.wide("rotor",.012,12+r,5.5,opening? .064:.094,"wet");
      c.kit("impact",0,.24,.14,"wet",33);
    }
    if(b%2===0&&b!==10)c.seat("iron",6.04,-9,4.6,.139,.57);
    if(!opening&&b%4===3&&breakAt===16)c.kit("metal",14.1,.088,-.57,"echo",25);
  }else if(volatile && b<=11){
    // Let the back line vanish. A single heartbeat still marks the danger.
    c.note("sub",.08,low,10,.094,0,"bass");
    c.kit("kick",0,.201,0,"wet",32);
    c.kit("kick",2.5,.108,0,"wet",32);
  }

  // Reeds of air behind the press. The tremolo enters late and rises
  // *into* the downbeat. The grounded cello line stays through the gap.
  if(b===3||b===7||b===11||b===14||b===23){
    c.seat("flutter",5,24+r,11.8,b===3?.24:.28,-.45,.9);
    c.seat("bow",2.4,12+r,14.4,.365,.54,.79);
  }
  if(b===4||b===8||b===16){
    c.seat("drum",.12,1,16,.55,-.33,0,c.index+1);
    c.kit("wash",.03,b===16?.23:.146,.59,"wet",32);
  }
  if(b>=4&&b<10){
    c.seat("bow",.22,12+r,15.95,.36,-.48,.61);
    if(b%2===1)c.seat("high",.32,31+r,15.3,.24,.63,.77);
    if(b===7||b===9)c.seat("horn",11.92,24+r,3.55,.37,-.29);
  }
  if(b===10||b===11){
    c.seat("bow",0,12+r,16,.384,-.42,b===10?.43:.7);
    if(b===11)for(const t of [6,10,12,15])
      c.seat("pulseBow",t,12+r,3.8,.115+(t-6)*.036,.35,0,t);
  }

  // Statement, reflection, counter-line and a held tonic through the
  // final chord. A lock route brings glass and high bows to the front.
  if(opening&&b<3){
    c.seat("bow",.34,12+r,16.9,.26,b===1?.44:-.57,.82);
    if(b===1)c.seat("flutter",5,19,12,.134,.54,.87);
  }
  if(!body&&!finish){
    air(c,line,36,b===0? .158:opening? .124:.116,b%2? .41:-.41);
    if(b%2===0) c.wide("vocal",.5,31,20,.065,"wet");
    if(b===10||b===20||assault&&b%2===1)player(c,"bow",line,12,assault? .51:.36,.25);
    if(b===11||b===23){
      c.seat("flutter",1,19,11,.38,-.35,.8);
      c.note("swell",.13,8,14,.136,.07,"wet");
    }
  } else {
    const glass=gate||rise||a===1&&!assault;
    player(c,glass?"high":"bone",line,glass?36:12,glass? .49:.66);
    if(glass)for(const [t,n,d] of line)c.note("arc",t+.08,n+24,d*.93,.11,.14,"echo");
    else if(b%2===0)air(c,line,36,.094,-.49);
    if(assault&&rise)player(c,"bone",line,12,.56,.11,.065);
    if(gate&&b%2===1)air(c,line,36,.086,.51);
    if(finish||b>=16&&b<20) {
      // Leave the first consonant to the lead. The answer blooms in its wake.
      for(const [t,n,d] of line){
        const lift=gate&&b>=16;
        c.seat("horn",t+.135,24+n,d+.32,lift?.458:.506,-.29,lift?.46:.23);
      }
      const counter=[3,7,5,8,3,7,5,3,0,5,2,2,3,5,5,2,3,0,5,7,3,0,0,2][b];
      c.seat("high",.28,36+counter,breakAt,.268,.58,.7);
    }
    if(!rise||b===14)c.seat("bow",.1,12+r,breakAt,rise||finish?.302:.34,.51,rise||finish?.65:.31);
    if(rise&&b<15) {
      c.seat("flutter",.32,24+r,15,.39,-.27,.64);
      for(const [i,t] of [2,5,8,11,14].entries())
        c.kit("tom",t,.063+i*.024,.3-i*.15,"wet",25+i);
    }
    if(b===15)c.note("swell",0,17,9,.176,.02,"wet");
  }

  if(c.trace>.25 && breakAt===16 && !lone) {
    c.note("chime",12.15,43,1.6,.085*c.trace,.62,"echo");
    c.kit("hat",13.1,.086*c.trace,-.4,"wet",40);
  }
  if(c.moment==="kill"||c.moment==="ping")
    c.kit("metal",.1,.132,-.13,"echo",c.moment==="kill"?24:38);
}

// Black Monolith. Two locks, two blows. A ten-bar bass cycle (3+3+2+2)
// resists the two-bar lead. On the third pass both locks spring together.
const walls:Line[]=[
  [[0,0,3.8],[5,0,4.2],[11,7,5]], [[0,8,7],[8,7,7]],
  [[0,3,6],[8,2,4],[12,0,4]], [[0,0,4],[5,0,4],[11,7,5]],
  [[0,10,8],[9,8,6]], [[0,7,4],[6,3,6],[13,0,3]],
  [[0,5,8],[8,8,6]], [[0,12,8],[10,10,5]],
  [[0,8,5],[6,7,9]], [[0,2,4],[5,-1,6]],
];
function pylon(c:ScoreBar){
  const b=c.index%10, lap=Math.floor(c.index/10)%3, line=walls[b];
  const r=[0,0,0,-4,-4,-4,5,5,7,7][b];
  const end=c.mode==="finish", danger=c.mode==="danger";
  const opening=c.mode==="probe" && lap===0;
  const exposed=b===2||b===5||b===9;
  const brace=b===0||b===3||b===6||b===8;
  const unlock=end||lap===2||c.progress>.76;
  const heavy=!exposed&&(!opening||brace);
  const energy=opening? .61:end?1:danger? .94:.79;
  const notes=[0,5,11];
  const pulse=lap===1&&!brace?[0,5,8,14]:brace?notes:[0,6,12];
  if(heavy){
    for(const t of pulse){
      const blow=t===0||t===5;
      if(blow)down(c,t,t===0? .91:.64,t>0);
      else {
        c.breathe(t);
        c.kit("kick",t,.34);
      }
      c.note("sub",t+.06,r<0?8:r,blow?3.9:1.75,energy*.195,0,"bass");
      c.wide("rotor",t+.132,12+r,blow?2.45:1.56,energy*(c.focus==="attack"? .111:.087),"bass");
      c.seat("pulseBow",t+.09,12+r,4,.63*energy,.34,0,c.index+(t===5?1:0));
    }
    if(!brace||!opening)crack(c,8,.367*energy);
    if(!opening){
      for(const [j,t] of [2,4,7,10,13,14].entries()) {
        c.kit("hat",t+(j%2? .103:.036),.092*(j%2? .64:1),-.28,"dry",32);
        if(t===10||t===13)c.note("pulse",t+.09,24+r,1.18,.065+c.strain*.03,.28);
      }
    }
  } else if(b!==9){
    c.note("sub",0,0,8,.087,0,"bass");
    c.wide("vocal",0,31,11,.079,"wet");
  }
  if(brace) {
    c.kit("impact",0,.29,-.08,"wet",27);
    c.seat("bone",0,12+r,6,.71,.12);
    c.seat("bone",5.04,19+r,4,.38,-.16);
  }
  if(b===9){
    c.seat("flutter",0,31,11,.46,.43,.69);
    c.note("swell",1,15,12,.181,.22,"wet");
    if(danger)down(c,12,.69,true);
  }
  const main:Desk=unlock||c.focus==="gate"&&b>=6?"high":lap===1?"bow":"horn";
  player(c,main,line,main==="high"?36:main==="bow"?12:24,(unlock? .5:.62)*energy);
  if(unlock||b>=6){
    if(main!=="horn")player(c,"horn",line,24,.35,.32,.115);
    if(b!==9) c.wide("brass",.14,24+r,7,.071,"wet");
  }
  if(!unlock&&!exposed){
    c.wide("pad",1.3,24+(b<6?3:b<8?5:2),12,.092,"bed");
  }
  if(exposed||c.focus==="gate"||c.moment==="lock"){
    // The pair of empty sockets answers high, offset by a sixteenth.
    c.note("chime",3.17,36+line[0][1],4,.114+c.trace*.05,.48,"echo");
    c.note("wire",8.13,24+line[0][1],4,.113,-.46,"echo");
  }
}

// Litany in Red. A slow compound metre. The antiphonal answer begins
// before the first voice has finished and the singers hold their common
// notes across changes of harmony. The bells fall away near triangulation.
const chant:Line[]=[
  [[0,7,8],[8,12,8]], [[0,15,10.6],[10.67,14,5.3]],
  [[0,12,10.6],[10.67,10,5.3]], [[0,7,13]],
  [[0,8,8],[8,12,8]], [[0,15,5.3],[5.33,17,5.3],[10.67,19,5.3]],
  [[0,17,10.6],[10.67,15,5.3]], [[0,14,8],[8,10,7]],
  [[0,12,13]], [[0,10,5.3],[5.33,8,5.3],[10.67,7,5.3]],
  [[0,5,8],[8,8,8]], [[0,7,13]],
  [[0,12,10.6],[10.67,15,5.3]], [[0,14,5.3],[5.33,10,10.6]],
  [[0,7,5.3],[5.33,8,5.3],[10.67,7,5.3]], [[0,12,11]],
];
function choir(c:ScoreBar){
  const b=c.index%16, lap=Math.floor(c.index/16)%2;
  const line=chant[b], answer=b%4>=2;
  const r=[0,3,-4,0,-4,3,-2,-2,0,-4,5,7,-4,-2,7,0][b];
  const third=[3,7,3,3,0,7,5,5,3,0,0,2,3,5,2,3][b];
  const dark=c.mode==="danger", end=c.mode==="finish";
  const swell=(b>=4&&b<8)||(b>=12&&b<15)||end;
  const bare=b===11||b===15||b===2&&!lap&&!end;
  const beat=!bare&&(swell||lap||c.mode!=="probe");
  const high=lap===1||end||c.focus==="gate"&&b>=4;
  const width=answer? .41:-.43;
  const amp=bare? .12:swell? .163:.135;
  for(const [t,n,d] of line){
    c.wide("choir",t,n+24,d+.12,amp,"wet");
    if(high || b%4===0)c.note("vocal",t+.075,n+36,d,.102,width,"wet");
    if(c.focus==="gate"||bare)c.note("wire",t,n+24,2.4,.11,-width,"echo");
  }
  if(!bare) {
    c.seat("bow",0,12+r,16.3,.46,.41,.42);
    c.wide("vocal",.15,24+third,15,.113,"wet");
    c.note("sub",0,r<0?12+r:r,12,.122,0,"bass");
    if(answer || swell) {
      const lower:Line=[[0,third,10.6],[10.67,b===14?2:chant[(b+1)%16][0][1]-12,5]];
      player(c,"horn",lower,24,.351,-.21);
    }
    if(swell)player(c,"high",line,high?36:24,.496,.58,.13);
    else if(c.focus==="attack")player(c,"bow",line,12,.418,-.36,.1);
    if(b%4===0||c.moment==="kill"){
      c.kit("impact",0,.195,0,"wet",30);
      down(c,0,.81);
    }
  } else {
    c.note("chime",.05,36+line[0][1],7,.128,.44,"echo");
    if(b===11)c.note("swell",1,16,12,.146,-.45,"wet");
  }
  if(beat){
    for(const [j,t] of [0,2.667,5.333,8,10.667,13.333].entries()){
      if(j===0&&b%4!==0)down(c,0,.56,true);
      if(j===3)crack(c,t,.241);
      if(j===2||j===4)c.kit("kick",t,.276);
      if(j%2===1){
        c.kit("hat",t+.075,.084, .28,"dry",32);
        if(!dark)c.note("chime",t+.07,36+(j===3?third:7),1.25,.071,-.44,"echo");
      }else{
        const tone=j===2?third:r;
        c.note(dark?"drive":"pulse",t+.14,12+tone,2.2,.076+c.strain*.02,-.06,"bass");
        if(swell)c.seat("pulseBow",t+.033,12+tone,4,.463,.28,0,b+j/2);
      }
    }
    if(dark&&c.trace>.37)c.note("arc",13.39,36+line.at(-1)![1],2.52,c.trace*.091,.38,"echo");
  }
}

// Throne of Mirrors. The return is read back from right to left, including
// the silences. With locks in focus, the shadow plays a bar behind.
const mirror:Line[]=[
  [[0,7,2.4],[3,12,2.4],[6,15,4],[11,14,1.4],[13,12,2.4]],
  [[1,10,3],[5,7,5],[11,3,1.5],[13,2,2.4]],
  [[0,0,5],[6,3,2],[9,7,2.4],[12,12,3]],
  [[0,14,6],[8,10,3],[12,7,2.6]],
  [[0,8,2],[3,12,2],[6,15,2],[9,12,2],[12,8,2.5]],
  [[0,7,5.6],[6,11,5]],
];
function crown(c:ScoreBar){
  const b=c.index%12, lap=Math.floor(c.index/12)%3;
  const r=[0,0,-4,-2,5,7,7,5,-2,-4,0,0][b];
  const third=[3,3,0,5,0,2,2,0,5,0,3,3][b];
  const inverse=b>=6, lift=c.mode==="finish", racing=c.mode==="danger";
  const glass=c.focus==="gate"||c.moment==="lock";
  const line:Line=inverse?mirror[11-b].map(([t,n,d]):Line[number]=>[16-t-d,n,d]).reverse():mirror[b];
  const shadow=glass||lap===1||lift;
  const gap=b===5||b===6;
  const bright=c.mode!=="probe"||c.index>2;
  const amp=gap? .165:glass? .15:.122;

  // Sparse glass on one pass, the same broken line taken over by the pit
  // on the next. The sixteenth offsets in the synth leave the bow audible.
  if(lap!==1||gap||lift)air(c,line,36,amp,inverse? .45:-.45);
  if(lap===1||lift||bright&&!gap)player(c,"viola",line,24,.534,inverse?-.51:.51);
  if(shadow&&!gap) {
    const echo=mirror[inverse?Math.min(11-b+1,5):Math.max(0,b-1)];
    for(const [t,n,d] of echo)c.note("pulse",t+.135,24+n,d*.71,.057,inverse? .53:-.53,"echo");
  }
  if(gap){
    if(b===5) {
      c.seat("flutter",0,26,10,.61,-.36,.71);
      c.note("sub",0,7,9,.154,0,"bass");
      down(c,0,.94);
    }else{
      c.note("swell",1,16,14,.18,.27,"wet");
      if(racing||lift)for(const t of [8,10,12,13,14,15])
        c.kit("tom",t,.082+(t-8)*.015,.25,"wet",t+19);
    }
    return;
  }
  c.wide("pad",.03,24+third,15.4,.098,"bed");
  if(bright||b===0){
    c.seat("bow",0,12+r,15,.43,.23,.47);
    if(b===0||b===7||c.modeBar===0)c.kit("impact",0,.17,-.16,"wet",33);
    if(inverse||lift) {
      const wind=[7,7,3,5,8,7,7,8,5,3,2,0][b];
      c.seat("high",.32,36+wind,14.7,.42,-.49,.62);
    }
  }
  for(const [j,t] of [0,4,8,12].entries()){
    const last=b===11&&j===3;
    if(last||!bright&&j%2)continue;
    c.kit("kick",t,j===0? .389:.284);
    c.breathe(t);
    if(j%2&&bright)crack(c,t,.219);
    c.note("sub",t+.98,12*(r<-3?1:0)+r,2.72,.143,0,"bass");
    c.note("drive",t+1.94,12+r,1.8,.068+.036*c.strain,.04,"bass");
    c.kit("hat",t+2.035,j%2? .12:.091,.48,"dry",34);
    if(racing||lift){
      c.kit("hat",t+3.082,.054,-.51,"wet",31);
      c.seat("pulseBow",t+1.05,12+r,3.8,c.focus==="attack"? .502:.332,.21,0,j+b);
    }
  }
}

// Both Faces. G minor broken beats. The two sides of the room speak in
// the spaces the other leaves. In the last six bars they trade the tune.
const dialogue:Line[]=[
  [[0,3,4.6],[5,2,2.2],[7.25,0,5.7]], [[2,7,6],[9.2,10,2],[11.3,7,4.1]],
  [[0,8,6],[6,7,5]], [[0,5,3],[3.25,3,4],[7.25,2,5.6]],
  [[1.25,3,3.6],[5,2,2],[7.25,0,3.4],[11.25,-2,4.4]], [[0,-1,8.2]],
  [[0,3,4.6],[5,2,2.2],[7.25,0,5.7]], [[2,7,6],[9.2,10,2],[11.3,12,4.1]],
  [[0,15,4],[5,14,2],[7.25,12,8]], [[1.25,10,5],[6.5,7,4.6]],
  [[0,8,2],[3.25,7,2],[5.3,5,5],[11.25,3,3.8]], [[1.25,2,8],[10,7,5]],
  [[0,12,4],[5.25,10,2],[7.25,7,6]], [[2,3,6],[9.2,2,2],[11.3,0,4.1]],
  [[0,8,6],[6,7,5]], [[0,5,3],[3.25,3,4],[7.25,2,5.6]],
  [[1.25,3,3.6],[5,2,2],[7.25,0,3.4],[11.25,-1,4.4]], [[0,0,12]],
];
function janus(c:ScoreBar){
  const b=c.index%18, lap=Math.floor(c.index/18)%2;
  const line=dialogue[b], r=[0,3,-4,-2,0,7,0,3,-4,0,5,7,-4,0,-4,-2,7,0][b];
  const swap=b>=12, left=Boolean(b%2)===swap;
  const gate=c.focus==="gate", aim=c.focus==="attack";
  const exposed=b===5||b===11||b===17;
  const urgent=c.mode==="danger", end=c.mode==="finish";
  const busy=(b>=6&&b<12)||urgent||end||lap===1;
  const wind=left? .106:gate? .184:.145;
  const bow=left?(aim? .746:.59):.398;
  if(left||end||aim||lap===1)player(c,busy?"bone":"bow",line,12,bow,-.42);
  if(!left||gate||end||lap===0)for(const [t,n,d] of line){
    c.note("reed",t+.033,24+n,d,wind,.31,"wet");
    if(!left&&(busy||gate))c.note("wire",t+.064,36+n,d*.53,.081,.52,"echo");
  }
  if(exposed) {
    c.wide("choir",.32,24+line[0][1],11,.107,"wet");
    if(b===11) {
      c.seat("flutter",0,31,13,.44,.28,.53);
      c.note("swell",0,16,15,.146,-.37,"wet");
    }
    if(b===17)down(c,0,.85);
    return;
  }
  const beat=b%3===0?[0,5.25,10,14]:b%3===1?[0,6,9.25,12]:[0,7.25,10,13.25];
  const bass=busy?[0,2.02,6.03,9.25,11.25,14]:[0,6.03,11.25];
  for(const [i,t] of bass.entries()){
    const pitch=i===bass.length-1?(b===4?-1:r+7):r;
    const d=i===0?(busy?1.7:5.25):1.59;
    c.note("drive",t+.05,12+pitch,d,.081+c.strain*.023,-.13,"bass");
    if(i===0||t===6.03||t===11.25)c.note("sub",t,pitch,d+.32,.173,0,"bass");
  }
  for(const t of beat){
    if(t===0&&b%6===0)down(c,t,.86);
    else if(t<11||busy) {
      c.kit("kick",t,t===0? .424:.293);
      c.breathe(t);
    }
  }
  crack(c,8,.35);
  if(busy)crack(c,3.25,.098);
  for(const [i,t] of [2,3.25,6,7.25,10,13.25,14].entries())if(busy||i%2===0)
    c.kit("hat",t+.053,i%2? .054:.12,-.45,"dry",32);
  if(b%2===1||c.moment==="ping")c.kit("metal",13.28,.092+c.trace*.044,.51,"echo",36);
  c.wide("vocal",.38,24+(r===7?2:r+7),12,.072,"wet");
  if(busy) c.seat("horn",.22,24+r,10,.307,.42,.49);
}

export function rootEncounter(c:ScoreBar){
  switch(c.id){
    case "pylon": pylon(c); break;
    case "choir": choir(c); break;
    case "crown": crown(c); break;
    case "furnace": furnace(c); break;
    case "janus": janus(c); break;
  }
}

