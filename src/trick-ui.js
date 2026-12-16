import {gap} from './race.js'
import {evaluateTrick} from './tricks.js'

const icons={
 ramp:'M4 13l8-8 8 8M4 21l8-8 8 8',
 ready:'M3 12l6 6L21 6',
 tilt:'M12 4v10M12 19v1',
 landed:'M12 2l3 6.4 7 .9-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7-5.1-5 7-.9Z',
 crash:'M5 5l14 14M5 19L19 5'
}
const degrees=a=>Math.round(Math.abs(a))+'°'
const seconds=t=>Math.max(0,t).toFixed(1).replace('.',',')+' s'
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}

function rotation(car){
 const f=car.flip,r=car.roll
 if(Math.abs(f)>1&&Math.abs(r)>1)return 'Salto '+degrees(f)+' + rull '+degrees(r)
 if(Math.abs(f)>1)return (f>0?'Baklengs ':'Forlengs ')+degrees(f)
 if(Math.abs(r)>1)return (r>0?'Rull venstre ':'Rull høyre ')+degrees(r)
 return 'Triks gir ekstra boost'
}

// The brake cue allows reaction time. The landing colour always shows
// the actual pose, including combinations of two half turns.
function brakeCue(car){
 if(Math.hypot(car.spinF,car.spinR)<90)return false
 const ahead=evaluateTrick({flip:car.flip+car.spinF*.16,roll:car.roll+car.spinR*.16})
 return ahead.safe&&ahead.reward>0
}

export function createTrickHUD(hud,track){
 const ramps=track.pads.filter(p=>p.jump)
 const ui=document.createElement('div')
 ui.className='trickUI'
 ui.hidden=true
 ui.innerHTML=`<div class="trickPanel">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>
   <div class="trickText"><b></b><span></span></div>
   <div class="trickValue"><b></b><span></span></div>
   <div class="trickMeter"><i></i></div>
  </div>
  <div class="trickHint">
   <strong>I lufta</strong>
   <span><kbd>↑</kbd><kbd>↓</kbd> Salto</span>
   <span><kbd>Q</kbd><kbd>E</kbd> Rull</span>
   <span><kbd>Mellomrom</kbd> Brems rotasjonen</span>
  </div>`
 hud.append(ui)
 const icon=ui.querySelector('path'),bar=ui.querySelector('.trickMeter i')
 const [title,detail,value,unit]=ui.querySelectorAll('.trickPanel b,.trickPanel span')
 function show(mode,heading,description,number,caption='',fraction=1,cue=false){
  if(mode!==ui.dataset.mode){
   ui.dataset.mode=mode
   icon.setAttribute('d',icons[mode])
  }
  if(ui.hidden){
   ui.hidden=false
   hud.classList.add('trickActive')
  }
  hud.classList.toggle('trickAir',mode==='ready'||mode==='tilt')
  ui.classList.toggle('trickBrake',cue)
  write(title,heading);write(detail,description)
  write(value,number);write(unit,caption)
  bar.style.transform='scaleX('+Math.min(1,Math.max(0,fraction))+')'
  return true
 }
 function hide(){
  if(!ui.hidden){
   ui.hidden=true
   hud.classList.remove('trickActive','trickAir')
  }
  return false
 }
 return (car,t)=>{
  if(t<0||car.fall>0||car.wait>0)return hide()
  if(car.crash>0)return show('crash','Krasj!','Land på hjulene',seconds(car.crash),'igjen')
  if(car.award>0){
   const {name,perfect}=evaluateTrick(car)
   const bonus='+'+String(Math.round(car.reward*100)/100).replace('.',',')+' s'
   return show('landed',perfect?'Perfekt landing!':'God landing!',name,bonus,'boost')
  }
  if(car.jump>0&&car.flight>0){
   const {safe,perfect,reward}=evaluateTrick(car)
   const remaining=Math.max(0,car.flight-car.airtime)
   const heading=!safe?'Hjulene ned!':perfect&&reward?'Perfekt vinkel!':'Klar for landing'
   return show(safe?'ready':'tilt',heading,rotation(car),seconds(remaining),
    'til landing',remaining/car.flight,brakeCue(car))
  }
  // Warn only on a forward approach. Never steer for the driver.
  const speed=car.v*Math.cos(car.heading)
  if(speed>2&&t>.75){
   for(const pad of ramps){
    const d=gap(pad.s,car.s,track.len)
    if(d<=0||d>Math.max(pad.length+12,speed*2.1))continue
    const dx=pad.x-car.x
    const direction=Math.abs(dx)<=pad.width/2?'':dx>0?' →':' ←'
    return show('ramp','Hopp'+direction,'Trykk når du er i lufta',Math.ceil(d)+' m')
   }
  }
  return hide()
 }
}
