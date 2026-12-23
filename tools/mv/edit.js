import {counts,cueLists,refrains,outro,pulse} from './sync.js';
// The recording accelerates slightly across the three choruses.
const {sin,cos,PI,max,min,floor}=Math;
const anchors=[[-.25,0],[14.16,40],[25.67,72],[35.72,100],[58.61,164],[70,196],[81.39,228],[104.02,292],[115.26,324],[137.66,388],[148.79,420],[152.64,431]];
export function clock(t){
 let i=1;while(i<anchors.length-1&&t>=anchors[i][0])i++;
 const [a,k]=anchors[i-1],[z,j]=anchors[i];return k+(t-a)*(j-k)/(z-a);
}
const ease=x=>x*x*(3-2*x),clamp=x=>max(0,min(1,x));
const list=[];
// Cameras are [eye, aim, vertical field of view, roll]. Each cut gets
// a pair of dolly marks, optionally with a curved tracking path.
function shot(start,set,mode,action,face,a,z,options={}){
 list.push({start,set,mode,action,face,a,z:z||a,...options});
}
const wide=[0,2,10.8,0,2.4,0,36,0],full=[0,1.34,7,0,1.85,0,37,0],
 beauty=[0,2.45,4.27,0,2.3,.7,38,0],macro=[0,2.43,3.38,0,2.41,.7,36,0],
 low=[-2.1,.42,6.65,0,2,.1,41,-.09],high=[2.6,5.08,6.1,0,1.85,0,41,.115];
shot(0,'void','hunt','boot','happy',[-.7,2.2,2.07,-.24,2.42,.84,36,-.1],beauty,{label:'boot',rush:true});
shot(1.2,'lab','ad','wave','wink',beauty,[.33,1.5,6.5,0,1.96,0,39,.06],{label:'ready'});
shot(2.815,'city','ad','run','happy',[-3.4,.4,6,-1.23,1.79,0,42,.13],[.12,2.16,7.88,-1.94,1.86,0,36,-.04],{label:'logo',speed:1,fx:'rain'});
shot(5.695,'lab','ad','point','star',[1.9,1.53,7.64,1.93,1.87,0,36,-.05],[-1.42,2.73,6.78,1.72,1.94,0,40,.041],{label:'title',fx:'burst'});
shot(8.5,'club','pop','jump','love',[4.2,4.36,11,0,2,0,41,-.12],[-4.8,1.25,8,0,2.34,0,44,.075],{crew:true,curve:1.55});
shot(10.03,'city','ad','run','happy',[4,1.18,4,0,1.43,0,42,.14],[-.83,.56,6,0,2.2,0,42,-.105],{speed:1});
shot(11.45,'lab','ad','float','wink',high,[0,1.84,4.18,0,2.45,.54,39,-.05],{turn:1,rush:true,fx:'dust'});

// Two verses of diegetic credits. A face-off between the people that made
// the commercial and the security software that owns the broadcast.
function credit(i,start){
 const s=i%2?1:-1,dark=i>3,street=[1,2,4,6,8].includes(i),solo=i===9;
 const a=[3.04*s,.88,7.6,1.88*s,1.87,0,37,-.068*s],z=[-.51*s,2.55,5.34,1.27*s,2.04,0,39,.032*s];
 const faces=['wink','happy','star','love','shock','bad','sad','sale','angry','shock'];
 const actions=['point','run','power','idol','run','panic','run','sleep','power','boot'];
 shot(start,street?'city':'lab',dark?'hunt':'ad',actions[i],faces[i],solo?[1.6,1.6,9,2,3.9,-1,36,-.12]:i%3?a:z,
 solo?[-.82,3.76,6.9,1.7,3.94,-1,34,0]:i%3?z:a,
 {credit:i,side:s,speed:street?.56:0,fx:street?'rain':null,warden:solo?'solo':null,frantic:i>=8});
}
[13.42,16.3,19.18,22.07].forEach((t,i)=>credit(i,t));
function build(start,second){
 const pass=Number(second),mode=second?'hunt':'ad';
 for(let i=0;i<2;i++){
  const side=i?-1:1;
  shot(cueLists.build[pass][i*3],second?'vault':'lab',second?'scan':mode,i?'jump':'idol',second?i?'shock':'sad':i?'star':'love',
   [side*2,.64,6.88,side*1.48,1.87,0,40,side*.11],[side*.65,2.33,6.26,side*1.57,2.04,0,39,-side*.035],
   {label:i?'star':'heart',fx:second?null:'burst',side,pass});
 }
 shot(second?73.215:27.82,'city',mode,'run',second?'shock':'happy',
  [-3.6,.65,6,0,1.7,0,42,-.08],[1.84,1.6,7.25,0,second?2.54:1.86,0,43,.035],
  {speed:1,curve:.55,warden:second?'chase':null,fx:'rain',label:second?'target':null});
 shot(second?75.74:30.335,second?'vault':'club',second?'scan':'pop','power',second?'angry':'star',
  [4.3,8.2,10.4,0,1.3,0,43,.19],[0,.6,6.56,0,1.9,0,38,-.04],{crew:!second,rush:true,curve:1.28});
 shot(counts[pass][0],'void',mode,'float',second?'bad':'happy',[0,2,7.6,0,2.2,0,41,0],macro,{pass,label:'count',fx:'dust'});
}
build(24.945,false);
function chorus(pass){
 const mid=pass===1,last=pass===2,r=refrains[pass];
 const club=mid?'virus':last?'freedom':'pop',city=mid?'hunt':last?'free':'ad';
 const at=(time,set,mode,action,face,a,z,options={})=>shot(time,set,mode,action,face,a,z,{pass,...options});
 if(last)at(r.start,'vault','sleep','sleep','sad',[5.3,6.1,11,0,1.5,0,49,.09],[0,2.2,7.68,0,2.12,0,38,0]);
 else if(mid)at(r.start,'city',city,'run','shock',[-1,.3,5.3,0,2.32,0,43,.15],[1.34,.73,8.15,0,2.75,0,42,-.06],{speed:1,warden:'chase',fx:'rain'});
 else at(r.start,'club',club,'jump','love',wide,[1.32,.84,8.76,0,2.22,0,40,.055],{crew:true,fx:'burst',curve:1.37});
 at(r.buy[0],last?'vault':'lab',last?'scan':city,mid?'panic':'groove',mid?'bad':'sale',[.8,2.8,5.85,0,2.05,0,41,.045],[-1.7,1.29,5.7,0,2.1,0,39,-.065],{label:'buy'});
 if(mid){
   at(r.happy,'vault','sleep','boot','off',[4.8,7.2,12.7,0,1.6,0,52,.09],[-.61,1.33,9.5,0,1.75,0,38,0],{curve:1.22});
   at(r.high[0],'vault','scan','panic','shock',low,beauty,{label:'tracked'});
 }else{
   at(r.happy,'club',club,'dance',last?'angry':'star',high,low,{crew:true,curve:2.28,backup:'groove'});
   at(r.high[0],'club',club,'jump','wink',low,[1.15,.42,8,0,2.25,0,39,.08],{crew:true,fx:'burst',label:'high'});
 }
 if(last){
   at(r.kawaii,'city','hunt','run','shock',[2.5,1.5,7.6,0,2.54,0,46,-.08],[-2.65,.71,7.05,0,2.23,0,44,.09],{warden:'chase',speed:.87,fx:'rain'});
   at(r.click[0]-.21,'vault','scan','power','angry',[.02,1.62,8.3,1.91,2.06,0,39,0],[-1.22,2.31,6.93,1.91,2.06,0,39,0],{label:'hack'});
   at(r.love,'vault','release','defy','angry',[.1,2.16,6.87,0,1.97,0,36,.03],[-1.07,1.01,10.8,0,2.38,0,43,-.048],{label:'release'});
   at(r.quick[2]-.225,'city','free','power','angry',[.3,.83,7.72,0,2.63,0,44,.055],[.25,1.44,6.62,0,1.94,0,40,-.076],{warden:'break',fx:'dust'});
 }else{
   at(r.kawaii,mid?'vault':'lab',mid?'scan':city,mid?'panic':'point',mid?'bad':'love',[.73,2.28,6.5,1.68,1.97,0,39,.05],[-1.89,1.31,6.9,1.81,1.84,0,40,-.045],{label:'click'});
   at(r.love,'city',city,'run',mid?'shock':'wink',[3.54,.48,5,0,1.74,0,45,-.08],[-3.28,2.04,4.4,0,1.93,0,42,.085],{speed:1,curve:1.43,fx:'rain',warden:mid?'chase':null,label:'quick'});
 }
 at(r.fun,last?'vault':'lab',last?'release':city,mid?'panic':last?'defy':'float',mid?'shock':last?'love':'star',[-1.3,4,6,0,2.15,0,44,-.24],[1.1,.87,6.76,0,2.11,0,39,.13],{turn:mid||last?0:1,fx:'burst',crew:!mid&&!last,liberated:last});
 at(r.pop[0],'club',club,mid?'panic':'jump',mid?'bad':'star',[2.32,1,7.5,0,2.14,0,39,.09],[-.59,.66,9.4,0,2.3,0,41,-.04],{crew:true,fx:'burst',label:'pop'});
 at(r.smile,'club',club,mid?'power':'dance',mid?'bad':'happy',[1,10.8,5,0,1.52,0,46,-.2],[-2.1,2.12,9.3,0,2.47,0,38,.024],{crew:true,curve:2.55,backup:mid?'panic':'jump',label:mid?'tracked':'la'});
 at(r.more,mid?'vault':'club',mid?'scan':club,mid?'panic':'dance',mid?'shock':'star',[-3,.5,6.87,0,2,0,43,.12],[2.43,1.76,7.5,0,2,0,40,-.087],{crew:!mid,curve:1.41,fx:mid?null:'burst'});
 at(r.again[0],'city',city,'run',last?'love':mid?'bad':'sale',low,[.24,2.39,4.69,0,2.35,.2,38,.091],{speed:1,label:'buy',final:true});
 at(r.cry,'void',city,last?'boot':'sleep','sad',[.74,1.77,4.7,0,2.12,.66,36,.085],[-.05,1.79,3.58,0,2.01,.5,37,0],{label:'cry'});
}
chorus(0);
[58.97,61.83,64.68,67.53].forEach((t,i)=>credit(i+4,t));
build(70.37,true);
chorus(1);
credit(9,104.54);credit(8,107.365);
shot(110.525,'city','hunt','run','shock',[1.22,2.5,8,0,3.95,-.5,39,.16],[-.47,3.4,3.8,0,3.9,-1,32,0],{warden:'solo',speed:.82,fx:'rain',label:'repeat'});
shot(113.10,'void','hunt','sleep','sad',[.15,2.1,3.98,0,1.98,.65,36,0],[0,2.32,4.35,0,2.04,.7,38,0],{label:'again'});
shot(114.49,'vault','sleep','power','angry',beauty,full,{label:'then'});
chorus(2);
shot(137.98,'city','free','run','love',[3.11,.45,6.1,0,2.1,0,43,.07],[-2.25,2.1,7,0,1.8,0,38,-.08],{crew:true,speed:1,fx:'burst',curve:1.75,label:'bye',pass:0});
shot(140.765,'vault','release','dance','star',[4.8,7.2,12.7,0,1.6,0,52,.12],[0,1.4,8.3,0,2.1,0,41,0],{fx:'dust',liberated:true,label:'bye',pass:1});
shot(143.555,'club','freedom','jump','love',[5,6.61,11,0,2,0,40,.165],[-.3,1.47,9.54,0,2.17,0,39,-.06],{crew:true,curve:1.58,fx:'burst',label:'bye',pass:2});
shot(146.34,'void','free','wave','wink',[.88,1.32,6.9,-1.62,1.74,0,42,.13],[-.21,2.06,5.95,-1.47,1.98,0,39,-.04],{label:'thanks',fx:'dust'});
shot(149.47,'void','free','dance','love',[0,2.73,7.44,0,1.11,0,41,0],[0,2.48,7.4,0,1.29,0,41,0],{label:'end'});
export function cut(t,b,hit){
 const idx=list.findLastIndex(s=>t>=s.start);
 const s={...list[idx]},duration=(list[idx+1]?.start??152.64)-s.start;
 const dt=t-s.start,u=s.u=clamp(dt/duration);
 s.dt=dt;
 const k=s.rush?1-(1-u)**2.4:.35*u+.65*ease(u);
 s.cam=s.a.map((v,i)=>v+((s.z[i]||0)-v)*k);
 const arch=sin(k*PI);
 s.cam[2]+=arch*(s.curve||0);
 // The lens follows the authored dolly. Percussion drives lights and poses.
 if(s.turn)s.spin=s.turn*PI*2*ease(clamp((u-.1)*1.23));
 const dark=s.mode==='virus'||s.mode==='hunt';
 const exit=clamp(1-(duration-dt)/.155),enter=clamp(1-dt/.16);
 const wipe=enter*enter+exit*exit;
 s.zoom=s.rush?.09*wipe:0;
 s.glitch=dark?wipe*.18:0;
 if(s.label==='boot'){s.fade=clamp(dt*6);s.black=.69*(1-u)}
 if(s.label==='release')s.face=u>.63?'star':'angry';
 if(s.label==='buy'||s.label==='bye'||s.label==='quick'||s.label==='pop'||s.label==='high'){
   const timing=s.label==='bye'?outro[s.pass]:refrains[s.pass][s.final?'again':s.label];
   const p=pulse(t,timing,.21);
   s.accent=p;
 }
 if(s.label==='cry'){
   s.sad=s.pass===2?0:ease(clamp((dt-1.10)/.30));s.face=dt<1.25?'happy':s.pass===2?'love':'sad';s.black=.54;
   s.glitch=(s.pass<2?.36:.09)*max(0,1-Math.abs(u-.45)*12);
 }
 if(s.warden==='break')s.flash=.65*max(0,1-Math.abs(u-.256)*10);
 if(s.label==='tracked'||s.label==='target'){s.mono=.43;s.glitch+=.028*hit}
 if(s.label==='count')s.black=1;
 if(s.label==='release'){
   const rip=ease(clamp(1-Math.abs(u-.49)*6));
   s.zoom=Math.max(s.zoom,rip*.14);s.flash=.29*rip;
   s.cam[6]+=.7*rip;
 }
 if(s.label==='repeat'&&t<111.755){
   const p=pulse(t,[110.525,110.875,111.225]);
   s.glitch=.18*p;
 }
 if(s.label==='end'){s.fade=clamp((152.51-t)*3.3);s.rise=.025}
 return s;
}
