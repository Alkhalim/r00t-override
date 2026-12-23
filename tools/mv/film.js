import {makeVault} from './vault.js';
import {vocal,cuePulse,beatPulse} from './sync.js';
import {makeWarden} from './warden.js';
import * as T from 'three';
import {makeLens} from './lens.js';
import {factory,sparks} from './factory.js';
import {makeMimi} from './mimi.js';
import {makeStage} from './stage.js';
import {makeBoulevard} from './boulevard.js';
import {cut,clock} from './edit.js';
import {createTitles} from './type.js';

const {sin,cos,PI}=Math;
function ground(){
 const a=document.createElement('canvas');a.width=a.height=192;
 const c=a.getContext('2d'),g=c.createRadialGradient(96,96,0,96,96,96);
 g.addColorStop(0,'#000007fa');g.addColorStop(.4,'#080118ce');g.addColorStop(1,'#0b001000');
 c.fillStyle=g;c.fillRect(0,0,192,192);
 const shade=new T.Mesh(new T.PlaneGeometry(3.55,2.7),new T.MeshBasicMaterial({map:new T.CanvasTexture(a),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
 shade.rotation.x=-PI/2;return shade;
}
window.start=async(w,h,env)=>{
 const titles=document.createElement('canvas');titles.width=w;titles.height=h;
 const paint=await createTitles(titles);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,16/9,.06,160);
 const render=makeLens(w,h,scene,camera,titles);
 const sky=new T.HemisphereLight(0xffe6f4,0x966afc,.59);
 const lamp=(x,y,z,hex,power)=>{const a=new T.DirectionalLight(hex,power);a.position.set(x,y,z);scene.add(a);return a};
 const key=lamp(-4,7,5,0xffeee6,2.1),rim=lamp(4,4,-3,0x78edff,3.8),pink=lamp(-4,1,-2,0xff2277,3.1);
 scene.add(sky);scene.fog=new T.FogExp2(0x270c47,.024);
 const sets={vault:makeVault(),club:makeStage(),lab:factory(),city:makeBoulevard()},bits=sparks();
 Object.values(sets).forEach(s=>scene.add(s.root));scene.add(bits.root);
 const drone=makeWarden();scene.add(drone.root);
 const cast=[0,-1,1].map(side=>{const m=makeMimi(),shade=ground();scene.add(m.root,shade);return {...m,shade,side}});
 window.frame=(t,fps=0)=>{
  if(fps){
    const s=cut(t,clock(t),0);
    for(const [sample,offset] of [[0,-.18/fps],[1,.18/fps]]){
      const x=Math.max(0,t+offset);
      exposeFrame(cut(x,clock(x),0).start===s.start?x:t,sample);
    }
  }
  exposeFrame(t,fps?2:undefined);
 };
 function exposeFrame(t,sample){
  const mic=vocal(t,env),accent=cuePulse(t);
  const b=clock(t),hit=Math.max(.60*accent,beatPulse(b));
  const shot=cut(t,b,hit);
  const {set,mode,u,action,face,cam,crew=false,fx,spin=0,rise=0,speed=0,black=0}=shot;
  const night=mode==='hunt'||mode==='virus',free=mode==='free'||mode==='freedom';
  scene.background=new T.Color(night?0x110421:free?0x081d38:0x240e39);
  scene.fog.color.copy(scene.background);scene.fog.density=set==='city'?.024:.033;
  const light=1-black*.94;
  scene.environmentIntensity=(night?.47:.74)*light;
  key.intensity=(night?1.12:1.9)*light;
  key.color.set(night?0xd4e7ff:0xfff0e2);
  sky.intensity=.48*light;
  rim.color.set(night?0xff2855:0x35faff);rim.intensity=(3.1+.36*mic+hit+(shot.accent||0)*.84)*light;
  pink.color.set(free?0xffb82b:night?0x8e38ff:0xff1a61);pink.intensity=2.9*light;
  if(set==='vault'){
    scene.background.set(0x030b19);scene.fog.color.copy(scene.background);scene.fog.density=.023;
    scene.environmentIntensity=.45;key.color.set(0xbfdfff);key.intensity=mode==='sleep'?.59:1.04;
    pink.color.set(mode==='release'?0xff913c:0x264aff);rim.color.set(0x2bf7ff);
  }
  for(const [name,s] of Object.entries(sets))s.root.visible=name===set;
  if(sets[set])sets[set].update({t,b,hit,mode,u:shot.liberated?1:u,speed});
  bits.root.visible=!!fx;
  if(fx)bits.update({t,hit,mode:fx,u});
  drone.root.visible=!!shot.warden;
  const solo=shot.warden==='solo';
  if(drone.root.visible){
    drone.root.position.set(solo?0:2.36*cos(t*2.35),solo?3.92:5.68+.26*sin(t*4.2),solo?-1:-3.93+sin(t*3.48));
    drone.root.rotation.set(solo?0:.18,solo?-.12:.12*sin(t*4),solo?.1*sin(t*2):.16*sin(t*3.9));
    drone.update({t,b,hit,mode:shot.warden==='break'?'break':'hunt',u});
  }
  if(shot.warden&&!solo){shot.cam[4]+=.38;shot.cam[6]+=4}
  const [x,y,z,tx,ty,tz,fov,roll=0]=cam;
  camera.position.set(x,y,z);camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(tx,ty,tz);camera.rotateZ(roll);
  for(const m of cast){
    const s=m.side,backup=!!s;
    m.root.visible=!solo&&(!backup||crew);m.shade.visible=m.root.visible&&set!=='void';
    if(!m.root.visible)continue;
    const px=s*(shot.spread||3.05)+(shot.mx||0),pz=s?-1.6:0;
    let height=rise+(s&&crew==='orbit'?1.1+.4*sin(b+s):0);
    m.root.position.set(px,height,pz);
    m.root.rotation.set((shot.pitch||0)+.012*accent,(s?-s*.38:.55*Math.atan2(x-px,z-pz))+spin,shot.tilt||0);
    m.root.scale.setScalar(backup?.81:1);
    m.shade.position.set(px,.022,pz);m.shade.material.opacity=Math.max(.08,.95-height*.5);
    m.pose({t,mic,sad:shot.sad,b:b+s*.16,hit,u,mode:backup?shot.backup||action:action,emotion:backup?(night?'bad':s>0?'love':'star'):face});
  }
  if(sample===undefined||sample===2)paint(t,b,hit,shot);
  render({time:t,focus:Math.hypot(x,y-(solo?3.92:2.24),z-(solo?-1:.59)),aperture:set==='vault'?.48:set==='club'?.56:set==='lab'?.89:.96,glitch:shot.glitch||0,gain:shot.gain??.75,glow:shot.glow??.32,zoom:shot.zoom||0,mono:shot.mono||0,flash:shot.flash||0,fade:shot.fade??1},sample);
 };
};

