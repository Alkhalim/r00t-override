import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {emptyProfile} from "../src/progression.ts";
import {createGame, selectRoute} from "../src/engine.ts";
import {looks} from "../src/wardrobe.ts";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const key="drossfront.root.profile.1";
try {
  const page=await browser.newPage({viewport:{width:1250,height:800},reducedMotion:"no-preference"});
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.setDefaultTimeout(5000);
  await page.goto(process.env.RUN_URL||new URL("../index.html",import.meta.url).href);
  const stage=page.locator(".directory .portrait-stage");
  const pick=(a,v)=>page.locator('.directory [data-a="'+a+'"][data-v="'+v+'"]').click();
  const shot=async(name,el)=>{if(process.env.PREVIEW_DIR)await el.screenshot({path:process.env.PREVIEW_DIR+"/"+name+".png"})};
  await pick("trylook",1);
  assert.equal(await stage.locator(".cipher").count(),1);
  assert.equal(await stage.locator("video").count(),0);
  const layers=Object.fromEntries(Object.keys(looks).map(id=>[id,30]));
  await page.evaluate(([k,p])=>localStorage.setItem(k,JSON.stringify(p)),[key,{...emptyProfile(),layers}]);
  await page.reload();
  await page.evaluate(()=>{
    window.picks=[];
    new MutationObserver(list=>{
      for(const m of list) if(m.target.dataset.pose) window.picks.push(m.target.dataset.pose);
    }).observe(document.body,{subtree:true,attributes:true,attributeFilter:["data-pose"]});
  });
  for(const [id,cast] of Object.entries(looks)){
    await pick("runner",id);
    for(const [i,[name]] of cast.entries()){
      if(i){
        await page.evaluate(()=>window.picks=[]);
        await pick("trylook",i);
      }
      await stage.locator(".reacting").waitFor();
      assert.equal(await stage.locator(".look-name strong").textContent(),name);
      const img=stage.locator("video.on-air");
      const clip=await img.evaluate(v=>[v.src,v.paused,v.loop,v.videoWidth]);
      assert.ok(clip[0].endsWith("/art/runners/motion/"+id+"-"+i+"-steady-greet.webm"),clip[0]);
      assert.deepEqual(clip.slice(1,3),[false,false]);
      assert.ok(clip[3]>300);
      if(id==="corpo" && i===3){
        const frame=await img.elementHandle();
        await pick("wear",i);
        assert.ok(await frame.evaluate(el=>el.isConnected),"Confirm keeps the preview");
        await stage.locator(".reacting").waitFor();
        await page.waitForTimeout(660);
        assert.ok(await frame.evaluate(v=>v.currentTime>0 && !v.paused));
        await shot("reply",stage);
        await stage.locator(".reacting").waitFor({state:"detached"});
        const picks=await page.evaluate(()=>window.picks);
        assert.deepEqual(picks,["greet"],"Single acknowledgement");
        await stage.locator('video.on-air[data-clip="idle"]').waitFor();
        assert.ok(await img.evaluate(v=>v.loop && !v.paused));
      }
    }
  }
  await page.locator('[data-a="registry"]').first().click();
  const panel=page.locator("#overlay");
  await panel.locator('[data-a="rewardrunner"][data-v="specops"]').click();
  await panel.locator(".portrait-stage .reacting").waitFor();
  await panel.locator('[data-a="trylook"][data-v="2"]').click();
  await panel.locator('.portrait-stage video.on-air[data-clip="greet"][src$="specops-2-steady-greet.webm"]').waitFor();
  assert.equal(await panel.locator(".look-name strong").textContent(),looks.specops[2][0]);
  await panel.locator('[data-a="wear"]').click();
  await panel.locator(".portrait-stage .reacting").waitFor();
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:375,height:720});
  await pick("runner","underground");
  await stage.locator(".reacting").waitFor();
  await page.waitForTimeout(780);
  assert.ok(await stage.evaluate(el=>{
    const caption=el.querySelector(".look-name small");
    return caption.getBoundingClientRect().right<=el.getBoundingClientRect().right &&
      caption.scrollWidth<=caption.clientWidth+1;
  }),"Fit reaction caption on a narrow portrait");
  await shot("mobile",stage);
  await page.emulateMedia({reducedMotion:"reduce"});
  await pick("trylook",2);
  assert.equal(await stage.locator(".reacting").count(),0);
  assert.equal(await stage.locator("video").count(),0);
  const g=createGame("underground",731);
  selectRoute(g,"bell-buoy");
  g.foes.push({...g.foes[0],uid:g.nextId++});
  g.hand=["harness","badsector","smoke","knightfork","discharge"].map(id=>{
    const c={uid:g.nextId++,id,up:false};
    g.deck.push(c);
    return c.uid;
  });
  await page.evaluate(g=>localStorage.setItem("drossfront.root.run.2",JSON.stringify(g)),g);
  await page.reload();
  await page.locator('[data-a="resume"]').first().click();
  const hand=page.locator(".hand");
  await hand.waitFor();
  for (const width of [375,1024,1440]){
    await page.setViewportSize({width,height:800});
    await page.waitForTimeout(150);
    const clipped=await hand.locator(".card-copy p").evaluateAll(els=>els.filter(p=>
      p.getBoundingClientRect().bottom>p.closest(".pcard").querySelector(".card-foot").getBoundingClientRect().top+1
      ||p.scrollWidth>p.clientWidth+1).map(p=>p.textContent.slice(0,22)));
    assert.deepEqual(clipped,[], "Clipped at "+width+" "+clipped);
    assert.ok(await hand.locator(".roll-badge").evaluate(el=>{
      const a=el.getBoundingClientRect(), b=el.parentElement.querySelector(".card-origin").getBoundingClientRect();
      return a.top>=b.bottom || a.bottom<=b.top || a.left>=b.right || a.right<=b.left;
    }),"Keep roll and class separate at "+width);
    if(width===375)await shot("hand",hand);
  }
  const jam=hand.locator('[data-term="Gate jam"]').first();
  await jam.hover();
  await page.locator("#rule-tip").waitFor();
  assert.match(await page.locator("#rule-tip").innerText(),/half the locks/);
  await hand.locator('[data-term="Low roll"]').first().hover();
  assert.match(await page.locator("#rule-tip").innerText(),/minimum on execution/);
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.evaluate(()=>{
    const animate=Element.prototype.animate;
    window.ack=[];
    Element.prototype.animate=function(frames,timing) {
      if(timing?.id==="daemon-acknowledgement") window.ack.push([this.closest(".foe")?.dataset.foe??"inspect",timing.iterations??1]);
      return animate.call(this,frames,timing);
    };
  });
  await page.locator(".foe").first().click();
  await page.locator('#overlay [data-a="close"]').first().click();
  await hand.locator(".pcard").nth(1).click();
  await page.locator('.foe.targetable').last().click();
  await page.waitForTimeout(700);
  assert.deepEqual(await page.evaluate(()=>window.ack),[["inspect",1],[String(g.foes[1].uid),1]]);
  assert.deepEqual(errors,[]);
  console.log("Verified 16 runner reactions, locked and reduced-motion previews, card fit, and rule tips.");
} finally {
  await browser.close();
}

