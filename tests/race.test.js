import test from 'node:test'
import assert from 'node:assert/strict'
import {course,spawn,raceStep,botKey,gap,HALF,score,tint} from '../src/race.js'

test('Tre hele løp med 25 biler, fysiske grenser og ulike baner',()=>{
 const ids=Array.from({length:25},(_,i)=>i+1)
 assert.equal(new Set(ids.map(tint)).size,25)
 let totals={}
 for(let n=0;n<3;n++){
  const track=course(n),cars=spawn(ids,n)
  const keys={}
  let boosted=false,jumped=false
  for(let tick=0;tick<180*60;tick++){
   for(const c of cars)keys[c.id]=c.id===1?0:botKey(c,track,tick/60)
   raceStep(cars,track,tick/60,1/60,keys)
   for(const c of cars){
    assert.equal(Math.abs(c.x)>HALF,c.fall>0)
    assert.ok(c.fall>=0&&c.fall<=2&&c.energy>=0&&c.energy<=100&&c.s<9000)
    if(c.boost)boosted=true
    if(c.jump)jumped=true
   }
  }
  assert.ok(boosted&&jumped)
  const out=score(cars,totals)
  assert.equal(out.result[0].gained,30)
  assert.equal(out.result.at(-1).gained,1)
  assert.ok(out.result[0].dist>cars[0].s)
  totals=out.totals
 }
})
test('Skyv virker over startstreken, og biler uten forbindelse får ikke poeng',()=>{
 const track=course(0),cars=spawn([1,2,3])
 cars[0].s=1;cars[1].s=track.len-1
 assert.equal(gap(cars[0].s,cars[1].s,track.len),2)
 raceStep(cars,track,3,1/60,{1:32,2:0})
 assert.ok(cars[1].hit>0)
 assert.equal(score(cars).totals[3],0)
})
test('Ved poenglikhet avgjør siste løp. Ekstraløp gir aldri cuppoeng.',()=>{
 const cars=spawn([1,2])
 cars.forEach(c=>c.active=true);cars[1].s=50
 const out=score(cars,{1:30,2:27})
 assert.equal(out.totals[1],out.totals[2])
 assert.deepEqual(out.podium,[2,1])
 assert.deepEqual(score(cars,out.totals,true).totals,out.totals)
})

test('Mer enn halve bilen utenfor gir to sekunders fall og trygg retur på samme sted',()=>{
 const track=course(0)
 for(const sign of [-1,1]){
  const [c]=spawn([1])
  const s=2*track.len
  Object.assign(c,{s,x:sign*HALF})
  const step=key=>raceStep([c],track,5,1/60,{1:key})
  step(0)
  assert.equal(c.fall,0)
  const before=c.s
  Object.assign(c,{u:sign*6,v:34,jump:4,vy:3,boost:1})
  step(0)
  assert.equal(c.fall,2)
  assert.equal(c.fallHeight,4)
  assert.equal(c.s,before)
  assert.ok(sign*c.x>HALF)
  const x=c.x
  for(let n=0;n<119;n++){
   step(2|8|16|32)
   assert.ok(c.fall>0)
   assert.equal(c.x,x)
   assert.equal(c.s,before)
   assert.equal(c.v,0)
  }
  step(2|8|16|32)
  assert.equal(c.fall,0)
  assert.equal(c.fallHeight,0)
  assert.equal(c.s,before)
  assert.ok(c.merge>0&&c.v>0)
  for(const k of ['x','turn','u','heading','jump','vy','boost','hit','drift','slip'])assert.equal(c[k],0)
  step(0)
  assert.ok(c.s>before)
 }
})

test('Sammenstøt kan velte bilen. Andre kan passere og skyve uten å treffe den før den er tilbake',()=>{
 const track=course(0),cars=spawn([1,2]),[c,rival]=cars
 const step=(a,b)=>raceStep(cars,track,3,1/60,{1:a,2:b})
 Object.assign(c,{x:HALF-.05,v:23,s:track.len})
 Object.assign(rival,{x:HALF-1.05,v:23,s:track.len})
 step(0,0)
 assert.equal(c.fall,2)
 const s=c.s
 Object.assign(rival,{x:HALF-1,s:s-.15})
 step(32,32)
 assert.equal(c.hit,0)
 assert.equal(c.u,0)
 assert.equal(rival.hit,0)
 assert.ok(rival.s>c.s)
 assert.equal(score(cars).podium[0],2)
 for(let i=0;i<119;i++)step(0,0)
 Object.assign(rival,{s:s+.1,x:0,u:0,cool:0,energy:100})
 step(0,32)
 assert.equal(c.hit,0)
 assert.ok(c.s>s)
 assert.ok(Math.abs(c.x)<.1)
})

test('En utforkjøring ved quizporten utsetter spørsmålet til bilen krysser etter returen',()=>{
 const track=course(1),[c]=spawn([1],0,true)
 Object.assign(c,{s:track.len*.26-.02,x:HALF-.01,v:32,u:10})
 const step=()=>raceStep([c],track,10,1/60,{1:0})
 step()
 assert.equal(c.fall,2)
 for(let i=0;i<120;i++){
  step()
  assert.equal(c.wait,0)
  assert.equal(c.quiz,0)
 }
 step()
 assert.equal(c.wait,10)
 assert.equal(c.fall,0)
})
