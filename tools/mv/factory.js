import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const {sin,cos,PI}=Math,tau=PI*2;
const steel=new T.MeshStandardMaterial({color:0x817794,metalness:.93,roughness:.27});
const enamel=new T.MeshStandardMaterial({color:0xff3279,metalness:.28,roughness:.2});
const dark=new T.MeshStandardMaterial({color:0x190f2c,metalness:.5,roughness:.3});
const gold=new T.MeshStandardMaterial({color:0xffab29,metalness:.7,roughness:.2});
function mesh(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m
}
function batch(root){
 const groups=new Map();
 for(const child of root.children.slice()){
   if(!child.isMesh)continue;
   child.updateMatrix();
   const g=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();
   g.applyMatrix4(child.matrix);
   if(!groups.has(child.material))groups.set(child.material,[]);
   groups.get(child.material).push(g);root.remove(child);
 }
 groups.forEach((g,m)=>mesh(root,mergeGeometries(g),m));
}
function makeLabel(i){
 const a=document.createElement('canvas');a.width=1024;a.height=512;
 const c=a.getContext('2d'),colors=['#ff3175','#0ae4f9','#ffb920'],ink='#1b0733';
 c.fillStyle=colors[i];c.fillRect(0,0,1024,512);
 for(let j=0;j<20;j++){c.fillStyle=j%2?'#ffffff19':'#ffffff09';c.fillRect(j*52,0,52,512)}
 c.textBaseline='middle';c.textAlign='center';
 c.fillStyle=ink;c.fillRect(0,16,1024,42);
 c.font='bold 22px Consolas';c.fillStyle='#fffbec';
 for(let j=-1;j<3;j++)c.fillText('✦  MERIDIAN  /  SMILE CLUB  ✦',j*512,37);
 for(let j=0;j<2;j++){
   c.save();c.translate(j*512+256,256);c.rotate(-.16);
   c.font='144px Poster';c.lineWidth=16;c.strokeStyle=ink;c.strokeText('MIMI',0,-32);
   c.fillStyle='#fff9e4';c.fillText('MIMI',0,-37);
   c.fillStyle=ink;c.fillRect(-127,54,254,64);
   c.font='47px Poster';c.fillStyle=colors[(i+2)%3];c.fillText(['PINK RUSH','ICE CLICK','HIGH LIFE'][i],0,86);
   c.restore();
 }
 c.fillStyle=ink;c.font='bold 21px Consolas';c.fillText('100% SYNTHETIC    •    0% REGRET    •    250 ML    +    HAPPINESS IN A CAN',512,461);
 const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function makeCan(i){
 const can=new T.Group();
 const skin=new T.MeshStandardMaterial({map:makeLabel(i),roughness:.27,metalness:.21});
 const w=.43;
 mesh(can,new T.CylinderGeometry(w,w,1.31,48,1,true),skin).rotation.y=Math.PI/2;
 for(const d of [-1,1]){
   const taper=mesh(can,new T.CylinderGeometry(.362,.43,.105,48),steel,0,d*.702);if(d<0)taper.rotation.x=PI;
   mesh(can,new T.TorusGeometry(.359,.022,8,48),steel,0,d*.754).rotation.x=PI/2;
   mesh(can,new T.TorusGeometry(.43,.012,8,48),gold,0,d*.649).rotation.x=PI/2;
 }
 mesh(can,new T.TorusGeometry(.079,.025,8,24),enamel,0,.775,-.044).rotation.x=PI/2;
 batch(can);return can;
}
export function factory(){
 const root=new T.Group(),rack=new T.Group(),ring=new T.Group(),flight=new T.Group();
 root.add(rack,ring,flight);
 const light=new T.MeshBasicMaterial({color:new T.Color(3,.09,.43)}),cool=light.clone(),strip=light.clone();
 strip.color.setRGB(1.7,1.58,1.4);
 // Eight-sided tunnel, recessed rows of light and a turntable.
 for(let i=0;i<8;i++){
   const a=tau*i/8;
   const panel=mesh(rack,new T.BoxGeometry(5.1,.55,49),i%2?steel:dark,6*sin(a),2+6*cos(a),-14);
   panel.rotation.z=-a;
   const line=mesh(rack,new T.BoxGeometry(.075,.16,39),i%2?cool:light,5.05*sin(a),2+5.05*cos(a),-15);
   line.rotation.z=-a;
   for(let j=0;j<14;j++){
    const brace=mesh(rack,new RoundedBoxGeometry(3.92,.17,.37,1,.072),j%4===0?strip:enamel,5.36*sin(a),2+5.36*cos(a),-j*2.35);
    brace.rotation.z=-a;
   }
 }
 for(let j=0;j<15;j++){
   mesh(rack,new T.TorusGeometry(4.96,.088,8,8,2*PI),j%2?cool:light,0,2,-j*2.35).rotation.z=PI/8;
 }
 mesh(rack,new T.CylinderGeometry(2.84,2.4,.74,96),dark,0,-.38);
 for(let j=0;j<3;j++)mesh(rack,new T.TorusGeometry(2.53+j*.14,.028,8,96),j===1?strip:light,0,0).rotation.x=PI/2;
 batch(rack);
 ring.position.set(0,2,-1.7);
 for(let j=0;j<3;j++)mesh(ring,new T.TorusGeometry(2.55+j*.24,.062,8,96),[cool,gold,light][j]);
 for(let i=0;i<56;i++){
   const a=tau*i/56;
   mesh(ring,new T.BoxGeometry(.043,i%7?.11:.32,.084),i%7?strip:light,2.77*sin(a),2.77*cos(a)).rotation.z=-a;
 }
 batch(ring);
 const models=[0,1,2].map(makeCan);
 const cans=Array.from({length:18},(_,i)=>{const a=models[i%3].clone();flight.add(a);return a});
 const spotlight=new T.PointLight(0xff2188,14,9,2);root.add(spotlight);spotlight.position.set(-2,3,2);
 return {root,update({t,b,hit,mode,u}){
  const alarm=mode==='hunt',ad=mode==='ad';
  light.color.setRGB(...(alarm?[3,.02,.08]:ad?[3,.05,.52]:[.06,2.1,2.6])).multiplyScalar(1+hit*.3);
  cool.color.setRGB(...(alarm?[.29,.15,1.54]:ad?[.02,1.71,2.6]:[3,1.55,.14]));
  ring.rotation.set(.16*sin(t*1.5),.31*sin(t*1.2),t*.65);
  cans.forEach((m,i)=>{
   let a=t*.8+i*tau/9,r=i<9?4.3:3.72;
   m.position.set(r*cos(a),2+r*sin(a),i<9?-3.2:-6);
   m.rotation.set(sin(a),t*.8+i,a-.8);m.scale.setScalar(i<9?1:1.55);
  });
 }};
}

export function sparks(){
 const root=new T.Group(),count=380,dummy=new T.Object3D();
 const glint=new T.MeshStandardMaterial({color:0xffebb6,metalness:.43,roughness:.23,side:T.DoubleSide});
 const dust=new T.InstancedMesh(new T.PlaneGeometry(.104,.052),glint,count);
 const flares=new T.InstancedMesh(new T.OctahedronGeometry(.077),new T.MeshBasicMaterial({color:new T.Color(2.8,1.7,.4)}),120);
 root.add(dust,flares);
 const rnd=x=>{const a=sin(x*364.13+43)*14325.51;return a-Math.floor(a)};
 for(let i=0;i<count;i++)dust.setColorAt(i,new T.Color([0xff3177,0x4afaff,0xffd020,0xffffff][i%4]));
 return {root,update({t,mode,u,hit}){
  const burst=mode==='burst',rain=mode==='rain';
  dust.visible=!rain;
  for(let i=0;i<count;i++){
   const a=i*12.23,r=rnd(i+3),d=rnd(i+16),h=rnd(i+22);
   const tau=t*(.5+r),life=(h+tau*.15)%1;
   if(burst){
    const l=1-Math.exp(-u*5);
    dummy.position.set((.8+r*10)*l*cos(a),1.7+(.85+r*9)*l*sin(a)+u*(3-u*7),-.8+u*(d*12-7));
   }else dummy.position.set(r*16-8+.7*sin(tau+a),9-10*life,d*13-9);
   dummy.rotation.set(3*tau+a,4*tau,6*tau+a);
   dummy.scale.setScalar(.45+.8*r);
   dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);
   if(i<120){
    if(rain)dummy.position.y=8-10*((h+tau*.75)%1);
    dummy.scale.set(.32,rain?2.3:.42+hit,.29);
    dummy.rotation.set(0,0,rain?-.14:t+a);
    dummy.updateMatrix();flares.setMatrixAt(i,dummy.matrix)
   }
  }
  dust.instanceMatrix.needsUpdate=flares.instanceMatrix.needsUpdate=true;
 }};
}

