import {initializeApp,initializeAuth,browserLocalPersistence,signInAnonymously,getFirestore,doc,getDoc,runTransaction,Bytes} from './firebase.js'
import {open,seal,pack,unpack,unlock} from './vault.js'
import {config,access} from './settings.js'
const app=initializeApp(config)
const auth=initializeAuth(app,{persistence:browserLocalPersistence})
const db=getFirestore(app)
const storage='the-boyz-pair-v1'
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('boyz-sync'):null
let token=location.hash.match(/^#pair=([A-Za-z0-9_-]{43})$/)?.[1]
if(location.hash)history.replaceState(null,'',location.pathname)
let session,rev=-1
export let who='rp',state={}
const originals=new Map()
export const original=file=>originals.get(file)||''
export function hasLink(){return !!(token||localStorage.getItem(storage))}
export function invite(){
 if(!session)throw Error('Unlock the calendar first.')
 return new URL('./',location.href).href+'#pair='+localStorage.getItem(storage)
}
export function onChange(cb){if(channel)channel.onmessage=cb}
const photo=id=>id.startsWith('p-')
const bookRef=s=>doc(db,'boyzStory',s.book)
const imageRef=(s,id)=>doc(bookRef(s),'pictures',id)
const conflict=()=>Object.assign(Error('The calendar changed. Reopen to review.'),{status:409})
const authError=()=>Object.assign(Error('Enter your PIN.'),{status:401})
function clear(){
 session=null;rev=-1;state={}
 for(const url of originals.values())URL.revokeObjectURL(url)
 originals.clear()
}
async function loadOriginals(s){
 const response=await fetch('./album.bin')
 if(!response.ok)throw Error('Could not load Leo and Benny’s photos. Please reopen.')
 const archive=await open(s.key,'originals',new Uint8Array(await response.arrayBuffer()))
 const offset=new DataView(archive.buffer).getUint32(0)
 const entries=unpack(archive.slice(4,offset))
 let cursor=offset
 for(const [name,size] of entries){
  const data=archive.slice(cursor,cursor+size);cursor+=size
  originals.set(name,URL.createObjectURL(new Blob([data],{type:name==='boyz-deck'?'image/png':'image/webp'})))
 }
}
async function login({pin,link}){
 const secret=link?.trim().match(/(?:^|#pair=)([A-Za-z0-9_-]{43})$/)?.[1]||(!link&&(token||localStorage.getItem(storage)))
 if(!secret)throw Error('Open or paste the private setup link for this device.')
 const s=await unlock(secret,pin,access)
 await auth.authStateReady()
 if(!auth.currentUser)await signInAnonymously(auth)
 clear()
 localStorage.setItem(storage,secret);token=undefined
 await loadOriginals(s)
 session=s;who=s.who
}
async function read(s,current){
 const snap=await getDoc(bookRef(s))
 if(session!==s||!current())return false
 const version=snap.exists()?snap.data().rev:0
 if(version<=rev)return false
 const next=snap.exists()?unpack(await open(s.key,'book:'+version,snap.data().box.toUint8Array())):{}
 const queue=Object.entries(next).filter(([id])=>photo(id))
 async function load(){
  while(queue.length&&session===s&&current()){
   const [id,v]=queue.pop(),prev=state[id]
   if(prev?.src&&prev.imageVersion===v.imageVersion){v.src=prev.src;continue}
   const pic=await getDoc(imageRef(s,id))
   if(pic.data()?.rev!==v.imageVersion)throw conflict()
   v.src=unpack(await open(s.key,id+':'+v.imageVersion,pic.data().box.toUint8Array()))
  }
 }
 await Promise.all([load(),load(),load()])
 if(session!==s||!current()||version<=rev)return false
 state=next;rev=version;return true
}
export async function refresh(current=()=>true){
 if(!session)throw authError()
 return read(session,current)
}
export async function api(action,payload={}){
 try{
  if(action==='login')return await login(payload)
  if(!session)throw authError()
  if(action==='legacy')return (await getDoc(doc(db,'shared','calendar'))).data()||{}
  throw Error('Unknown action.')
 }catch(e){
  if(e.code==='permission-denied')throw Error('Calendar access denied. Check the deployment and setup link.')
  if(e.code?.startsWith?.('auth/'))throw Error('Firebase sign-in failed. Check your connection and try again.')
  throw e
 }
}
export async function save(patch){
 const s=session,base=rev,version=base+1
 if(!s||base<0)throw authError()
 const next={...state},writes=[],metadata={}
 let size=0
 for(const [id,v] of Object.entries(patch)){
  if(v==null){
   if(photo(id)&&next[id])writes.push([imageRef(s,id),null])
   delete next[id];continue
  }
  if(!photo(id)){next[id]=v;continue}
  if(!/^p-[a-z0-9-]{1,80}$/.test(id)||!/^data:image\/(jpeg|webp|png);base64,[a-zA-Z0-9+/=]+$/.test(v.src))throw Error('Unsupported photo. Use a JPEG, WebP or PNG.')
  const old=state[id]
  if(old?.src===v.src){next[id]={...v,imageVersion:old.imageVersion};continue}
  const box=await seal(s.key,id+':'+version,pack(v.src))
  if(box.length>1000000)throw Error('One photo is too large. No changes saved.')
  size+=box.length
  writes.push([imageRef(s,id),{rev:version,box:Bytes.fromUint8Array(box)}])
  next[id]={...v,imageVersion:version}
 }
 for(const [id,v] of Object.entries(next)){
  if(!photo(id)){metadata[id]=v;continue}
  const {src,...meta}=v;metadata[id]=meta
 }
 const cipher=await seal(s.key,'book:'+version,pack(metadata))
 if(cipher.length>1000000||size+cipher.length>7200000||writes.length>450)throw Error('Too much data for one save. No changes saved. Keep your backup and try a smaller import.')
 const book=bookRef(s)
 await runTransaction(db,async t=>{
  const latest=await t.get(book)
  if(session!==s||(latest.data()?.rev??0)!==base)throw conflict()
  for(const [ref,data] of writes)if(data)t.set(ref,data);else t.delete(ref)
  t.set(book,{rev:version,box:Bytes.fromUint8Array(cipher)})
 })
 if(session===s){rev=version;state=next;channel?.postMessage('update')}
}
export async function reset(){clear()}
export function forget(){localStorage.removeItem(storage);token=undefined}
