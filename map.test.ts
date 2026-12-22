import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import {parseMap} from '../src/data/parse'
import {sample} from '../src/data/sample'
import {saveMap,listMaps,removeMap} from '../src/storage/db'
describe('maps',()=>{
  it('accepts the sample',()=>expect(parseMap(sample).elements.length).toBeGreaterThan(5))
  it('rejects an exit with no verification state',()=>expect(()=>parseMap({...sample,elements:[{id:'x',type:'exit',x:0,y:0,z:0,w:1,d:1}]})).toThrow())
  it('saves and removes a map',async()=>{
    await saveMap(sample);expect(await listMaps()).toHaveLength(1)
    await removeMap(sample.id);expect(await listMaps()).toHaveLength(0)
  })
})
