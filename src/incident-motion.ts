// Coordinates are the source of the action on each illustrated plate, in percent.
export type Action = "glass" | "blast" | "breach" | "burst" | "arc" | "gas" | "beam" | "flood" |
  "orbit" | "swarm" | "grind" | "scope" | "fall" | "torch" | "siren" | "fault" |
  "scan" | "pulse" | "ice" | "surge" | "cells" | "split" | "steam" |
  "crown" | "broadcast" | "watchtower" | "bloom" | "seal" | "paint" | "channel" | "wings";
type Shot = readonly [Action, number, number, string];
export const shots:Record<string,Shot> = {
  "Last move":["crown",27,65,"#ffd36a"],
  "Open frequency":["broadcast",78,10,"#6bfff4"],
  "Blind spot":["watchtower",35,22,"#ffb652"],
  "Second spring":["bloom",34,69,"#ffbeef"],
  "Fine print":["seal",54,81,"#ffe188"],
  "Follow the paint":["paint",39,49,"#40ffe9"],
  "Green corridor":["channel",50,60,"#8effbf"],
  "Borrowed prints":["wings",29,57,"#ed89ff"],
  "Window seat":["glass",48,32,"#ffbe68"],
  "Urban renewal":["blast",26,40,"#ff9249"],
  "Quiet entry":["breach",43,11,"#74e6ff"],
  "Live wire":["arc",55,38,"#59d9ff"],
  "Clean room":["gas",51,24,"#b7eeff"],
  "Signed for":["beam",54,37,"#ff245b"],
  "High water":["flood",55,48,"#5ef4ef"],
  "Pinned location":["orbit",59,45,"#ff236c"],
  "Pest control":["swarm",47,51,"#ff4a42"],
  "Right of way":["grind",31,54,"#ff9b37"],
  "Party line":["scope",51,63,"#ff2b52"],
  "Emergency descent":["fall",63,43,"#ffac53"],
  "Thermal audit":["torch",81,20,"#ff712e"],
  "Night service":["siren",62,10,"#ff2b46"],
  "Exit interview":["fault",62,89,"#ff2954"],
  "Asset recovery":["scan",55,54,"#ffce61"],
  "Corner office":["glass",52,48,"#a3ebff"],
  "Dead drop":["breach",54,34,"#ff194c"],
  "House edge":["scope",56,42,"#ff2547"],
  "Last broadcast":["glass",74,29,"#84eaff"],
  "Blue on blue":["burst",63,29,"#ff8736"],
  "Recall order":["blast",55,43,"#ff543b"],
  "Clear sector":["blast",24,28,"#ffbf6a"],
  "Cold chain":["ice",64,48,"#8cffd2"],
  "Spoiled batch":["beam",70,52,"#ff234a"],
  "Quarantine":["siren",28,23,"#ff2037"],
  "Flatline":["pulse",49,56,"#f21f52"],
  "White matter":["arc",52,34,"#82dfff"],
  "Pressure loss":["fault",68,50,"#ff2031"],
  "Common ground":["arc",51,49,"#59baff"],
  "Manual breathing":["gas",59,22,"#35d7fb"],
  "Heat soak":["steam",55,33,"#ffb224"],
  "Zero reserve":["surge",71,20,"#ff622a"],
  "Ghost limb":["pulse",50,69,"#ed0e36"],
  "Checksum error":["split",69,36,"#fc287b"],
  "Silent alarm":["fault",59,35,"#ef264c"],
  "Sleep mode":["gas",18,25,"#b84bff"],
  "Split second":["split",51,49,"#59dfff"],
  "False positive":["cells",49,44,"#ff1449"],
  "Black ice":["ice",58,52,"#63cfff"],
  "Terms of service":["scan",53,22,"#ff2b3f"],
  "Hard deadline":["fault",54,53,"#fe113f"],
  "Golden parachute":["split",56,36,"#ffaa3a"],
  "Double or nothing":["arc",55,54,"#62eaff"],
  "Grey market":["arc",47,68,"#ffa947"],
  "Borrowed time":["surge",71,49,"#ffe245"],
  "Combat ready":["fault",59,66,"#ff2642"],
  "Last stand":["pulse",71,36,"#7afa69"],
  "Friendly fire":["arc",64,27,"#ff8b21"],
  "Runaway culture":["cells",51,51,"#b8ff44"],
  "Host rejected":["cells",51,45,"#ffd34a"],
  "Second pulse":["split",50,52,"#ff4a59"],
};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const tau=2*Math.PI;
const fract=(v:number)=>v-Math.floor(v);
const rand=(i:number)=>fract(Math.sin(i*437.791+91.43)*7813.13);

export function animatePlate(canvas:HTMLCanvasElement, title:string, duration:number, won=false) {
  const context=canvas.getContext("2d");
  if(!context) return ()=>{};
  const c=context;
  const [kind,px,py,ink]=shots[title];
  const w=1000, h=556, x=px*10, y=py*h/100;
  canvas.width=w;
  canvas.height=h;
  const glow=(a:number,b:number,r:number,color:string,power:number)=>{
    const g=c.createRadialGradient(a,b,0,a,b,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color+"00");
    c.globalAlpha=clamp(power);
    c.fillStyle=g;
    c.fillRect(a-r,b-r,2*r,2*r);
  };
  function line(a:number,b:number,d:number,e:number,width:number,alpha:number,color=ink){
    c.globalAlpha=clamp(alpha);
    c.strokeStyle=color;
    c.lineWidth=width;
    c.beginPath(); c.moveTo(a,b);c.lineTo(d,e);c.stroke();
  }
  // A victory builds from the source outwards, with a different rhythm for each route.
  function dawn(t:number){
    const light=clamp(t*5)*(.7+.3*Math.sin(t*Math.PI));
    glow(x,y,128,ink,.24*light);
    if(kind==="broadcast"){
      for(let j=0;j<5;j++){
        const f=fract(t*2.9+j/5);
        c.beginPath();
        c.ellipse(x,y,5+364*f,3+119*f,-.11,0,tau);
        c.strokeStyle=ink;c.lineWidth=3.5-f*2.7;
        c.globalAlpha=light*(1-f)*.82;c.stroke();
      }
      glow(x,y,45,"#acfff7",.45+.32*Math.sin(t*5*tau));
    }
    if(kind==="seal"){
      // A sweep of sunlight along the elliptical rim of the embossed seal.
      const progress=clamp((t-.05)*1.6);
      for(let i=0;i<38;i++){
        const a=tau*(progress-i*.004)-2.51;
        const u=x+146*Math.cos(a),v=y+74*Math.sin(a);
        glow(u,v,i===0?36:8,"#ffe096",Math.sin(progress*Math.PI)*(1-i/38)*.75);
      }
    }
    if(kind==="paint"){
      for(let j=0;j<3;j++){
        const u=fract(t*2.6-j*.13);
        const a=565+j*61,b=248-j*28;
        const power=light*Math.sin(u*Math.PI)**6;
        glow(a,b,85,ink,power*.9);
      }
    }
    if(kind==="channel"){
      const beacons=[30,165,227,283,322,350,375,398];
      beacons.forEach((bx,i)=>{
        const power=light*clamp(1.3-3*Math.abs(fract(2.2*t+.071*i)-.5));
        for(const cx of [bx,w-bx]){
          const by=480-.31*bx;
          glow(cx,by,77-6*i,ink,power*.8);
          line(cx,by-5,cx,by+9,4,power,"#ecfff7");
        }
      });
    }
    if(kind==="bloom"){
      for(const [a,b,delay] of [[337,385,.05],[318,184,.23],[505,95,.42],[594,196,.58]]){
        const power=clamp(1-Math.abs(t-delay-.13)*5);
        glow(a,b,78,a===342?"#baff92":"#ff8bdf",power*.62);
        glow(a,b,29,"#fff8cd",power*.68);
      }
    }
    if(kind==="wings"){
      // Pairs of independently beating wings leave the biometric reader.
      for(let i=0;i<14;i++){
        const f=clamp((t-.035*i)*1.65),q=rand(i);
        if(!f || f===1)continue;
        const u=x+f*(525+q*310),v=y-(230+rand(i+77)*245)*f+25*Math.sin(f*12+i);
        const scale=(5+q*9)*Math.sin(f*Math.PI);
        const flap=.16+.84*Math.abs(Math.sin(t*(28+q*16)+i));
        glow(u,v,scale*2.1,ink,.34);
        c.save();c.translate(u,v);c.rotate(-.74+Math.sin(i+f*10)*.51);
        c.scale(scale*flap,scale);
        c.strokeStyle="#ffe1ff";c.fillStyle="#ce54ff";c.globalAlpha=.74;c.lineWidth=.11;
        for(const side of [-1,1]){
          c.beginPath();c.moveTo(0,0);
          c.bezierCurveTo(1.6*side,-2.5,1.8*side,-.17,.57*side,.1);
          c.bezierCurveTo(1.22*side,1.26,.1*side,.97,0,0);
          c.fill();c.stroke();
        }
        c.restore();
      }
    }
    for(let i=0;i<52;i++){
      const r=rand(i+6),s=rand(i+46),u=fract(t*(.7+r)+s);
      const power=Math.sin(u*Math.PI)*light;
      if(kind==="crown"){
        const size=(2+9*r)*power;
        c.globalAlpha=.85*power;c.fillStyle=ink;
        c.fillRect(x+230*r*u+42*Math.sin(4*u+i),y-315*u+83*Math.sin(i),size,size);
      }else if(kind==="watchtower"){
        const age=clamp((t-.11*s-.12)*1.57);
        line(x+age*395*r,y-240*age*s+211*age*age,
             x+age*395*r-11,y-240*age*s+211*age*age+7-16*age,1+2*s,Math.sin(age*Math.PI)*.82);
        if(i===0)glow(x,y,96,ink,.7*Math.exp(-Math.abs(t-.22)*16));
      }else if(kind==="bloom" || kind==="paint"){
        const radius=kind==="paint"?83:370;
        const a=x+Math.sin(i+u*2)*radius*r+(kind==="paint"?u*74:0);
        const b=y-u*(kind==="paint"?100:360)+r*65;
        glow(a,b,2+s*6,ink,.78*power);
      }
      if(kind==="channel" || kind==="watchtower" || kind==="seal"){
        const a=r*w,b=(kind==="seal"?235:507)+s*38;
        line(a,b,a+16*power,b,1.4,.51*power,"#ffe6b0");
      }
    }
  }
  let raf=0;
  const zero=performance.now();
  function draw(now:number){
    const t=clamp((now-zero)/duration);
    const impact=clamp((t-.24)*2.1);
    const flare=Math.exp(-Math.abs(t-.252)*26);
    const pulse=.5+.5*Math.sin(t*tau*2.5);
    c.clearRect(0,0,w,h);
    c.globalCompositeOperation="lighter";
    if(won){
      dawn(t);
      if(t<1)raf=requestAnimationFrame(draw);
      return;
    }
    glow(x,y,158,ink,.11+.14*pulse+.65*flare);
    glow(x,y,38,"#ffe5bd",.2*flare);
    if(kind==="orbit" || kind==="beam" || kind==="burst" || kind==="torch") {
      const [a,b]=kind==="orbit"?[x,0]:kind==="burst"?[208,h]:kind==="torch"?[679,151]:[w,y-18];
      const length=clamp((t-.11)*7);
      const bright=kind==="burst"? Math.max(.02,Math.sin(t*35)) : .47+.48*flare;
      const ex=x+(a-x)*length,ey=y+(b-y)*length;
      line(x,y,ex,ey,16,bright*.35);
      line(x,y,ex,ey,4,bright,"#ffefdf");
      glow(ex,ey,63,ink,bright);
    }
    if(kind==="scope" || kind==="scan" || kind==="breach" || kind==="siren"){
      const lock=clamp(t/.25);
      const a=x-174*(1-lock)**2,b=y-90*(1-lock)**2;
      if(kind==="scope"){
        const r=46+130*(1-lock)**2;
        for(let i=0;i<4;i++){
          const angle=i*Math.PI/2+.6*(1-lock);
          c.beginPath();c.strokeStyle=ink;c.globalAlpha=.85;c.lineWidth=2;
          c.arc(a,b,r,angle+.14,angle+1.23);c.stroke();
        }
        line(0,b,w,b,1,.6);line(a,0,a,h,1,.6);
        glow(a,b,24,ink,.72);
      }else if(kind==="siren"){
        glow(x,y,304,ink,.25+.38*pulse);
        glow(374,76,241,"#367cff",.58*(1-pulse));
      }else{
        const scan=kind==="breach"?y+Math.sin(5*t)*24:y+Math.cos(8*t)*82;
        line(x-208,scan,x+208,scan,2,.48);
        glow(x,scan,76,ink,.4);
      }
    }
    if(["arc","fault","surge","split"].includes(kind)){
      const forks=kind==="fault"?3:6;
      for(let j=0;j<forks;j++){
        const d=rand(17+j)*tau, seed=j*40+Math.floor(t*22);
        let a=x,b=y;
        for(let i=1;i<=12;i++){
          const r=i*(9+19*rand(j))*(.2+impact+.34*flare);
          const m=x+Math.cos(d)*r+(rand(seed+i)-.5)*39;
          const n=y+Math.sin(d)*r+(rand(seed+i*11)-.5)*39;
          line(a,b,m,n,4, (.1+.25*flare)*(1-i/15));
          line(a,b,m,n,1.3,(.35+.6*flare)*(1-i/15),"#edfcff");
          a=m;b=n;
        }
      }
    }
    if(kind==="pulse" || kind==="surge" || kind==="split"){
      const v=h*.71;
      let previous=v;
      for(let i=1;i<=w*t*1.52 && i<=w;i+=2){
        const d=(i%196)-75;
        const b=v+(i<615?-82*Math.exp(-d*d/62)+44*Math.exp(-((d-12)**2)/49)-11*Math.exp(-((d-45)**2)/150):0);
        line(i-2,previous,i,b,2.4,.84);
        previous=b;
      }
      glow(Math.min(w,w*t*1.52),previous,19,ink,.77);
    }
    if(kind==="gas" || kind==="flood" || kind==="steam" || kind==="ice"){
      const water=kind==="flood";
      for(let j=0;j<24;j++){
        const a=rand(j)*w+Math.cos(t*6+j)*42;
        const b=h*(1.12-(.46+.33*rand(j+1))*t)+27*Math.sin(10*t+j);
        glow(a,b,85+rand(j+5)*130,ink,water ? .135 : .065);
        if(water)line(a-53,b,a+26,b+6*Math.sin(j),1.3,.41);
      }
    }
    // Shards, dust, steam, sparks and microorganisms use different paths.
    for(let i=0;i<64;i++){
      const r=rand(i+6),s=rand(i+103),q=rand(i+421);
      if(kind==="swarm" || kind==="cells"){
        const u=fract(t*.63+r),a=x+Math.cos(s*tau+t)*u*395,b=y+Math.sin(s*tau+t)*u*200;
        glow(a,b,6+q*16,ink,Math.sin(u*Math.PI)*.44);
        line(a-2,b,a+2,b,1.8,.65);
      }else if(kind==="fall" || kind==="grind"){
        const u=fract(t*(1.8+q)+r);
        const a=kind==="fall"?s*w:w*(1-u),b=kind==="fall"?h*(1-u):y+s*60+u*u*242;
        line(a,b,a+(kind==="fall"?5:68),b+(kind==="fall"?94:-13),1+q,Math.sin(u*Math.PI)*.69);
      }else if(["glass","blast","breach","burst","arc","torch","orbit","surge"].includes(kind)){
        const u=clamp((impact-.13*s)*1.3);
        if(!u || u>=1)continue;
        const vel=125+590*q,dx=Math.cos(r*tau)*vel,dy=Math.sin(r*tau)*vel-119;
        const a=x+dx*u,b=y+dy*u+420*u*u;
        if(kind==="glass"){
          c.save();c.translate(a,b);c.rotate(16*u*q);
          c.globalAlpha=.67*(1-u);
          c.fillStyle="#cef8ff";c.beginPath();
          c.moveTo(0,0);c.lineTo(6*q,15*q);c.lineTo(-18*q,30*q);c.fill();
          c.restore();
        }else line(a,b,a-dx*.034,b-(dy+840*u)*.034,1.2+q*1.7,(1-u)*.92,i%2?ink:"#ffefb9");
      }else{
        const a=r*w,b=fract(s+t*(.12+q*.26)*(kind==="ice"?1:-1))*h;
        line(a,b,a+1,b+3,1+2*q,.31,ink);
      }
    }
    if(t<1)raf=requestAnimationFrame(draw);
  }
  raf=requestAnimationFrame(draw);
  return ()=>cancelAnimationFrame(raf);
}
