// Run node tools/render.mjs before this check. No network, accounts or author data.
import {readFile,readdir,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {makeView} from './viewer.mjs';
import '../assets/review-core.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const file=(loc,encoding)=>readFile(join(root,loc),encoding);
const read=async n=>JSON.parse(await file(n+'.json','utf8'));
const digest=data=>createHash('sha256').update(data).digest('hex');
const [catalog,campaigns,archives,manifest]=await Promise.all(['catalog','campaigns','archive','manifest'].map(read));
const {series,index}=await makeView(root,campaigns,archives);
const byId=id=>series.find(s=>s.id===id);
const count=series.reduce((sum,s)=>sum+s.cards.length,0);
const {notebook,chosen,selectionFiles,archive,checkFile}=globalThis.ReviewTools;
const allPaths=new Set(manifest.files.map(f=>f.file));
assert.equal(allPaths.size,manifest.files.length);
async function inventory(folder=''){
  for(const entry of await readdir(join(root,folder),{withFileTypes:true})){
    if(['.git','.DS_Store'].includes(entry.name))continue;
    const path=join(folder,entry.name);
    if(entry.isDirectory())await inventory(path);
    else if(path!=='manifest.json')assert(entry.isFile()&&allPaths.has(path),'Missing or non-file: '+path);
  }
}
await inventory();
for(const {file:f,sha256,bytes} of manifest.files){
  const data=await file(f);
  assert.equal(bytes,data.length,f);
  assert.equal(digest(data),sha256,f);
}
for(const app of catalog.apps){
  assert(allPaths.has(app.id+'/index.html'));
  const listed=app.packs.flatMap(p=>p.series||[]).sort();
  const actual=series.filter(s=>s.hub===app.id).map(s=>s.id).sort();
  assert.deepEqual(listed,actual,app.id);
  assert(listed.includes(app.active));
}
for(const s of series){
  assert(/^[a-z0-9-]+$/.test(s.id));
  assert(catalog.apps.some(p=>p.id===s.hub));
  for(const card of s.cards){
    assert(card.title&&card.stamp.length===20&&card.signature.length===20,s.id);
    assert(card.body||card.alt,s.id+' '+card.number);
    assert(allPaths.has(card.preview),card.preview);
    if(!card.full.startsWith('https://')){
      assert(allPaths.has(card.full),card.full);
      assert((await stat(join(root,card.full))).size>0);
      assert(digest(await file(card.full)).startsWith(card.signature),card.full);
    }
  }
}
for(const c of campaigns){
  assert(byId(c.id));
  if(!c.status)continue;
  const dir='kampanie/'+c.id+'/';
  const m=await read(dir+'manifest');
  assert.equal(c.status,m.status);
  for(const v of m.files){
    const row=manifest.files.find(f=>f.file===dir+v.file);
    assert(row&&row.bytes===v.bytes&&row.sha256===v.sha256,dir+v.file);
  }
  if(c.storiesOnly){
    assert.equal(m.stories,c.cards.length);
    assert.deepEqual(m.channels,['Stories']);
    assert.equal(m.files.filter(f=>f.file.startsWith('stories/')).length,c.cards.length);
    for(const [,target] of c.links)assert(allPaths.has(target),target);
    const pack=await file(byId(c.id).pack);
    assert.equal(pack.readUInt32LE(0),0x04034b50);
    const text=await file(dir+'teksty/stories-linki.txt','utf8');
    for(const a of c.cards){
      assert(text.includes(a.body));
      if(a.link)assert(text.includes(a.label+'\n'+a.link));
      const f=m.files.find(v=>v.file==='stories/'+String(a.number).padStart(2,'0')+'.jpg');
      assert.equal(f.width,1080);assert.equal(f.height,1920);
    }
    continue;
  }
  const formats=['instagram','facebook','linkedin','threads','bluesky','mastodon','x'];
  if(!c.captions.short)assert.equal(new Set(formats.map(k=>c.captions[k])).size,formats.length,c.id);
  for(const key of formats){
    const t=await file(dir+'teksty/'+key+'.txt','utf8');
    assert.equal(t.trimEnd(),c.captions[key]||c.captions.short);
  }
  if(c.proofs)for(const kind of ['instagram','linkedin','square','facebook']){
    const frames=c.proofs[kind];
    assert.equal(frames.length,['instagram','linkedin'].includes(kind)?c.cards.length:1);
    for(const f of frames)assert(allPaths.has(f),f);
  }
  for(const v of c.comparison?.variants||[])assert(allPaths.has(v.src),v.src);
}
const pages=[...allPaths].filter(s=>s.endsWith('.html'));
for(const path of pages){
  const html=await file(path,'utf8');
  assert(!html.includes('>undefined<')&&!html.includes('href="undefined"'),path);
  assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1,path);
  const match=html.match(/<script type="application\/json" id="review-data">([\s\S]*?)<\/script>/);
  assert(match,path);
  const view=JSON.parse(match[1]);
  assert.deepEqual(view.index,JSON.parse(JSON.stringify(index)),path);
  if(view.initial)assert(view.series.some(s=>s.id===view.initial));
  for(const row of view.series)assert.deepEqual(row,JSON.parse(JSON.stringify(byId(row.id))),row.id);
}
const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const journal=notebook(index,storage);
const A=index[0],B=index[1],a=A.cards[0],b=A.cards[1];
const privateMarker='Kontrola · próbuję óść < & >';
const yes={rating:'ok',note:privateMarker};
const fix={rating:'fix',note:'Sprawdzić rytm.'};
assert.equal(journal.list().length,0);
journal.save(A.id,a,yes);
journal.save(A.id,b,fix);
journal.save(B.id,B.cards[0],{rating:'ok',note:''});
journal.save(B.id,B.cards[1],{rating:'',note:'Sama uwaga'});
assert.equal(notebook(index,storage).list().length,4);
assert(journal.comments().includes(privateMarker));
const draft=journal.serialize();
const copy=notebook(index,null);
const imported=copy.prepare(draft);
assert.equal(imported.changes.length,4);
for(const line of imported.changes)copy.save(...line);
assert.deepEqual(journal.list(),copy.list());
assert.equal(copy.prepare(draft).same,4);
copy.save(A.id,a,fix);
assert.equal(copy.prepare(draft).collisions,1);
const old=JSON.parse(draft);
old.items[0].stamp='stale';
assert.equal(copy.prepare(JSON.stringify(old)).ignored,1);
old.items[0].rating='invalid';
assert.throws(()=>copy.prepare(JSON.stringify(old)));
assert.throws(()=>copy.prepare('incorrect file'));
assert.throws(()=>journal.save(A.id,{...a,stamp:'stale'},yes));
assert.throws(()=>journal.save(A.id,a,{rating:'fix',note:'x'.repeat(4001)}));
assert.equal(copy.get(A.id,a).rating,'fix');
const groups=chosen(index,journal);
assert.equal(groups.length,2);
assert(groups.every(g=>g.cards.length===1&&g.cards[0].number===1));
const files=await selectionFiles(groups,async c=>checkFile(await file(c.full),c),()=>{},true);
assert.equal(files.length,4);
const zip=Buffer.from(await archive(files).arrayBuffer());
assert(zip.readUInt32LE(0)===0x04034b50);
assert(!zip.includes(privateMarker)&&!zip.includes(fix.note)&&!zip.includes('Sama uwaga'));
const bytes=await file(a.full);
bytes[50]^=3;
await assert.rejects(checkFile(bytes,a),{name:'ChangedOriginal'});
await assert.rejects(checkFile(Buffer.from('html'),a));
const diskless=notebook(index,{setItem(){throw Error('Storage disabled')},getItem(){}});
diskless.save(A.id,a,yes);assert(!diskless.persistent());assert.equal(diskless.list().length,1);
const elsewhere=notebook(index,storage);elsewhere.get(A.id,a);
journal.save(A.id,a,{rating:'',note:''});
elsewhere.refresh(null);assert.equal(elsewhere.get(A.id,a).rating,'');
assert.equal(store.size,3);
console.log(JSON.stringify({ok:true,projects:catalog.apps.length,series:series.length,cards:count,pages:pages.length,files:allPaths.size,customZip:files.length}));
