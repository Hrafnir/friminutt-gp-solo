import test from 'node:test'
import assert from 'node:assert/strict'
import {jumpSchool} from '../src/cup.js'

test('Hopptrening gjentar samme rampe og beholder oppdragene etter krasj',()=>{
 const mode=jumpSchool()
 const start=mode.cars[0].s
 for(const [key,n] of [[16,55],[4,112],[16|128,70],[64,24]]){
  const c=mode.cars[0]
  assert.equal(c.s,start)
  let i=0
  while(mode.cars[0]===c&&i++<500)mode.step(c.jump>0&&c.airtime<n/60?key:0)
  assert.ok(i<500&&!c.fall)
  assert.equal(c.crash>0,n===24)
 }
 assert.equal(mode.stats.count,3)
 assert.equal(mode.stats.double,true)
 assert.equal(mode.stats.combo,true)
 assert.ok(mode.stats.best>2.5)
 assert.equal(mode.attempt,5)
})
