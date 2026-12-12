import {
  openingScan,
  partitionsAt,
  serviceInfo,
  serviceOffers,
  stopIndex,
  COMBAT_STOPS,
  SERVICE_NAMES,
  type Game,
} from "./engine.ts";
import { EVENT_ART, GEAR_ART } from "./mesh-art.ts";
import { FOES } from "./content.ts";
import { DAEMON_ART } from "./daemon-emitters.ts";
import { LAYERS, type NodeDef } from "./missions.ts";

// Each layer shares a routing bus. Every partition can connect to either
// ordinary partition in the next layer, or to the optional vault there.
export function systemMap(g: Game, inspecting: string) {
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
    rows.push(partitionsAt(g.seed, depth));
    titles.push(name);
    path.push(g.path[depth]);
  });
  const selectedDepth = rows.findIndex((row) =>
    row.some((n) => n.id === inspecting),
  );
  const index = selectedDepth < 0 ? current : selectedDepth;
  const selected =
    rows[index].find((n) => n.id === inspecting) ?? rows[index][0];
  const service = services.get(selected.id);
  const depth = service?.depth ?? COMBAT_STOPS.indexOf(index);
  const openings = g.servicePending
    ? []
    : rows[current].map((node) => ({
        node,
        scan: openingScan(g, node.id),
      }));
  const traces: string[] = [];
  const sockets: string[] = [];
  const labels: string[] = [];
  const columns = rows.map((row) =>
    row.length === 2 ? [25, 75] : row.length === 3 ? [17, 50, 83] : [50],
  );
  const wire = (path: string, state: string) =>
    traces.push('<path class="' + state + '" d="' + path + '"/>');
  rows.forEach((row, i) => {
    const cy = i * 100 + 50;
    const state = i < current ? "visited" : i === current ? "live" : "future";
    labels.push(
      '<div class="mesh-layer ' +
        state +
        '"><small>' +
        String(i + 1).padStart(2, "0") +
        "</small><b>" +
        titles[i] +
        "</b></div>",
    );
    const busY = i * 100;
    const positions = columns[i];
    const previous = columns[i - 1] ?? [50];
    // Chamfer the branches into a shared backbone between adjacent layers.
    const branch = (x: number, y: number, direction: number, state: string) => {
      const bend = Math.sign(50 - x) * 2;
      wire(
        `M${x} ${y + direction * 50}V${y + direction * 12}L${x + bend} ${y}H50`,
        state,
      );
    };
    const lastPort = i
      ? previous[rows[i - 1].findIndex((n) => n.id === path[i - 1])]
      : 50;
    if (i === current && i > 0 && lastPort !== undefined)
      branch(lastPort, busY, -1, "live");
    row.forEach((n, j) => {
      const x = positions[j];
      const visited = path[i] === n.id;
      const active = n.id === selected.id;
      const input = visited ? "visited" : i === current ? "live" : "future";
      branch(x, busY, 1, input);
      if (i < rows.length - 1)
        branch(x, busY + 100, -1, visited ? "visited" : "future");
      const status = visited
        ? "Cleared"
        : i === current
          ? "Available"
          : i < current
            ? "Bypassed"
            : "Ahead";
      const locks = n.gate + Number(g.rank > 0);
      const reward = n.vault
        ? "◇ Card"
        : n.bonus === "rest"
          ? "−2 STR"
          : n.bonus === "bounty"
            ? "+₠3"
            : n.hazard
              ? "Patch"
              : "";
      const scan = openings.find((entry) => entry.node === n)?.scan;
      const defenders = n.foes.map((id) => FOES[id].name).join(", ");
      const scanText = scan
        ? ` · On pass: ${scan.strain} Strain, ${scan.trace} Trace`
        : "";
      const stop = services.get(n.id);
      const offer = stop && serviceInfo(g, stop.depth, stop.id);
      const price = offer?.price ? "₠ " + offer.price : "Free";
      const info = `${titles[i]}, ${n.name}, ${status}, ${offer ? price : locks + " locks · " + defenders + scanText}`;
      const art = offer
        ? (offer.hardware ? GEAR_ART : EVENT_ART) + "/" + offer.art
        : DAEMON_ART + "/" + n.foes[0];
      sockets.push(
        `<button type="button" class="mesh-node ${input} ${offer ? "service-port" : ""} ${n.vault ? "vault" : ""} ${i < current && !visited ? "bypassed" : ""}" data-a="inspectnode" data-v="${n.id}" aria-pressed="${active}" aria-label="${info} ${reward}" title="${info}" style="--x:${x}%;--y:${cy / rows.length}%;--node-width:${row.length === 3 ? 31 : 43}%">
          <img alt="" src="./art/${art}.webp">
          <span class="port-copy"><strong>${n.name}</strong><small>${visited ? "✓ Cleared" : offer ? price : `<span>${locks} locks</span> <em>${reward}</em>`}</small></span>
        </button>`,
      );
    });
  });
  const markup = `<section class="mesh-map" aria-label="Meridian system architecture"><header><b>Meridian Mesh</b><span class="mesh-legend"><span>◇ Bonus card</span><span><i></i> Stop ${current + 1} / ${rows.length}</span></span></header><div class="mesh-layout"><div class="mesh-layers">${labels.join("")}</div><div class="mesh-fabric"><svg aria-hidden="true" viewBox="0 0 100 900" preserveAspectRatio="none">${traces.join("")}</svg>${sockets.join("")}</div></div></section>`;
  return {
    markup,
    depth,
    selected,
    openings,
    service,
    current: index === current,
    returnId: rows[current][0].id,
    returnTitle: titles[current],
  };
}
