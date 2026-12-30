// Integer-grid Xianxia panorama with reactive celestial aura, floating peaks, cranes & sky lanterns.
function createNight(canvas){
 const ctx=canvas.getContext('2d',{alpha:false})
 const still=document.createElement('canvas'),ink=still.getContext('2d')
 let c=ink,w=320,h=180,phone=false,painted=-1,lastEnergy=-1
 const rnd=n=>{const x=Math.sin(822+n*78.233)*54535.3;return x-Math.floor(x)}
 const px=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b))}
 function segment(x,y,xx,yy,col){
  const n=Math.ceil(Math.max(Math.abs(xx-x),Math.abs(yy-y)))||1
  for(let k=0;k<=n;k++)px(x+(xx-x)*k/n,y+(yy-y)*k/n,1,1,col)
 }
 function disk(x,y,r,ry,col){
  const ri=Math.max(1,Math.round(ry))
  for(let i=-ri;i<=ri;i++){
   const a=Math.round(Math.sqrt(Math.max(0,1-i*i/(ri*ri)))*r)
   px(x-a,y+i,a*2+1,1,col)
  }
 }
 function star(x,y,tint){
  px(x-1,y,3,1,tint);px(x,y-1,1,3,tint);px(x,y,1,1,'#fffce9')
 }
 function pine(x,y,k,col,facing){
  for(let i=0;i<3;i++){
   const ax=x+facing*i*k*.12,ay=y-k*(i+1)*.33
   segment(ax,ay+k*.35,ax+facing*k*.12,ay,col)
   for(const side of [-1,1]){
    const tx=ax+side*k*(.61-.15*i),ty=ay-side*1.5
    segment(ax,ay+1,tx,ty,col)
    disk(tx,ty-1,Math.round(k*(.37-i*.035)),1,col)
    disk(tx-1,ty-2,Math.round(k*.22),1,col)
   }
  }
 }
 function peachBranch(x,y,k,facing){
  const bark='#1a2438'
  segment(x,y,x+facing*k*.9,y-k*.38,bark)
  segment(x+facing*k*.45,y-k*.19,x+facing*k*.72,y-k*.68,bark)
  const pts=[[facing*k*.52,-k*.25],[facing*k*.85,-k*.42],[facing*k*.72,-k*.68],[facing*k*.35,-k*.34],[facing*k*.98,-k*.22]]
  pts.forEach(([dx,dy],i)=>{
   disk(x+dx,y+dy,2+(i%2),1,'#c66f8d')
   px(x+dx,y+dy-1,2,1,'#ffd2df')
   if(i%2===0)px(x+dx+facing,y+dy,1,1,'#fff3cc')
  })
 }
 function pavilion(x,y,k){
  const col='#102840',roof='#0a2236',tile='#549aa0',rim='#ffd889'
  px(x-6,y-k*8,13,k*8,col)
  for(let i=0;i<k;i++){
   const r=14-i*2,base=y-8*i
   px(x-r+4,base-5,2*r-7,6,col)
   for(let j=-2;j<=2;j++){
    if(Math.abs(j)*3>r-4)continue
    px(x+3*j-1,base-4,2,3,'#e09d54')
    px(x+3*j-1,base-4,1,2,'#fff0b5')
   }
   px(x-r+2,base,2*r-3,1,roof)
   for(let j=-r;j<=r;j++){
    const z=Math.abs(j)/r,high=Math.floor((1-z)**3*5+z**9*3.6)
    px(x+j,base-6-high,1,2+high,roof)
    px(x+j,base-7-high,1,1,z>.85?rim:tile)
   }
   for(const d of [-1,1]){
    px(x+d*(r-1),base-4,1,3,col)
    px(x+d*(r-1),base-2,1,2,'#ffae52')
    px(x+d*(r-1),base-1,1,1,'#fff0b0')
   }
  }
  const a=y-k*8
  px(x,a-12,1,10,roof);px(x-1,a-8,3,1,roof);px(x-1,a-5,3,1,roof)
  px(x,a-13,1,2,'#ffe496')
 }
 function floatingIsle(cx,cy,rw,rh,seed){
  for(let a=-rw;a<=rw;a++){
   const q=Math.abs(a/rw)
   const top=cy-Math.round((1-q*q)*3+Math.sin(a*.6+seed))
   const bot=cy+Math.round((1-q)**1.45*rh+rnd(a+seed)*2)
   px(cx+a,top,1,Math.max(1,bot-top),'#133a55')
   if(a<0)px(cx+a,top,1,Math.max(1,(bot-top)*.45),'#28617a')
   px(cx+a,top,1,1,'#62a4ab')
  }
  // tiny waterfall thread & shrine light
  px(cx+1,cy,1,Math.round(rh*.85),'#59a9b5')
  px(cx-1,cy-4,3,3,'#0e2842')
  px(cx-2,cy-5,5,1,'#498c94')
  px(cx,cy-3,1,2,'#ffe095')
 }
 function crag(cx,y,rise,width,seed,col,facing,pagoda){
  const light=facing>0?1:-1,base=y+rise
  for(let a=-width;a<=width;a++){
   const q=a/width,f=Math.abs(q)
   const delta=Math.floor(Math.max(0,f-.22)*rise*(.58+f*.34)+Math.sin(a*.77+seed)*1.2+rnd(a+seed)*3)
   const cap=pagoda&&Math.abs(a)<12?0:delta
   const top=y+cap
   px(cx+a,top,1,base-top+4,col[0])
   if(a*light>0&&f>.22){
    px(cx+a,top,1,Math.max(1,(rise-cap)*(.14+rnd(Math.floor(a/3)*7+seed)*.68)),col[1])
    if(rnd(a+seed)>.56)px(cx+a,top,1,1+Math.floor(rnd(a+3)*6),col[2])
   }
   if(f<.41&&rnd(seed+a)>.62)px(cx+a,top-1,2,2,col[0])
  }
  if(pagoda)pavilion(cx,y,3)
  else pine(cx-1,y+3,6+seed%3,col[0],facing)
 }
 function cloud(x,y,l,hi,mid,lo){
  const a=Math.floor(l*.16),b=Math.max(2,Math.floor(a*.67))
  for(const [dx,dy,r] of [[-.28,0,b],[0,-b*.27,a],[.24,.08,b],[.4,.34,b*.58]]){
   const k=Math.floor(r),gy=y+dy*b
   disk(x+l*dx,gy,k+1,Math.max(1,k-1),hi)
   disk(x+l*dx,gy+2,k+2,k,mid)
  }
  px(x-l*.67,y,l*1.12,2,mid)
  px(x-l*.36,y+2,l*.99,3,mid)
  px(x-l*.47,y+b,l*1.06,2,lo);px(x-l*.25,y+b+2,l*.98,1,mid)
  px(x-l*.72,y+b+4,l*.37,1,mid)
  px(x+l*.25,y+b+4,l*.46,1,hi)
 }
 function setSize(W,H){
  phone=W/H<.82
  const grid=Math.max(1,Math.min(H/(phone?327:216),W/166))
  w=Math.max(160,Math.round(W/grid));h=Math.max(120,Math.round(H/grid))
  canvas.width=still.width=w;canvas.height=still.height=h
  c=ink;painted=-1;lastEnergy=-1
  // Rich deep-celestial-indigo to jade-mist horizon
  const grad=c.createLinearGradient(0,0,0,h)
  for(const [stop,color] of [[0,'#061129'],[.22,'#0d2649'],[.48,'#154c6f'],[.68,'#3d838e'],[.77,'#69a7a8'],[1,'#06192c']])grad.addColorStop(stop,color)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  // Milky Way diagonal star river band
  for(let i=0;i<w*1.6;i++){
   const u=rnd(i*3.1),x=u*w,y=h*(.52-u*.42)+(rnd(i*5.7)-.5)*h*.18
   if(y<2||y>h*.62)continue
   px(x,y,1,1,['#285575','#3b728e','#5f9ca8','#92d2d2'][i%4])
  }
  // Background stars
  for(let i=0;i<w*h/190;i++){
   const x=rnd(i*2)*w,y=rnd(i*2+1)*h*.64
   px(x,y,1,1,['#3d6880','#4c7996','#6ca0b0','#d3eedf'][i%4])
  }
  // Glowing crescent moon + halo
  const mx=Math.floor(w*(phone?.82:.855)),my=Math.floor(h*(phone?.21:.185)),mr=phone?11:14
  const g=c.createRadialGradient(mx,my,1,mx,my,mr*4.6)
  g.addColorStop(0,'#d4fff268');g.addColorStop(.45,'#78e0de24');g.addColorStop(1,'#88eeee00')
  c.fillStyle=g;c.fillRect(mx-80,my-80,160,160)
  for(let yy=-mr;yy<=mr;yy++)for(let xx=-mr;xx<=mr;xx++){
   if(xx*xx+yy*yy<=mr*mr&&(xx-5)**2+(yy+3)**2>(mr-1)**2)px(mx+xx,my+yy,1,1,'#fff4cc')
  }
  px(mx-23,my+7,22,1,'#7ba4b2');px(mx-17,my+8,10,1,'#4d788f')
  // Big Dipper (北斗七星)
  const stars=[[0,1],[8,5],[16,4],[22,9],[31,8],[30,16],[21,17]]
  for(let i=0;i<stars.length;i++){
   const at=j=>[w*.095+stars[j][0]*(phone?.78:1.36),h*(phone?.19:.13)+stars[j][1]]
   if(i)segment(...at(i-1),...at(i),'#426c8c')
   if(i===6)segment(...at(6),...at(3),'#426c8c')
  }
  stars.forEach(([x,y],i)=>star(w*.095+x*(phone?.78:1.36),h*(phone?.19:.13)+y,i%2?'#99c4ca':'#d2f4e8'))
  // Floating immortal peaks in mid-sky
  floatingIsle(Math.round(w*(phone?.23:.255)),Math.round(h*(phone?.42:.39)),phone?10:15,phone?11:16,13)
  floatingIsle(Math.round(w*(phone?.74:.745)),Math.round(h*(phone?.38:.34)),phone?9:13,phone?10:14,29)
  // Three layered mountain ranges
  for(let layer=0;layer<3;layer++){
   const shades=[['#235a78','#38778c','#609ca8'],['#164461','#26637b','#488992'],['#0d304c','#1b4a65','#3b7083']][layer]
   for(let i=0;i<12;i++){
    const cx=Math.floor((i-.1)*w/10+rnd(i+45)*9)
    const center=Math.abs(cx/w-.5)*2
    const rise=Math.floor(h*(.10+.30*center*center+.10*rnd(18*layer+i)))
    const base=Math.floor(h*(.80+.07*layer))
    crag(cx,base-rise,rise,Math.round(10+rnd(4*i+layer)*22),i+layer*20,shades,cx<w/2?1:-1,false)
   }
  }
  // Foreground left crag with glowing 3-tier immortal pavilion + peach branch
  const base=Math.round(h*(phone?.72:.655)),cx=Math.round(w*(phone?.08:.115))
  crag(cx,base,h-base,phone?23:38,21,['#0d2642','#174059','#2c6175'],1,true)
  pine(cx-12,base+2,8,'#0a243c',-1)
  peachBranch(cx+11,base+7,phone?11:15,1)
  // Foreground right crag with pine, waterfall & peach branch
  const bx=Math.round(w*(phone?.93:.915)),by=Math.round(h*(phone?.68:.605))
  crag(bx,by,h-by,36,15,['#0c2742','#1a445d','#265f70'],-1,false)
  pine(bx-5,by+5,12,'#0a2338',-1)
  peachBranch(bx-14,by+12,phone?10:14,-1)
  for(let i=0;i<3;i++){
   const y=by+i*5+10
   px(bx-8-i*2,y,1,24-i*3,'#58a7b4')
   px(bx-8-i*2,y+2,1,8,'#9be3e8')
  }
  // Distant misty lake & clouds base
  for(let i=0;i<44;i++){
   const x=Math.round(rnd(700+i)*w),y=Math.round(h*(.77+rnd(801+i)*.14))
   disk(x,y,Math.ceil(7+rnd(i+7)*19),4,'#19465b')
  }
  const shade=c.createLinearGradient(0,h*.68,0,h)
  shade.addColorStop(0,'#0b243a00');shade.addColorStop(.52,'#0b263fb8');shade.addColorStop(1,'#061426')
  c.fillStyle=shade;c.fillRect(0,h*.65,w,h*.35)
  c=ctx
 }
 function crane(x,y,u){
  px(x-3,y,6,1,'#eef8f0');px(x+1,y-1,3,1,'#cce8e4')
  px(x+4,y-2,2,1,'#ffd48a');px(x-6,y,3,1,'#142d47')
  const a=Math.round(Math.sin(u)*3)
  segment(x-1,y,x-3,y+a,'#e6f5ea')
  segment(x-3,y+a,x-6,y+a-1,'#173652')
  segment(x,y,x-2,y+Math.round(a*.65),'#97ced2')
 }
 function draw(t,mode,energy=0,heat=0){
  const f=Math.floor(t*18)
  const eQ=Math.round(energy*12)
  if(f===painted&&eQ===lastEnergy)return
  painted=f;lastEnergy=eQ
  c.drawImage(still,0,0)
  // Reactive celestial horizon aurora / Xianxia radiance when chest erupts!
  if(energy>.01){
   const g=c.createRadialGradient(w*.5,h*.56,4,w*.5,h*.56,Math.max(w,h)*.75)
   g.addColorStop(0,heat>.5?`rgba(255,222,126,${(.52*energy).toFixed(3)})`:`rgba(116,255,234,${(.42*energy).toFixed(3)})`)
   g.addColorStop(.45,heat>.5?`rgba(255,134,88,${(.28*energy).toFixed(3)})`:`rgba(110,168,255,${(.22*energy).toFixed(3)})`)
   g.addColorStop(1,'rgba(8,22,44,0)')
   c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  // Twinkling celestial stars + occasional sword-light shooting star across upper sky!
  for(let i=0;i<14;i++){
   const tw=.4+.6*Math.sin(t*3.2+i*2.1)
   if(tw>.72){
    const sx=Math.round(rnd(310+i)*w),sy=Math.round(rnd(410+i)*h*.46)
    c.globalAlpha=tw*.85;px(sx,sy,1,1,i%3===0?'#ffe7a3':'#d6fff7')
   }
  }
  const meteorCycle=(t*.26)%1
  if(meteorCycle<.22){
   const u=meteorCycle/.22, mx=w*(.22+u*.42), my=h*(.09+u*.16)
   c.globalAlpha=Math.sin(u*Math.PI)*.82
   segment(mx,my,mx-12,my-5,'#8ff7f0')
   px(mx,my,2,1,'#fffbe0')
  }
  c.globalAlpha=1
  // Drifting immortal cloud sea (tinted warmer during eruption!)
  const hi1=energy>.35?'#7bb4b6':'#4e8993', mid1=energy>.35?'#3f7a8b':'#2f697c', lo1='#215068'
  const hi2=energy>.35?'#467387':'#28576f', mid2='#18405a', lo2='#13324b'
  for(let j=0;j<10;j++){
   const side=j%2===0?1:-1
   const x=(side>0?0:w)+side*(w*(.025+.087*Math.floor(j/2))+Math.sin(t*.16+2.3*j)*10)
   const y=h*(.74+.045*Math.sin(j+4))
   cloud(x,y,28+Math.floor(rnd(j)*20),hi1,mid1,lo1)
  }
  for(let j=0;j<9;j++){
   const x=(j%2?w:0)+(j%2?-1:1)*(w*.121*Math.floor(j/2)+12*Math.sin(t*.25+j*4))
   cloud(x,h*(.83+.044*Math.sin(j*6.5)),45+Math.round(12*Math.cos(j*4)),hi2,mid2,lo2)
  }
  // Rising sky lanterns (孔明灯) — accelerate upward during chest hype!
  const speedMul=1+energy*1.8
  for(let i=0;i<15;i++){
   const r=i%2?1:-1
   const prog=(t*.034*speedMul+rnd(2*i+4))%1
   const x=(r<0?w:0)+r*(w*(.022+rnd(8*i+2)*.29)+Math.sin(t*.82+i)*3.5)
   const y=h*(.78-prog*.54)
   const a=Math.sin(prog*Math.PI)
   c.globalAlpha=a*.96
   px(x-1,y-2,3,3,'#da7d42');px(x,y-2,1,2,'#ffe7a8');px(x,y+1,1,1,'#ffbe66')
   if(energy>.25){c.globalAlpha=a*.38;px(x-2,y-3,5,5,'#ffd97d')}
  }
  // Immortal cranes gliding across the night sky
  c.globalAlpha=.9
  for(let i=0;i<3;i++){
   const xx=(w+72)*((t*.042+.64)%1)-10*i-10
   const yy=h*(phone?.275:.265)+Math.round(Math.sin(i*4+t*.96)*2)+i*3
   crane(Math.round(xx),Math.round(yy),t*4.3+i*.75)
  }
  // Shimmering water reflection bands at bottom
  c.globalAlpha=.24+energy*.22
  for(let i=0;i<8;i++){
   const wy=Math.round(h*(.88+i*.015))
   const wl=Math.round((10+rnd(i+90)*26)*(1+energy*.5))
   const wx=Math.round(w*.5+Math.sin(t*1.6+i*2.3)*w*.28-wl*.5)
   px(wx,wy,wl,1,energy>.35?'#ffe6a0':'#8ce6e4')
  }
  c.globalAlpha=1
  const cover=mode==='idle'?.06:mode==='open'?Math.max(.04,.24-.20*energy):.28
  c.fillStyle='rgba(2,14,30,'+cover+')';c.fillRect(0,0,w,h)
 }
 return {setSize,draw}
}
