import test from 'node:test'
import assert from 'node:assert/strict'
import {schedule,defaultLaps,estimate,nextRace,lapNumber,finishTime,grace,raceOver} from '../src/laps.js'
import {raceStep,ranking,score,spawn,course,pack,unpack,pushTargets} from '../src/race.js'
import {quizRace} from '../src/quiz.js'

test('Faste runder med quiz, egendefinert rekkefølge og egne runder for ekstraløp',()=>{
 const room=schedule({plan:[{idx:3,laps:2},{idx:3,laps:1}],quiz:false})
 assert.equal(room.count,2)
 assert.equal(room.idx,3)
 assert.ok(nextRace(room,{}))
 assert.equal(room.laps,2)
 assert.ok(nextRace(room,{}))
 assert.equal(quizRace(room),false)
 assert.equal(room.laps,1)
 assert.equal(nextRace(room,{idx:4}),false)
 assert.ok(nextRace(room,{idx:3,laps:5}))
 assert.equal(room.laps,5)
 assert.ok(room.bonus)
 assert.deepEqual(schedule({}).plan.map(r=>r.laps),[4,3,4])
 assert.equal(defaultLaps(3),3)
 assert.equal(estimate(0,1,true)-estimate(0,1),8)
 assert.equal(estimate(0,9,true)-estimate(0,9),24)
 assert.equal(schedule({plan:[{idx:-1,laps:99}]}).laps,4)
 assert.equal(lapNumber(-5,200,3),1)
 assert.equal(lapNumber(200,200,3),2)
 assert.equal(lapNumber(600,200,3),3)
 assert.equal(finishTime(179.9999),'3:00,000')
})

test('Første bil over streken vinner også innenfor samme fysikksteg og kan ikke dyttes',()=>{
 const track=course(3),cars=spawn([1,2,3]),keys={1:0,2:0,3:0}
 for(const c of cars)Object.assign(c,{s:track.len*2-.1,v:32})
 cars[0].s-=.2
 cars[2].s-=15
 raceStep(cars,track,201,1/60,keys,true,2)
 const [one,two,three]=cars
 assert.ok(two.finish>201&&two.finish<one.finish&&one.finish<201+1/60)
 assert.equal(three.finish,0)
 assert.equal(ranking(cars)[0].id,2)
 const packed=pack(cars),stream=unpack(packed)
 assert.deepEqual(pack(stream),packed)
 assert.equal(ranking(stream)[0].id,2)
 assert.equal(raceOver(cars,two.finish+grace-.001),false)
 assert.equal(raceOver(cars,two.finish+grace),true)
 assert.equal(raceOver([one,two],202),true)
 assert.equal(raceOver([three],1000),false)
 const before=structuredClone(two)
 three.s=two.s-.3
 assert.deepEqual(pushTargets(three,cars,track.len,keys),[])
 raceStep(cars,track,202,1/60,keys,true,2)
 assert.deepEqual(two,before)
 assert.deepEqual(score(cars).result.map(c=>c.id),[2,1,3])
 assert.equal(raceOver(cars,202.1),true)
})

test('Ingen målgang ved første passering i et løp på to runder eller ved klientprediksjon',()=>{
 const track=course(0),cars=spawn([1]),car=cars[0]
 Object.assign(car,{v:32,s:track.len-.1})
 raceStep(cars,track,200,1/60,{1:0},true,2)
 assert.ok(car.s>track.len&&!car.finish)
 car.s=track.len*2-.1
 raceStep(cars,track,300,1/60,{1:0},false,2)
 assert.ok(car.s>track.len*2&&!car.finish)
})
