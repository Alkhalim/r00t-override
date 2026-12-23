// Follow the pointer on one foil at a time without moving any drag targets.
export function mountFoilLight() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let lit: HTMLElement | null = null;
  let frame = 0;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!lit) return;
    lit.classList.remove("foil-lit");
    for (const prop of ["--glint-x", "--glint-y", "--spectrum", "--lean", "--band"])
      lit.style.removeProperty(prop);
    lit = null;
  }

  function paint(target: Element, x: number, y: number) {
    frame = 0;
    if (!target.isConnected) return clear();
    const host = target?.closest(".pcard, .foil-cradle, .patch-choice, .foil");
    const foil = host?.matches(".foil") ? host as HTMLElement : host?.querySelector<HTMLElement>(".foil");
    if (lit !== foil && lit) clear();
    if (!foil || foil.closest(".running, .dragging, .foil-award:not([data-stage=open])")) {
      if (lit) clear();
      return;
    }
    const rect = foil.getBoundingClientRect();
    const clamp = (n: number) => Math.max(0, Math.min(1, n));
    const u = clamp((x-rect.left)/rect.width);
    const v = clamp((y-rect.top)/rect.height);
    // Project the pointer onto the diagonal gradient, including non-square cards.
    const lean = 12 + 25*v;
    const rise = rect.height * Math.tan(lean*Math.PI/180);
    const band = (rect.width*u + rise*v)/(rect.width+rise);
    lit = foil;
    foil.style.setProperty("--band", (100*band).toFixed(1)+"%");
    foil.style.setProperty("--glint-x", (100*u).toFixed(1)+"%");
    foil.style.setProperty("--glint-y", (100*v).toFixed(1)+"%");
    foil.style.setProperty("--spectrum", (88-68*u-12*v).toFixed(1)+"%");
    foil.style.setProperty("--lean", (90+lean).toFixed(1)+"deg");
    foil.classList.add("foil-lit");
  }

  document.addEventListener("pointermove", e => {
    if (e.buttons || e.pointerType==="touch" || reduced.matches) return;
    const target = e.target;
    if (!(target instanceof Element)) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(()=>paint(target,e.clientX,e.clientY));
  }, {passive:true});
  document.addEventListener("pointerdown", clear, true);
  document.documentElement.addEventListener("pointerleave", clear);
  document.addEventListener("scroll", clear, true);
  reduced.addEventListener("change", clear);
  window.addEventListener("blur", clear);
}
