import {counts,cueLists,refrains,outro,pulse} from './sync.js';
const ink='#100b28',white='#fffaec',pink='#ff498b',red='#ff405e',cyan='#51f7ed',lemon='#ffe545',lilac='#b5a2ff';
const clients=[
 ['ART DIRECTION','CLAIRE MOREAU','corpo-0','CORPO  /  COLOUR APPROVAL',lemon],
 ['PIRATE BROADCAST','INÈS VIDAL','underground-0','UNDERGROUND  /  SIGNAL THEFT',pink],
 ['STUNT COORDINATION','MARC KERN','specops-0','SPEC OPS  /  HEAVY LIFTING',cyan],
 ['PRACTICAL EFFECTS','LOU BELLON','biohacker-0','BIOHACKER  /  LIVE CULTURES',lilac],
 ['CUSTOMER RESEARCH','JANUS','janus','BOTH FACES OF THE BRAND',cyan],
 ['VOCAL ARRANGEMENT','RED CHOIR','choir','THREE VOICES  /  ONE ACCOUNT',red],
 ['LIGHTING','GLASS FURNACE','furnace','KEEP AWAY FROM DIRECT HEAT',lemon],
 ['EXECUTIVE PRODUCER','CROWN INDEX','crown','EVERY SALE IS FINAL',pink],
 ['UNAUTHORIZED EDIT','JOHN RUNNER','corpo-3','THANKS FOR THE BACKDOOR',lemon],
 ['HEAD OF SECURITY','BLACK PYLON','pylon','NO REFUNDS  /  NO EXCEPTIONS',lilac]
];
const {sin,cos,PI,min,max,floor}=Math;
const clamp=x=>max(0,min(1,x)),ease=x=>1-(1-clamp(x))**3;
export async function createTitles(canvas){
 const c=canvas.getContext('2d');
 const art=await Promise.all(clients.map(async([,,id])=>{
  const im=new Image();
  im.src='/art/'+(id.endsWith('-0')?id.slice(0,-2):id.includes('-')?'runners/'+id+'-steady':'daemons/mesh/'+id)+'.webp';
  await im.decode();return im;
 }));
 function transform(x,y,angle,fn,scale=1){c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);fn();c.restore()}
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function type(str,x,y,sz,width,col=white,poster=true,stroke=0){
  c.font=poster?sz+'px Poster':'bold '+sz+'px Consolas';
  const sw=min(1,width/c.measureText(str).width);
  c.save();c.translate(x,y);c.scale(sw,1);c.lineJoin='round';
  c.textAlign='center';c.textBaseline='middle';
  if(stroke){c.lineWidth=stroke;c.strokeStyle=ink;c.strokeText(str,0,0)}
  c.fillStyle=col;c.fillText(str,0,0);c.restore();
 }
 function badge(str,x,y,w,col=cyan,bg=ink,h=38){
  rect(x-w*.5,y-h*.5,w,h,bg);type(str,x,y+1,h*.54,w-21,col,false)
 }
 function big(str,x,y,size,width,tint=cyan){
  const g=c.createLinearGradient(0,y-size*.5,0,y+size*.5);
  g.addColorStop(0,white);g.addColorStop(.53,tint);g.addColorStop(.54,tint);g.addColorStop(1,white);
  type(str,x+5,y+size*.066,size,width,pink,true,size*.124);
  type(str,x,y,size,width,g,true,size*.069);
 }
 function pointer(x,y,s){
  transform(x,y,-.21,()=>{
    const p=new Path2D('M0 0 L0 74 L18 58 L31 86 L45 79 L32 53 L60 53Z');
    c.lineWidth=7;c.strokeStyle=ink;c.stroke(p);c.fillStyle=white;c.fill(p);rect(8,21,6,26,pink);
  },s);
 }
 function brackets(x,y,w,h,col){
  for(const a of [-1,1])for(const d of [-1,1]){
    rect(x+a*w,y+d*h,-32*a,-4*d,col);rect(x+a*w,y+d*h,-4*a,-32*d,col);
  }
 }
 function credit(i,s,hit){
  const [role,name,,job,col]=clients[i],side=s.side;
  const enter=ease(s.dt/.29),d=(1-enter)*700*side;
  const im=art[i],x=640+side*337;
  transform(x+d,0,0,()=>{
   c.save();c.beginPath();c.moveTo(-side*254,-30);c.lineTo(side*370,-30);c.lineTo(side*370,750);c.lineTo(-side*373,750);c.closePath();c.clip();
   const g=c.createLinearGradient(0,0,0,666);
   g.addColorStop(0,ink);g.addColorStop(.57,col);g.addColorStop(1,ink);
   rect(-385,0,770,720,g);
   for(let j=0;j<20;j++)rect(-379,20+32*j,760,1,'#ffffff25');
   c.save();c.globalAlpha=.16;type(String(i===8?10:i===9?'09':'0'+(i+1)),0,268,512,570,white);c.restore();
   const scale=min(617/im.width,501/im.height)*(1+.12*s.u+.007*hit);
   const w=im.width*scale,h=im.height*scale;
   transform(-side*11,289+16*(1-s.u),-.045*side+.09*s.u*side,()=>{
     c.shadowColor=ink;c.shadowBlur=21;c.shadowOffsetY=12;
     c.drawImage(im,-w/2,-h/2,w,h);
   });
   const shade=c.createLinearGradient(0,350,0,681);
   shade.addColorStop(0,'#09061800');shade.addColorStop(.68,'#090618f8');shade.addColorStop(1,'#090618');
   rect(-383,350,766,380,shade);
   c.restore();
   transform(-side*260,0,.151*side,()=>{
    rect(-8,-100,16,910,ink);rect(-4,-100,8,925,col);
    for(let j=0;j<10;j++)rect(-13,-40+j*90+s.u*90,26,12,col);
   });
   transform(0,545+(1-ease((s.dt-.065)/.28))*306,-.041,()=>{
    badge(role,0,-94,Math.max(223,role.length*15+36),ink,col,42);
    type(name,0,-10,87,527,white,true,6);
    rect(-238,53,476,2,col);
    type(job,0,84,21,512,col,false);
   });
  });
 }
 function focus(text,t,w=431){
  const a=274+sin(t*4)*10;
  brackets(640,350,a+37,a,cyan);
  rect(342,128+(t*.62%1)*416,596,2,'#53ffefab');
  badge(text,640,649,w);
 }
 return function paint(t,b,hit,s){
  c.save();c.scale(canvas.width/1280,canvas.height/720);c.clearRect(0,0,1280,720);
  const {label,u,dt,pass}=s;
  const pop=1+.04*hit;
  const side=s.side;
  if(s.credit!=null)credit(s.credit,s,hit);
  // Each word arrives at its own onset. The graphic grows from a readable
  // starting size instead of appearing several frames into the syllable.
  const word=(time,str,x,y,sz,width,col=white,angle=0)=>{
    if(t<time)return;
    const k=clamp((t-time)/.21);
    transform(x,y+7*(1-k)**4,angle,()=>big(str,0,0,sz,width,col),1+.105*Math.sin(Math.PI*k)*(1-k)-.08*(1-k)**5);
  };
  const echoes=(times,str,col)=>{
    for(let i=0;i<times.length;i++){
     const x=640+(i-(times.length-1)/2)*302;
     word(times[i],str,x,583,120,266,col,.066*(i-1));
    }
  };
  // Three interference cuts on the bridge stutters reveal the operator.
  if(t>=110.525&&t<111.755){
    const l=[110.525,110.875,111.225],n=l.findLastIndex(i=>t>=i);
    const k=clamp((t-l[n])/.128),cx=482+(n+ease(k))*85;
    c.save();c.beginPath();c.moveTo(0,0);c.lineTo(cx+93,0);c.lineTo(cx-93,720);c.lineTo(0,720);c.clip();
    rect(0,0,1280,720,ink);
    const artw=art[0].width/art[0].height;
    const h=761+(.8-u)*117;
    for(let i=0;i<36;i++){
      const y=i*20;
      const shift=(1-k)*67*sin(i*31.89+15*n);
      const sy=(y+h-720)*art[0].height/h;
      c.drawImage(art[0],0,sy,art[0].width,21*art[0].height/h,302+shift-h*artw/2,y,h*artw,21);
    }
    for(let i=0;i<90;i++)rect(0,i*8,800,1,'#11112238');
    badge('CLAIRE MOREAU   /   AUDIT 09',217,615,364,ink,lemon,44);
    c.restore();
    transform(cx,360,.253,()=>rect(-5,-482,10,964,lemon));
  }
  switch(label){
   case 'boot':
    badge('MERIDIAN   /   COMMERCIAL BREAK',640,626,438,cyan);
    for(let j=0;j<29;j++)rect(423+j*15,653,12,7,j<29*u?pink:'#392445');
    break;
   case 'ready':{
    const j=[1.2,1.56,1.735].findLastIndex(x=>x<=t);
    word([1.2,1.56,1.735][j],['READY','SET','GO!'][j],640,561,112,628,lemon,-.083);break;
   }
   case 'logo':
    transform(338-(1-ease(dt/.31))*690,339,-.094,()=>{
     badge('MERIDIAN   +   CHANNEL 09',0,-209,365,ink,lemon);
     big('R00T',0,-76,202,524,white);
     big('OVERRIDE',0,91,131,540,cyan);
     badge('MAKE-BELIEVE CREDITS',0,210,356,white);
    },.95+.06*u);
    break;
   case 'title':
    transform(939+(1-ease(dt/.28))*690,341,-.081,()=>{
     badge('MIMI.EXE   /   SMILE CLUB',0,-158,346,ink,cyan);
     big('KAWAII',0,-23,174,537,pink);
     for(let j=0;j<3;j++)word([6.055,6.42,6.78][j],'BUY',(j-1)*182,140,98,155,j===1?cyan:lemon);
    },pop);break;
   case 'heart':case 'star':{
    const cues=cueLists.build[pass],i=label==='heart'?0:3;
    transform(640+side*350,357,-.09,()=>{
     badge(t>=cues[i+1]?'ONE MORE':'ONE',0,-115,234,ink,white,51);
     word(cues[i+2],label.toUpperCase(),0,1,145,459,pass?red:lemon);
     if(pass&&t>=cues[i+2])badge('COST    /    1 MEMORY',0,126,287,pink);
    },.87+.13*ease(dt/.14));break;
   }
   case 'count':{
    const timing=counts[pass],j=timing.findLastIndex(x=>x<=t),col=pass?red:cyan;
    c.save();c.globalAlpha=.54;rect(0,0,1280,720,ink);c.restore();
    for(let i=0;i<60;i++)transform(640,360,i*PI/30,()=>rect(-2,-266,4,i%5?11:35,i<60*(1-u)?col:ink));
    word(timing[j],['3','2','1','LET’S','POP!'][j],640,361,j>2?174:322,742,col,-.078);
    if(j===4){
     const radius=202+245*ease((t-timing[4])/.58);
     c.save();c.globalAlpha=clamp(1-(t-timing[4])/.52);c.lineWidth=7;c.strokeStyle=col;
     c.beginPath();c.arc(640,360,radius,0,PI*2);c.stroke();c.restore();
    }
    break;
   }
   case 'buy':echoes(refrains[pass][s.final?'again':'buy'],'BUY',pass===1?red:pass===2?cyan:lemon);break;
   case 'quick':echoes(refrains[pass].quick,'QUICK',white);break;
   case 'pop':echoes(refrains[pass].pop,'BOP',pass===1?red:lemon);break;
   case 'high':{
     const a=refrains[pass].high;
     for(let j=0;j<4;j++)word(a[j],'HIGH',j%2?1095:185,j<2?524:175,87,242,j<2?lemon:cyan,(j%2?.15:-.15));
     break;
   }
   case 'la':{
    const a=refrains[pass].la;
    for(let j=0;j<6;j++)if(t-a[j]<.83)word(a[j],'LA',j%2?1095:185,486-(j%3)*138,117,185,j%2?cyan:lemon,j%2?.12:-.12);
    break;
   }
   case 'click':case 'hack':{
    const control=label==='hack',timing=refrains[pass].click;
    const clicks=timing.filter(x=>x<=t).length;
    transform(943,346,-.055,()=>{
     if(!control&&clicks===0){
       word(refrains[pass].kawaii,'KAWAII',0,-65,127,463,white);
       word(refrains[pass].kawaii+.7,'KAWAII',0,79,127,463,pink);
     }else{
      const press=pulse(t,timing)*24;
      badge(control?'C. MOREAU   /   DEBT LEDGER':pass?'MERIDIAN   /   TRACKING':'MIMI.EXE    /    CHECKOUT',0,-93,416,cyan);
      rect(-219,-60,438,158,ink);rect(-205,-48+press,410,119,control?cyan:pass?red:lemon);
      type(control?clicks===3?'RELEASED':'VOID DEBT?':'CLICK!',0,11+press,80,376,ink);
      for(let j=0;j<3;j++)rect(-198+j*135,108,124,11,j<clicks?white:ink);
      pointer(91+23*cos(b),34+press,1.2-press/200);
     }
    },.96+.04*ease(dt/.195));break;
   }
   case 'release':
    if(u>.49)badge('TOWER NINE    /    PAID IN FULL',640,623,491,ink,cyan,50);break;
   case 'target':case 'tracked':
    brackets(640,361,353,263,red);
    badge('●  REC     /     MESH '+(label==='target'?'09':'12'),218,60,283,red);
    badge(['TRACED','FLAGGED','SOLD'][min(2,floor(u*3))],640,632,236,ink,red,48);
    rect(43,114+(t%1)*474,1194,3,'#ff31537d');break;
   case 'cry':focus(dt<1.4?'SMILE RECOGNITION    99.9%':pass===2?'TEAR DETECTED    /    NO CHARGE':'TEAR DETECTED    /    1 CREDIT',t);break;
   case 'repeat':
    word(111.755,'SAY',339,562,106,291,red,-.04);
    word(111.925,'IT',563,562,106,131,white,-.04);
    word(112.105,'AGAIN',844,562,106,404,red,-.04);break;
   case 'again':case 'then':{
    const then=label==='then';
    word(then?114.56:113.165,'HAPPY',423,608,103,444,white,-.03);
    word(then?115.09:113.68,then?'THEN?':'NOW?',865,608,103,346,then?cyan:red,-.03);break;
   }
   case 'bye':echoes(outro[pass],pass===2?'BYE':'BUY',pass===2?lemon:cyan);break;
   case 'thanks':
    transform(347,355,-.073,()=>{
     word(147.195,'THANK',-93,-66,104,323,white);
     word(147.54,'YOU',178,-66,104,189,white);
     word(147.91,'BYE!',0,95,170,458,pink);
    });break;
   case 'end':
    transform(640,534,0,()=>{
     big('R00T OVERRIDE',0,0,122,926,cyan);
     type('S P E C I A L   T H A N K S     /     Y O U',0,112,23,786,lemon,false);
    });break;
  }
  c.restore();
 };
}
