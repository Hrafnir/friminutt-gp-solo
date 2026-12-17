import {defaultLaps,validLaps} from './laps.js'
import {tracks,course,practiceGrid,botKey,raceStep,score} from './race.js'
import {practiceAnswer,submitAnswer} from './quiz.js'
import {logLanding,stats} from './school.js'
export {jumpSchool} from './school.js'

const names=['Du','Elle','Milo','Vera','Simen','Ada','Leo','Pia','Noah','Erik','Sara','Mie']
const hz=60
export function createCup(index=null,laps){
 if(index!==null&&(!Number.isInteger(index)||!tracks[index]))throw new RangeError('Ukjent bane')
 const players=names.map((name,i)=>({id:i+1,name}))
 const ids=players.map(p=>p.id),keys={}
 let tick=0
 const cup={
  players,count:index===null?tracks.length:1,totals:{},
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
   raceStep(cars,track,time,1/hz,keys,true,cup.laps)
   logLanding(cup.stats,cars[0])
   tick++
   if(cars[0].finish){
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
  Object.assign(cup,{no,idx,quiz,laps:index!==null&&validLaps(laps)?laps:defaultLaps(idx,quiz),track:course(idx),cars:practiceGrid(ids,no-1,quiz),done:false,result:[],podium:[],stats:stats()})
 }
 start(1)
 return cup
}
