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
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0c1a28"><meta name="description" content="Katalog materiałów Mieszka: kampanie, teksty, ilustracje i tapety do pobrania."><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · Materiały</title><link rel="stylesheet" href="${prefix}assets/style.css"></head><body><a class="skip" href="#main">Przejdź do treści</a><div class="shell"><header class="top"><a class="brand" href="${prefix || './'}">Materiały<span>SOCIALE, TAPETY I PLIKI</span></a><nav class="switcher" aria-label="Wybierz projekt">${catalog.apps.map(app => `<a href="${prefix}${esc(app.id)}/"${current === app.id ? ' aria-current="page"' : ''}>${esc(app.name)}</a>`).join('')}</nav></header><main id="main">${body}</main><footer class="legal"><p>Katalog do przygotowania i ręcznej publikacji materiałów.<br>Aktualizacja: ${esc(date)}.</p><a href="${prefix || './'}">Wszystkie projekty</a></footer></div></body></html>`;
}
async function save(path, html) {
  const file = join(root, path);
  await mkdir(dirname(file), {recursive:true});
  await writeFile(file, html + '\n');
}
const cards = catalog.apps.map(app => `<a class="app-card ${esc(app.color)}" href="${esc(app.id)}/"><img src="${href(app.cover)}" alt="${esc(app.alt)}" width="600" height="420"><div class="copy"><h2>${esc(app.name)}</h2><p>${esc(app.short)}</p><span class="enter">Wybierz materiały <span aria-hidden="true">↗</span></span></div></a>`).join('');
const wallpaperCollections = catalog.wallpaperCollections || [
  ['WICIOGRAWITACJA', 'tapety/wiciograwitacja/', '22 motywy · 44 PNG · telefon i komputer'],
  ['CHMURNIK — Niebo', 'https://jakiesluchawki.github.io/chmurnik/premiera/niebo/#tapety', '20 motywów · oryginały i powiększone 4K'],
  ['CHMURNIK — Astra', 'https://jakiesluchawki.github.io/chmurnik/premiera/astra/#tapety', 'Wcześniejsza kolekcja tapet']
];
const shared = catalog.shared ? `<section class="shared"><div class="section-head"><h2>${esc(catalog.shared.title)}</h2></div><p class="section-note">${esc(catalog.shared.note)}</p>${downloads(catalog.shared.links)}</section>` : '';
await save('index.html', page('Sociale i tapety', `<section class="intro"><div><span class="eyebrow">PAKIETY NA SOCIALE I TAPETY</span><h1>Materiały.<br>Jedno miejsce.</h1></div><p>Wybierz projekt. Dalej czekają kampanie, teksty, ilustracje i pliki do pobrania. Tutaj zbieramy też kolejne materiały przygotowane wspólnie.<br><a class="intro-author" href="mieszko/">Mieszko — opowieść o czterech aplikacjach ↗</a></p></section><section class="apps" aria-label="Aplikacje">${cards}</section><section class="feature"><img src="tapety/wiciograwitacja/desktop/22-za-ostatnia-planeta-desktop.png" alt="Malarski Neptun i mała sonda w głębi kosmosu." width="1672" height="941" loading="lazy"><div class="copy"><span class="eyebrow">WICIOGRAWITACJA</span><h2>Jeszcze chwilę<br>pod gwiazdami.</h2><p>Czwarta kampania i dwa najnowsze motywy tapet. Każdy osobno skomponowany na komputer i telefon.</p><div class="actions"><a class="action primary" href="https://jakiesluchawki.github.io/kosmiczne-laboratorium/assetySM/jeszcze-chwile/">Otwórz kampanię</a><a class="action" href="tapety/wiciograwitacja/">Wszystkie 44 tapety</a></div></div></section><section class="wallpaper-note" id="tapety"><h2>Wszystkie tapety.</h2><p>Galerie, pojedyncze pliki i gotowe archiwa na telefon oraz komputer.</p>${downloads(wallpaperCollections)}</section>${shared}`));

for (const app of catalog.apps) {
  const prefix = '../';
  const packs = (app.packs || []).map((pack,i) => `<article class="pack"><div><span class="eyebrow">${pack.gallery ? 'PAKIET' : 'MATERIAŁY'} ${String(i+1).padStart(2,'0')}</span><h3>${esc(pack.title)}</h3><p>${esc(pack.note)}</p>${pack.gallery ? `<a class="gallery-link" href="${href(pack.gallery,prefix)}">Obejrzyj całą galerię ↗</a>` : ''}</div>${downloads(pack.links,prefix)}</article>`).join('');
  const resources = app.resources?.length ? `<section class="resource-grid" aria-label="Podglądy ilustracji">${app.resources.map(r => `<a href="${href(r.url,prefix)}"><img src="${href(r.image,prefix)}" alt="${esc(r.alt)}" loading="lazy"><h3>${esc(r.title)}</h3></a>`).join('')}</section>` : '';
  const library = app.library ? `<div class="library-action"><a class="action" href="${href(app.library,prefix)}">Pełna biblioteka ${esc(app.name)} ↗</a></div>` : '';
  const extras = app.extraLinks?.length ? `<section class="shared"><div class="section-head"><h2>Wcześniejsze materiały.</h2></div>${downloads(app.extraLinks,prefix)}</section>` : '';
  const wallpapers = app.wallpapers ? `<section class="wallpaper-note" id="tapety"><h2>44 tapety. Telefon i komputer.</h2><p>22 motywy w dwóch osobnych kompozycjach. Oryginalne PNG i paczki do pobrania.</p><a class="action primary" href="${href(app.wallpapers,prefix)}">Otwórz galerię tapet ↗</a></section>` : app.wallpaperLinks?.length ? `<section class="wallpaper-note" id="tapety"><h2>${esc(app.wallpaperTitle || 'Tapety CHMURNIKA.')}</h2><p>${esc(app.wallpaperNote)}</p>${downloads(app.wallpaperLinks,prefix)}</section>` : '';
  await save(`${app.id}/index.html`, page(app.name, `<a class="breadcrumb" href="../">Materiały / Wszystkie projekty</a><section class="app-hero ${esc(app.color)}"><div><span class="eyebrow">MATERIAŁY PROJEKTU</span><h1>${esc(app.name)}</h1><p>${esc(app.note)}</p><div class="actions"><a class="action primary" href="${href(app.web,prefix)}">Otwórz WWW</a>${app.store ? `<a class="action" href="${href(app.store,prefix)}">Aplikacja w App Store</a>` : ''}</div></div><img src="${href(app.cover,prefix)}" alt="${esc(app.alt)}" width="600" height="420"></section><div class="section-head"><h2>${esc(app.sectionTitle || 'Wybierz opowieść.')}</h2>${app.sectionNote ? '' : '<span class="count">Instagram · Stories · Facebook · LinkedIn</span>'}</div>${app.sectionNote ? `<p class="section-note">${esc(app.sectionNote)}</p>` : ''}<section class="packs" aria-label="Pakiety ${esc(app.name)}">${packs}</section>${resources}${library}${extras}${wallpapers}`, prefix, app.id));
}

// Campaign exports and wallpaper collections share the existing catalogue layout.
const campaigns = JSON.parse(await readFile(join(root, 'campaigns.json'), 'utf8').catch(() => '[]'));
for (const campaign of campaigns) {
  const prefix = '../../';
  const galleryPath = `kampanie/${campaign.id}/`;
  const localDownloads = downloads(campaign.links, prefix);
  const galleryCards = kind => campaign.cards.map(card => {
    const number = String(card.number).padStart(2, '0');
    const alt = `${card.title.replaceAll('\n', ' ')} ${card.body}${card.note ? ' ' + card.note : ''}`;
    return `<figure><a href="${kind}/${number}.jpg"><img src="previews/${kind}/${number}.jpg" alt="${esc(alt)}" loading="lazy" width="405" height="${kind === 'stories' ? '720' : '506'}"></a><figcaption><h3>${number}. ${esc(card.title.replaceAll('\n', ' '))}</h3><a href="${kind}/${number}.jpg" download>Pobierz JPG</a></figcaption></figure>`;
  }).join('');
  const copy = ['instagram', 'facebook', 'linkedin', 'short'].map(key => `<details class="copy-panel"><summary>${esc(key === 'short' ? 'Threads, Bluesky, Mastodon i X' : key === 'linkedin' ? 'LinkedIn' : key === 'instagram' ? 'Instagram' : 'Facebook')}</summary><p>${esc(campaign.captions[key]).replaceAll('\n', '<br>')}</p></details>`).join('');
  const body = `<a class="breadcrumb" href="../../${esc(campaign.hub)}/">Materiały / ${esc(campaign.project)}</a><section class="intro campaign-intro"><div><span class="eyebrow">${esc(campaign.project)} · NOWA OPOWIEŚĆ</span><h1>${esc(campaign.title)}.</h1></div><p>10 Stories, 10 plansz karuzeli, Facebook, dokument LinkedIn, krótkie posty i ${campaign.wallpaperCount} nowe motywy tapet. Komplet do oceny autora i ręcznej publikacji.</p></section>${localDownloads}<nav class="gallery-nav" aria-label="Formaty kampanii"><a href="#stories">Stories</a><a href="#instagram">Instagram</a><a href="#pozostale">Facebook i LinkedIn</a><a href="#teksty">Teksty</a><a href="../../tapety/${esc(campaign.hub)}/">Tapety</a></nav><section id="stories"><div class="section-head"><h2>Stories — cała opowieść.</h2><span class="count">10 JPG · 1080 × 1920</span></div><p class="section-note">Kolejność 01–10. Naklejkę Link dodasz w pustym polu poniżej ilustracji. <a href="teksty/stories-linki.txt">Teksty i docelowe adresy</a>.</p><div class="story-grid">${galleryCards('stories')}</div></section><section id="instagram"><div class="section-head"><h2>Karuzela na Instagram.</h2><span class="count">10 JPG · 1080 × 1350</span></div><div class="story-grid">${galleryCards('instagram')}</div></section><section id="pozostale"><div class="section-head"><h2>Pozostałe media.</h2></div><div class="feed-grid"><figure><a href="facebook/okladka.jpg"><img src="facebook/okladka.jpg" alt="${esc(campaign.title)} — okładka Facebook." loading="lazy" width="1200" height="630"></a><figcaption><h3>Facebook · 1200 × 630</h3><a href="facebook/okladka.jpg" download>Pobierz grafikę</a></figcaption></figure><figure><a href="uniwersalne/kwadrat.jpg"><img src="uniwersalne/kwadrat.jpg" alt="${esc(campaign.title)} — kwadrat do krótkich postów." loading="lazy" width="1080" height="1080"></a><figcaption><h3>Kwadrat · 1080 × 1080</h3><a href="uniwersalne/kwadrat.jpg" download>Pobierz grafikę</a></figcaption></figure></div>${downloads([['Dokument LinkedIn', `linkedin/${campaign.id}.pdf`, '10 stron · PDF'], ['Instrukcja publikacji', 'PUBLIKACJA.txt', 'Formaty, kolejność i naklejki Link'], ['Alt text', 'ALT-TEXT.json', 'Opisy obrazów'], ['Źródła i autorstwo', 'ZRODLA.txt', 'Publiczne źródła i pochodzenie materiałów']])}</section><section id="teksty"><div class="section-head"><h2>Teksty do publikacji.</h2></div>${copy}</section><section class="wallpaper-note"><h2>${campaign.hub === 'mieszko' ? 'Cztery projekty, wspólne tapety.' : 'Nowe tapety projektu.'}</h2><p>${campaign.wallpaperCount} motywy w osobnych kompozycjach na telefon i komputer. Oryginalne PNG, bez napisów i powiększania.</p><a class="action primary" href="../../tapety/${esc(campaign.hub)}/">Otwórz galerię tapet ↗</a></section>`;
  await save(`${galleryPath}index.html`, page(campaign.title, body, prefix, campaign.hub));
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
