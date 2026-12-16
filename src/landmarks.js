// Static track furniture. Every piece is an untextured primitive so that
// buildScene can merge the entire set into the scenery mesh.
const navy=0x192f4b, cream=0xfff4cf, teal=0x159999, red=0xe24a39, gold=0xffbf35
const steel=0x98b7bd, timber=0x9d502f, oak=0xe69a4f, pine=0x17605b
const sides=[-1,1]

export function landmarks({env,track,box,cyl,group,pencil,on}){
 if(!track.peaks?.length)return
 const {index,len,frame}=track
 const height=(s,x=0)=>frame(s,x).y
 // Ground supports stay plumb even when the deck is pitched and banked.
 function plumb(s){
  const f=frame(s)
  return group(env,f.x,0,f.z,Math.atan2(-f.rz,f.rx))
 }
 function beam(g,color,x,y,u,v,width,depth,z=0){
  box(g,color,(x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y),width,depth,0,Math.atan2(v-y,u-x))
 }
 function disc(g,color,x,y,z,r,depth){
  cyl(g,color,x,y,z,r,depth,0,16).rotation.x=Math.PI/2
 }

 function textbooks(g,h,seed){
  const covers=[teal,red,navy,gold,0x5271b6]
  const count=Math.min(5,Math.ceil(h/4.6)),dy=h/count
  for(let j=0;j<count;j++){
   const book=group(g,0,(j+.5)*dy,0,.08*Math.sin(4*j+seed))
   const width=18-j*.85
   box(book,covers[(j+seed)%covers.length],0,0,0,width,dy,8.4)
   box(book,cream,0,0,.28,width-.58,dy*.79,8.14)
   if(j===count-1)box(book,red,width*.25,0,4.95,1.15,.095,1.6)
  }
 }
 function truss(g,h,seed){
  const paint=seed%2?teal:0xf16530
  for(const d of sides){
   box(g,navy,7*d,h/2,0,1.45,h,3.2)
   box(g,paint,7*d,.62,0,3.25,1.6,4.5)
   beam(g,steel,7*d,.86,-7*d,h-.8,.74,1,d*.57)
  }
  box(g,paint,0,h-.62,0,19,1.24,3.5)
 }
 function trestle(g,h,seed){
  const crest=h*(seed%2 ? .42 : .65)
  cyl(g,0x76595a,0,crest/2-.16,0,10,crest,0,8,7.8)
  cyl(g,seed%2?0x509167:0x348675,0,crest-.1,0,8.18,1.25,0,8,7.5)
  for(const d of sides){
   box(g,timber,d*5.7,(h+crest)/2,0,1.6,h-crest,2.3)
   beam(g,oak,5.7*d,crest,1.6*d,h-.5,.88,1.54)
  }
  box(g,oak,0,h-.53,0,17,1.06,2.75)
 }
 const pier=[textbooks,truss,trestle][index]
 const count=Math.round(len/36)
 for(let i=0;i<count;i++){
  const s=(i+.25)*len/count
  if(height(s)<6)continue
  // Leave room for the low corner of the deck over the widest footing.
  let top=height(s)
  for(const x of [-10,0,10])for(const ds of [-9,0,9])top=Math.min(top,height(s+ds,x))
  top-=1.35
  if(top<3)continue
  const g=plumb(s)
  pier(g,top,i)
  const end=height(s)-1.13
  box(g,navy,0,(top+end)/2,0,3.4,end-top,1.6)
  box(on(s),index===2?timber:navy,0,-1.24,0,19.8,1.45,1.22)
 }

 function ruler(g,y){
  const h=y+16
  for(const d of sides){
   const shaft=group(g,d*14.35,(h+3.3)/2,0)
   shaft.rotation.z=-Math.PI/2
   pencil(shaft,h-3.3,1.28)
  }
  box(g,0xe68b27,0,h,0,34,3.4,1.8)
  box(g,0xffcf69,0,h,.95,34,3.16,.2)
  for(let j=-15;j<=15;j++){
   const mark=j%5===0?1.8:.89
   box(g,navy,j,h-1.53+mark/2,1.07,.132,mark,.09)
  }
  disc(g,0x965535,15.6,h+.61,1.09,.59,.14)
  disc(g,navy,15.6,h+.61,1.16,.42,.13)
 }
 function compass(g,y){
  // The two metal arms of a drawing compass meet above the second crest.
  const pivot=y+31
  for(const d of sides){
   const x=15.5*d
   box(g,navy,x,(y+12)/2,0,1.85,y+12,1.85)
   box(g,steel,x,y+9.2,0,2.2,2.65,2.2)
   beam(g,steel,x,y+11,0,pivot,2.16,1.68)
   beam(g,d>0?red:teal,x,y+11,0,pivot,1.42,.27,.92)
   disc(g,navy,x,y+11,1,1.22,.34)
  }
  cyl(g,navy,0,pivot+3,0,1,4)
  disc(g,navy,0,pivot,0,3.1,2.8)
  disc(g,gold,0,pivot,1.5,2.1,.36)
  box(g,navy,0,pivot,1.72,2.55,.42,.13,0,.35)
 }
 function hoop(g,y){
  const radius=18.25,h=y+4.6,n=24
  // An open-bottom gym hoop leaves the bridge supports visible below it.
  for(const d of sides){
   box(g,navy,radius*d,h/2,0,2.25,h,2.25)
   box(g,teal,radius*d,h-2,0,3,4,3.2)
  }
  for(let i=0;i<n;i++){
   const angle=(i+.5)*Math.PI/n
   const x=Math.cos(angle),dy=Math.sin(angle)
   const color=i%6===0?cream:i%6===1?navy:0xff6628
   box(g,color,x*radius,h+dy*radius,0,2.08,2.57,2.35,0,angle)
   box(g,cream,x*(radius-1.01),h+dy*(radius-1.01),0,.24,2.32,2.42,0,angle)
  }
 }
 function floodlights(g,y){
  for(const d of sides){
   const x=d*16
   cyl(g,navy,x,(y+18)/2,0,.94,y+18,0,8,.55)
   for(let i=0;i<3;i++)box(g,i===1?cream:teal,x,y+2+i*2,0,2.1,2,2.1)
   const panel=group(g,x,y+18,0,-d*.45)
   panel.rotation.x=.26
   box(panel,navy,0,0,0,7.6,5.3,1)
   for(let j=-1;j<=1;j++)for(const k of sides)disc(panel,0xffe7ab,2.38*j,1.22*k,.65,.98,.58)
  }
 }
 function lodge(g,y){
  const lintel=y+19
  for(const d of sides){
   const x=14.7*d
   box(g,timber,x,lintel/2,0,2,lintel,2.8)
   for(const dy of [3,11,17])box(g,pine,x,y+dy,0,2.25,.8,3.02)
   beam(g,oak,x,lintel-5,9*d,lintel,1.1,1.88)
   beam(g,pine,d*18,lintel-1,0,lintel+6,1.9,5.65)
   beam(g,oak,d*18,lintel-1,0,lintel+6,.6,.36,2.84)
  }
  box(g,oak,0,lintel,0,32,1.68,3.3)
  box(g,timber,0,lintel+2.9,0,1.2,5.8,1.55)
  disc(g,gold,0,lintel+3.1,1,1.54,.62)
  for(let j=-4;j<=4;j++)cyl(g,[gold,red,teal,cream][(j+4)%4],j*2.45,lintel-2,0,.05,2.7,0,4,1.03)
 }
 function pennants(g,y){
  for(const d of sides){
   const x=d*14.35,top=y+17
   cyl(g,timber,x,top/2,0,.62,top,0,9,.38)
   cyl(g,gold,x,top,0,.68,1.12,0,8,.08)
   const flag=group(g,x,top-3,0,d*.22)
   for(let j=0;j<3;j++){
    const height=4-j*.46
    box(flag,[red,cream,red][j],d*(1.64+j*3.28),.18*Math.sin(j),0,3.32,height,.2)
   }
  }
 }
 const gates=[[ruler,compass],[hoop,floodlights],[lodge,pennants]][index]
 for(const [i,s] of track.peaks.slice(0,2).entries()){
  // A level lintel starts above the higher edge of a banked corner.
  let y=height(s)
  for(const d of sides)for(const ds of [-4,0,4])y=Math.max(y,height(s+ds,d*12))
  gates[i](plumb(s),y)
 }
}
