// No-Spend January with Captain No-Fun. What you enter stays on this phone.
const $=id=>document.getElementById(id);
const DAYS=31,MAX=100000,MOST=200,SOON='This day hasn\'t come yet.',pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dateOf=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
// Opened before January 2027, the 31 days start January 1. After that they start the day the app is first opened.
const fresh=()=>{const t=iso(new Date());return{start:t<'2027-01-01'?'2027-01-01':t,time:'19:00',days:{},wait:[]}};
let S=fresh(),sel=1,was=1;
// Today's day number counted from the start date: below 1 before the start, above 31 once it is over.
const today=()=>{const n=new Date();return Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-dateOf(S.start))/864e5)+1};
const near=t=>Math.min(DAYS,Math.max(1,t));
const goToday=()=>{was=today();sel=near(was)};
const dayDate=n=>{const d=dateOf(S.start);d.setDate(d.getDate()+n-1);return d};
const money=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2});
// A price box read as dollars and cents from 0 to 100,000. Empty counts as 0, and 12,50 is read as 12.50. Anything unclear, like 1,250, is null.
function dollars(box){const t=box.value.trim().replace(/^\$\s*/,''),m=/^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(t),n=m?Number(m[1]+'.'+(m[2]||0)):t?NaN:0;return n<=MAX?n:null}
const typed=p=>p?(Number.isInteger(p)?String(p):p.toFixed(2)):'';
const PRICE='Type the price in dollars and cents, like 12.50, up to 100,000.';
function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}

// Checks a saved copy or a backup file all the way through and returns a clean copy, or null if any part of it is wrong.
function clean(d){
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),text=t=>typeof t==='string'&&t.length<=MOST,cash=p=>typeof p==='number'&&Number.isFinite(p)&&p>=0&&p<=MAX;
  if(!obj(d)||typeof d.start!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d.start)||iso(dateOf(d.start))!==d.start)return null;
  const time=d.time===undefined?'19:00':d.time;
  if(typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!obj(d.days)||!Array.isArray(d.wait)||d.wait.length>MOST)return null;
  const days={},wait=[];
  for(const [k,v] of Object.entries(d.days)){
    if(!/^([1-9]|[12]\d|3[01])$/.test(k)||!obj(v)||typeof v.nope!=='boolean'||!text(v.item)||!cash(v.price))return null;
    days[k]={nope:v.nope,item:v.item,price:Math.round(v.price*100)/100}}
  for(const w of d.wait){
    if(!obj(w)||!text(w.item)||!w.item||!cash(w.price)||typeof w.at!=='number'||!(w.at>=0))return null;
    wait.push({item:w.item,price:Math.round(w.price*100)/100,at:Math.min(w.at,Date.now())})}
  return{start:d.start,time,days,wait}}

// The day card. The two boxes are only refilled when the day changes or is logged, so a half-typed entry is not wiped.
const draft=()=>{const d=S.days[sel];return $('item').value.trim()!==(d?d.item:'')||dollars($('price'))!==(d?d.price:0)};
function drawDay(fill){
  const t=today(),d=S.days[sel],said=$('said'),when=$('when');
  $('dayh').textContent='Day '+sel+' · '+dayDate(sel).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})+(sel===t?' (today)':'');
  when.textContent=t<1?'Your 31 days start '+dateOf(S.start).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+'. To start sooner, change "Day 1 is" below.':t>DAYS?'Your 31 days are done.':'';when.hidden=!when.textContent;
  $('rule').textContent=RULES[sel-1];
  if(fill){$('item').value=d?d.item:'';$('price').value=d?typed(d.price):''}
  if(fill||said.textContent===SOON)said.textContent=sel>t?SOON:fill&&d?(d.nope?'Logged. Good haul.':'Logged. One bad haul doesn\'t sink the season.'):'';
  $('nope').disabled=$('bought').disabled=sel>t;$('clear').disabled=!d}
function drawSums(){
  const v=Object.values(S.days),g=$('grid');
  $('total').textContent=money(v.reduce((a,d)=>a+(d.nope?Math.round(d.price*100):0),0)/100);
  $('stats').textContent=v.filter(d=>d.nope).length+' Nope, '+v.filter(d=>!d.nope).length+' bought';
  if(!g.children.length)g.append(...RULES.map((_,i)=>{const b=el('button',i+1);b.type='button';b.onclick=()=>{sel=i+1;drawDay(true);drawSums()};return b}));
  [...g.children].forEach((b,i)=>{const d=S.days[i+1];b.className=(d?(d.nope?'n':'s'):'')+(i+1===sel?' sel':'');b.setAttribute('aria-pressed',i+1===sel);b.setAttribute('aria-label','Day '+(i+1)+(d?(d.nope?', Nope':', bought'):''))})}
function drawWait(){
  $('wait').replaceChildren(...S.wait.map(w=>{const left=Math.ceil((w.at+1728e5-Date.now())/36e5),li=document.createElement('li'),b=el('button','Remove');b.type='button';
    b.onclick=()=>{S.wait=S.wait.filter(x=>x!==w);$('waitNote').textContent='';changed();drawWait()};li.append(el('span',w.item+(w.price?' '+money(w.price):'')+' · '+(left>0?left+' h to go':'Still want it?')),b);return li}))}
// The reminder runs 10 minutes from the chosen time, written the way calendars read it.
function span(){const [y,mo,d]=S.start.split('-').map(Number),[h,m]=S.time.split(':').map(Number),a=Date.UTC(y,mo-1,d,h,m),f=t=>new Date(t).toISOString().slice(0,19).replace(/[-:]/g,'');return[f(a),f(a+6e5)]}
function drawLinks(){
  $('start').value=S.start;$('time').value=S.time;
  $('gcal').href='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:'No-Spend check-in with Captain No-Fun',dates:span().join('/'),recur:'RRULE:FREQ=DAILY;COUNT=31',details:'Want it? Nope. Log your day.'})}
function draw(){drawDay(true);drawSums();drawWait();drawLinks()}
// Keeps "today" and the wait-list hours right while the app sits open, and moves to the new day at midnight unless something is half-typed.
function tick(){const t=today();if(t!==was){const move=sel===near(was)&&!draft();if(move)sel=near(t);was=t;drawDay(move);drawSums()}drawWait()}

function ask(text,yes,no){return new Promise(done=>{
  const d=$('ask');if(!d.showModal)return done(confirm(text));if(d.open)return done(false);$('askText').textContent=text;$('askYes').textContent=yes;$('askNo').textContent=no;
  const end=r=>{d.onclose=null;d.close();done(r)};
  // Closing it any other way counts as no. A close left over from the question before is ignored.
  $('askYes').onclick=()=>end(true);$('askNo').onclick=()=>end(false);d.onclose=()=>{if(!d.open)done(false)};d.showModal();$('askNo').focus()})}

function log(nope){
  // If midnight passed since the screen was drawn, show the new day and let the tap be made again rather than log to a day that was not on screen.
  const day=sel;tick();if(sel!==day){$('said').textContent='It\'s a new day. This is Day '+sel+'.';return}
  if(sel>today())return;
  const price=dollars($('price'));if(price===null){$('said').textContent=PRICE;return}
  S.days[sel]={nope,item:$('item').value.trim(),price};changed();drawDay(true);drawSums()}
$('nope').onclick=()=>log(true);$('bought').onclick=()=>log(false);
$('clear').onclick=()=>{delete S.days[sel];changed();drawDay(true);drawSums()};
$('start').onchange=async e=>{const v=e.target.value;
  if(v!==S.start&&/^\d{4}-\d\d-\d\d$/.test(v)&&iso(dateOf(v))===v&&(!Object.keys(S.days).length||await ask('The days you already logged stay as Day 1, Day 2 and so on, counted from the new date. Change the start date?','Change it','Keep it'))){S.start=v;goToday();changed();draw()}
  else e.target.value=S.start};
$('time').onchange=e=>{if(/^([01]\d|2[0-3]):[0-5]\d$/.test(e.target.value)){S.time=e.target.value;changed()}drawLinks()};
$('wadd').onclick=()=>{const item=$('witem').value.trim(),price=dollars($('wprice')),note=$('waitNote');
  if(!item)return $('witem').focus();
  if(price===null){note.textContent=PRICE;return}
  if(S.wait.length>=MOST){note.textContent='The list is full. Remove one first.';return}
  note.textContent='';S.wait.push({item,price,at:Date.now()});$('witem').value=$('wprice').value='';changed();drawWait()};

function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
$('ics').onclick=()=>{const [from]=span();
  download(new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BStudios//NoSpend//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:nospend-'+from+'@bstudios','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+from,'DURATION:PT10M','RRULE:FREQ=DAILY;COUNT=31','SUMMARY:No-Spend check-in with Captain No-Fun','DESCRIPTION:Want it? Nope. Log your day.','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Log your day','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')],{type:'text/calendar'}),'no-spend-reminders.ics');
  $('icsNote').textContent='If the calendar doesn\'t open by itself, open the downloaded file and add it from there.'};
// On a phone the backup goes to the share sheet so it can be saved to Files or sent somewhere; elsewhere it downloads.
$('save').onclick=async()=>{const name='no-spend-backup.json',file=new File([JSON.stringify(S)],name,{type:'application/json'}),note=$('fileNote');
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file]});note.textContent='Backup handed to your phone.';return}catch(e){if(e.name==='AbortError'){note.textContent='No backup was saved.';return}}}
  download(file,name);note.textContent='Look for '+name+' in your downloads.'};
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0],note=$('fileNote');e.target.value='';if(!f)return;
  let d=null;try{d=clean(JSON.parse(await f.text()))}catch(x){}
  if(!d){note.textContent='That file isn\'t a No-Spend backup. Nothing was changed.';return}
  if((Object.keys(S.days).length||S.wait.length)&&!await ask('Replace what is on this phone with the backup in this file?','Replace it','Keep mine')){note.textContent='Nothing was changed.';return}
  S=d;goToday();changed();draw();note.textContent='Backup opened.'};

// Kept on the phone in IndexedDB as one small record.
let idb,rev=0,saving=false,again=false;
const warn=t=>{$('warn').textContent=t;$('warn').hidden=!t;$('kept').hidden=!!t};
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
// A phone sometimes never answers here, so stop waiting after 8 seconds; a late answer is closed rather than left open.
const openDb=()=>new Promise((ok,no)=>{const r=indexedDB.open('no-spend',1);setTimeout(()=>{r.onsuccess=()=>r.result.close();no(Error('slow'))},8000);r.onupgradeneeded=()=>r.result.createObjectStore('main');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function load(){
  idb??=await openDb();
  const got=await req(idb.transaction('main').objectStore('main').get('state')),s=got&&clean(got.s);
  if(got&&!s)throw Error('unreadable');
  if(!s){rev=0;return false}
  S=s;rev=got.rev;return true}
// A saved copy this version cannot read is set aside under another name, never written over, and the app starts clean.
async function setAside(){const m=()=>idb.transaction('main','readwrite').objectStore('main'),got=await req(m().get('state'));await req(m().put(got,'unreadable'));rev=got.rev;
  $('fileNote').textContent='The entries saved on this phone could not be read, so they were set aside. If you have a backup file, open it here.';return false}
async function write(){
  let tries=0;do{again=false;if(++tries>5)throw Error('busy');const next=Date.now()+Math.random(),tx=idb.transaction('main','readwrite'),m=tx.objectStore('main'),end=new Promise((ok,no)=>{tx.oncomplete=ok;tx.onabort=()=>no(tx.error)});end.catch(()=>{});
    // Another tab saved since this one read: show its copy instead of writing over it. If the saved copy is gone (site data cleared), write this one back.
    if(((await req(m.get('state')))?.rev||0)!==rev){tx.abort();if(await load()){goToday();draw();$('said').textContent='Changed in another tab. Showing the newest copy.';break}again=true;continue}
    m.put({rev:next,s:JSON.parse(JSON.stringify(S))},'state');await end;rev=next}while(again);warn('')}
// One write at a time; a change made during a write is written right after it.
async function save(){if(!idb)return;if(saving){again=true;return}saving=true;
  try{await write()}
  // A phone can drop the store while the app sits in the background, so open it again and try once more before saying so.
  catch(e){try{idb.close();idb=await openDb();await write()}catch(e){warn('Could not save on this phone. Tap Save backup below to keep a copy.')}}
  finally{saving=false}}
const changed=save;
addEventListener('beforeunload',e=>{if(saving)e.preventDefault()});

// The first open writes the start date down, so Day 1 stays put from then on.
// Nothing can be tapped until the saved copy has been read, so an early tap is not lost.
load().catch(e=>{if(e.message==='unreadable')return setAside();throw e}).then(had=>had?navigator.storage?.persist?.():save(),()=>warn('This browser is not keeping your entries. Open the app in Safari or Chrome, or use Save backup below.')).then(()=>{goToday();draw();document.querySelector('main').inert=false});
setInterval(tick,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
$('install').hidden=navigator.standalone||matchMedia('(display-mode: standalone)').matches||!/iPhone|iPad|iPod/.test(navigator.userAgent);
// Keeps the app's own files on the phone so it opens with no signal. A newer version takes over on the spot if nothing has been tapped yet.
if('serviceWorker' in navigator){const had=navigator.serviceWorker.controller;let used=false;for(const k of ['pointerdown','keydown'])addEventListener(k,()=>used=true,{once:true});
  navigator.serviceWorker.register('./sw.js');navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!used)location.reload()})}
