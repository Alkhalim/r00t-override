import {
  slotKey,
  triggerPercent,
  type TriggerMoment,
  type TriggerPlan,
  type TriggerPlans,
} from "./trigger-forecast.ts";
const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const mark = (certain: boolean) => (certain ? "◆" : "◇");
const outcome = (m: TriggerMoment) =>
  (m.certain ? "" : triggerPercent(m.chance) + " · ") + m.amounts.join(" · ");

export function planNote(p?: TriggerPlan) {
  if (!p) return "";
  const heading = p.certain
    ? "Will trigger"
    : "May trigger · " + triggerPercent(p.chance);
  return [
    heading + (p.charge ? " · −1 Charge if triggered" : ""),
    ...p.moments.map(
      (m) =>
        m.label +
        " · " +
        (p.moments.length === 1 && !p.certain
          ? m.amounts.join(" · ")
          : outcome(m)),
    ),
  ].join("\n");
}
export function planAttrs(p?: TriggerPlan) {
  if (!p) return "";
  const note = esc(planNote(p));
  return ` data-plan="${p.certain ? "will" : "may"}" data-plan-key="${p.key}" data-plan-slots="${p.slots.join(" ")}" data-plan-note="${note}" aria-description="${note}"`;
}
export function planBadge(p?: TriggerPlan) {
  if (!p) return "";
  const m = p.moments[0];
  const tag =
    p.moments.length !== 1
      ? ""
      : m.at.startsWith("slot-")
        ? m.label.slice(0, 2)
        : m.at.startsWith("ice-")
          ? "ICE"
          : (
              {
                overload: "OL",
                end: "END",
                refresh: "↻",
                clear: "✓",
              } as Record<string, string>
            )[m.at] ?? "";
  return `<span aria-hidden="true" class="trigger-badge">${mark(p.certain)}${tag}</span>`;
}
export function planValue(p: TriggerPlan) {
  return esc(outcome(p.moments[0])) + (p.moments.length > 1 ? " …" : "");
}
export function planDetail(p?: TriggerPlan) {
  return p ? `<small class="trigger-note">${esc(planNote(p))}</small>` : "";
}
export function planLegend(plans: TriggerPlans) {
  const items = Object.values(plans);
  if (!items.length) return "";
  return `<span class="trigger-legend">${[true, false]
    .map((certain) => {
      const n = items.filter((p) => p.certain === certain).length;
      return n
        ? `<span>${mark(certain)} ${n} ${certain ? "will" : "may"} trigger</span>`
        : "";
    })
    .join("")}</span>`;
}
export function planLines(plans: TriggerPlans, uid?: number) {
  return Object.values(plans)
    .flatMap((p) =>
      p.moments
        .filter((m) =>
          uid === undefined ? !m.at.startsWith("slot-") : m.at === slotKey(uid),
        )
        .map(
          (m) =>
            `<span class="trigger-line" data-plan-kind="${p.key.startsWith("d-") ? "driver" : "hardware"}"><i aria-label="${m.certain ? "Will trigger" : "May trigger"}">${mark(m.certain)}</i> ${uid === undefined ? esc(m.label) + " · " : ""}<b>${esc(p.name)}</b> · ${esc(outcome(m))}</span>`,
        ),
    )
    .join("");
}
