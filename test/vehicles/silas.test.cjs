const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
const game=path.join(__dirname,'../../public/game')
const source=fs.readFileSync(path.join(game,'vehicles','vehicle-data.js'),'utf8')+'\n'+fs.readFileSync(path.join(game,'audio','silas.js'),'utf8')
const clip=(v,min,max)=>Math.max(min,Math.min(max,v))
const {silasSamples,silasSampleRpm,silasHandling,silasMix}=vm.runInNewContext(
 source+'\n;({silasSamples,silasSampleRpm,silasHandling,silasMix})',{clip})

function wav(name){
 const b=fs.readFileSync(path.join(game,'sounds','Silas-'+name+'.wav'))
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
// so rpm = 30 * f0. The lag window around the expected period keeps the
// autocorrelation off the half-order peak a hot exhaust note also carries.
function firing(samples,rate,expectRpm){
 const n=Math.min(samples.length,Math.floor(rate*.75))
 let mean=0
 for(let i=0;i<n;i++)mean+=samples[i]
 mean/=n
 const first=Math.floor(rate/(expectRpm*1.4/30)),last=Math.floor(rate/(expectRpm*.6/30))
 const ac=new Float64Array(last+2)
 for(let lag=0;lag<=last+1;lag++){
  let sum=0
  for(let i=0;i+lag<n;i++)sum+=(samples[i]-mean)*(samples[i+lag]-mean)
  ac[lag]=sum
 }
 const peaks=[]
 for(let lag=first;lag<=last;lag++)
  if(ac[lag]>ac[lag-1]&&ac[lag]>=ac[lag+1]&&ac[lag]>ac[0]*.3)peaks.push([lag,ac[lag]/ac[0]])
 const top=peaks.reduce((m,p)=>Math.max(m,p[1]),0)
 const hit=peaks.find(p=>p[1]>=.8*top)
 return hit?{f0:rate/hit[0],corr:top}:{f0:0,corr:top}
}

function loops(){return [...silasSamples].slice(0,-1)}

test('one loop per reference rpm, named by its measured firing frequency',()=>{
 const names=loops()
 assert.equal(names.length,silasSampleRpm.length)
 assert.equal(silasSamples[silasSamples.length-1],'pop')
 names.forEach((name,i)=>{
  assert.equal(name,String(silasSampleRpm[i]),'file name should carry the reference rpm')
  const {channels,rate,bits,samples}=wav(name)
  assert.equal(channels,1,name+' should be mono')
  assert.equal(rate,48000,name+' should be 48 kHz')
  assert.equal(bits,16,name+' should be 16 bit')
  const {f0,corr}=firing(samples,rate,silasSampleRpm[i])
  assert.ok(corr>.7,name+' loop is not periodic: '+corr.toFixed(2))
  const rpm=f0*30
  assert.ok(Math.abs(rpm-silasSampleRpm[i])/silasSampleRpm[i]<.03,
   name+': measured '+rpm.toFixed(0)+' rpm but the reference says '+silasSampleRpm[i])
 })
})

test('reference rpms cover the idle, the cam switch and the redline evenly',()=>{
 const refs=[...silasSampleRpm]
 assert.ok(refs.length>=5,'the pull should be sampled in several bands')
 assert.ok(refs[0]<=1000,'the first loop is the idle note')
 assert.ok(refs[refs.length-1]>silasHandling.vtecRpm,'the last loop sits above the cam switch')
 assert.ok(refs[refs.length-1]<silasHandling.redline,'the last loop still sits below the redline')
 for(let i=1;i<refs.length;i++)assert.ok(refs[i]>refs[i-1],'reference rpms must rise')
 for(let i=2;i<refs.length;i++)assert.ok(refs[i]/refs[i-1]<1.4,'neighbours '+refs[i-1]+'/'+refs[i]+' rpm are too far apart')
 assert.ok(refs.some(r=>r<silasHandling.vtecRpm)&&refs.some(r=>r>silasHandling.vtecRpm))
 assert.equal(silasHandling.vtecRpm,5700)
 assert.equal(silasHandling.redline,8400)
})

test('silasMix crossfades neighbouring loops with equal power',()=>{
 const refs=[...silasSampleRpm]
 const power=mix=>mix.reduce((sum,v)=>sum+v*v,0)
 assert.equal(silasMix(refs[0]/2)[0],1)
 refs.forEach((rpm,i)=>{
  const mix=silasMix(rpm)
  assert.ok(Math.abs(mix[i]-1)<1e-9,'at '+rpm+' rpm only loop '+i+' should play')
  assert.ok(mix.every((v,j)=>j===i||Math.abs(v)<1e-9))
 })
 for(let i=1;i<refs.length;i++){
  const mid=Math.sqrt(refs[i-1]*refs[i])
  const mix=silasMix(mid)
  assert.ok(Math.abs(mix[i-1]-Math.SQRT1_2)<.01&&Math.abs(mix[i]-Math.SQRT1_2)<.01,
   'halfway between '+refs[i-1]+' and '+refs[i]+' rpm both loops should sound equally')
  assert.ok(Math.abs(power(mix)-1)<1e-6,'crossfade must keep the level, not dip')
  assert.ok(mix.every((v,j)=>j===i-1||j===i||v===0))
 }
 const top=silasMix(refs[refs.length-1]*1.17)
 assert.equal(top[refs.length-1],1)
})

test('pop sample is a short dry transient',()=>{
 const {rate,samples}=wav('pop')
 const seconds=samples.length/rate
 assert.ok(seconds>.1&&seconds<.5,'pop is '+seconds.toFixed(2)+' s')
 let peak=0
 for(const v of samples)peak=Math.max(peak,Math.abs(v))
 assert.ok(peak>.3&&peak<1)
})

test('loop seams are as smooth as the waveform around them',()=>{
 for(const name of loops()){
  const {samples}=wav(name)
  const steps=new Float64Array(samples.length-1)
  for(let i=1;i<samples.length;i++)steps[i-1]=Math.abs(samples[i]-samples[i-1])
  steps.sort()
  const steep=steps[Math.floor(steps.length*.99)]
  const seam=Math.abs(samples[0]-samples[samples.length-1])
  assert.ok(seam<steep*1.5,name+' seam jump '+seam.toFixed(4)+' vs steepest 1% step '+steep.toFixed(4))
 }
})
