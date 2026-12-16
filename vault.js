// Pairing information stays in the fragment, then on the device. Only the PIN-unwrapped key lives in memory.
const enc=new TextEncoder(), dec=new TextDecoder()
export const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export async function keyOf(raw){
 return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
}
export async function derive(secret,pin,salt){
 const input=await crypto.subtle.importKey('raw',enc.encode(secret+':'+pin),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},input,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function seal(key,label,data){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(label)},key,data)
 const output=new Uint8Array(cipher.byteLength+12)
 output.set(iv);output.set(new Uint8Array(cipher),12)
 return output
}
export async function open(key,label,data){
 const iv=data.slice(0,12)
 return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(label)},key,data.slice(12)))
}
export const pack=data=>enc.encode(JSON.stringify(data))
export const unpack=data=>JSON.parse(dec.decode(data))
export async function unlock(secret,pin,config){
 const key=await derive(secret,pin,bytes(config.salt))
 for(const entry of config.slots){
  try{
   const session=unpack(await open(key,'boyz-access-v1',bytes(entry)))
   return {...session,key:await keyOf(bytes(session.key))}
  }catch{}
 }
 throw Error('Check your four-digit PIN and private setup link.')
}
