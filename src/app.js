import {defaultLaps,estimate,approx,lapText,finishTime} from './laps.js'
import {bits,course,tint,tracks,boostCost,pushCost,pushRadius,pushCooldown} from './race.js'
import {createCup,jumpSchool} from './cup.js'
import {mountLanguage} from './quiz-ui.js'
import {raceView} from './view.js'
import {mountCamera} from './camera.js'
import {unlock,sound} from './sound.js'

const $=s=>document.querySelector(s),app=$('#app')
const badge='<span class="brand">Friminutt <em>GP</em></span>'
const read=key=>{try{return localStorage.getItem('fgp-solo-'+key)}catch{}}
const save=(key,value)=>{try{localStorage.setItem('fgp-solo-'+key,value)}catch{}}
let language=read('lang')||'nb',cup,view,raf,origin,paused=null
const held=new Map()
let buffered=0
function resetKeys(){held.clear();buffered=0}
function panel(html){
 const modal=document.createElement('dialog')
 modal.className='panel'
 modal.innerHTML=html
 modal.onclose=()=>modal.remove()
 app.append(modal);modal.showModal()
 return modal
}
const keys=`<div class="instructions">
 <p>Bilen gir gass selv. Du må styre gjennom hver sving. Hvis mer enn halve bilen havner utenfor, mister du to sekunder.</p>
 <div><kbd>← →</kbd> Styr</div><div><kbd>↓</kbd> Brems</div><div><kbd>↑ / W</kbd> Trykk én gang på bakken for boost (−${boostCost})</div>
 <div><kbd>Mellomrom</kbd> Hold i svingen og slipp for ekstra fart</div>
 <div><kbd>Shift</kbd> Dytt biler innen ${pushRadius} meter (−${pushCost} ved treff)</div>
 <p>Begge bruker boostmåleren. Triks, sladd, dragsug og turkise felt fyller den opp. Dytt lyser oransje når du kan treffe. Du kan dytte igjen etter ${pushCooldown} sekunder.</p>
 <div><kbd>C · Esc</kbd> Bytt kamera · Pause</div>
 <h3 class="aqua">I lufta</h3>
 <div><kbd>↑ / ↓</kbd> Salto forlengs eller baklengs</div>
 <div><kbd>Q / E</kbd> Rull til venstre eller høyre</div>
 <div><kbd>Mellomrom</kbd> Brems rotasjonen</div>
 <p>Vent til du er i lufta. Hold en tast og slipp like før 360°. Brems rotasjonen når hjulene peker ned. Prøv to runder eller kombiner salto og rull for mer boost. En perfekt landing gir ekstra fart.</p>
 <h3 class="aqua">Rektors kontor</h3>
 <p>Trykk ↑ når boostskiltet lyser ved et hull. På skråhoppene holder du Q eller E i lufta og slipper når vinkelen er grønn. Rett bilen inn før hoppet.</p></div>`
function showTracks(){
 const items=tracks.map((track,i)=>{
  const road=course(i)
  const outline=Array.from({length:160},(_,n)=>{
   const p=road.frame(road.len*n/160)
   return Math.round(p.x)+','+Math.round(p.z)
  }).join(' ')
  const count=defaultLaps(i,i===1)
  const choices=Array.from({length:9},(_,j)=>`<option value="${j+1}" ${count===j+1?'selected':''}>${lapText(j+1)} · ${approx(estimate(i,j+1,i===1))}</option>`).join('')
  return `<div class="raceChoice" style="--tint:${track.color}"><button data-track="${i}" aria-label="Kjør ${track.name}">
  <svg viewBox="-225 -175 450 350" aria-hidden="true"><polygon points="${outline}" fill="none" stroke="currentColor" stroke-width="17" stroke-linejoin="round"/></svg>
  <span><small>0${i+1} · ${track.place} · ${road.pads.filter(p=>p.jump).length} hopp</small>${track.name}</span><b>›</b></button>
  <select class="select" aria-label="Antall runder på ${track.name}">${choices}</select></div>`
 }).join('')
 const modal=panel(`<div class="spread line"><h2>Velg bane</h2><button class="tool" id="back">Tilbake</button></div>
 <p>Velg rundetall og trykk på banen for å kjøre.</p><div class="tracks">${items}</div>`)
 $('#back').onclick=()=>modal.close()
 modal.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>{modal.close();start(+b.dataset.track,+b.nextElementSibling.value)})
}
function home(){
 cup=null
 const best=Number(read('cup-laps'))
 const duration=tracks.reduce((acc,_,i)=>acc+estimate(i,defaultLaps(i,i===1),i===1),0)
 app.innerHTML=`<div class="start">
 <header>${badge}<div class="action" id="preferences"><button class="tool" id="how">Slik spiller du</button></div></header>
 <section><div class="eyebrow">Enspiller &nbsp; / &nbsp; Skolecupen</div>
 <h1>Full <em>fart.</em><br>Friminutt!</h1>
 <p>Fire baner. Elleve rivaler.<br>Hvem vinner skolecupen?</p>
 <div id="choose"></div>
 <div class="action"><button id="cup" class="button">Start cup</button><button id="single" class="button secondary">Enkeltløp</button></div>
 <div class="duration">4 løp · ${approx(duration)}${best>0?' · Rekord '+best+' p':''}
 <button id="jumps"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M3 13l9-8 9 8M3 21l9-8 9 8"/></svg>Hopptrening</button></div>
 </section>
 <footer><span><kbd>←</kbd> <kbd>→</kbd> Styr</span><span><kbd>↓</kbd> Brems</span><span><kbd>↑</kbd> Boost</span><span><kbd>Mellomrom</kbd> Sladd</span><span><kbd>Shift</kbd> Dytt</span></footer></div>`
 mountLanguage($('#choose'),language,code=>{language=code;save('lang',code)})
 mountCamera($('#preferences'))
 $('#cup').onclick=()=>start(null)
 $('#single').onclick=showTracks
 $('#jumps').onclick=()=>{cup=jumpSchool();begin()}
 $('#how').onclick=()=>{
  const modal=panel('<h2>Slik spiller du</h2>'+keys+'<button id="ok" class="button">Skjønner</button>')
  $('#ok').onclick=()=>modal.close()
 }
}
function start(index,laps){cup=createCup(index,laps);begin()}
function begin(){
 unlock();resetKeys();paused=null
 view=raceView(cup,language,pause,resetKeys,answer,()=>{stop();home()},retry,bit=>{buffered|=bit})
 touchControls()
 origin=performance.now()+(cup.training?900:3000)
 raf=requestAnimationFrame(run)
}
function stop(){
 cancelAnimationFrame(raf)
 view?.dispose();view=null;paused=null;resetKeys()
}
function pause(){
 if(!view||paused!==null)return
 paused=performance.now()
 cancelAnimationFrame(raf);resetKeys();sound(null)
 const modal=panel(`<div class="eyebrow">${cup.track.name}</div><h2>Pause</h2>${keys}
 <div class="action"><button class="button" id="resume">Fortsett</button><button class="tool" id="exit">Til hovedmenyen</button></div>`)
 function resume(){
  modal.close();origin+=performance.now()-paused
  paused=null;unlock();raf=requestAnimationFrame(run)
 }
 modal.oncancel=event=>{event.preventDefault();resume()}
 $('#resume').onclick=resume
 $('#exit').onclick=()=>{modal.close();stop();home()}
}
function retry(){if(cup?.training){resetKeys();cup.retry()}}
function advance(now){
 const t=(now-origin)/1000
 const target=Math.floor(t*60)/60
 let input=[...held.values()].reduce((a,b)=>a|b,0)
 while(!cup.done&&cup.time<target){
  const attempt=cup.attempt
  cup.step(input|buffered);buffered=0
  if(cup.attempt!==attempt){resetKeys();input=0}
 }
 return t
}
function answer(value){
 if(!view||paused!==null)return
 const current=cup.cars[0].quiz
 advance(performance.now())
 if(cup.cars[0].quiz===current&&!cup.answer(value))view.wrong()
}
function run(now){
 const t=advance(now)
 if(cup.done){stop();results();return}
 view.drive(cup.cars,t,now)
 raf=requestAnimationFrame(run)
}
function results(){
 const final=cup.no===cup.count,single=cup.count===1
 const place=cup.podium.indexOf(1)+1,points=cup.totals[1]
 const bestKey=single?'time-'+cup.idx+'-'+cup.laps:'cup-laps'
 const best=Number(read(bestKey))||0
 const ownTime=cup.result.find(c=>c.id===1).finish
 const value=single?ownTime:points
 const improved=!best||(single?value<best:value>best)
 const record=improved?value:best
 if(final&&improved)save(bestKey,value)
 const winner=cup.players[cup.podium[0]-1].name
 const title=place===1?(final?'Du vant!':'Du leder!'):(final?winner+' vant!':winner+' leder')
 const rows=cup.podium.map((id,i)=>{
  const player=cup.players[id-1],r=cup.result.find(c=>c.id===id)
  return `<li class="${id===1?'you':''}"><i>${i+1}.</i><b class="num" style="--paint:${tint(id)}">${id}</b>${player.name}<span>${single?(r.finish?finishTime(r.finish):'Ikke i mål'):'+'+r.gained}</span><strong>${cup.totals[id]} p</strong></li>`
 }).join('')
 app.innerHTML=`<header>${badge}<button class="tool" id="menu">Til hovedmenyen</button></header>
 <section class="standings"><div class="eyebrow">${single?'Enkeltløp':'Løp '+cup.no+' av '+cup.count} &nbsp; / &nbsp; ${cup.track.name} · ${lapText(cup.laps)}</div>
 <div class="summary"><div><h1>${title}</h1>
 <p>Din plassering${single?'':' sammenlagt'} er <b>${place}. plass</b> med ${points} poeng.</p>
 <p>Din tid · <b>${finishTime(ownTime)}</b>${single?'':'　Løpsvinner · '+cup.players[cup.result[0].id-1].name}</p>
 ${cup.stats.best?`<p>${cup.stats.count} triks landet · ${cup.stats.perfect} perfekt<br>Beste triks　<b>${cup.stats.name} · +${String(cup.stats.best).replace('.',',')} s</b></p>`:''}</div>
 <button class="button" id="next">${final?(single?'Kjør igjen':'Ny cup'):'Start løp '+(cup.no+1)}</button></div>
 <div class="line spread"><h3>${single?'Resultater':'Sammenlagt'}</h3><b class="aqua">${final?(improved&&best?'Ny rekord!':'Personlig rekord')+' · '+(single?finishTime(record):record+' poeng'):'Neste bane · '+tracks[cup.no].name+' · '+lapText(defaultLaps(cup.no,cup.no===1))}</b></div>
 <ol>${rows}</ol></section>`
 $('#menu').onclick=home
 $('#next').onclick=()=>{if(final)start(single?cup.idx:null,cup.laps);else if(cup.next())begin()}
 if(final&&place<=3){
  const stream=document.createElement('div');stream.className='celebrate';stream.setAttribute('aria-hidden','true')
  stream.innerHTML=Array.from({length:76},(_,i)=>`<i style="left:${i*37%103}%;background:${tint(i+1)};animation-delay:${i*7%19/10}s"></i>`).join('')
  app.append(stream);setTimeout(()=>stream.remove(),5100)
 }
}
function press(key,bit){
 if(!view||paused!==null||cup.cars[0].wait||cup.cars[0].fall)return
 held.set(key,bit);buffered|=bit
}
window.addEventListener('keydown',e=>{
 if(!view||paused!==null||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.code==='Escape'){e.preventDefault();pause();return}
 if(e.code==='KeyR'&&cup.training&&!e.repeat){e.preventDefault();retry();return}
 if(!bits[e.code])return
 e.preventDefault()
 if(!e.repeat)press(e.code,bits[e.code])
})
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',resetKeys)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function touchControls(){
 const touch=document.createElement('div')
 touch.className='touch'
 for(const [label,bit,air] of [['←',1],['→',2],['Brems',4,'Bakover'],['Sladd',8,'Stopp spinn'],['Boost',16,'Forover'],['Dytt',32],['Rull V',64],['Rull H',128]]){
  if(cup.training&&bit===32)continue
  const btn=document.createElement('button')
  if(bit===32)btn.className='onlyRoad'
  if(bit>=64)btn.className='onlyAir'
  if(air)btn.innerHTML=`<span class="onlyRoad">${label}</span><span class="onlyAir">${air}</span>`
  else btn.textContent=label
  btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);press(e.pointerId,bit)}
  btn.onlostpointercapture=e=>held.delete(e.pointerId)
  touch.append(btn)
 }
 $('#hud').append(touch)
}
home()
