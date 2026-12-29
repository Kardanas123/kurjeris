// Pavement traced from the supplied street-level and aerial references.
const autoservisasSurfaces = [
 ["parking",[[1778,838],[1785,827],[1818,803],[1829,800],[1841,811],[1859,805],[1834.2,821.5],
  [1839.1,827.7],[1806.6,851.9],[1798,861],[1786,851]],{"markings":"no"}],
 ["parking",[[1746,859],[1762,847],[1773,849],[1768,860],[1743.1,889.2],[1730,884],[1719,881]],{"markings":"no"}],
 ["parking",[[1714,888],[1727,895],[1725.9,909.8],[1736,923],[1727,931],[1713,917],[1709,897]],{"markings":"no"}],
 ["parking",[[1919,804],[1926,800],[1944,820],[1974,852],[1967,861],[1959,873],
  [1950.7,866],[1958.3,859],[1917.1,814.1]],{"markings":"no"}],
 ["parking",[[1852,910],[1878.1,887.9],[1898,868],[1919,852],[1937,874],[1919,908],
  [1925,926],[1908,942],[1875,942]],{"markings":"no"}],
 ["yard_paving",[[1779,838],[1789,845],[1783,850],[1773,842]],{}],
 ["yard_paving",[[1733,872],[1767,847],[1768.3,848.7],[1734.3,873.7]],{}]
]

const autoservisasGrass = [
 [[1790.5,826.6],[1822.4,803.1],[1827,803.9],[1794,828.7]],
 [[1831,797],[1872,766.5],[1888.5,783],[1863.5,802],[1842,807]],
 [[1925.1,797.9],[1947.6,822.1],[1942.9,825.7],[1921.3,803.2]]
]

const autoservisasUnmarkedLots = new Set(['1791.5,859.9','1717.4,883.4','1969.8,851.2'])

const autoservisasParkedBays = [
 [1792,838,.93],[1799,833,.93],[1818,829,-.64],[1827,821,.93],[1836,813,.93],
 [1738,874,-.64],[1743,870,-.64],[1751,866,-.64],[1760,861,-.64],[1718,908,2.52],
 [1935,816,.83],[1940,822,.83],[1951,834,.83],[1961,846,.83],
 [1905,868,.84],[1910,864,.84],[1916,860,.84],[1907,886,-.72],[1912,882,-.72],
].map(([x,z,angle],i)=>({x,z,angle,i:i%5,v:0,empty:i===3||i===13}))

function autoservisasScenery(){
 return Object.entries(autoservisasData).filter(([key])=>key.startsWith('@')).map(([autoservisas,data])=>{
  const vertices=data[2]
  let a=Infinity,b=Infinity,d=-Infinity,e=-Infinity
  for(let i=0;i<vertices.length;i+=3){
   const x=vertices[i]+1800,z=vertices[i+2]+850
   a=Math.min(a,x);b=Math.min(b,z);d=Math.max(d,x);e=Math.max(e,z)
  }
  return {autoservisas,a,b,d,e}
 })
}

function autoservisasModel(T,data,height,material){
 const [[x,z],follow,coords,colors,indices]=data
 const positions=new Float32Array(coords.length),rgb=new Float32Array(coords.length)
 const tints=new Map()
 const ground=height(x,z)
 for(let i=0;i<positions.length;i+=3){
  const u=coords[i]+1800,v=coords[i+2]+850,color=colors[i/3]
  if(!tints.has(color))tints.set(color,new T.Color(color))
  positions[i]=u
  positions[i+1]=coords[i+1]+(follow?height(u,v):ground)
  positions[i+2]=v
  tints.get(color).toArray(rgb,i)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
 geometry.setIndex(indices)
 const mesh=new T.Mesh(geometry,material)
 mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
