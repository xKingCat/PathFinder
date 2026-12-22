import type {Point,Trip} from './engine'
export interface Geo{lat:number;lon:number;alt:number|null}
export interface Fix{latitude:number;longitude:number;accuracy:number;altitude:number|null;altitudeAccuracy:number|null}
const M=111320
/** Local metres: +x east, +y north. Flat-earth projection, fine for walks of a few km. */
export function addFix(t:Trip,f:Fix,resumed:boolean):Trip|null{
  if(f.accuracy>25)return null
  const last=t.points.at(-1)!,k=Math.cos(f.latitude*Math.PI/180)*M
  const alt=f.altitude!=null&&f.altitudeAccuracy!=null&&f.altitudeAccuracy<=10?f.altitude:null
  // first fix pins the map's current position to the real world
  const geo:Geo=t.geo??{lat:f.latitude-last.y/M,lon:f.longitude-last.x/k,alt:alt==null?null:alt-last.z}
  const x=(f.longitude-geo.lon)*k,y=(f.latitude-geo.lat)*M,moved=Math.hypot(x-last.x,y-last.y)
  if(t.geo&&moved<Math.max(3,f.accuracy*.5))return null
  const gap=!!t.geo&&resumed&&moved>15
  const p:Point={x,y,z:alt!=null&&geo.alt!=null?alt-geo.alt:last.z,d:last.d+(gap?0:moved),u:f.accuracy,
    h:moved>.5?Math.atan2(last.y-y,x-last.x)*180/Math.PI:last.h,kind:'flat',src:'gps',gap}
  return {...t,geo,points:[...t.points,p]}
}
/** Accuracy-weighted (Kalman) smoothing that drops impossible jumps and standing-still drift. */
export function smoother(){
  let s:{lat:number;lon:number;v:number;t:number}|undefined,jumps=0
  return (f:Fix&{speed?:number|null},t:number):Fix|null=>{
    if(f.accuracy>25)return null
    if(!s){s={lat:f.latitude,lon:f.longitude,v:f.accuracy**2,t};return f}
    const dt=Math.max(.1,(t-s.t)/1000),dist=Math.hypot(f.latitude-s.lat,(f.longitude-s.lon)*Math.cos(s.lat*Math.PI/180))*M
    if(f.speed!=null&&f.speed<.3&&dist<f.accuracy*2)return null
    if(dist/Math.max(dt,1)>8&&dist>f.accuracy*2){if(++jumps<3)return null;s=undefined;jumps=0;return null}
    jumps=0
    const prior=s.v+6*dt,k=prior/(prior+f.accuracy**2)
    s={lat:s.lat+(f.latitude-s.lat)*k,lon:s.lon+(f.longitude-s.lon)*k,v:prior*(1-k),t}
    return {latitude:s.lat,longitude:s.lon,accuracy:f.accuracy,altitude:f.altitude,altitudeAccuracy:f.altitudeAccuracy}
  }
}
