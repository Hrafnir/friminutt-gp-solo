import test from 'node:test'
import assert from 'node:assert/strict'
import {createCup} from '../src/cup.js'
import {botKey,ranking} from '../src/race.js'

// Drive through the same input API as the player. The cup itself supplies
// steering for the eleven opponents only.
const drive=cup=>cup.step(botKey(cup.cars[0],cup.track,cup.time))

test('En spiller uten styrekommandoer kjører ut i første sving på alle baner',()=>{
 for(const index of [0,1,2,3]){
  const cup=createCup(index),driver=cup.cars[0]
  // Exclude pushes and collisions so a fall can only come from our own line.
  cup.cars.length=1
  driver.x=0
  for(let i=0;i<12*60&&!driver.fall;i++){
   cup.step()
   assert.equal(driver.turn,0)
  }
  assert.ok(driver.s>0&&driver.s<cup.track.len*.22)
  assert.equal(driver.fall,2)
 }
})

test('Fire løp med rundetall med 11 roboter, quiz i løp to og én poengberegning per løp',()=>{
 const cup=createCup()
 assert.equal(cup.count,4)
 assert.equal(cup.players.length,12)
 assert.deepEqual(cup.players[0],{id:1,name:'Du'})
 const expected={}
 for(let idx=0;idx<4;idx++){
  assert.equal(cup.no,idx+1)
  assert.equal(cup.idx,idx)
  assert.equal(cup.track.index,idx)
  assert.equal(cup.quiz,idx===1)
  assert.equal(cup.time,0)
  assert.equal(cup.next(),false)
  const driver=cup.cars[0],answers=['Linda','56',1,'60',0,2]
  let stops=0
  for(let i=0;i<400*60&&!cup.done;i++){
   drive(cup)
   if(driver.wait>0){
    assert.equal(driver.quiz,stops)
    assert.equal(cup.answer(answers[stops++]),true)
    assert.equal(driver.boost,4)
   }
  }
  assert.equal(stops,idx===1?6:0)
  assert.ok(cup.cars.every(c=>c.active&&c.s>0))
  assert.equal(cup.done,true)
  assert.equal(cup.laps,[4,3,4,3][idx])
  assert.equal(driver.s,cup.track.len*cup.laps)
  const finish=cup.time
  assert.ok(driver.finish<=finish&&driver.finish>=finish-1/60)
  const order=ranking(cup.cars).map(c=>c.id)
  assert.deepEqual(cup.result.map(c=>c.id),order)
  order.forEach((id,i)=>expected[id]=(expected[id]||0)+25-i+([5,3,2][i]||0))
  assert.deepEqual(cup.podium,order.sort((a,b)=>expected[b]-expected[a]))
  cup.step()
  assert.equal(cup.time,finish)
  assert.deepEqual(cup.totals,expected)
  assert.equal(cup.next(),idx<3)
 }
})

test('Enkeltløp på bane to har quiz med nye forsøk, ti sekunders frist og omstart',()=>{
 const cup=createCup(1),driver=cup.cars[0]
 assert.equal(cup.count,1)
 assert.equal(cup.no,1)
 assert.equal(cup.quiz,true)
 assert.equal(cup.answer('Linda'),false)
 for(let i=0;i<30*60&&!driver.wait;i++)drive(cup)
 assert.equal(driver.wait,10)
 const s=driver.s
 for(let i=0;i<3;i++)assert.equal(cup.answer('feil'),false)
 for(let i=0;i<599;i++)cup.step(2)
 assert.equal(driver.s,s)
 assert.ok(driver.wait>0)
 cup.step()
 assert.equal(driver.wait,0)
 assert.equal(driver.boost,0)
 assert.equal(driver.quiz,1)
 for(let i=0;i<180*60&&!cup.done;i++)drive(cup)
 assert.equal(cup.done,true)
 assert.equal(cup.next(),false)
 const newRace=createCup(1)
 assert.deepEqual(newRace.totals,{})
 assert.equal(newRace.cars[0].quiz,0)
 assert.equal(newRace.time,0)
 assert.equal(createCup(0).quiz,false)
 assert.equal(createCup(2).quiz,false)
 assert.throws(()=>createCup(4),RangeError)
})

test('Enspiller kan kjøre ferdig selv når vinneren er mer enn 30 sekunder foran',()=>{
 const cup=createCup(3,1)
 cup.cars[1].finish=1
 for(let n=0;n<40*60;n++)cup.step(4)
 assert.ok(!cup.done)
 for(let n=0;n<150*60&&!cup.done;n++)drive(cup)
 assert.ok(cup.done)
 assert.equal(cup.cars[0].s,cup.track.len)
 assert.equal(cup.result[0].id,2)
})
