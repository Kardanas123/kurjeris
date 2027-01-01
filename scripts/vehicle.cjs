// Offline authoring and repeatable driving measurements on a level road.
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const {vehicleConfig, vehicleDefinitions, readWheelMarkers, checkWheelMarkers} = require('../public/game/vehicles/vehicle-data.js')
const game = path.resolve(__dirname, '../public/game')
const physics = fs.readFileSync(path.join(game, 'vehicles', 'physics.js'), 'utf8')

function inspectModel(modelRef) {
  if (!/^[\w-]+\.glb$/.test(modelRef)) throw Error('Expected a GLB filename under public/game/models')
  const bytes = fs.readFileSync(path.join(game, 'models', modelRef))
  if (bytes.toString('ascii', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2) throw Error('Invalid GLB')
  const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
  const body = doc.nodes.find(n => n.name === 'Body')
  if (!body || doc.nodes.some(n => n.matrix || n.scale?.some(s => s !== 1))) throw Error('Expected unscaled Body and wheels')
  const markers = readWheelMarkers(doc.nodes)
  for (const node of doc.nodes.filter(n => n.name?.startsWith('Wheel_'))) {
    const primitive = doc.meshes[node.mesh].primitives[0]
    const positions = doc.accessors[primitive.attributes.POSITION]
    const radius = (positions.max[1] - positions.min[1]) / 2
    if (Math.abs(radius - markers.radius) > .02) throw Error('Wheel radius does not match hub height')
  }
  return {markers, nodes:doc.nodes}
}

function resolveVehicle(definition) {
  if (definition.modelRef?.startsWith('builtin:')) return vehicleConfig(definition)
  const {markers, nodes} = inspectModel(definition.modelRef)
  const resolved = vehicleConfig({markers, ...definition})
  checkWheelMarkers(resolved, nodes)
  return resolved
}

function simulator(handling, surface = () => 1) {
  const car = {x:0, y:0, a:0, v:0, side:0, steer:0, dist:0, handling}
  const keys = {}
  const context = {car, keys, env:{wet:0,water:0}, surface, elev:()=>0, glass301:{bump(){}},
    clip:(value,min,max)=>Math.max(min,Math.min(max,value))}
  const {step,advanceVehicle} = vm.runInNewContext(physics+'\n;({step,advanceVehicle})',context)
  return {car, keys, step, advanceVehicle}
}

function benchmark(handling) {
  const {step,car,keys} = simulator(handling)
  keys.KeyW=1
  let launch=null
  for(let i=1;i<=120*75;i++){
    step(1/120)
    if(launch===null && car.v>=100/3.6) launch=i/120
  }
  const brake=simulator(handling)
  brake.car.v=100/3.6
  brake.keys.KeyS=1
  for(let i=0;i<1200 && brake.car.v>0;i++) brake.step(1/120)
  const turn=simulator(handling)
  turn.car.v=150/3.6
  turn.car.throttle=1
  turn.keys.KeyD=turn.keys.KeyW=1
  for(let i=0;i<60;i++) turn.step(1/120)
  const round=value=>Number(value.toFixed(2))
  return {id:handling.id, secondsTo100:launch===null?null:round(launch), kmhAfter75s:round(car.v*3.6),
    stop100m:brake.car.v===0?round(brake.car.dist):null, lateral150mAfterHalfSecond:round(turn.car.y)}
}

if (require.main === module) {
  const input=process.argv[2]
  const definitions=input?[JSON.parse(fs.readFileSync(input,'utf8'))]:vehicleDefinitions
  const results=definitions.map(definition=>{
    const config=resolveVehicle(definition)
    const result=benchmark(config)
    if(!input)return result
    const markers={front:config.frontMarker,rear:config.rearMarker,track:config.trackWidthM,radius:config.wheelRadius}
    return {definition:{...definition,markers}, config, result}
  })
  console.log(JSON.stringify(input?results[0]:results,null,2))
}
module.exports={resolveVehicle,simulator,benchmark}
