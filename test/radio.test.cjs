const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../public/game/dashboard.js'),'utf8')
function listener(now){
 const ctx=vm.createContext({performance:{now:()=>now},document:{addEventListener(){}},hud296:{radioGain:.3}})
 vm.runInContext(source.slice(source.indexOf('let station='),source.indexOf('function radioStop'))+';station={duration:6000,currentTime:0};this.audio=station',ctx)
 return ctx
}
test('radio follows server time across joins, drift and loop boundary',()=>{
 const a=listener(10),b=listener(82000)
 a.radioClock(12123000);b.radioClock(12123000)
 assert.equal(a.audio.currentTime,123)
 assert.equal(b.audio.currentTime,123)
 a.audio.currentTime=132.8
 a.radioClock(12133000)
 assert.equal(a.audio.currentTime,132.8)
 a.radioClock(18002000)
 assert.equal(a.audio.currentTime,2)
 assert.equal(a.audio.volume,.3)
})

test('radio does not chase the live position during buffering',()=>{
 const a=listener(10)
 a.audio.readyState=1
 a.radioClock(12123000)
 assert.equal(a.audio.currentTime,123)
 a.radioClock(12129000)
 assert.equal(a.audio.currentTime,123)
 a.audio.readyState=4
 a.radioClock(12130000)
 assert.equal(a.audio.currentTime,130)
})

test('station list reuses gta6.gg streams and logos',()=>{
 const ctx=vm.createContext({})
 vm.runInContext(source.slice(source.indexOf('const STATIONS='),source.indexOf('const radioLogo='))+';this.STATIONS=STATIONS',ctx)
 assert.deepEqual([...ctx.STATIONS.map(s=>s.id)],['flash-fm','the-vault-radio','v-rock','emotion-98-3'])
 for(const s of ctx.STATIONS){
  assert.ok(s.name, 'station needs a name')
  assert.match(s.src,/^https:\/\/audio\.gta6\.gg\/stations\/[\w-]+\.m4a\?v=[0-9a-f]+$/)
  assert.match(s.logo,/^https:\/\/gta6\.gg\/radio\/logos\/[\w-]+\.webp$/)
 }
})
