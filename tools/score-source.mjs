import {stripTypeScriptTypes} from "node:module";
import {readFileSync} from "node:fs";

// Inject the real modules into a blank OfflineAudioContext test page.
export function scoreSource() {
  const read=name=>stripTypeScriptTypes(readFileSync(new URL("../src/"+name+".ts",import.meta.url),"utf8"))
    .replace(/^import .*?;\s*$/gm,"").replaceAll("export ","");
  return [["stage","seatPlayers"],["root-score","rootEncounter"],["mesh-score","meshEncounter"],["after-hours","afterHours"]]
    .map(([name,fn])=>"const "+fn+"=(()=>{"+read(name)+"\nreturn "+fn+"})()\n")
    .join(";")+read("score");
}
