const test=require('node:test')
const assert=require('node:assert/strict')
const {courierRouter,courierNavigation}=require('../../public/game/orders/navigation.js')

const roads=[
 {p:[[0,0],[100,0]],n:'A'},
 {p:[[100,0],[100,100]],n:'B'},
 {p:[[0,0],[0,100],[100,100]],n:'C'}
]

test('routing projects onto streets and respects both one-way directions',()=>{
 for(const direction of [1,-1]){
  const route=courierRouter([{...roads[0],direction},...roads.slice(1)])
  const a={x:20,y:3},b={x:80,y:-2}
  const [from,to]=direction===1?[a,b]:[b,a]
  assert.equal(route(from,to)[0].left,60)
  assert.equal(route(to,from)[0].left,340)
 }
})

test('guidance tracks progress, reroutes after a missed turn and switches targets',()=>{
 const nav=courierNavigation(roads)
 function guide(x,y){
  nav.update({x,y})
  return nav.guidance({x,y})
 }
 nav.setTarget({x:100,y:100})
 assert.deepEqual(guide(20,0),{meters:180,symbol:'↱',label:'Už 80 m į dešinę',street:'B'})
 assert.equal(guide(80,0).meters,120)
 assert.equal(guide(0,40).meters,160)
 assert.equal(guide(0,40).symbol,'↰')
 assert.equal(guide(100,95).symbol,'✓')
 nav.setTarget({x:100,y:0})
 assert.equal(guide(100,95).meters,95)
 nav.setTarget(null)
 nav.draw({},null,1)
})

test('disconnected roads use a clearly labelled direct distance',()=>{
 const nav=courierNavigation([...roads,{p:[[200,0],[300,0]]}])
 nav.setTarget({x:250,y:0})
 nav.update({x:0,y:0})
 assert.equal(nav.guidance({x:0,y:0}).label,'Iki tikslo tiesiai')
})

test('each pickup has a driving route from the city spawn',()=>{
 const route=courierRouter(require('../../server/data/roads.json').roads)
 for(const target of require('../../server/orders/venues.json').pickups){
  const path=route({x:1814,y:832},target)
  assert.ok(path?.length>1,target.name)
  assert.equal(path.at(-1).left,0)
 }
})
