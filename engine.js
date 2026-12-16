// Civil dates in the family's time zone. Arithmetic uses UTC midnights, never local elapsed hours.
const DAY=86400000, pad=n=>String(n).padStart(2,'0')
export const dateKey=(y,m,d)=>y+'-'+pad(m)+'-'+pad(d)
export const date=n=>new Date(n*DAY).toISOString().slice(0,10)
export const num=k=>Date.parse(k+'T00:00:00Z')/DAY
export const valid=k=>/^\d{4}-\d\d-\d\d$/.test(k)&&Number.isFinite(num(k))&&date(num(k))===k
export const add=(k,n)=>date(num(k)+n)
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date())
export const fmt=(k,options={month:'short',day:'numeric'})=>new Date(num(k)*DAY).toLocaleDateString('en-US',{timeZone:'UTC',...options})
export const other=p=>p==='rp'?'vr':'rp'
export const name=p=>p==='rp'?'Dad':p==='vr'?'Mom':'Unassigned'
export const month=(k,delta=0)=>new Date(Date.UTC(+k.slice(0,4),+k.slice(5,7)-1+delta,1)).toISOString().slice(0,10)
export const dow=k=>new Date(num(k)*DAY).getUTCDay()
export const birthday=k=>k.slice(5)==='09-03'&&k>='2018-09-03'?'Leo':k.slice(5)==='10-06'&&k>='2020-10-06'?'Benny':''
// Dated changes override the original plan only from their first night forward.
// A fixed period with owner '' is explicitly open. Manual nights take priority.
export function periodAt(s,k){
 const periods=s.schedule||[]
 for(let i=periods.length-1;i>=0;i--)if(periods[i].from<=k)return periods[i]
 return null
}
export function validSchedule(list){
 return Array.isArray(list)&&list.every((p,i)=>p&&valid(p.from)&&p.from>='2000-01-01'&&p.from<='2100-12-31'&&
  (!i||list[i-1].from<p.from)&&
  ((p.kind==='fixed'&&['rp','vr',''].includes(p.owner))||(p.kind==='rotate'&&['rp','vr'].includes(p.owner))))
}
export function changeFrom(s,from,choice,kind='fixed'){
 const schedule=[...(s.schedule||[]).filter(p=>p.from<from),{from,owner:choice,kind}]
 if(!validSchedule(schedule))throw Error('Choose a valid start date and home.')
 const patch={schedule}
 // Replace date-specific assignments only when explicitly setting all nights.
 // A restart of the rotation honors any exceptions added during the pause.
 if(kind==='fixed')for(const k of keys(s)){
  if(k<from||s[k]?.owner==null)continue
  const {owner,...rest}=s[k]
  patch[k]=Object.keys(rest).length?rest:null
 }
 return patch
}
export function rotation(s,k){
 const a=periodAt(s,k)||s.plan
 if(!a||k<a.from)return ''
 if(a.kind==='fixed')return a.owner
 return Math.floor((num(k)-num(a.anchor||a.from))/14)%2===0?a.owner:other(a.owner)
}
export function owner(s,k){return s[k]?.owner??rotation(s,k)}
export function stay(s,k){
 const who=owner(s,k)
 let start=k,end=k
 if(who){
  while(owner(s,add(start,-1))===who)start=add(start,-1)
  // Jump across a constant interval. Never search night by night for an
  // end that may not exist, even when approaching it from an earlier stay.
  while(true){
   const p=periodAt(s,end)
   if(p?.kind==='fixed'&&p.owner===who){
    const boundary=s.schedule.find(r=>r.from>end)?.from
    const exception=keys(s).find(d=>d>end&&(!boundary||d<boundary)&&s[d]?.owner!=null&&s[d].owner!==who)
    const stop=exception||boundary
    if(!stop){end=null;break}
    end=add(stop,-1)
   }
   const next=add(end,1)
   if(owner(s,next)!==who)break
   end=next
  }
 }
 return {who,start,end,index:num(k)-num(start)+1,length:end?num(end)-num(start)+1:null,next:end?owner(s,add(end,1)):''}
}
export const keys=s=>Object.keys(s).filter(valid).sort()
export function first(s){return [s.plan?.from,s.schedule?.[0]?.from,...keys(s).filter(k=>s[k]?.owner!=null)].filter(Boolean).sort()[0]}
export function count(s,from,to){
 const a={rp:0,vr:0,gaps:0}
 for(let i=num(from),last=num(to);i<=last;i++)a[owner(s,date(i))||'gaps']++
 return a
}
export function stats(s,now,year){
 const y=year||now.slice(0,4), begin=first(s)||now, start=year?y+'-01-01':begin
 const end=y+'-12-31',last=add(now,-1)
 const done=count(s,start,last<end?last:end), all=count(s,start,end)
 return {done,all,start,end}
}
export function artFor(s,k){
 const md=k.slice(5), dog=birthday(k)
 if(dog)return dog.toLowerCase()+'-birthday'
 const o=owner(s,k),prev=owner(s,add(k,-1))
 if(o&&prev&&o!==prev)return o==='rp'?'to-dad':'to-mom'
 if(md==='12-25'||md==='12-24')return 'christmas'
 if(md==='10-31')return 'halloween'
 if(md>='11-22'&&md<='11-28'&&dow(k)===4)return 'thanksgiving'
 if(md==='06-21'||md==='07-04')return 'summer'
 return ''
}
export function change(s,start,end,choice){
 const patch={}
 for(let i=num(start);i<=num(end);i++){
  const k=date(i),x={...s[k]}
  if(choice==='base')delete x.owner
  else x.owner=choice
  patch[k]=x
 }
 return patch
}
export function fromLegacy(doc){
 const s={}
 for(const [key,x] of Object.entries(doc?.selected||{})){
  if(!valid(key)||!x)continue
  const photos=[...new Set([...(x.photos||[]),x.photo].filter(Boolean))]
  const notes=(x.entries?.length?x.entries:x.note?[x.note]:[]).map(text=>({text,by:''}))
  s[key]={owner:x.owner,notes}
  photos.forEach((src,j)=>s['p-old-'+key+'-'+j]={src,day:key,tag:'both',caption:'',by:''})
 }
 return s
}
