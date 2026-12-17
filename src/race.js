import {crossGate,waitAtGate} from './quiz.js'
import {clamp,gap,HALF,course,tracks,mod,rampHeight} from './tracks.js'
import {neutral,takeOff,rotateTrick,touchDown,recover,trickFields} from './tricks.js'
export {clamp,gap,HALF,course,tracks,mod,rampHeight}
export {botKey} from './bot.js'
export const colors=['#ff802a','#23dbcf','#ff4779','#ffdc43','#829aff','#8ee044','#e585ff','#45c4ff','#ff694f','#b9f848','#bb9bff','#ffaf3c','#73e4b0','#ff81c2','#58a1ff','#e5cf91','#ff5815','#10c9ac','#ff5270','#88e7ff','#eb94e9','#bfdb55','#ffaa81','#b0bbff','#75ef85','#ffbb1b','#c3ebf2','#ff9bad','#6ddacf','#ff99fc']
export const tint=id=>colors[(id-1)%colors.length]
export const clock=t=>[Math.floor(Math.max(0,t)/60),Math.floor(Math.max(0,t)%60)].map(n=>('0'+n).slice(-2)).join(':')
export const bits={ArrowLeft:1,KeyA:1,ArrowRight:2,KeyD:2,ArrowDown:4,KeyS:4,Space:8,ArrowUp:16,KeyW:16,ShiftLeft:32,ShiftRight:32,KeyQ:64,KeyE:128}
export const controlMask=Object.values(bits).reduce((a,b)=>a|b,0)
export const boostCost=30,pushCost=15,pushRadius=14,pushCooldown=5,pushDelay=2
export const fallDuration=2
export function obstacle(track,h,t){
 const phase=t*(track.index===1?1.65:.93)+h.i*9
 if(track.index===0)return {x:Math.sin(phase)*6.4,y:.6,r:3.65}
 if(track.index===1)return {x:Math.sin(phase)*8,y:2+Math.abs(Math.sin(phase*1.45))*4,r:2.55}
 return {x:(h.i%3-1)*5,y:0,r:4.2}
}
export function spawn(ids,round=0,withQuiz=false){
 return ids.map((id,i)=>{
  const cell=(i+round*7)%ids.length, row=Math.floor(cell/5)
  return {id,s:-row*4.7,x:((cell%5)-2)*3.9,v:0,u:0,energy:35,boost:0,hit:0,cool:0,drift:0,jump:0,slip:0,draft:0,turn:0,active:false,heading:0,vy:0,driftDir:0,land:0,quiz:withQuiz?0:-1,wait:0,merge:0,fall:0,fallHeight:0,finish:0,...neutral}
 })
}
// Keep the learner on a straight approach to the first jump, even when
// grid positions rotate between races. Only used against robots.
export function practiceGrid(ids,round,withQuiz){
 const cars=spawn(ids,round,withQuiz)
 const other=cars.find(c=>c.s===cars[0].s&&!c.x)
 if(other)other.x=cars[0].x
 cars[0].x=0
 return cars
}
export const jumpY=c=>Math.max(0,c.jump)
// A steeper descent can otherwise leave a boosted kart floating over the
// following bend. Use stronger downforce at the top end of the speed range.
export const gravity=v=>31+Math.max(0,v-30)*.70
export const driftLevel=charge=>charge>=1.55?3:charge>=.98?2:charge>=.46?1:0
export const ranking=cars=>cars.slice().sort((a,b)=>{
 if(a.finish||b.finish)return (a.finish||Infinity)-(b.finish||Infinity)||a.id-b.id
 return Number(b.active)-Number(a.active)||b.s-a.s||a.id-b.id
})
// Crossing the centre past the painted edge means more than half is outside.
// Keep s (including completed laps) and x fixed for the renderer.
function fellOff(c){
 if(Math.abs(c.x)<=HALF)return false
 Object.assign(c,neutral,{fall:fallDuration,fallHeight:c.jump,v:0,u:0,vy:0,jump:0,land:0,
  turn:0,heading:0,boost:0,draft:0,drift:0,driftDir:0,hit:0,slip:0,merge:0})
 return true
}
const ghost=c=>c.finish>0||c.wait>0||c.fall>0||c.merge>0||c.crash>0
// Used by both the proximity indicator and the authoritative race. The
// input map can already include a new driver before that driver's first tick.
export function pushTargets(c,cars,length,controls){
 return cars.filter(o=>{
  if(o===c||o.hit>0||o.jump>0||ghost(o))return false
  if(controls?controls[o.id]==null:!o.active)return false
  const d=gap(o.s,c.s,length)
  return d*d+(o.x-c.x)**2<=pushRadius**2
 })
}
// The track frame is only a coordinate system. Moving between frames must
// preserve the kart's compass bearing, including when crossing the lap seam.
export function changeFrame(heading,from,to){
 const delta=Math.atan2(from.rx*to.rz-from.rz*to.rx,from.rx*to.rx+from.rz*to.rz)
 const angle=heading-delta
 return angle>Math.PI?angle-2*Math.PI:angle< -Math.PI?angle+2*Math.PI:angle
}
// Project a horizontal, world-space displacement back onto the road. The
// side coordinate measures distance from its centre, not a steering target.
function travel(c,track,road,dt,angle,kick,air){
 const d=c.v*dt/Math.hypot(1,air?0:road.grade)
 const forward=d*Math.cos(angle),right=d*Math.sin(angle)+kick*dt
 const x=road.x+road.rz*forward+road.rx*right
 const z=road.z-road.rx*forward+road.rz*right
 let ds=forward/Math.max(.38,1-road.k*c.x)
 let f=track.frame(c.s+ds)
 ds+=((x-f.x)*f.rz-(z-f.z)*f.rx)/Math.max(.38,1-f.k*c.x)
 f=track.frame(c.s+ds)
 c.x=((x-f.x)*f.rx+(z-f.z)*f.rz)/(f.rx*f.rx+f.rz*f.rz)
 c.heading=changeFrame(c.heading,road,f)
 c.u=c.v*Math.sin(c.heading)+kick
 return ds
}
export function raceStep(cars,track,t,dt,controls,authoritative=true,laps=0) {
 const L=track.len
 for(const c of cars){
  if(c.finish)continue
  if(c.crash>0){recover(c,dt);continue}
  if(c.award>0){
   c.award=Math.max(0,c.award-dt)
   if(!c.award)c.flip=c.roll=c.reward=0
  }
  if(c.fall>0){
   c.fall-=dt
   c.cool=Math.max(0,c.cool-dt)
   if(c.fall<1e-8){
    // Falling sideways into a gap also needs a solid road on recovery.
    const pad=track.gapAt?.(c.s)
    if(pad)c.s+=gap(pad.s,c.s,L)+pad.boostGap+4
    Object.assign(c,{fall:0,fallHeight:0,boostGap:0,x:0,v:pad?10:20,merge:1})
   }
   continue
  }
  if(c.wait>0){
   if(authoritative)waitAtGate(c,dt)
   continue
  }
  if(fellOff(c))continue
  if(c.merge>0)c.merge=Math.max(0,c.merge-dt)
  const raw=controls[c.id]
  // A held ground boost or brake cannot start a flip on takeoff. Holding
  // a flip on landing must not silently spend the driver's boost either.
  c.lock&=raw
  const key=raw==null?null:raw&~c.lock
  c.heading??=0;c.land??=0;c.vy??=0;c.driftDir??=0;c.fall??=0;c.merge??=0
  if(key==null&&!c.jump){c.v=Math.max(0,c.v-32*dt);c.u=0;continue}
  if(key!=null)c.active=true
  const steer=Number(!!(key&2))-Number(!!(key&1))
  const road=track.frame(c.s,c.x),air=c.jump>0,brake=!air&&!!(key&4)
  if(!air&&!c.award)c.targetRoll=0
  // The run-up guarantees fuel for one boost, never the boost itself.
  // Latch a boost used in the marked zone even if a rival slows us down.
  const approach=!air&&track.gaps?.find(p=>{
   const d=gap(p.s,c.s,L)
   return d>=0&&d<=p.chargeAt
  })
  if(!air&&!approach)c.boostGap=0
  if(approach&&!c.boostGap&&!c.boost)c.energy=Math.max(c.energy,boostCost)
  const bend=road.k*.64+track.frame(c.s+Math.min(8,c.v*.24)).k*.36
  for(const k of ['boost','hit','cool','land','slip'])c[k]=Math.max(0,c[k]-dt)
  // One purchase per press, including when a key is held across a cooldown.
  // In the air the same up key still controls continuous rotation.
  if(!air)c.lock|=key&(16|32)
  if(!air&&key&16&&c.energy>=boostCost&&!c.boost){c.boost=1.45;c.energy-=boostCost}
  if(!air&&key&32&&!c.cool&&c.energy>=pushCost&&t>=pushDelay&&!c.merge){
   const targets=pushTargets(c,cars,L,controls)
   if(targets.length){
    c.cool=pushCooldown;c.energy-=pushCost
    for(const o of targets){
     o.v*=.77;o.hit=.68
     o.u=o.v*Math.sin(o.heading)+16*Math.sign(o.x-c.x||o.id-c.id)
    }
   }
  }
  c.draft=0
  for(const o of cars){
   if(o===c||!o.active||o.v<12||ghost(o)||c.merge>0)continue
   const d=gap(o.s,c.s,L),dx=c.x-o.x
   if(d>1&&d<(o.boost?26:14)&&Math.abs(dx)<2.65)c.draft=Math.max(c.draft,o.boost?2:1)
   if(Math.abs(d)<2.9&&Math.abs(dx)<2.25&&!o.jump&&!c.jump&&t>2){
    c.u+=(Math.sign(dx||c.id-o.id))*(2.25-Math.abs(dx))*18*dt
   }
  }
  // A drift remembers the rear slide, but the driver still controls yaw.
  if(key&8&&c.v>13&&!air&&!brake&&!c.hit&&!c.slip){
   if(!c.driftDir&&steer)c.driftDir=steer
   if(c.driftDir)c.drift=Math.min(1.8,c.drift+dt*clamp(.3+bend*c.driftDir*46,.10,1.3))
  }else{
   if(!(key&8)&&!c.hit&&!brake)c.boost=Math.max(c.boost,[0,.54,.94,1.38][driftLevel(c.drift)])
   c.drift=0;c.driftDir=0
  }
  const slide=c.driftDir,axis=slide&&steer===-slide?steer*.64:steer
  c.energy=Math.min(100,c.energy+(1.5+c.draft*7+(slide?6:0))*dt)
  // Only the steering keys can turn a moving kart. The rack softens
  // keyboard taps, and unwinds visually when the driver releases the key.
  const atSpeed=clamp(c.v/32,0,1.3),grip=c.slip?.43:air?.38:1
  c.turn+=(axis-c.turn)*(1-Math.exp(-dt*(axis*c.turn<0?26:axis?17:22)))
  const wheel=steer?steer*Math.max(0,steer*c.turn):0
  const rotation=wheel*(slide?1.68:1.65-.27*atSpeed)*(brake?1.14:1)*clamp(c.v/9,0,1)*grip*dt
  const kick=(c.u-c.v*Math.sin(c.heading))*Math.exp(-dt*(slide?5:10)*grip)
  c.heading+=rotation
  const drag=slide?1.6:Math.abs(c.turn)*1.35
  const downhill=clamp(-road.grade*15,-4.5,6)
  const maxSpeed=brake?7:(c.boost?44:32)+c.draft*2+downhill-drag
  if(!air){
   const accel=(c.boost?37:18-6*atSpeed)+downhill*.94
   c.v+=clamp(maxSpeed-c.v,-dt*(brake?37:10),dt*accel)
  }
  const ds=travel(c,track,road,dt,c.heading-rotation*.5,kick,air)
  if(fellOff(c))continue
  if(approach&&c.boost&&gap(approach.s,c.s,L)<=approach.armAt)c.boostGap=approach.boostGap
  const landing=track.frame(c.s+ds,c.x)
  if(air){
   const g=gravity(c.v)
   c.jump=Math.max(0,road.y+c.jump+(c.vy-g*dt*.5)*dt-landing.y)
   c.vy-=g*dt
   rotateTrick(c,key,dt)
  }
  // Only solid deck can catch a landing. Also catch a kart pushed or
  // driven backwards over the far edge, without awarding a trick.
  if(c.jump<1e-7&&track.gaps?.length){
   const hole=track.gapAt(air?c.s+ds:c.s)
   if(hole){
    if(air)c.s+=ds
    Object.assign(c,neutral,{boostGap:hole.boostGap,fall:fallDuration,fallHeight:0,v:0,u:0,vy:0,jump:0,land:0,
     turn:0,heading:0,boost:0,draft:0,drift:0,driftDir:0,hit:0,slip:0,merge:0})
    continue
   }
  }
  if(air&&c.jump<1e-7){
   touchDown(c,raw)
   if(c.crash){c.s+=ds;continue}
  }
  if(!air)for(const p of track.pads){
   const d=gap(p.s,c.s,L)
   if(d>=0&&d<ds&&(p.width===2*HALF||Math.abs(c.x-p.x)<(p.jump?p.width/2:2.95))){
    if(p.jump){
     // The ramp gives slow karts enough lift. It never changes direction.
     c.v=p.boostGap?(c.boostGap||c.boost?38:clamp(c.v,26,32)):clamp(c.v,26,38)
     c.u=c.v*Math.sin(c.heading)
     const target=track.frame(c.s+ds+c.v*p.flight,c.x)
     takeOff(c,p,landing,target,raw,gravity(c.v))
    }else{
     c.boost=Math.max(c.boost,1.06);c.energy=Math.min(100,c.energy+13)
    }
   }
  }
  if(!c.hit&&!c.merge&&jumpY(c)<1.3)for(const h of track.hazards){
   const dist=Math.abs(gap(h.s,c.s,L))
   if(dist>(track.index===2?4.5:track.index===0?1.6:2.55))continue
   const obs=obstacle(track,h,t)
   if(obs.y<3.35+jumpY(c)&&Math.abs(c.x-obs.x)<obs.r){
    c.hit=.72;c.boost=0;c.v*=track.index===2?.82:.68
    if(track.index===2)c.slip=.86
    c.u+=Math.sign(c.x-obs.x||1)*6
   }
  }
  c.s+=ds
  if(authoritative&&laps>0&&ds>0&&c.s>=L*laps){
   // Interpolate within this 60 Hz step, so order is independent of grid ID.
   const finish=t+dt*clamp(1-(c.s-L*laps)/ds,0,1)
   Object.assign(c,neutral,{finish:Math.max(.000001,finish),s:L*laps,v:0,u:0,vy:0,
    jump:0,land:0,boost:0,drift:0,driftDir:0,turn:0,hit:0,draft:0,slip:0})
   continue
  }
  if(authoritative&&c.quiz>=0&&!c.jump){
   crossGate(c,L)
   if(c.wait>0)c.heading=changeFrame(c.heading,landing,track.frame(c.s))
  }
 }
 // Resolve the smaller penetration first. Always yield to the leading axle.
 for(let pass=0;pass<3;pass++)for(let i=0;i<cars.length;i++){
  const a=cars[i]
  if(controls[a.id]==null||a.jump>0||ghost(a))continue
  for(let j=i+1;j<cars.length;j++){
   const b=cars[j]
   if(controls[b.id]==null||b.jump>0||ghost(b))continue
   const dx=b.x-a.x,side=2.76-Math.abs(dx)
   if(side<=0)continue
   const ds=gap(b.s,a.s,L),depth=3.65-Math.abs(ds)
   if(depth<=0)continue
   const front=ds>0?b:a,rear=ds>0?a:b
   if(side<depth&&Math.abs(dx)>.45){
    const dir=Math.sign(dx)
    a.x-=dir*side*.5;b.x+=dir*side*.5
    const impulse=Math.max(0,(a.u-b.u)*dir)*.54
    a.u-=dir*impulse;b.u+=dir*impulse
    fellOff(b)
    if(fellOff(a))break
   }else{
    const before=track.frame(rear.s)
    rear.s-=depth
    rear.heading=changeFrame(rear.heading,before,track.frame(rear.s))
    rear.v=Math.min(rear.v,front.v+.15)
   }
  }
 }
}
export function score(cars,previous={},bonus=false){
 const order=ranking(cars)
 const totals={...previous}
 const result=order.map((car,i)=>{
  const gained=!car.active||bonus?0:Math.max(25,order.length)-i+([5,3,2][i]||0)
  const id=car.id
  totals[id]=(previous[id]||0)+gained
  return {id,gained,dist:Math.round(car.s),active:car.active,finish:car.finish||0}
 })
 // Ties go to the highest finisher in the most recent championship race.
 const podium=result.map(c=>c.id).sort((a,b)=>totals[b]-totals[a])
 return {totals,result,podium}
}
export const fields=['id','s','x','v','u','energy','boost','hit','cool','drift','jump','slip','draft','turn','active','heading','vy','driftDir','land']
const quizFields=[...fields,'quiz','wait']
const fallFields=[...quizFields,'fall','fallHeight','merge']
const extended=[...fallFields,...trickFields]
const complete=[...extended,'finish']
export const frameLengths=[15,fields.length,quizFields.length,fallFields.length,extended.length,complete.length]
// Preserve the compact ground frame. Only jumping, recovering or recently
// landed karts need the extra values, all in the same signed broadcast.
function packetFields(c){
 if(c.finish)return complete
 if(c.jump>0||c.boostGap||c.crash>0||c.award>0||c.lock)return extended
 if(c.fall>0||c.merge>0)return fallFields
 return c.quiz>=0?quizFields:fields
}
const scale=k=>k==='finish'?1000000:100
export const pack=cars=>cars.map(c=>packetFields(c).map(k=>Math.round((c[k]??(k==='quiz'?-1:0))*scale(k))))
export const unpack=rows=>rows.map(row=>Object.fromEntries(complete.map((k,i)=>[k,(row[i]??(k==='quiz'?-100:0))/scale(k)])))
