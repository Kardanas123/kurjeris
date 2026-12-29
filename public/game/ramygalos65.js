// OSM building outlines from the city data. Keys use the first vertex in game metres.
// Five floors and renovation: https://www.realu.lt/realu161041
// The facade colors, entrance count and exact window rhythm are modeled estimates.
const ramygalos65Footprint = '334,1207.5' // OSM way 239717423
const ramygalos65Neighbours = new Set([
 '261.7,1056.1', '309,1040.1', '354.8,1026.8', // Ramygalos g. 59, 61, 63
 '377.1,1260.4', '424.5,1246.1', '473.9,1231.8', // Blocks beyond the south courtyard
])

const ramygalos65Sections = 5
// Existing driveways and through paths are already in city.js. These local
// surfaces follow ORT10LT; the doorway connections use the modeled positions.
const ramygalos65Paths = (() => {
 const [x,z]=[330.4,1194.5],dx=89.4,dz=-24.2
 const length=Math.hypot(dx,dz)
 const point=(fraction,offset)=>[x+dx*fraction+dz*offset/length,z+dz*fraction-dx*offset/length]
 const paths=[
  ['p','',[[320,1199.4],point(0,2.4),point(1,2.4),[425.9,1179.6]]],
 ]
 for(let i=0;i<ramygalos65Sections;i++){
  const fraction=(i+.5)/ramygalos65Sections
  paths.push(['p','',[point(fraction,2.4),point(fraction,.2)]])
 }
 return paths
})()

const ramygalos65YardSurfaces = [
 ['parking',[[331.8,1183.2],[337.3,1178.4],[343.8,1176.3],[347.1,1175.7],
  [348.4,1178.7],[336,1183.5]],{markings:'no'}],
 ['parking',[[357.3,1174.6],[360.2,1169.9],[370.3,1165.8],[383.4,1162.7],
  [387,1164.8],[384.7,1166.3],[373,1170.3],[362,1174]],{markings:'no'}],
 ['parking',[[387.6,1247],[386.3,1240.9],[398.6,1236.6],[410.9,1232.2],
  [415.6,1234],[417,1240.1],[402.2,1245.5],[392,1248.5]],{markings:'no'}],
 ['yard_paving',[[371,1211.7],[385.8,1207.5],[389.1,1219.9],[373.7,1224.1]],{}],
]

// Representative cars within the pockets visible from above.
const ramygalos65ParkedBays = [
 [340.3,1179.4,.51], [363.8,1170.2,.36], [373,1167.3,.36],
 [391.5,1244,.3], [399,1241.6,.3], [410.3,1237.2,.3],
].map(([x,z,angle],i)=>({x,z,angle,i:i%5,v:0,empty:i===1||i===4}))

function ramygalos65Model(T, outline, height, material, profile){
 const corners=outline.slice(0,-1).map(([x,z])=>new T.Vector2(x,z))
 if(corners.length!==4)return null
 const centre=corners.reduce((sum,point)=>sum.add(point),new T.Vector2()).multiplyScalar(.25)
 // The original building's entry side is edge 1. Generated walking links
 // and doors share the same ordered edge and evenly spaced entrance centres.
 const front=profile?.front??1
 const start=corners[front],end=corners[(front+1)%4]
 const length=start.distanceTo(end)
 const along=end.clone().sub(start).normalize()
 const inward=new T.Vector2(-along.y,along.x)
 if(centre.clone().sub(start).dot(inward)<0)inward.negate()
 const depth=Math.max(...corners.map(p=>p.clone().sub(start).dot(inward)))
 const flip=along.x*inward.y-along.y*inward.x>0
 const ground=height(centre.x,centre.y)
 const plinth=Math.min(...corners.map(p=>height(p.x,p.y)))-.35-ground
 const levels=5, roof=profile?.height??15, floor=(roof-.75)/levels
 const data=[],colors=[]
 const palette={
  wall:0xe5dfcf, base:0x555b60, inset:0xa8a298, joint:0xbdb7a9,
  frame:0xebeae2, glass:0x2e414b, lightGlass:0x52636b,
  screen:0x7d8485, metal:0x565c62, roof:0x555963, door:0x384750,
 }
 if(profile){
  const variant=Math.abs(Math.round(centre.x*7+centre.y*11))%4
  palette.wall=[0xe6ddce,0xe8e5d7,0xccc8be,0xe3cead][variant]
  palette.inset=[0xb08063,0x8c999d,0x928779,0xa27b56][variant]
 }
 const tint=Object.fromEntries(Object.entries(palette).map(([name,value])=>[name,new T.Color(value)]))
 function quad(a,b,c,d,material){
  const color=tint[material]
  for(const [u,y,v] of flip?[a,c,b,a,d,c]:[a,b,c,a,c,d]){
   data.push(start.x+along.x*u+inward.x*v,ground+y,start.y+along.y*u+inward.y*v)
   colors.push(color.r,color.g,color.b)
  }
 }
 function box(x0,y0,z0,x1,y1,z1,material){
  const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y1,z0],d=[x0,y1,z0]
  const e=[x0,y0,z1],f=[x1,y0,z1],g=[x1,y1,z1],h=[x0,y1,z1]
  quad(a,b,c,d,material);quad(f,e,h,g,material)
  quad(e,a,d,h,material);quad(b,f,g,c,material)
  quad(d,c,g,h,material);quad(e,f,b,a,material)
 }
 box(0,plinth,0,length,.75,depth,'base')
 box(0,.75,0,length,roof,depth,'wall')
 box(0,roof,0,length,roof+.05,depth,'roof')
 for(const v of [0,depth-.2])box(0,roof,v,length,roof+.42,v+.2,'metal')
 for(const u of [0,length-.2])box(u,roof,0,u+.2,roof+.42,depth,'metal')
 // Long elevations have separate window and enclosed balcony volumes.
 const sections=profile?.sections??ramygalos65Sections,section=length/sections
 for(const courtyard of [true,false]){
  const face=courtyard?0:depth, out=courtyard?-1:1
  function panel(x0,y0,x1,y1,offset,color,thickness=.025){
   const a=face+out*offset,b=a+out*thickness
   if(profile&&thickness<.05){
    const left=courtyard?x0:x1,right=courtyard?x1:x0
    quad([left,y0,b],[right,y0,b],[right,y1,b],[left,y1,b],color)
   }else box(x0,y0,Math.min(a,b),x1,y1,Math.max(a,b),color)
  }
  function windowAt(x,y,w,h,offset,glass){
   panel(x-w/2,y,x+w/2,y+h,offset,'frame')
   panel(x-w/2+.065,y+.07,x+w/2-.065,y+h-.07,offset+.029,glass)
   panel(x-.025,y+.06,x+.025,y+h-.06,offset+.058,'frame')
  }
  for(let i=0;i<sections;i++){
   const centreX=(i+.5)*section
   if(i)panel(i*section-.016,.75,i*section+.016,roof,.008,'joint')
   if(courtyard){
    panel(centreX-1.17,.72,centreX+1.17,roof,.02,'inset')
    const entryGround=height(start.x+along.x*centreX,start.y+along.y*centreX)-ground
    panel(centreX-1.15,entryGround,centreX+1.15,entryGround+2.42,0,'metal',.12)
    panel(centreX-.67,entryGround+.09,centreX+.67,entryGround+2.12,.13,'door')
    panel(centreX-1.29,entryGround+2.48,centreX+1.29,entryGround+2.67,.04,'metal',1.25)
    panel(centreX-1.03,entryGround+.02,centreX+1.03,entryGround+.16,.12,'base',.8)
   }
   for(let j=0;j<levels;j++){
    const y=.75+j*floor
    if(courtyard&&j)windowAt(centreX,y+.37,.85,1.4,.06,'lightGlass')
    for(const ratio of [-.38,-.16,.16,.38]){
     const x=centreX+ratio*section
     const balcony=Math.abs(ratio)===.38&&(!courtyard||i%2===0)&&j>0
     const glass=(i+j+(ratio>0?1:0))%3?'glass':'lightGlass'
     if(balcony){
      panel(x-1.4,y+.2,x+1.4,y+2.37,.02,'screen',.86)
      panel(x-1.47,y+.2,x+1.47,y+.37,.02,'metal',.94)
      windowAt(x,y+.98,2.67,1.27,.89,glass)
     }else windowAt(x,y+.88,1.62,1.32,.022,glass)
    }
   }
  }
 }
 // The aerial view shows paired upstands along the flat roof.
 for(let i=0;i<sections;i++){
  const u=(i+.5)*section
  for(const [offset,v] of [[-2.7,.32],[.55,.65],[3.1,.42]]){
   box(u+offset-.38,roof,v*depth-.31,u+offset+.38,roof+.61,v*depth+.31,'screen')
   box(u+offset-.45,roof+.61,v*depth-.37,u+offset+.45,roof+.71,v*depth+.37,'metal')
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(data,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 const mesh=new T.Mesh(geometry,material)
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
