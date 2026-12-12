/* No accounts, cookies or uploads. Only the displayed version of a frame can be approved. */
(() => {
  'use strict';
  const ns='materialy/oceny/1/';
  const slug=(id,card)=>id+'/'+card.number+'/'+card.stamp;
  const empty=()=>({rating:'',note:''});
  const valid=x=>!!x&&['','ok','fix'].includes(x.rating)&&typeof x.note==='string'&&x.note.length<=4000;
  const has=x=>!!(x.rating||x.note.trim());
  const clean=x=>({rating:x.rating,note:x.note});
  const pl={'':'Bez oceny',ok:'Akceptuję',fix:'Do poprawy'};
  const pad=n=>String(n).padStart(2,'0');
  function notebook(index,storage,onError){
    const memory=new Map(), slots=new Map();
    for(const s of index)for(const card of s.cards)slots.set(slug(s.id,card),{s,card});
    let disk=storage, message=false;
    function failed(){
      disk=null;
      if(!message){ message=true; onError?.() }
    }
    function get(id,card){
      const k=slug(id,card);
      if(memory.has(k))return memory.get(k);
      let value;
      try{value=disk?.getItem(ns+k)}catch{failed()}
      if(value)try{
        const data=JSON.parse(value);
        if(valid(data)){memory.set(k,clean(data));return memory.get(k)}
      }catch{ /* Ignore incomplete records. */ }
      return empty();
    }
    function save(id,card,value){
      const k=slug(id,card);
      if(!valid(value)||!slots.has(k))throw Error('Nieznana plansza lub ocena.');
      const saved=clean(value);
      memory.set(k,saved);
      if(disk)try{
        if(has(saved))disk.setItem(ns+k,JSON.stringify(saved));
        else disk.removeItem(ns+k);
      }catch{ failed() }
    }
    function list(){
      const result=[];
      for(const [key,{s,card}] of slots){
        const x=get(s.id,card);
        if(has(x))result.push({key,series:s.id,project:s.project,title:s.title,number:card.number,frame:card.title,stamp:card.stamp,...clean(x)});
      }
      return result;
    }
    function serialize(){
      return JSON.stringify({format:'materialy-oceny',version:1,saved:new Date().toISOString(),items:list()},null,2)+'\n';
    }
    function comments(){
      const lines=['Materiały · moje uwagi',''];
      let last;
      for(const x of list()){
        if(last!==x.series){lines.push(x.project+' · '+x.title);last=x.series}
        lines.push(pad(x.number)+'. '+x.frame+'   /   '+pl[x.rating]);
        if(x.note.trim())lines.push(x.note.trim());
        lines.push('');
      }
      return lines.join('\n');
    }
    function prepare(text){
      const data=JSON.parse(text);
      if(!data||data.format!=='materialy-oceny'||data.version!==1||!Array.isArray(data.items)||data.items.length>5000)throw Error('Niewłaściwa kopia.');
      const seen=new Set(),changes=[];
      let ignored=0,collisions=0,same=0;
      for(const item of data.items){
        if(!valid(item)||typeof item.series!=='string'||typeof item.stamp!=='string'||!Number.isInteger(item.number))throw Error('Niepełny zapis.');
        const k=slug(item.series,item),match=slots.get(k);
        if(!match||seen.has(k)||!has(item)){ignored++;continue}
        seen.add(k);
        const prev=get(item.series,match.card);
        if(prev.rating===item.rating&&prev.note===item.note){same++; continue}
        if(has(prev))collisions++;
        changes.push([match.s.id,match.card,clean(item)]);
      }
      return {changes,ignored,collisions,same};
    }
    return {get,save,list,serialize,comments,prepare,
      refresh(key){if(!disk)return;if(key===null)memory.clear();else if(key.startsWith(ns))memory.delete(key.slice(ns.length));},
      persistent:()=>!!disk
    };
  }

  // The originals are already compressed. A ZIP with stored entries needs no third-party service.
  const table=Uint32Array.from({length:256},(_,i)=>{
    let v=i;
    for(let n=0;n<8;n++)v=(v>>>1)^((v&1)?0xedb88320:0);
    return v>>>0;
  });
  const encoder=new TextEncoder();
  function archive(files,now=new Date()){
    const data=[],directory=[];
    let next=0,dirSize=0;
    const day=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
    const time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
    for(const [name,value] of files){
      const bytes=typeof value==='string'?encoder.encode(value):value;
      const label=encoder.encode(name);
      const n=bytes.length;
      let crc=0xffffffff;
      for(let j=0;j<n;j++)crc=(crc>>>8)^table[(crc^bytes[j])&255];
      const local=new Uint8Array(30+label.length),v=new DataView(local.buffer);
      v.setUint32(0,0x04034b50,true);
      v.setUint16(4,20,true);v.setUint16(6,0x0800,true);
      v.setUint16(10,time,true);v.setUint16(12,day,true);
      v.setUint32(14,(crc^0xffffffff)>>>0,true);
      v.setUint32(18,n,true);v.setUint32(22,n,true);v.setUint16(26,label.length,true);
      local.set(label,30);
      const entry=new Uint8Array(46+label.length),d=new DataView(entry.buffer);
      d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);
      entry.set(local.subarray(4,30),6); d.setUint32(42,next,true);entry.set(label,46);
      data.push(local,bytes);directory.push(entry);
      next+=local.length+n;dirSize+=entry.length;
    }
    const end=new Uint8Array(22),last=new DataView(end.buffer);
    last.setUint32(0,0x06054b50,true);last.setUint16(8,files.length,true);last.setUint16(10,files.length,true);
    last.setUint32(12,dirSize,true);last.setUint32(16,next,true);
    return new Blob([...data,...directory,end],{type:'application/zip'});
  }
  function selectedText(series,cards){
    const lines=[series.project+' · '+series.title,''];
    for(const c of cards){
      lines.push(pad(c.number)+'. '+c.title,c.body);
      if(c.note)lines.push(c.note);
      if(c.link)lines.push(c.label||'Link',c.link);
      if(c.alt&&c.alt!==c.body)lines.push('Opis obrazu   /   '+c.alt);
      lines.push('');
    }
    return lines.join('\n');
  }
  // Match decisions back to the public cards. Never pass a private note to a packager.
  function chosen(series,book){
    return series.map(s=>({series:s,cards:s.cards.filter(c=>book.get(s.id,c).rating==='ok')})).filter(g=>g.cards.length);
  }
  const getExt=path=>path.split('?')[0].split('.').pop().toLowerCase();
  const nameOf=(s,c)=>s.id+'-'+pad(c.number)+'.'+getExt(c.full);
  async function checkFile(bytes,c){
    const png=getExt(c.full)==='png';
    if(bytes.length<300||!(png?bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71:bytes[0]===255&&bytes[1]===216))throw Error('Nie udało się otworzyć oryginału.');
    if(c.signature&&globalThis.crypto?.subtle){
      const hash=await crypto.subtle.digest('SHA-256',bytes);
      const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
      if(!hex.startsWith(c.signature)){
        const err=Error('Oryginał zmienił się od czasu przygotowania podglądu. Sprawdź ponownie planszę „'+c.title+'”.');
        err.name='ChangedOriginal';throw err;
      }
    }
    return bytes;
  }
  async function selectionFiles(groups,load,progress=()=>{},folders=false){
    const files=[],total=groups.reduce((n,g)=>n+g.cards.length,0);
    if(!total)throw Error('Najpierw wybierz plansze.');
    let n=0;
    for(const {series:s,cards} of groups){
      const prefix=folders?s.id+'/':'';
      for(const c of cards){
        progress(++n,total);
        files.push([prefix+nameOf(s,c),await load(c)]);
      }
      files.push([prefix+'Teksty i linki.txt',selectedText(s,cards)]);
    }
    return files;
  }
  globalThis.ReviewTools={notebook,pad,archive,selectedText,chosen,selectionFiles,checkFile,getExt,nameOf,pl};
})();
