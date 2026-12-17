import {gap} from './tracks.js'

// The engine and airflow buffers are generated once on this device.
// Short contacts reuse the same samples at slightly different
// speeds, so neither a new lap nor a new practice run rebuilds the graph.
let audio,mixer,enabled=true,driving=false
const limit=(n,max=1)=>Math.max(0,Math.min(n,max))
const noise=()=>Math.random()*2-1

// Model one exhaust pulse per revolution. Include the returning pressure
// wave and noisy port opening. Both the spacing and the strength of the
// blasts vary slightly from one cycle to the next.
function exhaust(ctx){
 const cycles=217,period=ctx.sampleRate/100
 const buffer=ctx.createBuffer(1,Math.round(cycles*period),ctx.sampleRate)
 const samples=buffer.getChannelData(0)
 let start=0
 for(let i=1;i<=cycles;i++){
  const end=i===cycles?samples.length:Math.round((i+.028*noise())*period)
  const power=.67+.11*noise(),delay=.30+.025*noise()
  for(let j=start;j<end;j++){
   const phase=(j-start)/(end-start)
   const front=phase*33,echo=(phase-delay)*19
   const blast=front*Math.exp(1-front)
   const reflection=echo>0?echo*Math.exp(1-echo):0
   samples[j]=power*((1+.27*noise())*blast-(.57+.13*noise())*reflection)
  }
  start=end
 }
 return buffer
}

// A short impulse excites the chassis, followed by the lighter mechanical
// rattle. Two closely spaced contacts are the front and rear wheels.
function contact(ctx,contacts){
 const rate=ctx.sampleRate
 const samples=ctx.createBuffer(1,Math.ceil(rate*(contacts.at(-1)[0]+.32)),rate)
 const data=samples.getChannelData(0)
 for(const [delay,strength,resonance,grit] of contacts){
  const from=Math.round(delay*rate)
  let low=0
  for(let i=from;i<data.length;i++){
   const t=(i-from)/rate,n=noise()
   low+=.14*(n-low)
   const body=Math.sin(2*Math.PI*resonance*t/(1+3*t))*Math.exp(-34*t)
   const scrape=(low*1.85+n*.28)*Math.exp(-18*t)
   data[i]+=strength*Math.min(1,1100*t)*(.68*body+grit*scrape)
  }
 }
 return samples
}

function createMixer(ctx){
 const master=ctx.createGain(),limiter=ctx.createDynamicsCompressor()
 master.gain.value=0
 limiter.threshold.value=-13;limiter.knee.value=7;limiter.ratio.value=6
 limiter.attack.value=.003;limiter.release.value=.16
 limiter.connect(master);master.connect(ctx.destination)
 const loop=buffer=>{
  const source=ctx.createBufferSource()
  source.buffer=buffer;source.loop=true;source.start()
  return source
 }
 const motor=loop(exhaust(ctx))
 const air=ctx.createBuffer(2,ctx.sampleRate*3,ctx.sampleRate)
 for(let ch=0;ch<air.numberOfChannels;ch++){
  const samples=air.getChannelData(ch)
  for(let i=0;i<samples.length;i++)samples[i]=noise()
 }
 const rush=loop(air)
 function band(source,type,hz,q){
  const filter=ctx.createBiquadFilter(),level=ctx.createGain()
  filter.type=type;filter.frequency.value=hz;filter.Q.value=q
  level.gain.value=0
  source.connect(filter);filter.connect(level);level.connect(limiter)
  return {frequency:filter.frequency,gain:level.gain}
 }
 const pipe=band(motor,'lowpass',800,-2)
 const intake=band(motor,'bandpass',1150,.95)
 const road=band(rush,'bandpass',250,.7)
 const tyres=band(rush,'bandpass',1200,9)
 const wind=band(rush,'bandpass',500,.6)
 const jet=band(rush,'bandpass',850,1.1)
 // At most two other engines, independent of lobby size. Follow a close
 // pass on each side, with a small Doppler shift and quieter exhaust behind.
 const rivals=[]
 function rivalMotor(){
  const source=loop(motor.buffer)
  const filter=ctx.createBiquadFilter(),level=ctx.createGain(),pan=ctx.createStereoPanner()
  level.gain.value=0;filter.type='lowpass';filter.Q.value=-3
  source.connect(filter);filter.connect(level);level.connect(pan);pan.connect(limiter)
  return {source,filter,level,pan}
 }
 function traffic(car,cars,length,t){
  if(!ctx.createStereoPanner)return
  if(!rivals.length&&cars?.length>1)rivals.push(rivalMotor(),rivalMotor())
  for(let i=0;i<rivals.length;i++){
   const slot=rivals[i]
   let target,side,along,distance=26
   if(length)for(const o of cars){
    if(!o.active||o.id===car.id||o.crash||o.fall||o.wait)continue
    const x=o.x-car.x,s=gap(o.s,car.s,length)
    if((x<0?0:1)!==i||Math.abs(s)>26)continue
    const d=Math.hypot(x,s,o.jump-car.jump)
    if(d<distance){target=o;distance=d;side=x;along=s}
   }
   if(!target){
    if(slot.id)slot.level.gain.setTargetAtTime(0,t,.09)
    slot.id=0
    continue
   }
   const near=(1-distance/26)**2
   const closing=((car.v-target.v)*along+(car.u-target.u)*side)/Math.max(1,distance)
   const shift=343/(343-Math.max(-38,Math.min(38,closing)))
   const rpm=target.jump?10800:Math.max(3300,target.v*271)
   const rate=rpm/6000*shift*(.95+(target.id*7%13)*.009)
   const weight=near*(target.boost?.21:.153)*(along<0?.78:1)
   slot.source.playbackRate.setTargetAtTime(rate,t,slot.id===target.id?.048:.016)
   slot.pan.pan.setTargetAtTime(.85*side/Math.max(distance,2),t,.04)
   slot.filter.frequency.setTargetAtTime(460+near*1360,t,.06)
   slot.level.gain.setTargetAtTime(weight,t,.075)
   slot.id=target.id
  }
 }
 const shots={
  lip:contact(ctx,[[0,.085,175,.55],[.045,.08,135,.6]]),
  land:contact(ctx,[[0,.31,127,.44],[.058,.21,107,.38],[.113,.07,260,.7]]),
  bump:contact(ctx,[[0,.32,185,.8],[.038,.20,322,.92],[.09,.13,132,.66]]),
  crash:contact(ctx,[[0,.51,105,1],[.054,.29,350,1],[.14,.35,166,.82],[.25,.22,220,1],[.34,.11,316,.85]]),
  push:contact(ctx,[[0,.39,114,.28],[.024,.32,74,.69],[.077,.15,124,.36]]),
  boost:contact(ctx,[[0,.23,85,.42],[.036,.12,96,.68]])
 }
 const playing=new Set()
 const lastShot={}
 function play(name){
  // Predicted and authoritative frames may show the same event twice.
  const t=ctx.currentTime
  if(t-lastShot[name]<.23)return
  lastShot[name]=t
  const hit=ctx.createBufferSource()
  hit.buffer=shots[name];hit.playbackRate.value=1+.043*noise()
  hit.connect(limiter)
  hit.onended=()=>{hit.disconnect();playing.delete(hit)}
  playing.add(hit);hit.start()
 }
 let previous=null
 function quiet(){
  if(!previous)return
  previous=null
  const t=ctx.currentTime
  master.gain.setTargetAtTime(0,t,.009)
  for(const hit of playing)hit.stop(t+.05)
  for(const slot of rivals){
   slot.id=0
   slot.level.gain.setTargetAtTime(0,t,.009)
  }
  for(const b of [pipe,intake,wind,road,tyres,jet]){
   b.gain.cancelScheduledValues(t)
   b.gain.setTargetAtTime(0,t,.009)
  }
 }
 function drive(car,cars,length){
  const t=ctx.currentTime
  const set=(param,target,tau=.045)=>param.setTargetAtTime(target,t,tau)
  traffic(car,cars,length,t)
  const v=car.v,speed=limit(v/44,1.2),airborne=car.jump>0,crashed=car.crash>0
  const boosted=car.boost>0,hit=car.hit>0
  if(!previous)set(master.gain,1,.024)
  // Grip, throttle lift and the free-revving engine in midair have
  // different timbres. At low speed the clutch lets the engine rev up.
  const dt=previous?t-previous.t:0
  const accel=dt>0&&dt<.2?(v-previous.v)/dt:0
  const load=crashed?0:airborne?.24:limit(.43+accel/32+(boosted?.4:0))
  const rpm=airborne?10900+470*speed:Math.max(1820+limit(v/7)*2400+1000*load,v*273)
  const flutter=.009*Math.sin(18*t)+.006*Math.sin(41*t)+noise()*(airborne?.042:.021)
  set(motor.playbackRate,rpm/6000*(1+flutter),airborne?.095:.071)
  set(pipe.gain,crashed?.045:(.127+.096*speed+.15*load)*(airborne?.75:1))
  set(pipe.frequency,450+670*speed+850*load)
  set(intake.frequency,730+620*speed)
  set(intake.gain,crashed?0:.055+.17*load+.05*speed)
  const contact=!airborne&&!crashed
  const slide=limit(Math.abs(car.u||0)/13)
  const scrub=car.slip?1:car.drift?.65+.35*slide:limit(-accel/42)*.75+slide*.17
  set(road.gain,contact?.18*speed:0,.023)
  set(road.frequency,170+180*speed)
  set(tyres.frequency,710+470*speed+300*slide+noise()*85,.025)
  set(tyres.gain,contact?.54*scrub*speed:0,.024)
  const spin=limit(Math.hypot(car.spinF||0,car.spinR||0)/430,1.4)
  const tumble=spin*(1+.45*Math.sin(((car.flip||0)+(car.roll||0))*Math.PI/90))
  set(wind.frequency,300+510*speed+(airborne?210*tumble:0),.07)
  set(wind.gain,.127*speed*speed+(airborne?.103+.07*tumble:0),.07)

  if(crashed&&!previous?.crashed)play('crash')
  else if(hit&&!previous?.hit)play('bump')
  if(airborne&&!previous?.airborne)play('lip')
  if(car.land>0&&!previous?.land)play('land')
  if(car.cool>4.5&&!(previous?.cool>0))play('push')
  // A rush of compressed air opens into a steadier hiss for as long as
  // boost is active. An extended trick reward can also trigger the surge.
  if(boosted&&(!previous?.boost||car.boost>previous.boost+.35)){
   play('boost')
   jet.frequency.setValueAtTime(400,t)
   jet.gain.setValueAtTime(.34,t)
  }
  set(jet.frequency,1000+speed*1300,.17)
  set(jet.gain,boosted?.125:0,boosted?.21:.065)
  previous={t,v,airborne,crashed,hit,boost:car.boost,land:car.land,cool:car.cool}
 }
 return {drive,quiet}
}

export function unlock(){
 try{
  if(!audio||audio.state==='closed'){
   audio=new AudioContext()
   mixer=createMixer(audio)
  }
  audio.resume().catch(()=>{})
 }catch{/* A browser without audio support can still race. */}
}
export function toggle(){
 enabled=!enabled
 if(enabled)unlock()
 else mixer?.quiet()
 return enabled
}
export const isOn=()=>enabled
export function sound(car,cars,length){
 driving=!!car
 if(!mixer)return
 if(!car||!enabled||globalThis.document?.hidden)mixer.quiet()
 else if(audio.state!=='suspended')mixer.drive(car,cars,length)
}
if(globalThis.document?.addEventListener){
 // Rejoining with a saved seat bypasses the initial join button. Unlock
 // on the first driving input in browsers that require a user gesture.
 const restore=()=>{
  if(driving&&enabled&&audio?.state!=='running')unlock()
 }
 document.addEventListener('keydown',restore)
 document.addEventListener('pointerdown',restore)
 // Animation frames may stop before the game can mute the last frame.
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
   mixer?.quiet()
   setTimeout(()=>{
    if(document.hidden&&audio?.state==='running')audio.suspend().catch(()=>{})
   },80)
  }else if(enabled&&audio)audio.resume().catch(()=>{})
 })
}
