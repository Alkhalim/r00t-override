import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createGame,selectRoute,enqueue} from "../src/engine.ts";
import {emptyProfile} from "../src/progression.ts";
import {FOES} from "../src/content.ts";

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const errors=[];
const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
const previews=process.env.PREVIEW_DIR;
const motions=new Set();
async function board(ids,ready=false) {
  const page=await browser.newPage({viewport:{width:1366,height:810}});
  page.on("pageerror",err=>errors.push(err.message));
  page.setDefaultTimeout(7500);
  const g=createGame("underground",731);
  selectRoute(g,"bell-buoy");
  g.gear=[];g.mask=0;g.buffer=0;
  g.foes=ids.map((id,i)=>({...g.foes[0],uid:g.nextId++,id,hp:FOES[id].hp,max:FOES[id].hp,
    ...(i===0?{fault:2,rot:1}:i===1?{buffer:3,plate:1}:{})}));
  g.hand=["loopdeck","sideband","repeat",ready?"overprint":"crack","badsector"].map(id=>{
    const c={uid:g.nextId++,id,up:false};
    g.deck.push(c);
    return c.uid;
  });
  if(ready) assert.ok(enqueue(g,g.hand[0],"self"));
  await page.addInitScript(({g,p})=>{
    localStorage.setItem("drossfront.root.run.2",JSON.stringify(g));
    localStorage.setItem("drossfront.root.profile.1",JSON.stringify(p));
    localStorage.setItem("r00t.pace","0");
  },{g,p:{...emptyProfile(),layers:{underground:30}}});
  await page.goto(url);
  await page.locator("[data-a=resume]").first().click();
  await page.locator(".runner-pane .look-art").waitFor();
  await page.waitForTimeout(720);
  const models=page.locator(".daemon-carrier");
  for(const name of await models.evaluateAll(ns=>ns.map(n=>getComputedStyle(n).animationName))){
    assert.notEqual(name,"none");
    motions.add(name);
  }
  return {page,g};
}
async function shot(page,key){
  if(previews) await page.screenshot({path:previews+"/"+key+".png"});
}
try{
  const {page}=await board(["sentry","uplink","spooler"]);
  const foes=page.locator(".foe");
  for(const k of ["rot","fault","plate","buffer"]) {
    assert.ok(await page.locator('.model-mark[data-mark="'+k+'"]').isVisible(),k);
  }
  await foes.first().hover();
  assert.equal(await page.locator('[data-res="strain"][data-aim=certain]').count(),1);
  await foes.nth(1).focus();
  assert.equal(await page.locator('[data-res="strain"][data-aim]').count(),0);
  assert.equal(await page.locator('[data-res="trace"][data-aim=certain]').count(),1);
  await shot(page,"signals");
  await foes.last().hover();
  assert.equal(await foes.first().locator('.enemy-metrics[data-aim]').count(),1);
  await page.locator(".hand").hover();
  assert.equal(await page.locator('[data-aim]').count(),0);
  await page.setViewportSize({width:390,height:844});
  await foes.nth(1).hover();
  assert.equal(await page.locator('[data-res="trace"][data-aim=certain]').count(),1);
  await shot(page,"signals-mobile");
  await page.emulateMedia({reducedMotion:"reduce"});
  assert.equal(await page.locator(".daemon-carrier").first().evaluate(n=>getComputedStyle(n).animationName),"none");
  await page.close();

  const {page:p,g:x}=await board(["coil","leech","bulwark"],true);
  const card=i=>p.locator('[data-hand-uid="'+x.hand[i]+'"]');
  assert.match(await card(1).getAttribute("class"),/chain-ready/);
  assert.doesNotMatch(await card(2).getAttribute("class"),/chain-ready/);
  assert.match(await card(3).getAttribute("class"),/chain-ready/);
  await shot(p,"ready");
  await card(3).locator('[data-term="Driver"]').hover();
  await p.waitForFunction(()=>document.querySelector("#rule-tip")?.innerText.includes("Queue this card directly"));
  await card(3).click();
  const overprint=p.locator('[data-queue-uid="'+x.hand[3]+'"]');
  assert.equal(await overprint.getAttribute("data-linked-to"),String(x.hand[0]));
  await overprint.locator('[data-a="pop"]').click();
  await card(1).locator('[data-term="Driver"]').hover();
  await p.waitForFunction(()=>document.querySelector("#rule-tip")?.innerText.includes("newly installed Driver"));
  await p.mouse.move(0,0);
  for(const width of [390,880,1366]) {
    await p.setViewportSize({width,height:810});
    assert.ok(await card(1).evaluate(el=>{
      const footer=el.querySelector(".card-foot");
      return footer.scrollWidth<=footer.clientWidth+1 &&
        el.querySelector(".card-copy p").getBoundingClientRect().bottom<=footer.getBoundingClientRect().top+1;
    }),"Sideband text and chain marker at "+width);
  }
  await card(1).click();
  await p.locator(".foe.targetable").first().click();
  const linked=p.locator('[data-queue-uid="'+x.hand[1]+'"]');
  assert.equal(await linked.getAttribute("data-linked-to"),String(x.hand[0]));
  assert.match(await card(2).getAttribute("class"),/chain-ready/);
  await p.locator(".foe").nth(1).hover();
  assert.equal(await p.locator('[data-res="strain"][data-aim]').count(),1);
  await p.evaluate(()=>{
    window.hits=[];
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(frames,timing){
      if(timing?.id==="recoil") window.hits.push(this.closest(".foe").dataset.foe);
      return animate.call(this,frames,timing);
    };
  });
  await p.locator('[data-a="execute"]').first().click();
  await p.waitForFunction(()=>window.hits.length>0);
  assert.equal(await p.evaluate(()=>window.hits[0]),String(x.foes[0].uid));
  await p.waitForFunction(()=>document.querySelector('.foe [data-mark="fault"]')?.dataset.stacks==="1");
  await p.locator('[data-a="skipfx"]').first().click();
  await p.close();
  assert.deepEqual(errors,[]);
  assert.equal(motions.size,5);
  console.log("Five family loops, visible status layers, resource and ally hover, keyboard focus, Driver links, recoil and Fault consumption passed.");
} finally { await browser.close(); }

