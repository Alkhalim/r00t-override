// Meridian's shopping strip. Keep all displays in a common atlas so the
// puddles and the storefronts can change channel on the same frame.
import * as T from 'three';

const palettes = {
  ad:['#ff357a','#17efff','#ffbe3e','#9163ff','#fff3d3'],
  hunt:['#ff102b','#ff613d','#f71b5c','#7333e0','#ffd2ac'],
  free:['#17ffca','#20baff','#ffd344','#de42ff','#eafffd']
};
const fract=x=>x-Math.floor(x), R=i=>fract(Math.sin(i*234.71+591)*43758.5463);
function paintAds(texture,mode) {
  const c=texture.image.getContext('2d');
  const hunt=mode==='hunt', free=mode==='free';
  const [pink,cyan,gold,violet,white]=palettes[mode], ink='#100927';
  const bg=(col,x=0,y=0,w=512,h=512,r=0)=>{
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill();
  };
  function type(word,x,y,size,color,w=470,font='Poster') {
    c.font=size+'px '+font;c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=color;c.fillText(word,x,y,w);
  }
  function heart(x,y,s,color) {
    c.save();c.translate(x,y);c.scale(s,s);
    c.beginPath();c.moveTo(0,80);c.bezierCurveTo(-176,-36,-44,-113,0,-46);
    c.bezierCurveTo(44,-113,176,-36,0,80);c.fillStyle=color;c.fill();c.restore();
  }
  function rayburst(x,y,n,col) {
    c.save();c.translate(x,y);c.fillStyle=col;
    for(let i=0;i<n;i++) {
      c.rotate(Math.PI*2/n);c.beginPath();c.moveTo(0,0);
      c.lineTo(780,0);c.lineTo(780,1600/n);c.fill();
    }
    c.restore();
  }
  function iris(x,y,s,col) {
    c.save();c.translate(x,y);c.scale(s,s);
    c.beginPath();c.moveTo(-224,0);c.quadraticCurveTo(0,-242,224,0);
    c.quadraticCurveTo(0,242,-224,0);c.fillStyle=col;c.fill();
    for(const [color,radius] of [[ink,113],[pink,86],[ink,66]]) {
      c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fillStyle=color;c.fill();
    }
    bg(white,16,-53,31,31,15);bg(white,-190,-2,380,4);c.restore();
  }
  for(let i=0;i<16;i++){
    c.save();c.translate((i%4)*512,Math.floor(i/4)*512);c.beginPath();c.rect(0,0,512,512);c.clip();
    const accent=[pink,cyan,gold,violet][i%4];
    bg(ink);
    if(i===0) {
      bg(pink);rayburst(256,210,22,'#1c002536');
      bg(ink,48,80,416,249,80);
      if(hunt)iris(256,212,.85,pink);
      else {
        for(const x of [140,372]) {
          bg(cyan,x-23,129,46,99,23);bg(white,x-9,148,15,24,7);
          for(let k=0;k<3;k++)bg(pink,x-21+k*18,253,9,20,5);
        }
        type('ω',256,254,98,white,137,'sans-serif');
      }
      type(hunt?'FOUND YOU':free?'OFFLINE':'MIMI.EXE',256,409,118,white);
      type('M   /   01      +      MERIDIAN    NETWORK',256,34,21,ink);
    }else if(i===1){
      bg(cyan);c.translate(256,256);c.rotate(-.16);
      for(let j=-1;j<2;j++)type(hunt?'LOCK':free?'FREE':'BUY!',0,j*151,150,j===0?white:ink,406);
    }else if(i===2){
      bg(violet);rayburst(256,240,26,'#00053755');
      c.save();c.translate(256,239);c.rotate(.19);
      const tint=c.createLinearGradient(-114,0,114,0);
      for(const [p,col] of [[0,ink],[.14,pink],[.4,white],[.5,gold],[.95,pink],[1,ink]])tint.addColorStop(p,col);
      bg(ink,-114,-202,228,398,35);bg(tint,-105,-192,210,377,33);bg(white,-94,-204,188,12,4);
      bg(ink,-106,-123,212,222);heart(0,-41,.8,pink);type('POP!',0,53,52,white);c.restore();
      type(hunt?'RED ALERT':free?'SUGAR FREE':'PINK FIZZ',256,466,67,white);
    }else if(i===3||i===4){
      bg(accent,12,12,488,488,32);bg(ink,19,19,474,474,27);
      if(hunt||i===3) iris(256,211,.95,accent);else heart(256,206,1.92,pink);
      type(hunt?'TRACED':i===3?'JANUS':'SMILE CLUB',256,404,103,accent,411);
      for(const a of [-1,1])for(const b of [-1,1])bg(white,251+204*a,250+203*b,11,11,5);
    }else if(i===5||i===6){
      // Hand-lettered カ and ピ neon tubing
      bg(accent,7,7,498,498,74);bg(ink,18,18,476,476,67);
      c.strokeStyle=accent;c.lineWidth=44;c.lineJoin='round';c.lineCap='round';
      c.stroke(new Path2D(i===5?'M140 107 L140 340 Q140 385 206 385 H378 M141 254 L338 176':'M106 182 H390 L364 391 H299 M252 87 Q252 327 123 403'));
      if(i===5){c.beginPath();c.arc(375,106,38,0,Math.PI*2);c.lineWidth=22;c.stroke()}
    }else if(i===7){
      bg(ink);rayburst(256,263,18,hunt?'#551019':'#422074');
      type('M E R I D I A N',256,80,52,white);
      type(hunt?'ICE':free?'R00T':'99¢',256,253,262,gold);
      type(hunt?'SECURITY':'NIGHT SHIFT',256,437,68,white);
    }else if(i<11) {
      const j=i-8;bg([pink,ink,cyan][j]);
      type(hunt?['SECURITY','LOCKDOWN','TRACKING'][j]:free?['SIGNAL LOST','PIRATE RADIO','BYE BYE'][j]:['HAPPINESS','CLICK CLICK','24 / 7'][j],256,265,366,j===1?cyan:ink);
    }else if(i===11) {
      for(let a=-4;a<7;a++){
        c.save();c.translate(70*a,0);c.transform(1,0,.4,1,0,0);bg(gold,0,0,30,512);c.restore();
      }
    }else {
      bg('#090a1b');
      for(let a=0;a<16;a++)for(let d=0;d<24;d++){
        const k=i*83+a+d*512,lum=R(k);
        c.globalAlpha=lum>.7?.08+.68*R(k+1):.02;
        bg(lum>.91?gold:R(d*8+i)>.5?accent:cyan,a*32+4,d*21+4,i===14?12:26,i===15?6:14);
      }
    }
    c.globalAlpha=.16;for(let y=0;y<512;y+=5)bg(ink,0,y,512,2);
    c.restore();
  }
  texture.needsUpdate=true;
}

// Lay a second, optically reflected street into the rain film. Reflected
// geometry is selected by ray intersection so it tracks the travelling lens.
function makeAsphalt(atlas) {
  const uniforms={
    ads:{value:atlas},travel:{value:0},clock:{value:0},pulse:{value:0},
    tintA:{value:new T.Color()},tintB:{value:new T.Color()},tintC:{value:new T.Color()}
  };
  const material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform float travel,clock,pulse;
      uniform sampler2D ads;
      uniform vec3 tintA,tintB,tintC;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);u*=u*(3.0-2.0*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
      float line(float d,float w){
        return 1.-smoothstep(w,w+max(.004,fwidth(d)),abs(d));
      }
      void main(){
        vec2 p=world.xz-vec2(0,travel);
        float x=abs(p.x);
        vec3 ray=normalize(world-cameraPosition);
        float broad=noise(p*vec2(1.38,1.52));
        float damp=noise(p*vec2(.73,.48));
        // Filter distant asphalt and stretch the wet reflections along the direction of travel.
        float coverage=1.-smoothstep(.20,.95,length(fwidth(p*vec2(9.,2.55))));
        float gran=mix(.5,noise(p*vec2(9.,2.55)),coverage);
        float ripple=mix(.5,noise(p*vec2(5.,1.95)+vec2(0.,clock*.3)),coverage);
        float r=(broad-.5)*.022+(ripple-.5)*.045+(gran-.5)*.023;
        vec3 d=vec3(ray.x+r*.49,abs(ray.y)+r,ray.z);
        float q=(6.3-sign(d.x)*p.x)/max(.001,abs(d.x));
        float y=d.y*q;
        float z=p.y+d.z*q;
        float tile=mod(floor(z/8.)*3.+(d.x>0.?3.:0.),8.);
        vec2 uv=vec2(fract(z/8.),(y-2.)/5.);
        if(d.x>0.)uv.x=1.-uv.x;
        vec3 ref=texture2D(ads,(vec2(mod(tile,4.),3.-floor(tile/4.))+clamp(uv,.012,.988))*.25).rgb;
        vec3 neon=d.x>0.?tintA:tintB;
        float sky=1.-smoothstep(6.6,15.,y);
        float strip=exp(-abs(y-1.6)*3.);
        ref=ref*sky*smoothstep(1.5,2.,y)+neon*(strip+.12*sky+.07);
        float glancing=pow(1.-abs(ray.y),2.);
        vec3 c=vec3(.008,.011,.036)+ref*(.09+.62*glancing)*(.24+.87*damp)*(.5+gran);
        c+=mix(tintA,tintB,smoothstep(-2.,2.,p.x))*(.035+.08*ripple);
        float seam=max(line(abs(fract(p.y*.25)-.5),.0025),line(x-1.98,.016));
        c*=1.-seam*.77;
        c+=tintC*(line(x-2.22,.039)+line(x-2.34,.012))*.44;
        float stripes=step(.49,fract(p.y*.5))*line(x-3.54,.06);
        float studs=line(x-2.04,.04)*line(fract(p.y*.5)-.5,.05);
        c+=neon*((stripes+studs)*(1.+pulse)+line(x-4.25,.04)*1.8);
        c+=neon*(.08+pulse*.06)/(abs(x-4.25)+.12);
        float crosswalk=step(.9,fract(p.y/20.))*step(.35,fract(p.x*1.35))*step(x,3.8);
        c+=vec3(.19,.21,.23)*crosswalk*(.5+ripple);
        c+=vec3(.09,.11,.14)*line(x-2.65,.21)*mix(.62,smoothstep(-.4,.15,cos(p.y*6.283)),coverage);
        c*=1.-.38*exp(-dot(world.xz,world.xz)*1.17);
        c=mix(c,vec3(.034,.012,.08),smoothstep(18.,85.,distance(cameraPosition,world)));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const road=new T.Mesh(new T.PlaneGeometry(34,180),material);
  road.rotation.x=-Math.PI*.5;road.position.z=-62;
  return road;
}

export function makeBoulevard() {
  const root=new T.Group(),strip=new T.Group();
  root.add(strip);
  const can=document.createElement('canvas');
  can.width=can.height=2048;
  const ads=new T.CanvasTexture(can);
  ads.colorSpace=T.SRGBColorSpace;ads.anisotropy=4;
  const road=makeAsphalt(ads), uniforms=road.material.uniforms;
  root.add(road);
  const light=[],steel=[],pos=[],uv=[],tmp=new T.Object3D();
  function box(x,y,z,w,h,d,c,ry=0,rz=0,rx=0){
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
    (typeof c==='number'?light:steel).push([tmp.matrix.clone(),c]);
  }
  function panel(tile,x,y,z,w,h,ang=0) {
    const dx=Math.cos(ang)*w/2,dz=-Math.sin(ang)*w/2;
    for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
      pos.push(x+a*dx,y+b*h/2,z+a*dz);
      uv.push(((tile%4)+.5+.49*a)/4,(3-Math.floor(tile/4)+.5+.49*b)/4);
    }
  }
  function beam(x0,y0,z0,x1,y1,z1,w,col) {
    const v=new T.Vector3(x1-x0,y1-y0,z1-z0);
    tmp.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
    tmp.scale.set(w,w,v.length());
    tmp.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.normalize());
    tmp.updateMatrix();
    (typeof col==='number'?light:steel).push([tmp.matrix.clone(),col]);
  }
  const black='#13142a',metal='#263357',plum='#41204a',paint='#525276';
  for(let i=0;i<10;i++){
    const z=12-i*8;
    for(const s of [-1,1]) {
      const seed=i*132+s+6,l=s<0?1:0,c=(i+1+l)%4;
      const facing=-s*Math.PI/2;
      // Staggering and set-backs keep the street well from reading as a tunnel.
      for(let j=0;j<3;j++){
        const height=12+R(seed+j*31)*20+j*10;
        const x=7.6+R(seed*13+j)*2.8+j*4.8;
        const span=5+R(seed+66)*2.5;
        box(s*(x+2.6),height/2,z,5.2,height,span,j===1?plum:black);
        panel(12+(i+j)%4,s*(x-.01),height/2,z,span-.26,height-.1,facing);
        panel(12+(i+j+2)%4,s*(x+2.6),height/2,z+span/2+.01,4.96,height-.14);
        box(s*x,height/2,z+span*.49,.14,height,.14,c);
        box(s*(x+2.6),height-.25,z,5.4,.11,span+.18,(c+1)%4);
        box(s*(x+2.6),height+1.6,z,.13,4,.13,paint);
        box(s*(x+2.6),height+3.6,z,.2,.24,.2,0);
        for(let k=0;k<4;k++)box(s*(x+2.6),height*(.35+k*.14),z,5.5,.16,span+.24,metal);
      }
      // Lower shopfronts and raised access decks.
      box(s*8,4,z,3.4,8,7.97,black);
      box(s*5.7,.08,z,2.4,.16,7.98,metal);
      box(s*4.54,.13,z,.075,.09,7.93,l);
      box(s*5.95,1.93,z,1.28,.19,7.95,paint);
      box(s*5.31,1.93,z,.065,.09,7.9,l);
      panel(8+i%3,s*6.24,1.29,z,7.46,.86,facing);
      panel(11,s*6.23,.52,z-2.7,1.66,.25,facing);
      for(let a=-3;a<=3;a++)box(s*6.19,.55,z+a,.14,.62,.053,paint);
      const ad=((1-i)*3+(s>0?3:0)+32)%8;
      panel(ad,s*6.26,4.54,z,7.55,4.64,facing);
      for(const h of [2.13,6.99,7.47])box(s*6.19,h,z,.14,.085,7.95,c);
      for(const h of [2.04,7.14,7.58])box(s*6.2,h,z,.29,.12,7.95,paint);
      for(let a=-7;a<=7;a++)box(s*6.05,7.35,z+a*.53,.09,.38,.14,metal);
      // Hero signage perpendicular to the street, staggered across both sides.
      const top=5+R(seed+1)*4.7, signW=1.48+R(seed+44)*1.08;
      box(s*5.99,top,z+3.32,signW+.21,signW*2+.32,.37,black);
      for(let k=0;k<2;k++)panel(i%3===0?5+k:(ad+k+1)%8,s*5.99,top+signW*(.5-k),z+3.52,signW,signW-.02);
      for(const e of [-1,1]){
        box(s*(5.93+e*signW*.51),top,z+3.52,.045,2*signW+.15,.065,c);
        box(s*6.74,top+e*signW*.68,z+2.95,3,.12,.19,paint);
      }
      if(i%2===l) {
        const an=-s*.69;
        box(s*7.42,11.5,z,6.08,4.28,.22,metal,an);
        panel((ad+3)%8,s*7.42+Math.sin(an)*.14,11.5,z+.14*Math.cos(an),5.86,4,an);
        for(const y of [9.44,13.55])box(s*7.42,y,z,6.2,.068,.36,l,an);
      }
      // Curb posts, bollards and curbside light boxes.
      const station=s*4.88;
      box(station,1.65,z-3.72,.19,3.15,.22,paint);
      box(station,1.68,z-3.594,.065,2.4,.04,l);
      box(station,.51,z-3.72,.35,.72,.36,black);
      box(station,.7,z-3.72,.39,.09,.39,2);
      box(station,3.22,z-3.72,.36,.15,.37,4);
      for(let i=0;i<3;i++) {
        box(s*4.88,.5,z+i*1.61,.14,.74,.15,black);
        box(s*4.88,.71,z+i*1.61,.165,.09,.175,l);
      }
      // AERIAL tramway guide rail
      box(s*4.44,7.68,z,.45,.37,8,metal);
      box(s*4.41,7.47,z,.43,.045,8,l);
      box(s*5.35,7.66,z,2.3,.24,.34,paint);
    }
    if(i%3===0){
      for(let k=0;k<4;k++) {
        const sag=.53+R(i+k*32)*1.93;
        const v=8.77+k*.74+R(i+3)*1.6;
        const point=a=>[a*6.31,v+sag*a*a,z+a*(1.9-k)+k*.38];
        for(let a=0;a<12;a++)beam(...point(a/6-1),...point((a+1)/6-1),k===2?.045:.073,k===2?3:black);
        if(k===1)for(let a=-4;a<=4;a++){
          const [x,y,z]=point(a/5);
          box(x,y-.31,z,.21,.5,.21,2);
          box(x,y-.09,z,.27,.11,.27,black);
        }
      }
    }else if(i%3===1){
      box(0,8.33,z,11.6,1.33,.79,black);
      panel(8+i%3,0,8.32,z+.41,8.05,1.18);
      for(const y of [7.62,9.05])box(0,y,z,11.8,.061,.9,i%4);
      for(const s of [-1,1]){
        panel(11,s*4.75,8.31,z+.413,1.2,1.12);
        beam(s*4.91,7.69,z,s*3.35,7.03,z,.14,metal);
      }
    }
  }
  const cachedColors=new Map();
  function color(col) {
    if(!cachedColors.has(col))cachedColors.set(col,new T.Color(col));
    return cachedColors.get(col);
  }
  const cube=new T.BoxGeometry(1,1,1);
  const cladding=new T.MeshStandardMaterial({roughness:.43,metalness:.63});
  const tube=new T.MeshBasicMaterial({color:new T.Color().setRGB(2.7,2.7,2.7)});
  function batch(items,mat) {
    const obj=new T.InstancedMesh(cube,mat,items.length);
    for(let i=0;i<items.length;i++){
      const [m,c]=items[i];
      obj.setMatrixAt(i,m);
      obj.setColorAt(i,color(typeof c==='number'?palettes.ad[c]:c));
    }
    return obj;
  }
  const city=batch(steel,cladding);
  const glow=batch(light,tube);
  const screenGeometry=new T.BufferGeometry();
  screenGeometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  screenGeometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const display=new T.MeshBasicMaterial({map:ads,color:new T.Color().setRGB(1.38,1.38,1.38)});
  const screens=new T.Mesh(screenGeometry,display);
  const bank=new T.Group();
  bank.add(city,glow,screens);
  strip.add(bank);
  // Two adjoining banks of blocks form a seamless travelling set.
  const rearGlow=batch(light,tube);
  const nextBank=new T.Group();
  nextBank.add(city.clone(),rearGlow,screens.clone());
  nextBank.position.z=-80;
  strip.add(nextBank);
  const lights=[glow,rearGlow];
  // Fast aerial transit. Emit headlight trails along each train's actual
  // trajectory so their tips always meet the grille.
  const trams=[];
  for(let i=0;i<4;i++) {
    const s=i%2===0?-1:1;
    const carriage=new T.Group();
    const cars=4;
    steel.length=0;
    const baseLight=light.length;
    for(let n=0;n<cars;n++){
      const z=4.8*n;
      box(0,0,z,1.06,1.02,4.52,metal);
      box(0,0,z,1.083,.48,4.55,black);
      box(0,.45,z,1.09,.12,4.56,0);
      box(0,-.43,z,1.09,.05,4.56,1);
      box(0,-.55,z,.76,.13,4.38,black);
      for(const wing of [-1,1]){
        box(wing*.35,-.3,z,.18,.1,4.59,4);
        for(let v=-2;v<3;v++)box(wing*.549,.075,z+v*.78,.02,.28,.66,2);
      }
    }
    const lampArray=light.splice(baseLight);
    const lamps=batch(lampArray,tube);
    lamps.userData.lampArray=lampArray;
    carriage.add(batch(steel,cladding),lamps);
    lights.push(lamps);
    trams.push(carriage);root.add(carriage);
    carriage.position.set(s*4.44,6.83,0);
  }
  let last;
  function update({t=0,b=0,hit=0,mode='ad',speed=0}) {
    const travel=t*speed*10;
    strip.position.z=fract(travel/80)*80;
    uniforms.travel.value=travel;
    uniforms.clock.value=t;
    uniforms.pulse.value=hit;
    if(mode!==last) {
      last=mode;
      const pal=palettes[mode]||palettes.ad;
      paintAds(ads,mode);
      for(const obj of lights) {
        const values=obj.userData.lampArray||light;
        for(let i=0;i<values.length;i++)obj.setColorAt(i,color(pal[values[i][1]]));
        obj.instanceColor.needsUpdate=true;
      }
      uniforms.tintA.value.set(pal[0]);uniforms.tintB.value.set(pal[1]);uniforms.tintC.value.set(pal[2]);
    }
    tube.color.setScalar(1.94+hit*.72);
    display.color.setScalar(1.12+.22*hit+.055*Math.sin(b*Math.PI));
    for(let i=0;i<trams.length;i++){
      const dir=i%2===0?1:-1;
      trams[i].position.z=fract((travel+t*dir*19)/136+i*.25)*136-106;
    }
  }
  update({});
  return {root,update};
}
