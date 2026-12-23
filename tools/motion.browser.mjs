import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createGame,selectRoute,enqueue} from "../src/engine.ts";
import {emptyProfile} from "../src/progression.ts";

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const errors=[];
const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
const previews=process.env.PREVIEW_DIR;
async function battle(mode,pace=0) {
  const page=await browser.newPage({viewport:{width:1180,height:800}});
  page.on("pageerror",err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  const g=createGame("corpo",731);
  selectRoute(g,"bell-buoy");
  g.character=0;
  g.foes[0].hp=mode==="kill"?1:9;
  if(mode==="gate")g.gate=1;
  g.hand=["jab","mask","lever","brace","repeat"].map(id=>{
    const c={uid:g.nextId++,id,up:false};
    g.deck.push(c);
    return c.uid;
  });
  if(mode==="gate")assert.ok(enqueue(g,g.hand[2],"gate"));
  await page.addInitScript(({g,p,pace})=>{
    localStorage.setItem("drossfront.root.run.2",JSON.stringify(g));
    localStorage.setItem("drossfront.root.profile.1",JSON.stringify(p));
    localStorage.setItem("r00t.pace",String(pace));
    window.events=[];
    new MutationObserver(list=>{
      for(const m of list){
        if(m.attributeName==="data-pose" && m.target.dataset.pose)
          events.push(m.target.dataset.beat+"/"+m.target.dataset.pose);
        for(const n of m.addedNodes) if(n.classList)
          for(const k of ["program-back","program-chip","card-dispatch","recycling"])
            if(n.classList.contains(k)) events.push(k);
      }
    }).observe(document,{subtree:true,attributes:true,attributeFilter:["data-pose"],childList:true});
  },{g,p:{...emptyProfile(),layers:{corpo:30}},pace});
  await page.goto(url);
  const click=a=>page.locator('[data-a="'+a+'"]').first().click();
  await click("resume");
  const actor=page.locator(".runner-pane .live-face");
  await actor.waitFor();
  const hand=page.locator(".hand .pcard");
  const movie=actor.locator('video[data-clip="idle"].on-air');
  await movie.waitFor();
  assert.ok(await movie.evaluate(v=>v.loop && v.muted && v.videoWidth>300));
  const idle=await movie.elementHandle();
  if(mode==="kill" && previews) {
    await page.waitForTimeout(110);
    await page.screenshot({path:previews+"/deal.png"});
    await page.waitForTimeout(510);
    await actor.screenshot({path:previews+"/idle.png"});
  }
  if(mode!=="gate") await hand.nth(mode==="kill"?0:1).click();
  if(mode==="kill") {
    await hand.nth(0).click();
    await hand.nth(0).click();
  }
  assert.ok(await idle.evaluate(v=>v.isConnected && !v.paused),"Queue edit preserves the idle clock");
  await click("execute");
  if(mode==="skip"){
    await page.locator('[data-a="skipfx"]').first().click();
    await page.waitForFunction(()=>!document.querySelector("#app").classList.contains("running"));
    await page.waitForTimeout(500);
    assert.ok(!await page.evaluate(()=>events.includes("recycling")));
    assert.equal(await page.locator(".card-prop").count(),0);
  } else if(mode==="cycle"){
    await page.waitForFunction(()=>window.events.includes("recycling"));
    await page.waitForTimeout(850);
    const list=await page.evaluate(()=>events);
    assert.equal(list.filter(x=>x==="program-back").length,15);
    assert.ok(!list.some(x=>x.startsWith("takedown/")||x.startsWith("clear/")));
    assert.equal(await page.locator(".card-prop").count(),0);
  } else {
    await page.waitForFunction(()=>document.querySelector("#app").dataset.screen==="clear");
    const list=await page.evaluate(()=>events);
    if(pace===2)assert.deepEqual(list,[]);
    else {
      assert.ok(list.includes("clear/clear"),list.join(","));
      assert.ok(list.includes("card-dispatch"));
      assert.equal(list.some(x=>x.startsWith("takedown/")),mode==="kill");
      if(mode==="kill") {
        assert.equal(list.filter(x=>x==="program-chip").length,3);
        assert.equal(list.filter(x=>x==="program-back").length,5);
      }
    }
  }
  await page.close();
}
try{
  await battle("kill");
  await battle("gate",1);
  await battle("cycle");
  await battle("skip");
  await battle("gate",2);
  assert.deepEqual(errors,[]);
  console.log("Verified deal, queue, return, dispatch, discard, takedown, gate clear, double speed and Instant.");
}finally{await browser.close()}

