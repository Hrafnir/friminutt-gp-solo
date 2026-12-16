import {tint,clock,ranking,gap,driftLevel} from './race.js'
import {renderer} from './world.js'
import {sound,toggle,isOn} from './sound.js'
import {raceMap} from './map.js'
import {createQuizUI} from './quiz-ui.js'
import {firstPerson,mountCamera} from './camera.js'
import {createTrickHUD} from './trick-ui.js'

const $=s=>document.querySelector(s),app=$('#app')
const bind=(sel,fn)=>{$(sel).onclick=fn}
const button=(id,text,cls)=>`<button id="${id}" class="${cls}">${text}</button>`

export function raceView(room,language,pause,resetKeys,answer,exit,retry){
 const route=room.track,id=1,name=i=>room.players[i-1].name
 let layer,world,quizUI,lastLabel=0,waiting=false,falling=false

 app.innerHTML=`<canvas id="drive" aria-label="Kappløp i 3D"></canvas><div id="hud">
 <div class="labels"></div>
 <div class="chip position" id="pos"></div><div class="chip timer" id="timer">03:00</div>
 <div class="hudBtn">${button('mute',isOn()?'Lyd på':'Lyd av','tool')} ${button('pause','Pause','tool')}${room.training?button('exit','Avslutt','tool'):''}</div>
 <div class="chip speed"><b class="big" id="vel">0</b> <small>km/t</small>
 <div class="energy"><i></i></div><div class="line spread"><b class="aqua" id="booster">↑ Boost</b><b id="pulse">⇧ Skyv</b></div></div>
 <canvas class="mini" aria-label="Banekart"></canvas><div class="center"></div><div class="fx"></div>
 <div class="charge" hidden><span></span><div><i></i></div></div>
 <div class="offtrack" hidden>Ute av banen!<small></small></div>
 <div class="help">← → Styr　 ↓ Brems　 Mellomrom Drift　 ↑ Boost　 ⇧ Skyv</div>
 </div>`
 layer=raceMap($('.mini'),route,true)
 const trickPanel=createTrickHUD($('#hud'),route)
 if(room.training){
  $('#hud').classList.add('jumpSchool')
  $('.mini').hidden=true
  $('#hud').insertAdjacentHTML('beforeend',`<div class="goals"><b>Hopptrening</b>
    <span>Land et triks</span><span>Land en dobbel</span><span>Salto + rull</span>
    <button class="tool" id="retry">Nytt hopp　<kbd>R</kbd></button></div>`)
  bind('#exit',exit);bind('#retry',retry)
 }
 bind('#pause',pause);bind('#mute',()=>{$('#mute').textContent=toggle()?'Lyd på':'Lyd av'})
 if(room.quiz)quizUI=createQuizUI($('#hud'),language,answer)
 try{
  world=renderer($('#drive'));world.load(route,room.players.map(p=>p.id),room.quiz)
  mountCamera($('.hudBtn'),true)
 }
 catch(error){
  console.warn(error);world?.dispose();world=null
  $('#drive').hidden=true;$('.mini').className='map'
  layer=raceMap($('.map'),route);$('.help').textContent='3D er utilgjengelig. Viser banen ovenfra.'
 }
function drive(cars,t,now){
 const car=cars.find(c=>c.id===id)
 if(!car)return
 if(car.wait>0){
  if(!waiting){resetKeys();quizUI.show(car.quiz);waiting=true}
  quizUI.tick(car.wait)
 }else if(waiting){
  waiting=false;resetKeys();quizUI.hide(car.boost>2?'boost':'timeout')
 }
 if(room.training){
  $('#timer').textContent='Hopp '+room.attempt
  const stats=room.stats
  ;[stats.count,stats.double,stats.combo].forEach((v,i)=>$('.goals').children[i+1].classList.toggle('earned',!!v))
 }else $('#timer').textContent=clock(Math.ceil(room.seconds-Math.max(0,t)))
 if(falling!==!!car.fall){
  falling=!!car.fall;resetKeys()
  $('.offtrack').hidden=!falling
 }
 if(falling)$('.offtrack small').textContent='Tilbake om '+Math.ceil(car.fall-1e-8)+' s'
 world?.draw(cars,id,t,now,firstPerson);layer(cars,[id]);sound(car.wait||falling||t<0?null:car)
 const order=ranking(cars)
 $('#pos').innerHTML=room.training?room.stats.count+' <span>landet</span>':(order.indexOf(car)+1)+' <span>/ '+cars.length+'</span>'
 $('#vel').textContent=Math.round(car.v*3.6)
 $('.energy i').style.width=car.energy+'%'
 $('#booster').style.opacity=car.jump||car.energy>=32?1:.5
 $('#pulse').style.opacity=car.jump||car.energy>=22&&!car.cool?1:.5
 $('#booster').textContent=car.jump?Math.round(car.jump)+' m opp':'↑ Boost'
 $('#pulse').textContent=car.jump?Math.round(car.airtime*car.v)+' m ut':car.cool?'Skyv '+Math.ceil(car.cool)+' s':'⇧ Skyv'
 $('.center').textContent=room.training?(t<0?'KLAR?':''):t<0?Math.min(3,Math.ceil(-t)):t<.76?'KJØR!':''
 $('.center').style.color=t>=0?'#68ffe4':'white'
 $('#timer').style.color=t>room.seconds-10?'#ffab61':'white'
 $('.fx').textContent=trickPanel(car,room.training&&t>=0?t+1:t)?'':car.hit?'Oi!':car.boost?'BOOST':car.draft?'DRAGSUG':''
 const charge=$('.charge')
 charge.hidden=!car.drift
 if(car.drift){
  const level=driftLevel(car.drift)
  charge.style.setProperty('--drift',['#ffb347','#46f4ff','#fa92ff','#ff6689'][level])
  $('.charge i').style.width=100*Math.min(1,car.drift/1.55)+'%'
  $('.charge span').textContent=level?'Boost '+level+' · Slipp mellomrom':'Lader sladd'
 }
 if(world&&now-lastLabel>70){
  lastLabel=now
  const spots=[]
  $('.labels').innerHTML=cars.filter(o=>!o.fall&&!o.wait&&o.id!==id&&gap(o.s,car.s,route.len)>0&&gap(o.s,car.s,route.len)<39)
  .sort((a,b)=>a.s-b.s).slice(0,6).map(o=>{
   const p=world.project(o)
   if(!p||spots.some(s=>Math.abs(s[0]-p[0])<10&&Math.abs(s[1]-p[1])<5))return ''
   spots.push(p)
   return `<span class="tag" style="left:${p[0]}%;top:${p[1]}%;--paint:${tint(o.id)}">${o.id} · ${name(o.id)}</span>`
  }).join('')
 }
}

 return {drive,wrong:()=>quizUI?.wrong(),dispose(){
  quizUI?.destroy();world?.dispose();sound(null)
 }}
}
