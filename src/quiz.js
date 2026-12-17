import {correct} from './questions.js'

export const gates=[.26,.55]
export const quizCount=6
export const quizRace=room=>room.no===2&&!room.bonus&&room.quiz!==false
export const quizDuration=10
export const quizBoost=4

// Progress is measured over the whole race, not modulo one lap. The gate
// stays behind this driver even if they get bumped back across it.
export function crossGate(car,length){
 if(!(car.quiz>=0&&car.quiz<quizCount)||car.wait)return
 const point=length*(Math.floor(car.quiz/gates.length)+gates[car.quiz%gates.length])
 if(car.s<point)return
 Object.assign(car,{s:point,wait:quizDuration,v:0,u:0,vy:0,jump:0,land:0,turn:0,
  boost:0,draft:0,drift:0,driftDir:0,hit:0,slip:0})
}
function release(car,success){
 car.quiz++
 car.wait=0
 car.boost=success?quizBoost:0
 car.v=success?38:24
 car.u=car.v*Math.sin(car.heading)
 // Several drivers may leave the same spot together. Let them merge first.
 car.merge=.65
}
export function waitAtGate(car,dt){
 car.wait-=dt
 if(car.wait<1e-8)release(car,false)
}
// Only the host can apply the reward, and only to the sender's current gate.
export function submitAnswer(car,data,lag=0){
 if(!car||!(car.wait>lag)||car.quiz!==data.index||!correct(car.quiz,data.answer))return false
 release(car,true)
 return true
}

export function practiceAnswer(car){
 // Stagger the robot drivers' thinking time in the isolated rehearsal.
 if(car.wait>0&&car.wait<8-((car.id*7+car.quiz*3)%10)*.55)release(car,true)
}
