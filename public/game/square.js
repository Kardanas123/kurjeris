let tour=false,spotIndex=0,orbitGrab=null
const places=[
 ['Laisvės aikštė',157,119,165,-2.83,48],
 ['Viešbutis ir aikštė',117,116,135,1.83,55],
 ['Juozo Miltinio teatras',238,115,116,-2.03,54],
 ['Skveras',158,184,105,-.43,49],
 ['Elektros gatvė',164,75,82,.09,62],
 ['Laisvės aikštės vakarinė pusė',120,192,87,1.42,61],
 ['Parduotuvės ir bankas',401,247,118,.51,59],
 ['Daugiabučiai',501,446,150,-2.91,52],
["Savivaldybė ir teismas",149,363,128,-2.83,55],
["Nevėžio pakrantė",410,110,135,2.77,55],
["Stasys Museum",-9,-219,96,-0.3,53],
["Respublikos gatvė",-48,-45,128,-1.23,54],
["Šv. apaštalų Petro ir Povilo bažnyčia",586,-253,103,-1.13,61],
["Respublikinė ligoninė",455,-527,192,1.02,54],
["Gimnazija ir maniežas",475,-767,195,1.23,51],
["„Senukai“ · Nemuno g.",-1093,457,169,-1.84,53],
["Kalnapilio arena",-1296,-370,207,0.82,61],
["RYO",-2980,89,255,3.01,54],
["Babilonas",-3240,62,234,-2.89,59]
]
function viewPlace(i){
 tour=true;audioLevel();spotIndex=(i+places.length)%places.length
 let [name,x,y,d,a,t]=places[spotIndex]
 range=d;azimuth=a;tilt=t
 document.body.classList.add('explore')
 $('here').textContent=name;$('order').textContent=String(spotIndex+1).padStart(2,'0')+' / '+places.length
}
function stopTour(){
 if(tour){document.body.classList.remove('explore');tour=false;audioLevel();resetCam();range=34;tilt=41;azimuth=.58;keys={};last=performance.now()}
}
function openTour(){
 if(!driving){$('square8').click();toggleDrive()}
 if(world)viewPlace(0)
}
$('takeTour').onclick=openTour
$('goDrive').onclick=stopTour
$('backPlan').onclick=()=>toggleDrive()
$('prevSpot').onclick=()=>viewPlace(spotIndex-1)
$('nextSpot').onclick=()=>viewPlace(spotIndex+1)
$('scene').addEventListener('pointerdown',e=>{if(tour){orbitGrab=[e.clientX,e.clientY,azimuth,tilt];e.target.setPointerCapture(e.pointerId)}})
$('scene').addEventListener('pointermove',e=>{if(tour&&orbitGrab){azimuth=orbitGrab[2]-(e.clientX-orbitGrab[0])*.006;tilt=clip(orbitGrab[3]+(e.clientY-orbitGrab[1])*.19,18,65)}})
$('scene').onpointerup=$('scene').onpointercancel=()=>orbitGrab=null