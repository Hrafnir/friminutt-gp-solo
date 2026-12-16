import {CatmullRomCurve3,Vector3} from 'three'
import {crossGate,waitAtGate} from './quiz.js'
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const mod=(v,l)=>(v%l+l)%l
export const tracks=[
 {name:'Pult til pult',place:'Klasserommet',desc:'Ta sats på linjalen. Se opp for rullende blyanter!',color:'#ff882e',
  points:[[0,93],[104,93],[153,60],[157,9],[121,-22],[63,-16],[34,-52],[0,-103],[-86,-104],[-145,-70],[-142,-8],[-88,14],[-96,67],[-72,93]]},
 {name:'Dødball deluxe',place:'Gymsalen',desc:'Smyg deg gjennom svingene og unngå basketballene.',color:'#38e5d2',
  points:[[0,108],[120,108],[166,61],[162,-59],[124,-102],[81,-84],[58,-10],[15,2],[-24,-76],[-62,-112],[-135,-97],[-171,-46],[-144,10],[-58,34],[-65,92]]},
 {name:'Siste friminutt',place:'Skolegården',desc:'Finn tørre spor og fly over vanndammene.',color:'#b39bff',
  points:[[0,110],[94,110],[152,78],[169,16],[112,-17],[148,-83],[74,-120],[29,-90],[0,-37],[-39,-35],[-99,-102],[-170,-82],[-185,-22],[-145,22],[-70,38],[-55,96]]}
]
export const colors=['#ff802a','#23dbcf','#ff4779','#ffdc43','#829aff','#8ee044','#e585ff','#45c4ff','#ff694f','#b9f848','#bb9bff','#ffaf3c','#73e4b0','#ff81c2','#58a1ff','#e5cf91','#ff5815','#10c9ac','#ff5270','#88e7ff','#eb94e9','#bfdb55','#ffaa81','#b0bbff','#75ef85','#ffbb1b','#c3ebf2','#ff9bad','#6ddacf','#ff99fc']
export const tint=id=>colors[(id-1)%colors.length]
export const clock=t=>[Math.floor(Math.max(0,t)/60),Math.floor(Math.max(0,t)%60)].map(n=>('0'+n).slice(-2)).join(':')
export const bits={ArrowLeft:1,KeyA:1,ArrowRight:2,KeyD:2,ArrowDown:4,KeyS:4,Space:8,ArrowUp:16,KeyW:16,ShiftLeft:32,ShiftRight:32}
export const HALF=10.5
export const fallDuration=2
// Distances are fractions of the horizontal lap. Flat grid, two landmarks
// and a lower roller on each course. Half cosines give level crests.
const profiles=[
 [[0,3],[.031,3],[.158,22],[.285,4],[.376,11],[.45,4],[.59,29],[.714,3],[.79,9],[.88,3],[1,3]],
 [[0,3],[.031,3],[.141,16],[.2,5],[.302,31],[.415,3],[.498,13],[.583,4],[.704,25],[.829,3],[1,3]],
 [[0,3],[.027,3],[.183,36],[.3,6],[.383,19],[.47,3],[.615,34],[.751,3],[.83,15],[.94,3],[1,3]]
]
function heightAt(index,r){
 const nodes=profiles[index]
 for(let i=1;i<nodes.length;i++){
  const [right,b]=nodes[i]
  if(r>right)continue
  const [left,a]=nodes[i-1]
  return a+(b-a)*(.5-.5*Math.cos(Math.PI*(r-left)/(right-left)))
 }
 return nodes[0][1]
}
const cache=[]
export function course(index) {
 if(cache[index])return cache[index]
 const config=tracks[index]
 let nodes=config.points.map(([x,z])=>new Vector3(x,0,z))
 for(let pass=0;pass<2;pass++)nodes=nodes.flatMap((a,i)=>{
  const b=nodes[(i+1)%nodes.length]
  return [a.clone().lerp(b,.25),a.clone().lerp(b,.75)]
 })
 // Keep the grid on the straight, before the first corner.
 nodes.unshift(...nodes.splice(-2))
 const line=new CatmullRomCurve3(nodes,true,'centripetal')
 line.arcLengthDivisions=2048
 const len=line.getLength(),N=Math.ceil(len*2),p=line.getSpacedPoints(N)
 const at=i=>p[mod(i,N)]
 const table=p.map((v,i)=>{
  const tangent=at(i+2).clone().sub(at(i-2)).normalize()
  const a=at(i-8),b=at(i+8)
  return {x:v.x,z:v.z,rx:-tangent.z,rz:tangent.x,k:((a.x+b.x-2*v.x)*-tangent.z+(a.z+b.z-2*v.z)*tangent.x)/16}
 })
 const peakPositions=[[.158,.59],[.302,.704],[.183,.615]][index]
 const peaks=peakPositions.map(r=>r*len)
 // Bank towards the apex. Spread transitions over several car lengths so
 // the outside rail and the driver's horizon don't snap at an S-bend.
 const sample=i=>table[mod(i,N)]
 for(const [i,v] of table.entries()){
  v.y=heightAt(index,i/N)
  let curve=0
  for(let j=-36;j<=36;j+=2)curve+=sample(i+j).k*(38-Math.abs(j))
  v.bank=-Math.tanh(curve/722*36)*[.14,.20,.22][index]
 }
 for(const [i,v] of table.entries()){
  v.grade=(sample(i+3).y-sample(i-3).y)*N/(6*len)
  v.twist=(sample(i+3).bank-sample(i-3).bank)*N/(6*len)
 }
 function frame(d,x=0) {
  const q=mod(d,len)*N/len,i=Math.min(N-1,Math.floor(q)),a=table[i],b=table[i+1],f=q-i
  const rx=a.rx+(b.rx-a.rx)*f,rz=a.rz+(b.rz-a.rz)*f
  const k=a.k+(b.k-a.k)*f,bank=a.bank+(b.bank-a.bank)*f
  const grade=(a.grade+(b.grade-a.grade)*f+x*(a.twist+(b.twist-a.twist)*f))/Math.max(.55,1-k*x)
  return {x:a.x+(b.x-a.x)*f+x*rx,z:a.z+(b.z-a.z)*f+x*rz,y:a.y+(b.y-a.y)*f+bank*x,rx,rz,k,bank,grade}
 }
 const pads=[[.065,.157,.295,.415,.507,.588,.744,.927],
  [.067,.139,.235,.301,.459,.59,.702,.838],
  [.064,.181,.311,.382,.507,.613,.763,.828]][index].map((r,i)=>({
   s:r*len,x:[-4,3,0,-4,5,-3,4,0][(i+index)%8],jump:[[1,5],[1,3,6],[1,3,5,7]][index].includes(i)
  }))
 const hazards=[[.106,.251,.357,.478,.681,.777,.871],[.104,.207,.385,.511,.647,.792,.888],[.116,.264,.344,.454,.553,.704,.907]][index].map((r,i)=>({s:r*len,i}))
 return cache[index]={...config,index,line,len,frame,pads,hazards,peaks}
}
export function obstacle(track,h,t){
 const phase=t*(track.index===1?1.65:.93)+h.i*9
 if(track.index===0)return {x:Math.sin(phase)*6.4,y:.6,r:3.65}
 if(track.index===1)return {x:Math.sin(phase)*8,y:2+Math.abs(Math.sin(phase*1.45))*4,r:2.55}
 return {x:(h.i%3-1)*5,y:0,r:4.2}
}
export const gap=(a,b,len)=>mod(a-b+len*.5,len)-len*.5
export function spawn(ids,round=0,withQuiz=false){
 return ids.map((id,i)=>{
  const cell=(i+round*7)%ids.length, row=Math.floor(cell/5)
  return {id,s:-row*4.7,x:((cell%5)-2)*3.9,v:0,u:0,energy:35,boost:0,hit:0,cool:0,drift:0,jump:0,slip:0,draft:0,turn:0,active:false,heading:0,vy:0,driftDir:0,land:0,quiz:withQuiz?0:-1,wait:0,merge:0,fall:0,fallHeight:0}
 })
}
export const jumpY=c=>Math.max(0,c.jump)
// A steeper descent can otherwise leave a boosted kart floating over the
// following bend. Use stronger downforce at the top end of the speed range.
export const gravity=v=>31+Math.max(0,v-30)*.70
export const driftLevel=charge=>charge>=1.55?3:charge>=.98?2:charge>=.46?1:0
export function rampHeight(track,c){
 if(c.jump>0)return 0
 for(const pad of track.pads)if(pad.jump){
  const d=pad.s-c.s
  if(d>=0&&d<7)return (7-d)*.185*clamp((3.1-Math.abs(c.x-pad.x))/.55,0,1)
 }
 return 0
}
export const ranking=cars=>cars.slice().sort((a,b)=>Number(b.active)-Number(a.active)||b.s-a.s||a.id-b.id)
// Crossing the centre past the painted edge means more than half is outside.
// Keep s (including completed laps) and x fixed for the renderer.
function fellOff(c){
 if(Math.abs(c.x)<=HALF)return false
 Object.assign(c,{fall:fallDuration,fallHeight:c.jump,v:0,u:0,vy:0,jump:0,land:0,
  turn:0,heading:0,boost:0,draft:0,drift:0,driftDir:0,hit:0,slip:0,merge:0})
 return true
}
const ghost=c=>c.wait>0||c.fall>0||c.merge>0
export function raceStep(cars,track,t,dt,controls,authoritative=true) {
 const L=track.len
 for(const c of cars){
  if(c.fall>0){
   c.fall-=dt
   c.cool=Math.max(0,c.cool-dt)
   if(c.fall<1e-8)Object.assign(c,{fall:0,fallHeight:0,x:0,v:20,merge:1})
   continue
  }
  if(c.wait>0){
   if(authoritative)waitAtGate(c,dt)
   continue
  }
  if(fellOff(c))continue
  if(c.merge>0)c.merge=Math.max(0,c.merge-dt)
  const key=controls[c.id]
  // Support restoring a still-open lobby from the previous physics version.
  c.heading??=0;c.land??=0;c.vy??=0;c.driftDir??=0
  if(key==null&&!c.jump){c.v=Math.max(0,c.v-32*dt);c.u=0;continue}
  if(key!=null)c.active=true
  const steer=Number(!!(key&2))-Number(!!(key&1))
  const road=track.frame(c.s,c.x),brake=!!(key&4),air=c.jump>0
  const bend=road.k*.64+track.frame(c.s+Math.min(8,c.v*.24)).k*.36
  for(const k of ['boost','hit','cool','land','slip'])c[k]=Math.max(0,c[k]-dt)
  if(key&16&&c.energy>=32&&!c.boost){c.boost=1.45;c.energy-=32}
  if(key&32&&!c.cool&&c.energy>=22&&t>2&&!c.merge){
   c.cool=5;c.energy-=22
   for(const o of cars){
    if(o===c||o.hit>0||o.jump>0||ghost(o))continue
    const d=gap(o.s,c.s,L)
    if(d*d+(o.x-c.x)**2<14**2){
     o.u=16*Math.sign(o.x-c.x||o.id-c.id);o.v*=.77;o.hit=.68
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
  // Lock the tail to the chosen side. Countersteering opens the line while
  // keeping the drift alive. Charge mostly on curves, not along the rails.
  if(key&8&&c.v>13&&!air&&!brake&&!c.hit&&!c.slip){
   if(!c.driftDir&&steer)c.driftDir=steer
   if(c.driftDir)c.drift=Math.min(1.8,c.drift+dt*clamp(.3+bend*c.driftDir*46,.10,1.3))
  }else{
   if(!(key&8)&&!c.hit&&!brake)c.boost=Math.max(c.boost,[0,.54,.94,1.38][driftLevel(c.drift)])
   c.drift=0;c.driftDir=0
  }
  const slide=c.driftDir,axis=slide?slide*(steer===slide?1:steer===0?.48:.06):steer
  c.energy=Math.min(100,c.energy+(1.5+c.draft*7+(slide?6:0))*dt)
  // Steering rack, heading relative to the road and velocity have separate
  // time constants. On a bend the assist supplies part of the required yaw.
  const atSpeed=clamp(c.v/32,0,1.3),grip=c.slip?.43:air?.38:1
  c.turn+=(axis-c.turn)*(1-Math.exp(-dt*(axis*c.turn<0?26:axis?17:22)))
  const bankAssist=clamp(-road.bank*Math.sign(bend),-.12,.22)
  const yaw=c.turn*(slide?3.55:4.15-atSpeed*.91)*(brake?1.17:1)*clamp(c.v/8,0,1)
  const escape=clamp(bend*c.v*(.85-bankAssist+(slide?.08:0)),-1.12,1.12)
  const selfAlign=slide?5.1:steer?8:10.6
  c.heading=clamp(c.heading+dt*(yaw-escape-selfAlign*c.heading)*grip,-.64,.64)
  const drag=slide?1.6:Math.abs(c.turn)*1.35
  const downhill=clamp(-road.grade*15,-4.5,6)
  const maxSpeed=brake?7:(c.boost?44:32)+c.draft*2+downhill-drag
  if(!air){
   const accel=(c.boost?37:18-6*atSpeed)+downhill*.94
   c.v+=clamp(maxSpeed-c.v,-dt*(brake?37:10),dt*accel)
  }
  // Grip determines how quickly the back wheels follow the front. Let the
  // kart pivot into a slide before the rear catches up, then bite on exit.
  const lateral=c.v*Math.sin(c.heading)*(slide?.85:1)
  const response=(slide?5.9:steer?14:17)*grip
  c.u+=(lateral-c.u)*(1-Math.exp(-response*dt))
  c.x+=c.u*dt
  if(fellOff(c))continue
  const ds=c.v*dt*Math.cos(c.heading*.78)/clamp(1-bend*c.x*.58,.82,1.18)/Math.hypot(1,air?0:road.grade)
  const landing=track.frame(c.s+ds,c.x)
  if(air){
   c.vy-=gravity(c.v)*dt
   c.jump=Math.max(0,road.y+c.jump+c.vy*dt-landing.y)
   if(!c.jump){c.land=.28;c.vy=0;c.u*=.78}
  }
  for(const p of track.pads){
   const d=gap(p.s,c.s,L)
   if(d>=0&&d<ds&&Math.abs(c.x-p.x)<2.95&&!air){
    c.boost=Math.max(c.boost,1.06);c.energy=Math.min(100,c.energy+13)
    if(p.jump){
     c.jump=1.29
     c.vy=road.grade*c.v+6.4+c.v*.20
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
  if(authoritative&&c.quiz>=0)crossGate(c,L)
 }
 // Resolve the smaller penetration first. Always yield to the leading axle.
 for(let pass=0;pass<3;pass++)for(let i=0;i<cars.length;i++){
  const a=cars[i]
  if(controls[a.id]==null||jumpY(a)>1.7||ghost(a))continue
  for(let j=i+1;j<cars.length;j++){
   const b=cars[j]
   if(controls[b.id]==null||jumpY(b)>1.7||ghost(b))continue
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
    rear.s-=depth
    rear.v=Math.min(rear.v,front.v+.15)
   }
  }
 }
}
export function botKey(c,track,t){
 if(c.wait>0||c.fall>0)return 0
 // Less experienced drivers occasionally take a wider line and steer late.
 const skill=(c.id*7%11)/10
 const bend=track.frame(c.s+10+skill*9).k
 const risk=clamp(Math.sin(t*.32+c.id*7.1)*5-3,0,1)*(1-.6*skill)
 let target=(5.5-2*skill+4.5*risk)*Math.sin(c.id*3+t*(.5+skill*.27))+clamp(bend*108,-4,4)
 for(const pad of track.pads){
  const d=gap(pad.s,c.s,track.len)
  if(d>0&&d<13+skill*20&&Math.sin(c.id*1.35+pad.s)<skill-.24)target=pad.x
 }
 const dx=clamp(target,-HALF+.5,HALF-.5)-c.x-(.21+.1*skill-.2*risk)*c.u
 const turn=dx>1?2:dx< -1?1:0
 const slide=skill>.45&&Math.abs(bend)>.014&&bend*dx>0&&Math.abs(dx)>1
 const slow=skill<.65&&Math.abs(bend)>.022+skill*.012&&c.v>21+skill*12
 const push=t>6&&c.energy>38&&Math.cos(c.id*9+t*(.65+skill*.12))>.987
 return turn|(slide?8:0)|(c.energy>77-skill*39&&!slow?16:0)|(push?32:0)|(slow?4:0)
}
export function score(cars,previous={},bonus=false){
 const order=ranking(cars)
 const totals={...previous}
 const result=order.map((car,i)=>{
  const gained=!car.active||bonus?0:Math.max(25,order.length)-i+([5,3,2][i]||0)
  const id=car.id
  totals[id]=(previous[id]||0)+gained
  return {id,gained,dist:Math.round(car.s),active:car.active}
 })
 // Ties go to the highest finisher in the most recent championship race.
 const podium=result.map(c=>c.id).sort((a,b)=>totals[b]-totals[a])
 return {totals,result,podium}
}
export const fields=['id','s','x','v','u','energy','boost','hit','cool','drift','jump','slip','draft','turn','active','heading','vy','driftDir','land']
const quizFields=[...fields,'quiz','wait']
export const pack=cars=>cars.map(c=>(c.quiz>=0?quizFields:fields).map(k=>Math.round((c[k]??0)*100)))
export const unpack=rows=>rows.map(row=>Object.fromEntries(quizFields.map((k,i)=>[k,(row[i]??(k==='quiz'?-100:0))/100])))
