import {move} from './sensors'
export type Kind='flat'|'stairs up'|'stairs down'|'slope up'|'slope down'
export interface Point{x:number;y:number;z:number;d:number;u:number;h:number;kind:Kind;src:'start'|'sensor'|'manual'|'fix'|'gps';gap?:boolean}
export interface Marker{id:string;type:string;name:string;x:number;y:number;z:number}
export interface Trip{id:string;name:string;updated:number;points:Point[];markers:Marker[];geo?:{lat:number;lon:number;alt:number|null}}
export const origin:Point={x:0,y:0,z:0,d:0,u:0.5,h:0,kind:'flat',src:'start'}
const RISE:Record<Kind,number>={flat:0,'stairs up':.17,'stairs down':-.17,'slope up':.06,'slope down':-.06}
export function addStep(p:Point,h:number,len:number,kind:Kind,src:'sensor'|'manual'):Point{
  return {...move(p.x,p.y,h,len),z:p.z+RISE[kind],d:p.d+len,u:p.u+len*(src==='sensor'?.15:.05),h,kind,src}
}
/** Next leg of the walk back: retrace recorded points until the direction changes. */
export function guide(points:Point[],facing:number){
  let i=points.length-1,dist=0,bearing:number|undefined
  for(;i>0;i--){
    const a=points[i],b=points[i-1]
    if(a.gap)break
    const len=Math.hypot(b.x-a.x,b.y-a.y),h=Math.atan2(a.y-b.y,b.x-a.x)*180/Math.PI
    if(len<.01)continue
    if(bearing===undefined)bearing=h
    else if(Math.abs(((h-bearing+540)%360)-180)>30)break
    dist+=len
  }
  if(bearing===undefined)return points.some(p=>p.gap)?'The route has a break here. Use your markers.':'You are at the start.'
  const turn=((bearing-facing+540)%360)-180
  const word=Math.abs(turn)<30?'Go straight':Math.abs(turn)>150?'Turn around':turn>0?'Turn right':'Turn left'
  return `${word}, then about ${dist.toFixed(0)} m.`
}
