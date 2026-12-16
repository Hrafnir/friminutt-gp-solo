import test from 'node:test'
import assert from 'node:assert/strict'
import {course, spawn, raceStep, driftLevel, pack, unpack, fields} from '../src/race.js'
const step=(c,tr,key,n=1)=>{
 for(let i=0;i<n;i++)raceStep([c],tr,1+i/60,1/60,{[c.id]:key})
}
const kart=(values={})=>Object.assign(spawn([1])[0],{x:0,v:30},values)

test('Tre sammenhengende høydeprofiler, flatt startfelt og dosering mot innsiden',()=>{
 for(let i=0;i<3;i++){
  const tr=course(i)
  const h=[]
  let banks=0
  for(let n=0;n<2400;n++){
   const s=tr.len*n/2400,f=tr.frame(s)
   h.push(f.y)
   assert.ok(Math.abs(f.grade)<.43)
   if(Math.abs(f.k)>.019&&f.bank*f.k<0)banks++
   for(const x of [-10,0,10]){
    assert.ok(Math.abs(tr.frame(s+.01,x).y-tr.frame(s-.01,x).y)<.02)
    assert.ok(Math.abs(tr.frame(s+tr.len,x).y-tr.frame(s,x).y)<.00001)
   }
  }
  assert.ok(banks>100)
  assert.ok(Math.max(...h)-Math.min(...h)>25)
  assert.equal(tr.frame(-24).y,tr.frame(0).y)
  assert.ok(tr.frame(.10*tr.len).grade>0)
 }
})

test('Styring gir vinkel, grep og retting. Sladd har tre nivåer og kan styres imot',()=>{
 const tr=course(0)
 const c=kart()
 step(c,tr,2,10)
 assert.ok(c.heading>.14&&c.u>2)
 const x=c.x
 step(c,tr,0,20)
 assert.ok(c.x>x&&Math.abs(c.heading)<.04)
 const drift=kart({s:.215*tr.len,x:6})
 step(drift,tr,1|8,16)
 assert.equal(drift.driftDir,-1)
 const tighter={...drift}
 step(drift,tr,2|8,23)
 step(tighter,tr,1|8,23)
 assert.ok(drift.x>tighter.x&&drift.driftDir===-1)
 assert.ok(driftLevel(drift.drift)>=1)
 step(drift,tr,0)
 assert.ok(drift.boost>0&&drift.driftDir===0)
 assert.deepEqual([0,.48,1,1.65].map(driftLevel),[0,1,2,3])
})

test('Hopp avhenger av satsfarten og lander på den faktiske bakken på alle ramper',()=>{
 for(let i=0;i<3;i++){
  const tr=course(i)
  for(const pad of tr.pads.filter(p=>p.jump)){
   const lengths=[]
   for(const speed of [27,45]){
    const c=kart({s:pad.s-.01,x:pad.x,v:speed,boost:speed>40?1:0})
    step(c,tr,0)
    assert.ok(c.jump>1)
    let top=0
    for(let n=0;n<100&&c.jump>0;n++){
     step(c,tr,0)
     top=Math.max(top,c.jump)
    }
    assert.ok(top>3&&top<9)
    assert.ok(c.land>0&&c.vy===0&&c.jump===0)
    lengths.push(c.s-pad.s)
   }
   assert.ok(lengths[1]>lengths[0]+10)
  }
 }
})

test('Bakker påvirker fart og alle feltene overføres til elevens nettleser',()=>{
 const tr=course(0),up=kart({s:.08*tr.len,v:32}),down=kart({s:.655*tr.len,v:32})
 for(const car of [up,down])step(car,tr,0,9)
 assert.ok(up.v<32&&down.v>32)
 const sent=pack([up,down])
 assert.equal(sent[0].length,fields.length)
 assert.deepEqual(pack(unpack(sent)),sent)
})
