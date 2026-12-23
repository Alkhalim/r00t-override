// Smile Club's heart-shaped set. All cues are absolute, so a beat can
// be rendered independently of the shots before and after it.
import * as T from "three";

const pi = Math.PI, tau = 2*pi, { sin, cos } = Math;
const palettes = {
  pop: [0xff2277,0x56fff1,0xffbd52,0x331047],
  virus: [0xff103d,0x9532ff,0xff472b,0x1e0637],
  freedom: [0x05dbff,0xffc248,0xfffcf7,0x252975]
};
const vert = `
varying vec3 world;
varying vec2 v;
varying float axial;
varying float bank;
void main(){
  vec4 point=modelMatrix*vec4(position,1.);
  world=point.xyz;
  v=uv;
  axial=dot(mat3(modelMatrix)*normal,normalize(cameraPosition-world));
  bank=step(0.,modelMatrix[3].x);
  gl_Position=projectionMatrix*viewMatrix*point;
}`;
const preamble = `
varying vec3 world;
varying vec2 v;
varying float axial;
varying float bank;
uniform vec3 coral, mint, gold, dusk;
uniform float beats, kick, clockTime, scaleHeart;
uniform sampler2D reflection;
const float PI=3.14159265;
float band(float x, float w){
  float aa=max(fwidth(x)*.68,.0002);
  return 1.-smoothstep(w-aa,w+aa,abs(x));
}
float hash(float n){return fract(sin(n)*15219.691);}
float progress(float x){return .5+.5*cos(x);}
void main(){
  vec3 color=vec3(0.);
  float alpha=1.;
`;
const end=`
  gl_FragColor=vec4(color,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const backdrop=`
  // Panorama of sequenced LED tiles with a radial aperture in the center.
  vec2 panel=vec2((v.x-.5)*66.,world.y-4.);
  vec2 cell=floor(panel*vec2(2.4,3.8));
  float a=atan(panel.y,panel.x);
  float r=length(panel);
  float fade=smoothstep(4.,14.,r);
  float wave=sin(abs(cell.x)*.22-beats*PI*.5);
  float slider=9.+wave*4.+cos(cell.x*.76+beats*PI)*2.+kick*3.;
  float amp=1.-smoothstep(slider,slider+1.,cell.y);
  vec2 mesh=abs(fract(panel*vec2(2.4,3.8))-.5);
  float tile=1.-smoothstep(.38,.47,max(mesh.x,mesh.y));
  float rings=progress(r*1.6-beats*PI*.5);
  float rays=progress(a*22.+clockTime*.8);
  float beam=pow(rays,6.)*pow(rings,2.);
  float runner=pow(progress(r*1.75+beats*PI*.5),14.);
  color=dusk*.33+coral*(.019+.1*beam);
  color+=fade*(.07+.45*amp)*mix(coral,mint,smoothstep(1.,16.,panel.y))*tile*(.48+.38*wave);
  color+=fade*(.078*beam+.27*runner)*coral;
  color+=mix(gold,coral,abs(sin(beats*.25)))*tile*hash(cell.x*311.+cell.y)*.055;
  color*=1.-.6*smoothstep(9.,19.,panel.y);
`;

const floor=`
  // The heart and moving bars ripple in the polished catwalk. Use the
  // reflected view ray rather than a second full-resolution scene render.
  vec2 p=world.xz;
  vec3 incident=normalize(world-cameraPosition);
  vec3 ray=reflect(incident,vec3(0.,1.,0.));
  float grazing=pow(1.-abs(incident.y),2.);
  vec3 q=world+ray*((-7.-world.z)/min(ray.z,-.01));
  float rough=.5+.38*sin(23.*world.z+sin(world.x*4.))*(1.-smoothstep(.04,.18,fwidth(world.z)));
  float smear=.025+.06*abs(q.y-2.);
  q.xy+=smear*vec2(rough-.5,sin(rough*5.)*.4);
  vec2 hUV=(q.xy-vec2(0.,3.2))/(12.6*scaleHeart)+.5;
  vec3 glint=texture2D(reflection,hUV).rgb;
  color=dusk*.32+vec3(.006,.006,.02);
  color+=glint.r*coral*(.19+grazing*.46)+glint.g*gold*.16;
  float side=abs(q.x);
  float strip=pow(progress(side*6.28),4.);
  float peak=pow(progress(side*1.48-beats*.78),1.5);
  color+=(.15+.43*grazing)*strip*(.35+.65*peak)*mix(coral,mint,peak)*smoothstep(3.,7.,side)*(1.-smoothstep(11.,23.,side));
  color+=coral*.105*pow(progress(p.x*.8),2.)*grazing;
  color+=mint*.025*pow(progress(p.y*.82),3.);
  vec2 seam=abs(fract((p+1.)/2.)-.5);
  color*=1.-.59*max(band(seam.x,.002),band(seam.y,.002));
  // Segmented runway chasers and annular light inlays under the feet.
  float x=abs(p.x);
  float d=length(p);
  float a=atan(p.y,p.x);
  float chase=pow(progress(a*4.-beats*1.57),4.);
  float arc=smoothstep(.03,.07,abs(sin(a*6.)));
  float bars=smoothstep(.29,.48,abs(sin(a*92.)));
  float runway=band(x-4.9,.033)+band(x-5.22,.013)+band(x-5.38,.074)*smoothstep(-.65,-.42,sin(p.y*8.+beats*3.14));
  color+=runway*mix(mint,coral,progress(p.y*.6+beats*.78))*1.78;
  color+=(gold*.61+mint*.42)*band(d-1.6,.02)*arc;
  color+=mix(coral,mint,chase)*arc*(band(d-2.03,.024)*1.7+band(d-2.3,.085)*bars*.85);
  color+=mix(mint,gold,chase)*(band(d-4.18,.025)+band(d-4.28,.013))*arc*1.6;
  color+=coral*(kick+.3)*.21*exp(-abs(d-2.)*4.);
  color*=1.-.42*(1.-smoothstep(.45,1.52,d));
`;

const shaft=`
  // An axial intensity rolloff gives soft shafts without shadow maps.
  float edge=smoothstep(.0,.08,v.y);
  float beam=pow(abs(axial),1.45);
  float fog=(.022+.59*pow(v.y,3.0))*edge;
  color=mix(coral,mint,bank)*(.82+.58*kick);
  alpha=fog*beam;
`;

function heartPath(){
  const c=new T.CurvePath();
  const v=(x,y)=>new T.Vector3(x,y,0);
  const add=(a,b,c1,d)=>c.add(new T.CubicBezierCurve3(a,b,c1,d));
  add(v(0,2.4),v(1.95,6.1),v(5.35,4.52),v(5.35,1.87));
  add(v(5.35,1.87),v(5.35,-.64),v(2.46,-2.14),v(0,-4.32));
  add(v(0,-4.32),v(-2.46,-2.14),v(-5.35,-.64),v(-5.35,1.87));
  add(v(-5.35,1.87),v(-5.35,4.52),v(-1.95,6.1),v(0,2.4));
  return c;
}

function reflectedTrim(curve){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  const g=canvas.getContext("2d");
  g.translate(256,256);
  g.scale(512/12.6,-512/12.6);
  g.lineJoin="round";
  g.beginPath();
  for(const p of curve.getPoints(90))g.lineTo(p.x,p.y);
  g.closePath();
  g.shadowColor="#f00";g.shadowBlur=23;
  g.strokeStyle="#f00";g.lineWidth=.85;g.stroke();
  g.shadowBlur=5;g.strokeStyle="#ff0";g.lineWidth=.18;g.stroke();
  return new T.CanvasTexture(canvas);
}

export function makeStage(){
  const root=new T.Group(), heart=new T.Group();
  root.add(heart);heart.position.set(0,3.2,-7);
  const curve=heartPath();
  const uniforms={
    coral:{value:new T.Color()},mint:{value:new T.Color()},gold:{value:new T.Color()},dusk:{value:new T.Color()},
    clockTime:{value:0},beats:{value:0},kick:{value:0},scaleHeart:{value:1},reflection:{value:reflectedTrim(curve)}
  };
  const shader=(body,extra={})=>new T.ShaderMaterial({
    uniforms,vertexShader:vert,fragmentShader:preamble+body+end,...extra
  });
  const add=(parent,geometry,material,x=0,y=0,z=0)=>{
    const obj=new T.Mesh(geometry,material);
    parent.add(obj);obj.position.set(x,y,z);return obj;
  };
  add(root,new T.CylinderGeometry(21,21,24,76,1,true,pi*.5,pi),shader(backdrop,{side:T.BackSide}),0,10,3);
  add(root,new T.PlaneGeometry(46,45),shader(floor),0,-.005,2).rotation.x=-pi/2;
  const shell=new T.MeshStandardMaterial({color:0x432857,metalness:.78,roughness:.27});
  const brass=new T.MeshStandardMaterial({color:0xffae6d,metalness:.82,roughness:.21});
  const hot=new T.MeshBasicMaterial(),cool=new T.MeshBasicMaterial(),ice=new T.MeshBasicMaterial();
  const tube=(width,scale,z,mat)=>{
    const mesh=add(heart,new T.TubeGeometry(curve,196,width,10,true),mat,0,0,z);
    mesh.scale.set(scale,scale,1);
  };
  tube(.51,1,0,shell);
  tube(.075,1.107,.11,brass);
  tube(.056,1.07,.42,hot);
  tube(.068,.92,.35,hot);
  tube(.055,.86,.27,cool);
  tube(.023,.837,.24,ice);
  // Starburst of kinetic blades behind the marquee.
  const rays=new T.Group();
  rays.position.set(0,3.6,-9.6);root.add(rays);
  const dummy=new T.Object3D(),color=new T.Color();
  const instances=(parent,g,m,count)=>{
    const set=new T.InstancedMesh(g,m,count);
    set.frustumCulled=false;
    parent.add(set);
    return set;
  };
  const lit=new T.MeshBasicMaterial();
  const cube=new T.BoxGeometry(1,1,1);
  const blades=instances(rays,cube,lit,56);
  const mount=(obj,index,x,y,z,w=1,h=1,d=1,rz=0)=>{
    dummy.position.set(x,y,z);
    dummy.rotation.set(0,0,rz);dummy.scale.set(w,h,d);
    dummy.updateMatrix();obj.setMatrixAt(index,dummy.matrix);
  };
  for(let i=0;i<56;i++){
    const angle=i*tau/56, r=i%2?7.2:7.8;
    mount(blades,i,r*cos(angle),r*sin(angle),0,i%2?2.45:3.72,i%2?.052:.175,.14,angle);
  }
  const jewels=instances(heart,new T.SphereGeometry(.119,10,8),lit,108);
  for(let i=0;i<108;i++){
    const p=curve.getPointAt(i/108);
    mount(jewels,i,p.x,p.y,.50);
  }
  // Underlit tier edges wrap around the rear of the stage.
  const tiers=instances(root,cube,shell,7);
  const edges=instances(root,cube,cool,7);
  for(let i=0;i<7;i++){
    mount(tiers,i,0,.115+i*.235,-4.65-i*.44,22,.235,.44);
    mount(edges,i,0,.197+i*.235,-4.42-i*.44,22,.036,.03);
  }
  // Wing towers and inset animated rows of lamps.
  const sides=instances(root,cube,shell,28);
  const rows=instances(root,cube,lit,28*26);
  const posts=instances(root,cube,brass,56);
  for(let i=0;i<28;i++){
    const sign=i<14?-1:1, j=i%14;
    const x=sign*(6.55+j*.44),z=-6+j*.765;
    const tall=9.6-2.38*sin(j*.36);
    mount(sides,i,x,tall/2,z,.49,tall,.71);
    for(let k=0;k<2;k++)mount(posts,2*i+k,x-.245*sign,tall/2,z+(k-.5)*.686,.057,tall,.057);
    for(let k=0;k<26;k++)mount(rows,i*26+k,x-.074*sign,(k+.5)*tall/26,z+.063,.461,tall*.78/26,.68);
  }
  const beamMaterial=shader(shaft,{transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  beamMaterial.forceSinglePass=true;
  const cone=new T.CylinderGeometry(.098,.78,15.5,26,1,true);
  cone.translate(0,-7.75,0);
  const lamps=[],can=new T.CylinderGeometry(.232,.28,.515,18);
  const rim=new T.CylinderGeometry(.212,.212,.068,20);
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const pivot=new T.Group();
    pivot.position.set(side*(2.15+i*.69),1.58-i*.201,-6.8+i*1.17);
    root.add(pivot);
    add(pivot,can,shell,0,.25,0);
    add(pivot,rim,i%2?cool:ice,0,.008,0);
    add(pivot,cone,beamMaterial);
    lamps.push({pivot,i,side});
  }
  // Gold and metallic-pink confetti in depth; keep the hero sightline clear.
  const foil=instances(root,new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({
    color:0xffffff,roughness:.31,metalness:.53,side:T.DoubleSide
  }),300);
  const rnd=(i)=>{const a=sin(i*79.754+12.47)*13049.332;return a-Math.floor(a)};
  const bits=Array.from({length:300},(_,i)=>({
    x:(rnd(i)-.5)*22,z:-10+rnd(i+300)*14,y:rnd(i+700)*14,speed:1.04+rnd(i+999)*1.15,
    spin:rnd(i+860)*4+2,scale:.047+.062*rnd(i+330)
  }));
  function update({t,b,hit,mode}){
    const [main,second,third,base]=palettes[mode]||palettes.pop;
    const p=uniforms.coral.value.setHex(main),q=uniforms.mint.value.setHex(second),r=uniforms.gold.value.setHex(third);
    uniforms.dusk.value.setHex(base);
    uniforms.clockTime.value=t;uniforms.beats.value=b;uniforms.kick.value=hit;
    hot.color.copy(p).multiplyScalar(2.12+.55*hit);
    cool.color.copy(q).multiplyScalar(1.28+.46*hit);
    ice.color.copy(r).multiplyScalar(2.12+.56*hit);
    const scale=1+.026*hit+.019*sin(b*pi*.5);
    heart.scale.setScalar(scale);uniforms.scaleHeart.value=scale;
    rays.rotation.z=.12*sin(b*pi/8)+b*.018;
    rays.scale.setScalar(1+.036*sin(b*pi/2));
    for(let i=0;i<56;i++){
      const chase=.5+.5*sin(i*pi/7-b*pi*.5);
      blades.setColorAt(i,color.copy(i%2?p:q).multiplyScalar(.13+.85*chase*chase));
    }
    for(let i=0;i<108;i++){
      const pulse=.5+.5*cos(i*pi/9-b*pi*.5);
      jewels.setColorAt(i,color.copy(r).lerp(p,.31).multiplyScalar(.23+2.32*pulse));
    }
    for(let i=0;i<28;i++){
      const j=i%14;
      const target=11+4.6*sin(j*.68-b*pi/4)+3.7*sin(j*1.68+b*pi*.5)+hit*4;
      for(let k=0;k<26;k++){
        color.copy(p).lerp(q,Math.min(1,k/18)).multiplyScalar(k<target?.37+.34*sin(k*.14):.028);
        if(Math.floor(target)+1===k)color.copy(r).multiplyScalar(1.45);
        rows.setColorAt(i*26+k,color);
      }
    }
    for(const {pivot,i,side} of lamps){
      pivot.rotation.set(.11+.18*sin(b*.39+i*.44),0,pi+side*(.35-.13*i+.31*sin(b*pi*.125+i*.32)));
    }
    for(let i=0;i<bits.length;i++){
      const f=bits[i],spin=f.spin*t+i;
      let x=f.x+.44*cos(spin*.42);
      if(f.z>-.7&&Math.abs(f.x)<2.9)x+=f.x<0?-3:3;
      dummy.position.set(x,14-(f.y+t*f.speed)%14,f.z+.22*sin(spin*.6));
      dummy.scale.set(f.scale,f.scale*1.78,1);
      dummy.rotation.set(spin,spin*.6,spin*.86);
      dummy.updateMatrix();foil.setMatrixAt(i,dummy.matrix);
      foil.setColorAt(i,i%3===0?r:i%3===1?p:q);
    }
    for(const obj of [foil,rows,jewels,blades])obj.instanceColor.needsUpdate=true;
    foil.instanceMatrix.needsUpdate=true;
  }
  update({t:0,b:0,hit:0,mode:"pop"});
  return {root,update};
}
