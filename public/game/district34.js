// Coordinates are in the same east/south metre grid as the road data.
function profile34(o,p,t){
 const [x,z]=p[0],key=x+','+z
 const special={
  '1840.9,835.8':['shop',1,6.6],'1874.4,796.5':['workshop',1,5.6],
  '1774.2,771.3':['block',5,16],'1669.9,845.6':['block',5,16],
  '700.1,1386.1':['fuel',1,5.2],'715,1473':['market',1,6.4],
  '680.9,1310':['tower',12,38],'-1231.4,-18.6':['clinic',4,15],
  '-1308.8,60.5':['mall',1,9]
 }[key]
 if(special)return special
 if(/^garages?$/.test(t.building))return ['garage',1,2.85]
 if(!(x>500&&x<2100&&z>500&&z<1600||x< -1170&&x> -2550&&z> -420&&z<360))return
 const len=Math.max(...p.map(([x,z],i)=>Math.hypot(x-p[(i+1)%p.length][0],z-p[(i+1)%p.length][1])))
 const depth=Math.abs(p.reduce((a,[x,y],i)=>a+x*p[(i+1)%p.length][1]-y*p[(i+1)%p.length][0],0))/(2*len)
 const levels=+t['building:levels']||Math.round(parseFloat(t.height)/3.15)
 if(t.building==='apartments'||(x>1450&&x<1850&&z<875&&len>32&&depth>9&&depth<16&&t.building==='yes')){
  const n=levels||5
  return [n>7?'tower':'block',n,n*3.16]
 }
 if(/^(house|detached|semidetached_house)$/.test(t.building)||x>1450&&z<875&&len>8&&len<18&&depth>6&&depth<13&&t.building==='yes'){
  const n=levels||1
  return ['house',n,n*3.1+2.35]
 }
}
function facade34(T,kind){
 const paper=document.createElement('canvas'),g=paper.getContext('2d')
 paper.width=512;paper.height=192
 const rect=(c,...a)=>{g.fillStyle=c;g.fillRect(...a)}
 const shop=['shop','mall','market','workshop'].includes(kind)
 rect(kind==='clinic'?'#bb785c':kind==='tower'?'#dcc49b':kind==='house'?'#e1cfae':'#cac6b8',0,0,512,192)
 if(kind==='garage'||kind==='workshop'){
  for(let i=0;i<4;i++){
   const x=i*128
   rect('#463f39',x+4,23,120,169)
   rect(['#777b72','#81544a','#485962','#999791'][i],x+7,27,114,165)
   for(let j=11;j<120;j+=7)rect('#0002',x+j,27,1,165)
   rect('#333a3c',x+63,27,2,165);rect('#dbd6bc',x+49,106,12,4)
  }
  rect('#68665c',0,2,512,8)
 }else if(shop){
  rect('#414f54',0,63,512,122)
  rect(kind==='shop'?'#efad32':'#ad3434',0,0,512,25)
  rect('#213f78',0,49,512,13)
  for(let i=0;i<512;i+=32){rect('#f3f2e7',i,62,3,124);rect('#83989d66',i+3,64,28,38)}
  rect('#ece8da',0,102,512,3)
  g.fillStyle='#192e44';g.font='bold 22px Arial'
  g.fillText(kind==='shop'?'Sanistål                 Husqvarna':kind==='mall'?'ElektroMarkt':'PARDUOTUVĖ',40,40)
 }else{
  const count=kind==='clinic'?6:4,step=512/count
  for(let i=0;i<count;i++){
   const x=i*step+13,w=step-26
   rect('#0002',i*step,0,2,192);rect('#665f55',x-3,36,w+6,91)
   rect('#e7e5d8',x,40,w,89);rect(i%2?'#57616a':'#73808a',x+4,44,w-8,80)
   rect('#f1efe3',x+w*.61,42,4,83);rect('#fff3',x+5,45,w-11,19)
   rect('#5554',x,129,w,7)
   if(kind==='block'&&i===1||kind==='tower'&&i<2){
    rect('#383d40',x-12,112,w+24,63);rect(kind==='tower'?'#beb7a3':'#994f43',x-12,121,w+24,53)
    rect('#f3edda',x-12,170,w+24,7)
   }
  }
  rect('#0002',0,188,512,4)
 }
 const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 return new T.MeshLambertMaterial({map,side:T.DoubleSide})
}
function yard34(g,X,Y,W,H,z,lot,slab){
 function patch(x,y,a,fn){
  if(Math.abs(x-X)>W/z/2+95||Math.abs(y-Y)>H/z/2+95)return
  g.save();g.translate(x,y);g.rotate(a)
  const box=(c,...r)=>{g.fillStyle=c;g.fillRect(...r)}
  fn(box);g.restore()
 }
 patch(1814,832,-.637,b=>{
  b(lot,-31,-7,63,20);b(slab,-34,-10,66,2.6);b('#d5b560',-34,-9.6,66,.34)
  for(let i=-28;i<=28;i+=2.8)b('#ece4cf',i,6,.12,5)
  for(let i=-27;i<28;i+=12)b('#46474355',i,-4,4,3)
 })
 patch(701,1401,0,b=>{b(lot,-20,-35,39,45);for(let i=-14;i<18;i+=7)b('#fff7d9',i,-5,.14,9)})
 patch(1886,742.8,.824,b=>{
  for(const sign of [-1,1]){
   g.save();if(sign<0)g.rotate(Math.PI)
   b('#f9f5e1',-13,.18,.45,6.1)
   for(let n=0;n<2;n++){
    const y=1.7+n*3.05
    b('#faf7ea',-24,y-.1,4,.2)
    g.beginPath();g.moveTo(-19.1,y);g.lineTo(-20.5,y-.56);g.lineTo(-20.5,y+.56);g.fill()
    if(sign===1&&n===1||sign===-1&&!n){
     const d=sign;g.beginPath();g.moveTo(-23,y);g.lineTo(-22,y+d*.96);g.lineTo(-21,y+d*.96);g.strokeStyle='#faf7ea';g.lineWidth=.21;g.stroke()
    }
   }
   g.restore()
  }
 })
}

let crossings34
function bridges34(g,X,Y,W,H,asphalt,slab){
 if(!crossings34){
  crossings34=[]
  const roads=[...routes,...(types.p||[])]
  for(const water of types.v||[])for(const road of roads){
   if(road.d<water.a||road.a>water.d||road.e<water.b||road.b>water.e)continue
   for(let i=1;i<water.p.length;i++){
    const [x,y]=water.p[i-1],a=water.p[i][0]-x,b=water.p[i][1]-y
    for(let j=1;j<road.p.length;j++){
     const [u,v]=road.p[j-1],c=road.p[j][0]-u,d=road.p[j][1]-v,det=a*d-b*c
     if(!det)continue
     const s=((u-x)*d-(v-y)*c)/det,t=((u-x)*b-(v-y)*a)/det
     if(s<0||s>1||t<0||t>1)continue
     const length=Math.min(19,9*Math.hypot(a,b)*Math.hypot(c,d)/Math.abs(det))
     crossings34.push({x:x+a*s,y:y+b*s,angle:Math.atan2(d,c),length,w:road.width||2.2,foot:!road.width})
    }
   }
  }
 }
 for(const {x,y,angle,length,w,foot} of crossings34){
  if(Math.abs(x-X)>W/2+20||Math.abs(y-Y)>H/2+20)continue
  g.save();g.translate(x,y);g.rotate(angle)
  g.fillStyle=foot?slab:asphalt;g.fillRect(-length/2,-w/2,length,w)
  for(const sign of [-1,1]){
   const h=sign*(w/2+.24)
   g.fillStyle='#656763';g.fillRect(-length/2,h-.27,length,.54)
   g.fillStyle='#d3d3cc';g.fillRect(-length/2,h-.12,length,.24)
   g.fillStyle='#434a4f'
   for(let i=-length/2;i<=length/2;i+=1.6)g.fillRect(i,h-.21,.24,.42)
  }
  g.restore()
 }
}
function channel34(x,y){
 const local=(o,pad)=>o.a<x+60+pad&&o.d>x-pad&&o.b<y+60+pad&&o.e>y-pad
 const streams=(types.v||[]).filter(o=>local(o,4))
 if(!streams.length)return
 const decks=routes.filter(o=>local(o,15)).concat((types.p||[]).filter(o=>local(o,4)))
 function distance(o,x,y){
  let min=Infinity
  for(let i=1;i<o.p.length;i++){
   const [u,v]=o.p[i-1],dx=o.p[i][0]-u,dy=o.p[i][1]-v
   const t=clip(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1),0,1)
   min=Math.min(min,(x-u-t*dx)**2+(y-v-t*dy)**2)
  }
  return Math.sqrt(min)
 }
 return (u,v)=>{
  let depth=0
  for(const o of streams)depth=Math.max(depth,1-distance(o,u,v)/3.7)
  if(!depth)return 0
  for(const o of decks)depth=Math.min(depth,Math.max(0,(distance(o,u,v)-(o.width||2.2)/2-.6)/2))
  return depth*.94
 }
}

function railings34(T,height){
 const cube=new T.BoxGeometry(),metal=new T.MeshLambertMaterial({color:0xa1a3a1})
 return (tile,x,z)=>{
  const bridges=crossings34?.filter(b=>b.x>=x&&b.x<x+60&&b.y>=z&&b.y<z+60)
  if(!bridges?.length)return
  const mesh=new T.InstancedMesh(cube,metal,bridges.length*34),tmp=new T.Object3D()
  let n=0
  for(const b of bridges){
   const c=Math.cos(b.angle),s=Math.sin(b.angle)
   const beam=(u,v,h,l,d)=>{
    const px=b.x+u*c-v*s,pz=b.y+u*s+v*c
    tmp.position.set(px-x-30,height(px,pz)+h,pz-z-30)
    tmp.rotation.y=-b.angle
    tmp.scale.set(l,d,.135);tmp.updateMatrix()
    mesh.setMatrixAt(n++,tmp.matrix)
   }
   for(const sign of [-1,1]){
    const v=sign*(b.w/2+.24),steps=Math.ceil(b.length/1.6)
    for(let i=0;i<=steps;i++)beam((i/steps-.5)*b.length,v,.41,.13,1.08)
    beam(0,v,.9,b.length,.12);beam(0,v,.48,b.length,.095)
   }
  }
  mesh.count=n;tile.add(mesh)
 }
}
