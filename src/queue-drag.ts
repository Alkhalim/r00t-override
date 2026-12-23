import { drawPatchCables } from "./patch-bay.ts";

import { motionScale } from "./screen-flow.ts";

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
  aim?: HTMLElement | null;
  touch: boolean;
  previewKey?: string;
};
function clearMarks(board: HTMLElement) {
  board
    .querySelectorAll(".drop-before,.drop-after,.insert-here")
    .forEach((n) =>
      n.classList.remove("drop-before", "drop-after", "insert-here"),
    );
}
// Keep the title and illustration under the pointer. Everything inside this
// copy is decorative, including any interactive glossary terms.
function ghost(source: HTMLElement) {
  const el = document.createElement("div");
  el.className = "drag-chip pcard";
  el.dataset.kind = source.dataset.kind;
  el.setAttribute("aria-hidden", "true");
  el.inert = true;
  for (const part of source.querySelectorAll(".window-title,.card-art")) {
    el.append(part.cloneNode(true));
  }
  el.append(document.createElement("small"),document.createElement("span"));
  document.body.append(el);
  return el;
}

function settle(el: HTMLElement, dest: HTMLElement | null, accepted: boolean) {
  const speed = motionScale();
  if (!speed || !dest?.isConnected) return el.remove();
  const a = el.getBoundingClientRect(), b = dest.getBoundingClientRect();
  const dx = b.left + (accepted ? Math.min(42,b.width/3) : b.width/2) - a.left - a.width/2;
  const dy = b.top + b.height/2 - a.top - a.height/2;
  const animation = el.animate([
    { translate:"0 0", scale:"1", opacity:1 },
    { translate:dx*.72+"px "+(dy*.72-12)+"px", scale:accepted?".62":".98", opacity:.95, offset:.55 },
    { translate:dx+"px "+dy+"px", scale:accepted?".16":"1.06", opacity:0 }
  ], { duration:(accepted?220:175)*speed, easing:"cubic-bezier(.2,.62,.34,1)" });
  animation.onfinish = animation.oncancel = () => el.remove();
  if(accepted) dest.animate([
    {boxShadow:"inset 0 0 0 transparent"},
    {boxShadow:"inset 0 0 22px var(--wire)"}, {boxShadow:"inset 0 0 0 transparent"}
  ],{duration:285*speed,delay:90*speed});
}

export function bindQueueDrag(
  board: HTMLElement,
  move: (from: number, to: number) => void,
  insert: (uid: number, index: number | undefined, target?: string) => void,
  forecast: (uid: number, index?: number, target?: string) => string,
) {
  let drag: Drag | undefined,
    suppressClick = false,
    frame = 0;
  // Shift only the strips that the lifted card crosses. Their jacks are
  // real cable endpoints, so redraw the leads during the short slide.
  let slide=0;
  const shifted = new Map<HTMLElement,number>();
  function openGap(cards:HTMLElement[], row:HTMLElement, from:number, to:number|null) {
    const gap=cards.length>1 ? cards[1].offsetTop-cards[0].offsetTop-cards[0].offsetHeight : 0;
    const distance=row.offsetHeight+gap;
    const speed=motionScale();
    const changes: Animation[]=[];
    for(const [index,slot] of cards.entries()){
      if(index===from) continue;
      const next=to===null ? 0 : from<index && index<=to ? -distance : to<=index && index<from ? distance : 0;
      if((shifted.get(slot)??0)===next)continue;
      const before=getComputedStyle(slot).transform;
      shifted.set(slot,next);
      slot.style.transform="translateY("+next+"px)";
      for(const animation of slot.getAnimations())
        if(animation.id==="rack-slide")animation.cancel();
      if(speed)changes.push(slot.animate([{transform:before},{transform:slot.style.transform}],
        {id:"rack-slide",duration:125*speed,easing:"cubic-bezier(.16,.76,.35,1)"}));
    }
    if(!changes.length)return;
    cancelAnimationFrame(slide);
    const follow=()=>{
      drawPatchCables();
      if(changes.some(a=>a.playState==="running"))slide=requestAnimationFrame(follow);
    };
    slide=requestAnimationFrame(follow);
  }
  function cancel() {
    if (!drag) return;
    const { handle, row, pointer, started, chip, grid } = drag;
    drag = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    cancelAnimationFrame(slide);
    for(const slot of shifted.keys()){
      for(const animation of slot.getAnimations())
        if(animation.id==="rack-slide")animation.cancel();
      slot.style.removeProperty("transform");
    }
    shifted.clear();
    if (handle.hasPointerCapture(pointer))
      handle.releasePointerCapture(pointer);
    if(chip) settle(chip,handle.querySelector(".card-art"),false);
    board.querySelectorAll(".drop-ready,.drop-aim").forEach(n=>n.classList.remove("drop-ready","drop-aim"));
    board.classList.remove("carrying");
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
      touch:e.pointerType==="touch",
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
      drag.y < 48 && window.scrollY > 0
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
      const chip=d.chip;
      const aim=document.elementFromPoint(x,y)?.closest<HTMLElement>(".drop-ready");
      if (aim!==d.aim) {
        d.aim?.classList.remove("drop-aim");
        d.aim=aim;
        aim?.classList.add("drop-aim");
      }
      const label = aim?.classList.contains("foe") ? aim.querySelector("h3")!.textContent :
        aim?.classList.contains("gate") ? "Exit gate" : aim ? "Rig" :
        inside ? "Queue · "+String(ix+1).padStart(2,"0") : d.handle.dataset.cost+" slot"+(d.handle.dataset.cost==="1"?"":"s");
      const key=aim ? "aim/"+(aim.dataset.v??"self") : inside ? "slot/"+ix : "";
      if(key!==d.previewKey) {
        d.previewKey=key;
        chip.classList.toggle("docking",!!key);
        chip.querySelector(":scope > small")!.textContent=label;
        chip.lastElementChild!.textContent=key
          ? forecast(Number(d.handle.dataset.handUid),inside?ix:undefined,aim?.dataset.v??(aim?"self":undefined))
          : "";
      }
      const w=chip.offsetWidth,h=chip.offsetHeight;
      // Leave the socket and the target visible on both sides of the board.
      const offset=aim||inside ? (x>innerWidth/2?-w-22:22) : -w*.5;
      const left=Math.max(3,Math.min(innerWidth-w-3,x+offset));
      const top=Math.max(3,Math.min(innerHeight-h-3,y-(d.touch?h+12:h*.65)));
      chip.style.transform="translate3d("+left+"px,"+top+"px,0)";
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
    if (to!==d.to)openGap(cards,row,from!,to);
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
          ? cards[to]?.offsetTop + (to>from! ? cards[to].offsetHeight-row.offsetHeight : 0)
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
        board.classList.add("carrying");
        const kind=d.handle.dataset.target;
        if(kind==="foe"||kind==="hybrid") board.querySelectorAll(".foe").forEach(f=>f.classList.add("drop-ready"));
        if(kind==="gate"||kind==="hybrid") board.querySelector(".gate")?.classList.add("drop-ready");
        if(kind==="self"||kind==="driver") board.querySelector(".runner-pane")?.classList.add("drop-ready");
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
    const { from, to, started, handle, aim, chip } = drag;
    const dropping=started && chip && (to!==null || aim);
    if(dropping) drag.chip=undefined;
    cancel();
    if (!started) return;
    if (dropping && chip) {
      const id=handle.dataset.handUid!;
      // Re-render synchronously while the floating card is still present.
      // beforeCards will skip the click-to-queue animation for this UID.
      chip.dataset.transfer=id;
      try {
        insert(+id,to??undefined,aim?.dataset.v??(aim?"self":undefined));
      } finally {
        delete chip.dataset.transfer;
        const dest=board.querySelector<HTMLElement>('[data-queue-uid="'+id+'"],[data-awaiting="'+id+'"]');
        settle(chip,dest??handle,!!dest);
      }
    } else if (from!==null && to!==null && from!==to) move(from,to);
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
