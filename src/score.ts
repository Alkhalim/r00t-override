import {seatPlayers} from "./stage.ts";
import {rootEncounter} from "./root-score.ts";
import {meshEncounter} from "./mesh-score.ts";
import {afterHours} from "./after-hours.ts";
import type {Direction} from "./director.ts";
// The Mesh score. All times are scheduled on the audio clock, independent of
// the speed of card animations. Pitches are semitone offsets from the tonic.
import type { MiniBoss, FinalBoss } from "./missions.ts";

type Theme = {title:string; bpm:number; key:number; weight:number};
function track(title:string, bpm:number, key:number, weight:number):Theme {
  return {title,bpm,key,weight};
}

export const tracks = {
  night: track("The night shift", 76, 30, 0),
  ingress: track("Under glass", 91, 30, 1),
  identity: track("Borrowed names", 98, 33, 1),
  memory: track("Cold storage", 102, 29, 1),
  consensus: track("Quorum", 110, 31, 1),
  arbiter: track("Casting vote", 109, 29, 2),
  undertow: track("Below the cut", 87, 32, 2),
  pendulum: track("Dead centre", 116, 34, 2),
  votive: track("Light a candle", 84, 31, 2),
  clamp: track("Pressure seal", 100, 28, 2),
  vise: track("Ratchet teeth", 124, 30, 2),
  purger: track("Exchange transfusion", 106, 33, 2),
  pylon: track("Black monolith", 96, 29, 3),
  choir: track("Litany in red", 90, 30, 3),
  crown: track("Throne of mirrors", 120, 32, 3),
  furnace: track("White heat", 132, 28, 3),
  janus: track("Both faces", 113, 31, 3),
  restored: track("Open channel", 80, 30, 0),
  severed: track("No carrier", 66, 30, 0),
} satisfies Record<MiniBoss | FinalBoss | "night" | "ingress" | "identity" | "memory" | "consensus" | "restored" | "severed", Theme>;
export type Track = keyof typeof tracks;

export type Voice = "tine"|"mono"|"rim"|"arc"|"impact"|"vocal"|"rotor"|"pad"|"brass"|"wire"|"tail"|"chime"|"choir"|"reed"|"sub"|"pulse"|"drive"|"kick"|"snare"|"metal"|"tom"|"hat"|"wash"|"swell";
type Instrument = { pcm:AudioBuffer; key:number; attack:number; release:number };
type Bank = Record<Voice,Instrument>;
const tau = Math.PI * 2;
const sine = (cycles:number) => Math.sin(tau * cycles);

// Build one small instrument bank per context, never per theme. The browser
// resamples these voices. No network request or CORS dependency on file://.
export async function instruments(ctx: BaseAudioContext, pause?:()=>Promise<void>) {
  // Yield between short blocks in live play. Offline rendering needs no pauses.
  const recordings=loadPlayers(ctx);
  let lastYield=performance.now();
  const hz = 44100;
  let seed = 603013;
  const noise = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 2147483648 - 1);
  async function sample(key:number, seconds:number, attack:number, release:number,
                  synth:(t:number,phase:number,air:number,body:number)=>number): Promise<Instrument> {
    const pcm = ctx.createBuffer(1,Math.floor(hz*seconds),hz);
    const data = pcm.getChannelData(0), frequency = 440 * 2**((key-69)/12);
    let low = 0, mid = 0;
    for(let i=0;i<data.length;i++){
      if(pause && !(i%8192) && performance.now()-lastYield>=6) {
        await pause();
        lastYield=performance.now();
      }
      const n = noise();
      low += .061*(n-low);
      mid += .49*(n-mid);
      const t = i/hz;
      data[i] = synth(t,t*frequency,n-mid,low)*Math.min(1,(data.length-i)/500);
    }
    return {pcm,key,attack,release};
  }
  // Print two different performances for the left and right sides. Pitch
  // drift, oscillator phase and envelope evolve within a note, not per hit.
  function ensemble(brass:boolean) {
    let a=0,b=0,c=0;
    const saw=(p:number)=>2*(p-Math.floor(p+.5));
    return (t:number,p:number)=>{
      const vibrato=.014*sine(t*4.67)*(1-Math.exp(-t*1.6));
      const q=p+vibrato+.045*sine(t*.62)-.067*Math.exp(-t*19);
      const osc=.47*saw(q*1.006)+.36*saw(q*.991+.13)+.29*saw(p*2.005+.25)
        +.28*saw(q*.998+.47)-.21*saw(1.002*q+.16+.095*sine(t*.61))+.13*saw(p*3.013);
      const k=brass ? .125+.34*Math.exp(-t*2.3)+.048*sine(t*1.41)
        :.16+.084*sine(.28*t-.88)+.06*sine(.57*t+.6);
      a+=k*(osc-.68*c-a);
      b+=k*(a-b);
      c+=k*(b-c);
      return Math.tanh(2.4*c+.15*sine(p)+.1*sine(q*1.006));
    };
  }
  // An excited delay line under a pick transient. The shorter loop at
  // the bridge suppresses a group of harmonics and softens over time.
  function wire(){
    const ring=new Float32Array(200);
    let cursor=0,last=0;
    return (t:number,p:number,air:number,body:number)=>{
      const next=(cursor+1)%ring.length, delayed=ring[cursor];
      ring[cursor]=(t<1/220?air*.78+body*.48:0)
        +.996*(delayed*.7+ring[next]*.3);
      const bridge=ring[(cursor+52)%200];
      cursor=next;
      last+=.155*(delayed-bridge-last);
      return Math.tanh(1.85*last)+.29*sine(p)*Math.exp(-1.41*t)
        +.12*sine(2.002*p)*Math.exp(-2*t);
    };
  }
  // Gated diffusion behind each hit. Shape the noise in bands so the
  // snare has a broad crack without competing with the bright hat.
  function drumRoom(){
    let dark=0,bright=0;
    return (t:number,p:number,air:number,body:number)=>{
      dark+=.11*(air-dark);
      bright+=.62*(air-bright);
      const early=Math.min(1,t*38)*Math.exp(-3.2*t);
      const gate=1/(1+Math.exp((t-.214)*110));
      return ((bright-dark)*1.34+.42*body)*early*gate;
    };
  }
  const bank:Bank = {
    // Narrow pulse with a slow pitch scoop. The upper partials recede
    // faster than the fundamental, keeping long notes out of the way.
    arc:await sample(59,4.7,.019,.88,(t,p)=>{
      const q=p+.023*sine(4.88*t)*(1-Math.exp(-4*t))+.17*Math.exp(-32*t);
      const air=.055+.21*Math.exp(-3.9*t);
      return Math.tanh(.51*sine(q+air*sine(2*q))+.29*sine(2.004*q+.02*sine(t*2))+
        .23*sine(q*.994)+.2*sine(3.008*q)+.07*sine(6.014*q)+air*.47*sine(q*5));
    }),
    // Layer a falling drum skin, a struck shell and the longer low
    // resonance of a large empty space. Print it once for all bosses.
    impact:await sample(36,3.8,.001,.82,(t,p,a,b)=>{
      const q=43*t+1.49*(1-Math.exp(-45*t))+.29*(1-Math.exp(-369*t));
      const skin=.94*sine(q)+.55*sine(1.48*q+.08*sine(2.4*t))+.42*sine(q*2.813);
      const shell=.54*sine(315*t+.45*sine(219*t))+.28*sine(494*t)+.18*sine(610*t);
      return Math.tanh((skin+1.22*b)*Math.exp(-t*2.98)+
        (shell+.51*a)*Math.exp(-t*16)+.31*sine(98.4*t)*Math.exp(-t*1.73));
    }),
    // Slowly open two clusters of overtones to suggest a distant voice.
    vocal:await sample(58,9,.92,2.38,(t,p,a,b)=>{
      const q=p+.02*sine(4.62*t)+.07*sine(.38*t)+.09*Math.exp(-t*4);
      const vowel=.5-.5*sine(t*.28+.15);
      const low=.35*sine(q)+.25*sine(q*1.004)+.15*sine(2*q)+.17*sine(2.99*q);
      const high=.24*sine(4*q)+.19*sine(5.006*q)+.11*sine(8.997*q)+.054*sine(10.006*q);
      return (low+high*vowel+.045*b)*(.69+.19*sine(t*.66)+.12*sine(t*.23));
    }),
    // Steel-string buzz through a narrow moving resonance.
    rotor:await sample(39,4,.015,.44,(t,p,a,b)=>{
      const curve=.54+.32*sine(t*.67)+.18*Math.exp(-9*t);
      const q=p+.05*sine(t*1.71)+.013*sine(t*5.04)+.011*b;
      const edge=sine(2*q+.27*sine(3.008*q))+sine(1.982*q+.34*sine(4.013*q));
      return Math.tanh(1.27*sine(q)+curve*edge+.37*sine(5.018*q)+.24*sine(q*6.985));
    }),
    pad:await sample(56,7,.38,1.81,ensemble(false)),
    brass:await sample(61,5,.026,.64,ensemble(true)),
    wire:await sample(57,3.8,.001,1.26,wire()),
    tail:await sample(36,.4,.004,.12,drumRoom()),
    // A resonant metallic strike with a slow, unstable second partial.
    chime:await sample(68,4.7,.002,1.7,(t,p,a)=>{
      const q=p+.032*sine(t*.83);
      return .41*sine(q)*Math.exp(-t*1.37)+.19*sine(2.012*q)*Math.exp(-t*1.8)
        +.26*sine(3.018*q+.19*sine(2*p)*Math.exp(-5*t))*Math.exp(-t*3)
        +.13*sine(5.41*p)*Math.exp(-4.3*t)+.06*sine(7.08*p)*Math.exp(-8*t)+.12*a*Math.exp(-100*t);
    }),
    choir:await sample(57,6,.29,1.27,(t,p)=>{
      const q=p+.024*sine(t*4.36)+.047*sine(.61*t);
      return .28*sine(q)+.19*sine(q*1.006)+.22*sine(q*1.995)+.15*sine(q*2.998)
        +.105*(1+.54*sine(.75*t))*sine(q*4.01)+.071*sine(q*5.01)+.082*sine(q*8)+.045*sine(q*11.01);
    }),
    reed:await sample(60,4,.059,.61,(t,p)=>{
      const q=p+.026*sine(4.92*t)*(1-Math.exp(-4*t))-.11*(1-Math.exp(-18*t));
      return .48*sine(q+.15*sine(2*q))+.23*sine(.995*q)+.175*sine(3*q+.11*sine(.7*t))+.103*sine(5*q);
    }),
    sub:await sample(31,6,.009,.12,(t,p)=>
      .82*sine(p)+.24*sine(2*p)+.14*sine(3*p)*Math.exp(-t*3)),
    // The sub stays centred. Separate, saturating upper voices carry the
    // pitch over small speakers and open the filter with each new attack.
    pulse:await sample(41,3,.002,.128,(t,p)=>{
      const a=.81*Math.exp(-t*9)+.094;
      const q=p+.032*Math.exp(-67*t);
      return Math.tanh(1.6*(sine(q+a*sine(q*2.003))+.6*sine(p*1.997)
        +.37*sine(3.01*p)+a*.48*sine(5*p)))*(.55+.4*Math.exp(-5*t));
    }),
    drive:await sample(42,3,.006,.22,(t,p,a)=>{
      const mod=.53*Math.exp(-t*8)+.26+.2*sine(1.37*t);
      const q=p+mod*sine(p*3.006+.14*sine(p*5));
      const r=p*.989+mod*sine(p*2.976);
      return Math.tanh(2.5*(sine(q)+.68*sine(r)+.4*sine(q*2)+.18*sine(p*7)))*(.63+.3*Math.exp(-t*11))
        +.125*a*Math.exp(-t*65);
    }),
    kick:await sample(36,.57,.0005,.08,(t,p,a,b)=>{
      const q=t*49+2.01*(1-Math.exp(-t*67))+.36*(1-Math.exp(-t*465));
      return Math.tanh(1.91*sine(q)*Math.exp(-10*t)+.69*sine(q*2.01)*Math.exp(-28*t)+.25*sine(q*3.03)*Math.exp(-25*t))
        +(.31*a+.85*b+.32*sine(t*1940))*Math.exp(-186*t);
    }),
    snare:await sample(36,.52,.0006,.092,(t,p,a,b)=>{
      const snap=(d:number)=>t<d?0:Math.exp(-(t-d)*140);
      const skin=.86*sine(186*t+.21*(1-Math.exp(-92*t)))+.35*sine(329*t)+.21*sine(471*t);
      return Math.tanh(1.47*skin*Math.exp(-17*t)+(a*.37+b*1.51)*
        (.78*Math.exp(-17*t)+.69*snap(0)+.41*snap(.012)+.36*snap(.021)));
    }),
    metal:await sample(36,1.24,.001,.21,(t,p,a,b)=>{
      const steel=sine(746*t+.54*Math.exp(-9*t)*sine(938*t))+.49*sine(1251*t)+.25*sine(2109*t);
      return (.3*steel+.56*b)*Math.exp(-9*t)+(.33*a+.48*sine(234*t))*Math.exp(-34*t);
    }),
    tom:await sample(36,.95,.001,.125,(t,p,a,b)=>{
      const q=93*t+.62*(1-Math.exp(-36*t));
      return Math.tanh((.79*sine(q)+.27*sine(q*1.62)+.15*sine(q*2.41))*Math.exp(-6.3*t))
        +(.15*a+1.12*b)*Math.exp(-68*t);
    }),
    hat:await sample(36,.39,.0006,.056,(t,p,a)=>
      (.61*a+.12*sine(6207*t+.33*sine(t*3218))+.09*sine(8821*t))*Math.exp(-44*t)),
    wash:await sample(36,2.1,.003,.4,(t,p,a,b)=>
      (a*.32+b*.51+.056*sine(t*3017+.48*sine(5739*t)))*Math.exp(-t*2.95)),
    swell:await sample(36,3.8,.03,.35,(t,p,a,b)=>(.11*a+.93*b)*Math.sin(Math.PI*t/3.8)**2),
    // Electric tine, including the hammer knock and a loose, beating tine.
    tine:await sample(59,5.3,.002,1.35,(t,p,a,b)=>{
      const tap=Math.exp(-10*t), age=Math.exp(-1.04*t);
      const q=p+.036*sine(.87*t)+.014*sine(4.3*t);
      const tine=.53*sine(q+(.09*age+.19*tap)*sine(2.001*q))+.26*sine(q*.997);
      const fork=.165*sine(3.008*p)+.14*sine(6.982*p)+.06*sine(10.03*p);
      return Math.tanh((tine+fork*age)*age+.4*b*tap+.16*a*Math.exp(-254*t));
    }),
    // A sliding oscillator pair with delayed vibrato. The filter opens
    // into the note, then closes as the sustain decays.
    mono:await sample(64,5.9,.036,.55,(()=>{
      let low=0,band=0;
      const saw=(x:number)=>2*(x-Math.floor(x+.5));
      return (t:number,p:number)=>{
        const q=p+.35*Math.exp(-29*t)+.044*sine(t*5.36)*(1-Math.exp(-3.3*t));
        const wave=.65*saw(q)+.39*saw(.994*q+.14)+.23*saw(q*2.003)+.31*sine(q);
        const cutoff=.101+.21*(1-Math.exp(-8*t))*Math.exp(-1.26*t);
        band+=cutoff*(wave-low-.81*band);
        low+=cutoff*band;
        return Math.tanh(low*1.5)*(.91+.086*sine(2*t))*Math.exp(-.09*t);
      };
    })()),
    rim:await sample(36,.4,.0005,.12,(t,p,a,b)=>
      (.6*sine(491*t)+.49*sine(1258*t)+.19*sine(2391*t)+1.85*b)*Math.exp(-49*t)
      +.31*a*Math.exp(-114*t)+.18*b*Math.exp(-18*t)),
  };
  // Convolution requires the device rate, unlike pitched buffer sources.
  const room=ctx.createBuffer(2,Math.floor(2.85*ctx.sampleRate),ctx.sampleRate);
  for(let ch=0;ch<2;ch++){
    const data=room.getChannelData(ch);
    let s=0;
    for(let i=0;i<data.length;i++){
      const t=i/ctx.sampleRate;
      s+=.46*(noise()-s);
      data[i]=s*Math.exp(-t*2.12)*Math.min(1,Math.max(0,(t-.031)/.044));
    }
  }
  return {bank,room,players:await recordings};
}

export type Pressure = { strain:number; trace:number };
export function pressure(v:{strain:number;trace:number;pings:number}, limits:{strain:number;trace:number}):Pressure {
  const scale=(x:number)=>Math.min(1,Math.max(0,x));
  return {
    strain:scale((v.strain/limits.strain-.38)/.55),
    trace:scale((v.pings+v.trace/limits.trace-.34)/2.45),
  };
}

// The optional recordings are kept outside the main JS bundle. A local
// script also works when the game is opened from file:// without a server.
export type Desk = "bow"|"pulseBow"|"viola"|"high"|"flutter"|"horn"|"bone"|"drum"|"iron";
type Sample<T> = [T,number,number,number,("strong"|"soft"|"staccato")?];
export type Take = Sample<Desk>;
type Hit = Sample<"snare"|"wash">;
export type Players = {pcm:AudioBuffer; notes:Take[]; hits:Hit[]};
async function loadPlayers(ctx:BaseAudioContext):Promise<Players|undefined> {
  const host=globalThis as typeof globalThis & {rootOrchestra?:{notes:(Take|Hit)[];audio:string}};
  try {
    if(!host.rootOrchestra && typeof document!=="undefined" && document.URL!=="about:blank"){
      await new Promise<void>(resolve=>{
        const script=document.createElement("script");
        const done=()=>{clearTimeout(timer);script.remove();resolve()};
        const timer=window.setTimeout(done,3200);
        script.onload=script.onerror=done;
        script.src="./art/sound/orchestra.js";
        document.head.append(script);
      });
    }
    const parts=host.rootOrchestra;
    if(!parts)return;
    const bytes=atob(parts.audio), raw=new Uint8Array(bytes.length);
    for(let i=0;i<bytes.length;i++)raw[i]=bytes.charCodeAt(i);
    const pcm=await ctx.decodeAudioData(raw.buffer);
    if(parts.notes.every(([, ,offset,duration])=>offset+duration<=pcm.duration)){
      const notes:Take[]=[], hits:Hit[]=[];
      for(const row of parts.notes){
        if(row[0]==="snare"||row[0]==="wash")hits.push(row);
        else notes.push(row);
      }
      return {pcm,notes,hits};
    }
  } catch {
    // Older browsers and incomplete local installs can use the synth score.
  }
}

// The acoustic strike supplies the moving wires and shell of the drum.
// The dry electronic attack still lands with the bass. The recorded tail
// decays on its own, without re-triggering the noise on every backbeat.
function liveKit(ctx:BaseAudioContext, players:Players, send:AudioNode) {
  const count={snare:0,wash:0};
  return (name:"snare"|"wash",when:number,volume:number,pan:number,pitch:number)=>{
    const quiet=name==="snare" && volume<.21;
    const takes=players.hits.filter(t=>t[0]===name && (t[4]==="soft")===quiet);
    if(!takes.length)return false;
    const index=count[name]++;
    const [,,offset,duration]=takes[index%takes.length];
    const hit=ctx.createBufferSource(),amp=ctx.createGain(),position=ctx.createStereoPanner();
    hit.buffer=players.pcm;
    const rate=2**((pitch-36+(name==="snare"?-2.35:-.3)+[0,-.39,.24,-.08][index%4])/12);
    hit.playbackRate.value=rate;
    const end=when+Math.min(name==="snare"?1.5:3.6,(duration-.015)/rate);
    position.pan.value=pan+(index%2?-.08:.08);
    amp.gain.setValueAtTime(volume*(name==="snare"?1.46:1.04),when);
    amp.gain.exponentialRampToValueAtTime(.0001,end);
    hit.connect(amp).connect(position).connect(send);
    hit.start(when,offset);
    hit.stop(end);
    return true;
  };
}

type Send="dry"|"wet"|"echo"|"bed"|"bass";
export interface ScoreBar extends Direction,Pressure {
  id:Track; index:number; key:number; bpm:number;
  note(name:Voice,tick:number,n:number,length:number,volume:number,pan?:number,bus?:Send):void;
  kit(name:Voice,tick:number,amp:number,pan?:number,bus?:Send,pitch?:number):void;
  wide(name:Voice,tick:number,n:number,len:number,amp:number,bus?:Send):void;
  seat(part:Desk,tick:number,n:number,len:number,amp:number,pan?:number,swell?:number,alt?:number):void;
  breathe(tick:number):void;
}
const substitute:Record<Desk,Voice>={high:"arc",bow:"pad",pulseBow:"wire",viola:"wire",drum:"impact",
  horn:"brass",bone:"brass",iron:"metal",flutter:"vocal"};
export function perform(c:ScoreBar){
  const weight=tracks[c.id].weight;
  if(!weight)afterHours(c);
  else if(weight===3)rootEncounter(c);
  else meshEncounter(c);
}

export function arrangement(ctx:BaseAudioContext, out:AudioNode, samples:Awaited<ReturnType<typeof instruments>>, id:Track) {
  const piece = tracks[id], {key,bpm,weight}=piece, unit=15/bpm;
  const gain=(level:number,to?:AudioNode)=>{
    const node=ctx.createGain();
    node.gain.value=level;
    if(to)node.connect(to);
    return node;
  };
  const bus=gain(1,out), trim=gain(.62,bus);
  const base=gain(1,trim);
  const hall=ctx.createConvolver();
  hall.buffer=samples.room;
  const roomTone=ctx.createBiquadFilter();
  roomTone.type="highpass";
  roomTone.frequency.value=156;
  hall.connect(roomTone).connect(gain(id==="night" ? 1.17 : weight===3 ? 1.24 : .96,trim));
  const delay=ctx.createDelay(1), filter=ctx.createBiquadFilter();
  filter.frequency.value=2950;
  delay.delayTime.value=unit*3;
  delay.connect(filter);
  filter.connect(gain(.28,delay));
  const reflection=ctx.createStereoPanner();
  reflection.pan.value=.36;
  filter.connect(reflection).connect(gain(.29,trim));
  filter.connect(gain(.36,hall));
  const wet=gain(1,base), echo=gain(1,wet);
  wet.connect(gain(.84,hall));
  echo.connect(delay);

  // A darker return for the close snare and cymbal mics. Keep the
  // electronic transient on the dry side for timing against the click.
  const overhead=ctx.createBiquadFilter();
  overhead.type="highshelf";
  overhead.frequency.value=4300;
  overhead.gain.value=-2.4;
  overhead.connect(wet);
  const hits=samples.players&&liveKit(ctx,samples.players,overhead);
  function voice(name: Voice, at:number, pitch:number, seconds:number, volume:number, pan=0, to:AudioNode=base) {
    if(volume<=0)return;
    if((name==="snare"||name==="wash") && hits?.(name,at,volume,pan,pitch))
      volume*=name==="snare"?.32:.47;
    if(name==="tail"&&samples.players?.hits.length)volume*=.33;
    if(name==="drive")volume*=.64;
    if(name==="rotor")volume*=.79;
    if(weight===3 && (name==="chime"||name==="wire"))volume*=.81;
    const {pcm,key,attack,release}=samples.bank[name];
    const src=ctx.createBufferSource(), env=ctx.createGain();
    src.buffer=pcm;
    src.playbackRate.value=2**((pitch-key)/12);
    const start=at+Math.min(attack,seconds*.76);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(volume,start);
    env.gain.setValueAtTime(volume,at+seconds);
    env.gain.exponentialRampToValueAtTime(volume*.14,at+seconds+release*.55);
    env.gain.exponentialRampToValueAtTime(.00003,at+seconds+release);
    src.connect(env);
    if(pan) {
      const field=ctx.createStereoPanner();
      field.pan.value=pan;
      env.connect(field).connect(to);
    } else env.connect(to);
    src.start(at);
    src.stop(at+seconds+release+.02);
  }

  const bed=gain(1,wet), bassBus=gain(1,base);
  const air=ctx.createBiquadFilter();
  air.frequency.value=4100;
  air.Q.value=.4;
  air.connect(bed);
  // Sidechain only the bed and bass. The pick, backbeat and warning
  // sounds stay intelligible through the bass drum.
  function breathe(at:number){
    for(const [fader,depth] of [[bassBus,.16],[bed,.69]] as const) {
      fader.gain.setValueAtTime(1,at);
      fader.gain.linearRampToValueAtTime(depth,at+.008);
      fader.gain.exponentialRampToValueAtTime(1,at+unit*1.52);
    }
  }
  const players=samples.players && seatPlayers(ctx,samples.players,wet);
  const sends={dry:base,wet,echo,bed:air,bass:bassBus};
  let risk={strain:0,trace:0};
  function bar(index:number, start:number,direction:Direction={
    mode:"engage",modeBar:index,focus:"even",progress:0,moment:"none"
  }){
    const at=(step:number)=>start+unit*step;
    const c:ScoreBar={
      id,index,key,bpm,...direction,...risk,
      note(v,t,n,len,amp,pan=0,to="dry"){
        voice(v,at(t),key+n,unit*len,amp,pan,sends[to]);
      },
      kit(v,t,amp,pan=0,to="dry",pitch=36){
        voice(v,at(t),pitch,v==="wash"?1.8:.69,amp,pan,sends[to]);
      },
      wide(v,t,n,len,amp,to="bed"){
        c.note(v,t,n-.064,len,amp,-.88,to);
        c.note(v,t+.103,n+.061,len*.98,amp,.88,to);
      },
      seat(part,t,n,len,amp,pan,swell,alt){
        if(amp<=0)return;
        if(players)players(part,at(t),key+n,len*unit,amp,alt,pan,swell);
        else c.note(substitute[part],t,n,len,.57*amp,pan,"wet");
      },
      breathe(t){breathe(at(t))}
    };
    perform(c);
  }
  function intensity(p:Pressure,at=ctx.currentTime,fade=.39) {
    risk=p;
    air.frequency.setTargetAtTime(3300+3600*p.strain+1700*p.trace,at,fade);
    filter.frequency.setTargetAtTime(2450+2600*p.trace,at,fade);
    base.gain.setTargetAtTime(1-.10*Math.max(p.strain,p.trace),at,fade);
  }
  return { bar, intensity, bus, seconds:unit*16, dispose(){
    bus.disconnect();
    filter.disconnect();
    delay.disconnect();
    hall.disconnect();
    overhead.disconnect();
    air.disconnect();
    roomTone.disconnect();
  }};
}


