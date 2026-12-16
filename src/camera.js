const key='friminutt-view'
const requested=new URLSearchParams(location.search).get('kamera')
export let firstPerson=requested==='1'
try{
 if(requested===null)firstPerson=localStorage.getItem(key)==='seat'
 else localStorage.setItem(key,firstPerson?'seat':'chase')
}catch{}

const icon='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3z" stroke-linejoin="round"/><circle cx="12" cy="13" r="4"/></svg>'
export function mountCamera(holder,driving=false){
 const root=document.createElement('div')
 root.className=driving?'cameraSwitch':'cameraMenu'
 root.setAttribute('role','group')
 root.setAttribute('aria-label','Kameravinkel')
 const options=driving?['']:['Bak bilen','Førersete']
 const buttons=options.map((label,i)=>{
  const b=document.createElement('button')
  b.type='button'
  b.textContent=label
  b.dataset.camera=i
  b.onclick=()=>select(driving?!firstPerson:i===1)
  root.append(b)
  return b
 })
 function select(seat){
  firstPerson=seat
  try{localStorage.setItem(key,seat?'seat':'chase')}catch{}
  update()
 }
 function update(){
  if(driving){
   const b=buttons[0],dest=firstPerson?'Bak bilen':'Førersete'
   b.className='tool'
   b.innerHTML=icon+'<span>'+dest+'</span><kbd>C</kbd>'
   b.title='Bytt kamera med C'
   b.setAttribute('aria-label','Bytt kamera til '+dest.toLowerCase())
   b.setAttribute('aria-keyshortcuts','C')
   document.querySelector('#hud').classList.toggle('inSeat',firstPerson)
  }else buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(firstPerson===(i===1))))
 }
 holder.prepend(root)
 update()
}

window.addEventListener('keydown',event=>{
 if(event.code!=='KeyC'||event.repeat||event.metaKey||event.ctrlKey||event.altKey||event.isComposing)return
 if(event.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return
 const button=document.querySelector('.cameraSwitch button')||document.querySelector('.cameraMenu [aria-pressed="false"]')
 if(button){event.preventDefault();button.click()}
})
