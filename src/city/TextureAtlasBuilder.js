// A single shared page for the four 1K sheets and the 512px metal sheet.
// UVs are in real modules. The shader wraps each region independently.
function TextureAtlasBuilder(T){
 const page=()=>{const c=document.createElement('canvas');c.width=2048;c.height=2560;return c.getContext('2d')}
 const [d,r,b]=[page(),page(),page()],all=[d,r,b]
 const regions={}
 function region(key,x,y,w,h){
  regions[key]=[(x+10)/2048,1-(y+h-10)/2560,(w-20)/2048,(h-20)/2560]
  for(const g of all)g.setTransform(w/256,0,0,h/256,x,y)
 }
 function rect(x,y,w,h,color,rough=198,relief=130){
  for(const [g,c] of [[d,color],[r,rough],[b,relief]]){
   g.fillStyle=typeof c==='number'?'rgb('+[c,c,c]+')':c;g.fillRect(x,y,w,h)
  }
 }
 let seed=341
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function pane(x,y,w,h,n){
  rect(x-3,y-3,w+6,h+9,'#75746d',193,78)
  rect(x,y,w,h,'#e1e4df',125,156)
  for(let i=0;i<n;i++){
   const a=x+i*w/n+3,m=w/n-6
   const shade=d.createLinearGradient(0,y,0,y+h)
   shade.addColorStop(0,'#253847');shade.addColorStop(.55,'#78929b');shade.addColorStop(1,'#384855')
   rect(a,y+4,m,h-8,shade,48,88)
   rect(a,y+5,m*.21,h-10,'#ffffff28',65,90)
   rect(a,y+h*.32,m,2,'#acb8b8',115,140)
  }
  rect(x-4,y+h,w+8,4,'#edf0e7',152,177)
 }
 for(let i=0;i<4;i++){
  region(['atlas_apartments','balcony','stairs','plaster'][i],i%2*512,Math.floor(i/2)*512,512,512)
  rect(0,0,256,256,'#e5e3dd');rect(0,0,256,3,'#b4b1a9',221,88);rect(0,0,2,256,'#b9b6b1',218,94)
  if(i===1){
   rect(10,11,236,233,'#656970',209,77);pane(17,21,222,140,5)
   rect(15,167,226,66,'#bcb8ac',185,149)
   for(let j=20;j<240;j+=9)rect(j,167,2,66,'#928f88',183,115)
   rect(7,233,242,9,'#efeee7',202,185)
  }else if(i===2){rect(74,0,108,256,'#9b9d98');pane(92,23,72,197,2)}
  else pane(49,52,158,124,3)
 }
 function shop(){
  rect(0,0,256,256,'#b5b4ac');pane(2,65,252,174,4)
  for(let y=107;y<220;y+=31){
   for(let x=10;x<248;x+=8)rect(x,y-rand()*8,6,9,['#99755c','#7a9a94','#8e6e5f'][Math.floor(rand()*3)],65,91)
   rect(6,y+9,244,4,'#283840',51,89)
  }
  rect(8,77,240,4,'#fff5cd',41,93);pane(84,92,88,157,2)
  rect(0,0,256,58,'#deded9');rect(0,53,256,8,'#465057',137,166)
  for(let x=0;x<256;x+=64)rect(x,0,2,54,'#9d9c97',155,106)
 }
 region('atlas_retail',1024,0,1024,1024);shop()
 for(let i=0;i<4;i++){
  region(['atlas_oldtown','stucco','cafe','house'][i],i%2*512,1024+Math.floor(i/2)*512,512,512)
  rect(0,0,256,256,i===0?'#d8b8a0':'#eddfc7')
  if(!i)for(let y=0;y<256;y+=8)for(let x=0;x<256;x+=16){
   const a=x+(y%16?8:0);rect(a,y,Math.min(15,256-a),7,rand()<.5?'#aa5541':'#ba6850',212,157)
  }
  if(i===2){shop();rect(0,20,256,42,'#485a50');rect(0,59,256,4,'#b18f5b')}
  else{pane(26,41,78,155,2);pane(152,41,78,155,2);rect(0,8,256,8,'#f8ebd9',181,178)}
 }
 for(let i=0;i<4;i++){
  region(['atlas_roofs','tiles','seam','pavers'][i],1024+i%2*512,1024+Math.floor(i/2)*512,512,512)
  rect(0,0,256,256,['#52565b','#a84e36','#52615e','#bcb7aa'][i])
  if(!i){
   rect(0,0,256,256,'#515459',235,130)
   for(let j=0;j<1100;j++)rect(rand()*250,rand()*250,4,4,rand()<.5?'#5c6066':'#474b50',235,130)
   for(let x=14;x<256;x+=57)rect(x,0,1.5,256,'#3f4245',235,130)
  }
  else{
   for(let x=0;x<256;x+=[0,16,32,64][i])rect(x,0,3,256,['','#cf7551','#738580','#97948d'][i],i===2?85:201,183)
   if(i!==2)for(let y=0;y<256;y+=i===1?22:64)rect(0,y,256,3,i===1?'#763925':'#98968e',210,84)
  }
 }
 region('atlas_industrial',0,2048,512,512)
 rect(0,0,256,256,'#c9cecb',96)
 for(let x=0;x<256;x+=8)rect(x,0,3,256,'#949e9c',98,176)
 rect(23,39,210,217,'#465152',133,85)
 for(let y=49;y<255;y+=11)rect(32,y,192,9,'#acb5b9',102,117)
 for(const g of all)g.resetTransform()
 const maps=all.map((g,i)=>{
  const m=new T.CanvasTexture(g.canvas);if(!i)m.colorSpace=T.SRGBColorSpace
  m.anisotropy=2;return m
 })
 const driver={value:new T.Vector3()}
 function material(){
  const m=new T.MeshStandardMaterial({map:maps[0],roughnessMap:maps[1],bumpMap:maps[2],bumpScale:.035,side:T.DoubleSide,vertexColors:true})
  m.onBeforeCompile=s=>{
   s.uniforms.cityDriver=driver
   s.vertexShader='attribute vec4 region;varying vec4 page;varying vec3 cityPos;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npage=region;cityPos=position;')
   s.fragmentShader=`varying vec4 page;varying vec3 cityPos;uniform vec3 cityDriver;
    vec4 citySample(sampler2D tex,vec2 coord){
     vec2 st=page.xy+fract(coord)*page.zw;
     #if __VERSION__ >= 300
      return textureGrad(tex,st,dFdx(coord)*page.zw,dFdy(coord)*page.zw);
     #else
      return texture2D(tex,st);
     #endif
    }
   `+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    vec3 ray=cityDriver-cameraPosition;
    float along=dot(cityPos-cameraPosition,ray)/max(.001,dot(ray,ray));
    if(along>0.&&along<1.08){
     float gap=length(cityPos-cameraPosition-along*ray);
     if(gap<3.6&&mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),5.)>0.)discard;
    }`)
   for(const key of ['map_fragment','roughnessmap_fragment','bumpmap_pars_fragment']){
    s.fragmentShader=s.fragmentShader.replace('#include <'+key+'>',T.ShaderChunk[key].replaceAll('texture2D(', 'citySample('))
   }
  }
  return m
 }
 return {regions,driver,walls:material(),roof:material()}
}
