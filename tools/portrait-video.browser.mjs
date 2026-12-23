import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createGame,selectRoute,enqueue} from "../src/engine.ts";
import {emptyProfile} from "../src/progression.ts";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
const errors=[];
try {
  const states=["steady","tense","strained","critical","redline"];
  for (const [i,strain] of [4,8,12,15].entries()) {
    const page=await browser.newPage({viewport:{width:1180,height:800}});
    page.setDefaultTimeout(10000);
    page.on("pageerror",err=>errors.push(err.message));
    const g=createGame("corpo",731);
    selectRoute(g,"bell-buoy");
    g.character=i;
    g.strain=strain;
    g.gate=3;
    const c={uid:g.nextId++,id:"bloodkey",up:false};
    g.deck.push(c);
    g.hand=[c.uid];
    assert.ok(enqueue(g,c.uid,"gate"));
    await page.addInitScript(({g,p})=>{
      localStorage.setItem("drossfront.root.run.2",JSON.stringify(g));
      localStorage.setItem("drossfront.root.profile.1",JSON.stringify(p));
      localStorage.setItem("r00t.pace","0");
      window.reactions=[];
      document.addEventListener("playing",e=>{
        if(e.target.matches(".runner-pane video"))window.reactions.push(e.target.src.split("/").pop());
      },true);
    },{g,p:{...emptyProfile(),layers:{corpo:30}}});
    await page.goto(url);
    await page.locator('[data-a="resume"]').first().click();
    const movie=page.locator(".runner-pane video.on-air");
    await movie.waitFor();
    assert.ok((await movie.getAttribute("src")).endsWith("corpo-"+i+"-"+states[i]+"-idle.webm"));
    if(i===0) {
      await movie.evaluate(v=>{v.currentTime=v.duration-.25;});
      await page.waitForFunction(()=>document.querySelector(".runner-pane video.on-air").currentTime<.75);
    }
    await page.locator('[data-a="execute"]').first().click();
    await page.locator('#app[data-screen="clear"]').waitFor();
    const seen=await page.evaluate(()=>window.reactions);
    const prefix="corpo-"+i+"-"+states[i+1];
    assert.ok(seen.includes(prefix+"-lift.webm"),seen.join(", "));
    assert.ok(!seen.some(f=>!f.includes(states[i+1])&&f.includes("lift")),seen.join(", "));
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Verified WebM looping and strain-specific video changes across all four thresholds.");
} finally { await browser.close(); }
