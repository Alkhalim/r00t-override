import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Keep the highlights linear through the lens chain. Titles are composited
// separately so they stay crisp on top of the flares and channel separation.
export function makeLens(w,h,scene,camera,overlay){
 const r=new T.WebGLRenderer({powerPreference:'high-performance',alpha:false,antialias:false,preserveDrawingBuffer:false});
 r.setSize(w,h);r.autoClear=true;
 document.body.appendChild(r.domElement);window.canvas=r.domElement;
 const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(r);
 scene.environment=pmrem.fromScene(room,.05).texture;
 pmrem.dispose();room.dispose();
 scene.environmentIntensity=.78;
 const target=(n=1)=>new T.WebGLRenderTarget(Math.floor(w/n),Math.floor(h/n),{type:T.HalfFloatType,samples:n===1?4:0,depthBuffer:n===1});
 const beauty=target(), levels=[2,4,8,16,32,64].map(target);
 beauty.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 quad.frustumCulled=false;
 const shader=(values,fs)=>new T.ShaderMaterial({depthWrite:false,depthTest:false,
   uniforms:Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}])),
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 v;'+fs});
 const blur=shader({tex:null,stepUV:new T.Vector2(),first:0},`
 uniform sampler2D tex;uniform vec2 stepUV;uniform float first;
 void main(){
   vec2 d=stepUV;
   vec3 col=texture2D(tex,v).rgb*4.;
   col+=texture2D(tex,v+d).rgb+texture2D(tex,v-d).rgb+texture2D(tex,v+d*vec2(1.,-1.)).rgb+texture2D(tex,v+d*vec2(-1.,1.)).rgb;
   col+=2.*(texture2D(tex,v+vec2(d.x,0.)).rgb+texture2D(tex,v-vec2(d.x,0.)).rgb+texture2D(tex,v+vec2(0.,d.y)).rgb+texture2D(tex,v-vec2(0.,d.y)).rgb);
   col*=.0625;
   if(first>.5)col=min(col,vec3(7.))*smoothstep(.65,1.9,max(col.r,max(col.g,col.b)));
   gl_FragColor=vec4(col,1.);
 }`);
 const type=new T.CanvasTexture(overlay);type.generateMipmaps=false;type.minFilter=T.LinearFilter;
 const final=shader({depth:beauty.depthTexture,focus:5,aperture:1,base:beauty.texture,labels:type,...Object.fromEntries(levels.map((l,i)=>['g'+i,l.texture])),gain:1,time:0,glow:1,glitch:0,flash:0,fade:1,mono:0,zoom:0},`
 uniform sampler2D depth,base,g0,g1,g2,g3,g4,g5,labels;
 uniform float focus,aperture,gain,time,glow,glitch,flash,fade,mono,zoom;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 vec3 grade(vec3 x){
   x=max(x,vec3(0.));
   return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.4545));
 }
 void main(){
   vec2 q=v-.5;
   float rad=dot(q,q);
   float scan=time*10.;
   float j=mix(hash(vec2(floor(v.y*34.),floor(scan))),hash(vec2(floor(v.y*34.),floor(scan)+1.)),smoothstep(0.,1.,fract(scan)));
   vec2 p=q*(.997+.005*rad)+.5;
   p.x+=glitch*.044*sign(j-.5)*pow(abs(j-.5)*2.,5.);
   vec2 d=q*(.001*rad+.001*zoom)+vec2(.009*glitch,0.);
   vec3 rgb=vec3(texture2D(base,p+d).r,texture2D(base,p).g,texture2D(base,p-d).b);
   float z=texture2D(depth,p).x;
   float range=.06*160./(160.-z*159.94);
   float coc=clamp((abs(1.-focus/range)-.15)*aperture,0.,1.45);
   if(coc>.04){
     vec3 blur=vec3(0.);
     vec2 offset=vec2(0.,1.);
     for(int i=1;i<=16;i++){
       offset=mat2(-.73737,.67549,-.67549,-.73737)*offset;
       vec2 q0=p+offset*vec2(.00235,.00418)*coc*sqrt(float(i)/16.);
       blur+=texture2D(base,q0).rgb;
     }
     rgb=mix(rgb,blur/16.,min(.94,coc*2.7));
   }
   if(zoom>.001){
     vec3 blur=vec3(0.);
     for(int i=1;i<=7;i++)blur+=texture2D(base,p-q*float(i)*.014*zoom).rgb;
     rgb=mix(rgb,blur/7.,.55*zoom);
   }
   vec3 bloom=.078*texture2D(g0,p).rgb+.094*texture2D(g1,p).rgb+.13*texture2D(g2,p).rgb+.15*texture2D(g3,p).rgb+.18*texture2D(g4,p).rgb+.17*texture2D(g5,p).rgb;
   vec3 streak=vec3(0.);
   for(int k=-6;k<=6;k++)streak+=texture2D(g2,p+vec2(.023*float(k),0.)).rgb*(7.-abs(float(k)));
   vec3 c=grade((rgb+bloom*glow+streak*vec3(.0009,.0015,.0021)*glow)*gain*(1.-rad*.86));
   float l=dot(c,vec3(.27,.62,.11));c=mix(vec3(l),c,1.14);
   c+=vec3(.026,.013,.055)*pow(max(0.,1.-l),3.);
   c=mix(c,l*vec3(.57,1.04,1.11),mono);
   c+=glitch*.08*sin(gl_FragCoord.y*1.1);
   // Fixed sub-LSB dither does not crawl or steal bits from moving edges.
   c+=(hash(gl_FragCoord.xy)-.5)*.002;
   vec4 text=texture2D(labels,v);
   c=mix(c,text.rgb,text.a);
   c=mix(c,vec3(.92,.98,1.),flash)*fade;
   gl_FragColor=vec4(c,1.);
 }`);
 // Sub-frame exposure with a short shutter. Each sample has an
 // independently posed skeleton and camera. Keep the centre sample's depth.
 const shutter=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false});
 const add=shader({tex:beauty.texture,weight:1},`
   uniform sampler2D tex;uniform float weight;
   void main(){gl_FragColor=vec4(weight*texture2D(tex,v).rgb,1.);}
 `);
 add.transparent=true;add.blending=T.AdditiveBlending;
 return function render(o,sample){
   r.setRenderTarget(beauty);r.render(scene,camera);
   if(sample!==undefined){
     r.setRenderTarget(shutter);quad.material=add;
     r.autoClear=false;
     if(!sample){r.setClearColor(0,0);r.clear(true,false,false)}
     add.uniforms.weight.value=sample===2?.4:.3;
     r.render(quad,ortho);r.autoClear=true;
     if(sample<2)return;
   }
   let from=sample===undefined?beauty:shutter;
   final.uniforms.base.value=from.texture;
   quad.material=blur;
   for(const to of levels){
    blur.uniforms.first.value=+(to===levels[0]);
    blur.uniforms.tex.value=from.texture;
    blur.uniforms.stepUV.value.set(1.3/from.width,1.3/from.height);
    r.setRenderTarget(to);r.render(quad,ortho);from=to;
   }
   for(const [k,val] of Object.entries(o))final.uniforms[k].value=val;
   quad.material=final;type.needsUpdate=true;
   r.setRenderTarget(null);r.render(quad,ortho);
 };
}
