// OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright
const fs=require('node:fs'),path=require('node:path')
const bbox=[55.724,24.335,55.738,24.375],center=[55.731,24.355]
const fields='building building:levels height building:colour building:material roof:shape shop amenity name brand highway natural landuse leisure waterway area addr:street'.split(' ')
const query=`[out:json][timeout:120][bbox:${bbox}];(
 way[building];rel[building];nw[amenity=parcel_locker];nw[highway~"^(bus_stop|traffic_signals|street_lamp)$"];
 nw[natural=tree];wr[landuse=forest];wr[leisure=park];wr[amenity=parking];
 way[highway~"^(footway|pedestrian|residential|primary|secondary|tertiary|service|unclassified|living_street)$"];
 wr[waterway];wr[natural=water];node[shop];);out geom qt;`
const round=x=>Math.round(x*100)/100
const point=({lat,lon})=>[round((lon-center[1])*111570*Math.cos(center[0]*Math.PI/180)),round((center[0]-lat)*111336)]
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1]
function rings(parts){
 const result=[]
 while(parts.length){
  const chain=parts.pop().slice()
  while(!eq(chain[0],chain.at(-1))){
   const i=parts.findIndex(p=>eq(chain.at(-1),p[0])||eq(chain.at(-1),p.at(-1)))
   if(i<0)break
   const next=parts.splice(i,1)[0].slice()
   if(!eq(chain.at(-1),next[0]))next.reverse()
   chain.push(...next.slice(1))
  }
  if(chain.length>=4&&eq(chain[0],chain.at(-1)))result.push(chain.slice(0,-1))
 }
 return result
}
function inside([x,z],p){
 let yes=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j]
  if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes
 }
 return yes
}
function parse(elements){
 const data={center,bbox,attribution:'© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright',buildings:[],props:[],surfaces:[],roads:[]}
 const used=new Set(),shops=[]
 for(const e of elements.sort((a,b)=>Number(!!b.members)-Number(!!a.members))){
  const t=Object.fromEntries(fields.filter(k=>e.tags?.[k]).map(k=>[k,e.tags[k]]))
  if(e.type==='way'&&used.has(e.id))continue
  const p=e.geometry?.map(point)||[point(e)]
  const id=e.type[0]+e.id
  if(e.type==='node'&&t.shop)shops.push([p[0],t])
  if(t.amenity==='parcel_locker'||['bus_stop','traffic_signals','street_lamp'].includes(t.highway)||t.natural==='tree'){
   const pts=p.length>1&&eq(p[0],p.at(-1))?p.slice(0,-1):p
   data.props.push({id,t,p:[0,1].map(i=>round(pts.reduce((a,b)=>a+b[i],0)/pts.length))})
  }
  if(e.type==='node')continue
  if(t.highway&&!['footway','pedestrian','bus_stop','street_lamp','traffic_signals'].includes(t.highway))data.roads.push({id,p})
  const dest=t.building&&t.building!=='no'?data.buildings:t.natural==='water'||t.waterway||t.landuse==='forest'||t.leisure==='park'||t.amenity==='parking'||['footway','pedestrian'].includes(t.highway)?data.surfaces:null
  if(!dest)continue
  if(e.members){
   const parts=e.members.filter(m=>m.geometry?.length>1)
   const join=inner=>rings(parts.filter(m=>(m.role==='inner')===inner).map(m=>m.geometry.map(point)))
   const holes=join(true),outer=join(false)
   for(const poly of outer)dest.push({id,p:poly,t,closed:true,holes:holes.filter(h=>inside(h[0],poly))})
   if(outer.length)for(const m of parts)used.add(m.ref)
  }else if(p.length>1){
   const closed=eq(p[0],p.at(-1))
   if(closed||dest!==data.buildings)dest.push({id,t,p:closed?p.slice(0,-1):p,closed})
  }
 }
 for(const [pt,t] of shops){
  const b=data.buildings.find(o=>inside(pt,o.p)&&!o.holes?.some(h=>inside(pt,h)))
  if(b&&(!b.t.shop||t.shop==='supermarket'))Object.assign(b.t,t)
 }
 return data
}
async function main(){
 const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'User-Agent':'PanevezysCity/1.0','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(145000)})
 if(!r.ok)throw Error(r.status+' '+(await r.text()).slice(0,200))
 const raw=await r.json()
 if(raw.remark||!raw.elements.length)throw Error(raw.remark||'Empty result')
 const data=parse(raw.elements),file=path.resolve(__dirname,'../public/data/panevezys_city.json')
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file+'.tmp',JSON.stringify(data));fs.renameSync(file+'.tmp',file)
 console.log(Object.entries(data).map(([k,v])=>[k,v.length]),fs.statSync(file).size)
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={parse,query}
