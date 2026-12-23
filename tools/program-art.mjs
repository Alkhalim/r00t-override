// Layered program emblems. Rebuild with Node and Playwright from the project root.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { EFFECTS } from "../src/effect-art.ts";
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true});
const page = await browser.newPage();
const ink="#100f1c", ivory="#ffdfaa";
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
const group=(tf,s)=>'<g transform="'+tf+'">'+s+'</g>';
const path=(d,c="url(#metal)",w=6)=>'<path d="'+d+'" stroke="'+ink+'" stroke-width="'+w+'" fill="'+c+'"/>';
const ring=(x,y,r,c="url(#metal)",w=6)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+ink+'" stroke-width="'+w+'" fill="'+c+'"/>';
const wire=(d,c,w)=>'<path fill="none" stroke="'+c+'" stroke-width="'+w+'" d="'+d+'"/>';
const screw=(x,y)=>ring(x,y,7,ivory,3)+wire('M'+(x-3)+' '+(y+3)+'l6 -6',ink,3);
const plate=(x,y,w,h,r=17)=>group('translate('+x+' '+y+')',path('M0 '+r+'L'+r+' 0H'+(w-r)+'L'+w+' '+r+'V'+(h-r)+'L'+(w-r)+' '+h+'H'+r+'L0 '+(h-r)+'Z'));
const fins=(x,y,n)=>group('translate('+x+' '+y+')',repeat(n,i=>path('M'+(i*14)+' 0h8l-8 17h-8Z',ink,1)));
const disc=(x,y,r)=>ring(x,y,r)+ring(x,y,r-12,ink)+repeat(18,i=>group('rotate('+i*20+' '+x+' '+y+')',path('M'+(x-4)+' '+(y-r+10)+'h8v13h-8Z',ivory,2)))+ring(x,y,r-27);
const core=(x,y,r)=>ring(x,y,r,"url(#light)")+ring(x,y,r*.64,"none",3)+ring(x-r*.22,y-r*.25,r*.19,"#fff4dd",0);
const cable=d=>wire(d,ink,29)+wire(d,"url(#metal)",18)+wire(d,"#fce5cc",3);
const led=d=>wire(d,ink,25)+wire(d,"url(#light)",16)+wire(d,"#fff8df",3);
const panel=()=>plate(65,49,350,193)+plate(78,61,324,169)+screw(95,79)+screw(385,79)+screw(95,212)+screw(385,212)+fins(193,207,8);
const shapes={
 scratchpad:[panel()+plate(113,81,254,109)+repeat(8,i=>plate(121+30*i,92,25,87,6)),
 damage(240,136,led("M97 145H150L177 96 205 171 240 136 277 151 311 111 330 145H390"))],
 crossfade:[panel()+repeat(2,i=>plate(118,88+i*63,245,40)+wire("M133 "+(108+i*63)+"h214",ink,11)),
 locks(183,108,plate(157,74,52,68,6)+core(183,108,19)),
 mask(306,171,plate(280,137,52,68,6)+core(306,171,19))],
 jackpot:[plate(62,41,320,221)+plate(78,74,287,145)+repeat(3,i=>plate(92+89*i,87,81,119,9))+cable("M380 193L420 157V90")+screw(81,61)+fins(161,229,12),
 locks(221,116,core(420,73,28)+repeat(3,i=>group("translate("+i*89+" 0)",path("M104 108H163V131L132 188H108L141 131H104Z","url(#light)",4))))],
 dubplate:[plate(82,51,316,190)+disc(201,144,133)+repeat(4,i=>ring(201,144,79+i*7,'none',2))+cable("M360 104V160L297 213"),
 damage(201,144,core(201,144,60)),buffer(354,95,core(354,95,33)+led("M307 206L283 225"))],
 breachpin:[path("M24 161L93 113H279L323 69H379L451 140 378 218H312L264 183H98Z")+plate(109,93,150,110)+fins(133,113,8)+disc(347,143,80),
 damage(152,161,led("M47 161H267")),fault(347,143,core(347,143,46))],
 keyscope:[path("M151 105H442L421 151H385V195H343V157H297V195H268L210 167H151Z")+disc(140,145,116)+fins(270,110,10),
 locks(140,145,core(140,145,66)+led("M209 143H395"))],
 baffle:[repeat(3,i=>group("translate("+i*84+" 0)",path("M58 91L151 28 233 83 210 198 139 264 75 188Z")+fins(102,88,6))),
 mask(121,155,led("M90 105L121 155 140 145")),buffer(315,152,path("M256 104L319 63 367 99 348 185 310 225 270 177Z","url(#light)")+core(315,152,31))],
 relaytap:[cable("M55 221Q31 114 142 154T328 129T428 61")+plate(68,71,141,148)+plate(261,67,139,145)+fins(100,185,6)+fins(291,84,6),
 locks(137,134,core(137,134,49)),mask(330,151,core(330,151,47))],
 nullvector:[path("M17 145L347 22 295 91 446 145 295 198 347 270Z")+path("M90 145L305 70 252 145 305 219Z",ink)+disc(345,145,73),
 damage(182,145,path("M55 145L268 110 236 145 268 180Z","url(#light)")),fault(345,145,core(345,145,42))],
 deadbolt:[plate(24,92,432,106)+plate(135,41,210,212)+plate(149,56,182,182)+screw(168,76)+screw(312,218)+disc(240,145,76),
 locks(240,145,core(240,145,43)),buffer(84,145,led("M46 145H119")),mask(394,145,led("M363 145H433"))],
 membrane:[repeat(6,i=>group("rotate("+60*i+" 240 145)",path("M240 143L185 53 239 12 293 45 300 119Z")+screw(240,39)))+disc(240,145,91),
 buffer(240,145,core(240,145,55)),mask(240,55,repeat(6,i=>group("rotate("+60*i+" 240 145)",led("M215 61L240 55 265 61"))))],
 vector:[repeat(5,i=>group("rotate("+72*i+" 220 145)",cable("M220 139Q143 61 227 24")+screw(227,24)))+disc(220,145,92),
 corruption(220,145,core(220,145,54)),buffer(357,146,led("M337 70Q378 145 337 222")+led("M381 49Q434 145 381 243"))],
 genehook:[cable("M89 74C18 253 242 294 244 140Q247 46 411 81")+disc(237,151,65)+path("M334 39L439 73 370 160 374 106Z")+plate(58,41,62,69),
 locks(236,151,core(236,151,33)+led("M84 91Q36 216 160 234"))],
 pulsekey:[path("M177 78H427L455 125 416 179H386V213H325V175H196Z")+disc(143,145,113)+fins(294,91,9),
 locks(143,145,core(143,145,62)),recovery(335,135,led("M234 135H280L300 109 316 159 335 135H407"))],
 symbiont:[cable("M104 110C177 -35 353 329 382 162")+cable("M105 155C168 324 362 -53 382 118")+disc(137,145,96)+disc(343,145,96),
 corruption(137,145,core(137,145,63)),recovery(343,145,core(343,145,63)+wire("M315 145h56M343 117v56",ink,14))],
 helix:[repeat(11,i=>wire("M"+(65+i*35)+" "+(145-86*Math.cos(i*.63))+"V"+(145+86*Math.cos(i*.63)),ink,17)+wire("M"+(65+i*35)+" "+(145-86*Math.cos(i*.63))+"V"+(145+86*Math.cos(i*.63)),ivory,9))+cable("M48 54C189 54 242 239 422 239")+cable("M48 239C189 239 242 54 422 54"),
 locks(240,145,core(240,145,37)+core(48,54,24)+core(422,239,24)+core(48,239,24)+core(422,54,24))]
};
function damage(x,y,s){return ["damage",x,y,s]}
function mask(x,y,s){return ["mask",x,y,s]}
function buffer(x,y,s){return ["buffer",x,y,s]}
function locks(x,y,s){return ["locks",x,y,s]}
function recovery(x,y,s){return ["recovery",x,y,s]}
function corruption(x,y,s){return ["corruption",x,y,s]}
function fault(x,y,s){return ["fault",x,y,s]}

const metal = '<linearGradient id="metal" x2="28%" y2="100%">'+
  ['0:#fff4d6','17:#ffe1b3','18:#b89581','34:#d3b99f','35:#595262','54:#383142','68:#1e1d30','74:#5e5263','92:#403447','93:#edb879'].map(t=>'<stop offset="'+t.split(':')[0]+'%" stop-color="'+t.split(':')[1]+'"/>').join("")+'</linearGradient>';
const result={};
for(const [id,[body,...pieces]] of Object.entries(shapes)){
  const parts={};
  const paint=pieces.map(([effect,x,y,art])=>{
    parts[effect]=[x,y];
    const c=EFFECTS[effect].color;
    return '<defs><linearGradient id="'+effect+'" x2="30%" y2="100%"><stop stop-color="#fff5da"/><stop offset=".23" stop-color="'+c+'"/><stop offset=".74" stop-color="'+c+'"/><stop offset="1" stop-color="#231c34"/></linearGradient></defs>'+art.replaceAll("url(#light)","url(#"+effect+")");
  });
  result[id]={size:[480,290],parts};
  for(let i=-1;i<paint.length;i++){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="290" stroke-linejoin="bevel" stroke-linecap="square"><defs>'+metal+'</defs>'+(i<0?body+paint.join(""):paint[i])+'</svg>';
    const data=await page.evaluate(async src=>{
      const img=new Image();
      img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(src);
      await img.decode();
      const c=document.createElement("canvas");
      c.width=480;c.height=290;
      c.getContext("2d").drawImage(img,0,0);
      return c.toDataURL("image/webp",.96).split(",")[1];
    },svg);
    writeFileSync("art/cards/mesh/"+(i<0?id:"emitters/"+id+"-"+pieces[i][0])+".webp",Buffer.from(data,"base64"));
  }
}
await browser.close();
for(const [id,drawing] of Object.entries(result)) console.log("  "+id+": "+JSON.stringify(drawing)+",");
