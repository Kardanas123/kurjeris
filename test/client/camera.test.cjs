const test=require('node:test'),assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
test('right drag keeps chase height, and restores follow camera',()=>{
 const handlers={}
 const ctx={window:{addEventListener:(k,fn)=>handlers[k]=fn},document:{addEventListener(){}},
  driving:true,tour:false,entry:{},panels:{},car:{v:0,x:0,y:0},follow:0,loadShift:0,
  $:()=>({}),clip:(x,a,b)=>Math.max(a,Math.min(x,b))}
 const code=fs.readFileSync(path.join(__dirname,'../../public/game/camera/vehicle-view.js'),'utf8')
 const tick=vm.runInNewContext(code.split('function wind295')[0]+';()=>{azimuth=0;look295(1/60,0)}',ctx)
 handlers.pointerdown({button:2,clientX:0,clientY:0,target:{},preventDefault(){}})
 handlers.pointermove({buttons:2,clientX:1200,clientY:-750})
 tick()
 assert.ok(ctx.azimuth< -2*Math.PI&&ctx.tilt===20&&ctx.range===36)
 handlers.pointerup()
 for(let n=0;n<160;n++)tick()
 assert.ok(Math.abs(ctx.azimuth)<.001&&Math.abs(ctx.tilt-42)<.01)
 assert.equal(ctx.range,36)
})

test('only right drag lowers the driving camera and release restores the automatic angle',()=>{
 const handlers={}
 const ctx={window:{addEventListener:(k,fn)=>handlers[k]=fn},driving:true,tour:false,
  entry:{},panels:{},car:{v:0,x:0,y:0},follow:0,loadShift:0,azimuth:0,
  $:()=>({}),clip:(x,a,b)=>Math.max(a,Math.min(x,b))}
 const code=fs.readFileSync(path.join(__dirname,'../../public/game/camera/vehicle-view.js'),'utf8')
 const tick=vm.runInNewContext(code+';look295',ctx)
 const settle=()=>{for(let n=0;n<240;n++)tick(1/60,1-Math.exp(-ctx.car.v/15))}
 assert.equal(handlers.wheel,undefined)
 const drag=button=>{
  handlers.pointerdown({button,clientX:0,clientY:0,target:{},preventDefault(){}})
  handlers.pointermove({buttons:button===2?2:1,clientX:0,clientY:900})
  settle()
 }
 drag(0)
 assert.equal(ctx.tilt,42)
 drag(2)
 assert.equal(ctx.tilt,48.6)
 handlers.pointerup()
 ctx.car.v=25
 settle()
 assert.ok(ctx.tilt>60&&ctx.tilt<62&&ctx.X>10)
 const normal=ctx.tilt
 drag(2)
 assert.ok(Math.abs(ctx.tilt-normal-(65-normal)*1.1)<.001)
 handlers.pointerup()
 settle()
 assert.ok(Math.abs(ctx.tilt-normal)<.01)
})
