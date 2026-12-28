const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const read=name=>fs.readFileSync(require.resolve('../public/game/'+name+'.js'),'utf8')

// Exercise the actual city footprints and collision grid without requiring WebGL.
class Polygon {
 points=[]
 lineTo(x,z){this.points.push([x,z])}
 closePath(){}
}
const detector={
 isPointInPath({points},x,z){
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const [u,v]=points[i],[a,b]=points[j]
   if((v>z)!==(b>z)&&x<u+(a-u)*(z-v)/(b-v))inside=!inside
  }
  return inside
 }
}
const cells=new Map(),cell=(x,z)=>Math.floor(x/50)*10000+Math.floor(z/50)
const data=new Function(read('city')+';return data')()
const extras=new Function(read('roads')+';return extras')()
const types={h:[]}
for(const [k,,p] of data){
 if(k!=='h'||p[0][0]<-1350||p[0][0]>-1180||p[0][1]<39||p[0][1]>192)continue
 const t=extras.find(([kind,q])=>kind==='building'&&q.length===p.length&&String(q[0])===String(p[0]))[2]
 const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
 const o={k,p,t,a:Math.min(...xs),b:Math.min(...zs),d:Math.max(...xs),e:Math.max(...zs),path:{points:p}}
 types.h.push(o)
 for(let i=Math.floor(o.a/50);i<=o.d/50;i++)for(let j=Math.floor(o.b/50);j<=o.e/50;j++){
  const key=i*10000+j
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(o)
 }
}
const site=new Function('types','cells','Path2D','grove',read('klaipedos92')+';return klaipedos92')(types,cells,Polygon,[])
const streets=read('streets')
const surface=new Function('cells','cell','detector','mainRoad18',streets.slice(streets.indexOf('function surface('),streets.indexOf('let driving='))+';return surface')(cells,cell,detector,()=>false)
const clear=(x,z)=>surface(...site.world(x,z),true)>0

test('Klaipėdos g. 92 maps the shopping centre, station, wash and kiosk once each',()=>{
 assert.deepEqual(types.h.map(o=>o.site92).filter(Boolean).sort(),['canopy','kiosk','maxima','shop','wash'])
 assert.equal(extras.filter(([k,p])=>k==='parking'&&site.isLot({p})).length,1)
 assert.equal(clear(-40,-20),false)
 assert.equal(clear(-105,27),false)
 assert.equal(clear(-88,31),true)
 for(const point of [...site.pumps,...site.shelters])assert.equal(clear(...point),false)
})

test('parking spaces fit cars and leave room for traffic through both gates',()=>{
 let offset=0
 for(const {n,reserved} of site.rows){
  for(const i of reserved)assert.ok(site.bays[offset+i].empty)
  offset+=n
 }
 assert.equal(offset,site.bays.length)
 for(const {x,z,angle} of site.bays){
  const u=Math.sin(angle),v=Math.cos(angle)
  for(const a of [-2.2,0,2.2])for(const b of [-.9,.9]){
   assert.ok(surface(x+a*u-b*v,z+a*v+b*u,true)>0,'blocked bay '+site.local([x,z]))
  }
 }
 for(const [x,z,a] of site.gates){
  for(let u=-3;u<=3;u+=.5)for(const d of [-2.6,-.8,.8,2.6]){
   assert.ok(clear(x+u*Math.cos(a)-d*Math.sin(a),z+u*Math.sin(a)+d*Math.cos(a)))
  }
 }
})
