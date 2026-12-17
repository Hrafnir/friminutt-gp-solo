// All angles are unwrapped degrees in the kart's frame, relative to the
// normal wheels-down pose. Neither axis changes the player's travel heading.
const rad=Math.PI/180
export const crashTime=1.4
export const rollTolerance=24
export const trickFields=['flip','roll','spinF','spinR','airtime','flight','crash','award','reward','lock','targetRoll','boostGap']
export const neutral=Object.fromEntries(trickFields.map(k=>[k,0]))
const shared=4|8|16|32
const named=(n,word)=>n>2?n+' × '+word:n===2?'Dobbel '+word:word

export function evaluateTrick(c){
 const f=c.flip||0,r=c.roll||0,target=c.targetRoll||0
 // Dot the rotated up axis with the track normal. Two half turns are a
 // legitimate wheels-down landing (a half twist), even on a banked curve.
 const dot=Math.cos(f*rad)*Math.cos(r*rad)*Math.cos(target*rad)+Math.sin(r*rad)*Math.sin(target*rad)
 const tilt=Math.acos(Math.max(-1,Math.min(1,dot)))/rad
 const safe=tilt<=(target?rollTolerance:40)+.00001,perfect=tilt<=(target?9:13)+.00001
 const half=Math.cos(f*rad)<0&&Math.cos(r*rad)<0
 const count=a=>Math.max(0,Math.round((Math.abs(a)-(half?180:0))/360))
 const flips=count(f),rolls=count(r),turns=flips+rolls+Number(half)
 const mixed=!!(flips&&rolls||half)
 const moves=[]
 if(flips)moves.push(named(flips,f>0?'baklengssalto':'forlengssalto'))
 if(rolls)moves.push(named(rolls,'rull '+(r>0?'venstre':'høyre')))
 if(half)moves.push('halvskru')
 if(target)moves.push('skrålanding')
 const label=moves.join(' + ')
 const base=turns?1.2+.85*(turns-1)+(mixed?.65:0):0
 const reward=(turns||target)&&safe?Math.min(4,Math.round((base+(target?.6:0)+(perfect?.45:0))*100)/100):0
 return {tilt,safe,perfect,flips,rolls,reward,name:label.charAt(0).toUpperCase()+label.slice(1)}
}

export function takeOff(c,pad,ground,landing,key,gravity){
 // Solve the vertical launch speed for a ballistic arc through the landing
 // slope. The actual collision uses the road at each step, not a timer.
 Object.assign(c,neutral,{lock:key&shared,flight:pad.flight,jump:pad.height,land:0,
  targetRoll:pad.targetRoll||0,boostGap:pad.boostGap||0})
 c.vy=(landing.y-ground.y-c.jump)/pad.flight+gravity*pad.flight/2
 c.drift=0;c.driftDir=0
}

// Exact integration for a constant input during dt. Releasing the keys
// leaves momentum. Space increases damping, never picks a landing angle.
export function rotateTrick(c,key,dt){
 const f=Number(!!(key&4))-Number(!!(key&16))
 const r=Number(!!(key&64))-Number(!!(key&128))
 const brake=!!(key&8),power=brake?0:f&&r?.74:1
 const tau=brake?.036:.10
 const rate=(a,w,target)=>{
  const drag=target?tau:brake?tau:.132,old=c[w]
  c[w]=target+(old-target)*Math.exp(-dt/drag)
  c[a]+=target*dt+(old-c[w])*drag
  if(Math.abs(c[w])<.02)c[w]=0
 }
 rate('flip','spinF',f*378*power)
 // Precision roll on twisted landings. Releasing after half a second
 // yields about 45 degrees. Neither release nor braking chooses an angle.
 rate('roll','spinR',r*(c.targetRoll?86:432)*power)
 c.airtime+=dt
}

export function touchDown(c,key){
 const {safe,reward}=evaluateTrick(c)
 c.boostGap=0
 c.jump=0;c.vy=0;c.spinF=0;c.spinR=0;c.airtime=0;c.flight=0
 c.lock=key&shared
 if(!safe){
  Object.assign(c,{crash:crashTime,land:0,v:0,u:0,turn:0,boost:0,hit:0,slip:0,draft:0,merge:0})
 }else{
  c.land=.28
  if(reward){
   c.reward=reward
   c.award=1.8
   c.boost+=reward
   // Keep the immediate speed reward and bank fuel for later actions.
   c.energy=Math.min(100,c.energy+Math.round(reward*10))
  }else c.flip=c.roll=0
 }
}

export function recover(c,dt){
 c.crash=Math.max(0,c.crash-dt)
 c.cool=Math.max(0,c.cool-dt)
 if(c.crash<1e-8){
  // Keep the spot and direction of travel. The wheels recover at low
  // speed and briefly allow other racers to pass through the kart.
  c.crash=0;c.flip=c.roll=c.targetRoll=0;c.v=14;c.u=c.v*Math.sin(c.heading);c.merge=.9
 }
}
