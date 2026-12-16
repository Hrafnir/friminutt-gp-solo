let audio,gain,engine,filter,tire,rubber,wind,impact,enabled=true
let wasHit=false,wasLanding=false
export function unlock(){
 try{
  if(!audio){
   audio=new AudioContext()
   gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination)
   filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=380;filter.connect(gain)
   engine=audio.createOscillator();engine.type='sawtooth';engine.connect(filter);engine.start()
   const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
   const samples=noise.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   const friction=audio.createBufferSource();friction.buffer=noise;friction.loop=true
   const noiseBand=(frequency,q)=>{
    const band=audio.createBiquadFilter(),level=audio.createGain()
    band.type='bandpass';band.Q.value=q;band.frequency.value=frequency
    level.gain.value=0;friction.connect(band);band.connect(level);level.connect(audio.destination)
    return {level,band}
   }
   const tyres=noiseBand(980,2.9)
   tire=tyres.level;rubber=tyres.band
   wind=noiseBand(530,.48).level
   impact=noiseBand(146,.68).level
   friction.start()
  }
  audio.resume().catch(()=>{})
 }catch{}
}
export function toggle(){enabled=!enabled;unlock();return enabled}
export const isOn=()=>enabled
export function sound(car){
 if(!gain||!impact)return
 const t=audio.currentTime
 const set=(p,v,tau=.045)=>p.setTargetAtTime(v,t,tau)
 if(!car||!enabled){
  for(const g of [gain,tire,wind,impact]){g.gain.cancelScheduledValues(t);set(g.gain,0,.018)}
  wasHit=wasLanding=false
  return
 }
 const speed=car.v/44,sliding=Math.abs(car.u)/14
 set(gain.gain,car.crash?.012:car.jump?.023:.047+.016*speed)
 set(tire.gain,car.jump?0:car.slip?.077:car.drift?.095+.04*sliding:.014*sliding)
 set(rubber.frequency,590+510*speed+530*sliding,.065)
 const spin=Math.hypot(car.spinF,car.spinR)/430
 set(wind.gain,.029*speed*speed+(car.boost?.033:0)+(car.jump?.021+.037*spin+.001*car.jump:0),.08)
 const landing=car.land>.16,hit=car.hit>0||car.crash>0
 if((landing&&!wasLanding)||(hit&&!wasHit)){
  impact.gain.cancelScheduledValues(t)
  impact.gain.setValueAtTime(car.crash?.68:landing?.48:.33,t)
  set(impact.gain,0,car.crash?.16:landing?.04:.064)
 }
 wasHit=hit;wasLanding=landing
 set(engine.frequency,42+car.v*2.4+(car.v%12)*2.7+2*Math.sin(t*33)+(car.jump?18:0),.056)
 set(filter.frequency,185+car.v*12+(car.boost?220:0),.04)
}
