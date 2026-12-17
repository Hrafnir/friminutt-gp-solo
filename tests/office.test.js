import test from 'node:test'
import assert from 'node:assert/strict'
import {bits,boostCost,botKey,course,fallDuration,gap,HALF,pack,raceStep,spawn,unpack} from '../src/race.js'
import {gates,practiceAnswer} from '../src/quiz.js'
import {evaluateTrick} from '../src/tricks.js'

const track=course(3),ramps=track.pads.filter(p=>p.jump)
const kart=(s,values)=>Object.assign(spawn([1])[0],{s,x:0,v:32,energy:0},values)
const step=(c,key=0)=>raceStep([c],track,4,1/60,{1:key})
const wire=c=>unpack(pack([c]))[0]
function land(c,key=0){
 assert.ok(c.jump>0)
 for(let i=0;i<190&&c.jump;i++)step(c,i<30?key:0)
 assert.equal(c.jump,0)
}

test('Rektors kontor har seks hopp og fri bane ved begge quizportene',()=>{
 assert.equal(track.name,'Rektors kontor')
 assert.equal(ramps.length,6)
 assert.equal(track.gaps.length,2)
 assert.deepEqual(ramps.filter(p=>p.targetRoll).map(p=>p.targetRoll),[45,-45])
 for(const p of ramps){
  for(const q of gates){
   const d=gap(q*track.len,p.s,track.len)
   assert.ok(d< -p.length-30||d>p.flight*38+25)
  }
  assert.equal(p.width,HALF*2)
 }
})

test('Begge hull krever boost selv med høy inngangsfart. Trygg retur etter to sekunder',()=>{
 for(const p of track.gaps){
  const lip=p.s+track.len
  const c=kart(lip-.03,{v:45})
  step(c)
  assert.equal(wire(c).boostGap,p.boostGap)
  land(c)
  assert.equal(track.gapAt(c.s),p)
  assert.equal(c.fall,fallDuration)
  assert.equal(wire(c).boostGap,p.boostGap)
  for(let i=1;i<120;i++)step(c)
  assert.ok(c.fall>0)
  step(c)
  assert.equal(c.fall,0)
  assert.equal(c.x,0)
  assert.ok(c.s>lip+p.boostGap&&c.s<lip+p.landing&&!track.gapAt(c.s))
  assert.equal(c.boostGap,0)
  const side=kart(lip+10,{x:HALF+1,jump:12})
  for(let i=0;i<=120;i++)step(side)
  assert.equal(side.x,0)
  assert.ok(side.s>lip+p.boostGap)
 }
})

test('Tømt tank fylles før begge hopp. Også en sakte fører kan aktivere boost og lande',()=>{
 for(const p of track.gaps)for(const v of [8,32]){
  const c=kart(p.s-p.armAt,{v})
  step(c)
  assert.ok(c.energy>=boostCost)
  step(c,bits.ArrowUp)
  assert.ok(c.energy<boostCost&&c.boost>0)
  assert.equal(wire(c).boostGap,p.boostGap)
  for(let i=0;i<900&&!c.jump;i++)step(c,v===8?bits.ArrowDown:0)
  land(c)
  assert.ok(c.land>0&&!c.crash&&!c.fall&&c.s>p.s+p.boostGap)
 }
})

test('Skrålanding krever riktig Q eller E. Vinkelen samsvarer med veidekket',()=>{
 for(const p of ramps.filter(p=>p.targetRoll)){
  const key=p.targetRoll>0?bits.KeyQ:bits.KeyE
  for(const x of [-8,0,8])for(const input of [0,bits.KeyQ,bits.KeyE]){
   const c=kart(p.s-.05,{x})
   step(c)
   assert.equal(wire(c).targetRoll,p.targetRoll)
   land(c,input)
   assert.ok(Math.abs(c.x-x)<.01)
   assert.ok(Math.abs(Math.atan(track.frame(c.s).bank)*180/Math.PI-p.targetRoll)<.1)
   if(input===key){
    assert.ok(c.land&&c.award&&c.boost>0&&evaluateTrick(c).perfect)
   }else{
    assert.ok(c.crash>0&&!c.boost)
    assert.equal(wire(c).targetRoll,p.targetRoll)
    for(let i=0;i<85;i++)step(c)
    assert.ok(c.v>0&&!c.targetRoll)
   }
  }
 }
})

test('En robot kan kjøre en hel kontorrunde med begge quizstopp og begge skrålandingene',()=>{
 const [c]=spawn([6],0,true)
 let banked=0,holes=0
 for(let i=0;i<100*60&&!c.finish;i++){
  practiceAnswer(c)
  const jumping=c.jump>0,hole=c.boostGap
  raceStep([c],track,i/60,1/60,{6:botKey(c,track,i/60)},true,1)
  if(jumping&&!c.jump&&c.targetRoll&&c.award)banked++
  if(jumping&&!c.jump&&hole&&c.land)holes++
 }
 assert.ok(c.finish>0)
 assert.equal(c.quiz,2)
 assert.equal(banked,2)
 assert.equal(holes,2)
})
