import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const url = (link,base='') => esc(/^(?:https?:|#)/.test(link) ? link : base+link);
export const flatten = s => s.replace(/\s+/g,' ').trim();
export const pad = n => String(n).padStart(2,'0');
export const json = data => JSON.stringify(data).replaceAll('<','\\u003c');
const hash = data => createHash('sha256').update(data).digest('hex');
export const fmtDate = date => new Intl.DateTimeFormat('pl-PL',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));

const marks = {
  arrow:'M4 12h16M14 6l6 6-6 6', up:'M6 18 18 6M6 6h12v12', down:'M12 4v16m-6-6 6 6 6-6',
  left:'M15 5l-7 7 7 7', right:'m9 5 7 7-7 7', close:'M6 6l12 12M18 6 6 18',
  save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4', zip:'M4 8h16v12H4zM3 4h18v4H3zm6 8h6',
  yes:'m4 12 5 5L20 6', fix:'m5 15 11-11q1.5-1.5 3 0l1 1q1.5 1.5 0 3L9 19l-5 1zm9-9 4 4',
  reviews:'M4 4h16v13H9l-5 4zm4 5h8m-8 4h5', note:'M4 4h16v13H9l-5 4zM12 7v7m-3.5-3.5h7',
  copy:'M9 8h11v13H9zM5 16H3V3h11v2', link:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 4a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  enlarge:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5', more:'m6 9 6 6 6-6',
  tiles:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z', menu:'M3 6h18M3 12h18M3 18h18',
  paper:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h6',
  view:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm7 0a3 3 0 1 1 6 0 3 3 0 0 1-6 0Z'
};
export const icon = key => `<svg class="symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${marks[key]}"/></svg>`;
export const reportButton=()=>`<button type="button" class="journal" data-report hidden>${icon('reviews')}<span>Moje uwagi</span><b data-total hidden></b></button>`;

// A change to either the exported pixels or the target of a sticker retires the previous decision.
export async function makeView(root,campaigns,archives){
 const local=await Promise.all(campaigns.map(async c=>{
   const base=`kampanie/${c.id}/`;
   const cards=await Promise.all(c.cards.map(async a=>{
     const image=`stories/${pad(a.number)}.jpg`;
     const full=base+image,preview=base+'previews/'+image;
     const signature=hash(await readFile(join(root,full))).slice(0,20);
     if(a.signature && signature!==a.signature)throw Error('Plik kampanii nie zgadza się z wersją tekstu. '+full);
     return {...a,signature,full,preview,width:1080,height:1920};
   }));
   return {id:c.id,project:c.project,hub:c.hub,title:c.title,subtitle:c.subtitle,status:c.status,date:c.date||'2026-09-07',archive:!c.status,compare:!!c.comparison,related:c.related,pack:c.storiesOnly?c.links[0][1]:undefined,gallery:base,cards};
 }));
 const series=[...local,...archives].map(c=>({...c,cards:c.cards.map(a=>{
    const stamp=hash(JSON.stringify([a.signature,a.title,a.body,a.link,a.label,a.note,a.alt])).slice(0,20);
    return {...a,title:flatten(a.title),stamp};
 })}));
 const index=series.map(({id,hub,project,title,archive,cards})=>({id,hub,project,title,archive,cards:cards.map(({number,title,stamp,signature,body,link,label,alt,note,full,preview})=>({number,title,stamp,signature,body,link,label,alt,note,full,preview}))}));
 if(new Set(series.map(c=>c.id)).size!==series.length)throw Error('Powtórzony identyfikator serii.');
 if(series.some(c=>!c.cards.length||c.cards.some((a,i)=>a.number!==i+1)))throw Error('Kolejność plansz wymaga sprawdzenia.');
 return {series,index};
}

export function viewer({series,initial,base='',single=false}){
 const c=series.find(s=>s.id===initial), first=c.cards[0], multi=series.length>1;
 const controls=series.map(s=>`<option value="${esc(s.id)}"${s.id===initial?' selected':''}>${esc((single?s.project+' · ':'')+s.title)}${s.archive?' ('+s.date.slice(0,7).split('-').reverse().join('.')+')':''}</option>`).join('');
 return `<section class="review" id="stories" aria-label="Podgląd i ocena relacji" data-reader>
   <div class="read-head">
     <div class="read-name"><h1 data-project>${esc(c.project)}</h1><span class="read-kind" data-kind>Relacje</span></div>
     ${multi?`<label class="picker"><span class="sr-only">Wybierz serię</span>${icon('tiles')}<select data-change>${controls}</select>${icon('more')}</label>`:`<span class="single-title">${esc(c.title)}</span>`}
     ${single?`<a class="extras-link" href="#teksty">Posty ${icon('down')}</a>`:`<a class="extras-link" href="#materialy">Materiały ${icon('down')}</a>`}
   </div>
   <div class="read-grid">
    <div class="read-picture" data-picture>
     <button type="button" class="move prev" data-move="-1" aria-label="Poprzednia plansza">${icon('left')}</button>
     <div class="full-picture">
       <a data-expand href="${single?'#stories':url(first.full,base)}" aria-label="Powiększ planszę"><img ${single?'':'src="'+url(first.preview,base)+'"'}  alt="${esc(first.alt||first.title)}" width="540" height="960" loading="eager" fetchpriority="high" data-image draggable="false"><span class="expand-hint">${icon('enlarge')}</span></a>
       <span data-sticker class="sticker" hidden>${icon('link')}<span></span></span>
     </div>
     <button type="button" class="move next" data-move="1" aria-label="Następna plansza">${icon('right')}</button>
    </div>
    <div class="read-content">
     <div class="read-topline">
       <span data-pos aria-live="polite" aria-atomic="true">Plansza 01 / ${pad(c.cards.length)}</span>
       <span class="read-status" data-status>Do oceny</span>
       <button class="plain skip-read" type="button" data-next title="Przejdź do kolejnej planszy bez oceny">Następna do oceny ${icon('arrow')}</button>
     </div>
     <div class="read-words">
       <h2 data-title>${esc(first.title)}</h2>
       <p data-body>${esc(first.body)}</p>
       <p class="side-note" data-extra hidden></p>
       <div class="read-links" data-links>
         <a class="source" data-target target="_blank" rel="noopener noreferrer">${icon('up')}<span></span></a>
         <button type="button" class="plain" data-copy-link title="Kopiuj adres do naklejki Link">${icon('link')} Kopiuj link</button>
         <button type="button" class="plain" data-copy-card>${icon('copy')} Kopiuj tekst</button>
       </div>
     </div>
     <div class="rating">
       <button type="button" class="rate accept" data-rate="ok" aria-pressed="false">${icon('yes')} Akceptuję</button>
       <button type="button" class="rate revise" data-rate="fix" aria-pressed="false">${icon('fix')} Do poprawy</button>
       <button type="button" class="rate note" data-open-note aria-label="Uwaga do planszy" aria-expanded="false" aria-controls="uwaga">${icon('note')} <span>Uwaga</span></button>
     </div>
     <div class="note-area" data-note-area hidden>
       <label for="uwaga">Twoja uwaga do tej planszy</label>
       <textarea id="uwaga" placeholder="Co chcesz tu zmienić?" rows="2" maxlength="4000" data-note></textarea>
     </div>
     <div class="film" role="group" aria-label="Przejdź do wybranej planszy" data-thumbs></div>
     <div class="take-row${!single&&series.some(s=>s.pack)?' with-whole':''}">
       <button type="button" class="batch" data-zip disabled>${icon('zip')} <span>Pobierz wybór (0)</span></button>
       <a class="get-one" data-save href="${single?'#stories':url(first.full,base)}" download>${icon('save')}<span>Pobierz JPG</span></a>
       ${!single&&series.some(s=>s.pack)?`<a class="get-one whole-series" data-whole ${c.pack?'href="'+url(c.pack,base)+'"':'hidden'} download>${icon('zip')}<span>Pobierz całość</span></a>`:''}
     </div>
     <div class="privacy"><p data-privacy>Akceptacja dodaje planszę do paczki. Oceny i uwagi zostają w tej przeglądarce.</p>
       <label class="label-demo" title="Naklejka jest widoczna wyłącznie w podglądzie. Na Instagramie dodaj ją po wczytaniu JPG." data-label-demo><input type="checkbox" data-show-label> Pokaż naklejkę Link</label></div>
     <p class="open-set"><a data-pair-link hidden>Porównaj oba widoki ${icon('down')}</a><a data-origin target="_blank" rel="noopener" hidden>Galeria źródłowa ${icon('up')}</a></p>
    </div>
   </div>
   <noscript><p>Do przewijania i zapisywania ocen potrzebujesz JavaScriptu. ${single?'':'<a href="#materialy">Wszystkie pliki</a>'}</p></noscript>
 </section>
 <dialog id="powiekszenie" class="zoom" aria-label="Powiększona plansza">
   <div class="zoom-top"><span data-large-label aria-live="polite"></span>
   <button type="button" class="plain zoom-tool" data-zoom-sticker aria-pressed="false" aria-label="Pokaż naklejkę Link" title="Pokaż naklejkę Link" hidden>${icon('link')}<span>Naklejka</span></button>
   <button type="button" class="plain zoom-tool" data-zoom-note aria-expanded="false" aria-controls="uwaga" aria-label="Uwaga do planszy" title="Uwaga do planszy">${icon('note')}<span>Uwaga</span></button>
   <button type="button" class="plain" data-zoom-size>Powiększ</button>
   <button type="button" class="plain" data-close aria-label="Zamknij podgląd">${icon('close')}</button></div>
   <div class="zoom-inner" data-large-wrap>
     <div class="zoom-frame">
       <img data-large draggable="false" alt="">
       <span data-sticker class="sticker" hidden>${icon('link')}<span></span></span>
     </div>
   </div>
   <div data-zoom-editor></div>
   <div class="zoom-controls"><button type="button" class="move" data-move="-1" aria-label="Wstecz">${icon('left')}</button>
     <button type="button" data-rate="ok" class="rate accept" aria-pressed="false">${icon('yes')} Akceptuję</button>
     <button type="button" data-rate="fix" class="rate revise" aria-pressed="false">${icon('fix')} Do poprawy</button>
     <button type="button" class="move" data-move="1" aria-label="Dalej">${icon('right')}</button></div>
 </dialog>`;
}

export function reviewFooter(data){
 return `<dialog class="sheet-modal" id="oceny" aria-labelledby="oceny-title">
   <header><h2 id="oceny-title">Moje uwagi</h2><button class="plain" type="button" data-close aria-label="Zamknij uwagi">${icon('close')}</button></header>
   <p class="subtle" data-summary></p>
   <div class="collect" data-all-block hidden>
     <button type="button" class="batch" data-collect>${icon('zip')} <span>Wszystkie zaakceptowane</span></button>
     <button type="button" class="plain" data-stop-zip hidden>Przerwij</button>
     <p class="subtle" role="status" data-zip-status>ZIP zawiera zaakceptowane grafiki i teksty z wybranych serii. Uwagi pozostają osobno.</p>
   </div>
   <div class="sheet-tools">
     <button type="button" data-export="txt">${icon('save')} Uwagi w TXT</button>
     <button type="button" data-export="json">${icon('save')} Kopia ocen</button>
     <button type="button" data-load>Wczytaj kopię</button>
     <input type="file" accept=".json,application/json" hidden data-input>
   </div>
   <p class="subtle" data-warning>Plik TXT możesz przekazać do poprawek. Kopia ocen przenosi Twój wybór i uwagi między przeglądarkami.</p>
   <div class="recover" data-recover hidden><p></p><button class="batch" data-confirm>Wczytaj oceny</button><button type="button" class="plain" data-cancel>Anuluj</button></div>
   <div class="feedback-filter" data-filter-area hidden>
     <label for="filtr-ocen">Pokaż na liście</label>
     <select id="filtr-ocen" data-filter>
       <option value="all">Wszystkie decyzje i uwagi</option>
       <option value="ok">Zaakceptowane</option>
       <option value="fix">Do poprawy</option>
       <option value="notes">Z uwagą</option>
     </select>
   </div>
   <div data-feedback></div>
 </dialog>
 <dialog class="sheet-modal" id="pliki" aria-labelledby="pliki-title">
   <header><h2 id="pliki-title">Wybrane plansze</h2><button type="button" class="plain" data-close aria-label="Zamknij listę">${icon('close')}</button></header>
   <p class="subtle">Ta przeglądarka nie mogła spakować wszystkich oryginałów. Pobierz wybrane pliki osobno.</p>
   <div data-loose></div>
 </dialog>
 <div role="status" id="notice" class="notice" hidden></div>
 <script type="application/json" id="review-data">${json(data)}</script>`;
}
