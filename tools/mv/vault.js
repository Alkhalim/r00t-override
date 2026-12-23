// Meridian archive, shaft 01. The captive cells are one instanced draw.
// The serials, alert LEDs, irises and release wave all use the same cell ID.
import * as T from 'three';

const {PI,sin,cos,min,max}=Math;
const tau=2*PI;
const sat=x=>min(1,max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x));
const rand=i=>{const a=sin(i*372.2+753)*27749;return a-Math.floor(a)};
const cols=44,rows=56,radius=15.72,increment=1.66;
const steel=0x20344b,graphite=0x0b1628,silver=0x427287,jet=0x040a18;
const blue=0x1291e6,ice=0x38efff,amber=0xff8421,white=0xe0f6ff;

function serials(){
  const c=document.createElement('canvas');
  c.width=2048;c.height=2048;
  const g=c.getContext('2d');
  g.fillStyle='black';g.fillRect(0,0,2048,2048);
  g.fillStyle='white';g.font='bold 14px monospace';g.textAlign='center';
  for(let i=0;i<cols*rows;i++){
    const x=(i%32)*64,y=Math.floor(i/32)*25;
    g.fillText('M'+String(i+1).padStart(4,'0'),x+32,y+22);
    for(let j=2;j<62;){const n=j+i*73;g.fillRect(x+j,y+1,1+Math.floor(rand(n)*3),8);j+=2+Math.floor(rand(n+34)*4)}
  }
  const texture=new T.CanvasTexture(c);texture.anisotropy=4;
  return texture;
}

function stack(uniforms) {
  const m=new T.ShaderMaterial({
    uniforms:{...uniforms,serial:{value:serials()}},
    vertexShader:`
      varying vec2 uvCell;
      varying vec4 info;
      void main(){
        vec3 p=instanceMatrix[3].xyz;
        uvCell=uv;
        float id=float(gl_InstanceID);
        float seed=fract(sin(72.31*id+.79)*9749.);
        float angle=atan(p.x,2.-p.z);
        info=vec4(id,seed,length(vec2(p.y-2.,angle*12.)),length((modelViewMatrix*vec4(p,1.)).xyz));
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 uvCell;
      varying vec4 info;
      uniform float clock,unlock,scan,pulse;
      uniform sampler2D serial;
      float roundBox(vec2 p,vec2 size,float r){
        vec2 q=abs(p)-size+r;
        return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
      }
      float mask(float d){
        float a=max(.001,fwidth(d)*.62);
        return 1.-smoothstep(-a,a,d);
      }
      float tube(float d){return mask(d)+.23*exp(-abs(d)*31.);}
      void main(){
        float seed=info.y;
        float a=unlock-(.004+info.z*.013+seed*.077);
        float waking=smoothstep(.0,.075,a);
        float flash=exp(-abs(a-.06)*22.)*waking;
        float sleep=.55+.44*seed;
        vec3 cool=vec3(.014,.22,.46),hot=vec3(2.6,.89,.075);
        vec3 live=mix(vec3(.02,1.34,1.72),hot,step(.79,seed));
        vec3 hue=mix(cool*sleep,live*(.83+.28*pulse)+flash*1.7,waking);
        vec2 p=(uvCell-.5)*vec2(2.2,1.66);
        float box=roundBox(p,vec2(1.055,.798),.085);
        float frame=roundBox(p,vec2(.989,.739),.073);
        vec3 col=vec3(.002,.003,.011)+mask(box)*vec3(.016,.039,.058);
        col+=vec3(.048,.116,.173)*mask(abs(box)-.015)*max(0.,p.y+.36);
        col=mix(col,vec3(.002,.006,.014),mask(frame));
        col+=hue*tube(roundBox(p-vec2(0.,.688),vec2(.625,.011),.008))*.69;
        // A complete miniature MIMI face behind each smoked door.
        vec2 q=p-vec2(0.,.052);
        vec2 k=vec2(abs(q.x),q.y);
        float outer=roundBox(q,vec2(.77,.428),.185);
        float ear=max(max(-q.y+.195,abs(k.x-.51)+q.y*.46-.308),q.y-.573);
        float bezel=min(ear,outer);
        float crt=roundBox(q,vec2(.674,.348),.158);
        vec3 reflection=vec3(.023,.055,.09)+vec3(.19,.27,.39)*waking;
        col=mix(col,reflection*(.54+q.y*.72),mask(bezel));
        col+=hue*mask(abs(bezel)-.008)*.49;
        col=mix(col,vec3(.002,.006,.023),mask(crt));
        col+=hue*.12*mask(crt)*max(0.,.39-q.y);
        float blink=1.-smoothstep(.0,.035,abs(fract(clock*.37+seed)-.5));
        vec2 e=k-vec2(.289,.048);
        float closed=abs(e.y+e.x*e.x*3.+.007);
        float open=length(vec2(e.x,max(0.,abs(e.y)-.07)));
        float eye=mix(max(closed-.024,abs(e.x)-.103),open-.053,waking*(1.-blink));
        float mouth=max(abs(length(k-vec2(.052,-.068))-.055)-.014,k.y+.066);
        col+=hue*(tube(eye)+tube(mouth));
        col+=vec3(.82,.121,.046)*waking*mask(roundBox(k-vec2(.435,-.107),vec2(.063,.021),.016));
        vec2 st=(p+vec2(.352,.696))/vec2(.704,.245);
        vec2 cell=vec2(mod(info.x,32.)*64.,floor(info.x/32.)*25.);
        vec2 coord=(cell+vec2(st.x*62.+1.,24.-st.y*23.))/2048.;
        col+=vec3(.5,.71,.87)*(.27+.5*waking)*texture2D(serial,coord).r*
          mask(roundBox(st-.5,vec2(.496),.001));
        float latch=roundBox(k-vec2(.855,-.562),vec2(.056,.026),.019);
        col+=mix(vec3(.54,.048,.009),hue,waking)*tube(latch);
        float pass=fract(.34*clock+.004*info.z)*2.-1.;
        col+=vec3(.3,.08,.008)*scan*exp(-abs(pass-p.y)*17.);
        col+=hue*mask(frame)*(.052+.19*flash)*exp(-abs(p.x+p.y*.47+.46)*5.);
        col=mix(col,vec3(.002,.006,.018),1.-exp(-.00051*info.w*info.w));
        gl_FragColor=vec4(col,1.);
      }`
  });
  const cabinets=new T.InstancedMesh(new T.PlaneGeometry(2.229,increment),m,cols*rows);
  const x=new T.Object3D();
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=tau*i/cols;
    x.position.set(radius*sin(a),2+(j-rows/2)*increment,2-radius*cos(a));
    x.rotation.y=-a;x.updateMatrix();
    cabinets.setMatrixAt(j*cols+i,x.matrix);
  }
  return cabinets;
}

// Batch structural details into metal and light separately.
function ribs(parent,build){
  const tmp=new T.Object3D(),batches=[[],[]];
  const beam=(x,y,z,w,h,d,c,ry=0,rz=0,on=false)=>{
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,ry,rz,'YXZ');
    tmp.updateMatrix();batches[Number(on)].push([tmp.matrix.clone(),new T.Color(c)]);
  };
  build(beam);
  for(let i=0;i<2;i++){
    if(!batches[i].length)continue;
    const mat=i?new T.MeshBasicMaterial({color:new T.Color().setScalar(1.72)}):
      new T.MeshStandardMaterial({roughness:.36,metalness:.76});
    const a=new T.InstancedMesh(new T.BoxGeometry(),mat,batches[i].length);
    batches[i].forEach(([m,c],k)=>{a.setMatrixAt(k,m);a.setColorAt(k,c)});
    parent.add(a);
  }
}

export function makeVault(){
  const root=new T.Group();
  const uniforms={clock:{value:0},unlock:{value:0},scan:{value:0},pulse:{value:0},sweep:{value:1.75}};
  root.add(stack(uniforms));
  const metal=new T.MeshStandardMaterial({color:steel,roughness:.36,metalness:.78});
  const dark=new T.MeshStandardMaterial({color:graphite,roughness:.41,metalness:.68});
  const pearl=new T.MeshStandardMaterial({color:silver,roughness:.31,metalness:.77});
  const cyan=new T.MeshBasicMaterial({color:new T.Color(.035,1.66,2.4)});
  const gold=new T.MeshBasicMaterial({color:new T.Color(2.94,.76,.019)});
  const warm=new T.MeshBasicMaterial({color:new T.Color(.31,.072,.013)});
  function node(parent,x,y,z){
    const obj=new T.Group();obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function mesh(parent,g,m,x=0,y=0,z=0){
    const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function circle(parent,r,w,z,mat,steps=96){
    return mesh(parent,new T.TorusGeometry(r,w,8,steps),mat,0,0,z);
  }
  function cylinder(parent,r,y,h,mat){
    return mesh(parent,new T.CylinderGeometry(r,r,h,80),mat,0,y,0);
  }
  // Structural columns climb above and below the platform out of sight.
  mesh(root,new T.CylinderGeometry(16.1,16.1,101,88,1,true),
    new T.MeshBasicMaterial({color:0x010512,side:T.BackSide}),0,2,2);
  const shaft=node(root,0,2,2);
  ribs(shaft,box=>{
    for(let i=0;i<cols;i++){
      const a=tau*(i+.5)/cols;
      const local=(r,y,w,h,d,col,hot=false,offset=0)=>{
        box(r*sin(a)+offset*cos(a),y,-r*cos(a)+offset*sin(a),w,h,d,col,-a,0,hot);
      };
      local(15.71,0,.136,94,.38,steel);
      if(i%4===0){
        local(15.1,0,.46,94,1.08,graphite);
        local(14.55,0,.35,94,.235,steel);
        local(14.408,0,.061,94,.071,blue,true);
        for(let j=-6;j<=6;j++){
          local(14.55,j*increment*4-.54,.81,.94,.85,graphite);
          local(14.11,j*increment*4-.54,.22,.11,.08,ice,true);
        }
      }
      for(let j=-3;j<=3;j++){
        const h=(j*8+3.5)*increment;
        local(15.45,h,2.31,.26,.81,steel);
        local(15.0,h-.05,2.11,.03,.096,i%5===1?amber:blue,true);
        local(15.02,h+.164,2.31,.09,.18,graphite);
      }
    }
  });
  // Pedestal and service bridge, suspended in the middle of the shaft.
  cylinder(root,2.6,-.265,.48,dark);
  cylinder(root,2.15,-.026,.041,metal);
  cylinder(root,2.38,-.556,.16,metal);
  cylinder(root,2.28,-.675,.057,cyan);
  cylinder(root,1.92,-.882,.39,dark);
  cylinder(root,1.71,-1.23,.33,metal);
  cylinder(root,1.32,-23.6,45,dark);
  const pad=node(root,0,-.013,0);pad.rotation.x=-PI/2;
  for(const [r,w,mat] of [[2.568,.032,pearl],[2.48,.016,cyan],[2.41,.054,metal],[2.179,.023,warm],[2.122,.013,pearl],[1.76,.006,cyan],[1.67,.008,dark],[.94,.004,pearl]]){
    circle(pad,r,w,.002,mat);
  }
  ribs(root,box=>{
    for(let i=0;i<120;i++){
      const a=tau*i/120;
      box(2.31*sin(a),-.014,2.31*cos(a),.024,.016,i%5===0?.146:.056,i%5===0?white:silver,a,0,i%5===0);
      if(i%5===0){
        box(2.548*sin(a),-.28,2.548*cos(a),.482,.253,.186,steel,a);
        box(2.641*sin(a),-.277,2.641*cos(a),.297,.071,.024,blue,a,0,true);
        box(1.34*sin(a),-23.9,1.34*cos(a),.092,45,.164,i%20===0?blue:silver,a,0,i%20===0);
      }
    }
    for(const s of [-1,1]){
      box(0,-.31,9.24*s,1.76,.52,13.8,graphite);
      for(let i=0;i<40;i++)box(0,-.067,s*(2.63+i*.341),1.81,.061,.302,steel);
      for(const d of [-1,1]){
        box(.99*d,-.21,9.24*s,.19,.39,13.81,steel);
        box(.979*d,-.011,9.24*s,.041,.018,13.81,blue,0,0,true);
        for(let i=0;i<16;i++)box(.918*d,-.008,s*(2.67+.817*i),.027,.023,.215,white,0,0,true);
      }
    }
  });
  // The collar is made of three coaxial geared races. Each interlocking
  // section can move radially and then swing away on its own pivot.
  const collar=node(root,0,1.94,-2.62);
  const flywheel=node(collar,0,0,0);
  const gates=node(collar,0,0,.16);
  const sections=[];
  circle(collar,3.456,.197,-.32,dark,48);
  circle(collar,3.323,.048,-.13,cyan);
  circle(collar,3.277,.102,-.26,pearl);
  circle(collar,3.623,.041,-.34,metal);
  circle(collar,3.742,.028,-.37,warm);
  circle(collar,3.865,.052,-.37,dark);
  circle(collar,4.14,.022,-.47,metal);
  circle(flywheel,3.99,.013,-.27,cyan);
  ribs(flywheel,box=>{
    for(let i=0;i<180;i++){
      const a=tau*i/180;
      box(3.887*cos(a),3.887*sin(a),-.216,i%5===0?.354:.194,.061,.22,i%5===0?amber:steel,0,a,i%5===0);
      box(3.14*cos(a),3.14*sin(a),-.174,.472,.06,.221,i%10<7?graphite:blue,0,a,i%10>=7);
    }
  });
  // Polar sector extrusions have asymmetric stepped edges and milled teeth.
  const shape=(section,points,d,z,mat)=>{
    const outline=new T.Shape(points.map(([r,a])=>new T.Vector2(r*cos(a),r*sin(a))));
    const g=new T.ExtrudeGeometry(outline,{depth:d,bevelSegments:1,bevelSize:.014,bevelThickness:.012});
    return mesh(section,g,mat,0,0,z);
  };
  const panel=new T.Group();
  shape(panel,[[2.31,-.183],[2.5,-.211],[3.3,-.202],[3.47,-.15],[3.44,.144],[3.21,.209],[2.44,.207],[2.17,.096]],.366,-.224,metal);
  shape(panel,[[2.29,-.179],[2.58,-.177],[2.65,.183],[2.43,.178],[2.182,.087]],.162,.147,dark);
  shape(panel,[[2.278,-.138],[2.308,-.144],[2.25,.102],[2.212,.082]],.018,.331,cyan);
  shape(panel,[[2.714,-.176],[3.16,-.161],[3.416,-.086],[3.417,.141],[3.11,.188],[2.78,.169]],.062,.162,pearl);
  shape(panel,[[2.722,-.139],[3.168,-.125],[3.221,-.084],[3.218,.133],[2.79,.138]],.034,.23,dark);
  shape(panel,[[2.801,-.115],[3.03,-.104],[3.03,.102],[2.846,.111]],.041,.277,metal);
  mesh(panel,new T.BoxGeometry(.061,.464,.036),warm,3.134,0,.302);
  const tooth=new T.BoxGeometry(.162,.041,.021);
  for(let i=0;i<5;i++){
    const slat=mesh(panel,tooth,i===2?gold:pearl,2.917,i*.097-.192,.33);
    slat.rotation.z=.188;
  }
  const lug=new T.CylinderGeometry(.062,.062,.025,6);lug.rotateX(PI/2);
  for(const s of [-1,1])mesh(panel,lug,pearl,2.447,s*.214,.317);
  // Flatten the fixed faces of each repeating iris blade.
  const byMaterial=new Map();
  for(const obj of panel.children){
    obj.updateMatrix();
    const g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
    g.applyMatrix4(obj.matrix);
    if(!byMaterial.has(obj.material))byMaterial.set(obj.material,[]);
    byMaterial.get(obj.material).push(g);
  }
  const blade=new T.Group();
  for(const [mat,geometries] of byMaterial) {
    const g=new T.BufferGeometry();
    for(const key of ['position','normal','uv']){
      const list=geometries.map(g=>g.attributes[key]);
      const array=new Float32Array(list.reduce((sum,a)=>sum+a.array.length,0));
      let n=0;for(const attr of list){array.set(attr.array,n);n+=attr.array.length}
      g.setAttribute(key,new T.BufferAttribute(array,list[0].itemSize));
    }
    mesh(blade,g,mat);
    for(const g of geometries)g.dispose();
  }
  for(let i=0;i<15;i++){
    const pivot=node(gates,0,0,0);
    pivot.rotation.z=i*tau/15;
    const m=blade.clone();
    pivot.add(m);sections.push(m);
  }
  const clamps=[];
  for(const s of [-1,1]){
    const clamp=node(root,s*2.424,0,-.17);
    const arm=node(clamp,0,3.8,0);
    clamps.push({s,clamp,arm});
    ribs(clamp,box=>{
      box(0,.29,0,.49,.59,.63,graphite);
      box(0,.14,0,.56,.14,.76,steel);
      box(0,.45,0,.521,.063,.71,amber,0,0,true);
      box(.09*s,2.25,0,.134,3.72,.24,silver);
      box(-.054*s,2.144,0,.164,3.44,.305,steel);
      box(-.055*s,2.162,.166,.074,3.146,.035,blue,0,0,true);
      box(.23*s,1.08,-.053,.14,1.62,.16,jet);
      box(.23*s,2.47,-.053,.078,2.72,.088,silver);
      for(const h of [.94,1.49,2.43,3.71]){
        box(0,h,0,.39,.244,.44,graphite);
        box(0,h,.224,.341,.129,.072,steel);
        box(0,h,.265,.174,.061,.035,amber,0,0,true);
      }
    });
    ribs(arm,box=>{
      box(-s*.214,.084,0,.835,.293,.471,steel,0,-s*.2);
      box(-s*.671,.164,0,.48,.225,.417,graphite);
      box(-s*.736,.032,0,.33,.041,.356,ice,0,0,true);
      box(-s*.786,.063,.236,.234,.084,.014,silver);
      for(let j=0;j<4;j++)box(-s*(.035+j*.093),.083+j*.014,.249,.047,.118,.043,jet,0,s*.175);
    });
    const drive=mesh(arm,new T.CylinderGeometry(.151,.151,.616,12),dark);
    drive.rotation.x=PI/2;
    circle(arm,.084,.021,.315,warm,16);
  }
  const scanRing=node(root,0,0,0);scanRing.rotation.x=PI/2;
  const scanLight=new T.MeshBasicMaterial({color:new T.Color(2.84,.22,.025),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  circle(scanRing,2.132,.008,0,scanLight);
  const cage=mesh(root,new T.CylinderGeometry(2.127,2.127,4.24,96,1,true),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 q;
      void main(){
        q=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 q;
      uniform float clock,unlock,scan,sweep;
      void main(){
        float side=abs(sin(q.x*6.28318));
        float v=abs(fract(q.x*24.+clock*.56)-.5);
        float bar=1.-smoothstep(.007,.027,v);
        float y=q.y*4.24;
        float drop=1.-smoothstep(.04,.31,unlock);
        float shaft=bar*pow(side,4.)*drop*(.19+.44*scan);
        float trace=exp(-abs(sweep-y)*17.)*scan;
        float stripes=sin(y*186.+clock*14.)*.5+.5;
        vec3 col=mix(vec3(.023,.376,.774),vec3(1.,.165,.019),scan)*shaft;
        col+=vec3(.62,.14,.005)*trace*(.45+.56*stripes);
        col+=vec3(.07,.61,.89)*pow(side,13.)*drop*(.103+.078*stripes);
        gl_FragColor=vec4(col,1.-smoothstep(.027,.088,abs(q.y-.49)-.445));
      }`
  }),0,2.12,0);
  mesh(collar,new T.PlaneGeometry(13,13),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 q;
      void main(){
        q=(uv-.5)*13.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 q;
      uniform float clock,unlock,scan,pulse;
      void main(){
        float r=length(q);
        float a=atan(q.y,q.x);
        float shutter=smoothstep(.04,.45,unlock);
        float arc=pow(.5+.5*sin(a*15.+clock*.34),6.);
        float glow=exp(-abs(r-1.94-shutter*1.6)*1.24);
        float flash=exp(-abs(unlock-.28)*12.);
        float rim=exp(-abs(r-2.15-shutter*2.2)*5.7);
        vec3 hue=mix(vec3(.022,.324,.91),vec3(.09,.92,1.27),shutter);
        vec3 col=hue*(glow*(.18+.08*arc+.22*flash)+rim*.5)*(.9+.12*pulse);
        col+=vec3(.82,.266,.036)*flash*(.5+arc*.5)*exp(-abs(r-2.)*1.5);
        gl_FragColor=vec4(col,1.-smoothstep(5.5,6.45,r));
      }`
  }),0,0,-.59);
  // Fine suspended motes make the chasm legible at moving camera angles.
  const dustGeometry=new T.BufferGeometry();
  const verts=[],colors=[];
  for(let i=0;i<1250;i++){
    const a=rand(i)*tau,r=2.84+rand(i+7)*11;
    verts.push(r*sin(a),rand(i+188)*27-10,r*cos(a));
    const col=new T.Color(rand(i+21)>.88?amber:ice);
    colors.push(col.r,col.g,col.b);
  }
  dustGeometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  dustGeometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const dust=new T.Points(dustGeometry,new T.PointsMaterial({vertexColors:true,size:.039,
    opacity:.53,depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
  root.add(dust);
  function update({t=0,hit=0,mode='sleep',u=0}){
    const release=mode==='release',scan=mode==='scan',progress=release?sat((u-.17)/.78):0;
    const ring=ease((progress-.025)/.42);
    const lift=ease((progress-.044)/.359);
    const after=ease((progress-.37)/.54);
    const alert=scan?1:release?1-ease(progress/.171):0;
    uniforms.clock.value=t;uniforms.pulse.value=hit;
    uniforms.unlock.value=progress;uniforms.scan.value=alert;
    const sweep=2.014+1.903*sin(t*3.149);
    uniforms.sweep.value=sweep;
    scanRing.visible=alert>.001;scanRing.position.y=sweep;
    scanLight.opacity=alert*.78;
    cage.visible=progress<.36;
    flywheel.rotation.z=t*.094+ring*.96+after*.325;
    gates.rotation.z=-t*.032-ring*.336;
    for(let i=0;i<sections.length;i++){
      const step=ease((progress-.087-(i%3)*.035)/.307);
      const m=sections[i];
      m.rotation.z=.074*step+.182*after;
      m.position.x=.015*hit+.761*step+1.28*after;
      m.position.z=(i%2===0?.37:-.56)*step-.54*after;
    }
    for(const {s,clamp,arm} of clamps){
      clamp.position.x=s*(2.424+lift*1.56);
      clamp.position.y=-lift*4.39;
      clamp.rotation.z=-s*.18*lift;
      arm.rotation.z=-s*1.48*ease(progress/.19);
    }
    const power=.91+hit*.17+ring*.37;
    cyan.color.setRGB(.026*power,1.32*power,2.51*power);
    warm.color.setRGB(.42+alert*2.17+ring*1.7,.126+ring*.86+.09*alert,.018);
    dust.rotation.y=t*.025+ring*.216;
    dust.position.y=.56*sin(t*.372)+after*3.9;
    dust.material.opacity=.29+ring*.54;
  }
  update({});
  return {root,update};
}
