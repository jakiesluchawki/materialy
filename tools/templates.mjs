import {esc,icon,reportButton,fmtDate} from './viewer.mjs';

export const logo = `<svg width="30" height="32" viewBox="0 0 34 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M2 8.5 17 2l15 6.5L17 15Z" fill="currentColor"/><path d="m2 16.9 15 6.6 15-6.6M2 25.3l15 6.6 15-6.6"/></svg>`;
export const brand = `${logo}<span>Materiały</span>`;
export function header(apps,current,prefix){
 return `<header class="mast">
   <a class="wordmark" href="${prefix||'./'}" aria-label="Materiały · wszystkie projekty">${brand}</a>
   <button type="button" class="nav-button plain" aria-label="Projekty" data-menu aria-controls="projekty" aria-expanded="false">${icon('menu')}<span>Projekty</span></button>
   <nav id="projekty" class="routes" aria-label="Wybierz projekt">
    ${apps.map(a=>`<a href="${prefix}${esc(a.id)}/"${a.id===current?' aria-current="page"':''}>${esc(a.name)}</a>`).join('')}
   </nav>
   ${reportButton()}
 </header>`;
}
export function copyBlock(id,value){
 return `<div class="copybox"><p id="${esc(id)}">${esc(value)}</p><button class="plain" data-copy="${esc(id)}">${icon('copy')} Kopiuj tekst</button></div>`;
}
export function editorial(post,prefix=''){
 if(!post)return '';
 return `<section class="feature-text" id="trzy-projekty">
    <div><span class="eyebrow">Mieszko · ${fmtDate(post.date)}</span><h2>${esc(post.title)}</h2>${prefix===null?'':`<a href="${prefix}autor/trzy-projekty.txt" download>${icon('save')} Pobierz TXT</a>`}</div>
    ${copyBlock('mieszko-post',post.body)}
 </section>`;
}
function postContents(c,key,title,{single=false,base=''}){
 const copy=copyBlock(c.id+'-'+key,c.captions[key]);
 if(!c.proofs)return copy;
 const kind=c.proofs[key]?key:'square',paths=c.proofs[kind],multi=paths.length>1;
 const [w,h]={instagram:[405,506],linkedin:[406,540],facebook:[700,367],square:[460,460]}[kind];
 const caption={instagram:'Karuzela',linkedin:'Dokument PDF',facebook:'Okładka na Facebook',square:'Kwadrat'}[kind];
 const plates=paths.map((path,i)=>{
   const a=c.cards[i];
   const alt=multi?[a.alt,a.title,a.body].filter(Boolean).join(' '):c.coverAlt;
   return `<img ${i?'hidden ':''}data-file="${esc(path)}" ${i||single?'':'src="'+esc(base+path)+'"'} alt="${esc(alt)}" loading="lazy" decoding="async" width="${w}" height="${h}">`;
 }).join('');
 const original=kind==='linkedin'?'linkedin/'+c.id+'.pdf':kind==='facebook'?'facebook/okladka.jpg':kind==='square'?'uniwersalne/kwadrat.jpg':'paczki/'+c.id+'-instagram.zip';
 const action={instagram:'Pobierz karuzelę i tekst',linkedin:'Otwórz PDF',facebook:'Pobierz okładkę',square:'Pobierz kwadrat'}[kind];
 const get=single?'':`<a class="inline" href="${esc(base+'kampanie/'+c.id+'/'+original)}" ${kind==='linkedin'?'target="_blank" rel="noopener"':'download'}>${icon(kind==='linkedin'?'paper':'save')} ${action}</a>`;
 return `<div class="post-with-picture">
   <div class="post-picture ${kind}" role="group" aria-label="${esc(title)} · ${caption}" data-display>
    <div class="post-file">${plates}</div>
    ${multi?`<div class="paging" hidden>
      <button type="button" class="move" data-page="-1" aria-label="Poprzednia strona" disabled>${icon('left')}</button>
      <span aria-live="polite">${caption} · <b data-sheet>1 / ${paths.length}</b></span>
      <button type="button" class="move" data-page="1" aria-label="Następna strona">${icon('right')}</button>
    </div>`:''}
   </div>
   <div class="post-words">${copy}${get}</div>
 </div>`;
}

export function texts(c,opts={}){
 if(c.storiesOnly)return `<section class="texts" id="posty-${esc(c.id)}">
   <div class="section-head"><h2>Teksty i linki</h2></div>
   ${c.cards.map(card=>`<details class="copy-panel"><summary>${card.number}. ${esc(card.title)}${icon('more')}</summary>${copyBlock(c.id+'-'+card.number,[card.title,card.body,card.link].filter(Boolean).join('\n\n'))}</details>`).join('')}
 </section>`;
 const labels={instagram:'Instagram',facebook:'Facebook',linkedin:'LinkedIn',...(c.captions.short?
   {short:'Threads, Bluesky, Mastodon i X'}:{threads:'Threads',bluesky:'Bluesky',mastodon:'Mastodon',x:'X'})};
 return `<section class="texts" id="${opts.single?'posty-'+esc(c.id):'teksty'}">
   <div class="section-head"><h2>${opts.single?esc(c.project):'Teksty postów'}</h2><span class="count">${esc(c.status||'Z archiwum')}</span></div>
   ${Object.entries(labels).map(([key,title])=>`<details class="copy-panel"><summary>${title}${icon('more')}</summary>${postContents(c,key,title,opts)}</details>`).join('')}
 </section>`;
}
function pair(c,{base='',images={}}){
 const q=c.comparison;
 if(!q)return '';
 const id='porownanie-'+esc(c.id);
 return `<article class="compare compare-${esc(q.kind)}" id="${id}" data-compare>
   <div class="compare-intro">
     <h3 id="${id}-title">${esc(q.title)}</h3>
     <p>${esc(q.body)}</p>
     <div class="compare-switch" role="group" aria-labelledby="${id}-title" hidden>
       ${q.variants.map((v,i)=>`<button type="button" aria-controls="${id}-${i}" aria-pressed="${i===0}">${esc(v.label)}</button>`).join('')}
     </div>
   </div>
   <div class="compare-scene">
     ${q.variants.map((v,i)=>`<figure id="${id}-${i}"><img src="${images[v.src]||esc(base+v.src)}" alt="${esc(v.alt)}" width="${v.width}" height="${v.height}" loading="eager" decoding="async">
       <figcaption>${esc(v.caption)}</figcaption></figure>`).join('')}
   </div>
   <p class="compare-note">${esc(q.note)}</p>
 </article>`;
}
export function storyContext(c,opts={}){
 if(c.related?.length){
   return `<section class="context" id="obok-siebie"><div class="section-head"><h2>Obejrzyj z bliska</h2></div>
     <nav class="tabs" aria-label="Porównania w projektach">${c.related.map(k=>`<a href="${opts.single?'#stories/'+esc(k.id)+'/1':(opts.base||'')+esc(k.hub)+'/#porownanie-'+esc(k.id)}"${opts.single?' data-pair-jump="'+esc(k.id)+'"':''}>${esc(k.name)} ${icon('arrow')}</a>`).join('')}</nav>
   </section>`;
 }
 if(!c.updates?.length)return '';
 return `<section class="context" id="nowosci-${esc(c.id)}">
   <div class="section-head"><h2>Co się zmieniło</h2><span class="count">${esc(c.version.includes(fmtDate(c.date))?c.version:c.version+' · '+fmtDate(c.date))}</span></div>
   ${pair(c,opts)}
   <div class="change-list">${c.updates.map(([t,body,u,action])=>`<article>
    <h3>${esc(t)}</h3><p>${esc(body)}</p><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(action)} ${icon('up')}</a>
   </article>`).join('')}</div>
   <details class="refs"><summary>Źródła i przykłady ${icon('more')}</summary>
     ${c.sources.map(([t,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ${icon('up')}</a>`).join('')}
   </details>
 </section>`;
}
