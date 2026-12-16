import test from 'node:test'
import assert from 'node:assert/strict'
import {course,practiceGrid,raceStep,pack,unpack,fields,gap,rampHeight,frameLengths} from '../src/race.js'
import {evaluateTrick,crashTime,rotateTrick,neutral} from '../src/tricks.js'

function runJump(keys,idx=0,approach=0){
 const track=course(idx),car=practiceGrid([1],0,false)[0]
 const tick=k=>raceStep([car],track,3,1/60,{1:k})
 let n=0
 while(!car.jump&&n++<300)tick(approach)
 assert.ok(car.jump>0)
 let max=0,frames=0
 while(car.jump&&frames++<180){
  max=Math.max(max,car.jump)
  tick(keys(frames,car))
 }
 assert.ok(max>12&&frames>100&&frames<175&&!car.fall)
 return {car,tick}
}

test('Hopp er valgfrie triks. Alle startstrekk tåler en rett linje, også med holdt boost',()=>{
 for(let i=0;i<3;i++)for(const key of [0,16]){
  const {car}=runJump(()=>key,i,key)
  assert.equal(car.flip,0)
  assert.equal(car.award,0)
  assert.equal(car.crash,0)
  assert.ok(car.land>0&&car.v>25)
 }
})
test('Salto begge veier, siderull, dobbel og kombinasjon gir gradert boost',()=>{
 for(const [key,n,axis,sign] of [[4,55,'flip',1],[16,55,'flip',-1],[64,48,'roll',1],[128,48,'roll',-1]]){
  const {car,tick}=runJump(i=>i<=n?key:0)
  assert.ok(car[axis]*sign>340&&car[axis]*sign<380)
  assert.ok(car.award===1.8&&evaluateTrick(car).perfect)
  assert.equal(car.reward,1.65)
  assert.equal(car.boost,car.reward)
  for(let j=0;j<15;j++)tick(0)
  assert.ok(car.v>37)
 }
 const two=runJump(i=>i<=98?64:0,2).car
 const mixed=runJump(i=>i<=70?16|128:0,1).car
 assert.ok(two.reward>1.65&&two.roll>690)
 assert.ok(mixed.reward>two.reward&&mixed.flip< -320&&mixed.roll< -320)
 assert.ok(evaluateTrick({flip:180,roll:-180}).safe)
 assert.equal(evaluateTrick({flip:180,roll:0}).safe,false)
 assert.equal(evaluateTrick({flip:395,roll:35}).safe,false)
 assert.ok(evaluateTrick({flip:359}).reward>evaluateTrick({flip:380}).reward)
 assert.equal(evaluateTrick({flip:1080,roll:720}).reward,4)
})

test('Luftbrems stopper spinn uten å rette opp. Avbrutt rotasjon gir ingen premie',()=>{
 const c={...neutral}
 for(let i=0;i<29;i++)rotateTrick(c,4,1/60)
 const loose={...c}
 for(let i=0;i<60;i++){rotateTrick(c,8,1/60);rotateTrick(loose,0,1/60)}
 assert.ok(c.flip>130&&c.flip<175&&loose.flip>c.flip+30)
 assert.ok(!evaluateTrick(c).safe)
 const {car}=runJump(i=>i<23?64:i<45?128:8)
 assert.equal(car.reward,0)
 assert.equal(car.crash,0)
})

test('På taket blir det stans, tapt boost, ingen bevegelse og deretter fri styring',()=>{
 const {car,tick}=runJump(i=>i<=28?16:0)
 assert.equal(car.crash,crashTime)
 assert.equal(car.boost,0)
 assert.equal(car.v,0)
 const s=car.s,x=car.x
 for(let n=1;n<84;n++)tick(2|16)
 assert.ok(car.crash>0&&car.s===s&&car.x===x)
 tick(0)
 assert.equal(car.crash,0)
 assert.ok(car.merge>0&&car.s===s&&car.x===x)
 tick(1)
 assert.ok(car.s>s&&car.turn<0)
})

test('Pakkede vinkler, spinn, kombinasjoner og krasj følger samme bil på neste runde',()=>{
 const tr=course(2),pad=tr.pads.find(p=>p.jump)
 const c=practiceGrid([1],0,true)[0]
 Object.assign(c,{s:tr.len+pad.s-1,v:32,quiz:2})
 assert.ok(rampHeight(tr,c)>3)
 const tick=k=>raceStep([c],tr,4,1/60,{1:k})
 assert.ok(gap(pad.s,c.s,tr.len)<2)
 function check(extra){
  const packed=pack([c])
  assert.ok(frameLengths.includes(packed[0].length))
  assert.equal(packed[0].length>fields.length+5,extra)
  assert.deepEqual(pack(unpack(packed)),packed)
 }
 check(false)
 for(let i=0;i<33;i++)tick(i>4?128:0)
 assert.ok(c.airtime>0&&c.roll< -100&&c.spinR<0)
 check(true)
 while(c.jump)tick(0)
 assert.ok(c.crash>0)
 check(true)
})
