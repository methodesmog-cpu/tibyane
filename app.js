'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const app=$('#app'), audio=$('#audio');
const store={get(k,d){try{const v=localStorage.getItem('tibyan.'+k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('tibyan.'+k,JSON.stringify(v))}catch{}}};
const RIW={hafs:'حفص عن عاصم',warsh:'ورش عن نافع'};
let riwaya=store.get('riwaya','hafs'), reciter=store.get('reciter',null), track=store.get('track',null);
let favS=store.get('favS',[]), favR=store.get('favR',[]);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=s=>s.replace(/[ً-ٰٟ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').trim();
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t.h);t.h=setTimeout(()=>t.classList.remove('show'),2600)};

/* ---- القراء: القائمة الكاملة من mp3quran، ومعها قائمة احتياطية ---- */
const full=Array.from({length:114},(_,i)=>i+1);
const F=(name,riw,server,style='مرتل')=>({key:server,name,riw,server,style,list:full});
const M='https://server';
let reciters=[
 F('إبراهيم الأخضر','hafs',M+'6.mp3quran.net/akdr/'),
 F('ماهر المعيقلي','hafs',M+'12.mp3quran.net/maher/'),
 F('مشاري العفاسي','hafs',M+'8.mp3quran.net/afs/'),
 F('محمود خليل الحصري','hafs',M+'13.mp3quran.net/husr/'),
 F('محمد صديق المنشاوي','hafs',M+'10.mp3quran.net/minsh/'),
 {...F('عبدالعزيز سحيم','warsh',M+'16.mp3quran.net/a_sheim/Rewayat-Warsh-A-n-Nafi/'),list:[1,18,31,50,56,67,72,75,112]},
 F('رشيد بلعالية','warsh',M+'6.mp3quran.net/bl3/Rewayat-Warsh-A-n-Nafi/'),
 F('محمود خليل الحصري','warsh',M+'13.mp3quran.net/husr/Rewayat-Warsh-A-n-Nafi/'),
 F('العيون الكوشي','warsh',M+'11.mp3quran.net/koshi/'),
 F('القارئ ياسين','warsh',M+'11.mp3quran.net/qari/'),
 F('إبراهيم الدوسري','warsh',M+'10.mp3quran.net/ibrahim_dosri/Rewayat-Warsh-A-n-Nafi/'),
 F('محمد سايد','warsh',M+'16.mp3quran.net/m_sayed/Rewayat-Warsh-A-n-Nafi/')
];
const isDZ=r=>/الجزائري|بلعاليه|حمامه|سحيم|القارئ ياسين/.test(norm(r.name))||/\/(qari|bl3|a_sheim)\//.test(r.server);
const DZ=reciters.filter(isDZ);
const withDZ=list=>[...list,...DZ.filter(d=>!list.some(r=>r.server===d.server))];
/* ---- كل الروايات: نستخرج اسم الرواية من اسم المصحف ---- */
const rLabel=k=>RIW[k]||k;
const ORDER=['hafs','warsh','قالون عن نافع','البزي عن ابن كثير','قنبل عن ابن كثير','الدوري عن أبي عمرو','السوسي عن أبي عمرو','هشام عن ابن عامر','ابن ذكوان عن ابن عامر','شعبة عن عاصم','الدوري عن الكسائي','خلف عن حمزة','خلاد عن حمزة','أبو الحارث عن الكسائي','رويس عن يعقوب','روح عن يعقوب','إسحاق عن خلف','إدريس عن خلف'];
const NRE=/(?:^|[\s(\-–:])(حفص|ورش|قالون|البزي|قنبل|الدوري|السوسي|شعب[ةه]|خلف|خلاد|هشام|ابن ذكوان|ابن وردان|ابن جماز|رويس|روح|[إا]دريس|[إا]سحاق|[أا]بو الحارث)\s+عن\s+((?:[أا]بي|[أا]بو|ابن|بن)\s+)?([^\s\-–—()،:]+)/;
function riwOf(name){
  const n=String(name).replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/\s+/g,' ');
  const m=n.match(NRE);
  if(!m){return n.includes('ورش')?'warsh':n.includes('حفص')?'hafs':'روايات أخرى'}
  let who=m[1].replace('شعبه','شعبة').replace(/^ادريس/,'إدريس').replace(/^اسحاق/,'إسحاق').replace(/^ابو/,'أبو'),
      imam=((m[2]||'').replace(/^ابي/,'أبي').replace(/^ابو/,'أبو')+m[3]).trim();
  if(who==='حفص'&&imam==='عاصم')return 'hafs';
  if(who==='ورش'&&imam==='نافع')return 'warsh';
  return who+' عن '+imam;
}
const hue=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);
let live='loading';
function parse(json){
  const out=[];
  for(const r of json.reciters||[]) for(const m of r.moshaf||[]){
    if(!/^https?:/.test(m.server||''))continue;
    const riw=riwOf(m.name);
    out.push({key:m.server,name:r.name,riw,server:m.server.replace(/^http:/,'https:'),style:m.name,list:String(m.surah_list).split(',').map(Number).filter(Boolean)});
  }
  return out.sort((a,b)=>a.name.localeCompare(b.name,'ar'));
}
async function loadReciters(){
  live='loading';
  try{
    const res=await fetch('https://mp3quran.net/api/v3/reciters?language=ar');
    const list=parse(await res.json());
    if(!list.length)throw 0;
    reciters=withDZ(list);live='ok';store.set('cache',list);
  }catch{
    const c=store.get('cache',null);
    if(c){reciters=withDZ(c);live='ok'}else live='fail';
  }
  if(['#reciters','#algeria','#listen','#favorites'].includes(location.hash))render();
}
const current=()=>{const f=reciters.find(r=>r.key===reciter);return f&&(f.riw===riwaya||!RIW[f.riw])?f:reciters.find(r=>r.riw===riwaya)};

/* ---- المشغل ---- */
const time=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
function load(t,at=0){
  track=t;store.set('track',t);
  audio.src=t.server+String(t.s).padStart(3,'0')+'.mp3';
  if(at)audio.addEventListener('loadedmetadata',()=>audio.currentTime=at,{once:true});
  $('#pTitle').textContent='سورة '+NAMES[t.s-1];
  $('#pSub').textContent=t.name+' · '+rLabel(t.riw);
  $('#pDown').href=audio.src;
  $('#player').hidden=false;document.body.classList.add('playing');
  if('mediaSession' in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:'سورة '+NAMES[t.s-1],artist:t.name,album:'تبيان',artwork:[{src:'assets/icon-512.png',sizes:'512x512',type:'image/png'}]});
}
const start=()=>audio.play().catch(e=>{if(e.name!=='AbortError')toast('تعذّر التشغيل، تحقق من الاتصال')});
function play(s,r=current()){
  if(!r)return toast('لا يوجد قارئ لهذه الرواية');
  if(!r.list.includes(s))return toast('هذه السورة غير متوفرة لدى هذا القارئ');
  load({s,server:r.server,name:r.name,riw:r.riw,list:r.list});start();
}
function step(d){
  if(!track)return;
  const s=track.list[track.list.indexOf(track.s)+d];
  if(s){load({...track,s});start()}
}
$('#pPlay').onclick=()=>audio.paused?start():audio.pause();
$('#pPrev').onclick=()=>step(-1);$('#pNext').onclick=()=>step(1);
$('#pRepeat').onclick=e=>{audio.loop=!audio.loop;e.target.classList.toggle('on',audio.loop);e.target.setAttribute('aria-pressed',audio.loop)};
$('#pRate').onchange=e=>audio.playbackRate=audio.defaultPlaybackRate=+e.target.value;
$('#pClose').onclick=()=>{audio.pause();$('#player').hidden=true;document.body.classList.remove('playing')};
$('#pSeek').oninput=e=>{if(isFinite(audio.duration))audio.currentTime=e.target.value/1000*audio.duration};
const nowMark=()=>$$('.rcard').forEach(c=>{const b=c.querySelector('[data-pick]');const r=reciters.find(x=>x.key===b?.dataset.pick);c.classList.toggle('now',!!(r&&track&&track.server===r.server&&!audio.paused))});
audio.addEventListener('play',nowMark);audio.addEventListener('pause',nowMark);
audio.onplay=()=>$('#pPlay').textContent='إيقاف';
audio.onpause=()=>{$('#pPlay').textContent='تشغيل';store.set('pos',{src:audio.src,t:audio.currentTime})};
audio.onended=()=>step(1);
audio.onerror=()=>toast('تعذّر تحميل التلاوة');
let saved=0;
audio.ontimeupdate=()=>{
  $('#pCur').textContent=time(audio.currentTime);$('#pDur').textContent=time(audio.duration);
  $('#pSeek').value=audio.duration?audio.currentTime/audio.duration*1000:0;
  if(Date.now()-saved>4000){saved=Date.now();store.set('pos',{src:audio.src,t:audio.currentTime})}
};
if('mediaSession' in navigator)for(const [a,f] of Object.entries({play:start,pause:()=>audio.pause(),previoustrack:()=>step(-1),nexttrack:()=>step(1)}))navigator.mediaSession.setActionHandler(a,f);

/* ---- قصص الأنبياء والمعجزات ---- */
const SEC={prophets:'قصص الأنبياء والرسل',miracles:'المعجزات',stories:'قصص قرآنية'};
const digits=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const verses=([s,a,b=a])=>`<blockquote><p class="q">﴿ ${Array.from({length:b-a+1},(_,i)=>aya(s,a+i)+(b>a?'\u00a0'+digits(a+i):'')).join(' ')} ﴾</p><small>سورة ${NAMES[s-1]}: ${a}${b>a?'–'+b:''} (برواية حفص)</small></blockquote>`;
function library(sec){
  if(!SEC[sec])sec='prophets';
  const read=store.get('read',[]);
  app.innerHTML=`<h1>مكتبة القصص والمعجزات</h1><div class="row">${Object.entries(SEC).map(([k,t])=>`<a class="btn${k===sec?' main':''}" href="#library/${k}">${t} (${STORIES[k].length})</a>`).join('')}</div>
  <input id="search" type="search" placeholder="ابحث باسم النبي أو العنوان" aria-label="بحث"><div class="grid">${STORIES[sec].map((x,i)=>`<a class="book" href="#story/${sec}/${i}" data-n="${esc(norm(x.n+' '+x.t))}"><b>${x.n}</b><span>${x.t}</span>${read.includes(sec+i)?'<small>✓ قرأتها</small>':''}</a>`).join('')}</div>`;
  filter();
}
function story(sec,i){
  const x=STORIES[sec]?.[+i];if(!x)return library();
  i=+i;
  const read=store.get('read',[]);if(!read.includes(sec+i))store.set('read',[...read,sec+i]);
  app.innerHTML=`<h1 class="center-t">${x.n}</h1><p class="center-t">${x.t}</p><article class="card tale">${x.p.map(t=>`<p>${t}</p>`).join('')}
  ${x.m?`<h2>المعجزة أو الآية</h2><p>${x.m}</p>`:''}${x.l?`<h2>العبرة</h2><p>${x.l}</p>`:''}${x.r.length?'<h2>من القرآن الكريم</h2>'+x.r.map(verses).join(''):''}</article>
  <div class="row center">${i?`<a class="btn" href="#story/${sec}/${i-1}">السابقة</a>`:''}<a class="btn main" href="#library/${sec}">المكتبة</a>${i<STORIES[sec].length-1?`<a class="btn" href="#story/${sec}/${i+1}">التالية</a>`:''}</div>`;
}

/* ---- لمسات: تقدّم القراءة والعودة للأعلى ---- */
addEventListener('scroll',()=>{
  const h=document.documentElement.scrollHeight-innerHeight;
  $('#progress').style.scale=(h>0?scrollY/h:0)+' 1';
  $('#top').hidden=scrollY<500;
},{passive:true});
$('#top').onclick=()=>scrollTo({top:0,behavior:'smooth'});

/* ---- الصفحات ---- */
const ICON={
 library:'<path d="M5 4h4v16H5zM10 4h4v16h-4zM15 5l4-1 3 15-4 1z"/>',
 algeria:'<path d="M15 4a8.5 8.5 0 1 0 0 16 7 7 0 1 1 0-16zM16 9l1 2h2.500l-2 1.500.800 2.500-2.300-1.500-2.300 1.500.800-2.500-2-1.500H15z"/>',
 reciters:'<path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/>',
 quran:'<path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v13"/>',
 listen:'<path d="M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z"/>',
 azkar:'<path d="M12 21V8c-1-4-3-4-3-1v6l-4 3v5M12 8c1-4 3-4 3-1v6l4 3v5"/>',
 dev:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>'};
const DAILY=[[17,9],[2,186],[13,28],[39,53],[94,5],[65,3],[2,152],[3,139]];
const aya=(s,a)=>QURAN.hafs[s-1][a-1][0].replace(/\s*[٠-٩]+$/,'');
function home(){
  const day=Math.floor((Date.now()-new Date(2026,11,5))/864e5);
  const [s,a]=DAILY[((day%DAILY.length)+DAILY.length)%DAILY.length];
  const last=store.get('last',null);
  app.innerHTML=`<section class="hero"><h1>القرآن الكريم نور وهدى للعالمين</h1>
  <p>اقرأ واستمع إلى القرآن الكريم من نخبة من القراء من كل أنحاء العالم</p>
  <div class="row center"><a class="btn main" href="#quran">ابدأ القراءة</a><a class="btn" href="#reciters">تصفّح القراء</a></div>
  ${last?`<a href="#surah/${last.s}/${last.a}">تابع من حيث توقفت: سورة ${NAMES[last.s-1]}، الآية ${last.a} (${RIW[last.riw]})</a>`:''}</section>
  <section class="card daily"><h2 style="margin-top:0">آية اليوم</h2><p class="q">﴿ ${aya(s,a)} ﴾</p><small>سورة ${NAMES[s-1]} — الآية ${a}</small></section>
  <h2>اكتشف المزيد</h2><div class="grid tiles">${[['reciters','القراء'],['quran','السور'],['listen','استمع'],['azkar','أدعية'],['algeria','قراء الجزائر'],['library','قصص الأنبياء'],['dev','المطور']].map(([k,t])=>`<a class="card" href="#${k}"><svg viewBox="0 0 24 24">${ICON[k]}</svg><b>${t}</b></a>`).join('')}</div>`;
}
const surahItem=i=>`<div class="card item" data-n="${esc(norm(NAMES[i-1]))} ${i}"><span class="num">${i}</span><a class="grow" href="#surah/${i}"><b>سورة ${NAMES[i-1]}</b><small>${QURAN[riwaya][i-1].length} آية</small></a><button class="star" data-fs="${i}" aria-label="مفضلة" aria-pressed="${favS.includes(i)}">${favS.includes(i)?'★':'☆'}</button><button data-play="${i}">استمع</button></div>`;
const reciterItem=r=>{const on=current()?.key===r.key,pl=track&&track.server===r.server&&!audio.paused;return `<div class="rcard${on?' sel':''}${pl?' now':''}"${RIW[r.riw]?'':` style="--h:${hue(r.riw)}"`} data-n="${esc(norm(r.name))}"><button class="star" data-fr="${esc(r.key)}" aria-label="مفضلة" aria-pressed="${favR.includes(r.key)}">${favR.includes(r.key)?'★':'☆'}</button><button class="pick" data-pick="${esc(r.key)}" aria-pressed="${on}"><span class="medal${RIW[r.riw]?'':' hued'}" aria-hidden="true"><em>${esc(r.name.replace(/^القارئ /,'')[0])}</em></span><b>${esc(r.name)}</b><small>${esc(r.style)}</small><small class="chip">${r.list.length} سورة${isDZ(r)?' · الجزائر':''}</small><small class="rtag">${esc(rLabel(r.riw))}</small><i class="eq" aria-hidden="true"><u></u><u></u><u></u><u></u></i></button></div>`};
function algeria(){
  const list=reciters.filter(isDZ);
  app.innerHTML=`<h1>قراء الجزائر</h1>${status()}<p>أصوات جزائرية تتلو كتاب الله. اختر قارئًا ثم انتقل إلى <a class="btn" href="#listen">استمع</a></p><input id="search" type="search" placeholder="ابحث باسم القارئ" aria-label="بحث"><div class="grid">${list.map(reciterItem).join('')}</div>`;
  filter();
}
function filter(){
  const q=$('#search');if(!q)return;
  q.oninput=()=>{const v=norm(q.value);$$('[data-n]').forEach(e=>e.hidden=!e.dataset.n.includes(v));$$('.rsec').forEach(x=>x.hidden=!x.querySelector('[data-n]:not([hidden])'))};
}
function quran(){
  app.innerHTML=`<h1>سور القرآن الكريم — رواية ${RIW[riwaya]}</h1><input id="search" type="search" placeholder="ابحث باسم السورة أو رقمها" aria-label="بحث"><div class="grid">${full.map(surahItem).join('')}</div>`;
  filter();
}
function surah(n,go){
  if(!(n>=1&&n<=114))n=1;
  const list=QURAN[riwaya][n-1];
  const mark=store.get('last',null);
  const basmala=n!==9&&!(n===1&&riwaya==='hafs');
  app.innerHTML=`<h1 class="center-t">سورة ${NAMES[n-1]}</h1><p class="center-t">رواية ${RIW[riwaya]} · الجزء ${list[0][1]} · الصفحة ${esc(list[0][2])}</p>
  <div class="row center">${n>1?`<a class="btn" href="#surah/${n-1}">السورة السابقة</a>`:''}<button class="btn main" data-play="${n}">استمع للسورة</button>${n<114?`<a class="btn" href="#surah/${n+1}">السورة التالية</a>`:''}<button data-fs-size="-1">أ−</button><button data-fs-size="1">أ+</button></div>
  <p class="center-t"><small>اضغط على الآية لوضع علامة التوقف. تُحفظ العلامة تلقائيًا أثناء القراءة.</small></p>
  <article class="card mushaf ${riwaya}">${basmala?'<span class="basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span>':''}${list.map((v,i)=>`<span class="aya${mark&&mark.s===n&&mark.riw===riwaya&&mark.a===i+1?' mark':''}" data-a="${i+1}">${v[0]}</span> `).join('')}</article>`;
  const save=a=>store.set('last',{s:n,a,riw:riwaya});
  $$('.aya').forEach(e=>e.onclick=()=>{$$('.aya.mark').forEach(x=>x.classList.remove('mark'));e.classList.add('mark');save(+e.dataset.a);store.set('pin',n+riwaya);toast('حُفظت علامة التوقف عند الآية '+e.dataset.a)});
  store.set('pin','');
  const target=go||(mark&&mark.s===n&&mark.riw===riwaya?mark.a:0);
  if(target>1)$(`[data-a="${Math.min(target,list.length)}"]`).scrollIntoView({block:'center'});else{scrollTo(0,0);save(1)}
}
let scrollT;
addEventListener('scroll',()=>{
  clearTimeout(scrollT);
  scrollT=setTimeout(()=>{
    const m=location.hash.match(/^#surah\/(\d+)/);
    if(!m||store.get('pin','')===+m[1]+riwaya)return;
    const e=$$('.aya').find(x=>x.getBoundingClientRect().top>60);
    if(e)store.set('last',{s:+m[1],a:+e.dataset.a,riw:riwaya});
  },700);
},{passive:true});
const status=()=>live==='loading'?'<p>جارٍ تحميل قائمة القراء الكاملة…</p>':live==='fail'?'<p class="card">تعذّر تحميل القائمة الكاملة، وتظهر الآن قائمة مختصرة. <button data-retry>أعد المحاولة</button></p>':'';
let rf=store.get('rf','all');
const STAR='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2l6.500 6.500H39.500v9L46 24l-6.500 6.500v9h-9L24 46l-6.500-6.500h-9v-9L2 24l6.500-6.500v-9h9z"/></svg>';
function groups(list){
  const g=new Map();for(const r of list){if(!g.has(r.riw))g.set(r.riw,[]);g.get(r.riw).push(r)}
  return [...g].sort((a,b)=>{const i=ORDER.indexOf(a[0]),j=ORDER.indexOf(b[0]);return (i<0?99:i)-(j<0?99:j)||b[1].length-a[1].length});
}
function recitersPage(){
  const G=groups(reciters);if(rf!=='all'&&!G.some(x=>x[0]===rf))rf='all';
  const people=new Set(reciters.map(r=>r.name)).size;
  const shown=rf==='all'?G:G.filter(x=>x[0]===rf);
  const sec=([k,l])=>`<section class="rsec"><h2 class="riwh"${RIW[k]?'':` style="--h:${hue(k)}"`}>${STAR}<span>${k==='روايات أخرى'?k:'رواية '+esc(rLabel(k))}</span><small>${l.length} تلاوة</small></h2><div class="grid">${l.map(reciterItem).join('')}</div></section>`;
  app.innerHTML=`<h1>قراء العالم</h1>${status()}
  <div class="rhero"><div><b>${digits(people)}</b><small>قارئًا</small></div><div><b>${digits(G.length)}</b><small>رواية</small></div><div><b>${digits(reciters.length)}</b><small>تلاوة</small></div></div>
  <div class="rrail" role="tablist" aria-label="الروايات"><button role="tab" class="${rf==='all'?'on':''}" aria-selected="${rf==='all'}" data-rf="all">الكل<em>${digits(reciters.length)}</em></button>${G.map(([k,l])=>`<button role="tab" class="${rf===k?'on':''}" aria-selected="${rf===k}" data-rf="${esc(k)}"${RIW[k]?'':` style="--h:${hue(k)}"`}>${esc(rLabel(k))}<em>${digits(l.length)}</em></button>`).join('')}</div>
  <div class="rtools"><input id="search" type="search" placeholder="ابحث باسم القارئ" aria-label="بحث"><button class="btn main" data-surprise>✨ فاجئني بقارئ</button></div>
  ${shown.map(sec).join('')}`;
  filter();
}
function listen(){
  const r=current();
  const pos=store.get('pos',null);
  app.innerHTML=`<h1>استمع</h1>${status()}<div class="row"><label for="sel">القارئ</label><select id="sel">${groups(reciters).map(([k,l])=>`<optgroup label="${esc(k==='روايات أخرى'?k:'رواية '+rLabel(k))}">${l.map(x=>`<option value="${esc(x.key)}"${x.key===r?.key?' selected':''}>${esc(x.name)} — ${esc(x.style)}</option>`).join('')}</optgroup>`).join('')}</select></div>
  ${track&&pos?.t>5?`<button class="btn main" id="resume">تابع الاستماع: سورة ${NAMES[track.s-1]} من ${time(pos.t)}</button>`:''}
  <div class="grid">${(r?r.list:[]).map(surahItem).join('')}</div>`;
  $('#sel').onchange=e=>{reciter=e.target.value;store.set('reciter',reciter);listen()};
  if($('#resume'))$('#resume').onclick=()=>{load(track,pos.t);start()};
}
const ZI=[
 ['<circle cx="12" cy="13" r="4"/><path d="M12 3v3M4 13H2M22 13h-2M5.500 6.500l2 2M18.500 6.500l-2 2M3 20h18"/>','#e08a1e'],
 ['<path d="M19 14.500A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500zM15 4h4l-4 4h4"/>','#5b55c4'],
 ['<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 9V3M9 6l3-3 3 3M4 12l2 1.500M20 12l-2 1.500"/>','#d9662c'],
 ['<path d="M5 21V12c0-5 4-6 7-9 3 3 7 4 7 9v9zM9 21v-6a3 3 0 0 1 6 0v6"/>','#0f7a65'],
 ['<path d="M4 21V3h9v18zM10 12h.01M13 12h8M18 9l3 3-3 3"/>','#2878b5'],
 ['<path d="M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6"/>','#3b8a3e'],
 ['<path d="M4 21h16M6 21v-8a6 6 0 0 1 12 0v8M12 7V3M10 21v-4a2 2 0 0 1 4 0v4"/>','#8a6a1f'],
 ['<path d="M4 21V4h10v4M4 21h10v-4M10 12h11M18 9l3 3-3 3"/>','#7a5a8e'],
 ['<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-3 2-3 8 0 10v8"/>','#c2483d'],
 ['<path d="M3 11h18a9 7 0 0 1-18 0zM8 21h8M8 7c-1-2 1-2 0-4M12 7c-1-2 1-2 0-4M16 7c-1-2 1-2 0-4"/>','#b5652a'],
 ['<path d="M21 3L2 11l7 3 3 7zM9 14l5-5"/>','#1f8c99'],
 ['<path d="M7 15a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.500 3.500 0 0 1 0 7zM9 18l-1 3M13 18l-1 3M17 18l-1 3"/>','#546e8c'],
 ['<path d="M12 21S3 15 3 9a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 6-9 12-9 12zM7 12h3l1-2 2 4 1-2h3"/>','#b23a66'],
 ['<path d="M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12zM9 15a3 3 0 0 0 3 3"/>','#2f6fc4'],
 ['<path d="M12 2l2.500 5.500L20 5l-2.500 5.500L22 12l-4.500 1.500L20 19l-5.500-2.500L12 22l-2.500-5.500L4 19l2.500-5.500L2 12l4.500-1.500L4 5l5.500 2.500z"/><circle cx="12" cy="12" r="2.500"/>','#a8801f']
];
const zicon=i=>`<span class="zi" style="--c:${ZI[i][1]}"><svg viewBox="0 0 24 24" aria-hidden="true">${ZI[i][0]}</svg></span>`;
let zcat=0;
function azkar(){
  const c=ADHKAR[zcat];
  const today=new Date().toLocaleDateString('en-CA'),key='z.'+c.id;
  let st=store.get(key,{});if(st.day!==today)st={day:today,n:{}};
  app.innerHTML=`<h1>الأدعية والأذكار</h1><div class="zcats">${ADHKAR.map((x,i)=>`<button class="${i===zcat?'sel':''}" data-cat="${i}" aria-pressed="${i===zcat}">${zicon(i)}<b>${x.t}</b><small>${x.items.length} ذكر</small></button>`).join('')}</div>
  <div class="zhead" id="zhead">${zicon(zcat)}<h2>${c.t}</h2><button id="zreset">إعادة العدّ</button></div>
  ${c.items.map(([t,k],i)=>{const left=k-(st.n[i]||0);return `<div class="card zikr${left?'':' done'}" style="margin-bottom:10px"><p>${esc(t)}</p><button class="btn main" data-z="${i}">${left?`المتبقي ${left} من ${k}`:'تمّ ✓'}</button></div>`}).join('')}`;
  $$('[data-cat]').forEach(b=>b.onclick=()=>{zcat=+b.dataset.cat;azkar();$('#zhead').scrollIntoView({behavior:'smooth'})});
  $('#zreset').onclick=()=>{store.set(key,{});azkar()};
  $$('[data-z]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.z,k=c.items[i][1];
    st.n[i]=Math.min(k,(st.n[i]||0)+1);store.set(key,st);
    const left=k-st.n[i];b.textContent=left?`المتبقي ${left} من ${k}`:'تمّ ✓';b.closest('.zikr').classList.toggle('done',!left);
    navigator.vibrate?.(left?20:120);
  });
}
const TAS=['سبحان الله','الحمد لله','الله أكبر','لا إله إلا الله','أستغفر الله','اللهم صل على محمد','سبحان الله وبحمده','لا حول ولا قوة إلا بالله'];
const BEADS={gold:['ذهبي','#e0b445'],emerald:['زمرد','#17a583'],amber:['كهرمان','#e0701f'],pearl:['لؤلؤ','#cfd6e4'],ruby:['ياقوت','#cc3553']};
let actx;
function tick(strong){
  try{actx??=new AudioContext();const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime;
  o.frequency.value=strong?880:520;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+(strong?.35:.05));
  o.connect(g).connect(actx.destination);o.start(t);o.stop(t+.4)}catch{}
}
function tasbih(){
  const t={p:0,now:0,total:0,goal:33,bead:'gold',sound:false,by:{},days:{},...store.get('tas',{})};
  const today=new Date().toLocaleDateString('en-CA');
  const pos=i=>{const a=i/33*2*Math.PI-Math.PI/2;return `cx="${(150+128*Math.cos(a)).toFixed(1)}" cy="${(150+128*Math.sin(a)).toFixed(1)}"`};
  app.innerHTML=`<h1 class="center-t">السبحة الإلكترونية</h1>
  <div class="chips" role="group" aria-label="الذكر">${TAS.map((x,i)=>`<button data-ph="${i}">${x}</button>`).join('')}</div>
  <section class="misbaha" id="mis">
    <p class="phrase" id="ph"></p>
    <div class="ring"><svg viewBox="0 0 300 300" aria-hidden="true"><circle class="cord" cx="150" cy="150" r="128"/>${Array.from({length:33},(_,i)=>`<circle class="bead" r="10.500" ${pos(i)}/>`).join('')}</svg>
      <button id="count" aria-label="سبّح"><b id="num"></b><small id="of"></small></button></div>
    <div class="stats"><div><b id="rounds"></b><small>دورات مكتملة</small></div><div><b id="day"></b><small>تسبيح اليوم</small></div><div><b id="total"></b><small>مجموع تسبيحاتك</small></div><div><b id="mine"></b><small>من هذا الذكر</small></div></div>
  </section>
  <div class="card opts">
    <div class="row center"><span>الهدف</span>${[33,99,100,1000].map(g=>`<button data-goal="${g}">${g}</button>`).join('')}</div>
    <div class="row center"><span>لون الخرز</span>${Object.entries(BEADS).map(([k,[n,c]])=>`<button class="dot" data-bead="${k}" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join('')}</div>
    <div class="row center"><button id="snd"></button><button id="undo">تراجع</button><button id="zero">تصفير العداد</button></div>
  </div>`;
  const draw=()=>{
    const inRound=t.now%t.goal, done=t.now>0&&!inRound;
    const lit=done?33:t.goal<=33?inRound:t.goal===99?(inRound?(inRound-1)%33+1:0):Math.floor(inRound/t.goal*33);
    $$('.bead').forEach((b,i)=>{b.classList.toggle('lit',i<lit);b.classList.toggle('head',i===lit-1)});
    $('#mis').style.setProperty('--bead',(BEADS[t.bead]||BEADS.gold)[1]);
    $('#ph').textContent=TAS[t.p]||TAS[0];$('#num').textContent=done?t.goal:inRound;$('#of').textContent='من '+t.goal;
    $('#rounds').textContent=Math.floor(t.now/t.goal);$('#day').textContent=t.days[today]||0;$('#total').textContent=t.total;$('#mine').textContent=t.by[t.p]||0;
    mark('[data-ph]','ph',String(t.p));mark('[data-goal]','goal',String(t.goal));mark('[data-bead]','bead',t.bead);
    $('#snd').textContent=t.sound?'الصوت: مفعّل':'الصوت: متوقف';
    store.set('tas',t);
  };
  const add=d=>{t.now+=d;t.total=Math.max(0,t.total+d);t.by[t.p]=Math.max(0,(t.by[t.p]||0)+d);t.days={[today]:Math.max(0,(t.days[today]||0)+d)}};
  $('#count').onclick=()=>{
    add(1);const full=t.now%t.goal===0;draw();
    if(t.sound)tick(full);navigator.vibrate?.(full?[120,60,120]:15);
    if(full)toast('تمّت الدورة، تقبّل الله');
    const m=$('#mis');m.classList.remove('burst','tap');void m.offsetWidth;m.classList.add(full?'burst':'tap');
  };
  $('#undo').onclick=()=>{if(t.now>0){add(-1);draw()}};
  $('#zero').onclick=()=>{t.now=0;draw()};
  $('#snd').onclick=()=>{t.sound=!t.sound;if(t.sound)tick();draw()};
  $$('[data-ph]').forEach(b=>b.onclick=()=>{t.p=+b.dataset.ph;t.now=0;draw()});
  $$('[data-goal]').forEach(b=>b.onclick=()=>{t.goal=+b.dataset.goal;t.now=0;draw()});
  $$('[data-bead]').forEach(b=>b.onclick=()=>{t.bead=b.dataset.bead;draw()});
  draw();
}
function favorites(){
  const rs=reciters.filter(r=>favR.includes(r.key));
  app.innerHTML=`<h1>المفضلة</h1><h2>السور</h2>${favS.length?`<div class="grid">${favS.map(surahItem).join('')}</div>`:'<p>اضغط ☆ بجانب أي سورة لتظهر هنا.</p>'}<h2>القراء</h2>${rs.length?`<div class="grid">${rs.map(reciterItem).join('')}</div>`:'<p>اضغط ☆ بجانب أي قارئ ليظهر هنا.</p>'}`;
}
function dev(){
  app.innerHTML=`<section class="hero"><img src="assets/logo.svg" width="96" height="96" alt=""><h1>عن المطوّر</h1><p class="sign">بن مجغاية محمد</p><p>مطوّر ومبرمج بأحدث لغات البرمجة، ومصمّم في مجال هندسة البرمجيات، بأحدث اللغات والتقنيات.</p></section><div class="card daily"><h2 style="margin-top:0">عن تبيان</h2><p>موقع للقرآن الكريم قراءةً واستماعًا بروايتي حفص عن عاصم وورش عن نافع، مع الأذكار اليومية والسبحة الإلكترونية.</p></div>`;
}
const PAGES={home,quran,reciters:recitersPage,algeria,library,listen,azkar,tasbih,favorites,dev};
function render(){
  const [page,a,b]=location.hash.slice(1).split('/');
  $$('nav a').forEach(x=>x.classList.toggle('on',x.hash==='#'+(page==='surah'?'quran':page==='story'?'library':(page||'home'))));
  $$('[data-riwaya]').forEach(x=>{x.classList.toggle('on',x.dataset.riwaya===riwaya);x.setAttribute('aria-pressed',x.dataset.riwaya===riwaya)});
  if(page==='surah')surah(+a,+b);else if(page==='story')story(a,b);else if(page==='library')library(a);else (PAGES[page]||home)();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  const keep=f=>{const y=scrollY,q=$('#search')?.value;f();render();if(q){$('#search').value=q;$('#search').oninput()}scrollTo(0,y)};
  const toggle=(arr,v)=>arr.includes(v)?arr.filter(x=>x!==v):[...arr,v];
  if(d.riwaya&&d.riwaya!==riwaya){
    riwaya=d.riwaya;store.set('riwaya',riwaya);audio.pause();
    if(location.hash.startsWith('#surah/'))history.replaceState(null,'','#surah/'+location.hash.split('/')[1]);
    render();toast('رواية '+RIW[riwaya]);
  }
  if(d.play)play(+d.play);
  if(d.fs)keep(()=>{favS=toggle(favS,+d.fs);store.set('favS',favS)});
  if(d.fr)keep(()=>{favR=toggle(favR,d.fr);store.set('favR',favR)});
  if(d.pick){const r=reciters.find(x=>x.key===d.pick);keep(()=>{reciter=r.key;store.set('reciter',reciter);if(RIW[r.riw]){riwaya=r.riw;store.set('riwaya',riwaya)}});toast('تم اختيار '+r.name+' · '+rLabel(r.riw))}
  if(d.rf!==undefined){rf=d.rf;store.set('rf',rf);render();scrollTo({top:$('.rrail')?.offsetTop-10||0,behavior:'smooth'})}
  if('surprise' in d){
    const pool=reciters.filter(r=>rf==='all'||r.riw===rf);if(!pool.length)return;
    const r=pool[Math.random()*pool.length|0],sn=r.list[Math.random()*r.list.length|0];
    reciter=r.key;store.set('reciter',reciter);play(sn,r);toast('✨ '+r.name+' · سورة '+NAMES[sn-1]);
  }
  if('retry' in d){loadReciters();render()}
  if(d.fsSize){const s=Math.min(3,Math.max(1.2,store.get('fs',1.8)+d.fsSize*.2));store.set('fs',s);setSize()}
});
const setSize=()=>document.documentElement.style.setProperty('--fs',store.get('fs',1.8)+'rem');
const mark=(sel,key,v)=>$$(sel).forEach(x=>{x.classList.toggle('on',x.dataset[key]===v);x.setAttribute('aria-pressed',x.dataset[key]===v)});
const setTheme=t=>{document.documentElement.dataset.theme=t;mark('[data-theme-set]','themeSet',t);store.set('theme',t)};
const setZoom=z=>{document.documentElement.style.fontSize=z+'px';mark('[data-size]','size',String(z));store.set('zoom',+z)};
$$('[data-theme-set]').forEach(b=>b.onclick=()=>setTheme(b.dataset.themeSet));
$$('[data-size]').forEach(b=>b.onclick=()=>setZoom(b.dataset.size));
setTheme(store.get('theme',matchMedia('(prefers-color-scheme: dark)').matches?'night':'emerald'));
setZoom(store.get('zoom',17));
setSize();
addEventListener('hashchange',()=>{render();if(!location.hash.startsWith('#surah/'))scrollTo(0,0)});
render();loadReciters();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');

/* ===== PWA: التثبيت على كل المتصفحات + المشاركة ===== */
(()=>{
  const ins=$('#install'),btn=$('#installBtn'),how=$('#howto'),body=$('#howtoBody');
  let deferred=null;
  const ua=navigator.userAgent,
    isIOS=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),
    isSafari=/safari/i.test(ua)&&!/chrome|crios|fxios|edg|opr|android/i.test(ua),
    isFirefox=/firefox|fxios/i.test(ua),
    isAndroid=/android/i.test(ua),
    standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  const KEY='installDismissed',WEEK=7*864e5;
  const dismissed=()=>{try{return Date.now()-(+localStorage.getItem(KEY)||0)<WEEK}catch(e){return false}};
  const IC={share:'<svg viewBox="0 0 24 24" class="ic"><path d="M12 3v12M8 7l4-4 4 4M5 12v8h14v-8"/></svg>',dots:'<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>',plus:'<svg viewBox="0 0 24 24" class="ic"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',dl:'<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7v6M9 10l3 3 3-3M8 21h8"/></svg>'};
  const S={
    ios:['افتح الموقع في متصفح <b>Safari</b> (مهم: ليس Chrome)','اضغط زر <b>المشاركة</b> '+IC.share+' أسفل الشاشة (أو أعلاها في آيباد)','مرّر للأسفل واختر <b>إضافة إلى الشاشة الرئيسية</b> '+IC.plus,'اضغط <b>إضافة</b> في الأعلى. ستجد أيقونة تبيان في شاشتك الرئيسية'],
    android:['افتح الموقع في <b>Chrome</b> أو أي متصفح آخر','اضغط <b>تثبيت</b> في الشريط الذي يظهر، أو افتح القائمة '+IC.dots+' أعلى الشاشة','اختر <b>تثبيت التطبيق</b> أو <b>إضافة إلى الشاشة الرئيسية</b> '+IC.plus,'أكّد بالضغط على <b>تثبيت</b>. ستجد أيقونة تبيان بين تطبيقاتك'],
    pc:['افتح الموقع في <b>Chrome</b> أو <b>Edge</b> (Firefox لا يدعم تثبيت المواقع على الحاسوب)','ابحث عن أيقونة التثبيت '+IC.dl+' في أقصى شريط العنوان، أو افتح القائمة '+IC.dots+' ← <b>تثبيت تبيان</b>','اضغط <b>تثبيت</b> في النافذة الصغيرة','سيفتح تبيان في نافذته الخاصة، وتجده في قائمة التطبيقات أو سطح المكتب. وفي Safari على ماك: <b>ملف ← إضافة إلى Dock</b>']
  };
  const myOS=()=>isIOS?'ios':isAndroid?'android':'pc';
  const tab=os=>{
    $$('#howto .tabs button').forEach(b=>{const on=b.dataset.os===os;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
    body.innerHTML='<ol class="steps">'+S[os].map(t=>'<li><span>'+t+'</span></li>').join('')+'</ol>';
  };
  $$('#howto .tabs button').forEach(b=>b.onclick=()=>tab(b.dataset.os));
  const showHow=()=>{tab(myOS());how.hidden=false;document.body.style.overflow='hidden'};
  const hideHow=()=>{how.hidden=true;document.body.style.overflow=''};
  const show=()=>{if(!standalone()&&!dismissed())ins.hidden=false};
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;show();addMenu()});
  addEventListener('appinstalled',()=>{deferred=null;ins.hidden=true;toast('تم تثبيت تبيان بنجاح')});
  btn.onclick=async()=>{
    if(deferred){deferred.prompt();const r=await deferred.userChoice;deferred=null;if(r.outcome==='accepted')ins.hidden=true}
    else showHow();
  };
  $('#installX').onclick=()=>{ins.hidden=true;try{localStorage.setItem(KEY,Date.now())}catch(e){}};
  $('#howtoClose').onclick=hideHow;$('#howtoX').onclick=hideHow;$('#installHow').onclick=showHow;
  how.onclick=e=>{if(e.target===how)hideHow()};
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!how.hidden)hideHow()});
  // المتصفحات التي لا ترسل beforeinstallprompt (iOS/Safari/Firefox): نعرض الشريط مع التعليمات
  if(!standalone())setTimeout(()=>{if(!deferred)show()},4000);
  // زر ثابت في التذييل + مشاركة
  function addMenu(){}
  const f=document.querySelector('footer');
  if(f){
    const row=document.createElement('div');row.className='actions';
    if(!standalone()){const b=document.createElement('button');b.textContent='تثبيت التطبيق';b.onclick=btn.onclick;row.append(b);const h2=document.createElement('button');h2.textContent='كيف أثبّت؟';h2.onclick=showHow;row.append(h2)}
    const sh=document.createElement('button');sh.textContent='شارك الموقع';
    sh.onclick=async()=>{
      const d={title:'تبيان — القرآن الكريم',text:'المصحف بروايتي حفص وورش، تلاوات القراء، الأذكار والسبحة',url:location.origin+location.pathname};
      try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.url);toast('تم نسخ رابط الموقع')}}catch(e){}
    };
    row.append(sh);f.prepend(row);
  }
})();
