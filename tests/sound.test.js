import test from 'node:test'
import assert from 'node:assert/strict'
import {sound,unlock,isOn,toggle} from '../src/sound.js'

// Record Web Audio calls without depending on external samples or a speaker.
const param=()=>({
 setTargetAtTime(v,t,tau){assert.ok(Number.isFinite(v)&&t>=0&&tau>0);this.value=v},
 setValueAtTime(v){this.value=v},cancelScheduledValues(){}
})
const sources=[],gains=[]
let ctx
class Context {
 constructor(){ctx=this;this.currentTime=0;this.sampleRate=44100}
 createGain(){const gain=param();gains.push(gain);return {gain,connect(){}}}
 createBiquadFilter(){return {frequency:param(),Q:param(),connect(){}}}
 createStereoPanner(){return {pan:param(),connect(){}}}
 createDynamicsCompressor(){return {threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),connect(){}}}
 createBuffer(channels,n){
  const data=Array.from({length:channels},()=>new Float32Array(n))
  return {numberOfChannels:channels,getChannelData:i=>data[i]}
 }
 createBufferSource(){
  return {playbackRate:param(),connect(){},disconnect(){this.removed=true},start(){sources.push(this)},stop(){this.onended()}}
 }
 async resume(){}
}

test('Motor og luft gjenbrukes. Dytt, boost, takeoff og støt utløses bare én gang per hendelse',t=>{
 const prior=globalThis.AudioContext
 globalThis.AudioContext=Context
 t.after(()=>{if(prior)globalThis.AudioContext=prior;else delete globalThis.AudioContext})
 unlock();unlock()
 assert.equal(sources.length,2)
 const [motor,air]=sources
 assert.ok(motor.loop&&air.loop)
 const car={v:0}
 function frame(values){
  ctx.currentTime+=1/60
  sound(Object.assign(car,values))
 }
 frame({})
 const idle=motor.playbackRate.value
 frame({v:32})
 assert.ok(motor.playbackRate.value>idle*2)
 for(const event of [{boost:1.45},{cool:5},{hit:.68},{jump:4,hit:0},{jump:0,land:.28},{land:0,crash:1.4}]){
  const count=sources.length
  frame(event)
  for(let i=0;i<25;i++)frame({})
  assert.equal(sources.length,count+1)
 }
 assert.equal(new Set(sources.map(s=>s.buffer)).size,sources.length)
 for(const source of sources){
  const data=source.buffer.getChannelData(0)
  assert.ok(data.every(Number.isFinite)&&data.some(v=>v>.01)&&data.some(v=>v<-.01))
 }
 assert.equal(toggle(),false)
 assert.equal(isOn(),false)
 assert.ok(sources.slice(2).every(s=>s.removed))
 assert.ok(gains.every(g=>g.value===0))
 frame({v:42})
 assert.ok(gains.every(g=>g.value===0))
 assert.equal(toggle(),true)
 frame({boost:0,crash:0,cool:0})
 assert.ok(gains.some(g=>g.value>0))
 sound(null)
 assert.ok(gains.every(g=>g.value===0))
 assert.equal(sources.filter(s=>s.loop).length,2)
 // Spatial audio uses a fixed, reusable pair of voices even in a full lobby.
 const field=Array.from({length:25},(_,i)=>({id:i+1,v:30,s:i,u:0,x:i%2?-3:3,jump:0,active:true}))
 field[0].x=0
 for(let i=0;i<80;i++)sound(field[0],field,1000)
 const loops=sources.filter(s=>s.loop)
 assert.equal(loops.length,4)
 assert.ok(loops[2].playbackRate.value>0&&loops[3].playbackRate.value>0)
 sound(null)
 assert.ok(gains.every(g=>g.value===0))
})
