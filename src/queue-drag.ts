import { drawPatchCables } from "./patch-bay.ts";

type Drag = {
  pointer: number;
  handle: HTMLElement;
  row: HTMLElement;
  hand: boolean;
  x: number;
  y: number;
  from: number;
  to: number | null;
  started: boolean;
};
export function bindQueueDrag(
  board: HTMLElement,
  move: (from: number, to: number) => void,
) {
  let drag: Drag | undefined;
  let suppressClick = false;
  function cancel() {
    if (!drag) return;
    const { handle, row, pointer, started } = drag;
    drag = undefined;
    if (handle.hasPointerCapture(pointer))
      handle.releasePointerCapture(pointer);
    row.style.removeProperty("transform");
    board
      .querySelectorAll(".dragging,.drop-before,.drop-after")
      .forEach((el) =>
        el.classList.remove("dragging", "drop-before", "drop-after"),
      );
    if (started) {
      suppressClick = true;
      drawPatchCables();
    }
  }
  board.addEventListener(
    "click",
    (e) => {
      if (suppressClick && e.detail > 0) {
        suppressClick = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  board.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary || board.classList.contains("running"))
      return;
    cancel();
    suppressClick = false;
    const node = e.target as HTMLElement;
    const hand = node.closest<HTMLElement>(".hand .pcard.queued");
    if (
      hand &&
      e.pointerType === "touch" &&
      !node.closest(".order-badge,.window-title")
    )
      return;
    if (
      node.closest(".qcon") ||
      (!node.closest(".qgrip") && node.closest(".term"))
    )
      return;
    const row = hand
      ? board.querySelector<HTMLElement>(
          '[data-queue-uid="' + hand.dataset.handUid + '"]',
        )
      : node.closest<HTMLElement>(".qslot.filled");
    if (!row) return;
    const handle = hand || row;
    handle.setPointerCapture(e.pointerId);
    drag = {
      pointer: e.pointerId,
      handle,
      row,
      hand: !!hand,
      x: e.clientX,
      y: e.clientY,
      from: Number(row.dataset.index),
      to: null,
      started: false,
    };
  });
  function update(e: PointerEvent) {
    if (!drag || drag.pointer !== e.pointerId || !drag.row.isConnected) return;
    if (!drag.started && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6)
      return;
    const { row, hand, handle, from } = drag;
    drag.started = true;
    row.classList.add("dragging");
    handle.classList.add("dragging");
    const grid = row.parentElement!,
      bounds = grid.getBoundingClientRect();
    const inside =
      e.clientX >= bounds.left - 8 &&
      e.clientX <= bounds.right + 12 &&
      e.clientY >= bounds.top - 8 &&
      e.clientY <= bounds.bottom + 8;
    const cards = Array.from(
      grid.querySelectorAll<HTMLElement>(".qslot.filled"),
    );
    const overCard = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>(".hand .pcard.queued");
    let to = overCard ? Number(overCard.dataset.order) - 1 : null;
    if (inside)
      to = Math.min(
        cards.length - 1,
        Math.max(
          0,
          Math.floor(
            (e.clientY - bounds.top) / (bounds.height / grid.children.length),
          ),
        ),
      );
    drag.to = to;
    board
      .querySelectorAll(".drop-before,.drop-after")
      .forEach((el) => el.classList.remove("drop-before", "drop-after"));
    if (to !== null && from !== to) {
      const cls = from < to ? "drop-after" : "drop-before";
      cards[to]?.classList.add(cls);
      overCard?.classList.add(cls);
    }
    // The source plug travels with its strip. Its receiver stays seated until drop.
    const top =
      inside || !hand
        ? e.clientY - bounds.top - row.offsetHeight / 2
        : to !== null
          ? cards[to].offsetTop
          : row.offsetTop;
    const dy =
      Math.max(0, Math.min(bounds.height - row.offsetHeight, top)) -
      row.offsetTop;
    row.style.transform = "translateY(" + dy + "px)";
    drawPatchCables();
  }
  board.addEventListener("pointermove", update);
  board.addEventListener("pointerup", (e) => {
    if (!drag || drag.pointer !== e.pointerId) return;
    if (drag.started) update(e);
    const { from, to, started } = drag;
    cancel();
    if (started && to !== null && from !== to) move(from, to);
  });
  board.addEventListener("pointercancel", cancel);
  board.addEventListener("lostpointercapture", cancel);
  window.addEventListener("blur", cancel);
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && drag) {
        cancel();
        e.stopImmediatePropagation();
        return;
      }
      if (board.inert || board.classList.contains("running")) return;
      const grip = (e.target as Element).closest(".qgrip");
      const direction = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -1,
        ArrowDown: 1,
      }[e.key];
      if (!grip || !direction) return;
      e.preventDefault();
      const i = Number(grip.closest<HTMLElement>(".qslot")!.dataset.index);
      move(i, i + direction);
    },
    true,
  );
}
