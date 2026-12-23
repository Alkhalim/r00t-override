import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {createGame,selectRoute,routeOptions,applyEdit} from "../src/engine.ts";
import {emptyProfile} from "../src/progression.ts";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
const errors=[];
try {
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.on("pageerror",err=>errors.push(err.message));
page.setDefaultTimeout(5000);
const g=createGame("underground",731);
g.depth=5;g.finalBoss="choir";
selectRoute(g,routeOptions(g)[0].id);
assert.ok(applyEdit(g,"pass"));
g.foes.at(-1).hp=1;
g.hand=["loopdeck","sideband","repeat","crack","badsector"].map(id=>{
  const c={uid:g.nextId++,id,up:false};
  g.deck.push(c);
  return c.uid;
});
await page.addInitScript(({g,p})=>{
  localStorage.setItem("drossfront.root.run.2",JSON.stringify(g));
  localStorage.setItem("drossfront.root.profile.1",JSON.stringify(p));
  localStorage.setItem("r00t.pace","1");
},{g,p:{...emptyProfile(),layers:{underground:30}}});
await page.goto(url);
await page.locator("[data-a=resume]").first().click();
await page.locator(".runner-pane .look-art").waitFor();
await page.evaluate(()=>document.fonts.ready);
await page.waitForTimeout(500);
const click=selector=>page.locator(selector).first().click();
const card=i=>click('[data-hand-uid="'+g.hand[i]+'"]');
// Compare layout positions independently of intended transforms (deal, hover, recoil).
const sizes=[[1152,648],[1280,720],[1366,768],[1536,864],[1920,1080],[2560,1440],[1024,768]];
const measure=()=> {
  const box=el=>{
    let x=0,y=0;
    for(let n=el;n;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}
    return [x,y,el.offsetWidth,el.offsetHeight];
  };
  const rects={};
  for(const key of [".topbar",".battle-stats",".ward-row",".opponents",".runner-pane",".foes",".foe:first-child",".foe:first-child .enemy-metrics",".foe:nth-child(2) .enemy-metrics",".gate",".root-live",".watch-live",".console",".queuegrid",".qslot:first-child",".in-row:first-child",".queue-side",".receiver",".utilities",".overload",".hand-title",".hand-title > button",".hand","footer"]){
    const el=document.querySelector(key);
    if(el)rects[key]=box(el);
  }
  const issues=[];
  for(const sel of [".card-copy",".card-foot",".commit",".queue-side",".hand-title",".gate",".opponents",".rig-readout",".enemy-metrics"]){
    for(const n of document.querySelectorAll(sel)) {
      if(n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+2) issues.push([sel,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]);
    }
  }
  for(const card of document.querySelectorAll(".hand .pcard")){
    const header=card.querySelector(".window-title");
    const text=card.querySelector(".card-copy p");
    const foot=card.querySelector(".card-foot");
    if(header.querySelector("strong").offsetHeight>header.offsetHeight+1) issues.push(["name",header.innerText]);
    if(text.offsetTop+text.offsetHeight>foot.offsetTop||foot.offsetTop+foot.offsetHeight>card.clientHeight+1)
      issues.push(["card",header.innerText]);
  }
  if(document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight+1||scrollY)issues.push(["page",document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight,scrollY]);
  return {rects,issues};
};
const expected=new Map(), failures=new Set();
async function verify(action) {
  for(const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    const {rects,issues}=await page.evaluate(measure);
    if(!expected.has(width))expected.set(width,rects);
    const ref=expected.get(width);
    for(const [name,box] of Object.entries(ref)){
      if(box.some((v,i)=>Math.abs(v-rects[name]?.[i])>1)||!rects[name])
        failures.add([width,name,box,"to",rects[name]].join(" "));
    }
    for(const issue of issues)failures.add([width,action,...issue].join(" "));
    if(process.env.PREVIEW_DIR && (width===1280||width===1024) && ["full","deal"].includes(action))
      await page.screenshot({path:process.env.PREVIEW_DIR+"/layout-"+action+width+".png",fullPage:true});
  }
}
await verify("idle");
await card(0);
await verify("driver");
await card(1);
await verify("aim");
await page.locator(".foe.targetable").last().click();
await card(2);
await verify("chain");
await click("[data-a=over]");
await card(3);
const frames = await page.locator(".foe .daemon-stage, .gate").evaluateAll(nodes =>
  nodes.map(node => {
    const frame = getComputedStyle(node, "::after");
    return [node.closest("button").dataset.a, frame.content, frame.backgroundSize];
  }));
assert.ok(frames.length > 1);
for (const [action, content, sizes] of frames) {
  assert.equal(action, "target");
  assert.notEqual(content, "none");
  assert.equal(sizes, frames[0][2]);
  assert.match(sizes, /12px 2px/);
}
await click(".gate.targetable");
await verify("full");
await page.setViewportSize({width:1366,height:768});
await click("[data-a=execute]");
await page.locator("#app.running").waitFor();
await page.waitForTimeout(300);
await verify("playing");
await page.locator("#app:not(.running) .hand").waitFor({timeout:15000});
await page.waitForTimeout(400);
await verify("deal");
assert.equal(await page.locator(".foe").count(),2);
assert.deepEqual([...failures],[]);
console.log("Battle anchors held across "+sizes.length+" sizes during targeting, Driver forecasts, Overload, execution, an escort defeat and the next draw.");
assert.deepEqual(errors,[]);
} finally {await browser.close()}
