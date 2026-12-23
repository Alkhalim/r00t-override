// Offline production renderer. Only the finished MP4 ships with the game.
// Run from project root with three 0.180, esbuild, playwright-core and FFmpeg.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core');
const {spawnSync}=require('node:child_process');
const scratch=process.env.MV_TMP||process.env.TEMP;
const stamps=process.env.STILLS?.split(',').map(Number);
const width=Number(process.env.FILM_WIDTH||1920),height=width*9/16;
const fps=60, frames=Math.round(152.64*fps);
const raw=path.join(scratch,'mimi.264');
const output=process.argv[3],source=process.argv[2];
async function run(){
 const code=require('esbuild').buildSync({entryPoints:['tools/mv/film.js'],bundle:true,format:'iife',write:false,nodePaths:[path.dirname(path.dirname(path.dirname(require.resolve("three"))))]}).outputFiles[0].text;
 const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try{
  const p=await browser.newPage({viewport:{width,height}});
  p.on('console',m=>{if(!['warning','debug'].includes(m.type()))console.log(m.text().slice(0,600))});
  p.on('pageerror',e=>console.error(e.message.slice(0,450)));
  await p.route('**/*',route=>{
    const url=new URL(route.request().url()),f=decodeURIComponent(url.pathname);
    if(url.origin!=='https://mimi.local')return route.abort();
    if(f==='/')return route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><style>@font-face{font-family:Poster;src:url(/art/fonts/Anton-Regular.ttf)}body{margin:0;background:#100829}</style>'});
    if(/^\/art\/[\w\/-]+\.(?:webp|ttf)$/.test(f))return route.fulfill({path:path.resolve('.'+f)});
    return route.abort();
  });
  await p.goto('https://mimi.local/');
  await p.addScriptTag({content:code});
  // Drive the visor and backlight from a short center-channel vocal envelope.
  const env=[];
  if(source){
    const audio=spawnSync('ffmpeg',['-v','error','-i',source,'-vn','-ac','1','-af','highpass=f=430,lowpass=f=2800','-ar','12000','-f','f32le','pipe:1'],{maxBuffer:12e6,windowsHide:true});
    if(audio.status)throw Error('Audio analysis failed');
    const pcm=new Float32Array(audio.stdout.buffer,audio.stdout.byteOffset,audio.stdout.length/4);
    for(let i=0;i<Math.ceil(pcm.length/400);i++){
      let total=0;
      for(let j=0;j<520;j++)total+=(pcm[400*i+j]||0)**2;
      env.push(Math.min(1,Math.sqrt(total/520)*6.45));
    }
  }
  await p.evaluate(async({width,height,env})=>{await document.fonts.load('80px Poster');await window.start(width,height,env)},{width,height,env});
  if(stamps){
   for(const s of stamps){
    const data=await p.evaluate(s=>{window.frame(s);return window.canvas.toDataURL('image/jpeg',.95).split(',')[1]},s);
    fs.writeFileSync(path.join(scratch,'shot'+s+'.jpg'),Buffer.from(data,'base64'));
   }
   console.log(stamps.length+' stills');return;
  }
  if(!output||!source||!fs.existsSync(source)||fs.existsSync(output))throw Error('Provide input MP3 and new MP4 output');
  const fd=fs.openSync(raw,'w');
  try{
   await p.exposeFunction('stream',data=>{fs.writeSync(fd,Buffer.from(data,'base64'))});
   await p.evaluate(async({width,height,fps,frames})=>{
    const config={codec:'avc1.64002a',width,height,bitrate:62000000,framerate:fps,hardwareAcceleration:'prefer-hardware',latencyMode:'realtime',avc:{format:'annexb'}};
    if(!(await VideoEncoder.isConfigSupported(config)).supported)config.hardwareAcceleration='no-preference';
    let failure,count=0,pending=[],last=-1;
    const encoder=new VideoEncoder({output:c=>{
     if(c.timestamp<=last)failure=new Error('Encoder reordered frames');
     const d=new Uint8Array(c.byteLength);c.copyTo(d);pending.push(d);count++;last=c.timestamp;
    },error:e=>{failure=e}});
    encoder.configure(config);
    const send=async()=>{
      const batch=pending.splice(0);if(!batch.length)return;
      const data=await new Promise(resolve=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob(batch))});
      await window.stream(data);
    };
    const start=performance.now();
    for(let i=0;i<frames;i++){
     if(failure)throw failure;
     window.frame(i/fps,fps);
     const v=new VideoFrame(window.canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
     encoder.encode(v,{keyFrame:i%(fps*2)===0});v.close();
     while(encoder.encodeQueueSize>5&&!failure)await new Promise(r=>setTimeout(r,3));
     if(pending.length>=12)await send();
     if(i%450===0)console.log(i+' frames / '+Math.round((performance.now()-start)/1000)+' s');
    }
    await encoder.flush();await send();encoder.close();
    if(failure)throw failure;
    if(count!==frames)throw Error('Expected '+frames+' frames, got '+count);
   },{width,height,fps,frames:process.env.MV_TEST?+process.env.MV_TEST:frames});
  }finally{fs.closeSync(fd)}
 }finally{await browser.close()}
}
function master(){
 const args=['-hide_banner','-v','error','-n','-fflags','+genpts','-r',String(fps),'-i',raw,'-i',source,
 '-map','0:v:0','-map','1:a:0','-map_metadata','-1','-metadata','title=R00T Override - Kawaii Buy-Buy-Buy',
 '-c:v','libx264','-preset','fast','-crf','15','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-threads','16','-maxrate','21500k','-bufsize','36000k','-g',String(fps*2),
 '-c:a','aac','-b:a','224k','-movflags','+faststart',output];
 const result=spawnSync('ffmpeg',args,{stdio:'inherit',windowsHide:true});
 if(result.status!==0)throw Error('Mastering failed '+result.status);
}
(async()=>{if(!process.env.MASTER_ONLY)await run();if(!stamps)master()})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1});

