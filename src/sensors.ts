/** Returns how many steps to add. Gravity is tracked and removed, the threshold follows the walker,
 *  and a lone bump is ignored until a second step arrives in rhythm. */
export function stepDetector(){
  let g=9.81,v=0,high=false,peak=0,amp=2,last=-1e4,pending=false
  return (magnitude:number,t:number)=>{
    g+=(magnitude-g)*.02;v+=(magnitude-g-v)*.35
    if(high){peak=Math.max(peak,v);if(v<0){high=false;amp=amp*.7+Math.min(peak,5)*.3}return 0}
    if(v<Math.max(.8,amp*.5)||t-last<300)return 0
    high=true;peak=v
    const rhythm=t-last<2000;last=t
    if(!rhythm){pending=true;return 0}
    const n=pending?2:1;pending=false;return n
  }
}
/** Averages angles correctly across 359° to 0°. */
export function smoothAngle(weight=.2){let x=0,y=0,first=true
  return (deg:number)=>{const r=deg*Math.PI/180,k=first?1:weight;first=false
    x+=(Math.cos(r)-x)*k;y+=(Math.sin(r)-y)*k
    return (Math.atan2(y,x)*180/Math.PI+360)%360}}
/** Heading is relative to the direction faced at start or calibration, which is map +x. Clockwise degrees. */
export const move=(x:number,y:number,heading:number,length:number)=>({x:x+length*Math.cos(heading*Math.PI/180),y:y-length*Math.sin(heading*Math.PI/180)})
/** Must be called from a tap: iOS only shows the permission prompt then. */
export async function listen(onStep:()=>void,onHeading:(deg:number)=>void,onMotion:()=>void){
  const M=window.DeviceMotionEvent as any,O=window.DeviceOrientationEvent as any
  if(!M||!O)throw new Error('This device or browser has no motion sensors.')
  const asks=[M,O].filter(E=>E.requestPermission).map(E=>E.requestPermission())
  if((await Promise.all(asks)).some(r=>r!=='granted'))throw new Error('Motion access was denied. Allow it in your browser settings.')
  const step=stepDetector(),smooth=smoothAngle()
  const motion=(e:DeviceMotionEvent)=>{const a=e.accelerationIncludingGravity;if(a?.x==null)return;onMotion();for(let n=step(Math.hypot(a.x,a.y!,a.z!),performance.now());n>0;n--)onStep()}
  const turn=(e:any)=>{const h=e.webkitCompassHeading??(e.alpha==null?null:360-e.alpha);if(h!=null)onHeading(smooth(h))}
  const name='ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation'
  addEventListener('devicemotion',motion);addEventListener(name,turn)
  return ()=>{removeEventListener('devicemotion',motion);removeEventListener(name,turn)}
}
