// M-01 / Shopping Network host. Coordinates in the choreography are in
// stage space, relative to the soles. Everything is seekable frame by frame.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const {PI, sin,cos,abs,min,max}=Math;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const styles=['happy','love','wink','sale','bad','sad','off','shock','angry','star'];

// Curved phosphor screen. All glyphs are drawn in screen space, allowing
// independent blinks, gaze, tear movement and lip sync without a texture atlas.
function display(){
  return new T.ShaderMaterial({
    uniforms:{mic:{value:0},time:{value:0},beat:{value:0},mood:{value:0},level:{value:1},gaze:{value:new T.Vector2()},lid:{value:0}},
    vertexShader:`
      varying vec2 q;
      varying vec3 eye;
      void main(){
        q=position.xy;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz*mat3(modelViewMatrix);
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
    varying vec2 q;
    varying vec3 eye;
    uniform float time,beat,level,mic,lid;
    uniform vec2 gaze;
    uniform int mood;
    float line(vec2 p,vec2 a,vec2 b){
      vec2 d=b-a;
      return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
    }
    float heart(vec2 u){
      u.x=abs(u.x);
      return min(length(u-vec2(.068,.056))-.102,
        max(max(u.y-.069,abs(u.x)-.147),.91*u.x-.78*u.y-.132));
    }
    float mask(float d){
      float r=max(.001,fwidth(d)*.62);
      return 1.-smoothstep(-r,r,d);
    }
    vec3 led(float d,vec3 col){
      return col*(mask(d)+.21*exp(-abs(d)*23.));
    }
    void main(){
      float s=sign(q.x),t=time,k=beat*3.14159265;
      vec2 a=abs(q)-vec2(.685,.217);
      float edge=length(max(a,0.))+min(max(a.x,a.y),0.)-.394;
      if(edge>0.)discard;
      vec3 base=mix(vec3(.006,.005,.028),vec3(.029,.011,.078),q.y+.5);
      vec3 ice=vec3(.025,1.56,1.53), pink=vec3(2.,.058,.44);
      vec3 yellow=vec3(2.45,1.26,.051), white=vec3(1.88,1.85,1.92);
      vec3 light=vec3(0.);
      vec2 p=q-vec2(s*.464,.088)-gaze;
      float wink=max(lid,1.-smoothstep(.006,.027,abs(fract(.391*t+.32+.056*sin(.9*t))-.5)));
      float closeEye=mood==2&&s>0.?1.:wink;
      float d;
      vec3 hue=ice;
      if(mood==1){
        d=heart(p/(1.18+.094*cos(2.*k)));
        hue=pink;
      }else if(mood==3){
        vec2 z=vec2(p.x,p.y*.9);
        d=min(line(z,vec2(0.,-.222),vec2(0.,.222))-.017,
          min(line(z,vec2(-.12,-.153),vec2(.066,-.153)),
              line(z,vec2(.12,.153),vec2(-.066,.153)))-.033);
        z*=sign(z.y);
        d=min(d,min(abs(length(z-vec2(-.066,.0765))-.0765)-.032+
          max(0.,z.x+.066),line(z,vec2(-.066,0.),vec2(.066,0.))-.032));
        hue=yellow;
      }else if(mood==4){
        d=line(vec2(abs(p.x),abs(p.y)),vec2(0.),vec2(.129,.145))-.041;
        hue=vec3(2.28,.021,.113);
      }else if(mood==5){
        d=abs(length(p-vec2(0.,.135))-.174)-.034;
        d=max(d,abs(p.x)-.146);
        d=max(d,p.y-.059);
        if(s<0.){
          float fall=fract(.97*t);
          vec2 drop=p+vec2(.087,.145+.54*fall*fall);
          light+=led(length(drop*vec2(1.,.61))-.039,ice);
        }
      }else if(mood==7){
        d=abs(length(p)-.151)-.04;
        hue=white;
      }else if(mood==8){
        d=line(p,vec2(-s*.158,-.047),vec2(s*.143,.126))-.061;
        hue=pink;
      }else if(mood==9){
        float angle=atan(p.x,p.y)+.07*sin(k);
        float m=mod(angle+.6283185,1.256637)-.6283185;
        d=length(p)*cos(.99-abs(m))-.117;
        hue=yellow;
      }else{
        d=line(p,vec2(0.,-.098),vec2(0.,.098))-.094;
        light+=(1.-closeEye)*led(length((p-vec2(-.026,.091))*vec2(1.,.58))-.036,white);
      }
      if((mood==2&&s>0.) || (wink>.05&&mood!=4&&mood!=5)){
        float arcLid=abs(p.y-.047+3.8*p.x*p.x)-.032;
        d=mix(d,max(arcLid,abs(p.x)-.135),closeEye);
      }
      light+=led(d,hue);
      vec2 blush=vec2(abs(q.x)-.74,q.y+.147);
      blush.x=abs(blush.x);
      light+=led(line(vec2(abs(blush.x-.068),abs(blush.y)),vec2(0.),vec2(0.,.036))-.015,pink*.83);
      light+=led(line(blush,vec2(0.,-.037),vec2(0.,.037))-.015,pink*.83);
      light+=.17*pink*exp(-length(blush*vec2(.7,1.))*10.);
      // The measured voice envelope drives the jaw even on offbeats.
      // Preserve the little cat muzzle between syllables, rounding vowels
      // independently of the size of the opening.
      float sing=smoothstep(.11,.93,mic);
      bool distressed=mood==5||mood==8;
      bool gasp=mood==4||mood==7;
      vec2 m=vec2(abs(q.x),q.y+.194+.056*sing);
      float width=gasp?.088:.157+.026*sin(9.4*t+.21*k)-.033*sing;
      float h=(gasp?.077:.018)+sing*(gasp?.076:.117);
      float curve=distressed?.057:-.031;
      float mouth=(length(vec2(m.x/width,(m.y+curve*m.x*m.x/(width*width))/h))-1.)*min(h,width);
      float tongue=max(mouth+.015,length((m+vec2(0.,h*.91))*vec2(.81,1.))-.07);
      float smile=distressed?max(m.x-.15,abs(m.y+.03+2.9*m.x*m.x)-.023)
        :max(m.y-.03,abs(length(m-vec2(.094,.047))-.096)-.022);
      vec3 openMouth=led(mouth,.128*pink)+led(abs(mouth)-.014,gasp?pink:white*.87)+led(tongue,pink*.92);
      light+=mix(led(smile,distressed?ice:white),openMouth,gasp?1.:smoothstep(.016,.14,sing));
      float raster=sin(q.y*467.)*sin(q.x*461.);
      float falloff=1.-smoothstep(.001,.009,fwidth(q.x));
      light*=1.+falloff*(.124*raster+.058*sin(q.y*652.-t*9.));
      float scan=fract(.28*t+.5*q.y);
      vec3 col=base+(mood==6?0.:level)*(light+ice*.016*exp(-scan*12.));
      // Softbox glints on the domed cover. Position changes with the camera.
      vec2 gloss=q-.29*normalize(eye).xy;
      float g=gloss.x-.58*gloss.y;
      col+=vec3(.72,.76,1.)*(.041*mask(abs(g+.88)-.13)+.019*mask(abs(g+.68)-.041))
        *smoothstep(-.4,.38,gloss.y);
      col+=vec3(.13,.16,.29)*exp(edge*29.)*(.75+.42*q.y);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
    `
  });
}

function disk(r,n,ratio){
  const pts=[];
  for(let i=0;i<2*n;i++){
    const a=PI*i/n,k=i%2?r*ratio:r;
    pts.push(new T.Vector2(k*sin(a),k*cos(a)));
  }
  return new T.Shape(pts);
}
function badge(w,h,r){
  const s=new T.Shape(),x=w/2,y=h/2;
  s.moveTo(-x+r,-y);
  s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
  s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
  s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  return s;
}
function earshape(){
  const s=new T.Shape();
  s.moveTo(-.45,-.08);
  s.lineTo(.197,.493);
  s.quadraticCurveTo(.298,.558,.325,.431);
  s.lineTo(.35,-.18);
  s.closePath();
  return s;
}

function bodyTag(){
  const a=document.createElement('canvas');
  a.width=512;a.height=176;
  const g=a.getContext('2d');
  g.fillStyle='#ffefd7';g.fillRect(0,0,512,176);
  g.fillStyle='#22153c';
  g.font='900 83px monospace';g.fillText('M-01',21,100);
  g.fillRect(27,121,176,10);
  for(let i=235;i<478;i+=6)g.fillRect(i,40,1+Math.floor(4.5*abs(sin(i))),94);
  const map=new T.CanvasTexture(a);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,roughness:.34});
}

export function makeMimi(){
  const mat=(color,metalness=.17,roughness=.24)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const led=(hex,power)=>new T.MeshStandardMaterial({color:hex,emissive:hex,emissiveIntensity:power,roughness:.23});
  const cream=mat(0xffefd7,.085,.19), navy=mat(0x221736,.49),pink=mat(0xff286b,.24,.21);
  const gold=mat(0xffbd3b,.7,.21),lime=led(0xffbb29,.47),cyan=led(0x12f9ff,1.24);
  const rubber=mat(0x181228,.2,.52),jelly=led(0xff1657,.55),violet=mat(0x895fee,.41),silver=mat(0xcfd4e7,.83);
  function group(parent,x=0,y=0,z=0){
    const o=new T.Group();
    parent?.add(o);o.position.set(x,y,z);return o;
  }
  const root=group(),pelvis=group(root),head=group(root);
  const geometries=new Map();
  function put(p,geo,m,x=0,y=0,z=0){
    const o=new T.Mesh(geo,m);
    o.position.set(x,y,z);p.add(o);return o;
  }
  function primitive(p,key,create,m,x,y,z){
    if(!geometries.has(key))geometries.set(key,create());
    return put(p,geometries.get(key),m,x,y,z);
  }
  const box=(p,m,x,y,z,w,h,d,r)=>primitive(p,[w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z);
  function egg(p,m,x,y,z,w,h=w,d=w){
    const o=primitive(p,'sphere',()=>new T.SphereGeometry(1,20,12),m,x,y,z);
    o.scale.set(w,h,d);return o;
  }
  function cap(p,m,x,y,z,r,h,side=false){
    const o=primitive(p,'cap',()=>new T.CylinderGeometry(1,1,1,36),m,x,y,z);
    o.scale.set(r,h,r);o.rotation[side?'z':'x']=PI/2;return o;
  }
  function mold(p,shape,m,x,y,z,bevel,depth=.03){
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,
      bevelSegments:5,curveSegments:12});
    return put(p,geo,m,x,y,z);
  }
  // Batch rigid sections by finish, keeping joints and displays independent.
  function batch(p){
    const parts=new Map();
    for(const o of p.children.slice()){
      if(!o.isMesh || o.material.isShaderMaterial)continue;
      const m=o.material;
      if(!parts.has(m))parts.set(m,[]);
      const a=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      o.updateMatrix();parts.get(m).push(a.applyMatrix4(o.matrix));p.remove(o);
    }
    for(const [m,meshes] of parts){
      const o=put(p,mergeGeometries(meshes),m);
      o.castShadow=!m.emissive.getHex();o.receiveShadow=true;
    }
  }
  // Two-piece monitor shell, metallic face gasket and inset glass.
  box(head,navy,0,0,-.074,2.52,1.66,1.44,.49);
  box(head,pink,0,0,-.199,2.575,1.714,1.15,.45);
  box(head,navy,0,0,.026,2.59,1.733,1.103,.43);
  box(head,cream,0,0,.155,2.606,1.757,1.22,.456);
  mold(head,badge(2.16,1.236,.419),gold,0,.021,.745,.077);
  mold(head,badge(2.15,1.224,.412),navy,0,.021,.8,.059);
  const screen=new T.PlaneGeometry(2.178,1.244,44,28);
  const a=screen.attributes.position;
  for(let i=0;i<a.count;i++)a.setZ(i,.051*(1.15-a.getX(i)**2*.82-a.getY(i)**2*1.14));
  const glass=display();
  put(head,screen,glass,0,.021,.908);
  const ears=[];
  for(const s of [-1,1]){
    const ear=group(head,.804*s,.65859,-.017);
    ear.scale.x=s;ears.push(ear);
    mold(ear,earshape(),cream,0,0,-.12,.076,.24);
    mold(ear,earshape(),navy,.074,.039,.193,.018,.019).scale.set(.69,.69,1);
    mold(ear,earshape(),jelly,.097,.057,.225,.009,.014).scale.set(.55,.53,1);
    batch(ear);
    // Audio interface with knurled driver housing.
    for(const [m,x,r,d] of [[rubber,1.28,.369,.115],[gold,1.346,.345,.063],[pink,1.39,.33,.13],
      [navy,1.46,.262,.074],[cyan,1.502,.212,.025],[navy,1.522,.162,.024],[cream,1.54,.088,.024]]){
      cap(head,m,x*s,-.026,.01,r,d,true);
    }
    for(let i=0;i<16;i++){
      const th=PI*i/8;
      box(head,navy,1.389*s,-.026+.33*cos(th),.01+.33*sin(th),.071,.009,.028,.004).rotation.x=th;
    }
    for(let i=0;i<3;i++)box(head,navy,s*(.727+.064*i),-.696+.016*i,.747,.032,.069,.023,.009).rotation.z=-s*.284;
    for(let i=0;i<5;i++)box(head,navy,s*.814,.29-.121*i,-.759,.284,.063,.071,.028);
  }
  box(head,rubber,0,-.738,.741,.393,.071,.051,.028);
  box(head,cyan,.082,-.738,.771,.133,.026,.008,.004);
  box(head,navy,0,.015,-.804,1.02,.852,.092,.043);
  mold(head,disk(.287,5,.54),lime,0,.032,-.866,.019);
  for(let i=0;i<3;i++)box(head,cyan,.148*(i-1),-.292,-.852,.101,.032,.034,.01);
  const clip=group(head,.904,.676,.794);clip.rotation.z=-.242;
  mold(clip,disk(.282,5,.58),gold,0,0,0,.038);
  mold(clip,disk(.234,5,.56),lime,0,0,.068,.018);
  mold(clip,disk(.089,4,.27),cream,-.061,.049,.112,.005);
  batch(clip);batch(head);
  box(pelvis,navy,0,.063,0,1.08,.96,.784,.308);
  box(pelvis,pink,0,.117,.034,1.12,.897,.807,.296);
  box(pelvis,gold,0,-.224,0,1.026,.111,.793,.048);
  box(pelvis,cream,0,-.067,.399,.804,.282,.122,.058);
  put(pelvis,new T.PlaneGeometry(.674,.231),bodyTag(),0,-.067,.462);
  cap(pelvis,navy,0,.284,.444,.182,.101);
  cap(pelvis,gold,0,.284,.489,.16,.053);
  cap(pelvis,jelly,0,.284,.514,.112,.037);
  mold(pelvis,disk(.077,4,.34),cream,0,.284,.53,.003,.006);
  for(const s of [-1,1]){
    egg(pelvis,navy,.531*s,.182,0,.172);
    egg(pelvis,gold,.262*s,.294,.443,.217,.132,.068).rotation.z=s*.187;
    for(let i=0;i<3;i++)box(pelvis,navy,.531*s,.069-.062*i,.053,.041,.035,.29,.012);
  }
  batch(pelvis);
  const tail=group(pelvis,0,-.117,-.342);
  const path=new T.CatmullRomCurve3([v(0,0,0),v(.344,-.44,-.337),v(1,-.483,-.46),v(1.46,-.206,-.597),v(1.57,.246,-.579)]);
  put(tail,new T.TubeGeometry(path,34,.066,10),navy);
  put(tail,new T.TubeGeometry(path,34,.03,8),cyan,0,0,.05);
  box(tail,pink,1.571,.341,-.578,.304,.316,.197,.068);
  box(tail,navy,1.571,.497,-.578,.303,.046,.183,.022);
  for(const s of [-1,1])box(tail,gold,1.571+.089*s,.584,-.578,.056,.174,.071,.019);
  batch(tail);
  function limb(color){
    const o=group(root);
    const shaft=primitive(o,'rod',()=>new T.CylinderGeometry(1,1,1,20),color,0,0,0);
    shaft.scale.set(.113,1,.113);
    for(const [m,y,h] of [[navy,-.32,.19],[gold,.28,.089],[cyan,.151,.078]]){
      primitive(o,'rod',()=>null,m,0,y,0).scale.set(.127,h,.127);
    }
    batch(o);
    return (a,b)=>{
      const delta=b.clone().sub(a);
      o.position.lerpVectors(a,b,.5);o.scale.y=delta.length();
      o.quaternion.setFromUnitVectors(v(0,1,0),delta.normalize());
    };
  }
  const limbs=[-1,1].map(s=>{
    const palm=group(root),sole=group(root),knee=group(root),elbow=group(root);
    egg(knee,pink,0,0,0,.159);cap(knee,silver,0,0,.143,.082,.046);
    egg(elbow,navy,0,0,0,.156);cap(elbow,gold,0,0,.124,.105,.051);
    batch(knee);batch(elbow);
    box(sole,navy,0,-.139,.053,.646,.144,.827,.07);
    box(sole,cream,0,-.001,.059,.648,.302,.818,.135);
    box(sole,pink,0,.136,-.064,.51,.167,.518,.079);
    box(sole,navy,0,.187,-.064,.419,.103,.444,.049);
    box(sole,cyan,0,-.108,.461,.363,.04,.021,.01);
    for(let i=0;i<3;i++)box(sole,pink,.305*s,-.013,.018+.076*i,.05,.106,.039,.018).rotation.x=.296;
    batch(sole);
    egg(palm,cream,0,0,0,.272,.256,.186);
    egg(palm,cream,-.205*s,-.056,.017,.106,.119,.14);
    egg(palm,pink,0,-.037,.169,.124,.099,.042);
    for(let i=-1;i<2;i++){
      egg(palm,cream,i*.126,.12-.039*abs(i),.024,.112,.146,.119);
      egg(palm,pink,i*.111,.114-.031*abs(i),.15,.048,.059,.031);
    }
    batch(palm);
    return {palm,sole,knee,elbow,upper:limb(cream),lower:limb(pink),thigh:limb(violet),calf:limb(cream)};
  });
  const ease=(a,b,x)=>{
    const v=max(0,min(1,(x-a)/(b-a)));
    return v*v*(3-2*v);
  };
  const arc=(a,b,x)=>4*ease(a,b,x)*(1-ease(a,b,x));
  const cycle=(x,n)=>x-n*Math.floor(x/n);
  // Four counts per side. The travelling foot lands first, the hips
  // follow it and only then does the other foot close the step.
  function slide(b,s){
    const phase=cycle(b+(s===1?0:4),8);
    const out=ease(.10,.99,phase)-ease(3.21,3.98,phase);
    const inwards=ease(5.08,5.91,phase)-ease(6.26,7.18,phase);
    const lift=arc(.10,.99,phase)+arc(3.21,3.98,phase)+arc(5.08,5.91,phase)+arc(6.26,7.18,phase);
    return {x:.475+.356*out-.312*inwards,lift};
  }
  function pose({mic=0,sad,t=0,b=0,hit=0,mode='groove',emotion='happy',u=0}={}){
    const a=PI*b,w=sin(a*.5),q=sin(a),f=sin(2*a),pulse=abs(q),step=cos(a);
    const asleep=mode==='sleep',boot=mode==='boot',idle=asleep||boot;
    const run=mode==='run',float=mode==='float',jump=mode==='jump',panic=mode==='panic',idol=mode==='idol',power=mode==='power';
    const reach=mode==='point',wave=mode==='wave',dance=mode==='dance',defy=mode==='defy';
    const side=cycle(b,8)<4?1:-1,count=cycle(b,4),foot=cycle(b,1);
    const drive=ease(.48,1.35,count)-ease(2.62,3.92,count);
    const cross=ease(.11,.84,count)-ease(1.11,1.86,count);
    const high=ease(1.23,1.99,count)-ease(2.39,3.29,count);
    const punch=ease(2.43,2.95,count)-ease(3.08,3.81,count);
    const pop=arc(.67,.99,count)+arc(1.64,2.03,count)+arc(2.65,3.06,count);
    const push=arc(.09,.47,foot),catchBeat=arc(.57,.98,foot);
    // Gather the tether, brace against the tension, tear, recoil, salute.
    const clasp=ease(.015,.237,u),brace=ease(.222,.426,u);
    const rip=ease(.423,.565,u),snap=arc(.494,.661,u),finish=ease(.604,.839,u);
    const tension=brace-rip,draw=clasp-rip;
    const waveIn=ease(0,.146,u),point=ease(.037,.319,u);
    const launch=cycle(b,2),flight=max(0,min(1,(launch-.397)/1.146));
    const airtime=4*flight*(1-flight),load=arc(0,.47,launch)+.82*arc(1.45,2,launch);
    const lift=float?.211+.124*w:jump?.57*airtime:run?.066*pulse:0;
    const moodDown=asleep?1:sad??Number(emotion==='sad');
    let shift=idle?0:run?.059*q:reach?.135*point:.131*w;
    let dip=asleep?-.122+.017*sin(t*3):boot?-.108*(1-u):panic?.052*f:power?.03*f:.046*push-.067*catchBeat-.022*hit;
    let roll=idle?0:panic?.108*q:run?.069*q:reach?-.086*point:.118*w;
    let yaw=idle?0:run?.238*q:.117*q,lean=run?.18:0;
    let nod=asleep?.255:boot?.31*(1-ease(.12,.83,u))-.058*arc(.62,.95,u):run?.105:.064*sin(2*a-.84);
    let look=idle?0:reach?.291*point:.14*cos(.5*a);
    let tilt=asleep?-.127:wave?-.136+.066*q:float?.12*w:panic?.146*f:-roll*.81+.037*q;
    let eyesX=.027*sin(2.7*t),eyesY=.013*sin(a);
    let lid=asleep?1:boot?1-ease(.17,.43,u):0;
    if(jump){dip=-.122*load;nod=.176*load-.09*airtime;eyesY=.089*arc(.07,.84,launch)-.061*arc(1,1.71,launch)}
    if(wave){look=.106*waveIn;eyesX=.069*arc(0,.43,u);tilt=-.164*waveIn+.047*sin(a-.62)}
    if(reach){
      eyesX=.113*(ease(0,.116,u)-ease(.65,.94,u));eyesY=-.033*point;
      tilt=.07*arc(.028,.254,u)-.059*point;
      yaw=.18*point;
    }
    if(idol){tilt=-.16*w;look=.163*q;eyesX=.049*step;nod=.023-.095*push+.071*catchBeat}
    if(panic){look=.211*Math.tanh(3*w);eyesX=.107*Math.tanh(3*sin(a*.5+.7));eyesY=.065}
    if(power){look=.075*q;nod=-.085+.113*hit;eyesY=.059;shift=.091*w}
    if(dance){
      shift=side*(.357*drive-.049*arc(0,.67,count));
      dip=-.104*cross+.056*high-.075*punch-.032*pop+.024*push;
      roll=side*(.074*cross-.168*high+.143*punch);
      lean=.145*cross-.127*high+.136*punch;
      yaw=side*(-.292*cross+.286*high-.191*punch);
      nod=.112*cross-.131*high+.051*punch-.092*pop;
      look=side*(.133*cross+.211*high-.163*punch);
      tilt=side*(-.148*cross+.181*high-.162*punch);
      eyesX=side*(.071*arc(.06,1.21,count)+.09*arc(1,2.34,count)-.073*arc(2.16,3.48,count));
      eyesY=.08*high-.046*cross;
    }
    if(defy){
      shift=-.089*draw+.079*snap;
      dip=-.071*draw-.127*tension+.068*snap+.026*finish;
      roll=.086*draw-.089*tension-.09*snap;
      yaw=-.252*draw+.306*tension+.126*snap;
      lean=.092*draw+.172*tension-.156*snap;
      nod=.165*draw+.097*tension-.176*snap-.11*finish;
      look=.142*draw-.144*tension-.095*snap;
      tilt=-.138*draw+.195*tension+.094*snap;
      eyesY=-.116*(ease(0,.169,u)-ease(.331,.49,u))+.071*finish;
      eyesX=.055*draw;lid=arc(.32,.483,u);
    }
    if(moodDown&&!defy&&!idle){eyesY-=.064*moodDown;nod+=.113*moodDown;tilt-=.068*moodDown;shift*=1-.51*moodDown}
    pelvis.position.set(shift,1.024+lift+dip,0);
    pelvis.rotation.set(lean,yaw,roll);
    head.position.set(shift-roll*.645,2.35+lift+dip+(idle?0:.022*sin(2*a-.47)),run?.177:lean*.68);
    head.rotation.set(nod-.033*mic,look,tilt);
    const lag=sin(.5*a-.728),whip=defy?.3*arc(.541,.794,u):jump?.182*load:.113*lag;
    tail.rotation.set(-.121*sin(a-.71),.297*lag-.61*yaw,.127+whip-.34*dip);
    const face=glass.uniforms;
    face.mic.value=mic;face.time.value=t;face.beat.value=b;
    face.gaze.value.set(eyesX,eyesY);face.lid.value=lid;
    face.level.value=boot?min(1,u*7):1;
    face.mood.value=max(0,styles.indexOf(emotion));
    for(let i=0;i<2;i++){
      const s=2*i-1;
      const perk=defy?-.31*tension+.174*arc(.477,.672,u):dance?.135*pop-.12*cross:jump?.121*airtime-.124*load:.069*hit;
      ears[i].rotation.z=s*(-.36*moodDown+(1-moodDown)*(panic?-.204:.044*sin(.5*a+s-.6)+perk));
      const {palm,sole,knee,elbow,upper,lower,thigh,calf}=limbs[i];
      const hip=v(.27*s,-.241,0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
      let skip=idle||power||defy?0:run?max(0,s*step)*.326:.168*max(0,s*q)**2;
      let stride=run?s*q*.423:float?.201*s*q:skip*.42;
      let footX=power?.636:.475+skip*.26;
      if(dance){const motion=slide(b,s);footX=motion.x;skip=.191*motion.lift;stride=.126*motion.lift}
      if(defy){footX=.612;stride=-s*.12}
      if(jump){footX=.475+.171*airtime;skip=.113*airtime;stride=s*.223*airtime}
      sole.position.set(s*footX,.211+lift+skip,stride);
      sole.rotation.set(run?-.348*s*q:skip*.54,s*.175,s*skip*.397);
      const ankle=sole.position.clone().add(v(0,.098,-.056));
      const bend=hip.clone().lerp(ankle,.5).add(v(.116*s,0,.182+.42*skip-.26*dip));
      knee.position.copy(bend);thigh(hip,bend);calf(bend,ankle);
      const sh=v(.543*s,.196,0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
      // Arms follow arcs in front of the visor. Stagger the depths for
      // crossing gestures and rotate the palms after the forearm arrives.
      let x=1.168+.151*w*s,y=1.106+.327*q*s,z=.463+.159*w;
      let wrist=s*(-.49+.27*step),pitch=-.153,turn=s*.168;
      let outward=.148,low=.176+.103*step*s,back=.183;
      if(idle){
        x=.715;y=.617+.036*sin(2*t);z=.217;
        wrist=s*1.86;low=.076;
        if(boot){x+=.326*clasp;y+=.451*clasp;z+=.351*clasp;wrist*=1-clasp}
      }
      if(panic){
        x=1.486+.15*sin(a+.7)*s;y=1.812+.253*s*f;z=.899;
        wrist=-.557*s*sin(2*a-.57);low=.393;
      }
      if(wave){
        if(s>0){
          x=1.166+waveIn*(.442+.174*q);
          y=1.054+waveIn*(1.025+.121*pulse);
          z=.431+.37*waveIn;
          wrist=-.632*sin(a-.572);low=.237;
        }else{x=.753;y=.88+.048*w;z=.489;wrist=1.04;outward=.282}
      }
      if(reach){
        if(s>0){
          x=.744+1.01*point+.151*arc(.236,.481,u);
          y=1.019+.242*point+.12*hit;
          z=.543-.255*point;wrist=-1.24*point;low=.334*(1-point)+.048;
        }else{x=.703;y=.83;z=.431;outward=.301;wrist=1.22}
      }
      if(jump){
        x=1.209+.307*airtime-.266*load;
        y=1.052+.974*airtime-.249*load;
        z=.532+.224*airtime;wrist=s*(-1+.847*airtime);
      }
      if(float){x=1.522;y=1.101+.434*s*w;z=.407;wrist=s*(-1.16+.42*lag);pitch=.136*cos(a-.374)}
      if(idol){
        const together=1-ease(.19,.96,cycle(b,2))+ease(1.37,1.98,cycle(b,2));
        x=.977-.649*together;y=1.379-.183*together+.099*s*w;z=1.026-.181*together;
        wrist=s*(.847*together-.341);outward=.344;low=.287;
      }
      if(power){
        x=1.381+.134*pulse;y=1.516+.275*step;z=.729;
        turn=s*.413;wrist=s*(.224+.309*sin(a-.53));low=.363;
      }
      if(run){
        x=.805;y=1.129+.22*cos(a+.872)*s;z=-.826*s*q;
        wrist=-s*1.019;low=.239;back=.263;
      }
      if(dance){
        const lead=side===s;
        const throwOut=lead?1:-1;
        x=.928-1.304*cross+(lead?.542:-.118)*high+(lead?-.34:.744)*punch;
        y=.908+(.382+.292*throwOut)*cross+(lead?1.251:.137)*high+(lead?.067:.43)*punch;
        z=.553+(.466+.261*throwOut)*cross+(lead?.476:.021)*high+.164*punch+.153*pop;
        wrist=s*(-.885+1.96*cross+(lead?1.233:.32)*high-.33*punch+.18*sin(a-.83));
        pitch=-.129+.266*cross-.209*pop;
        turn=s*(.171-.61*cross-.331*high);
        outward=.206+.163*cross-.119*punch;
        low=.178+.101*cross+.074*high-.129*punch;
        back=.118-.126*cross;
      }
      if(defy){
        const grip=clasp-rip;
        x=.968-.674*grip+.632*rip+.177*snap-.165*finish;
        y=.797+.609*grip+.153*draw*s+.182*tension+.573*rip+.49*snap+.729*finish;
        z=.556+.595*grip+.18*tension+.241*rip+.194*snap;
        wrist=s*(-1.18+1.704*grip+.392*rip+.743*finish);
        pitch=-.128+.462*grip-.235*snap;
        turn=s*(.104-.812*grip+.23*finish);
        outward=.106+.167*grip+.072*finish;
        low=.166+.213*grip-.1*rip+.23*finish;back=.116-.108*grip;
      }
      const hand=v(x*s+shift,y+lift+dip,z);
      palm.position.copy(hand);
      palm.rotation.set(pitch,turn,wrist);
      const where=sh.clone().lerp(hand,.52);
      where.x+=s*outward;
      where.y-=low;
      where.z-=back;
      elbow.position.copy(where);
      upper(sh,where);lower(where,hand);
    }
  }
  // Neutral bind pose. The ears land at y=3.6 before the animated tilt.
  pose();
  head.position.set(0,2.35,0);
  head.rotation.set(0,0,0);
  ears.forEach(ear=>ear.rotation.z=0);
  return {root,pose};
}
