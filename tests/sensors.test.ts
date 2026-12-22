import {it,expect} from 'vitest'
import {stepDetector,move,smoothAngle} from '../src/sensors'
import {smoother} from '../src/gps'
const count=(f:(t:number)=>number,ms:number)=>{const s=stepDetector();let n=0;for(let t=0;t<ms;t+=20)n+=s(f(t),t);return n}
const walk=(a:number)=>(t:number)=>9.81+a*Math.sin(t/500*2*Math.PI)
it('counts firm and gentle walking',()=>{for(const a of [1.8,3,5]){const n=count(walk(a),10000);expect(n).toBeGreaterThanOrEqual(18);expect(n).toBeLessThanOrEqual(21)}})
it('ignores stillness and a single bump',()=>{expect(count(()=>9.81,5000)).toBe(0);expect(count(t=>t>1000&&t<1200?15:9.81,5000)).toBe(0)})
it('smooths across north',()=>{const s=smoothAngle(.5);s(350);const h=s(10);expect(Math.min(h,360-h)).toBeLessThan(1)})
it('rejects a GPS jump',()=>{const s=smoother(),f={latitude:10,longitude:20,accuracy:5,altitude:null,altitudeAccuracy:null};s(f,0);expect(s({...f,latitude:10.001},1000)).toBeNull()})
it('turns clockwise from map +x',()=>{const p=move(0,0,90,1);expect(p.x).toBeCloseTo(0);expect(p.y).toBeCloseTo(-1)})
