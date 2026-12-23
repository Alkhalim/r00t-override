import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createGame,selectRoute,enqueue,routeOptions,applyEdit} from "../src/engine.ts";
import {emptyProfile} from "../src/progression.ts";
import {FOES} from "../src/content.ts";

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const errors=[];
const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
async function check(id,width,mode="kill") {
  const page=await browser.newPage({viewport:{width,height:width<600?844:800},
    reducedMotion: mode==="reduce"?"reduce":"no-preference"});
  page.on("pageerror",err=>errors.push(err.message));
  const game=createGame("corpo",731);
  if (id==="pylon" || id==="arbiter") {
    Object.assign(game,{depth:id==="arbiter"?3:5,miniBoss:"arbiter",finalBoss:"pylon"});
    assert.ok(selectRoute(game,routeOptions(game)[0].id));
    assert.ok(applyEdit(game,"pass"));
    assert.equal(game.foes[0].id,id);
  } else selectRoute(game,"bell-buoy");
  game.gear=[];
  Object.assign(game.foes[0],{id,hp:id==="pylon"?1:3,max:FOES[id].hp});
  game.hand=["brace","ram","lever","mask","repeat"].map(id=>{
    const c={uid:game.nextId++,id,up:id==="ram"};
    game.deck.push(c);
    return c.uid;
  });
  const shield=mode==="shield", charge=mode==="charge";
  if(charge)game.foes[0].hp=game.foes[0].max;
  if(shield) assert.ok(enqueue(game,game.hand[0],"self"));
  assert.ok(enqueue(game,game.hand[1],game.foes[0].uid));
  await page.addInitScript(({game,p})=>{
    localStorage.setItem("drossfront.root.run.2",JSON.stringify(game));
    localStorage.setItem("drossfront.root.profile.1",JSON.stringify(p));
    localStorage.setItem("r00t.pace","0");
    window.lights=0;
    new MutationObserver(list=>{
      for(const m of list)for(const n of m.addedNodes)if(n.matches?.(".combat-light"))window.lights++;
    }).observe(document,{subtree:true,childList:true});
  },{game,p:{...emptyProfile(),layers:{corpo:30}}});
  const time=new Date("2026-01-01T10:00:00Z");
  await page.clock.install({time});
  await page.goto(url);
  await page.locator('[data-a="resume"]').first().click();
  await page.locator(".runner-pane .look-art").first().waitFor();
  await page.waitForTimeout(740);
  await page.clock.pauseAt(new Date(+time+60000));
  const button=page.locator('[data-a="execute"]').first();
  await button.evaluate(b=>b.click());
  const snap=async name=>{
    if(process.env.PREVIEW_DIR)await page.screenshot({path:process.env.PREVIEW_DIR+"/"+name+".png",timeout:3500});
  };
  if(mode!=="reduce") {
    const advanceTo=async selector=>{
      for(let i=0;i<60;i++){
        if(await page.locator(selector).count())return;
        await page.clock.runFor(32);
      }
      throw Error("No "+selector+" for "+id+" "+errors.join());
    };
    const pixels=()=>page.evaluate(()=>{
      const canvas=document.querySelector(".combat-light");
      const data=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
      let lit=0;
      for(let i=3;i<data.length;i+=4) if(data[i]>24) lit++;
      return lit;
    });
    if(shield){
      await advanceTo('[data-response="buffer"]');
      await page.clock.runFor(120);
      assert.ok(await pixels()>1000);
      await snap("shield");
    }
    await advanceTo('.signal-line[data-effect="damage"]');
    await page.clock.runFor(128);
    assert.ok(await pixels()>150,"visible tracer at midflight");
    if(shield)await snap("flight");
    if(id==="pylon"){
      await advanceTo('[data-response="buffer"]');
      assert.equal(await page.locator('[data-response="damage"]').count(),0);
      assert.equal(await page.locator(".fx-offline").count(),0);
      assert.equal(await page.locator('[data-chief-rank] [data-foe-stat="buffer"]:visible').count(),0);
    }
    await advanceTo('[data-response="damage"]');
    await page.clock.runFor(98);
    assert.ok(await pixels()>450,"visible impact on "+id);
    assert.equal(await page.locator(".fx-offline").count(),charge?0:1);
    assert.ok(await page.locator(".foe .fx-float").first().evaluate(tag=>{
      const a=tag.getBoundingClientRect();
      const b=tag.closest(".foe").querySelector(".enemy-metrics").getBoundingClientRect();
      return a.right<=b.left || a.bottom<=b.top;
    }),"readout clear of Integrity and intent");
    await snap(id+"-"+width);
    if(charge){
      await advanceTo('[data-chief-rank] .daemon-emitter.firing');
      await page.clock.runFor(132);
      assert.ok(await pixels()>120,"boss charge before transmission");
      await snap(id+"-charge");
    }else{
      await page.clock.runFor(110);
      assert.ok(await pixels()>100,"shutdown after contact on "+id);
      assert.equal(await page.locator('.signal-line[data-effect="jam"]').count(),0,"no Jam on a defeated target");
    }
    await page.locator('[data-a="skipfx"]').first().evaluate(b=>b.click());
  }
  await page.clock.runFor(300);
  assert.equal(await page.evaluate(()=>window.lights),mode==="reduce"?0:1);
  assert.equal(await page.locator(".combat-light,.fx-wires").count(),0);
  assert.deepEqual(errors,[]);
  console.log(FOES[id].family,width,mode,"OK");
  await page.close();
}
try{
  await check("uplink",1366,"shield");
  await check("bulwark",390);
  await check("spooler",1180);
  await check("leech",1180);
  await check("coil",1180);
  await check("arbiter",1366,"charge");
  await check("pylon",1366);
  await check("coil",390,"reduce");
}finally{await browser.close()}

