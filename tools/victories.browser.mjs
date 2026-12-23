import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createGame,selectRoute,enqueue} from "../src/engine.ts";
import {victories,incidentFile} from "../src/incidents.ts";
import {emptyProfile} from "../src/progression.ts";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const errors=[];
const save="drossfront.root.run.2";
const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
try{
  for(const runner of Object.keys(victories))for(const method of ["gate","offline"]){
    const [title,report]=victories[runner][method];
    const g=createGame(runner,84021);
    selectRoute(g,"bell-buoy");
    Object.assign(g,{depth:5,nodeId:"red-choir",finalBoss:"choir",activeRoot:"choir",
      path:["bell-buoy","identity","memory","replication","consensus","red-choir"],
      gate:method==="gate"?1:4,gateMax:12,turns:21,activeMs:748000,kills:12,earned:32,gear:[]});
    Object.assign(g.stats,{damage:75,corruption:13,locks:31,healed:5,strainBlocked:19,traceBlocked:22});
    g.foes=[{...g.foes[0],id:"choir",hp:1,max:18,buffer:0,plate:0}];
    const c={uid:g.nextId++,id:method==="gate"?"crack":"jab",up:false};
    g.deck.push(c);
    g.hand=[c.uid];
    assert.ok(enqueue(g,c.uid,method==="gate"?"gate":g.foes[0].uid));
    const profile={...emptyProfile(),layers:{corpo:30,underground:30,specops:30,biohacker:30}};
    const page=await browser.newPage({viewport:method==="gate"?{width:1280,height:800}:{width:390,height:844}});
    page.setDefaultTimeout(12500);
    page.on("pageerror",err=>errors.push(err.message));
    await page.addInitScript(({g,profile,save})=>{
      if(!localStorage.getItem(save)){
        localStorage.setItem(save,JSON.stringify(g));
        localStorage.setItem("drossfront.root.profile.1",JSON.stringify(profile));
        localStorage.setItem("r00t.pace","1");
      }
    },{g,profile,save});
    await page.goto(url);
    const click=a=>page.locator('[data-a="'+a+'"]').first().click();
    const scene=page.locator("dialog.victory-film[open]");
    await click("resume");
    await click("execute");
    await scene.waitFor();
    assert.equal(await scene.locator("h2").textContent(),title);
    assert.equal(await scene.locator("p").textContent(),report);
    assert.equal(await page.locator(".debrief").count(),0);
    assert.ok((await scene.locator("img").getAttribute("src")).endsWith(incidentFile(title).slice(1)));
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("drossfront.root.profile.1")).finished[0].victory),method);
    await page.waitForFunction(()=>{
      const canvas=document.querySelector(".victory-film canvas");
      return canvas?.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data.some(n=>n>0);
    });
    if(runner!=="corpo")await page.keyboard.press("Escape");
    await scene.waitFor({state:"detached"});
    await page.locator(".end-illustration").waitFor();
    assert.equal(await page.locator(".end-copy strong").textContent(),title);
    assert.equal(await page.locator(".end-illustration .term,.toast").count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.PREVIEW_DIR && runner==="biohacker")
      await page.screenshot({path:process.env.PREVIEW_DIR+"/win-"+method+".png",fullPage:true});
    await click("replayincident");
    await scene.waitFor();
    assert.equal(await scene.locator("h2").textContent(),title);
    await scene.locator("button").click();
    await scene.waitFor({state:"detached"});
    if(runner==="corpo"){
      await page.reload();
      await click("resume");
      await page.locator(".debrief").waitFor();
      assert.equal(await page.locator(".end-copy strong").textContent(),title);
      assert.equal(await scene.count(),0);
      await click("registry");
      await page.locator('[data-a="rewardtab"][data-v="4"]').click();
      assert.equal(await page.locator(".history-stats summary").textContent(),title);
    }
    await page.close();
    console.log(runner,method,title);
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
