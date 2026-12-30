const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
const game=path.join(__dirname,'../public/game')
const source=fs.readFileSync(path.join(game,'silas.js'),'utf8')
const {silasSamples,silasSampleRpm,silasHandling}=vm.runInNewContext(source+'\n;({silasSamples,silasSampleRpm,silasHandling})')

function wav(name){
 const b=fs.readFileSync(path.join(game,'Silas-'+name+'.wav'))
 assert.equal(b.toString('ascii',0,4),'RIFF')
 const channels=b.readUInt16LE(22),rate=b.readUInt32LE(24),bits=b.readUInt16LE(34)
 let off=12,samples=null
 while(off+8<=b.length){
  const id=b.toString('ascii',off,off+4),size=b.readUInt32LE(off+4)
  if(id==='data'){
   const data=b.subarray(off+8,off+8+size)
   samples=new Float64Array(data.length/2)
   for(let i=0;i<samples.length;i++)samples[i]=data.readInt16LE(i*2)/32768
   break
  }
  off+=8+size+(size&1)
 }
 assert.ok(samples,'missing data chunk in Silas-'+name+'.wav')
 return {channels,rate,bits,samples}
}

// Four-cylinder four-stroke: firing frequency is two pulses per revolution,
// so rpm = 30 * f0; the shortest repeating period is found by autocorrelation.
function firing(samples,rate){
 const n=Math.min(samples.length,Math.floor(rate*.75))
 let mean=0
 for(let i=0;i<n;i++)mean+=samples[i]
 mean/=n
 const last=Math.floor(rate/25)
 const ac=new Float64Array(last+1)
 for(let lag=0;lag<=last;lag++){
  let sum=0
  for(let i=0;i<n-lag;i++)sum+=(samples[i]-mean)*(samples[i+lag]-mean)
  ac[lag]=sum
 }
 const peaks=[]
 for(let lag=Math.floor(rate/340)+1;lag<last;lag++)
  if(ac[lag]>ac[lag-1]&&ac[lag]>=ac[lag+1]&&ac[lag]>ac[0]*.3)peaks.push([lag,ac[lag]/ac[0]])
 const top=peaks.reduce((m,p)=>Math.max(m,p[1]),0)
 const hit=peaks.find(p=>p[1]>=.8*top)
 return hit?{f0:rate/hit[0],corr:top}:{f0:0,corr:top}
}

test('engine loops are 48 kHz mono and match the declared reference rpm',()=>{
 assert.equal(silasSamples.join(),'idle,low,vtec,pop')
 for(const [i,name] of ['idle','low','vtec'].entries()){
  const {channels,rate,bits,samples}=wav(name)
  assert.equal(channels,1,name+' should be mono')
  assert.equal(rate,48000,name+' should be 48 kHz')
  assert.equal(bits,16,name+' should be 16 bit')
  const {f0,corr}=firing(samples,rate)
  assert.ok(corr>.7,name+' loop is not periodic: '+corr.toFixed(2))
  const rpm=f0*30
  assert.ok(Math.abs(rpm-silasSampleRpm[i])/silasSampleRpm[i]<.03,
   name+': measured '+rpm.toFixed(0)+' rpm but silasSampleRpm says '+silasSampleRpm[i])
 }
})

test('loop seams are as smooth as the waveform around them',()=>{
 for(const name of ['idle','low','vtec']){
  const {samples}=wav(name)
  let step=0
  for(let i=1;i<samples.length;i++)step+=Math.abs(samples[i]-samples[i-1])
  step/=samples.length-1
  const seam=Math.abs(samples[0]-samples[samples.length-1])
  assert.ok(seam<step*4,name+' seam jump '+seam.toFixed(4)+' vs average step '+step.toFixed(4))
 }
})

test('reference rpms follow the idle, cam switch and redline of the engine',()=>{
 assert.ok(silasSampleRpm[0]<1500,'idle loop must sit inside the idle mix range')
 assert.ok(silasSampleRpm[1]>2420&&silasSampleRpm[1]<silasHandling.vtecRpm,'low cam loop must sit below VTEC')
 assert.ok(silasSampleRpm[2]>silasHandling.vtecRpm&&silasSampleRpm[2]<silasHandling.redline,'VTEC loop must sit between the cam switch and the redline')
 assert.equal(silasHandling.vtecRpm,5700)
 assert.equal(silasHandling.redline,8400)
})

test('pop sample is a short dry transient',()=>{
 const {rate,samples}=wav('pop')
 const seconds=samples.length/rate
 assert.ok(seconds>.1&&seconds<.5,'pop is '+seconds.toFixed(2)+' s')
 let peak=0
 for(const v of samples)peak=Math.max(peak,Math.abs(v))
 assert.ok(peak>.3&&peak<1)
})
