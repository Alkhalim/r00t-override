import { partitionsAt, type Game } from "./engine.ts";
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
    const bus = [...positions, ...previous];
    wire(`M${Math.min(...bus)} ${busY}H${Math.max(...bus)}`, "future");
    const lastPort = i
      ? previous[rows[i - 1].findIndex((n) => n.id === g.path[i - 1])]
      : 50;
    if (i === g.depth) {
      const available = [...positions, lastPort ?? 50];
      wire(
        `M${Math.min(...available)} ${busY}H${Math.max(...available)}`,
        "live",
      );
    } else if (i < g.depth && lastPort !== undefined) {
      const taken = positions[row.findIndex((n) => n.id === g.path[i])];
      if (taken !== undefined) wire(`M${lastPort} ${busY}H${taken}`, "visited");
    }
    row.forEach((n, j) => {
      const x = positions[j];
      const visited = g.path[i] === n.id;
      const active = n.id === selected.id;
      const input = visited ? "visited" : i === g.depth ? "live" : "future";
      wire("M" + x + " " + busY + "V" + cy, input);
      if (i < rows.length - 1)
        wire(
          "M" + x + " " + cy + "V" + (busY + 100),
          visited ? "visited" : "future",
        );
      const status = visited
        ? "Cleared"
        : i === g.depth
          ? "Available"
          : i < g.depth
            ? "Bypassed"
            : "Ahead";
      const symbol = visited
        ? "✓"
        : n.vault
          ? "◇"
          : i === rows.length - 1
            ? "▣"
            : "▤";
      sockets.push(
        `<button type="button" class="mesh-node ${input} ${n.vault ? "vault" : ""}" data-a="inspectnode" data-v="${n.id}" aria-pressed="${active}" aria-label="${LAYERS[i]}, ${n.name}, ${status}${n.vault ? ", bonus card" : ""}" style="--x:${x}%;--y:${cy / 6}%;--node-width:${row.length === 3 ? 30 : 40}%"><i aria-hidden="true">${symbol}</i><span>${n.name}</span></button>`,
      );
    });
  });
  const markup = `<section class="mesh-map" aria-label="Meridian system architecture"><header><b>Meridian Mesh</b><span class="mesh-legend"><span>◇ Bonus card</span><span><i></i> Current layer</span></span></header><div class="mesh-layout"><div class="mesh-layers">${labels.join("")}</div><div class="mesh-fabric"><svg aria-hidden="true" viewBox="0 0 100 600" preserveAspectRatio="none">${traces.join("")}</svg>${sockets.join("")}</div></div></section>`;
  return { markup, depth, selected };
}
