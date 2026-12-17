import * as T from 'three'
import {HALF} from './tracks.js'

const pi=Math.PI,both=[-1,1]
const ink=0x142437,cream=0xfff3ce,gold=0xffc34a,brass=0xb8702b,mahogany=0x682e29
const cedar=0x9f5031,green=0x0a7060,pine=0x123e41,ruby=0xe03c32,blue=0x136299

// Repeat the controls in the scene. An overhead board is readable on
// approach, then the open hoop and the landing use the same colour code.
export function stuntBoards({env,track,p,accent,strip,put,group,box,paint}){
 const twist=!!p.targetRoll,left=p.targetRoll>0
 const color=twist?'#e6aeff':'#54ffec'
 const face=paint(768,192,c=>{
  c.fillStyle='#131e39';c.fillRect(0,0,768,192)
  c.fillStyle=color;c.fillRect(28,21,148,150);c.fillRect(592,21,148,150)
  c.textAlign='center'
  for(const x of [102,666]){
   c.fillStyle='#131e39';c.font='900 135px sans-serif'
   if(twist)c.fillText(left?'Q':'E',x,143)
   else {
    c.beginPath();c.moveTo(x,38);c.lineTo(x+53,95);c.lineTo(x+19,95)
    c.lineTo(x+19,151);c.lineTo(x-19,151);c.lineTo(x-19,95);c.lineTo(x-53,95);c.fill()
   }
  }
  c.fillStyle='#fffcec';c.font='italic 900 117px Barlow, sans-serif'
  if(!twist)c.fillText('BOOST',384,136,366)
  else{
   // Side-specific diagonal roadway and a kart viewed from behind.
   c.save();c.translate(384,109);c.rotate((left?-1:1)*Math.abs(p.targetRoll)*pi/180)
   c.fillStyle=color;c.fillRect(-94,16,188,10)
   c.fillStyle='white';c.fillRect(-43,-17,86,20)
   c.beginPath();c.arc(0,-26,16,0,pi*2);c.fill()
   for(const s of both)c.fillRect(s*42-12,-14,24,27)
   c.restore()
   c.fillStyle=color
   for(const x of [258,510]){
    const dir=(x<384?1:-1)*(left?1:-1)
    c.fillRect(x-8,59,16,72)
    c.beginPath();c.moveTo(x,95+dir*62);c.lineTo(x-31,95+dir*24);c.lineTo(x+31,95+dir*24);c.fill()
   }
  }
 })
 function board(d,height,w){
  const f=track.frame(d),g=group(env,f.x,f.y,f.z,Math.atan2(-f.rz,f.rx))
  box(g,ink,0,height,0,w+1.3,w/4+1.3,1.2)
  box(g,accent,0,height,.65,w+.66,w/4+.66,.25)
  put(g,new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:face}),0,height,.81)
  return g
 }
 const gate=board(p.s-(twist?39:p.armAt),9.2,19)
 for(const side of both){
  box(gate,ink,side*13,4,0,1.26,14,1.26)
  box(gate,accent,side*12,9,0,4.7,1.46,.84)
  for(const y of [1,3,5])box(gate,cream,side*13,y,0,1.33,.82,1.33)
 }
 if(twist){
  const mid=p.s+p.landing*.49
  board(mid,track.frame(p.s).y+p.height+3.3*p.flight*p.flight-track.frame(mid).y+17,16)
 }
 const first=p.s+(twist?p.landing-21:p.boostGap)
 const last=p.s+p.landing+19
 // A coloured sill closes each exposed cross-section of the cut road.
 if(p.boostGap)for(const d of [p.s,first]){
  const f=track.frame(d),sill=group(env,f.x,f.y-.54,f.z,Math.atan2(-f.rz,f.rx))
  sill.rotation.z=Math.atan(f.bank)
  box(sill,ink,0,-.38,0,2*HALF,1.78,.91)
  for(let i=-5;i<=5;i++)box(sill,i%2?cream:accent,i*1.9,.02,.51,1.84,.91,.21)
 }
 // Along the tilted edges the uprights grow normal to the landing,
 // making the required angle obvious even from high above the road.
 const lane=paint(512,768,(c,w,h)=>{
  c.fillStyle=twist?'#861fc7':'#038680';c.fillRect(0,0,w,h)
  for(const x of [0,w-39]){
   c.fillStyle='#171e3b';c.fillRect(x,0,39,h)
   for(let i=0;i<10;i++){
    c.fillStyle=i%2?color:'#fff0be';c.fillRect(x+5,i*h/10+2,29,h/10-4)
   }
  }
  for(const y of [70,260,450]){
   c.strokeStyle=color;c.lineWidth=31;c.beginPath()
   c.moveTo(95,y+83);c.lineTo(256,y);c.lineTo(417,y+83);c.stroke()
  }
  c.fillStyle='#fffaf1'
  for(let i=0;i<7;i++)c.fillRect(69+55*i,632,43,98)
 })
 strip(env,Array.from({length:51},(_,i)=>both.map(s=>[first+(last-first)*i/50,s*9.58,.055])),
  new T.MeshBasicMaterial({map:lane,side:T.DoubleSide}))
 for(const s of both)for(let i=0;i<=3;i++){
  const f=track.frame(first+(last-first)*i/3,s*14.6)
  const post=group(env,f.x,f.y,f.z,Math.atan2(-f.rz,f.rx))
  post.rotation.z=Math.atan(f.bank)
  box(post,ink,0,.4,0,1.24,5.7,1.54)
  box(post,accent,0,2,0,1.35,2.9,1.66)
  box(post,cream,0,3.38,0,1.42,.57,1.73)
  box(post,accent,-s*3,-.56,0,6.4,.86,1)
 }
}

export function office({scene,env,track,box,cyl,group,put,paint,sign,pencil,on}){
 const face=(g,map,w,h,x,y,z,rx=0,lit=false)=>{
  const material=lit?new T.MeshStandardMaterial({map}):new T.MeshBasicMaterial({map})
  return put(g,new T.PlaneGeometry(w,h),material,x,y,z,rx)
 }
 const disk=(g,color,x,y,z,r,d)=>cyl(g,color,x,y,z,r,d,0,r>5?32:10).rotation.x=pi/2
 const ring=(g,color,x,y,z,r,tube,rx=0)=>put(g,new T.TorusGeometry(r,tube,6,32),color,x,y,z,rx)
 let seed=315
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const wood=paint(1024,512,(c,w,h)=>{
  c.fillStyle='#ad6336';c.fillRect(0,0,w,h)
  for(let j=0;j<1200;j++){
   const v=rand()*h
   c.lineWidth=rand()*3
   c.strokeStyle=j%2?'#ffc47222':'#4b17141c'
   c.beginPath()
   for(let i=0;i<=32;i++){
    const x=w*i/32
    c.lineTo(x,v+3*Math.sin(i*pi/8+v*.11)+.8*Math.sin(i*pi/4+v))
   }
   c.stroke()
  }
  for(let i=0;i<h;i+=128){
   c.fillStyle='#682928bb';c.fillRect(0,i,w,2)
   c.fillStyle='#ffda952b';c.fillRect(0,i+2,w,5)
  }
 })
 wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(3,4)
 const desktop=face(scene,wood,515,440,0,-.18,0,-pi/2,true)
 desktop.receiveShadow=true

 // The panorama is painted once and shared between deep-set windows.
 const view=paint(1024,512,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h)
  for(const [t,col] of [[0,'#39a6c8'],[.38,'#9ce0e8'],[.72,'#fff6c5'],[1,'#ffd689']])sky.addColorStop(t,col)
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.fillStyle='#fff9dc';c.beginPath();c.arc(353,268,71,0,2*pi);c.fill()
  for(let j=0;j<9;j++){
   const a=rand()*w,b=rand()*230+50
   c.fillStyle='#fffdf1ab'
   for(let i=-2;i<=2;i++){
    c.beginPath();c.ellipse(a+i*34,b,49,30-Math.abs(i)*11,0,0,2*pi);c.fill()
   }
  }
  for(let j=0;j<3;j++){
   c.fillStyle=['#93adb0','#689790','#4b7771'][j]
   c.beginPath();c.moveTo(0,h)
   for(let x=0;x<=w;x+=8)c.lineTo(x,343+j*59+Math.sin(x*.011+4*j)*39+Math.cos(x*.028)*14-26*rand()*j)
   c.lineTo(w,h);c.fill()
  }
 })
 function windowBay(g,x){
  const frame=group(g,x,58,4)
  box(frame,cedar,0,0,0,180,92,4)
  face(frame,view,171,83,0,0,2.1)
  for(let i=-2;i<=2;i++)box(frame,cream,i*43,0,3,2.7,86,3)
  for(const y of [-42,18,42])box(frame,cream,0,y,3.4,175,2.4,4)
  box(frame,mahogany,0,-45,5,188,5,12)
  box(frame,brass,0,-43,10,190,2,3)
  for(let i=0;i<4;i++)box(frame,0xb46c3e,0,41-i*5,6,178,3.8,2.1).rotation.x=.42
 }
 function shelves(g,x){
  const shelf=group(g,x,0,6)
  box(shelf,mahogany,0,56,0,125,112,6)
  for(let i=0;i<=4;i++){
   const y=25*i+4
   box(shelf,cedar,0,y,7,122,3.9,17)
   box(shelf,brass,0,y+.4,15.8,122,.88,.74)
   if(i===4)break
   for(let j=0;j<12;j++){
    const dx=(j-5.5)*9.38,h=15+rand()*6
    const col=[pine,blue,0xc65336,0xd18736,0x7d2331][(i+Math.floor(j/3))%5]
    box(shelf,col,dx,y+2+h/2,6,8.83,h,13)
    box(shelf,cream,dx,y+2.6+h*.57,12.7,5.7,7,.51)
    disk(shelf,ink,dx,y+5,12.8,1.3,.61)
   }
  }
  for(const s of both)box(shelf,cedar,s*60,54,7,4,103,18)
  box(shelf,mahogany,0,109,6,133,6,22)
 }
 function clock(g,x){
  const y=64
  disk(g,ink,x,y,4,27,5)
  disk(g,cream,x,y,7,25,1.2)
  ring(g,brass,x,y,8,25,1.6)
  const dial=group(g,x,y,8)
  for(let i=0;i<60;i++){
   const mark=group(dial);mark.rotation.z=i*pi/30
   box(mark,ink,0,21.1,0,i%5?.5:1.5,i%5?1.6:4,.48)
  }
  for(const [a,l,r] of [[.83,14,1.65],[-1.05,18,1.2],[-2.78,20,.66]]){
   const pin=group(dial);pin.rotation.z=a
   box(pin,l===20?ruby:ink,0,l*.5,.8,r,l+4,.58)
  }
  disk(dial,ruby,0,0,1.4,2.2,1)
 }
 function plaque(g,x,y,z,w,h,label){
  const f=group(g,x,y,z)
  box(f,mahogany,0,0,0,w+5,h+5,4)
  box(f,brass,0,0,2,w+2,h+2,1)
  box(f,pine,0,0,2.7,w,h,.6)
  sign(f,label,w*.92,h*.81,0,0,3.16,'#123e41','#ffedb0')
  for(const s of both)for(const t of both)disk(f,gold,s*(w/2-1),t*(h/2-1),3,.71,.33)
 }
 for(const side of both){
  const wall=group(env,0,0,side*218,side===1?pi:0)
  const end=group(env,side*254,0,0,-side*pi/2)
  for(const [g,w] of [[wall,512],[end,438]]){
   box(g,0x446963,0,62,0,w,130,3)
   box(g,mahogany,0,12,1.9,w,26,3)
   for(const y of [8,26,110,119])box(g,y%10?brass:cedar,0,y,3,w,2.3,3)
   for(let x=-w/2+15;x<w/2;x+=30)box(g,0x37605b,x,68,1.82,1,82,.8)
  }
  if(side===1){
   windowBay(wall,-134);windowBay(wall,138);clock(wall,0)
   shelves(end,-129)
   plaque(end,115,55,4,151,30,'REKTORS KONTOR')
   clock(end,-22)
  }else{
   windowBay(end,114);shelves(end,-122)
   for(const x of [-167,167])shelves(wall,x)
   windowBay(wall,0)
  }
 }
 // Exclude the ceiling from the baked shadow caster.
 box(scene,0xf9cf96,0,125,0,512,3,440)

 // Distinct objects bracket the straights. Everything here sits on the
 // walnut desktop, including the fasteners holding the course up.
 function lamp(g){
  cyl(g,green,0,1.5,0,17,3,0,24,15)
  cyl(g,gold,0,3.4,0,14,.92,0,24)
  cyl(g,green,0,5,0,13,2.4,0,24,9)
  cyl(g,brass,0,28,0,2.3,44)
  for(const y of [8,13,39,43])cyl(g,gold,0,y,0,3,1.4)
  cyl(g,brass,0,46,0,1.1,54,pi/2)
  for(const s of both){
   cyl(g,brass,26*s,55,0,1.22,20)
   disk(g,gold,26*s,65,0,3,3)
  }
  // A half-cylinder shade with opaque end caps and a lit underside.
  const shade=group(g,0,61,0)
  shade.rotation.x=-.16
  const hood=(color,r,w)=>put(shade,new T.CylinderGeometry(r,r,w,24,1,false,0,pi),color,0,0,0,0,0,pi/2)
  hood(0x079465,13.5,50)
  for(const s of both){
   box(shade,gold,0,.3,s*13.5,50,1.3,1.32)
   hood(brass,13.69,1.41).position.x=s*23.8
  }
  box(shade,new T.MeshBasicMaterial({color:0xffeca9}),0,-.2,0,45,1,24)
  cyl(g,brass,17,50,10,.34,24)
  cyl(g,gold,17,38,10,1.4,3)
  const glow=paint(128,128,c=>{
   const v=c.createRadialGradient(64,64,4,64,64,64)
   v.addColorStop(0,'#fff68899');v.addColorStop(1,'#ffd02800')
   c.fillStyle=v;c.fillRect(0,0,128,128)
  })
  put(g,new T.PlaneGeometry(108,92),new T.MeshBasicMaterial({map:glow,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),0,-.06,0,-pi/2)
 }

 function mug(g){
  cyl(g,ruby,0,19,0,15,38,0,36,17)
  ring(g,ruby,17,20,0,10,3.5)
  ring(g,cream,0,38,0,16.55,1,-pi/2)
  cyl(g,0x361917,0,38.14,0,15.9,.28,0,36)
  ring(g,0xb7743f,0,38.3,0,13.7,.92,pi/2)
  disk(g,cream,0,20,15.8,10,1.4)
  disk(g,ink,0,20,16.6,8.87,.4)
  const star=new T.Shape()
  for(let i=0;i<=10;i++){
   const a=i*pi/5,r=i%2?3.3:7.4
   star.lineTo(Math.sin(a)*r,Math.cos(a)*r)
  }
  put(g,new T.ShapeGeometry(star),gold,0,20,16.91)
 }

 function cup(g){
  box(g,mahogany,0,4,0,36,8,28)
  box(g,ink,0,10,0,32,6,23)
  box(g,gold,0,7,14.1,26,9,.5)
  sign(g,'SKOLECUP',24,5.6,0,7,14.4,'#ffc34a','#311e34')
  for(const s of both)ring(g,brass,s*19,43,0,10,2.2)
  for(const [y,r,h,t] of [[15,14,4,10],[19,9,4,4],[24,4,6,4],[29,4,4,11],[35,11,8,18],[46,18,14,20],[55,22,4,22]]){
   cyl(g,y===24||y===35?brass:gold,0,y,0,r,h,0,28,t)
  }
  cyl(g,0xb2661e,0,57,0,19,.5,0,28)
  for(const y of [17,29,53])cyl(g,cream,0,y,0,y===53?20.34:10.3,.8,0,28)
  disk(g,pine,0,44,18.63,7,1.76)
  ring(g,cream,0,44,19.4,7,.7)
  box(g,cream,0,44,19.73,2,8,.6)
  box(g,cream,-1.58,46.5,19.7,4,2,.56,0,.6)
 }

 function phone(g){
  // Red telephone, a sloping rotary dial and a coiled cord.
  box(g,ink,0,2,0,41,4,34)
  box(g,ruby,0,9,0,44,12,36)
  box(g,ruby,0,16,-7,38,12,22)
  const dial=group(g,0,16,6);dial.rotation.x=-1.04
  disk(dial,ink,0,0,0,13.5,2.8)
  disk(dial,cream,0,0,1,11.8,.9)
  disk(dial,ruby,0,0,1.7,6.5,.7)
  for(let i=0;i<10;i++)disk(dial,ink,Math.sin(.59*i)*9.2,Math.cos(.59*i)*9.2,1.7,1.83,.6)
  cyl(g,ruby,0,30,-8,4.9,43,pi/2)
  for(const s of both){
   box(g,mahogany,12*s,25,-8,4,6,7)
   cyl(g,ruby,21*s,27,-8,8,11,0,16,5)
   cyl(g,ink,21*s,21,-8,8.5,2)
  }
  const loops=Array.from({length:113},(_,i)=>{
   const t=i/112
   return new T.Vector3(-23-10*Math.sin(t*pi)-3*Math.sin(28*pi*t),25-21*t,-7+3*Math.cos(28*pi*t))
  })
  put(g,new T.TubeGeometry(new T.CatmullRomCurve3(loops),112,.85,5),ink)
 }

 function computer(g){
  box(g,ink,0,2,2,44,4,22)
  box(g,ink,0,14,0,15,24,9)
  box(g,ink,0,42,0,80,48,5)
  const display=paint(1024,576,(c,w,h)=>{
   const bg=c.createLinearGradient(0,0,0,h)
   bg.addColorStop(0,'#2f2056');bg.addColorStop(1,'#d35451')
   c.fillStyle=bg;c.fillRect(0,0,w,h)
   c.fillStyle='#ffbc5b';c.beginPath();c.arc(512,308,194,0,2*pi);c.fill()
   for(let i=0;i<8;i++){c.fillStyle='#b24762';c.fillRect(0,302+i*20,w,i*1.8)}
   c.fillStyle='#15203a'
   for(let x=0;x<w;x+=34){
    const y=186+Math.sin(x*.04)*25+Math.cos(x*.028)*58+265*Math.sin(x*pi/w)
    c.fillRect(x,y,34,h-y)
    for(let j=0;j<6;j++){
     c.fillStyle=rand()>.5?'#f3a250':'#416694'
     c.fillRect(x+8,y+19+31*j,12,11)
    }
    c.fillStyle='#15203a'
   }
   c.textAlign='center';c.font='italic 900 105px Barlow, sans-serif'
   c.fillText('FRIMINUTT GP',514,306)
   c.fillStyle='#fffcdf';c.fillText('FRIMINUTT GP',505,296)
   for(let i=0;i<32;i++)for(let j=0;j<2;j++){
    c.fillStyle=(i+j)%2?'#17213a':'#fff4db';c.fillRect(i*32,h-j*32-32,32,32)
   }
  })
  face(g,display,76,42,0,43,2.6)
  box(g,cream,0,20,2.6,5,.8,.35)
  box(g,ink,0,1,20,66,2,21)
  for(let i=-6;i<=6;i++)for(let j=0;j<=3;j++){
   if(j===3&&Math.abs(i)<=2)continue
   box(g,i===6&&j===2?ruby:cream,i*4.9,3,13+j*4.8,4.24,2.6,4.21)
  }
  box(g,cream,0,3,27.4,24,2.6,4.2)
 }
 function plant(g){
  cyl(g,cedar,0,10,0,10,20,0,16,15)
  cyl(g,cream,0,20,0,16,4,0,16)
  cyl(g,mahogany,0,22,0,14,1)
  for(let i=0;i<16;i++){
   const leaf=group(g,0,21,0,2.4*i)
   leaf.rotation.order='YXZ';leaf.rotation.z=.11+.79*i/16
   const h=41-i
   put(leaf,new T.OctahedronGeometry(1),[0x087259,0x5f992f,0x8ac245,0x1b5640][i%4],0,h*.5,0).scale.set(3,h*.6,7)
  }
 }
 function stamp(g){
  box(g,cedar,0,4,0,39,5,19);box(g,ruby,0,1,0,37,2,17)
  cyl(g,brass,0,9,0,9,5,0,16,5)
  cyl(g,mahogany,0,19,0,4,16,0,18,7)
  put(g,new T.SphereGeometry(11,20,12),mahogany,0,32,0)
  sign(g,'GODKJENT',35,4,0,4,9.64,'#9f5031','#ffedcf')
 }
 function files(g,n){
  for(let j=0;j<n;j++){
   const f=group(g,0,j*4.3+2,0,.12*Math.sin(j*3.4))
   box(f,[ruby,green,blue,gold][j%4],0,0,0,43,4.24,31)
   box(f,cream,0,0,1,42.8,3.4,30.8)
   box(f,[ruby,green,blue,gold][j%4],9,0,16,7,4.24,3)
  }
  pencil(group(g,0,n*4.3+1.5,0,-.25),32,1.5)
 }
 const plate=group(env,-23,0,99,-1.01)
 box(plate,mahogany,0,1.92,0,77,4,16)
 box(plate,brass,0,3.85,0,75,1,15)
 plaque(plate,0,15,0,65,17,'REKTOR')
 lamp(group(env,94,0,96,-.78))
 mug(group(env,-4,0,192,-1.94))
 files(group(env,128,0,191,.12),5)
 plant(group(env,226,0,25))
 stamp(group(env,21,0,100,.6))
 computer(group(env,87,0,-9,.13))
 phone(group(env,-23,0,0,.5))
 files(group(env,-78,0,103,.49),4)
 plant(group(env,163,0,0))
 files(group(env,-71,0,-9,-.13),5)
 cup(group(env,43,0,-106,-.6))
 stamp(group(env,131,0,-102,2.4))
 files(group(env,-66,0,-107,-.3),6)
 plant(group(env,-146,0,-67))
 lamp(group(env,-147,0,35,-1.14))
 mug(group(env,-140,0,104,-1.66))

 // Short brass spindles support the middle, leaving both outer edges
 // exposed. Never span an opening or interfere with the landing angle.
 for(let s=18;s<track.len;s+=32){
  if(track.gapAt(s)||track.gapAt(s+7)||track.gapAt(s-7))continue
  const f=track.frame(s)
  if(f.y<5.2)continue
  const h=f.y-1.25
  cyl(env,mahogany,f.x,h/2,f.z,3.45,h,0,8,2.7)
  cyl(env,brass,f.x,1,f.z,5.6,2,0,12)
  box(on(s),brass,0,-1.48,0,17,1,4)
 }
}
