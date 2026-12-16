import {tracks,course,practiceGrid,botKey,raceStep,score} from './race.js'
import {practiceAnswer,submitAnswer} from './quiz.js'
import {evaluateTrick} from './tricks.js'

const names=['Du','Elle','Milo','Vera','Simen','Ada','Leo','Pia','Noah','Erik','Sara','Mie']
const hz=60
function logLanding(stats,c){
 if(c.award!==1.8)return
 const move=evaluateTrick(c)
 stats.count++
 if(move.perfect)stats.perfect++
 if(move.reward>stats.best){stats.best=move.reward;stats.name=move.name}
 if(move.flips>=2||move.rolls>=2)stats.double=true
 if(move.flips&&move.rolls)stats.combo=true
}
const stats=()=>({count:0,perfect:0,best:0,name:'',double:false,combo:false})

// Re-use an actual jump, steering, impacts and landing rules. The player
// gets another run-up instead of having to do a full lap to try again.
export function jumpSchool(){
 const track=course(2),lip=track.pads.filter(p=>p.jump).sort((a,b)=>b.flight-a.flight)[0]
 let tick=0,resetAt
 const room={
  training:true,track,idx:2,players:[{id:1,name:'Du'}],seconds:Infinity,stats:stats(),attempt:0,
  get time(){return tick/hz},
  retry(){
   const c=practiceGrid([1],0,false)[0]
   // Place the practice grid facing the landing strip. The run itself
   // uses exactly the same free steering as the cup.
   const s=lip.s-38,from=track.frame(s,lip.x),to=track.frame(lip.s+lip.landing)
   const dx=to.x-from.x,dz=to.z-from.z
   const heading=Math.atan2(from.rx*dx+from.rz*dz,from.rz*dx-from.rx*dz)
   Object.assign(c,{s,x:lip.x,v:27,heading,u:27*Math.sin(heading),active:true})
   room.cars=[c];room.attempt++
   resetAt=tick+hz*8
  },
  step(input){
   const c=room.cars[0],flying=c.jump>0
   raceStep(room.cars,track,tick/hz,1/hz,{1:input})
   if(flying&&!c.jump&&!c.fall){
    logLanding(room.stats,c)
    // Return before a successful boost would carry the practice kart
    // into the next corner. A crash still plays out for its full duration.
    resetAt=tick+(c.crash?84:80)
   }
   if(c.fall===2)resetAt=tick+120
   if(++tick>=resetAt)room.retry()
  }
 }
 room.retry()
 return room
}

export function createCup(index=null){
 if(index!==null&&(!Number.isInteger(index)||!tracks[index]))throw new RangeError('Ukjent bane')
 const players=names.map((name,i)=>({id:i+1,name}))
 const ids=players.map(p=>p.id),keys={}
 let tick=0
 const cup={
  players,count:index===null?tracks.length:1,seconds:180,totals:{},
  get time(){return tick/hz},
  step(input=0){
   if(cup.done)return
   const {cars,track,time}=cup
   keys[1]=input
   for(let i=1;i<cars.length;i++){
    const car=cars[i]
    if(car.wait>0)practiceAnswer(car)
    keys[car.id]=botKey(car,track,time)
   }
   raceStep(cars,track,time,1/hz,keys)
   logLanding(cup.stats,cars[0])
   if(++tick===cup.seconds*hz){
    Object.assign(cup,score(cars,cup.totals))
    cup.done=true
   }
  },
  answer(answer){
   const car=cup.cars[0]
   return !cup.done&&submitAnswer(car,{index:car.quiz,answer})
  },
  next(){
   if(!cup.done||cup.no>=cup.count)return false
   start(cup.no+1)
   return true
  }
 }
 function start(no){
  const idx=index??(no-1),quiz=idx===1
  tick=0
  Object.assign(cup,{no,idx,quiz,track:course(idx),cars:practiceGrid(ids,no-1,quiz),done:false,result:[],podium:[],stats:stats()})
 }
 start(1)
 return cup
}
