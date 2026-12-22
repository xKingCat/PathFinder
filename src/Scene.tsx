import {useEffect,useRef} from 'react'
import * as THREE from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import type {Point,Marker} from './engine'
export default function Scene({points,markers,back,fit}:{points:Point[];markers:Marker[];back:boolean;fit:number}){
  const host=useRef<HTMLDivElement>(null)
  const api=useRef<{set(p:Point[],m:Marker[],b:boolean):void;fit(p:Point[]):void}>(undefined)
  useEffect(()=>{
    const el=host.current!
    let r:THREE.WebGLRenderer
    try{r=new THREE.WebGLRenderer({antialias:true})}catch{el.textContent='3D graphics (WebGL) could not start in this browser.';return}
    r.setPixelRatio(Math.min(devicePixelRatio,2));el.appendChild(r.domElement)
    const scene=new THREE.Scene();scene.background=new THREE.Color('#0a1326')
    const grid=new THREE.Group(),line=new THREE.MeshBasicMaterial({color:'#1d3358'})
    const across=new THREE.BoxGeometry(200,.07,.01),along=new THREE.BoxGeometry(.07,200,.01)
    for(let i=-100;i<=100;i+=4){const a=new THREE.Mesh(across,line),b=new THREE.Mesh(along,line);a.position.y=b.position.x=i;grid.add(a,b)}
    grid.position.z=-.2
    const data=new THREE.Group();scene.add(grid,data)
    const cam=new THREE.PerspectiveCamera(45,1,.1,2000);cam.up.set(0,0,1)
    const ctl=new OrbitControls(cam,r.domElement),draw=()=>r.render(scene,cam)
    ctl.addEventListener('change',draw)
    const ro=new ResizeObserver(()=>{r.setSize(el.clientWidth,el.clientHeight);cam.aspect=el.clientWidth/el.clientHeight||1;cam.updateProjectionMatrix();draw()});ro.observe(el)
    const clear=()=>{data.children.forEach(c=>{const m=c as THREE.Mesh;m.geometry.dispose();(m.material as THREE.Material).dispose()});data.clear()}
    const add=(g:THREE.BufferGeometry,color:string,x:number,y:number,z:number)=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color}));m.position.set(x,y,z);data.add(m);return m}
    let seen:Point|undefined
    api.current={
      set(p,marks,back){
        clear()
        p.slice(1).forEach((b,i)=>{const a=p[i];if(b.gap)return
          const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),turn=Math.atan2(dy,dx),z=(a.z+b.z)/2
          add(new THREE.BoxGeometry(len+.5,1.4,.12),b.kind.startsWith('stairs')?'#94a3b8':'#475569',(a.x+b.x)/2,(a.y+b.y)/2,z).rotation.z=turn
          add(new THREE.BoxGeometry(len+.15,.18,.08),back?'#fb923c':'#2f7bff',(a.x+b.x)/2,(a.y+b.y)/2,z+.14).rotation.z=turn
        })
        marks.forEach(m=>add(new THREE.OctahedronGeometry(.45),'#fbbf24',m.x,m.y,m.z+1.1))
        const first=p[0],last=p.at(-1)
        if(first)add(new THREE.ConeGeometry(.4,1,12),'#e2e8f0',first.x,first.y,first.z+.6).rotation.x=-Math.PI/2
        if(last){add(new THREE.SphereGeometry(.45),'#22d3ee',last.x,last.y,last.z+.6)
          add(new THREE.TorusGeometry(Math.max(.7,last.u),.05,6,48),'#fb923c',last.x,last.y,last.z+.2)}
        // follow the newest position, keeping the user's zoom and angle
        if(last&&seen){const d=new THREE.Vector3(last.x-seen.x,last.y-seen.y,last.z-seen.z);cam.position.add(d);ctl.target.add(d);ctl.update()}
        seen=last
        if(last)grid.position.set(Math.round(last.x/4)*4,Math.round(last.y/4)*4,-.2)
        draw()
      },
      fit(p){
        const box=new THREE.Box3();p.forEach(q=>box.expandByPoint(new THREE.Vector3(q.x,q.y,q.z)))
        if(box.isEmpty())box.expandByPoint(new THREE.Vector3())
        const c=box.getCenter(new THREE.Vector3()),k=Math.max(30,box.getSize(new THREE.Vector3()).length()*1.3)*Math.max(1,.8/cam.aspect)
        cam.position.set(c.x-k*.45,c.y-k*.65,c.z+k*.75);ctl.target.copy(c);ctl.update();draw()
      }}
    return()=>{clear();ro.disconnect();ctl.dispose();across.dispose();along.dispose();line.dispose();r.dispose();r.domElement.remove()}
  },[])
  useEffect(()=>api.current?.set(points,markers,back),[points,markers,back])
  useEffect(()=>api.current?.fit(points),[fit])
  return <div ref={host} className="min-h-0 flex-1 touch-none overflow-hidden"/>
}
