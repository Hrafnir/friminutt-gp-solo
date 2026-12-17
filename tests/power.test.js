import test from 'node:test'
import assert from 'node:assert/strict'
import {bits,boostCost,pushCost,pushRadius,pushCooldown,course,spawn,raceStep,pack,unpack} from '../src/race.js'
import {touchDown} from '../src/tricks.js'

const track=course(0),dt=1/60
const boost=bits.ArrowUp,push=bits.ShiftLeft
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,`${actual} ≠ ${expected}`)
function grid(...positions){
 return spawn(positions.map((_,i)=>i+1)).map((car,i)=>
  Object.assign(car,{active:true,x:0,s:positions[i],energy:70}))
}
function step(cars,key,time=3){
 const keys=Object.fromEntries(cars.map(c=>[c.id,c.id===1?key:0]))
 raceStep(cars,track,time,dt,keys)
}

test('Pil opp bruker 30 fra måleren én gang per trykk, også når tasten holdes',()=>{
 assert.equal(boostCost,30)
 const cars=grid(-25),[car]=cars
 step(cars,boost)
 near(car.energy,70-boostCost+1.5*dt)
 near(car.boost,1.45)
 for(let i=1;i<96;i++)step(cars,boost,3+i*dt)
 assert.equal(car.boost,0)
 near(car.energy,70-boostCost+96*1.5*dt)
 step(cars,0)
 step(cars,bits.KeyW)
 near(car.boost,1.45)
 near(car.energy,70-2*boostCost+98*1.5*dt)
})

test('Ett dytt treffer på begge sider av målstreken, koster 15 totalt og deles med de andre',()=>{
 assert.equal(pushCost,15)
 assert.equal(pushRadius,14)
 assert.equal(pushCooldown,5)
 const cars=grid(0,track.len-6,pushRadius-.5,pushRadius+5)
 const [car,behind,ahead,far]=cars
 behind.x=-3
 ahead.x=3
 step(cars,push)
 near(car.energy,70-pushCost+1.5*dt)
 near(car.cool,pushCooldown)
 assert.ok(behind.hit>0&&behind.u<0)
 assert.ok(ahead.hit>0&&ahead.u>0)
 assert.equal(far.hit,0)
 const seen=unpack(pack(cars))
 assert.equal(seen[0].cool,pushCooldown)
 assert.ok(seen[1].hit>0&&seen[2].hit>0)
 step(cars,0)
 far.s=8
 step(cars,bits.ShiftRight)
 assert.equal(far.hit,0)
 near(car.energy,70-pushCost+3*1.5*dt)
 assert.ok(car.cool>0&&car.cool<pushCooldown)
})

test('Ingen trekk ved bom, startvern, hopp, beskyttet motstander eller for lite boost',()=>{
 for(const protection of [{s:pushRadius+1},{s:12,x:9},{jump:5},{merge:.5},{fall:1},{crash:1},{wait:5}]){
  const cars=grid(0,7),[car,rival]=cars
  Object.assign(rival,protection)
  step(cars,push)
  near(car.energy,70+1.5*dt)
  assert.equal(car.cool,0)
  assert.equal(rival.hit,0)
 }
 for(const [key,energy,time,air] of [[push,70,1,false],[push,70,3,true],[push,pushCost-1,3,false],[boost,boostCost-1,3,false]]){
  const cars=grid(0,7),[car,rival]=cars
  car.energy=energy
  if(air)car.jump=5
  step(cars,key,time)
  near(car.energy,energy+1.5*dt)
  assert.equal(car.cool,0)
  assert.equal(car.boost,0)
  assert.equal(rival.hit,0)
 }
})

test('Boost og dytt bruker samme beholdning, også ved nøyaktig nok til ett trykk',()=>{
 for(const first of [boost,push]){
  const cars=grid(0,7),[car,rival]=cars
  car.energy=first===boost?boostCost:pushCost
  step(cars,first)
  near(car.energy,1.5*dt)
  step(cars,first===boost?push:boost)
  near(car.energy,2*1.5*dt)
  assert.equal(car.boost>0,first===boost)
  assert.equal(car.cool>0,first===push)
  assert.equal(rival.hit>0,first===push)
 }
})

test('Landede triks gir både øyeblikkelig fart og lagret boost. Måleren stopper på 100',()=>{
 const [good,full,plain,crash]=grid(0,0,0,0)
 good.flip=full.roll=360
 full.energy=99.99
 crash.flip=180
 for(const c of [good,full,plain,crash])touchDown(c,0)
 assert.ok(good.boost>0&&good.energy>70)
 assert.equal(full.energy,100)
 assert.equal(plain.energy,70)
 assert.equal(crash.energy,70)
 assert.equal(crash.boost,0)
})
