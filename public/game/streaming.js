function streamGround(T,scene,height,renderer,shared){
 const rails=railings34(T,height)
 const cached=new Map(),cellSize=60
 let lastCX=Infinity,lastCY=Infinity,oldTilt=-1,oldAngle=0,oldVelocity=0,oldRange=0,oldAspect=0,waiting=[],done=0,buildMs=0
 function remove(k,t){scene.remove(t);for(const child of t.children)child.dispose();t.geometry.dispose();t.material.map.dispose();t.material.map.image.width=1;t.material.dispose();cached.delete(k)}
 function clear(){for(let [k,t] of cached)remove(k,t);lastCX=Infinity;waiting=[]}
 let paintPilot
 if(new URLSearchParams(location.search).get('ortofoto')==='katedros'){
  fetch('data/katedros-ortofoto.json').then(response=>{
   if(!response.ok)throw Error(response.status)
   return response.json()
  }).then(data=>{
   if(data.version!==1||!Array.isArray(data.surfaces))throw Error('Invalid surface data')
   const patches=data.surfaces.map(({kind,rings})=>{
    if(!['green','paved'].includes(kind))throw Error('Invalid surface kind')
    const path=new Path2D(),points=rings.flat()
    for(const ring of rings){
     path.moveTo(...ring[0])
     for(const point of ring.slice(1))path.lineTo(...point)
     path.closePath()
    }
    const xs=points.map(([x])=>x),zs=points.map(([,z])=>z)
    return {kind,path,a:Math.min(...xs),b:Math.min(...zs),d:Math.max(...xs),e:Math.max(...zs)}
   })
   paintPilot=(context,visible,paved)=>{
    for(const patch of patches){
     if(!visible(patch))continue
     context.fillStyle=patch.kind==='paved'?paved:'#647a414d'
     context.fill(patch.path,'evenodd')
    }
   }
   clear()
  }).catch(error=>console.warn('Katedros ortofoto data unavailable',error))
 }
 function make({i,j,k}){
 const texSize=[320,448,576][graphics34]
 const began=performance.now()
 let x=i*cellSize,y=j*cellSize
 const paper=document.createElement('canvas');paper.width=paper.height=texSize
 paintGround(paper.getContext('2d',{alpha:false}),x+30,y+30,(texSize-4)/cellSize,texSize,texSize,1,paintPilot)
 const texture=new T.CanvasTexture(paper);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2
 texture.offset.set(2/texSize,2/texSize);texture.repeat.setScalar((texSize-4)/texSize)
 const depth=channel34(x,y),steps=depth?36:12
 const geometry=new T.PlaneGeometry(cellSize,cellSize,steps,steps);geometry.rotateX(-Math.PI/2)
 const pos=geometry.attributes.position
 const grass=depth?null:new Uint8Array(pos.count)
 if(grass)for(let n=0;n<pos.count;n++){
  const u=x+30+pos.getX(n),v=y+30+pos.getZ(n)
  grass[n]=survey(u,v)===4&&surface(u,v)===0
 }
 for(let n=0;n<pos.count;n++){
  const u=x+30+pos.getX(n),v=y+30+pos.getZ(n)
  const ripple=meadowHeight42(grass,n,steps+1,u,v)
  pos.setY(n,height(u,v)+ripple-(depth?depth(u,v):0))
 }
 geometry.computeVertexNormals()
 let obj=new T.Mesh(geometry,wetAsphalt(T,texture,shared));obj.position.set(x+30,0,y+30);obj.receiveShadow=true
 obj.layers.set(1);rails(obj,x,y);scene.add(obj);cached.set(k,obj);renderer.initTexture(texture);done++;buildMs+=performance.now()-began
 }
 function ensure(aspect){
 const follow=-Math.PI/2-azimuth
 if(Math.abs(tilt-oldTilt)>2||Math.hypot(X-lastCX,Y-lastCY)>3||Math.abs(oldAngle-follow)>.105||Math.abs(car.v-oldVelocity)>4||Math.abs(range-oldRange)>1.5||aspect!==oldAspect){
 oldTilt=tilt;oldRange=range;lastCX=X;lastCY=Y;oldAngle=follow;oldVelocity=car.v;oldAspect=aspect
 const camHalf=20*Math.PI/180,fx=Math.cos(follow),fy=Math.sin(follow),far=Math.min([85,105,123][graphics34],tilt>=68?115:range*Math.sin(camHalf)/Math.max(.035,Math.cos(tilt*Math.PI/180+camHalf))),width=(range+far*Math.sin(Math.min(90,tilt)*Math.PI/180))*Math.tan(camHalf)*aspect,reach=Math.min(116,width+12),ahead=Math.max(0,car.v)*.85
 const radius=Math.ceil((Math.hypot(reach,far+ahead)+55)/cellSize),cx=Math.floor(X/cellSize),cy=Math.floor(Y/cellSize)
 let wanted=new Set();waiting=[]
 for(let i=cx-radius;i<=cx+radius;i++)for(let j=cy-radius;j<=cy+radius;j++){
 let dx=(i+.5)*60-X,dy=(j+.5)*60-Y
 let f=fx*dx+fy*dy,side=Math.abs(fy*dx-fx*dy),pad=30*(Math.abs(fx)+Math.abs(fy))
 if(side>Math.min(reach,Math.max(32,(range+f+pad)*.4*aspect+15))+pad||f< -pad-23+Math.min(0,car.v)*1.6||f>pad+far+ahead+14)continue
 let k=i*10000+j;wanted.add(k)
 if(cached.has(k))cached.get(k).visible=true
 else waiting.push({k,i,j,urgent:side<pad+width+4&&f<pad+far+4&&f> -pad-range*.52,score:Math.hypot(dx,dy)-f*.2})
 }
 // Keep a small warm margin for fast camera reversals. Never evict a wanted tile.
 let spare=6
 for(const [k,t] of cached){
  if(wanted.has(k))continue
  const distance=Math.hypot(t.position.x-X,t.position.z-Y)
  if(distance>reach+60||spare--<=0)remove(k,t)
  else t.visible=distance<=reach+18&&!behind39(t.position.x,t.position.z,72)
 }
 waiting.sort((a,b)=>Number(b.urgent)-Number(a.urgent)||a.score-b.score)
 }
 if(waiting.length){const cold=!cached.size,start=performance.now();do{make(waiting.shift())}while(waiting[0]?.urgent&&(cold&&performance.now()-start<6))}
 }
 return {ensure,clear,stats:()=>[cached.size,done,waiting.length,+buildMs.toFixed(2)]}
}
// Keep tile borders and the one-ring around non-grass samples at ground level.
function meadowHeight42(mask,n,stride,x,z){
 if(!mask||n<stride||n>=mask.length-stride||n%stride===0||n%stride===stride-1)return 0
 for(let row=n-stride;row<=n+stride;row+=stride){
  if(!mask[row-1]||!mask[row]||!mask[row+1])return 0
 }
 const broad=Math.sin(.107*x+.064*z)*Math.cos(.123*z-.039*x)
 return .14+.34*broad+.095*Math.sin(.231*x-.167*z)
}
