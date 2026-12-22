import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import './index.css'
import Scene from './Scene'
import {listen} from './sensors'
import {addStep,guide,origin,type Trip,type Kind} from './engine'
import {save,all,remove} from './db'
import {addFix,smoother} from './gps'

const btn='min-h-11 rounded-md border border-slate-600 px-3 disabled:opacity-40',main='min-h-12 rounded-md bg-blue-600 px-3 font-semibold',field='min-h-11 rounded-md border border-slate-600 bg-slate-900 px-2'
function App(){
  const [trip,setTrip]=useState<Trip>(),[list,setList]=useState<Trip[]>([])
  const [tab,setTab]=useState(''),[back,setBack]=useState(false),[sensing,setSensing]=useState(false),[fit,setFit]=useState(0)
  const [msg,setMsg]=useState(''),[online,setOnline]=useState(navigator.onLine),[sure,setSure]=useState('')
  const [kind,setKind]=useState<Kind>('flat'),[stride,setStride]=useState(()=>Number(localStorage.getItem('stride'))||.7)
  const [known,setKnown]=useState(20)
  const [type,setType]=useState('landmark'),[name,setName]=useState('')
  const ref=useRef(trip),opts=useRef({kind,stride});opts.current={kind,stride}
  const stop=useRef<()=>void>(undefined),facing=useRef(0),compass=useRef<number>(undefined),watch=useRef<number>(undefined),lock=useRef<any>(undefined)
  const [gps,setGps]=useState(false)
  const reload=()=>all().then(l=>setList(l.sort((a,b)=>b.updated-a.updated))).catch(()=>setMsg('Storage is unavailable, so maps will not be kept.'))
  const commit=(t:Trip)=>{const next={...t,updated:Date.now()};ref.current=next;setTrip(next);save(next).catch(()=>setMsg('Save failed. Check free storage.'))}
  const halt=()=>{
    stop.current?.();stop.current=undefined;setSensing(false)
    if(watch.current!==undefined)navigator.geolocation.clearWatch(watch.current);watch.current=undefined;setGps(false)
    lock.current?.release();lock.current=undefined
  }
  const awake=()=>(navigator as any).wakeLock?.request('screen').then((l:any)=>lock.current=l).catch(()=>{})
  const startGps=()=>{
    if(gps){halt();setMsg('GPS paused.');return}
    halt()
    if(!navigator.geolocation){setMsg('This browser has no location access.');return}
    let resumed=true
    const filter=smoother()
    setGps(true);awake();setMsg('Waiting for a GPS fix. Stay outdoors with a clear sky.')
    watch.current=navigator.geolocation.watchPosition(({coords,timestamp})=>{
      const clean=filter(coords,timestamp),next=clean&&addFix(ref.current!,clean,resumed)
      if(coords.accuracy>25){setMsg(`GPS too weak (±${coords.accuracy.toFixed(0)} m). Indoors, use Walk with sensors.`);return}
      if(clean)resumed=false;setMsg(`GPS tracking, ±${coords.accuracy.toFixed(0)} m. Keep the screen on.`)
      if(next){facing.current=next.points.at(-1)!.h;commit(next)}
    },e=>{if(e.code===1){halt();setMsg('Location permission was denied. Allow it in your browser settings.')}else setMsg('No GPS signal. Indoors, use Walk with sensors.')},{enableHighAccuracy:true,maximumAge:0})
  }
  useEffect(()=>{
    reload()
    const net=()=>setOnline(navigator.onLine),hide=()=>{if(document.hidden&&(stop.current||watch.current!==undefined)){halt();setMsg('Tracking paused in the background. Position may be wrong: fix it at a marker.')}}
    addEventListener('online',net);addEventListener('offline',net);document.addEventListener('visibilitychange',hide)
  },[])
  const open=(t:Trip)=>{ref.current=t;setTrip(t);facing.current=t.points.at(-1)!.h;setBack(false);setTab('');setMsg('');setFit(f=>f+1)}
  const step=(src:'sensor'|'manual')=>{const t=ref.current!;commit({...t,points:[...t.points,addStep(t.points.at(-1)!,facing.current,opts.current.stride,opts.current.kind,src)]})}
  const toggle=async()=>{
    if(sensing){halt();setMsg('Paused.');return}
    halt();compass.current=undefined
    let motion=false
    try{
      stop.current=await listen(()=>{if(compass.current===undefined){setMsg('No compass reading, so the step was not placed.');return}facing.current=compass.current-90;step('sensor')},
        h=>{compass.current=h},()=>{motion=true})
      setSensing(true);awake();setMsg('Hold the phone flat, pointing where you walk.')
      setTimeout(()=>{if(!motion&&stop.current){halt();setMsg('No motion readings. Use the manual buttons on this device.')}},3000)
    }catch(e){setMsg((e as Error).message)}
  }
  const last=trip?.points.at(-1)
  const climbed=trip?.points.map(p=>p.z)??[],lo=Math.min(0,...climbed),hi=Math.max(1,...climbed)
  return <main className="mx-auto flex h-dvh max-w-3xl flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
    <header className="flex items-center justify-between px-3">
      <button className="min-h-12 font-semibold" onClick={()=>{halt();setTrip(undefined);setMsg('');reload()}}>{trip?'‹ My maps':'Pathfinder'}</button>
      <span className="text-sm text-slate-400">{online?'Online':'Offline'}</span>
    </header>
    {!trip&&<section className="flex-1 overflow-auto p-4">
      <h1 className="text-3xl font-semibold">Your map starts blank.</h1>
      <p className="my-3 text-slate-300">It draws only where you go.</p>
      <button className={main+' w-full'} onClick={()=>{const t={id:crypto.randomUUID(),name:`Map ${new Date().toLocaleString()}`,updated:Date.now(),points:[origin],markers:[]};open(t);commit(t)}}>Start a new map</button>
      <label className="mt-3 block text-sm text-slate-300">Import a map file <input type="file" accept=".json" onChange={async e=>{try{const t=JSON.parse(await e.target.files![0].text()) as Trip
        if(!t.points?.length||!t.points.every(p=>Number.isFinite(p.x+p.y+p.z))||!Array.isArray(t.markers))throw 0
        await save({...t,id:crypto.randomUUID(),updated:Date.now()});reload()}catch{setMsg('That file is not a Pathfinder map.')}}}/></label>
      {list.map(t=><div key={t.id} className="flex gap-2 border-b border-slate-700 py-3">
        <button className="min-h-11 flex-1 text-left" onClick={()=>open(t)}>{t.name}<span className="block text-sm text-slate-400">{t.points.at(-1)!.d.toFixed(0)} m, {t.markers.length} markers</span></button>
        <button className="px-2 text-red-400" onClick={()=>sure===t.id?remove(t.id).then(reload):setSure(t.id)}>{sure===t.id?'Confirm delete':'Delete'}</button>
      </div>)}
      <p role="status" className="mt-3 text-orange-300">{msg}</p>
    </section>}
    {trip&&last&&<>
      <Scene points={trip.points} markers={trip.markers} back={back} fit={fit}/>
      <div className="max-h-[55%] space-y-2 overflow-auto border-t border-slate-700 p-2 text-sm">
        <p>Facing {['E','SE','S','SW','W','NW','N','NE'][((Math.round(last.h/45)%8)+8)%8]}. {last.d.toFixed(1)} m walked, height {last.z.toFixed(1)} m, uncertainty about ±{last.u.toFixed(1)} m. Blank space is unmapped.</p>
        {back&&<p role="status" className="text-base text-orange-300">{guide(trip.points,facing.current)} This retraces your own path. It is not a verified safe route or exit.</p>}
        <p role="status" className="text-orange-300">{msg}</p>
        <button className={main+' w-full'} onClick={startGps}>{gps?'Pause GPS':'Map with GPS (outdoors)'}</button>
        <div className="grid grid-cols-3 gap-2">
          <button className={btn} onClick={()=>{facing.current-=90;setMsg('Turned left.')}} disabled={sensing||gps}>Turn left</button>
          <button className={main} onClick={()=>step('manual')} disabled={sensing||gps}>Step</button>
          <button className={btn} onClick={()=>{facing.current+=90;setMsg('Turned right.')}} disabled={sensing||gps}>Turn right</button>
          <button className={main+' col-span-2'} onClick={toggle}>{sensing?'Pause sensors':'Walk with sensors'}</button>
          <select aria-label="Ground" className={field} value={kind} onChange={e=>setKind(e.target.value as Kind)}>{['flat','stairs up','stairs down','slope up','slope down'].map(k=><option key={k}>{k}</option>)}</select>
          <button className={btn} aria-pressed={back} onClick={()=>setBack(!back)}>{back?'Stop return':'Return to start'}</button>
          <button className={btn} onClick={()=>setFit(f=>f+1)}>Fit view</button>
          <button className={btn} onClick={()=>setTab(tab?'':'more')}>{tab?'Close':'Markers and more'}</button>
        </div>
        {tab&&<>
          <div className="flex gap-2">
            <select aria-label="Marker type" className={field} value={type} onChange={e=>setType(e.target.value)}>{['landmark','junction','room','stairs','personal','possible exit'].map(k=><option key={k}>{k}</option>)}</select>
            <input aria-label="Marker name" placeholder="Marker name" className={field+' min-w-0 flex-1'} value={name} onChange={e=>setName(e.target.value)}/>
            <button className={btn} onClick={()=>{commit({...trip,markers:[...trip.markers,{id:crypto.randomUUID(),type,name:name||type,x:last.x,y:last.y,z:last.z}]});setName('')}}>Add</button>
          </div>
          {trip.markers.map(m=><div key={m.id} className="flex items-center gap-2">
            <input aria-label={`Rename ${m.name}`} className={field+' min-w-0 flex-1'} defaultValue={m.name} onBlur={e=>commit({...ref.current!,markers:ref.current!.markers.map(x=>x.id===m.id?{...x,name:e.target.value}:x)})}/>
            <button className={btn} onClick={()=>{halt();commit({...trip,points:[...trip.points,{...last,x:m.x,y:m.y,z:m.z,u:.5,src:'fix',gap:true}]});setMsg(`Position fixed at ${m.name}.`)}}>I’m here</button>
            <button className="text-red-400" onClick={()=>commit({...trip,markers:trip.markers.filter(x=>x.id!==m.id)})}>Delete</button>
          </div>)}
          <p>Height against distance (from your ground setting, not measured)</p>
          <svg viewBox="0 0 300 60" className="w-full" role="img" aria-label="Elevation profile"><polyline fill="none" stroke="#2f7bff" strokeWidth="2" points={trip.points.map(p=>`${p.d/(last.d||1)*300},${55-(p.z-lo)/(hi-lo)*50}`).join(' ')}/></svg>
          <p>Lowest {Math.min(...climbed).toFixed(1)} m, highest {Math.max(...climbed).toFixed(1)} m</p>
          <label className="block">Step length (m) <input type="number" step=".05" min=".3" max="1.2" className={field+' w-24'} value={stride} onChange={e=>{setStride(+e.target.value);localStorage.setItem('stride',e.target.value)}}/></label>
          <div className="flex flex-wrap items-center gap-2">
            <span>I just walked</span><input aria-label="Distance walked in metres" type="number" min="5" className={field+' w-20'} value={known} onChange={e=>setKnown(+e.target.value)}/><span>m</span>
            <button className={btn} onClick={()=>{
              const n=trip.points.length-1-trip.points.map(p=>p.src!=='sensor').lastIndexOf(true),len=known/n
              if(n<8||len<.3||len>1.2){setMsg(`Cannot calibrate from ${n} steps over ${known} m. Walk a measured 20 m with sensors first.`);return}
              setStride(+len.toFixed(2));localStorage.setItem('stride',len.toFixed(2));setMsg(`Step length set to ${len.toFixed(2)} m from ${n} steps.`)
            }}>Set step length</button>
          </div>
          <label className="block">Map name <input className={field} value={trip.name} onChange={e=>commit({...trip,name:e.target.value})}/></label>
          <div className="flex gap-2">
            <button className={btn} disabled={trip.points.length<2} onClick={()=>{halt();commit({...trip,points:trip.points.slice(0,-1)});facing.current=trip.points.at(-2)!.h}}>Undo step</button>
            <a className={btn+' flex items-center'} download="pathfinder-map.json" href={`data:application/json,${encodeURIComponent(JSON.stringify(trip))}`}>Export map</a>
          </div>
        </>}
      </div>
    </>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
if('serviceWorker' in navigator&&import.meta.env.PROD)navigator.serviceWorker.register('./sw.js')
