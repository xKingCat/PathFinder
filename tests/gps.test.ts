import {it,expect} from 'vitest'
import {addFix,type Fix} from '../src/gps'
import {origin,type Trip} from '../src/engine'
const t:Trip={id:'a',name:'a',updated:0,points:[origin],markers:[]}
const f:Fix={latitude:10,longitude:20,accuracy:5,altitude:null,altitudeAccuracy:null}
it('anchors, then measures north movement in metres',()=>{
  const a=addFix(t,f,true)!,b=addFix(a,{...f,latitude:10.0001},false)!
  expect(b.points.at(-1)!.y).toBeCloseTo(11.13,1);expect(b.points.at(-1)!.x).toBeCloseTo(0)
})
it('ignores poor fixes and jitter',()=>{expect(addFix(t,{...f,accuracy:80},true)).toBeNull();expect(addFix(addFix(t,f,true)!,{...f,latitude:10.000005},false)).toBeNull()})
