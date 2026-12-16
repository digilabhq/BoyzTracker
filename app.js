import {date,valid,num,add,today,fmt,month,dow,owner,name,stay,stats,count,change,keys,birthday,artFor,rotation,first,fromLegacy,periodAt,changeFrom,validSchedule} from './engine.js?v=4'
import {state as s,who,save,refresh,reset,api,original,onChange,hasLink,invite,forget} from './data.js'
import {preview} from './mode.js'
const $=x=>document.querySelector(x), main=$('main'),nav=$('nav'), modal=$('dialog')
const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2v2H8z"/>',
 balance:'<path d="M12 3v18M6 21h12M4 6h16M5 6l-4 9q4 5 8 0L5 6Zm14 0-4 9q4 5 8 0Z"/>',
 memories:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m3 17 5-4 4 3 4-5 5 4"/>',
 dogs:'<ellipse cx="4" cy="10" rx="2" ry="3" transform="rotate(-20 4 10)"/><ellipse cx="9" cy="6" rx="2" ry="3"/><ellipse cx="15" cy="6" rx="2" ry="3"/><ellipse cx="20" cy="10" rx="2" ry="3" transform="rotate(20 20 10)"/><path d="M6 17Q12 6 18 17C21 24 14 20 12 20S3 24 6 17Z"/>',
 left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 add:'<circle cx="12" cy="12" r="10"/><path d="M6 12h12M12 6v12"/>',
 heart:'<path d="M12 21S2 14 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2c0 6-10 13-10 13Z"/>',
 settings:'<path d="M2 7h6m4 0h10M2 17h11m4 0h5"/><circle cx="10" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>'
}
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[n]+'</svg>'
const btn=(a,t,c='',label='')=>'<button type="button" data-act="'+escape(a)+'" class="'+c+'" '+(label?'aria-label="'+escape(label)+'"':'')+'>'+t+'</button>'
const options=(list,v)=>list.map(([id,t])=>'<option value="'+id+'" '+(v===id?'selected':'')+'>'+t+'</option>').join('')
const tagList=[['both','Both'],['leo','Leo'],['benny','Benny']]
const roles=[['rp','Dad'],['vr','Mom']]
const pages={calendar:'Calendar',balance:'Balance',memories:'Memories',dogs:'The Boyz'}
const scenes={'park':'At the park','to-dad':'Off to Dad’s','to-mom':'Off to Mom’s','leo-birthday':'Leo’s birthday','benny-birthday':'Benny’s birthday',bedtime:'Bedtime',christmas:'Christmas',halloween:'Halloween',thanksgiving:'Thanksgiving',summer:'Summer',rain:'Rainy day',puppies:'Puppy days'}
const originals=['boyz-deck','leo-afro','benny-leafs','boyz-golf','leo-glasses','benny-bed','boyz-looking','leo-birthday','benny-baby','boyz-park','leo-hat','benny-couch','leo-teacher','benny-yard','leo-baby','benny-posing','leo-leaf','benny-head','leo-sun','benny-sun','leo-couch','benny-eyes','leo-cigar','leo-fast']
const labels=['Together on the deck','Leo','Benny','On the green','Shades on','Slow morning','Side by side','Birthday boy','Little Benny','At the park','Sunday best','Benny','Professor Leo','In the garden','Little Leo','Benny','Autumn','Peekaboo','Sunshine','In the sun','At home','Benny','Leo','Zoomies']
let now=today(),shown=month(now),page='calendar',period=now.slice(0,4),filter='all',query='',hero=0,connected=false,busy=false,active=false,undo=null,notice,previous,revision=0
const prefs=()=>localStorage.getItem('boyz-art-'+who)||'mix'
const monthName=k=>fmt(k,{month:'long',year:'numeric'})
const title=t=>'<h1>'+t+'</h1>'
const scene=a=>'<img class="scene" src="art/'+a+'.webp" alt="'+scenes[a]+'">'
const row=(a,t)=>btn(a,'<span>'+t+'</span>'+icon('right'),'row')
const notes=k=>s[k]?.notes||[]
const chip=(p,n)=>'<span class="'+p+'">'+icon('dogs')+name(p)+' '+n+'</span>'
function photos(){
 const list=originals.map((file,i)=>({id:'o-'+file,src:original(file),caption:labels[i],tag:file.startsWith('boyz')?'both':file.split('-')[0]}))
 return [...Object.entries(s).filter(([k,v])=>k.startsWith('p-')&&v?.src).map(([id,v])=>({id,...v})).sort((a,b)=>b.day.localeCompare(a.day)),...list].map(p=>({...p,...s['m-'+p.id]}))
}
function toast(msg,revert=false){
 clearTimeout(notice)
 $('#toast').innerHTML=escape(msg)+(revert?btn('undo','Undo'):'')
 $('#toast').classList.add('up')
 notice=setTimeout(()=>$('#toast').classList.remove('up'),5500)
}
function sheet(html){
 modal.innerHTML=btn('close',icon('close'),'x','Close')+html+'<div id="err" role="alert"></div>'
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function error(err){
 if(err.status===401&&!preview){active=false;modal.close();login();return}
 const m=err.name==='TimeoutError'?'Still waiting for confirmation. Reopen the calendar to check.':err.message||String(err)
 if(modal.open&&$('#err')){$('#err').textContent=m;$('#err').scrollIntoView({block:'nearest'})}
 else toast(m)
}
function syncLabel(){return !connected?'Connection lost':preview?'Sample · '+name(who):name(who)+' · Synced'}
function status(){if($('#status')){$('#status').textContent=syncLabel();$('#status').parentNode.classList.toggle('bad',!connected)}}
async function commit(patch,msg='Saved',revert=true){
 if(busy)return
 const before=Object.fromEntries(Object.keys(patch).map(k=>[k,s[k]??null]))
 busy=true;document.body.classList.add('saving')
 try{
  await save(patch);revision++;connected=true;undo=revert?before:null
  modal.close();render();toast(msg,!!undo)
 }catch(e){if(e.status===409)e.message='Another change was saved. Close this panel and reopen it to review the latest version.';error(e)}
 finally{busy=false;document.body.classList.remove('saving')}
}
function header(){
 return '<header>'+btn('settings','<span id="status">'+syncLabel()+'</span>','status '+(!connected?'bad':''))+(page==='calendar'?btn('what:'+ (shown===month(now)?now:shown),'What if?','tryPlan'):'')+btn(page==='memories'?'newPhoto':'settings',icon(page==='memories'?'add':'settings'),'tool',page==='memories'?'Add a photo':'Settings')+'</header>'
}
function render(){
 if(!active)return
 main.innerHTML=header()+({calendar,balance,memories,dogs}[page])()
 nav.hidden=false
 nav.innerHTML=Object.entries(pages).map(([id,t])=>btn('page:'+id,icon(id)+t,id===page?'active':'')).join('')
 nav.querySelector('.active').setAttribute('aria-current','page')
}
function showHero(){
 const mode=prefs(),a=mode==='photo'?'':mode==='mix'?artFor(s,now):mode==='auto'?artFor(s,now)||'park':mode
 const list=photos(),p=list[hero%list.length]
 return btn('art',a?scene(a):'<img class="scene photo" src="'+escape(p.src)+'" alt="'+escape(p.caption)+'">','hero','Choose calendar artwork')
}
function calendar(){
 const st=stay(s,now),end=month(shown,1),start=dow(shown)
 const bag=photos().filter(p=>p.day)
 let grid='<div class="weekdays">'+[...'SMTWTFS'].map(d=>'<span>'+d+'</span>').join('')+'</div><div id="days">'
 const thisMonth=shown===month(now)
 for(let k=shown;k<end;k=add(k,1)){
  const p=owner(s,k),day=dow(k),b=birthday(k)
  const left=day===0||k===shown||owner(s,add(k,-1))!==p
  const right=day===6||add(k,1)===end||owner(s,add(k,1))!==p
  grid+='<button data-act="day:'+k+'" class="day '+p+(left?' begin':'')+(right?' end':'')+(k===now?' today':'')+(k<now?' past':'')+'" style="grid-column:'+(day+1)+'" aria-label="'+fmt(k)+' · '+name(p)+(b?' · '+b+' birthday':'')+'"><span>'+Number(k.slice(8))+'</span><i>'+(b?'✦':notes(k).length?'•':'')+(bag.some(a=>a.day===k)?'♡':'')+'</i></button>'
 }
 const banner=st.who?'With '+name(st.who)+' · Night '+st.index+(st.end?' of '+st.length:' · No end date'):'Assign tonight'
 const next=st.next?name(st.next)+' picks up '+fmt(add(st.end,1)):'Plan the next stay'
 const t=count(s,shown,add(end,-1))
 return title('The Boyz')+showHero()+btn('day:'+now,banner,'ribbon')+
 (birthday(now)?'<div class="hand">Happy Birthday, '+birthday(now)+'!</div>':'')+
 '<section id="month"><div class="between">'+btn('prev',icon('left'),'','Previous month')+btn('jump',monthName(shown),'month')+btn('next',icon('right'),'','Next month')+'</div>'+grid+'</div></section>'+
 '<div class="legend">'+chip('rp',t.rp)+btn('today',thisMonth?'Today':'Back to today','mini')+chip('vr',t.vr)+'</div>'+
 scheduleRow(st,next)+
 '<div class="tools">'+btn('report','Month report')+btn('share','Share plan')+'</div>'
}
function balance(){
 const life=period==='life',y=life?now.slice(0,4):period,{done,all,start,end}=stats(s,now,life?null:y)
 const past=y<now.slice(0,4),future=y>now.slice(0,4),diff=Math.abs(all.rp-all.vr)
 const cap=past?'Completed nights':future?'Planned nights':'Nights through '+fmt(add(now,-1))
 const n=future?all:done,monthRows=[]
 for(let i=0;i<12;i++){const k=month(y+'-01-01',i),c=count(s,k,add(month(k,1),-1));monthRows.push(btn('goto:'+k,'<span>'+fmt(k,{month:'short'})+'</span><span class="rp">'+c.rp+'</span><span class="vr">'+c.vr+'</span><span>'+c.gaps+'</span>','monthRow'))}
 return title('Balance')+scene('bedtime')+
 '<div class="tabs">'+btn('year:-1',icon('left'),'','Previous year')+btn('year:0',y,life?'':'selected')+btn('life','Lifetime',life?'selected':'')+btn('year:1',icon('right'),'','Next year')+'</div>'+
 (life?'<small>Since '+fmt(start,{dateStyle:'medium'})+'</small>':'')+
 '<h2>'+cap+'</h2><div class="counts">'+['rp','vr'].map(p=>'<div class="'+p+'">'+icon('dogs')+name(p)+'<b>'+n[p]+'</b></div>').join('')+'</div>'+
 (n.gaps?btn('gaps:'+start+':'+(future||past?end:add(now,-1)),n.gaps+' unassigned nights','mini'):'')+
 (!past&&!future?'<hr><h2>'+(life?'Through Dec 31, '+y:'Year-end forecast')+'</h2><div class="forecast"><span class="rp">Dad <b>'+all.rp+'</b></span><span class="vr">Mom <b>'+all.vr+'</b></span></div>':'')+
 '<p class="hand">'+(all.gaps?all.gaps+' nights still need a home':diff<=1?'✓ '+(past?'Balanced to within one night':'On track for an even split'):name(all.rp>all.vr?'rp':'vr')+' has '+diff+' more nights')+'</p>'+
 (!past&&diff>1&&!all.gaps?'<small>Move '+Math.floor(diff/2)+' upcoming night'+(diff>=4?'s':'')+' to '+name(all.rp>all.vr?'vr':'rp')+' to bring the split within one night.</small>':'')+
 btn('what','What if?','primary')+
 '<details><summary>'+y+' by month</summary><small>Includes upcoming nights</small><div class="monthRow"><span>Month</span><span>Dad</span><span>Mom</span><span>Open</span></div>'+monthRows.join('')+btn('csv','Export '+y+' totals','secondary')+'</details>'
}
function favorites(p){return !!s['f-'+who+'-'+p.id]}
function filtered(){return photos().filter(p=>(filter==='all'||filter==='fav'&&favorites(p)||p.tag===filter||p.tag==='both'&&filter!=='fav')&&(p.caption+' '+(p.day||'')).toLowerCase().includes(query.toLowerCase()))}
function album(){
 return filtered().map((p,i)=>btn('photo:'+p.id,'<img loading="lazy" alt="" src="'+escape(p.src)+'"><span>'+escape(p.caption||fmt(p.day))+'</span>'+ (favorites(p)?' ♥':''),'print '+(!i?'cover':''))).join('')||'<p>No matches yet.</p>'
}
function memories(){
 return title('Memories')+'<div class="tabs">'+[['all','All'],['leo','Leo'],['benny','Benny'],['fav','Favorites']].map(([id,t])=>btn('filter:'+id,t,id===filter?'selected':'')).join('')+'</div><div class="album">'+album()+'</div>'+btn('newPhoto','Add a photo','primary')
}
function dogs(){
 return title('The Boyz')+scene('puppies')+['Leo','Benny'].map((d,i)=>{
  const birth=i?'2020-10-06':'2018-09-03',age=+now.slice(0,4)-Number(birth.slice(0,4))-(now.slice(5)<birth.slice(5)?1:0)
  return btn('filter:'+d.toLowerCase(),'<img src="'+original(d.toLowerCase()+'-baby')+'" alt=""><span><strong>'+d+' · '+age+' years</strong><br>'+(i?'Dachshund':'Goldendoodle')+'<br>'+fmt(birth,{dateStyle:'long'})+'</span>'+icon('right'),'profile')
 }).join('')+row('plan','Two-week rotation')+row('art','Header collection')+row('journal','Search notes')+row('settings','Settings & backups')+btn('lock',icon('lock')+' Lock','secondary')
}
function dayInput(id,label,k){return '<label>'+label+'<input type="date" id="'+id+'" min="2000-01-01" max="2100-12-31" value="'+k+'"></label>'}
function readDate(id){const k=$('#'+id).value;if(!valid(k)||k<'2000-01-01'||k>'2100-12-31')throw Error('Choose a date between 2000 and 2100.');return k}
function noteRow(n={text:'',by:who}){
 return '<div class="note"><label>'+escape(n.by?name(n.by):'Note')+'<textarea rows="2" maxlength="4000" data-by="'+escape(n.by)+'" data-time="'+escape(n.at||'')+'" placeholder="Add a note…">'+escape(n.text)+'</textarea></label>'+btn('remove',icon('close'),'','Remove note')+'</div>'
}
function dayEditor(k){
 const p=owner(s,k),b=birthday(k),fixed=periodAt(s,k)?.kind==='fixed'
 sheet('<h2>'+fmt(k,{dateStyle:'full'})+'</h2>'+(b?'<p class="hand">'+b+'’s birthday ✦</p>':'')+
 '<p>Where do they spend the night?</p><div class="tabs">'+[...roles,['','Open']].map(([id,t])=>btn('set:'+id,t,'choice '+id+(id===p?' selected':''))).join('')+'</div>'+
 '<small id="own" data-val="'+p+'">'+(s[k]?.owner!=null?'Manually assigned':fixed?'Following the open-ended schedule':'Following the rotation')+'</small>'+
 '<div class="tools">'+btn('set:base',fixed?'Use schedule':'Use rotation')+btn('range:'+k,'Edit a range')+'</div>'+
 '<div id="notes">'+notes(k).map(noteRow).join('')+'</div><div class="tools">'+btn('note','+ Note')+btn('attach:'+k,'+ Photo')+'</div>'+
 '<div class="thumbs">'+photos().filter(p=>p.day===k).map(p=>btn('photo:'+p.id,'<img src="'+escape(p.src)+'" alt="View photo">')).join('')+'</div>'+
 btn('saveDay:'+k,'Save night','primary')+btn('close','Cancel','secondary'))
 $('#own').dataset.original=p
}
function saveDay(k){
 const old=s[k]||{},o=$('#own'),val=o.dataset.val
 const next={...old,notes:[...modal.querySelectorAll('textarea')].map((el,i)=>{
  const text=el.value.trim()
  return notes(k).find(n=>n.text===text&&n.at===el.dataset.time)||{text,by:el.defaultValue===text?el.dataset.by:who,at:el.defaultValue===text?el.dataset.time:new Date().toISOString()}
 }).filter(n=>n.text)}
 if(val==='base')delete next.owner
 else if(val!==o.dataset.original||o.dataset.changed||(!val&&s[k]?.owner===''))next.owner=val
 return commit({[k]:next})
}
function diff(s0,s1,y){
 const a=count(s0,y+'-01-01',y+'-12-31'),b=count(s1,y+'-01-01',y+'-12-31')
 return '<h3>'+y+' · projected nights</h3><div class="forecast"><span class="rp">Dad '+a.rp+' → '+b.rp+'</span><span class="vr">Mom '+a.vr+' → '+b.vr+'</span></div><small>'+b.gaps+' unassigned · '+Math.abs(b.rp-b.vr)+' nights apart</small>'
}
let pending
function proposal(patch,label,returnTo){
 const next={...s,...patch},ds=Object.keys(patch).sort(),years=[...new Set(ds.map(k=>k.slice(0,4)))]
 pending=patch
 sheet('<h2>What if?</h2><p>'+escape(label)+'</p>'+years.map(y=>diff(s,next,y)).join('')+'<p>Only the selected nights change. Notes and photos stay on their dates.</p>'+btn('apply','Save change','primary')+btn(returnTo,'Adjust dates','secondary')+btn('close','Discard'))
}
const fullDate=d=>fmt(d,{dateStyle:'medium'})
const fixedText=p=>p.owner?'With '+name(p.owner):'Unassigned'
const lastPeriod=()=>s.schedule?.[s.schedule.length-1]
const planLabel=()=>lastPeriod()?.kind==='fixed'?'Resume rotation':s.schedule?.length?'Change rotation':'Set the rotation'
function scheduleRow(st,next){
 const last=lastPeriod()
 if(last?.kind==='fixed'){
  const when=last.from>now?' from '+fullDate(last.from):''
  return '<div class="ongoing"><span>'+fixedText(last)+when+' · No end date</span>'+btn('plan','Resume rotation','mini')+'</div>'+
   (st.next&&st.who?btn('handoff',next,'mini'):'')
 }
 const active=periodAt(s,now)
 if(active?.kind==='fixed'&&last?.kind==='rotate'){
  return btn('plan',fixedText(active)+' · Rotation resumes '+fullDate(last.from),'pickup resumeRow')
 }
 return (s.plan||last)?btn('handoff',icon('dogs')+'<span>'+next+'</span>'+icon('right'),'pickup'):btn('plan','Set your 14-night rotation','primary')
}
function range(k,choice=owner(s,k)||who,ongoing=false,end=k){
 const normal=s.schedule?.length?'Follow schedule':'Regular rotation'
 sheet('<h2>What if?</h2><p>Compare the totals before saving.</p>'+
  dayInput('start','First night',k)+
  '<label>Stay with<select id="assign">'+options([...roles,['','Unassigned'],['base',normal]],choice)+'</select></label>'+
  '<label class="noEnd"><input id="noEnd" type="checkbox" '+(ongoing?'checked':'')+'><span>No end date</span></label>'+
  '<div id="until">'+dayInput('end','Last night, inclusive',end)+'</div>'+
  '<small id="rangeHint" aria-live="polite"></small>'+btn('preview','See the balance','primary'))
 const sync=()=>{
  const open=$('#noEnd').checked,assign=$('#assign'),first=$('#start')
  $('#until').hidden=open;$('#end').disabled=open
  assign.querySelector('[value="base"]').disabled=open
  if(open&&assign.value==='base')assign.value=owner(s,first.value)||who
  first.min=open?today():'2000-01-01'
  $('#end').min=first.value||'2000-01-01'
  if(first.value&&$('#end').value<first.value)$('#end').value=first.value
  $('#rangeHint').textContent=open?(first.value<today()?'Choose today or a future night. Past nights stay unchanged.':
   (assign.value?'The boys stay with '+name(assign.value):'Nights stay unassigned')+' until you change the schedule. You can still edit individual nights.'):''
 }
 for(const id of ['#start','#noEnd','#assign'])$(id).onchange=sync
 sync()
}
let rangeDraft
function reviewSchedule(from,choice,kind){
 if(from<today())throw Error('Choose today or a future night to keep past nights unchanged.')
 const fixed=kind==='fixed',patch=changeFrom(s,from,choice,kind)
 const next={...s,...patch},year=from.slice(0,4)
 const replaced=Object.keys(patch).length-1
 const later=(s.schedule||[]).filter(p=>p.from>=from).length
 const msg=(fixed?(choice?'With '+name(choice):'Unassigned')+' from '+fullDate(from)+' · No end date':
  name(choice)+' starts on '+fullDate(from)+'. Alternate every 14 nights from then on.')
 const warning=(replaced?'Replaces '+replaced+' manually assigned or open '+(replaced===1?'night':'nights')+'. ':'')+
  (later?'Replaces '+later+' scheduled '+(later===1?'change':'changes')+' on or after this date.':'')
 pending=patch
 rangeDraft={from,choice,kind}
 sheet('<h2>'+(fixed?'What if?':'Review rotation')+'</h2><p class="scheduleSummary">'+msg+'</p>'+
  (warning?'<p class="scheduleAlert">'+warning+'</p>':'')+
  diff(s,next,year)+(year<'2100'?diff(s,next,String(Number(year)+1)):'')+
  '<small>'+(fixed?'The two-week rotation pauses. You can resume it later.':'Individual night edits still take priority.')+
  ' Earlier nights, notes and photos stay unchanged.</small>'+
  btn('saveSchedule',fixed?'Save change':'Start rotation','primary')+btn('adjustSchedule','Adjust','secondary')+btn('close','Discard'))
}
function restart(from,choice){
 const last=lastPeriod()
 const start=from||(last.from>now?last.from:now)
 sheet('<h2>'+planLabel()+'</h2><p>Pick the first night of a new 14-night stay. Earlier nights will stay as recorded.</p>'+
  dayInput('restart','First night',start)+'<label>First stay with<select id="parent">'+options(roles,choice||(last.owner? (last.owner==='rp'?'vr':'rp'):who))+'</select></label>'+
  btn('reviewRestart','Review rotation','primary')+btn('close','Cancel','secondary'))
 $('#restart').min=today()
}
function handoff(){
 const a=stay(s,now)
 if(!a.who||!a.next||!a.end)return range(a.who&&a.end?add(a.end,1):now)
 const k=add(a.end,1),b=stay(s,k)
 if(!b.end)return range(k,b.who,true)
 sheet('<h2>Move the handoff</h2>'+scene(b.who==='rp'?'to-dad':'to-mom')+'<p>'+name(b.who)+' picks up '+fmt(k)+'. The following handoff stays on '+fmt(add(b.end,1))+'.</p>'+dayInput('move','New pickup date',k)+btn('move:'+k,'Preview new stays','primary')+btn('share','Text the schedule','secondary'))
}
function setup(){
 if(lastPeriod())return restart()
 const a=s.plan||{anchor:now,owner:who,from:now}
 sheet('<h2>Two-week rotation</h2><p>Choose a regular pickup date. The first night counts toward that home’s 14 nights.</p>'+dayInput('anchor','Regular pickup',a.anchor)+'<label>First stay with<select id="parent">'+options(roles,a.owner)+'</select></label>'+dayInput('from','Start counting on',a.from)+'<p>Dates before counting starts stay open unless recorded. Changing this rule recalculates all automatic nights. Manual choices stay in place.</p>'+btn('planSave','Review rotation','primary'))
}
function settings(){
 sheet('<h2>'+name(who)+'’s settings</h2><p>'+(preview?'Private tryout with sample nights. Changes stay in this browser.':'Shared calendar · Eastern time')+'</p>'+
 row('invite',qrMark+' Set up another device')+
 row('plan',planLabel())+row('art','Photos & illustrations')+row('journal','Search notes')+row('backup','Download backup')+row('restore','Restore or import')+
 row('legacy','Bring over the old calendar')+row('forgetPrompt','Forget this device')+row('lock','Lock calendar'))
}
function art(){
 sheet('<h2>Calendar artwork</h2><p>For '+name(who)+' on this device</p><div class="tools">'+btn('artset:mix','Photos + occasions',prefs()==='mix'?'selected':'')+btn('artset:photo','Photos only',prefs()==='photo'?'selected':'')+'</div>'+btn('artset:auto','Illustrations only',prefs()==='auto'?'selected':'secondary')+'<p>Or keep a favorite scene</p><div class="collection">'+Object.entries(scenes).map(([a,n])=>btn('artset:'+a,scene(a)+n,prefs()===a?'selected':'')).join('')+'</div>')
}
function photo(id){
 const p=photos().find(v=>v.id===id)
 if(!p)return
 sheet('<h2>'+escape(p.caption||fmt(p.day))+'</h2><img class="full" alt="" src="'+escape(p.src)+'">'+(p.day?btn('day:'+p.day,fmt(p.day,{dateStyle:'full'}),'mini'):'')+'<div class="tools">'+btn('photoPrev:'+id,icon('left'),'','Previous photo')+btn('favorite:'+id,(favorites(p)?'♥ Favorite':'♡ Favorite'))+btn('photoNext:'+id,icon('right'),'','Next photo')+'</div>'+btn('adjust:'+id,'Edit photo','primary'))
}
function upload(id,k=now){
 const p=id?photos().find(v=>v.id===id):{},builtin=id?.startsWith('o-')
 sheet('<h2>'+(id?'Edit photo':'Add a memory')+'</h2>'+(id?'<img class="preview" src="'+escape(p.src)+'" alt="">':'')+
 (!builtin?'<label>'+(id?'Replace picture':'Choose photos')+'<input id="file" type="file" accept="image/*" '+(id?'':'multiple')+'></label>'+dayInput('stamp','Date',p.day||k):'')+
 '<label>Caption<input id="caption" maxlength="180" value="'+escape(p.caption||'')+'"></label><label>Who’s in it?<select id="tag">'+options(tagList,p.tag||'both')+'</select></label>'+
 btn('storePhoto:'+(id||''),'Save','primary')+(id&&!builtin?btn('deletePic:'+id,'Delete photo','danger'):'')+btn('close','Cancel','secondary'))
}
async function shrink(file){
 const url=URL.createObjectURL(file)
 try{
  const im=new Image();im.src=url;await im.decode()
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  for(const max of [1440,1152,960,720]){
   const scale=Math.min(1,max/Math.max(im.width,im.height))
   canvas.width=Math.round(im.width*scale);canvas.height=Math.round(im.height*scale)
   ctx.drawImage(im,0,0,canvas.width,canvas.height)
   const data=canvas.toDataURL('image/jpeg',.84)
   if(data.length<800000)return data
  }
  throw Error()
 }catch{throw Error('Choose a smaller JPEG, PNG or WebP picture.')}finally{URL.revokeObjectURL(url)}
}
async function storePhoto(id){
 const meta={caption:$('#caption').value.trim(),tag:$('#tag').value}
 if(id.startsWith('o-'))return commit({['m-'+id]:meta})
 const day=readDate('stamp'),files=[...$('#file').files],patch={}
 if(!files.length&&!id)throw Error('Choose at least one photo.')
 if(files.length>6)throw Error('Choose up to six at a time.')
 if(!files.length)patch[id]={...s[id],...meta,day}
 busy=true;document.body.classList.add('saving')
 try{for(const file of files)patch[id||'p-'+crypto.randomUUID()]={...meta,day,by:who,src:await shrink(file)}}
 finally{busy=false;document.body.classList.remove('saving')}
 filter='all';return commit(patch,'Memory saved')
}
function download(name,text,type='text/csv'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const csvCell=x=>'"'+String(x).replace(/^[\s]*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"'
function reportRows(){
 const out=[]
 for(let k=shown;k<month(shown,1);k=add(k,1)){
  const p=owner(s,k)
  out.push([k,name(p),!p?'Open':k<now?'Completed':'Planned',notes(k).map(n=>n.text).join('\n'),photos().filter(p=>p.day===k).length])
 }
 return out
}
function report(){
 sheet('<h2>'+monthName(shown)+'</h2><div class="tools">'+btn('monthCsv','Export CSV')+btn('print','Print / PDF')+'</div>'+reportRows().map(([k,p,t,n,c])=>'<div class="report"><b>'+fmt(k)+' · '+p+'</b> <small>'+t+(c?' · '+c+' photos':'')+'</small><div>'+escape(n)+'</div></div>').join(''))
}
function journal(){
 sheet('<h2>Search notes</h2><input type="search" id="find" placeholder="Search by word or date" aria-label="Search notes"><div id="results"></div>')
 const find=()=>{$('#results').innerHTML=keys(s).reverse().flatMap(k=>notes(k).filter(n=>(k+' '+n.text).toLowerCase().includes($('#find').value.toLowerCase())).map(n=>row('day:'+k,fmt(k,{dateStyle:'medium'})+' · '+escape(n.text)))).join('')||'<p>No matching notes</p>'}
 $('#find').oninput=find;find()
}
function share(){
 const a=stay(s,now),text='Leo & Benny\n'+(a.who?name(a.who)+' · '+fmt(a.start)+(a.end?' through the night of '+fmt(a.end):' onward · No end date')+(a.next?'\n'+name(a.next)+' picks up '+fmt(add(a.end,1)):''):(periodAt(s,now)?.kind==='fixed'&&!periodAt(s,now).owner?'Unassigned tonight. Rotation paused.':'No stay planned for tonight.'))
 sheet('<h2>Share the plan</h2><textarea id="msg" rows="5" aria-label="Message">'+escape(text)+'</textarea>'+btn('send','Share / copy','primary')+'<small>Review the text before sending.</small>')
}
function check(data){
 if(!data||typeof data!=='object')throw Error('Invalid backup.')
 for(const [k,v] of Object.entries(data)){
  if(k==='schedule'){if(!validSchedule(v))throw Error('Invalid schedule changes.');continue}
  if(!/^(plan|\d{4}-\d\d-\d\d|[pfm]-[\w-]+)$/.test(k))throw Error('Unknown record.')
  if(!v)continue
  if(k==='plan'&&(!valid(v.anchor)||!valid(v.from)||!['rp','vr'].includes(v.owner)||v.from<'2000-01-01'))throw Error('Invalid schedule.')
  if(valid(k)&&((v.owner!=null&&!['','rp','vr'].includes(v.owner))||(v.notes&&(!Array.isArray(v.notes)||v.notes.some(n=>typeof n.text!=='string')))))throw Error('Invalid night.')
  if(k.startsWith('p-')&&(!valid(v.day)||!/^data:image\/(jpeg|png|webp);base64,/.test(v.src)))throw Error('Invalid picture.')
  if(k.startsWith('m-')&&Object.keys(v).some(f=>!['tag','caption'].includes(f)))throw Error('Invalid caption.')
 }
 return data
}
function importData(data,replace=false){
 check(data)
 const patch=replace?Object.fromEntries(Object.keys(s).map(k=>[k,null])):{}
 for(const [k,v] of Object.entries(data))if(replace||!s[k])patch[k]=v
 const nights=keys(patch).filter(k=>patch[k]).length,pics=Object.keys(patch).filter(k=>patch[k]&&k.startsWith('p-')).length
 pending=patch
 sheet('<h2>Review import</h2><p>'+nights+' nights · '+pics+' photos</p><p>'+(replace?'This replaces the current calendar. Save a backup first.':'Only new dates and photos will be imported. Existing records keep priority.')+'</p>'+btn('backup','Download current backup','secondary')+btn('apply','Confirm import','primary')+btn('close','Cancel'))
}
const qrMark='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM6 6h1v1H6zm11 0h1v1h-1zM6 17h1v1H6zm8-4v4h3v4m-4 0h1m4-7h3v3m0 3v1"/></svg>'
const loadQR=()=>import('./qr-tools.js?v=5')
const setupRoot=()=>new URL('./',location.href).href
function validLink(value){
 const text=value.trim(),base=setupRoot()
 return text.startsWith(base)&&/^(?:index\.html)?#pair=[A-Za-z0-9_-]{43}$/.test(text.slice(base.length))
}
async function displayQR(){
 if(!active)return
 const url=invite()
 if(!validLink(url))throw Error('This browser no longer has its setup link. Use another paired device.')
 sheet('<h2>Set up another device</h2><p>On the new device, scan this code with the camera, then enter your usual PIN.</p>'+
  '<div class="qrCard"><canvas hidden id="pairCode" role="img" aria-label="Private calendar setup QR code"></canvas><small id="drawing">Preparing your code…</small></div>'+
  '<small>Keep this code between the two of you. It can be reused.</small>'+
  '<div class="tools">'+(navigator.share?btn('sendLink','Share link'):'')+btn('copyLink','Copy link')+'</div>'+btn('close','Done','primary'))
 const canvas=$('#pairCode'),notice=$('#drawing')
 try{
  const {render}=await loadQR()
  if(!active||!modal.open||!canvas.isConnected)return
  render(canvas,url);canvas.hidden=false;notice.hidden=true
 }catch{notice.textContent='QR unavailable. Copy the private link instead.'}
}
let scanner=null
function stopCamera(){
 const task=scanner
 if(!task)return
 scanner=null
 clearTimeout(task.timer)
 task.stream?.getTracks().forEach(t=>t.stop())
 task.video.srcObject=null
}
function acceptLink(link){
 if(!validLink(link))throw Error('Use the QR code from The Boyz → Settings → Set up another device.')
 stopCamera()
 if(modal.open)modal.close()
 $('#pairing').value=link.trim()
 $('#setupOptions').hidden=true
 $('#readyPin').hidden=false
 $('#signin').hidden=false
 $('#warning').textContent=''
 $('#pin').focus()
}
function readFrame(decode,ctx,source,w,h,limit){
 if(!w||!h)return
 const scale=Math.min(1,limit/Math.max(w,h))
 const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
 if(ctx.canvas.width!==width||ctx.canvas.height!==height){
  ctx.canvas.width=width;ctx.canvas.height=height
 }
 ctx.drawImage(source,0,0,width,height)
 return decode(ctx.getImageData(0,0,width,height))
}
async function scanCamera(){
 if(active||!$('#setupOptions'))return
 stopCamera()
 sheet('<h2>Scan QR code</h2><p>Point your camera at the code on the other device.</p>'+
  '<video id="qrVideo" autoplay muted playsinline aria-label="Camera preview"></video>'+
  '<p id="camState" role="status">Waiting for the camera…</p>'+
  btn('readImage','Choose a QR image','secondary')+btn('close','Cancel','mini'))
 const video=$('#qrVideo'),status=$('#camState'),task={video}
 scanner=task
 const isCurrent=()=>scanner===task&&video.isConnected&&modal.open
 const fail=msg=>{if(isCurrent()){stopCamera();video.hidden=true;status.textContent=msg}}
 try{
  if(!navigator.mediaDevices?.getUserMedia)return fail('Use your phone’s Camera app or choose a saved QR image.')
  const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}})
  if(!isCurrent()){stream.getTracks().forEach(t=>t.stop());return}
  task.stream=stream
  video.muted=true;video.srcObject=stream
  const [{decode}]=await Promise.all([loadQR(),video.play()])
  if(!isCurrent())return
  status.textContent='Fit the whole code in the frame.'
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  function tick(){
   if(!isCurrent())return
   try{
    if(video.readyState>=2){
     const link=readFrame(decode,ctx,video,video.videoWidth,video.videoHeight,800)
     if(link&&validLink(link)){acceptLink(link);return}
     if(link)status.textContent='That’s a different QR code. Try the private one from The Boyz.'
    }
    task.timer=setTimeout(tick,200)
   }catch{fail('Couldn’t read the camera. Try a saved QR image.')}
  }
  tick()
 }catch(e){
  fail(e.name==='NotAllowedError'?'Camera access is off. Allow it in your browser or choose a QR image.':'Camera unavailable. Try your phone’s Camera app or a saved QR image.')
 }
}
async function readImage(input){
 const file=input.files[0]
 input.value=''
 if(!file)return
 const url=URL.createObjectURL(file)
 try{
  const image=new Image();image.src=url
  const [{decode}]=await Promise.all([loadQR(),image.decode()])
  if(!input.isConnected||active)return
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  const link=readFrame(decode,ctx,image,image.naturalWidth,image.naturalHeight,1600)
  if(!link||!validLink(link))throw Error()
  acceptLink(link)
 }catch{if(input.isConnected)$('#warning').textContent='Couldn’t find a matching setup code. Choose a clear image of the full QR code.'}
 finally{URL.revokeObjectURL(url)}
}
function login(){
 const needsLink=!hasLink()
 const pairing='<div id="setupOptions"><h2>Connect this device</h2>'+
  '<small>On a signed-in device, open <b>Settings → Set up another device</b>.</small>'+
  btn('scanCode',qrMark+' Scan QR code','primary')+btn('readImage','Choose a QR image','secondary')+
  '<details id="paste"><summary>Paste a private link</summary><label>Setup link<input id="pasteLink" type="password" autocomplete="off" placeholder="Paste link here"></label>'+btn('useLink','Continue','secondary')+'</details></div>'+
  '<input type="file" accept="image/*" hidden id="pairImage"><input type="hidden" id="pairing">'+
  '<div hidden id="readyPin"><small>Setup code received</small>'+btn('rescan','Use another code','mini')+'</div>'
 nav.hidden=true
 main.innerHTML='<section class="login'+(needsLink?' unpaired':'')+'">'+title('The Boyz')+scene('park')+
  '<p class="hand">Leo & Benny</p>'+(needsLink?pairing:'')+
  '<form id="signin" '+(needsLink?'hidden':'')+'><label>Enter your four-digit PIN<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="4" pattern="[0-9]{4}" required></label><button class="primary">Open calendar</button></form><p id="warning" role="alert"></p></section>'
 if(needsLink)$('#pairImage').onchange=e=>readImage(e.target)
 $('#signin').onsubmit=async e=>{
  e.preventDefault()
  const pin=$('#pin').value,link=$('#pairing')?.value
  const button=e.target.querySelector('button')
  button.disabled=true;button.textContent='Opening…';$('#warning').textContent=''
  if($('#readyPin button'))$('#readyPin button').disabled=true
  try{await api('login',{pin,link});await start()}
  catch(e){$('#warning').textContent=e.message;$('#pin').value='';await reset()}
  finally{button.disabled=false;button.textContent='Open calendar';if($('#readyPin button'))$('#readyPin button').disabled=false}
 }
}
let lockTime=Date.now()
async function act(action,el){
 const [a,v,w]=action.split(':')
 if(busy)return
 if(a!=='undo')$('#toast').classList.remove('up')
 if(a==='close'){stopCamera();modal.close();return}
 if(a==='page'||a==='filter'||a==='goto'){
  modal.close();page=a==='page'?v:a==='filter'?'memories':'calendar'
  if(a==='filter')filter=v
  if(a==='goto')shown=month(v)
  render();scrollTo(0,0);return
 }
 if(a==='prev'||a==='next'){shown=month(shown,a==='prev'?-1:1);render();return}
 if(a==='today'){if(shown===month(now))return dayEditor(now);shown=month(now);render();return}
 if(a==='jump')return sheet('<h2>Jump to month</h2><input id="jump" type="month" aria-label="Month" value="'+shown.slice(0,7)+'">'+btn('go','Show month','primary'))
 if(a==='go'){const k=$('#jump').value+'-01';if(valid(k)&&k>='2000-01-01'&&k<='2100-12-01')return act('goto:'+k);throw Error('Choose a month.')}
 if(a==='day')return dayEditor(v)
 if(a==='set'){
  const o=$('#own');o.dataset.val=v;o.dataset.changed=1;o.textContent=v==='base'?'Following schedule':'Manual choice'
  modal.querySelectorAll('.choice').forEach(b=>b.classList.toggle('selected',b===el));return
 }
 if(a==='note'){$('#notes').insertAdjacentHTML('beforeend',noteRow());[...modal.querySelectorAll('textarea')].at(-1).focus();return}
 if(a==='remove'){el.closest('.note').remove();return}
 if(a==='saveDay')return saveDay(v)
 if(a==='attach'){
  if([...modal.querySelectorAll('textarea')].some(t=>t.defaultValue!==t.value)||$('#own').dataset.changed||notes(v).length!==modal.querySelectorAll('textarea').length){
   $('#err').textContent='Save the night first to keep your edits. Then reopen it to add a photo.';return
  }
  return upload('',v)
 }
 if(a==='handoff')return handoff()
 if(a==='move'){
  const k=readDate('move'),prior=stay(s,add(v,-1)),following=stay(s,v)
  if(k===v||k<=prior.start||k>following.end)throw Error('Pick a different date within these two stays. For longer changes use Edit a range.')
  return proposal(k<v?change(s,k,add(v,-1),following.who):change(s,v,add(k,-1),prior.who),name(following.who)+' picks up '+fmt(k)+'. '+(num(k)-num(prior.start))+' nights with '+name(prior.who)+', then '+(num(following.end)-num(k)+1)+' with '+name(following.who)+'.','handoff')
 }
 if(a==='what'||a==='range')return range(v||(period!=='life'&&period>now.slice(0,4)?period+'-01-01':now))
 if(a==='adjustSchedule'){
  const {from,choice,kind}=rangeDraft
  return kind==='fixed'?range(from,choice,true):restart(from,choice)
 }
 if(a==='reviewRestart')return reviewSchedule(readDate('restart'),$('#parent').value,'rotate')
 if(a==='saveSchedule'){
  if(rangeDraft.from<today())throw Error('The day has changed. Please adjust the start date.')
  return commit(pending,'Schedule saved')
 }
 if(a==='preview'){
  const x=readDate('start'),p=$('#assign').value
  if($('#noEnd').checked)return reviewSchedule(x,p,'fixed')
  const y=readDate('end')
  if(y<x||num(y)-num(x)>365)throw Error('Pick a range of 1–366 nights in order.')
  return proposal(change(s,x,y,p),fmt(x)+' – '+fmt(y)+' · '+(p==='base'?'Follow schedule':name(p)),'range:'+x)
 }
 if(a==='plan')return setup()
 if(a==='planSave'){
  const plan={anchor:readDate('anchor'),from:readDate('from'),owner:$('#parent').value}
  pending={plan}
  return sheet('<h2>Confirm rotation</h2><p>'+name(plan.owner)+' starts '+fmt(plan.anchor,{dateStyle:'long'})+'. Alternate every 14 nights, counting from '+fmt(plan.from,{dateStyle:'long'})+'.</p>'+diff(s,{...s,plan},plan.anchor.slice(0,4))+btn('apply','Use this rotation','primary')+btn('plan','Back','secondary'))
 }
 if(a==='apply')return commit(pending)
 if(a==='undo'&&undo)return commit(undo,'Change undone',false)
 if(a==='life'||a==='year'){period=a==='life'?'life':v==='0'?(period==='life'?now.slice(0,4):period):String(Math.max(2000,Math.min(2100,+(period==='life'?now.slice(0,4):period)+Number(v))));render();return}
 if(a==='gaps'){
  let k=v;while(k<=w&&owner(s,k))k=add(k,1)
  return range(k)
 }
 if(a==='art')return art()
 if(a==='artset'){localStorage.setItem('boyz-art-'+who,v);hero++;modal.close();page='calendar';render();return}
 if(a==='newPhoto')return upload('')
 if(a==='adjust')return upload(v)
 if(a==='storePhoto')return storePhoto(v)
 if(a==='photo')return photo(v)
 if(a==='favorite'){await commit({['f-'+who+'-'+v]:!s['f-'+who+'-'+v]},'Favorites updated',false);if(!modal.open)photo(v);return}
 if(a==='photoNext'||a==='photoPrev'){const list=filtered(),i=list.findIndex(p=>p.id===v);if(list.length)photo(list[(i+(a==='photoNext'?1:-1)+list.length)%list.length].id);return}
 if(a==='deletePic'){pending={[v]:null};return sheet('<h2>Remove this photo?</h2><p>The night and notes will stay.</p>'+btn('apply','Remove photo','danger')+btn('photo:'+v,'Cancel','secondary'))}
 if(a==='settings')return settings()
 if(a==='invite')return displayQR()
 if(a==='scanCode')return scanCamera()
 if(a==='readImage'){
  stopCamera()
  if(modal.open)modal.close()
  $('#warning').textContent=''
  $('#pairImage').click()
  return
 }
 if(a==='useLink'){
  try{acceptLink($('#pasteLink').value)}catch(e){$('#warning').textContent=e.message}
  return
 }
 if(a==='rescan')return login()
 if(a==='sendLink'||a==='copyLink'){
  const url=invite()
  if(a==='sendLink'&&navigator.share)await navigator.share({title:'The Boyz',url})
  else{await navigator.clipboard.writeText(url);modal.close();toast('Private link copied')}
  return
 }
 if(a==='forgetPrompt')return sheet('<h2>Forget this device?</h2><p>You’ll need the setup QR code or private link to connect this browser again. Shared records stay in place.</p>'+btn('forget','Forget and lock','danger')+btn('close','Cancel'))
 if(a==='forget'){forget();return act('lock')}
 if(a==='lock'){
  modal.close();modal.innerHTML='';active=false;undo=null;pending=null;rangeDraft=null;query='';filter='all';page='calendar';shown=month(now);nav.hidden=true
  if(preview){main.innerHTML='<div class="login">'+title('The Boyz')+scene('park')+'<p>Private tryout · Sample nights</p>'+btn('resume','Reopen preview','primary')+'</div>';return}
  await reset();login();return
 }
 if(a==='resume'&&preview)return start()
 if(a==='journal')return journal()
 if(a==='report')return report()
 if(a==='print')return window.print()
 if(a==='monthCsv')return download('The-Boyz-'+shown.slice(0,7)+'.csv','Night,Home,Status,Notes,Photos\r\n'+reportRows().map(r=>r.map(csvCell).join(',')).join('\r\n'))
 if(a==='csv'){
  const y=period==='life'?now.slice(0,4):period
  return download('The-Boyz-'+y+'.csv','Month,Dad,Mom,Open\r\n'+Array.from({length:12},(_,i)=>{const k=month(y+'-01-01',i),t=count(s,k,add(month(k,1),-1));return [k.slice(0,7),t.rp,t.vr,t.gaps].join(',')}).join('\r\n'))
 }
 if(a==='share')return share()
 if(a==='send'){
  const text=$('#msg').value
  if(navigator.share)await navigator.share({text})
  else{await navigator.clipboard.writeText(text);modal.close();toast('Copied')}
  return
 }
 if(a==='backup')return download('Boyz-'+now+'.json',JSON.stringify({version:3,preview,data:s}),'application/json')
 if(a==='restore')return sheet('<h2>Restore a backup</h2><label>Choose a Boyz JSON file<input id="restore" type="file" accept=".json"></label>'+btn('readBackup','Review','primary'))
 if(a==='readBackup'){
  const f=$('#restore').files[0];if(!f)throw Error('Choose a file.')
  const x=JSON.parse(await f.text())
  if(x.preview&&!preview)throw Error('Sample backups belong in the private tryout.')
  if(x.version===3)return importData(x.data,true)
  if(x.selected)return importData(fromLegacy(x))
  throw Error('Choose a Boyz backup or the original calendar JSON.')
 }
 
 if(a==='legacy'&&!preview){
  const sheetId=modal.firstElementChild
  if(el)el.disabled=true
  let x
  try{x=await api('legacy')}finally{if(el)el.disabled=false}
  if(!active||!modal.open||sheetId!==modal.firstElementChild)return
  if(!x.selected)throw Error('No legacy calendar here. The cloud version can read the original Firestore calendar. You can also import a JSON backup.')
  return importData(fromLegacy(x))
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 lockTime=Date.now()
 act(b.dataset.act,b).catch(err=>{if(err.name!=='AbortError')error(err)})
})
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
modal.addEventListener('close',()=>{if(modal.open)return;stopCamera();modal.innerHTML='';if(active&&!busy)poll()})
let pointer
main.addEventListener('touchstart',e=>{pointer=e.target.closest('#month')?e.touches[0]:null},{passive:true})
main.addEventListener('touchend',e=>{
 if(!pointer)return
 const x=e.changedTouches[0],dx=x.clientX-pointer.clientX,dy=x.clientY-pointer.clientY
 if(Math.abs(dx)>65&&Math.abs(dy)<40){if(e.cancelable)e.preventDefault();act(dx>0?'prev':'next')}
 pointer=null
},{passive:false})
let polling=false
async function poll(){
 if(!active||busy||document.hidden)return
 if(Date.now()-lockTime>15*60*1000)return act('lock').catch(error)
 if(modal.open||polling)return
 polling=true
 try{
  const d=today(),changed=await refresh(()=>!busy&&!modal.open&&active)
  connected=true
  if(changed){undo=null;$('#toast').classList.remove('up')}
  if(now!==d||changed){if(now!==d&&shown===month(now))shown=month(d);now=d;render()}
 }catch(e){connected=false;if(e.status===401)error(e)}
 finally{polling=false;status()}
}
async function start(){
 await refresh();connected=true;active=true;lockTime=Date.now();now=today()
 const last=Number(localStorage.getItem('boyz-visit')||0);hero=last;localStorage.setItem('boyz-visit',String(last+1));render()
 if(!Object.keys(s).length){
  sheet('<h2>Welcome back</h2><p>Bring your nights, notes and photos into the new calendar. You can review them before saving. The old records will stay in place.</p>'+btn('legacy','Review old calendar','primary')+btn('close','Later','secondary'))
 }
}
onChange(poll)
function hideSetup(){
 if(scanner||$('#qrVideo')||$('#pairCode')){stopCamera();modal.close();modal.innerHTML=''}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideSetup();else poll()})
setInterval(poll,preview?30000:15000)
document.addEventListener('input',()=>{lockTime=Date.now()})
window.addEventListener('pagehide',()=>{hideSetup();if(active&&!busy)act('lock')})
login()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
