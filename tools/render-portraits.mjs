// Offline production of transparent, silent portrait movies.
// Node 24, @napi-rs/canvas 0.1.80 and FFmpeg with libvpx-vp9.
// Run from project root. Optional arguments select a class and a stage.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawn, fork } from "node:child_process";
import { once } from "node:events";
const {createCanvas,loadImage} = createRequire(import.meta.url)(process.env.CANVAS_MODULE||"@napi-rs/canvas");
const dir = "art/runners/motion";
mkdirSync(dir,{recursive:true});
const stages=["steady","tense","strained","critical","redline"];
const fps=30;

const eyes = {
  corpo: [
    ["#a46542",[39,29,18,65,31],[41,33,18,66,34],[41,31,18,66,32]],
    ["lens",[33,14,18],[34,15,18],[37,15,18]],
    ["#a46957",[47,33,20,85,39],[46,33,20,84,38],[47,34,20,85,40]],
    ["#8f543d",[42,45,17,74,47],[42,47,17,74,48],[51,42,16,80,47]],
  ],
  underground: [
    ["#a95d39",[57,38,16,79,43],[58,39,16,80,43],[56,38,16,79,42]],
    ["shade",[41,30,22,71,34],[44,32,22,73,36],[44,32,22,72,36]],
    ["#a36843",[60,30,18,87,34],[58,30,18,85,34],[60,31,18,86,35]],
    ["#914e2b",[63,40,17],[63,41,17],[63,41,17]],
  ],
  specops: [
    ["#955732",[54,35,16],[42,33,15],[50,35,16]],
    ["#ab6950",[49,30,18,77,34],[49,31,18,76,35],[49,32,18,78,36]],
    ["visor",[59,23,48],[58,21,48],[58,24,48]],
    ["#8e6045",[52,31,15],[51,31,15],[51,31,15]],
  ],
  biohacker: [
    ["#8f5036",[61,44,16,83,48],[59,48,16,82,52],[61,48,16,83,52]],
    ["lens",[50,19,21,78,24],[48,19,21,76,25],[50,22,21,79,28]],
    ["#643130",[48,28,21,83,34],[49,29,21,84,35],[47,26,21,82,31]],
    ["#84665c",[50,25,19,80,29],[50,25,19,80,29],[51,25,19,80,30]],
  ],
};

// Mouth, device tint and device positions by Strain stage on a 200-unit grid.
// A missing position uses the steady portrait coordinates.
const rig={
  corpo:[
    [[118,87,20],"#ffb550",[88,47],null,[88,46],[89,48],[125,69]],
    [null,"#52ff92",[110,39],[109,40],[112,40],[113,37],[126,92]],
    [null,"#ff7346",[118,106],null,[116,107],[118,104],[100,139]],
    [[120,111,20],"#ff8541",[77,86],[78,83],[71,82],[73,84],[83,100]],
  ],
  underground:[
    [[138,95,16],"#ff5112",[44,6],null,null,null,[86,8]],
    [[126,88,21],"#ff3eae",[114,54],null,null,[114,49],[122,98]],
    [null,"#62e3ff",[145,94],null,null,null,[140,138]],
    [[148,93,20],"#ffbf57",[109,9],null,null,null,[88,10]],
  ],
  specops:[
    [[131,96,19],"#5bf8ff",[161,61],[147,56],[156,60],[154,60],[184,85]],
    [[132,89,20],"#75caff",[138,21],null,null,null,[154,45]],
    [null,"#ffc33e",[133,44],null,null,null,[152,86]],
    [null,"#cd82ff",[65,78],null,null,null,[75,82]],
  ],
  biohacker:[
    [[143,102,18],"#f8aa58",[105,56],null,null,null,[117,85]],
    [[131,81,18],"#d4ff57",[124,44],null,null,null,[139,93]],
    [null,"#ff5494",[88,54],null,null,null,[81,47]],
    [[135,89,22],"#63ffe0",[87,54],null,null,null,[82,54]],
  ],
};
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>.5-.5*Math.cos(Math.PI*clamp(t));
const hold=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
const source=(r,i,s)=>!i&&!s?"art/"+r+".webp":"art/runners/"+r+(i?"-"+i:"")+"-"+stages[s]+".webp";

function lid(c,ink,x,y,w,k) {
  if(k<=0)return;
  c.save();
  c.translate(x+75,y+25);
  c.scale(w/20,w/20);
  if(ink==="lens"||ink==="visor"){
    if(ink==="visor") c.rotate(.17);
    c.globalAlpha=k*.78;
    c.fillStyle="#130f23";
    c.beginPath();c.ellipse(0,0,9,ink==="visor"?1.5:8,0,0,Math.PI*2);c.fill();
    c.fillStyle="#ffeda4";c.fillRect(-7,-.3,14,.6);
  } else {
    c.globalAlpha=clamp(k*2);
    const y=-3.6+7.7*k;
    c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(0,-7,10,1);
    c.quadraticCurveTo(0,y,-10,0);
    c.fillStyle=ink==="shade"?"#4a0f35":ink;c.fill();
    c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(0,y,10,1);
    c.quadraticCurveTo(0,y+2.6,-10,0);
    c.fillStyle="#1b0e18";c.strokeStyle="#170e13";c.lineWidth=.6;c.fill();c.stroke();
  }
  c.restore();
}

function smile(c,mouth,k) {
  if(!mouth || k<.01)return;
  const [x,y,w]=mouth;
  c.save();c.translate(x,y);
  c.globalAlpha=k;
  // Redraw just the near corner as the cheek lifts. Keep the nose and jaw rigid.
  c.beginPath();
  c.moveTo(-1.7*k,-3.3*k);
  c.quadraticCurveTo(1,-.8,w*.67,-1.7);
  c.quadraticCurveTo(2,1.8-1.6*k,-1.7*k,-3.3*k);
  c.fillStyle="#2a1119";c.fill();
  c.beginPath();c.moveTo(-2.7*k,-4.6*k);
  c.quadraticCurveTo(-3,-2,-2.4,.8);
  c.lineWidth=.8;c.strokeStyle="#6a3028";c.stroke();
  c.restore();
}

function glint(c,[x,y,color],k) {
  if(k<.005)return;
  c.save();
  c.globalCompositeOperation="source-atop";
  const glow=c.createRadialGradient(x,y,0,x,y,10);
  glow.addColorStop(0,"#fff4cc");glow.addColorStop(.21,color);glow.addColorStop(1,color+"00");
  c.globalAlpha=k*.8;c.fillStyle=glow;c.fillRect(x-11,y-11,22,22);
  c.fillStyle="#fff";c.fillRect(x-8*k,y-.4,16*k,.8);
  c.restore();
}

// Coordinates on the 256 x 144 drawing. Each row gives the wrist pivot,
// sleeve axis, fingertip/prop landmark, destination, scale, hand pitch and
// lateral position of the elbow beneath the portrait.
const arms={
  corpo:[
    [94,108,30,176,35,77,90,.78,23,36],
    [104,92,28,193,15,111,43,.78,30,49],
    [105,95,36,179,38,75,95,.73,24,40],
    [118,81,31,194,14,77,85,.81,33,50]
  ],
  underground:[
    [104,90,36,212,19,73,74,.70,41,46],
    [110,92,36,179,11,53,48,.75,33,49],
    [105,99,29,161,53,72,114,.73,22,40],
    [114,93,33,162,43,59,80,.72,36,54]
  ],
  specops:[
    [118,85,32,151,13,27,81,.8,22,25],
    [111,85,35,192,17,94,47,.88,30,47],
    [117,83,34,152,42,73,117,.81,25,53],
    [99,89,32,190,20,99,40,.88,35,43]
  ],
  biohacker:[
    [118,87,31,220,23,105,57,.83,33,56],
    [97,112,34,164,45,78,104,.77,20,40],
    [115,91,31,165,73,82,145,.7,14,39],
    [115,103,30,172,53,67,106,.73,24,39]
  ]
};
const rad=Math.PI/180;
// Reorient the sleeve along the forearm and articulate the hand at the
// cuff. The bisector of the wrist bend is shared by the two segments.
// Only the short transition band either side of the joint changes shape.
function bendWrist(sheet,row,cel,arm,bend) {
  const [px,py,a]=arm;
  const src=createCanvas(512,288).getContext("2d");
  src.drawImage(sheet,cel*512,row*288,512,288,0,0,512,288);
  const rgba=src.getImageData(0,0,512,288).data;
  const bitmap=createCanvas(600,820), ctx=bitmap.getContext("2d");
  const frame=ctx.createImageData(600,820);
  const sa=Math.sin(a*rad),ca=Math.cos(a*rad);
  const C=Math.cos(bend),S=Math.sin(bend),T=Math.tan(bend/2);
  for(let n=0;n<820;n++)for(let m=0;m<600;m++){
    const u=(m-300)/2,v=(n-400)/2;
    const hand=v<u*T;
    const x=hand?C*u+S*v:u;
    let y=hand?C*v-S*u:v;
    y+=(hand?1:-1)*x*T*(1-clamp(Math.abs(v-u*T)/36))**2;
    if(!hand && y>0){
      // The original sleeve is cropped on a diagonal. Keep the cuff
      // intact and use more of the long outside seam than the inside.
      const end=Math.min((141-py-ca*x)/sa,(px+sa*x-3)/ca);
      if(end<=0)continue;
      const start=Math.min(25,end*.44);
      if(y>start)y=start+(end-start)*(1-Math.exp(-(y-start)/(end-start)));
    }
    const sx=Math.round(2*(px+sa*x-ca*y)),sy=Math.round(2*(py+ca*x+sa*y));
    if(sx<0||sx>=512||sy<0||sy>=288)continue;
    const j=4*(sy*512+sx),k=4*(n*600+m);
    for(let b=0;b<4;b++)frame.data[k+b]=rgba[j+b];
  }
  ctx.putImageData(frame,0,0);
  return bitmap;
}

function sleeve(sheet,r,i,s){
  const arm=arms[r][i];
  const [px,py,a,tx,ty,aimX,aimY,scale,pitch,elbow]=arm;
  // The lens and earpiece move with the head in each Strain drawing.
  const contact=r==="corpo"&&(i===1||i===3);
  const [,,device,...damaged]=rig[r][i];
  const [x,y]=damaged[s-1]??device;
  const dx=contact?x-device[0]:0;
  const dy=contact?y-device[1]:s===4?23:0;
  const co=Math.cos(pitch*rad),si=Math.sin(pitch*rad);
  const wx=aimX+dx-scale*((tx-px)*co+(ty-py)*si);
  const wy=aimY+dy-scale*((ty-py)*co-(tx-px)*si);
  const tilt=Math.atan2(wx-elbow,246-wy);
  const bend=(90-a-pitch)*rad-tilt;
  const poses=[];
  return (c,rise,t)=>{
    const snap=r==="underground" && i===3;
    const flip=(r==="corpo" && (i===0||i===2)) || (r==="biohacker" && i===1);
    const closed=flip ? .68 : .51;
    const open=snap ? .99 : flip ? .88 : .73;
    const cel=rise<closed ? 0 : rise<open ? 1 : 2;
    poses[cel]??=bendWrist(sheet,i,cel,arm,bend);
    const flick=snap?hold(t,.32,.4,.41,.53)*4:0;
    const drift=flip?ease((t-.44)/.2):0;
    const q=1-rise, rotation=tilt+(14*q+4*drift+flick)*rad;
    c.save();
    c.translate(wx+(87-wx)*q+5*Math.sin(Math.PI*q),wy+(293-wy)*q+2*drift-flick);
    c.rotate(rotation);
    c.scale(scale/2,scale/2);
    c.shadowColor="#0d081c99";c.shadowBlur=6;
    c.shadowOffsetX=4;c.shadowOffsetY=3;
    c.drawImage(poses[cel],-300,-400);
    c.shadowColor="transparent";c.shadowOffsetX=c.shadowOffsetY=0;
    if(cel===2){
      c.rotate(bend+(a-90)*rad);
      c.translate(-px*2,288-py*2);
      accent(c,r,i,t,rig[r][i][1]);
    }
    c.restore();
  };
}

function stroke(c,x,y,u,v){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function arc(c,x,y,r,a=0,b=2*Math.PI){
  c.beginPath();c.arc(x,y,r,a,b);c.stroke();
}
function flare(c,x,y,r){
  c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r*.16,y-r*.16);
  c.lineTo(x,y-r*.9);c.lineTo(x+r*.16,y-r*.16);c.lineTo(x+r,y);
  c.lineTo(x+r*.16,y+r*.16);c.lineTo(x,y+r*.9);c.lineTo(x-r*.16,y+r*.16);
  c.closePath();c.fill();
}
function neon(c,color,k){
  c.globalAlpha=k;
  c.lineWidth=1.3;c.lineCap="round";
  c.shadowBlur=6;c.shadowColor=c.strokeStyle=color;c.fillStyle="#fffcf2";
}
function spectrum(c,x,y,t){
  for(let n=-5;n<=5;n++){
    const v=(2+5*Math.sin(t*35+n)**2)*(1-.13*Math.abs(n));
    stroke(c,x+n*2.7,y-v,x+n*2.7,y+v);
  }
}

// A short, targeted discharge for a takedown, or a longer one if a
// wounded runner already has a hand in the base drawing.
function discharge(c,r,[x,y,color],t){
  const k=hold(t,.06,.24,.46,.91),p=1-(1-clamp(t/.9))**2;
  if(!k)return;
  c.save();
  neon(c,color,k);
  c.translate(x,y);
  if(r==="corpo"){
    for(let n=0;n<4;n++){
      const d=23-13*p;
      stroke(c,d,d,d,d-7);stroke(c,d,d,d-7,d);
      c.rotate(Math.PI/2);
    }
    stroke(c,-16,11-22*p,16,11-22*p);
  } else if(r==="underground"){
    for(let n=0;n<3;n++)arc(c,0,0,5+n*5+13*p,-.84,.84);
    spectrum(c,0,0,t);
  } else if(r==="specops"){
    c.rotate(.7*p);
    for(let n=0;n<4;n++){
      arc(c,0,0,21-11*p,.22,1.35);
      stroke(c,0,25-11*p,0,19-11*p);c.rotate(Math.PI/2);
    }
  } else {
    for(let n=0;n<7;n++){
      c.rotate(2*Math.PI/7);
      const d=(19+n%3*5)*p;
      stroke(c,4,0,d*.6,0);stroke(c,d*.6,0,d,4);
      arc(c,d,4,1.7);
    }
  }
  flare(c,0,0,10*k);c.restore();
}

// Work in the sleeve's local coordinates so effects track the prop even
// during the small follow-through after contact.
function accent(c,r,i,t,color){
  const p=clamp((t-.35)/.31),k=hold(t,.35,.42,.58,.67);
  if(!k)return;
  c.save();
  neon(c,color,k);c.lineWidth=3.5;
  if(r==="corpo" && (i===0||i===2)){
    const x=i===0?365:357,y=i===0?-227:-204;
    flare(c,x-58+72*p,y-17*Math.sin(Math.PI*p),30*Math.sin(Math.PI*p));
  } else if(r==="underground"){
    if(i===2){
      c.translate(309,-190);c.scale(1.65,1.65);spectrum(c,0,0,t);
    }else if(i===3){
      c.translate(348,-226);
      for(let j=0;j<7;j++){
        c.rotate(.86);
        stroke(c,15+58*p,0,48+38*p,0);
      }
      flare(c,0,0,42*(1-p));
    }else if(i===1){
      flare(c,267,-177,21*Math.sin(p*Math.PI));
    }
  } else if(r==="specops"&&i===2){
    for(let j=0;j<3;j++)flare(c,270+20*j,-199+13*j,22*hold(p,j*.17,.25+j*.17,.43+j*.17,.65+j*.17));
  } else if(r==="biohacker"){
    if(i===1){
      for(let j=0;j<3;j++)arc(c,325+Math.sin(j*3+t*36)*5,-118-(p*48+j*16)%48,3+j);
    }else if(i===2){
      c.translate(351,-220-25*Math.sin(p*Math.PI));
      for(let j=0;j<8;j++){
        c.rotate(Math.PI/4);
        const d=26+14*Math.sin(j+10*p);
        stroke(c,12,0,d,0);arc(c,d,0,5);flare(c,d*1.6,13,6);
      }
      arc(c,0,0,14);flare(c,0,0,16);
    }else if(i===3){
      for(const [x,y] of [[328,-254],[399,-236],[447,-169],[456,-100],[399,-45]]){
        flare(c,x,y,15+5*Math.sin(p*9+y));
        stroke(c,x,y,x+12*p,y-25*p);stroke(c,x+12*p,y-25*p,x+35*p,y-41*p);
      }
    }
  }
  c.restore();
}

// Neck pivot, pitch and the collar seam of each steady portrait in rig
// coordinates. Keep the torso locked while the whole head, including
// attached optics, turns as one rigid piece. No zoom or second gesture.
const collars={
  corpo:[
    [97,112,3.8,[0,117,73,117,95,124,141,111,200,119]],
    [93,115,3.2,[0,111,65,112,88,119,119,134,131,122,200,126]],
    [98,129,3.3,[0,126,70,126,131,144,148,136,200,133]],
    [99,126,3.4,[0,89,55,99,77,122,130,139,145,116,200,115]],
  ],
  underground:[
    [101,117,3.4,[0,108,62,107,93,119,117,139,134,128,200,141]],
    [101,122,3.7,[0,122,70,124,92,134,126,140,151,126,200,130]],
    [103,126,3.2,[0,127,81,122,124,135,150,144,200,140]],
    [111,124,2.9,[0,117,61,113,93,124,133,145,155,128,200,130]],
  ],
  specops:[
    [99,118,3.1,[0,104,30,106,49,107,74,111,97,117,127,124,145,123,155,121,160,119,175,127,200,129]],
    [100,113,3.3,[0,82,39,84,48,85,54,102,72,109,102,121,128,127,140,114,155,113,200,120]],
    [96,119,3,[0,104,23,106,45,109,70,113,93,119,105,126,133,132,142,129,160,127,200,133]],
    [101,121,3.4,[0,112,41,113,55,116,75,118,94,123,111,128,119,140,136,144,141,132,159,126,200,125]],
  ],
  biohacker:[
    [99,121,3.5,[0,94,39,95,62,98,72,100,77,114,93,120,119,136,130,138,138,129,161,128,185,134,200,135]],
    [99,116,3.8,[0,112,59,114,77,121,99,125,124,132,134,135,139,125,158,115,200,116]],
    [103,132,3,[0,130,51,132,69,134,74,143,98,150,119,159,136,144,158,144,200,153]],
    [100,122,3,[0,124,60,127,83,129,105,132,113,137,123,155,134,154,138,139,160,139,200,135]],
  ],
};
function greet(c,img,r,i,t) {
  const [x,y,degrees,seam]=collars[r][i];
  const dip=hold(t,.07,.35,.40,.82);
  // A destination clip alone lets the raised side of a rigid head turn
  // pull jacket pixels up through the seam. Also cut the source at the
  // neck and keep a small stationary underlap where the head pulls away.
  const pinned=r==="specops" || r==="biohacker";
  function cut(edge, inset=0, farSide=0) {
    c.beginPath();c.moveTo(-14,edge);
    for(let n=0;n<seam.length;n+=2){
      const sx=seam[n];
      c.lineTo(sx,seam[n+1]-inset+farSide*clamp((sx-112)/18));
    }
    c.lineTo(214,edge);c.closePath();c.clip();
  }
  c.save();
  cut(212,pinned?5:1);
  c.drawImage(img,0,0,200,200);
  c.restore();
  // On the two leads the chin passes in front of the far lapel.
  cut(-12,0,pinned && i===0 ? 7 : 0);
  c.translate(x,y+1.4*dip);
  c.rotate(degrees*dip*Math.PI/180);
  c.translate(-x,-y);
  if(pinned) cut(-12);
  c.drawImage(img,0,0,200,200);
}

const sheets=new Map();
async function setup(r,i,s) {
  const img=await loadImage(readFileSync(source(r,i,s)));
  if(!sheets.has(r))sheets.set(r,await loadImage(readFileSync("tools/portrait-art/"+r+".webp")));
  const sheet=sheets.get(r);
  const w=Math.round(img.width*1.14/2)*2,h=Math.round(img.height*1.06/2)*2;
  const cv=createCanvas(w,h), c=cv.getContext("2d");
  const [mouth,tint,...positions]=rig[r][i];
  const led=[...(positions[s]??positions[0]),s===4?"#ff4a38":tint];
  const [ink,...tracks]=eyes[r][i];
  const gesture=sleeve(sheet,r,i,s);
  const busy=i===0 && (s===1 || s===4);
  function draw(mode,t) {
    const idle=mode==="idle",lift=mode==="lift",hello=mode==="greet";
    const k=idle?0:hold(t,.18,.38,.56,.81);
    const phase=.21+.055*i;
    const blink=idle?hold(t,phase,phase+.015,phase+.023,phase+.044)
      +(i%2?hold(t,.73,.746,.75,.77):0):
      hello?hold(t,.22,.295,.33,.41):lift?hold(t,.10,.145,.16,.22):hold(t,.08,.19,.26,.38);
    c.resetTransform();c.clearRect(0,0,w,h);
    c.setTransform(w/228,0,0,h/212,14*w/228,12*h/212);
    c.save();
    if(hello)greet(c,img,r,i,t);
    else c.drawImage(img,0,0,200,200);
    if(s<3){
      const [x,y,ww,fx,fy]=tracks[s];
      lid(c,ink,x,y,ww,blink);
      if(fx)lid(c,ink,fx,fy,ww*(ink==="lens"?.84:.5),blink);
      if((lift||hello) && s===0)smile(c,mouth,k);
    }
    const charge=idle?.55*hold(t,.43,.57,.60,.77)+.32*hold(t,.76,.8,.82,.9):k;
    glint(c,led,charge);
    if(!hello && !idle && (!lift||busy))discharge(c,r,led,t);
    if(r==="underground"&&i===2 && charge){
      c.save();neon(c,led[2],charge*.76);spectrum(c,led[0],led[1],t*(idle?4:1));c.restore();
    }
    if(lift && !busy && k){
      c.save();neon(c,tint,k*.9);
      if((r==="underground"&&i===0)||(r==="corpo"&&i===3)){
        const x=r==="underground"?73:led[0];
        for(let j=0;j<3;j++)arc(c,x,r==="underground"?74:led[1],18+j*5+10*(t-.3),2.3,4);
      }else if(r==="specops" || r==="corpo"&&i===1){
        stroke(c,led[0]-19*k,led[1],led[0]+19*k,led[1]);
        flare(c,led[0],led[1],8*k);
      }else if(r==="biohacker"&&i===0){
        stroke(c,105,56,114,48);stroke(c,114,48,121,48);flare(c,121,48,6*k);
      }
      c.restore();
    }
    const rise=hold(t,.02,.4,.59,.98);
    if(lift&&!busy&&rise>0) gesture(c,rise,t);
    c.restore();
    c.resetTransform();
    return cv;
  }
  return {draw,w,h};
}

const frames={idle:144,nod:22,lift:52,greet:44};
async function encode(r,i,s,mode,actor) {
  const name=[r,i,stages[s],mode].join("-");
  const proc=spawn("ffmpeg",["-hide_banner","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",actor.w+"x"+actor.h,"-r",String(fps),"-i","pipe:0","-an","-c:v","libvpx-vp9","-pix_fmt","yuva420p","-deadline","good","-cpu-used","4","-threads","2","-b:v","0","-crf","26","-auto-alt-ref","0","-g","160",dir+"/"+name+".webm"],{stdio:["pipe","ignore","inherit"],windowsHide:true});
  const done=once(proc,"close");
  for(let n=0;n<frames[mode];n++){
    const cv=actor.draw(mode,n/frames[mode]);
    const bytes=cv.getContext("2d").getImageData(0,0,actor.w,actor.h).data;
    if(!proc.stdin.write(Buffer.from(bytes.buffer)))await once(proc.stdin,"drain");
  }
  proc.stdin.end();
  const [exit]=await done;
  if(exit)throw Error(name+" encoding failed");
}
const [role,stage,slot]=process.argv.slice(2);
const jobs=Object.keys(rig).flatMap(r=>rig[r].flatMap((_,i)=>stages.map((st,s)=>({r,i,s,st}))))
  .filter(({r,i,st})=>(!role||role==="all"||role===r)&&(!stage||stage==="all"||st===stage)&&(!slot||slot==="all"||Number(slot)===i));
const workers=Number(process.env.RENDER_WORKERS || 1);
if (workers>1 && !process.env.RENDER_INDEX) {
  await Promise.all(Array.from({length:workers}, async (_,index)=>{
    const child=fork(process.argv[1],process.argv.slice(2),{
      env:{...process.env,RENDER_INDEX:String(index)},windowsHide:true
    });
    const [exit]=await once(child,"exit");
    if (exit!==0) throw Error("Render worker "+index+" failed");
  }));
} else for(const {r,i,s,st} of jobs.sort((a,b)=>a.s-b.s).filter((_,j)=>j%workers===Number(process.env.RENDER_INDEX||0))) {
  const actor=await setup(r,i,s);
  const modes=Object.keys(frames).filter(mode=>(!process.argv[5]||process.argv[5]===mode)&&(mode!=="greet"||s===0));
  if(process.env.CEL_CHECK) {
    for(const mode of modes) {
      const t=Number(process.env.SAMPLE_TIME??(mode==="idle"?0:.42));
      const frame=actor.draw(mode,t);
      writeFileSync(process.env.CEL_CHECK+"/"+[r,i,st,mode].join("-")+".png",frame.toBuffer("image/png"));
    }
  } else {
    for(const mode of modes) await encode(r,i,s,mode,actor);
  }
  console.log(r,i,st);
}
