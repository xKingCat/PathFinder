import {it,expect} from 'vitest'
import {stepDetector,move} from '../src/tracking/sensors'
it('counts one step per peak',()=>{const s=stepDetector();expect([s(12,0),s(12,100),s(9.8,200),s(12,600)]).toEqual([true,false,false,true])})
it('turns clockwise from map +x',()=>{const p=move(0,0,90,1);expect(p.x).toBeCloseTo(0);expect(p.y).toBeCloseTo(-1)})
