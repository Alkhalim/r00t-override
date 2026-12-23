import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {applyEdit,createGame,routeOptions,selectRoute,takeClear} from "../src/engine.ts";
import {FINAL_BOSSES,MINI_BOSSES} from "../src/missions.ts";

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const errors=[];
const menu="worn-electric-piano";
const regular=["ingress","ingress","consensus","consensus","consensus","consensus"];
const battles=[...new Set(regular),...MINI_BOSSES,...FINAL_BOSSES];
const files=[menu,"the-glowing-epilogue","the-last-reply",...battles];

function fight(depth,boss){
  const g=createGame("corpo",182);
  g.depth=depth;
  if(depth===3) g.miniBoss=boss;
  if(depth===5) g.finalBoss=boss;
  assert.ok(selectRoute(g,routeOptions(g)[0].id));
  if(depth)assert.ok(applyEdit(g,"pass"));
  assert.equal(g.phase,"fight");
  if(boss)assert.equal(g.foes[0].id,boss);
  return g;
}

// Optional local-file check of the actual stereo recordings. The file input
// works offline, including browsers that block fetch() on file: URLs.
async function measureMix(page){
  await page.setContent('<input type="file" multiple>');
  await page.locator("input").setInputFiles(files.map(f=>
    fileURLToPath(new URL("../art/sound/"+f+".mp3",import.meta.url))));
  const rows=await page.locator("input").evaluate(async input=>{
    const decoder=new OfflineAudioContext(2,1,44100);
    const rows=[];
    for(const file of input.files){
      const samples=await decoder.decodeAudioData(await file.arrayBuffer());
      const left=samples.getChannelData(0),right=samples.getChannelData(1);
      let peak=0,power=0,mono=0;
      for(let i=0;i<left.length;i++){
        const l=left[i],r=right[i];
        peak=Math.max(peak,Math.abs(l),Math.abs(r));
        power+=(l*l+r*r)*.5;
        mono+=((l+r)*.5)**2;
      }
      rows.push({file:file.name,peak,rms:Math.sqrt(power/left.length),fold:10*Math.log10(mono/power)});
    }
    return rows;
  });
  assert.equal(rows.length,files.length);
  for(const row of rows)
    assert.ok(row.rms>.01 && row.fold>-4 && Number.isFinite(row.peak),JSON.stringify(row));
  console.log("Max decoded peak",Math.max(...rows.map(r=>r.peak)),"Worst mono change (dB)",Math.min(...rows.map(r=>r.fold)));
}

try {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(7500);
  page.on("pageerror",err=>errors.push(err.message));
  if(process.argv.includes("--mix"))await measureMix(page);
  const key="drossfront.root.run.2";
  const game=fight(3,"pendulum");
  await page.addInitScript(({key,game})=>{
    // The outgoing page saves its game on pagehide, so install each fixture
    // after navigation and before the next page's game.js runs.
    localStorage.setItem(key,sessionStorage.getItem("route-fixture")||JSON.stringify(game));
    const play=HTMLMediaElement.prototype.play;
    window.scoreTakes=new Set();
    HTMLMediaElement.prototype.play=function(...args){
      const path=new URL(this.src||location.href).pathname;
      if(/\/art\/sound\/[^/]+\.mp3$/.test(path)){
        window.scoreTakes.add(this);
        if(path.endsWith("/worn-electric-piano.mp3"))window.piano=this;
        else if(/\/(the-glowing-epilogue|the-last-reply)\.mp3$/.test(path))window.endingTrack=this;
        else window.battleTrack=this;
      }
      return play.apply(this,args);
    };
  },{key,game});
  const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
  const hit=name=>page.locator('[data-a="'+name+'"]').first().click();
  const help=async()=>{
    await hit("help");
    await page.locator(".sound-check summary").click();
    return page.locator("#music-volume");
  };
  // A fresh start must not stream or play an unearned movie.
  const blank=await browser.newPage({viewport:{width:390,height:844}});
  await blank.goto(url);
  await blank.locator('[data-a="credits"]').click();
  assert.equal(await blank.locator('[data-video-play],.credits-film video').count(),0);
  assert.equal(await blank.locator('[data-video-state=locked]').count(),1);
  assert.equal(await blank.locator('[data-video-state=encrypted]').count(),3);
  assert.ok(await blank.evaluate(()=>document.querySelector('.video-archive').scrollWidth<=innerWidth));
  await blank.close();
  await page.addInitScript(()=>{
    const key="drossfront.root.profile.1";
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
      version:1,wins:{corpo:0,underground:0},goals:[],credits:0,skin:"stock",layers:{corpo:31,underground:12,specops:5,biohacker:0},
      finished:[{won:true,runner:"corpo",nodes:6,victory:"gate"},{won:true,runner:"underground",character:1,nodes:6,victory:"offline"}]
    }));
  });
  const closeArchive=async()=>{
    await page.locator('[data-video-close]').click();
    await page.locator('.video-archive').waitFor({state:"detached"});
  };
  await page.goto(url);
  assert.equal(await page.evaluate(()=>window.scoreTakes.size),0);
  await page.locator("h1, main, body").first().click({position:{x:1,y:1}});
  await page.waitForFunction(()=>window.piano?.currentTime>.15);
  assert.ok(await page.evaluate(()=>piano.loop && piano.duration>216 && piano.volume>0));
  const film=page.locator("dialog.credits-film video");
  assert.equal(await film.count(),0);
  await hit("credits");
  await page.locator('[data-video-class=corpo]').click();
  await page.locator('[data-video-play]').click();
  await film.waitFor();
  await page.waitForFunction(()=>document.querySelector("dialog.credits-film video")?.currentTime>.18);
  assert.ok(await page.evaluate(()=>piano.paused && document.querySelector("dialog.credits-film video").videoWidth===1920));
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll(".portrait-film video")].every(v=>v.paused)));
  await film.evaluate(el=>el.currentTime=112);
  await page.waitForFunction(()=>{const v=document.querySelector("dialog.credits-film video");return !v.seeking && v.currentTime>112});
  await page.keyboard.press("Escape");
  await page.waitForFunction(()=>!document.querySelector("dialog.credits-film")&&!piano.paused);
  await page.waitForFunction(()=>[...document.querySelectorAll('.portrait-film video.on-air')].every(v=>!v.paused));
  await page.locator('[data-video-class=underground]').click();
  assert.equal(await page.locator('[data-video-state=pending]').count(),1);
  assert.equal(await page.locator('[data-video-entry="underground/1"]').getAttribute('data-video-state'),'pending');
  assert.equal(await page.locator('[data-video-entry="underground/0"]').getAttribute('data-video-state'),'locked');
  assert.equal(await page.locator('[data-video-play]').count(),0);
  await closeArchive();
  await page.evaluate(()=>{piano.currentTime=piano.duration-.35;});
  await page.waitForFunction(()=>piano.currentTime<2 && !piano.paused);
  await hit("audio");
  await page.waitForFunction(()=>piano.paused);
  await hit("credits");
  await page.locator('[data-video-class=corpo]').click();
  await page.locator('[data-video-play]').click();
  await film.waitFor();
  assert.ok(await film.evaluate(el=>el.muted));
  await page.getByRole("button",{name:"Close credits"}).click();
  await film.waitFor({state:"detached"});
  await closeArchive();
  assert.ok(await page.evaluate(()=>piano.paused));
  await hit("audio");
  await page.waitForFunction(()=>!piano.paused && piano.volume>0);
  await hit("resume");
  await page.waitForFunction(()=>piano.paused && piano.volume===0);
  const position=await page.evaluate(()=>piano.currentTime);
  const waitForBattle=async id=>{
    await page.locator(".gate").waitFor();
    await page.waitForFunction(slug=>{
      const a=window.battleTrack;
      return a?.src.endsWith("/art/sound/"+slug+".mp3") && a.loop && !a.paused &&
        !a.error && a.currentTime>.15 && a.volume>0 && Number.isFinite(a.duration) &&
        [...scoreTakes].every(other=>other===a || other.paused);
    },id).catch(e=>{throw new Error("Missing or overlapping battle music for "+id,{cause:e})});
    assert.equal(await page.evaluate(()=>[...scoreTakes].filter(a=>a!==window.piano).length),1);
  };
  await waitForBattle("pendulum");
  await page.evaluate(()=>{battleTrack.currentTime=battleTrack.duration-.35;});
  await page.waitForFunction(()=>battleTrack.currentTime<2 && !battleTrack.paused);
  const slider=await help();
  assert.match(await page.locator(".playing-title").innerText(),/♫\s*\S/);
  await slider.fill("0");
  await page.waitForFunction(()=>battleTrack.paused && battleTrack.volume===0);
  await slider.fill("27");
  await page.waitForFunction(()=>!battleTrack.paused && battleTrack.volume>0);
  await page.keyboard.press("Escape");
  const count=await page.evaluate(()=>scoreTakes.size);
  await hit("audio");
  await page.waitForFunction(()=>battleTrack.paused);
  const pausedAt=await page.evaluate(()=>battleTrack.currentTime);
  await hit("audio");
  await page.waitForFunction(at=>!battleTrack.paused && battleTrack.currentTime>at,pausedAt);
  assert.equal(await page.evaluate(()=>scoreTakes.size),count);
  await hit("hangar");
  await page.waitForFunction(t=>battleTrack.paused && !piano.paused && piano.currentTime>t && piano.volume>0,position);
  assert.equal(await page.evaluate(()=>scoreTakes.size),2);
  console.log("Verified menu and battle loops, mute, pause, slider and return to menu.");

  const resume=async state=>{
    await page.evaluate(state=>sessionStorage.setItem("route-fixture",JSON.stringify(state)),state);
    await page.reload();
    await hit("resume");
  };
  const routes=[
    ...[0,1,2,4].map(depth=>[fight(depth),regular[depth]]),
    ...MINI_BOSSES.map(id=>[fight(3,id),id]),
    ...FINAL_BOSSES.map(id=>[fight(5,id),id])
  ];
  // The encounter keeps its theme if only an escort is alive.
  const escorts=fight(5,"choir");
  escorts.foes[0].hp=0;
  routes.push([escorts,"choir"]);
  for(const [state,id] of routes){
    await resume(state);
    await waitForBattle(id);
  }
  assert.equal(await (await help()).inputValue(),"27");
  console.log("Verified all",battles.length,"battle MP3s, surviving escorts and saved music volume.");
  for(const depth of [0,1,3,5]){
    const state=createGame("corpo",182);
    if(depth){
      state.depth=depth-1;
      state.phase="clear";
      takeClear(state,null);
      assert.ok(state.servicePending);
    }
    await resume(state);
    await page.locator(depth?".service-panel":".system-route").waitFor();
    await page.waitForFunction(()=>window.piano?.currentTime>.15);
    await help();
    assert.match(await page.locator(".playing-title").innerText(),/Worn Electric Piano/);
    assert.equal(await page.evaluate(()=>scoreTakes.size),1);
  }
  console.log("Verified the map, relay, merchant and workshop use only the uploaded track.");
  for(const [phase,pings,file] of [["won",0,"the-glowing-epilogue"],["lost",3,"the-last-reply"],["lost",0,"the-last-reply"]]){
    const state=createGame("corpo",182);
    Object.assign(state,{phase,pings,depth:5});
    await resume(state);
    await page.waitForFunction(()=>window.endingTrack?.currentTime>.55 && piano.paused);
    assert.ok(await page.evaluate(file=>endingTrack.src.endsWith(file+".mp3") && !endingTrack.loop && endingTrack.volume>0,file));
    await hit("credits");
    await page.locator('[data-video-class=corpo]').click();
    await page.locator('[data-video-play]').click();
    await film.waitFor();
    const at=await page.evaluate(()=>endingTrack.currentTime);
    assert.ok(await page.evaluate(()=>endingTrack.paused && piano.paused));
    await film.evaluate(el=>el.currentTime=152);
    await page.waitForFunction(()=>document.querySelector("dialog.credits-film video")?.ended);
    await page.getByRole("button",{name:"Close credits"}).click();
    await page.waitForFunction(t=>!endingTrack.paused && endingTrack.currentTime>t && endingTrack.volume>0,at);
    await closeArchive();
    await page.evaluate(()=>{endingTrack.currentTime=endingTrack.duration-.2});
    await page.waitForFunction(()=>endingTrack.ended);
    await hit("audio");
    await hit("audio");
    assert.ok(await page.evaluate(()=>endingTrack.ended));
    console.log("Verified "+file+" and credits playback for "+phase+" with "+pings+" pings.");
  }
  assert.deepEqual(errors,[]);
  console.log("Verified menu, battle, ending and credits music playback.");
} finally { await browser.close(); }

