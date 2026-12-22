import {it,expect} from 'vitest'
import {addStep,guide,origin} from '../src/engine'
const a=addStep(origin,0,1,'flat','manual'),b=addStep(a,0,1,'stairs up','manual')
it('records distance and height',()=>{expect(b.d).toBe(2);expect(b.z).toBeCloseTo(.17)})
it('guides back along the path',()=>{expect(guide([origin,a,b],0)).toBe('Turn around, then about 2 m.');expect(guide([origin],0)).toBe('You are at the start.')})
