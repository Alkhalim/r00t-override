import test from "node:test";
import { perform, tracks } from "../src/score.ts";
import assert from "node:assert/strict";
import { Director } from "../src/director.ts";
import { createGame, selectRoute, routeOptions, enqueue, execute } from "../src/engine.ts";
import { snapshot, queueForecast } from "../src/queue-forecast.ts";

function fight() {
  const g = createGame("corpo",42);
  selectRoute(g,routeOptions(g)[0].id);
  return g;
}

test("a forecast is silent and only the played frame cues the gate", () => {
  const d = new Director(), g = fight();
  d.sync(g);
  const opening = d.frame(0);
  assert.equal(opening.mode, "probe");
  const crack = g.deck.find(c => c.id === "crack" && g.hand.includes(c.uid));
  assert.ok(enqueue(g,crack.uid,"gate"));
  queueForecast(g);
  for (let i=0; i<10; i++) d.sync(structuredClone(g));
  assert.deepEqual(d.frame(1), {...opening,modeBar:1});
  const after = structuredClone(g);
  execute(after, state => d.sync({...g,...snapshot(state)}));
  d.sync(after);
  assert.equal(d.frame(1).moment,"none");
  const accent = d.frame(2);
  assert.equal(accent.mode,"engage");
  assert.equal(accent.modeBar,0);
  assert.equal(accent.focus,"gate");
  assert.equal(accent.moment,"lock");
  assert.deepEqual(d.frame(2), accent);
  assert.equal(d.frame(3).moment,"none");
});

test("extended planning moves out of the intro without fake danger or accents", () => {
  const d = new Director(), g = fight();
  d.sync(g);
  assert.equal(d.frame(0).mode,"probe");
  assert.equal(d.frame(3).modeBar,3);
  assert.equal(d.frame(4).mode,"engage");
  assert.deepEqual(d.frame(60), { mode:"engage", modeBar:56, focus:"even", progress:0, moment:"none" });
});

test("changes of strategy, repairs, reinforcements, strongest cue per bar", () => {
  const d = new Director(), g = fight();
  d.sync(g);
  g.foes[0].hp -= 2;
  d.sync(g);
  assert.equal(d.frame(0).focus,"attack");
  assert.equal(d.frame(0).moment,"hit");
  g.gate -= 3;
  d.sync(g);
  assert.equal(d.frame(1).focus,"gate");
  g.gate += 1;
  g.foes.push({...g.foes[0],uid:999,hp:9});
  d.sync(g);
  assert.equal(d.frame(2).moment,"none");
  g.foes[0].hp = -3;
  d.sync(g);
  g.foes[1].hp -= 1;
  d.sync(g);
  assert.equal(d.frame(3).moment,"kill");
  assert.equal(d.frame(3).focus,"attack");
  assert.equal(d.frame(4).moment,"none");
  g.foes[1].hp = 0;
  g.pings++;
  d.sync(g);
  assert.equal(d.frame(5).moment,"ping");
  assert.equal(d.frame(5).progress,1);
});

test("danger reacts immediately and recovery has hysteresis", () => {
  const d = new Director(), g = fight();
  d.sync(g);
  g.strain = 14;
  d.sync(g);
  assert.equal(d.frame(1).mode,"danger");
  g.strain = 13;
  d.sync(g);
  assert.equal(d.frame(4).mode,"danger");
  assert.equal(d.frame(4).moment,"recover");
  g.strain = 11;
  d.sync(g);
  assert.equal(d.frame(5).mode,"engage");
  g.pings = 2;
  d.sync(g);
  assert.equal(d.frame(6).mode,"danger");
  g.pings = 1;
  d.sync(g);
  assert.equal(d.frame(7).mode,"danger");
  assert.equal(d.frame(8).mode,"engage");
});

test("resume uses current progress, repairs do not immediately drop the finale", () => {
  const d = new Director(), g = fight();
  g.cycle = 4;
  g.pings = 2;
  g.gate = 1;
  const before = structuredClone(g);
  d.sync(g);
  assert.equal(d.frame(0).mode,"finish");
  assert.equal(d.frame(0).moment,"none");
  assert.deepEqual(g,before);
  g.gate = 2;
  d.sync(g);
  assert.equal(d.frame(2).mode,"finish");
  g.gate = 3;
  d.sync(g);
  assert.equal(d.frame(3).mode,"danger");
});

test("no pending accents leak across encounters, menu or a fresh run", () => {
  const d = new Director(), g = fight();
  d.sync(g);
  g.foes[0].hp = 0;
  d.sync(g);
  d.sync({...fight(),depth:1});
  assert.equal(d.frame(4).moment,"none");
  d.sync({...g,depth:1});
  d.sync(undefined);
  assert.equal(d.frame(5).moment,"none");
  d.sync(fight());
  assert.equal(d.frame(0).mode,"probe");
  d.sync(g);
  d.sync({...g,phase:"route"});
  assert.equal(d.frame(1).moment,"none");
});

// Exercise long encounters past their first returns. Test the actual
// orchestration so a dead branch can't pass by changing a track label.

function phrase(id,mode,focus,bars=48){
  const events=[];
  for(let index=0;index<bars;index++){
    const record=type=>(part,t,...args)=>{
      if(!(t>=0 && t<16) || args.some(n=>typeof n==="number"&&!Number.isFinite(n)))
        assert.fail(`${id} bar ${index} ${type} ${part} at ${t}`);
      events.push([index,type,part,t,...args]);
    };
    perform({
      ...tracks[id],id,index,mode,modeBar:index,focus,progress:.45,moment:"none",
      strain:.42,trace:.33,note:record("note"),kit:record("kit"),
      wide:record("wide"),seat:record("seat"),breathe:()=>{}
    });
  }
  return events;
}

test("all combat arrangements react to strategy and danger over the same timeline",()=>{
  for(const [id,t] of Object.entries(tracks)){
    if(!t.weight)continue;
    const assault=phrase(id,"engage","attack");
    const gate=phrase(id,"engage","gate");
    const crisis=phrase(id,"danger","attack");
    const finish=phrase(id,"finish","attack");
    const signature=events=>JSON.stringify(events.map(e=>e.slice(0,5)));
    assert.notEqual(signature(assault),signature(gate),id+" strategy");
    assert.notEqual(signature(assault),signature(crisis),id+" danger");
    assert.notEqual(signature(crisis),signature(finish),id+" finish");
  }
});

test("replaying the same opening preserves its phrasing",()=>{
  for(const id of Object.keys(tracks)){
    assert.deepEqual(phrase(id,"probe","even",4),phrase(id,"probe","even",4));
  }
});

