import type {Trip} from './engine'
function run<T>(mode:IDBTransactionMode,fn:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
  return new Promise((res,rej)=>{
    const o=indexedDB.open('pathfinder-maps',1)
    o.onupgradeneeded=()=>o.result.createObjectStore('trips',{keyPath:'id'})
    o.onerror=()=>rej(o.error)
    o.onsuccess=()=>{const tx=o.result.transaction('trips',mode),r=fn(tx.objectStore('trips'))
      tx.oncomplete=()=>{o.result.close();res(r.result)};tx.onabort=()=>{o.result.close();rej(tx.error)}}
  })
}
export const save=(t:Trip)=>run('readwrite',s=>s.put(t))
export const all=()=>run<Trip[]>('readonly',s=>s.getAll())
export const remove=(id:string)=>run('readwrite',s=>s.delete(id))
