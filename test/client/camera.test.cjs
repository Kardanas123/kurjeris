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
