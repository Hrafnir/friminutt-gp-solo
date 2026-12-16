import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {tint,obstacle,clamp,jumpY,gap,HALF,rampHeight,driftLevel,fallDuration} from './race.js'
import {landmarks} from './landmarks.js'
import {gates,quizCount} from './quiz.js'
const PI=Math.PI,TAU=2*PI
const white=0xfff8de,navy=0x16243a,dark=0x151924,orange=0xff6021,blue=0x138ba8,gold=0xffc335
const V=(...a)=>new T.Vector3(...a)
const paint=(w,h,draw)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.62})
function put(group,geo,material,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 const m=new T.Mesh(geo,material?.isMaterial?material:mat(material));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);group.add(m);return m
}
const box=(g,c,x,y,z,w,h,d,ry=0,rz=0)=>put(g,new T.BoxGeometry(w,h,d),c,x,y,z,0,ry,rz)
const smooth=(g,c,x,y,z,w,h,d,r=.08)=>put(g,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
const cyl=(g,c,x,y,z,r,h,rz=0,n=14,top=r)=>put(g,new T.CylinderGeometry(top,r,h,n),c,x,y,z,0,0,rz)
function sphere(g,c,x,y,z,r,sx=1,sy=1,sz=1){
 const m=put(g,new T.SphereGeometry(r,20,14),c,x,y,z);m.scale.set(sx,sy,sz);return m
}
function group(parent,x=0,y=0,z=0,angle=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.rotation.y=angle;return g
}
// Bake colored primitives into a few draw calls. Geometry stays local to its movable parent.
function bake(parent){
 parent.updateWorldMatrix(true,true)
 const inverse=parent.matrixWorld.clone().invert(),parts=[],clear=[]
 parent.traverse(m=>{
  if(!m.isMesh||m.material.map||m.material.transparent||m.material.isMeshBasicMaterial)return
  const geom=m.geometry.index?m.geometry.toNonIndexed():m.geometry
  geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld))
  geom.deleteAttribute('uv')
  const values=new Float32Array(geom.attributes.position.count*3),col=m.material.color
  for(let i=0;i<values.length;i+=3)col.toArray(values,i)
  geom.setAttribute('color',new T.BufferAttribute(values,3));parts.push(geom);clear.push(m)
 })
 if(!parts.length)return
 for(const m of clear){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
 const mesh=put(parent,mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.61}))
 for(const p of parts)p.dispose()
 return mesh
}
function sign(g,text,w,h,x,y,z,bg='#132238',fg='#fffcee',flip=false){
 const tex=paint(1024,160,c=>{
  c.fillStyle=bg;c.fillRect(0,0,1024,160);c.fillStyle=fg;c.font='italic 800 134px Barlow, sans-serif';c.textAlign='center'
  c.fillText(text,512,126,964)
 })
 return put(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z,0,flip?PI:0)
}
function roadMap(idx){
 let seed=454545
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const map=paint(1024,1024,(c,w,h)=>{
  c.fillStyle=['#bd864b','#d69953','#465475'][idx];c.fillRect(0,0,w,h)
  if(idx<2){
   const width=idx?64:256
   for(let x=0;x<w;x+=width){
    c.fillStyle='rgba(255,218,169,'+rand()*.23+')';c.fillRect(x,0,width,h)
    c.fillStyle='#46241038';c.fillRect(x,0,2,h);c.fillRect(x,Math.floor(rand()*h),width,2)
   }
   for(let i=0;i<2400;i++){c.fillStyle=i%2?'#6c331917':'#fff5b21c';c.fillRect(rand()*w,rand()*h,rand()*3,2+rand()*100)}
   if(idx){c.strokeStyle='#126e8c';c.lineWidth=10;c.beginPath();c.arc(512,512,380,0,TAU);c.stroke();c.fillStyle='#fffcde';c.fillRect(0,505,w,12)}
  }
  for(let i=0;i<(idx===2?62000:16000);i++){c.fillStyle=i%2?'#fff5df26':'#2a181c20';c.fillRect(rand()*w,rand()*h,rand()*2+1,rand()*3+1)}
  const shade=c.createLinearGradient(0,0,w,0)
  for(const [s,a] of [[0,.55],[.1,.13],[.27,0],[.8,0],[.92,.12],[1,.65]])shade.addColorStop(s,'rgba(11,27,51,'+a+')')
  c.fillStyle=shade;c.fillRect(0,0,w,h)
  // Paint the curbs into the road itself. The last pixel is the fall line.
  for(const x of [0,976]){
   c.fillStyle='#fff9dd';c.fillRect(x,0,48,h)
   c.fillStyle=['#ee3f1b','#057e9c','#ff6331'][idx]
   for(let i=0;i<4;i++)c.fillRect(x,256*i,48,128)
  }
  for(const x of [52,964]){c.fillStyle='#fffce9';c.fillRect(x,0,8,h)}
  for(const x of [85,934]){c.fillStyle='#fffbdcaa';for(let i=0;i<4;i++)c.fillRect(x,256*i,5,120)}
 })
 map.wrapT=T.RepeatWrapping;return map
}
// Rotate the road slopes into the kart's heading. Pitch and roll keep the
// wheels on the surface without letting the bank change the horizontal yaw.
function orient(g,f,heading=0){
 const cos=Math.cos(heading),sin=Math.sin(heading)
 const pitch=Math.atan(f.grade*cos+f.bank*sin)
 const bank=f.bank*cos-f.grade*sin
 g.rotation.set(pitch,-Math.atan2(f.rz,f.rx)-heading,Math.atan(bank*Math.cos(pitch)),'YXZ')
 return g
}
function surface(g,track,a,b,h,map,repeat,base=white,endH=h){
 const positions=[],uv=[],indices=[],steps=Math.ceil(track.len/1.7)
 for(let i=0;i<=steps;i++){
  for(const j of [0,1]){
   const f=track.frame(i/steps*track.len,j?b:a);positions.push(f.x,f.y+(j?endH:h),f.z);uv.push(j,i/steps*repeat)
  }
  const j=i*2;if(i)indices.push(j-2,j-1,j,j,j-1,j+1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals()
 const road=put(g,geo,new T.MeshStandardMaterial({color:base,map,side:T.DoubleSide,roughness:.68}))
 road.receiveShadow=true
 return road
}
function pencil(g,length,r){
 cyl(g,0xffb407,0,0,0,r,length,PI/2,6)
 cyl(g,0xc5cbd0,-length/2,0,0,r*1.05,r*1.1,PI/2)
 cyl(g,0xfc6a5c,-length/2-r,0,0,r,1.2*r,PI/2)
 cyl(g,0xffd8a2,length/2+r,0,0,r,r*2,-PI/2,8,r*.22)
 cyl(g,navy,length/2+2.23*r,0,0,r*.25,.6*r,-PI/2,8,0)
}
function buildScene(scene,track,shadow){
 const idx=track.index,env=group(scene),L=track.len
 const on=(s,x=0,y=0,root=env)=>{
  const f=track.frame(s,x);return orient(group(root,f.x,f.y+y,f.z),f)
 }
 const base=idx===2?0x619481:idx?0xbb7742:0xdba466
 box(env,base,0,-1.2,0,560,2,398)
 surface(scene,track,-HALF,HALF,0,roadMap(idx),Math.round(L/18))
 surface(scene,track,-HALF,HALF,-1.05,null,1,navy)
 for(const side of [-1,1]){
  surface(scene,track,side*HALF,side*HALF,0,null,1,idx===2?0x8f4d32:navy,-1.05)
 }
 const gate=on(0)
 for(const side of [-1,1]){
  box(gate,navy,side*16,3,0,1,14,1.5)
  for(let i=0;i<6;i++)box(gate,i%2?white:orange,side*16,1.5+i,0,1.08,.9,1.58)
 }
 box(gate,navy,0,9.5,0,34,3.65,1.6)
 sign(gate,'FRIMINUTT GP',18,3.1,0,9.54,.82)
 for(let i=0;i<24;i++)for(let j=0;j<3;j++)box(gate,(i+j)%2?white:dark,(i-11.5)*.87,.018,j*.87,.872,.02,.873)
 const chevron=paint(256,256,c=>{
  c.fillStyle='#0b404f';c.fillRect(0,0,256,256);c.fillStyle='#47ffea'
  for(let y=0;y<256;y+=85){c.beginPath();c.moveTo(7,y+50);c.lineTo(128,y);c.lineTo(249,y+50);c.lineTo(249,y+80);c.lineTo(128,y+30);c.lineTo(7,y+80);c.fill()}
 })
 for(const pad of track.pads){
  const g=on(pad.s,pad.x,.05)
  if(pad.jump){
   const ramp=group(g,0,.56,3.32);ramp.rotation.x=.182
   box(ramp,0xf9bd5d,0,0,0,5.7,.19,7)
   for(let i=0;i<18;i++)box(ramp,navy,-2.45,.11,-3.3+i*.38,i%4?.63:1.3,.03,.056)
  }
  const mat=new T.MeshBasicMaterial({map:chevron})
  put(g,new T.PlaneGeometry(pad.jump?3.4:5.5,5),mat,0,pad.jump?.83:.064,pad.jump?2.85:0,-PI/2+(pad.jump?.182:0))
 }
 landmarks({env,track,box,cyl,group,sign,pencil,on})
 // Scenic landmarks around the lap.
 for(let i=0;i<32;i++){
  const s=(i+.4)*L/32,side=i%2?1:-1
  if(track.peaks.some(peak=>Math.abs(peak-s)<11))continue
  const f=track.frame(s,side*(21+(i%3)*2))
  const g=group(env,f.x,0,f.z,Math.atan2(-f.rz,f.rx))
  if(f.y>4){
   const h=f.y-1.6
   if(idx===0)for(let j=0;j<Math.ceil(h/4);j++){
    const dy=h/Math.ceil(h/4)
    box(g,[navy,blue,orange][j%3],0,(j+.5)*dy,0,8.5,dy,13)
    box(g,white,-side*.21,(j+.5)*dy,0,8.35,dy*.76,12.65)
   }
   else if(idx===1)box(g,0x225576,0,h/2,0,7.3,h,13)
   else cyl(g,0x517263,0,h/2,0,6,h,0,8,5)
   g.position.y=h
   for(const block of g.children)block.position.y-=h
  }
  if(!idx){
   if(i%4===0){const p=group(g,0,1.55,0,PI/2);pencil(p,16,1.8)}
   else if(i%4===1){
    for(let j=0;j<3;j++){
     const book=group(g,0,j*2,0,.16*j)
     box(book,[blue,orange,navy][j],0,.85,0,8,2,15);box(book,white,-side*.2,.85,0,7.95,1.55,14.45)
    }
   }else if(i%4===2){box(g,0xf0d6bb,0,1.45,0,5,3.3,11);box(g,0x3078ad,0,1.5,3,5.06,3.42,5.6)}
   else{
    cyl(g,0x087e91,0,6,0,4.6,13)
    for(let j=0;j<6;j++)pencil(group(g,2*Math.sin(j),15,2*Math.cos(j),j),15,1.2)
    g.children.slice(1).forEach((a,j)=>a.rotation.z=PI*.5+.25*Math.sin(j*2))
   }
  }else if(idx===1){
   if(i%3){
    for(let j=0;j<3;j++)box(g,[0x19789a,0xe45f35,0xffb337][j],0,j*1.48+.72,0,6,1.48,14,j*.05)
   }else{
    cyl(g,navy,0,7,0,.45,14)
    box(g,white,0,14,0,.8,7,11);box(g,0xba4223,-side*.45,13,0,.18,3,5)
    box(g,white,-side*.56,13,0,.16,2.4,4.4)
    put(g,new T.TorusGeometry(2,.23,6,20),orange,-side*2.55,12,0,PI/2)
   }
  }else{
   if(i%3===0){
    for(const z of [-6,6])cyl(g,orange,0,6,z,.32,12)
    box(g,0xefece8,0,12,0,.7,.7,13)
    for(const z of [-2,2])cyl(g,navy,0,7,z,.10,10)
    box(g,0xf5aa29,0,2,0,2,.5,5)
   }else{
    cyl(g,0x774632,0,5,0,1,11)
    for(let j=0;j<3;j++)cyl(g,[0x175459,0x268266,0x58ad7c][j],0,9+j*4,0,5.5-j,10,0,9,0)
   }
  }
 }
 if(idx<2){
  for(const signum of [-1,1]){
   const wall=group(env,0,0,181*signum,signum>0?PI:0)
   box(wall,idx?0x2f6083:0xd6a36c,0,9,0,520,43,3)
   box(wall,0xf3d3a5,0,63,0,520,72,3)
   for(let i=-5;i<=5;i++){
    box(wall,0x814f38,i*44,43,2,2,95,2)
    box(wall,0xfaf3cc,i*44,47,3,38,38,1)
    for(let j=-1;j<=1;j++)box(wall,0xbde5fc,i*44+j*12,47,4,11,35,1)
    box(wall,white,i*44,43,5,38,1,1)
   }
   const end=group(env,232*signum,0,0,-signum*PI/2)
   box(end,0xedbf92,0,37,0,445,120,3)
   box(end,0x986039,0,34,4,174,61,5)
   box(end,idx?0x133868:0x18564f,0,34,7,168,55,1)
   sign(end,idx?'HJEMME   24   •   23   BORTE':'A² + B² = C²',117,22,0,36,7.7,idx?'#133868':'#18564f')
  }
  box(scene,0xeddabb,0,92,0,520,2,370)
  for(let x=-210;x<=210;x+=46){box(env,0xa26e47,x,86,0,3,9,375);box(env,white,x,81,0,6,2,260)}
 }else{
  for(let j=0;j<32;j++){
   const a=j*TAU/32
   const g=group(env,282*Math.sin(a),-7,222*Math.cos(a),a)
   cyl(g,j%2?0x556494:0x485884,0,12,0,58,53+(j*13)%76,0,7,0)
   if(j%4===0){
    box(g,0xae625c,0,12,-15,100,54,28)
    for(let x=-40;x<=40;x+=10)for(let k=0;k<3;k++)box(g,0xfed385,x,k*10+8,-29.3,6,6,1)
   }
  }
  sphere(env,new T.MeshBasicMaterial({color:0xffe89a}),230,57,28,23)
 }
 const scenery=bake(env)
 scenery.castShadow=true;scenery.receiveShadow=true
 return track.hazards.map(h=>{
  const g=on(h.s,0,0,scene),object=group(g)
  if(!idx)pencil(object,4.7,.69)
  if(idx===1){
   sphere(object,0xf36521,0,0,0,1.99)
   for(let i=0;i<3;i++)put(object,new T.TorusGeometry(2,.047,5,40),dark,0,0,0,i===0?PI/2:0,i===1?PI/2:0)
  }
  if(idx===2){
   sphere(object,new T.MeshStandardMaterial({color:0x60c8ee,metalness:.15,roughness:.15,transparent:true,opacity:.8}),0,.03,0,1,4.2,.1,5)
   for(let i=0;i<4;i++)box(object,0xcdf9ff,-1+i*.7,.14,-2+i*1.23,2,.02,.16)
  }
  bake(object)
  const shade=put(g,new T.PlaneGeometry(7,5.3),shadow,0,.042,0,-PI/2)
  return t=>{
   const ob=obstacle(track,h,t);shade.position.x=ob.x;object.position.set(ob.x,ob.y,0)
   if(idx===1)object.rotation.z=t*3
  }
 })
}

function kart(scene,id,shadow){
 const root=group(scene),body=group(root),c=tint(id)
 const shade=put(root,new T.PlaneGeometry(4.1,5.35),shadow,0,.048,.2,-PI/2)
 smooth(body,dark,0,.35,0,1.9,.4,3.15,.16)
 smooth(body,c,0,.57,-.18,1.58,.58,2.66,.22)
 smooth(body,navy,0,.89,.32,1.09,1.12,.94,.23)
 smooth(body,c,0,.56,-1.51,2.02,.38,.44,.12)
 for(const side of [-1,1]){
  smooth(body,c,side*.96,.57,.05,.49,.45,1.26,.15)
  for(const f of [-1,1]){
   const x=side*1.08,z=f*1.03
   cyl(body,0x111521,x,.45,z,.45,.55,PI/2,18)
   cyl(body,0x49556c,x*1.01,.45,z,.32,.575,PI/2,12)
   cyl(body,gold,x*1.02,.45,z,.2,.58,PI/2,8)
   for(const j of [-1,1])cyl(body,0x272931,x+j*.14,.45,z,.457,.04,PI/2,18)
  }
  cyl(body,0x7e8790,side*.5,.68,1.03,.075,.82,side*.32)
  cyl(body,0xe2c154,side*.49,.70,1.03,.14,.42,side*.32)
  smooth(body,navy,side*.45,1.16,-.2,.29,.36,.95,.13).rotation.x=.28
  sphere(body,c,side*.46,1.25,-.62,.18)
  box(body,navy,side*.73,1.02,1.33,.11,.65,.22)
  box(body,c,side*1.04,1.34,1.39,.105,.37,.53)
  const exhaust=cyl(body,0x87929a,side*.63,.51,1.5,.15,.56);exhaust.rotation.x=PI/2
  const nozzle=cyl(body,dark,side*.63,.51,1.79,.11,.02);nozzle.rotation.x=PI/2
 }
 smooth(body,c,0,1.26,.08,.94,.76,.77,.26)
 sphere(body,c,0,1.93,.03,.623,1,.99,1.04)
 cyl(body,navy,0,1.57,.06,.53,.105,0,28)
 cyl(body,0x273851,0,1.62,.05,.537,.046,0,28)
 for(const side of [-1,1]){
  cyl(body,navy,side*.608,1.93,0,.133,.074,PI/2,16)
  cyl(body,gold,side*.654,1.93,0,.082,.025,PI/2,12)
  for(let j=0;j<3;j++)box(body,navy,side*(.23+j*.076),2.11,.58-j*.043,.053,.054,.071)
  box(body,navy,side*.826,1.356,1.395,.26,.18,.514)
  box(body,white,side*.715,1.36,1.395,.048,.19,.518)
  box(body,0xad2522,side*.784,.72,1.605,.23,.115,.086)
 }
 sphere(body,0x162a44,0,1.96,-.135,.629,1.015,.67,.955)
 for(const s of [-1,1])sphere(body,white,s*.109,1.93,.055,.635,.102,1,1.025)
 sphere(body,navy,0,1.94,.04,.638,.147,1,1.037)
 smooth(body,c,0,1.36,1.38,2.06,.17,.5,.06)
 for(let i=0;i<4;i++)box(body,0x697581,0,.48+i*.12,1.5,.8,.06,.25)
 bake(body)
 const number=paint(256,110,(ctx,w,h)=>{
  ctx.fillStyle='#111d32';ctx.fillRect(0,0,w,h);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='italic 900 112px Barlow, sans-serif';ctx.fillText(id,128,93)
 })
 put(body,new T.PlaneGeometry(.93,.41),new T.MeshBasicMaterial({map:number}),0,1.18,1.655)
 const jet=group(body)
 for(const s of [-1,1]){
  const glow=new T.MeshBasicMaterial({color:0x64ffff,transparent:true,opacity:.86,depthWrite:false})
  const pipe=cyl(jet,glow,s*.63,.51,2.43,.16,1.34,0,10,.025);pipe.rotation.x=PI/2
  put(jet,new T.PlaneGeometry(.17,15),new T.MeshBasicMaterial({color:0x1ffffc,transparent:true,opacity:.72,depthWrite:false}),s*.91,.07,9,-PI/2)
 }
 const ring=put(root,new T.RingGeometry(.92,1,52),new T.MeshBasicMaterial({color:0xffe561,side:T.DoubleSide,transparent:true,opacity:.86}),0,.14,0,-PI/2)
 const sparks=group(body),sparkColor=new T.MeshBasicMaterial({color:0xff9b28})
 for(let j=0;j<10;j++)box(sparks,j%3?sparkColor:new T.MeshBasicMaterial({color:0xfff3e3}),(j%2?1:-1)*(1+(j%4)*.11),.11+(j%3)*.12,1.3+j*.09,.068,.066,.49)
 return {root,body,sparks,sparkColor,jet,ring,shade}
}

// The simulator keeps the exact place on the track for recovery. Only the
// model carries its momentum over the edge, so the kart gains no race distance.
const ease=T.MathUtils.smoothstep
function tumble(m,c,f,reduced){
 const t=fallDuration-c.fall,side=Math.sign(c.x)
 const out=side*4.6*t,forward=4.2*t
 const y=f.y+(c.fallHeight||0)+2.1*t-11*t*t
 const size=(1-ease(t,1.12,1.42))*ease(y,-.5,.75)
 m.shade.visible=m.jet.visible=m.sparks.visible=m.ring.visible=false
 if(size<=0){m.root.visible=false;return}
 m.root.position.set(f.x+f.rx*out+f.rz*forward,y,f.z+f.rz*out-f.rx*forward)
 const spin=reduced?Math.min(.48,t):t*4.6
 m.body.rotation.set(-spin*.35,-side*.4*t,-side*spin)
 // Rotate about the chassis instead of the contact patch of the wheels.
 m.body.scale.setScalar(size)
 m.body.position.set(0,-size,0).applyQuaternion(m.body.quaternion)
 m.body.position.y+=size
}

// A small, camera-local 3D cockpit keeps the rim and gloves clear of the
// ground and nearby vehicles. Build it only on the first switch to this view.
function cockpit(camera,id){
 const root=group(camera),chassis=group(root),color=tint(id)
 const rubber=0x151924,metal=0x8795aa
 smooth(chassis,color,0,-1.15,-1.88,1.42,.51,1.22,.15)
 smooth(chassis,navy,0,-1.08,-1.97,.47,.405,1.08,.1)
 for(const s of [-1,1]){
  box(chassis,white,s*.259,-.887,-1.96,.042,.037,.94)
  smooth(chassis,color,s*.58,-1.06,-1.52,.29,.39,.92,.11)
  cyl(chassis,metal,s*.74,-1.06,-1.64,.052,.58,PI/2)
 }
 smooth(chassis,metal,0,-.73,-1.46,.68,.29,.22,.06)
 smooth(chassis,navy,0,-.73,-1.42,.657,.286,.22,.055)
 smooth(chassis,0x070d1c,0,-.631,-1.302,.51,.083,.03,.014)
 bake(chassis)
 const leds=group(root)
 for(let i=0;i<9;i++)box(leds,i<5?0x38ffcd:i<7?0xffdd31:0xff542e,(i-4)*.053,-.626,-1.281,.042,.034,.009)
 const strip=bake(leds)
 strip.material.dispose()
 strip.material=new T.MeshBasicMaterial({vertexColors:true})
 const tyres=[-1,1].map(s=>{
  const tire=group(root,s*1.06,-1.1,-1.64)
  cyl(tire,rubber,0,0,0,.425,.49,PI/2,36)
  for(const j of [-1,1]){
   cyl(tire,0x303544,j*.12,0,0,.428,.024,PI/2,36)
   cyl(tire,0x090e19,j*.244,0,0,.424,.024,PI/2,36,.397)
  }
  cyl(tire,metal,-s*.26,0,0,.292,.035,PI/2,24)
  cyl(tire,gold,-s*.28,0,0,.156,.037,PI/2,16)
  bake(tire)
  return tire
 })
 const column=group(root,0,-.64,-1.1),wheel=group(column)
 column.rotation.x=-.29
 put(wheel,new T.TorusGeometry(.32,.044,12,60),rubber)
 put(wheel,new T.TorusGeometry(.32,.046,12,6,.166),gold,0,0,0,0,0,PI/2-.083)
 box(wheel,metal,0,-.148,-.01,.091,.3,.032)
 for(const s of [-1,1]){
  box(wheel,metal,s*.157,0,0,.30,.082,.035)
  box(wheel,rubber,s*.164,0,.021,.108,.042,.014)
  sphere(wheel,s<0?0xff5035:0x29fff0,s*.148,0,.035,.026)
  // Padded racing gloves, thumb inside the rim and cuff over the sleeve.
  const hand=group(wheel,s*.323,0,.008)
  hand.rotation.z=s*.13
  smooth(hand,rubber,0,0,0,.163,.21,.148,.058)
  smooth(hand,color,s*.015,.018,.042,.153,.176,.103,.048)
  for(let j=0;j<3;j++)smooth(hand,white,s*.035,.042-j*.033,.095,.073,.014,.009,.004)
  sphere(hand,navy,-s*.059,.006,.065,.054,.87,1.44,.86).rotation.z=s*.5
  cyl(hand,rubber,0,-.12,.022,.086,.072,0,16)
  cyl(hand,white,0,-.143,.022,.087,.021,0,16)
 }
 cyl(wheel,navy,0,0,.027,.11,.065,0,12).rotation.x=PI/2
 cyl(wheel,color,0,0,.068,.078,.017,0,12).rotation.x=PI/2
 for(let i=-1;i<=1;i++)box(wheel,white,i*.028,0,.079,.014,.074,.006,0,-.28)
 bake(wheel)
 // The sleeve ends follow the moving grips while the shoulders stay fixed.
 const arms=[-1,1].map(s=>{
  const sleeve=cyl(root,navy,0,0,0,.109,1,0,16,.081)
  return {s,sleeve,elbow:V(s*.64,-1.06,-.5)}
 })
 const wrist=V(),up=V(0,1,0)
 return {root,update(c,bounce){
  const f=Math.tan(camera.fov*PI/360)/.75
  root.scale.set(.36*f,.36*f,.36)
  root.position.y=-bounce*.066
  wheel.rotation.z=-c.turn*.83
  for(const tire of tyres)tire.rotation.y=-c.turn*.27
  for(const {s,sleeve,elbow} of arms){
   wrist.set(s*.338,-.14,.03).applyQuaternion(wheel.quaternion).applyQuaternion(column.quaternion).add(column.position)
   sleeve.position.lerpVectors(elbow,wrist,.5)
   sleeve.scale.y=wrist.sub(elbow).length()
   sleeve.quaternion.setFromUnitVectors(up,wrist.normalize())
  }
  strip.geometry.setDrawRange(0,36*clamp(Math.round(c.v/4.6),0,9))
 }}
}

export function renderer(canvas){
 const gl=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
 gl.outputColorSpace=T.SRGBColorSpace
 const camera=new T.PerspectiveCamera(62,1,.12,550)
 let scene,objects,track,cars,ratio=1,previous=0,scaleTime=0,seenFrames=0,rig,markers,interior
 const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 function resize(){
  const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
  gl.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2300000/w/h))*ratio);gl.setSize(w,h,false)
  camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 function clear(){
  if(!scene)return
  scene.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();m.shadow?.dispose()})
  interior?.root.removeFromParent();interior=null;camera.removeFromParent()
  scene=null;cars=null
 }
 function load(route,ids,withQuiz=false){
  clear();track=route;scene=new T.Scene()
  const sky=[0xffe4bc,0xd2edfc,0xfab6a1][track.index]
  scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,track.index===2?.005:.004)
  scene.add(new T.HemisphereLight(0xe7f6ff,0xb6baff,1.43))
  const sun=new T.DirectionalLight(track.index===2?0xffbc8d:0xffefd4,2.8)
  sun.position.set(-156,205,110);scene.add(sun)
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.shadowMap.autoUpdate=false
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-240,right:240,top:200,bottom:-200,near:2,far:550})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.18;sun.shadow.bias=-.00015
  gl.shadowMap.needsUpdate=true
  const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#120c1cd6');g.addColorStop(.52,'#120c1c99');g.addColorStop(1,'#120c1c00');c.fillStyle=g;c.fillRect(0,0,128,128)
  })})
  objects=buildScene(scene,track,shadow)
  markers=withQuiz?gates.map(fraction=>{
   const mark=group(scene),s=fraction*track.len
   for(const side of [-1,1]){
    const f=track.frame(s,side*15)
    const pole=group(mark,f.x,f.y,f.z,Math.atan2(-f.rz,f.rx))
    box(pole,navy,0,(6-f.y)/2,0,.75,6+f.y,1)
    for(let n=0;n<4;n++)box(pole,gold,0,1.65+n*.93,0,.86,.53,1.12)
    box(pole,navy,0,6.15,0,3.2,3.2,.55,0,PI/4)
    box(pole,gold,0,6.15,.30,2.82,2.82,.1,0,PI/4)
    const icon=paint(192,192,c=>{
     c.fillStyle='#142137';c.font='italic 800 179px Barlow, sans-serif'
     c.textAlign='center';c.fillText('?',92,159)
    })
    put(pole,new T.PlaneGeometry(2.86,2.86),new T.MeshBasicMaterial({map:icon,transparent:true}),0,6.15,.38)
   }
   bake(mark)
   return mark
  }):[]
  cars=new Map(ids.map(id=>[id,kart(scene,id,shadow)]))
  previous=0;scaleTime=0;seenFrames=0;ratio=1;rig=null;resize()
 }
 function draw(list,player,t,now,firstPerson=false){
  const dt=previous?Math.min(.1,(now-previous)/1000):.017;previous=now
  if(dt<.1){seenFrames++;scaleTime+=dt}
  if(scaleTime>=2){
   const fps=seenFrames/scaleTime
   const target=clamp(ratio+(fps<38?-.15:fps>56?.05:0),.55,1)
   if(target!==ratio){ratio=target;resize()}
   scaleTime=0;seenFrames=0
  }
  for(const update of objects)update(t)
  const c=list.find(c=>c.id===player)||list[0]
  const driver=firstPerson&&!c.fall
  if(driver&&!interior){
   scene.add(camera);interior=cockpit(camera,player)
  }
  if(interior)interior.root.visible=driver
  for(const [index,marker] of markers.entries())marker.visible=c.quiz>=0&&c.quiz<quizCount&&c.quiz%gates.length===index
  for(const o of list){
   const m=cars.get(o.id);if(!m)continue
   const d=gap(o.s,c.s,track.len)
   m.root.visible=(driver?o.id!==player&&Math.abs(d)<152:d>-1.65&&d<152)&&(o.active||t<.45||o.id===player)&&(!o.wait||o.id===player)
   if(!m.root.visible)continue
   const f=track.frame(o.s,o.x)
   m.root.position.set(f.x,f.y,f.z)
   orient(m.root,f,o.heading)
   if(o.fall>0){tumble(m,o,f,reduced);continue}
   m.shade.visible=true
   m.body.scale.setScalar(1)
   const ramp=rampHeight(track,o),height=jumpY(o)+ramp
   // Height is measured vertically even on a banked or inclined road.
   const localUp=V(0,height,0).applyQuaternion(m.root.quaternion.clone().invert())
   m.body.position.copy(localUp)
   m.body.position.y+=.018+.01*Math.sin(t*31+o.id)-.115*Math.sin(PI*o.land/.28)
   m.body.rotation.y=-o.driftDir*Math.min(.33,o.drift*1.9)
   m.body.rotation.z=o.turn*.072+(o.hit?.065*Math.sin(t*37):0)-clamp(height,0,1)*m.root.rotation.z
   m.body.rotation.x=ramp?.17:o.jump?clamp(height*.95,0,1)*(Math.atan2(o.vy,Math.max(17,o.v))*.74-m.root.rotation.x):.025*(o.boost>0)
   m.jet.visible=o.boost>.01;m.sparks.visible=(o.drift>0||o.hit>0)&&!height;m.sparks.position.z=Math.sin(47*t)*.28
   m.sparkColor.color.set([0xff9b28,0x3cfcff,0xf478ff,0xff3269][driftLevel(o.drift)])
   m.ring.visible=o.cool>4.45;m.ring.scale.setScalar(1+Math.max(0,5-o.cool)*24)
  }
  // Look over the edge for the first second, then settle over the return
  // point. The horizon never inherits the kart's roll.
  const falling=c.fall>0,elapsed=falling?fallDuration-c.fall:0
  const rejoin=ease(elapsed,1.08,1.96)
  const lookDown=ease(elapsed,0,.55)*(1-rejoin)
  const lane=c.x*(1-rejoin)
  const here=track.frame(c.s,lane),fast=clamp(c.v/40,0,1.08)
  // Smooth the actual world heading across the ±π seam. While the player
  // drives straight the course can turn entirely away from the camera.
  const roadYaw=Math.atan2(here.rz,here.rx),yaw=roadYaw+c.heading
  if(rig?.falling&&!falling)rig=null
  rig??={yaw,lean:0,pitch:here.grade,lift:0}
  rig.falling=falling
  const damp=(key,target,speed)=>rig[key]+=(target-rig[key])*(1-Math.exp(-speed*dt))
  const diff=yaw-rig.yaw
  if(driver)rig.yaw=yaw
  else damp('yaw',rig.yaw+Math.atan2(Math.sin(diff),Math.cos(diff)),12)
  const dx=Math.sin(rig.yaw),dz=-Math.cos(rig.yaw)
  const along=Math.cos(rig.yaw-roadYaw),across=Math.sin(rig.yaw-roadYaw)
  const grade=here.grade*along+here.bank*across,bank=here.bank*along-here.grade*across
  // Only sample elevation ahead and behind, along the direction of travel.
  const ground=d=>track.frame(c.s+d*along/Math.max(.55,1-here.k*lane),clamp(lane+d*across,-HALF,HALF)).y
  damp('lean',reduced?0:Math.atan(bank)*.38+c.turn*.037,6)
  damp('lift',jumpY(c)*.72+rampHeight(track,c)*.55,12)
  damp('pitch',grade*.62+(ground(6)-here.y)/6*.38,13)
  const back=7.2+.53*fast,lead=10+fast*6
  const bounce=reduced?0:(c.hit?.028*Math.sin(now*.18):0)-.16*Math.sin(PI*c.land/.28)
  if(driver){
   const lift=jumpY(c)+rampHeight(track,c)
   const eye=here.y+2.09+lift+bounce*.55
   const slope=(ground(lead)-here.y)/lead
   const pitch=clamp(rig.pitch*.48+slope*.52-.12-lift*.69/lead,-.64,.32)
   camera.position.set(here.x+dx*.18,eye,here.z+dz*.18)
   camera.rotation.set(Math.atan(pitch),-rig.yaw,rig.lean,'YXZ')
  }else{
   const up=3.62+fast*.43+rig.lift+bounce+lookDown*(reduced?1.7:4.4)
   const height=Math.max(here.y+up-back*rig.pitch,ground(-back)+2.25)
   camera.position.set(here.x-back*dx,height,here.z-back*dz)
   const eyeY=here.y+1.25+rig.lift*.68+lead*rig.pitch*.47+(ground(lead)-here.y)*.53
   const aim=V(here.x+lead*dx,eyeY,here.z+lead*dz)
   if(falling){
    const side=Math.sign(c.x),down=Math.min(7,elapsed*elapsed*7)
    const edge=track.frame(c.s+3,side*(HALF+3))
    aim.lerp(V(edge.x,Math.max(.3,here.y+1.25-down),edge.z),lookDown)
   }
   camera.lookAt(aim)
   camera.rotateZ(rig.lean)
  }
  const fov=driver?(reduced?74:67+fast*10+(c.boost?5:0)):(reduced?66:57+fast*13+(c.boost?6:0))
  camera.fov+=(fov-camera.fov)*(1-Math.exp(-dt*6))
  if(driver)interior.update(c,bounce)
  camera.updateProjectionMatrix();gl.render(scene,camera)
 }
 window.addEventListener('resize',resize)
 function project(c){
  if(c.fall>0)return null
  const f=track.frame(c.s,c.x),p=V(f.x,f.y+3.05+jumpY(c)+rampHeight(track,c),f.z).project(camera)
  if(p.z>1||p.z<0||Math.abs(p.x)>.91||p.y>.85)return null
  return [(p.x+1)*50,(1-p.y)*50]
 }
 return {load,draw,clear,project,dispose(){clear();window.removeEventListener('resize',resize);gl.dispose();gl.forceContextLoss()}}
}
