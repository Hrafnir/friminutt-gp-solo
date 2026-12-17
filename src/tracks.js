import {CatmullRomCurve3,Vector3} from 'three'
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const mod=(v,l)=>(v%l+l)%l
export const tracks=[
 {name:'Pult til pult',place:'Klasserommet',desc:'Prøv din første salto. Pass deg for rullende blyanter!',color:'#ff882e',
  points:[[-51,93],[32,93],[105,93],[162,57],[168,1],[119,-25],[70,-31],[32,-107],[-24,-107],[-90,-107],[-146,-107],[-180,-74],[-172,-18],[-124,19],[-148,64],[-109,93]]},
 {name:'Dødball deluxe',place:'Gymsalen',desc:'Tre hopp over parketten. Unngå basketballene!',color:'#38e5d2',
  points:[[-51,118],[51,118],[121,118],[160,77],[160,-23],[160,-116],[140,-145],[92,-132],[76,-30],[17,-25],[-42,-20],[-66,-112],[-125,-112],[-158,-84],[-159,7],[-160,100],[-108,118]]},
 {name:'Siste friminutt',place:'Skolegården',desc:'Fire hopp og et svev på over to sekunder!',color:'#b39bff',
  points:[[-32,128],[55,128],[137,128],[165,85],[181,-3],[197,-91],[153,-126],[85,-126],[5,-126],[-54,-126],[-89,-66],[-145,-105],[-190,-87],[-190,5],[-190,108],[-107,128]]},
 {name:'Rektors kontor',place:'Administrasjonen',desc:'Seks hopp! Bruk ↑ over hullene og Q eller E på skrålandingene.',color:'#ffcb4f',
  points:[[-98,153],[6,153],[91,153],[194,153],[194,48],[114,48],[-5,48],[-106,48],[-106,-53],[-5,-53],[114,-53],[194,-53],[194,-158],[113,-158],[-23,-158],[-115,-158],[-194,-158],[-194,-64],[-194,56],[-194,153]]}
]
export const HALF=10.5
export const gap=(a,b,len)=>mod(a-b+len*.5,len)-len*.5
// Distances are fractions of the horizontal lap. Flat grid, two landmarks
// and a lower roller on each course. Half cosines give level crests.
const profiles=[
 [[0,3],[.046,3],[.177,17],[.302,5],[.452,30],[.708,3],[.802,10],[.92,3],[1,3]],
 [[0,3],[.045,3],[.158,19],[.222,16],[.268,16],[.405,4],[.526,20],[.614,6],[.755,32],[.923,3],[1,3]],
 [[0,3],[.04,3],[.175,34],[.341,6],[.407,20],[.569,3],[.652,13],[.774,37],[.928,3],[1,3]],
 [[0,3],[.016,3],[.06,15],[.117,15],[.184,34],[.264,6],[.365,24],[.418,18],
  [.456,22],[.514,22],[.555,12],[.648,28],[.714,28],[.81,8],[.855,21],[.913,21],[.98,3],[1,3]]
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

// Put lips on the straights. Distances in metres leave room both to line
// up before takeoff and to recover before the next turn at boost speed.
// The nominal landing is a visual reference, never a steering target.
function ramp(s,x,width,length,height,flight){
 return {jump:true,s,x,width,length,height,flight,landing:32*flight}
}
function officeRamp(s,length,height,flight,boostGap=0,targetRoll=0){
 return {...ramp(s,0,HALF*2,length,height,flight),boostGap,targetRoll,chargeAt:72,armAt:54,
  landing:(boostGap?38:32)*flight}
}
const layouts=[
 {
  jumps:[ramp(42,0,18,17,4,1.88),ramp(506,0,15,21,5.8,2.3)],
  boosts:[[190,3],[277,-4],[365,0],[442,4],[666,-3],[743,3],[823,4],[882,0]],
  obstacles:[155,240,322,407,698,771,855]
 },
 {
  // On the quiz lap the second ramp starts beyond the first question.
  jumps:[ramp(46,0,18,19,4.5,2.08),ramp(323,0,17,17,4.2,1.84),ramp(935,1.5,13,21,5.6,2.1)],
  boosts:[[209,-3],[513,3],[702,-3],[801,4],[1118,0]],
  obstacles:[171,252,470,573,747,856,1080]
 },
 {
  jumps:[ramp(45,0,18,20,4.8,2.16),ramp(277,-1,13,19,5,2),
   ramp(509,0,16,24,6.8,2.55),ramp(873,1.5,13,20,5.3,2.04)],
  boosts:[[220,3],[461,-3],[705,4],[781,-4],[1075,0]],
  obstacles:[180,417,657,751,821,1037,1115]
 },
 {
  // The full width is usable. Both gaps are too long to coast over at
  // 32 m/s. Each straight continues beyond even a boosted touchdown.
  jumps:[officeRamp(114,30,7.6,2.32,80),officeRamp(540,18,4.4,1.85),
   officeRamp(850,24,6.6,2.4,0,45),officeRamp(1220,32,8,2.55,88),
   officeRamp(1360,20,5.1,1.98),officeRamp(1600,24,6.6,2.4,0,-45)],
  boosts:[[441,0],[787,3],[1510,-3]],obstacles:[]
 }
]
// Ease the deck into the landing angle before even the slowest kart
// touches down. Leave room for the far edge, then unwind into the bend.
function landingBank(s,pad){
 const d=s-pad.s
 const u=clamp(Math.min((d-9)/44,(144-d)/42),0,1)
 return Math.tan(Math.PI/180*pad.targetRoll*u*u*(3-2*u))
}
export const rampRise=(pad,u)=>pad.height*u*u
export function rampHeight(track,c){
 if(c.jump>0)return 0
 for(const pad of track.pads)if(pad.jump){
  const d=gap(pad.s,c.s,track.len)
  if(d>=-1e-8&&d<pad.length){
   const edge=Math.abs(c.x-pad.x)-pad.width/2
   return rampRise(pad,1-Math.max(d,0)/pad.length)*clamp(1-edge/.5,0,1)
  }
 }
 return 0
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
 // Remove spline overshoot at the back of the grid so even the final
 // row of five launches parallel to the first ramp. Ease into the flat
 // grid from the final corner without a discontinuity in the tangent.
 if(index===0)for(let i=N;i>=0;i--){
  const distance=(N-i)*len/N
  if(distance>=40)break
  const u=clamp((distance-25)/15,0,1)
  p[i].z=p[0].z+(p[i].z-p[0].z)*u*u*(3-2*u)
 }
 const at=i=>p[mod(i,N)]
 const table=p.map((v,i)=>{
  const tangent=at(i+2).clone().sub(at(i-2)).normalize()
  const a=at(i-8),b=at(i+8)
  return {x:v.x,z:v.z,rx:-tangent.z,rz:tangent.x,k:((a.x+b.x-2*v.x)*-tangent.z+(a.z+b.z-2*v.z)*tangent.x)/16}
 })
 const peakPositions=[[.177,.452],[.158,.755],[.175,.407],[]][index]
 const peaks=peakPositions.map(r=>r*len)
 const {jumps,boosts,obstacles}=layouts[index]
 const twists=jumps.filter(p=>p.targetRoll)
 // Bank towards the apex. Spread transitions over several car lengths so
 // the outer edge and the driver's horizon don't snap at an S-bend.
 const sample=i=>table[mod(i,N)]
 for(const [i,v] of table.entries()){
  v.y=heightAt(index,i/N)
  let curve=0
  for(let j=-36;j<=36;j+=2)curve+=sample(i+j).k*(38-Math.abs(j))
  v.bank=-Math.tanh(curve/722*36)*[.14,.20,.22,.19][index]
  for(const pad of twists)v.bank+=landingBank(i*len/N,pad)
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
 const gaps=jumps.filter(p=>p.boostGap)
 function gapAt(s){
  return gaps.find(p=>{
   const d=gap(s,p.s,len)
   return d>0&&d<p.boostGap
  })
 }
 const pads=[...jumps,...boosts.map(([s,x])=>({s,x,jump:false}))].sort((a,b)=>a.s-b.s)
 const hazards=obstacles.map((s,i)=>({s,i}))
 return cache[index]={...config,index,line,len,frame,pads,hazards,peaks,gaps,gapAt}
}
