import { openingScan, partitionsAt, type Game } from "./engine.ts";
import { FOES } from "./content.ts";
import { DAEMON_ART } from "./daemon-emitters.ts";
import { LAYERS } from "./missions.ts";

// Each layer shares a routing bus. Every partition can connect to either
// ordinary partition in the next layer, or to the optional vault there.
export function systemMap(g: Game, inspecting: string) {
  const rows = LAYERS.map((_, depth) => partitionsAt(g.seed, depth));
  const selectedDepth = rows.findIndex((row) =>
    row.some((n) => n.id === inspecting),
  );
  const depth = selectedDepth < 0 ? g.depth : selectedDepth;
  const selected =
    rows[depth].find((n) => n.id === inspecting) ?? rows[depth][0];
  const openings = rows[g.depth].map((node) => ({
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
    const state = i < g.depth ? "visited" : i === g.depth ? "live" : "future";
    labels.push(
      '<div class="mesh-layer ' +
        state +
        '"><small>' +
        String(i + 1).padStart(2, "0") +
        "</small><b>" +
        LAYERS[i] +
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
      ? previous[rows[i - 1].findIndex((n) => n.id === g.path[i - 1])]
      : 50;
    if (i === g.depth && i > 0 && lastPort !== undefined)
      branch(lastPort, busY, -1, "live");
    row.forEach((n, j) => {
      const x = positions[j];
      const visited = g.path[i] === n.id;
      const active = n.id === selected.id;
      const input = visited ? "visited" : i === g.depth ? "live" : "future";
      branch(x, busY, 1, input);
      if (i < rows.length - 1)
        branch(x, busY + 100, -1, visited ? "visited" : "future");
      const status = visited
        ? "Cleared"
        : i === g.depth
          ? "Available"
          : i < g.depth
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
      const info = `${LAYERS[i]}, ${n.name}, ${status}, ${locks} locks · ${defenders}${scanText}`;
      sockets.push(
        `<button type="button" class="mesh-node ${input} ${n.vault ? "vault" : ""} ${i < g.depth && !visited ? "bypassed" : ""}" data-a="inspectnode" data-v="${n.id}" aria-pressed="${active}" aria-label="${info} ${reward}" title="${info}" style="--x:${x}%;--y:${cy / 6}%;--node-width:${row.length === 3 ? 31 : 43}%">
          <img alt="" src="./art/${DAEMON_ART}/${n.foes[0]}.webp">
          <span class="port-copy"><strong>${n.name}</strong><small>${visited ? "✓ Cleared" : `<span>${locks} locks</span> <em>${reward}</em>`}</small></span>
        </button>`,
      );
    });
  });
  const markup = `<section class="mesh-map" aria-label="Meridian system architecture"><header><b>Meridian Mesh</b><span class="mesh-legend"><span>◇ Bonus card</span><span><i></i> Layer ${g.depth + 1} / ${rows.length}</span></span></header><div class="mesh-layout"><div class="mesh-layers">${labels.join("")}</div><div class="mesh-fabric"><svg aria-hidden="true" viewBox="0 0 100 600" preserveAspectRatio="none">${traces.join("")}</svg>${sockets.join("")}</div></div></section>`;
  return { markup, depth, selected, openings };
}
