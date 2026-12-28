let tour=false,spotIndex=0,orbitGrab=null
const places=[
 ['Laisvės aikštė',157,119,165,-2.83,48],
 ['Viešbutis ir aikštė',117,116,135,1.83,55],
 ['Juozo Miltinio teatras',238,115,116,-2.03,54],
 ['Skveras',158,184,105,-.43,49],
 ['Elektros gatvė',164,75,82,.09,62],
 ['Laisvės aikštės vakarinė pusė',120,192,87,1.42,61],
 ['Parduotuvės ir bankas',401,247,118,.51,59],
 ['Daugiabučiai',501,446,150,-2.91,52],
["Savivaldybė ir teismas",149,363,128,-2.83,55],
["Nevėžio pakrantė",410,110,135,2.77,55],
["Stasys Museum",-9,-219,96,-0.3,53],
["Respublikos gatvė",-48,-45,128,-1.23,54],
["Šv. apaštalų Petro ir Povilo bažnyčia",586,-253,103,-1.13,61],
["Respublikinė ligoninė",455,-527,192,1.02,54],
["Gimnazija ir maniežas",475,-767,195,1.23,51],
["„Senukai“ · Nemuno g.",-1093,457,169,-1.84,53],
["Kalnapilio arena",-1296,-370,207,0.82,61],
["RYO",-2980,89,255,3.01,54],
["Babilonas",-3240,62,234,-2.89,59]
]
function viewPlace(i){
 tour=true;audioLevel();spotIndex=(i+places.length)%places.length
 let [name,x,y,d,a,t]=places[spotIndex]
 range=d;azimuth=a;tilt=t
 document.body.classList.add('explore')
 $('here').textContent=name;$('order').textContent=String(spotIndex+1).padStart(2,'0')+' / '+places.length
}
function stopTour(){
 if(tour){document.body.classList.remove('explore');tour=false;audioLevel();resetCam();range=34;tilt=41;azimuth=.58;keys={};last=performance.now()}
}
function openTour(){
 if(!driving){$('square8').click();toggleDrive()}
 if(world)viewPlace(0)
}
$('takeTour').onclick=openTour
$('goDrive').onclick=stopTour
$('backPlan').onclick=()=>toggleDrive()
$('prevSpot').onclick=()=>viewPlace(spotIndex-1)
$('nextSpot').onclick=()=>viewPlace(spotIndex+1)
$('scene').addEventListener('pointerdown',e=>{if(tour){orbitGrab=[e.clientX,e.clientY,azimuth,tilt];e.target.setPointerCapture(e.pointerId)}})
$('scene').addEventListener('pointermove',e=>{if(tour&&orbitGrab){azimuth=orbitGrab[2]-(e.clientX-orbitGrab[0])*.006;tilt=clip(orbitGrab[3]+(e.clientY-orbitGrab[1])*.19,18,65)}})
$('scene').onpointerup=$('scene').onpointercancel=()=>orbitGrab=null
function squareFabric(T,scene,height){
 const root=new T.Group();scene.add(root)
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,16),round=new T.IcosahedronGeometry(.5,1),taper=new T.CylinderGeometry(.34,.5,1,8)
 let batch=new Map(),paint=new T.Color(),dummy=new T.Object3D(),current
 function add(shape,x,z,y,w,d,h,color,angle=0,rz=0){
  if(!batch.has(shape))batch.set(shape,[])
  dummy.position.set(x,y,z);dummy.rotation.set(0,-angle,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix()
  batch.get(shape).push([dummy.matrix.clone(),new T.Color(color)])
 }
 const box=(...a)=>add(cube,...a),pole=(x,z,y,w,h,c)=>add(cyl,x,z,y,w,w,h,c)
 const rock=0xd6c6ab,stone=0xb3ada0,glass=0x304350,steel=0x445159,grey=0x666a6c,cream=0xede1c5,gold=0xb48b4f,wood=0x935e38
 const word=document.createElement('canvas');word.width=1536;word.height=96
 const letters=word.getContext('2d');letters.fillStyle='#444540';letters.fillRect(0,0,1536,96)
 letters.fillStyle='#f7eddb';letters.font='600 63px Arial';letters.textAlign='center';letters.textBaseline='middle'
 letters.fillText('J U O Z O   M I L T I N I O    D R A M O S   T E A T R A S',768,51,1492)
 const labelTex=new T.CanvasTexture(word);labelTex.colorSpace=T.SRGBColorSpace
 const label=new T.Mesh(new T.PlaneGeometry(23,1.42),new T.MeshBasicMaterial({map:labelTex}))
 scene.add(label);label.rotation.y=-Math.PI/2-.126
 function build(mult){
  label.position.set(238.61,height(242,110)+4.85,109.64)
  current=mult
  for(let m of [...root.children]){root.remove(m);m.dispose();m.material.dispose()}
  batch.clear()
  const roof=(p,H)=>p.reduce((a,[x,z])=>a+height(x,z),0)/p.length+H
  function strip(a,b,base,n,width,offset,depth,h,color,trim=false){
   let [x,z]=a,[u,v]=b,ang=Math.atan2(v-z,u-x),l=Math.hypot(u-x,v-z)
   for(let j=0;j<n;j++){
    const t=(j+.5)/n
    box(x+t*(u-x)-Math.sin(ang)*offset,z+t*(v-z)+Math.cos(ang)*offset,base,width||l/n,depth,h,color,ang)
   }
  }
  let tower=[[91.8,93.4],[105.3,99],[103.3,107.4],[104.3,130.1],[105,139],[90.1,139.9],[88.6,105.7]]
  let top=roof(tower,14*3.22)
  for(let [i,a] of tower.entries()){
   let b=tower[(i+1)%tower.length],length=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.max(2,Math.round(length/2.63))
   strip(a,b,top-18.2,1,0,-.08,.42,36.4,0xb3afa4)
   for(let floor=0;floor<11;floor++){
    let y=top-2.03-floor*3.22
    strip(a,b,y,1,0,-.34,.21,1.63,0x47505a)
    strip(a,b,y-.91,1,0,-.46,.32,.2,cream)
    strip(a,b,y+.96,1,0,-.45,.32,.19,stone)
    strip(a,b,y,n,.18,-.5,.28,1.69,0xbec4bf)
    if(i===2||i===5)strip(a,b,y,n*2,.065,-.5,.18,1.6,0x829291)
   }
   strip(a,b,top+.26,1,0,0,.42,.67,0x737574)
   strip(a,b,top+.68,1,0,0,.59,.19,cream)
   if(i===2||i===5){
    for(let row=0;row<4;row++)for(let col=0;col<2;col++){
     const t=.28+.38*col,ang=Math.atan2(b[1]-a[1],b[0]-a[0]),xx=a[0]+(b[0]-a[0])*t,zz=a[1]+(b[1]-a[1])*t,yy=top-8-row*6.44
     box(xx+Math.sin(ang)*.76,zz-Math.cos(ang)*.76,yy,2.55,.52,2.45,0xd1cdc3,ang)
     box(xx+Math.sin(ang)*1.04,zz-Math.cos(ang)*1.04,yy,1.28,.11,1.49,0x494948,ang)
    }
   }
  }
  for(let j of [111,114,117,120,123,126]){
   box(104.7,j,top-16,1.4,.54,31,0xbdbab4,-.04)
   for(let f of [1,3,5,7])box(105.4,j+.62,top-4-f*3.22,.55,1.35,1.15,0x777976,-.04)
  }
  for(let z of [108.8,128.1,135]){
   box(104.7,z,top-17.8,2.1,1.25,36,0xc0baae,-.04)
  }
  box(96.8,116,top+1.6,8.5,23,3.2,0x7d807e,-.035)
  box(96.8,116,top+3.32,9,23.5,.28,0xb7b5af,-.035)
  for(let z of [108,113,122,126])box(101.15,z,top+1.65,.4,3.5,1.8,glass)
  for(let i=0;i<5;i++)box(97,108+i*3.5,top+3.73,2.8,2.1,.64,0xa0a5a2)
  pole(94,117,top+6.6,.18,7,steel)
  const base=[[78.3,70.1],[66.1,95.8],[88.6,105.7],[91.8,93.4],[105.3,99],[103.3,107.4],[104.3,130.1],[115,129.2],[113.4,88.2]]
  const low=roof(base,6.44)
  for(let i of [0,1,6,7,8]){
    const a=base[i],b=base[(i+1)%base.length]
    strip(a,b,low-1.6,1,0,.06,.52,3.3,0x696b69)
    strip(a,b,low+.15,1,0,.06,.68,.32,0xc6c2b9)
    strip(a,b,low-4.9,1,0,.04,.48,3.3,glass)
    strip(a,b,low-5.3,Math.max(3,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/3.8)),.26,0,1,4,0xb0a58d)
  }
  box(115.8,108,low-3.1,3.8,17,.47,0x4f5657,-.04)
  for(let i=0;i<5;i++)box(116.8+i*.36,108,low-6.16-i*.14,1.4,17,.45,stone,-.04)
  // Theatre volumes and recessed glazing
  for(let o of types.h){
   if(!o.p.length)continue
   let [ax,az]=o.p[0],p=o.p.slice(0,-1)
   let style=elevations18.get(o.a+','+o.b)?.[0]
 if(!((ax>195&&ax<311&&az>98&&az<157)||['rose','twins','brick','arches','salmon'].includes(style)))continue
   let theatre=az>95,levels=!theatre?3:+o.t['building:levels']||2
   let rise=!theatre||/gabled|hipped/.test(o.t['roof:shape']||'')?parseFloat(o.t['roof:height'])||2.4:0
   let H=roof(p,theatre?(+o.t.height||levels*3.22+rise)-rise:elevations18.get(o.a+','+o.b)[1])
   let winding=p.reduce((q,[x,z],i)=>{let [a,b]=p[(i+1)%p.length];return q+x*b-z*a},0)>0?-1:1
   for(let [i,a] of p.entries()){
    let b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<3)continue
    let n=Math.max(1,Math.floor(L/3.3))
    strip(a,b,H+.1,1,0,0,.44,.28,theatre?0x9b9890:cream)
    if(theatre){
     if(style==='stage')continue
     let ht=+o.t.height||9
     strip(a,b,H-ht/2,1,0,.09*winding,.35,ht,ht>20?0x988e7b:0xc2bdb2)
     strip(a,b,H-1.6,1,0,.29*winding,.22,1.3,0x556064)
     strip(a,b,H-.24,1,0,.33*winding,.42,.48,0xb5b0a7)
     strip(a,b,H-3,1,0,.33*winding,.44,.32,0xd4cbbd)
     if(ht<20){
      strip(a,b,H-ht+2,1,0,.32*winding,.28,4.6,0x35444b)
      strip(a,b,H-ht+2,n,.4,.5*winding,.69,4.6,0xd3cabb)
     }else strip(a,b,H-ht/2,n,.22,.33*winding,.32,ht,0xada593)
    }else{
     strip(a,b,H-6.46,1,0,.19*winding,.39,.17,cream)
     if(style==='brick') n=6
     if(L>8&&a[1]>62&&b[1]>62){
 const ang=Math.atan2(b[1]-a[1],b[0]-a[0])
 for(let row=1;row<=2;row++){
 strip(a,b,H-row*3.22,1,0,.2*winding,.33,.15,cream)
 if(o.a>155&&o.a<177){
 strip(a,b,H-row*3.22+.24,n,1.83,.56*winding,1.1,.17,0x413c38)
 strip(a,b,H-row*3.22+.74,n,1.76,1.01*winding,.1,.79,0x4d4640)
 }}
 if(o.a>=140&&o.a<145){
 for(let f of [.26,.74]){
 let x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
 function front17(along,out,y,w,d,h,c,slope=0){
 box(x+Math.cos(ang)*along-Math.sin(ang)*out*winding,z+Math.sin(ang)*along+Math.cos(ang)*out*winding,H+y,w,d,h,c,ang,slope)
 }
 front17(0,.35,-4.47,5.3,.57,9.96,0xeee1c5)
 for(let row=0;row<3;row++)for(let side of [-1,1])front17(side*1.04,.68,-1.27-row*3.13,1.05,.17,2.38,0x343b3c)
 for(let side of [-1,1])front17(.71*side,.69,.97,.65,.1,.95,0x353c40)
 }
 }
 if(style!=='twins'&&style!=='brick')for(let i=0;i<n;i+=2){
 let u=(i+.52)/n,x=a[0]+u*(b[0]-a[0]),z=a[1]+u*(b[1]-a[1])
 box(x+Math.sin(ang)*2*winding,z-Math.cos(ang)*2*winding,H+1.04,1.28,1.74,1.28,0x9c5450,ang)
 box(x+Math.sin(ang)*1.1*winding,z-Math.cos(ang)*1.1*winding,H+1.02,.86,.12,.87,glass,ang)
 box(x+Math.sin(ang)*2*winding,z-Math.cos(ang)*2*winding,H+1.71,1.51,2,.15,0x81403c,ang)
 }
 }
    }
   }
   if(theatre){
    let x=(o.a+o.d)/2,z=(o.b+o.e)/2
    for(let i=0;i<3;i++)if(detector.isPointInPath(o.path,x-3+i*3,z))box(x-3+i*3,z,H+.57,2,3.6,1.14,0xb1b5b2,.12)
   }
  }
  box(241.5,110,height(242,110)+4.8,5.6,27,.56,0x626664,.126)
  for(let i=0;i<7;i++)box(243-i*.56,110-i*.07,height(241,110)+.87-i*.135,1.2,27,.52,stone,.126)
  for(let i of [-11,-6,6,11])box(240.2-i*.125,110+i,height(241,110)+2.5,.43,.43,4.4,0xa9a89f,.126)
  for(let i=0;i<4;i++)box(242.3,105.5+i*2.7,height(242,110)+2.44,1,2.5,3.8,0x233d47,.126)
  for(let i=0;i<9;i++)box(248.3+i*.22,89.5+i*4.4,height(247,109)+8.8,.87,3.5,.58,0xb8b3a5,.126)
  for(let i=0;i<6;i++)box(236+i*.64,100+i*.15,height(236,100)+.31,.45,.45,.81,steel)
  // Sculpture and public space
  let cx=223,cz=116,h=height(cx,cz)
  pole(cx,cz,h+.14,8,.35,0xada59a);pole(cx,cz,h+.38,6.8,.22,0xc2bbab)
  box(cx,cz,h+.85,1.6,1.4,.74,0x6a6b63)
  add(taper,cx,cz,h+2.35,1.05,1,2.45,0x344338)
  add(round,cx,cz,h+3.81,.69,.66,.85,0x3e4a3e)
  box(cx-.68,cz,h+2.73,1.24,.32,.32,0x40473c,.26,.42)
  for(let [x,z,r] of [[158,186,7.7],[149,260,11.4]]){
   let y=height(x,z);pole(x,z,y+.07,r*2,.32,stone);pole(x,z,y+.25,2*r-.85,.14,0x728f94)
   pole(x,z,y+.36,r*.47,.55,0xa8a698)
   for(let i=0;i<32;i++){
    let angle=i*Math.PI/16,u=x+Math.sin(angle)*r,v=z+Math.cos(angle)*r
    if(r>10){
 if(i%16<11)box(u,v,y+.41,r*.197,1.5,.51,wood,-angle)
 }else{if(i%4===0)pole(u,v,y+1.77,.13,3.55,steel);box(u,v,y+3.55,r*.20,.33,.32,steel,-angle)}
   }
  }
  for(let i=0;i<12;i++){
   let z=90+i*11,x=i%2?189-(z-90)*.18:121+(z-90)*.05
   let y=height(x,z);pole(x,z,y+2.95,.16,6.1,steel);pole(x,z,y+.44,.32,.89,steel)
   pole(x,z,y+5.88,.8,.25,cream);pole(x,z,y+6.08,1.03,.12,steel)
  }
  function bench(x,z,a){
   let y=height(x,z)
   box(x,z,y+.54,3.4,.78,.2,wood,a)
   for(let i of [-1,1])box(x+i*1.22*Math.cos(a),z+i*1.22*Math.sin(a),y+.24,.22,.82,.59,steel,a)
   box(x-.37*Math.sin(a),z+.37*Math.cos(a),y+.92,3.4,.13,.61,wood,a)
  }
  for(let i=0;i<5;i++){bench(119+i*.31,93+i*6,1.53);bench(190-i*1.15,97+i*6,1.76)}
  for(let i=0;i<4;i++){bench(139+i*8,128,.04);bench(180-i*2.35,152+i*13,1.74)}
  for(let i=0;i<22;i++){
   let x=121+2.94*i,z=84.6+Math.min(i,14)*.26
   pole(x,z,height(x,z)+.39,.16,.84,steel)
  }
  let colors=[0xf1eddd,0x364554,0x7d8587,0x373a38,0x47667c,0xa34438]
  for(let i=0;i<26;i++){
   if([4,12,16,22].includes(i))continue
   let x=120.15+i*2.95
   const z=(x<133.5?75.8+(x-117.2)*3.4/16.3:x<147?79.2+(x-133.5)*2/13.5:x<164.4?81.2+(x-147)*1.8/17.4:x<189.4?83+(x-164.4)*1.2/25:84.2-(x-189.4)*.144)-4.48
   const y=height(x,z),col=colors[i%6]
   let a=.88,ca=Math.cos(a),sa=Math.sin(a)
   const part=(u,v,h,w,d,r,co,rz=0)=>box(x+ca*u-sa*v,z+sa*u+ca*v,y+h,w,d,r,co,a,rz)
   part(0,0,.4,4.18,1.76,.39,0x292d32)
   part(0,0,.73,4.31,1.82,.57,col)
   part(-.13,0,1.15,2.1,1.68,.46,glass)
   part(1.05,0,1.16,.85,1.65,.14,0x40515d,-.58)
   part(-1.26,0,1.17,.73,1.64,.15,0x2d3b46,.65)
   part(-.13,0,1.4,1.86,1.68,.12,col)
   for(let v of [-1,1]){
    part(-.04,v*.848,1.18,.095,.056,.45,0x242931)
    part(2.16,v*.615,.79,.05,.46,.17,0xf5ebcf)
    part(-2.16,v*.61,.75,.05,.52,.21,0xad2e21)
    for(let u of [-1.34,1.34])add(round,x+ca*u-sa*v*.835,z+sa*u+ca*v*.835,y+.33,.7,.27,.68,0x222326,a)
   }
  }
  // Rooftop plant, mall's low connecting gallery and rounded curtain wall.
  for(let i=0;i<5;i++){
   let x=114.4+i*.89,z=149+i*11
   for(let j=0;j<3;j++){
    box(x+1.55,z+2*j,height(x,z)+12.39,.95,1.3,.28,0x535461,1.49,-.06)
   }
  }
  const bh=height(432,234)+15.8,mh=height(378,247)+15.5
  box(427,237,bh+1.8,9.3,30,3.55,0xe1dfd7)
  box(427,237,bh+3.68,9.8,30.5,.28,0xf5f2e9)
  for(let i=0;i<4;i++){box(433.2,228+i*3.4,bh+.8,2,2.7,1.55,0xbfbcb2);pole(433.2,228+i*3.4,bh+1.65,1.24,.15,0x494849)}
  box(428.25,253.55,bh-7.5,12.6,.68,15.2,0xe8dfce)
  box(429.2,254.56,bh-11.4,9,3.1,.29,0xd1c9b9)
  box(428.6,253.94,bh-13.29,6,.22,4.27,0x303d43)
  pole(439,233,bh+.41,5,.95,0xc0c6c6)
  add(taper,439,233,bh+1.35,4.8,4.8,1.1,glass)
  for(let [x,z] of [[374,235],[391,255],[368,253],[389,234]]){
   box(x,z,mh+.95,6.8,3.1,1.92,0xb7bbb9)
   for(let j=-1;j<2;j++)pole(x+j*2,z,mh+1.98,1.6,.2,0x4c5151)
  }
  box(415.1,237,height(415,237)+3.62,15,28,7.25,0x806152)
  box(415.1,237,height(415,237)+7.37,15.3,28.4,.33,0x696b6b)
  for(let i=0;i<4;i++)pole(410,227+i*3.84,height(415,237)+7.67,1.8,.42,0xd4e1dc)
  for(let i=0;i<12;i++){
   let x=461.8+8.8*i,z=492.1-i*2.65
   for(let j=0;j<5;j++){
    box(x,z-1.08,height(x,z)+1+j*3,3.55,1.26,.98,0xb25850,-.291)
    box(x,z-1.08,height(x,z)+1.55+j*3,3.65,1.3,.12,cream,-.291)
   }
  }
  for(let i=0;i<11;i++){
   let x=364+i*4.45,z=288.6,y=height(x,z)
   if(i%4===0)continue
   const c=[0xbab9b2,0xf0f0ea,0x636973,0x2d3f4b,0x9b443c][i%5]
   box(x,z,y+.52,1.79,4.27,.79,c);box(x,z,y+1.09,1.64,2.75,.65,glass);box(x,z,y+1.48,1.58,2.06,.14,c)
  }
  for(let [shape,items] of batch){
    const inst=new T.InstancedMesh(shape,new T.MeshStandardMaterial({roughness:.85}),items.length)
    items.forEach(([m,color],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,color)})
    inst.castShadow=inst.receiveShadow=true;root.add(inst)
  }
 }
 return (mult,dist,b)=>{
  root.visible=buildingsOn===1&&dist<260&&(tour||Math.hypot(b.x-170,b.y-115)<210||Math.hypot(b.x-435,b.y-309)<265)
  label.visible=root.visible;if(root.visible&&current!==mult)build(mult)
 }
}
