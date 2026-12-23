// Git holds byte ranges of the distribution file. Only the complete MP4
// goes into the static build, so seeking uses normal browser range requests.
import {createHash} from "node:crypto";
import {closeSync,existsSync,mkdirSync,openSync,readFileSync,readSync,renameSync,statSync,writeFileSync} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {fileURLToPath} from "node:url";

const here=dirname(fileURLToPath(import.meta.url));
const dir=join(here,"film-parts");
const manifest=join(dir,"kawaii.json");
const movie=resolve(here,"../../art/video/kawaii-buy-buy-buy.mp4");
const part=i=>join(dir,"kawaii."+String(i).padStart(3,"0"));
const digest=()=>createHash("sha256");

// Limit memory use even for longer videos. All hashing is for file integrity.
function read(file,consume){
 const fd=openSync(file,"r");
 const buffer=Buffer.allocUnsafe(2*1024*1024);
 try{
  for(let n;(n=readSync(fd,buffer))>0;)consume(buffer.subarray(0,n));
 }finally{closeSync(fd)}
}
function pack(source){
 if(!statSync(source).size)throw Error("Empty movie");
 mkdirSync(dir,{recursive:true});
 const sum=digest();
 let parts=0,bytes=0;
 read(source,chunk=>{
  const first=bytes%(96*1024*1024)===0;
  if(first)parts++;
  writeFileSync(part(parts),chunk,{flag:first?"w":"a"});
  bytes+=chunk.length;
  sum.update(chunk);
 });
 writeFileSync(manifest,JSON.stringify({parts,bytes,sha256:sum.digest("hex")},null,2)+"\n");
}

export function prepareMovie(){
 const {parts,bytes,sha256}=JSON.parse(readFileSync(manifest,"utf8"));
 if(existsSync(movie)&&statSync(movie).size===bytes){
  const sum=digest();read(movie,b=>sum.update(b));
  if(sum.digest("hex")===sha256)return;
 }
 mkdirSync(dirname(movie),{recursive:true});
 const tmp=movie+".assembling", sum=digest();
 const out=openSync(tmp,"w");
 try{
  for(let i=1;i<=parts;i++)read(part(i),b=>{sum.update(b);writeFileSync(out,b)});
 }finally{closeSync(out)}
 if(statSync(tmp).size!==bytes||sum.digest("hex")!==sha256)throw Error("Incomplete Kawaii Buy-Buy-Buy film parts");
 renameSync(tmp,movie);
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv[2])pack(process.argv[2]);
 prepareMovie();
}

