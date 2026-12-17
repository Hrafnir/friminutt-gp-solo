import {tracks,clamp} from './tracks.js'

// Planning estimates only. The finish is always a crossing of the line.
const secondsPerLap=[42,48,45,60]
export const estimate=(idx,laps,quiz=false)=>secondsPerLap[idx]*laps+(quiz?8*Math.min(laps,3):0)
export function defaultLaps(idx,quiz=false){
 let best=1
 for(let n=2;n<=9;n++){
  if(Math.abs(estimate(idx,n,quiz)-180)<Math.abs(estimate(idx,best,quiz)-180))best=n
 }
 return best
}
export function approx(seconds){
 const rounded=15*Math.round(seconds/15),min=Math.floor(rounded/60),s=rounded%60
 return 'ca. '+[min&&min+' min',s&&s+' s'].filter(Boolean).join(' ')
}
export const lapText=n=>n+(n===1?' runde':' runder')
export const lapNumber=(s,len,laps)=>clamp(1+Math.floor(s/len),1,laps)
export const validTrack=i=>Number.isInteger(i)&&i>=0&&i<tracks.length
export const validLaps=n=>Number.isInteger(n)&&n>=1&&n<=9
const entry=(idx,laps,quiz)=>({idx,laps:validLaps(laps)?laps:defaultLaps(idx,quiz)})
export function schedule(data){
 const custom=Array.isArray(data.plan)&&data.plan.length
 const count=clamp(custom?data.plan.length:Math.floor(data.count)||3,1,9)
 const quiz=count>1&&data.quiz!==false
 const plan=Array.from({length:count},(_,i)=>{
  const row=custom&&data.plan[i]
  return entry(validTrack(row?.idx)?row.idx:i%tracks.length,row?.laps,quiz&&i===1)
 })
 return {plan,count,quiz,no:0,bonus:false,...plan[0]}
}
export function nextRace(room,data){
 const bonus=room.no>=room.count
 if(bonus&&!validTrack(data.idx))return false
 const row=bonus?entry(data.idx,data.laps,false):room.plan[room.no++]
 Object.assign(room,row,{bonus,phase:'race'})
 return true
}
export const grace=30
export function raceOver(cars,time){
 let first=Infinity,done=0
 for(const c of cars)if(c.finish){first=Math.min(first,c.finish);done++}
 return done>0&&(done===cars.length||time>=first+grace)
}
export const finishTime=s=>{
 const ticks=Math.round(s*1000)
 return Math.floor(ticks/60000)+':'+String(Math.floor(ticks/1000)%60).padStart(2,'0')+','+String(ticks%1000).padStart(3,'0')
}
