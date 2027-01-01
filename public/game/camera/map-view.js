// Cache a little beyond each screen edge. While zooming, rescale the previous
// image immediately and draw the final vectors once the wheel has settled.
const cityPlan295=(()=>{
 const paper=document.createElement('canvas'),ctx=paper.getContext('2d',{alpha:false})
 let saved=null,timer,zooming=false
 function clear(){clearTimeout(timer);saved=null;zooming=false;paper.width=paper.height=1}
 function zoom(refresh){
  zooming=true;clearTimeout(timer)
  timer=setTimeout(()=>{zooming=false;refresh()},100)
 }
 function paint(){
  const pad=160,wide=W+2*pad,high=H+2*pad
  const ratio=Math.min(devicePixelRatio,1.35,Math.sqrt(4500000/(wide*high)))
  if(!saved||saved.w!==W||saved.h!==H||(!zooming&&(saved.z!==z||Math.abs(X-saved.x)*z>pad-2||Math.abs(Y-saved.y)*z>pad-2))){
   const w=Math.ceil(wide*ratio),h=Math.ceil(high*ratio)
   if(paper.width!==w||paper.height!==h){paper.width=w;paper.height=h}
   render(true,ctx,wide,high,ratio)
   saved={x:X,y:Y,z,w:W,h:H}
  }
  const scale=z/saved.z
  g.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)
  g.fillStyle='#eeeae1';g.fillRect(0,0,W,H)
  g.drawImage(paper,W/2+(saved.x-X)*z-wide*scale/2,H/2+(saved.y-Y)*z-high*scale/2,wide*scale,high*scale)
 }
 return {paint,clear,zoom}
})()
