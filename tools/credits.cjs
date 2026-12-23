// R00T Override · a Meridian Shopping Network transmission.
// Run from project root with @napi-rs/canvas 1.2.1 and FFmpeg on PATH.
// node tools/credits.cjs "Kawaii Buy-Buy-Buy.mp3" output.mp4
const {createCanvas,GlobalFonts,loadImage,Path2D}=require('@napi-rs/canvas');
const fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events');
GlobalFonts.registerFromPath('art/fonts/Anton-Regular.ttf','Poster');
const W=1280,H=720,pi=Math.PI,tau=2*pi,{sin,cos,abs,min,max,floor,pow}=Math;
const sw=+(process.env.FILM_WIDTH||1920),sh=sw*9/16;
const stage=createCanvas(sw,sh),c=stage.getContext('2d');
const ink='#160f2c',white='#fff5de',pink='#ff5a9a',red='#ff325a',cyan='#51f7ed',lemon='#ffe545',lilac='#b5a2ff',blue='#4554eb',plum='#412754';
let t,b,beat,hit,bob,art={};
const clamp=x=>max(0,min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),fract=x=>x-floor(x);
const rand=i=>fract(sin(75.587*i+17.54)*15833.11);
function at(x,y,s,r,fn,sy=s){c.save();c.translate(x,y);if(r)c.rotate(r);c.scale(s,sy);fn();c.restore()}
function alpha(a,fn){c.save();c.globalAlpha*=clamp(a);fn();c.restore()}
function fill(col){c.fillStyle=col;c.fill()}
function edge(col,w){if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function box(x,y,w,h,r,col,l=0,out=ink){c.beginPath();c.roundRect(x,y,w,h,r);fill(col);edge(out,l)}
function oval(x,y,w,h,col,l=0,out=ink){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);fill(col);edge(out,l)}
function line(x,y,u,v,col,w=4){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);edge(col,w)}
function path(d,col,w=0,stroke=ink){const p=new Path2D(d);if(col){c.fillStyle=col;c.fill(p)}if(w){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}}
function label(str,x,y,size,color=ink,width=1200,font='Poster',align='center',outline=0,out=ink){
 c.font=(font==='Poster'?'':'bold ')+size+'px "'+font+'"';c.textAlign=align;c.textBaseline='middle';
 const scale=min(1,width/max(1,c.measureText(str).width));
 c.save();c.translate(x,y);c.scale(scale,1);if(outline){c.strokeStyle=out;c.lineWidth=outline;c.strokeText(str,0,0)}
 c.fillStyle=color;c.fillText(str,0,0);c.restore();
}
const mono=(s,x,y,sz,col,w=1200)=>label(s,x,y,sz,col,w,'Consolas');
function slogan(s,x,y,size,col,width,tilt=0,stroke=ink){
 at(x,y,1,tilt,()=>{label(s,6,9,size,stroke,width,'Poster','center',size*.104,stroke);label(s,0,0,size,col,width,'Poster','center',size*.093,stroke)})
}
function stamp(x,y,r,points,col,rot=0,w=4,ratio=.63){
 c.beginPath();for(let i=0;i<points*2;i++){let a=rot+i*pi/points-pi/2,k=r*(i%2?ratio:1);c.lineTo(x+k*cos(a),y+k*sin(a))}c.closePath();fill(col);edge(ink,w)
}
function heart(x,y,size,col,l=4,r=0){at(x,y,size/50,r,()=>path('M0 45 C-12 31 -48 9 -48 -15 C-48 -40 -18 -49 0 -25 C18 -49 48 -40 48 -15 C48 9 12 31 0 45Z',col,l*50/size))}
function star(x,y,r,col=white,angle=0){stamp(x,y,r,4,col,angle,0,.26)}
function bars(x,y,w,h,col=ink){
 for(let i=0;i<w-6;){let s=1+floor(5*rand(i+48));rect(x+i,y,s,h,col);i+=s+2+floor(rand(i+29)*4)}
}
function cursor(x,y,s=1){
 at(x,y,s,-.21,()=>{path('M0 0 L0 74 L18 58 L31 86 L45 79 L32 53 L60 53Z',white,6);line(9,24,9,47,pink,5)})
}
function beam(x,y,r,cl,count=24){
 at(x,y,1,r,()=>{c.beginPath();for(let i=0;i<count;i++){let a=i*tau/count;c.moveTo(0,0);c.lineTo(1700*cos(a),1700*sin(a));c.lineTo(1700*cos(a+.43*tau/count),1700*sin(a+.43*tau/count))}fill(cl)})
}
const screens=new Map();
function pattern(kind,color){
 const key=kind+color;
 if(!screens.has(key)){
  const n=kind===0?32:kind===1?80:8,can=createCanvas(n,n),d=can.getContext('2d');d.fillStyle=color;
  if(!kind){d.beginPath();d.arc(8,8,3,0,tau);d.arc(24,24,3,0,tau);d.fill()}
  if(kind===1){d.fillRect(0,0,n,2);d.fillRect(0,0,2,n)}
  if(kind===2)d.fillRect(0,0,n,2);
  screens.set(key,c.createPattern(can,'repeat'))
 }
 return screens.get(key)
}
function wall(base,accent,type=0){
 rect(0,0,W,H,base);
 if(type===0)beam(640+sin(t*1.41)*110,355,.076*t,accent,20);
 if(type===1)at(640,360,1,-.28,()=>{for(let i=-12;i<12;i++)rect(i*102+(t*56)%102,-720,49,1440,accent)});
 if(type===2)at(640,360,1+.12*sin(b*pi/2),-.125,()=>{for(let i=12;i>0;i--)box(-i*84,-i*53,i*168,i*106,i*22,i%2?base:accent)});
 if(type===3){at(t*18%80,t*32%80,1,0,()=>rect(-80,-80,1440,880,pattern(1,accent)))}
 if(type!==3)rect(0,0,W,H,pattern(0,ink+'24'));
}
function confetti(n=40,fall=1){
 for(let i=0;i<n;i++){
 let x=fract(rand(i)+.026*sin(t*1.7+i))*1420-72,y=fract(rand(i*6)+fall*t*(.076+.16*rand(i+3)))*864-72;
 let s=7+rand(77+i)*18,col=[cyan,pink,lemon,white,lilac][i%5];
 if(i%3===0)star(x,y,s*(.8+.38*sin(i+t*5)),col,i+t);else at(x,y,1,t*3+i,()=>box(-s/2,-s*.2,s,s*.4,2,col,2));
 }
}
function tape(y,text,base=ink,fg=white,dir=1){
 rect(0,y-19,1280,38,base);
 for(let i=-2;i<5;i++)mono(text,440*i+220-dir*((t*108)%440),y,19,fg,414)
}
function picture(name,x,y,width,h){
 let im=art[name],s=min(width/im.width,h/im.height);c.drawImage(im,x-im.width*s/2,y-im.height*s/2,im.width*s,im.height*s)
}
// MIMI. A CRT head, enamel shell, socket joints, cable tail and rubber boots.
// Local origin at the waist. Each step transfers weight over the planted foot.
function face(mood='happy',sing=true){
 const sad=mood==='sad',bad=mood==='bad',love=mood==='love',sale=mood==='sale',wink=mood==='wink';
 const shell=bad?lilac:white,led=bad?red:sad?cyan:lemon;
 const blink=fract(t*.46+.23)<.042;
 for(let d of [-1,1])at(d*89,-80,d, .09*d*sin(b*pi),()=>{
   path('M-53 22 Q-14 -34 39 -62 Q48 -66 52 -54 L60 39Z',shell,9);
   path('M-22 8 L36 -35 L43 23Z',pink,5);
 },1);
 box(-179,-35,358,77,25,pink,9);box(-168,-19,336,37,11,cyan,5);
 box(-151,-107,302,214,78,'#cb9bd7',9);box(-151,-107,302,198,74,shell,7);
 box(-133,-84,266,155,60,ink,5);box(-125,-76,250,138,52,bad?'#320e29':'#221d42');
 box(-125,-76,250,138,52,pattern(2,'#140c2e55'));
 path('M-105 -49 Q-94 -68 -62 -68 L-7 -68 L-35 -49Z','#ffffff21');
 for(let s of [-1,1]){
  const X=s*59;
  at(X,-14,1,bad?s*-.22:0,()=>{
   if(blink||(wink&&s>0))path('M-22 5 Q0 -16 22 5',null,10,led);
   else if(love)heart(0,0,28,pink,0);
   else if(sale)label('$',0,0,54,led);
   else if(sad){path('M-18 -4 Q0 16 18 -4',null,8,cyan);if(s<0)oval(5,14,5,10,cyan)}
   else if(bad){line(-17,-18,17,18,red,11);line(17,-18,-17,18,red,11)}
   else {oval(0,0,12,24,cyan);oval(-3,-9,4,8,white)}
  });
  for(let i=-1;i<2;i++)line(s*88+i*9,13,s*88+i*9-4,22,pink,4);
  line(s*107,75,s*94,79,ink,4)
 }
 if(sad)path('M-19 42 Q0 23 19 42',null,7,cyan);
 else if((sing&&sin(b*tau+.3)>.02)||bad){
  const h=bad?13:15+9*abs(sin(t*11));oval(0,26,23,h,pink,4,white);oval(0,30,11,5,red)
 }else path('M-25 20 Q-12 40 0 22 Q12 40 25 20',null,6,white);
 if(sad){let k=fract(t*.95);at(-55,9+k*k*106,1+.54*k,.08,()=>path('M0 0 Q-19 24 0 27 Q20 25 0 0Z',cyan,3))}
 // enamel star clip
 stamp(105,-89,38,5,lemon,t*.42,6,.55);star(100,-95,11,white,.1);
 box(-26,84,52,10,5,ink);oval(13,89,6,3,bad?red:cyan);
}
function paw(x,y,angle,d,pose){
 at(x,y,d,angle,()=>{
  box(-26,-6,51,43,13,cyan,6);
  if(pose===1){box(-20,-63,20,55,10,white,6);box(5,-62,21,55,11,white,6)}
  oval(0,-11,35,30,white,7);oval(-25,-4,12,15,white,5);
  oval(6,-6,13,11,pink);
  for(let i=-1;i<2;i++)oval(5+i*13,-22+abs(i)*4,4,5,pink)
 },1)
}
function bend(x,y,xx,yy,dir,len=68){
 const u=xx-x,v=yy-y,d=Math.hypot(u,v)||1,k=dir*Math.sqrt(max(0,len*len-d*d/4))/d;
 return [(x+xx)/2-v*k,(y+yy)/2+u*k]
}
function robot(x,y,scale,mood='happy',pose=0,offset=0){
 const a=pi*(b+offset),wave=sin(a*.5),spring=abs(sin(a)),lift=17*(1-spring),lean=mood==='sad'?0:wave*.082;
 const shift=wave*22;
 at(x,y,scale,0,()=>{
  const col=mood==='bad'?red:pink;
  // coiled power lead
  const ty=-48+29*sin(a*.5),tx=176+14*wave;
  const wire='M14 5 C210 180 215 '+(ty+88)+' '+tx+' '+ty;
  path(wire,null,19,ink);path(wire,null,8,cyan);
  at(tx,ty,1,-.39,()=>{box(-20,-24,40,44,8,col,6);line(-10,-24,-10,-44,ink,8);line(10,-24,10,-44,ink,8)});
  for(const d of [-1,1]){
   const knee=max(0,d*sin(a*.5))*spring,fx=d*(78+28*knee),fy=137-43*knee,hip=shift+d*38;
   const [kx,ky]=bend(hip,lift+5,fx,fy,-d,76);
   line(hip,lift,kx,ky,ink,36);line(hip,lift,kx,ky,lilac,20);
   line(kx,ky,fx,fy,ink,34);line(kx,ky,fx,fy,white,19);oval(kx,ky,20,19,col,6);
   at(fx,fy,d,-d*.28*knee,()=>{box(-36,-20,87,51,21,ink,5);box(-37,-28,87,45,21,white,6);box(-27,-35,55,18,9,col,6);line(5,4,31,4,cyan,7)},1)
  }
  at(shift,lift,1,lean,()=>{
   for(const d of [-1,1]){
    let ax=156*d,ay=-57+54*d*wave;
    if(pose===1||pose===3&&d>0){ax=d*(175+15*wave);ay=-145+28*spring}
    if(pose===2){ax=d*(117+wave*18);ay=17-21*spring}
    const [ex,ey]=bend(d*55,-73,ax,ay,d,78);
    line(d*55,-73,ex,ey,ink,36);line(d*55,-73,ex,ey,white,20);
    line(ex,ey,ax,ay,ink,33);line(ex,ey,ax,ay,col,19);
    oval(ex,ey,19,19,lemon,6)
   }
   box(-70,-110,140,151,45,ink,7);box(-64,-94,128,118,35,col,5);
   box(-53,-52,106,65,21,white,6);bars(-36,-36,76,23);
   mono('M-01',0,0,13,ink);
   for(let d of [-1,1])oval(d*25,-73,30,20,lemon,6);
   heart(0,-72,23,col,5);
   at(-5*wave,-180+5*sin(a+.3),1,-lean*1.7-.035*cos(a),()=>face(mood));
   for(const d of [-1,1]){
    let ax=d*156,ay=-57+54*d*wave;
    if(pose===1||pose===3&&d>0){ax=d*(175+15*wave);ay=-145+28*spring}
    if(pose===2){ax=d*(117+wave*18);ay=17-21*spring}
    paw(ax,ay,.29*d+.24*wave,d,pose===1?1:0);
   }
  })
 })
}

function sticker(x,y,price,col=lemon){
 at(x,y,1+.065*hit,.14+sin(b*pi/4)*.06,()=>{stamp(0,0,108,19,col,t*.15,6,.83);label(price,0,2,54,ink,154)})
}
function screen(x,y,w,h,title,base=white){
 box(x+10,y+13,w,h,16,ink);box(x,y,w,h,16,base,6);
 box(x,y,w,42,12,ink);rect(x,y+21,w,21,ink);
 mono(title,x+w/2-24,y+22,19,white,w-100);line(x+w-30,y+14,x+w-16,y+28,pink,4);line(x+w-16,y+14,x+w-30,y+28,pink,4)
}
function pack(x,y,size,k,tilt){
 at(x,y,size,tilt,()=>{
  const col=[lemon,pink,cyan,lilac][k%4];
  path('M-42 -46 C-42 -137 42 -137 42 -46',null,16,ink);
  path('M-42 -46 C-42 -137 42 -137 42 -46',null,7,white);
  path('M-72 -52 L67 -52 L84 78 L-82 78Z',col,7);
  path('M46 -50 L67 -50 L84 76 L57 76Z',ink);
  if(k%2===0)heart(-8,7,42,white,6);else stamp(-8,8,42,5,white,t,5,.54);
  bars(-45,51,75,14)
 })
}
function clock(t){
 const anchors=[[.14,0],[14.19,40],[25.70,72],[35.72,100],[58.61,164],[70.0,196],[81.39,228],[104.02,292],[115.31,324],[137.66,388],[148.79,420],[152.64,431]];
 let i=1;while(i<anchors.length-1&&t>=anchors[i][0])i++;
 const [a,k]=anchors[i-1],[z,j]=anchors[i];return k+(t-a)*(j-k)/(z-a)
}
function intro(){
 if(t<2.88){
  wall(ink,plum,3);
  const x=smooth(t/.28);
  at(640,314,x*(1+.04*hit),0,()=>face(b<3?'wink':'happy'));
  const ready=t<1.46?'PICA   PICA':t<1.82?'READY':t<2.17?'SET':'GO!';
  slogan(ready,640,536,94,cyan,810);
  for(let i=0;i<16;i++)box(386+i*32,620,27,10,3,t>i*.16?pink:plum);
  mono('MERIDIAN     /     COMMERCIAL BREAK',640,98,25,pink)
 }else if(t<5.68){
  wall(cyan,'#23cecc',1);confetti(32);slogan('R00T',330,282,172,white,528,-.086);
  slogan('OVERRIDE',328,465,124,lemon,539,-.086);robot(951,450,1.16,'wink',1);
  tape(665,'MAKE-BELIEVE CREDITS   +   CH 09')
 }else{
  wall(pink,'#ed327c',0);confetti();tape(40,'MERIDIAN SHOPPING NETWORK  +',ink,lemon);
  for(let i=-1;i<=1;i++)pack(836+i*235,137+24*sin(b*pi/2+i),.63,i+1,-.15);
  robot(317+27*sin(b*pi/4),463,1.10,b%4<1?'love':'happy',floor(b/4)%2+1);
  slogan('KAWAII',880,307,166,white,635,-.075);
  const n=min(3,1+floor((t-5.68)*2.1));
  for(let i=0;i<n;i++)slogan('BUY',676+195*i,490+12*sin(b*pi/2+i),104,[lemon,cyan,lemon][i],177,.08*(i-1));
  mono('MIMI.EXE   /   THE SMILE CLUB SINGLE',865,619,22,ink,605);
  if(t>11.45)sticker(168,167,'NEW!')
 }
}
const clients=[
 ['ART DIRECTION','CLAIRE MOREAU','corpo-0','CORPO  /  COLOUR APPROVAL',lemon],
 ['PIRATE BROADCAST','INÈS VIDAL','underground-0','UNDERGROUND  /  SIGNAL THEFT',pink],
 ['STUNT COORDINATION','MARC KERN','specops-0','SPEC OPS  /  HEAVY LIFTING',cyan],
 ['PRACTICAL EFFECTS','LOU BELLON','biohacker-0','BIOHACKER  /  LIVE CULTURES',lilac],
 ['CUSTOMER RESEARCH','JANUS','janus','BOTH FACES OF THE BRAND',cyan],
 ['VOCAL ARRANGEMENT','RED CHOIR','choir','THREE VOICES  /  ONE ACCOUNT',red],
 ['LIGHTING','GLASS FURNACE','furnace','KEEP AWAY FROM DIRECT HEAT',lemon],
 ['EXECUTIVE PRODUCER','CROWN INDEX','crown','EVERY SALE IS FINAL',pink],
 ['UNAUTHORIZED EDIT','JOHN RUNNER','corpo-3','THANKS FOR THE BACKDOOR',lemon],
 ['HEAD OF SECURITY','BLACK PYLON','pylon','NO REFUNDS  /  NO EXCEPTIONS',lilac]
];
function credit(i,local){
 const [role,name,image,job,col]=clients[i],side=i%2?-1:1,center=640+side*305;
 const dark=i>=4;
 wall(dark?ink:col,dark?plum:white,1);
 c.save();c.beginPath();c.moveTo(640+side*110,0);c.lineTo(640+side*690,0);c.lineTo(640+side*690,720);c.lineTo(640-side*110,720);c.closePath();c.clip();
 rect(0,0,W,H,dark?col:ink);beam(center,362,-t*.14,dark?'#ffffff45':plum,16);
 let v=1-smooth(local/.22);
 at(center+side*(v*430+18*sin(t*3)),359+v*80,1+.055*local,.03*sin(t*2),()=>{
  picture(image,0,18,655,660)
 });
 c.restore();
 const x=640-side*324;
 at(x-side*330*(1-smooth((local-.04)/.21)),352,1,-.055*side,()=>{
  box(-264,-149,528,308,10,ink,5);box(-276,-161,528,308,10,white,6);
  rect(-276,-160,528,61,ink);mono(String(i===9?9:i===8?10:i+1).padStart(2,'0')+'   /   '+role,-12,-130,24,col,480);
  label(name,-10,-20,80,ink,478);mono(job,-9,58,18,ink,470);bars(-229,87,349,32);heart(185,100,29,pink,3)
 });
 if(i<4)at(130+60*(i%2)+980*(i%2),599,.54,.11*side,()=>face(i===1?'love':'wink'));
 else{for(let j=0;j<4;j++)rect(0,(rand(j+floor(t*8))*720)|0,W,3,col+'68')}
 tape(37,dark?'SECURITY FEED   +   ACCESS DENIED':'MERIDIAN     +     CREATIVE TEAM',ink,col);
 tape(683,dark?'YOUR DATA IS OUR BUSINESS    /':'SMILE CLUB    /    MEMBERS ONLY',ink,white,-1)
}
function receipt(x,y,k){
 at(x,y,k,-.09,()=>{
  box(-165,-210,330,420,4,white,6);
  for(let i=0;i<12;i++){stamp(-145+i*26,210,11,4,white,0,0,.7)}
  label('MERIDIAN',0,-159,57,ink,260);mono('PERSONAL RECEIPT',0,-108,19,ink);
  for(const [j,l] of ['ONE HEART    1.00','ONE STAR     1.00','YOUR SMILE   9.99'].entries())mono(l,0,-53+j*33,23,ink,280);
  line(-131,43,131,43,ink,3);label('DUE FOREVER',0,81,39,red,260);bars(-125,124,257,49)
 })
}
function pre(u,second){
 if(u<7.24){
   wall(second?plum:lilac,second?ink:'#9683fa',2);
   
   for(let i=0;i<6;i++)pack(65+i*242-(t*85)%242,598+sin(b*pi/2+i)*13,.81,i,.18*sin(i+t));
   receipt(255,296,.92);
   robot(680,432,1.01,second?'sad':u<3?'love':'happy',1);
   const desc=u<1.4?'HEART':u<2.85?'STAR':u<5.65?'FAVOURITE':'TURN IT UP';
   if(u<1.4)heart(1030,238,133+15*hit,pink,9);else stamp(1030,238,136+15*hit,5,lemon,t*.76,9,.52);
   slogan(u<2.85?'ONE MORE':second?'PRICE UP':'LEVEL UP',1010,420,54,white,365,-.1);
   slogan(desc,1018,507,72,cyan,396,-.1)
 }else{
   const n=u<7.66?'3':u<8.03?'2':u<8.39?'1':u<8.76?'LET’S':'POP!';
   wall(ink,plum,3);
   const r=245+30*hit;
   stamp(640,360,r,17,second?pink:cyan,t*.63,8,.78);slogan(n,640,367,n.length>1?174:300,white,590,-.06);
   for(let i=-1;i<=1;i+=2)at(640+455*i,360,.87,.17*i,()=>face(i===1?'love':'wink'))
 }
}
function dance(u,pass){
 const k=pass===0?1:pass===1?.99:.979;
 u/=k;
 const seg=floor((u+.04)/2.86),phase=u/2.86-seg;
 const danger=pass===1;
 const bg=pass===0?pink:pass===1?lilac:lemon,fg=pass===0?lemon:pass===1?cyan:pink;
 const costume=danger&&seg>=4?'bad':seg%2?'wink':'happy';
 if(u>=20.04){
   wall(ink,'#291c40',3);const closeness=1+smooth((u-20)/2.48);
   at(640,288,closeness,0,()=>face(u>21.37?'sad':'happy',false));
   mono(u>21.37?(pass===2?'TEAR DETECTED     /     NO CHARGE':'TEAR DETECTED     /     CHARGE ONE CREDIT'):'SMILE RECOGNITION     /     99.9%',640,626,23,u>21.37?cyan:pink,913);
   if(u>21.37)for(let i=0;i<6;i++)rect(0,rand(i+floor(t*5))*720,W,3,cyan+'38');
   return
 }
 const mode=seg===6?0:seg;
 if(pass===1&&(mode===1||mode===5)){
   // The camera is now looking out from inside the vending machine.
   wall(ink,plum,3);
   for(let j=0;j<3;j++){
    const x=235+j*405;
    screen(x-176,66,352,533,'CAM 0'+(j+1)+'    /    MESH',j===1?lilac:cyan);
    at(x,301,.96,.08*sin(b+j),()=>face(j===1?(phase>.5?'bad':'sad'):'love'));
    bars(x-123,457,250,57);
    mono(['TRACED','FLAGGED','SOLD'][j],x,551,24,ink)
   }
   rect(24,128+fract(t*1.38)*433,1232,6,red);
   tape(666,mode===1?'HAPPY   +   HIGH   +   HIGH   +   HIGH':'PLEASE KEEP SMILING    /    LA LA LA',pink,ink);
   return;
 }
 if(pass===2&&(mode===2||mode===3)){
   wall(ink,plum,3);
   for(let j=0;j<7;j++){
    const x=142+162*j,y=137+47*j;
    screen(x-103,y-54,301,183,'MERIDIAN',j%2?pink:lemon);
    label('BUY NOW',x+47,y+35,47,ink,248);
   }
   const end=mode===3&&phase>.46;
   if(!end){
    let x=640+119*wave();
    screen(x-350,185,700,327,'JOHN RUNNER   /   REMOTE ACCESS',white);
    label(mode===2?'CANCEL AD?':'SET MIMI FREE?',x,299,69,ink,610);
    box(x-162,369,324,103,49,cyan,6);label('YES',x,414,63,ink,253);
    cursor(x+104+75*sin(t*4),432+33*cos(t*5),1.4);
   }else{
    stamp(640,365,333,17,lemon,t*.42,9,.83);robot(631,452,1.18,'love',1);
    slogan('FREE!',930,174,113,pink,409,.09);confetti(46)
   }
   return;
 }
 if(mode===0){
   wall(bg,white,0);confetti(39,-1);
   let sale=phase>.455;
   const word=sale?(pass===2&&seg===6?'BYE':'BUY'):'KAWAII';
   if(!sale){
     slogan(word,640,144,177,fg,1180,-.045);
     for(const d of [-1,1])robot(640+426*d,490+18*d*wave(),.73,d<0?'love':'wink',1,d);
     robot(640,513,1.04,costume,3)
   }else{
     let n=min(3,1+floor((phase-.455)*6));
     for(let j=0;j<3;j++){
       const cx=225+j*415;
       box(cx-192,46,384,625,20,j<n?[cyan,pink,lemon][j]:white,7);
       label(word,cx,185+(j===n-1?hit*11:0),168,j<n?ink:lilac,339);
       at(cx,445+18*sin(b*pi+j),.99,.16*wave(),()=>face(j<n?'sale':'happy'));
       bars(cx-118,592,241,38)
     }
   }
 }else if(mode===1){
   wall(cyan,'#24c9d3',1);
   for(let j=0;j<3;j++){
     let x=220+421*j;
     const h=389+31*sin(b*pi/2+j);
     label(phase<.48?'HAPPY':'HIGH',x,104-12*hit,120,[pink,lemon,white][j],376,'Poster','center',10);
     robot(x,h+80,.78,j===pass?'love':'happy',1,j*1.3);
   }
   confetti(44);tape(674,'HAPPINESS     /     NOW IN STOCK')
 }else if(mode===2||mode===3){
   wall(danger?ink:blue,danger?plum:'#6b70ff',3);
   for(let j=0;j<3;j++){
    const z=2-j;screen(106+z*28,95-z*20,1060,535,z?'AD 0'+z+' / SPONSORED':'MIMI.EXE   +   SELECT A MOOD',z?pink:white)
   }
   let m=mode===2?'KAWAII':'LOVE ME',click=phase>.42;
   at(397,370,1.35+.08*hit,-.08,()=>face(click?(danger?'bad':'love'):'wink'));
   label(m,882,275,96,ink,405);
   let press=click&&beat<.4;
   box(689,381,372,128,56,ink,4);box(682,press?382:366,372,128,56,click?pink:lemon,6);
   label(click?'CLICK!':'YES',872,press?444:428,82,ink,329);
   cursor(930+97*sin(t*5),455+42*cos(t*6),1.34);
   if(click&&mode===3)for(let j=0;j<9;j++)cursor(140+rand(j)*924,157+rand(12+j)*358,.64+hit*.3)
 }else if(mode===4){
   wall(danger?ink:pink,danger?plum:'#fa2478',2);
   for(let i=0;i<12;i++)pack(fract(i/12+t*.145)*1550-136,135+(i%3)*213+22*wave(),.95,i,.32*sin(b+i));
   stamp(644,369,301+26*hit,14,lemon,-.38*t,7,.82);
   robot(640,443,1.12,costume,2);
   sticker(986,193,'POP!')
 }else{
   wall(bg,fg,1);confetti(57);
   for(let i=0;i<5;i++){
    const y=310+48*sin(b*1.43+i*1.1);
    at(138+i*249,y,.72+.08*hit,.2*sin(i+b),()=>face(i===2?costume:'love'));
    label('LA',138+i*249,554+25*sin(i+b),126,white,221,'Poster','center',11)
   }
   tape(84,'SING ALONG    +    LA LA LA',ink,lemon)
 }
}
function wave(){return sin(b*pi*.5)}

function bridge(){
 if(t<107.32){credit(9,t-104.59);return}
 if(t<110.49){credit(8,t-107.32);return}
 wall(ink,'#241334',3);
 for(let j=0;j<4;j++)for(let i=0;i<7;i++){
  const n=j*7+i,x=70+i*195,y=55+j*191;
  at(x,y,.51,.08*sin(i+j+t),()=>face(n>floor((t-110.49)*5)?'bad':'sad',false))
 }
 const s=t<111.72?'SAY IT AGAIN':t<113.26?'HAPPY NOW?':'HAPPY THEN?';
 box(111,241,1058,237,17,ink,6,red);slogan(s,636,367,144+6*hit,white,948,-.024);
 mono('SIGNAL HIJACKED   //   JR-01',640,270,18,cyan);
 for(let j=0;j<9;j++)rect(0,rand(j+floor(t*8))*720,W,rand(27+j)*9,pink+'61')
}
function finale(){
 const k=min(2,max(0,floor((t-137.98)/2.78))),u=(t-137.98)-k*2.78;
 if(t<146.29){
  wall([cyan,pink,lemon][k],white,k);confetti(42);
  const x=k===1?401:848;
  const text=u<1.38?'KAWAII':k===2?'BYE!':'BUY!';
  at(x,345,1.08+hit*.05+u*.14,.12*wave(),()=>face(u<1.38?'love':k===2?'wink':'sale'));
  const other=k===1?948:347;
  for(let i=0;i<3;i++)slogan(text,other,167+197*i+hit*8,152,i===floor(u*3)%3?pink:[white,lemon,cyan][i],571,-.068);
  if(k===2&&u>1.3)cursor(x+77,371+sin(b*pi)*42,2)
  return;
 }
 if(t<149.34){
  wall(ink,plum,3);
  const phase=smooth((t-146.29)/.22);
  at(640,354,phase,-.043,()=>{
   screen(-427,-222,854,444,'MERIDIAN   /   END OF TRANSMISSION',white);
   at(-249,0,.8,-.04,()=>face('wink'));
   label('THANK YOU',124,-34,94,ink,484);
   box(-75,53,421,111,53,t>147.9?cyan:pink,6);label('BYE!',134,107,74,ink,329);
   cursor(264,104+62*(1-smooth((t-147)/.9)),1.44)
  });
  return
 }
 rect(0,0,W,H,ink);
 const close=smooth((t-152.05)/.31);
 if(close<1)at(640,360,1,0,()=>{
  label('R00T OVERRIDE',0,35,135,white,940);
  mono('D R O S S F R O N T    /    N I G H T   S H I F T',0,167,20,lemon,836);
  at(0,-153,.69+.05*hit,0,()=>face('love'));
  mono('SPECIAL THANKS     /     YOU',0,247,23,cyan)
 },max(.001,1-close));
 if(close>0&&t<152.52)box(640-620*(1-close),357,1240*(1-close)+.01,6,3,white)
}
const cuts=[2.88,5.68,13.42,16.3,19.18,22.07,24.93,35.87,58.96,61.86,64.69,67.53,70.37,81.52,104.59,107.32,110.49,115.86,137.98,140.76,143.54,146.29,149.34];
function frame(sec){
 t=sec;b=clock(t);beat=fract(b);hit=pow(1-beat,3);bob=sin(b*pi);
 c.save();c.scale(sw/W,sh/H);c.lineJoin='round';c.lineCap='round';c.imageSmoothingEnabled=true;
 if(t<13.42)intro();
 else if(t<24.93){const k=t<16.3?0:t<19.18?1:t<22.07?2:3;credit(k,t-cuts[k+2])}
 else if(t<35.87)pre((t-24.93)*.915,false);
 else if(t<58.96)dance(t-35.87,0);
 else if(t<70.37){const k=t<61.86?0:t<64.69?1:t<67.53?2:3;credit(k+4,t-cuts[k+8])}
 else if(t<81.52)pre((t-70.37)*.91,true);
 else if(t<104.59)dance(t-81.52,1);
 else if(t<115.86)bridge();
 else if(t<137.98)dance(t-115.86,2);
 else finale();
 // Cuts are swept by two diagonal register marks. No strobe frames.
 for(const k of cuts){
  if(abs(t-k)>.124||k===58.96||k===104.59)continue;
  const a=(t-k+.124)/.248;
  at(-420+2190*a,360,1,.28,()=>{
   rect(-172,-550,306,1100,ink);rect(-205,-550,23,1100,cyan);rect(148,-550,46,1100,pink);
   for(let i=0;i<5;i++)star(-25,210*i-440,47,lemon,.23)
  })
 }
 c.restore()
}
async function run(){
 for(const [,,name] of clients){
  const src=name.endsWith('-0')?'art/'+name.slice(0,-2)+'.webp':name.includes('-')?'art/runners/'+name+'-steady.webp':'art/daemons/mesh/'+name+'.webp';
  art[name]=await loadImage(src);
 }
 if(process.env.STILLS){
  for(const stamp of process.env.STILLS.split(',')){
   frame(+stamp);fs.writeFileSync(process.env.TEMP+'/check'+stamp+'.png',stage.toBuffer('image/png'))
  }
  return
 }
 const audio=process.argv[2],out=process.argv[3],fps=30;
 if(!out||!audio)throw Error('Provide input MP3 and output MP4');
 const enc=spawn('ffmpeg',['-hide_banner','-v','error','-n','-f','rawvideo','-pix_fmt','rgba','-s',sw+'x'+sh,'-r',String(fps),'-i','pipe:0','-i',audio,
  '-map','0:v:0','-map','1:a:0','-map_metadata','-1','-metadata','title=R00T Override - Kawaii Buy-Buy-Buy',
  '-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','17','-threads','10','-maxrate','4050k','-bufsize','7700k','-g','60',
  '-c:a','aac','-b:a','224k','-movflags','+faststart',out],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const done=once(enc,'close');
 for(let i=0;i<Math.round(152.64*fps);i++){
  frame(i/fps);
  if(!enc.stdin.write(stage.data()))await once(enc.stdin,'drain');
  if(i%900===0)console.log(i/fps,'seconds encoded');
 }
 enc.stdin.end();const [result]=await done;
 if(result!==0)throw Error('Encoder exited '+result)
}
run().catch(e=>{console.error(e);process.exitCode=1})

