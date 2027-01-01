const handling297={mass:1390,power:153000,force:6030,maxSpeed:220/3.6,wheelbase:2.7,layout:'fwd'}
// Which axle carries the driving force, as front and rear shares per layout.
const DRIVE_LAYOUT={fwd:[1,0],rwd:[0,1],awd:[.5,.5]}
function tireSmokeAxles(b){
 const [frontDrive,rearDrive]=DRIVE_LAYOUT[b.handling?.layout]||DRIVE_LAYOUT.fwd
 const spinning=b.burnout||b.wheelspin>.1
 return [spinning&&frontDrive>0,!!b.rearTireSlide||spinning&&rearDrive>0]
}
// Cornering grip left on each axle once its tyres are also driving or sliding.
// Front-wheel drive loses front grip under power (understeer) and must lean on
// the handbrake or a lift to rotate; rear-wheel drive trades rear grip for
// throttle (power oversteer); all-wheel drive splits the loss between axles.
function axleGrip(tune,demand,lift,drift){
 const [frontDrive,rearDrive]=DRIVE_LAYOUT[tune.layout]||DRIVE_LAYOUT.fwd
 return [
  clip(1-demand*frontDrive*.6,0,1),
  clip(1-demand*rearDrive*.6-.25*lift*(1-rearDrive*.4)-.5*drift,0,1)
 ]
}
// Arcade layer on top of the tyre model. A faithful tyre lets a slip angle grow
// until the car spins and scrubs off its speed; the feel most drivers expect from
// an arcade racer keeps pulling the nose back under the velocity vector, so the
// car stays taut, carries its speed through a corner and corrects itself.
// `gripAssist` is that pull rate in 1/s, scaled by how much cornering grip the
// rear axle still has: a loaded rear keeps the car planted, while power oversteer,
// a handbrake or a lift-off fades the assist so the car can still be rotated on
// purpose. `steerKick` adds the direct bite of the steering that a heavy sim car
// loses to the speed-sensitive steering.
const arcade={gripAssist:7,steerKick:1,handBrake:3.2,steerSpeed:.008}
// How much of the arcade pull each drivetrain keeps. Rear-wheel drive keeps the
// least so a power slide still rotates the car; front- and all-wheel drive stay
// planted, which is what makes each car feel different through a corner.
const ASSIST_LAYOUT={fwd:1,rwd:.35,awd:.7}
function headingAssist(tune,drift,lift,rearGrip,steer){
 const base=tune.gripAssist??arcade.gripAssist,kick=tune.steerKick??arcade.steerKick
 return {
  rate:base*(ASSIST_LAYOUT[tune.layout]??1)*rearGrip*(1-.7*drift)*(1-.4*lift),
  kick:kick*steer
 }
}
function step(dt, tiltTurn=0){
 let b=car,{x,y,a,v}=b,dx=Math.cos(a),dy=Math.sin(a),road=surface(x,y)==1
 const terrainHeight=typeof activePNVZ!=='undefined'&&activePNVZ?activePNVZ.height:elev
 let grade=(terrainHeight(x+dx*10,y+dy*10)-terrainHeight(x-dx*10,y-dy*10))/20
 let gas=+(keys.KeyW||keys.ArrowUp||0)- +(keys.KeyS||keys.ArrowDown||0)
 const left=keys.KeyA||keys.ArrowLeft, right=keys.KeyD||keys.ArrowRight
 const turn=left||right ? Number(!!right)-Number(!!left) : tiltTurn
 // Yield warnings are advisory. Pedals always belong to the driver.
 const wet=clip(Math.max(env.wet,env.water*.8),0,1)
 const tune=b.handling||handling297
 const frontWheelDrive=tune.layout==='fwd'
 let grip=(road?.9:.46)*(1-wet*.36)*(tune.grip||1),brake=gas*v<-.12,hand=keys.Space
 const handBrakeRamp=tune.handBrakeRamp,lever=hand?1:0
 const pressure=b.handBrakePressure=handBrakeRamp
  ?lever+((b.handBrakePressure||0)-lever)*Math.exp(-dt/(handBrakeRamp*(hand?1:1.5)))
  :lever
 const rearLocked=pressure>.65
 const pedals=(keys.KeyW||keys.ArrowUp)&&(keys.KeyS||keys.ArrowDown)
 b.burnout=!!(pedals&&!hand&&Math.abs(v)<1.2)
 if(b.burnout){v=0;b.burnAngle=((b.burnAngle||0)+59*dt)%(2*Math.PI)}
 brake=brake||pedals

 // Separate braking from engaging reverse, even on a downhill grade.
 if(gas>=0)b.reverseDelay=0
 else if(v>.12)b.reverseDelay=.27
 else b.reverseDelay=Math.max(0,(b.reverseDelay||0)-dt)
 brake=!!(brake||b.reverseDelay)
 if(gas*v<0&&!brake)v=0
 b.brake56=!!(hand||brake)
 // A coupled AWD car can retain some propulsion while dragging the rear axle.
 const handBrakeDrive=tune.handBrakeDrive??(frontWheelDrive?1:0)
 const driveShare=1-pressure*(1-handBrakeDrive)
 const target=brake||!driveShare?0:gas
 let acceleration
 if(tune.ratios){
  b.throttle=target
  const forward=silasDrivetrain(b,v,Math.max(0,target),grip)
  acceleration=target<0?Math.min(grip*7.7,3.1):forward
  if(b.wheelspin>0)b.burnAngle=((b.burnAngle||0)+b.wheelspin*28*dt)%(2*Math.PI)
 }else{
  b.wheelspin=0
  b.throttle=target?target+(Math.sign(b.throttle)===target?b.throttle-target:-target)*Math.exp(-dt*16):0
  acceleration=Math.min(grip*7.7,gas>0?tune.force/tune.mass:3.1,tune.power/tune.mass/Math.max(1,Math.abs(v)))
 }
 const drive=b.throttle*acceleration*driveShare
 // Hill start assist prevents small backward rolls from re-engaging the brake.
 const slope=9.81*grade/Math.hypot(1,grade)
 const assist=target*slope>0?clip(1-Math.abs(v)/2,0,1)*driveShare:0
 const resistance=.343*v*Math.abs(v)/tune.mass+slope*(1-assist)
 v+=(drive-resistance)*dt
 // Keep the service brake decisive at city speeds while preserving the
 // reduced grip on wet roads and loose surfaces.
 const pedalBraking=grip*(road?18:15)*(tune.brakeScale||1)
 // Reverse acceleration loads the front axle and unloads the dragging rear tyres.
 const handBraking=grip*(tune.handBrake??arcade.handBrake)*(frontWheelDrive&&target<0?.65:1)
 const coastBraking=gas?0:.46
 const decel=(road?.15:.52)+(brake?pedalBraking:pressure*handBraking+(1-pressure)*coastBraking)
 v=Math.sign(v)*Math.max(0,Math.abs(v)-decel*dt)
 v=clip(v,-8,road?(tune.maxSpeed??46):Math.max(17,Math.abs(b.v)-1.15*dt))
 if(b.burnout)v=0
 const speed=Math.abs(v),sliding=rearLocked&&speed>4

 // Single-track model. Blend parking geometry into axle forces at 4–8 m/s.
 const L=tune.wheelbase,front=L*.41,rear=L-front
 const steerSpeed=tune.steerSpeed??arcade.steerSpeed,speedSq=speed*speed
 // Keep the low-speed curve and allow a gentler steering reduction above 18 m/s.
 const highSpeedSq=Math.max(0,speedSq-18**2)
 const steerLimit=steerSpeed*speed*speed+((tune.steerSpeedHigh??steerSpeed)-steerSpeed)*highSpeedSq
 const steer=turn*(tune.steerAngle??.61)/(1+steerLimit)
 const response=(!turn?19:b.steer*turn<0?15:9)*(tune.steerRate||1)
 const skid=clip(b.skid296||0,0,1)
 b.skid296=Math.max(0,skid-dt*.96)
 b.spin296=(b.spin296||0)*Math.exp(-dt*(2.45+grip))
 b.kick296=(b.kick296||0)*Math.exp(-dt*5)
 const blend=clip((v-4)/4,0,1)
 const steps=Math.ceil(dt*120)||1,h=dt/steps
 const dryRoad=road?(1-wet)**2:0
 const dryGrip=1+((tune.dryLateralGrip??1)-1)*dryRoad
 const traction=grip*17.8*dryGrip*(1-.65*skid)*(brake?.82:1)
 // The driving force already spent on an axle eats into its cornering budget.
 const demand=clip(Math.abs(drive)/(traction||1),0,1)
 // A handbrake slide leaves a short tail so the rear stays loose long enough to
 // be caught. It is driven only by the input, never by the car's own motion,
 // otherwise a small slide would feed back and grow without bound.
 const driftTail=Math.max(0,(b.drift||0)-dt*1.7)
 b.drift=handBrakeRamp?pressure*clip((speed-4)/3,0,1):sliding?1:driftTail
 // Lifting off mid-corner moves weight to the front and unloads the rear.
 const liftTarget=gas<=0&&!brake&&speed>8&&Math.abs(b.steer||0)>.15?1:0
 b.lift=(b.lift||0)+(liftTarget-(b.lift||0))*(1-Math.exp(-dt*(liftTarget?5:3)))
 const [frontGrip,rearGrip]=axleGrip(tune,demand,b.lift,b.drift)
 const dryRearGrip=1+((tune.dryRearGrip??1)-1)*dryRoad*(1-b.drift)
 // Under power the front tyres can pull the car out of a sideslip on dry asphalt.
 const powerSlipDamping=(tune.powerSlipDamping??0)*dryRoad*Math.max(0,b.throttle)*(1-b.drift)*(1-skid)
 const arc=headingAssist(tune,b.drift,b.lift,rearGrip,b.steer)
 let yaw=b.yaw||0
 for(let i=0;i<steps;i++){
  b.steer+=(steer-b.steer)*(1-Math.exp(-response*h))
  b.slip=sliding?1:(b.slip||0)*Math.exp(-h*6)
  const parking=v*Math.tan(b.steer)/L
  let lateral=0,torque=0
  if(blend){
   const af=b.steer-Math.atan2(b.side+front*yaw,v)
   const ar=-Math.atan2(b.side-rear*yaw,v)
   const f=.59*traction*frontGrip*Math.tanh(10*af)*Math.cos(b.steer)
   const r=.41*traction*rearGrip*dryRearGrip*Math.tanh(13*ar)
   lateral=f+r-powerSlipDamping*b.side
   // Pull the heading back under the velocity vector so a slip angle heals, and
   // add the bite of the steering so the car turns in as sharply as it is pointed.
   const slip=Math.atan2(b.side,Math.max(3,v))
   torque=(front*f-rear*r)/1.65-yaw*(.35+speed*.011)+slip*arc.rate+arc.kick*blend
  }
  yaw+=blend*torque*h+(1-blend)*(parking-yaw)*(1-Math.exp(-18*h))
  yaw=clip(yaw,-2.1,2.1)
  const theta=(yaw+b.spin296)*h,cs=Math.cos(theta),sn=Math.sin(theta)
  a+=theta
  const side=b.side*cs-v*sn+blend*lateral*h
  v+=blend*(v*(cs-1)+b.side*sn)
  b.side=side+(rear*parking-side)*(1-blend)*(1-Math.exp(-18*h*(1-.85*skid)))
 }
 b.yaw=yaw
 v=Math.min(v,tune.maxSpeed??46)
 // A dragged rear axle smokes under the lever, or while it is still sliding after release.
 b.rearTireSlide=Math.abs(v)>1.2&&(rearLocked||b.drift>.45&&Math.abs(b.side-rear*yaw)>1)
 dx=Math.cos(a);dy=Math.sin(a)
 let u=x+(dx*v-dy*b.side)*dt,w=y+(dy*v+dx*b.side)*dt
 for(let p of [-2.11,0,2.11])for(let q of [-.85,.85])if(surface(u+p*dx-q*dy,w+p*dy+q*dx,true)<0){glass301.bump(Math.abs(v));b.v=-v*.16;b.side=0;return}
 const hit=roadImpact46.contact(x,y,u,w,dx,dy,v,b.side)
 if(hit){
  glass301.bump(Math.abs(v))
  if(!hit.down){b.v=-v*.12;b.side=0;b.yaw=0;return}
  v*=hit.retain;b.side*=hit.retain
 }
 const wheelTravel=v*dt
 Object.assign(b,{x:u,y:w,v,a,grade,road,dist:b.dist+Math.hypot(u-x,w-y),
  wheelTravel:(b.wheelTravel||0)+wheelTravel,rearWheelTravel:(b.rearWheelTravel||0)+(rearLocked?0:wheelTravel)})
}
const terrainIndex=new WeakMap()
function tileItems(arr,X,Y){
 if(!arr)return []
 let zones=terrainIndex.get(arr)
 if(!zones){
 zones=new Map();terrainIndex.set(arr,zones)
 for(let o of arr){
 for(let i=Math.floor((o.a-13)/60);i<=Math.floor((o.d+13)/60);i++)
 for(let j=Math.floor((o.b-13)/60);j<=Math.floor((o.e+13)/60);j++){
 let k=i*10000+j
 if(!zones.has(k))zones.set(k,[])
 zones.get(k).push(o)
 }
 }
 }
 return zones.get(Math.floor(X/60)*10000+Math.floor(Y/60))||[]
}
function paintGround(g,X,Y,z,W,H,r){
 g.setTransform(r,0,0,r,0,0);g.fillStyle='#f7f5ed';g.fillRect(0,0,W,H);g.save();g.translate(W/2,H/2);g.scale(z,z);g.translate(-X,-Y)
 let visible=o=>o.a<X+W/2/z+12&&o.d>X-W/2/z-12&&o.b<Y+H/2/z+12&&o.e>Y-H/2/z-12
 visible.items=W===H&&Math.abs(z-(W-4)/60)<.001?arr=>tileItems(arr,X,Y):arr=>arr;g.lineJoin=g.lineCap='round'
 function layer(k,width=0,min=0,col=colors[k],arr=types[k],dash=[]){
 g.fillStyle=g.strokeStyle=col;g.lineWidth=Math.max(width,min/z);g.setLineDash(dash.map(a=>a/z))
 for(let o of visible.items(arr)||[])if(visible(o))width?g.stroke(o.path):g.fill(o.path,'evenodd')
 }
 streets(g,X,Y,W,H,z,r,visible,layer,true)

g.restore()}
let buildingsOn=1

// Only near, rendered props participate. Tree locations refresh on grove rebuild.
const roadImpact46=(()=>{
 const props=[],trees=[],fallen=new Map()
 const limits={sign:[.1,14,.91,.52],lamp:[.14,48,.67,.95],tree:[.31,108,.38,1.22]}
 let version=0
 function begin(kind,x,z){
  if(kind==='tree'){trees.length=0;return}
  props.length=0
  for(const [id,p] of fallen)if((p.x-x)**2+(p.z-z)**2>155**2){fallen.delete(id);version++}
 }
 function register(kind,x,z,near=true){
  const id=kind+':'+Math.round(x*100)+':'+Math.round(z*100)
  const p=fallen.get(id)
  if(near&&!p)(kind==='tree'?trees:props).push({kind,x,z,id})
  return p
 }
 function contact(x,z,u,w,dx,dz,v,side){
  for(const list of [props,trees])for(const p of list){
   if(Math.abs(p.x-u)>3||Math.abs(p.z-w)>3||fallen.has(p.id))continue
   const [r,limit,retain,duration]=limits[p.kind]
   const f=(p.x-u)*dx+(p.z-w)*dz,l=(p.z-w)*dx-(p.x-u)*dz
   const a=f-Math.max(-2.11,Math.min(2.11,f)),b=l-Math.max(-.88,Math.min(.88,l))
   if(a*a+b*b>r*r)continue
   // Permit backing out and glancing past a pole without getting stuck.
   const ax=a*dx-b*dz,az=a*dz+b*dx
   const approaching=a||b?(u-x)*ax+(w-z)*az:(u-x)*(p.x-x)+(w-z)*(p.z-z)
   if(approaching<=0)continue
   const speed=Math.hypot(v,side)
   if(speed*3.6<limit)return {down:false}
   const nx=(dx*v-dz*side)/speed,nz=(dz*v+dx*side)/speed
   fallen.set(p.id,{x:p.x,z:p.z,nx,nz,duration,start:performance.now(),travel:p.kind==='sign'?Math.min(6,speed*.17):0})
   version++
   return {down:true,retain}
  }
 }
 function pose(T,p,h){
  const k=Math.min(1,(performance.now()-p.start)/(1000*p.duration))
  const t=k*k*(3-2*k),d=p.travel*k*(2-k)
  const lift=p.travel?4*k*(1-k)*.78+.09:.13
  const m=new T.Matrix4().makeRotationAxis(new T.Vector3(p.nz,0,-p.nx),t*1.55)
  m.setPosition(p.x+p.nx*d,h+lift,p.z+p.nz*d)
  return m.multiply(new T.Matrix4().makeTranslation(-p.x,-h,-p.z))
 }
 return {begin,register,contact,pose,get version(){return version}}
})()
