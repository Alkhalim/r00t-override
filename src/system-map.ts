import {
  partitionsAt,
  serviceInfo,
  serviceReason,
  serviceOffers,
  stopIndex,
  COMBAT_STOPS,
  SERVICE_NAMES,
  type Game,
} from "./engine.ts";
import { EVENT_ART, GEAR_ART } from "./mesh-art.ts";
import { DAEMON_ART } from "./daemon-emitters.ts";
import { FOES } from "./content.ts";
import { LAYERS, type NodeDef } from "./missions.ts";

// Show the threat exclusive to this branch, even when a boss or escort
// occupies the first position across several choices.
export function routeIcon(n: NodeDef, row: NodeDef[]) {
  return n.foes.find(id => row.every(other => n.id === other.id || !other.foes.includes(id))) ?? n.foes[0];
}

// Each layer shares a routing bus. Every partition can connect to either
// ordinary partition in the next layer, or to the optional vault there.
export function systemMap(g: Game, inspecting: string, lastChoice = "") {
  const rows: NodeDef[][] = [];
  const titles: string[] = [];
  const path: (string | undefined)[] = [];
  const services = new Map<string, { depth: number; id: string }>();
  const current = stopIndex(g);
  LAYERS.forEach((name, depth) => {
    if (SERVICE_NAMES[depth]) {
      titles.push(SERVICE_NAMES[depth]);
      const picked = g.services?.[depth]?.picked;
      path.push(picked ? "service-" + depth + "-" + picked : undefined);
      rows.push(
        serviceOffers(g, depth).map((id) => {
          const key = "service-" + depth + "-" + id;
          services.set(key, { depth, id });
          return {
            id: key,
            name: serviceInfo(g, depth, id).name,
            place: "",
            brief: "",
            gate: 0,
            foes: [],
          };
        }),
      );
    }
    rows.push(partitionsAt(g.seed, depth,g));
    titles.push(depth===3 && g.miniBoss ? "Mini-boss" : depth===5 ? "Root boss" : name);
    path.push(g.path[depth]);
  });
  const origin = rows[current].find(n=>n.id===lastChoice)
    ?? rows[current].find(n=>{
      const offer = services.get(n.id);
      return offer && !serviceReason(g,offer.id);
    }) ?? rows[current][0];
  const selectedDepth = rows.findIndex((row) =>
    row.some((n) => n.id === inspecting),
  );
  const index = selectedDepth < 0 ? current : selectedDepth;
  const selected =
    rows[index].find((n) => n.id === inspecting) ?? origin;
  const service = services.get(selected.id);
  const depth = service?.depth ?? COMBAT_STOPS.indexOf(index);
  // The backbone stays visible. Only the stop being inspected fans out.
  const row = rows[index];
  const here = index === current;
  const rail = titles.map((title,i)=>{
    const combat = COMBAT_STOPS.includes(i);
    const target = i===current ? origin : rows[i].find(n=>n.id===path[i]) ?? rows[i][0];
    const state = i<current ? "visited" : i===current ? "live" : "future";
    const icon = i<current ? "M5 12l5 5 9-10" :
      i===8 ? "M6 11V8a6 6 0 0 1 12 0v3M4 11h16v10H4ZM12 14v4" :
      combat ? "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6ZM8 11h8m-4-4v8" :
      i===1 ? "M4 7q-4 5 0 10M8 9q-3 3 0 6M16 9q3 3 0 6M20 7q4 5 0 10M12 11v9m-3 0h6" :
      i===4 ? "M3 9h18l-3-6H6ZM5 9v12h14V9M9 21v-7h6v7" :
      "M5 5h14v14H5ZM9 9h6v6H9ZM9 1v4m6-4v4M9 19v4m6-4v4M1 9h4m-4 6h4m14-6h4m-4 6h4";
    return `<button class="bus-stop ${state} ${combat?"":"support"}" data-a="inspectstop" data-v="${target.id}" aria-label="Stop ${i+1}, ${title}" aria-pressed="${i===index}" ${i===current?'aria-current="step"':""} title="${title}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg><span>${title}</span></button>`;
  }).join("");
  const choices = row.map(n=>{
    const stop = services.get(n.id);
    const offer = stop && serviceInfo(g,stop.depth,stop.id);
    const art = offer ? (offer.hardware ? GEAR_ART : EVENT_ART)+"/"+offer.art : DAEMON_ART+"/"+routeIcon(n, row);
    const reward = n.vault ? "Bonus card" : n.bonus==="rest" ? "Heal 2 Strain" :
      n.bonus==="bounty" ? "+₠3" : n.hazard ? "Archive patch" : "";
    const unavailable = !!(offer && here && serviceReason(g,stop!.id));
    const stat = path[index]===n.id ? (offer?"✓ Taken":"✓ Cleared") : offer ? (offer.price?"₠ "+offer.price:"Free") :
      (n.gate+Number(g.rank>0))+" locks · "+n.foes.reduce((sum,id)=>sum+FOES[id].hp+g.rank,0)+" Integrity";
    return `<button class="mesh-node ${unavailable?"unavailable":""} ${here?"live":""} ${offer?"service-port":""} ${n.vault?"vault":""}" data-a="inspectnode" data-v="${n.id}" aria-pressed="${selected===n}">
      <img alt="" src="./art/${art}.webp"><span><strong>${n.name}</strong><small>${stat}${reward?`<em>${reward}</em>`:""}</small></span></button>`;
  }).join("");
  const links = [...row.filter(n=>n!==selected),selected].map(n=>{
    const j = row.indexOf(n);
    const y = (j+.5)*100/row.length;
    const d = `M0 ${y}H20L68 50H100`;
    return `<path d="${d}"/>${n===selected?`<path class="active" d="${d}"/><path class="moving" d="${d}"/>`:""}`;
  }).join("");
  const markup = `<nav class="mesh-rail" aria-label="Meridian system architecture">${rail}</nav>
    <section class="mesh-map" aria-label="${titles[index]} choices">
      <div class="branch-heading"><small>${here?"Stop":"Preview"} ${String(index+1).padStart(2,"0")} / 09</small><h1>${titles[index]}</h1></div>
      <div class="branch-list ${service?"service-options":""}">${choices}
        <svg class="branch-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${links}</svg>
      </div>
    </section>`;
  return {
    markup, depth, selected, service, current: here,
    returnId: origin.id,
    returnTitle: titles[current],
  };
}
