import type {Desk,Players,Take} from "./score.ts";

// Near desks keep their original stereo capture. Rear desks feed a
// louder, darker pair of walls. The score already supplies a diffuse
// tail, so only the first 60 ms of the room belong here.
function stageRoom(ctx:BaseAudioContext,send:AudioNode) {
  function tone(kind:BiquadFilterType,hz:number,q:number,db=0){
    const node=ctx.createBiquadFilter();
    node.type=kind;
    node.frequency.value=Math.min(hz,.455*ctx.sampleRate);
    node.Q.value=q;
    node.gain.value=db;
    return node;
  }
  const walls=tone("highpass",132,.56);
  const split=ctx.createChannelSplitter(2);
  walls.connect(tone("lowpass",4200,.48)).connect(split);
  // A short ipsilateral reflection under the direct image and
  // progressively wider cross-stage returns. No feedback paths.
  for(const [input,ms,pan,level] of [
    [0,9.1,-.38,.171],[1,11.8,.47,.168],
    [1,18.3,-.88,.141],[0,23.7,.85,.138],
    [0,37.1,-.76,.11],[1,41.9,.68,.108],
    [1,53.8,-.52,.071],[0,59.7,.39,.069],
  ]){
    const delay=ctx.createDelay(.07), place=ctx.createStereoPanner(), gain=ctx.createGain();
    delay.delayTime.value=ms/1000;
    place.pan.value=pan;
    gain.gain.value=level;
    split.connect(delay,input);
    delay.connect(place).connect(gain).connect(send);
  }
  function row(distance:number) {
    const direct=tone("lowshelf",220,.7,-.85-distance*.7);
    const reflect=ctx.createGain();
    reflect.gain.value=.98+distance*.81;
    direct.connect(reflect).connect(walls);
    direct.connect(tone("highshelf",3240,.65,-.45-distance*2.35)).connect(send);
    return direct;
  }
  return [row(0),row(.57),row(1)];
}

type Section = {
  pan:number; row:number; advance:number; tail:number; trim:number;
};
// Lead times in seconds. The atlas attacks have several milliseconds of
// ambient lead-in. At 132 bpm the softest high strings take almost a full
// sixteenth to speak. Percussion already speaks on the sample boundary.
const chairs:Record<Desk,Section>={
  high:     {pan:-.57,row:0,advance:.061,tail:.19,trim:.99},
  bow:      {pan: .48,row:0,advance:.032,tail:.19,trim:1.05},
  pulseBow: {pan: .41,row:0,advance:.024,tail:.09,trim:1.19},
  viola:    {pan:-.27,row:0,advance:.019,tail:.064,trim:.96},
  flutter:  {pan: .28,row:1,advance:.043,tail:.235,trim:1.55},
  horn:     {pan:-.34,row:1,advance:.034,tail:.144,trim:.97},
  bone:     {pan: .27,row:1,advance:.028,tail:.116,trim:.78},
  drum:     {pan: .04,row:2,advance:0,tail:.55,trim:1.32},
  iron:     {pan: .41,row:2,advance:0,tail:.087,trim:.89},
};

type Stroke={when:number; end:number; midi:number; turn:number};
const clip=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(x,hi));

export function seatPlayers(ctx:BaseAudioContext, players:Players, send:AudioNode) {
  const rows=stageRoom(ctx,send);
  const sections=new Map<string,Map<number,Take[]>>();
  for(const note of players.notes) {
    const [desk,pitch,,,layer="strong"]=note;
    const part=desk+layer;
    if(!sections.has(part))sections.set(part,new Map());
    const pitches=sections.get(part)!;
    if(!pitches.has(pitch))pitches.set(pitch,[]);
    pitches.get(pitch)!.push(note);
  }
  const desks=new Map<string,Stroke>();
  const rotation=new Map<string,number>();
  return (part:Desk,when:number,midi:number,seconds:number,volume:number,
          take=0,pan=chairs[part].pan,swell=0)=>{
    if(seconds<=0||volume<=0)return;
    const section=chairs[part];
    const bowed=part==="pulseBow"||part==="viola";
    const struck=part==="iron"||part==="drum";
    const brass=part==="horn"||part==="bone";
    const held=!bowed&&!struck;
    const lane=part+Math.round(pan*10);
    const previous=desks.get(lane);
    const joined=held&&!!previous&&when>previous.when&&Math.abs(previous.end-when)<.114;
    const step=joined?clip(midi-previous!.midi,-5,5):0;
    const turn=(previous?.turn??0)+1;
    desks.set(lane,{when,end:when+seconds,midi,turn});
    // Select recorded attacks by musical function. On legato changes
    // use the moving body of the next recording under the previous tail.
    const short=brass&&seconds<.46&&(!joined||seconds<.32);
    const quiet=part==="pulseBow" ? volume<.36 : brass
      ? volume<.43 || (joined && turn%3===2 && seconds<.82)
      : volume<.32 || swell>.51;
    const soft=quiet&&!short&&sections.has(part+"soft");
    const layer=short?"staccato":soft?"soft":"strong";
    const pitches=sections.get(part+layer)??sections.get(part+"strong");
    if(!pitches?.size)return;
    const [home,neighbor]=[...pitches.keys()].sort((a,b)=>Math.abs(a-midi)-Math.abs(b-midi));
    const pool=pitches.get(home)!;
    const key=part+layer+home;
    const pick=rotation.get(key)??Math.abs(Math.trunc(take));
    rotation.set(key,(pick+1)%pool.length);
    const exact=pool[pick%pool.length];
    const breath=Math.sin(turn*1.829+section.pan*7);
    const effort=clip(volume*1.7,0,1);
    const level=volume*section.trim*(1+.033*breath);
    const drift=struck?0:Math.sin(turn*2.139)*2.1;
    const delay=struck?0:breath*(bowed? .003:.005);
    const center=pan*(part==="drum"? .47:.98);
    const brightness=clip(swell,0,1);

    // Independent attacks, pitch trajectories and release times for
    // the principal and the desk behind it. Never read past a clip in
    // the packed atlas, even at the top of a bend.
    function play(clipData:Take,back:boolean,gain:number,position:number){
      const [,base,offset,length]=clipData;
      const shade=back?((turn%2===0?1:-1)*(brass?6.4:4.7)):0;
      const cents=drift+shade;
      const rate=2**((midi-base+cents/100)/12);
      const together=joined&&held&&!short&&Math.abs(midi-previous!.midi)<=8;
      const advance=section.advance/rate;
      const lag=back?(bowed? .012:.021)+.004*breath:0;
      const violin=part==="high";
      const body=violin?(base<61?.72:base<71?.54:.39):part==="bow"?.34:part==="flutter"?.56:.19;
      const skip=soft&&(violin||part==="bow")?body:
        together?body*.81:violin&&seconds<1?body*.4:0;
      const start=Math.max(ctx.currentTime,when+delay+lag-(together? .009:advance));
      const available=(length-skip-.009)/(rate*1.019);
      if(available<=.016)return;
      const release=(short?.085:section.tail)*(back?1.19:1)*(together? .81:1);
      const duration=Math.min(available,Math.max(.02,when+seconds+release-start));
      const end=start+duration;
      const source=ctx.createBufferSource(), env=ctx.createGain(), place=ctx.createStereoPanner();
      source.buffer=players.pcm;
      place.pan.value=clip(position,-.9,.9);
      const amp=env.gain, speed=source.playbackRate;
      if(held&&!short) {
        // A connected change of note inherits a trace of the previous
        // pitch. Brass settles into the centre; string vibrato lives
        // in the original recordings.
        const bend=together?-step*3.4:brass?-10:0;
        speed.setValueAtTime(rate*2**(bend/1200),start);
        speed.linearRampToValueAtTime(rate,start+Math.min(.095,duration*.43));
        speed.linearRampToValueAtTime(rate*2**((brass?-3.7:1.7*breath)/1200),end);
      } else speed.value=rate;
      const fade=Math.min(duration*.35,release+(held? .057:.018));
      const attack=Math.min(duration*.23,held&&!short?(together?(violin?.084:.046):.021):.002);
      amp.setValueAtTime(0,start);
      if(held&&!short) {
        const peak=start+attack+(duration-attack-fade)*(.27+.5*brightness);
        amp.linearRampToValueAtTime(gain*((together&&violin?.76:.97)-.73*brightness),start+attack);
        amp.linearRampToValueAtTime(gain*(1.04+.037*effort),peak);
        amp.linearRampToValueAtTime(gain*(.81+.14*brightness),end-fade);
      } else {
        amp.linearRampToValueAtTime(gain,start+attack);
        amp.setValueAtTime(gain,end-fade);
      }
      amp.linearRampToValueAtTime(gain*.24,end-fade*.42);
      amp.linearRampToValueAtTime(0,end);
      // Wind pressure changes the brilliance through each sustained note.
      source.connect(env);
      if(held&&!short){
        const filter=ctx.createBiquadFilter();
        filter.type="highshelf";
        filter.frequency.value=brass?1050:2200;
        const light=effort*4.8-4.8-(back?2:0)-(violin?1.7:0);
        filter.gain.setValueAtTime(light-2.7*brightness,start);
        filter.gain.linearRampToValueAtTime(light+1.3,start+.55*duration);
        filter.gain.linearRampToValueAtTime(light-3,end);
        env.connect(filter).connect(place);
      }else env.connect(place);
      place.connect(rows[back?Math.min(2,section.row+1):section.row]);
      source.start(start,offset+skip);
      source.stop(end+.002);
    }
    const double=held&&!short&&part!=="flutter"&&seconds>.22;
    const partner=neighbor!==undefined && Math.abs(neighbor-midi)<=5
      ?pitches.get(neighbor)![0]:pool[(pick+1)%pool.length];
    const spread=pan<0?1:-1;
    play(exact,false,level,center);
    if(double){
      play(partner,true,level*(brass? .51:.44),center+spread*(brass? .81:.91));
    } else if(bowed&&pool.length>1&&volume>.35) {
      // Only accented strokes bring in the outer desk.
      play(pool[(pick+1)%pool.length],true,level*.46,center+spread*.89);
    }
  };
}
