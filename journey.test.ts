import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {sampleAt,recover,confidence,LENGTH,type Journey} from '../src/tracking/journey'
import {saveJourney,listJourneys,recoverJourneys} from '../src/storage/db'
const j:Journey={id:'a',mapId:'m',startedAt:0,simulated:true,status:'recording',samples:[sampleAt(0,0)]}
it('stops at the end of the path',()=>expect(sampleAt(LENGTH+50,0)).toMatchObject({x:17,y:0,z:3}))
it('loses confidence with distance',()=>{expect(confidence(sampleAt(0,0).uncertainty)).toBe('High');expect(confidence(sampleAt(LENGTH,0).uncertainty)).toBe('Low')})
it('marks an unfinished journey as interrupted',async()=>{
  expect(recover({...j,status:'done'}).status).toBe('done')
  await saveJourney(j);await recoverJourneys()
  expect((await listJourneys())[0].status).toBe('interrupted')
})
