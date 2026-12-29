// Three.js r160 examples/jsm/utils/BufferGeometryUtils.js, scoped for the classic build.
/*
The MIT License

Copyright © 2010-2023 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
const BufferGeometryUtils=(()=>{
const {BufferGeometry,BufferAttribute}=THREE
function mergeGeometries( geometries, useGroups = false ) {

	const isIndexed = geometries[ 0 ].index !== null;

	const attributesUsed = new Set( Object.keys( geometries[ 0 ].attributes ) );
	const morphAttributesUsed = new Set( Object.keys( geometries[ 0 ].morphAttributes ) );

	const attributes = {};
	const morphAttributes = {};

	const morphTargetsRelative = geometries[ 0 ].morphTargetsRelative;

	const mergedGeometry = new BufferGeometry();

	let offset = 0;

	for ( let i = 0; i < geometries.length; ++ i ) {

		const geometry = geometries[ i ];
		let attributesCount = 0;

		// ensure that all geometries are indexed, or none

		if ( isIndexed !== ( geometry.index !== null ) ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.' );
			return null;

		}

		// gather attributes, exit early if they're different

		for ( const name in geometry.attributes ) {

			if ( ! attributesUsed.has( name ) ) {

				console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. All geometries must have compatible attributes; make sure "' + name + '" attribute exists among all geometries, or in none of them.' );
				return null;

			}

			if ( attributes[ name ] === undefined ) attributes[ name ] = [];

			attributes[ name ].push( geometry.attributes[ name ] );

			attributesCount ++;

		}

		// ensure geometries have the same number of attributes

		if ( attributesCount !== attributesUsed.size ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. Make sure all geometries have the same number of attributes.' );
			return null;

		}

		// gather morph attributes, exit early if they're different

		if ( morphTargetsRelative !== geometry.morphTargetsRelative ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. .morphTargetsRelative must be consistent throughout all geometries.' );
			return null;

		}

		for ( const name in geometry.morphAttributes ) {

			if ( ! morphAttributesUsed.has( name ) ) {

				console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '.  .morphAttributes must be consistent throughout all geometries.' );
				return null;

			}

			if ( morphAttributes[ name ] === undefined ) morphAttributes[ name ] = [];

			morphAttributes[ name ].push( geometry.morphAttributes[ name ] );

		}

		if ( useGroups ) {

			let count;

			if ( isIndexed ) {

				count = geometry.index.count;

			} else if ( geometry.attributes.position !== undefined ) {

				count = geometry.attributes.position.count;

			} else {

				console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index ' + i + '. The geometry must have either an index or a position attribute' );
				return null;

			}

			mergedGeometry.addGroup( offset, count, i );

			offset += count;

		}

	}

	// merge indices

	if ( isIndexed ) {

		let indexOffset = 0;
		const mergedIndex = [];

		for ( let i = 0; i < geometries.length; ++ i ) {

			const index = geometries[ i ].index;

			for ( let j = 0; j < index.count; ++ j ) {

				mergedIndex.push( index.getX( j ) + indexOffset );

			}

			indexOffset += geometries[ i ].attributes.position.count;

		}

		mergedGeometry.setIndex( mergedIndex );

	}

	// merge attributes

	for ( const name in attributes ) {

		const mergedAttribute = mergeAttributes( attributes[ name ] );

		if ( ! mergedAttribute ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the ' + name + ' attribute.' );
			return null;

		}

		mergedGeometry.setAttribute( name, mergedAttribute );

	}

	// merge morph attributes

	for ( const name in morphAttributes ) {

		const numMorphTargets = morphAttributes[ name ][ 0 ].length;

		if ( numMorphTargets === 0 ) break;

		mergedGeometry.morphAttributes = mergedGeometry.morphAttributes || {};
		mergedGeometry.morphAttributes[ name ] = [];

		for ( let i = 0; i < numMorphTargets; ++ i ) {

			const morphAttributesToMerge = [];

			for ( let j = 0; j < morphAttributes[ name ].length; ++ j ) {

				morphAttributesToMerge.push( morphAttributes[ name ][ j ][ i ] );

			}

			const mergedMorphAttribute = mergeAttributes( morphAttributesToMerge );

			if ( ! mergedMorphAttribute ) {

				console.error( 'THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the ' + name + ' morphAttribute.' );
				return null;

			}

			mergedGeometry.morphAttributes[ name ].push( mergedMorphAttribute );

		}

	}

	return mergedGeometry;

}
function mergeAttributes( attributes ) {

	let TypedArray;
	let itemSize;
	let normalized;
	let gpuType = - 1;
	let arrayLength = 0;

	for ( let i = 0; i < attributes.length; ++ i ) {

		const attribute = attributes[ i ];

		if ( attribute.isInterleavedBufferAttribute ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. InterleavedBufferAttributes are not supported.' );
			return null;

		}

		if ( TypedArray === undefined ) TypedArray = attribute.array.constructor;
		if ( TypedArray !== attribute.array.constructor ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.' );
			return null;

		}

		if ( itemSize === undefined ) itemSize = attribute.itemSize;
		if ( itemSize !== attribute.itemSize ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.' );
			return null;

		}

		if ( normalized === undefined ) normalized = attribute.normalized;
		if ( normalized !== attribute.normalized ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.' );
			return null;

		}

		if ( gpuType === - 1 ) gpuType = attribute.gpuType;
		if ( gpuType !== attribute.gpuType ) {

			console.error( 'THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.' );
			return null;

		}

		arrayLength += attribute.array.length;

	}

	const array = new TypedArray( arrayLength );
	let offset = 0;

	for ( let i = 0; i < attributes.length; ++ i ) {

		array.set( attributes[ i ].array, offset );

		offset += attributes[ i ].array.length;

	}

	const result = new BufferAttribute( array, itemSize, normalized );
	if ( gpuType !== undefined ) {

		result.gpuType = gpuType;

	}

	return result;

}
return {mergeGeometries}
})()
function cityWall(p,lines){
 let best=Infinity,wall
 for(const [a,b] of lines){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
  if(!l)continue
  const u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(l*l)))
  const x=a[0]+u*dx,z=a[1]+u*dz,d=Math.hypot(p[0]-x,p[1]-z)
  if(d<best){best=d;wall={a,b,x,z,d,l,angle:-Math.atan2(dz,dx)}}
 }
 return wall
}
function cityEdges(p,closed=true){
 return p.slice(closed?0:1).map((b,i)=>[p[(i+p.length-(closed?1:0))%p.length],b])
}
function cityType(t,x,z){
 const industrial=/industrial|warehouse|garage|hangar|manufacture/.test(t.building)
 const retail=t.shop==='supermarket'||/retail|supermarket|kiosk/.test(t.building)
 const block=/apartments|dormitory/.test(t.building)||+t['building:levels']>=5
 const old=/Laisvės|Respublikos/.test(t['addr:street'])||Math.abs(x-120)<202&&z>42&&z<515
 const levels=parseFloat(t['building:levels'])||(industrial||retail?1:block?5:2)
 const h=parseFloat(t.height)||levels*3.2
 const roof=t['roof:shape']||(!industrial&&!retail&&!block&&(old||/house|detached|residential/.test(t.building))?'gabled':'flat')
 return {industrial,retail,block,old,h,roof}
}
function cityBuilding(T,o,height,atlas,roads,signs,boxes){
 const {p,t,c:[x,z],edges}=o,{industrial,retail,block,old,h,roof}=cityType(t,x,z)
 const base=height(x,z),peak=/gabled|hipped/.test(roof),rise=peak?Math.min(h*.32,3.3):0,top=base+h-rise
 const seed=Math.abs(Math.floor(x*19+z*11))
 const tint=t['building:colour'],brick=t['building:material']==='brick'
 const color=new T.Color(tint&&(/^#([a-f0-9]{3}|[a-f0-9]{6})$/i.test(tint)||T.Color.NAMES[tint])?tint:
  block?[0xe5e4dc,0xf5dfaa,0xffefcd,0xdfa78b,0xd4d7d7][seed%5]:0xffffff)
 const white=new T.Color(0xffffff)
 let pos=[],uv=[],rgb=[],regions=[]
 function vertex(a,y,u,v,key,col=white){
  pos.push(a[0],y,a[1]);uv.push(u,v);rgb.push(col.r,col.g,col.b);regions.push(...atlas.regions[key])
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3],['region',regions,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.computeVertexNormals();pos=[];uv=[];rgb=[];regions=[]
  return g
 }
 const clockwise=T.ShapeUtils.isClockWise(p.map(q=>new T.Vector2(...q)))
 const long=edges.reduce((a,b)=>length(a)>length(b)?a:b)
 function length([a,b]){return Math.hypot(a[0]-b[0],a[1]-b[1])}
 const angle=Math.atan2(long[1][1]-long[0][1],long[1][0]-long[0][0]),cs=Math.cos(angle),sn=Math.sin(angle)
 const U=a=>(a[0]-x)*cs+(a[1]-z)*sn,V=a=>(a[1]-z)*cs-(a[0]-x)*sn
 const us=p.map(U),vs=p.map(V),lo=Math.min(...vs),hi=Math.max(...vs),left=Math.min(...us),right=Math.max(...us)
 const half=Math.max(.1,(hi-lo)/2),mid=(hi+lo)/2
 const slopes=[a=>(V(a)-lo)/half,a=>(hi-V(a))/half]
 if(roof==='hipped')slopes.push(a=>(U(a)-left)/half,a=>(right-U(a))/half)
 const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
 let front,score=Infinity
 for(const [a,b] of [...edges,...(o.holes||[]).flatMap(ring=>cityEdges(ring))]){
  const L=length([a,b]);if(L<.01)continue
  if((retail||t.shop)&&L>2){
   const m=lerp(a,b,.5),near=cityWall(m,roads),cost=(near?.d||100)+12/L
   if(cost<score){front={m,L,angle:-Math.atan2(b[1]-a[1],b[0]-a[0]),near};score=cost}
  }
  const count=block?Math.ceil(L/4):1
  for(let i=0;i<count;i++){
   const l=lerp(a,b,i/count),r=lerp(a,b,(i+1)/count)
   function strip(y0,y1,key,col){
    const w=L/count/4,v=(y1-y0)/3.2
    for(const j of [0,1,2,2,1,3])vertex(j%2?r:l,j<2?y0:y1,j%2?w:0,j<2?0:v,key,col)
   }
   const key=industrial?'atlas_industrial':retail?'atlas_retail':block?i%6===2?'stairs':i%3===0?'balcony':'atlas_apartments':brick||old&&seed%2?'atlas_oldtown':old?'stucco':'house'
   const bottom=base-.12
   if((old||t.shop)&&!retail&&!industrial){
    strip(bottom,Math.min(top,base+3.2),old?'cafe':'atlas_retail',white)
    if(top>base+3.2)strip(base+3.2,top,key,color)
   }else strip(bottom,top,key,color)
  }
  if(!peak){
   const off=[(b[1]-a[1])*.25/L,(a[0]-b[0])*.25/L]
   const sign=clockwise?-1:1
   const out=q=>[q[0]+sign*off[0],q[1]+sign*off[1]]
   for(const j of [0,1,2,2,1,3]){
    const q=j%2?b:a
    vertex(out(q),top+(j<2?-.16:.08),j%2?L/4:0,.4,'pavers')
   }
   for(const q of [a,b,out(a),out(a),b,out(b)])vertex(q,top+.08,q[0]/4,q[1]/4,'pavers')
  }
 }
 if(front)signs.push({...front,y:Math.min(top-.38,base+2.84),brand:cityBrand(t)})
 if(!peak&&(retail||industrial||block)){
  const step=retail?12:18
  for(let u=left+5;u<right-2;u+=step){
   const a=x+cs*u-sn*mid,b=z+sn*u+cs*mid
   if(o.path&&!o.pathCtx.isPointInPath(o.path,a,b,'evenodd'))continue
   const w=retail?2.45:1.28
   boxes.push([a,top+.37,b,w,.74,1.36,0x92989c,-angle],
    [a,top+.77,b,w+.12,.09,1.48,0xbec5c8,-angle],
    [a,top+.82,b,w*.67,.025,.92,0x41494b,-angle])
  }
 }
 const walls=finish()
 const rings=[p,...o.holes||[]].map(r=>r.map(q=>new T.Vector2(...q)))
 const points=[p,...o.holes||[]].flat()
 for(const tri of T.ShapeUtils.triangulateShape(rings[0],rings.slice(1))){
  const face=tri.map(i=>points[i])
  // Partition footprint triangles by the ridge and hip planes.
  for(const plane of peak?slopes:[()=>0]){
   let poly=face
   if(peak)for(const other of slopes){
    if(plane===other)continue
    const next=[]
    for(const [a,b] of cityEdges(poly)){
     const u=plane(a)-other(a),v=plane(b)-other(b)
     if(u<=0)next.push(a)
     if((u<0&&v>0)||(u>0&&v<0))next.push(lerp(a,b,u/(u-v)))
    }
    poly=next
   }
   for(let j=2;j<poly.length;j++)for(const a of [poly[0],poly[j-1],poly[j]]){
    const y=top+rise*plane(a)
    vertex(a,y,U(a)/4,V(a)/4,peak?(seed%3?'tiles':'seam'):'atlas_roofs')
   }
  }
 }
 if(peak)for(const [a,b] of edges){
  const cuts=[0,1]
  for(let i=0;i<slopes.length;i++)for(let j=0;j<i;j++){
   const d=q=>slopes[i](q)-slopes[j](q),k=d(a)/(d(a)-d(b))
   if(k>0&&k<1)cuts.push(k)
  }
  cuts.sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++)for(const j of [0,1,2,2,1,3]){
   const q=lerp(a,b,cuts[i-1+j%2])
   vertex(q,top+(j<2?0:rise*Math.min(...slopes.map(s=>s(q)))),U(q)/4,V(q)/4,'pavers',color)
  }
 }
 return [walls,finish()]
}

function PanevezysBuilder(T,scene,height){
 const root=new T.Group(),grid=new Map(),catalog=new Set(),cache=new Map()
 scene.add(root)
 let loaded=false,atlas,px=Infinity,pz=Infinity,visibleKey='',revision=0
 const pathCtx=document.createElement('canvas').getContext('2d')
 const cell=(x,z)=>Math.floor(x/100)*10000+Math.floor(z/100)
 const contains=(x,z)=>x>=-1570&&x<=942&&z>=-890&&z<=668
 const project=([u,v])=>{
  const lat=55.731-v/111336
  return [(24.355+u/(111570*Math.cos(55.731*Math.PI/180))-24.36)*111570*Math.cos(lat*Math.PI/180),v-111.336]
 }
 function index(o,type){
  o.type=type;o.point=type==='props'
  o.p=o.point?project(o.p):o.p.map(project)
  if(o.holes)o.holes=o.holes.map(r=>r.map(project))
  const p=o.point?[o.p]:o.p
  if(!p.length)return
  const xs=p.map(a=>a[0]),zs=p.map(a=>a[1])
  const a=Math.min(...xs),b=Math.min(...zs),d=Math.max(...xs),e=Math.max(...zs)
  o.bounds=[a,b,d,e];o.c=[(a+d)/2,(b+e)/2]
  if(type==='buildings'){o.edges=cityEdges(p);catalog.add(o)
   o.pathCtx=pathCtx;o.path=new Path2D()
   for(const ring of [o.p,...o.holes||[]]){
    o.path.moveTo(...ring[0]);for(const q of ring.slice(1))o.path.lineTo(...q);o.path.closePath()
   }
   // Infer only missing types. Keep explicit OSM classifications and heights.
   if(o.t.building==='yes'&&!o.t.shop&&!o.t.amenity){
    const area=Math.abs(o.edges.reduce((n,[v,w])=>n+v[0]*w[1]-v[1]*w[0],0))/2
    const longest=Math.max(...o.edges.map(([v,w])=>Math.hypot(v[0]-w[0],v[1]-w[1])))
    if(area<62)o.t={...o.t,building:'garage'}
    else if(area<350)o.t={...o.t,building:'house'}
    else if(o.c[0]<-450&&longest>32&&area/longest<24)o.t={...o.t,building:'apartments'}
   }}
  if(type==='roads')o.edges=cityEdges(p,false)
  for(let i=Math.floor(Math.max(-1900,a)/100);i<=Math.floor(Math.min(1300,d)/100);i++)
   for(let j=Math.floor(Math.max(-1200,b)/100);j<=Math.floor(Math.min(1000,e)/100);j++){
    const k=i*10000+j
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(o)
   }
 }
 fetch('/data/panevezys_city.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(data=>{
  for(const key of ['buildings','surfaces','roads','props'])for(const o of data[key])index(o,key)
  loaded=catalog.size>0
 }).catch(e=>console.warn('OSM cache unavailable',e))
 function clear(){
  for(const obj of root.children){
   obj.geometry.dispose();obj.dispose?.()
   if(!Array.isArray(obj.material)){obj.material.map?.dispose();obj.material.dispose()}
  }
  root.clear()
 }
 function update(focus,dist){
  const x=focus.x,z=focus.y
  root.visible=loaded&&!tour&&!!buildingsOn&&dist<260&&x>=-1780&&x<=1150&&z>=-1100&&z<=878
  if(!root.visible)return false
  for(const obj of root.children)if(obj.material.uniforms?.time){
   obj.material.uniforms.time.value=env.elapsed;obj.material.uniforms.day.value=env.day
  }
  if(atlas)atlas.driver.value.set(x,height(x,z)+.85,z)
  if(Math.hypot(x-px,z-pz)<23)return true
  px=x;pz=z
  const set=new Set()
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const o of grid.get(cell(x+i*100,z+j*100))||[]){
   const [a,b,d,e]=o.bounds
   if(a<x+156&&b<z+156&&d>x-156&&e>z-156)set.add(o)
  }
  const key=[...set].map(o=>o.id).join(',')
  if(key===visibleKey)return true
  visibleKey=key;clear();atlas??=TextureAtlasBuilder(T);atlas.driver.value.set(x,height(x,z)+.85,z)
  const walls=[],roofs=[],signs=[],boxes=[],items=[],lines=[],roads=[]
  for(const o of set)if(o.type==='roads')roads.push(...o.edges)
  for(const o of set){
   if(o.type==='roads')continue
   if(o.type!=='buildings'){items.push(o);continue}
   if(o.p.length<3)continue
   lines.push(...o.edges)
   if(!cache.has(o)){
    const labels=[],units=[]
    cache.set(o,{pair:cityBuilding(T,o,height,atlas,roads,labels,units),labels,units})
   }
   const {pair,labels,units}=cache.get(o)
   walls.push(pair[0]);roofs.push(pair[1]);signs.push(...labels);boxes.push(...units)
  }
  for(const [o,a] of cache)if(!set.has(o)){a.pair.forEach(g=>g.dispose());cache.delete(o)}
  if(walls.length){
   const parts=walls.concat(roofs),g=BufferGeometryUtils.mergeGeometries(parts)
   const n=walls.reduce((s,p)=>s+p.attributes.position.count,0)
   g.addGroup(0,n,0);g.addGroup(n,g.attributes.position.count-n,1)
   const mesh=new T.Mesh(g,[atlas.walls,atlas.roof]);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
  }
  cityProps(T,root,height,items,roads,lines,signs,boxes,x,z)
  revision++
  return true
 }
 return {update,contains,stats:()=>({loaded,visible:root.visible,buildings:cache.size,batches:root.children.length,revision})}
}
// Flatten the fixed vehicle parts once. Wheels keep their own rotating parents.
function cityCarBatches(T,body,tires){
 for(const group of [body,...tires.map(q=>q.wheel)]){
  const batches=new Map(),wheel=group!==body
  const common=wheel?new T.MeshStandardMaterial({vertexColors:true,roughness:.65}):null
  for(const mesh of group.children.slice()){
   const g=mesh.geometry
   mesh.updateMatrix()
   for(const part of Array.isArray(mesh.material)?g.groups:[{start:0,count:g.index.count}]){
    if(!part.count)continue
    const mat=common||mesh.material[part.materialIndex]
    if(!batches.has(mat))batches.set(mat,[])
    const one=new T.BufferGeometry()
    for(const k of ['position','normal','uv']){
     const attr=g.attributes[k],size=attr.itemSize,a=new Float32Array(part.count*size)
     for(let i=0;i<part.count;i++){
      const n=g.index.array[part.start+i]*size
      for(let j=0;j<size;j++)a[i*size+j]=attr.array[n+j]
     }
     one.setAttribute(k,new T.BufferAttribute(a,size))
    }
    one.applyMatrix4(mesh.matrix)
    if(wheel){
     const c=new Float32Array(part.count*3)
     for(let i=0;i<part.count;i++)mesh.material.color.toArray(c,3*i)
     one.setAttribute('color',new T.BufferAttribute(c,3))
    }
    batches.get(mat).push(one)
   }
   group.remove(mesh)
  }
  for(const [mat,parts] of batches){
   const mesh=new T.Mesh(BufferGeometryUtils.mergeGeometries(parts),mat)
   if(wheel||mat.map||mat.isMeshBasicMaterial)mesh.layers.set(1)
   group.add(mesh)
  }
 }
}
