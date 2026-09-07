import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(await readFile(join(root, 'catalog.json'), 'utf8'));
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href = (url, prefix = '') => esc(/^(?:https?:|#)/.test(url) ? url : prefix + url);
const date = new Intl.DateTimeFormat('pl-PL', {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(catalog.date + 'T12:00:00Z'));
const downloads = (links, prefix = '') => `<div class="downloads">${links.map(([label,url,detail]) => `<a href="${href(url,prefix)}">${esc(label)}${detail ? `<small>${esc(detail)}</small>` : ''}</a>`).join('')}</div>`;
function page(title, body, prefix = '', current = '') {
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0c1a28"><meta name="description" content="Katalog materiałów Mieszka: kampanie, teksty, ilustracje i tapety do pobrania."><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · Materiały</title><link rel="stylesheet" href="${prefix}assets/style.css"></head><body><a class="skip" href="#main">Przejdź do treści</a><div class="shell"><header class="top"><a class="brand" href="${prefix || './'}">Materiały<span>SOCIALE, TAPETY I PLIKI</span></a><nav class="switcher" aria-label="Wybierz aplikację">${catalog.apps.map(app => `<a href="${prefix}${esc(app.id)}/"${current === app.id ? ' aria-current="page"' : ''}>${esc(app.name)}</a>`).join('')}</nav></header><main id="main">${body}</main><footer class="legal"><p>Katalog do przygotowania i ręcznej publikacji materiałów.<br>Aktualizacja: ${esc(date)}.</p><a href="${prefix || './'}">Wszystkie aplikacje</a></footer></div></body></html>`;
}
async function save(path, html) {
  const file = join(root, path);
  await mkdir(dirname(file), {recursive:true});
  await writeFile(file, html + '\n');
}
const cards = catalog.apps.map(app => `<a class="app-card ${esc(app.color)}" href="${esc(app.id)}/"><img src="${href(app.cover)}" alt="${esc(app.alt)}" width="600" height="420"><div class="copy"><h2>${esc(app.name)}</h2><p>${esc(app.short)}</p><span class="enter">Wybierz materiały <span aria-hidden="true">↗</span></span></div></a>`).join('');
const wallpaperCollections = [
  ['WICIOGRAWITACJA', 'tapety/wiciograwitacja/', '22 motywy · 44 PNG · telefon i komputer'],
  ['CHMURNIK — Niebo', 'https://jakiesluchawki.github.io/chmurnik/premiera/niebo/#tapety', '20 motywów · oryginały i powiększone 4K'],
  ['CHMURNIK — Astra', 'https://jakiesluchawki.github.io/chmurnik/premiera/astra/#tapety', 'Wcześniejsza kolekcja tapet']
];
const shared = catalog.shared ? `<section class="shared"><div class="section-head"><h2>${esc(catalog.shared.title)}</h2></div><p class="section-note">${esc(catalog.shared.note)}</p>${downloads(catalog.shared.links)}</section>` : '';
await save('index.html', page('Sociale i tapety', `<section class="intro"><div><span class="eyebrow">PAKIETY NA SOCIALE I TAPETY</span><h1>Materiały.<br>Jedno miejsce.</h1></div><p>Wybierz projekt. Dalej czekają kampanie, teksty, ilustracje i pliki do pobrania. Tutaj zbieramy też kolejne materiały przygotowane wspólnie.</p></section><section class="apps" aria-label="Aplikacje">${cards}</section><section class="feature"><img src="tapety/wiciograwitacja/desktop/22-za-ostatnia-planeta-desktop.png" alt="Malarski Neptun i mała sonda w głębi kosmosu." width="1672" height="941" loading="lazy"><div class="copy"><span class="eyebrow">WICIOGRAWITACJA</span><h2>Jeszcze chwilę<br>pod gwiazdami.</h2><p>Czwarta kampania i dwa najnowsze motywy tapet. Każdy osobno skomponowany na komputer i telefon.</p><div class="actions"><a class="action primary" href="https://jakiesluchawki.github.io/kosmiczne-laboratorium/assetySM/jeszcze-chwile/">Otwórz kampanię</a><a class="action" href="tapety/wiciograwitacja/">Wszystkie 44 tapety</a></div></div></section><section class="wallpaper-note" id="tapety"><h2>Wszystkie tapety.</h2><p>Galerie, pojedyncze pliki i gotowe archiwa na telefon oraz komputer.</p>${downloads(wallpaperCollections)}</section>${shared}`));

for (const app of catalog.apps) {
  const prefix = '../';
  const packs = (app.packs || []).map((pack,i) => `<article class="pack"><div><span class="eyebrow">${app.resources ? 'MATERIAŁY' : 'PAKIET'} ${String(i+1).padStart(2,'0')}</span><h3>${esc(pack.title)}</h3><p>${esc(pack.note)}</p>${pack.gallery ? `<a class="gallery-link" href="${href(pack.gallery,prefix)}">Obejrzyj całą galerię ↗</a>` : ''}</div>${downloads(pack.links,prefix)}</article>`).join('');
  const resources = app.resources?.length ? `<section class="resource-grid" aria-label="Podglądy ilustracji">${app.resources.map(r => `<a href="${href(r.url,prefix)}"><img src="${href(r.image,prefix)}" alt="${esc(r.alt)}" loading="lazy"><h3>${esc(r.title)}</h3></a>`).join('')}</section>` : '';
  const library = app.library ? `<div class="library-action"><a class="action" href="${href(app.library,prefix)}">Pełna biblioteka ${esc(app.name)} ↗</a></div>` : '';
  const extras = app.extraLinks?.length ? `<section class="shared"><div class="section-head"><h2>Wcześniejsze materiały.</h2></div>${downloads(app.extraLinks,prefix)}</section>` : '';
  const wallpapers = app.wallpapers ? `<section class="wallpaper-note" id="tapety"><h2>44 tapety. Telefon i komputer.</h2><p>22 motywy w dwóch osobnych kompozycjach. Oryginalne PNG i paczki do pobrania.</p><a class="action primary" href="${href(app.wallpapers,prefix)}">Otwórz galerię tapet ↗</a></section>` : app.wallpaperLinks?.length ? `<section class="wallpaper-note" id="tapety"><h2>Tapety CHMURNIKA.</h2><p>${esc(app.wallpaperNote)}</p>${downloads(app.wallpaperLinks,prefix)}</section>` : '';
  await save(`${app.id}/index.html`, page(app.name, `<a class="breadcrumb" href="../">Materiały / Wszystkie aplikacje</a><section class="app-hero ${esc(app.color)}"><div><span class="eyebrow">MATERIAŁY PROJEKTU</span><h1>${esc(app.name)}</h1><p>${esc(app.note)}</p><div class="actions"><a class="action primary" href="${href(app.web,prefix)}">Otwórz WWW</a>${app.store ? `<a class="action" href="${href(app.store,prefix)}">Aplikacja w App Store</a>` : ''}</div></div><img src="${href(app.cover,prefix)}" alt="${esc(app.alt)}" width="600" height="420"></section><div class="section-head"><h2>${esc(app.sectionTitle || 'Wybierz opowieść.')}</h2>${app.sectionNote ? '' : '<span class="count">Instagram · Stories · Facebook · LinkedIn</span>'}</div>${app.sectionNote ? `<p class="section-note">${esc(app.sectionNote)}</p>` : ''}<section class="packs" aria-label="Pakiety ${esc(app.name)}">${packs}</section>${resources}${library}${extras}${wallpapers}`, prefix, app.id));
}
// Keep the established wallpaper gallery, filters, downloads and files intact.
const galleryPath = 'tapety/wiciograwitacja/index.html';
const gallery = await readFile(join(root,galleryPath), 'utf8');
const galleryBody = gallery.match(/<main id="main">([\s\S]*?)<\/main>/)?.[1];
if (!galleryBody) throw new Error('Nie znaleziono treści istniejącej galerii tapet.');
const scripts = [...gallery.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].map(m => m[0]);
const missingScripts = scripts.filter(script => !galleryBody.includes(script)).join('');
await save(galleryPath, page('Tapety WICIOGRAWITACJI', galleryBody + missingScripts, '../../', 'wiciograwitacja'));

async function inventory(dir = '') {
  const files = [];
  for (const item of await readdir(join(root,dir), {withFileTypes:true})) {
    const relative = join(dir,item.name);
    if (item.name === '.git' || relative === 'manifest.json') continue;
    if (item.isDirectory()) files.push(...await inventory(relative));
    else if (item.isFile()) {
      const data = await readFile(join(root,relative));
      files.push({file:relative,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
    }
  }
  return files.sort((a,b) => a.file.localeCompare(b.file,'en'));
}
await save('manifest.json', JSON.stringify({schemaVersion:1,url:catalog.url,files:await inventory()},null,2));
console.log(`Wygenerowano katalog ${catalog.apps.length} projektów; galeria i pliki tapet zachowane.`);
