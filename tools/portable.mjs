/* node tools/portable.mjs /path/to/Relacje.html  •  kept outside the published catalogue */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {esc,makeView,reviewFooter,viewer,reportButton,fmtDate} from './viewer.mjs';
import {brand,editorial,texts,storyContext} from './templates.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const target=resolve(process.argv[2]||join(root,'..','Relacje - podglad.html'));
if(target.startsWith(root)||!target.endsWith('.html'))throw Error('Wybierz plik HTML poza katalogiem strony.');
const read=f=>readFile(join(root,f),'utf8');
const embed=async(f,mime)=>'data:'+mime+';base64,'+(await readFile(join(root,f))).toString('base64');
const catalog=JSON.parse(await read('catalog.json'));
const all=JSON.parse(await read('campaigns.json'));
const apps=catalog.apps.filter(a=>a.featured||a.editorial);
const campaigns=[...all.filter(c=>c.id===catalog.lead),...apps.map(a=>all.find(c=>c.id===a.active))];
const {series,index}=await makeView(root,campaigns,[]);
const initial=series[0].id;
const assets={},images={},proofs={};
for(const c of campaigns)for(const path of Object.values(c.proofs||{}).flat())proofs[path]=await embed(path,'image/jpeg');
for(const c of campaigns)for(const v of c.comparison?.variants||[])images[v.src]=await embed(v.src,'image/webp');
for(const c of series)for(const card of c.cards){
  for(const key of ['full','preview'])assets[card[key]]=await embed(card[key],'image/jpeg');
}
let css=await read('assets/style.css')+'\n'+await read('assets/workshop.css');
for(const f of ['nunito-latin-variable.woff2','nunito-latin-ext-variable.woff2'])css=css.replace(f,await embed('assets/'+f,'font/woff2'));
const js=await read('assets/review-core.js')+'\n'+await read('assets/review.js');
if(/<\/script/i.test(js)||/<\/style/i.test(css))throw Error('Sprawdź dane do osadzenia.');
const shortcuts=apps.map(a=>`<a href="#stories/${esc(a.lead||a.active)}/1" data-shortcut="${esc(a.lead||a.active)}">${esc(a.name)}</a>`).join('');
const extras=campaigns.map(c=>`<article class="portable-post" data-posts="${esc(c.id)}">${texts(c,{single:true})}${editorial(c.editorial,null)}${storyContext(c,{images,single:true})}<a class="to-view" href="#stories/${esc(c.id)}/1">Wróć do relacji</a></article>`).join('');
const html=`<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <meta name="referrer" content="no-referrer">
  <meta name="theme-color" content="#141e2e">
  <title>Relacje do oceny · Mieszko Mahboob</title>
  <style>${css}
    .portable-post{margin:0 0 42px}.portable-post .context{margin-bottom:14px}
    .portable-post .to-view{color:var(--mint);font-size:15px}
    .on-disk .routes a[aria-current=true]{color:var(--mint);text-decoration:underline;text-underline-offset:8px}
    .on-disk .mast{justify-content:space-between}
    .on-disk .read-kind{display:none}
    .on-disk .read-name h1{font-size:clamp(20px,2.1vw,30px)}
    .on-disk .read-head .picker{max-width:54%}
    @media(max-width:820px){.on-disk .read-head .picker{max-width:100%}.on-disk .read-name h1{font-size:clamp(18px,4.7vw,22px)}}
  </style>
</head>
<body class="on-disk">
  <a class="skip" href="#main">Przejdź do treści</a>
  <div class="shell">
    <header class="mast"><a href="#main" class="wordmark">${brand}</a><nav class="routes" aria-label="Przejdź do serii">${shortcuts}</nav>${reportButton()}</header>
    <main id="main">
     ${viewer({series,initial,single:true})}
     <div id="teksty">${extras}</div>
    </main>
    <footer class="legal"><p>Mieszko Mahboob · ${fmtDate(catalog.date)}<br>Oceny zostają w tej przeglądarce. Przed przeniesieniem pliku zapisz ich kopię.</p><a href="#main">Na początek</a></footer>
  </div>
  ${reviewFooter({base:'',index,series,initial,single:true,assets,proofs})}
  <script>${js}</script>
</body>
</html>
`;
await mkdir(dirname(target),{recursive:true});
await writeFile(target,html);
console.log('Podgląd offline. '+series.length+' serii · '+Object.keys(assets).length/2+' plansz · '+(Buffer.byteLength(html)/1e6).toFixed(1)+' MB');
