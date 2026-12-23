import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createGame,routeOptions,applyEvent,takeClear} from "../src/engine.ts";
import {jobs,classJob} from "../src/jobs.ts";
import {emptyProfile} from "../src/progression.ts";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
  page.on("pageerror",err=>errors.push(err.message));
  page.setDefaultTimeout(5800);
  await page.addInitScript(()=>{
    const next=sessionStorage.getItem("next");
    if(next) localStorage.setItem("drossfront.root.run.2",next);
  });
  await page.goto(url);
  const resume=async g=>{
    await page.evaluate(({g,p})=>{
      sessionStorage.setItem("next",JSON.stringify(g));
      localStorage.setItem("drossfront.root.profile.1",JSON.stringify(p));
    },{g,p:{...emptyProfile(),layers:{corpo:40,biohacker:40,underground:40,specops:40}}});
    await page.reload();
    await page.locator('[data-a="resume"]').first().click();
  };
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  for (const [i,j] of jobs.entries()){
    if(i===4)await page.setViewportSize({width:390,height:844});
    let seed=1;
    while(seed<100 && classJob(j.runner,seed)!==j)seed++;
    const g=createGame(j.runner,seed);
    Object.assign(g,{depth:1,phase:"clear",cash:10,strain:4,pings:1,trace:2});
    assert.ok(takeClear(g,null));
    await resume(g);
    const art=page.locator(".interrupt-art img");
    await art.waitFor();
    assert.ok((await art.getAttribute("src")).endsWith(j.id+".webp"));
    await art.evaluate(el=>el.decode());
    await fit();
    const pick=j.choices[0];
    assert.ok((await page.locator(".job-contact").first().innerText()).includes(pick.contact));
    if(process.env.PREVIEW_DIR && i===1)await page.waitForTimeout(1000);
    if(process.env.PREVIEW_DIR && i===1)await page.screenshot({path:process.env.PREVIEW_DIR+"/job.png"});
    await page.locator('[data-a="event"][data-v="'+pick.op+'"]').click();
    await page.locator(".system-route").waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("drossfront.root.run.2")).jobChoice),pick.op);
    assert.ok(applyEvent(g,pick.op));
    g.depth=3;
    g.nodeId=routeOptions(g)[0].id;
    Object.assign(g,{phase:"clear",lastPay:4,gate:0,cycle:3});
    await resume(g);
    const report=page.locator(".incoming-report");
    await report.waitFor();
    assert.equal(await report.locator("p").textContent(),"“"+pick.message+"”");
    assert.ok((await report.locator("small").innerText()).includes(pick.contact));
    await fit();
    if(process.env.PREVIEW_DIR && i===1)await page.waitForTimeout(1000);
    if(process.env.PREVIEW_DIR && i===1)await page.screenshot({path:process.env.PREVIEW_DIR+"/john.png"});
    g.depth=4;
    assert.ok(takeClear(g,null));
    await resume(g);
    await page.locator('[data-a="inspectnode"][data-v="service-5-contact"]').first().click();
    await page.locator('[data-a="service"][data-v="contact"]').click();
    const state=await page.evaluate(()=>JSON.parse(localStorage.getItem("drossfront.root.run.2")));
    assert.equal(state.backup,pick.backup);
    assert.equal(state.cash,g.cash-3);
    await fit();
  }
  assert.deepEqual(errors,[]);
  console.log("8 jobs, 4 classes, post-miniboss reports and workshop purchases verified at desktop and mobile widths.");
} finally {await browser.close()}
