import {course,practiceGrid,raceStep} from './race.js'
import {evaluateTrick} from './tricks.js'

const hz=60
export function logLanding(stats,c){
 if(c.award!==1.8)return
 const move=evaluateTrick(c)
 stats.count++
 if(move.perfect)stats.perfect++
 if(move.reward>stats.best){stats.best=move.reward;stats.name=move.name}
 if(move.flips>=2||move.rolls>=2)stats.double=true
 if(move.flips&&move.rolls)stats.combo=true
}
export const stats=()=>({count:0,perfect:0,best:0,name:'',double:false,combo:false})

// Re-use an actual jump, steering, impacts and landing rules. The player
// gets another run-up instead of having to do a full lap to try again.
export function jumpSchool(id=1){
 const track=course(2),lip=track.pads.filter(p=>p.jump).sort((a,b)=>b.flight-a.flight)[0]
 let tick=0,resetAt
 const room={
  training:true,track,idx:2,players:[{id,name:'Du'}],seconds:Infinity,stats:stats(),attempt:0,
  get time(){return tick/hz},
  retry(){
   const c=practiceGrid([id],0,false)[0]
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
   raceStep(room.cars,track,tick/hz,1/hz,{[id]:input})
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

export function mountSchool(hud,school,retry,waiting=false){
 hud.classList.add('jumpSchool')
 hud.insertAdjacentHTML('beforeend',`<div class="goals"><b>Hopptrening</b>
   <span>Land et triks</span><span>Land en dobbel</span><span>Salto + rull</span>
   <button class="tool" id="retry" aria-keyshortcuts="R">Nytt hopp　<kbd>R</kbd></button></div>`)
 hud.querySelector('#retry').onclick=retry
 const goals=hud.querySelectorAll('.goals span'),timer=hud.querySelector('#timer'),pos=hud.querySelector('#pos')
 if(waiting){
  hud.classList.add('warmup')
  pos.innerHTML='<i></i> I lobbyen <span>Løpet starter automatisk</span>'
 }
 let last=0,count=-1
 return ()=>{
  if(last!==school.attempt){
   last=school.attempt
   timer.textContent='Hopp '+last
  }
  const stats=school.stats
  if(stats.count===count)return
  count=stats.count
  if(!waiting)pos.innerHTML=count+' <span>landet</span>'
  ;[count,stats.double,stats.combo].forEach((v,i)=>goals[i].classList.toggle('earned',!!v))
 }
}
