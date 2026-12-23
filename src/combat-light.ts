import type { Family } from "./content.ts";
import { FAMILIES } from "./daemon-families.ts";
import { EFFECTS, type Effect } from "./effect-art.ts";

type Point = { x: number; y: number };
type Site = Point & { width: number; height: number };
type Ink = CanvasRenderingContext2D;
type Draw = (c: Ink, progress: number) => void;
export type Hit = { amount: number; killed: boolean };
const tau = Math.PI * 2;
const out = (x: number) => 1 - (1 - x) ** 3;
const white = "#fff9ec";

// One transparent light pass per execution. No timers, idle loop, or game RNG.
// Keep the SVG routes as a fallback for browsers without a 2D context.
export function combatLight(layer: Element, fast: boolean) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ink = ctx;
  canvas.className = "combat-light";
  canvas.setAttribute("aria-hidden", "true");
  layer.before(canvas);
  layer.classList.add("with-light");
  let frame = 0, width = 0, height = 0;
  let shots: { start: number; life: number; draw: Draw }[] = [];
  function paint() {
    frame = 0;
    const now = performance.now();
    if (width !== innerWidth || height !== innerHeight) {
      width = innerWidth;
      height = innerHeight;
      const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(3200000 / (width * height)));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ink.setTransform(dpr, 0, 0, dpr, 0, 0);
      ink.globalCompositeOperation = "lighter";
    }
    ink.clearRect(0, 0, width, height);
    shots = shots.filter(({ start, life, draw }) => {
      const t = (now - start) / life;
      if (t >= 1) return false;
      ink.save();
      draw(ink, t);
      ink.restore();
      return true;
    });
    // Callouts can stack and move as a multi-effect card resolves. Cut
    // through the additive light only where the actual readouts sit.
    document.querySelectorAll(".fx-float").forEach(tag => {
      const rect = tag.getBoundingClientRect();
      ink.clearRect(rect.left, rect.top, rect.width, rect.height);
    });
    if (shots.length) frame = requestAnimationFrame(paint);
  }
  function play(life: number, draw: Draw) {
    shots.push({ start: performance.now(), life: fast ? life / 2 : life, draw });
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function send(path: SVGPathElement, color: string, foil: boolean) {
    // Sample the actual route once at equal distances. Both rails follow
    // the local normal, including on steep and right-to-left transmissions.
    const length = path.getTotalLength();
    if (length < 8) return;
    const steps = Math.min(120, Math.max(32, Math.ceil(length / 6)));
    const points = Array.from({length: steps + 1}, (_, i) =>
      path.getPointAtLength(length * i / steps));
    const ribbon = Math.min(.38, 158 / length);
    const sample = (u: number) => {
      const k = Math.max(0, Math.min(1, u)) * steps;
      const i = Math.min(steps - 1, Math.floor(k));
      const a = points[i], b = points[i+1];
      const dx = b.x - a.x, dy = b.y - a.y;
      return { x: a.x + dx*(k-i), y: a.y + dy*(k-i), angle: Math.atan2(dy,dx) };
    };
    play(245, (c,t) => {
      const head = sample(t);
      const pulse = Math.sin(Math.PI * t);
      const source = points[0];
      if (t < .56) flare(c, source, color, 41, 1 - t/.56);
      const end = points[steps];
      glow(c, end.x, end.y, 13 + 36*t, color, .58*t*t);
      const wake = Array.from({length: 21}, (_,i) => sample(t - ribbon*i/20));
      // Tapered hot core, luminous sheath, and braided data strands.
      for (const [size, ink, alpha] of [[11,color,.12],[5,color,.63],[1.8,white,.95]] as const) {
        c.fillStyle = ink;
        c.globalAlpha = alpha;
        c.beginPath();
        for (const sign of [-1,1]) {
          for (let k=0;k<=20;k++) {
            const i = sign === -1 ? k : 20-k;
            const p = wake[i], r = sign * size * (1-i/20);
            c.lineTo(p.x - Math.sin(p.angle)*r, p.y + Math.cos(p.angle)*r);
          }
        }
        c.fill();
      }
      for (const sign of [-1,1]) {
        c.strokeStyle = foil ? (sign > 0 ? "#70fffa" : "#ff93de") : color;
        c.lineWidth = foil ? 2 : 1.15;
        c.globalAlpha = .8;
        c.beginPath();
        wake.forEach((p,i) => {
          const r = sign * (foil ? 15 : 10) * pulse * Math.sin(i*.155) * Math.sin(t*9-i*.32);
          c.lineTo(p.x - Math.sin(p.angle)*r, p.y + Math.cos(p.angle)*r);
        });
        c.stroke();
      }
      for (let i=1;i<=12;i++) {
        const u = i/13;
        const p = sample(t-ribbon*u*1.6);
        const d = (i%2 ? 1 : -1)*(5+i%4*3) * Math.sin(u*Math.PI);
        c.globalAlpha = pulse*(1-u*.8);
        c.fillStyle = i%3 ? color : white;
        c.fillRect(p.x - Math.sin(p.angle)*d, p.y + Math.cos(p.angle)*d, 2.5, 1.6);
      }
      flare(c, head, color, 25 + pulse*10, .95);
    });
  }
  // Contract the boss seal just before transmission. The intent's own
  // pigment gathers at the emitter, leaving a clear centre for the artwork.
  function charge(el: Element, effect: Effect, ms: number) {
    const rect = el.querySelector(".daemon-display")?.getBoundingClientRect();
    if (!rect) return;
    const root = el.getAttribute("data-chief-rank") === "Root boss";
    const color = EFFECTS[effect].color;
    const r = Math.min(rect.width,rect.height)*.49;
    play(ms,(c,t)=>{
      const x = rect.x+rect.width/2, y = rect.y+rect.height/2;
      c.translate(x,y);
      const a = Math.sin(t*Math.PI);
      const spin = t*t;
      ring(c,r*(1-.38*spin),color,a,spin,root?8:4);
      ring(c,r*(.86-.32*spin),white,a*.63,-spin,3);
      for(let i=0;i<24;i++) {
        c.rotate(tau/24);
        c.globalAlpha = a;
        c.fillStyle = i%3 ? color : white;
        c.fillRect(r*(1-.38*spin),-1,-r*(i%3 ? .05 : .14),2);
      }
    });
  }

  // On a broken seal or the final lock, discharge along the frame rails.
  // Leave the interior free so surviving enemies and their intents stay clear.
  function discharge(el: Element, color: string) {
    const rect = el.closest(".opponents")?.getBoundingClientRect();
    if (!rect) return;
    const from = el.getBoundingClientRect();
    const origin = from.left + from.width/2;
    play(580,(c,t)=>{
      const u = 1-(1-t)**2;
      for(const edge of [rect.top+2,rect.bottom-2]) {
        for(const to of [rect.left,rect.right]) {
          const x = origin+(to-origin)*u;
          const tail = origin+(to-origin)*Math.max(0,u-.33);
          if (Math.abs(x-tail) < 1) continue;
          const ramp = c.createLinearGradient(tail,0,x,0);
          ramp.addColorStop(0,color+"00");
          ramp.addColorStop(.83,color);
          ramp.addColorStop(1,white);
          c.globalAlpha = Math.min(1,(1-t)*3);
          c.fillStyle = ramp;
          c.fillRect(tail,edge-1,x-tail,2);
          c.fillRect(tail,edge-4,x-tail,1);
          flare(c,{x,y:edge},color,21,(1-t)*.94);
        }
      }
    });
  }

  function burst(site: Site, el: Element, effect: Effect, spent: boolean, hit?: Hit) {
    const color = EFFECTS[effect].color;
    const family = el.getAttribute("data-family") as Family | null;
    if (hit?.killed && el.hasAttribute("data-chief-rank")) {
      discharge(el,el.getAttribute("data-chief-rank")==="Root boss" ? "#ff6b52" : "#ffca56");
    }
    const big = !!hit && (hit.killed || hit.amount >= 4);
    const size = family ? Math.max(.58,Math.min(1.38,Math.min(site.width,site.height)/131)) :
      innerWidth < 560 ? .73 : 1;
    const strength = hit?.killed ? 1.52 : big ? 1.24 : hit ? .93 : .68;
    const duration = hit?.killed ? 610 : big ? 485 : 395;
    const salt = site.x*.37 + site.y*.91 + shots.length;
    const stage = el.querySelector(".daemon-stage")?.getBoundingClientRect();
    play(duration, (c,t) => {
      if (stage) {
        c.beginPath();
        c.rect(stage.left,stage.top,stage.width,stage.height);
        c.clip();
      }
      c.translate(site.x, site.y);
      c.scale(size, size);
      if (t < .58) flare(c,{x:0,y:0},color,72*strength,(1-t/.58)**2);
      if (hit) {
        strike(c, t, color, strength, salt);
        if (hit.killed && family) shutdown(c,t,family);
      } else if (effect === "buffer" && family) {
        shield(c,t,color,spent);
      } else if (effect === "locks") {
        tumblers(c,t,color,spent);
      } else if (effect === "corruption" || effect === "fault") {
        circuits(c,t,color,spent);
      } else {
        ring(c, 12 + out(t)*23, color, .65*(1-t), t*1.5, 3);
      }
    });
    // The value changes in the HUD. A larger response belongs to the runner.
    if (!el.matches("[data-res]") || !["buffer","mask","recovery","strain","trace"].includes(effect)) return;
    const art = document.querySelector(".runner-pane .look-art");
    const pane = (art?.querySelector(".portrait-film") ?? art)?.getBoundingClientRect();
    if (!pane?.width || pane.bottom < 0) return;
    const scale = Math.min(pane.width, pane.height)/162;
    play(440, (c,t) => {
      const offset = effect === "buffer" ? .75 : .5;
      c.translate(pane.x+pane.width*offset,pane.y+pane.height*.5);
      c.scale(scale,scale);
      if (effect === "buffer") shield(c,t,color,spent);
      else if (effect === "mask") veil(c,t,color,spent);
      else if (effect === "recovery") mend(c,t,color);
      else if (effect === "strain") strike(c,t,color,.89,salt);
      else if (!spent) scan(c,t,color);
    });
  }
  return { send, burst, charge, discharge, dispose() {
    cancelAnimationFrame(frame);
    shots.length = 0;
    canvas.remove();
  }};
}
export type CombatLight = ReturnType<typeof combatLight>;

function glow(c: Ink, x:number, y:number, radius:number, color:string, alpha:number) {
  const g = c.createRadialGradient(x,y,0,x,y,radius);
  g.addColorStop(0,color);
  g.addColorStop(.24,color+"80");
  g.addColorStop(1,color+"00");
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function flare(c: Ink, p: Point, color:string, r:number, alpha:number) {
  glow(c,p.x,p.y,r,color,alpha*.8);
  c.save();
  c.translate(p.x,p.y);
  c.scale(1,.105);
  glow(c,0,0,r*1.35,color,alpha);
  glow(c,0,0,r*.79,white,alpha);
  c.restore();
  glow(c,p.x,p.y,r*.25,white,alpha);
}

function ring(c: Ink, r:number, color:string, alpha:number, angle:number, parts:number) {
  c.globalAlpha = alpha;
  c.lineWidth = 1.55;
  c.strokeStyle = color;
  for (let i=0;i<parts;i++) {
    const a = angle + tau*i/parts;
    c.beginPath();
    c.arc(0,0,r,a,a+tau*.84/parts);
    c.stroke();
  }
}



// Short hot splinters lead the heavier detritus. Scatter is a function of
// the contact point, so pausing or dropping a frame cannot change a hit.
function strike(c: Ink,t:number,color:string,power:number,salt:number) {
  const fall = (1-t)**1.5;
  c.save();
  c.rotate(-.43);
  c.scale(1,.54);
  ring(c,(13+out(t)*57)*power,color,fall*.86,-t,5);
  ring(c,(8+out(t)*51)*power,white,fall*.51,t,3);
  c.restore();
  for(let i=0;i<24*power;i++) {
    const seed = salt + i*2.39996;
    const spread = Math.sin(i*37.41+salt)*.5+.5;
    const speed = (.59 + spread*.64);
    const f = Math.min(1,t/speed);
    const r = (9 + (28 + spread*54)*out(f))*power;
    const a = i%3 ? seed : -.54 + Math.sin(seed)*.29 + (i%2 ? Math.PI : 0);
    const x = r*Math.cos(a), y = r*Math.sin(a)*.74 + 18*f*f;
    const length = (.24 + spread) * (1-f)**2 * 24*power + .8;
    c.save();
    c.translate(x,y);
    c.rotate(a);
    c.fillStyle = i%5 ? color : white;
    c.globalAlpha = Math.min(1,2*(1-f));
    c.beginPath();
    c.moveTo(-length,0);
    c.lineTo(0,-.8-spread);
    c.lineTo(3,0);
    c.lineTo(0,.8+spread);
    c.fill();
    c.restore();
  }
}

function hex(c:Ink,r:number) {
  c.beginPath();
  for(let side=0;side<6;side++) c.lineTo(r*Math.cos(side*tau/6),r*Math.sin(side*tau/6));
  c.closePath();
}

function shield(c:Ink,t:number,color:string,spent:boolean) {
  // Adjacent cells arrive in a wave from the outer rim. On impact the
  // centre fails first, throwing the plates away with different spin.
  for(let col=-3;col<=3;col++) for(let row=-3;row<=3;row++) {
    const x = col*21, y = (row+(col%2)*.5)*24.25;
    const r = Math.hypot(x,y);
    if (r>72) continue;
    const phase = Math.max(0,Math.min(1,(t-.24*(spent ? r/72 : 1-r/72))/.76));
    if(!phase) continue;
    const scale = spent ? 1 + .58*out(phase) : 1 + .14*(1-out(phase));
    const a = spent ? 1-phase : Math.sin(Math.PI*phase**.68);
    c.save();
    c.translate(x*scale - .003*r*r,y*scale+(spent?22*phase**2:0));
    c.scale(.95 - .00005*r*r,1);
    if (spent) c.rotate(phase*(col+row*.74));
    const radius = spent ? 13*(1-phase) : 13*out(Math.min(1,phase*1.95));
    hex(c,radius);
    c.strokeStyle = color;
    c.fillStyle = color;
    c.globalAlpha = a*.30;
    c.fill();
    c.globalAlpha = a*.78;
    c.lineWidth = 1.45;
    c.stroke();
    if (!spent) glow(c,0,0,19,color,.29*a*a);
    c.beginPath();
    c.moveTo(-radius*.5,-radius*.866);
    c.lineTo(radius*.5,-radius*.866);
    c.strokeStyle = white;
    c.globalAlpha = a*a*.68;
    c.stroke();
    c.restore();
  }
}

function tumblers(c: Ink,t:number,color:string,open:boolean) {
  const d = open ? 1 : -1;
  for(let i=0;i<3;i++) {
    const f = Math.max(0,(t-i*.065)/(1-i*.065));
    const spin = (i%2 ? -1 : 1)*d*out(f);
    const r = 20+7*i+11*(open ? out(f) : 1-out(f));
    ring(c,r,color,Math.sin(Math.PI*Math.sqrt(f)),spin,6);
    for(let j=0;j<12;j++) {
      c.save();
      c.rotate(spin+j*tau/12);
      c.fillStyle = j%2 ? white : color;
      c.globalAlpha = (1-f)*.94;
      c.fillRect(r+2,-1,j%2 ? 2 : 5,2);
      c.restore();
    }
  }
}

function circuits(c:Ink,t:number,color:string,spent:boolean) {
  c.lineWidth = 1.5;
  for(let i=0;i<7;i++) {
    c.save();
    c.rotate(i*tau/7);
    const dir = i%2 ? 1 : -1;
    const x = (spent ? 1-out(t) : out(t))*(34+i%3*10);
    c.strokeStyle = color;
    c.globalAlpha = Math.sin(Math.PI*t**.63);
    c.beginPath();
    c.moveTo(6,0);
    c.lineTo(6+x*.43,0);
    c.lineTo(6+x*.69,dir*x*.26);
    c.lineTo(6+x,dir*x*.26);
    c.stroke();
    c.fillStyle = white;
    c.fillRect(4+x,dir*x*.26-2,4,4);
    glow(c,6+x,dir*x*.26,12,color,c.globalAlpha);
    c.restore();
  }
}

function veil(c:Ink,t:number,color:string,spent:boolean) {
  const p = spent ? 1-out(t) : out(t);
  c.scale(1,.29);
  for (let i=0;i<6;i++) {
    c.save();
    c.translate(0,(i-2.5)*78*p);
    ring(c,58+14*Math.sin(i*.62),color,Math.sin(Math.PI*t**.74),p*3+i*.4,3);
    c.restore();
  }
}

function mend(c:Ink,t:number,color:string) {
  for (let i=0;i<13;i++) {
    const f = (t + i*.27)%1;
    const x = (i*37%122)-61, y = 66 - f*136;
    c.fillStyle = color;
    c.globalAlpha = Math.sin(Math.PI*t)*Math.sin(Math.PI*f);
    c.fillRect(x-4,y-1,8,2);
    c.fillRect(x-1,y-4,2,8);
    glow(c,x,y,12,color,c.globalAlpha*.7);
  }
}

function scan(c:Ink,t:number,color:string) {
  const y = t*136 - 68;
  const w = Math.sqrt(72**2 - y*y);
  const a = Math.sin(t*Math.PI);
  const g = c.createLinearGradient(0,y-33,0,y);
  g.addColorStop(0,color+"00");
  g.addColorStop(1,color+"70");
  c.globalAlpha = a;
  c.fillStyle = g;
  c.fillRect(-w,y-33,2*w,33);
  c.fillStyle = color;
  c.fillRect(-w,y,2*w,1.8);
  flare(c,{x:w,y},color,17,a);
  flare(c,{x:-w,y},color,17,a);
}

// The hit keeps the card's pigment. Only the fragments left behind as
// the shell drops out of the mesh take the daemon family's signature.
function shutdown(c: Ink,t:number,family:Family) {
  const p = Math.max(0,(t-.08)/.92);
  const alpha = Math.sin(Math.PI*p**.73);
  if (!alpha) return;
  const color = FAMILIES[family].color;
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = 1.4;
  for(let i=0;i<16;i++) {
    c.save();
    const a = tau*i/16, r = (34+i*29%64)*out(p);
    c.globalAlpha = alpha;
    if (family==="signal") {
      const x = (i-7.5)*8, y = (i*39%52)-59 + p*(76+i%3*19);
      c.font = "bold 9px monospace";
      for(let j=0;j<6;j++) {
        c.fillStyle = j ? color : white;
        c.globalAlpha = alpha*(1-j/6);
        c.fillText((i*3+j*5+Math.floor(p*14)).toString(16).slice(-1),x,y-j*9);
      }
    } else if (family==="siphon") {
      c.rotate(a + p*2.9);
      c.beginPath();
      c.moveTo(r,0);
      c.quadraticCurveTo(r,30*(1-p),r*p,48*(1-p));
      c.stroke();
      c.fillRect(r-2,-2,4,4);
    } else if (family==="kiln") {
      c.translate(Math.cos(a)*r,Math.sin(a)*r*.62-57*p*p);
      c.rotate(Math.sin(a)*.45);
      c.fillRect(-1,0,2,(1-p)*(8+i%4*4));
      glow(c,0,0,11,color,alpha);
    } else {
      c.translate(Math.cos(a)*r,Math.sin(a)*r*.79+32*p*p);
      c.rotate(i%2 ? p*2 : -p*3);
      hex(c, (1-p)*(8+i%3*4));
      if (family==="archive") {
        c.moveTo(0,0);
        c.lineTo((1-p)*(8+i%3*4),0);
        c.stroke();
        c.translate(0,4);
        c.stroke();
      } else {
        c.stroke();
        c.globalAlpha = alpha*.34;
        c.fill();
      }
    }
    c.restore();
  }
}

