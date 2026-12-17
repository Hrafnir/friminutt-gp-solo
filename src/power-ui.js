import {bits,boostCost,pushCost,pushCooldown,pushDelay,pushRadius,pushTargets} from './race.js'

const write=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const seconds=t=>(Math.ceil(t*10)/10).toFixed(1).replace('.',',')+' s'
const action=(id,key,label,cost,shortcut)=>`<button id="${id}" type="button" aria-keyshortcuts="${shortcut}">
 <span><kbd>${key}</kbd><b>${label}</b><i>−${cost}</i></span><strong></strong>
</button>`

// The same meter, thresholds and target check for local, solo and online races.
// Clicks enter the regular input buffer. The HUD never spends fuel or awards hits.
export function mountPower(hud,route,press,training=false){
 const panel=document.createElement('div')
 panel.className='chip speed power'
 panel.innerHTML=`<div class="powerHead">
   <div class="bank">
    <div><svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1h8l-6 8h7L5 24l3-10H1Z"/></svg>Boost <b></b></div>
    <div class="energy" role="meter" aria-label="Lagret boost" aria-valuemin="0" aria-valuemax="100"><i></i></div>
   </div>
   <div class="velocity"><b class="big" id="vel">0</b><small>km/t</small></div>
  </div>
  <div class="abilities">
   ${action('booster','↑','Boost',boostCost,'ArrowUp W')}
   ${training?'':action('pulse','Shift','Dytt',pushCost,'Shift')}
  </div>
  <div class="flightStats" hidden><b></b><b></b></div>`
 const notice=document.createElement('div')
 notice.className='pushNotice'
 notice.hidden=true
 notice.setAttribute('role','status')
 notice.textContent='Dytt! −'+pushCost+' boost'
 panel.append(notice)
 hud.append(panel)
 const lookup=s=>panel.querySelector(s)
 const tank=lookup('.energy'),fill=lookup('.energy i'),level=lookup('.bank b'),speed=lookup('#vel')
 tank.style.setProperty('--push',pushCost+'%')
 tank.style.setProperty('--boost',boostCost+'%')
 const actions=lookup('.abilities'),boost=lookup('#booster'),dytt=lookup('#pulse')
 const boostInfo=boost.querySelector('strong'),dyttInfo=dytt?.querySelector('strong')
 const flight=lookup('.flightStats')
 const activate=(btn,bit)=>{
  btn.onpointerdown=e=>e.preventDefault()
  btn.onclick=()=>{if(!btn.disabled)press(bit)}
 }
 activate(boost,bits.ArrowUp)
 if(dytt)activate(dytt,bits.ShiftLeft)
 function state(btn,info,label,mode){
  write(info,label)
  if(btn.dataset.state!==mode){
   btn.dataset.state=mode
   btn.disabled=mode!=='ready'
  }
 }
 let prev=-1
 return (car,cars,t)=>{
  const fuel=Math.floor(car.energy),air=car.jump>0
  const fired=car.cool>pushCooldown-.95
  notice.hidden=!fired||!!car.wait||!!car.fall
  write(speed,String(Math.round(car.v*3.6)))
  if(prev!==fuel){
   prev=fuel
   write(level,fuel+' / 100')
   tank.setAttribute('aria-valuenow',fuel)
   fill.style.transform='scaleX('+fuel/100+')'
  }
  panel.classList.toggle('firing',car.boost>0&&!air)
  if(flight.hidden===air){flight.hidden=!air;actions.hidden=air}
  if(air){
   write(flight.firstChild,Math.round(car.jump)+' m opp')
   write(flight.lastChild,Math.round(car.airtime*car.v)+' m ut')
   return
  }
  const stopped=car.fall||car.crash||car.wait
  if(stopped){
   state(boost,boostInfo,'Venter','idle')
   if(dytt)state(dytt,dyttInfo,'Venter','idle')
   return
  }
  if(car.boost>0)state(boost,boostInfo,'Aktiv · '+seconds(car.boost),'active')
  else if(fuel<boostCost)state(boost,boostInfo,'Mangler '+(boostCost-fuel),'idle')
  else if(car.lock&16)state(boost,boostInfo,'Slipp pil opp','idle')
  else if(t<0)state(boost,boostInfo,'Klar ved start','idle')
  else state(boost,boostInfo,'Trykk pil opp','ready')
  if(!dytt)return
  if(fired)state(dytt,dyttInfo,'Treff!','active')
  else if(t<0||car.merge||t<pushDelay)state(dytt,dyttInfo,t<0?'Etter start':'Vent '+Math.ceil(Math.max(car.merge,pushDelay-t))+' s','idle')
  else if(car.cool>0)state(dytt,dyttInfo,'Vent '+Math.ceil(car.cool)+' s','idle')
  else if(fuel<pushCost)state(dytt,dyttInfo,'Mangler '+(pushCost-fuel),'idle')
  else if(car.lock&32)state(dytt,dyttInfo,'Slipp Shift','idle')
  else{
   const n=pushTargets(car,cars,route.len).length
   if(n)state(dytt,dyttInfo,n+' innen '+pushRadius+' m','ready')
   else state(dytt,dyttInfo,'Ingen innen '+pushRadius+' m','idle')
  }
 }
}
