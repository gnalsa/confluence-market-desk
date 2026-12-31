// Short vertical stories drawn from the published feed. Every number comes from ideas.json.
// Drawing is a pure function of (story, seconds), so the page and the MP4 exporter share it.
function reelKit(){
const W=1080,H=1920
const C={bg:'#080b0f',ink:'#f4f7f5',dim:'#93a2ad',line:'#26313a',lime:'#c1fa83',up:'#40d2aa',down:'#ff787e',gold:'#ffca72'}
const TONE={Target:C.up,Open:C.lime,Missed:C.gold,Ambiguous:C.gold,Stopped:C.down,Invalidated:C.down,Waiting:C.dim,Confirmed:C.lime}
const FACE='-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ease=x=>1-(1-clamp(x))**3
const pop=x=>{x=clamp(x);return 1+2.4*(x-1)**3+1.4*(x-1)**2}
const mix=(a,b,p)=>a+(b-a)*p
const day=(iso,o)=>new Date(iso+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',...o})
const short=iso=>day(iso,{month:'short',day:'numeric'})
const price=n=>{const v=Math.abs(n);return (n<0?'−':'')+v.toLocaleString('en-US',v>=10000?{maximumFractionDigits:0}:{minimumFractionDigits:2,maximumFractionDigits:2})}
const signed=(n,d=1)=>(n>=0?'+':'−')+Math.abs(n).toFixed(d)
const plural=(n,s)=>n+' '+s+(n===1?'':'s')

// ---- Stories ------------------------------------------------------------
const LABEL={Invalidated:'STOP HIT FIRST',Missed:'TARGET, NO ENTRY',Ambiguous:'TOO CLOSE TO CALL',Stopped:'STOPPED OUT',Target:'TARGET HIT'}
const GROUPS=[['Target','Hit the target'],['Stopped','Stopped out'],['Open','Entered, still open'],['Confirmed','Confirmed, no entry'],['Waiting','Still waiting'],['Missed','Ran without an entry'],['Ambiguous','Too close to call'],['Invalidated','Stop hit before entry'],['On hold','On hold, no score']]
function words(a){
 const {k,status,n,at,card}=a,verb=k>0?'long':'short',ran=k*(a.close-card.target)>0,back=k*(a.close-card.entry)>0
 const when=at<0?'':short(a.bars[at][0]),span=plural(at+1,a.crypto?'day':'session')
 if(!n)return {hook:['The plan','is set.'],lesson:'No completed candle since publication yet.'}
 if(status==='Invalidated')return {
  hook:ran?['Stopped first.','Then it ran.']:back?['Stopped first.','Then it turned.']:['Wrong, and','wrong fast.'],
  lesson:ran?`The ${verb} idea died in ${span}. Price later passed the old target without a trade.`:back?`The ${verb} idea died in ${span}. Price has since recovered. No trade was ever entered.`:`The stop level traded on ${when}, before any entry. No trade.`}
 if(status==='Missed')return {hook:['Right call.','No trade.'],lesson:`Price reached the target on ${when} without returning to the entry. A miss counts as a miss.`}
 if(status==='Ambiguous')return {hook:['Stop or target?','Both. Same day.'],lesson:a.entered?`On ${when} one daily candle touched both exits. Daily data cannot say which came first, so it stays unscored.`:`On ${when} one daily candle touched the entry and an exit. The order is unknown, so it stays unscored.`}
 if(status==='Target')return {hook:['The plan','played out.'],lesson:`Entry, then target on ${when}. Before fees and slippage.`}
 if(status==='Stopped')return {hook:['Entered.','Lost 1R.'],lesson:`Entry, then stop on ${when}. Before fees and slippage.`}
 if(status==='Open')return {hook:['Still in play.',signed(a.r,2)+'R so far.'],lesson:`Hypothetical entry ${short(a.entered)}. Neither the stop nor the target has traded.`}
 if(status==='Confirmed')return {hook:['It broke out.','No entry yet.'],lesson:'Waiting for price to come back to the entry.'}
 return {hook:['Still waiting','for the trigger.'],lesson:`No daily close ${k>0?'above':'below'} the trigger yet.`}
}
function build(feed,reads=[]){
 const review=feed.sources?.followUp,stories=[]
 const usable=review&&review.edition===feed.asOf&&review.published===feed.published
 for(const card of feed.cards){
  const state=feed.followUp?.find(x=>x.symbol===card.symbol)
  if(state?.status==='On hold')continue
  const crypto=card.group==='Crypto',cutoff=usable?(crypto?review.cryptoThrough??review.through:review.through):null
  const after=usable?(review.bars[card.symbol]||[]).filter(b=>b[0]<=cutoff):[]
  const bars=after.filter(b=>b[0]>feed.published),n=bars.length
  const past=[...card.bars,...after.filter(b=>b[0]>feed.asOf&&b[0]<=feed.published)].slice(-12)
  const status=n&&state?state.status:'Waiting',k=card.side,close=n?bars[n-1][4]:card.close
  const a={id:card.symbol.toLowerCase()+'-plan',type:'plan',card,crypto,k,status,past,bars,n,close,
   through:n?bars[n-1][0]:feed.asOf,published:feed.published,entered:state?.entered??null,
   at:state?.resolved?bars.findIndex(b=>b[0]===state.resolved):-1,
   move:100*(close/card.close-1),r:k*(close-card.entry)/Math.abs(card.entry-card.stop)}
  a.into=a.entered?bars.findIndex(b=>b[0]===a.entered):-1
  Object.assign(a,words(a))
  a.step=n?clamp(5/n,.26,.7):0
  a.t1=2.5;a.t2=5.9;a.t3=a.t2+(n?n*a.step+(a.at>=0?1.3:0)+.5:0);a.seconds=a.t3+(n?4.4:2)
  a.title=card.name+': '+a.hook.join(' ')
  a.text=`${card.name} (${card.symbol}). ${k>0?'Long':'Short'} plan published ${short(feed.published)}: trigger ${price(card.trigger)}, entry ${price(card.entry)}, stop ${price(card.stop)}, target ${price(card.target)}. ${n?`Close on ${short(a.through)}: ${price(close)}, ${signed(a.move)}% since the plan’s ${price(card.close)} close. `:''}${a.lesson}`
  stories.push(a)
 }
 const rank={Target:0,Stopped:0,Open:1,Ambiguous:2,Missed:3,Invalidated:4}
 stories.sort((a,b)=>(rank[a.status]??5)-(rank[b.status]??5)||Math.abs(b.move)-Math.abs(a.move))
 const tracked=stories.filter(a=>a.n)
 if(tracked.length>1){
  const held=feed.cards.length-stories.length
  const groups=GROUPS.map(([s,label])=>({status:s,label,names:s==='On hold'?feed.followUp.filter(x=>x.status===s).map(x=>x.symbol):tracked.filter(a=>a.status===s).map(a=>a.card.symbol)})).filter(g=>g.names.length)
  const moves=tracked.map(a=>({symbol:a.card.symbol,k:a.k,v:a.k*a.move,through:a.through})).sort((a,b)=>b.v-a.v)
  const count=s=>tracked.filter(a=>a.status===s).length
  const wins=count('Target'),losses=count('Stopped'),right=moves.filter(m=>m.v>0).length
  const through=tracked.map(a=>a.through).sort().at(-1)
  stories.unshift({id:'scoreboard',type:'score',groups,moves,wins,losses,right,held,tracked:tracked.length,total:feed.cards.length,published:feed.published,through,seconds:17.5,title:'How the trade ideas are playing out',
   text:`${feed.cards.length} ideas published ${short(feed.published)}. ${groups.map(g=>g.label+': '+g.names.length).join('. ')}. Through ${short(through)}, ${right} of ${tracked.length} tracked prices moved the way the idea leaned. Completed trades: ${wins} reached the target, ${losses} stopped out.`})
 }
 // Reviewed reads lead. They are frozen, so the newest comes first.
 return [...reads.map(readStory),...stories]
}

// ---- Drawing ------------------------------------------------------------
function painter(g){
 const font=(n,w=800)=>{g.font=`${w} ${n}px ${FACE}`}
 function text(s,x,y,n,c=C.ink,{w=800,align='left',max=0,alpha=1,track=0}={}){
  g.save();g.globalAlpha*=clamp(alpha);g.fillStyle=c;g.textAlign=align;g.textBaseline='alphabetic'
  if('letterSpacing' in g)g.letterSpacing=(track||(n>60?-n*.03:0))+'px'
  font(n,w);while(max&&n>12&&g.measureText(s).width>max)font(--n,w)
  g.fillText(s,x,y);g.restore();return n
 }
 function wrap(s,x,y,n,max,c=C.ink,o={}){
  font(n,o.w||600);const rows=[];let row=''
  for(const word of s.split(' ')){if(row&&g.measureText(row+' '+word).width>max){rows.push(row);row=word}else row=row?row+' '+word:word}
  rows.push(row);rows.forEach((r,i)=>text(r,x,y+i*n*1.3,n,c,{w:600,...o}))
  return rows.length
 }
 const box=(x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,Math.max(0,w),Math.max(0,h),Math.min(r,Math.max(0,w)/2,Math.max(0,h)/2));g.fill()}
 // Words land one at a time.
 function punch(rows,x,y,n,t,c=C.ink,accent=C.lime,max=W-160){
  font(n,850);let size=n
  g.save();if('letterSpacing' in g)g.letterSpacing=-n*.035+'px'
  while(rows.some(r=>g.measureText(r).width>max)){size-=2;font(size,850);if('letterSpacing' in g)g.letterSpacing=-size*.035+'px'}
  let j=0
  rows.forEach((row,i)=>{let X=x
   for(const word of row.split(' ')){
    const p=clamp((t-j*.11)/.28);j++
    const wide=g.measureText(word+' ').width
    if(p>0){g.save();g.globalAlpha*=clamp(p*2.5);g.translate(X,y+i*size*1.04+(1-pop(p))*50);g.fillStyle=i===rows.length-1?accent:c;g.fillText(word,0,0);g.restore()}
    X+=wide
   }})
  g.restore();return size
 }
 function backdrop(t,tone){
  g.globalAlpha=1;g.fillStyle=C.bg;g.fillRect(0,0,W,H)
  for(const [x,y,r,c,a] of [[180+90*Math.sin(t*.45),330+70*Math.cos(t*.4),900,tone,'30'],[940+80*Math.cos(t*.35),1650+90*Math.sin(t*.5),850,'#2f6fae','2e']]){
   const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,c+a);f.addColorStop(1,c+'00');g.fillStyle=f;g.fillRect(0,0,W,H)
  }
  g.strokeStyle='#ffffff08';g.lineWidth=2;g.beginPath()
  const o=(t*16)%120;for(let x=-o;x<W;x+=120){g.moveTo(x,0);g.lineTo(x,H)}for(let y=0;y<H;y+=120){g.moveTo(0,y);g.lineTo(W,y)}g.stroke()
 }
 function chrome(right,foot){
  g.fillStyle=C.lime
  for(let i=0;i<3;i++){g.beginPath();const x=80+i*24;g.moveTo(x,178);g.lineTo(x+20,140);g.lineTo(x+34,140);g.lineTo(x+14,178);g.fill()}
  text('Boiler Room Market',178,174,36,C.ink,{w:700});text(right,W-80,174,30,C.dim,{w:600,align:'right'})
  text(foot,80,1610,27,C.dim,{w:500,max:W-160});text('boilerroommarket.com',80,1660,32,C.lime,{w:700})
 }
 return {text,wrap,box,punch,backdrop,chrome,font}
}
function barTime(a,i){return a.t2+.25+i*a.step+(a.at>=0&&i>a.at?1.3:0)}
function drawPlan(g,a,t){
 const P=painter(g),{card,k}=a,tone=a.n?TONE[a.status]:C.lime,side=k>0?C.up:C.down
 const hit=a.at>=0?barTime(a,a.at)+.22:Infinity,since=t-hit
 P.backdrop(t,t<hit&&t>a.t1&&t<a.t3?'#4a7f9a':tone)
 g.save()
 if(since>0&&since<.45){const s=(1-since/.45)*16;g.translate(Math.sin(since*95)*s,Math.cos(since*80)*s)}
 P.chrome(a.n?'Through '+short(a.through):'Published '+short(a.published),'Research only. Hypothetical plan, daily candles, no fees or slippage.')
 // Hook
 if(t<a.t1+.3){
  g.save();const out=ease((t-a.t1)/.3);g.globalAlpha=1-out;g.translate(0,-140*out)
  P.text(card.symbol,70,720,340,side,{w:900,max:W-140,alpha:clamp(t*8)})
  P.text(card.name+' · '+(k>0?'Long':'Short')+' idea',80,815,46,C.dim,{w:600,alpha:clamp((t-.15)*6)})
  P.punch(a.hook,80,1010,138,t-.12,C.ink,tone)
  g.restore()
 }
 const enter=ease((t-a.t1)/.45)
 if(enter>0){
  g.save();g.globalAlpha=enter;g.translate(0,(1-enter)*110)
  const shown=a.bars.findLastIndex((_,i)=>t>=barTime(a,i)),end=t>=a.t3&&a.n
  // Heading for the current beat
  if(end){
   const p=clamp((t-a.t3)/.9),v=a.move*ease(p)
   P.text('SINCE THE PLAN · '+(k*a.move>=0?'WITH':'AGAINST')+' THE '+(k>0?'LONG':'SHORT')+' IDEA',80,282,30,C.dim,{w:700,track:3})
   P.text(signed(v)+'%',72,440,176,k*a.move>=0?C.up:C.down,{w:900})
   P.text(price(card.close)+'  →  '+price(a.close),80,510,42,C.ink,{w:600})
  }else if(t>=a.t2&&a.n){
   const b=a.bars[Math.max(0,shown)]
   P.text(shown<0?'WHAT HAPPENED NEXT':day(b[0],{weekday:'long'}).toUpperCase(),80,282,30,C.dim,{w:700,track:3})
   if(shown>=0){P.text(short(b[0]),72,400,122,C.ink,{w:900});P.text('Close '+price(b[4]),80,480,48,b[4]>=b[1]?C.up:C.down,{w:700})}
   else P.punch(['What happened','next?'],80,400,108,t-a.t2)
  }else{
   P.text('THE PLAN · '+short(a.published).toUpperCase(),80,282,30,C.dim,{w:700,track:3})
   P.punch([(k>0?'Long':'Short')+' if it closes',(k>0?'above ':'below ')+price(card.trigger)],80,400,104,t-a.t1-.1,C.ink,side)
  }
  // Chart
  const X=70,Y=600,CW=770,CH=700,all=a.past.length+a.n,slot=CW/all,cw=Math.min(48,slot*.66)
  const range=n=>{const r=[...a.past,...a.bars.slice(0,n)];const lo=Math.min(card.stop,card.target,...r.map(b=>b[3])),hi=Math.max(card.stop,card.target,...r.map(b=>b[2])),m=(hi-lo)*.05;return [lo-m,hi+m]}
  const grow=shown>=0?ease((t-barTime(a,shown))/.3):0,r0=range(Math.max(0,shown)),r1=range(shown+1)
  const lo=mix(r0[0],r1[0],grow),hi=mix(r0[1],r1[1],grow),y=v=>Y+(hi-v)/(hi-lo)*CH
  const levels=ease((t-a.t1-.9)/.7)
  if(levels>0){
   g.save();g.globalAlpha*=.13*levels
   P.box(X,Math.min(y(card.entry),y(card.target)),CW*levels,Math.abs(y(card.entry)-y(card.target)),0,C.up)
   P.box(X,Math.min(y(card.entry),y(card.stop)),CW*levels,Math.abs(y(card.entry)-y(card.stop)),0,C.down);g.restore()
  }
  const candle=(b,i,alpha,p)=>{
   const c=b[4]>=b[1]?C.up:C.down,x=X+slot*(i+.5),mid=y((b[2]+b[3])/2),f=v=>mix(mid,y(v),p)
   g.save();g.globalAlpha*=alpha;g.strokeStyle=c;g.lineWidth=Math.max(3,cw*.12);g.beginPath();g.moveTo(x,f(b[2]));g.lineTo(x,f(b[3]));g.stroke()
   const top=Math.min(f(b[1]),f(b[4]));P.box(x-cw/2,top,cw,Math.max(4,Math.abs(f(b[1])-f(b[4]))),5,c);g.restore()
  }
  a.past.forEach((b,i)=>{const p=pop((t-a.t1-.1-i*.05)/.35);if(t>a.t1+.1+i*.05)candle(b,i,t>=a.t2?.42:.9,p)})
  // The gap between the published bars and what came after
  if(a.n){const x=X+slot*a.past.length;g.save();g.globalAlpha*=levels*.7;g.setLineDash([6,12]);g.strokeStyle=C.dim;g.lineWidth=2;g.beginPath();g.moveTo(x,Y-10);g.lineTo(x,Y+CH);g.stroke();g.restore()}
  a.bars.forEach((b,i)=>{const p=(t-barTime(a,i))/.32;if(p>0)candle(b,a.past.length+i,1,pop(p))})
  const marks=[['Target',card.target,C.up],['Entry',card.entry,C.ink],['Stop',card.stop,C.down]].sort((p,q)=>q[1]-p[1])
  // Keep labels apart without moving the lines.
  const at=marks.map(m=>y(m[1]));at[1]=clamp(at[1],at[0]+88,Infinity);at[2]=Math.max(at[2],at[1]+88)
  const over=at[2]-(Y+CH+20);if(over>0)for(let i=2,cap=Y+CH+20;i>=0;i--,cap-=88)at[i]=Math.min(at[i],cap)
  marks.forEach(([name,v,c],i)=>{
   g.save();g.globalAlpha*=levels;g.strokeStyle=c;g.lineWidth=4;g.setLineDash(name==='Entry'?[]:[16,10]);g.beginPath();g.moveTo(X,y(v));g.lineTo(X+CW*levels,y(v));g.lineTo(X+CW*levels+22*levels,at[i]);g.stroke();g.setLineDash([])
   P.text(name,X+CW+32,at[i]-8,27,C.dim,{w:600});P.text(price(v),X+CW+32,at[i]+30,40,c,{w:800,max:175});g.restore()
  })
  if(a.into>=0&&t>barTime(a,a.into)){const p=pop((t-barTime(a,a.into))/.4),x=X+slot*(a.past.length+a.into+.5);g.strokeStyle=C.lime;g.lineWidth=6;g.beginPath();g.arc(x,y(card.entry),26*p,0,7);g.stroke();const Y0=y(card.entry)+(k>0?42:-88);P.box(x-62,Y0,124,46,10,C.lime);P.text('ENTRY',x,Y0+34,30,'#0b1210',{align:'center'})}
  if(since>0){
   const x=X+slot*(a.past.length+a.at+.5),b=a.bars[a.at],ring=clamp(since/.7)
   g.save();g.globalAlpha*=1-ring;g.strokeStyle=tone;g.lineWidth=10;const spots=a.status==='Ambiguous'?[card.stop,card.target]:[a.status==='Missed'||a.status==='Target'?card.target:card.stop]
   for(const v of spots){g.beginPath();g.arc(x,y(clamp(v,b[3],b[2])),20+150*ring,0,7);g.stroke()}g.restore()
  }
  // Verdict stamp
  if(since>0&&!end){
   const p=clamp(since/.22),s=mix(2.1,1,ease(p));g.save();g.globalAlpha*=clamp(p*2)*(1-clamp((since-1.35)/.25));g.translate(W/2,Y+CH/2);g.rotate(-.07);g.scale(s,s)
   P.font(92,900);const w=Math.min(960,g.measureText(LABEL[a.status]).width+80);P.box(-w/2,-86,w,150,22,tone);P.text(LABEL[a.status],0,24,92,'#0b1210',{w:900,align:'center',max:w-60});g.restore()
  }
  // Lower third
  const L=1400
  if(end)P.wrap(a.lesson,80,L+10,45,W-160,C.ink,{alpha:clamp((t-a.t3-.5)*3)})
  else if(t<a.t2){
   const risk=Math.abs(card.entry-card.stop),q=clamp((t-a.t1-1.3)*3)
   P.text('Risk '+price(risk)+'  to make  '+price(Math.abs(card.target-card.entry)),80,L+20,50,C.ink,{w:700,alpha:q,max:W-160});P.text('Every level was fixed before the next candle.',80,L+88,38,C.dim,{w:500,alpha:q})
  }else if(shown>=0){
   const b=a.bars[shown],m=100*(b[4]/card.close-1);P.text(signed(m)+'%',80,L+50,96,k*m>=0?C.up:C.down,{w:900})
   P.text('since the plan, '+(k*m>=0?'with':'against')+' the idea',80,L+105,36,C.dim,{w:500})
   const st=since>0?LABEL[a.status]:a.into>=0&&shown>=a.into?'In the trade':'Watching';P.text(st,W-80,L+45,44,since>0?tone:C.lime,{align:'right',w:800})
  }
  g.restore()
 }
 g.restore()
}
function drawScore(g,a,t){
 const P=painter(g),A=2.8,B=8.4,D=13.2
 P.backdrop(t,t>D?C.gold:C.lime)
 P.chrome('Through '+short(a.through),'Research only. Hypothetical plans, daily candles, no fees or slippage.')
 const scene=(from,to,draw)=>{if(from)from+=.28;if(t<from||t>to+.3)return;const p=ease((t-from)/.35),q=ease((t-to)/.3);g.save();g.globalAlpha=p*(1-q);g.translate(0,(1-p)*90-120*q);draw(t-from);g.restore()}
 scene(0,A,u=>{
  P.text(String(Math.round(a.total*ease(u/.8))),66,800,420,C.lime,{w:900});P.punch(['trade ideas.','How did we do?'],80,960,130,u-.35)
  P.text('Published '+short(a.published)+'. Levels never changed.',80,1190,42,C.dim,{w:500,alpha:(u-1)*4})
 })
 scene(A,B,u=>{
  P.punch(['Where every','idea stands'],80,370,112,u)
  const rows=a.groups,h=Math.min(175,960/rows.length);rows.forEach((r,i)=>{
   const p=ease((u-.5-i*.28)/.4),y=600+i*h,c=TONE[r.status]||C.dim;if(p<=0)return
   g.save();g.globalAlpha*=p;g.translate((1-p)*-120,0);P.box(80,y-6,10,h-34,5,c)
   P.text(String(r.names.length),215,y+88,110,c,{w:900,align:'right'})
   P.text(r.label,250,y+40,46,C.ink,{w:700});P.text(r.names.join('  '),250,y+92,33,C.dim,{w:600,max:W-330});g.restore()
  })
 })
 scene(B,D,u=>{
  P.punch(['Did price go','the idea’s way?'],80,370,108,u)
  const n=a.moves.length,h=Math.min(78,880/n),big=Math.max(...a.moves.map(m=>Math.abs(m.v))),x0=640
  a.moves.forEach((m,i)=>{const p=ease((u-.4-i*.09)/.5);if(p<=0)return;const y=590+i*h,w=Math.abs(m.v)/big*255*p,c=m.v>=0?C.up:C.down
   P.text(m.symbol,80,y+h*.55,h*.5,C.ink,{w:800,alpha:p});P.text(m.k>0?'long':'short',235,y+h*.55,h*.38,C.dim,{w:500,alpha:p})
   P.box(m.v>=0?x0:x0-w,y+4,w,h-20,8,c);P.text(signed(m.v*p)+'%',m.v>=0?x0+w+16:x0+16,y+h*.55,h*.45,c,{w:800,alpha:p})
  })
  P.text('Price change in the idea’s direction since the plan. Not trade results.',80,1535,32,C.dim,{w:500,max:W-160,alpha:(u-1)*3})
 })
 scene(D,99,u=>{
  const done=a.wins+a.losses
  P.punch(done?['Finished trades:',a.wins+' won, '+a.losses+' lost']:[a.right+' of '+a.tracked+' went our way.','Zero finished trades.'],80,620,118,u,C.ink,C.gold)
  P.wrap(done?'Measured from the published entry, stop and target. Levels never changed.':'Being right on direction is not a trade. The entry, stop and target decide what counts.',80,900,54,W-160,C.ink,{alpha:(u-.7)*3})
 })
}
// ---- Price action reads ------------------------------------------------
// A reviewed script over frozen candles. Each phrase, level and mark is placed by the script, not a template.
const FIELD={open:1,high:2,low:3,close:4},SPAN={'15m':9e5,'1H':36e5,'4H':144e5,'1D':864e5,'1W':6048e5}
const FRAME={'15m':'15 minute','1H':'1 hour','4H':'4 hour','1D':'Daily','1W':'Weekly'}
const nyTime=t=>new Date(t).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'})
function readStory(r){
 const at=ref=>r.bars[ref[0]].find(b=>b[0]===Date.parse(ref[1]))[FIELD[ref[2]]]
 let t=0
 const beats=r.beats.map(b=>{
  const start=t,cues=b.say.map(s=>{const c={s,t};t+=Math.max(1.15,s.split(' ').length/3+(/[.?!]$/.test(s)?.42:.12));return c})
  t+=.35
  const rows=r.bars[b.tf].filter(x=>x[0]>=Date.parse(b.from)&&(!b.to||x[0]<=Date.parse(b.to)))
  const cue=i=>i<cues.length?cues[i].t:t,v=b.reveal,k=v?rows.findIndex(x=>x[0]>=Date.parse(v.from)):rows.length
  // Hidden candles arrive with the sentence that describes them.
  const born=rows.map((_,i)=>{if(i<k)return -1
   if(v.steps){let n=i-k;for(const [j,count] of v.steps){if(n<count)return cue(j)+.15+n*.45;n-=count}return cue(cues.length)}
   const a=cue(v.on)+.15,z=v.until==null?a+.1:cue(v.until+1)-.4;return a+(i-k)*Math.max(.05,(z-a)/Math.max(1,rows.length-k))})
  return {...b,start,end:t,cues,rows,born,cue}
 })
 return {...r,type:'read',seconds:t+1.2,beats,at,through:r.asOf.slice(0,10),lesson:r.thesis,text:beats.flatMap(b=>b.say).join(' '),stamp:day(r.asOf.slice(0,10),{month:'short',day:'numeric'})+', '+nyTime(r.asOf)+' ET'}
}
function drawRead(g,a,t){
 const P=painter(g),X=56,Y=470,CW=968,FULL=800,INK={gold:C.gold,dim:'#aab6bf',blue:'#8abfff',up:C.up,down:C.down}
 g.globalAlpha=1;g.fillStyle='#0b0e12';g.fillRect(0,0,W,H)
 const n=Math.max(0,a.beats.findLastIndex(b=>t>=b.start)),beat=a.beats[n]
 const scene=(b,alpha,zoom)=>{
  if(alpha<=0)return
  const CH=b.volume?FULL-190:FULL
  g.save();g.globalAlpha=alpha;g.translate(W/2,Y+FULL/2);g.scale(zoom,zoom);g.translate(-W/2,-Y-FULL/2)
  const on=i=>ease((t-b.cue(i))/.4),lv=Object.entries(b.levels).map(([k,i])=>({...a.levels[k],v:a.at(a.levels[k].ref),p:on(i)}))
  const lo0=Math.min(...b.rows.map(r=>r[3]),...lv.map(l=>l.v)),hi0=Math.max(...b.rows.map(r=>r[2]),...lv.map(l=>l.v)),m=(hi0-lo0)*.09,lo=lo0-m,hi=hi0+m
  const y=v=>Y+(hi-v)/(hi-lo)*CH,G=262,slot=(CW-G-14)/b.rows.length,cw=Math.min(34,slot*.68),x=time=>X+slot*((time-b.rows[0][0])/SPAN[b.tf]+.5)
  g.save();g.beginPath();g.rect(0,Y-30,W,CH+60);g.clip()
  for(const k of b.marks||[])if(k.kind==='zone'){const p=on(k.on);P.box(x(Date.parse(k.from))-slot/2,Y-30,(x(Date.parse(k.to))-x(Date.parse(k.from))+slot)*p,CH+60,0,'#ff787e1f')}
  b.rows.forEach((r,i)=>{
   const p=b.born[i]<0?1:ease((t-b.born[i])/.25);if(p<=0)return
   const c=r[4]>=r[1]?C.up:C.down,cx=x(r[0]),mid=(r[1]+r[4])/2,f=v=>y(mix(mid,v,p))
   g.globalAlpha=alpha*p;g.strokeStyle=c;g.lineWidth=Math.max(2,cw*.12);g.beginPath();g.moveTo(cx,f(r[2]));g.lineTo(cx,f(r[3]));g.stroke()
   P.box(cx-cw/2,Math.min(f(r[1]),f(r[4])),cw,Math.max(3,Math.abs(f(r[1])-f(r[4]))),3,c)
  })
  g.restore();g.globalAlpha=alpha
  if(b.volume){const top=Math.max(...b.rows.map(r=>r[5])),big=Date.parse(b.volume);b.rows.forEach((r,i)=>{const p=b.born[i]<0?1:ease((t-b.born[i])/.25);if(p>0){g.globalAlpha=alpha*(r[0]===big?1:.45);const h=125*r[5]/top*p;P.box(x(r[0])-cw/2,Y+FULL-h,cw,h,2,r[0]===big?C.gold:r[4]>=r[1]?C.up:C.down)}});g.globalAlpha=alpha;P.text('Volume',X+CW-G+26,Y+FULL-10,31,C.dim,{w:600})}
  // Names and prices sit in their own column so they never cover a candle.
  const col=lv.filter(l=>l.p>0).sort((p,q)=>q.v-p.v),spot=col.map(l=>y(l.v));for(let i=1;i<spot.length;i++)spot[i]=Math.max(spot[i],spot[i-1]+92)
  for(let i=spot.length-1,cap=Y+CH-16;i>=0;i--,cap-=92)spot[i]=Math.min(spot[i],cap)
  col.forEach((l,i)=>{
   const c=INK[l.tone]||C.ink,ly=y(l.v),end=X+CW-G;g.save();g.globalAlpha=alpha*l.p;g.strokeStyle=c;g.lineWidth=3;g.beginPath();g.moveTo(X,ly);g.lineTo(mix(X,end,l.p),ly);if(l.p>.9)g.lineTo(end+18,spot[i]);g.stroke()
   P.text(l.label,end+26,spot[i]-10,34,c,{w:600,max:G-26});P.text(Math.round(l.v).toLocaleString('en-US'),end+26,spot[i]+34,46,c,{w:800});g.restore()
  })
  for(const k of b.marks||[]){
   // A ring waits for its candle.
   const n=k.ref?b.rows.findIndex(r=>r[0]===Date.parse(k.ref[1])):-1,p=Math.min(on(k.on),n<0||b.born[n]<0?1:ease((t-b.born[n]-.2)/.3));if(p<=0||k.kind==='zone')continue
   g.save();g.globalAlpha=alpha*p
   if(k.kind==='time'){const cx=x(Date.parse(k.time))-slot/2;g.setLineDash([8,10]);g.strokeStyle=C.dim;g.lineWidth=2;g.beginPath();g.moveTo(cx,Y);g.lineTo(cx,Y+CH);g.stroke();P.text(k.label,cx-14,Y+16,32,C.ink,{w:700,align:'right'})}
   else{const cx=x(Date.parse(k.ref[1])),cy=y(a.at(k.ref));g.strokeStyle=C.lime;g.lineWidth=k.kind==='dot'?4:6;g.beginPath();g.arc(cx,cy,(k.kind==='dot'?17:30)*(1.5-.5*p),0,7);g.stroke()}
   g.restore()
  }
  // Dates below the chart, in New York time for intraday candles.
  const lab=r=>b.tf==='1D'?short(new Date(r[0]).toISOString().slice(0,10)):new Date(r[0]).toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric'})+', '+nyTime(r[0])+' ET'
  for(const [i,al] of [[0,'left'],[b.rows.length-1,'right']])P.text(lab(b.rows[i]),i?x(b.rows[i][0])+slot/2:X,Y+FULL+64,35,C.dim,{w:500,align:al})
  g.restore()
 }
 // Moving down a timeframe pushes in. Moving up pulls back.
 const p=n?ease((t-beat.start)/.45):1,prev=a.beats[n-1]
 if(p<1){const z=SPAN[beat.tf]<SPAN[prev.tf]?1:SPAN[beat.tf]>SPAN[prev.tf]?-1:0;scene(prev,1-p,1+.16*p*z);scene(beat,p,1-.12*(1-p)*z)}else scene(beat,1,1)
 g.globalAlpha=1
 g.fillStyle=C.lime;for(let i=0;i<3;i++){const x=56+i*22;g.beginPath();g.moveTo(x,176);g.lineTo(x+18,142);g.lineTo(x+31,142);g.lineTo(x+13,176);g.fill()}
 P.text('Boiler Room Market',148,172,33,C.ink,{w:700});P.text(a.stamp,W-56,172,28,C.dim,{w:600,align:'right'})
 P.text(a.symbol+'/USD',52,300,84,C.ink,{w:850});P.font(38,800);const tw=g.measureText(FRAME[beat.tf]).width+44;P.box(W-56-tw,240,tw,66,12,C.lime);P.text(FRAME[beat.tf],W-56-tw/2,287,38,'#0b1210',{w:800,align:'center'})
 P.text(a.venue.split(' ')[0]+' spot. Closed candles. Daily candles end at 7 PM ET.',56,360,30,C.dim,{w:500})
 // Captions follow the speech rhythm. The live word is lit.
 const cue=beat.cues.findLast(c=>t>=c.t)||beat.cues[0],list=cue.s.split(' '),live=Math.floor((t-cue.t)*3)
 let size=62;P.font(size,750);const rows=[];let row=[],w=0
 list.forEach((word,i)=>{const ww=g.measureText(word+' ').width;if(row.length&&w+ww>W-112){rows.push(row);row=[];w=0}row.push([word,i,w]);w+=ww});rows.push(row)
 rows.forEach((r,j)=>r.forEach(([word,i,wx])=>P.text(word,56+wx,1440+j*76,size,i<=live?C.ink:'#6f7c86',{w:750,track:.01})))
 P.text('Market education, not advice.',56,1672,27,C.dim,{w:500});P.text('boilerroommarket.com',W-56,1672,29,C.lime,{w:700,align:'right'})
}
function draw(g,a,t){g.save();g.clearRect(0,0,W,H);(a.type==='read'?drawRead:a.type==='score'?drawScore:drawPlan)(g,a,clamp(t,0,a.seconds));g.restore()}

// ---- Sound: an original pulse, with each new candle pitched by its close. ----
function sound(a,rate=44100){
 const N=Math.ceil(a.seconds*rate),out=new Float32Array(N)
 const tone=(at,f,amp,len,slide=0)=>{const s=Math.floor(at*rate);let ph=0;for(let i=0;i<len*rate&&s+i<N;i++){const u=i/rate;ph+=2*Math.PI*(f+slide*Math.exp(-u*28))/rate;if(s+i>=0)out[s+i]+=amp*(1-Math.exp(-u*400))*Math.exp(-5*u/len)*(Math.sin(ph)+.22*Math.sin(2*ph))}}
 const root=[110,110,130.81,98],beat=.5
 // A read gets one soft note when the timeframe changes. The words carry it.
 if(a.type==='read'){for(const b of a.beats)tone(b.start,220,.05,1.6);tone(a.seconds-1.6,330,.05,1.5);return out}
 for(let i=0;i*beat<a.seconds-.8;i++){tone(i*beat,48,.32,.3,130);if(i%2)tone(i*beat+beat/2,root[(i>>3)%4],.12,.45);if(i%8===0)for(const m of [2,2.4,3])tone(i*beat,root[(i>>3)%4]*m,.035,3.2)}
 if(a.type==='plan'){
  const v=a.bars.map(b=>b[4]),lo=Math.min(a.card.close,...v),hi=Math.max(a.card.close,...v)
  v.forEach((c,i)=>tone(barTime(a,i),330*2**(1.5*(c-lo)/(hi-lo||1)),.15,.35))
  if(a.at>=0){const h=barTime(a,a.at)+.22;tone(h,60,.6,.8,190);tone(h,a.status==='Target'||a.status==='Missed'?660:185,.14,.9)}
  tone(a.t1,440,.08,.4);if(a.n)tone(a.t3,587,.1,1.2)
 }else for(const at of [0,2.8,8.4,13.2]){tone(at,440,.1,.6);tone(at+.1,659,.08,.8)}
 const fade=Math.floor(rate*.5);for(let i=0;i<N;i++){out[i]=Math.tanh(out[i]*1.15)*.8;if(i>N-fade)out[i]*=(N-i)/fade}
 return out
}
return {W,H,build,draw,sound,price,short,signed}
}
