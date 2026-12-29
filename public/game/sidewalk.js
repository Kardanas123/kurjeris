function sidewalkLife(T,scene,height){
 const anchor=new T.Vector3(),tmp=new T.Object3D(),color=new T.Color(),groups=[]
 function batch(geometry,material,n){
  const m=new T.InstancedMesh(geometry,material,n)
  m.count=0;m.frustumCulled=false;groups.push(m);scene.add(m);return m
 }
 const cube=new T.BoxGeometry(),solid=batch(cube,new T.MeshLambertMaterial(),1600),lenses=batch(cube,new T.MeshBasicMaterial(),360)
 const poles=batch(new T.CylinderGeometry(.39,.55,1,10),new T.MeshLambertMaterial(),600)
 const glass=batch(new T.SphereGeometry(.5,12,8),new T.MeshBasicMaterial(),520)
 const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=96
 const pen=haloCanvas.getContext('2d'),shine=pen.createRadialGradient(48,48,0,48,48,48)
 for(let [r,c] of [[0,'#fffbd9'],[.11,'#ffb729fa'],[.27,'#ff7902aa'],[.55,'#ff740038'],[1,'#ff600000']])shine.addColorStop(r,c)
 pen.fillStyle=shine;pen.fillRect(0,0,96,96)
 const halo=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:new T.CanvasTexture(haloCanvas),transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}),200)
 const clock={value:0}
 const people=peopleData.map(([data,ids])=>{
  let geo=new T.BufferGeometry(),pts=[],rgb=[]
  for(let i=0;i<data.length;i+=5){
   let x=data[i]/1000,y=data[i+1]/1000,z=data[i+2]/1000
   if(Math.abs(x)>.3&&y<1.17){y-=(Math.abs(x)-.3)*.84;x=Math.sign(x)*(.3+(Math.abs(x)-.3)*.12)}
   pts.push(x*.84,y,z*.81)
   color.setHex(peoplePalette[(data[i+4]>>9)*16+(data[i+3]>>12)])
   rgb.push(color.r,color.g,color.b)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setIndex(ids);geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
   s.uniforms.walkTime=clock
   s.vertexShader='attribute float stride33; uniform float walkTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float swing=stride33*sin(walkTime*6.8+float(gl_InstanceID)*2.34)*sign(position.x)*smoothstep(.65,.98,abs(instanceMatrix[1].y));
    transformed.z+=swing*max(0.,.49-position.y)*.45;
    transformed.y+=.023*abs(swing)*smoothstep(.6,1.0,position.y);transformed.y+=max(0.,swing)*max(0.,.44-position.y)*.13;
    if(abs(position.x)>.23 && position.y<1.07)transformed.z-=swing*.13;`)
  }
  geo.setAttribute('stride33',new T.InstancedBufferAttribute(new Float32Array(64).fill(1),1));return batch(geo,mat,64)
 })
 const stops=stops331(T,batch)
 const yards=district32(T,scene,height,put)
 const cycle=cyclists303(T,batch,put,height)
 const stains=[],stain=batch(new T.CircleGeometry(1,21),new T.MeshBasicMaterial({transparent:true,opacity:.78,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),96)
 const fade=new T.InstancedBufferAttribute(new Float32Array(96),1)
 stain.geometry.setAttribute('fade303',fade)
 stain.material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float fade303; varying float opacity303;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nopacity303=fade303;')
  shader.fragmentShader='varying float opacity303;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=opacity303;\n#include <opaque_fragment>')
 }
 const falls=falls299(put,height,(x,z,t,f)=>{
  if(stains.length>=32)stains.shift()
  stains.push({x,z,t,f})
 })
 const signsAndPeople=roadside(T,batch,put,height,poles,people,lenses,falls)
 function glow(beam){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const g=canvas.getContext('2d')
  for(let i=0;i<128;i++){
   let f=i/128,w=beam?9+f*54:64
   let grad=g.createLinearGradient(64-w,0,64+w,0)
   for(let p of [0,.5,1])grad.addColorStop(p,p===.5?'white':'transparent')
   g.fillStyle=grad;g.globalAlpha=beam?Math.pow(1-f,1.4):Math.sin(f*Math.PI)**1.4;g.fillRect(0,i,128,1)
  }
  let geo=new T.PlaneGeometry();geo.rotateX(-Math.PI/2)
  return batch(geo,new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),180)
 }
 const beams=glow(true),pools=glow(false)
 function put(m,x,y,z,w,h,d,a,c,pitch=0){
  if(m.count>=m.instanceMatrix.count)return
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(-pitch,a,0,'YXZ');tmp.updateMatrix()
  m.setMatrixAt(m.count,tmp.matrix)
  if(c!==undefined)m.setColorAt(m.count,color.setHex(c))
  m.count++
 }
 const fleeing45=new Map()
 let ox=Infinity,oz=Infinity,sites=[],walks=[]
 function clearance(x,z){
  for(const q of cells.get(cell(x,z))||[])if(q.segs){
   detector.lineWidth=q.width+.28
   if(detector.isPointInStroke(q.path,x,z))return false
  }
  return true
 }
 const fog36=batch(new T.ConeGeometry(3.4,7.6,12),streetVolume36(T),96)
 const curb36=new T.InstancedMesh(cube,new T.MeshLambertMaterial(),2100)
 curb36.frustumCulled=false;curb36.count=0;scene.add(curb36)
 let detail36=-1
 function populate(x,z){
  detail36=fx36.curbs;curb36.count=0
  ox=x;oz=z;sites=[];walks=[]
  for(let o of routes){
   if(o.k==='s'||o.a>x+140||o.d<x-140||o.b>z+140||o.e<z-140||o.t.junction==='roundabout'||o.t.sidewalk==='no'||/_link$/.test(o.t.highway))continue
   for(let side of o.direction&&o.k==='m'?[o.direction]:[-1,1]){
    let offset=sidewalkOffset(o)*side
    function point(t){
     let s=o.segs.find(q=>q.start+q.l>=t)||o.segs.at(-1),d=t-s.start
     let u=s.x+s.dx*d-s.dy*offset,v=s.y+s.dy*d+s.dx*offset,r=centreProfile(o,v)
     if(side===1&&o.bays?.some(p=>Math.hypot(p.x-u,p.z-v)<3.8)){u-=s.dy*2.35;v+=s.dx*2.35}
     if(r)u=s.dy*side>0?r[1]-1.12:r[4]+1.12
     return [u,v,s]
    }
    function clear(u,v){
     if(surface(u,v,true)<0)return false
     for(let q of cells.get(cell(u,v))||[])if(q.segs){
      detector.lineWidth=q.width+(q===o?.25:1.6)
      if(detector.isPointInStroke(q.path,u,v))return false
     }
     return true
    }
    // Follow the entire sidewalk at a fixed metre spacing, skipping crossings and driveways.
    if(fx36.curbs)for(let k=4;k<o.length-4;k+=1.55){
     const [px,pz,s]=point(k)
     if((px-x)**2+(pz-z)**2>94**2)continue
     const edge=o.width*.5+.14
     const u=s.x+s.dx*(k-s.start)-s.dy*edge*side,v=s.y+s.dy*(k-s.start)+s.dx*edge*side
     if(!clear(px,pz)||surface(u,v,true)<0||inJunction(u,v,4)||o.bays?.some(b=>Math.hypot(b.x-u,b.z-v)<4))continue
     put(curb36,u,height(u,v)+.048,v,.24,.135,1.53,Math.atan2(s.dx,s.dy),Math.floor(k)%3?0xb9b6aa:0xaba99f)
    }
    for(let d=9;d<o.length-6;d+=o.k==='m'?26:36){
     let [u,v,s]=point(d)
     if(Math.hypot(u-x,v-z)>138)continue
     if(clear(u,v)&&!sites.some(p=>Math.hypot(p.u-u,p.v-v)<7))sites.push({u,v,s,side,lit:o.width>=8||side===(o.direction||1),seed:Math.abs(Math.floor(u+v))})
     let a=Math.max(5,d-9),b=Math.min(o.length-5,d+14)
     for(let k=a;k<=b;k+=1.75){
      let [px,pz]=point(k)
      if(!clear(px,pz)){if(k<d)a=k+2;else{b=k-2;break}}
     }
     if(b-a>7&&clear(u,v))walks.push({point,a,b,key:u+','+v,seed:Math.abs(Math.floor(u*17+v*11))})
    }
   }
  }
 }
 return (focus,cars)=>{
  const x=focus.x,z=focus.y,night=tour?0:Math.min(1,env.night+.3*env.wet)
  yards(x,z)
  if(detail36!==fx36.curbs||Math.hypot(x-ox,z-oz)>25){
   populate(x,z);curb36.instanceMatrix.needsUpdate=true
   if(curb36.instanceColor)curb36.instanceColor.needsUpdate=true
  }
  glass.material.color.setScalar(fx36.bloom?1+night*1.65:1)
  fog36.material.uniforms.density.value=night*(.5+env.mist*1.35+env.wet*.72)
  clock.value=env.elapsed
  for(let m of groups)m.count=0
  const stats=hud296.data;stats.props=stats.lamps=stats.signs=0
  falls.begin(cars)
  signsAndPeople(focus,cars)
  beams.material.opacity=.53*night;pools.material.opacity=.48*night
  for(let {u,v,s,side,lit,seed} of sites){
   if(behind39(u,v,32)||Math.hypot(x-u,z-v)>104)continue
   const dx=s.dx*side,dz=s.dy*side,a=Math.atan2(dx,dz),h=height(u,v),steel=0x465059
   if(seed%7===1&&lit&&!inJunction(u,v,6)){
    const U=u-dz*1.78,V=v+dx*1.78
    if([-2,0,2].every(q=>surface(U+dx*q,V+dz*q)===0))put(stops,U,height(U,V),V,1,1,1,a-Math.PI/2)
   }else if(seed%4===0){
    for(let i=-3;i<=3;i++){
     const U=u+dx*i-dz*1.86,V=v+dz*i+dx*1.86
     if(surface(U,V)!==0||inJunction(U,V,4))continue
     const H=height(U,V)
     put(solid,U,H+.51,V,.07,1.02,.08,a,0x444b48)
     for(const k of [.35,.85])put(solid,U,H+k,V,.07,.07,1.03,a,0x536359)
    }
   }
   u+=dz*.57;v-=dx*.57
   if(lit&&clearance(u,v)){
   stats.lamps++
   if(fx36.volume&&night>.08)put(fog36,u+dz*1.93,h+3.86,v-dx*1.93,1,1,1,0)
   put(poles,u,h+3.39,v,.16,6.8,.16,0,steel)
   for(let j=0;j<5;j++){
    const t=(j+.5)*Math.PI/10
    put(poles,u+dz*(1-Math.cos(t)),h+6.7+Math.sin(t),v-dx*(1-Math.cos(t)),.108,.35,.108,a+Math.PI/2,steel,-t)
   }
   put(poles,u+dz*1.41,h+7.7,v-dx*1.41,.1,.91,.1,a+Math.PI/2,steel,-Math.PI/2)
   put(glass,u+dz*1.93,h+7.68,v-dx*1.93,.89,.16,.36,a,night>.18?0xffdda1:0x9b9b93)
   if(night>.03)put(pools,u+dz*2,h+.11,v-dx*2,14,1,16,a,0xffaf55)
   }
   if(seed%3===0){
    stats.props+=4
    put(solid,u+dx,h+.44,v+dz,.55,.92,.54,a,0x334a45)
    put(solid,u+dx,h+.96,v+dz,.6,.12,.58,a,0x181f23)
    for(let j=0;j<3;j++)put(solid,u+dx*(1.6+j*.4),h+.04,v+dz*(1.6+j*.4),.15,.025,.22,j,0xc3b69a)
   }else if(seed%3===1)for(let j of [1.5,3,4.5]){
    stats.props++
    put(solid,u+j*dx,h+.39,v+j*dz,.13,.8,.13,a,steel)
    put(solid,u+j*dx,h+.69,v+j*dz,.14,.08,.14,a,0xf5c777)
   }
  }
  const fires=cars.filter(c=>c.wreck?.[3]===2)
  for(const [id,p] of fleeing45)if(Math.abs(env.elapsed-p.at)>1)fleeing45.delete(id)
  for(let {point,a,b,key,seed} of walks){
   const age=env.elapsed+seed,wait=seed%4===0?2.4:0
   let len=b-a,t=(Math.floor(age/19)*(19-wait)+Math.min(age%19,19-wait))*(.94+seed%7*.105)%(2*len)
   let along=t<len?t:2*len-t,dir=t<len?1:-1
   let flee=fleeing45.get(key)
   let [u,v,s]=point(a+(flee?.along??along))
   if(seed%6!==0&&(fires.length||flee)){
    const danger=fires.find(c=>(u-c.x)**2+(v-c.z)**2<19**2)
    if(danger||flee){
     flee??={along,at:env.elapsed}
     const dt=Math.max(0,Math.min(.1,env.elapsed-flee.at))
     if(danger){
      dir=(u-danger.x)*s.dx+(v-danger.z)*s.dy>=0?1:-1
      flee.along=Math.max(0,Math.min(len,flee.along+dir*dt*3.9))
     }else{
      dir=Math.sign(along-flee.along)||dir
      flee.along+=dir*Math.min(Math.abs(along-flee.along),dt*2.7)
     }
     flee.at=env.elapsed
     if(!danger&&Math.abs(along-flee.along)<.1)fleeing45.delete(key)
     else fleeing45.set(key,flee)
     ;[u,v,s]=point(a+flee.along)
    }
   }
   if(Math.hypot(u-x,v-z)>78)continue
   if(seed%6===0&&len>13){
    const phase=(env.elapsed*3.65+seed)%(2*len)
    const [cx,cz,seg]=point(a+(phase<len?phase:2*len-phase))
    cycle(cx,cz,Math.atan2(seg.dx,seg.dy)+(phase<len?0:Math.PI),env.elapsed*8+seed)
    continue
   }
   let scale=.93+.025*(seed%6)
   const model=people[seed%3],stride=model.geometry.attributes.stride33
   if(model.count<64){stride.setX(model.count,wait&&age%19>17?0:1);stride.needsUpdate=true}
   falls.walk(key,people[seed%3],u,v,scale,Math.atan2(s.dx,s.dy)+(dir>0?0:Math.PI))
  }
  falls.finish()
  for(let i=stains.length-1;i>=0;i--){
   const {x:u,z:v,t,f}=stains[i],age=env.elapsed-t
   if(age>18||age<0){stains.splice(i,1);continue}
   const r=(.36+.39*f)*Math.min(1,age*1.6)
   fade.array.fill(Math.min(1,(18-age)/3),stain.count,stain.count+3)
   fade.needsUpdate=true
   for(const j of [0,.45,-.48])put(stain,u+j*r,height(u,v)+.048,v+j*j*r,r*(j?.57:1),r*(j?.45:.74),1,t,0x821f2a,Math.PI/2)
  }
  if(!tour&&car.indicator&&car.clickPhase%2===0){
   const dx=Math.cos(car.a),dz=Math.sin(car.a)
   for(const end of [-1,1])put(halo,car.x+dx*end*2-dz*car.indicator*.7,height(car.x,car.y)+.79,car.y+dz*end*2+dx*car.indicator*.7,1.15,1.15,1,0,undefined,Math.PI/2)
  }
  for(const c of cars){
   if(c.parking===2||Math.hypot(c.x-x,c.z-z)>85)continue
   const lit=night>.03||c.parking===3||c.parking===4
   const signal=c.wreck?env.elapsed%.8<.4:!!c.indicator&&env.elapsed%.7<.35
   if(!signal&&!lit)continue
   const a=c.angle,dx=Math.sin(a),dz=Math.cos(a)
   const front=[2.01,2.12,1.85,2.31,2.08,2.42,2.56,5.27][c.i]??2.04,rear=[2.04,1.95,1.78,1.86,2.16,2.46,2.65,5.27][c.i]??2.05
   for(const side of [-1,1])for(const end of [-1,1]){
    const amber=signal&&(c.wreck||side===-c.indicator)
    if(!amber&&!lit)continue
    const l=end>0?front:-rear
    anchor.set(side*.59,.66,l)
    if(c.body299)anchor.applyMatrix4(c.body299)
    else anchor.set(c.x+dx*l+dz*side*.59,height(c.x,c.z)+.73,c.z+dz*l-dx*side*.59)
    const {x:u,y:h,z:v}=anchor
    if(amber)put(halo,u,h+.04,v,1.25,1.25,1,0,undefined,Math.PI/2)
    if(c.body299){
     tmp.position.set(side*.59,.66,l);tmp.scale.set(.31,.123,.115);tmp.rotation.set(0,0,0);tmp.updateMatrix()
     tmp.matrix.premultiply(c.body299)
     if(glass.count<glass.instanceMatrix.count){
      glass.setMatrixAt(glass.count,tmp.matrix)
      glass.setColorAt(glass.count++,color.setHex(amber?0xff940a:end>0?0xfff5dc:0xff3218))
     }
    }
    if(end<0||!lit||c.air>.12||Math.abs(c.roll||0)>.45)continue
    const p=u+dx*6,q=v+dz*6
    put(beams,p,height(p,q)+.09,q,5.6,1,12,a,0xffe6a8,Math.atan((height(p+dx*6,q+dz*6)-height(p-dx*6,q-dz*6))/12))
   }
  }
  stats.people=people.reduce((n,m)=>n+m.count,0)
  for(let m of groups){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
