// A quiet electric drive, tyre noise and a load-dependent petrol engine.
function hybridDrive(ac,bus){
 const channels=[]
 for(const type of ['sine','triangle','sine']){
  const src=ac.createOscillator(),gain=ac.createGain()
  src.type=type;gain.gain.value=0;src.connect(gain).connect(bus);src.start()
  channels.push([src.frequency,gain.gain])
 }
 const buffer=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),level=ac.createGain()
 noise.buffer=buffer;noise.loop=true;filter.type='lowpass';level.gain.value=0
 noise.connect(filter).connect(level).connect(bus);noise.start()
 return (muteEngine=false,rollingNoise=1)=>{
  const speed=Math.abs(car.v),load=keys.KeyW||keys.ArrowUp?1:0,t=ac.currentTime
  const electric=Math.min(1,speed/2)*Math.max(0,1-speed/18)
  const petrol=clip((speed+load*5-7)/7,0,1),base=39+speed*1.35+load*37
  const tones=[[234+speed*28,electric*.038],[base,petrol*.095],[base*2,petrol*.035]]
  channels.forEach(([freq,gain],i)=>{
   freq.setTargetAtTime(tones[i][0],t,i?.32:.08)
   gain.setTargetAtTime(muteEngine?0:tones[i][1],t,muteEngine?.03:.15)
  })
  filter.frequency.setTargetAtTime(320+speed*27,t,.15)
  level.gain.setTargetAtTime(Math.min(.27,speed*.01)*rollingNoise,t,.18)
 }
}
let hybridVoice
