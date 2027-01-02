(()=>{
const root=document.getElementById('lr-cascade'), el=s=>root.querySelector('.lr-'+s)
const stage=el('world'), chest=el('pixels'), atlas=el('atlas'), cv=el('stage'), back=cv.getContext('2d'), front=el('front').getContext('2d')
const night=createNight(el('panorama'))
const words=el('words'), grid=el('selection'), bar=el('bottom'), speaker=el('audio'), tierBar=el('tiers')
const tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const out=x=>1-(1-clamp(x))**3
const outBack=x=>{const t=clamp(x)-1;return 1+2.7*t*t*t+1.7*t*t}
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches

// ==================== CENTRALIZED DESIGN CONFIGURATION ====================
const PALETTE={
 gold:'#ffdc72', amber:'#ffb347', aqua:'#64ffec', jade:'#45e6c8', blue:'#58c8ff',
 ivory:'#fff8d6', vermilion:'#e84a36', violet:'#c782ff', peach:'#ff9eb8',
 prism:['#ffe066','#5efce8','#ff8552','#c47dff','#63f5a9'],
 shower:['#ffe066','#ffaa64','#72fff0','#fff4b8','#b5f8ff','#ff9eb8','#d19cff'],
 rarity:{
  blue:{name:'灵品',col:'#58c8ff',sec:'#72fff0',seal:'灵品',banner:'清光启匣 · 灵品现世'},
  purple:{name:'仙品',col:'#c77dff',sec:'#72fff0',seal:'仙品',banner:'紫霄祥瑞 · 仙品降临'},
  gold:{name:'绝品',col:'#ffdc72',sec:'#64ffec',seal:'绝品',banner:'万宝齐鸣 · 绝品降世'}
 }
}

// 3-Tier Opening Schedules (1:1 synced with UE5 ULanternChestCinematicWidget!)
const TIER_TIMINGS={
 blue:{
  openDur:2.55,
  hits:[.12],
  hitLabels:['清锋破封'],
  freeze:[[.12,.175],[.58,.635]],
  squeezeStart:99,vacuumStart:99,
  burst:.58,reelLaunch:1.04,
  stops:[1.46,1.94,1.66],
  feverStart:99,feverNotches:[99,99,99],feverVacuum:99,
  jackpotHeroClear:2.10,
  dragons:false,feverLight:false,fwCount:0,burstImpact:false,jackpotImpact:false
 },
 purple:{
  openDur:4.35,
  hits:[.14,.62],
  hitLabels:['一重破','二重裂'],
  freeze:[[.14,.205],[.62,.70],[1.16,1.235],[2.42,2.49],[2.86,2.93],[3.38,3.455]],
  squeezeStart:.72,vacuumStart:1.04,
  burst:1.16,reelLaunch:1.82,
  stops:[2.42,3.38,2.86],
  feverStart:2.90,feverNotches:[99,99,99],feverVacuum:3.24,
  jackpotHeroClear:3.68,
  dragons:false,feverLight:true,fwCount:3,burstImpact:true,jackpotImpact:true
 },
 gold:{
  openDur:7.45,
  hits:[.14,.62,1.16],
  hitLabels:['一重破','二重裂','三重开'],
  freeze:[[.14,.205],[.62,.70],[1.16,1.255],[1.88,1.965],[3.74,3.81],[4.46,4.535],[5.72,5.81]],
  squeezeStart:1.26,vacuumStart:1.72,
  burst:1.88,reelLaunch:2.86,
  stops:[3.74,5.72,4.46],
  feverStart:4.50,feverNotches:[5.06,5.26,5.45],feverVacuum:5.54,
  jackpotHeroClear:6.26,
  dragons:true,feverLight:true,fwCount:9,burstImpact:true,jackpotImpact:true
 }
}

let selectedTierMode='gold', activeTier='gold'
const TIMING={
 ...TIER_TIMINGS.gold,
 evo:{clash:.80,burst:.98,heroStart:1.50,heroEnd:2.74,end:2.95},
 normal:{fly:.24,heroEnd:.86,end:1.05},
 power:118
}
function applyTierTiming(tier){
 activeTier=tier
 Object.assign(TIMING,TIER_TIMINGS[tier])
}

const CAMERA={
 chargeZoom:.42,
 hitZoomKick:.11,
 burstRecoil:.095,
 feverZoom:.14,
 feverTilt:.026,
 jackpotRecoil:.09,
 evoChargeZoom:.28,
 evoFreezeZoom:1.34,
 evoRecoil:.085
}

const SHAKE={
 hits:[10,14,19],
 burst:26,
 reelLocks:[11,28,13],
 feverNotches:[5.5,7,8.5],
 decay:10.5,
 dom:{hitBase:4.0,hitStep:2.2,burst:9.5,lockL:5.5,lockR:6.5,jackpot:11,evo:9.0},
 haptic:{
  tap:18,
  hits:[32,[45,25,28],[60,25,45]],
  burst:[90,30,65,25,45],
  lockL:45,
  lockR:[50,25,35],
  jackpot:[100,35,70,30,110],
  evoBuild:[30,30,40,30,55],
  evoBurst:[110,35,80,30,120],
  landEvo:[65,30,45]
 }
}

const LAYOUT={
 chestIdleY:.51,
 chestDropDy:.295,
 chestRetractDy:.022,
 reelY:.355,
 reelSpreadW:.315,
 reelSpreadH:.45,
 bannerY:.105,
 wolfOffsetW:.345,
 wolfOffsetH:.105
}

const FW_WAVES=[
 {t:3.74,x:.16,y:.18,col:PALETTE.aqua,r:.98,seed:11},
 {t:4.46,x:.84,y:.18,col:PALETTE.violet,r:1.05,seed:27},
 {t:5.72,x:.18,y:.20,col:PALETTE.gold,r:1.30,seed:41},
 {t:5.78,x:.82,y:.20,col:PALETTE.aqua,r:1.26,seed:63},
 {t:5.90,x:.33,y:.14,col:PALETTE.peach,r:1.16,seed:89},
 {t:5.98,x:.67,y:.14,col:PALETTE.violet,r:1.18,seed:113},
 {t:6.14,x:.12,y:.38,col:PALETTE.gold,r:1.10,seed:137},
 {t:6.22,x:.88,y:.38,col:PALETTE.aqua,r:1.10,seed:161},
 {t:6.36,x:.50,y:.16,col:PALETTE.gold,r:1.24,seed:191}
]

const options=[
 [2,'穿云枪','直线贯穿','领取武器','枪芒贯穿一线之敌','blue'],
 [1,'流风刀','扇形横劈','可直接进化','横劈扇面，击退敌群','blue'],
 [15,'护心宝镜','抵挡伤害','领取法宝','护盾成形，可抵挡一次伤害','blue'],
 [0,'万剑归宗','四剑齐发','进化飞剑','飞剑 2 → 4 把 · 回剑时追加横劈','gold'],
 [1,'飓风破云刀','双重旋风斩','进化流风刀','环身双斩 · 追加穿透剑气','gold'],
 [0,'灵石 +216','','','第七波 · 宝箱折算','blue']
]
const tierPools={
 blue:[
  [[2,'穿云枪','直线贯穿','领取武器','枪芒贯穿一线之敌','blue'],[1,'流风刀','扇形横劈','可直接进化','横劈扇面，击退敌群','blue'],[15,'护心宝镜','抵挡伤害','领取法宝','护盾成形，可抵挡一次伤害','blue'],'清光启匣','灵品蓝箱 · 三选一'],
  [[6,'青鸾羽扇','灵羽追踪','领取武器','三道灵羽，分头追敌','blue'],[1,'流风刀','扇形横劈','可直接进化','横劈扇面，击退敌群','blue'],[15,'护心宝镜','抵挡伤害','领取法宝','护盾成形，可抵挡一次伤害','blue'],'清风启匣','灵品蓝箱 · 三选一']
 ],
 purple:[
  [[4,'离火双环','交叉回旋','领取武器','左右双环交叉飞出，回旋护身','purple'],[16,'紫霄雷鼓','落雷加速','领取法宝','落雷轰击敌群，提升攻速','purple'],[1,'流风刀','扇形横劈','可直接进化','横劈扇面，击退敌群','blue'],'紫霄祥瑞','仙品紫箱 · 三选一'],
  [[14,'照玉印','重击易伤','领取法宝','巨印落地，命中目标易伤 2 秒','purple'],[4,'离火双环','交叉回旋','领取武器','左右双环交叉飞出，回旋护身','purple'],[1,'流风刀','扇形横劈','可直接进化','横劈扇面，击退敌群','blue'],'雷印交鸣','仙品紫箱 · 三选一']
 ],
 gold:[
  [[4,'离火双环','交叉回旋','领取武器','左右双环交叉飞出，回旋护身','purple'],[5,'落日神弓','狙击精英高暴','领取绝品武器','金箭贯屏狙击精英，必暴炸裂星芒','gold'],[1,'流风刀','扇形横劈','可直接进化','横劈扇面，击退敌群','blue'],'刀剑共鸣','绝品金箱 · 五彩祥瑞 · 三选一'],
  [[16,'紫霄雷鼓','落雷加速','领取法宝','落雷轰击敌群，提升攻速','purple'],[11,'开山重斧','天降巨斧击晕','领取绝品武器','盘古裂地巨斧重砸，大范围击晕清场','gold'],[1,'流风刀','扇形横劈','可直接进化','横劈扇面，击退敌群','blue'],'盘古震霄','绝品金箱 · 赤霄紫电 · 三选一'],
  [[14,'照玉印','重击易伤','领取法宝','巨印落地，命中目标易伤 2 秒','purple'],[17,'八卦阵盘','先天伏羲大阵','领取绝品法宝','双大阵连线太极域，强力聚怪减速','gold'],[1,'流风刀','扇形横劈','可直接进化','横劈扇面，击退敌群','blue'],'伏羲玄图','绝品金箱 · 星河翠玉 · 三选一'],
  [[4,'离火双环','交叉回旋','领取武器','左右双环交叉飞出，回旋护身','purple'],[21,'太极双鱼珠','消弹回血环绕','领取绝品法宝','混元两仪双珠绕身，封锁弹幕并持续回血','gold'],[1,'流风刀','扇形横劈','可直接进化','横劈扇面，击退敌群','blue'],'两仪混元','绝品金箱 · 青金五彩 · 三选一']
 ]
}

// ==================== RUNTIME STATE ====================
let ctx=back,spinStart=0,round=0,fullReveal=false,scaleTime=1
let W=0,H=0,C=0,Y=0,R=0,D=1,phase='idle',start=0,reward=0,origin=0,ac=null,masterGain=null
let currentSet=tierPools.gold[0], tick=-1, evoMilestone=0, lastHoverAt=0, tapCount=0
const tapBursts=[]

// Virtual / Manual clock for deterministic capture
let virtualNow=0
const nowMs=()=>window.__lrManualClock?virtualNow:performance.now()
const audioLog=[]

function haptic(pattern){
 if(!enabled||reduced||window.__lrManualClock)return
 try{if(navigator.vibrate)navigator.vibrate(pattern)}catch{}
}

// ==================== XIANXIA PENTATONIC WEB AUDIO + TEMPLE HALL ECHO ====================
const PENTA=[293.66,329.63,369.99,440.00,493.88,587.33,659.25,739.99,880.00,987.77,1174.66,1318.51,1479.98,1760.00,2349.32]
let enabled=true
try{enabled=localStorage.getItem('lr-chime')!=='off'}catch{}
function syncSound(){
 speaker.setAttribute('aria-pressed',String(enabled))
 speaker.setAttribute('aria-label',enabled?'关闭音效':'开启音效')
}
syncSound()

// Warm studio master bus: EQ warmth + subtle dual-tap celestial temple echo + soft limiter!
function makeChain(audioCtx){
 const input=audioCtx.createGain();input.gain.value=.86
 const warmLow=audioCtx.createBiquadFilter();warmLow.type='lowshelf';warmLow.frequency.value=120;warmLow.gain.value=2.2
 const sparkleHi=audioCtx.createBiquadFilter();sparkleHi.type='highshelf';sparkleHi.frequency.value=5400;sparkleHi.gain.value=1.5
 const comp=audioCtx.createDynamicsCompressor()
 comp.threshold.value=-11;comp.knee.value=16;comp.ratio.value=6.5;comp.attack.value=.003;comp.release.value=.16

 // Lightweight dual-tap immortal temple-hall reflection (92ms & 158ms damped)
 const d1=audioCtx.createDelay(.3), d2=audioCtx.createDelay(.3)
 d1.delayTime.value=.092; d2.delayTime.value=.158
 const lp=audioCtx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2700
 const wet=audioCtx.createGain();wet.gain.value=.17

 input.connect(warmLow);warmLow.connect(sparkleHi);sparkleHi.connect(comp)
 sparkleHi.connect(d1);d1.connect(lp);sparkleHi.connect(d2);d2.connect(lp)
 lp.connect(wet);wet.connect(comp)
 comp.connect(audioCtx.destination)
 return input
}
function unlock(){
 if(!enabled)return
 try{
  if(!ac){ac=new AudioContext();masterGain=makeChain(ac)}
  if(ac.state==='suspended')ac.resume().catch(()=>{})
 }catch{}
}
speaker.onclick=()=>{
 enabled=!enabled;syncSound()
 if(!enabled&&ac){ac.close().catch(()=>{});ac=null;masterGain=null}
 if(enabled){unlock();playSound('chime',0,880,.085,.45)}
 try{localStorage.setItem('lr-chime',enabled?'on':'off')}catch{}
}

function fillNoise(buf,seed=1){
 const a=buf.getChannelData(0);let s=(seed*9301+49297)%233280
 for(let i=0;i<a.length;i++){s=(s*9301+49297)%233280;a[i]=(s/233280)*2-1}
}
function renderTone(c,dest,t,from,to,dur,gain,type='sine'){
 const env=c.createGain(), osc=c.createOscillator()
 osc.type=type;osc.frequency.setValueAtTime(Math.max(20,from),t)
 if(to!==from)osc.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+dur)
 env.gain.setValueAtTime(.0001,t)
 env.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),t+Math.min(.007,dur*.15))
 env.gain.exponentialRampToValueAtTime(.0001,t+dur)
 osc.connect(env);env.connect(dest);osc.start(t);osc.stop(t+dur+.02)
}
function renderNoise(c,dest,t,from,to,dur,gain,q=1.5,filterType='bandpass',seed=1){
 const len=Math.max(32,Math.ceil(c.sampleRate*dur))
 const b=c.createBuffer(1,len,c.sampleRate);fillNoise(b,seed)
 const src=c.createBufferSource();src.buffer=b
 const f=c.createBiquadFilter();f.type=filterType;f.Q.value=q
 f.frequency.setValueAtTime(Math.max(40,from),t)
 if(to!==from)f.frequency.exponentialRampToValueAtTime(Math.max(40,to),t+dur)
 const env=c.createGain()
 env.gain.setValueAtTime(.0001,t)
 env.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),t+Math.min(.014,dur*.2))
 env.gain.exponentialRampToValueAtTime(.0001,t+dur)
 src.connect(f);f.connect(env);env.connect(dest);src.start(t);src.stop(t+dur+.02)
}
function dispatchSound(c,dest,t0,kind,args){
 if(kind==='drum'){
  const [pow=1]=args
  renderTone(c,dest,t0,164*pow,40,.38,.30*pow,'sine')
  renderTone(c,dest,t0,98,36,.30,.18*pow,'triangle')
  renderNoise(c,dest,t0,460,85,.18,.20*pow,1.1,'lowpass',11)
 }else if(kind==='gong'){
  const [g=.22]=args
  renderTone(c,dest,t0,196,191,1.95,g*.78,'sine')
  for(const [m,vol,d] of [[1.41,.52,1.45],[1.98,.40,1.25],[2.53,.30,1.05],[3.17,.20,.88],[4.12,.14,.72]]){
   renderTone(c,dest,t0,196*m,194*m,d,g*vol,'sine')
  }
  renderNoise(c,dest,t0,2800,300,.95,g*.76,1.3,'bandpass',23)
 }else if(kind==='guzheng'){
  const [freq=587.33,g=.095,dur=.64]=args
  renderTone(c,dest,t0,freq,freq*.997,dur,g,'triangle')
  renderTone(c,dest,t0,freq*2,freq*1.995,dur*.56,g*.42,'sine')
  renderTone(c,dest,t0,freq*3,freq*2.99,dur*.26,g*.16,'sine')
 }else if(kind==='chime'){
  const [freq=1174.66,g=.082,dur=.72]=args
  renderTone(c,dest,t0,freq,freq*.998,dur,g,'sine')
  renderTone(c,dest,t0,freq*2.756,freq*2.75,dur*.46,g*.32,'sine')
 }else if(kind==='slash'){
  const [pitch=1,g=.18]=args
  renderNoise(c,dest,t0,3600*pitch,480*pitch,.24,g,2.2,'bandpass',37)
  renderTone(c,dest,t0,1560*pitch,620*pitch,.18,g*.45,'triangle')
  renderTone(c,dest,t0+.015,2320*pitch,2280*pitch,.30,g*.25,'sine')
 }else if(kind==='crack'){
  const [pitch=1,g=.14]=args
  renderNoise(c,dest,t0,5200*pitch,1400*pitch,.09,g,3.2,'bandpass',41)
  renderTone(c,dest,t0,2800*pitch,1620*pitch,.12,g*.45,'triangle')
  renderTone(c,dest,t0+.03,3520*pitch,3480*pitch,.22,g*.30,'sine')
 }else if(kind==='thunder'){
  const [g=.26]=args
  renderTone(c,dest,t0,142,32,.52,g*1.12,'sine')
  renderNoise(c,dest,t0,4400,130,.46,g*.98,.9,'bandpass',53)
  renderNoise(c,dest,t0+.04,640,72,.64,g*.82,.8,'lowpass',59)
 }else if(kind==='tick'){
  const [pitch=1,g=.09]=args
  renderTone(c,dest,t0,1040*pitch,520*pitch,.045,g,'triangle')
  renderNoise(c,dest,t0,2400*pitch,820*pitch,.036,g*.68,2.5,'bandpass',71)
 }else if(kind==='heavyTick'){
  const [pitch=1,g=.15]=args
  renderTone(c,dest,t0,210*pitch,68*pitch,.11,g*.95,'sine')
  renderTone(c,dest,t0,1280*pitch,860*pitch,.08,g*.62,'triangle')
  renderNoise(c,dest,t0,2900*pitch,950*pitch,.055,g*.75,2.6,'bandpass',77)
 }else if(kind==='gliss'){
  const [startIdx=0,count=8,step=.032,g=.075]=args
  for(let i=0;i<count;i++){
   const idx=Math.max(0,Math.min(PENTA.length-1,startIdx+i))
   dispatchSound(c,dest,t0+i*step,'guzheng',[PENTA[idx],g*(.76+.24*i/count),.54])
  }
 }else if(kind==='firework'){
  const [pitch=1,g=.16]=args
  renderTone(c,dest,t0,720*pitch,1960*pitch,.17,g*.28,'sine')
  renderTone(c,dest,t0+.15,170*pitch,44,.24,g*.96,'sine')
  renderNoise(c,dest,t0+.15,2500*pitch,340,.34,g*.86,1.2,'bandpass',83)
  for(let k=0;k<6;k++){
   const dt=.22+k*.046+(k%2)*.014
   renderNoise(c,dest,t0+dt,4800-(k*360),1950,.065,g*.44,3.2,'bandpass',97+k*7)
   renderTone(c,dest,t0+dt,2650+k*330,2600+k*330,.10,g*.18,'sine')
  }
 }else if(kind==='coins'){
  const [count=10,span=.48,g=.052]=args
  for(let i=0;i<count;i++){
   const dt=(i/Math.max(1,count))*span
   const fr=PENTA[7+(i*3)%7]*2
   renderTone(c,dest,t0+dt,fr,fr*1.01,.18,g,'sine')
   renderTone(c,dest,t0+dt,fr*1.5,fr*1.51,.12,g*.48,'sine')
  }
 }else if(kind==='fanfare'){
  const [evo=false]=args
  const notes=evo
   ?[[0,587.33,.12],[.06,739.99,.13],[.12,880,.14],[.19,1174.66,.16],[.27,1479.98,.17],[.36,1760,.17],[.46,2349.32,.14]]
   :[[0,587.33,.11],[.06,739.99,.12],[.12,880,.13],[.19,1174.66,.15],[.28,1479.98,.15],[.38,1760,.12]]
  notes.forEach(([dt,fr,vol])=>{
   renderTone(c,dest,t0+dt,fr,fr,.98,vol,'triangle')
   renderTone(c,dest,t0+dt,fr*.5,fr*.5,1.05,vol*.68,'sine')
   renderTone(c,dest,t0+dt,fr*2,fr*2,.52,vol*.34,'sine')
  })
  const chord=evo?[293.66,440,587.33,739.99,880,1174.66,1479.98]:[293.66,440,587.33,739.99,880,1174.66]
  for(const fr of chord)renderTone(c,dest,t0+.24,fr,fr*1.002,1.50,.056,'triangle')
  dispatchSound(c,dest,t0+.02,'gong',[evo?.25:.18])
  dispatchSound(c,dest,t0+.05,'coins',[evo?16:12,.85,.05])
 }else if(kind==='heroReveal'){
  // Reverent, sparkling celestial jade-harp arpeggio during the Hero Showcase Pause!
  const seq=[880,1174.66,1318.51,1479.98,1760,2349.32]
  seq.forEach((fr,i)=>{
   dispatchSound(c,dest,t0+i*.065,'chime',[fr,.055,.95])
   renderTone(c,dest,t0+i*.065,fr*.5,fr*.5,.95,.038,'triangle')
  })
  renderTone(c,dest,t0+.18,587.33,589,1.2,.048,'sine')
  renderTone(c,dest,t0+.18,880,882,1.2,.042,'sine')
 }else if(kind==='tapBoost'){
  const [step=0]=args
  const fr=PENTA[6+(step%8)]
  dispatchSound(c,dest,t0,'chime',[fr,.085,.42])
  dispatchSound(c,dest,t0+.01,'coins',[3,.12,.045])
 }else if(kind==='riser'){
  const [dur=.48,g=.16]=args
  renderNoise(c,dest,t0,280,3600,dur,g,1.9,'bandpass',131)
  renderTone(c,dest,t0,240,1240,dur,g*.48,'triangle')
 }else if(kind==='stamp'){
  const [pow=1]=args
  renderTone(c,dest,t0,218*pow,44,.34,.28*pow,'sine')
  renderNoise(c,dest,t0,2000,125,.21,.26*pow,1.3,'bandpass',149)
  renderTone(c,dest,t0+.01,740,735,.55,.07*pow,'sine')
 }else if(kind==='hover'){
  const [lit=false]=args
  renderTone(c,dest,t0,lit?1174.66:880,lit?1182:876,.14,lit?.055:.042,'sine')
  if(lit)renderTone(c,dest,t0+.015,1760,1766,.18,.032,'sine')
 }else if(kind==='cardFlip'){
  const [idx=0,lit=false]=args
  renderNoise(c,dest,t0,1400,3200,.08,.065,1.8,'bandpass',163+idx*7)
  dispatchSound(c,dest,t0+.01,'guzheng',[PENTA[5+idx*2],.085,.48])
  if(lit){
   dispatchSound(c,dest,t0+.03,'chime',[1479.98,.075,.68])
   dispatchSound(c,dest,t0+.06,'chime',[1760,.055,.68])
  }
 }else if(kind==='resonance'){
  renderTone(c,dest,t0,880,1318.51,.36,.10,'sine')
  renderTone(c,dest,t0+.02,1318.51,1760,.45,.08,'triangle')
  dispatchSound(c,dest,t0,'gliss',[5,6,.032,.075])
  dispatchSound(c,dest,t0+.04,'chime',[1479.98,.09,.78])
 }else if(kind==='bladeDraw'){
  const [pitch=1,g=.16]=args
  renderNoise(c,dest,t0,2200*pitch,5200*pitch,.19,g*.75,3.4,'bandpass',181)
  renderTone(c,dest,t0,1760*pitch,2349.32*pitch,.35,g*.45,'sine')
  renderTone(c,dest,t0+.01,3520*pitch,3490*pitch,.42,g*.22,'sine')
 }else if(kind==='clash'){
  renderTone(c,dest,t0,188,46,.32,.30,'sine')
  renderNoise(c,dest,t0,4800,900,.24,.28,2.0,'bandpass',193)
  for(const fr of [1479.98,2093,2960,3729])renderTone(c,dest,t0,fr,fr*.992,.58,.075,'sine')
 }else if(kind==='electric'){
  const [dur=.45,g=.11]=args
  for(let k=0;k<6;k++){
   const dt=(k/6)*dur
   renderNoise(c,dest,t0+dt,3200+k*350,1100,.06,g,3.6,'bandpass',211+k*11)
   renderTone(c,dest,t0+dt,180+k*45,95,.055,g*.5,'sawtooth')
  }
 }else if(kind==='swordChoir'){
  for(let i=0;i<6;i++){
   const dt=i*.055, p=.92+i*.12
   renderNoise(c,dest,t0+dt,3800*p,900*p,.22,.095,2.8,'bandpass',241+i*9)
   renderTone(c,dest,t0+dt,1480*p,2200*p,.28,.052,'sine')
  }
 }else if(kind==='cyclone'){
  renderNoise(c,dest,t0,420,2600,.36,.18,1.5,'bandpass',263)
  renderNoise(c,dest,t0+.22,2600,520,.42,.18,1.5,'bandpass',271)
  dispatchSound(c,dest,t0+.04,'bladeDraw',[1.15,.15])
  dispatchSound(c,dest,t0+.26,'slash',[1.25,.18])
 }else if(kind==='fireRing'){
  renderNoise(c,dest,t0,900,320,.38,.18,1.2,'bandpass',281)
  renderTone(c,dest,t0,520,880,.28,.09,'triangle')
  dispatchSound(c,dest,t0+.08,'chime',[1318.51,.08,.48])
 }else if(kind==='fanWind'){
  renderNoise(c,dest,t0,1800,3800,.28,.12,2.2,'bandpass',293)
  dispatchSound(c,dest,t0,'gliss',[7,5,.038,.08])
 }else if(kind==='mirrorShield'){
  for(const fr of [587.33,880,1174.66,1760])renderTone(c,dest,t0,fr,fr*1.004,.68,.06,'sine')
  dispatchSound(c,dest,t0+.04,'chime',[2349.32,.07,.6])
 }
}
function playSound(kind,delay=0,...args){
 audioLog.push({at:(nowMs()/1000)+delay,kind,args})
 if(!enabled||!ac||!masterGain)return
 dispatchSound(ac,masterGain,ac.currentTime+delay,kind,args)
}

// ==================== STAGE SIZING & DOM SHAKE ====================
function resize(){
 W=stage.clientWidth;H=stage.clientHeight;C=W/2;Y=H*.60;R=Math.min(W*.252,H*.24);D=Math.min(2,devicePixelRatio||1)
 night.setSize(W,H)
 for(const c of [back,front]){c.canvas.width=Math.round(W*D);c.canvas.height=Math.round(H*D);c.setTransform(D,0,0,D,0,0)}
}
new ResizeObserver(resize).observe(stage); resize()

let domShakeAmp=0, domShakeUntil=0
function kickDomShake(amp,durSec=.28){
 if(reduced)return
 domShakeAmp=Math.max(domShakeAmp,amp)
 domShakeUntil=Math.max(domShakeUntil,nowMs()+durSec*1000)
}
function updateDomShake(ms){
 if(reduced||ms>=domShakeUntil||domShakeAmp<.15){
  if(stage.style.transform)stage.style.transform=''
  domShakeAmp=0;return
 }
 const rem=(domShakeUntil-ms)/280, a=domShakeAmp*clamp(rem)
 stage.style.transform=`translate3d(${(Math.sin(ms*.19)*a).toFixed(2)}px,${(Math.cos(ms*.23)*a*.85).toFixed(2)}px,0)`
}

function anim(node,frames,dur,delay=0){
 if(!reduced&&!window.__lrManualClock)node.animate(frames,{duration:dur,delay,easing:'cubic-bezier(.18,.82,.2,1)',fill:'backwards'})
}
function button(label,fn,cn='lr-more'){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.className=cn;b.onclick=fn;return b
}
function heading(a,b,s=''){
 words.hidden=false;el('title-text').textContent=a;el('note').textContent=b;el('seal').hidden=!s;el('seal').textContent=s
 anim(words,[{opacity:0,transform:'translateY(-11px) scale(.96)'},{opacity:1,transform:'none'}],280)
 if(s)anim(el('seal'),[{transform:'scale(3.6) rotate(24deg)',opacity:0},{transform:'scale(.82) rotate(7deg)',opacity:1,offset:.72},{transform:'scale(1) rotate(7deg)'}],260)
}
function begin(next){
 stage.dataset.scene=next
 phase=next;start=nowMs();grid.hidden=true;grid.replaceChildren();bar.replaceChildren();words.hidden=true
 if(tierBar)tierBar.hidden=(next!=='idle')
 stage.querySelector('.lr-skip')?.remove()
}

// ==================== HITSTOP & TIME-WARP HELPERS ====================
function getFreeze(p){
 for(let i=0;i<TIMING.freeze.length;i++){
  const [a,b]=TIMING.freeze[i]
  if(p>=a&&p<b)return {idx:i,u:(p-a)/(b-a),a,b}
 }
 return null
}
function warpedTime(p){
 let frozen=0
 for(const [a,b] of TIMING.freeze){
  if(p>=b)frozen+=(b-a)
  else if(p>a){frozen+=(p-a);break}
 }
 return Math.max(0,p-frozen)
}

// Rolling Vampire-Crawlers-style spirit-stone jackpot counter (+0 -> +216 synced to bursts!)
function rollingStones(p){
 if(p<TIMING.burst)return 0
 let v=0
 v+=72*out((p-TIMING.burst)/.62)
 if(p>TIMING.stops[0])v+=48*out((p-TIMING.stops[0])/.42)
 if(p>TIMING.stops[2])v+=48*out((p-TIMING.stops[2])/.42)
 if(p>TIMING.stops[1])v+=48*out((p-TIMING.stops[1])/.55)
 return Math.min(216,Math.round(v))
}

// Bind 3-Tier Rarity Selector pills (Blue / Purple / Gold / Random 14.8% Gold!)
if(tierBar){
 tierBar.querySelectorAll('.lr-tier').forEach(btn=>{
  btn.onclick=()=>{
   unlock()
   selectedTierMode=btn.dataset.tier||'gold'
   tierBar.querySelectorAll('.lr-tier').forEach(x=>x.classList.toggle('lr-active',x===btn))
   playSound('hover',0,selectedTierMode==='gold')
   if(selectedTierMode!=='random')applyTierTiming(selectedTierMode)
  }
 })
}

function resolveOpenTier(){
 if(selectedTierMode!=='random')return selectedTierMode
 const r=Math.random()
 if(r<.148)return 'gold'
 if(r<.540)return 'purple'
 return 'blue'
}

// ==================== FLOW TRIGGERS & AUDIO SEQUENCING ====================
function open(){
 unlock();begin('open');stage.classList.remove('lr-combat')
 const tier=resolveOpenTier()
 applyTierTiming(tier)
 const pool=tierPools[tier]
 currentSet=pool[round++%pool.length]
 options[0]=currentSet[0];options[1]=currentSet[1];options[2]=currentSet[2]
 fullReveal=false;spinStart=start;scaleTime=1;tick=-1;tapCount=0;tapBursts.length=0
 playSound('riser',0,.18,.12)
 haptic(SHAKE.haptic.tap)
 const skipBtn=button('点击跳过 · ESC',e=>{e.stopPropagation();fullReveal=false;choose(false,true)},'lr-skip')
 skipBtn.setAttribute('aria-label','跳过开箱动画')
 stage.append(skipBtn)
 if(reduced)choose(false,true)
}

function punctuate(p){
 TIMING.hits.forEach((ht,idx)=>{
  if(tick<ht&&p>=ht){
   playSound('slash',0,.86+idx*.18,.18+idx*.03)
   playSound('drum',.01,.92+idx*.24)
   playSound('crack',.02,.9+idx*.2,.14+idx*.02)
   playSound('guzheng',.03,PENTA[4+idx*2],.10,.55)
   kickDomShake(SHAKE.dom.hitBase+idx*SHAKE.dom.hitStep,.24)
   haptic(SHAKE.haptic.hits[idx])
  }
 })
 if(tick<TIMING.squeezeStart&&p>=TIMING.squeezeStart){
  playSound('riser',0,.44,.20)
  playSound('gliss',0,2,9,.042,.085)
 }
 if(tick<TIMING.burst&&p>=TIMING.burst){
  if(activeTier==='gold'){
   playSound('thunder',0,.30);playSound('gong',.01,.26);playSound('slash',.02,1.38,.20);playSound('coins',.08,16,.72,.058)
   kickDomShake(SHAKE.dom.burst,.42);haptic(SHAKE.haptic.burst)
  }else if(activeTier==='purple'){
   playSound('thunder',0,.22);playSound('slash',.02,1.22,.16);playSound('coins',.06,10,.48,.05)
   kickDomShake(SHAKE.dom.burst*.65,.30);haptic([60,25,40])
  }else{
   playSound('drum',0,.95);playSound('chime',.02,1174.66,.09,.55);playSound('coins',.05,6,.32,.042)
   kickDomShake(SHAKE.dom.burst*.38,.20);haptic(35)
  }
 }
 if(tick<TIMING.reelLaunch&&p>=TIMING.reelLaunch){
  playSound('gliss',0,4,activeTier==='gold'?7:5,.028,.075)
  kickDomShake(3.2,.16)
 }
 const tickEnd=activeTier==='gold'?TIMING.feverNotches[0]-.08:TIMING.stops[1]-.06
 if(p>TIMING.reelLaunch+.10&&p<tickEnd){
  const rate=p<TIMING.stops[0]?16:p<TIMING.stops[2]?15:18
  if(Math.floor(p*rate)!==Math.floor(tick*rate)){
   const pitch=.82+clamp((p-TIMING.reelLaunch)/Math.max(.4,tickEnd-TIMING.reelLaunch))*.95
   playSound('tick',0,pitch,p>TIMING.stops[2]?.10:.075)
  }
 }
 if(tick<TIMING.stops[0]&&p>=TIMING.stops[0]){
  playSound('drum',0,1.05);playSound('chime',.01,PENTA[8],.11,.58)
  if(activeTier!=='blue')playSound('firework',.02,.96,.12)
  kickDomShake(SHAKE.dom.lockL*(activeTier==='blue'?.6:1),.24);haptic(SHAKE.haptic.lockL)
 }
 if(tick<TIMING.stops[2]&&p>=TIMING.stops[2]){
  playSound('drum',0,1.18);playSound('chime',.01,PENTA[10],.12,.62)
  if(activeTier!=='blue')playSound('firework',.02,1.12,.14)
  kickDomShake(SHAKE.dom.lockR*(activeTier==='blue'?.6:1),.26);haptic(SHAKE.haptic.lockR)
 }
 if(TIMING.feverLight&&tick<TIMING.feverStart+.04&&p>=TIMING.feverStart+.04){
  playSound('electric',0,.48,.12);playSound('riser',.06,.44,.16)
 }
 if(activeTier==='gold'){
  TIMING.feverNotches.forEach((nt,idx)=>{
   if(tick<nt&&p>=nt){
    playSound('heavyTick',0,1.0+idx*.18,.16+idx*.02)
    playSound('guzheng',.01,PENTA[9+idx],.09,.32)
    kickDomShake(2.8+idx*1.0,.14);haptic(24+idx*8)
   }
  })
 }
 if(tick<TIMING.stops[1]&&p>=TIMING.stops[1]){
  if(activeTier==='gold'){
   playSound('thunder',0,.30);playSound('fanfare',.01,false)
   playSound('firework',.02,1.18,.17);playSound('firework',.16,.92,.15)
   playSound('firework',.32,1.28,.15);playSound('firework',.48,1.02,.14);playSound('firework',.66,1.14,.14)
   kickDomShake(SHAKE.dom.jackpot,.50);haptic(SHAKE.haptic.jackpot)
  }else if(activeTier==='purple'){
   playSound('thunder',0,.20);playSound('gliss',.01,5,7,.045,.085);playSound('chime',.08,1479.98,.11,.85)
   playSound('firework',.04,1.12,.14);playSound('firework',.20,.96,.13)
   kickDomShake(SHAKE.dom.jackpot*.65,.34);haptic([70,25,55])
  }else{
   playSound('chime',0,880,.10,.65);playSound('chime',.07,1174.66,.11,.72);playSound('chime',.14,1479.98,.10,.78)
   kickDomShake(4.0,.20);haptic(40)
  }
 }
 // Subtle crystalline chime right as the 3 locked treasures settle into clean admiration hold
 if(tick<TIMING.jackpotHeroClear&&p>=TIMING.jackpotHeroClear){
  playSound('chime',0,1479.98,.075,.72)
  playSound('chime',.07,1760,.065,.78)
 }
 tick=p
}

function bindCardAudio(node,isLit){
 const onHover=()=>{
  const ms=nowMs()
  if(ms-lastHoverAt<75)return
  lastHoverAt=ms;playSound('hover',0,isLit)
 }
 node.addEventListener('pointerenter',onHover)
 node.addEventListener('focus',onHover)
}

function choose(pair=false,instant=false){
 begin(pair?'pair':'choose')
 const tInfo=PALETTE.rarity[activeTier]||PALETTE.rarity.gold
 if(pair){
  heading('风雷双锋','太虚飞剑 5 级 × 流风刀 · 进化需 500 灵石','共鸣')
  playSound('resonance',0);kickDomShake(3.2,.18);haptic([25,20,38])
 }else{
  heading(currentSet[3],currentSet[4]+' · 太虚飞剑已满级',tInfo.seal)
 }
 grid.hidden=false
 const ids=pair?[3,4]:[0,1,2]
 ids.forEach((id,i)=>{
  const [tile,name,desc,action,,rar='blue']=options[id]
  const isEvoCard=(!pair&&name==='流风刀'), isLit=pair||rar==='gold'||isEvoCard
  const b=button('',()=>{
   if(isEvoCard){unlock();choose(true)}
   else take(id,b)
  },'lr-pick lr-r-'+rar+(isLit?' lr-lit':''))
  bindCardAudio(b,isLit)
  const rTag=document.createElement('span');rTag.className='lr-rarity'
  rTag.textContent=(PALETTE.rarity[rar]||PALETTE.rarity.blue).name
  b.append(rTag)
  if(pair||isEvoCard){
   const badge=document.createElement('span');badge.className='lr-badge'
   badge.textContent=pair?'化神真意':'可化神';b.append(badge)
  }
  const artWrap=document.createElement('span');artWrap.className='lr-art-wrap'
  const art=document.createElement('span');art.className='lr-art'
  art.style.backgroundImage='url('+atlas.src+')'
  art.style.backgroundPosition=(tile%6)*20+'% '+Math.floor(tile/6)*100/3+'%'
  artWrap.append(art);b.append(artWrap)
  for(const [tag,str] of [['b',name],['small',desc],['em',action]]){const part=document.createElement(tag);part.textContent=str;b.append(part)}
  if(isLit){const sheen=document.createElement('span');sheen.className='lr-sheen';b.append(sheen)}
  grid.append(b)
  if(!instant){
   playSound('cardFlip',i*.085,i,isLit)
   anim(b,[
    {transform:'translateY(30px) rotateY(82deg) scale(.64)',opacity:0,filter:'brightness(3.2)'},
    {transform:'translateY(-6px) rotateY(-4deg) scale(1.05)',opacity:1,filter:'brightness(1.3)',offset:.72},
    {transform:'none',opacity:1,filter:'brightness(1)'}
   ],310,i*72)
  }
 })
 if(pair)bar.append(button('返回三选一',()=>{playSound('hover',0,false);choose(false,true)}),button('普通领取流风刀',()=>take(options.findIndex(o=>o[1]==='流风刀')>=0?options.findIndex(o=>o[1]==='流风刀'):1)))
 else{
  bar.append(button('折算灵石  +216',()=>take(5)),button('再开一箱',open))
 }
}

function take(id,card){
 unlock();reward=id;evoMilestone=0
 const rect=card?.getBoundingClientRect();origin=rect?rect.left+rect.width/2-stage.getBoundingClientRect().left:C
 begin('take');fullReveal=false
 kickDomShake(id>2?5.5:3.5,.22)

 if(id===5){
  playSound('coins',0,16,.52,.068)
  playSound('chime',.16,1318.51,.10,.55)
  playSound('chime',.34,1760,.085,.62)
  haptic([25,20,25,20,40])
 }else if(id===3||id===4){
  const E=TIMING.evo
  // Phase 1 (0..0.80s): Variable-speed twin-blade spiral + Taiji arcs
  playSound('bladeDraw',0,1.05,.18)
  playSound('riser',.04,.70,.18)
  playSound('gliss',.08,3,10,.056,.085)
  playSound('electric',.24,.50,.13)
  haptic(SHAKE.haptic.evoBuild)
  // Phase 2 (0.80s): Clash + 180ms Hitstop & Vacuum
  playSound('clash',E.clash)
  // Phase 3 (0.98s): Explosive 11-Sword / Dual-Cyclone Eruption!
  playSound('thunder',E.burst,.32)
  playSound('fanfare',E.burst+.01,true)
  if(id===3)playSound('swordChoir',E.burst+.04)
  else playSound('cyclone',E.burst+.02)
  playSound('firework',E.burst+.08,1.22,.16)
  playSound('firework',E.burst+.24,.96,.15)
  // Phase 4 (1.50s): Hero Showcase Pause — celestial jade-harp shimmer!
  playSound('heroReveal',E.heroStart+.04)
  // Phase 5 (2.95s): Landing on 照花台 + Vermilion seal stamp + combat volley!
  playSound('stamp',E.end,1.15)
  playSound('slash',E.end+.06,1.35,.20)
  playSound('crack',E.end+.24,1.2,.14)
 }else{
  const tile=options[id][0], N=TIMING.normal
  playSound('chime',0,1174.66,.09,.42)
  playSound('riser',.02,.20,.12)
  playSound('stamp',N.fly,.92)
  playSound('chime',N.fly+.06,1479.98,.085,.60)
  haptic([30,25,45])
  if(tile===2||tile===1){
   playSound('bladeDraw',N.fly+.04,tile===2?1.22:1.0,.18)
   playSound('slash',N.end+.04,tile===2?1.3:1.05,.19)
  }else if(tile===4){
   playSound('fireRing',N.end+.02);playSound('slash',N.end+.16,1.15,.15)
  }else if(tile===6){
   playSound('fanWind',N.end+.02);playSound('chime',N.end+.20,1760,.09,.55)
  }else if(tile===16){
   playSound('drum',N.end,1.25);playSound('thunder',N.end+.12,.26);playSound('electric',N.end+.14,.38,.14)
  }else if(tile===14){
   playSound('riser',N.end-.06,.18,.14);playSound('stamp',N.end+.18,1.25);playSound('crack',N.end+.20,1.1,.16)
  }else{
   playSound('mirrorShield',N.end+.02)
  }
 }
}

function result(){
 const evo=reward===3||reward===4
 stage.classList.add('lr-combat')
 heading(options[reward][1],options[reward][4],reward===5?'折算':evo?'化神':'得宝')
 kickDomShake(evo?7.5:4.0,.30)
 if(evo)haptic(SHAKE.haptic.landEvo)
}
function replay(){
 bar.append(button('再开一次',open,'lr-primary'))
 if(tierBar)tierBar.hidden=false
 anim(bar,[{opacity:0,transform:'translateY(8px) scale(.95)'},{opacity:1,transform:'none'}],260)
}
bar.querySelector('button').onclick=open
el('pixels').draggable=false

// Interactive tap-chest boost during `open` (Vampire Crawlers tactile chest-bashing easter egg!)
stage.addEventListener('click',e=>{
 if(phase==='idle'&&e.target===stage){open();return}
 if(phase==='open'&&!e.target.closest('button')){
  const rect=stage.getBoundingClientRect()
  const x=e.clientX-rect.left, y=e.clientY-rect.top
  tapCount++
  tapBursts.push({x,y,at:nowMs()/1000,seed:tapCount*17})
  if(tapBursts.length>8)tapBursts.shift()
  playSound('tapBoost',0,tapCount)
  kickDomShake(3.2,.14)
  haptic(SHAKE.haptic.tap)
 }
})
stage.addEventListener('contextmenu',e=>{
 if(phase==='open'){e.preventDefault();fullReveal=false;choose(false,true)}
})
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&phase==='open'){fullReveal=false;choose(false,true)}
 else if((e.key===' '||e.key==='Enter')&&phase==='idle'&&document.activeElement===document.body){e.preventDefault();open()}
})

// ==================== CANVAS VFX PRIMITIVES ====================
function rand(i){const z=Math.sin(i*173.837+54.7)*7901.11;return z-Math.floor(z)}

function halo(x,y,r,col,a,sy=1){
 if(r<1||a<=0)return
 ctx.save();ctx.translate(x,y);ctx.scale(1,sy);ctx.globalAlpha=clamp(a)
 const gr=ctx.createRadialGradient(0,0,0,0,0,r)
 gr.addColorStop(0,col);gr.addColorStop(.38,col+'74');gr.addColorStop(1,col+'00')
 ctx.fillStyle=gr;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore()
}
function line(x,y,xx,yy,col,alpha,width){
 if(alpha<=0)return
 ctx.globalAlpha=clamp(alpha);ctx.lineWidth=width;ctx.strokeStyle=col
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke()
}
function ring(x,y,r,col,a,w=1,sy=1,off=0,len=tau){
 if(r<1||a<=0)return
 ctx.globalAlpha=clamp(a);ctx.lineWidth=w;ctx.strokeStyle=col
 ctx.beginPath();ctx.ellipse(x,y,r,r*sy,0,off,off+len);ctx.stroke()
}
function shine(x,y,r,col,a){
 if(r<.4||a<=0)return
 ctx.globalAlpha=clamp(a);ctx.fillStyle=col;ctx.beginPath()
 for(let j=0;j<8;j++){const k=tau*j/8,l=j%2?r*.20:r;ctx.lineTo(x+Math.cos(k)*l,y+Math.sin(k)*l*1.38)}
 ctx.closePath();ctx.fill()
}
function rune(x,y,r,a,t,sy=1,col=PALETTE.gold){
 if(r<2||a<=0)return
 ctx.save();ctx.translate(x,y);ctx.scale(1,sy)
 ring(0,0,r,col,a*.84,1.3);ring(0,0,r*.94,col,a*.55,.75);ring(0,0,r*.76,PALETTE.ivory,a*.36,.85)
 for(let i=0;i<48;i++){
  const f=i*tau/48+t,xx=Math.cos(f),yy=Math.sin(f)
  if(i%6===0){
   ring(0,0,r*.85,col,a*.9,1.8,1,f+.085,tau/8-.17)
   shine(xx*r*.85,yy*r*.85,5.2,PALETTE.ivory,a)
  }else line(xx*r*.92,yy*r*.92,xx*r*(i%3?.89:.82),yy*r*(i%3?.89:.82),col,a*.74,1)
 }
 ctx.restore()
}
function seals(x,y,r,t,alpha,col=PALETTE.ivory){
 if(r<2||alpha<=0)return
 ctx.save();ctx.translate(x,y);ctx.rotate(t)
 const order=[7,6,5,4,0,1,2,3]
 for(const trigram of order){
  for(let i=0;i<3;i++){
   const yy=-r*(.78+i*.042)
   if((trigram>>i)&1)line(-.088*r,yy,.088*r,yy,col,alpha,Math.max(1,r*.021))
   else for(const dir of [-1,1])line(dir*.018*r,yy,dir*.088*r,yy,col,alpha,Math.max(1,r*.021))
  }
  ctx.rotate(tau/8)
 }
 ctx.restore()
}
function taiji(x,y,r,t,a){
 if(r<4||a<=0)return
 ctx.save();ctx.translate(x,y);ctx.rotate(t);ctx.globalAlpha=clamp(a)
 ctx.globalCompositeOperation='lighter'
 ring(0,0,r,PALETTE.gold,.88,2.5)
 ctx.fillStyle='rgba(255,222,120,0.28)'
 ctx.beginPath();ctx.arc(0,0,r,-Math.PI/2,Math.PI/2);ctx.arc(0,r/2,r/2,Math.PI/2,-Math.PI/2,true);ctx.arc(0,-r/2,r/2,Math.PI/2,-Math.PI/2,false);ctx.closePath();ctx.fill()
 ctx.fillStyle='rgba(96,255,235,0.26)'
 ctx.beginPath();ctx.arc(0,0,r,Math.PI/2,Math.PI*1.5);ctx.arc(0,-r/2,r/2,-Math.PI/2,Math.PI/2,true);ctx.arc(0,r/2,r/2,-Math.PI/2,Math.PI/2,false);ctx.closePath();ctx.fill()
 ctx.strokeStyle=PALETTE.ivory;ctx.lineWidth=2.2;ctx.beginPath()
 ctx.arc(0,-r/2,r/2,-Math.PI/2,Math.PI/2);ctx.arc(0,r/2,r/2,-Math.PI/2,Math.PI/2,true);ctx.stroke()
 ctx.fillStyle=PALETTE.aqua;ctx.beginPath();ctx.arc(0,-r/2,r*.12,0,tau);ctx.fill()
 ctx.fillStyle=PALETTE.gold;ctx.beginPath();ctx.arc(0,r/2,r*.12,0,tau);ctx.fill()
 ctx.restore()
}

const glyph=[
 '..r.r..','..rrr..','ooooooo','oyyyyyo','oyrrryo','oyyryyo','oyrrryo','oryryro',
 'oyrrryo','oyyryyo','oyrrryo','oryyyro','oyrrryo','oyyryyo','oyyyyyo','oooyooo','..oro..'
]
const ward=document.createElement('canvas')
ward.width=7;ward.height=glyph.length
const brush=ward.getContext('2d')
glyph.forEach((str,y)=>[...str].forEach((g,x)=>{
 if(g==='.')return
 brush.fillStyle={r:'#c43a24',o:'#e8a248',y:'#ffebb0'}[g]
 brush.fillRect(x,y,1,1)
}))
function talisman(x,y,k,angle,a){
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);ctx.globalAlpha=clamp(a)
 ctx.drawImage(ward,-k*3.5,-k*8.5,k*7,k*17);ctx.restore()
}

function weapon(tile,x,y,s,angle,a=1){
 if(!atlas.naturalWidth||s<1||a<=0)return
 ctx.save();ctx.globalAlpha=clamp(a);ctx.imageSmoothingEnabled=false;ctx.translate(x,y);ctx.rotate(angle)
 ctx.drawImage(atlas,96*(tile%6),96*Math.floor(tile/6),96,96,-s*.5,-s*.5,s,s);ctx.restore()
}

// Weapon with subtle cyan/gold chromatic echo during high-impact peaks!
function weaponEcho(tile,x,y,s,angle,a,echoAmt){
 if(echoAmt>.05){
  const off=echoAmt*12
  weapon(tile,x-off,y,s,angle-.04,a*echoAmt*.42)
  weapon(tile,x+off,y,s,angle+.04,a*echoAmt*.42)
 }
 weapon(tile,x,y,s,angle,a)
}

function prismFan(x,y,t,a,prism=0){
 if(a<=.01)return
 const r=Math.max(H*.92,W*.82)
 ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter'
 for(let layer=0;layer<2;layer++){
  ctx.save();ctx.rotate(t*(layer?-.26:.18))
  const n=layer?24:42
  for(let i=0;i<n;i++){
   const ang=i*tau/n,th=.012+rand(i+layer*55)*.068
   const col=prism>.2?PALETTE.prism[(i+layer*2)%PALETTE.prism.length]:(i%2?PALETTE.gold:PALETTE.aqua)
   const gr=ctx.createRadialGradient(0,0,0,0,0,r)
   gr.addColorStop(0,'#fff5c4');gr.addColorStop(.26,col);gr.addColorStop(1,col+'00')
   ctx.fillStyle=gr
   ctx.globalAlpha=(.13+rand(i+90+layer*17)*.34)*a*(layer?.72:1)
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*Math.cos(ang),r*Math.sin(ang));ctx.lineTo(r*Math.cos(ang+th),r*Math.sin(ang+th));ctx.fill()
  }
  ctx.restore()
 }
 ctx.restore()
}

function skyPillar(x,yTop,yBot,width,col,a,t){
 if(a<=.01||width<1)return
 ctx.save();ctx.globalCompositeOperation='lighter'
 for(const [mul,al,c] of [[1.85,.16,col],[1.0,.38,col],[.40,.68,PALETTE.ivory],[.14,.92,'#ffffff']]){
  const w=width*mul
  const gr=ctx.createLinearGradient(x-w,0,x+w,0)
  gr.addColorStop(0,c+'00');gr.addColorStop(.5,c);gr.addColorStop(1,c+'00')
  ctx.globalAlpha=clamp(a*al);ctx.fillStyle=gr
  ctx.fillRect(x-w,yTop,w*2,yBot-yTop)
 }
 for(let i=0;i<5;i++){
  const u=(t*2.4+i*.2)%1, ry=yBot-(yBot-yTop)*u
  ring(x,ry,width*(.75+u*.9),i%2?PALETTE.ivory:col,a*(1-u)*.75,2.2,.24)
 }
 ctx.restore()
}

function swordSlashVfx(x,y,len,angle,p,col=PALETTE.aqua){
 if(p<0||p>1)return
 const grow=out(clamp(p/.22)), fade=clamp(1-(p-.18)/.82)
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalCompositeOperation='lighter'
 const half=len*.5*grow, thick=Math.max(2.5,len*.062*(1-p*.62))
 ctx.globalAlpha=fade*.88;ctx.fillStyle=col
 ctx.beginPath();ctx.moveTo(-half,0);ctx.quadraticCurveTo(0,-thick*1.55,half,0);ctx.quadraticCurveTo(0,thick*1.55,-half,0);ctx.fill()
 ctx.globalAlpha=fade;ctx.fillStyle=PALETTE.ivory
 ctx.beginPath();ctx.moveTo(-half*.92,0);ctx.quadraticCurveTo(0,-thick*.48,half*.92,0);ctx.quadraticCurveTo(0,thick*.48,-half*.92,0);ctx.fill()
 ctx.restore()
}

function lightningArc(ax,ay,bx,by,col,a,seed,amp=18){
 if(a<=.01)return
 const steps=10
 ctx.save();ctx.globalCompositeOperation='lighter'
 for(const [w,c,al] of [[8,col,.35],[3,col,.78],[1.4,PALETTE.ivory,1]]){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.globalAlpha=clamp(a*al);ctx.beginPath();ctx.moveTo(ax,ay)
  const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len
  for(let i=1;i<steps;i++){
   const u=i/steps,env=Math.sin(u*Math.PI)
   const off=(rand(seed*31+i*7)-.5)*2*amp*env
   ctx.lineTo(ax+dx*u+nx*off,ay+dy*u+ny*off)
  }
  ctx.lineTo(bx,by);ctx.stroke()
 }
 ctx.restore()
}

function speed(x,y,t,a,col,n=96){
 if(a<=.01)return
 ctx.save();ctx.globalCompositeOperation='lighter'
 for(let i=0;i<n;i++){
  const u=(rand(i)+t*(.72+rand(i+45)*1.45))%1,an=13.61*i
  const dx=Math.cos(an)*W*.84,dy=Math.sin(an)*H*.88
  const s=.10+u*u,b=s+u*.24
  line(x+dx*s,y+dy*s,x+dx*b,y+dy*b,i%4===0?PALETTE.ivory:col,a*Math.sin(u*3.14),i%5===0?3.5:1.3)
 }
 ctx.restore()
}
function flare(x,y,s,col,a){
 if(a<=.01||s<2)return
 ctx.save();ctx.globalCompositeOperation='lighter'
 halo(x,y,s*1.08,col,a*.88,.072)
 halo(x,y,s*.88,PALETTE.ivory,a*.92,.016)
 halo(x,y,s*.32,col,a*.72);shine(x,y,s*.10,PALETTE.ivory,a)
 ctx.restore()
}
function burst(x,y,p,size,col,n=52){
 if(p<0||p>1)return
 ctx.save();ctx.globalCompositeOperation='lighter'
 halo(x,y,size*.68,col,(1-p)**2.8*.85);halo(x,y,size*1.24,PALETTE.ivory,(1-p*3)*.85,.07)
 ring(x,y,size*out(p),col,1-p,4.4*(1-p)+.5,.80)
 ring(x,y,size*out(p*.82)*.74,PALETTE.ivory,(1-p)*.85,2.2*(1-p)+.4,.80)
 for(let i=0;i<n*TIMING.power/100;i++){
  const f=13.71*i, dx=Math.cos(f),dy=Math.sin(f)*.86,r=size*(.36+(i*7%13)*.082),d=r*out(p),q=r*out(p-.09)
  line(x+dx*q,y+dy*q,x+dx*d,y+dy*d,i%3?col:PALETTE.ivory,1-p,i%4===0?2.5:1.5)
  shine(x+dx*d,y+dy*d,2.1+i%4,PALETTE.ivory,1-p)
 }
 ctx.restore()
}

function shockEdge(a,col=PALETTE.gold){
 if(a<=.01)return
 ctx.save();ctx.globalCompositeOperation='lighter'
 const gr=ctx.createRadialGradient(C,H*.5,Math.min(W,H)*.28,C,H*.5,Math.max(W,H)*.74)
 gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.72,col+'00');gr.addColorStop(1,col)
 ctx.globalAlpha=clamp(a*.48);ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);ctx.restore()
}
function tensionVignette(a){
 if(a<=.01)return
 ctx.save()
 const gr=ctx.createRadialGradient(C,H*.48,Math.min(W,H)*.14,C,H*.48,Math.max(W,H)*.72)
 gr.addColorStop(0,'rgba(4,12,24,0)')
 gr.addColorStop(.55,`rgba(4,12,24,${(.46*a).toFixed(3)})`)
 gr.addColorStop(1,`rgba(2,8,18,${(.88*a).toFixed(3)})`)
 ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);ctx.restore()
}

function firework(x,y,dt,scale,col,seed){
 if(dt<0||dt>1.75)return
 const p=dt/1.75, rad=Math.min(W,H)*.26*scale
 ctx.save();ctx.globalCompositeOperation='lighter'
 if(dt<.24){
  const f=1-dt/.24
  halo(x,y,rad*1.15,PALETTE.ivory,f*.92);halo(x,y,rad*1.55,col,f*.72)
  ring(x,y,rad*.95*out(dt/.24),PALETTE.ivory,f,3.2)
 }
 const N=40
 for(let i=0;i<N;i++){
  const ang=i*tau/N+rand(seed+i)*.15, sp=(.62+rand(seed+i*3)*.58)*rad, g=rad*.44
  const e=out(clamp(p*1.16)), ePrev=out(clamp((p-.075)*1.16))
  const px1=x+Math.cos(ang)*sp*e, py1=y+Math.sin(ang)*sp*e+g*p*p
  const px0=x+Math.cos(ang)*sp*ePrev, py0=y+Math.sin(ang)*sp*ePrev+g*Math.max(0,p-.075)**2
  const fade=clamp(1-Math.max(0,p-.42)/.58)
  const tipCol=i%4===0?PALETTE.ivory:i%3===0?PALETTE.gold:col
  line(px0,py0,px1,py1,tipCol,fade*.95,2.8*fade+.7)
  const tw=p>.45?(.48+.52*Math.sin(dt*42+i*5.3)):1
  shine(px1,py1,(3.3+i%3)*fade*tw,i%2?PALETTE.ivory:tipCol,fade*tw)
 }
 if(p<.88){
  const p2=p/.88, f2=1-p2
  for(let i=0;i<16;i++){
   const ang=i*tau/16+.22, d=rad*.48*out(p2)
   shine(x+Math.cos(ang)*d,y+Math.sin(ang)*d+rad*.18*p2*p2,4.0*f2,PALETTE.ivory,f2*.95)
  }
 }
 ctx.restore()
}

function impactFrame(intensity,cx=C,cy=H*.48){
 if(intensity<=.01)return
 ctx.save()
 ctx.fillStyle=`rgba(10,16,32,${(.78*intensity).toFixed(3)})`
 ctx.fillRect(0,0,W,H)
 ctx.globalCompositeOperation='lighter'
 halo(cx,cy,Math.max(W,H)*.68,PALETTE.gold,intensity*.90)
 halo(cx,cy,W*.98,PALETTE.ivory,intensity,.042)
 halo(cx,cy,H*.98,PALETTE.ivory,intensity*.88,.95)
 for(let i=0;i<40;i++){
  const a=i*tau/40+(i%2)*.03, r0=R*.30, r1=Math.max(W,H)*.88
  line(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0,cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,i%3===0?PALETTE.ivory:PALETTE.gold,intensity*.92,i%4===0?6.5:2.5)
 }
 ctx.restore()
}

function showers(t,x,y,n,force,offset){
 if(t<0||t>2.9)return
 for(let i=0;i<n*TIMING.power/100;i++){
  const j=i+offset,p=t-rand(j+1)*.18
  if(p<=0)continue
  const v=(rand(j+44)*.88+.56)*force
  const xx=x+W*(rand(j+42)-.5)*1.86*v*(1-Math.exp(-1.65*p))*.82
  const yy=y+H*(1.30*p*p-2.08*p*v)
  if(yy>H+18||yy<-24||xx<-14||xx>W+14)continue
  const s=rand(j+5)*6.5+2.4,r=rand(j+29)+p*8.5,alpha=clamp((2.65-p)*1.8)
  ctx.save();ctx.translate(xx+9*Math.sin(6.5*p+j),yy);ctx.rotate(5*rand(j+42)+r)
  ctx.scale(.20+.80*Math.abs(Math.cos(r)),1)
  ctx.globalAlpha=alpha
  const kind=i%12
  if(kind===2){
   talisman(0,0,s*.24,r*.28,alpha)
  }else if(kind===0||kind===4||kind===8){
   ctx.fillStyle='#b85a14';ctx.beginPath();ctx.arc(0,0,s*1.05,0,tau);ctx.fill()
   ctx.fillStyle='#ffe25e';ctx.beginPath();ctx.arc(0,0,s*.86,0,tau);ctx.fill()
   ctx.fillStyle='#a64c0d';ctx.fillRect(-s*.32,-s*.32,s*.64,s*.64)
   ctx.fillStyle='#fffbe0';ctx.fillRect(-s*.65,-s*.72,s*1.1,s*.22)
  }else if(kind===3||kind===7){
   ctx.fillStyle='#36e8d4'
   ctx.beginPath();ctx.moveTo(0,-s*1.25);ctx.lineTo(s*.72,0);ctx.lineTo(0,s*1.25);ctx.lineTo(-s*.72,0);ctx.closePath();ctx.fill()
   ctx.fillStyle='#d6fff9'
   ctx.beginPath();ctx.moveTo(0,-s*1.1);ctx.lineTo(s*.38,-.1);ctx.lineTo(0,.2);ctx.lineTo(-s*.38,-.1);ctx.closePath();ctx.fill()
  }else if(kind===5||kind===10){
   ctx.fillStyle=i%2?'#ffacc6':'#ffd5e3'
   ctx.beginPath();ctx.ellipse(0,0,s*.88,s*.46,0,0,tau);ctx.fill()
   ctx.fillStyle='#fff2f6';ctx.beginPath();ctx.ellipse(-s*.2,-s*.1,s*.35,s*.18,0,0,tau);ctx.fill()
  }else if(kind===1){
   shine(0,0,s*1.15,PALETTE.ivory,alpha)
  }else{
   const color=PALETTE.shower[i%PALETTE.shower.length]
   ctx.fillStyle=color;ctx.fillRect(-s*.35,-s,s*.7,s*1.85);ctx.fillStyle='#fff8c8';ctx.fillRect(-s*.32,-s,s*.55,s*.42)
  }
  ctx.restore()
 }
}

function lettering(str,x,y,size,col=PALETTE.ivory,a=1,sealText=''){
 if(a<=.01)return
 ctx.save();ctx.globalAlpha=clamp(a);ctx.translate(x,y);ctx.transform(1,0,-.08,1,0,0)
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='700 '+size+'px STKaiti, KaiTi, Kaiti SC, SimSun, serif';ctx.lineJoin='round'
 ctx.shadowColor=col;ctx.shadowBlur=size*.32
 ctx.strokeStyle='#071b2ef0';ctx.lineWidth=size*.14;ctx.strokeText(str,0,2)
 ctx.fillStyle=col;ctx.fillText(str,0,0)
 ctx.shadowBlur=0
 if(sealText){
  const tw=ctx.measureText(str).width
  const sx=tw*.5+size*.42, sy=-size*.04, sw=size*.42, sh=size*.66
  ctx.translate(sx,sy);ctx.rotate(.11)
  ctx.fillStyle='#ba3222';ctx.fillRect(-sw/2,-sh/2,sw,sh)
  ctx.strokeStyle='#ffd6b8';ctx.lineWidth=Math.max(1.2,size*.03);ctx.strokeRect(-sw/2+2,-sh/2+2,sw-4,sh-4)
  ctx.fillStyle='#fff5da';ctx.font='700 '+Math.round(size*.26)+'px STKaiti, KaiTi, serif'
  for(let k=0;k<sealText.length;k++){
   ctx.fillText(sealText[k],0,(k-(sealText.length-1)/2)*size*.28)
  }
 }
 ctx.restore()
}

// Gilded pill badge (used for Rolling Spirit Stones & Hero Weapon Rank!)
function gildedPill(text,x,y,fontSize,a=1,col=PALETTE.gold,bgCol='rgba(9,32,46,0.88)'){
 if(a<=.01)return
 ctx.save();ctx.globalAlpha=clamp(a)
 ctx.font='600 '+fontSize+'px "Microsoft YaHei", "PingFang SC", sans-serif'
 ctx.textAlign='center';ctx.textBaseline='middle'
 const tw=ctx.measureText(text).width
 const pw=tw+fontSize*1.9, ph=fontSize*1.85, rx=x-pw/2, ry=y-ph/2, rad=ph/2
 ctx.fillStyle=bgCol
 ctx.beginPath();ctx.roundRect(rx,ry,pw,ph,rad);ctx.fill()
 ctx.strokeStyle=col;ctx.lineWidth=1.4;ctx.stroke()
 ctx.fillStyle=col;ctx.fillText(text,x,y+.5)
 ctx.restore()
}

function arcRibbon(x,y,rx,ry,t,a,col,tilt){
 if(a<=.01)return
 ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.globalCompositeOperation='lighter'
 for(let j=0;j<50;j++){
  const angle=t-j*.065, k=1-j/50
  ring(0,0,rx,col,a*k*.95,k*4.2+.5,ry/rx,angle,.078)
  if(j%5===0)shine(Math.cos(angle)*rx,Math.sin(angle)*ry,3.2*k+.8,PALETTE.ivory,a*k)
 }
 const xx=rx*Math.cos(t),yy=ry*Math.sin(t)
 halo(xx,yy,22,col,a);shine(xx,yy,11,PALETTE.ivory,a);ctx.restore()
}

function dragonCoils(x,yBot,yTop,rad,t,a){
 if(a<=.01)return
 ctx.save();ctx.globalCompositeOperation='lighter'
 for(const [phaseOff,col] of [[0,PALETTE.gold],[Math.PI,PALETTE.aqua]]){
  const segs=36
  for(let i=0;i<segs;i++){
   const u=i/segs, u2=(i+1)/segs
   const ang=u*tau*2.2-t*7.5+phaseOff, ang2=u2*tau*2.2-t*7.5+phaseOff
   const r1=rad*(.45+u*.95), r2=rad*(.45+u2*.95)
   const x1=x+Math.cos(ang)*r1, y1=yBot-(yBot-yTop)*u
   const x2=x+Math.cos(ang2)*r2, y2=yBot-(yBot-yTop)*u2
   const vis=Math.sin(u*Math.PI)
   line(x1,y1,x2,y2,col,a*vis*.88,2.6+vis*6.0)
   line(x1,y1,x2,y2,PALETTE.ivory,a*vis*.72,1.3)
  }
 }
 ctx.restore()
}

function motes(t,scale){
 for(let j=1;j<=52;j++){
  const v=(j*.618+t*(.085+(j%5)*.022))%1
  const x=C+Math.sin(17*j)*W*.52+8*Math.cos(t+j), y=H*(1-v)
  shine(x,y,(1.1+j%4)*.82,j%4===0?PALETTE.aqua:j%3?PALETTE.ivory:PALETTE.gold,scale*Math.sin(v*Math.PI)*(.65+.35*Math.sin(j*13+t*3.2)))
 }
}

function release(x,y,t,r,edge){
 if(t<0||t>.95)return
 const d=out(t/.95),a=clamp((.88-t)*3.0)
 for(let i=0;i<14;i++){
  const u=(i+.5)*tau/14+t*.52,xx=Math.sin(u),yy=-Math.cos(u)
  const m=(.52+2.35*d)*(i%2?.86:1.12)*r, length=r*(.26+d*.66)
  const ax=x+xx*m,ay=y+yy*m*.80
  line(ax,ay,ax-xx*length,ay-yy*length*.80,i%2?PALETTE.gold:PALETTE.aqua,a*.36,7)
  line(ax,ay,ax-xx*length,ay-yy*length*.80,PALETTE.ivory,a*.90,1.8)
  if(i%3===1)talisman(ax,ay,Math.max(1.1,R/55),u,a)
  else weapon(edge,ax,ay,r*.52,u,a)
 }
}

// ==================== CHEST & VAULT CHOREOGRAPHY ====================
function chestArt(x,y,size,lift,charge,sxExtra,syExtra,tiltExtra,t,sealsLeft=3){
 if(!chest.naturalWidth)return
 if(lift===0&&sealsLeft>0){
  ctx.save();ctx.globalCompositeOperation='lighter'
  const chainAngles=[-.46,.46,0]
  for(let i=0;i<sealsLeft;i++){
   const ang=chainAngles[i], len=size*.72
   const dx=Math.cos(ang)*len, dy=Math.sin(ang)*len
   line(x-dx,y-dy,x+dx,y+dy,PALETTE.vermilion,.44+charge*.36,3.5)
   line(x-dx,y-dy,x+dx,y+dy,PALETTE.gold,.64+charge*.30,1.3)
  }
  ctx.restore()
 }

 ctx.save();ctx.translate(x,y)
 ctx.rotate(tiltExtra+charge*.075*Math.sin(118*t))
 ctx.imageSmoothingEnabled=false
 const s=size/24
 ctx.scale(s*(1+.14*charge)*sxExtra,s*(1-.16*charge)*syExtra)
 ctx.globalAlpha=1
 ctx.drawImage(chest,0,11,24,13,-12,-1,24,13)
 if(charge>.06&&lift===0){
  ctx.save();ctx.globalCompositeOperation='lighter'
  ctx.fillStyle='#ffe878';ctx.globalAlpha=clamp(charge*.95);ctx.fillRect(-10,-1.6,20,2.1)
  ctx.fillStyle='#64ffec';ctx.globalAlpha=clamp(charge*.75);ctx.fillRect(-1.6,-7.5,3.2,14)
  ctx.restore()
 }
 ctx.save()
 const lidFly=lift>0?(Math.sin(Math.min(1,lift*1.1)*Math.PI)*6.2+out(lift)*9.8):0
 const lidTilt=lift>0?Math.sin(Math.min(1,lift)*Math.PI)*-.46:0
 ctx.translate(0,-lidFly);ctx.rotate(lidTilt);ctx.scale(1,Math.max(.38,1-lift*.52))
 ctx.drawImage(chest,0,0,24,11,-12,-12,24,11)
 ctx.restore()
 if(lift>0){
  ctx.save();ctx.globalCompositeOperation='lighter'
  ctx.globalAlpha=clamp(lift*3.0)*.72;ctx.fillStyle='#ffd644';ctx.fillRect(-9.5,-1-lift*6.2,19,lift*6.0)
  ctx.fillStyle='#fff9cf';ctx.globalAlpha=clamp(lift*2.4)*.68;ctx.fillRect(-7.5,-1-lift*4.4,15,lift*4.2)
  ctx.restore()
 }
 ctx.restore()

 if(lift===0&&sealsLeft>0){
  const sealCfgs=[[-.68,-.38,-.24],[.68,-.38,.24],[0,-.76,0]]
  for(let i=0;i<sealsLeft;i++){
   const [ox,oy,ang]=sealCfgs[i], bob=Math.sin(t*4.5+i*2.1)*3
   const tx=x+ox*size*.62, ty=y+oy*size*.56+bob
   halo(tx,ty,size*.20,PALETTE.vermilion,.40+charge*.35)
   talisman(tx,ty,Math.max(1.1,size/46),ang+Math.sin(t*5+i)*.08,.96)
  }
 }

 halo(x,y-lift*size*.24,size*.72,PALETTE.gold,lift*.62,.34)
 flare(x,y-lift*size*.16,size*(.48+charge*.78+lift*.54),PALETTE.gold,.30+charge*.34+lift*.22)
 shine(x-size*.345,y-size*.19,6+3*Math.sin(4.6*t),PALETTE.ivory,.95)
}

function vault(t,p,wt){
 const pre=p<TIMING.burst, q=clamp(p/TIMING.burst), after=Math.max(0,p-TIMING.burst)
 const lift=out(after/.24)
 const drop=smooth((p-TIMING.reelLaunch+.18)/.55)
 const retract=smooth((p-(TIMING.stops[1]-.32))/.35)

 // Vampire-Crawlers physical smash bounce (hopY + tilt + squash/stretch!)
 let sx=1, sy=1, hopY=0, tilt=0
 if(pre&&p>0){
  TIMING.hits.forEach((ht,idx)=>{
   const dt=p-ht
   if(dt>=0&&dt<.44){
    const e=Math.exp(-dt*11)*Math.cos(dt*28)
    sx+=.32*e; sy-=.25*e
    // Chest physically hops up & tilts back on impact before slamming down!
    const hop=Math.sin(clamp(dt/.26)*Math.PI)
    hopY-=hop*(14+idx*7)
    tilt+=(idx===0?-.14:idx===1?.14:0)*Math.exp(-dt*9)
   }
  })
  const squeeze=smooth((p-TIMING.squeezeStart)/.46)
  sx+=.34*squeeze; sy-=.34*squeeze
 }else if(after>0&&after<.55){
  const e=Math.exp(-after*8.5)*Math.cos(after*20)
  sx-=.28*e; sy+=.38*e
 }

 const sealsLeft=p<=0?3:TIMING.hits.filter(ht=>p<ht).length
 const charge=q*(1-lift)
 const jitter=pre&&p>0?(3+q*q*18):0
 const x=C+jitter*Math.sin(p*168)
 const baseY=H*(LAYOUT.chestIdleY+LAYOUT.chestDropDy*drop+LAYOUT.chestRetractDy*retract)+4*Math.cos(2.6*t)+charge*14
 const y=baseY+hopY
 const rot=wt*.28+q*q*3.8+after*1.15
 const rad=R*(1.24-charge*.46)
 const size=R*(1.74+.24*charge-.52*drop-.36*retract)

 if(pre){
  const vac=smooth((p-TIMING.vacuumStart+.04)/.14)
  if(p>.28)skyPillar(x,0,y+R*.4,R*(.10+q*.36),q>.62?PALETTE.gold:PALETTE.aqua,q*.52*(1-vac*.55),wt)
  prismFan(x,y,rot*2.1,(.22+charge*.52)*(1-vac*.6),q>.45?q:0)
  halo(x,y,2.05*R,'#133c55',.48)
  halo(x,y,1.50*R,'#ffce79',.30+charge*.34)
  halo(x,y,1.00*R,'#fff4ad',.34+charge*.20)
  rune(x,y,rad,.78+charge*.22,rot)
  rune(x,baseY+R*.96,1.52*rad,.88,-rot,.18)
  seals(x,y,rad*1.04,rot+.36,.92)
  for(let j=0;j<6;j++){
   const an=rot+j*tau/6
   ring(x,y,rad*.94,PALETTE.ivory,.64,1.2,1,an,.82)
  }
  const sxOrb=Math.min(W*.42,rad*2.15), syOrb=rad*.52
  const pull=1-smooth((p-TIMING.squeezeStart)/.58)
  for(let j=0;j<8;j++){
   const u=j*tau/8+wt*.36+q*3.0
   const xx=x+Math.cos(u)*sxOrb*pull, yy=y+(Math.sin(u)*syOrb-Math.cos(u)*syOrb*.39)*pull
   const k=clamp((Math.abs(xx-C)/R-.74)*2.4), sz=(.30+.06*Math.sin(u))*R*k
   if(sz<2)continue
   halo(xx,yy,sz*.82,j%2?PALETTE.gold:PALETTE.aqua,k*.38)
   if(j%2)talisman(xx,yy,sz*.06,.28*Math.sin(u*4+wt),k*.98)
   else weapon([0,0,19,0,6,0,14,0][j],xx,yy,sz,.24*Math.sin(j+wt),k)
  }
  arcRibbon(x,y,sxOrb*Math.max(.32,pull),syOrb*Math.max(.32,pull),rot*3.2,.65+charge*.28,PALETTE.gold,-.18)
  arcRibbon(x,y,sxOrb*.96*Math.max(.32,pull),syOrb*Math.max(.32,pull),rot*3.2+Math.PI,.52+charge*.30,PALETTE.aqua,.17)
  if(p>0)speed(x,y,10-wt*2.8,charge*(1.05-vac*.6),q>.55?PALETTE.gold:PALETTE.ivory,115)
  if(vac>.02){
   tensionVignette(vac)
   flare(x,y,W*.96*vac,PALETTE.ivory,vac*.95)
  }
 }

 // Explosive Pillar & Twin Dragon Coils BEHIND chest (tier-aware: Gold gets full Twin Dragons + Prism!)
 const tCol=(PALETTE.rarity[activeTier]||PALETTE.rarity.gold).col
 if(after>0){
  if(after<1.95&&activeTier!=='blue')skyPillar(C,0,H*.82,R*(.68*(1-after/1.95)+.12),tCol,clamp((1.85-after)/1.35)*(activeTier==='gold'?.54:.38),wt)
  if(TIMING.dragons&&after<2.45)dragonCoils(C,H*.80,H*.04,R*.56,wt,clamp(1-after/2.45)*.96)
 }

 // Ground shadow shrinks slightly when chest hops!
 const shScale=1+hopY*.008
 halo(x,baseY+size*.37,size*.88*shScale,'#090e26',.92,.22)
 chestArt(x,y,size,lift,charge,sx,sy,tilt,wt,sealsLeft)

 // 3-beat sword-qi slash VFX + kinetic Xianxia escalating stage callouts (一重破 -> 二重裂 -> 三重开!)
 if(pre&&p>0){
  const angles=[-.52,.48,0]
  TIMING.hits.forEach((ht,idx)=>{
   const dt=p-ht
   if(dt>=0&&dt<.46){
    swordSlashVfx(x,y,R*(2.5+idx*.48),angles[idx],dt/.46,idx===2?PALETTE.gold:PALETTE.aqua)
    burst(x,y,dt/.42,R*(1.18+idx*.38),idx===2?PALETTE.gold:PALETTE.vermilion,36+idx*12)
    // Ground altar shockwave ring
    ring(x,baseY+size*.34,R*(.6+out(dt/.38)*1.3),idx===2?PALETTE.gold:PALETTE.aqua,(1-dt/.46)*.75,3,.22)
    if(dt<.14)flare(x,y,R*(2.0+idx*.55),PALETTE.ivory,(1-dt/.14)*.72)
    // Kinetic Vampire-Crawlers-style escalating Xianxia callout!
    const callA=clamp((.42-dt)*4.5)
    const callScale=1+.38*Math.exp(-dt*16)
    const callCol=idx===2?PALETTE.gold:idx===1?PALETTE.jade:PALETTE.ivory
    lettering(TIMING.hitLabels[idx],C+(idx-1)*R*.22,H*.22-dt*26,Math.min(W*.072,H*.078)*(1+idx*.12)*callScale,callCol,callA)
   }
  })
 }

 // Explosive Burst foreground rings & `破封 · 天赐` banner (jewel-clear contrast!)
 if(after>0){
  release(C,H*.50,after,R*1.18,0)
  burst(C,H*.50,after/.78,H*.88,PALETTE.amber,88)
  burst(C,H*.50,(after-.08)/.82,H*.72,PALETTE.aqua,56)
  if(after<.36)flare(C,H*.50,W*.82,PALETTE.gold,(1-after/.36)*.54)
  if(after<.16)halo(C,H*.50,W*.62,PALETTE.ivory,.42*(1-after/.16))
  if(after<.98){
   const sc=1+.48*Math.exp(-after*13)
   lettering('破封',C,H*.17,Math.min(W*.118,H*.12)*sc,PALETTE.gold,clamp((.96-after)*4.5),'天赐')
  }
 }
}

function beam(ax,ay,bx,by,w,col,a){
 if(a<=.01)return
 ctx.save();ctx.translate(ax,ay);ctx.rotate(Math.atan2(by-ay,bx-ax))
 const len=Math.hypot(by-ay,bx-ax)
 ctx.globalCompositeOperation='lighter'
 for(const [k,alpha,c] of [[1.15,.20,col],[.58,.38,col],[.22,.68,col],[.03,.95,PALETTE.ivory]]){
  ctx.beginPath();ctx.moveTo(0,-w*k*.14);ctx.lineTo(len,-w*k);ctx.lineTo(len,w*k);ctx.lineTo(0,w*k*.14);ctx.closePath()
  ctx.globalAlpha=clamp(a*alpha);ctx.fillStyle=c;ctx.fill()
 }
 ctx.restore()
}

function centerReelDistance(p){
 const rem=TIMING.stops[1]-p
 if(rem<=0)return 0
 if(p<4.96)return (4.96-p)*14.5+3.0
 const u=clamp((p-4.96)/.58), raw=(1-u)*3.0, fl=Math.floor(raw), fr=raw-fl
 return Math.max(.04,fl+smooth(clamp((fr-.18)/.82)))
}

function reel(j,p,wt){
 const remaining=TIMING.stops[j]-p, locked=remaining<=0, middle=j===1
 const rate=outBack((p-TIMING.reelLaunch)/.46)
 const baseR=Math.min(R*.65,W*.122), r=baseR*clamp(rate)
 if(r<2)return
 const h=H*LAYOUT.reelY, dx=Math.min(W*LAYOUT.reelSpreadW,H*LAYOUT.reelSpreadH)
 const x=C+(j-1)*dx*clamp((p-TIMING.reelLaunch)/.38), y=H*.78+(h-H*.78)*clamp(rate)
 const itemRar=options[j][5]||'blue'
 const col=locked?(PALETTE.rarity[itemRar]||PALETTE.rarity.blue).col:(middle?(PALETTE.rarity[activeTier]||PALETTE.rarity.gold).col:j===0?PALETTE.aqua:PALETTE.violet)
 const fever=middle?smooth((p-TIMING.feverStart)/.95):0
 const impact=locked?Math.exp(remaining*5.5):0
 const bounce=locked?1+Math.exp(remaining*7)*Math.cos(-remaining*24)*(middle?.38:.28):1
 // Clean admiration hold bob once fireworks glare clears (6.26..7.45s)!
 const heroCalm=locked?smooth((p-TIMING.jackpotHeroClear)/.35):0
 const bobY=heroCalm*Math.sin(wt*3.4+j*1.4)*4

 let notchPop=0
 if(middle&&!locked){
  for(const nt of TIMING.feverNotches){
   const dt=p-nt
   if(dt>=0&&dt<.18)notchPop+=.12*Math.exp(-dt*18)
  }
 }

 const rr=r*(1+fever*.20+notchPop)*bounce
 const pulse=1+.08*Math.sin(wt*18)
 const lip=H*(LAYOUT.chestIdleY+LAYOUT.chestDropDy*smooth((p-TIMING.reelLaunch+.18)/.55)+LAYOUT.chestRetractDy*smooth((p-5.40)/.35))-R*.12

 beam(C,lip,x,y+bobY,rr*.84,col,(.62+impact*.30+fever*.22-heroCalm*.24)*clamp(rate))
 halo(x,y+bobY,rr*1.95,col,.48+impact*.40+fever*.28-heroCalm*.14)
 ctx.globalAlpha=.97
 const bg=ctx.createRadialGradient(x,y+bobY-rr*.25,rr*.1,x,y+bobY,rr)
 if(middle){bg.addColorStop(0,'#5d4b26');bg.addColorStop(1,'#181c24')}
 else{bg.addColorStop(0,'#1a4d62');bg.addColorStop(1,'#081d2e')}
 ctx.fillStyle=bg;ctx.beginPath();ctx.arc(x,y+bobY,rr,0,tau);ctx.fill()

 rune(x,y+bobY,rr*1.12,.98,wt*(locked?.48:2.8)*(j===0?-1:1),1,col)
 ring(x,y+bobY,rr,col,1,4);ring(x,y+bobY,rr*.90,PALETTE.ivory,.78,1.2)

 // 16 Chasing Pearl Lamps
 const bulbs=16, chasePhase=Math.floor(wt*(locked?8:22+fever*20))
 for(let b=0;b<bulbs;b++){
  const ba=b*tau/bulbs+wt*(locked?.3:.9)
  const bx=x+Math.cos(ba)*rr*1.02, by=y+bobY+Math.sin(ba)*rr*1.02
  const lit=notchPop>.04?true:locked?((b+chasePhase)%2===0):((b-chasePhase+160)%4===0)
  const bCol=fever>.30?PALETTE.prism[(b+chasePhase)%PALETTE.prism.length]:(lit?PALETTE.ivory:col)
  if(lit)halo(bx,by,rr*.15,bCol,.84)
  ctx.globalAlpha=lit?1:.40;ctx.fillStyle=bCol
  ctx.beginPath();ctx.arc(bx,by,Math.max(1.8,rr*(lit?.058:.034)),0,tau);ctx.fill()
 }

 if(!locked){
  const distance=middle?centerReelDistance(p):(remaining<.52?remaining*remaining*11.5:(remaining-.52)*13.8+.52*.52*11.5)
  const counter=Math.floor(distance)
  ctx.save();ctx.beginPath();ctx.arc(x,y+bobY,rr*.88,0,tau);ctx.clip()
  const blurAmt=middle?clamp((5.04-p)/.35):clamp(remaining*3.2)
  if(blurAmt>.02){
   ctx.globalCompositeOperation='lighter'
   for(let i=0;i<14;i++){
    const ox=Math.sin(i*16)*rr*.92
    line(x+ox,y+bobY-rr,x+ox,y+bobY+rr,col,.18*blurAmt,.8+i%3)
   }
  }
  ctx.globalCompositeOperation='source-over'
  for(let m=-1;m<=1;m++){
   const k=counter+m,off=(distance-k)*rr*1.58
   const id=k===0?options[j][0]:(Math.abs(k*7+j*11+8)%23)+1
   const z=1-.32*clamp(Math.abs(off/rr))
   weapon(id,x,y+bobY+off,rr*1.66*z,0,.99)
  }
  ctx.restore()
  for(const sign of [-1,1]){
   const tx=x+sign*rr*.98
   ctx.fillStyle=PALETTE.ivory;ctx.globalAlpha=1;ctx.beginPath()
   ctx.moveTo(tx-sign*rr*.24,y+bobY);ctx.lineTo(tx+sign*rr*.06,y+bobY-rr*.12);ctx.lineTo(tx+sign*rr*.06,y+bobY+rr*.12);ctx.fill()
  }
  if(middle&&p>TIMING.feverStart){
   arcRibbon(x,y+bobY,rr*1.28,rr*1.28,wt*13,.95,PALETTE.gold,0)
   arcRibbon(x,y+bobY,rr*1.36,rr*1.36,-wt*11+Math.PI,.82,PALETTE.aqua,.2)
  }
 }else{
  halo(x,y+bobY,rr*1.08,col,.62-heroCalm*.20)
  weaponEcho(options[j][0],x,y+bobY,rr*1.78,.14*Math.cos(wt*7)*impact,1,clamp(impact*1.1))
  // Specular glint sweep across each locked weapon during clean admiration hold!
  if(heroCalm>.2){
   const gPos=((wt*1.3+j*.33)%1.2)-.1
   if(gPos>=0&&gPos<=1){
    ctx.save();ctx.beginPath();ctx.arc(x,y+bobY,rr*.86,0,tau);ctx.clip()
    ctx.globalCompositeOperation='lighter'
    const gx=x+(gPos*2-1)*rr*1.2
    line(gx-rr*.35,y+bobY+rr,gx+rr*.35,y+bobY-rr,PALETTE.ivory,.42*heroCalm,rr*.16)
    ctx.restore()
   }
  }
  const pass=-remaining
  burst(x,y+bobY,pass/.54,rr*2.45,col,46)
  if(impact>.06)flare(x,y+bobY,rr*3.45,col,impact*.88)
  const txt=options[j][1]
  lettering(txt,x,y+bobY+baseR*(middle?1.36:1.30)+H*.032,Math.min(W*.054,H*.053)*(1+impact*.28),middle?PALETTE.gold:PALETTE.ivory)
  shine(x+rr*.68,y+bobY-rr*.70,10*pulse,PALETTE.ivory,.98)
 }
}

function reveal(t,p){
 const wt=warpedTime(p), frz=getFreeze(p)
 const flash=p-TIMING.burst, third=p-TIMING.stops[1]
 const pause=clamp((p-TIMING.feverVacuum)/.10)*clamp((TIMING.stops[1]-p)/.04)
 const heroClear=smooth((p-TIMING.jackpotHeroClear)/.35)
 const burstImpact=TIMING.burstImpact&&(p>=TIMING.burst&&p<TIMING.burst+.085)?1:0
 const jackpotImpact=TIMING.jackpotImpact&&(p>=TIMING.stops[1]&&p<TIMING.stops[1]+.090)?1:0
 const tCol=(PALETTE.rarity[activeTier]||PALETTE.rarity.gold).col

 // Camera Rig
 let zoom=1, rot=0, kickX=0, kickY=0
 if(p<TIMING.burst){
  zoom=1+CAMERA.chargeZoom*smooth(p/TIMING.burst)
  TIMING.hits.forEach((ht,idx)=>{
   const dt=p-ht
   if(dt>=0&&dt<.36){
    const e=Math.exp(-dt*12), dir=idx===0?-1:idx===1?1:0
    zoom+=CAMERA.hitZoomKick*e; kickX+=dir*16*e; kickY+=(idx===2?18:6)*e; rot+=dir*.038*e
   }
  })
  rot+=Math.sin(p*42)*.024*clamp(p/1.4)
 }else if(flash<.65){
  zoom=1-CAMERA.burstRecoil*Math.exp(-flash*7.5)*Math.cos(flash*15)
  kickY-=24*Math.exp(-flash*9)
 }else if(p>TIMING.feverStart&&p<TIMING.stops[1]){
  const fv=smooth((p-TIMING.feverStart)/.85)
  zoom=1+CAMERA.feverZoom*fv+.05*pause
  rot=Math.sin((p-TIMING.feverStart)*8.2)*CAMERA.feverTilt*fv*(1-pause)
  for(const nt of TIMING.feverNotches){
   const dt=p-nt
   if(dt>=0&&dt<.18){const e=Math.exp(-dt*18);zoom+=.035*e;kickY+=8*e}
  }
 }else if(third>=0&&third<.55){
  zoom=1-CAMERA.jackpotRecoil*Math.exp(-third*7.5)*Math.cos(third*16)
 }

 if(p>=TIMING.stops[0]&&p<TIMING.stops[0]+.35){const e=Math.exp(-(p-TIMING.stops[0])*12);kickX-=16*e;rot-=.025*e}
 if(p>=TIMING.stops[2]&&p<TIMING.stops[2]+.35){const e=Math.exp(-(p-TIMING.stops[2])*12);kickX+=18*e;rot+=.028*e}

 const shakeEvents=[
  ...TIMING.hits.map((ht,i)=>[ht,SHAKE.hits[i]??10]),
  [TIMING.burst,SHAKE.burst],[TIMING.stops[0],SHAKE.reelLocks[0]],[TIMING.stops[2],SHAKE.reelLocks[2]],
  ...TIMING.feverNotches.map((nt,i)=>[nt,SHAKE.feverNotches[i]??6]),
  [TIMING.stops[1],SHAKE.reelLocks[1]]
 ]
 let shake=Math.max(0,...shakeEvents.map(([k,amp])=>(!Number.isFinite(k)||k>p)?0:Math.exp((k-p)*SHAKE.decay)*amp))
 if(p>TIMING.squeezeStart&&p<TIMING.burst)shake=Math.max(shake,4+smooth((p-TIMING.squeezeStart)/.56)*11)
 const sx=kickX+shake*(Math.sin(p*135)+.45*Math.sin(p*217))*.78
 const sy=kickY+shake*(Math.cos(p*163)+.45*Math.cos(p*241))*.78

 ctx.save()
 ctx.translate(C+sx,H*.5+sy);ctx.rotate(rot);ctx.scale(zoom,zoom);ctx.translate(-C,-H*.5)

 if(flash>0){
  const feverAmt=clamp((p-TIMING.feverStart)/.95)
  prismFan(C,H*.68,wt*(activeTier==='gold'?2.6:1.5),(.82-.64*pause-.26*heroClear)*(activeTier==='blue'?.45:activeTier==='purple'?.68:1),activeTier==='gold'?Math.max(.55,feverAmt):0)
  speed(C,H*.68,wt,.72*(1-pause)*(1-heroClear*.65)*(activeTier==='blue'?.45:1),tCol,activeTier==='gold'?108:64)
  halo(C,H*.72,R*2.25,tCol,.46-heroClear*.14)
  if(p>TIMING.feverStart)halo(C,H*LAYOUT.reelY,R*2.35,tCol,.44+feverAmt*.20-heroClear*.16)
  rune(C,H*.76,R*2.05,.78,wt*1.2,.18,tCol)

  if(third>0){
   halo(C,H*LAYOUT.reelY,W*.76,tCol,.82*Math.exp(-third*5.2))
   flare(C,H*LAYOUT.reelY,W*.86,PALETTE.ivory,Math.exp(-third*6.5))
  }
  if(p>=TIMING.reelLaunch){
   for(const j of [0,2,1])reel(j,p,wt)
   if(TIMING.feverLight&&p>TIMING.feverStart&&p<TIMING.stops[1]){
    const dx=Math.min(W*LAYOUT.reelSpreadW,H*LAYOUT.reelSpreadH), yR=H*LAYOUT.reelY, rim=Math.min(R*.65,W*.122)
    const fa=clamp((p-TIMING.feverStart)/.26)*(1-pause*.65), fSeed=Math.floor(p*26)
    lightningArc(C-dx+rim*.92,yR,C-rim*1.04,yR,PALETTE.aqua,fa,fSeed,26)
    lightningArc(C-dx+rim*.92,yR-12,C-rim*1.04,yR+10,PALETTE.ivory,fa*.84,fSeed+33,19)
    lightningArc(C+dx-rim*.92,yR,C+rim*1.04,yR,PALETTE.violet,fa,fSeed+99,26)
    lightningArc(C+dx-rim*.92,yR-12,C+rim*1.04,yR+10,tCol,fa*.84,fSeed+133,19)
    lightningArc(C,H*.75,C,yR+rim*1.05,tCol,fa*.96,fSeed+177,20)
    shine(C-rim*1.04,yR,12*fa,PALETTE.aqua,fa);shine(C+rim*1.04,yR,12*fa,PALETTE.violet,fa)
    const feverTitle=activeTier==='gold'?'⚡ 天机沸腾 · 绝品降世 ⚡':'⚡ 紫霄聚灵 · 仙品显现 ⚡'
    gildedPill(feverTitle,C,W<H?H*.145:H*.105,Math.min(W*.032,H*.030,18),fa*(.75+.25*Math.sin(p*22)),tCol,'rgba(24,18,46,0.82)')
   }
  }
  if(pause>.02){
   tensionVignette(pause)
   flare(C,H*LAYOUT.reelY,W*.98,PALETTE.ivory,pause)
  }
 }

 vault(t,p,wt)
 ctx.restore()

 // Front canvas: Shock-edge, Tiered Fireworks, Treasure Showers, Rolling Spirit Stones & Tap Bursts!
 ctx=front
 const shockPulse=Math.max(
  ...TIMING.hits.map(ht=>p>=ht&&p<ht+.22?1-(p-ht)/.22:0),
  flash>=0&&flash<.38?1-flash/.38:0,
  third>=0&&third<.45?1-third/.45:0
 )
 if(shockPulse>.02)shockEdge(shockPulse,tCol)

 for(let fi=0;fi<Math.min(TIMING.fwCount,FW_WAVES.length);fi++){
  const fw=FW_WAVES[fi]
  const fwStart=fi===0?TIMING.stops[0]:fi===1?TIMING.stops[2]:(TIMING.stops[1]+(fi-2)*.09)
  if(p>=fwStart)firework(W*fw.x,H*fw.y,p-fwStart,fw.r,activeTier==='gold'?fw.col:tCol,fw.seed)
 }
 const showerMul=activeTier==='gold'?1:activeTier==='purple'?.58:.28
 showers(flash,C,H*.54,Math.round(205*showerMul),activeTier==='gold'?1.04:.86,301)
 showers(p-TIMING.stops[0],C-W*.30,H*.38,Math.round(64*showerMul),.70,122)
 showers(p-TIMING.stops[2],C+W*.30,H*.38,Math.round(64*showerMul),.70,246)
 if(third>=0){
  const spread=out(third/.48)
  seals(C,H*LAYOUT.reelY,Math.min(W*.14,R*.72)*(1.65+spread*.92),third*2.2,.96*(1-spread*.85),tCol)
  ring(C,H*LAYOUT.reelY,Math.max(W,H)*.66*spread,tCol,1-spread,5.5*(1-spread)+1)
  showers(third,C-W*.24,H*.48,Math.round(120*showerMul),.98,17)
  showers(third,C+W*.24,H*.48,Math.round(120*showerMul),.98,106)
  const rMeta=PALETTE.rarity[activeTier]||PALETTE.rarity.gold
  lettering(currentSet[3],C,H*LAYOUT.bannerY,Math.min(W*.108,H*.10)*(1+.45*Math.exp(-third*13)),tCol,1,rMeta.seal)
 }

 // Vampire-Crawlers-style Rolling Spirit-Stone Jackpot Counter tucked symmetrically in top-right corner!
 if(flash>.12){
  const stones=rollingStones(p)
  const pillA=clamp((flash-.12)/.28)
  const fsz=Math.max(12,Math.min(W*.024,H*.028,17))
  const label=`✦ 祥瑞灵石 +${stones}`
  ctx.save();ctx.font='600 '+fsz+'px "Microsoft YaHei", "PingFang SC", sans-serif'
  const pw=ctx.measureText(label).width+fsz*1.9
  ctx.restore()
  gildedPill(label,W-14-pw/2,34,fsz,pillA,PALETTE.gold,'rgba(8,28,42,0.86)')
 }

 // Interactive tap-chest bonus spark bursts!
 const nowS=nowMs()/1000
 for(const tb of tapBursts){
  const dt=nowS-tb.at
  if(dt>=0&&dt<.55){
   burst(tb.x,tb.y,dt/.55,R*.72,PALETTE.gold,20)
   showers(dt,tb.x,tb.y,14,.55,tb.seed)
  }
 }

 if(burstImpact)impactFrame(1,C,H*.50)
 if(jackpotImpact)impactFrame(.96,C,H*LAYOUT.reelY)
 if(frz&&frz.idx<3&&frz.u<.55)shockEdge(.95,frz.idx===2?PALETTE.gold:PALETTE.aqua)
 ctx=back
}

// ==================== HERO SHOWCASE PEDESTAL (神兵定格凝视!) ====================
function drawHeroShowcase(tile,title,subtitle,sealText,rankLabel,t,holdProgress,isEvo){
 const cy=H*.445
 const fadeIn=smooth(holdProgress/.16), fadeOut=1-smooth((holdProgress-.84)/.16), a=fadeIn*fadeOut
 const bob=Math.sin(t*3.8)*6
 const pedR=Math.min(W*.22,H*.245)*(isEvo?1.08:.92)
 const col=isEvo?PALETTE.gold:PALETTE.aqua

 // Subtle dark radial backdrop so the synthesized weapon pops with 100% jewel-like clarity!
 ctx.save()
 const dim=ctx.createRadialGradient(C,cy,pedR*.2,C,cy,Math.max(W,H)*.7)
 dim.addColorStop(0,'rgba(8,24,38,0.42)')
 dim.addColorStop(.55,'rgba(6,18,32,0.68)')
 dim.addColorStop(1,'rgba(4,12,24,0.82)')
 ctx.globalAlpha=a;ctx.fillStyle=dim;ctx.fillRect(0,0,W,H)
 ctx.restore()

 prismFan(C,cy,t*.55,.32*a,isEvo?.85:.25)

 // Translucent dark-jade Bagua Pedestal Disc behind the weapon
 ctx.save();ctx.globalAlpha=.92*a
 const disc=ctx.createRadialGradient(C,cy+bob-pedR*.2,pedR*.08,C,cy+bob,pedR)
 if(isEvo){disc.addColorStop(0,'#4f3d1d');disc.addColorStop(.68,'#18272e');disc.addColorStop(1,'#091822')}
 else{disc.addColorStop(0,'#1b5060');disc.addColorStop(.70,'#0c2738');disc.addColorStop(1,'#061624')}
 ctx.fillStyle=disc;ctx.beginPath();ctx.arc(C,cy+bob,pedR,0,tau);ctx.fill()
 ctx.restore()

 // Counter-rotating Bagua & rune halos
 rune(C,cy+bob,pedR*1.12,.92*a,t*.65,1,col)
 seals(C,cy+bob,pedR*1.26,-t*.42,.68*a,PALETTE.ivory)
 ring(C,cy+bob,pedR,col,.95*a,3.2);ring(C,cy+bob,pedR*.90,PALETTE.ivory,.62*a,1.1)
 halo(C,cy+bob,pedR*1.45,col,.36*a)

 // Magnified, crystal-clear pixel weapon sprite!
 const wSize=pedR*1.68*(.92+.08*outBack(holdProgress/.22))
 weapon(tile,C,cy+bob,wSize,Math.sin(t*2.4)*.045,a)

 // Animated diagonal specular gleam sweeping across the weapon!
 const gleam=(holdProgress*1.8)%1.1
 if(gleam<.75){
  ctx.save();ctx.beginPath();ctx.arc(C,cy+bob,pedR*.88,0,tau);ctx.clip()
  ctx.globalCompositeOperation='lighter'
  const gx=C+(gleam/.75*2-1)*pedR*1.3
  line(gx-pedR*.4,cy+bob+pedR,gx+pedR*.4,cy+bob-pedR,PALETTE.ivory,.48*a,pedR*.18)
  ctx.restore()
 }

 // 4 corner diamond star twinkles around the pedestal
 for(let i=0;i<4;i++){
  const ang=i*tau/4+tau/8+t*.3
  const sx=C+Math.cos(ang)*pedR*1.04, sy=cy+bob+Math.sin(ang)*pedR*1.04
  shine(sx,sy,(7+3*Math.sin(t*6+i*1.7))*a,i%2?PALETTE.ivory:col,a)
 }

 // Top rank badge + Bottom bold calligraphy & clear subtitle!
 if(rankLabel)gildedPill(rankLabel,C,cy-pedR*1.30,Math.min(W*.026,H*.028),a,col,isEvo?'rgba(42,26,12,0.88)':'rgba(8,32,44,0.88)')
 lettering(title,C,cy+pedR*1.28,Math.min(W*.098,H*.096)*(.95+.05*outBack(holdProgress/.22)),isEvo?PALETTE.gold:PALETTE.ivory,a,sealText)
 if(subtitle){
  ctx.save();ctx.globalAlpha=.94*a
  ctx.font='600 '+Math.min(W*.030,H*.030)+'px "Microsoft YaHei", "PingFang SC", sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.strokeStyle='#061826e0';ctx.lineWidth=4;ctx.strokeText(subtitle,C,cy+pedR*1.66)
  ctx.fillStyle=isEvo?'#ffeeb5':'#c9f4ec';ctx.fillText(subtitle,C,cy+pedR*1.66)
  ctx.restore()
 }
}

// ==================== COMBAT & EVOLUTION PLAYBACK ====================
function flight(x,y,ang,dist,len,alpha,blade){
 const dx=Math.sin(ang),dy=-Math.cos(ang),xx=x+dx*dist,yy=y+dy*dist
 ctx.save();ctx.globalCompositeOperation='lighter'
 for(let j=0;j<3;j++){
  const w=[16,6,2][j]
  line(xx,yy,xx-dx*len,yy-dy*len,j===2?PALETTE.ivory:PALETTE.aqua,alpha*[.30,.66,1][j],w)
 }
 halo(xx,yy,26,PALETTE.aqua,.78*alpha)
 ctx.restore()
 weapon(blade,xx,yy,blade===2?102:60,ang,alpha);shine(xx+dx*20,yy+dy*20,7,PALETTE.ivory,alpha)
}
function slash(p,rad,col=PALETTE.aqua){
 if(p<0||p>=1)return
 const a=1-p**2,th=out(p)*tau-2.5
 ctx.save();ctx.globalCompositeOperation='lighter'
 for(let j=0;j<18;j++){
  const r=rad*(.44+.56*out(p))*(1-j*.007)
  ring(C,Y+9,r,j<4?PALETTE.ivory:col,a*(1-j/18)*.88,1.5+j*.85,.34,th-j*.18,.30)
 }
 const xx=C+rad*Math.cos(th)*out(p),yy=Y+rad*.34*Math.sin(th)*out(p)
 shine(xx,yy,14,PALETTE.ivory,a);halo(xx,yy,28,col,a*.75)
 ctx.restore()
}
function wolfHitSparks(t){
 const p=clamp((t-.12)/.54)
 if(p<=0||p>=1)return
 for(const wx of [C-W*LAYOUT.wolfOffsetW,C+W*LAYOUT.wolfOffsetW]){
  burst(wx,Y+H*LAYOUT.wolfOffsetH,p,R*.66,PALETTE.aqua,26)
  if(p<.35)flare(wx,Y+H*LAYOUT.wolfOffsetH,R*1.08,PALETTE.ivory,1-p/.35)
 }
}
function cast(t,evo){
 const p=clamp(t/.68), glow=.74+.16*Math.cos(3.2*t), color=evo?PALETTE.gold:PALETTE.aqua, base=Y+H*.074
 halo(C,base,R*1.08,color,glow*.68,.24)
 rune(C,base,R*(.72+.26*out(p)),.90,-.36*t,.30,color)
 if(evo){
  ctx.save();ctx.translate(C,base);ctx.scale(1,.31)
  seals(0,0,R*.92,-.36*t,.92,PALETTE.gold);ctx.restore()
  for(const d of [-1,1]){
   const n=t*.52+d*Math.PI/2
   talisman(C+d*R*(1.04+.15*Math.cos(n)),Y-R*(.24+Math.sin(n)*.15),Math.max(1.3,R*.015),.21*Math.cos(n*3),.88)
  }
 }
 burst(C,Y,clamp(t/.58),R*(evo?2.85:1.72),color,evo?78:42)
 if(reward===3){
  for(let j=0;j<4;j++){
   const spread=smooth((t-.06)/.24)-smooth((t-.40)/.30)
   const angle=(j-1.5)*.66+Math.sign(j-1.5)*.40*spread
   const d=R*.82+Math.min(C*.88-R*.82,R*(j===1||j===2?.72:1.95))*spread
   const u=clamp((t-.66)/.28)
   flight(C,Y,angle,d+Math.sin(t*2.4+j)*3.5,18+(1-u)*Math.min(d*.82,108),.98,0)
  }
  slash((t-.52)/.50,R*1.78,PALETTE.aqua);wolfHitSparks(t)
 }else if(reward===4){
  slash(t/.52,R*1.62,PALETTE.aqua);slash((t-.20)/.56,R*2.02,PALETTE.gold)
  if(t<.58)flight(C,Y,.92,3.1*R*out(t/.56),134,1-(t/.58)**3,0)
  wolfHitSparks(t)
 }else if(reward===0&&options[0][0]===4){
  for(const dir of [-1,1]){
   const xx=C+dir*R*1.42*Math.sin(p*tau),yy=Y-R*.92*Math.sin(p*Math.PI)
   halo(xx,yy,58,'#ff7a1d',1-p);ring(xx,yy,28,'#ffe272',1-p,4.5);shine(xx+16,yy,8,PALETTE.ivory,1-p)
  }
 }else if(reward===0&&options[0][0]===6){
  for(const a of [-1.52,-.36,.80])flight(C,Y,a,out(p)*R*2.35,68,1-p,6)
 }else if(reward===2&&options[2][0]===16){
  for(const d of [-1,1]){
   const x=C+d*.31*W
   lightningArc(x,0,x,Y,'#b382ff',1-p,Math.floor(t*18)+d*9,22);burst(x,Y,p,R*1.15,'#c891ff',36)
  }
 }else if(reward===2&&options[2][0]===14){
  const x=C+W*.3
  weapon(14,x,H*.62*out(t/.28),R*1.08,.07,1-p**3);burst(x,H*.66,(t-.24)/.49,R*1.52,PALETTE.gold,48)
 }else if(reward===1)slash(t/.53,R*1.48,PALETTE.aqua)
 else if(reward===0&&p<1)flight(C,Y,1.17,3.5*R*out(p),135,1-p**3,2)
 else if(reward===2){
  const r=R*.58*(1+.20*Math.exp(-p*5)*Math.sin(p*18))
  halo(C,Y,r*1.2,PALETTE.aqua,.34);ring(C,Y,r,PALETTE.aqua,glow,2.5);ring(C,Y,r*.94,PALETTE.ivory,.88,1)
  for(let j=0;j<6;j++)shine(C+r*Math.cos(j*tau/6+t),Y+r*Math.sin(j*tau/6+t),5,PALETTE.ivory,1)
 }
 if(reward!==3){
  const x=C+R*.74,y=Y-R*.32+Math.sin(t*3)*4
  halo(x,y,42,color,.50);weapon(options[reward][0],x,y,evo?68:50,.15)
 }
}

function playback(t){
 const evo=reward===3||reward===4, scrap=reward===5
 const E=TIMING.evo, N=TIMING.normal
 const end=evo?E.end:N.end
 if(reduced)t=5
 if(t>=(scrap?.26:end)&&words.hidden)result()

 if(scrap){
  for(let i=0;i<24;i++){
   const p=clamp((t-.015*i)/.58),x=C+Math.cos(11*i)*R*1.48*Math.sin(Math.PI*p),y=H*(.72-.45*p)-Math.sin(Math.PI*p)*(i%4)*26
   halo(x,y,18,i%2?PALETTE.gold:PALETTE.aqua,1-p**3);shine(x,y,7,PALETTE.ivory,1-p**3)
  }
  if(t>.60&&!bar.children.length)replay()
  return
 }

 if(evo&&t<E.end){
  // Trigger haptic & DOM shake at clash & burst milestones
  if(evoMilestone<1&&t>=E.clash){evoMilestone=1;kickDomShake(6.5,.22)}
  if(evoMilestone<2&&t>=E.burst){evoMilestone=2;kickDomShake(SHAKE.dom.evo,.42);haptic(SHAKE.haptic.evoBurst)}

  const y=H*.48
  // PHASE A + B + C (0.00..1.50s): Variable-speed Twin-Blade Spiral -> Clash Freeze -> 11-Sword Eruption!
  if(t<E.heroStart){
   // Variable-speed curve: slow poise -> mid acceleration -> dramatic braking before clash!
   const u=clamp(t/E.clash)
   const p=u<.65?(u/.65)**1.65*.78:(.78+.22*out((u-.65)/.35))
   const s=Math.max(0,t-E.burst), k=out(s/.34)
   const inClashFreeze=(t>=E.clash&&t<E.burst)
   const evoImpact=(t>=E.burst&&t<E.burst+.085)?1:0
   const shake=t>=E.burst?Math.exp(-s*8)*22:inClashFreeze?14:smooth(p)*7
   const zoom=t<E.clash?(1+CAMERA.evoChargeZoom*p):inClashFreeze?CAMERA.evoFreezeZoom:(1-CAMERA.evoRecoil*Math.exp(-s*8.5))
   const rot=t<E.clash?Math.sin(t*22)*.022*p:0

   ctx.save()
   ctx.translate(C+shake*Math.sin(t*142),y+shake*Math.cos(t*184));ctx.rotate(rot);ctx.scale(zoom,zoom);ctx.translate(-C,-y)
   const vac=inClashFreeze?clamp((t-E.clash-.06)/.09):0
   prismFan(C,y,t*3.0,.80*(1-vac*.65),.88)
   speed(C,y,2-t*1.6,.82*(1-vac*.65),PALETTE.gold,115)
   taiji(C,y,R*(1.38-p*.48+k*.58),t*(inClashFreeze?.18:2.8),.94)
   rune(C,y,R*(1.86-p*.64+k*.50),.96,t*(inClashFreeze?.10:1.6),1,PALETTE.gold)
   seals(C,y,R*(1.86-p*.64+k*.50),t*(inClashFreeze?.10:1.6),.84,PALETTE.ivory)
   arcRibbon(C,y,R*1.84,R*.64,t*12,.94,PALETTE.gold,.31)
   arcRibbon(C,y,R*1.84,R*.64,t*12+Math.PI,.94,PALETTE.aqua,-.31)

   if(t<E.burst){
    const sep=inClashFreeze?.02:(1-p)
    const axL=C-W*.34*sep, axR=C+W*.34*sep
    lightningArc(axL,y,axR,y,PALETTE.gold,clamp(p*1.1),Math.floor(t*30),26)
    for(const dir of [-1,1]){
     const ax=C+dir*W*.34*sep
     halo(ax,y,R*1.15,dir===1?PALETTE.aqua:PALETTE.gold,.85)
     weaponEcho(dir===1?0:1,ax,y,1.60*R,dir*(p*5.0-3.8),1,inClashFreeze?.75:p*.35)
    }
    flare(C,y,(inClashFreeze?W*.95:p*W*.65),inClashFreeze?PALETTE.ivory:PALETTE.gold,inClashFreeze?1:p*.92)
    if(inClashFreeze){tensionVignette(vac);burst(C,y,(t-E.clash)/.18,R*1.6,PALETTE.ivory,42)}
    ctx.restore()
    if(inClashFreeze&&vac<.5)shockEdge(.95,PALETTE.ivory)
    return
   }else{
    const fanFade=1-smooth((t-E.heroStart+.18)/.18)
    skyPillar(C,0,H,R*.56*(1-s/.65),PALETTE.gold,(1-s/.65)*.50,t)
    release(C,y,s,R*1.20,options[reward][0])
    burst(C,y,s/.62,W*.56,PALETTE.gold,92)
    for(let j=-5;j<=5;j++){
     const an=j*.21, dist=R*(.30+k*.76)
     const ax=C+Math.sin(an)*dist*1.88, ay=y+R*.60-Math.cos(an)*dist
     halo(ax,ay,R*.52,j%2?PALETTE.gold:PALETTE.aqua,.58*fanFade)
     weapon(options[reward][0],ax,ay,R*(1.76-Math.abs(j)*.14),an,fanFade)
    }
    ctx.restore()
    ctx=front
    if(s<.38)shockEdge(1-s/.38,PALETTE.gold)
    firework(W*.20,H*.22,s,1.08,PALETTE.aqua,201)
    firework(W*.80,H*.22,s-.08,1.12,PALETTE.gold,219)
    firework(W*.50,H*.15,s-.18,1.02,PALETTE.violet,237)
    showers(s,C,y,165,.95,432)
    lettering(options[reward][1],C,H*.68,Math.min(W*.12,H*.116)*(1+.72*Math.exp(-s*11)),PALETTE.gold,fanFade,'化神')
    if(evoImpact)impactFrame(.96,C,y)
    ctx=back
    return
   }
  }

  // PHASE D (1.50..2.74s): 「神兵定格凝视」— 1.24s CRYSTAL-CLEAR HERO SHOWCASE PAUSE OF SYNTHESIZED WEAPON!
  if(t<E.heroEnd){
   const hp=(t-E.heroStart)/(E.heroEnd-E.heroStart)
   drawHeroShowcase(options[reward][0],options[reward][1],options[reward][4],'化神','✦ 化神神兵 · 极境 ✦',t,hp,true)
   ctx=front
   // Gentle lingering fireworks & celebration embers around the edges (never blocking the center weapon!)
   const s=t-E.burst
   firework(W*.16,H*.22,s,1.02,PALETTE.aqua,201)
   firework(W*.84,H*.22,s-.08,1.05,PALETTE.gold,219)
   showers(s,C,H*.56,120,.88,432)
   ctx=back
   return
  }

  // PHASE E (2.74..2.95s): Golden dive onto 照花台!
  const dp=smooth((t-E.heroEnd)/(E.end-E.heroEnd))
  const dy=H*.445+(Y-H*.445)*dp, sz=R*1.6*(1-.62*dp)
  halo(C,dy,R*(1.1-.4*dp),PALETTE.gold,.85*(1-dp*.3))
  weapon(options[reward][0],C,dy,sz,dp*.35,1-dp*.2)
  return
 }

 // NORMAL WEAPON / ARTIFACT PICKUP WITH CLEAR 0.62s HERO POSE!
 if(!evo&&t<N.end){
  if(t<N.fly){
   const q=out(t/N.fly), x=C+(origin-C)*(1-q), y=H*.445
   halo(x,y,R*1.05,PALETTE.aqua,.76)
   weapon(options[reward][0],x,y,R*(.85+.72*q),-.28*(1-q))
  }else if(t<N.heroEnd){
   const hp=(t-N.fly)/(N.heroEnd-N.fly)
   drawHeroShowcase(options[reward][0],options[reward][1],options[reward][4],'得宝','✦ 获赐灵宝 ✦',t,hp,false)
   burst(C,H*.445,(t-N.fly)/.36,R*1.65,PALETTE.aqua,42)
  }else{
   const dp=smooth((t-N.heroEnd)/(N.end-N.heroEnd))
   const x=C+Math.sin(dp*Math.PI)*R*.32, y=H*.445+(Y-H*.445)*dp
   halo(x,y,R*(.95-.45*dp),PALETTE.aqua,.72)
   weapon(options[reward][0],x,y,R*1.45*(1-.62*dp),.22*dp)
  }
  return
 }

 // SETTLED 照花台 COMBAT SHOWCASE!
 cast(t-end,evo)
 if(evo){
  ctx=front
  showers(t-E.heroStart,C,H*.50,110,.82,432)
  if(t-end<.32)flare(C,Y,W*.62,PALETTE.ivory,1-(t-end)/.32)
  ctx=back
 }
 if(t>end+(evo?.92:.52)&&!bar.children.length)replay()
}

// ==================== MAIN RENDER LOOP ====================
let last=-1
function renderAt(ms){
 const age=(ms-start)/1000
 if(!W||!H)return
 updateDomShake(ms)
 for(const c of [back,front]){c.clearRect(0,0,W,H);c.globalAlpha=1}
 ctx=back
 const t=reduced?.2:ms/1000

 let skyEnergy=0, skyHeat=0
 if(phase==='open'){
  const p=Math.max(0,age*scaleTime)
  skyEnergy=p<TIMING.burst?smooth(p/TIMING.burst)*.72:clamp(.84+.16*Math.sin(p*10))
  skyHeat=p<TIMING.burst?smooth(p/TIMING.burst)*.52:1
 }else if(phase==='choose'||phase==='pair'){
  skyEnergy=.34+.08*Math.sin(t*2.4); skyHeat=.65
 }else if(phase==='take'&&(reward===3||reward===4)){
  skyEnergy=.90; skyHeat=1
 }

 if(!stage.classList.contains('lr-combat'))night.draw(t,phase,skyEnergy,skyHeat)
 motes(t,phase==='take'?.58:phase==='open'?1.35:1)

 if(phase==='idle'){
  vault(t,0,t)
 }else if(phase==='open'){
  const p=Math.max(0,age*scaleTime)
  punctuate(p)
  if(p<TIMING.openDur)reveal(t,p)
  else{fullReveal=true;choose()}
 }else if(phase==='take'){
  playback(age)
 }else if(phase==='choose'||phase==='pair'){
  prismFan(C,H*.56,t*.55,.28,.65)
  const a=phase==='pair'?2:1
  if(fullReveal){
   const z=(ms-spinStart)*scaleTime/1000-TIMING.stops[1]
   const pNow=z+TIMING.stops[1]
   const tCol=(PALETTE.rarity[activeTier]||PALETTE.rarity.gold).col
   ctx=front
   for(let fi=0;fi<Math.min(TIMING.fwCount,FW_WAVES.length);fi++){
    const fw=FW_WAVES[fi]
    const fwStart=fi===0?TIMING.stops[0]:fi===1?TIMING.stops[2]:(TIMING.stops[1]+(fi-2)*.09)
    if(pNow>=fwStart)firework(W*fw.x,H*fw.y,pNow-fwStart,fw.r,activeTier==='gold'?fw.col:tCol,fw.seed)
   }
   const sCnt=activeTier==='gold'?120:activeTier==='purple'?60:24
   showers(z,C-W*.24,H*.48,sCnt,.96,17)
   showers(z,C+W*.24,H*.48,sCnt,.96,106)
   ctx=back
  }
  for(let j=0;j<a;j++){
   const x=a===2?C+(j-.5)*Math.min(W*.46,210):C
   halo(x,H*.51,R*1.65,PALETTE.gold,.26+.09*Math.sin(t*3.2),1.26)
  }
 }
}

function frame(ms){
 requestAnimationFrame(frame)
 if(window.__lrManualClock||!W||!H||document.hidden)return
 if(ms-last<28&&(phase==='idle'||phase==='choose'||phase==='pair'||(phase==='take'&&((ms-start)/1000)>3.6)))return
 last=ms
 renderAt(ms)
}
requestAnimationFrame(frame)

window.__lrDebug={
 getState:()=>({phase,reward,round,elapsed:(nowMs()-start)/1000,openDur:TIMING.openDur,evoEnd:TIMING.evo.end}),
 getAudioLog:()=>audioLog.slice(),
 clearAudioLog:()=>{audioLog.length=0},
 step:(ms)=>{virtualNow=ms;renderAt(ms)},
 clickOpen:()=>open(),
 clickChoose:(idx)=>{const btns=[...grid.querySelectorAll('button')];if(btns[idx])btns[idx].click()},
 renderOfflineAudio:async(sampleRate,durationSec,events)=>{
  const frames=Math.ceil(sampleRate*durationSec)
  const off=new OfflineAudioContext(2,frames,sampleRate)
  const dest=makeChain(off)
  for(const ev of events){
   if(ev.at>=0&&ev.at<durationSec)dispatchSound(off,dest,ev.at,ev.kind,ev.args)
  }
  const rendered=await off.startRendering()
  const ch0=rendered.getChannelData(0), ch1=rendered.getChannelData(1)
  const n=rendered.length, buf=new ArrayBuffer(44+n*4), view=new DataView(buf)
  const str=(o,s)=>{for(let i=0;i<s.length;i++)view.setUint8(o+i,s.charCodeAt(i))}
  str(0,'RIFF');view.setUint32(4,36+n*4,true);str(8,'WAVE');str(12,'fmt ')
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true)
  view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*4,true)
  view.setUint16(32,4,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,n*4,true)
  let o=44
  for(let i=0;i<n;i++){
   const l=Math.max(-1,Math.min(1,ch0[i])), r=Math.max(-1,Math.min(1,ch1[i]))
   view.setInt16(o,l<0?l*32768:l*32767,true);o+=2
   view.setInt16(o,r<0?r*32768:r*32767,true);o+=2
  }
  let bin='';const bytes=new Uint8Array(buf)
  for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(bin)
 }
}
})()
