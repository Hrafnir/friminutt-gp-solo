import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {tint,obstacle,clamp,jumpY,gap,HALF,rampHeight,driftLevel,fallDuration,pushCooldown,pushRadius} from './race.js'
import {landmarks} from './landmarks.js'
import {office,stuntBoards} from './office.js'
import {rampRise} from './tracks.js'
import {crashTime} from './tricks.js'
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
  c.fillStyle=['#bd864b','#d69953','#465475','#166261'][idx];c.fillRect(0,0,w,h)
  if(idx===3){
   // Stitched leather, like a giant desk blotter.
   for(let i=0;i<41000;i++){
    c.fillStyle=i%2?'#16424145':'#ead7a418';c.fillRect(rand()*w,rand()*h,rand()*5+1,3)
   }
   for(const x of [68,950]){
    c.fillStyle='#ffc779';c.fillRect(x,0,6,h)
    for(let y=0;y<h;y+=32)c.fillRect(x+(x>500?-14:16),y,4,18)
   }
   c.fillStyle='#88dfce50'
   for(const s of [-1,1]){
    c.beginPath();c.moveTo(512,174);c.lineTo(512+s*122,268);c.lineTo(512+s*122,300);c.lineTo(512,206);c.fill()
   }
  }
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
   c.fillStyle=['#ee3f1b','#057e9c','#ff6331','#e64422'][idx]
   for(let i=0;i<4;i++)c.fillRect(x,256*i,48,128)
  }
  for(const x of [52,964]){c.fillStyle='#fffce9';c.fillRect(x,0,8,h)}
  if(idx!==3)for(const x of [85,934]){c.fillStyle='#fffbdcaa';for(let i=0;i<4;i++)c.fillRect(x,256*i,5,120)}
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
 const cuts=track.gaps?.flatMap(p=>[p.s,p.s+p.boostGap])
 const rows=Array.from({length:steps+1},(_,i)=>i/steps*track.len)
 if(cuts?.length){
  rows.push(...cuts)
  rows.sort((x,y)=>x-y)
 }
 // Subdivide the width too. On a twisting ramp a single diagonal can
 // otherwise cut through the wheels, even at the centre of the road.
 const n=track.index===3&&map?5:1
 const withinGap=s=>track.gaps?.some(p=>s>p.s&&s<p.s+p.boostGap)
 let prev
 for(const s of rows){
  if(s===prev||withinGap(s))continue
  const connect=prev!==undefined&&!withinGap((prev+s)/2)
  for(let i=0;i<=n;i++){
   const u=i/n,f=track.frame(s,a+(b-a)*u)
   positions.push(f.x,f.y+h+(endH-h)*u,f.z);uv.push(u,s/track.len*repeat)
   const j=positions.length/3-1
   if(connect&&i)indices.push(j-n-2,j-n-1,j-1,j-1,j-n-1,j)
  }
  prev=s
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
// The entire ski jump is sampled in the same banked frame as the physics.
// u runs from the first painted mark to the lip, not along the sloping deck.
function jumpArtwork(env,track){
 const goldInk='#ffbc24',mint=0x4dffeb
 const makeRamp=color=>paint(512,768,(c,w,h)=>{
  const wood=c.createLinearGradient(0,0,0,h)
  wood.addColorStop(0,'#ffeca3');wood.addColorStop(.09,goldInk);wood.addColorStop(1,color)
  c.fillStyle=wood;c.fillRect(0,0,w,h)
  for(let i=0;i<8;i++){
   c.fillStyle='#5a281c44';c.fillRect(i*64,0,2,h)
   c.fillStyle='#fff9ca55';c.fillRect(i*64+2,0,2,h)
  }
  for(const x of [0,w-42]){
   c.fillStyle='#121934';c.fillRect(x,0,42,h)
   for(let y=0;y<h;y+=32){
    c.fillStyle=y%128?'#fff7c8':goldInk
    const length=y%128?13:29
    c.fillRect(x?x+4:38-length,y,length,6)
   }
  }
  for(let y=54;y<660;y+=168){
   for(const [dy,col] of [[16,'#bc3d16'],[0,'#141c39'],[-13,'#fffce9']]){
    c.fillStyle=col;c.beginPath()
    for(const [x,v] of [[75,80],[256,0],[437,80],[437,151],[256,71],[75,151]])c.lineTo(x,y+dy+v)
    c.closePath();c.fill()
   }
  }
  c.fillStyle='#fffeef';c.fillRect(0,0,w,19);c.fillRect(0,h-12,w,12)
 })
 const takeoff=makeRamp('#ed5017')
 const special=track.index===3?[makeRamp('#049eae'),makeRamp('#a41bdb')]:null
 // Open brackets mark a broad landing zone. Short and long jumps are both
 // legal, so this is a distance cue rather than a bullseye.
 const runway=paint(384,512,(c,w,h)=>{
  for(const x of [12,w-24]){
   c.fillStyle='#132846aa';c.fillRect(x-6,0,24,h)
   for(let j=0;j<8;j++){
    c.fillStyle=j%2?'#fffdee':goldInk;c.fillRect(x,j*64,12,48)
   }
   c.fillStyle='#fffdee'
   for(const y of [0,h-14])c.fillRect(x<100?x:x-58,y,70,14)
  }
  for(const y of [160,236]){
   c.strokeStyle='#fffde6cc';c.lineWidth=15;c.beginPath()
   c.moveTo(99,y+54);c.lineTo(w/2,y);c.lineTo(w-99,y+54);c.stroke()
  }
 })
 function strip(parent,rows,material){
  const points=[],uv=[],indices=[]
  rows.forEach((row,i)=>{
   for(const [s,x,y] of row){
    const f=track.frame(s,x)
    points.push(f.x,f.y+y+.065,f.z);uv.push(uv.length/2%2,i/(rows.length-1))
   }
   const j=i*2
   if(i)indices.push(j-2,j-1,j,j,j-1,j+1)
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals()
  put(parent,geo,material)
 }
 for(const p of track.pads.filter(p=>p.jump)){
  const sides=[-1,1],half=p.width/2
  const accent=p.targetRoll?0xb148e9:p.boostGap?0x02d5c6:[0xe24724,0x087ea3,0x7254db,0xb92f22][track.index]
  const deck=Array.from({length:29},(_,i)=>sides.map(d=>[
   p.s-p.length*(1-i/28),p.x+half*d,rampRise(p,i/28)
  ]))
  const map=p.targetRoll?special[1]:p.boostGap?special[0]:takeoff
  strip(env,deck,new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  for(const d of sides){
   const edge=deck.map(row=>d===1?row[1]:row[0])
   const seam=(u,v)=>edge.map(([s,x,y])=>[u,v].map(q=>[s,x+.5*d*q,y*(1-q)]))
   for(const [lo,hi,col] of [[0,.12,gold],[.12,.89,navy],[.89,1,accent]]){
    const rows=seam(lo,hi)
    if(d===-1)rows.reverse()
    strip(env,rows,col)
   }
   // Upright launch beacons frame the takeoff, clear of both lanes.
   const f=track.frame(p.s,d*(HALF+1.45))
   const beacon=group(env,f.x,f.y,f.z,Math.atan2(-f.rz,f.rx))
   box(beacon,navy,0,p.height*.5+1,0,1.15,p.height+6,1.15)
   for(let n=0;n<5;n++)box(beacon,n%2?white:gold,0,p.height+n*.66,0,1.25,.62,1.28)
   box(beacon,accent,0,p.height+3.7,0,1.68,1.6,1.68)
   box(beacon,white,0,p.height+4.6,0,1.48,.34,1.48)
  }
  const lip=deck[deck.length-1]
  const back=(u,v)=>[u,v].map(q=>lip.map(([s,x,y])=>[s,x,q*y]))
  strip(env,back(.89,0),navy);strip(env,back(1,.89),gold)
  if(p.boostGap||p.targetRoll)stuntBoards({env,track,p,accent,strip,put,group,box,paint})
  else strip(env,Array.from({length:23},(_,i)=>sides.map(d=>[p.s+p.landing-13+i*1.2,d*8,.02])),
   new T.MeshBasicMaterial({map:runway,transparent:true,depthWrite:false}))

  // A giant broken hoop high above each flight line gives the driver a
  // parallax reference. Its open bottom leaves the entire road passable.
  const f=track.frame(p.s+p.landing*.49)
  const top=track.frame(p.s).y+p.height+3.3*p.flight*p.flight
  const arch=group(env,f.x,top,f.z,Math.atan2(-f.rz,f.rx))
  const radius=18.5
  for(const d of sides){
   for(let i=0;i<13;i++){
    const a=(i-.5)*PI/24,cs=Math.cos(a)*d,sn=Math.sin(a)
    const tile=group(arch,cs*radius,sn*radius,0)
    tile.rotation.z=d*a
    box(tile,i%3===0?white:accent,0,0,0,1.92,2.46,1.78)
    box(tile,navy,0,0,1,.98,2.48,.25)
    box(tile,i%3===0?mint:gold,0,0,1.17,.46,1.94,.1)
    box(tile,white,-d*1.02,0,0,.24,2.27,1.9)
   }
   const height=top-f.y
   box(arch,navy,d*radius,-height*.5-1,0,1.5,height,1.5)
   for(let k=0;k<3;k++)box(arch,k===1?white:accent,d*radius,-3.5-k,0,2.25,1,2.15)
  }
 }
}
function buildScene(scene,track,shadow){
 const idx=track.index,env=group(scene),L=track.len
 const on=(s,x=0,y=0,root=env)=>{
  const f=track.frame(s,x);return orient(group(root,f.x,f.y+y,f.z),f)
 }
 const base=idx===2?0x619481:idx?0xbb7742:0xdba466
 if(idx!==3)box(env,base,0,-1.2,0,560,2,398)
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
 jumpArtwork(env,track)
 for(const pad of track.pads.filter(p=>!p.jump)){
  const g=on(pad.s,pad.x,.05)
  const mat=new T.MeshBasicMaterial({map:chevron})
  put(g,new T.PlaneGeometry(5.5,5),mat,0,.064,0,-PI/2)
 }
 if(idx===3)office({scene,env,track,box,cyl,group,put,paint,sign,pencil,on})
 else campus(scene,env,track,on)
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
function campus(scene,env,track,on){
 const idx=track.index,L=track.len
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
}

// Both exhausts share a mesh. A hot white core tapers into a turquoise
// plume, fading out before it can cut through the road on a hill.
function exhaust(){
 const xyz=[],rgba=[],indices=[]
 for(const side of [-1,1]){
  const x=side*.63
  for(const [z,r,red,alpha] of [[0,.115,1,1],[.44,.205,.54,.98],[1.36,.14,.01,.8],[2.8,.005,0,0]]){
   for(let i=0;i<=10;i++){
    const a=i*TAU/10,n=xyz.length/3
    xyz.push(x+r*Math.cos(a),r*Math.sin(a),z)
    rgba.push(red,1,.97,alpha)
    if(i&&z)indices.push(n-12,n-11,n,n,n-1,n-12)
   }
  }
  const j=xyz.length/3
  xyz.push(x-.15,-.34,0,x+.15,-.34,0,x-.04,-.34,10,x+.04,-.34,10)
  for(const a of [.95,.95,0,0])rgba.push(0,1,.88,a)
  indices.push(j,j+1,j+2,j+2,j+1,j+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 geo.setIndex(indices)
 return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}))
}

function kart(scene,id,shadow,jet){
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
 jet.position.set(0,.51,1.79);body.add(jet)
 // Keep a short amber outline under the sender as it drives away from the wave.
 const source=put(body,new T.RingGeometry(1.42,1.74,32),new T.MeshBasicMaterial({color:0xffad54,transparent:true,depthWrite:false}),0,.16,0,-PI/2)
 source.scale.y=1.26
 const sparks=group(body),sparkColor=new T.MeshBasicMaterial({color:0xff9b28})
 for(let j=0;j<10;j++)box(sparks,j%3?sparkColor:new T.MeshBasicMaterial({color:0xfff3e3}),(j%2?1:-1)*(1+(j%4)*.11),.11+(j%3)*.12,1.3+j*.09,.068,.066,.49)
 return {root,body,sparks,sparkColor,jet,source,shade}
}

// The simulator keeps the exact place on the track for recovery. Only the
// model carries its momentum over the edge, so the kart gains no race distance.
const ease=T.MathUtils.smoothstep
function tumble(m,c,f,reduced){
 const t=fallDuration-c.fall,side=Math.sign(c.x)
 const out=side*4.6*t,forward=4.2*t
 const y=f.y+(c.fallHeight||0)+2.1*t-11*t*t
 const size=(1-ease(t,1.12,1.42))*ease(y,-.5,.75)
 m.shade.visible=m.jet.visible=m.sparks.visible=m.source.visible=false
 if(size<=0){m.root.visible=false;return}
 m.root.position.set(f.x+f.rx*out+f.rz*forward,y,f.z+f.rz*out-f.rx*forward)
 const spin=reduced?Math.min(.48,t):t*4.6
 m.body.rotation.set(-spin*.35,-side*.4*t,-side*spin)
 // Rotate about the chassis instead of the contact patch of the wheels.
 m.body.scale.setScalar(size)
 m.body.position.set(0,-size,0).applyQuaternion(m.body.quaternion)
 m.body.position.y+=size
}

const rad=PI/180
const axisEuler=new T.Euler(),zeroRotation=new T.Quaternion(),upAxis=V()
const bankCorrection=new T.Quaternion(),zAxis=V(0,0,1)
// The chassis pivots near the driver's hips, independently of the shadow,
// camera and direction of travel. Roll around local Z after pitching so that
// the up-vector is the same one used in the physics landing test.
function pose(m,c,ramp,slope,t,reduced){
 const air=jumpY(c),body=m.body,hit=c.crash>0
 const height=air+ramp,bank=m.root.rotation.z
 const stunt=air>0&&(c.flip||c.roll||c.targetRoll)
 const suspension=.018+.01*Math.sin(t*31+c.id)-.115*Math.sin(PI*c.land/.28)
 body.scale.setScalar(1)
 body.position.set(0,height,0).applyQuaternion(m.root.quaternion.clone().invert())
 body.position.y+=suspension
 const lean=c.turn*.072+(c.hit?.065*Math.sin(t*37):0)
 const tip=air?Math.atan2(c.vy,Math.max(17,c.v))*.66-m.root.rotation.x:0
 const progress=stunt?1-ease(Math.abs(c.flip)+Math.abs(c.roll),0,80):1
 const float=ease(air,0,2.6)*progress
 const pitch=air?float*tip:ramp?slope:.025*(c.boost>0)
 body.rotation.set(pitch,-c.driftDir*Math.min(.33,c.drift*1.9),lean-float*bank,'YXZ')
 if(!stunt&&!hit&&!(c.award>0&&c.land>0))return
 const flip=c.flip*rad,roll=c.roll*rad
 body.quaternion.setFromEuler(axisEuler.set(flip,0,roll,'XYZ'))
 // On the angled landings the *road* rotates under the kart. Cancel the
 // parent's bank before applying the driver's world-space rotation.
 if(c.targetRoll)body.quaternion.premultiply(bankCorrection.setFromAxisAngle(zAxis,-bank))
 let rebound=0
 if(hit){
  const u=clamp(1-c.crash/crashTime,0,1),end=ease(u,.25,.88)
  body.quaternion.slerp(zeroRotation,end)
  if(!reduced){
   // A first high rebound followed by a short skid back onto the tyres.
   const phase=Math.min(1,u*1.52)
   const spin=(Math.sign(roll)||1)*TAU*(1-(1-phase)**2)
   body.rotateZ(spin)
   body.rotateY((Math.sign(flip)||1)*1.24*Math.sin(PI*phase))
   rebound=2.3*Math.max(0,Math.sin(PI*u*1.8))+.36*Math.max(0,-Math.sin(PI*u*1.8))
  }
 }else if(c.land>0){
  // A successful half twist is on its wheels but facing backwards. Blend
  // out the residual yaw during the suspension compression.
  body.quaternion.slerp(zeroRotation,ease(.28-c.land,0,.28))
 }else if(progress>0)body.rotateX(pitch)
 const pivot=1.15
 upAxis.set(0,-pivot,0).applyQuaternion(body.quaternion)
 body.position.add(upAxis)
 body.position.y+=pivot+rebound
 // Reserve room for the helmet or a wheel when the landing is untidy.
 const tilt=-upAxis.y/pivot
 body.position.y+=Math.max(0,(1-tilt)*.19+.85*Math.sqrt(Math.max(0,1-tilt*tilt))-height)
}

// Two short world-space ribbons trace the actual motion of the spoiler.
// A single instanced draw adds the chips of light at the point of impact.
function jumpFX(scene){
 const samples=26,geo=new T.BufferGeometry(),idx=[]
 const attr=n=>new T.BufferAttribute(new Float32Array(samples*4*n),n).setUsage(T.DynamicDrawUsage)
 const xyz=attr(3),rgba=attr(4),history=[]
 for(let i=0;i<samples;i++){
  history.push({t:-1,p:[V(),V(),V(),V()]})
  if(i>0)for(const j of [4*i-4,4*i-2])idx.push(j,j+1,j+4,j+4,j+1,j+5)
 }
 geo.setAttribute('position',xyz);geo.setAttribute('color',rgba);geo.setIndex(idx)
 const trail=put(scene,geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false}))
 trail.frustumCulled=false
 const base=group(scene),chip=new T.Object3D(),color=new T.Color()
 const count=36
 const burst=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),count)
 burst.frustumCulled=false
 base.add(burst)
 const wave=put(base,new T.RingGeometry(.951,1,48),
  new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false}),0,.12,0,-PI/2)
 let age=1,previousHit=false,bad=false
 return (car,kart,now,dt)=>{
  const flying=car.jump>0&&(car.flip||car.roll)
  if(flying){
   kart.body.updateWorldMatrix(true,false)
   const h=history.pop()
   h.t=now
   for(let j=0;j<4;j++)h.p[j].set((j<2?-1:1)*(j%2?1.09:.96),1.38,1.49).applyMatrix4(kart.body.matrixWorld)
   history.unshift(h)
  }
  let n=0
  for(const h of history){
   const k=1-(now-h.t)/185
   if(k<0||h.t<0)break
   for(const p of h.p){
    xyz.setXYZ(n,p.x,p.y,p.z)
    rgba.setXYZW(n,1,.45+.55*k*k,.04+.78*k**4,.92*k)
    n++
   }
  }
  trail.visible=n>4
  if(trail.visible){
   geo.setDrawRange(0,12*(n/4-1))
   xyz.needsUpdate=rgba.needsUpdate=true
  }
  const impact=car.award>1.48||car.crash>crashTime-.32
  if(impact&&!previousHit){
   age=0;bad=car.crash>0
   base.position.copy(kart.root.position)
   base.quaternion.copy(kart.root.quaternion)
   wave.material.color.set(bad?0xff6942:0xffef74)
   const colors=bad?[0xff4725,0xffa23f,0xffecdf]:[0xffc73d,0xfff9bc,0x55ffef]
   for(let i=0;i<count;i++)burst.setColorAt(i,color.set(colors[i%3]))
   burst.instanceColor.needsUpdate=true
  }
  previousHit=impact
  age+=dt
  base.visible=age<.7
  if(!base.visible)return
  const fade=1-age/.7
  wave.scale.setScalar(1.45+age*19)
  wave.material.opacity=fade*fade
  for(let i=0;i<count;i++){
   const a=i*2.4,r=1.4+(4+i%8)*age
   chip.position.set(Math.cos(a)*r,.32+(6+1.4*(i%7))*age-14*age*age,Math.sin(a)*r)
   chip.rotation.set(a+age*8,a*2,age*12)
   chip.scale.set(.13*fade,.13*fade,(.4+.1*(i%3))*fade)
   chip.updateMatrix()
   burst.setMatrixAt(i,chip.matrix)
  }
  burst.instanceMatrix.needsUpdate=true
 }
}

function ribbon(scene,count,indices){
 const geo=new T.BufferGeometry()
 const attr=size=>new T.BufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage)
 const xyz=attr(3),rgba=attr(4)
 geo.setAttribute('position',xyz);geo.setAttribute('color',rgba);geo.setIndex(indices)
 const mesh=put(scene,geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,forceSinglePass:true}))
 mesh.frustumCulled=false
 return {mesh,xyz,rgba}
}

// Burst from the point of contact, independently of the moving kart. The
// driver's own kart is hidden in the cockpit, but the wave is still visible.
// Sample in road coordinates so the radius matches the hit test in a bend.
function pushFX(scene,track,capacity,reduced){
 const anchors=new Map(),indices=[],steps=48
 const bands=[[1.9,0xff7220,0],[.55,0xff8c28,.72],[.26,0xfff4bb,1],[0,0xffad54,.9]]
 const stride=bands.length
 const circle=Array.from({length:steps+1},(_,i)=>[Math.cos(i*TAU/steps),Math.sin(i*TAU/steps)])
 const colors=bands.map(b=>new T.Color(b[1]))
 for(let k=0;k<capacity;k++)for(let j=0;j<steps;j++){
  for(let i=1;i<stride;i++){
   const n=(k*circle.length+j)*stride+i
   indices.push(n-1,n,n+stride,n+stride,n+stride-1,n-1)
  }
 }
 const {mesh,xyz,rgba}=ribbon(scene,capacity*circle.length*stride,indices)
 return (list,player)=>{
  let n=0
  for(const car of list){
   const age=pushCooldown-car.cool
   if(!car.active||car.wait||car.finish>0||!(age>=0&&age<.55)){anchors.delete(car.id);continue}
   if(Math.abs(gap(car.s,player.s,track.len))>65)continue
   // A remote activation can first arrive partway through the animation.
   if(!anchors.has(car.id))anchors.set(car.id,{
    s:car.s-car.v*Math.cos(car.heading)*age,x:clamp(car.x-car.u*age,-HALF,HALF)
   })
   const start=anchors.get(car.id),fade=1-ease(age,.25,.55)
   const radius=reduced?pushRadius:pushRadius-(pushRadius-1.6)*Math.max(0,1-age/.38)**2
   for(const [ds,dx] of circle)for(let i=0;i<stride;i++){
    const r=Math.max(.2,radius-bands[i][0]),s=start.s+r*ds
    const x=clamp(start.x+r*dx,-HALF,HALF),f=track.frame(s,x)
    const color=colors[i],edge=ease(HALF-Math.abs(x),0,.35)
    xyz.setXYZ(n,f.x,f.y+rampHeight(track,{s,x})+.16,f.z)
    rgba.setXYZW(n++,color.r,color.g,color.b,fade*edge*bands[i][2])
   }
  }
  mesh.visible=n>0
  if(n){
   mesh.geometry.setDrawRange(0,n/(circle.length*stride)*steps*(stride-1)*6)
   xyz.needsUpdate=rgba.needsUpdate=true
  }
 }
}

// Keep the vanishing lines in the outer fifth on either side of the view.
// A short initial rush settles to a softer stream while boost is active.
function boostFX(scene,camera){
 const indices=[],count=36
 for(let j=0;j<count*4;j+=4)indices.push(j,j+1,j+2,j+2,j+1,j+3)
 const {mesh,xyz,rgba}=ribbon(scene,count*4,indices)
 mesh.material.fog=false
 let started=null
 return (active,now,speed)=>{
  mesh.visible=active
  if(!active){started=null;return}
  started??=now
  const age=(now-started)/1000,surge=1-ease(age,.06,.44)
  const half=Math.tan(camera.fov*PI/360)
  mesh.position.copy(camera.position);mesh.quaternion.copy(camera.quaternion)
  mesh.scale.set(half*camera.aspect,half,1)
  for(let i=0;i<count;i++){
   const side=i%2?1:-1,y=(i*.382%1-.5)*1.91
   const q=(i*.731+age*(2.5+i%5*.28))%1
   const r=.62+q*.55,length=.10+(i%4)*.028+surge*.08
   const width=.0025+(i%3)*.0016
   const alpha=ease(q,0,.22)*(1-ease(q,.6,1))*(.13+.21*speed+.29*surge)
   const j=i*4,tip=r+length
   xyz.setXYZ(j,side*r,r*y-width*.2,-1);xyz.setXYZ(j+1,side*r,r*y+width*.2,-1)
   xyz.setXYZ(j+2,side*tip,tip*y-width,-1);xyz.setXYZ(j+3,side*tip,tip*y+width,-1)
   for(let k=j;k<j+4;k++)rgba.setXYZW(k,i%3?.02:.87,1,.94,k<j+2?0:alpha)
  }
  xyz.needsUpdate=rgba.needsUpdate=true
 }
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
 let scene,objects,track,cars,ratio=1,previous=0,scaleTime=0,seenFrames=0,rig,markers,interior,effects,waves,rush
 const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 function resize(){
  const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
  gl.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2300000/w/h))*ratio);gl.setSize(w,h,false)
  camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 function clear(){
  if(!scene)return
  scene.traverse(m=>{if(m.isInstancedMesh)m.dispose();m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();m.shadow?.dispose()})
  interior?.root.removeFromParent();interior=null;camera.removeFromParent()
  scene=null;cars=null;effects=null;waves=null;rush=null
 }
 function load(route,ids,withQuiz=false){
  clear();track=route;scene=new T.Scene()
  const isOffice=track.index===3
  const sky=[0xffe4bc,0xd2edfc,0xfab6a1,0xffdeb0][track.index]
  scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,isOffice?.0031:track.index===2?.005:.004)
  scene.add(new T.HemisphereLight(0xe7f6ff,isOffice?0xffbc97:0xb6baff,isOffice?1.75:1.43))
  const sun=new T.DirectionalLight(track.index===2?0xffbc8d:isOffice?0xffdeae:0xffefd4,2.8)
  sun.position.set(-156,205,110);scene.add(sun)
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;gl.shadowMap.autoUpdate=false
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-240,right:240,top:200,bottom:-200,near:2,far:550})
  if(isOffice)Object.assign(sun.shadow.camera,{left:-288,right:288,top:255,bottom:-255,far:625})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.18;sun.shadow.bias=-.00015
  gl.shadowMap.needsUpdate=true
  const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#120c1cd6');g.addColorStop(.52,'#120c1c99');g.addColorStop(1,'#120c1c00');c.fillStyle=g;c.fillRect(0,0,128,128)
  })})
  objects=buildScene(scene,track,shadow)
  waves=pushFX(scene,track,ids.length,reduced)
  if(!reduced){effects=jumpFX(scene);rush=boostFX(scene,camera)}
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
  const jet=exhaust()
  cars=new Map(ids.map(id=>[id,kart(scene,id,shadow,jet.clone())]))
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
  // Stunts use the chase view so the horizon stays level. Ease the
  // camera forward over the helmet after landing in seat mode.
  const jump=jumpY(c),crashed=c.crash>0
  const stunt=jump>0&&!!(c.flip||c.roll||c.targetRoll||rig?.stunt)
  const driver=firstPerson&&!c.fall&&!stunt&&!crashed
  const returning=driver&&rig?.returning
  const seat=driver?(returning&&!reduced?ease(now-rig.returning,110,490):1):0
  if(driver&&!interior){
   scene.add(camera);interior=cockpit(camera,player)
  }
  if(interior)interior.root.visible=seat>.65
  for(const [index,marker] of markers.entries())marker.visible=c.quiz>=0&&c.quiz<quizCount&&c.quiz%gates.length===index
  for(const o of list){
   const m=cars.get(o.id);if(!m)continue
   const d=gap(o.s,c.s,track.len)
   m.root.visible=(seat>.83?o.id!==player&&Math.abs(d)<152:d>-1.65&&d<152)&&(o.active||t<.45||o.id===player)&&(!o.wait||o.id===player)&&(!(o.finish>0)||o.id===player)
   if(!m.root.visible)continue
   const f=track.frame(o.s,o.x)
   m.root.position.set(f.x,f.y,f.z)
   orient(m.root,f,o.heading)
   if(o.fall>0){tumble(m,o,f,reduced);continue}
   const ramp=rampHeight(track,o),height=jumpY(o)+ramp
   const slope=ramp?Math.atan((ramp-rampHeight(track,{s:o.s-.35,x:o.x,jump:0}))/.35):0
   pose(m,o,ramp,slope,t,reduced)
   m.shade.visible=!ramp&&!(o.jump>0&&o.boostGap)
   m.shade.scale.setScalar(1+Math.min(.75,height*.035))
   m.jet.visible=o.boost>.01&&!o.jump&&!o.crash
   if(m.jet.visible&&!reduced)m.jet.scale.z=.85+o.v*.007+.085*Math.sin(47*t+o.id)
   m.source.visible=o.cool>pushCooldown-.68&&!o.crash&&!o.jump
   if(m.source.visible)m.source.material.opacity=1-ease(pushCooldown-o.cool,.36,.68)
   m.sparks.visible=(o.drift>0||o.hit>0)&&!height
   m.sparks.position.z=Math.sin(47*t)*.28
   m.sparkColor.color.set([0xff9b28,0x3cfcff,0xf478ff,0xff3269][driftLevel(o.drift)])
  }
  waves(list,c)
  effects?.(c,cars.get(c.id),now,dt)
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
  rig??={yaw,lean:0,pitch:here.grade,lift:0,sky:0}
  if((stunt||crashed)&&firstPerson)rig.returning=now
  else if(!firstPerson||seat===1)rig.returning=0
  rig.stunt=stunt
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
  const ramp=rampHeight(track,c),lift=jump+ramp
  const rampTilt=ramp?Math.atan((ramp-rampHeight(track,{s:c.s-.5,x:c.x,jump:0}))/.5):0
  const high=ease(lift,1,19),rise=clamp(c.vy/25,-1,1)
  damp('lean',reduced||jump&&c.targetRoll?0:(Math.atan(bank)*.38+c.turn*.037)*(1-high),6)
  damp('sky',ease(lift,0,6),13)
  damp('lift',lift,24)
  damp('pitch',grade*.62+(ground(6)-here.y)/6*.38,13)
  const back=7.2+.53*fast+rig.sky*1.75,lead=10+fast*6
  const thud=crashed?Math.sin(55*(crashTime-c.crash))*.18*ease(c.crash,.91,crashTime):0
  const bounce=reduced?0:(c.hit?.028*Math.sin(now*.18):0)-.16*Math.sin(PI*c.land/.28)+thud
  // Hold driver framing through a 30 m jump. Pitch down as the apex passes
  // so the player can see both tyre orientation and the landing zone.
  const tilt=clamp(.14+.32*high-.17*rise-rig.pitch*.38-rampTilt*.22,-.18,.67)
  const altitude=here.y+rig.lift*.38+lift*.62
  const normal=here.y+3.62+fast*.43-back*rig.pitch+lift*.7+lookDown*(reduced?1.7:4.4)
  const raised=altitude+1.24+back*Math.tan(tilt+.14)
  const height=Math.max(T.MathUtils.lerp(normal,raised,rig.sky)+bounce,ground(-back)+2.25)
  const eyeY=here.y+1.25+lead*rig.pitch*.47+(ground(lead)-here.y)*.53+lift*.56
  const pitch=T.MathUtils.lerp(Math.atan2(eyeY-height,lead+back),-tilt,rig.sky)
  const sight=clamp(Math.atan(rig.pitch*.48+(ground(lead)-here.y)/lead*.52-.12+rampTilt*.84)-high*.43+rise*.17,-.76,.56)
  const behind=back-(back+.18)*seat
  const eye=T.MathUtils.lerp(height,here.y+2.09+lift+bounce*.55,seat)+Math.sin(PI*seat)*1.5
  camera.position.set(here.x-behind*dx,eye,here.z-behind*dz)
  if(falling){
   const side=Math.sign(c.x),down=Math.min(7,elapsed*elapsed*7)
   const edge=track.frame(c.s+3,c.boostGap?c.x:side*(HALF+3))
   const aim=V(here.x+lead*dx,eyeY,here.z+lead*dz)
   aim.lerp(V(edge.x,Math.max(.3,here.y+1.25-down),edge.z),lookDown)
   camera.lookAt(aim)
   camera.rotateZ(rig.lean)
  }else camera.rotation.set(T.MathUtils.lerp(pitch,sight,seat),-rig.yaw,rig.lean,'YXZ')
  const boosting=c.boost>0&&!falling&&!crashed&&!c.wait
  const fov=reduced?66+seat*8:57+fast*13+seat*8+rig.sky*3+(boosting?7.5:0)
  camera.fov+=(fov-camera.fov)*(1-Math.exp(-dt*(boosting&&!reduced?10:6)))
  rush?.(boosting&&!stunt,now,fast)
  if(driver){
   interior.update(c,bounce)
   interior.root.position.y-=(1-ease(seat,.65,1))*.41
  }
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
