// Klaipėdos g. 92, Panevėžys. Metres from the Maxima corner at Nemuno g.
// Local +x follows the front towards Nemuno, +z points towards Klaipėdos.
const klaipedos92=(()=>{
 const angle=.139,c=Math.cos(angle),s=Math.sin(angle)
 const world=(x,z)=>[-1214.3+c*x-s*z,133.7+s*x+c*z]
 const local=([x,z])=>[(x+1214.3)*c+(z-133.7)*s,(z-133.7)*c-(x+1214.3)*s]
 const bounds={a:-1350,b:39,d:-1180,e:192}
 const buildings=new Map([
  ['-1308.8,60.5','maxima'],['-1321.2,157.2','canopy'],['-1315.7,125','wash'],
  ['-1280.6,158.2','kiosk']
 ])
 function identify(o){
  // The station shop and the canopy share their first node.
  const key=o.p[0].join()
  return key==='-1321.2,157.2'&&o.t.building!=='roof'?'shop':buildings.get(key)
 }
 const isLot=o=>o.p[0][0]===-1283.9&&o.p[0][1]===172.9
 const forecourt=[
  [[-122,-11.8],[-55,-11.8],[-55,11],[-63,11],[-63,34],[-65,42],[-83,42],[-85,46],[-115,38],[-122,30]],
  [[-75,38],[-64,38],[-63,48],[-55,56.7],[-71,56.7],[-75,49]],
  [[-104,-59.4],[15,-59.4],[16,-67],[-103,-67]],
  [[-104,-42],[-121,-42],[-121,-64],[-104,-64]]
 ]
 const pumps=[6.5,19.7].map(v=>[-89.8+5*Math.cos(.26)-v*Math.sin(.26),17.4+5*Math.sin(.26)+v*Math.cos(.26)])
 const shelters=[[-43.35,14.45],[-4.3,14.45]]
 const gates=[[21.3,4.55,0],[10,-56.8,-Math.PI/2]]
 const lamps=[[-46,27.7],[-29.5,22.4],[-7.45,27],[8,17.1],[20.7,-25],[-60,14]]
 const turn=Math.PI/2
 // The survey gives aisle centrelines. Paint, parked vehicles and reserved
 // spaces all use the same row definitions, including the angled east edge.
 const rows=[],bays=[]
 function row(x,z,n,a,occupied,step=2.65,reserved=[]){
  const cos=Math.cos(a),sin=Math.sin(a)
  rows.push({x,z,n,a,step,reserved})
  for(let i=0;i<n;i++){
   const d=(i+.5)*step,[u,v]=world(x+d*cos,z+d*sin)
   const id=bays.length
   bays.push({x:u,z:v,angle:-(a+angle)+(id%3?0:Math.PI),i:[0,1,0,2,1,3,0][id%7],v:0,
    paint:[0xc3c7c9,0x354351,0x75463d,0x89969f,0xe2e1da,0x5e6671,0x3e5366,0xb0a99d][id%8],
    empty:!occupied.includes(i)||reserved.includes(i)})
  }
 }
 row(-48.65,11.8,8,turn,[2,3,6])
 row(-43.35,17.1,6,turn,[1,2,5])
 row(-32.15,11.8,8,turn,[0,1,5])
 row(-26.85,11.8,8,turn,[1,5,6])
 row(-14.35,11.8,8,turn,[1,3,7])
 row(-4.3,17.1,6,turn,[1,4])
 row(5.35,11.8,8,turn,[1,4,5])
 row(10.65,11.8,8,turn,[0,3,7])
 row(-61.8,44.7,19,0,[3,7,14])
 row(-7,44.7,10,0,[1,6])
 row(4.85,-52,13,turn,[1,4,6,9,11])
 row(5.15,-16.6,4,turn,[0],3.4,[1,2])
 row(15.7,-51,18,turn-.077,[1,3,6,10,12,16])
 row(-119,1,10,0,[2,3,7])
 row(-86,1,7,0,[0,3])

 function install(){
  for(const o of types.h){
   if(o.a<bounds.a||o.d>bounds.d||o.b<bounds.b||o.e>bounds.e)continue
   o.site92=identify(o)
   if(o.site92==='canopy')o.collisionPath=new Path2D()
  }
  // Index additional asphalt and solid islands in the game's normal surface grid.
  function add(k,points){
   const path=new Path2D(),p=points.map(pt=>world(...pt))
   for(const pt of p)path.lineTo(...pt)
   path.closePath()
   const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
   const o={path,k,a:Math.min(...xs),b:Math.min(...zs),d:Math.max(...xs),e:Math.max(...zs)}
   for(let i=Math.floor(o.a/50);i<=o.d/50;i++)for(let j=Math.floor(o.b/50);j<=o.e/50;j++){
    const id=i*10000+j
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push(o)
   }
  }
  function solid(x,z,w,d,a=0){
   const cos=Math.cos(a),sin=Math.sin(a)
   add('h',[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+(u*cos-v*sin)/2,z+(v*cos+u*sin)/2]))
  }
  for(const poly of forecourt)add('parking',poly)
  for(const [x,z] of pumps)solid(x,z,3.8,1.35,.26)
  for(const [x,z] of shelters)solid(x,z,2.4,5.25)
  for(const [x,z,a] of gates)for(const side of [-1,1])solid(x-3.5*side*Math.sin(a),z+3.5*side*Math.cos(a),1.5,.75,a)
  for(const [x,z] of lamps)solid(x,z,.65,.65)
  for(const [x,z] of [[-102,45],[-114,42],[23,-36],[24.4,-17],[26,17],[27.2,34]]){
   grove.push([...world(x,z),2.65])
  }
 }
 function paint(g,patterns){
  const [grass,asphalt,,slab]=patterns,white='#faf5e5e0'
  g.save();g.translate(...world(0,0));g.rotate(angle);g.setLineDash([]);g.lineCap='butt'
  function rect(color,...r){g.fillStyle=color;g.fillRect(...r)}
  function polygon(color,points){
   g.beginPath();for(const pt of points)g.lineTo(...pt)
   g.closePath();g.fillStyle=color;g.fill()
  }
  for(const p of forecourt)polygon(asphalt,p)
  rect(slab,-121.7,-11.9,66.6,2.6)
  rect(slab,-55.2,-.25,57.5,3.65)
  rect(slab,0,-59.4,2.15,60)
  rect(slab,-10.65,10.7,2.95,23.9)
  rect(slab,-64,48.5,85,4.7)
  rect(grass,-69,23,11,2.3)
  rect(grass,-68,34.4,10.4,1.7)
  rect(grass,-66,47.5,8,4.2)
  polygon(grass,[[-119,37],[-113,36],[-85,46],[-82,49],[-119,48]])
  polygon(grass,[[17.8,-58],[20.7,-58],[25.3,.3],[22.3,.3]])
  polygon(grass,[[22.9,9],[26,9],[28.7,44],[25.5,44]])
  rect(asphalt,18,.91,12,7.15)
  rect(asphalt,6.45,-62.2,7.1,10.1)
  rect('#c2b9a9',-55,3.32,57,.16)
  rect('#c2b9a9',2.08,-59,.16,61.9)
  for(const {x,z,n,a,step,reserved} of rows){
   g.save();g.translate(x,z);g.rotate(a)
   for(let i=0;i<=n;i++){
    rect(white,i*step-.07,-2.53,.14,5.06)
    for(const side of [-1,1])rect(white,i*step-.24,side*2.52-.07,.48,.14)
   }
   for(const i of reserved){
    rect('#406697',i*step+.19,-2.45,step-.38,4.9)
    g.save();g.translate(step*(i+.5),0)
    g.strokeStyle='white';g.lineWidth=.16;g.beginPath();g.arc(-.28,.36,.66,-.3,4.3);g.stroke()
    g.beginPath();g.arc(-.3,-.89,.2,0,7);g.fillStyle='white';g.fill()
    g.beginPath();g.moveTo(-.3,-.66);g.lineTo(-.2,.1);g.lineTo(.49,.1);g.lineTo(.81,.8);g.stroke()
    g.restore()
   }
   g.restore()
  }
  for(const [x,z] of shelters)rect(slab,x-1.25,z-2.7,2.5,5.4)
  for(const [x,z] of [[-9.15,3.5],[-9.15,34.5],[-46,3.5]]){
   for(let i=0;i<8;i++)rect(white,x-1.48,z+i*.93,2.96,.46)
  }
  function arrow(x,z,a){
   g.save();g.translate(x,z);g.rotate(a)
   polygon(white,[[-2,-.15],[.4,-.15],[.4,-.64],[2,0],[.4,.64],[.4,.15],[-2,.15]])
   g.restore()
  }
  for(const [x,z,a] of gates){
   g.save();g.translate(x,z);g.rotate(a)
   rect(white,-2,-.075,7,.15);rect(white,-1.7,.3,.3,2.9)
   arrow(3,-1.7,Math.PI);arrow(-4,1.7,0)
   g.restore()
  }
  arrow(-19,5.65,0);arrow(-18,9.12,Math.PI)
  arrow(-53,20,-turn);arrow(-55.55,26,turn)
  arrow(-70.8,48,-turn);arrow(13,-19,turn);arrow(9.4,-22,-turn)
  g.restore()
 }
 return {angle,world,local,bounds,identify,isLot,install,paint,bays,rows,pumps,lamps,gates,shelters}
})()
klaipedos92.install()
