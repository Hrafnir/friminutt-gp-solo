import {clamp,gap} from './race.js'

// Give each robot a reaction time. Its held keys stay out of the kart state.
const controls=new WeakMap()
export function botKey(c,track,t){
 if(c.wait>0||c.fall>0||c.crash>0)return 0
 if(c.jump>0){
  // Rivals also have to release the gas before a flip and time their
  // air brake. They can miss a landing, and never write to the kart.
  controls.delete(c)
  const end=track.frame(c.s+Math.max(20,(c.flight-c.airtime)*c.v),c.x*.55)
  const here=track.frame(c.s,c.x),dx=end.x-here.x,dz=end.z-here.z
  const diff=Math.atan2(dx*here.rx+dz*here.rz,dx*here.rz-dz*here.rx)-c.heading-c.turn*.025
  const steer=diff>.04?2:diff<-.04?1:0
  const style=(c.id+Math.round((t-c.airtime)*.2))%7
  if(c.targetRoll){
   if(c.airtime<.25+style*.08)return steer
   const error=c.targetRoll+(style-3)*4-c.roll-c.spinR*.13
   return steer|(error>2?64:error< -2?128:0)
  }
  if(!style||c.airtime<.16)return steer
  const roll=style%2,twice=style>=5&&c.flight>2.28
  const angle=Math.abs(roll?c.roll:c.flip)
  const aim=(twice?720:360)-18+(c.id%5-2)*5
  const trick=roll?(style===3?64:128):(style===2?4:16)
  return steer|(angle<aim?trick:8)
 }
 const last=controls.get(c)
 if(last&&t>=last.time&&t<last.next)return last.key
 const skill=(c.id*7%11)/10
 const ahead=9+c.v*(.13+.22*skill)
 const turnIn=track.frame(c.s+ahead*.48).k
 let line=(5.6-2.5*skill)*Math.sin(c.id*5+t*(.64+skill*.22))
 let runUp=false,boostNow=false
 for(const pad of track.pads){
  const distance=gap(pad.s,c.s,track.len)
  if((pad.boostGap||pad.targetRoll)&&distance>0&&distance<=pad.chargeAt){
   line*=.28
   runUp=true
   boostNow=!!pad.boostGap&&distance<pad.armAt-4&&!c.boostGap&&!c.boost&&!(c.lock&16)
   break
  }
  if(distance>0&&distance<15+skill*22&&Math.sin(c.id*1.35+pad.s)<skill-.42){
   line=pad.x
   break
  }
 }

 // Aim down the chosen line in world space. A robot can only turn by
 // pressing left or right, exactly like a player on the same road.
 const target=track.frame(c.s+ahead,line),here=track.frame(c.s,c.x)
 const dx=target.x-here.x,dz=target.z-here.z
 const bearing=Math.atan2(dx*here.rx+dz*here.rz,dx*here.rz-dz*here.rx)
 const error=bearing-c.heading-c.turn*.045
 const slack=.028+.067*(1-skill)
 let key=error>slack?2:error< -slack?1:0

 // Brake into tight turns. Skilled bots can also drift and boost on exit.
 const sharp=Math.max(Math.abs(turnIn),Math.abs(target.k))
 const limit=17+6*skill+10*clamp(1.45-sharp*55,0,1)
 if(boostNow)key|=16
 else if(c.v>limit&&(c.v*sharp>1.35||!c.boost))key|=4
 else if(skill>.35&&Math.abs(turnIn)>.018){
  const slide=c.driftDir?c.driftDir*turnIn>0&&error*c.driftDir>-.11:key&&error*turnIn>0
  if(slide)key|=8
 }else if(!runUp&&c.energy>80-skill*32&&sharp<.01&&Math.abs(c.heading)<.25)key|=16
 if(t>6&&c.energy>38&&Math.cos(c.id*9+t*(.65+skill*.12))>.987)key|=32
 controls.set(c,{key,time:t,next:t+.25-skill*.13})
 return key
}
