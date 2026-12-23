import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createGame,selectRoute,enqueue,runnerLimits,validTargets} from "../src/engine.ts";
import {incident,incidentFile} from "../src/incidents.ts";
import {shots} from "../src/incident-motion.ts";
import {emptyProfile} from "../src/progression.ts";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const errors=[];
const save="drossfront.root.run.2";
const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
try{
  for(const trace of [true,false]){
    const runner=trace?"corpo":"biohacker";
    const title=trace?"Window seat":"Second pulse";
    let seed=1;
    while(seed<500 && incident({runner,seed,pings:trace?3:0})[0]!==title)seed++;
    assert.ok(seed<500);
    const g=createGame(runner,seed);
    selectRoute(g,"bell-buoy");
    const c={uid:g.nextId++,id:trace?"graft":"bloodkey",up:false};
    g.deck.push(c);
    g.hand=[c.uid];
    if(trace){g.pings=2;g.trace=runnerLimits(runner).trace-1;}
    else g.strain=runnerLimits(runner).strain-1;
    assert.ok(enqueue(g,c.uid,validTargets(g,c)[0]));
    Object.assign(g.stats,{damage:46,corruption:11});
    delete g.stats.directOnly;
    const page=await browser.newPage({viewport:trace?{width:1280,height:800}:{width:390,height:844}});
    page.setDefaultTimeout(10500);
    page.on("pageerror",err=>errors.push(err.message));
    await page.addInitScript(({g,profile,save})=>{
      if(!localStorage.getItem(save)){
        localStorage.setItem(save,JSON.stringify(g));
        localStorage.setItem("drossfront.root.profile.1",JSON.stringify(profile));
        localStorage.setItem("r00t.pace","1");
      }
    },{g,profile:emptyProfile(),save});
    await page.goto(url);
    const click=a=>page.locator('[data-a="'+a+'"]').first().click();
    const scene=page.locator("dialog.incident-film[open]");
    await click("resume");
    await click("execute");
    await scene.waitFor();
    assert.equal(await scene.locator("h2").textContent(),title);
    assert.ok((await scene.locator("img").getAttribute("src")).endsWith(incidentFile(title).slice(1)));
    assert.equal(await page.locator(".debrief").count(),0);
    assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).phase,save),"lost");
    await page.waitForFunction(()=>{
      const canvas=document.querySelector(".incident-film canvas");
      return canvas?.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data.some(n=>n>0);
    });
    if(trace)await page.keyboard.press("Escape");
    await scene.waitFor({state:"detached"});
    await page.locator(".end-illustration").waitFor();
    assert.equal(await page.locator(".end-data dd").first().innerText(),"35");
    assert.equal(await page.locator(".end-data dd").nth(1).innerText(),"11");
    await click("replayincident");
    await scene.waitFor();
    assert.equal(await scene.locator("h2").textContent(),title);
    await scene.locator("button").click();
    await scene.waitFor({state:"detached"});
    await page.reload();
    await click("resume");
    await page.locator(".debrief").waitFor();
    assert.equal(await page.locator(".end-data dd").first().innerText(),"35");
    assert.equal(await scene.count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(trace){
      const files=Object.keys(shots).map(incidentFile);
      assert.equal(new Set(files).size,60);
      const widths=await page.evaluate(async files=>Promise.all(files.map(async file=>{
        const img=new Image();
        img.src=file;
        await img.decode();
        return img.naturalWidth;
      })),files);
      assert.ok(widths.every(width=>width>=640));
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log("60 illustrations decoded. Both loss types, live film, skip, natural finish, replay, mobile, old totals and reload passed.");
} finally { await browser.close(); }

