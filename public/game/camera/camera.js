let aim=0,previousSpeed=0,loadShift=0
function resetCam(){
 onFoot.reset();mouseCamera.reset()
 aim=follow=car.a;previousSpeed=camSpeed=Math.abs(car.v);loadShift=0;X=car.x;Y=car.y
}
function trail(dt){
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),blend=t=>-Math.expm1(-dt/t)
 const speed=Math.abs(car.v),acc=(speed-previousSpeed)/Math.max(.008,dt)
 previousSpeed=speed
 camSpeed+=(speed-camSpeed)*blend(.65)
 loadShift+=(clip(acc/4,-1,1)-loadShift)*blend(.33)
 aim+=wrap(car.a-aim)*blend(.12)
 follow+=wrap(aim-follow)*blend(.25)
 follow=car.a-clip(wrap(car.a-follow),-.72,.72)
 const fast=1-Math.exp(-camSpeed/15)
 azimuth=-Math.PI/2-follow
 look295(dt,fast)
}
