function light331(day,wet,twilight,flash){
 const storm=env.storm
 const opacity=clip(flash*(.28+storm*.16),0,.42)
 if(light331.last!==opacity){$('bolt331').style.opacity=opacity;light331.last=opacity}
}
function dash331(b){
 const speed=Math.abs(b.v)*3.6
 const gear=b.v<-.2?'R':speed<1?'P':b.handling===silasHandling?String(b.gear||1):'D'
 if($('gear331').textContent!==gear)$('gear331').textContent=gear
 $('bar331').style.transform='scaleX('+clip(b.handling===silasHandling?(b.rpm||950)/silasHandling.redline:Math.abs(b.v)/(b.handling?.maxSpeed||61),0,1)+')'
 const symbol=env.storm>.4?'ϟ':env.wet>.15?'☂':env.mist>.35?'≋':env.cloud>.5?'☁':env.night>.6?'☾':'☀'
 if($('icon331').textContent!==symbol)$('icon331').textContent=symbol
}