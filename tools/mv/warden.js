// Black Pylon / aerial enforcement unit. Faces +Z. All mechanical movement
// and debris are driven by the timeline, including the moment of separation.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const {PI,sin,cos,min,max}=Math;
const tau=PI*2, clamp=x=>max(0,min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
const rand=i=>{const x=sin(i*481.34+77)*95141;return x-Math.floor(x)};
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const iron=0x323049,black=0x101024,purple=0x514565,edge=0x918799,brass=0xff9750;
const ruby=0xff1129,amber=0xff6712,cyan=0x27ecff;
function optic() {
  const iris=new T.ShaderMaterial({
    uniforms:{time:{value:0},beat:{value:0},strike:{value:0},open:{value:0}},
    vertexShader:`
      varying vec2 q;
      varying vec3 normalView;
      void main(){
        q=position.xy/.386;
        normalView=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 q;
      varying vec3 normalView;
      uniform float time,beat,strike,open;
      float ring(float dist,float width){
        return 1.-smoothstep(width,width+max(.005,fwidth(dist)),abs(dist));
      }
      void main(){
        float r=length(q);
        float a=atan(q.y,q.x);
        float cornea=.29+.06*sin(beat*.6)+.06*strike;
        float ray=sin(95.*a+r*4.+time*2.)*sin(62.*a+r*5.-time*2.);
        float iris=(1.-smoothstep(.73,.90,r))*smoothstep(cornea,cornea+.07,r);
        vec3 red=vec3(3.2,.018,.032);
        vec3 col=vec3(.029,.006,.029)+red*(iris*(.29+ray*.15)+ring(r-.92,.014));
        float shutter=fract((a+time*.15)*1.91-r*.625);
        col*=1.-iris*step(.91,shutter)*.78;
        col+=red*(ring(r-cornea,.018)*1.8+ring(r-.76,.007)*.62);
        col+=vec3(2.6,.41,.13)*ring(r-.84,.04)*step(.46,fract(a*10.19-time*.83));
        col+=vec3(4.,.23,.04)*ring(r-cornea*.58,.011)*.34;
        col+=red*.018/(.0007+r*r);
        col+=vec3(9.,3.,1.)*(1.-smoothstep(.028,.115+.06*strike,r));
        col+=vec3(.54,.65,1.)*pow(max(dot(normalize(normalView),normalize(vec3(-.25,.4,1.))),0.),44.)*.57;
        col=mix(col,vec3(1.,4.5,6.)*(1.-r*.58),open);
        gl_FragColor=vec4(col,1.);
      }`
  });
  return iris;
}

export function makeWarden(){
  const root=new T.Group(),body=new T.Group();
  root.add(body);
  const shell=new T.MeshStandardMaterial({vertexColors:true,metalness:.71,roughness:.32,flatShading:false});
  const energy=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color().setScalar(3.)});
  const fragments=[],wings=[],lasers=[],jaws=[],rotors=[];
  // Flatten each mechanical subassembly to one metal pass and one glow pass.
  function part(x,y,z,parts,fly=1){
    const node=new T.Group(),plates=[[],[]];
    node.position.set(x,y,z);body.add(node);
    const add=(geo,col,luminous=false)=>{
      if(geo.index)geo=geo.toNonIndexed();
      geo.deleteAttribute('uv');
      const num=geo.attributes.position.count;
      const rgb=new Float32Array(num*3),color=new T.Color(col);
      for(let j=0;j<num;j++)color.toArray(rgb,j*3);
      geo.setAttribute('color',new T.BufferAttribute(rgb,3));
      plates[Number(luminous)].push(geo);
    };
    const plate=(points,z,d,col,bevel=.024,lit=false)=>{
      const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
      const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,bevelEnabled:!!bevel});
      geo.translate(0,0,z-d*.5);add(geo,col,lit);
    };
    const box=(x,y,z,w,h,d,c,rot=0,lit=false)=>{
      const g=new T.BoxGeometry(w,h,d);g.rotateZ(rot);g.translate(x,y,z);add(g,c,lit);
    };
    const disc=(r,z,d,c,sides=12,lit=false)=>{
      const g=new T.CylinderGeometry(r,r,d,sides);g.rotateX(PI/2);g.translate(0,0,z);add(g,c,lit);
    };
    const rim=(r,z,d,c,lit=false,steps=64)=>{
      const g=new T.TorusGeometry(r,d,6,steps);g.translate(0,0,z);add(g,c,lit);
    };
    parts({plate,box,disc,rim,add});
    for(let i=0;i<2;i++)if(plates[i].length){
      const geometry=mergeGeometries(plates[i]);
      node.add(new T.Mesh(geometry,i===0?shell:energy));
      for(const g of plates[i])g.dispose();
    }
    const k=fragments.length,angle=Math.atan2(y,x)+rand(k+270)*1.22-.61;
    const direction=v(cos(angle)*(2+rand(k+53)*2.8),sin(angle)*(1+rand(81+k)*2.8),rand(k+88)*4.3-3.1);
    const spin=v(rand(k+31)-.5,rand(k+53)-.5,rand(k+62)-.5).multiplyScalar(13.);
    fragments.push({node,home:node.position.clone(),direction,spin,fly,delay:rand(k+45)*.11});
    return node;
  }
  // Armored sensor stack. Scalloped flywheel rather than one smooth ring.
  const core=part(0,0,-.04,({disc,box,rim})=>{
    disc(.775,-.11,.63,black,12);disc(.665,-.48,.21,purple,12);
    rim(.692,.03,.063,iron,false,12);rim(.624,.205,.034,amber,true,12);
    disc(.619,.211,.067,iron);disc(.589,.258,.049,black,48);
    rim(.448,.316,.044,edge);rim(.406,.34,.018,ruby,true);
    disc(.407,.324,.039,black,64);
    for(let i=0;i<24;i++){
      const a=i/24*tau;
      box(.727*cos(a),.727*sin(a),-.19,.124,.091,.57,purple,a);
      box(.751*cos(a),.751*sin(a),-.028,.081,.038,.099,amber,a,true);
    }
  },.25);
  const iris=optic(),eye=new T.Mesh(new T.SphereGeometry(.386,48,20),iris);
  eye.scale.z=.53;eye.position.z=.347;core.add(eye);
  for(let j=0;j<2;j++) {
    const r=.496+j*.093;
    rotors.push(part(0,0,.276-j*.016,({box,rim})=>{
      rim(r,0,.044,j===0?iron:black,false,48);
      for(let i=0;i<48;i++){
        const a=i*tau/48;
        box(r*cos(a),r*sin(a),.043,i%4===0?.077:.042,i%4===0?.037:.012,.015,i%4===0?edge:purple,a);
        if((i+j*2)%12<3)box(r*cos(a),r*sin(a),.056,.014,.042,.016,j===0?ruby:amber,a,true);
      }
    },.61));
  }
  // Blade-like crown and single gold chevron.
  part(0,.66,.085,({plate,box})=>{
    plate([[-.52,.012],[-.42,.253],[0,.58],[.42,.253],[.52,.012],[0,.19]],0,.4,iron);
    plate([[-.28,.174],[0,.516],[.28,.174],[0,.293]],.235,.06,purple,.014);
    for(const s of [-1,1]){
      box(.232*s,.072,.237,.39,.042,.063,brass,-s*.35);
      box(.14*s,.186,.29,.26,.022,.03,amber,-s*.36,true);
    }
  });
  for(const s of [-1,1]) {
    // Brow armor and antenna spurs
    part(s*.69,.47,0,({plate,box})=>{
      const skin=(pts,...arg)=>plate(pts.map(([x,y])=>[x*s,y]),...arg);
      skin([[-.41,.2],[-.14,.42],[.016,.86],[.148,.34],[.39,.12],[.39,-.27],[.086,-.36],[-.12,.068]],0,.56,iron);
      skin([[-.224,.23],[-.069,.36],[.01,.67],[.082,.27],[.343,.073],[.289,-.136]],.294,.037,purple,.011);
      skin([[.096,-.18],[.075,.07],[.23,-.05],[.226,-.23]],.328,.022,ruby,.003,true);
      box(.053*s,.168,.34,.24,.03,.03,edge,-s*.71);
      box(.344*s,-.033,.143,.087,.37,.548,black);
    });
    const jaw=part(s*.59,-.355,.058,({plate,box})=>{
      const skin=(pts,...arg)=>plate(pts.map(([x,y])=>[x*s,y]),...arg);
      skin([[-.35,-.52],[-.11,-.26],[.095,.27],[.48,.36],[.39,-.197],[-.155,-.89]],-.04,.57,black);
      skin([[-.27,-.55],[-.09,-.29],[.092,.133],[.371,.197],[.216,-.233],[-.165,-.78]],.24,.133,iron,.019);
      skin([[.198,.248],[.483,.302],[.314,-.298],[.035,-.64],[.233,-.098]],.077,.091,purple,.014);
      for(let j=0;j<5;j++)box(s*(.161-.051*j),-.038-.087*j,.319,.136-.011*j,.027,.02,j===4?amber:ruby,s*.42,true);
      box(s*.277,-.005,.331,.032,.331,.029,edge,-s*.31);
    });
    jaws.push({jaw,s});
    // Three independently sprung telescoping vanes per side.
    for(let n=0;n<3;n++) {
      const wing=part(s*(.797+.078*n),.354-.31*n,-.16-.108*n,({plate,box})=>{
        const skin=(pts,...arg)=>plate(pts.map(([x,y])=>[x*s,y]),...arg);
        const L=1.605-n*.14;
        skin([[0,.03],[.18,.19],[.48,.17],[L,.459],[L-.13,.149],[L-.53,-.154],[.344,-.299],[.17,-.191]],0,.27,black,.023);
        skin([[.246,.073],[.48,.119],[L-.05,.414],[L-.226,.114],[L-.615,-.048],[.483,-.156]],.144,.061,n===0?purple:iron,.016);
        skin([[.286,.072],[.954,.195],[.817,.007],[.39,-.085]],.201,.038,black,.009);
        skin([[.986,.218],[L-.106,.358],[L-.232,.192],[.844,.055]],.193,.035,edge,.008);
        skin([[.399,-.176],[L-.532,-.091],[L-.211,.097],[L-.501,-.145],[.445,-.236]],.166,.021,ruby,.004,true);
        for(let i=0;i<6;i++)box(s*(.422+i*.071),-.006+i*.012,.235,.036,.087,.035,i===0?amber:ruby,-s*.44,true);
        box(s*.146,0,.142,.135,.309,.116,metalTint(n),s*.25);
        box(s*.145,0,.213,.055,.189,.041,brass,s*.25);
      });
      wings.push({wing,n,s});
    }
  }
  function metalTint(n){return n===0?purple:iron}
  // Servo-mounted search beams. The optic moves with the claws. The beams
  // drift independently and feather out before crossing the camera position.
  const beamShader=new T.ShaderMaterial({
    uniforms:{power:{value:1}},transparent:true,side:T.DoubleSide,
    depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 q;
      void main(){q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 q;
      uniform float power;
      void main(){
        float c=abs(q.x-.5)*2.;
        float energy=exp(-c*5.)*.46+exp(-c*62.)*3.4;
        gl_FragColor=vec4(vec3(1.,.017,.041)*energy,power*(1.-smoothstep(.66,1.,q.y)));
      }`
  });
  for(const s of [-1,1]) {
    const emitter=part(s*1.04,-.461,.022,({disc,rim,box})=>{
      disc(.18,.005,.456,black,8);disc(.155,.223,.09,edge,8);
      disc(.134,.285,.054,black,24);disc(.061,.337,.098,ruby,18,true);
      rim(.106,.327,.012,amber,true,24);
      box(0,.177,0,.184,.146,.31,purple);
    });
    const light=new T.Mesh(new T.PlaneGeometry(1,1),beamShader);
    light.geometry.translate(0,.5,0);
    emitter.add(light);light.position.z=.37;
    lasers.push({emitter,light,s});
  }
  // A single instanced spark shower, split between incandescent fragments
  // and bits of cyan program data.
  const count=178;
  const debris=new T.InstancedMesh(new T.BoxGeometry(1,1,1),
    new T.MeshBasicMaterial({color:new T.Color().setScalar(4.5)}),count);
  debris.frustumCulled=false;body.add(debris);
  const sparks=[],scratch=new T.Object3D();
  for(let i=0;i<count;i++) {
    const a=rand(7+i)*tau;
    const dir=v(cos(a),sin(a),rand(i+541)*1.6-.81).normalize();
    sparks.push({dir,range:2+rand(i+83)*6,delay:rand(1171+i)*.3,
      width:.01+.031*rand(i+121),length:.08+rand(i+189)**2*.69});
    debris.setColorAt(i,new T.Color(i%5===0?cyan:i%3===0?0xffefaa:amber));
  }
  const blast=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShaderMaterial({
    uniforms:{p:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 q;
      void main(){
        q=uv*2.-1.;
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));
      }`,
    fragmentShader:`
      varying vec2 q;
      uniform float p;
      void main(){
        float r=length(q);
        float a=atan(q.y,q.x);
        float rings=sin(49.*a)*sin(163.*a);
        float v=abs(r-(.03+.81*p));
        float halo=exp(-v*59.)*.7+exp(-v*213.)*4.;
        float rays=pow(max(0.,1.-r),6.)*(1.+rings*.8);
        vec3 col=vec3(.11,.81,1.)*halo+vec3(3.,1.,.25)*rays*3.;
        col+=vec3(.26,.9,1.)*exp(-abs(q.y)*161.)*max(0.,1.-abs(q.x))*4.;
        gl_FragColor=vec4(col,(1.-smoothstep(.02,1.,p))*smoothstep(0.,.077,p));
      }`
  }));
  blast.position.z=.63;body.add(blast);
  const up=v(0,1,0),fwd=v(0,0,1);
  function update({t=0,b=0,hit=0,mode='hunt',u=0}) {
    const breaking=mode==='break';
    const crack=breaking?smooth(u/.195):0;
    const blastTime=breaking?clamp((u-.189)/(1.-.189)):0;
    const sweep=sin(b*PI*.25);
    const shake=crack*(1.-smooth(blastTime/.21));
    body.rotation.set(.057*sin(b*1.63)+.079,.088*sin(b*.71),.079*sweep+.026*shake*sin(104*t));
    body.position.set(.03*shake*sin(t*147),.066*sin(b*PI*.5)+.047*hit+.019*shake*cos(t*83),.06*hit);
    for (const {node,home} of fragments) {
      node.position.copy(home);node.rotation.set(0,0,0);node.scale.setScalar(1);
    }
    for(const {wing,n,s} of wings) {
      const stroke=sin(b*PI*.5-.53*n);
      wing.rotation.z=s*(.267-n*.431+stroke*.126+.119*hit+crack*.2);
      wing.rotation.x=.14*stroke-.1*n;
      wing.rotation.y=s*(.14*n-.17+.16*sweep);
    }
    for(const {jaw,s} of jaws) {
      jaw.rotation.z=s*(.071+.058*sin(b*1.64)+.079*hit+.217*crack);
      jaw.rotation.x=-.113+.09*sin(b*.9);
    }
    for(let i=0;i<rotors.length;i++)rotors[i].rotation.z=(i===1?-1:1)*(b*.72+.13*sin(b*PI*2)+crack*2.7);
    for(const {emitter,light,s} of lasers) {
      const aim=v(s*(.29+sin(t*3.)*.28)+.278*cos(b*1.02),-.79+.14*sin(t*3),1).normalize();
      light.quaternion.setFromUnitVectors(up,aim);
      light.scale.set(.36+.14*hit,6.65+.68*hit,1);
      emitter.position.y+=.045*sin(t*4);
    }
    beamShader.uniforms.power.value=(.8+.41*hit)*(1.-crack);
    for(const {node,direction,spin,delay,fly} of fragments) {
      if(!blastTime)continue;
      const life=clamp((blastTime-delay)/(1.-delay));
      const k=(life*1.64-.64*life*life)*fly;
      node.position.addScaledVector(direction,k);node.position.y-=4.6*life*life;
      node.rotation.x+=spin.x*k;node.rotation.y+=spin.y*k;node.rotation.z+=spin.z*k;
      node.scale.setScalar(1.-smooth((life-.49)/.51));
    }
    iris.uniforms.time.value=t;iris.uniforms.beat.value=b;
    iris.uniforms.strike.value=hit;iris.uniforms.open.value=crack;
    energy.color.setScalar((2.72+hit*1.75+crack*1.89)*(1.-smooth(blastTime/.69)));
    blast.visible=blastTime>0 && blastTime<.61;
    blast.material.uniforms.p.value=clamp(blastTime/.61);
    debris.visible=blastTime>0 && blastTime<1;
    if(debris.visible){
      for(let i=0;i<count;i++){
        const {dir,range,width,length,delay}=sparks[i];
        const life=clamp((blastTime-delay)/(1.-delay));
        const size=(1.-smooth((life-.38)/.62))*smooth(life/.036);
        scratch.position.copy(dir).multiplyScalar((2.-life)*life*range);
        scratch.position.y-=3.9*life*life;scratch.position.z+=.52;
        scratch.quaternion.setFromUnitVectors(fwd,dir);scratch.scale.set(width*size,width*size,length*size);
        scratch.updateMatrix();debris.setMatrixAt(i,scratch.matrix);
      }
      debris.instanceMatrix.needsUpdate=true;
    }
    body.visible=blastTime<1.;
  }
  update({});
  return {root,update};
}
