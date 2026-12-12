/* Review a series in place. All private state stays in this browser or in a file chosen by its owner. */
(() => {
 'use strict';
 const one=(q,root=document)=>root.querySelector(q);
 const many=(q,root=document)=>Array.from(root.querySelectorAll(q));
 const data=JSON.parse(one('#review-data').textContent);
 const {notebook,pad,archive,selectedText,chosen,selectionFiles,checkFile,getExt,nameOf,pl}=globalThis.ReviewTools;
 const local=location.protocol==='file:';
 const standalone=!!data.single;
 const index=new Map(data.index.map(s=>[s.id,s]));
 const gallery=new Map(data.series.map(s=>[s.id,s]));
 const rootPath=path=>/^(https?:|data:|#)/.test(path)?path:data.base+path;
 const page=path=>!local||/^https?:/.test(path)?rootPath(path):rootPath(path.replace(/\/(?=#|$)/,'/index.html'));
 const media=path=>data.assets?.[path]||rootPath(path);
 const hash=(s,i)=>'#stories/'+s.id+'/'+(i+1);
 const ratingDialog=one('#oceny');
 const fallback=one('#pliki');
 const reader=one('[data-reader]');
 let active=gallery.get(data.initial),position=0,busy=false;
 const text=(tag,content,cls)=>{
   const el=document.createElement(tag);el.textContent=content;
   if(cls)el.className=cls;
   return el;
 };
 const collect=one('[data-collect]'),gatherStatus=one('[data-zip-status]');
 const stop=one('[data-stop-zip]');
 const defaultStatus=gatherStatus.textContent;
 const batch=one('[data-zip]');
 let controller;
 stop.addEventListener('click',()=>controller?.abort());
 let noticeTimer;
 function notice(msg){
   const el=one('#notice');
   clearTimeout(noticeTimer);
   el.textContent=msg;el.hidden=false;
   noticeTimer=setTimeout(()=>{el.hidden=true},3800);
 }
 function memoryOnly(){
   const msg='Przeglądarka nie zapisuje zmian po zamknięciu. Pobierz kopię ocen przed wyjściem.';
   for(const p of many('[data-privacy],[data-warning]')){p.textContent=msg;p.classList.add('warn')}
   notice(msg);
 }
 let storage;
 try{storage=window.localStorage; const k='materialy/test-zapisu';storage.setItem(k,'1');storage.removeItem(k)}catch{storage=null;memoryOnly()}
 const book=notebook(data.index,storage,memoryOnly);
 if(local&&!standalone&&storage){
   one('[data-warning]').textContent='Po otwarciu z dysku oceny mogą być osobne dla każdej strony. Pobierz kopię, jeśli zmieniasz stronę lub urządzenie.';
 }
 function download(file,blob){
   const href=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=href;a.download=file;a.hidden=true;
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(href),60000);
 }
 function simpleFile(name,str){
   download(name,new Blob([str],{type:name.endsWith('.json')?'application/json':'text/plain;charset=utf-8'}));
 }
 async function copy(value){
   try{
     if(!navigator.clipboard)throw Error('offline');
     await navigator.clipboard.writeText(value);
     notice('Skopiowano');
   }catch{
     const box=document.createElement('textarea'),before=document.activeElement;
     box.value=value;box.readOnly=true;
     box.style.cssText='position:fixed;left:-1000px;top:0;width:10px;height:10px';
     document.body.append(box);box.select();
     let copied=false;
     try{copied=document.execCommand('copy')}catch{}
     box.remove();before?.focus({preventScroll:true});
     if(copied)notice('Skopiowano');else window.prompt('Zaznacz i skopiuj tekst',value);
   }
 }
 for(const button of many('[data-copy]')){
   button.addEventListener('click',()=>copy(document.getElementById(button.dataset.copy).textContent));
 }
 if(local&&!standalone){
   for(const a of many('a[href]')){
     const raw=a.getAttribute('href');
     if(!/^(?:[a-z]+:|#)/i.test(raw))a.setAttribute('href',raw.replace(/\/(?=#|$)/,'/index.html'));
   }
 }
 // Display the two source views at the same scale. The full pair still works without scripts.
 for(const block of many('[data-compare]')){
   const controls=one('.compare-switch',block),buttons=many('button',controls);
   const frames=many('figure',block);
   const change=idx=>{
     frames.forEach((f,i)=>f.hidden=i!==idx);
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)));
   };
   change(0);controls.hidden=false;
   for(const [i,b] of buttons.entries())b.addEventListener('click',()=>change(i));
   one('.compare-scene',block).setAttribute('aria-live','polite');
 }
 // Page through the actual deck attached to the post. Only load a page when it is on view.
 for(const box of many('[data-display]')){
   const panel=box.closest('details'),photos=many('[data-file]',box),nav=one('.paging',box);
   let sheet=0;
   function show(i){
     if(!panel.open||!photos[i])return;
     const el=photos[i],file=el.dataset.file;
     if(!el.hasAttribute('src'))el.src=data.proofs?.[file]||rootPath(file);
     photos[sheet].hidden=true;
     el.hidden=false;
     sheet=i;
     if(nav){
       one('[data-sheet]',nav).textContent=(sheet+1)+' / '+photos.length;
       for(const b of many('button',nav))b.disabled=!photos[sheet+Number(b.dataset.page)];
     }
   }
   if(nav){
     nav.hidden=false;
     for(const b of many('button',nav))b.addEventListener('click',()=>show(sheet+Number(b.dataset.page)));
     box.tabIndex=0;
     box.addEventListener('keydown',e=>{
       if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
       e.preventDefault();show(sheet+(e.key==='ArrowRight'?1:-1))
     });
     swipe(one('.post-file',box),delta=>show(sheet+delta));
   }
   panel.addEventListener('toggle',()=>show(sheet));
   if(panel.open)show(0);
 }
 function swipe(el,move){
   let gesture;
   el.addEventListener('touchstart',e=>{gesture=e.touches.length===1?e.touches[0]:null},{passive:true});
   el.addEventListener('touchcancel',()=>{gesture=null},{passive:true});
   el.addEventListener('touchend',e=>{
     const start=gesture;
     gesture=null;
     if(!start||e.touches.length||!e.changedTouches.length)return;
     const t=e.changedTouches[0],x=t.clientX-start.clientX,y=t.clientY-start.clientY;
     if(Math.abs(x)>35&&Math.abs(x)>Math.abs(y)*1.6)move(x<0?1:-1);
   },{passive:true});
 }
 const menu=one('[data-menu]');
 if(menu){
   const nav=document.getElementById(menu.getAttribute('aria-controls'));
   const show=v=>{menu.setAttribute('aria-expanded',v);nav.classList.toggle('is-open',v)};
   menu.addEventListener('click',()=>show(menu.getAttribute('aria-expanded')!=='true'));
   document.addEventListener('click',e=>{if(!menu.contains(e.target))show(false)});
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('is-open')){show(false);menu.focus()}});
 }
 for(const btn of many('[data-close]'))btn.addEventListener('click',()=>btn.closest('dialog').close());
 for(const dialog of many('dialog'))dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const box=dialog.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
 });
 function totals(){
   const rows=book.list(),counts=new Map();
   for(const r of rows)if(r.rating)counts.set(r.series,(counts.get(r.series)||0)+1);
   for(const el of many('[data-total]')){el.textContent=rows.length;el.hidden=!rows.length}
   for(const el of many('[data-progress]')){
     const id=el.dataset.progress,len=index.get(id).cards.length,n=counts.get(id)||0;
     if(!el.dataset.empty)el.dataset.empty=el.textContent;
     el.textContent=n===len?'Całość oceniona':n?'Oceniono '+n+' z '+len:el.dataset.empty;
     el.classList.toggle('done',n===len);
   }
   if(ratingDialog.open)listReviews();
 }
 let pending;
 function resetImport(){
   pending=null;one('[data-recover]').hidden=true;
 }
 const filter=one('[data-filter]');
 filter.addEventListener('change',()=>listReviews());
 function listReviews(){
   const rows=book.list(),approved=rows.filter(x=>x.rating==='ok').length,revise=rows.filter(x=>x.rating==='fix').length;
   one('[data-summary]').textContent=rows.length?
     'Zaakceptowane · '+approved+'    /    Do poprawy · '+revise+'    /    Z uwagami · '+rows.filter(x=>x.note.trim()).length:
     'Nie masz jeszcze ocen. Otwórz serię i przy wybranej planszy kliknij „Akceptuję” lub „Do poprawy”.';
   for(const btn of many('[data-export]'))btn.disabled=!rows.length;
   one('[data-all-block]').hidden=!approved&&!busy;
   collect.disabled=busy||!approved;
   if(!busy)one('span',collect).textContent='Pobierz zaakceptowane ('+approved+')';
   const body=one('[data-feedback]');body.replaceChildren();
   let prev='';
   one('[data-filter-area]').hidden=!rows.length;
   if(!rows.length)filter.value='all';
   const visible=rows.filter(item=>filter.value==='all'||item.rating===filter.value||filter.value==='notes'&&item.note.trim());
   if(rows.length&&!visible.length)body.append(text('p','Nie ma takich plansz. Wybierz inny filtr.','subtle'));
   for(const item of visible){
     const s=index.get(item.series),i=item.number-1;
     if(prev!==item.series){body.append(text('h3',s.project+' · '+s.title));prev=item.series}
     const a=document.createElement('a');
     a.className='review-link';
     a.href=gallery.has(item.series)?hash(s,i):page(s.hub+'/'+hash(s,i));
     const img=new Image();
     img.alt='';img.loading='lazy';img.decoding='async';img.width=40;img.height=71;img.src=media(s.cards[i].preview);
     a.append(img,text('span',pad(item.number)+'   '+item.frame),text('b',pl[item.rating],item.rating));
     if(item.note.trim())a.append(text('small',item.note.trim()));
     a.addEventListener('click',e=>{
       if(e.metaKey||e.shiftKey||e.ctrlKey||e.altKey||!gallery.has(item.series))return;
       e.preventDefault();ratingDialog.close();select(gallery.get(item.series),i,true);
     });
     body.append(a);
   }
 }
 for(const btn of many('[data-report]')){
   btn.hidden=false;btn.addEventListener('click',()=>{resetImport();filter.value='all';listReviews();if(!busy)gatherStatus.textContent=defaultStatus;ratingDialog.showModal();ratingDialog.scrollTop=0});
 }
 for(const btn of many('[data-export]'))btn.addEventListener('click',()=>{
   if(btn.dataset.export==='json')simpleFile('Materialy-oceny.json',book.serialize());
   else simpleFile('Materialy-uwagi.txt',book.comments());
 });
 const input=one('[data-input]');
 one('[data-load]').addEventListener('click',()=>{input.value='';input.click()});
 one('[data-cancel]').addEventListener('click',resetImport);
 function showImport(file){
   const panel=one('[data-recover]'),go=one('[data-confirm]');
   panel.hidden=false;go.hidden=true;
   try{
     const preview=book.prepare(file);
     const {changes,collisions,ignored,same}=preview;
     one('p',panel).textContent='Do wczytania · '+changes.length+'. Zastąpi obecne oceny · '+collisions+'. Bez zmian · '+same+'. Inne wersje lub serie · '+ignored+'.';
     pending={file,summary:JSON.stringify(preview)};
     go.hidden=!changes.length;
   }catch{
     one('p',panel).textContent='Nie rozpoznaję tej kopii. Wybierz plik JSON zapisany przez „Kopia ocen”. Twoje oceny pozostały bez zmian.';
     pending=null;
   }
 }
 input.addEventListener('change',async()=>{
   const f=input.files[0];if(!f)return;
   try{showImport(f.size<5000000?await f.text():'')}catch{showImport('')}
 });
 one('[data-confirm]').addEventListener('click',()=>{
   if(!pending)return;
   const preview=book.prepare(pending.file);
   if(JSON.stringify(preview)!==pending.summary){showImport(pending.file);return}
   for(const [id,card,x] of preview.changes)book.save(id,card,x);
   resetImport();totals();if(active)draw();
   one('[data-summary]').textContent='Wczytano oceny · '+preview.changes.length+'. '+one('[data-summary]').textContent;
 });
 window.addEventListener('storage',e=>{
   if(e.key!==null&&!e.key.startsWith('materialy/oceny/'))return;
   book.refresh(e.key);totals();if(active)paintRatings();
 });
 window.addEventListener('pageshow',e=>{
   if(!e.persisted)return;
   book.refresh(null);totals();if(active)paintRatings();
 });
 totals();
 collect.addEventListener('click',()=>packageSelection(chosen(data.index,book),true));
 if(!reader||!active)return;
 const film=one('[data-thumbs]'),note=one('[data-note]'),noteArea=one('[data-note-area]'),img=one('[data-image]');
 const large=one('[data-large]'),zoom=one('#powiekszenie'),choose=one('[data-change]');
 const showLabel=one('[data-show-label]'),zoomSticker=one('[data-zoom-sticker]'),zoomNote=one('[data-zoom-note]');
 const editor=one('[data-zoom-editor]'),origin=noteArea.parentNode;
 const current=()=>active.cards[position];
 const decision=card=>book.get(active.id,card);
 const approved=()=>active.cards.filter(c=>decision(c).rating==='ok');
 function editNote(visible,focus=false){
   noteArea.hidden=!visible;
   one('[data-open-note]').setAttribute('aria-expanded',String(visible&&!zoom.open));
   zoomNote.setAttribute('aria-expanded',String(visible&&zoom.open));
   if(visible&&focus)note.focus();
 }
 function thumbs(){
   film.replaceChildren();
   active.cards.forEach((card,i)=>{
     const btn=document.createElement('button');
     btn.className='tiny';btn.type='button';
     const im=new Image();im.src=media(card.preview);im.alt='';im.width=72;im.height=128;
     btn.append(im,text('span',pad(card.number)));
     btn.addEventListener('click',()=>select(active,i));
     film.append(btn);
   });
 }
 function paintRatings(){
   const x=decision(current()),status=one('[data-status]');
   status.textContent=x.rating==='ok'?'Zaakceptowana':x.rating==='fix'?'Do poprawy':'Do oceny';
   status.dataset.state=x.rating;
   for(const btn of many('[data-rate]'))btn.setAttribute('aria-pressed',String(x.rating===btn.dataset.rate));
   if(document.activeElement!==note&&note.value!==x.note)note.value=x.note;
   const hasNote=!!x.note.trim();
   one('[data-open-note]').classList.toggle('marked',hasNote);
   zoomNote.classList.toggle('marked',hasNote);
   zoomNote.title=hasNote?'Otwórz zapisaną uwagę':'Uwaga do planszy';
   one('[data-open-note] span').textContent=hasNote?'Uwagi':'Uwaga';
   active.cards.forEach((card,i)=>{
     const btn=film.children[i],outcome=decision(card);
     btn.dataset.state=outcome.rating;
     const hint='Plansza '+card.number+'. '+card.title+' · '+pl[outcome.rating]+(outcome.note.trim()?' · z uwagą':'');
     btn.setAttribute('aria-label',hint);btn.title=hint;btn.setAttribute('aria-current',String(i===position));
   });
   const left=active.cards.filter(c=>!decision(c).rating);
   one('[data-next]').hidden=!left.some(c=>c!==current());
   const n=approved().length;
   batch.disabled=busy||!n;
   if(!busy)one('span',batch).textContent='Pobierz wybór ('+n+')';
 }
 function rate(value){
   const x=decision(current()),rating=x.rating===value?'':value;
   book.save(active.id,current(),{...x,rating});
   if(!zoom.open&&rating==='fix')editNote(true);
   totals();paintRatings();
 }
 function sticker(){
   const visible=!!(current().label&&active.status);
   one('[data-label-demo]').hidden=zoomSticker.hidden=!visible;
   zoomSticker.setAttribute('aria-pressed',String(visible&&showLabel.checked));
   for(const tag of many('[data-sticker]')){
     tag.hidden=!showLabel.checked||!visible;
     one('span',tag).textContent=current().label||'';
   }
 }
 function drawZoom(){
   const c=current();
   one('[data-large-label]').textContent=pad(c.number)+' / '+pad(active.cards.length)+' · '+c.title;
   // A previous bitmap must never stay under a new title while the original is loading.
   large.removeAttribute('src');large.alt=c.alt||c.title;
   large.src=media(c.preview);
   const full=new Image();
   full.onload=()=>{if(zoom.open&&current()===c)large.src=full.src};
   full.src=media(c.full);
   one('[data-large-wrap]').scrollTo(0,0);
 }
 function draw(){
   const c=current();
   if(choose)choose.value=active.id;
   for(const post of many('[data-posts]'))post.hidden=post.dataset.posts!==active.id;
   for(const a of many('[data-shortcut]'))a.setAttribute('aria-current',a.dataset.shortcut===active.id?'true':'false');
   const jump=one('.extras-link');
   const related=many('.older-pack').find(el=>one('a[href^="#stories/'+active.id+'/"]',el));
   const showPair=one('[data-pair-link]'),target=active.related?.[position];
   showPair.hidden=!target&&!active.compare;
   showPair.href=target&&!standalone?page(target.hub+'/#porownanie-'+target.id):'#porownanie-'+(target?.id||active.id);
   if(target&&standalone)showPair.dataset.pairJump=target.id;
   else delete showPair.dataset.pairJump;
   const own=document.getElementById('materialy-'+active.id);
   jump.href=standalone?'#posty-'+active.id:own?'#'+own.id:related?'#'+related.id:'#materialy';
   const whole=one('[data-whole]');
   if(whole){
     whole.hidden=!active.pack;
     if(active.pack){
       whole.href=rootPath(active.pack);
       one('span',whole).textContent='Pobierz '+active.cards.length+' relacji';
     }else whole.removeAttribute('href');
   }
   jump.onclick=()=>{if(related)one('details',related).open=true};
   one('[data-project]').textContent=active.project;
   one('[data-kind]').textContent=active.artwork?'Ilustracje':active.archive?'Z archiwum':'Relacje';
   const order='Plansza '+pad(c.number)+' / '+pad(active.cards.length);
   one('[data-pos]').textContent=order;
   one('[data-title]').textContent=c.title;
   const body=one('[data-body]');
   const short=!!active.pack&&!standalone;
   body.classList.toggle('story-prose',short);
   if(short){
     const paragraphs=c.body.split('\n\n');
     body.replaceChildren(...paragraphs.map((value,i)=>text('span',value,i===paragraphs.length-1?'last-line':'')));
   }else body.textContent=c.body||'';
   one('[data-extra]').textContent=c.note||'';one('[data-extra]').hidden=!c.note;
   one('[data-target]').hidden=one('[data-copy-link]').hidden=!c.link;
   if(c.link){
     one('[data-target]').href=c.link;
     one('[data-target] span').textContent=c.label||'Otwórz link';
   }
   one('[data-origin]').hidden=!active.gallery||!active.archive||standalone;
   if(active.gallery)one('[data-origin]').href=page(active.gallery);
   one('[data-expand]').href=media(c.full);
   img.alt=c.alt||c.title;
   const highResolution=active.status&&(standalone||window.devicePixelRatio>1);
   const displayed=media(highResolution?c.full:c.preview);
   if(img.getAttribute('src')!==displayed){
     img.removeAttribute('src');
     // Reuse the thumbnail while the high-resolution version is arriving.
     img.style.backgroundImage=highResolution&&!standalone?'url('+JSON.stringify(media(c.preview))+')':'';
     img.onload=()=>{img.style.backgroundImage=''};
     img.onerror=highResolution?()=>{img.onerror=null;img.src=media(c.preview)}:null;
     img.src=displayed;
   }
   one('[data-save]').href=media(c.full);one('[data-save]').download=nameOf(active,c);
   one('[data-save] span').textContent='Pobierz '+getExt(c.full).toUpperCase();
   if(/^https:/.test(c.full)){one('[data-save]').target='_blank';one('[data-save]').rel='noopener'}
   else one('[data-save]').removeAttribute('target');
   sticker();
   const x=decision(c);
   note.value=x.note;editNote(!zoom.open&&(!!x.note.trim()||x.rating==='fix'));
   for(const btn of many('[data-move]')){
     const next=position+Number(btn.dataset.move);
     btn.disabled=next<0||next>=active.cards.length;
   }
   if(zoom.open)drawZoom();
   paintRatings();
   const el=film.children[position];
   if(el){
     const f=film.getBoundingClientRect(),b=el.getBoundingClientRect();
     if(b.left<f.left||b.right>f.right)film.scrollLeft+=b.left-f.left-(f.width-b.width)/2;
   }
 }
 // When a frame is selected from below the image, reveal the new frame. Keep
 // the page still while the reader is already in view, including on touch.
 function revealFrame(fromLink){
   if(zoom.open||ratingDialog.open)return;
   const box=reader.getBoundingClientRect();
   const grid=one('.read-grid',reader).getBoundingClientRect();
   const fits=grid.bottom-box.top<=innerHeight+1;
   const fitsWithHeader=grid.bottom+scrollY<=innerHeight+1;
   const clipped=fits&&box.top< -1;
   const pictureAbove=one('[data-picture]',reader).getBoundingClientRect().top< -12;
   if(!fromLink&&!clipped&&!pictureAbove)return;
   const top=fitsWithHeader?0:Math.max(0,box.top+scrollY);
   if(Math.abs(scrollY-top)>1)window.scrollTo({top,behavior:'instant'});
 }
 function select(series,i,scroll=false,replace=true){
   if(!series||i<0||i>=series.cards.length||!Number.isInteger(i))return;
   if(series!==active||!film.children.length){active=series;thumbs()}
   position=i;draw();
   if(replace)try{history.replaceState(null,'',hash(active,i))}catch{}
   if(scroll||replace)revealFrame(scroll);
 }
 function route(scroll=false){
   const match=location.hash.match(/^#stories\/([a-z0-9-]+)\/(\d+)$/);
   const s=match&&gallery.get(match[1]);
   if(s&&s.cards[Number(match[2])-1])select(s,Number(match[2])-1,scroll,false);
   else{
     const deepLink=standalone&&location.hash.match(/^#(?:porownanie|posty)-([a-z0-9-]+)$/);
     const post=deepLink&&gallery.get(deepLink[1]);
     if(post){
       if(active!==post||!film.children.length)select(post,0,false,false);
       document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start'});
     }
     else if(!film.children.length||location.hash==='#stories')select(gallery.get(data.initial),0,false,false);
   }
 }
 if(standalone)document.addEventListener('click',event=>{
   const jump=event.target.closest('a[data-pair-jump]');
   if(!jump||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
   event.preventDefault();
   const id=jump.dataset.pairJump;
   location.hash='porownanie-'+id;
 });
 window.addEventListener('hashchange',()=>route(true));
 for(const anchor of many('a[href^="#stories/"]'))anchor.addEventListener('click',()=>{if(anchor.hash===location.hash)route(true)});
 choose?.addEventListener('change',()=>select(gallery.get(choose.value),0));
 for(const btn of many('[data-rate]'))btn.addEventListener('click',()=>rate(btn.dataset.rate));
 for(const btn of many('[data-move]'))btn.addEventListener('click',()=>select(active,position+Number(btn.dataset.move)));
 one('[data-next]').addEventListener('click',()=>{
   for(let delta=1;delta<active.cards.length;delta++){
     const i=(position+delta)%active.cards.length;
     if(!decision(active.cards[i]).rating){select(active,i);return}
   }
 });
 one('[data-copy-link]').addEventListener('click',()=>copy(current().link));
 one('[data-copy-card]').addEventListener('click',()=>copy([current().title,current().body,current().note].filter(Boolean).join('\n\n')));
 one('[data-open-note]').addEventListener('click',()=>editNote(noteArea.hidden,true));
 note.addEventListener('input',()=>{
   book.save(active.id,current(),{...decision(current()),note:note.value});
   paintRatings();totals();
 });
 showLabel.addEventListener('change',sticker);
 zoomSticker.addEventListener('click',()=>{showLabel.checked=!showLabel.checked;sticker()});
 zoomNote.addEventListener('click',()=>editNote(noteArea.hidden,true));
 zoom.addEventListener('cancel',e=>{
   if(!noteArea.hidden){e.preventDefault();editNote(false);zoomNote.focus()}
 });
 zoom.addEventListener('close',()=>{
   // Use one field in both views, with the same persistence and validation.
   origin.insertBefore(noteArea,film);
   const x=decision(current());
   editNote(!!x.note.trim()||x.rating==='fix');
   large.removeAttribute('src');
 });
 function magnify(wide){
   zoom.classList.toggle('in-detail',wide);
   one('[data-zoom-size]').textContent=wide?'Dopasuj':'Powiększ';
 }
 one('[data-expand]').addEventListener('click',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||typeof zoom.showModal!=='function')return;
   e.preventDefault();magnify(false);editor.append(noteArea);editNote(false);drawZoom();zoom.showModal();
 });
 one('[data-zoom-size]').addEventListener('click',()=>magnify(!zoom.classList.contains('in-detail')));
 large.addEventListener('click',()=>magnify(!zoom.classList.contains('in-detail')));
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   if(e.target.closest('input, textarea, select, [contenteditable=true]')||one('dialog[open]:not(.zoom)'))return;
   const bounds=reader.getBoundingClientRect();
   if(!zoom.open&&(bounds.top>innerHeight*.8||bounds.bottom<innerHeight*.3))return;
   e.preventDefault();select(active,position+(e.key==='ArrowRight'?1:-1));
 });
 for(const el of [one('[data-picture]'),one('[data-large-wrap]')])swipe(el,delta=>{
   if(!zoom.open||!zoom.classList.contains('in-detail'))select(active,position+delta);
 });
 async function original(c,signal){
   if(signal?.aborted)throw Error('Przerwano');
   if(standalone && data.assets[c.full]){
     const raw=atob(data.assets[c.full].split(',')[1]);
     const bytes=new Uint8Array(raw.length);
     for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
     return checkFile(bytes,c);
   }
   if(local&&!standalone&&!/^https:/.test(c.full))throw Error('Plik lokalny');
   const timeout=new AbortController(),cancel=()=>timeout.abort();
   const timer=setTimeout(cancel,30000);
   signal?.addEventListener('abort',cancel,{once:true});
   try{
     const response=await fetch(media(c.full),{credentials:'omit',referrerPolicy:'no-referrer',signal:timeout.signal});
     if(!response.ok)throw Error(String(response.status));
     return checkFile(new Uint8Array(await response.arrayBuffer()),c);
   }finally{
     clearTimeout(timer);
     signal?.removeEventListener('abort',cancel);
   }
 }
 function loose(groups){
   const items=one('[data-loose]');items.replaceChildren();
   for(const {series:s,cards} of groups){
     items.append(text('h3',s.project+' · '+s.title));
     for(const c of cards){
       const link=text('a',pad(c.number)+'. '+c.title);
       link.href=media(c.full);link.download=nameOf(s,c);link.target='_blank';link.rel='noopener';
       items.append(link);
     }
     const words=text('button','Pobierz teksty i linki','batch');
     words.addEventListener('click',()=>simpleFile(s.id+'-teksty.txt',selectedText(s,cards)));
     items.append(words);
   }
   fallback.showModal();
 }
 async function packageSelection(groups,everywhere=false){
   if(!groups.length||busy)return;
   busy=true;
   controller=new AbortController();
   collect.disabled=true;
   if(batch)batch.disabled=true;
   const live=one('span',everywhere?collect:batch);
   const report=msg=>{gatherStatus.textContent=msg;if(!ratingDialog.open)notice(msg)};
   if(everywhere){stop.hidden=false;gatherStatus.textContent='Przygotowuję oryginały w oddzielnych folderach dla każdej serii.'}
   try{
     const files=await selectionFiles(groups,c=>original(c,controller.signal),(i,n)=>{live.textContent='Pakuję '+i+' z '+n},everywhere);
     if(controller.signal.aborted)return report('Pakowanie przerwane.');
     const n=groups.reduce((v,g)=>v+g.cards.length,0);
     if(groups.some(g=>g.cards.some(c=>book.get(g.series.id,c).rating!=='ok')))return report('Wybór zmienił się podczas pakowania. Pobierz go ponownie.');
     download(everywhere?'Materialy-zatwierdzone.zip':groups[0].series.id+'-wybor.zip',archive(files));
     report('Paczka gotowa. W środku '+n+' '+(n===1?'plansza':n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'plansze':'plansz')+', teksty i linki.');
   }catch(error){
     if(controller.signal.aborted)report('Pakowanie przerwane.');
     else if(error.name==='ChangedOriginal')report(error.message);
     else{gatherStatus.textContent=defaultStatus;loose(groups)}
   }finally{
     busy=false;stop.hidden=true;controller=null;
     if(ratingDialog.open)listReviews();
     if(active)paintRatings();
   }
 }
 batch.addEventListener('click',()=>packageSelection(chosen([active],book)));
 one('[data-save]').addEventListener('click',async e=>{
   const c=current(),s=active;
   if((!standalone&&!/^https:/.test(c.full))||e.metaKey||e.shiftKey||e.ctrlKey||e.altKey)return;
   e.preventDefault();
   try{download(nameOf(s,c),new Blob([await original(c)],{type:getExt(c.full)==='png'?'image/png':'image/jpeg'}))}
   catch(error){if(error.name==='ChangedOriginal')notice(error.message);else loose([{series:s,cards:[c]}])}
 });
 route();
})();
