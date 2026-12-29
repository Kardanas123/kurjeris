const TerrainBuilder=(()=>{
 const rad=Math.PI/180,lat0=55.73,scale=6378137*Math.cos(lat0*rad)
 const merc=lat=>Math.asinh(Math.tan(lat*rad))
 function project(lon,lat){return [(lon-24.36)*rad*scale,(merc(lat0)-merc(lat))*scale]}
 // Existing traffic, physics and saved positions use the legacy local survey grid.
 function register([x,z]){
  const lat=Math.atan(Math.sinh(merc(lat0)-z/scale))/rad
  return [x/scale/rad*111570*Math.cos(lat*rad),(lat0-lat)*111336]
 }
 function shape(T,p,holes=[]){
  const vectors=ring=>ring.map(([x,z])=>new T.Vector2(x,-z))
  const s=new T.Shape(vectors(p))
  for(const ring of holes)if(ring.length>=3)s.holes.push(new T.Path(vectors(ring)))
  return s
 }
 const layers={grass:0,residential:.01,dirt:.02,walk:.03,parking:.04,service:.05,street:.06}
 function paths(g,list,visible,slab){
  g.save();g.lineCap=g.lineJoin='round'
  for(const dirt of [true,false])for(const o of list){
   if(!visible(o))continue
   const t=o.t||{}
   if(t.footway==='crossing'||t.cycleway==='crossing')continue
   if((['path','track'].includes(t.highway)||/^(ground|dirt|unpaved|earth)$/.test(t.surface))!==dirt)continue
   g.strokeStyle=dirt?'#ac8966':slab
   g.lineWidth=dirt?1.35:Math.min(2.5,Math.max(1.5,parseFloat(t.width)||(t.highway==='footway'?1.65:2.4)))
   g.stroke(o.path)
  }
  g.restore()
 }
 return {project,register,shape,layers,paths}
})()
