// Which axle carries the driving force, as front and rear shares per layout.
function tireSmokeAxles(b){
 const frontDrive=b.handling?.driveBiasFront??1,rearDrive=1-frontDrive
 const spinning=b.burnout||b.wheelspin>.1
 return [spinning&&frontDrive>0,!!b.rearTireSlide||spinning&&rearDrive>0]
}
const vehicleDt=1/120
function vehiclePoseBlocked(x,y,dx,dy,tune){
 const halfLength=tune.lengthM/2,halfWidth=tune.widthM/2
 if(surface(x,y,true)<0)return true
 for(const p of [-halfLength,0,halfLength])for(const q of [-halfWidth,halfWidth]){
  if(surface(x+p*dx-q*dy,y+p*dy+q*dx,true)<0)return true
 }
 return false
}

function stopVehicle(b){
 Object.assign(b,{v:0,side:0,yaw:0,steer:0,throttle:0,ax:0,handBrakePressure:0,reverseDelay:0,
  drift:0,lift:0,skid296:0,spin296:0,kick296:0,slip:0,roll:0,pitch:0,
  gear:1,rpm:0,shiftTime:0,wheelspin:0,burnout:false,rearTireSlide:false,brake56:false,
  telemetry:undefined,flip:undefined})
}

function advanceVehicle(remainder,dt,turn,vehicle=car){
 const elapsed=remainder+dt
 const ticks=Math.floor(elapsed/vehicleDt+1e-9)
 for(let i=0;i<ticks;i++)step(vehicleDt,turn,vehicle)
 return Math.max(0,elapsed-ticks*vehicleDt)
}

function gearedForce(tune,state,speed,throttle,dt){
 const rpmAtInput=Math.abs(speed)*30*tune.finalDrive/(Math.PI*tune.wheelRadius)
 let gear=state.gear||1
 state.shiftTime=Math.max(0,(state.shiftTime||0)-dt)
 const reverse=throttle<0||(!throttle&&speed<-.12)
 if(!reverse&&!state.shiftTime){
  while(gear<tune.ratios.length&&rpmAtInput*tune.ratios[gear-1]>tune.shiftUp)gear++
  while(gear>1&&rpmAtInput*tune.ratios[gear-1]<tune.shiftDown&&rpmAtInput*tune.ratios[gear-2]<tune.shiftUp)gear--
  if(state.gear&&state.gear!==gear)state.shiftTime=tune.shiftDelay
 }
 state.gear=gear
 const ratio=reverse?tune.reverseRatio:tune.ratios[gear-1]
 const launch=Math.max(0,1-Math.abs(speed)/6)
 const idle=tune.idleRPM+Math.abs(throttle)*launch*tune.redline*.27
 state.rpm=Math.min(tune.redline,Math.max(idle,rpmAtInput*ratio))
 const peakRpm=Math.min(tune.redline*.72,tune.power*30/(Math.PI*tune.torqueNm))
 const torque=Math.min(tune.torqueNm*(.8+.2*Math.min(1,state.rpm/Math.max(1,peakRpm))),
   tune.power*30/(Math.PI*state.rpm))
 const limiter=clip((tune.redline-rpmAtInput*ratio)/150,0,1)
 // Optional traction control caps wheel force before the shift torque cut.
 const force=torque*ratio*tune.finalDrive*tune.efficiency/tune.wheelRadius
 return Math.min(force,tune.maxDriveForce??Infinity)*limiter*(state.shiftTime?.3:1)
}

// Numeric map values distinguish road and unpaved ground. Named surfaces are also
// accepted by the replay harness and maps with material information.
const vehicleSurfaces={dry:[1,1],wet:[.75,1.15],gravel:[.65,2.4],grass:[.50,3.5],ice:[.18,1]}
function axleSurface(state,material,wet,dt){
 const profile=vehicleSurfaces[material]||(material===1?vehicleSurfaces.dry:vehicleSurfaces.grass)
 const grip=profile[0]*(material===1?1-wet*.25:1)
 const rolling=profile[1]*(material===1?1+wet*.15:1)
 const dry=material===1?(1-wet)**2:material==='dry'?1:0
 const blend=1-Math.exp(-dt*20)
 state.dry=(state.dry??dry)+(dry-(state.dry??dry))*blend
 state.grip=(state.grip??grip)+(grip-(state.grip??grip))*blend
 state.rolling=(state.rolling??rolling)+(rolling-(state.rolling??rolling))*blend
 state.surface=material===1?(wet?'wet':'dry'):material===0?'grass':material
}

// Forces are in the wheel frame, in N. The game's arcade grip scale preserves
// short city stops and high-speed lane changes. Both forces share one limit.
function solveAxle(out,tune,front,longitudinal,lateral,load,request,lock,scale,dt){
 const peak=front?tune.peakMu:tune.rearPeakMu
 const slide=front?tune.slidingMu:tune.rearSlidingMu
 const angle=Math.atan2(lateral,Math.max(3,Math.abs(longitudinal)))
 const x=Math.abs(angle)
 const mu=x<=tune.peakSlip?peak:slide+(peak-slide)*Math.exp((tune.peakSlip-x)/tune.falloff)
 const capacity=load*out.grip*scale
 const limit=capacity*(mu+(slide-mu)*lock)
 const curve=Math.sin(Math.min(1,x/tune.peakSlip)*Math.PI/2)
 const rollingForce=-Math.sign(lateral)*capacity*mu*curve
 const slipSpeed=Math.max(1,Math.hypot(longitudinal,lateral))
 const slidingForce=Math.min(limit,Math.abs(request))
 const lockedForce=-slidingForce*lateral/slipSpeed
 const bound=Math.abs(lateral)*load/(9.81*dt)
 const fy=clip(rollingForce+(lockedForce-rollingForce)*lock,-bound,bound)
 const fx=request*(1-lock)-lock*slidingForce*longitudinal/slipSpeed
 const requested=Math.hypot(fx,fy)
 const factor=Math.min(1,limit/Math.max(requested,1e-8))
 out.fx=fx*factor
 out.fy=fy*factor
 out.fz=load
 out.slip=angle
 out.limit=limit
 out.usage=limit?Math.min(1,requested/limit):0
 out.saturation=1-factor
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
const arcade={gripAssist:7,steerKick:1}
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
function step(dt, tiltTurn=0,b=car){
 let {x,y,a,v}=b,dx=Math.cos(a),dy=Math.sin(a),ground=surface(x,y),road=ground===1||ground==="dry"||ground==="wet"||ground==="ice"
 const terrainHeight=typeof activePNVZ!=='undefined'&&activePNVZ?activePNVZ.height:elev
 let grade=(terrainHeight(x+dx*10,y+dy*10)-terrainHeight(x-dx*10,y-dy*10))/20
 let gas=+(keys.KeyW||keys.ArrowUp||0)- +(keys.KeyS||keys.ArrowDown||0)
 const left=keys.KeyA||keys.ArrowLeft, right=keys.KeyD||keys.ArrowRight
 const turn=left||right ? Number(!!right)-Number(!!left) : tiltTurn
 // Yield warnings are advisory. Pedals always belong to the driver.
 const wet=clip(Math.max(env.wet,env.water*.8),0,1)
 const tune=b.handling||handling297
 const frontWheelDrive=tune.layout==='fwd'
 let brake=gas*v<-.12,hand=keys.Space
 const handBrakeRamp=tune.handBrakeRamp,lever=hand?1:0
 const pressure=handBrakeRamp
  ?lever+((b.handBrakePressure||0)-lever)*Math.exp(-dt/(handBrakeRamp*(hand?1:1.5)))
  :lever
 b.handBrakePressure=pressure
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
 const driveShare=1-pressure*(1-tune.handBrakeDrive)
 const target=brake||!driveShare?0:gas
 const throttleRate=tune.ratios?360:16
 b.throttle=target?target+(Math.sign(b.throttle)===target?b.throttle-target:-target)*Math.exp(-dt*throttleRate):0
 const engine=tune.ratios?gearedForce(tune,b,v,b.throttle,dt):
  Math.min(tune.force,tune.power*tune.efficiency/Math.max(1,Math.abs(v)))
 const speedLimit=target<0?8:tune.maxSpeed
 const limiter=clip((speedLimit-Math.abs(v))/.6,0,1)
 const drive=b.throttle*driveShare*limiter*(target<0?Math.min(engine,3.1*tune.mass):engine)
 // Hill start assist prevents small backward rolls from re-engaging the brake.
 const slope=9.81*grade/Math.hypot(1,grade)
 const assist=target*slope>0?clip(1-Math.abs(v)/2,0,1)*driveShare:0
 const speed=Math.abs(v),sliding=rearLocked&&speed>4

 // Single-track model. Blend parking geometry into axle forces at 4–8 m/s.
 const L=tune.wheelbase,front=tune.frontArm,rear=tune.rearArm
 const steerSpeed=tune.steerSpeed,speedSq=speed*speed
 // Keep the low-speed curve and allow a gentler steering reduction above 18 m/s.
 const highSpeedSq=Math.max(0,speedSq-18**2)
 const steerLimit=steerSpeed*Math.min(speedSq,18**2)+tune.steerSpeedHigh*highSpeedSq
 const steer=turn*tune.steerAngle/(1+steerLimit)
 const response=(!turn?19:b.steer*turn<0?15:9)*tune.steerRate
 const skid=clip(b.skid296||0,0,1)
 b.skid296=Math.max(0,skid-dt*.96)
 b.kick296=(b.kick296||0)*Math.exp(-dt*5)
 const blend=clip((speed-4)/4,0,1)
 // A handbrake slide leaves a short tail so the rear stays loose long enough to
 // be caught. It is driven only by the input, never by the car's own motion,
 // otherwise a small slide would feed back and grow without bound.
 const driftTail=Math.max(0,(b.drift||0)-dt*1.7)
 b.drift=handBrakeRamp?pressure*clip((speed-4)/3,0,1):sliding?1:driftTail
 // Lifting off mid-corner moves weight to the front and unloads the rear.
 const liftTarget=gas<=0&&!brake&&speed>8&&Math.abs(b.steer||0)>.15?1:0
 b.lift=(b.lift||0)+(liftTarget-(b.lift||0))*(1-Math.exp(-dt*(liftTarget?5:3)))
 const telemetry=b.telemetry??={front:{},rear:{}}
 const f=telemetry.front,r=telemetry.rear
 axleSurface(f,surface(x+dx*tune.frontMarker,y+dy*tune.frontMarker),wet,dt)
 axleSurface(r,surface(x+dx*tune.rearMarker,y+dy*tune.rearMarker),wet,dt)
 const surfaceGrip=(f.grip+r.grip)*.5
 b.spin296=(b.spin296||0)*Math.exp(-dt*(2.45+.9*surfaceGrip*tune.grip))
 const mass=tune.mass,weight=mass*9.81
 const transfer=mass*(b.ax||0)*tune.comHeightM/L
 const frontLoad=clip(tune.frontLoad-transfer,0,weight)
 const rearLoad=weight-frontLoad
 const baseScale=tune.grip*1.65*(1-.65*skid)
 const frontScale=baseScale*(1+(tune.dryLateralGrip-1)*f.dry)
 const rearBase=baseScale*(1+(tune.dryLateralGrip-1)*r.dry)
 // Rear-drive power slides reduce rear cornering reserve as drive demand rises.
 const powerSlide=tune.layout==='rwd'?clip(Math.abs(drive)/weight,0,.65):0
 const rearScale=rearBase*(1+(tune.dryRearGrip-1)*r.dry*(1-b.drift))*(1-.45*powerSlide)
 const bias=tune.driveBiasFront
 const brakeLimit=brake?weight*tune.brakeDecelG:0
 const brakeFront=brakeLimit*tune.brakeBiasFront
 const brakeRear=brakeLimit-brakeFront
 // Move unused rear braking effort to the front as the rear unloads.
 const reserve=tune.assists&&!rearLocked?Math.max(0,brakeRear-rearLoad*r.grip*rearScale*tune.rearPeakMu):0
 const handForce=pressure*mass*.9*r.grip*tune.grip*tune.handBrake*(frontWheelDrive&&target<0?.65:1)
 const steerDecay=1-Math.exp(-response*dt)
 b.steer+=(steer-b.steer)*steerDecay
 const cos=Math.cos(b.steer),sin=Math.sin(b.steer)
 const yaw=b.yaw||0
 const frontSide=b.side+front*yaw
 const frontSpeed=v*cos+frontSide*sin
 const rearSide=b.side-rear*yaw
 const brakeSign=Math.sign(v)
 solveAxle(f,tune,true,frontSpeed,frontSide*cos-v*sin,frontLoad,
   drive*bias-Math.sign(frontSpeed)*(brakeFront+reserve),0,frontScale,dt)
 solveAxle(r,tune,false,v,rearSide,rearLoad,
   drive*(1-bias)-brakeSign*(brakeRear-reserve+handForce),pressure,rearScale,dt)
 const frontX=f.fx*cos-f.fy*sin,frontY=f.fx*sin+f.fy*cos
 const rolling=tune.Crr*9.81*(f.rolling+r.rolling)*.5
 const drag=.5*1.225*tune.CdA*v*Math.abs(v)/mass
 const coast=gas||brake?0:.46*(1-pressure)
 const resistance=drag+slope*(1-assist)
 const rollingSpeed=v+((frontX+r.fx)/mass-resistance)*dt
 const decel=rolling+coast
 v=Math.sign(rollingSpeed)*Math.max(0,Math.abs(rollingSpeed)-decel*dt)
 if((brake||hand&&!target)&&v*b.v<=0)v=0
 if(b.burnout)v=0
 b.ax=(b.ax||0)+((v-b.v)/dt-(b.ax||0))*(1-Math.exp(-dt*10))
 // Estimate wheelspin from launch demand versus longitudinal adhesion.
 const launchLimit=weight*tune.grip*(bias*f.grip+(1-bias)*r.grip)*.81
 const wheelspin=clip((Math.abs(drive)-launchLimit)/weight,0,1)
 b.wheelspin=target&&(!rearLocked||frontWheelDrive)?wheelspin*Math.max(0,6-speed):0
 if(b.wheelspin>0)b.burnAngle=((b.burnAngle||0)+Math.sign(target)*b.wheelspin*28*dt)%(2*Math.PI)
 const arc=headingAssist(tune,b.drift,b.lift,1-.6*b.drift,b.steer)
 const slip=Math.atan2(b.side,Math.max(3,speed))
 const expected=v*Math.tan(b.steer)/L
 const correction=clip((expected-yaw)*.35,-.65,.65)*(1-b.drift)
 const recovery=tune.powerSlipDamping*f.dry*Math.max(0,b.throttle)*(1-b.drift)*(1-skid)
 const assistYaw=tune.assists?clip(slip*(arc.rate+recovery)+arc.kick+correction,-3,3):0
 const angular=(front*frontY-rear*r.fy)/tune.inertia-yaw*(.35+speed*.011)+assistYaw
 const parkingYaw=yaw+(expected-yaw)*(1-Math.exp(-18*dt))
 b.yaw=clip(parkingYaw*(1-blend)+(yaw+angular*dt)*blend,-2.1,2.1)
 const theta=(b.yaw+b.spin296)*dt,cs=Math.cos(theta),sn=Math.sin(theta)
 a+=theta
 const lateral=(frontY+r.fy)/mass
 const side=b.side+blend*lateral*dt
 b.side=side*cs-v*sn
 v+=blend*(v*(cs-1)+side*sn)
 b.side+=(rear*expected-b.side)*(1-blend)*(1-Math.exp(-18*dt*(1-.85*skid)))
 b.slip=Math.atan2(b.side,Math.max(.01,Math.abs(v)))
 const bodyResponse=1-Math.exp(-dt*8)
 b.roll=(b.roll||0)+(clip(-lateral*.002,-.06,.06)-(b.roll||0))*bodyResponse
 b.pitch=(b.pitch||0)+(clip(b.ax*.002,-.04,.04)-(b.pitch||0))*bodyResponse
 Object.assign(telemetry,{driveBiasFront:bias,assistYaw,brakeTransfer:reserve,ax:b.ax,ay:lateral})
 // A dragged rear axle smokes under the lever, or while it is still sliding after release.
 b.rearTireSlide=Math.abs(v)>1.2&&(rearLocked||b.drift>.45&&Math.abs(b.side-rear*b.yaw)>1)
 dx=Math.cos(a);dy=Math.sin(a)
 let u=x+(dx*v-dy*b.side)*dt,w=y+(dy*v+dx*b.side)*dt
 if(vehiclePoseBlocked(u,w,dx,dy,tune)){
  const impactSpeed=Math.hypot(v,b.side)
  glass301.bump(Math.abs(v))
  if(impactSpeed>1.6&&typeof roadSound==='function')roadSound(true,Math.min(1,impactSpeed/16),'wall')
  b.v=-v*.16;b.side=0;return
 }
 const hit=roadImpact46.contact(x,y,u,w,dx,dy,v,b.side,tune.lengthM/2,tune.widthM/2)
 if(hit){
  const impactSpeed=Math.hypot(v,b.side)
  glass301.bump(Math.abs(v))
  if(impactSpeed>1.6&&typeof roadSound==='function')roadSound(true,Math.min(1,impactSpeed/16),'prop')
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
 function contact(x,z,u,w,dx,dz,v,side,halfLength=2.11,halfWidth=.88){
  for(const list of [props,trees])for(const p of list){
   if(Math.abs(p.x-u)>halfLength+halfWidth+1||Math.abs(p.z-w)>halfLength+halfWidth+1||fallen.has(p.id))continue
   const [r,limit,retain,duration]=limits[p.kind]
   const f=(p.x-u)*dx+(p.z-w)*dz,l=(p.z-w)*dx-(p.x-u)*dz
   const a=f-Math.max(-halfLength,Math.min(halfLength,f)),b=l-Math.max(-halfWidth,Math.min(halfWidth,l))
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
