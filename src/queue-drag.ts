import { drawPatchCables } from "./patch-bay.ts";

type Drag = {
  pointer: number;
  handle: HTMLElement;
  grid: HTMLElement;
  row: HTMLElement | null;
  fromHand: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  from: number | null;
  to: number | null;
  started: boolean;
  chip?: HTMLElement;
};
function clearMarks(board: HTMLElement) {
  board
    .querySelectorAll(".drop-before,.drop-after,.insert-here")
    .forEach((n) =>
      n.classList.remove("drop-before", "drop-after", "insert-here"),
    );
}
function ghost(source: HTMLElement) {
  const el = document.createElement("div");
  el.className = "drag-chip";
  el.dataset.kind = source.dataset.kind;
  el.setAttribute("aria-hidden", "true");
  const thumb = source.querySelector(".program-art, img");
  if (thumb) el.appendChild(thumb.cloneNode(true));
  el.append(source.querySelector(".window-title strong")?.textContent || "");
  document.body.appendChild(el);
  return el;
}
export function bindQueueDrag(
  board: HTMLElement,
  move: (from: number, to: number) => void,
  insert: (uid: number, index: number) => void,
) {
  let drag: Drag | undefined,
    suppressClick = false,
    frame = 0;
  function cancel() {
    if (!drag) return;
    const { handle, row, pointer, started, chip, grid } = drag;
    drag = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    if (handle.hasPointerCapture(pointer))
      handle.releasePointerCapture(pointer);
    chip?.remove();
    row?.style.removeProperty("transform");
    row?.classList.remove("dragging");
    handle.classList.remove("dragging");
    grid.classList.remove("receiving");
    grid.style.removeProperty("--inserting");
    clearMarks(board);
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
    if (
      e.button !== 0 ||
      !e.isPrimary ||
      board.inert ||
      board.classList.contains("running")
    )
      return;
    cancel();
    suppressClick = false;
    const node = e.target as HTMLElement;
    const hand = node.closest<HTMLElement>(".hand .pcard");
    if (
      hand &&
      (hand.getAttribute("aria-disabled") === "true" ||
        (e.pointerType === "touch" &&
          !node.closest(".window-title,.card-art,.card-flag")))
    )
      return;
    if (
      node.closest(".qcon") ||
      (node.closest(".term") && !node.closest(".window-title,.qgrip"))
    )
      return;
    const row = hand
      ? board.querySelector<HTMLElement>(
          '[data-queue-uid="' + hand.dataset.handUid + '"]',
        )
      : node.closest<HTMLElement>(".qslot.filled");
    const handle = hand || row,
      grid = board.querySelector<HTMLElement>(".queuegrid");
    if (!handle || !grid) return;
    handle.setPointerCapture(e.pointerId);
    drag = {
      pointer: e.pointerId,
      handle,
      grid,
      row,
      fromHand: !!hand,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      from: row ? Number(row.dataset.index) : null,
      to: null,
      started: false,
    };
  });
  function scrollToRack() {
    frame = 0;
    if (!drag || !drag.started || !drag.fromHand) return;
    if (!drag.handle.isConnected) {
      cancel();
      return;
    }
    const bounds = drag.grid.getBoundingClientRect();
    const dy =
      drag.y < 48 && bounds.top < 0
        ? -10
        : drag.y > innerHeight - 48 && bounds.bottom > innerHeight
          ? 10
          : 0;
    if (dy) {
      window.scrollBy(0, dy);
      paint(drag);
      frame = requestAnimationFrame(scrollToRack);
    }
  }
  function paint(d: Drag) {
    const { x, y, grid, row, from } = d;
    const b = grid.getBoundingClientRect(),
      inputs = board.querySelector(".inputs")!.getBoundingClientRect();
    const inside =
      ((x >= b.left - 8 && x <= b.right + 11) ||
        (x >= inputs.left - 7 && x <= inputs.right + 3)) &&
      y >= b.top - 6 &&
      y <= b.bottom + 6;
    const strips = Array.from(grid.querySelectorAll<HTMLElement>(".qslot")),
      cards = strips.filter((n) => n.classList.contains("filled"));
    // Use layout offsets. A dragged strip may be translated, and high-cost strips span two units.
    let at = strips.findIndex(
      (n) => y - b.top <= n.offsetTop + n.offsetHeight + 1.5,
    );
    if (at < 0) at = strips.length - 1;
    const ix = strips
      .slice(0, at)
      .filter((n) => n.classList.contains("filled")).length;
    clearMarks(board);
    if (d.chip) {
      const width = d.chip.offsetWidth;
      d.chip.style.transform =
        "translate(" +
        Math.max(2, Math.min(innerWidth - width - 2, x + 10)) +
        "px," +
        Math.max(1, y - 41) +
        "px)";
    }
    if (!row) {
      d.to = inside ? ix : null;
      if (inside) {
        const slot = strips[at].classList.contains("empty")
          ? strips.find((s) => s.classList.contains("empty"))!
          : strips[at];
        slot.classList.add("insert-here");
        const extra = slot.nextElementSibling;
        if (
          slot.classList.contains("empty") &&
          d.handle.dataset.cost === "2" &&
          extra?.classList.contains("empty")
        )
          extra.classList.add("insert-here");
      }
      return;
    }
    const other = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>(".hand .pcard.queued");
    const to = inside
      ? Math.min(ix, cards.length - 1)
      : other
        ? cards.findIndex((n) => n.dataset.queueUid === other.dataset.handUid)
        : null;
    d.to = to;
    if (to !== null && to !== from) {
      const cls = from! < to ? "drop-after" : "drop-before";
      cards[to]?.classList.add(cls);
      other?.classList.add(cls);
    }
    const pos =
      inside || !d.fromHand
        ? y - b.top - row.offsetHeight / 2
        : to !== null
          ? cards[to]?.offsetTop
          : row.offsetTop;
    row.style.transform =
      "translateY(" +
      (Math.max(0, Math.min(b.height - row.offsetHeight, pos)) -
        row.offsetTop) +
      "px)";
    drawPatchCables();
  }
  function update(e: PointerEvent) {
    const d = drag;
    if (!d || e.pointerId !== d.pointer) return;
    if (
      !d.handle.isConnected ||
      board.inert ||
      board.classList.contains("running")
    ) {
      cancel();
      return;
    }
    d.x = e.clientX;
    d.y = e.clientY;
    if (!d.started) {
      if (Math.hypot(d.x - d.startX, d.y - d.startY) < 6) return;
      d.started = true;
      d.handle.classList.add("dragging");
      d.row?.classList.add("dragging");
      if (!d.row) {
        d.chip = ghost(d.handle);
        d.grid.classList.add("receiving");
        d.grid.style.setProperty(
          "--inserting",
          getComputedStyle(d.handle).getPropertyValue("--wire"),
        );
      }
    }
    paint(d);
    if (d.fromHand && !frame) frame = requestAnimationFrame(scrollToRack);
  }
  board.addEventListener("pointermove", update);
  board.addEventListener("pointerup", (e) => {
    if (!drag || drag.pointer !== e.pointerId) return;
    update(e);
    if (!drag) return;
    const { from, to, started, handle } = drag;
    cancel();
    if (!started || to === null) return;
    if (from === null) insert(Number(handle.dataset.handUid), to);
    else if (from !== to) move(from, to);
  });
  const cancelPointer = (e: PointerEvent) => {
    if (e.pointerId === drag?.pointer) cancel();
  };
  board.addEventListener("pointercancel", cancelPointer);
  board.addEventListener("lostpointercapture", cancelPointer);
  window.addEventListener("blur", cancel);
  document.addEventListener("pointerup", (e) => {
    if (drag && !drag.handle.isConnected) cancelPointer(e);
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (drag) {
        if (e.key === "Escape") {
          cancel();
          e.stopImmediatePropagation();
          return;
        }
        cancel();
      }
      if (board.inert || board.classList.contains("running")) return;
      const grip = (e.target as Element).closest(".qgrip"),
        dir = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[
          e.key
        ];
      if (!grip || !dir) return;
      e.preventDefault();
      const i = Number(grip.closest<HTMLElement>(".qslot")!.dataset.index);
      move(i, i + dir);
    },
    true,
  );
}
