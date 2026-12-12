import {esc,icon,url,pad} from './viewer.mjs';

export function frontPage(lead) {
 const gallery='kampanie/'+lead.id+'/';
 const n=lead.cards.length;
 const words=lead.title.split(' ');
 const split=Math.ceil(words.length/2);
 return `<section class="cover-story" aria-labelledby="temat">
   <div class="cover-copy">
     <div class="cover-author"><span>Mieszko Mahboob</span><span data-progress="${esc(lead.id)}">${n} relacji</span></div>
     <h1 id="temat">${esc(words.slice(0,split).join(' '))} <span>${esc(words.slice(split).join(' '))}</span></h1>
     <p>${esc(lead.subtitle)}</p>
     <div class="cover-buttons">
       <a class="open-six" href="${url(gallery)}">Obejrzyj i oceń ${icon('arrow')}</a>
       <a class="take-six" download href="${url(lead.links[0][1])}">${icon('save')} Pobierz ${n} relacji</a>
     </div>
   </div>
   <a class="cover-art" href="${url(gallery)}" aria-label="Obejrzyj serię „${esc(lead.title)}”" tabindex="-1">
     <img src="assets/okladki/${esc(lead.id)}.webp" width="1280" height="824" alt="${esc(lead.cards[0].alt)}" fetchpriority="high">
     <img class="cover-night" src="assets/okladki/${esc(lead.id)}-noc.webp" width="1280" height="824" alt="" fetchpriority="low" aria-hidden="true">
   </a>
 </section>
 <div class="after-cover"><h2>Osobno o każdym projekcie</h2></div>`;
}

export function shortFiles(c,base,detail,downloads) {
 const location=detail?'materialy':'materialy-'+c.id;
 const gallery=url('kampanie/'+c.id+'/',base);
 const entries=c.cards.filter(a=>a.link).map(a=>`<li>
   <a href="${url(a.link)}" target="_blank" rel="noopener noreferrer"><span>${pad(a.number)}</span> ${esc(a.label)} ${icon('up')}</a>
   <span hidden id="adres-${esc(c.id)}-${a.number}">${esc(a.link)}</span>
   <button class="plain" data-copy="adres-${esc(c.id)}-${a.number}" type="button" aria-label="Kopiuj link · ${esc(a.title)}">${icon('link')} Kopiuj link</button>
 </li>`).join('');
 return `<section class="series-files six-files" id="${location}">
   <div class="section-head"><h2>${esc(c.title)}</h2>
     <a class="inline" href="${detail?'#siatka':gallery+'#siatka'}">${icon('tiles')} Wszystkie plansze</a>
   </div>
   <p class="section-note">${esc(c.note)}</p>
   ${downloads(c.links,base)}
   <h3>Linki do naklejek</h3>
   <ul class="sticker-list">${entries}</ul>
 </section>`;
}

export function shortGallery(c,base,downloads,cards){
 return shortFiles(c,base,true,downloads)+`<section id="siatka">
   <div class="section-head"><h2>Wszystkie plansze</h2>
     <a class="inline" href="${base}${esc(c.hub)}/">Pozostałe serie autora ${icon('arrow')}</a>
   </div>
   <div class="story-grid six-wide">${cards('stories')}</div>
 </section>`;
}
