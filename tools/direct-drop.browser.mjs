import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createGame,selectRoute} from "../src/engine.ts";
import {emptyProfile} from "../src/progression.ts";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const errors=[];
try {
  for (const touch of [false,true]) {
    const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1366,height:768},
      hasTouch:touch,isMobile:touch,reducedMotion:touch?"reduce":"no-preference"});
    page.setDefaultTimeout(5000);
    page.on("pageerror",err=>errors.push(err.message));
    const game=createGame("corpo",731);
    selectRoute(game,"bell-buoy");
    game.deck=["crack","jab","mask","lever","brace"].map((id,i)=>({id,uid:i+101,up:false}));
    game.hand=game.deck.map(c=>c.uid);
    game.draw=[]; game.discard=[];
    const key="drossfront.root.run.2";
    await page.addInitScript(({key,game,p})=>{
      localStorage.setItem(key,JSON.stringify(game));
      localStorage.setItem("drossfront.root.profile.1",JSON.stringify(p));
      window.routes=[];
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(...args) {
        const name=this.src.split("/").pop();
        if(["aim.ogg","to-gate.ogg","to-daemon.ogg"].includes(name))window.routes.push(name);
        return play.apply(this,args);
      };
      window.chips=0;
      new MutationObserver(list=>{
        for(const m of list)for(const el of m.addedNodes)
          if(el.classList?.contains("program-chip"))window.chips++;
      }).observe(document,{subtree:true,childList:true});
    },{key,game,p:emptyProfile()});
    const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).queue,key);
    await page.goto(process.env.RUN_URL||new URL("../index.html",import.meta.url).href);
    await page.locator('[data-a="resume"]').first().click();
    await page.locator(".hand").waitFor();
    await page.waitForTimeout(740);
    const cdp=await page.context().newCDPSession(page);
    async function drag(uid,dest,valid=true,cancel=false) {
      const center=async sel=>{
        const b=await page.locator(sel).first().boundingBox();
        return {x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)};
      };
      const a=await center('[data-hand-uid="'+uid+'"] .card-art'),z=await center(dest);
      if(touch){
        await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[a]});
        await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[z]});
      }else{
        await page.mouse.move(a.x,a.y);
        await page.mouse.down();
        await page.mouse.move(z.x,z.y,{steps:8});
      }
      await page.locator(".carrying").waitFor();
      if (uid === 101) {
        const marks = await page.locator(".foe.drop-ready .daemon-stage, .gate.drop-ready").evaluateAll(nodes =>
          nodes.map(n => getComputedStyle(n, "::after").backgroundSize));
        assert.equal(marks.length, game.foes.length + 1);
        assert.ok(marks.every(size => size === marks[0] && size.includes("12px 2px")));
      } else if (uid === 102) assert.equal(await page.locator(".gate.drop-ready").count(), 0);
      assert.equal(await page.locator(".drop-aim").count(),Number(valid));
      if(valid && !cancel) {
        const label=await page.locator(".drag-chip > span").textContent();
        assert.match(label,uid===101?/lock opened/i:uid===102?/damage/i:/Mask/i);
        assert.equal((await read()).length,uid-101,"Preview must not commit the card");
      }
      if(uid===101&&!cancel&&process.env.PREVIEW_DIR) {
        await page.waitForTimeout(180);
        await page.screenshot({path:process.env.PREVIEW_DIR+"/target"+(touch?"phone":"desk")+".png"});
      }
      if(touch)await cdp.send("Input.dispatchTouchEvent",{type:cancel?"touchCancel":"touchEnd",touchPoints:[]});
      else {
        if(cancel)await page.keyboard.press("Escape");
        await page.mouse.up();
      }
      await page.locator(".drag-chip").waitFor({state:"detached"});
      assert.equal(await page.locator(".drop-aim,.drop-ready,.carrying").count(),0);
    }
    await drag(101,".gate",true,true);
    await drag(102,".gate",false);
    assert.deepEqual(await read(),[]);
    assert.deepEqual(await page.evaluate(()=>window.routes),[]);
    await drag(101,".gate");
    await drag(102,".foe");
    await drag(103,".runner-pane");
    assert.deepEqual(await read(),[{uid:101,target:"gate"},{uid:102,target:game.foes[0].uid},{uid:103,target:"self"}]);
    assert.deepEqual(await page.evaluate(()=>window.routes),["to-gate.ogg","to-daemon.ogg"]);
    assert.equal(await page.evaluate(()=>window.chips),0,"Duplicated flight after drop");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    // Free a slot, then confirm the click path uses the same sound as a drag.
    const crack=page.locator('.hand [data-hand-uid="101"]');
    await crack.click();
    await crack.click();
    await page.locator(".foe.targetable").first().hover();
    await page.locator(".gate.targetable").click();
    assert.deepEqual(await page.evaluate(()=>window.routes),
      ["to-gate.ogg","to-daemon.ogg","aim.ogg","to-gate.ogg"]);
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Direct mouse and touch targets, invalid drops, cancellation, single transfers and mobile width passed.");
} finally { await browser.close(); }
