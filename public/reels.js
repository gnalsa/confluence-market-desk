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
const LABEL={Invalidated:'STOP HIT FIRST',Missed:'TARGET, NO ENTRY',Ambiguous:'ORDER UNKNOWN',Stopped:'STOPPED OUT',Target:'TARGET HIT'}
const GROUPS=[['Target','Hit the target'],['Stopped','Stopped out'],['Open','Entered, still open'],['Confirmed','Confirmed, no entry'],['Waiting','Still waiting'],['Missed','Ran without an entry'],['Ambiguous','Order unknown'],['Invalidated','Stop hit before entry'],['On hold','On hold, no score']]
// What the last candle before the plan did, in the terms the rules use.
function setupLine(card){
 const [,o,,l,c]=card.bars.at(-1),{floor,ceil}=card
 const L=card.side>0,third=(c-floor)/(ceil-floor)
 if(l<floor&&c>floor)return `It broke the 10-day low at ${price(floor)} and closed back above it.`
 if(c<floor)return `It closed under the 10-day low at ${price(floor)}.${L?' A long needs a reclaim.':''}`
 if(c>ceil)return `It closed over the 10-day high at ${price(ceil)}.${L?'':' A short needs a failure.'}`
 if(third<1/3)return L?`Sold off from ${price(ceil)}. Buyers need to take back ${price(card.trigger)}.`:'Near the bottom of its 10-day range.'
 if(third>2/3)return L?'Holding near the top of its 10-day range.':`Bounced from ${price(floor)}. Sellers need to take out ${price(card.trigger)}.`
 return `Stuck mid-range, between ${price(floor)} and ${price(ceil)}.`
}
// Hooks are ordered from the most specific fact to the least. The feed takes the first one it has not used.
// Calls are what a trader would say as that candle prints. Every number is a published level or a candle.
function words(a){
 const {k,status,n,at,card,bars}=a,L=k>0,verb=L?'long':'short',over=L?'above':'below',P=price
 const risk=Math.abs(card.entry-card.stop),day=a.past.slice(-10).reduce((s,b)=>s+b[2]-b[3],0)/Math.min(10,a.past.length),room=risk/day
 const swing=L?'pullback':'bounce'
 const far=b=>L?b[2]:b[3],near=b=>L?b[3]:b[2],when=at<0?'':short(bars[at][0]),b=bars[at],calls=[]
 const gapOf=v=>v>=100?Math.round(v).toLocaleString('en-US'):price(v)
 const reward=Math.abs(card.target-card.entry),plan=[setupLine(card),room<.6?`The stop is only ${room.toFixed(1)} of an average day away.`:room>1.2?`The stop is ${room.toFixed(1)} average days away.`:`Risking ${reward>=100?Math.round(risk).toLocaleString('en-US'):price(risk)} to make ${gapOf(reward)}.`]
 // Crypto trades between the last chart candle and publication. Those closes never counted.
 if(a.past.some(b=>b[0]>a.asOf&&k*(b[4]-card.trigger)>0)){plan[0]=plan[0].replace(/ (?:Buyers|Sellers) need to take (?:back|out) .*$/,` It needs a fresh close ${over} ${P(card.trigger)}.`);plan[1]=`Only closes after ${short(a.published)} count.`}
 if(!n)return {plan,calls,result:'No candles yet',hooks:[[`${L?'Long':'Short'} ${over}`,P(card.trigger)+'.'],['Levels are set.','Now it has to trade.']],lesson:'No completed candle since publication yet.'}
 const conf=a.confirmed?bars.findIndex(b=>b[0]===a.confirmed):-1
 if(conf!==0&&at!==0)calls.push({i:0,s:`Needs a daily close ${over} ${P(card.trigger)}.`})
 if(conf>=0&&conf!==at)calls.push({i:conf,s:`Closes ${over} ${P(card.trigger)}. Now it has to come back to ${P(card.entry)}.`})
 if(a.into>=0&&a.into!==at)calls.push({i:a.into,s:`There’s the ${swing} to ${P(card.entry)}. Filled.`})
 const say=(s,alts)=>calls.push({i:at,s,...(alts?{alts:[s,...alts]}:{})}),later=f=>bars.findIndex((b,i)=>i>at&&f(b))
 let hooks,lesson,result,endings
 if(status==='Invalidated'){
  const past=Math.abs(near(b)-card.stop),gap=k*(b[1]-card.stop)<=0
  say(`${gap?'Opens through':'Takes out'} the ${P(card.stop)} stop before ${conf>=0?`the ${swing}`:`a close ${over} ${P(card.trigger)}`}. No trade.`,!gap&&conf<0?[`There goes the ${P(card.stop)} stop, before the trigger. No trade.`,`The ${P(card.stop)} stop gives way before any close ${over} ${P(card.trigger)}. No trade.`]:null)
  const hit=later(b=>k*(far(b)-card.target)>=0),back=k*(a.close-card.entry)>0
  if(hit>0)calls.push({i:hit,s:`${short(bars[hit][0])}: ${k*(near(bars[hit])-card.target)>0?`gaps past ${P(card.target)}`:`${P(card.target)} trades`}. That was the target.`})
  const again=hit<0&&back?later(b=>k*(b[4]-card.entry)>0):-1
  if(again>0)calls.push({i:again,s:`${short(bars[again][0])}: closes back ${L?'over':'under'} ${P(card.entry)}. The plan was already off.`})
  // The stop day is often not the extreme. Say how far it really went before it turned.
  const low=(L?Math.min:Math.max)(...bars.slice(at,hit>0?hit+1:n).map(near)),deeper=k*(near(b)-low)>0,much=k*(near(b)-low)>risk*.5
  const span=(i,j)=>plural(j-i,a.crypto?'day':'session')+' after the stop'
  const cause=deeper?`It ${L?'fell':'ran'} to ${P(low)} first.`:past<risk*.15?`The stop went by just ${gapOf(past)}.`:past>=risk?`It went ${gapOf(past)} past the stop.`:room<.6?`The stop was ${gapOf(risk)} wide. An average day covers ${gapOf(day)}.`:`It went ${gapOf(past)} past the stop.`
  hooks=hit>0?[...(past<risk*.15&&!deeper?[[`Stopped by ${gapOf(past)}.`,'Then it ran.']]:[]),...(room<.5&&!much?[['The stop was tight.','The move was not.']]:[]),...(much?[[`Stopped. ${L?'Fell further.':'Squeezed more.'}`,'Then it ran.']]:[]),...(past>=risk?[['Flushed the stop.','Then hit the target.']]:[]),...(at===0?[['Stopped on day one.',`Target on day ${hit+1}.`]]:[]),['Right direction.','No trade.'],['Stop first.','Target second.']]
   :back?[...(room<.5?[['A stop inside','one normal day.']]:[]),...(past>=risk?[['One hard flush,','then the turn.']]:[]),['Shaken out',at===0?'on day one.':'before the turn.'],['The level broke.','The idea came back.']]
   :[['Wrong, and','wrong fast.'],['The level broke.','So did the idea.']]
  const late=[`The target came ${span(at,hit)}, too late.`,`Target ${span(at,hit)}. Right idea, wrong order.`,`It hit the target ${span(at,hit)}, with nobody in.`]
  if(hit>0)endings=late.map(s=>cause+' '+s)
  lesson=cause+(hit>0?' '+late[0]:back?` It came back, but the ${verb} was already off.`:' No trade was entered.')
  result='No trade'
 }else if(status==='Missed'){
  const wait=bars.slice(conf+1),best=wait.length?(L?Math.min:Math.max)(...wait.map(near)):null
  say(k*(near(b)-card.target)>0?`Gaps past the ${P(card.target)} target. No ${swing} to ${P(card.entry)}.`:`Tags the ${P(card.target)} target. No ${swing} to ${P(card.entry)} first.`)
  hooks=[...(at-conf===1?[['Confirmed one day.','Gone the next.']]:[]),['Target hit.','No fill.'],['Good read.','Zero dollars.'],['It never','came back.']]
  lesson=`The plan needed a ${swing} to ${P(card.entry)}. ${k*(near(b)-card.target)>0&&at?`It gapped away from ${P(bars[at-1][4])}.`:k*(best-card.entry)>0?`After the ${short(a.confirmed)} close, the ${L?'lowest':'highest'} it got was ${P(best)}.`:'It only came back after the target had traded.'}`
  result='No trade'
 }else if(status==='Ambiguous'){
  say(`${P(b[3])} to ${P(b[2])} in one candle. ${a.entered?'Stop and target both trade.':'Entry and exit both trade.'}`)
  hooks=[a.entered?['Stop or target?','Both. Same day.']:['Filled or not?','One candle hides it.']]
  lesson=(a.entered?'One daily candle covered both exits.':'One daily candle covered the entry and an exit.')+' Order unknown, so no win and no loss.'
  result='Not scored'
 }else if(status==='Target'||status==='Stopped'){
  const won=status==='Target';say(won?`Trades ${P(card.target)}. That’s the target.`:`Trades through ${P(card.stop)}. That’s the stop.`)
  hooks=won?[[L?'Pullback, fill,':'Bounce, fill,','target.'],['The plan paid.',signed(card.rr,1)+'R.']]:[['Filled.','Then stopped.'],['That one lost.','−1R.']]
  lesson=`Filled ${short(a.entered)}, ${won?'target':'stop'} ${when}. ${won?signed(card.rr,1):'−1.0'}R before fees and slippage.`;result=(won?signed(card.rr,1):'−1.0')+'R'
 }else if(status==='Open'){
  const held=bars.slice(a.into),R=v=>signed(k*(v-card.entry)/risk,1)+'R'
  const run=held.slice(1),top=run.length?(L?Math.max:Math.min)(...run.map(far)):null
  if(top!=null&&k*(top-card.entry)>0)calls.push({i:a.into+1+run.findIndex(b=>far(b)===top),s:`${P(top)}. Best price so far, still short of ${P(card.target)}.`})
  hooks=[['Filled at '+P(card.entry)+'.','Now '+P(a.close)+'.'],['Still in it.',signed(a.r,2)+'R so far.']]
  lesson=`Since the ${short(a.entered)} fill it got as far as ${R((L?Math.max:Math.min)(...held.slice(1).map(far),a.close))}. ${P(card.stop)} and ${P(card.target)} are both still live.`;result=signed(a.r,2)+'R open'
 }else if(status==='Confirmed'){hooks=[['It broke out.','Now it has to pull back.'],['Triggered.','Not filled.']];lesson=`It closed ${over} ${P(card.trigger)} on ${short(a.confirmed)}. No fill until it trades ${P(card.entry)}.`;result='Not filled'
 }else{hooks=[['No close '+over,P(card.trigger)+' yet.'],['Still waiting','for the close.']];lesson=`${n} ${a.crypto?'daily candles':'sessions'} in, and none has closed ${over} ${P(card.trigger)}.`;result='Waiting'}
 return {plan,calls,hooks,lesson,result,endings}
}
function finish(a){
 const {card,k}=a
 a.seconds=a.t3+(a.n?.9+a.lesson.split(' ').length/4.2:2)
 a.text=`${card.name} (${card.symbol}). ${k>0?'Long':'Short'} plan published ${short(a.published)}: trigger ${price(card.trigger)}, entry ${price(card.entry)}, stop ${price(card.stop)}, target ${price(card.target)}. ${a.n?`Close on ${short(a.through)}: ${price(a.close)}, ${signed(a.move)}% since the ${short(a.asOf)} close of ${price(card.close)}. `:''}${a.lesson}`
}
function build(feed,reads=[],depth=null){
 const review=feed.sources?.followUp,stories=[]
 const usable=review&&review.edition===feed.asOf&&review.published===feed.published
 for(const card of feed.cards){
  const state=feed.followUp?.find(x=>x.symbol===card.symbol)
  if(state?.status==='On hold')continue
  const crypto=card.group==='Crypto',cutoff=usable?(crypto?review.cryptoThrough??review.through:review.through):null
  const after=usable?(review.bars[card.symbol]||[]).filter(b=>b[0]<=cutoff):[]
  const bars=after.filter(b=>b[0]>feed.published),n=bars.length
  const known=[...card.bars,...after.filter(b=>b[0]>feed.asOf&&b[0]<=feed.published)]
  // Older candles come from public/depth.json, and only when that file overlaps the published ones. Otherwise the studies stay short.
  const deep=depth?.series[card.symbol]?.rows,joined=!!deep?.some(r=>r[0]===known[0][0]),older=joined?deep.filter(r=>r[0]<known[0][0]):[],full=[...older,...known],past=full.slice(-HISTORY),warm=full.slice(0,-HISTORY).map(r=>r[4])
  const status=n&&state?state.status:'Waiting',k=card.side,close=n?bars[n-1][4]:card.close
  const a={id:card.symbol.toLowerCase()+'-plan',type:'plan',card,crypto,k,status,past,bars,n,close,
   through:n?bars[n-1][0]:feed.asOf,published:feed.published,asOf:feed.asOf,entered:state?.entered??null,confirmed:state?.confirmed??null,
   at:state?.resolved?bars.findIndex(b=>b[0]===state.resolved):-1,
   move:100*(close/card.close-1),r:k*(close-card.entry)/Math.abs(card.entry-card.stop)}
  a.into=a.entered?bars.findIndex(b=>b[0]===a.entered):-1
  Object.assign(a,words(a))
  a.calls.sort((x,y)=>x.i-y.i)
  // Candles pause long enough for each call to be read.
  a.step=n?clamp(4/n,.2,.5):0;a.t1=2.4;a.t2=a.t1+Math.max(3.4,1.4+Math.max(...a.plan.map(s=>s.split(' ').length))/4);a.times=[];let at=a.t2+.25
  for(let i=0;i<n;i++){a.times.push(at);const c=a.calls.find(c=>c.i===i);at+=a.step+(c?Math.max(0,.5+c.s.split(' ').length/3.8-a.step):0)}
  a.t3=n?at+.6:a.t2
  a.rows=[...past,...bars];
  // One venue for volume, or none.
  if(!a.rows.every(r=>r[5]>0)){const v=a.rows.map(r=>joined?deep.find(x=>x[0]===r[0])?.[5]:null);a.rows=a.rows.map((r,i)=>[...r.slice(0,5),v.every(x=>x>0)?v[i]:0])}
  a.studies=studies(a.rows,warm);a.drawings=drawings(a.rows,past.length-1)
  a.scale=timeScale(a.rows,'1D')
  // The plan is shown against all its history. Then drop only as much of it as makes the stop and target readable.
  let keep=past.length;while(keep>10){const r=a.rows.slice(past.length-keep);if(Math.max(...r.map(b=>b[2]))-Math.min(...r.map(b=>b[3]))<=Math.abs(card.target-card.stop)/.27)break;keep--}
  a.wide=keep+n
  stories.push(a)
 }
 const rank={Target:0,Stopped:0,Open:1,Ambiguous:2,Missed:3,Invalidated:4}
 // Rank first, then give each video its own opening.
 stories.sort((a,b)=>(rank[a.status]??5)-(rank[b.status]??5)||Math.abs(b.move)-Math.abs(a.move))
 const used=[];let turn=0,said=0
 for(const a of stories){a.hook=a.hooks.find(h=>!used.includes(h.join(' ')))||a.hooks.reduce((x,y)=>used.filter(u=>u===y.join(' ')).length<used.filter(u=>u===x.join(' ')).length?y:x);used.push(a.hook.join(' '));a.cold=a.at>=0&&used.length%2===0;a.view=['wide','tape','top'][used.length%3];if(a.endings){a.lesson=a.endings[turn%a.endings.length];turn++}
  const stopped=a.calls.find(c=>c.alts);if(stopped)stopped.s=stopped.alts[said++%stopped.alts.length];finish(a);a.title=a.card.name+': '+a.hook.join(' ')}
 const tracked=stories.filter(a=>a.n)
 if(tracked.length>1){
  const held=feed.cards.length-stories.length
  const groups=GROUPS.map(([s,label])=>({status:s,label,names:s==='On hold'?feed.followUp.filter(x=>x.status===s).map(x=>x.symbol):tracked.filter(a=>a.status===s).map(a=>a.card.symbol)})).filter(g=>g.names.length)
  const moves=tracked.map(a=>({symbol:a.card.symbol,k:a.k,v:a.k*a.move,through:a.through})).sort((a,b)=>b.v-a.v)
  const count=s=>tracked.filter(a=>a.status===s).length
  const wins=count('Target'),losses=count('Stopped'),right=moves.filter(m=>m.v>0).length
  const through=tracked.map(a=>a.through).sort().at(-1)
  stories.unshift({id:'scoreboard',type:'score',groups,moves,wins,losses,right,held,tracked:tracked.length,total:feed.cards.length,published:feed.published,asOf:feed.asOf,through,seconds:17.5,title:'How the trade ideas are playing out',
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
// ---- The chart ----------------------------------------------------------
// Every video uses this one desktop-style chart: timeframe row, OHLC line, price and time scales, volume, moving averages,
// Bollinger Bands, TD Sequential count, supply and demand boxes and a trendline.
// All its colors and every weight used for markup live here, so the look can change in one place.
const CHART={bg:'#131722',grid:'#1e2330',edge:'#2f3542',text:'#b2b5be',ink:'#e6e8ee',up:'#26a69a',down:'#ef5350',on:'#2962ff',
 ema8:'#4dd0e1',ema34:'#ffb74d',sma50:'#ba8cff',sma200:'#f2f2f2',bands:'#6f8fc4',supply:'#f06292',demand:'#4c9aff',trend:'#ffe082',
 line:3,study:3,ring:4,label:29,axis:28,volume:.38,box:.07,zoneFill:.16,band:'#ffffff12',zone:'#ef53501c'}
const FRAMES=[['15m','15m'],['1H','1h'],['4H','4h'],['1D','D'],['1W','W']]
const AXIS=896
// ---- The studies ---------------------------------------------------------
// EMA 8 and 34, SMA 50 and 200, Bollinger Bands (20,2) and the TD Sequential setup count, from closes alone.
// A study that lacks the candles it needs stays null and is not drawn. `warm` holds the closes before the first drawn candle.
const LINES=[['ema8','EMA 8'],['ema34','EMA 34'],['sma50','SMA 50'],['sma200','SMA 200']]
function studies(rows,warm=[]){
 const c=[...warm,...rows.map(r=>r[4])],cut=x=>x.slice(warm.length)
 const sma=n=>{let s=0;return c.map((v,i)=>{s+=v-(i>=n?c[i-n]:0);return i>=n-1?s/n:null})}
 const ema=n=>{const seed=sma(n);let e=null;return c.map((v,i)=>e=i<n-1?null:i===n-1?seed[i]:e+(v-e)*2/(n+1))}
 const mid=sma(20),dev=c.map((_,i)=>i<19?null:Math.sqrt(c.slice(i-19,i+1).reduce((s,v)=>s+(v-mid[i])**2,0)/20))
 // Nine closes in a row beyond the close four candles earlier. The count needs a flip to start, so a run already under way is not counted.
 let run=0,dir=0,known=false
 const td=c.map((v,i)=>{if(i<4)return 0;const d=Math.sign(v-c[i-4]);if(d!==dir){known=known||i>4;dir=d;run=0}run++;return d&&known&&run<=9?d*run:0})
 return {ema8:cut(ema(8)),ema34:cut(ema(34)),sma50:cut(sma(50)),sma200:cut(sma(200)),up:cut(mid.map((m,i)=>m==null?null:m+2*dev[i])),low:cut(mid.map((m,i)=>m==null?null:m-2*dev[i])),td:cut(td)}
}
// Supply, demand and one trendline, drawn only from swings already confirmed at candle `last`. Nothing after it is used.
function drawings(rows,last){
 const n=3,seen=rows.slice(0,last+1),now=seen.at(-1)[4],recent=seen.slice(-14),atr=recent.reduce((s,r)=>s+r[2]-r[3],0)/recent.length,swing=[]
 for(let i=n;i<seen.length-n;i++){
  const near=[...seen.slice(i-n,i),...seen.slice(i+1,i+n+1)]
  if(near.every(r=>r[2]<seen[i][2]))swing.push({k:1,i,v:seen[i][2]})
  if(near.every(r=>r[3]>seen[i][3]))swing.push({k:-1,i,v:seen[i][3]})
 }
 // A box runs from the end of the wick to the candle's body and dies on the first close through it.
 const box=k=>swing.filter(s=>s.k===k).map(s=>{
  const r=rows[s.i],body=k>0?Math.max(r[1],r[4]):Math.min(r[1],r[4]),h=clamp(Math.abs(s.v-body),atr*.35,atr)
  return {k,i:s.i,far:s.v,near:s.v-k*h}
 }).filter(z=>k*(z.near-now)>0&&!seen.slice(z.i+1).some(r=>k*(r[4]-z.far)>0)).sort((a,b)=>k*(a.near-b.near))[0]
 let trend=null
 for(const a of swing)for(const b of swing){
  if(a.k!==b.k||b.i-a.i<6||a.k*(b.v-a.v)>=0)continue
  const at=i=>a.v+(b.v-a.v)*(i-a.i)/(b.i-a.i);if(seen.some((r,i)=>i>a.i&&a.k*(r[4]-at(i))>0)||Math.abs(at(last)-now)>5*atr)continue
  const score=swing.filter(s=>s.k===a.k&&s.i>=a.i&&Math.abs(s.v-at(s.i))<atr*.25).length*12+b.i-a.i
  if(!trend||score>trend.score)trend={k:a.k,i:a.i,j:b.i,a:a.v,step:(b.v-a.v)/(b.i-a.i),score}
 }
 return {supply:box(1),demand:box(-1),trend}
}
// Bigger calendar steps win a label first, the way a desktop chart does it.
function timeScale(rows,tf){
 const daily=tf==='1D'||tf==='1W',part=(t,o)=>new Date(t).toLocaleString('en-US',{timeZone:daily?'UTC':'America/New_York',...o})
 let last=null
 return rows.map((r,i)=>{
  const T=typeof r[0]==='number'?r[0]:Date.parse(r[0]+'T00:00:00Z'),m=part(T,{month:'short'}),d=part(T,{day:'numeric'}),h=daily?0:+part(T,{hour:'numeric',hourCycle:'h23'}),q=daily?0:+part(T,{minute:'numeric'})
  const p=last;last={m,d};if(!p)return null
  if(m!==p.m&&daily)return {i,s:m,w:4}
  if(d!==p.d)return {i,s:daily?d:m+' '+d,w:daily?1:3}
  return q?null:{i,s:part(T,{hour:'numeric'}),w:h%6===0?2:h%3===0?1:0}
 }).filter(Boolean)
}
function geometry({top,height,from,count,lo,hi,margin=30,rows=[]}){
 const head=top+80,Y=head+152,B=top+height-58,low=B-(rows.length&&rows.every(r=>r[5]>0)?100:24),slot=(AXIS-margin)/count
 const x=i=>slot*(i-from+.5),y=v=>Y+(hi-v)/(hi-lo)*(low-Y)
 return {head,Y,B,low,slot,x,y,cw:Math.min(30,slot*.7),right:AXIS-margin}
}
// Of the given spots, the one that covers the least of the candles and of anything already placed.
function quiet(spots,w,h,rows,q,taken=[]){
 const cost=([x,y])=>rows.reduce((n,b,i)=>{const cx=q.x(i);return cx<x-q.slot/2||cx>x+w+q.slot/2?n:n+Math.max(0,Math.min(y+h,q.y(b[3]))-Math.max(y,q.y(b[2])))*q.slot},0)
  +taken.reduce((n,r)=>n+40*Math.max(0,Math.min(x+w,r[0]+r[2])-Math.max(x,r[0]))*Math.max(0,Math.min(y+h,r[1]+r[3])-Math.max(y,r[1])),0)
 return spots.map(s=>[cost(s),s]).reduce((a,b)=>b[0]<a[0]-1?b:a)[1]
}
function chart(g,P,o){
 const {rows,born,ticker,name,tf,scale,tags=[],alpha=1}=o,q=geometry(o),{head,Y,B,x,y,cw,slot}=q,bottom=o.top+o.height
 g.save();g.globalAlpha*=alpha
 P.box(0,o.top,W,o.height,0,CHART.bg)
 const rule=(x1,y1,x2,y2,c=CHART.edge,w=2)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
 // Price scale: round steps, about seven of them.
 const raw=(o.hi-o.lo)/7,ten=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(n=>n*ten).find(n=>n>=raw)
 // A level keeps its place on the scale and carries its own name. The last price gives way to it.
 const newest=tags.find(t=>t.last),stack=list=>{
  const at=list.map(t=>y(t.v));for(let i=1;i<at.length;i++)at[i]=Math.max(at[i],at[i-1]+46)
  for(let i=at.length-1,cap=B-24;i>=0;i--,cap-=46)at[i]=Math.min(at[i],cap)
  return at
 }
 let live=tags.filter(t=>t.p>0&&!t.last).sort((a,b)=>b.v-a.v),spot=stack(live)
 if(newest){
  // The gap it belongs in, so tags always read from the highest price down.
  const n=live.filter(t=>t.v>=newest.v).length,min=n?spot[n-1]+46:head+24,max=n<live.length?spot[n]-46:B-24
  live.splice(n,0,newest);spot=min<=max?[...spot.slice(0,n),clamp(y(newest.v),min,max),...spot.slice(n)]:stack(live)
 }
 for(let v=Math.ceil(o.lo/step)*step;v<o.hi+raw*2;v+=step){const py=y(v);if(py<head+20||py>B-6)continue
  rule(0,py,AXIS,py,CHART.grid);if(py>head+30&&py<B-18&&spot.every(s=>Math.abs(s-py)>44))P.text(price(v),AXIS+20,py+10,CHART.axis,CHART.text,{w:500,max:135})}
 // Time scale
 const chosen=[];for(const k of [...scale].sort((a,b)=>b.w-a.w||a.i-b.i)){const px=x(k.i);if(px>75&&px<AXIS-60&&chosen.every(c=>Math.abs(x(c.i)-px)>(k.s.length>3?125:85)))chosen.push(k)}
 for(const k of chosen){rule(x(k.i),head,x(k.i),B,CHART.grid);P.text(k.s,x(k.i),B+40,CHART.axis,k.w>2?CHART.ink:CHART.text,{w:k.w>2?700:500,align:'center'})}
 g.save();g.beginPath();g.rect(0,head,AXIS,B-head);g.clip()
 o.under?.(q)
 let last=-1;const grow=i=>born?born(i):1;rows.forEach((_,i)=>{if(grow(i)>0)last=i})
 const labels=[],taken=q.taken=[],view=o.studies,d=o.drawings,edge=Math.min(AXIS,x(rows.length-1)+slot*3)
 if(d){
  for(const [z,c,name] of [[d.supply,CHART.supply,'Supply'],[d.demand,CHART.demand,'Demand']])if(z){
   // The box ends where a candle closes through it.
   const end=rows.findIndex((r,i)=>i>z.i&&i<=last&&z.k*(r[4]-z.far)>0),l=Math.max(0,x(z.i)-cw/2),w=(end<0?AXIS:x(end))-l,t=Math.min(y(z.near),y(z.far)),h=Math.abs(y(z.near)-y(z.far));if(w<=0)continue
   g.save();g.globalAlpha*=CHART.zoneFill;P.box(l,t,w,h,0,c);g.restore();g.save();g.globalAlpha*=.8;g.strokeStyle=c;g.lineWidth=2;g.strokeRect(l,t,w,h);g.restore()
   labels.push([name,c,Math.min(l+w,AXIS-126)-10,t+h/2+9,l])
  }
 }
 const path=(a,c,w,alpha=1)=>{g.save();g.globalAlpha*=alpha;g.strokeStyle=c;g.lineWidth=w;g.lineJoin='round';g.beginPath();let on=false;for(let i=0;i<=last;i++){if(a[i]==null||x(i)<-slot*2){on=false;continue}on?g.lineTo(x(i),y(a[i])):g.moveTo(x(i),y(a[i]));on=true}g.stroke();g.restore()}
 if(view){
  const from=view.up.findIndex(v=>v!=null)
  if(from>=0&&from<last){g.save();g.globalAlpha*=.07;g.fillStyle=CHART.bands;g.beginPath();for(let i=from;i<=last;i++)i===from?g.moveTo(x(i),y(view.up[i])):g.lineTo(x(i),y(view.up[i]));for(let i=last;i>=from;i--)g.lineTo(x(i),y(view.low[i]));g.fill();g.restore();path(view.up,CHART.bands,2,.85);path(view.low,CHART.bands,2,.85)}
 }
 const vol=rows.every(r=>r[5]>0)?Math.max(...rows.map(r=>r[5]||0)):0
 rows.forEach((r,i)=>{const p=grow(i);if(p<=0)return
  const c=r[4]>=r[1]?CHART.up:CHART.down,cx=x(i),mid=r[1],f=v=>y(mix(mid,v,clamp(p)));if(cx<-slot||cx>AXIS+slot)return
  if(vol){g.save();g.globalAlpha*=o.loud===i?1:CHART.volume;const h=84*(r[5]||0)/vol*clamp(p);P.box(cx-cw/2,B-h,cw,h,0,o.loud===i?C.gold:c);g.restore()}
  g.save();g.globalAlpha*=clamp(p*2);g.strokeStyle=c;g.lineWidth=Math.max(2,cw*.13);g.beginPath();g.moveTo(cx,f(r[2]));g.lineTo(cx,f(r[3]));g.stroke()
  P.box(cx-cw/2,Math.min(f(r[1]),f(r[4])),cw,Math.max(2.5,Math.abs(f(r[1])-f(r[4]))),0,c);g.restore()
 })
 if(view){for(const [k] of [...LINES].reverse())path(view[k],CHART[k],k==='sma200'?CHART.study+1:CHART.study)}
 if(d?.trend){const m=d.trend,lost=rows.findIndex((r,i)=>i>m.j&&i<=last&&m.k*(r[4]-m.a-m.step*(i-m.i))>0),far=lost<0?rows.length-1+3:lost;g.save();g.strokeStyle=CHART.trend;g.lineWidth=CHART.line;g.beginPath();g.moveTo(x(m.i),y(m.a));g.lineTo(Math.min(AXIS,x(far)),y(m.a+m.step*(far-m.i)));g.stroke();g.restore()}
 o.over?.(q)
 // Box names take the clearest stretch of their box, on a solid backing.
 const drawn=rows.slice(0,last+1)
 for(const [name,c,end,ly,l] of labels){
  P.font(26,800);const w=g.measureText(name).width+14,x0=Math.max(44,l+cw+4),x1=end-w;if(x1<x0||ly<Y||ly>q.low)continue
  const [lx]=quiet([1,.8,.6,.4,.2,0].map(f=>[mix(x0,x1,f),ly-28]),w,36,drawn,q,taken);if(taken.some(r=>lx<r[0]+r[2]&&r[0]<lx+w&&ly-28<r[1]+r[3]&&r[1]<ly+8))continue
  P.box(lx,ly-27,w,36,5,CHART.bg);P.text(name,lx+7,ly,26,c,{w:800});taken.push([lx,ly-28,w,38])
 }
 // Close up, every count shows. Further out, only a finished nine and the count on the newest candle.
 if(view){const n=slot>=34?0:9;for(let i=0;i<=last;i++){const v=view.td[i],r=rows[i];if(!v||Math.abs(v)<n&&i!==last||x(i)<56||x(i)>AXIS-16)continue
  const nine=Math.abs(v)===9,ty=v>0?y(r[2])-10:y(r[3])+30;if(ty<Y+2||ty>B-4||taken.some(s=>x(i)-12<s[0]+s[2]&&s[0]<x(i)+12&&ty-26<s[1]+s[3]&&s[1]<ty+4))continue
  P.text(String(Math.abs(v)),x(i),ty,nine?32:26,v>0?CHART.down:CHART.up,{w:nine?900:700,align:'center',alpha:grow(i)})}}
 g.restore()
 rule(AXIS,head,AXIS,bottom);rule(0,B,W,B);rule(0,o.top,W,o.top);rule(0,head,W,head);rule(0,bottom,W,bottom)
 // A short lead joins each tag to its true price.
 live.forEach((k,i)=>{g.save();g.globalAlpha*=clamp(k.p);g.strokeStyle=k.c;g.lineWidth=3;g.beginPath();g.moveTo(AXIS,y(k.v));g.lineTo(AXIS+13,spot[i]);g.stroke();g.restore()})
 live.forEach((k,i)=>{
  const ty=spot[i];g.save();g.globalAlpha*=clamp(k.p)
  if(k.last)P.box(AXIS+12,ty-21,W-AXIS-12,42,0,k.c+'33');else P.box(AXIS+12,ty-21,W-AXIS-12,42,0,k.c)
  if(k.name){P.font(CHART.label,750);const w=g.measureText(k.name).width+20;P.box(AXIS+12-w,ty-21,w+1,42,0,k.c);P.text(k.name,AXIS+2-w+20,ty+10,CHART.label,k.ink||'#0b1210',{w:750})}
  P.text(price(k.v),AXIS+20,ty+11,30,k.last?k.c:k.ink||'#0b1210',{w:800,max:135});g.restore()
 })
 // Timeframe row
 P.text(ticker,40,o.top+54,40,CHART.ink,{w:800});P.font(40,800);let bx=40+Math.max(190,g.measureText(ticker).width+50);rule(bx-24,o.top+18,bx-24,o.top+62)
 for(const [id,label] of FRAMES){const on=id===tf;if(on)P.box(bx,o.top+14,90,52,8,CHART.on);P.text(label,bx+45,o.top+52,33,on?'#ffffff':'#787b86',{w:on?800:600,align:'center'});bx+=98}
 // Symbol line, then the newest closed candle. Lines pass behind them.
 g.save();g.globalAlpha*=.97;P.box(2,head+2,AXIS-4,130,0,CHART.bg);g.restore()
 const r=rows[last],when=r&&tf==='1D'?' · '+short(typeof r[0]==='number'?new Date(r[0]).toISOString().slice(0,10):r[0]):'';P.text(name+when,40,head+42,29,CHART.ink,{w:600,max:AXIS-70})
 if(r){const c=r[4]>=r[1]?CHART.up:CHART.down,prev=rows[last-1]?.[4]??r[1];let lx=40;P.font(27,600)
  for(const [k,v] of [['O',r[1]],['H',r[2]],['L',r[3]],['C',r[4]],['',null]]){const s=k?price(v):signed(100*(r[4]/prev-1),2)+'%';if(k){P.text(k,lx,head+82,27,CHART.text,{w:600});lx+=25}P.text(s,lx,head+82,27,c,{w:600});P.font(27,600);lx+=g.measureText(s).width+20}}
 // Names of the studies that could be computed, in their own colors.
 if(view){let lx=40;for(const [k,label] of [...LINES,['bands','BB 20,2'],['td','TD']]){const has=k==='td'?view.td.some(Boolean):k==='bands'?view.up[last]!=null:view[k][last]!=null;if(!has)continue;const at=k==='bands'||k==='td'?null:view[k][last],off=at!=null&&(at>o.hi||at<o.lo);P.text(label,lx,head+120,26,CHART[k]||CHART.ink,{w:700,alpha:off?.45:1});P.font(26,700);lx+=g.measureText(label).width+22}}
 g.restore();return q
}
const barTime=(a,i)=>a.times[i]
// Daily candles kept in view before a plan.
const HISTORY=45
// Every other finished story opens on the candle that decided it, with its history behind it.
const planName=a=>a.card.name+' · 1D · '+(a.card.venue||'')
const TAG=a=>[['Target',a.card.target,C.up,'#0b1210'],['Entry',a.card.entry,'#e6e8ee','#0b1210'],['Stop',a.card.stop,C.down,'#0b1210']]
const reach=(rows,...v)=>{const lo=Math.min(...v,...rows.map(b=>b[3])),hi=Math.max(...v,...rows.map(b=>b[2])),m=(hi-lo)*.04;return [lo-m,hi+m]}
function coldOpen(g,P,a,t,tone,side){
 const {card,k}=a,upto=a.past.length+a.at+1,skip=Math.max(0,upto-34),rows=a.rows.slice(skip,upto),v=a.status==='Missed'||a.status==='Target'?card.target:card.stop
 const both=a.status==='Ambiguous'?[card.stop,card.target]:[v],[lo,hi]=reach(rows,...both)
 P.text(card.symbol,76,350,150,side,{w:900,max:500});P.text(card.name+' · '+(k>0?'Long':'Short')+' idea',W-80,350,38,C.dim,{w:600,align:'right',max:420})
 P.punch(a.hook,80,500,124,t-.12,C.ink,tone)
 chart(g,P,{top:700,height:840,from:0,count:rows.length,margin:130,lo,hi,rows,tf:'1D',ticker:card.symbol,name:planName(a),scale:a.scale.map(s=>({...s,i:s.i-skip})),studies:Object.fromEntries(Object.entries(a.studies).map(([k,v])=>[k,v.slice(skip,upto)])),
  born:i=>i<rows.length-1?1:ease((t-.45)/.7),tags:TAG(a).filter(m=>both.includes(m[1])).map(([name,v,c,ink])=>({name,v,c,ink,p:1})),
  over:q=>{for(const [,v,c] of TAG(a))if(both.includes(v)){g.strokeStyle=c;g.lineWidth=CHART.line;g.beginPath();g.moveTo(0,q.y(v));g.lineTo(AXIS,q.y(v));g.stroke()}}})
}
// Three ways to run the middle: the whole chart, a close-up that follows the newest candle, or the words above the chart.
function drawPlan(g,a,t){
 const P=painter(g),{card,k}=a,tone=a.n?TONE[a.status]:C.lime,side=k>0?C.up:C.down
 const hit=a.at>=0?barTime(a,a.at)+.22:Infinity,since=t-hit
 P.backdrop(t,t<hit&&t>a.t1&&t<a.t3?'#4a7f9a':tone)
 g.save()
 P.chrome(a.n?'Through '+short(a.through):'Published '+short(a.published),'Research only. Hypothetical plan, daily candles, no fees or slippage.')
 // Hook
 if(t<a.t1+.3){
  g.save();const out=ease((t-a.t1)/.3);g.globalAlpha=1-out;g.translate(0,-140*out)
  if(a.cold)coldOpen(g,P,a,t,tone,side);else{
  P.text(card.symbol,70,720,340,side,{w:900,max:W-140,alpha:clamp(t*8)})
  P.text(card.name+' · '+(k>0?'Long':'Short')+' idea',80,815,46,C.dim,{w:600,alpha:clamp((t-.15)*6)})
  P.punch(a.hook,80,1010,138,t-.12,C.ink,tone)
  }
  g.restore()
 }
 const enter=ease((t-a.t1)/.45)
 if(enter>0){
  g.save();g.globalAlpha=enter;g.translate(0,(1-enter)*110)
  const shown=a.bars.findLastIndex((_,i)=>t>=barTime(a,i)),end=t>=a.t3&&a.n
  const call=shown>=0?a.calls.findLast(c=>shown>=c.i):null,top=a.view==='top'&&call
  // The chart gives up room for the plan and for the result, and takes it back while price is moving.
  const open=ease((t-a.t2+.3)/.5)*(1-ease((t-a.t3+.45)/.45)),tall=a.view==='top'?[520,960]:[212,1060],T=mix(545,tall[0],open),height=mix(730,tall[1],open)
  if(end){
   P.text((k>0?'LONG':'SHORT')+' IDEA FROM '+short(a.published).toUpperCase(),80,262,30,C.dim,{w:700,track:3})
   P.punch([a.result],74,390,140,t-a.t3,C.ink,tone)
   P.text(card.symbol+' '+signed(a.move)+'% since the '+short(a.asOf)+' close, '+price(card.close)+' to '+price(a.close),80,475,42,C.ink,{w:600,max:W-160,alpha:clamp((t-a.t3-.3)*4)})
  }else if(t<a.t2-.3){
   P.text('THE PLAN · '+short(a.published).toUpperCase(),80,262,30,C.dim,{w:700,track:3})
   P.punch([(k>0?'Long':'Short')+' if it closes',(k>0?'above ':'below ')+price(card.trigger)],80,370,100,t-a.t1-.1,C.ink,side)
  }else if(top&&t<a.t3-.45)P.wrap(call.s,60,300,64,W-120,since>0&&call.i===a.at?tone:C.ink,{w:850,alpha:clamp((t-barTime(a,call.i))*5)})
  // Chart
  const n0=a.past.length,rows=a.rows,all=rows.length,grow=shown>=0?ease((t-barTime(a,shown))/.3):0
  // The close-up follows the newest candle, then pulls back for the result.
  const NEAR=12,close=a.view==='tape'&&a.wide>NEAR,view=(w,z,newest,lohi)=>({from:mix(w*(all-a.wide),Math.max(0,Math.min(all-NEAR,newest-NEAR+3)),z),count:mix(mix(all,a.wide,w),NEAR,z),lo:lohi[0],hi:lohi[1],margin:130})
  const w=ease((t-a.t2+.3)/.6),z=close?w*(1-ease((t-a.t3+.5)/.5)):0,fit=(n,w,z)=>{const r=rows.slice(0,n0+n),[p,m,q]=[r,r.slice(all-a.wide),r.slice(-NEAR+2)].map(x=>reach(x,card.stop,card.target));return p.map((v,i)=>mix(mix(v,m[i],w),q[i],z))}
  const r0=fit(Math.max(0,shown),w,z),r1=fit(shown+1,w,z),levels=ease((t-a.t1-.9)/.7),newest=n0+Math.max(0,shown-1+grow),last=shown>=0?a.bars[shown]:a.past.at(-1)
  chart(g,P,{top:T,height,...view(w,z,newest,r0.map((v,i)=>mix(v,r1[i],grow))),rows,tf:'1D',ticker:card.symbol,name:planName(a),scale:a.scale,studies:a.studies,drawings:levels>.5?a.drawings:null,
   born:i=>i<n0?1:(t-barTime(a,i-n0))/.32,
   tags:[...TAG(a).map(([name,v,c,ink])=>({name,v,c,ink,p:levels})),{v:last[4],c:last[4]>=last[1]?CHART.up:CHART.down,last:true,p:1}],
   under:q=>{
    // The position box starts where the plan was published.
    const X=Math.max(0,q.x(n0-.5)),w=(AXIS-X)*levels;if(levels<=0)return
    g.save();g.globalAlpha*=CHART.box
    P.box(X,Math.min(q.y(card.entry),q.y(card.target)),w,Math.abs(q.y(card.entry)-q.y(card.target)),0,CHART.up)
    P.box(X,Math.min(q.y(card.entry),q.y(card.stop)),w,Math.abs(q.y(card.entry)-q.y(card.stop)),0,CHART.down);g.restore()
   },
   over:q=>{
    const X=Math.max(0,q.x(n0-.5)),names=TAG(a)
    names.forEach(([,v,c])=>{if(levels>0){g.save();g.globalAlpha*=levels;g.strokeStyle=c;g.lineWidth=CHART.line;g.beginPath();g.moveTo(X,q.y(v));g.lineTo(mix(X,AXIS,levels),q.y(v));g.stroke();g.restore()}})
    if(a.into>=0&&t>barTime(a,a.into)){const p=pop((t-barTime(a,a.into))/.4),x=q.x(n0+a.into),ey=q.y(card.entry);g.strokeStyle=C.lime;g.lineWidth=CHART.ring;g.beginPath();g.arc(x,ey,18*p,0,7);g.stroke()
     // The tag leaves before the next candles need the space.
     g.save();g.globalAlpha*=1-clamp((t-barTime(a,a.into)-1.2)/.3);const Y0=ey+(k>0?34:-76);P.box(x-56,Y0,112,42,6,C.lime);P.text('ENTRY',x,Y0+31,28,'#0b1210',{align:'center'});g.restore();if(t-barTime(a,a.into)<1.5)q.taken.push([x-60,Y0-4,120,50])}
    if(since>0&&since<.7){
     const x=q.x(n0+a.at),b=a.bars[a.at],ring=since/.7
     g.save();g.globalAlpha*=1-ring;g.strokeStyle=tone;g.lineWidth=CHART.ring*2
     for(const v of a.status==='Ambiguous'?[card.stop,card.target]:[a.status==='Missed'||a.status==='Target'?card.target:card.stop]){const cy=q.y(v<b[3]||v>b[2]?(b[2]+b[3])/2:v),r=16+54*ring;g.beginPath();g.arc(x,cy,r,0,7);g.stroke();q.taken.push([x-r,cy-r,2*r,2*r])}g.restore()
    }
    if(since>0&&!end){
     // The verdict takes the emptiest spot. It is judged on the settled chart so it never jumps.
     P.font(46,850);const w=g.measureText(LABEL[a.status]).width+44,zs=close?1:0,s=geometry({rows,top:tall[0],height:tall[1],...view(1,zs,n0+a.at,fit(a.at+1,1,zs))}),R=s.right-w-10,L=Math.max(20,s.x(n0-.5)+10)
     const ylist=[s.Y,s.low-70,(s.Y+s.low)/2-35],[sx,sy]=quiet(ylist.flatMap(yy=>[R,20,(R+20)/2,Math.min(L,R)].map(xx=>[xx,yy])),w,68,rows.slice(0,n0+a.at+1),s,names.map(m=>[0,s.y(m[1])-4,AXIS,8]))
     g.save();g.globalAlpha*=clamp(since/.15)*(1-clamp((since-1.6)/.25));P.box(sx,sy,w,68,8,tone);P.text(LABEL[a.status],sx+w/2,sy+50,46,'#0b1210',{w:850,align:'center'});g.restore();if(since<1.85)q.taken.push([sx-8,sy-8,w+16,84])
    }
   }})
  // Lower third
  const L=1352
  if(end){
   // The consequence lands after the cause has been read.
   const cut=a.lesson.search(/[.?!] /)+1||a.lesson.length,one=a.lesson.slice(0,cut),two=a.lesson.slice(cut+1),rows=P.wrap(one,80,L,45,W-160,C.ink,{alpha:clamp((t-a.t3-.4)*4)})
   if(two)P.wrap(two,80,L+rows*59+10,45,W-160,tone,{alpha:clamp((t-a.t3-.6-one.split(' ').length/5)*4),w:700})
  }else if(t<a.t2-.3){
   const q=clamp((t-a.t1-.9)*3),rows=P.wrap(a.plan[0],80,L,44,W-160,C.ink,{alpha:q,w:700})
   P.text(a.plan[1],80,L+rows*57+12,40,C.dim,{w:500,alpha:q,max:W-160})
  }else if(shown>=0&&!(t>=a.t3-.45)){
   const m=100*(a.bars[shown][4]/card.close-1)
   if(call&&!top)P.wrap(call.s,60,L+4,52,W-120,since>0&&call.i===a.at?tone:C.ink,{w:750,alpha:clamp((t-barTime(a,call.i))*5)})
   const flat=Math.abs(m)<.05;P.text((flat?'Flat':signed(m)+'%')+' since the '+short(a.asOf)+' close'+(flat?'':', '+(k*m>=0?'with':'against')+' the '+(k>0?'long':'short')),60,1552,36,flat?C.dim:k*m>=0?C.up:C.down,{w:700})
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
  P.text(String(Math.round(a.total*ease(u/.8))),66,800,420,C.lime,{w:900});P.punch(['trade ideas.',a.wins+a.losses?a.wins+' won, '+a.losses+' lost.':'Zero finished trades.'],80,960,130,u-.35)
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
  P.text('Price change in the idea’s direction since the '+short(a.asOf)+' close. Not trade results.',80,1535,32,C.dim,{w:500,max:W-160,alpha:(u-1)*3})
 })
 scene(D,99,u=>{
  const done=a.wins+a.losses
  P.punch(done?['Finished trades:',a.wins+' won, '+a.losses+' lost']:[a.right+' of '+a.tracked+' moved','the right way.'],80,620,118,u,C.ink,C.gold)
  P.wrap(done?'Measured from the published entry, stop and target. Levels never changed.':'None of them finished a trade. Direction is the easy part. The fill, the stop and the target decide what counts.',80,900,54,W-160,C.ink,{alpha:(u-.7)*3})
 })
}
// ---- Price action reads ------------------------------------------------
// A reviewed script over frozen candles. Each phrase, level and mark is placed by the script, not a template.
const FIELD={open:1,high:2,low:3,close:4},SPAN={'15m':9e5,'1H':36e5,'4H':144e5,'1D':864e5,'1W':6048e5}
const nyTime=t=>new Date(t).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'})
// With a recording, r.voice.words holds the second each caption word is spoken. Without one, captions keep a reading pace.
function readStory(r){
 const at=ref=>r.bars[ref[0]].find(b=>b[0]===Date.parse(ref[1]))[FIELD[ref[2]]]
 let t=0,spoken=0
 const beats=r.beats.map((b,n)=>{
  let start=t,cues
  if(r.voice){
   cues=b.say.map(s=>{const at=r.voice.words[spoken++];return {s,t:at[0]-.06,at}})
   start=n?cues[0].t-.2:0;t=(r.voice.words[spoken]?.[0]??r.voice.seconds+.26)-.26
  }else{
   cues=b.say.map(s=>{const c={s,t};t+=Math.max(1.15,s.split(' ').length/3+(/[.?!]$/.test(s)?.42:.12));return c})
   t+=.35
  }
  const rows=r.bars[b.tf].filter(x=>x[0]>=Date.parse(b.from)&&(!b.to||x[0]<=Date.parse(b.to)))
  const cue=i=>i<cues.length?cues[i].t:t,v=b.reveal,k=v?rows.findIndex(x=>x[0]>=Date.parse(v.from)):rows.length
  // Hidden candles arrive with the sentence that describes them.
  const born=rows.map((_,i)=>{if(i<k)return -1
   if(v.steps){let n=i-k;for(const [j,count] of v.steps){if(n<count)return cue(j)+.15+n*.45;n-=count}return cue(cues.length)}
   const a=cue(v.on)+.15,z=v.until==null?a+.1:cue(v.until+1)-.4;return a+(i-k)*Math.max(.05,(z-a)/Math.max(1,rows.length-k))})
  const skip=r.bars[b.tf].indexOf(rows[0]),all=studies(r.bars[b.tf],(r.warm?.[b.tf]||[]).map(x=>x[1]))
  // The prior day's range belongs on hourly charts and below, from the start of the day it was carried into.
  const d=r.bars['1D']?.at(-1),fast=b.tf==='1H'||b.tf==='15m',from=d&&fast?rows.findIndex(x=>x[0]===d[0]+864e5):-1,open=b.tf==='15m'?rows.findLastIndex(x=>nyTime(x[0])==='9:30 AM'):-1
  // A trendline that lands on a level the script names says the same thing twice.
  const until=Math.max(20,k-1),marked=drawings(rows,until),line=marked.trend,size=rows.slice(Math.max(0,until-13),until+1).reduce((s,x)=>s+x[2]-x[3],0)/14
  if(line&&Object.keys(b.levels).some(l=>Math.abs(at(r.levels[l].ref)-line.a-line.step*(until-line.i))<size))marked.trend=null
  return {...b,start,end:t,cues,rows,born,cue,scale:timeScale(rows,b.tf),studies:Object.fromEntries(Object.entries(all).map(([k,v])=>[k,v.slice(skip,skip+rows.length)])),drawings:marked,prior:from>=0?{from,high:d[2],low:d[3]}:null,open}
 })
 return {...r,type:'read',seconds:t+1.2,beats,at,through:r.asOf.slice(0,10),lesson:r.thesis,text:beats.flatMap(b=>b.say).join(' '),stamp:day(r.asOf.slice(0,10),{month:'short',day:'numeric'})+', '+nyTime(r.asOf)+' ET'}
}
function drawRead(g,a,t){
 const P=painter(g),TOP=212,TALL=1130,INK={gold:C.gold,dim:'#aab6bf',blue:'#8abfff',up:C.up,down:C.down}
 g.globalAlpha=1;g.fillStyle='#0b0e12';g.fillRect(0,0,W,H)
 const n=Math.max(0,a.beats.findLastIndex(b=>t>=b.start)),beat=a.beats[n]
 const scene=(b,alpha,zoom)=>{
  if(alpha<=0)return
  const {rows}=b,grown=i=>b.born[i]<0?1:ease((t-b.born[i])/.25),on=i=>ease((t-b.cue(i))/.4),lv=Object.entries(b.levels).map(([k,i])=>({...a.levels[k],v:a.at(a.levels[k].ref),p:Array.isArray(i)?ease((t-b.cue(i[0])-i[1])/.4):on(i)}))
  const index=T=>rows.findIndex(r=>r[0]===Date.parse(T)),newest=rows.findLastIndex((_,i)=>grown(i)>0),last=rows[newest]
  // A beat can move in on its last candles while they are being discussed, then back out.
  const c=b.close,near=c?index(c.from):0,z=c?ease((t-b.cue(c.on))/.8)*(1-(c.off==null?0:ease((t-b.cue(c.off))/.8))):0
  const wide={from:0,count:rows.length},tight={from:near,count:rows.length-near};[wide.lo,wide.hi]=reach(rows,...lv.map(l=>l.v));[tight.lo,tight.hi]=c?reach(rows.slice(near).filter((_,i)=>c.off==null||b.born[near+i]<b.cue(c.off)),...lv.map(l=>l.v)):[wide.lo,wide.hi]
  const view=Object.fromEntries(Object.keys(wide).map(k=>[k,mix(wide[k],tight[k],z)])),rest=geometry({top:TOP,height:TALL,rows,...(z>.5?tight:wide)})
  g.save();g.beginPath();g.rect(0,TOP,W,TALL);g.clip();g.translate(W/2,TOP+TALL/2);g.scale(zoom,zoom);g.translate(-W/2,-TOP-TALL/2)
  chart(g,P,{top:TOP,height:TALL,...view,rows,tf:b.tf,alpha,ticker:a.symbol+'USD',name:a.name+' / U.S. Dollar · '+b.tf+' · '+a.venue.split(' ')[0],scale:b.scale,born:grown,loud:b.volume?index(b.volume):-1,studies:b.studies,drawings:b.drawings,
   tags:[...lv.map(l=>({v:l.v,c:INK[l.tone]||C.ink,p:l.p})),{v:last[4],c:last[4]>=last[1]?CHART.up:CHART.down,last:true,p:1}],
   under:q=>{for(const k of b.marks||[]){const p=on(k.on)
    if(k.kind==='band'){const [u,v]=k.levels.map(l=>q.y(a.at(a.levels[l].ref)));P.box(0,Math.min(u,v),AXIS*p,Math.abs(u-v),0,CHART.band)}
    else if(k.kind==='zone'){const l=q.x(index(k.from)-.5);P.box(l,q.head,(q.x(index(k.to)+.5)-l)*p,q.B-q.head,0,CHART.zone)}}},
   over:q=>{
    const taken=q.taken
    if(b.prior)for(const [name,v] of [['PDH',b.prior.high],['PDL',b.prior.low]]){const py=q.y(v),px=Math.max(0,q.x(b.prior.from-.5));if(lv.some(l=>l.p>0&&l.v===v)||py<q.Y-20||py>q.low+20)continue
     g.save();g.setLineDash([12,8]);g.strokeStyle=CHART.text;g.lineWidth=2;g.beginPath();g.moveTo(px,py);g.lineTo(AXIS,py);g.stroke();g.restore();const ry=rest.y(v),x0=Math.max(0,rest.x(b.prior.from-.5))+8,[nx]=quiet([0,.25,.5,.75,1].map(f=>[mix(x0,AXIS-74,f),ry-36]),62,32,rows,rest);P.text(name,nx,py-9,26,CHART.text,{w:700});taken.push([nx,py-36,62,36])}
    if(b.open>=0&&newest-b.open>=2){const r=rows.slice(b.open,newest+1),t0=q.y(Math.max(...r.map(x=>x[2]))),t1=q.y(Math.min(...r.map(x=>x[3]))),l=q.x(b.open-.5);g.save();g.setLineDash([5,7]);g.strokeStyle=CHART.text;g.lineWidth=2;g.strokeRect(l,t0,q.x(newest+.5)-l,t1-t0);g.restore()}
    for(const k of b.marks||[]){
     if(k.kind==='zone'||k.kind==='band')continue
     // A ring waits for its candle.
     const i=k.ref?index(k.ref[1]):-1,p=Math.min(ease((t-b.cue(k.on)-(k.wait||0))/.4),i<0||b.born[i]<0?1:ease((t-b.born[i]-.2)/.3))
     g.save();g.globalAlpha*=p
     if(k.kind==='time'){const cx=q.x(index(k.time)-.5),side=k.right&&cx<AXIS-180,y0=q.B-118;g.setLineDash([6,9]);g.strokeStyle=CHART.text;g.lineWidth=2;g.beginPath();g.moveTo(cx,q.head+100);g.lineTo(cx,q.B);g.stroke();P.text(k.label,cx+(side?12:-12),y0,CHART.label,CHART.ink,{w:700,align:side?'left':'right'});taken.push([cx-(side?0:170),y0-30,170,36])}
     else{const cx=q.x(i),cy=q.y(a.at(k.ref)),r=k.kind==='dot'?8:14;g.strokeStyle=C.lime;g.lineWidth=k.kind==='dot'?3:CHART.ring;g.beginPath();g.arc(cx,cy,r*(1.5-.5*p),0,7);g.stroke();if(p>0)taken.push([cx-r,cy-r,2*r,2*r])
      if(k.tag){const high=k.ref[2]==='high'&&cy-62<q.head+134,tx=clamp(cx-(high?86:k.left||0),64,AXIS-64),ty=high?cy+11:cy+(k.ref[2]==='high'?-30:52);P.text(price(a.at(k.ref)),tx,ty,32,C.lime,{w:800,align:'center'});taken.push([tx-64,ty-30,128,40])}}
     g.restore()
    }
    // Each level carries its name, on the emptiest stretch of its line.
    for(const l of lv){
     P.font(CHART.label,700);const w=g.measureText(l.label).width+8,ly=q.y(l.v),c=INK[l.tone]||C.ink,far=q.right-w-8
     const ry=rest.y(l.v),[lx,sy]=quiet([ry-38,ry+8].flatMap(yy=>[14,far*.25,far*.5,far*.75,far].map(xx=>[xx,yy])),w,32,rows,rest,taken),ty=ly+sy-ry;taken.push([lx,sy,w,32])
     if(l.p<=0)continue;g.save();g.globalAlpha*=l.p;g.strokeStyle=c;g.lineWidth=CHART.line;g.beginPath();g.moveTo(0,ly);g.lineTo(AXIS*l.p,ly);g.stroke();P.text(l.label,lx,ty+26,CHART.label,c,{w:700});g.restore()
    }
   }})
  g.restore()
 }
 // Moving down a timeframe pushes in. Moving up pulls back.
 const p=n?ease((t-beat.start)/.45):1,prev=a.beats[n-1]
 if(p<1){const z=SPAN[beat.tf]<SPAN[prev.tf]?1:SPAN[beat.tf]>SPAN[prev.tf]?-1:0;scene(prev,1-p,1+.16*p*z);scene(beat,p,1-.12*(1-p)*z)}else scene(beat,1,1)
 g.globalAlpha=1
 g.fillStyle=C.lime;for(let i=0;i<3;i++){const x=56+i*22;g.beginPath();g.moveTo(x,176);g.lineTo(x+18,142);g.lineTo(x+31,142);g.lineTo(x+13,176);g.fill()}
 P.text('Boiler Room Market',148,172,33,C.ink,{w:700});P.text(a.stamp,W-56,172,28,C.dim,{w:600,align:'right'})
 // Captions follow the speech rhythm. The live word is lit.
 const cue=beat.cues.findLast(c=>t>=c.t)||beat.cues[0],list=cue.s.split(' '),live=cue.at?cue.at.findLastIndex(x=>t>=x-.03):Math.floor((t-cue.t)*3)
 let size=62;P.font(size,750);const rows=[];let row=[],w=0
 list.forEach((word,i)=>{const ww=g.measureText(word+' ').width;if(row.length&&w+ww>W-112){rows.push(row);row=[];w=0}row.push([word,i,w]);w+=ww});rows.push(row)
 rows.forEach((r,j)=>r.forEach(([word,i,wx])=>P.text(word,56+wx,1424+j*74,size,i<=live?C.ink:'#6f7c86',{w:750,track:.01})))
 P.text('Closed candles, New York time. Daily candles end at 7 PM ET.',56,1634,26,C.dim,{w:500});P.text('Education, not advice.'+(a.voice?' AI voice.':''),56,1674,26,C.dim,{w:500});P.text('boilerroommarket.com',W-56,1674,29,C.lime,{w:700,align:'right'})
}
function draw(g,a,t){g.save();g.clearRect(0,0,W,H);(a.type==='read'?drawRead:a.type==='score'?drawScore:drawPlan)(g,a,clamp(t,0,a.seconds));g.restore()}

// ---- Sound: an original pulse, with each new candle pitched by its close. ----
function sound(a,rate=44100,voice=null){
 const N=Math.ceil(a.seconds*rate),out=new Float32Array(N)
 const tone=(at,f,amp,len,slide=0)=>{const s=Math.floor(at*rate);let ph=0;for(let i=0;i<len*rate&&s+i<N;i++){const u=i/rate;ph+=2*Math.PI*(f+slide*Math.exp(-u*28))/rate;if(s+i>=0)out[s+i]+=amp*(1-Math.exp(-u*400))*Math.exp(-5*u/len)*(Math.sin(ph)+.22*Math.sin(2*ph))}}
 const root=[110,110,130.81,98],beat=.5
 // A read gets one soft note when the timeframe changes. The words carry it.
 if(a.type==='read'){for(const b of a.beats)tone(b.start,220,.05,1.6);tone(a.seconds-1.6,330,.05,1.5);if(voice)for(let i=0;i<N;i++)out[i]=out[i]*.6+(voice[i]||0);return out}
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
return {W,H,build,draw,sound,price,short,signed,studies,drawings}
}
