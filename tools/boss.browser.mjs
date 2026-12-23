import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { createGame, applyEdit, routeOptions, selectRoute } from "../src/engine.ts";
import { FOES } from "../src/content.ts";
import { emptyProfile } from "../src/progression.ts";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined, headless:true});
const url=process.env.RUN_URL||new URL("../index.html",import.meta.url).href;
const errors=[];
try {
 for(const width of [1366,390]) {
  const page=await browser.newPage({viewport:{width,height:width===390?844:768}});
  page.setDefaultTimeout(5000);
  page.on("pageerror", e=>errors.push(e.message));
  async function shot(id) {
    if(process.env.PREVIEW_DIR) await page.screenshot({path:process.env.PREVIEW_DIR+"/boss"+id+width+".png",fullPage:true});
  }
  await page.addInitScript(()=>{
    const next=sessionStorage.getItem("next");
    if(next) localStorage.setItem("drossfront.root.run.2",next);
  });
  await page.goto(url);
  await page.addLocatorHandler(page.locator("dialog.decryption"),async dialog=>{
    while (await dialog.isVisible()) await dialog.locator("button.primary").click();
  });
  async function resume(g) {
    await page.evaluate(([game,p])=>{
      localStorage.setItem("drossfront.root.profile.1",JSON.stringify(p));
      sessionStorage.setItem("next",JSON.stringify(game));
    },[g,emptyProfile()]);
    await page.reload();
    await page.locator("[data-a=resume]").click();
    await page.locator("#app[data-screen="+g.phase+"]").waitFor();
  }
  for(const [mini,root] of [["arbiter","pylon"],["undertow","choir"],["pendulum","crown"],["votive","furnace"],["clamp","janus"],["vise",null],["purger",null]]){
    for (const depth of [3,5]) {
      const id=depth===3?mini:root;
      if (!id) continue;
      const g=createGame("corpo",731);
      Object.assign(g,{depth,miniBoss:mini,finalBoss:root});
      if (["votive","janus","purger"].includes(id)) {g.strain=4;g.trace=2;}
      if (["clamp","furnace"].includes(id)) g.gear.push("ceramic");
      const route=id==="purger" ? routeOptions(g).find(n=>n.vault) : routeOptions(g)[0];
      if (id==="arbiter"||id==="choir") {
        await resume(g);
        await page.waitForTimeout(450);
        await shot(id+"map");
        assert.ok((await page.locator("#app").innerText()).toLowerCase().includes(FOES[id].name.toLowerCase()),id+" missing from map");
      }
      assert.ok(selectRoute(g,route.id));
      if(width===1366 && (id==="arbiter"||id==="choir")) {
        assert.equal(g.phase,"edit");
        const refit = structuredClone(g);
        refit.refit={step:"draft"};
        for (let i=0;i<depth-1;i++) refit.deck.push({...refit.deck[i],uid:refit.nextId++});
        refit.deck[0].up=true;
        refit.freePatches=1;
        await resume(refit);
        await page.locator("[data-a=offer]").first().click();
        await page.locator("[data-a=install]").click();
        if (depth===5) await page.locator("[data-a=choosepatch]").first().click();
        await page.locator(".boss-arrival").waitFor();
        await shot(id+"intro");
        await page.locator(".boss-arrival").waitFor({state:"detached"});
      }
      assert.ok(applyEdit(g,"pass"));
      assert.equal(g.foes[0].id,id);
      await resume(g);
      await page.locator(".threat-band").waitFor();
      await page.waitForTimeout(540);
      await shot(id);
      assert.equal(await page.locator(".boss-arrival").count(),0);
      assert.equal(await page.locator("[data-chief-rank]").count(),1);
      assert.ok((await page.locator(".threat-band").textContent()).includes(FOES[id].name));
      const info=await page.evaluate(()=>({
        spill:document.documentElement.scrollWidth-innerWidth,
        clipped:Array.from(document.querySelectorAll(".foe .enemy-metrics,.threat-band")).filter(el=>el.scrollWidth>el.clientWidth+3).map(el=>el.innerText),
        missing:[...document.querySelectorAll(".opponents img")].filter(el=>!el.naturalWidth).map(el=>el.src)
      }));
      if(info.clipped.length) console.log(width,id,info.clipped);
      assert.ok(info.spill<=1,id+" overflow by "+info.spill);
      assert.deepEqual(info.missing,[]);
      assert.deepEqual(info.clipped,[]);
      for (const foe of g.foes) {
        const button=page.locator('[data-foe="'+foe.uid+'"]');
        assert.equal(await button.getAttribute("data-family"),FOES[foe.id].family);
        assert.equal(await button.locator(".family-mark").count(),1);
      }
      if(id==="purger") {
        assert.match(await page.locator("[data-chief-rank] .intent").textContent(),/Purge 3/);
        await page.locator("[data-chief-rank]").click();
        await page.locator(".family-note").first().waitFor();
        assert.match(await page.locator(".family-note").first().textContent(),/Siphon/);
        await shot("inspect");
        await page.keyboard.press("Escape");
      }
      if (width===1366 && (id==="arbiter"||id==="pylon")) {
        // Connect with an almost-open gate. Force one real execution and
        // check both the end screen and the permanent profile update.
        g.gate=1;
        g.foes.forEach(f=>{f.hp=1; f.buffer=0;});
        const card=g.deck.find(c=>c.id==="crack");
        g.hand=[card.uid];
        g.queue=[{uid:card.uid,target:"gate"}];
        await resume(g);
        await page.locator("[data-a=execute]").click();
        await page.locator(".boss-discovery").waitFor({timeout:11000});
        const next=id==="arbiter"?"undertow":"choir";
        assert.ok((await page.locator(".boss-discovery").textContent()).includes(FOES[next].name));
        const meta=await page.evaluate(()=>JSON.parse(localStorage.getItem("drossfront.root.profile.1")));
        assert.ok(meta.defeated.includes(id));
        await shot(id+"clear");
      }
    }
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log("Verified twelve encounters at desktop and mobile widths.");
} finally { await browser.close(); }
