import {tint} from './race.js'
export function raceMap(canvas,route,small=false){
 const ctx=canvas.getContext('2d'),layer=document.createElement('canvas'),bg=layer.getContext('2d')
 const coords=Array.from({length:480},(_,i)=>route.frame(i/480*route.len))
 const values=key=>coords.map(p=>p[key]),min=key=>Math.min(...values(key)),max=key=>Math.max(...values(key))
 const w=max('x')-min('x'),h=max('z')-min('z'),cx=min('x')+w/2,cy=min('z')+h/2
 let width,height,scale,r
 const xy=p=>[(p.x-cx)*scale+width/2,(p.z-cy)*scale+height/2]
 function resize(){
  const d=Math.min(2,devicePixelRatio||1)
  width=canvas.clientWidth;height=canvas.clientHeight
  if(!width||!height)return
  canvas.width=layer.width=Math.round(width*d);canvas.height=layer.height=Math.round(height*d)
  bg.scale(d,d)
  scale=Math.min(width/(w+53),height/(h+49))
  r=small?3.5:Math.max(10,Math.min(24,scale*6.1))
  if(!small){
   bg.fillStyle='#b0d7ff1b'
   for(let x=0;x<width;x+=22)for(let y=0;y<height;y+=22)bg.fillRect(x,y,1.5,1.5)
  }
  bg.lineJoin='round';bg.beginPath()
  coords.forEach(p=>bg.lineTo(...xy(p)));bg.closePath()
  const stroke=(color,size,dash=[])=>{bg.strokeStyle=color;bg.lineWidth=size;bg.setLineDash(dash);bg.stroke()}
  if(small)stroke('#abc7deae',6)
  else{
   stroke('#080f19',scale*27);stroke('#faf2cd',scale*24);stroke(route.color,scale*24,[7*scale,7*scale]);stroke('#122139',scale*21);stroke('#30475f',scale*18)
   stroke('#7792a2',1.5,[8,10])
   bg.save();bg.translate(...xy(coords[0]));bg.rotate(Math.atan2(coords[0].rz,coords[0].rx))
   for(let i=0;i<10;i++)for(let j=0;j<3;j++){
    bg.fillStyle=(i+j)%2?'#fff':'#06101d';bg.fillRect((i-5)*2*scale,j*scale*2,scale*2,scale*2)
   }
   bg.restore()
   for(const pad of route.pads){
    if(pad.jump)continue
    bg.save();bg.translate(...xy(route.frame(pad.s,pad.x)));bg.fillStyle='#45ebdd';bg.rotate(Math.atan2(route.frame(pad.s).rz,route.frame(pad.s).rx))
    bg.fillRect(-2*scale,-2*scale,4*scale,4*scale);bg.restore()
   }
  }
  for(const pad of route.pads.filter(p=>p.jump)){
   const f=route.frame(pad.s,pad.x),a=small?4:Math.max(6,scale*4)
   const signal=pad.boostGap?'#57fff1':pad.targetRoll?'#edb5ff':'#ffb132'
   if(pad.boostGap||pad.targetRoll){
    const extent=pad.boostGap||pad.landing
    bg.save()
    bg.beginPath()
    for(let i=0;i<=16;i++)bg.lineTo(...xy(route.frame(pad.s+extent*i/16)))
    stroke('#0b1628',small?6:scale*21)
    stroke(signal,small?2:scale*2.5,small?[3,3]:[scale*5,scale*4])
    if(!small){
     const [x,y]=xy(route.frame(pad.s+extent*.5))
     const text=pad.boostGap?'↑  '+pad.boostGap+' m':(pad.targetRoll>0?'Q':'E')+'  45°'
     bg.font='900 '+Math.max(11,scale*8.8)+'px DM, sans-serif'
     const width=bg.measureText(text).width+scale*10
     bg.fillStyle='#0b1628'
     bg.fillRect(x-width/2,y-7*scale,width,14*scale)
     bg.fillStyle=signal;bg.textAlign='center';bg.textBaseline='middle'
     bg.fillText(text,x,y)
    }
    bg.restore()
   }
   bg.save();bg.translate(...xy(f));bg.rotate(Math.atan2(-f.rx,f.rz))
   bg.setLineDash([]);bg.lineWidth=small?2:3;bg.strokeStyle=signal
   bg.beginPath()
   for(const x of [-a,0]){bg.moveTo(x,-a);bg.lineTo(x+a,0);bg.lineTo(x,a)}
   bg.stroke();bg.restore()
  }
 }
 return (cars,follow=[])=>{
  if(canvas.clientWidth!==width||canvas.clientHeight!==height)resize()
  if(!width||!height)return
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(layer,0,0);ctx.scale(canvas.width/width,canvas.height/height)
  const dots=cars.filter(c=>!c.finish).map(c=>{const [x,y]=xy(route.frame(c.s,c.x));return {x,y,c,focus:follow.includes(c.id)}})
  if(!small)for(let n=0;n<18;n++){
   for(let i=0;i<dots.length;i++)for(let j=i+1;j<dots.length;j++){
   const a=dots[i],b=dots[j],x=a.x-b.x||.001,y=a.y-b.y||.01,d=Math.hypot(x,y)
   if(d<2*r+2){
    const force=(2*r+2-d)*.5/d
    a.x+=x*force;a.y+=y*force;b.x-=x*force;b.y-=y*force
   }
   }
   for(const dot of dots){
    dot.x=Math.min(width-r-6,Math.max(r+6,dot.x))
    dot.y=Math.min(height-r-6,Math.max(r+6,dot.y))
   }
  }
  for(const {x,y,c,focus} of dots.sort((a,b)=>a.focus-b.focus)){
   const circle=(size,col)=>{ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fillStyle=col;ctx.fill()}
   if(c.wait>0&&!small){
    ctx.beginPath();ctx.arc(x,y,r+3,-Math.PI/2,Math.PI*(c.wait/5-.5))
    ctx.lineWidth=3.8;ctx.strokeStyle='#ffdb63';ctx.stroke()
   }
   if(focus)circle(r+(small?3:5),'#ffffff')
   if(c.jump||c.crash||c.award)circle(r+(small?1.8:3),c.crash?'#ff516a':c.award?'#39ffe3':'#ffba2f')
   circle(r+1.6,'#0a1220');circle(r,tint(c.id))
   if(!small){ctx.font='900 '+Math.max(12,r*1.08)+'px DM, sans-serif';ctx.fillStyle='#101729';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.id,x,y+1)}
  }
 }
}
