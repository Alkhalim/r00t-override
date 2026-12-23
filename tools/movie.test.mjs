import test from "node:test";
import assert from "node:assert/strict";
import {clock,cut} from "./mv/edit.js";
import {beatPulse,cuePulse,counts,refrains} from "./mv/sync.js";

test("the lens and dancer height stay continuous across musical hits",()=>{
  for(const fps of [30,60]){
    let prev;
    for(let i=0;i<Math.round(152.64*fps);i++){
      const t=i/fps, b=clock(t);
      const cur=cut(t,b,Math.max(beatPulse(b),.60*cuePulse(t)));
      assert.ok(cur.cam.every(Number.isFinite));
      if(prev && prev.start===cur.start){
        // Exclude actual cuts. Check movement in angular units per second.
        assert.ok(Math.abs(cur.cam[6]-prev.cam[6])*fps<24,"lens at "+t);
        assert.ok(Math.abs(cur.cam[7]-prev.cam[7])*fps<.45,"roll at "+t);
        assert.ok(Math.abs((cur.rise||0)-(prev.rise||0))*fps<3,"height at "+t);
      }
      prev=cur;
    }
  }
});

test("beat envelopes peak on the syllable without a hard attack",()=>{
  for(const t of [...counts.flat(),...refrains.flatMap(r=>[...r.buy,...r.click,...r.quick])]){
    assert.equal(cuePulse(t),1);
    assert.ok(cuePulse(t-.001)>.99);
    assert.ok(cuePulse(t+.001)>.99);
  }
  assert.equal(beatPulse(4),1);
  assert.ok(beatPulse(3.999)>.99);
});

