import {languages,question,quizLabels} from './questions.js'
import {quizCount,quizDuration} from './quiz.js'

function element(tag,cls='',text=''){
 const el=document.createElement(tag)
 el.className=cls
 if(text)el.textContent=text
 return el
}
const language=code=>languages.find(l=>l.code===code)||languages[0]

export function mountLanguage(container,lang,onChange){
 const group=element('fieldset','gpLanguages')
 group.setAttribute('aria-label','Språk')
 const selected=language(lang)
 for(const {code,label,dir} of languages){
  const option=element('label'),input=element('input'),name=element('span','',label)
  input.type='radio';input.name='language';input.value=code
  input.checked=selected.code===code
  option.lang=code;option.dir=dir
  input.onchange=()=>{if(input.checked)onChange(code)}
  option.append(input,name)
  group.append(option)
 }
 container.insertBefore(group,container.querySelector(':scope > #join'))
}

export function createQuizUI(parent,lang,onAnswer){
 const {code,dir}=language(lang),labels=quizLabels(code)
 const format=new Intl.NumberFormat(code,{useGrouping:false})
 const dialog=element('dialog','gpQuiz'),result=element('div','gpResult')
 for(const el of [dialog,result]){el.lang=code;el.dir=dir}
 result.hidden=true
 result.setAttribute('role','status')
 dialog.setAttribute('aria-labelledby','gpPrompt')
 dialog.setAttribute('aria-describedby','gpProgress gpClock')
 dialog.addEventListener('cancel',event=>event.preventDefault())
 const top=element('div','gpTop'),progress=element('span','gpProgress')
 const clock=element('span','gpClock'),counter=element('b')
 progress.id='gpProgress';clock.id='gpClock'
 clock.setAttribute('role','timer')
 clock.append(counter,element('span','',labels.seconds))
 top.append(progress,clock)
 const meter=element('div','gpMeter'),fill=element('i')
 meter.append(fill)
 const content=element('div','gpContent'),prompt=element('h2','gpPrompt')
 const form=element('form','gpAnswers'),feedback=element('div','gpFeedback')
 prompt.id='gpPrompt';prompt.tabIndex=-1
 feedback.setAttribute('role','alert')
 content.append(prompt,form,feedback)
 dialog.append(top,meter,content)
 parent.append(dialog,result)

 let current=-1,input,buttons=[],lastAnswer,remaining=0,displayed=-1,noticeTimer
 function attempt(value){
  if(!dialog.open||remaining<=0||typeof value==='string'&&!value.trim())return
  feedback.textContent=''
  lastAnswer=value
  onAnswer(value)
 }
 form.onsubmit=event=>{
  event.preventDefault()
  if(input)attempt(input.value)
 }
 // Keep keys in the dialog. A held driving key must not type into a new
 // answer or activate an option as the player reaches the checkpoint.
 dialog.onkeydown=event=>{
  event.stopPropagation()
  if(event.isComposing||event.metaKey||event.ctrlKey||event.altKey)return
  if(event.repeat&&['KeyA','KeyD','KeyW','KeyS','Space','Enter','NumpadEnter'].includes(event.code)){
   event.preventDefault();return
  }
  if(!buttons.length)return
  const match=/^(?:Digit|Numpad)([1-9])$/.exec(event.code)
  if(match&&buttons[+match[1]-1]){
   event.preventDefault()
   if(!event.repeat)buttons[+match[1]-1].click()
  }
 }
 dialog.onkeyup=event=>event.stopPropagation()

 function show(index){
  if(current===index&&dialog.open)return
  const q=question(index,code)
  if(!q)return
  current=index;lastAnswer=undefined
  clearNotice()
  progress.textContent=[labels.heading,format.format(index+1),labels.of,format.format(quizCount)].join(' ')
  prompt.textContent=q.prompt
  feedback.textContent=''
  input=null;buttons=[];form.replaceChildren()
  form.dataset.kind=q.kind
  form.classList.toggle('gpLongChoices',!!q.choices?.some(word=>word.length>12))
  if(q.kind==='choice'){
   buttons=q.choices.map((word,i)=>{
    const choice=element('button','gpChoice')
    choice.type='button'
    choice.setAttribute('aria-keyshortcuts',String(i+1))
    choice.append(element('b','',format.format(i+1)),element('span','',word))
    choice.onclick=()=>attempt(i)
    form.append(choice)
    return choice
   })
  }else{
   input=element('input','input')
   input.type='text';input.autocomplete='off';input.autocapitalize='off'
   input.spellcheck=false;input.maxLength=48
   input.placeholder=labels.answer;input.setAttribute('aria-label',labels.answer)
   input.inputMode=q.kind==='number'?'numeric':'text'
   input.dir='auto';input.autofocus=true
   input.oninput=()=>{
    input.removeAttribute('aria-invalid')
    feedback.textContent=''
   }
   const submit=element('button','button gpSubmit',labels.submit)
   submit.type='submit'
   form.append(input,submit)
  }
  // Focus the question until the player deliberately selects an option.
  prompt.toggleAttribute('autofocus',!input)
  if(!dialog.open)dialog.showModal()
  const target=input||prompt
  target.focus({preventScroll:true})
  tick(quizDuration)
 }
 function tick(secondsLeft){
  if(!dialog.open)return
  remaining=Math.max(0,Math.min(quizDuration,secondsLeft))
  fill.style.transform='scaleX('+remaining/quizDuration+')'
  const s=Math.ceil(remaining)
  if(s===displayed)return
  displayed=s;counter.textContent=format.format(s)
  dialog.classList.toggle('gpUrgent',s<=3)
 }
 function wrong(){
  if(!dialog.open)return
  if(input){
   if(input.value!==lastAnswer)return
   input.setAttribute('aria-invalid','true')
   input.focus({preventScroll:true});input.select()
  }else buttons[lastAnswer]?.classList.add('gpMiss')
  feedback.textContent=labels.wrong
 }
 function clearNotice(){
  clearTimeout(noticeTimer)
  result.hidden=true;result.textContent=''
  parent.classList.remove('gpNotifying')
 }
 function hide(outcome){
  if(!dialog.open)return
  current=-1;dialog.close()
  form.replaceChildren();input=null;buttons=[]
  if(outcome!=='boost'&&outcome!=='timeout')return
  result.dataset.outcome=outcome
  result.hidden=false;result.textContent=labels[outcome]
  parent.classList.add('gpNotifying')
  noticeTimer=setTimeout(clearNotice,1400)
 }
 function destroy(){
  hide();clearNotice()
  dialog.remove();result.remove()
 }
 return {show,tick,wrong,hide,destroy}
}
