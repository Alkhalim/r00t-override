import { decorateTerms } from "./terms.ts";
import { CARDS, RUNNERS, type RunnerId } from "./content.ts";
import { facePath, looks, skinAt, classAt } from "./wardrobe.ts";
import { tactics } from "./directory.ts";
import { motionScale } from "./screen-flow.ts";
import { cue } from "./audio.ts";

const dialog = document.createElement("dialog");
dialog.className = "decryption";
dialog.setAttribute("aria-labelledby","decrypted-name");
export const revealing = () => dialog.open;

function present(button:HTMLButtonElement,finish:()=>void,done:()=>void) {
  function advance() {
    if (dialog.dataset.stage!=="open") return finish();
    dialog.onpointermove=null;
    dialog.close();
    dialog.remove();
    document.body.classList.remove("reading-key");
    cue("touch");
    done();
  }
  dialog.oncancel=(event)=>{event.preventDefault();advance()};
  button.onclick=advance;
  document.body.append(dialog);
  document.body.classList.add("reading-key");
  dialog.showModal();
}

export function reveal(
  {runner,character}: {runner:RunnerId; character:number},
  action:string,
  done:()=>void,
) {
  if (dialog.open) return;
  dialog.classList.remove("foil-award");
  dialog.style.removeProperty("--class");
  const [name,lore,ink] = looks[runner][character];
  const role = RUNNERS[runner].name;
  const src = facePath(runner,character,"steady","./art/"+runner+".webp");
  const title = character ? name : role;
  const scale = motionScale();
  const milestone = character ? skinAt[character]+" layers as "+role : classAt[runner]+" total layers";
  const code = String(Object.keys(RUNNERS).indexOf(runner)+1).padStart(2,"0")+"."+String(character+1).padStart(2,"0");
  dialog.style.setProperty("--ink",ink);
  dialog.style.setProperty("--speed",String(scale));
  dialog.style.setProperty("--scan","0%");
  dialog.dataset.stage="locked";
  dialog.innerHTML = `
    <div class="keyfile">
      <div class="key-art" aria-hidden="true">
        <svg viewBox="0 0 400 400" fill="none" stroke="currentColor">
          <circle cx="200" cy="200" r="155" stroke-dasharray="1 9" stroke-width="16"/>
          <circle cx="200" cy="200" r="179" stroke-dasharray="108 10 5 10 31 16"/>
          <path d="M0 235h102l94-94h204M0 251h110l96-96h194M0 286h400M0 92h400"/>
        </svg>
        <div class="portrait-code">
          <img class="key-shadow" src="${src}" alt="">
          <img class="key-face" src="${src}" alt="">
          <img class="key-echo" src="${src}" alt="">
        </div>
        <i class="scan-beam"></i>
        <div class="key-corners"></div>
        <span class="key-serial">MESH / ${code}</span>
      </div>
      <section>
        <div class="key-status"><i></i><span>${character?"Runner":"Class"} unlocked</span></div>
        <h2 id="decrypted-name" aria-label="${title}"><span aria-hidden="true">Encrypted</span></h2>
        <div class="key-meter"><i></i></div>
        <div class="key-record">
          <strong>${character?role:name}</strong>
          <p>${lore}</p>
          ${character?"":`<p class="key-tactic">${tactics[runner]}</p>`}
        </div>
        <div class="key-actions"><small>${milestone}</small><button class="primary" type="button" autofocus>Skip</button></div>
      </section>
    </div>`;
  const button=dialog.querySelector("button")!;
  const label=dialog.querySelector("h2 span")!;
  const portrait=dialog.querySelector<HTMLImageElement>(".key-face")!;
  let frame=0, finished=false;
  function finish() {
    if (finished) return;
    finished=true;
    cancelAnimationFrame(frame);
    dialog.dataset.stage="open";
    label.textContent=title;
    button.textContent=action+" →";
    cue("decrypt");
  }
  present(button,finish,done);
  if (!scale) return finish();
  cue("link",.55);
  // Start the scan only when the portrait is ready, even on a cold cache.
  void portrait.decode().catch(()=>{}).then(()=>{
    if (finished) return;
    const start=performance.now();
    let tick=-1;
    dialog.dataset.stage="scanning";
    const draw=(now:number)=>{
      const t=(now-start)/scale;
      if (t>=1720) return finish();
      const p=Math.max(0,Math.min(1,(t-240)/1360));
      dialog.style.setProperty("--scan", (100*p).toFixed(2)+"%");
      const step=Math.floor(t/65);
      if (step!==tick && t>420) {
        tick=step;
        const alphabet="01%#7X4$9/8";
        const n=Math.floor(title.length*Math.max(0,t-850)/870);
        label.textContent=title.slice(0,n)+Array.from(title.slice(n),(_,j)=>alphabet[(step*7+j*j+3*j)%alphabet.length]).join("");
      }
      frame=requestAnimationFrame(draw);
    };
    frame=requestAnimationFrame(draw);
  });
}

export function revealFoil(runner:RunnerId,id:string,face:string,action:string,done:()=>void) {
  if (dialog.open) return;
  const scale=motionScale(), role=RUNNERS[runner];
  dialog.classList.add("foil-award");
  dialog.dataset.stage="standard";
  dialog.style.setProperty("--ink","#98f6ee");
  dialog.style.setProperty("--class",role.color);
  dialog.style.setProperty("--speed",String(scale));
  dialog.innerHTML=`
    <div class="foil-ticket">
      <div class="foil-halo" aria-hidden="true"></div>
      <div class="key-status" id="decrypted-name"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 9 14 3l11 6-11 6zM3 14l11 6 11-6M3 19l11 6 11-6"/></svg>Foil unlocked</div>
      <div class="foil-cradle">${face}</div>
      <div class="foil-process" aria-hidden="true">${["M4 3h12l4 4v14H4zM8 9h6M8 13h8M8 17h4","M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5","M11 3q0 9 9 10-9 0-9 9 0-9-9-9 9-1 9-10zM19 2v6m-3-3h6"].map(path=>`<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`).join("<i></i>")}</div>
      <p>${role.name} · ${CARDS[id].name}</p>
      <div class="key-actions">
        <button type="button" class="btn compare" disabled>Standard</button>
        <button type="button" class="primary" autofocus>Skip</button>
      </div>
    </div>`;
  dialog.onpointermove = scale ? e => {
    const rect = dialog.getBoundingClientRect();
    dialog.style.setProperty("--glint", (100 * (e.clientX - rect.left) / rect.width) + "%");
  } : null;
  const button=dialog.querySelector<HTMLButtonElement>(".primary")!;
  const compare=dialog.querySelector<HTMLButtonElement>(".compare")!;
  const art=dialog.querySelector<HTMLElement>(".card-art")!;
  decorateTerms(dialog.querySelector<HTMLElement>(".card-copy")!);
  function show(shiny:boolean) {
    art.classList.toggle("foil",shiny);
    compare.textContent=shiny?"View standard":"View foil";
  }
  let timer=0;
  function finish() {
    clearTimeout(timer);
    dialog.dataset.stage="open";
    show(true);
    compare.disabled=false;
    button.textContent=action+" →";
    cue("accept",.85);
  }
  compare.onclick=()=>{show(!art.classList.contains("foil"));cue("touch")};
  present(button,finish,done);
  if (!scale) return finish();
  cue("move",.55);
  // Wait for the shared program sprite before starting the foil pass.
  const image=new Image();
  image.src=art.querySelector("image")!.getAttribute("href")!;
  void image.decode().catch(()=>{}).then(()=>{
    if (!dialog.contains(art) || dialog.dataset.stage!=="standard") return;
    timer=window.setTimeout(()=>{
      dialog.dataset.stage="coating";
      art.classList.add("foil");
      cue("link",.46);
      timer=window.setTimeout(finish,850*scale);
    },450*scale);
  });
}
