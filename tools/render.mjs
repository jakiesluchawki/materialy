/* Rebuild locally with node tools/render.mjs. Does not upload or publish anything. */
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {esc,url as href,icon,makeView,viewer,reviewFooter,pad,fmtDate,flatten} from './viewer.mjs';
import {header,texts,editorial,storyContext} from './templates.mjs';

import {frontPage,shortFiles,shortGallery} from './short-series.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const readJSON=async name=>JSON.parse(await readFile(join(root,name+'.json'),'utf8'));
const [catalog,campaigns,archives]=await Promise.all(['catalog','campaigns','archive'].map(readJSON));
const {series,index}=await makeView(root,campaigns,archives);
const byId=id=>series.find(s=>s.id===id);
const date=fmtDate(catalog.date);
const plural=new Intl.PluralRules('pl');
const amount=(n,one,few,many)=>n+' '+({one,few,many}[plural.select(n)]||many);
const slides=n=>amount(n,'plansza','plansze','plansz');
const downloads=(links,prefix='')=>`<div class="downloads">${links.map(([label,link,detail])=>`<a href="${href(link,prefix)}"><span>${esc(label)} ${icon(/\.(?:zip|png|jpg|webp|pdf|txt|json)(?:\?|$)/i.test(link)?'save':'up')}</span>${detail?`<small>${esc(detail)}</small>`:''}</a>`).join('')}</div>`;
function page(title,body,prefix='',current='',subset=[],initial=null){
  return `<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#141e2e">
  <meta name="description" content="Katalog Mieszka Mahbooba. Relacje, posty, karuzele, ilustracje i tapety do pobrania.">
  <meta name="referrer" content="no-referrer">
  <meta name="robots" content="noindex,nofollow">
  <title>${esc(title)} · Materiały</title>
  <link rel="stylesheet" href="${prefix}assets/style.css">
  <link rel="stylesheet" href="${prefix}assets/workshop.css">
  ${!prefix||current==='mieszko'?`<link rel="stylesheet" href="${prefix}assets/relacje.css">`:''}
  <script defer src="${prefix}assets/review-core.js"></script>
  <script defer src="${prefix}assets/review.js?v=6"></script>
</head>
<body>
<a class="skip" href="#main">Przejdź do treści</a>
<div class="shell">
  ${header(catalog.apps,current,prefix)}
  <main id="main">${body}</main>
  <footer class="legal"><p>Mieszko Mahboob · ${date}<br>Oceny zapisują się w tej przeglądarce. Publikacja jest ręczna.</p><a href="${prefix||'./'}">Wszystkie projekty</a></footer>
</div>
${reviewFooter({base:prefix,index,series:subset,initial})}
</body>
</html>`;
}
async function save(path,content){
 const file=join(root,path);await mkdir(dirname(file),{recursive:true});const text=path.endsWith('.html')?content.replace(/[ \t]+$/gm,''):content;
 await writeFile(file,text+'\n');
}

const newest=catalog.apps.filter(a=>a.featured);
const rest=catalog.apps.filter(a=>!a.featured);
for(const c of campaigns){
  for(const reference of c.related||[]){
    const pair=campaigns.find(other=>other.id===reference.id)?.comparison;
    if(pair?.variants?.length!==2)throw Error('Brak porównania '+reference.id);
  }
}
const cards=newest.map(a=>{
 const c=byId(a.active);
 return `<article class="front-story ${esc(a.color)}">
   <a class="open-story" href="${esc(a.id)}/" aria-label="${esc(a.name)} · ${esc(c.title)} · Obejrzyj relacje">
     <div class="front-cover"><img src="${href(a.cover)}" alt="${esc(a.alt)}" width="1100" height="704" fetchpriority="high"></div>
     <div class="front-info"><span class="byline">${esc(a.name)}</span><h2>${esc(c.title)}</h2><p>${esc(c.subtitle)}</p></div>
     <span class="front-action"><span>Obejrzyj serię ${icon('arrow')}</span><span class="counter" data-progress="${esc(c.id)}">${slides(c.cards.length)}</span></span>
   </a>
   <div class="front-jumps"><a href="${esc(a.id)}/#teksty">Teksty</a><a href="${esc(a.id)}/#nowosci-${esc(c.id)}">Co nowego</a><a href="${esc(a.id)}/#materialy">Paczki ${icon('down')}</a></div>
 </article>`;
}).join('');
const others=rest.map(a=>`<a href="${esc(a.id)}/" class="other-story"><img src="${href(a.cover)}" alt="${esc(a.alt)}" width="110" height="85" loading="lazy"><div><h3>${esc(a.name)}</h3><span>${esc(a.short)}</span></div>${icon('right')}</a>`).join('');
const w=catalog.wallpaperSpotlight;
const shared=catalog.shared?`<section class="shared"><div class="section-head"><h2>${esc(catalog.shared.title)}</h2></div><p class="section-note">${esc(catalog.shared.note)}</p>${downloads(catalog.shared.links)}</section>`:'';
const entry=catalog.apps.find(a=>a.editorial);
const authorStory=entry?`<a class="new-author" href="${esc(entry.id)}/#stories/${esc(entry.active)}/1"><b>Wpis i trzy relacje</b><span>${esc(entry.editorial.title)}</span>${icon('arrow')}</a>`:'';
const lead=campaigns.find(c=>c.id===catalog.lead);
const opener=lead?frontPage(lead):`<section class="home-top">
   <div><span class="eyebrow">Mieszko Mahboob <span class="today">${date}</span></span><h1>Nowe opowieści</h1></div>
   <p>Obejrzyj relacje, zaznacz te, które chcesz zachować, i pobierz swój wybór.</p>
 </section>`;
const collection=`${opener}
 <section class="front-list" aria-label="Osobne serie projektów">${cards}</section>
 ${authorStory}
 <section class="older"><div class="section-head"><h2>Więcej projektów</h2><a href="#tapety">Wszystkie tapety ${icon('down')}</a></div><div class="other-list">${others}</div></section>
 <section class="feature latest-wallpaper" id="tapety">
   <img src="${href(w.cover)}" alt="${esc(w.alt)}" width="1100" height="704" loading="lazy">
   <div class="copy"><span class="eyebrow">Chmurnik · ${fmtDate(w.date)}</span><h2>${esc(w.title)}</h2><p>${esc(w.caption)}</p><a class="action primary" href="${href(w.gallery)}">Obejrzyj tapety ${icon('up')}</a></div>
 </section>
 <section class="wallpaper-note"><h2>Wszystkie tapety</h2>${downloads(catalog.wallpaperCollections)}</section>
 ${shared}`;
await save('index.html',page('Relacje, posty i tapety',collection));

function campaignMaterials(c,base,detail=false){
  const home=href('kampanie/'+c.id+'/',base);
  const jump=detail?'':home;
  return `<section class="series-files" id="materialy">
   <div class="section-head"><div><span class="eyebrow">${c.date?fmtDate(c.date):'Z archiwum · wrzesień 2026'}</span><h2>${esc(c.title)}</h2></div>
     ${detail?`<a class="inline" href="${base}${esc(c.hub)}/">Wszystkie serie ${icon('arrow')}</a>`:`<a class="inline" href="${home}#siatka">Zobacz wszystkie grafiki ${icon('arrow')}</a>`}
   </div>
   <p class="section-note">${esc(c.note||c.subtitle)}</p>
   <nav class="tabs" aria-label="Formaty serii">
     <a href="#stories">Relacje</a><a href="#teksty">Teksty</a>
     <a href="${jump}#instagram">Karuzela</a><a href="${jump}#pozostale">Facebook i LinkedIn</a>
     ${c.editorial?`<a href="#trzy-projekty">Wpis autora</a>`:''}
     ${c.updates?`<a href="#nowosci-${esc(c.id)}">Co nowego</a>`:''}
     ${c.wallpaperCount?`<a href="${base}tapety/${esc(c.hub)}/">Tapety</a>`:''}
   </nav>
   ${downloads(c.links,base)}
   <p class="download-hint">Paczki zawierają pełny zestaw. Tylko zaakceptowane relacje pobierzesz w <a href="#stories">podglądzie u góry</a>.</p>
  </section>`;
}

for(const app of catalog.apps){
  const prefix='../',subset=series.filter(s=>s.hub===app.id),current=campaigns.find(c=>c.id===app.active);
  if(!current||!subset.length)throw Error('Brak serii dla '+app.name);
  const featured=campaigns.find(c=>c.id===app.lead);
  const initial=featured?.id||app.active;
  const packs=app.packs.filter(p=>!p.series?.includes(app.active)&&!p.series?.includes(app.lead)).map(pack=>{
    const groups=(pack.series||[]).map(byId);
    const cover=groups[0]?.cards[0].preview;
    const id=groups[0]?'pakiet-'+groups[0].id:'';
    const previews=groups.map(s=>`<a class="inline" href="#stories/${esc(s.id)}/1">${icon('view')} ${groups.length>1?esc(s.title):'Obejrzyj serię'} <span data-progress="${esc(s.id)}">${slides(s.cards.length)}</span></a>`).join('');
    return `<article class="older-pack"${id?` id="${esc(id)}"`:''}>
     ${cover?`<a class="mini-cover" aria-label="Otwórz serię ${esc(pack.title)}" href="#stories/${esc(groups[0].id)}/1"><img src="${href(cover,prefix)}" alt="" width="90" height="160" loading="lazy"></a>`:''}
     <div class="pack-copy">${pack.date?`<time datetime="${esc(pack.date)}">${fmtDate(pack.date)}</time>`:''}<h3>${esc(pack.title)}</h3><p>${esc(pack.note)}</p><div class="pack-ctas">${previews}${pack.gallery?`<a href="${href(pack.gallery,prefix)}">Galeria ${icon('up')}</a>`:''}</div></div>
     <details class="zip-toggle"><summary>Pliki do pobrania ${icon('more')}</summary>${downloads(pack.links,prefix)}</details>
    </article>`;
  }).join('');
  const resources=app.resources?.length?`<section class="resource-grid" aria-label="Podglądy ilustracji">${app.resources.map(r=>`<a href="${href(r.url,prefix)}"><img src="${href(r.image,prefix)}" alt="${esc(r.alt)}" loading="lazy"><h3>${esc(r.title)}</h3></a>`).join('')}</section>`:'';
  const library=app.library?`<a class="action" href="${href(app.library,prefix)}">Pełna biblioteka ${icon('up')}</a>`:'';
  const extras=app.extraLinks?.length?`<section class="shared"><div class="section-head"><h2>Wcześniejsze materiały</h2></div>${downloads(app.extraLinks,prefix)}</section>`:'';
  const wallpapers=app.wallpapers?`<section class="wallpaper-note" id="tapety"><h2>44 tapety na telefon i komputer</h2><p>22 motywy w dwóch osobnych kompozycjach. Oryginalne PNG i paczki do pobrania.</p><a class="action primary" href="${href(app.wallpapers,prefix)}">Otwórz galerię tapet ${icon('arrow')}</a></section>`:app.wallpaperLinks?.length?`<section class="wallpaper-note" id="tapety"><h2>${esc(app.wallpaperTitle||'Tapety Chmurnika')}</h2><p>${esc(app.wallpaperNote)}</p>${downloads(app.wallpaperLinks,prefix)}</section>`:'';
  const about=`<section class="about-project"><div><h2>${esc(app.name)}</h2><p>${esc(app.note)}</p></div><div class="actions">
    <a class="action primary" href="${href(app.web,prefix)}">Otwórz stronę ${icon('up')}</a>
    ${app.store?`<a class="action" href="${href(app.store,prefix)}">App Store ${icon('up')}</a>`:''}${library}
  </div></section>`;
  const earlier=packs?`<section id="archiwum"><div class="section-head"><h2>Inne materiały</h2><span class="count">${esc(app.name)}</span></div>${packs}</section>`:'';
  const screen=viewer({series:subset,initial,base:prefix})+(featured?shortFiles(featured,prefix,false,downloads):'');
  const body=screen+editorial(app.editorial,prefix)+campaignMaterials(current,prefix)+texts(current,{base:prefix})+storyContext(current,{base:prefix})+earlier+resources+extras+wallpapers+about;
  await save(app.id+'/index.html',page(app.name,body,prefix,app.id,subset,initial));
}

for(const campaign of campaigns){
  const prefix='../../',galleryPath='kampanie/'+campaign.id+'/',subset=[byId(campaign.id)];
  const galleryCards=kind=>campaign.cards.map(card=>{
    const n=pad(card.number),story=kind==='stories',path=kind+'/'+n+'.jpg';
    const alt=[card.alt,card.title,card.body,card.note].filter(Boolean).join(' ');
    return `<figure><a href="${story?'#stories/'+esc(campaign.id)+'/'+card.number:path}"><img src="previews/${path}" alt="${esc(alt)}" loading="lazy" width="405" height="${story?'720':'506'}"></a><figcaption><h3>${n}. ${esc(flatten(card.title))}</h3><a href="${path}" download>Pobierz JPG</a></figcaption></figure>`;
  }).join('');
  const screen=viewer({series:subset,initial:campaign.id,base:prefix});
  if(campaign.storiesOnly){
    const body=screen+shortGallery(campaign,prefix,downloads,galleryCards);
    await save(galleryPath+'index.html',page(campaign.title,body,prefix,campaign.hub,subset,campaign.id));
    continue;
  }
  const body=screen+campaignMaterials(campaign,prefix,true)+`
    <section id="siatka"><div class="section-head"><h2>Wszystkie relacje</h2><span class="count">${campaign.cards.length} JPG · 1080 × 1920</span></div>
      <p class="section-note">Wybierz planszę, żeby ją ocenić. <a href="teksty/stories-linki.txt">Teksty i adresy naklejek</a>.</p><div class="story-grid">${galleryCards('stories')}</div>
    </section>
    <section id="instagram"><div class="section-head"><h2>Karuzela na Instagram</h2><span class="count">${campaign.cards.length} JPG · 1080 × 1350</span></div><div class="story-grid">${galleryCards('instagram')}</div></section>
    <section id="pozostale"><div class="section-head"><h2>Pozostałe media</h2></div>
      <div class="feed-grid">${[['facebook/okladka.jpg','Facebook · 1200 × 630','Pobierz okładkę'],['uniwersalne/kwadrat.jpg','Kwadrat · 1080 × 1080','Pobierz grafikę']].map(([path,label,action])=>`<figure><a href="${path}"><img src="${path}" alt="${esc(campaign.title)} · ${esc(label)}" loading="lazy"></a><figcaption><h3>${esc(label)}</h3><a href="${path}" download>${action}</a></figcaption></figure>`).join('')}</div>
      ${downloads([['Dokument LinkedIn','linkedin/'+campaign.id+'.pdf',amount(campaign.cards.length,'strona','strony','stron')+' · PDF'],['Instrukcja publikacji','PUBLIKACJA.txt','Formaty, kolejność i naklejki Link'],['Opisy obrazów','ALT-TEXT.json','Teksty alternatywne'],['Źródła i autorstwo','ZRODLA.txt','Pochodzenie materiałów']])}
    </section>
    ${editorial(campaign.editorial,prefix)}${texts(campaign,{base:prefix})}${storyContext(campaign,{base:prefix})}
    ${campaign.wallpaperCount?`<section class="wallpaper-note"><h2>Tapety projektu</h2><p>Motywy w osobnych kompozycjach na telefon i komputer. Oryginalne PNG bez napisów.</p><a class="action primary" href="../../tapety/${esc(campaign.hub)}/">Otwórz galerię tapet ${icon('arrow')}</a></section>`:''}`;
  await save(galleryPath+'index.html',page(campaign.title,body,prefix,campaign.hub,subset,campaign.id));
  if(!campaign.wallpapers?.length)continue;
  const wallpaperCards = campaign.wallpapers.map(item => `<figure><a href="../../${galleryPath}tapety/${esc(item.file)}"><img src="../../${galleryPath}previews/tapety/${esc(item.file.replace('.png', '.jpg'))}" alt="${esc(item.title)} — ${item.orientation === 'phone' ? 'kompozycja pionowa' : 'kompozycja pozioma'}." loading="lazy"></a><figcaption><h2>${esc(item.title)}</h2><p>${item.orientation === 'phone' ? 'Telefon · 941 × 1672' : 'Komputer · 1672 × 941'} px</p><a href="../../${galleryPath}tapety/${esc(item.file)}" download>Pobierz oryginał PNG</a></figcaption></figure>`).join('');
  const wallpaperZip = campaign.links[0][1].replace('-CALOSC.zip', '-TAPETY.zip');
  await save(`tapety/${campaign.hub}/index.html`, page(`Tapety ${campaign.project}`, `<a class="breadcrumb" href="../../${esc(campaign.hub)}/">Materiały / ${esc(campaign.project)} / Tapety</a><section class="intro campaign-intro"><div><span class="eyebrow">${campaign.wallpaperCount} NOWE MOTYWY · ${campaign.wallpaperCount * 2} PNG</span><h1>${campaign.hub === 'mieszko' ? 'Cztery światy.<br>Razem.' : 'Obrazy, które<br>zostają.'}</h1></div><p>${campaign.hub === 'mieszko' ? 'Chmury, obserwatorium, żaba z kompasem i park w czterech wspólnych scenach.' : esc(campaign.project) + ': filcowe krajobrazy na telefon i komputer.'} Każda orientacja powstała osobno. Bez napisów i powiększania.</p></section>${downloads([['Wszystkie tapety', wallpaperZip, `${campaign.wallpaperCount * 2} oryginalnych PNG · ZIP`], ['Kampania i teksty', `../../${galleryPath}`, 'Stories, Instagram, Facebook i LinkedIn']])}<div class="new-wallpapers">${wallpaperCards}</div><p class="section-note">Rzeczywiste rozmiary generatora: 1672 × 941 oraz 941 × 1672 px. Obrazy są ilustracjami, nie ekranami aplikacji. <a href="../../${galleryPath}ZRODLA.txt">Źródła i autorstwo</a>.</p>`, prefix, campaign.hub));
}

// Keep the established wallpaper gallery, filters, downloads and files intact.
const galleryPath = 'tapety/wiciograwitacja/index.html';
const gallery = await readFile(join(root,galleryPath), 'utf8');
const galleryBody = gallery.match(/<main id="main">([\s\S]*?)<\/main>/)?.[1];
if (!galleryBody) throw new Error('Nie znaleziono treści istniejącej galerii tapet.');
const scripts = [...gallery.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].map(m => m[0]);
const missingScripts = scripts.filter(script => !galleryBody.includes(script) && !/\bsrc=|id="review-data"/.test(script)).join('');
await save(galleryPath, page('Tapety Kosmicznego Laboratorium', galleryBody + missingScripts, '../../', 'wiciograwitacja'));

async function inventory(dir = '') {
  const files = [];
  for (const item of await readdir(join(root,dir), {withFileTypes:true})) {
    const relative = join(dir,item.name);
    if (['.git','.DS_Store'].includes(item.name) || relative === 'manifest.json') continue;
    if (item.isDirectory()) files.push(...await inventory(relative));
    else if (item.isFile()) {
      const data = await readFile(join(root,relative));
      files.push({file:relative,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
    }
  }
  return files.sort((a,b) => a.file.localeCompare(b.file,'en'));
}
await save('manifest.json', JSON.stringify({schemaVersion:1,url:catalog.url,files:await inventory()},null,2));
console.log(`Wygenerowano katalog ${catalog.apps.length} projektów. Zachowano galerie i pliki tapet.`);
