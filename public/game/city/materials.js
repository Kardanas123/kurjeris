const materials=[]
const roadColors=['#779455','#57585a','#bcb7aa','#c9c4b8','#d2b798','#956753','#bc6b60','#60626a']
const photos={}
function makeSurface(i){
 const tile=document.createElement('canvas');tile.width=tile.height=512
 const ctx=tile.getContext('2d',{willReadFrequently:true})
 let seed=3391+i,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 const source=[photos.grass_path_2,photos.asphalt_02,photos.pavement_02,photos.concrete_wall_004][i]
 if(i===0)grass18(ctx,source)
 else if(source){
 ctx.filter=['saturate(70%) brightness(112%)','brightness(110%)','brightness(120%)','brightness(122%)'][i]
 ctx.drawImage(source,0,0,512,512);ctx.filter='none'
 rect(0,0,512,512,['#839b53a8','#49474783','#cdc5b779','#b6ad9e98'][i])
 if(i===3)for(let k=0;k<512;k+=128){rect(k,0,1.8,512,'#78695477');rect(0,k,512,1.8,'#78695477')}
 }else{
 let palette=[
 ['#e1ccac','#e9d8bd','#dfc9aa','#eedfc3','#d2b798','#f3e5cd'],
 ['#aa7966','#956753','#b18a75','#bc9075'],
 ['#bc6b60','#c87665','#c47063','#c57967'],
 ['#60626a','#68696b','#63646a','#666869']][i-4]
 let w=[64,64,32,128][i-4],h=[64,32,32,128][i-4]
 rect(0,0,512,512,i==4?'#b8a58d':'#796e66')
 for(let y=0;y<512;y+=h)for(let x=(y/h%2&&i==5?-32:0);x<512;x+=w){
 rect(x,y,w-1,h-1,palette[Math.floor(rand()*palette.length)]);rect(x,y,w,1,'#ffffff2a')
 }
 ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.48;ctx.drawImage(photos.concrete_wall_004,0,0,512,512);ctx.globalAlpha=1
 // One bitmap upload instead of blending 32,000 individual draw calls.
 const grain=ctx.getImageData(0,0,512,512)
 for(let j=0;j<32000;j++){
   const offset=(rand()*262144|0)*4,delta=rand()<.5?-9:9
   for(let c=0;c<3;c++)grain.data[offset+c]+=delta
 }
 ctx.putImageData(grain,0,0)
 }
 return tile
}
async function prepareTextures35(pause){
await Promise.all(['grass_path_2','asphalt_02','pavement_02','concrete_wall_004'].map(async name=>{
 const url=photoData[name]
 const im=new Image();im.src=url;await im.decode();photos[name]=im;delete photoData[name]
})).then(async()=>{
 for(let i=0;i<8;i++){
 await pause()
 const tile=makeSurface(i)
 const tiles=[]
 for(let size=512;size>=8;size/=2){
 const sub=document.createElement('canvas');sub.width=sub.height=size
 const t=sub.getContext('2d',{willReadFrequently:true});t.imageSmoothingQuality='high';t.drawImage(tile,0,0,size,size)
 const pat=g.createPattern(sub,'repeat');pat.setTransform(new DOMMatrix().scale([16,10,6,5,4,4,6,10][i]/size));tiles.push(pat)
 }
 materials[i]=tiles
 }
 draw()
 if(typeof world!=='undefined')world?.invalidate()
}).catch(error=>console.warn('Road textures unavailable',error))
}
