// Walks the app at phone size and checks what a person would see. Run: node flows.mjs <url> [chromium|webkit]
import {createRequire} from 'module';import fs from 'fs';
const pw=createRequire(process.env.PW_HOME||'/home/user/')('playwright'),url=process.argv[2],kind=process.argv[3]||'chromium',dir=process.env.SHOTS;
const out=[],errs=[],ok=(n,c)=>out.push((c?'PASS ':'FAIL ')+n);let shots=0;
const B=await pw[kind].launch(kind==='chromium'?{channel:'chromium',headless:true}:{headless:true});
try{
const fresh=(o={})=>B.newContext({viewport:{width:375,height:740},acceptDownloads:true,timezoneId:'America/New_York',locale:'en-US',...o});
const tab=async(C,time,pre)=>{const p=await C.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));
  if(pre)await p.addInitScript(pre);await p.clock.install({time:new Date(time)});await p.goto(url);await p.waitForFunction(()=>document.getElementById('grid').children.length==31);return p};
const kept=p=>p.waitForFunction(()=>!saving);
const t=(p,id)=>p.locator('#'+id).innerText(),snap=async p=>{if(dir)fs.writeFileSync(`${dir}/${kind}-${String(++shots).padStart(2,'0')}.png`,await p.screenshot({fullPage:true}))};
const over=async(p,n)=>ok('no sideways scroll '+n,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
const get=async(p,sel)=>{const w=p.waitForEvent('download');await p.click(sel);const d=await w,to='/tmp/ns-dl-'+kind+'-'+d.suggestedFilename();await d.saveAs(to);return[d.suggestedFilename(),fs.readFileSync(to,'utf8')]};
const answer=async(p,name)=>{await p.locator('#ask').getByRole('button',{name}).click()};
const open=async(p,body)=>{const f='/tmp/ns-up-'+kind+'.json';fs.writeFileSync(f,typeof body==='string'?body:JSON.stringify(body));await p.setInputFiles('#file',f)};
const state=p=>p.evaluate(()=>JSON.stringify(S));

// Before the start date
const C=await fresh();let P=await tab(C,'2026-12-30T10:00:00-05:00');
ok('before Jan 1 it shows Day 1 with its date and does not call it today',await t(P,'dayh')=='Day 1 · Fri, Jan 1');
ok('says when the 31 days start',(await t(P,'when')).startsWith('Your 31 days start Friday, January 1.'));
ok('a day that has not come cannot be logged',await P.locator('#nope').isDisabled()&&await P.locator('#bought').isDisabled()&&await t(P,'said')=='This day hasn\'t come yet.');
ok('no warning when saving works',await P.locator('#warn').isHidden()&&(await t(P,'kept')).startsWith('Saved on this phone'));
ok('start date shows Jan 1',await P.inputValue('#start')=='2027-01-01'&&await P.inputValue('#time')=='19:00');
ok('named No-Spend January with Captain No-Fun',await P.title()=='No-Spend January with Captain No-Fun'&&(await P.locator('h1').innerText()).replace(/\s+/g,' ')=='No-Spend January with Captain No-Fun');
ok('first rule shown',await t(P,'rule')=='If you don\'t know your number, you don\'t know if you\'re sinking.');
await over(P,'at 375');await snap(P);await kept(P);await P.close();

// Opened again on Jan 3 with nothing logged: the start date from the first open is kept
P=await tab(C,'2027-01-03T09:00:00-05:00');
ok('Jan 3 is Day 3 (today)',await t(P,'dayh')=='Day 3 · Sun, Jan 3 (today)'&&await P.locator('#when').isHidden());
await P.fill('#item','singing santa');await P.fill('#price','12.50');await P.click('#nope');await kept(P);
ok('Nope adds to money kept with cents',await t(P,'total')=='$12.50'&&await t(P,'stats')=='1 Nope, 0 bought'&&await t(P,'said')=='Logged. Good haul.');
ok('grid marks the day',await P.locator('#grid button').nth(2).getAttribute('class')=='n sel'&&await P.locator('#grid button').nth(2).getAttribute('aria-label')=='Day 3, Nope'&&await P.locator('#grid button').nth(2).getAttribute('aria-pressed')=='true');
await P.locator('#grid button').nth(1).click();ok('picking a day shows it empty',await t(P,'dayh')=='Day 2 · Sat, Jan 2'&&await P.inputValue('#item')==''&&await t(P,'said')=='');
await P.fill('#item','gas station coffee');await P.fill('#price','3');await P.click('#bought');await kept(P);
ok('bought is counted but adds no money kept',await t(P,'total')=='$12.50'&&await t(P,'stats')=='1 Nope, 1 bought'&&await P.locator('#grid button').nth(1).getAttribute('class')=='s sel');
await P.locator('#grid button').nth(0).click();await P.fill('#price','0.1');await P.click('#nope');await P.locator('#grid button').nth(1).click();await P.fill('#price','0.2');await P.click('#nope');await kept(P);
ok('cents add up exactly',await t(P,'total')=='$12.80');
await P.locator('#grid button').nth(4).click();ok('a future day cannot be logged',await P.locator('#nope').isDisabled()&&await t(P,'said')=='This day hasn\'t come yet.');
await P.locator('#grid button').nth(2).click();ok('a logged day shows its entry',await P.inputValue('#item')=='singing santa'&&await P.inputValue('#price')=='12.50');
const before=await state(P);
await P.fill('#price','-9');await P.click('#nope');ok('a negative price is refused',(await t(P,'said')).startsWith('Type the price')&&await state(P)==before);
for(const bad of ['1,250','1.005','abc','100000.01','12.5.0']){await P.fill('#price',bad);await P.click('#nope');ok('an unclear price ('+bad+') is refused',(await t(P,'said')).startsWith('Type the price')&&await state(P)==before)}
await P.fill('#price','$12,50');await P.click('#nope');await kept(P);ok('a comma for cents and a dollar sign are understood',await state(P)==before&&await t(P,'said')=='Logged. Good haul.');
await P.fill('#price','1e308');await P.click('#nope');ok('a huge price is refused',(await t(P,'said')).startsWith('Type the price')&&await state(P)==before);
await P.fill('#price','12.50');

// Wait list
await P.locator('#grid button').nth(0).click();await P.fill('#item','half typed');
await P.fill('#witem','<img src=x onerror=window.hit=1>boots');await P.fill('#wprice','80');await P.click('#wadd');await kept(P);
ok('parking something keeps a half-typed day entry',await P.inputValue('#item')=='half typed');
ok('wait list shows the thing as plain text with 48 h to go',await P.locator('#wait li span').innerText()=='<img src=x onerror=window.hit=1>boots $80 · 48 h to go'&&await P.evaluate(()=>!window.hit&&!document.querySelector('#wait img')));
await P.fill('#witem','hat');await P.fill('#wprice','-12');await P.click('#wadd');ok('wait list refuses a negative price',await P.locator('#wait li').count()==1&&(await t(P,'waitNote')).startsWith('Type the price'));
await P.fill('#wprice','');await P.click('#wadd');await kept(P);ok('wait list takes a thing with no price',await P.locator('#wait li').count()==2&&await P.locator('#wait li span').nth(1).innerText()=='hat · 48 h to go');
await P.locator('#wait li button').nth(1).click();await kept(P);ok('Remove takes it off',await P.locator('#wait li').count()==1);
await P.fill('#item','');await snap(P);

// Saved on the phone
await P.reload();await P.waitForFunction(()=>document.getElementById('grid').children.length==31);
ok('entries are still there after a reload',await t(P,'total')=='$12.80'&&await t(P,'stats')=='3 Nope, 0 bought'&&await P.locator('#wait li').count()==1&&await P.inputValue('#start')=='2027-01-01');
await P.close();P=await tab(C,'2027-01-03T23:57:00-05:00');
ok('entries are still there after closing and opening',await t(P,'total')=='$12.80'&&await t(P,'dayh')=='Day 3 · Sun, Jan 3 (today)');

// Midnight
await P.clock.fastForward(60000);ok('before midnight it is still Day 3',await t(P,'dayh')=='Day 3 · Sun, Jan 3 (today)');
await P.clock.fastForward(180000);ok('after midnight it moves to Day 4',await t(P,'dayh')=='Day 4 · Mon, Jan 4 (today)'&&await P.inputValue('#item')=='');
await P.fill('#item','late snack');await P.clock.fastForward(86400000);
ok('a half-typed entry holds its day across midnight',await t(P,'dayh')=='Day 4 · Mon, Jan 4'&&await P.inputValue('#item')=='late snack'&&!await P.locator('#nope').isDisabled());
await P.fill('#price','4');await P.click('#bought');await kept(P);ok('and logs to the day it shows',await P.evaluate(()=>S.days[4].item=='late snack'&&!S.days[5]));
ok('wait list counts down while the app stays open',await P.locator('#wait li span').innerText()=='<img src=x onerror=window.hit=1>boots $80 · 9 h to go');
await P.clock.fastForward(86400000);ok('after 48 hours it asks',(await P.locator('#wait li span').innerText()).endsWith('· Still want it?'));
await P.click('#clear');await kept(P);ok('Clear day removes the entry',await P.evaluate(()=>!S.days[4])&&await P.locator('#clear').isDisabled()&&await t(P,'stats')=='3 Nope, 0 bought');

// Start date and reminders
await P.fill('#start','2027-03-13');await P.waitForSelector('#ask[open]');await answer(P,'Keep it');
ok('Keep it leaves the start date',await P.inputValue('#start')=='2027-01-01'&&await P.evaluate(()=>S.start)=='2027-01-01');
await P.fill('#start','2027-01-02');await P.waitForSelector('#ask[open]');await answer(P,'Change it');await kept(P);
ok('Change it moves Day 1',await P.evaluate(()=>S.start)=='2027-01-02'&&await t(P,'dayh')=='Day 5 · Wed, Jan 6 (today)');
await P.fill('#start','2027-01-01');await answer(P,'Change it');await kept(P);
await P.fill('#time','23:55');await kept(P);
const g=new URL(await P.getAttribute('#gcal','href'));
ok('Google link runs 10 minutes past midnight and repeats 31 days: '+g.searchParams.get('dates'),g.searchParams.get('dates')=='20270101T235500/20270102T000500'&&g.searchParams.get('recur')=='RRULE:FREQ=DAILY;COUNT=31'&&g.origin+g.pathname=='https://calendar.google.com/calendar/render');
const [icsName,ics]=await get(P,'#ics');
ok('calendar file is a 31-day daily reminder at the chosen time',icsName=='no-spend-reminders.ics'&&ics.includes('\r\nDTSTART:20270101T235500\r\n')&&ics.includes('\r\nRRULE:FREQ=DAILY;COUNT=31\r\n')&&ics.includes('\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\n')&&ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')&&ics.endsWith('END:VCALENDAR\r\n')&&!/[^\r]\n/.test(ics));
await P.fill('#time','19:00');await kept(P);

// Backup
const [bName,backup]=await get(P,'#save');const good=await state(P);
ok('backup file holds everything',bName=='no-spend-backup.json'&&backup==good);
for(const [name,body] of [['not JSON','hello'],['a list','[]'],['missing days',{start:'2027-03-13',days:{},wait:'x'}],['day 32',{start:'2027-01-01',days:{32:{nope:true,item:'x',price:900}},wait:[]}],['a bad date',{start:'2027-02-31',days:{},wait:[]}],['a price that is not a number',{start:'2027-01-01',days:{1:{nope:true,item:'x',price:'9'}},wait:[]}],['a huge price',{start:'2027-01-01',days:{1:{nope:true,item:'x',price:1e308}},wait:[]}],['a bad time',{start:'2027-01-01',time:'25:00',days:{},wait:[]}]]){
  await open(P,body);await P.waitForFunction(()=>document.getElementById('fileNote').textContent.includes('Nothing was changed'));
  ok('a wrong backup file ('+name+') changes nothing',await state(P)==good&&await t(P,'total')=='$12.80');await P.evaluate(()=>document.getElementById('fileNote').textContent='')}
const other={start:'2027-01-01',days:{1:{nope:true,item:'<b>rope</b>',price:40},2:{nope:false,item:'bait',price:15.25}},wait:[]};
await open(P,other);await P.waitForSelector('#ask[open]');await answer(P,'Keep mine');ok('Keep mine leaves the entries',await state(P)==good);
await open(P,other);await P.waitForSelector('#ask[open]');await answer(P,'Replace it');await kept(P);
ok('Replace it loads the backup',await t(P,'total')=='$40'&&await t(P,'stats')=='1 Nope, 1 bought'&&await P.evaluate(()=>S.time)=='19:00'&&await t(P,'fileNote')=='Backup opened.');
await P.locator('#grid button').nth(0).click();ok('markup in a backup shows as plain text',await P.inputValue('#item')=='<b>rope</b>');
await open(P,backup);await answer(P,'Replace it');await kept(P);ok('the saved backup opens again as it was',await state(P)==good);

// No signal
ok('app files are stored on the phone',await P.evaluate(()=>navigator.serviceWorker.ready.then(r=>!!r.active)));await P.waitForFunction(()=>navigator.serviceWorker.controller);
await C.setOffline(true);await P.reload();await P.waitForFunction(()=>document.getElementById('grid').children.length==31);
ok('opens with no signal and still has the entries',await t(P,'total')=='$12.80'&&await P.evaluate(()=>document.querySelector('header img').naturalWidth>0));
await C.setOffline(false);

// Two tabs
const Q=await tab(C,'2027-01-06T12:00:00-05:00');await P.locator('#grid button').nth(4).click();await P.fill('#item','tab one');await P.fill('#price','5');await P.click('#nope');await kept(P);
await Q.locator('#grid button').nth(3).click();await Q.fill('#item','tab two');await Q.fill('#price','7');await Q.click('#nope');await kept(Q);
ok('a second tab shows the newest copy instead of writing over it',await t(Q,'said')=='Changed in another tab. Showing the newest copy.'&&await t(Q,'total')=='$17.80'&&await Q.evaluate(()=>!S.days[4]));
await Q.locator('#grid button').nth(3).click();await Q.fill('#item','tab two');await Q.fill('#price','7');await Q.click('#nope');await kept(Q);await Q.reload();await Q.waitForFunction(()=>document.getElementById('grid').children.length==31);
ok('and then saves on top of it',await t(Q,'total')=='$24.80');await Q.close();

// A tap just after midnight, before the screen has caught up
await P.close();P=await tab(C,'2027-01-07T23:59:50-05:00');await P.fill('#item','socks');await P.fill('#price','12.50');await P.click('#nope');await kept(P);
await P.clock.setSystemTime(new Date('2027-01-08T00:00:05-05:00'));await P.click('#bought');await kept(P);
ok('a tap just after midnight shows the new day instead of logging to it',await t(P,'said')=='It\'s a new day. This is Day 8.'&&await t(P,'dayh')=='Day 8 · Fri, Jan 8 (today)'&&await P.evaluate(()=>S.days[7].nope&&S.days[7].item=='socks'&&!S.days[8]));

// After day 31
await P.close();P=await tab(C,'2027-02-02T09:00:00-05:00');
ok('after the month it says so and does not call Day 31 today',await t(P,'dayh')=='Day 31 · Sun, Jan 31'&&await t(P,'when')=='Your 31 days are done.'&&!await P.locator('#nope').isDisabled());
await P.setViewportSize({width:320,height:640});await over(P,'at 320');await snap(P);await P.close();

// First open after Jan 1 starts that day; daylight-saving change does not skip a day
const D=await fresh();P=await tab(D,'2027-03-13T08:00:00-05:00');ok('first opened in March, Day 1 is that day',await t(P,'dayh')=='Day 1 · Sat, Mar 13 (today)');await kept(P);await P.close();
P=await tab(D,'2027-03-15T08:00:00-04:00');ok('two days later across the clock change it is Day 3',await t(P,'dayh')=='Day 3 · Mon, Mar 15 (today)');await P.close();await D.close();

// The phone refuses to store anything
const E=await fresh();P=await tab(E,'2027-01-03T09:00:00-05:00',()=>{indexedDB.open=()=>{throw Error('no')}});
ok('when the phone will not save it says so',await P.locator('#warn').isVisible()&&(await t(P,'warn')).startsWith('This browser is not keeping your entries')&&await P.locator('#kept').isHidden());
await P.fill('#price','9');await P.click('#nope');ok('and still works until closed',await t(P,'total')=='$9');await E.close();

// A saved copy this version cannot read
const F=await fresh();P=await tab(F,'2027-01-03T09:00:00-05:00');await P.fill('#price','9');await P.click('#nope');await kept(P);
await P.evaluate(()=>new Promise(ok=>{const tx=idb.transaction('main','readwrite');tx.objectStore('main').put({rev:5,s:{start:'2027-01-01',days:{40:{}},wait:[]}},'state');tx.oncomplete=ok}));await P.close();
P=await tab(F,'2027-01-03T09:05:00-05:00');await kept(P);
ok('a saved copy it cannot read is set aside and the app still opens',(await t(P,'fileNote')).startsWith('The entries saved on this phone could not be read')&&await t(P,'total')=='$0'&&await P.evaluate(()=>req(idb.transaction('main').objectStore('main').get('unreadable')).then(u=>u.rev==5&&!!u.s.days[40])));
await P.fill('#price','4');await P.click('#nope');await kept(P);await P.reload();await P.waitForFunction(()=>document.getElementById('grid').children.length==31);
ok('and saving works again after that',await t(P,'total')=='$4'&&await P.evaluate(()=>!document.querySelector('main').inert));await F.close();
// Nothing can be tapped before the saved copy is read
const G=await fresh();P=await G.newPage();await P.addInitScript(()=>{const o=indexedDB.open.bind(indexedDB);indexedDB.open=(...a)=>{const r=o(...a);let h;Object.defineProperty(r,'onsuccess',{set(f){h=f},get(){return h}});r.addEventListener('success',e=>setTimeout(()=>h&&h.call(r,e),1500));return r}});
await P.goto(url);await P.waitForSelector('#nope',{state:'attached'});
ok('the page cannot be tapped while the saved copy is still being read',await P.evaluate(()=>document.querySelector('main').inert&&document.getElementById('grid').children.length==0));
await P.waitForFunction(()=>document.getElementById('grid').children.length==31&&!document.querySelector('main').inert);ok('and can once it has',true);await G.close();

ok('no page errors'+(errs.length?': '+errs.join(' | '):''),errs.length==0);
}catch(e){out.push('STOPPED '+e.stack.split('\n').slice(0,4).join(' '))}
finally{await B.close()}
console.log(out.join('\n'));console.log(out.filter(x=>x.startsWith('PASS')).length+' pass, '+out.filter(x=>!x.startsWith('PASS')).length+' not');
