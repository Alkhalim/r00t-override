export function bindQueueDrag(
  board: HTMLElement,
  move: (from: number, to: number) => void,
) {
  let drag:
    | {
        el: HTMLElement;
        id: number;
        x: number;
        y: number;
        from: number;
        to: number | null;
        ghost?: HTMLElement;
      }
    | undefined;
  function cancel() {
    if (!drag) return;
    const { el, id, ghost } = drag;
    drag = undefined;
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
    ghost?.remove();
    board
      .querySelectorAll(".drag-from,.drop-before,.drop-after")
      .forEach((e) =>
        e.classList.remove("drag-from", "drop-before", "drop-after"),
      );
  }
  board.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary || board.classList.contains("running"))
      return;
    const node = e.target as Element;
    const el = node.closest<HTMLElement>(".qslot[data-index]");
    if (!el || node.closest(".qcon")) return;
    cancel();
    el.setPointerCapture(e.pointerId);
    drag = {
      el,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: Number(el.dataset.index),
      to: null,
    };
  });
  board.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6)
      return;
    if (!drag.ghost) {
      const clone = drag.el.cloneNode(true) as HTMLElement;
      clone.classList.add("queue-ghost");
      clone.inert = true;
      clone.setAttribute("aria-hidden", "true");
      clone.style.width = drag.el.offsetWidth + "px";
      document.body.append(clone);
      drag.ghost = clone;
      drag.el.classList.add("drag-from");
    }
    drag.ghost.style.left = e.clientX + 10 + "px";
    drag.ghost.style.top = e.clientY + 10 + "px";
    board
      .querySelectorAll(".drop-before,.drop-after")
      .forEach((e) => e.classList.remove("drop-before", "drop-after"));
    const target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>(".qslot");
    const count = board.querySelectorAll(".qslot.filled").length;
    drag.to = target ? Number(target.dataset.index ?? count - 1) : null;
    if (target && drag.from !== drag.to)
      target.classList.add(drag.from < drag.to! ? "drop-after" : "drop-before");
  });
  board.addEventListener("pointerup", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { from, to, ghost } = drag;
    cancel();
    if (ghost && to !== null && from !== to) move(from, to);
  });
  board.addEventListener("pointercancel", cancel);
  board.addEventListener("lostpointercapture", cancel);
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && drag) {
        cancel();
        e.stopImmediatePropagation();
        return;
      }
      const el = (e.target as Element).closest<HTMLElement>(".qgrip");
      if (!el || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const i = Number(el.closest<HTMLElement>(".qslot")!.dataset.index);
      move(i, i + (e.key === "ArrowLeft" ? -1 : 1));
    },
    true,
  );
}
