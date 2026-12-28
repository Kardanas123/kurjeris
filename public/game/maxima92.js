// One shared texture for the cluster. Generate it only when the block loads.
function frontage92(T){
 const sheet=document.createElement('canvas'),g=sheet.getContext('2d')
 sheet.width=2048;sheet.height=1024
 const regions={}
 function tile(key,x,y,w,h,draw){
  regions[key]=[x+1,y+1,w-2,h-2]
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
  draw(w,h);g.restore()
 }
 function rect(color,...r){g.fillStyle=color;g.fillRect(...r)}
 function text(str,x,y,size,w,col='white',border=0){
  g.font='900 '+size+'px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle'
  if(border){g.lineJoin='round';g.lineWidth=border;g.strokeStyle='white';g.strokeText(str,x,y,w)}
  g.fillStyle=col;g.fillText(str,x,y,w)
 }
 function cross(x,y,scale){
  g.save();g.translate(x,y);g.scale(scale,scale)
  g.beginPath()
  for(const p of [[-60,-46],[-37,-82],[0,-30],[50,-93],[58,-44],[24,3],[61,83],[1,38],[-41,86],[-61,48],[-24,0]])g.lineTo(...p)
  g.closePath();g.lineWidth=6;g.strokeStyle='white';g.stroke()
  g.fillStyle='#ed242b';g.fill();g.restore()
 }
 tile('maxima',0,0,1240,212,()=>{
  g.shadowColor='#182536';g.shadowOffsetY=6;g.shadowBlur=6
  text('MA',163,113,193,300,'#143c99',9)
  text('IMA',602,113,193,385,'#143c99',9)
  cross(356,102,1)
  for(const x of [972,1139]){rect('white',x-79,28,158,150);cross(x,101,.72)}
 })
 tile('circle',1248,0,790,190,()=>{
  rect('#dc2831',0,0,790,190);text('CIRCLE',321,102,163,590)
  g.fillStyle='white';g.beginPath();g.arc(691,94,83,0,Math.PI*2);g.fill()
  text('K',692,103,162,130,'#db2232')
 })
 tile('stop',0,228,252,252,()=>{
  g.beginPath()
  for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;g.lineTo(126+128*Math.sin(a),126+128*Math.cos(a))}
  g.closePath();g.fillStyle='#d72225';g.fill();g.strokeStyle='white';g.lineWidth=10;g.stroke()
  text('STOP',126,134,85,198)
 })
 tile('parking',260,220,172,278,()=>{
  rect('white',0,0,172,278);rect('#174ea6',7,7,158,158);text('P',86,97,181,125)
  text('2 val.',86,204,53,149,'#243444');text('NEMOKAMAI',86,251,29,151,'#243444')
 })
 tile('white',440,223,60,60,()=>rect('white',0,0,60,60))
 const tenants=[
  ['pepco','#174ca7'],['EUROVAISTINĖ','#16844e'],['KIKA','#126343','#ffda43'],
  ['Telia','white','#642582'],['Drogas','#1594ae'],['TOP SPORT','#174886'],
  ['CAIF CAFÉ','#49332c'],['PLOVYKLA','#ce2631'],['7–23','#24394b']
 ]
 tenants.forEach(([name,bg,fg],i)=>tile(name,514+i%3*510,220+Math.floor(i/3)*94,500,86,()=>{
  rect(bg,0,0,500,86);text(name,250,47,83,460,fg)
 }))
 const rand=seed18(92)
 tile('brick',0,512,512,512,()=>{
  rect('#a18070',0,0,512,512)
  for(let j=0;j<52;j++)for(let i=-1;i<17;i++){
   const x=i*32+(j%2)*16
   rect(['#734537','#814e3e','#804a39','#714336','#814f42'][Math.floor(rand()*5)],x,j*10,31,9)
   rect('#3019144a',x,j*10,31,1)
  }
 })
 tile('rib',512,512,512,512,()=>{
  for(let y=0;y<512;y+=16){
   rect('#595e5b',0,y,512,16);rect('#878a84',0,y+3,512,11)
   rect('#bcbeb6',0,y+8,512,6);rect('#e3e3da',0,y+12,512,2)
  }
  for(const x of [2,256,508])rect('#2529324d',x,0,2,512)
 })
 tile('panel',1024,512,512,512,()=>{
  rect('#a8acb1',0,0,512,512)
  for(let j=0;j<4;j++){rect('#888f98',0,j*128,512,3);rect('#bdc0c6',0,j*128+3,512,2)}
  rect('#69727b',0,0,4,512);rect('#d0d6df',4,0,2,512)
 })
 tile('glass',1536,512,512,512,()=>{
  const sky=g.createLinearGradient(0,0,0,512)
  for(const [h,color] of [[0,'#859cac'],[.46,'#506777'],[.59,'#384959'],[1,'#182431']])sky.addColorStop(h,color)
  rect(sky,0,0,512,512)
  for(let i=0;i<16;i++)rect('#101d2d44',i*32,238+rand()*74,32,280)
  for(let i=0;i<4;i++){
   const x=i*128
   rect('#172733',x,0,6,512);rect('#b1bdc3',x+6,0,3,512)
   rect('#dbf1ff0f',x+10,0,rand()*86,512)
   rect('#fff3c875',x+22,337,80,4)
  }
  for(const y of [0,164,338,504]){rect('#22313a',0,y,512,7);rect('#a4aeb3',0,y,512,3)}
 })
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return {regions,materials:[new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide}),
  new T.MeshBasicMaterial({map,vertexColors:true,alphaTest:.4})]}
}

function maxima92(T,height){
 const site=klaipedos92,halfPi=Math.PI/2
 const white=0xffffff,metal=0xaeb4b6,dark=0x323d46,red=0xd32833,blue=0x18448f
 let atlas
 function model(o){
  atlas??=frontage92(T)
  const p=o.p.slice(0,-1).map(site.local)
  const ground=(x,z)=>height(...site.world(x,z))
  const base=p.reduce((sum,pt)=>sum+ground(...pt),0)/p.length
  const positions=[],colors=[],uv=[],faces=[],lit=[]
  const tint=new T.Color()
  function face(points,color,key='white',light=false){
   const start=positions.length/3,indices=light?lit:faces
   const [u,v,w,h]=atlas.regions[key]
   tint.setHex(color)
   points.forEach(([x,z,y],i)=>{
    const [a,b]=site.world(x,z)
    positions.push(a,y,b);colors.push(tint.r,tint.g,tint.b)
    uv.push((u+(i===1||i===2?w:0))/2048,1-(v+(i<2?h:0))/1024)
   })
   indices.push(start,start+1,start+2)
   if(points.length===4)indices.push(start,start+2,start+3)
  }
  // Coordinates along a facade, outward from it and above the world datum.
  function frame(x,z,a=0){
   const c=Math.cos(a),s=Math.sin(a)
   const pt=(u,d,y)=>[x+u*c-d*s,z+u*s+d*c,y]
   function box(u,d,y,w,depth,h,color,light=false){
    const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(u+i*w/2,d+j*depth/2,y))
    const r=q.map(([x,z])=>[x,z,y+h])
    face([r[3],r[2],r[1],r[0]],color,'white',light)
    for(let i=0;i<4;i++){const j=(i+1)%4;face([q[j],q[i],r[i],r[j]],color,'white',light)}
   }
   function panel(key,u,d,y,w,h,color=white,light=false){
    face([pt(u-w/2,d,y),pt(u+w/2,d,y),pt(u+w/2,d,y+h),pt(u-w/2,d,y+h)],color,key,light)
   }
   function band(key,lo,hi,d,y,h,span,color){
    const count=Math.ceil((hi-lo)/span),w=(hi-lo)/count
    for(let i=0;i<count;i++)panel(key,lo+w*(i+.5),d,y,w,h,color)
   }
   const sign=(key,u,d,y,w,h)=>panel(key,u,d,y,w,h,white,true)
   return {pt,box,panel,band,sign}
  }
  function lid(y,color){
   const vec=p.map(([x,z])=>new T.Vector2(x,z))
   for(const tri of T.ShapeUtils.triangulateShape(vec,[]))face(tri.reverse().map(i=>[...p[i],y]),color)
  }
  function shell(top,canopy){
   lid(top,0x818994)
   if(canopy)lid(top-.77,0xcac8ba)
   const winding=T.ShapeUtils.isClockWise(p.map(([x,z])=>new T.Vector2(x,z)))
   p.forEach(([x,z],i)=>{
    const [u,v]=p[(i+1)%p.length],length=Math.hypot(u-x,v-z)
    const {box,band}=frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x)+(winding?0:Math.PI))
    if(canopy){
     box(0,0,top-.77,length,.1,.77,red)
     box(0,.06,top-.8,length,.1,.08,0xffac38)
     box(0,.06,top-.07,length,.1,.11,white)
    }else{
     const split=Math.min(top-.8,base+3.7)
     band('brick',-length/2,length/2,0,base-.8,split-base+.8,7.5)
     band('panel',-length/2,length/2,0,split,top-split,5.4)
     box(0,0,base-.55,length,.16,.75,0x585852)
     box(0,0,top-.06,length+.08,.23,.18,dark)
    }
   })
  }
  function entrance(f,u,y){
   const {box,sign,band}=f
   box(u,.29,y-.3,5.5,.4,3.8,0x1c2830)
   band('glass',u-2.55,u+2.55,.51,y,3.25,6,0x889da7)
   for(const dx of [-2.56,-1.34,0,1.34,2.56])box(u+dx,.55,y,.064,.08,3.3,metal)
   for(const h of [.11,1.18,2.58,3.28])box(u,.55,y+h,5.2,.09,.07,metal)
   box(u,.88,y+3.4,6.45,1.85,.22,dark)
   box(u,1.81,y+3.44,6.48,.06,.09,white,true)
   sign('7–23',u+.7,.61,y+1.55,1.18,.42)
   box(u+3,.87,y,.58,.47,1.65,blue);box(u+3,1.12,y+1.15,.42,.04,.3,dark)
  }
  function mall(){
   const top=base+9.65,split=base+3.68
   shell(top,false)
   const front=frame(0,0),east=frame(0,0,-halfPi),west=frame(-55.2,-11.83)
   for(const [f,start,end,center] of [[front,-40.5,0,-20],[east,0,42,20]]){
    const {box,band,sign}=f
    box((start+end)/2,.17,split,end-start,.62,top-split,0x69716f)
    band('rib',start,end,.5,split,top-split,7)
    for(const h of [split,top])box((start+end)/2,.23,h,end-start+.3,.69,.11,metal)
    for(const h of [5.45,7.42])box(center,.63,base+h,21.7,.26,.12,dark)
    sign('maxima',center,.84,base+4.8,21.3,3.44)
   }
   front.band('glass',-55.1,-40.5,.21,base-.48,10.16,7.4)
   front.band('glass',-12,0,.14,base-.53,4.2,6)
   east.band('glass',0,24,.21,base-.54,4.2,6)
   entrance(front,-47.6,ground(-47.6,0))
   entrance(east,5.9,ground(0,-5.9))
   front.sign('CAIF CAFÉ',-38,.23,base+2.65,4.4,.74)
   for(let x=-15;x<-.5;x+=1.55)front.box(x,2.96,ground(x,3)-.1,.12,.12,1.03,metal)
   west.band('glass',-40,-7,.16,base-.4,4,7)
   west.box(-23.5,.16,split,33,.52,.24,dark)
   for(const [label,x,y,w] of [['pepco',-43,7.2,6],['Telia',-43,5.1,5],['Drogas',-34,5.1,6],
     ['TOP SPORT',-26,5.1,6.5],['EUROVAISTINĖ',-20,7.2,10.5],['KIKA',-9,7.2,4.4]]){
    west.box(x,.13,base+y,w+.12,.29,1.38,dark)
    west.sign(label,x,.3,base+y,w,1.38)
   }
   west.box(-26.6,.36,base+7.62,1.88,.5,.55,0x25a555,true)
   west.box(-26.6,.36,base+6.98,.55,.5,1.82,0x25a555,true)
   for(const [x,z] of [[-88,-33],[-66,-23],[-53,-35],[-38,-15],[-25,-43],[-17,-24],[-11,-47]]){
    const {box}=frame(x,z)
    box(0,0,top,4.5,2.2,.86,metal);box(0,0,top+.86,4.62,2.3,.14,0xd4d7d4)
    for(const u of [-1.25,0,1.25])box(u,0,top+1,1,1,.08,dark)
    box(0,2.8,top,1.1,3.5,.46,0x959b9c)
   }
   for(let x=-98;x<-4;x+=8)front.box(x,-34.7,top,.09,45,.045,0x9ca6ae)
   parking()
  }
  function parking(){
   for(const [x,z] of site.lamps){
    const y=ground(x,z),{box}=frame(x,z)
    box(0,0,y-.06,.55,.55,.55,0x787777);box(0,0,y,.145,.145,8.35,0x687078)
    for(const dir of [-1,1]){
     box(dir*.47,0,y+8.28,1,.48,.14,dark)
     box(dir*.57,0,y+8.24,.8,.42,.045,0xfff0cc,true)
    }
   }
   for(const [x,z] of site.shelters){
    const y=ground(x,z),{box,pt}=frame(x,z)
    for(const dir of [-1,1]){
     for(const v of [-2.6,0,2.6])box(dir*1.14,v,y,.09,.09,2.26,metal)
     for(const h of [.3,1,2.22])box(dir*1.14,0,y+h,.08,5.25,.075,metal)
     face([pt(0,-2.69,y+2.6),pt(dir*1.25,-2.69,y+2.25),pt(dir*1.25,2.69,y+2.25),pt(0,2.69,y+2.6)],0xb1bdc3)
    }
    for(let i=0;i<8;i++){
     const v=-1.98+i*.47
     box(0,v,y+.32,.72,.44,.49,0x949b9c)
     box(0,v+.21,y+.88,.79,.07,.07,red)
     for(const u of [-.32,.32])box(u,v+.21,y+.06,.05,.06,.85,metal)
    }
   }
   for(const [x,z,a] of site.gates){
    const y=ground(x,z),{box,pt}=frame(x,z,a)
    for(const dir of [-1,1]){
     const v=dir*3.5
     box(0,v,y-.09,1.58,.72,.24,0xbeb9ad)
     box(0,v,y,.46,.48,1.16,dark)
     box(-.6,v,y,.08,.08,2.75,metal)
     box(-.6,v,y+2.68,.46,.26,.23,dark)
     // Raised arms leave both lanes open.
     const edge=(t,w)=>pt(.19,v-dir*(.18+t*.28)+w,y+1+t)
     for(let i=0;i<12;i++){
      const lo=i*.24,hi=lo+.24
      face([edge(lo,-.075),edge(lo,.075),edge(hi,.075),edge(hi,-.075)],i%2?white:blue)
     }
    }
    for(let i=0;i<4;i++){
     box(i*1.3,0,y,.1,.1,.77,red);box(i*1.3,0,y+.61,.11,.11,.08,white)
    }
    for(const dir of [-1,1]){
     const [u,v]=pt(1,dir*3.62,y),pole=frame(u,v,dir*halfPi)
     pole.box(0,0,y,.07,.07,2.64,metal)
     if(dir<0){
      pole.box(0,.05,y+1.66,.68,.045,1.1,metal)
      pole.sign('parking',0,.085,y+1.66,.68,1.1)
     }else{
      const octagon=Array.from({length:8},(_,i)=>{
       const a=(i+.5)*Math.PI/4
       return pole.pt(.46*Math.cos(a),.05,y+2.205+.46*Math.sin(a))
      })
      for(let i=1;i<7;i++)face([octagon[0],octagon[i],octagon[i+1]],metal)
      pole.sign('stop',0,.08,y+1.75,.91,.91)
     }
    }
   }
   for(let i=0;i<3;i++)frame(-64+i*2,49).box(0,0,ground(-64+i*2,49),.088,.088,8.9,metal)
  }
  function station(){
   const top=base+5.25
   shell(top,true)
   for(const [x,z] of site.pumps){
    const {box}=frame(x,z,.26),y=ground(x,z)
    box(0,0,y-.08,3.8,1.34,.26,0xb7b5af)
    box(-.84,0,y,.42,.42,top-y,metal)
    box(.58,0,y+.18,1.38,.68,1.99,white)
    box(.58,0,y+.18,1.4,.74,.85,red)
    box(.58,0,y+2.12,1.58,.86,.27,red)
    for(const d of [-1,1]){
     box(.59,d*.36,y+1.22,.84,.07,.58,dark)
     box(1.13,d*.37,y+.98,.15,.07,.7,0x358858)
    }
   }
   frame(-83.15,33.05,.26-halfPi).sign('circle',0,.17,top-.69,3.1,.59)
   frame(-91.3,44.78,.26).sign('circle',0,.17,top-.69,3.1,.59)
   const {box,sign}=frame(-108,41,.26),y=ground(-108,41)
   box(0,0,y,.4,.4,7.2,metal);box(0,0,y+3.4,2.75,.34,4.6,red)
   sign('circle',0,.18,y+7,2.74,.72)
   for(let i=0;i<3;i++){
    box(0,.17,y+4.16+i*.87,2.5,.1,.74,white)
    box(.38,.24,y+4.24+i*.87,1.57,.1,.54,dark)
   }
  }
  if(o.site92==='maxima')mall()
  else if(o.site92==='canopy')station()
  else{
   const shop=o.site92==='shop',wash=o.site92==='wash'
   shell(base+(shop?4.5:wash?4.1:3.1),false)
   if(shop){
    const f=frame(-100.5,30,.26-halfPi)
    f.band('glass',-7.5,7.5,.16,base-.17,3.55,5)
    f.sign('circle',0,.18,base+3.52,4,.83)
   }else if(wash){
    const f=frame(-97.2,12.6,.274)
    for(const x of [-3,2.9]){
     f.box(x,.13,base-.15,4.7,.32,3.3,dark)
     f.band('rib',x-2,x+2,.32,base-.1,3.1,4,0x777e84)
     f.sign('PLOVYKLA',x,.26,base+3.16,4.2,.72)
    }
   }else{
    const f=frame(-58.45,29.5,-halfPi)
    f.band('panel',-3.85,3.85,.13,base-.22,3.24,2.6)
    for(const x of [-1.6,1.6])f.box(x,.19,base,1.92,.17,2.45,dark)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(faces.concat(lit));geo.computeVertexNormals()
  geo.addGroup(0,faces.length,0)
  if(lit.length)geo.addGroup(faces.length,lit.length,1)
  const mesh=new T.Mesh(geo,atlas.materials)
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
 }
 model.faded=new T.MeshBasicMaterial({color:0x9ca5ab,side:T.DoubleSide,transparent:true,opacity:.12,depthWrite:false})
 return model
}
