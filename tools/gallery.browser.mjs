import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {emptyProfile} from "../src/progression.ts";
import {gallery,incident} from "../src/incidents.ts";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const errors=[];
const meta="drossfront.root.profile.1";
const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
try{
  const page=await browser.newPage({viewport:{width:1280,height:875}});
  page.setDefaultTimeout(5000);
  page.on("pageerror",err=>errors.push(err.message));
  const finished=["corpo","underground","specops","biohacker","corpo","specops"].map((runner,i)=>({
    runner,won:i<4,victory:i<4?i===2?"gate":"offline":undefined,pings:i===4?3:0,
    seed:42+i,ended:i+1,earned:6,nodes:6,rank:0,turns:10,activeMs:20000
  }));
  await page.addInitScript(({meta,profile})=>{
    if(!localStorage.getItem(meta))localStorage.setItem(meta,JSON.stringify(profile));
  },{meta,profile:{...emptyProfile(),finished}});
  const tab=async()=>{
    await page.locator('[data-a="registry"]').first().click();
    await page.locator('[data-a="rewardtab"][data-v="5"]').click();
    await page.locator(".ending-grid").waitFor();
  };
  await page.goto(url);
  await tab();
  const saved=()=>page.evaluate(k=>localStorage.getItem(k),meta);
  const old=await saved();
  assert.equal(JSON.parse(old).endings.length,6);
  assert.equal(await page.locator(".ending-tile.sealed").count(),54);
  assert.equal(await page.locator(".ending-tile.sealed :is(img,button,[data-a])").count(),0);
  assert.ok(!(await page.locator(".ending-gallery").innerHTML()).includes("Fine print"));
  await page.locator(".ending-gallery img").evaluateAll(imgs=>Promise.all(imgs.map(el=>el.decode())));
  const filter=async key=>page.locator('[data-a="galleryfilter"][data-v="'+key+'"]').click();
  const fit=async()=>assert.ok(await page.locator(".dialog-body").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await fit();
  if(process.env.PREVIEW_DIR)await page.screenshot({path:process.env.PREVIEW_DIR+"/gallery.png"});
  for(const [key,n,expected] of [["victory",8,"Last move"],["trace",26,incident(finished[4])[0]],["strain",26,incident(finished[5])[0]]]){
    await filter(key);
    assert.equal(await page.locator(".ending-tile:visible").count(),n);
    const tile=page.locator('[data-a="watchending"]:visible').first();
    await tile.click();
    const scene=page.locator("dialog.incident-film[open]");
    await scene.waitFor();
    assert.equal(await scene.locator("h2").textContent(),expected);
    assert.ok((await scene.locator("p").textContent())===gallery.find(e=>e.scene[0]===expected).scene[1]);
    if(key==="trace")await scene.locator("button").click();
    else await page.keyboard.press("Escape");
    await scene.waitFor({state:"detached"});
    assert.equal(await page.locator(".ending-grid").getAttribute("data-filter"),key);
    assert.ok(await tile.evaluate(el=>document.activeElement===el));
  }
  assert.equal(await saved(),old);
  await page.setViewportSize({width:390,height:844});
  await filter("all");
  await fit();
  if(process.env.PREVIEW_DIR)await page.screenshot({path:process.env.PREVIEW_DIR+"/gallery-mobile.png"});
  await page.evaluate(k=>{
    const p=JSON.parse(localStorage.getItem(k));p.finished=[];localStorage.setItem(k,JSON.stringify(p));
  },meta);
  await page.reload();
  await tab();
  assert.equal(await page.locator('[data-a="watchending"]').count(),6);
  await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({version:1,wins:{},goals:[],credits:0,skin:"stock",finished:[]})),meta);
  await page.reload();
  await tab();
  assert.equal(await page.locator(".ending-tile.sealed").count(),60);
  assert.equal(await page.locator(".ending-gallery img").count(),0);
  await page.evaluate(({meta,ids})=>{
    const p=JSON.parse(localStorage.getItem(meta));
    p.endings=ids;
    localStorage.setItem(meta,JSON.stringify(p));
  },{meta,ids:gallery.map(e=>e.id)});
  await page.reload();
  await tab();
  assert.equal(await page.locator('[data-a="watchending"]').count(),60);
  const last=page.locator('[data-a="watchending"]').last();
  await last.click();
  const film=page.locator("dialog.incident-film[open]");
  await film.waitFor();
  assert.equal(await film.locator("h2").textContent(),gallery.at(-1).scene[0]);
  await page.keyboard.press("Escape");
  await film.waitFor({state:"detached"});
  const pane=page.locator(".dialog-body");
  assert.ok(await pane.evaluate(el=>el.scrollTop>0));
  await filter("victory");
  assert.ok(await pane.evaluate(el=>el.scrollTop===0));
  await fit();
  assert.deepEqual(errors,[]);
  console.log("Gallery verified on desktop and mobile, including migration, filters, encrypted scenes, replays, focus and persistence.");
}finally{await browser.close()}
