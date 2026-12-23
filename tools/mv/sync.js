// Times in seconds, measured on the supplied 152.64 s master. A song-line start
// often precedes the kick. Never quantize these vocal pickups to the drum grid.
export const counts=[[33.565,33.935,34.28,34.635,34.985],[79.265,79.64,79.97,80.33,80.665]];
export const refrains=[
 {start:36.06,buy:[37.69,38.05,38.405],happy:39.125,high:[40.025,40.56,40.915,41.275],kawaii:41.805,click:[43.42,43.77,44.12],love:44.86,quick:[45.75,46.105,46.465],fun:47.01,pop:[48.44,48.795,49.155],smile:49.515,la:[50.94,51.3,51.66,52.015,52.37,52.73],more:53.265,again:[54.87,55.23,55.585],cry:56.465,tear:58.585},
 {start:81.715,buy:[83.34,83.695,84.05],happy:84.74,high:[85.65,86.17,86.53,86.885],kawaii:87.415,click:[89.01,89.365,89.72],love:90.425,quick:[91.315,91.665,92.02],fun:92.55,pop:[93.97,94.32,94.68],smile:95.035,la:[96.46,96.81,97.16,97.52,97.87,98.22],more:98.74,again:[100.305,100.665,101.02],cry:101.885,tear:103.98},
 {start:115.615,buy:[117.185,117.54,117.89],happy:118.505,high:[119.46,119.995,120.345,120.695],kawaii:121.225,click:[122.78,123.125,123.475],love:124.16,quick:[125.07,125.42,125.77],fun:126.295,pop:[127.69,128.04,128.39],smile:128.74,la:[130.14,130.49,130.84,131.19,131.54,131.89],more:132.41,again:[133.965,134.32,134.665],cry:135.525,tear:137.635}
];
export const outro=[[139.545,139.895,140.24],[142.33,142.68,143.025],[144.95,145.47,145.82]];
const intro=[.29,.465,.645,.825,1.005,1.2,1.375,1.56,1.735,2.815,2.995,3.17,3.36,3.53,3.71,3.89,4.075,4.255,4.44,4.79,6.055,6.235,6.42,6.59,6.945,7.265,7.49,7.68];
const build=[[24.945,25.305,25.575,26.2,26.56,26.92],[70.73,71.075,71.36,71.98,72.34,72.66]];
export const cueLists={intro,build};
const accents=[...intro,...build.flat(),...counts.flat(),...outro.flat(),106.83,107.185,108.59,109.11,109.64,111.755,111.925,112.105,112.28,113.165,113.335,113.68,114.56,115.09,146.34,146.51,146.685,146.85,147.195,147.54,147.91,149.47,149.65,149.82,150,150.165,150.525,150.865];
const gaps=[[2.04,2.79],[5.19,6],[8.06,13.4],[33.04,33.5],[78.55,79.24],[104.23,104.53],[105.12,106.79],[107.68,108.05],[148.31,149.435],[151.14,152.7]];
for(const r of refrains){
 for(const [key,value] of Object.entries(r)){
  if(Array.isArray(value))accents.push(...value);
  else if(['start','more','kawaii'].includes(key))accents.push(value,value+.18,value+.355,value+.71,value+.89,value+1.07);
  else if(['happy','love'].includes(key))accents.push(value,value+.18,value+.53,value+.711);
  else if(key==='cry')accents.push(value,value+.35,value+.54,value+.72,value+1.075,value+1.43,value+1.94);
  else accents.push(value);
 }
}
accents.sort((a,b)=>a-b);
// Smooth amplitude controls never step the camera or rig on a syllable.
// Anticipate the attack so the apex stays on the exact musical cue.
function bell(age,attack,decay){
 const x=Math.abs(age)/(age<0?attack:decay);
 return x>=1?0:1-x*x*(3-2*x);
}
export function pulse(t,times,width=.17){
 let out=0;
 for(const start of times){
   if(start>t+width*.38)break;
   if(start>=t-width)out=Math.max(out,bell(t-start,width*.38,width));
 }
 return out;
}
export function vocal(t,env){
 // The envelope is sampled every 400 audio samples at 12 kHz, independent
 // of the render frame rate. Interpolate within each exposure as well.
 let gate=1;
 for(const [a,z] of gaps){
   if(t>=a&&t<z)return 0;
   gate=Math.min(gate,1-bell(t<a?t-a:t-z,.047,.052));
 }
 const x=t*30,i=Math.floor(x);
 const smooth=k=>(env[k-1]??0)*.20+(env[k]??.63)*.60+(env[k+1]??0)*.20;
 const amp=smooth(i)*(1-x+i)+smooth(i+1)*(x-i);
 let vowel=0;
 for(const onset of accents){
   if(onset>t+.09)break;
   if(onset<t-.27)continue;
   vowel=Math.max(vowel,bell(t-onset-.075,.094,.17));
   gate=Math.min(gate,1-.75*bell(t-onset+.033,.045,.051));
 }
 return gate*Math.min(1,Math.max(0,amp-.18)*1.02+vowel*.61);
}
export function cuePulse(t){return pulse(t,accents,.15)}
export function beatPulse(b){
 const beat=Math.floor(b);
 return Math.max(bell(b-beat,.23,.47),bell(b-beat-1,.23,.47));
}
