import { cue } from "./audio.ts";
import { RUNNERS, type RunnerId } from "./content.ts";
import { videoUnlocked, type Profile } from "./progression.ts";
import { available, classAt, facePath, looks, progress, skinAt, totalLayers } from "./wardrobe.ts";

type Video = { title: string; file?: string };
const catalogue: Record<RunnerId, Video[]> = {
  corpo: [{title: "Kawaii Buy-Buy-Buy", file: "./art/video/kawaii-buy-buy-buy.mp4"}],
  underground: [{title: "The Lamps Are Singing"}],
  specops: [{title: "Count Us In"}],
  biohacker: [{title: "Borrowed Voltage"}],
};
const classes = Object.keys(RUNNERS) as RunnerId[];
const number = (n: number) => String(n).padStart(2, "0");

function sleeve(p: Profile, id: RunnerId, i: number) {
  const [name,,color] = looks[id][i];
  const track = catalogue[id][i];
  const earned = videoUnlocked(p,id,i);
  const known = earned || (available(p,id) && progress(p,id) >= skinAt[i]);
  const state = !known ? "encrypted" : !earned ? "locked" : track?.file ? "ready" : "pending";
  const art = facePath(id,i,"steady","./art/"+id+".webp");
  const index = number(1 + classes.indexOf(id)*4 + i);
  const hint = available(p,id) ? `${progress(p,id)} / ${skinAt[i]} layers` : "Class locked";
  const status = !known ? hint : earned ? "Earned · Film pending" :
    track?.file ? "Win to unlock" : "Win to claim slot";
  const title = !known ? "Encrypted" : track?.title || "Reserved";
  const contents = `<span class="mv-cover">
      <img alt="" src="${art}">
      <span class="mv-index">${index}</span>
      <strong>${known ? name : "Encrypted"}</strong>
    </span>
    <span class="mv-track">${known ? title : "—"}</span>
    ${state === "ready" ? '<span class="mv-state"><i aria-hidden="true">▶</i> Play video</span>' :
      `<span class="mv-state">${status}</span>`}`;
  const attrs = `class="mv-sleeve" data-video-entry="${id}/${i}" data-video-state="${state}" style="--sleeve:${known ? color : "#8291ae"}"`;
  return state === "ready" ?
    `<button type="button" ${attrs} data-video-play="${i}">${contents}</button>` :
    `<article ${attrs}>${contents}</article>`;
}

export function showVideoArchive(p: Profile, initial: RunnerId,
    play: (title: string, file: string) => void, done: () => void) {
  const archive = document.createElement("dialog");
  archive.className = "video-archive";
  archive.setAttribute("aria-labelledby","mv-heading");
  const wins = (id: RunnerId) => looks[id].filter((_,i)=>videoUnlocked(p,id,i)).length;
  const earned = classes.reduce((n,id)=>n+wins(id),0);
  const total = classes.reduce((n,id)=>n+looks[id].length,0);
  archive.innerHTML = `<div class="mv-head">
    <svg aria-hidden="true" viewBox="0 0 34 32"><path d="M2 12v8m6-14v20m6-25v30M20 9v14m6-18v22m6-15v8"/></svg>
    <h2 id="mv-heading">Music videos</h2>
    <span>${earned} / ${total} earned</span>
    <button type="button" class="navbtn" data-video-close aria-label="Close music videos">Close ×</button>
  </div>
  <div class="mv-tabs" role="tablist" aria-label="Runner classes">
    ${classes.map((id,j)=>{
      const known = available(p,id) || wins(id)>0;
      return `<button type="button" role="tab" id="mv-tab-${id}" data-video-class="${id}" aria-controls="mv-sleeves"
        style="--tint:${known ? RUNNERS[id].color : "#a3b2cc"}"><span>${known ? RUNNERS[id].name : "Encrypted"}</span>
        <small>${known ? wins(id)+"/"+looks[id].length : number(j+1)}</small></button>`;
    }).join("")}
  </div>
  <section id="mv-sleeves" role="tabpanel"></section>`;
  const tabs = Array.from(archive.querySelectorAll<HTMLButtonElement>("[data-video-class]"));
  const panel = archive.querySelector<HTMLElement>("#mv-sleeves")!;
  function select(id: RunnerId) {
    const active = classes.indexOf(id);
    tabs.forEach((tab,j)=>{
      tab.tabIndex = j===active ? 0 : -1;
      tab.setAttribute("aria-selected",String(j===active));
    });
    panel.setAttribute("aria-labelledby",tabs[active].id);
    const help = available(p,id) || wins(id) ?
      "Each runner earns a slot with their first win." :
      `Clear ${classAt[id]-totalLayers(p)} more layers across all classes to decrypt this class.`;
    panel.innerHTML = `<div class="mv-grid">${looks[id].map((_,i)=>sleeve(p,id,i)).join("")}</div><p>${help}</p>`;
    panel.querySelectorAll<HTMLButtonElement>("[data-video-play]").forEach(button=>{
      const i = Number(button.dataset.videoPlay);
      button.onclick = () => {
        const track = catalogue[id][i];
        if (track?.file && videoUnlocked(p,id,i)) play(track.title,track.file);
      };
    });
    panel.tabIndex = panel.querySelector("[data-video-play]") ? -1 : 0;
  }
  tabs.forEach((tab,j)=>{
    tab.onclick = () => {cue("touch"); select(classes[j]);};
    tab.onkeydown = event => {
      const n = tabs.length;
      const index = event.key === "ArrowRight" ? (j+1)%n :
        event.key === "ArrowLeft" ? (j+n-1)%n :
        event.key === "Home" ? 0 : event.key === "End" ? n-1 : -1;
      if (index < 0) return;
      event.preventDefault();
      tabs[index].click();
      tabs[index].focus();
    };
  });
  archive.querySelector<HTMLButtonElement>("[data-video-close]")!.onclick = () => archive.close();
  archive.onclose = () => { archive.remove(); done(); };
  select(initial);
  document.body.append(archive);
  archive.showModal();
  tabs[classes.indexOf(initial)].focus({preventScroll:true});
}
