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
const GROUPS=[['Target','Hit the target'],['Stopped','Stopped out'],['Open','Entered, still open'],['Confirmed','Confirmed, no entry'],['Waiting','Still waiting'],['Missed','Ran without an entry'],['Ambiguous','Order unknown'],['Invalidated','Stop hit before entry'],['On hold','On hold, no score']]
// Each video runs one idea in one order: context, setup, what proves it wrong, what happened.
// Captions are sentences somebody would say. Prices stay on the chart.
const count=n=>['zero','one','two','three','four','five','six','seven','eight','nine','ten'][n]??String(n)
function words(a,seed=0){
 const {k,status,n,at,card,bars,past,month}=a,L=k>0,N=card.name,over=L?'above':'below',under=L?'below':'above',swing=L?'pullback':'bounce'
 const last=past.at(-1),risk=Math.abs(card.entry-card.stop)
 const near=b=>L?b[3]:b[2],far=b=>L?b[2]:b[3],lines=[],calls=[],line=(stage,s,...on)=>lines.push({stage,s,on})
 if(a.week)lines.push(weekLine(a.week.rows))
 // Each choice of wording turns on its own, so two videos rarely land on the same set.
 let picks=0;const pick=(...x)=>{const h=Math.imul(seed*31+ ++picks,2654435761)>>>8;return x[h%x.length]}
 // Context: only what the chart is showing.
 const slow=a.slow,avg=past.slice(-10).reduce((s,b)=>s+b[2]-b[3],0)/Math.min(10,past.length),flat=month&&Math.abs(last[4]-month.v)<avg*.2,mo=month&&Math.sign(last[4]-month.v),name=month&&'the '+month.name
 const [,,hi,lo,c]=last,{floor,ceil}=a,third=(c-floor)/(ceil-floor)
 if(flat)line(0,slow?`It was ${slow>0?'over':'under'} the 200-day, sitting right on ${name}.`:`It was sitting right on ${name}.`,'month')
 else if(slow&&mo)line(0,slow===mo?slow===k?pick(`The trend agreed. It was ${slow>0?'over':'under'} the 200-day and ${name}.`,`Bigger picture, it was ${slow>0?'over':'under'} the 200-day and ${name}.`)
  :pick(`A ${L?'long':'short'} against the trend, ${slow>0?'over':'under'} the 200-day and ${name}.`,`Bigger picture, it was ${slow>0?'over':'under'} the 200-day and ${name}.`,`${slow>0?'Buyers':'Sellers'} had the trend, ${slow>0?'over':'under'} the 200-day and ${name}.`)
  :slow>0?`It was still over the 200-day, but it had lost ${name}.`:`It was over ${name}, but still under the 200-day.`,'month')
 else if(mo)line(0,`It was trading ${mo>0?'over':'under'} ${name}.`,'month')
 // The place it turned last time, when price is back at it. That is why the idea exists.
 const zone=L?a.drawings.demand:a.drawings.supply,back2=zone&&k*(near(last)-zone.near)<=-.25*Math.abs(zone.near-zone.far)&&k*(c-zone.far)>0?(L?'demand':'supply'):null
 a.zone=back2
 if(back2&&(L?lo<floor&&c>floor:hi>ceil&&c<ceil))line(0,`It had just swept the 10-day ${L?'low':'high'}, right at ${back2}.`,L?'floor':'ceil','zone')
 else if(back2)line(0,pick(`It was back at ${back2}, where it turned ${L?'up':'down'} last time.`,`Price was back in ${back2}, the last place ${L?'buyers':'sellers'} took over.`),'zone')
 else if(lo<floor&&c>floor)line(0,pick('Then it ran the 10-day low and closed back above it.','It had just swept the 10-day low and closed back over it.'),'floor')
 else if(hi>ceil&&c<ceil)line(0,pick('Then it ran the 10-day high and closed back under it.','It had just swept the 10-day high and closed back under it.'),'ceil')
 else if(c<floor)line(0,pick('It had just closed under its 10-day low.','Then it closed below the 10-day low.'),'floor')
 else if(c>ceil)line(0,'It had just closed over its 10-day high.','ceil')
 else line(0,third<.25?'It was sitting near the bottom of its 10-day range.':third>.75?'It was holding near the top of its 10-day range.':third<.4?'It was stuck in the lower part of its 10-day range.':third>.6?'It was in the upper part of its 10-day range.':'It was stuck in the middle of its 10-day range.','floor','ceil')
 // Crypto trades between the last chart candle and publication. Those closes never counted.
 const early=past.some(b=>b[0]>a.asOf&&k*(b[4]-card.trigger)>0),same=price(card.trigger)===price(card.entry)
 const verb=L?'long':'short',act=L?'buy':'sell'
 if(early)line(1,`Already ${over} the trigger, but the plan wanted one more daily close,`,'trigger')
 else line(1,pick(`The idea: wait for a daily close ${over} the trigger,`,`No ${verb} until a day closes ${over} the trigger,`,`It needed a daily close ${over} the trigger first,`,`First it needs a daily close ${over} the trigger,`),'trigger')
 line(1,pick(`then ${act} the ${swing} ${same?'to that same line':'to the entry'}.`,`then let it come back to ${same?'that same line':'the entry'}.`,`and then a ${swing} to ${same?'that same line':'the entry'}.`),'entry')
 const edge=Math.abs(card.stop-near(last))<risk*.05
 line(2,pick(`If it takes out the stop, forget the ${verb}.`,`Trade ${under} the stop and the idea is wrong.`,`Through the stop, the ${verb} is off.`,...(edge?[L?'Lose this low and the long is off.':'Take out this high and the short is off.']:[])),'stop')
 const ask=pick('So what would you need to see next?','Would you take it here, or wait?','What would change your mind?','Is that enough for you?')
 if(!n)return {lines,calls,ask,hooks:[`${N}: a ${L?'long':'short'} idea that needs one close first.`],end:['No finished candle since it was published.'],result:'WAITING'}
 const conf=a.confirmed?bars.findIndex(b=>b[0]===a.confirmed):-1,call=(i,does,s)=>calls.push({i,does,s})
 if(conf!==0&&at!==0)call(0,'wait',`No close ${over} it yet.`)
 const spent=conf>=0&&status==='Missed'&&k*(far(bars[conf])-card.target)>=0
 if(conf>=0)call(conf,'close',spent?'There’s the close, and that candle already tagged the target.':`There’s the close. Now let it come back.`)
 if(a.into>=0&&a.into!==at)call(a.into,'fill',`There’s the ${swing}, and the entry fills.`)
 let hooks,end,result
 if(status==='Invalidated'){
  const gap=k*(bars[at][1]-card.stop)<=0,hit=bars.findIndex((b,i)=>i>at&&k*(far(b)-card.target)>=0),back=hit<0?bars.findIndex((b,i)=>i>at&&k*(b[4]-card.entry)>0):-1
  call(at,'stop',at===0?gap?'The first candle opened through the stop. No trade.':pick('The first candle took out the stop. No trade.','Day one, it trades through the stop. The plan is off.','Day one, there goes the stop. No trade.','It took the stop on the very first candle. No trade.'):`Before that ${conf>=0?swing:'close'} came, it ${gap?'opened':'traded'} through the stop. No trade.`)
  const until=hit>0?hit:back>0?back:n,run=bars.slice(at,until).map(near),deep=at+run.indexOf((L?Math.min:Math.max)(...run))
  if(deep>at)call(deep,'worst',pick(...(until-deep<2?[`It kept ${L?'falling':'climbing'}.`]:[]),`It ${L?'fell all the way down':'ran all the way up'} here before it turned.`,`This is where it finally turned.`))
  // A long way back gets its own line, or the caption would still say it was falling.
  const turnAt=bars.findIndex((b,i)=>i>deep&&i<until&&bars.slice(i,until).every(x=>k*(x[4]-card.stop)>0));if(deep>at&&turnAt>0&&until-deep>5)call(turnAt,'turn',pick('Then it starts to come back.',`Now it’s back ${over} where the stop was.`))
  if(hit>0)call(hit,'target',pick('Then it went to the target anyway.','And there’s the target, too late for this plan.','Then it hits the target, and the plan is long gone.','And then it runs to the target.'))
  else if(back>0)call(back,'back',`Later it closed back ${L?'over':'under'} the entry. The plan was already off.`)
  const worst=(L?Math.min:Math.max)(...bars.slice(at,hit>0?hit+1:n).map(near)),need=k*(card.entry-worst)/risk
  // Every phrase has to be true of the exact distance, never rounded in the plan's favor.
  const whole=Math.floor(need),width=need<1.25?'a little wider':need<=1.5?'about half again as wide':need<1.75?'more than half again as wide':need<2?'almost twice as wide':`more than ${whole===2?'twice':count(whole)+' times'} as wide`
  const small=past.slice(-10).filter(b=>b[2]-b[3]>risk).length>=7,tight=small
  hooks=hit>0?[...(tight?[`${N} hit the target. The stop was too tight.`]:[]),...(at===0?[`${N} broke this plan on day one, then hit the target.`]:[]),`${N} took the stop first, then went to the target.`,`${N} got to the target. The plan was already dead.`,`The ${N} target traded, and this plan made nothing.`,`${N} was the right direction and still no trade.`]
   :back>0?[`${N} came back after the plan was dead.`]:[`This ${N} idea was wrong, and it was wrong early.`]
  end=back>0&&conf<0?['It came back. The plan doesn’t get a second chance.']:[tight?pick(`That stop was tight. Most days in ${card.symbol} cover more ground.`,`That stop was smaller than most days in ${card.symbol}.`):hit>0?'The direction was right. The stop was not.':'It never came back in time.',pick(`You’d have needed a stop ${width}.`,`Sitting through it took a stop ${width}.`,`Surviving it took a stop ${width}.`)];result='NO TRADE'
 }else if(status==='Missed'){
  const gap=k*(near(bars[at])-card.target)>0
  call(at,'target',gap?`It gapped right past the target. No ${swing} first.`:spent?`Next candle, still no ${swing} to the entry.`:`It ran to the target without ${L?'a pullback':'a bounce'}.`)
  hooks=[`${N} hit the target, and this plan made nothing.`,`${N} ran to the target before it gave an entry.`,`${N} went the right way without a fill.`]
  end=pick([`That’s the cost of waiting for a ${swing}.`,'That’s no reason to chase the next one.'],['Right on direction. It just never came back to fill first.',`No fill, no trade.`],[`Waiting for the ${swing} kept this one out.`,'That doesn’t make the rule wrong. It’s one idea.']);result='NO TRADE'
 }else if(status==='Ambiguous'){
  call(at,'both',a.entered&&a.into!==at?'Then one candle traded through the stop and the target.':'One candle covered the entry and an exit.')
  hooks=[a.entered&&a.into!==at?`${N} hit the stop and the target in the same candle.`:`${N} filled and finished inside one candle.`]
  end=['A daily candle can’t show which came first.','So it counts as no win and no loss.'];result='NOT SCORED'
 }else if(status==='Target'){
  call(at,'target','And it trades to the target.');hooks=[`${N} did what the plan asked, in order.`]
  end=['Close, '+swing+', target. That’s the plan working.','It’s one trade, before fees and slippage.'];result=signed(card.rr,1)+'R'
 }else if(status==='Stopped'){
  call(at,'stop','Then it trades through the stop. That’s a loss.');hooks=[`${N} set up, filled, and lost.`]
  end=['It got the close and the '+swing+', and it still lost.','That’s one full unit of risk, before fees and slippage.'];result='−1.0R'
 }else if(status==='Open'){
  const run=bars.slice(a.into+1),top=run.length?(L?Math.max:Math.min)(...run.map(far)):null
  if(top!=null&&k*(top-card.entry)>0)call(a.into+1+run.findIndex(b=>far(b)===top),'best','This is as close as it has come to the target.')
  hooks=[`This ${N} ${L?'long':'short'} filled, and it’s still open.`]
  end=[`It’s ${a.r>=0?'ahead of':'behind'} the entry, but it isn’t finished.`,'Until it trades the stop or the target, there’s nothing to score.'];result='STILL OPEN'
 }else if(status==='Confirmed'){hooks=[`${N} got the close. It still needs the ${swing}.`];end=[`No ${swing} to the entry yet, so there’s no trade.`];result='NOT FILLED'
 }else{hooks=[`${N} hasn’t earned a trade yet.`];end=[`No daily close ${over} the trigger yet, so there’s no trade.`];result='WAITING'}
 return {lines,calls,hooks,end,result,ask}
}
// The weekly chart in one line: falling from its high, climbing from its low, or in between.
function weekLine(rows){
 const top=rows.reduce((m,r,i)=>r[2]>rows[m][2]?i:m,0),low=rows.reduce((m,r,i)=>r[3]<rows[m][3]?i:m,0),n=rows.length-1,at=(rows[n][4]-rows[low][3])/(rows[top][2]-rows[low][3]),hi={w:rows[top][0],f:'high'},lo={w:rows[low][0],f:'low'},month=i=>day(rows[i][0],{month:'long'})
 if(at<.4&&n-top>5)return {stage:0,week:true,on:[],s:`On the weekly chart, it’s been falling since the ${month(top)} high.`,mark:[hi]}
 if(at>.6&&n-low>5)return {stage:0,week:true,on:[],s:`On the weekly chart, it’s been climbing since the ${month(low)} low.`,mark:[lo]}
 return {stage:0,week:true,on:[],s:'On the weekly chart, it’s inside a wide range.',mark:[hi,lo]}
}
// Finished weeks only, from Monday. Too few of them and there is no weekly chart.
function weeks(rows,published,crypto){
 const by=new Map()
 for(const r of rows){const t=new Date(r[0]+'T00:00:00Z');t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+6)%7);const m=t.toISOString().slice(0,10),x=by.get(m);if(x){x[2]=Math.max(x[2],r[2]);x[3]=Math.min(x[3],r[3]);x[4]=r[4]}else by.set(m,[m,...r.slice(1,5)])}
 const all=[...by.values()].filter(w=>Date.parse(published)-Date.parse(w[0])>=(crypto?6:5)*864e5)
 if(all.length<20)return null
 const shown=all.slice(-32);return {rows:shown,studies:studies(shown,all.slice(0,-32).map(r=>r[4])),scale:timeScale(shown,'1W')}
}
// Finished months only. Shown when the script has lines for them.
function months(rows,published){
 const all=(rows||[]).filter(r=>{const t=new Date(r[0]+'T00:00:00Z');return Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1)<=Date.parse(published)+864e5})
 if(all.length<24)return null
 const shown=all.slice(-30);return {rows:shown,studies:studies(shown,all.slice(0,-30).map(r=>r[4])),scale:timeScale(shown,'1M')}
}
// A script written for one idea, with every claim beside its line. It is used only while the outcome it describes still stands.
function scripted(a,x){
 const extra=(o={})=>({on:o.on||[],mark:o.mark||[],is:o.is||[],show:o.show||[]}),part=(list,stage,week)=>(list||[]).map(([s,o])=>({stage,s,week,...extra(o)}))
 const calls=x.then.map(([d,does,s,o])=>({i:a.bars.findIndex(b=>b[0].endsWith(d)),does,s,at:o?.at,...extra(o)}))
 if(calls.some(c=>c.i<0))return null
 return {scripted:true,hooks:[x.hook],hookMark:x.hookMark,hookIs:x.hookIs,lines:[...part(x.big,0).map(l=>({...l,big:true})),...part(x.week,0,true),...part(x.day,0),...part(x.plan,1),...part(x.wrong,2)],ask:x.ask,calls,end:x.end.map(e=>typeof e==='string'?{s:e,...extra()}:{s:e[0],...extra(e[1])})}
}
// One clock for the captions and the candles. Every line stays up long enough to say.
const say=s=>(/[.?!]$/.test(s)?.6:.2)+s.split(' ').length/3.3,PAUSE=2.6
function finish(a){
 const {card,k}=a;let t=0;a.caps=[];a.on={};a.times=[];a.again=[];a.tw=0
 const put=(stage,s,extra={})=>{a.caps.push({t,s,stage,...extra});t+=say(s)}
 const seen=(l,at)=>{if(l.show?.length)a.again.push({t:at,end:t,show:l.show})}
 // Weekly lines and the opening play on the weekly chart. Then the daily chart takes over for the rest.
 const weekly=a.week&&a.lines.some(l=>l.week),monthly=a.big&&weekly&&a.lines.some(l=>l.big);a.tm=0;a.t2=null;put(0,a.hook,{mark:monthly?a.hookMark||[]:[],big:monthly,is:a.hookIs});a.t1=t;if(weekly)a.tw=t;if(monthly)a.tm=t
 for(const l of a.lines){if(l.week&&!weekly||l.big&&!monthly)continue;for(const x of l.on)a.on[x]??=t+.15;if(l.stage&&a.t2==null)a.t2=t;put(l.stage,l.s,{mark:l.mark||[],week:l.week,big:l.big,is:l.is});if(l.week||l.big)a.tw=t;if(l.big)a.tm=t}
 // The chart stops here. The question stays up in silence before anything that followed is shown.
 if(a.ask){a.on.target??=t+.15;a.pause=t+say(a.ask);put(2,a.ask,{ask:true});t+=PAUSE}
 a.t3=t
 const final=a.calls.at(-1)?.i??a.bars.length
 a.bars.forEach((_,i)=>{const c=a.calls.filter(c=>c.i===i);a.times.push(t);if(i>final)return;if(!c.length){t+=.42;return}const opens=!a.caps.some(c=>c.call),landed=t;t=opens?a.t3:t+.3;for(const [j,x] of c.entries()){x.t=opens&&!j?landed+.3:t;put(3,x.s,{call:x,is:x.is,mark:x.mark});seen(x,x.t)}if(opens)t=Math.max(t,landed+1.6)})
 a.t4=t+=a.n?.35:0
 for(const e of a.end){const l=typeof e==='string'?{s:e}:e,at=t;put(3,l.s,{end:true,is:l.is,mark:l.mark});seen(l,at)}
 // The remaining candles finish under the takeaway, so the chart never just sits there.
 const rest=a.bars.length-1-final;for(let j=1;j<=rest;j++)a.times[final+j]=a.t4+.3+(j-1)*(t-a.t4-2)/rest
 a.seconds=t+.4;a.lesson=a.end.map(e=>e.s||e).join(' ')
 a.text=`${card.name} (${card.symbol}). ${k>0?'Long':'Short'} plan published ${short(a.published)}: trigger ${price(card.trigger)}, entry ${price(card.entry)}, stop ${price(card.stop)}, target ${price(card.target)}. ${a.n?`Close on ${short(a.through)}: ${price(a.close)}, ${signed(a.move)}% since the ${short(a.asOf)} close of ${price(card.close)}. `:''}${a.lesson}`
}
function build(feed,reads=[],depth=null,scripts=null){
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
  const week=weeks(full,feed.published,crypto)
  const status=n&&state?state.status:'Waiting',k=card.side,close=n?bars[n-1][4]:card.close
  const a={id:card.symbol.toLowerCase()+'-plan',type:'plan',card,crypto,week,big:months(depth?.series[card.symbol]?.months,feed.published),k,status,past,bars,n,close,
   through:n?bars[n-1][0]:feed.asOf,published:feed.published,asOf:feed.asOf,entered:state?.entered??null,confirmed:state?.confirmed??null,
   at:state?.resolved?bars.findIndex(b=>b[0]===state.resolved):-1,
   move:100*(close/card.close-1),r:k*(close-card.entry)/Math.abs(card.entry-card.stop)}
  a.into=a.entered?bars.findIndex(b=>b[0]===a.entered):-1
  a.rows=[...past,...bars];a.older=full.slice(0,-HISTORY);a.studies=studies(a.rows,warm);
  // A study that was not there when the plan was published does not turn up halfway through.
  for(const x in a.studies)if(a.studies[x][past.length-1]==null)a.studies[x]=a.rows.map(()=>null)
  a.drawings=drawings(a.rows,past.length-1);a.scale=timeScale(a.rows,'1D')
  // The ten candles before the newest one the plan could see. Crypto has weekend candles after the edition's own range.
  const ten=past.slice(-11,-1);a.floor=ten.length?Math.min(...ten.map(b=>b[3])):card.floor;a.ceil=ten.length?Math.max(...ten.map(b=>b[2])):card.ceil
  // The month's open, from its first candle to the last one on the chart that belongs to it.
  const first=a.rows.findIndex(r=>r[0].slice(0,7)===feed.published.slice(0,7)),opened=first>0&&first<past.length-1
  a.month=opened?{i:first,v:a.rows[first][1],name:day(feed.published,{month:'long'})+' open',tag:day(feed.published,{month:'short'})+' open',end:a.rows.findLastIndex(r=>r[0].slice(0,7)===feed.published.slice(0,7))}:null
  // The 200-day average is part of the story only when it is on the chart.
  const slow=a.studies.sma200[past.length-1],lohi=[Math.min(...past.map(b=>b[3])),Math.max(...past.map(b=>b[2]))]
  a.slow=slow!=null&&slow>lohi[0]&&slow<lohi[1]?Math.sign(past.at(-1)[4]-slow):0
  // Of forty sets of wording, take the one that shares the fewest lines with the videos already made.
  const lines=w=>[...w.lines.map(l=>l.s),...w.calls.map(c=>c.s),...w.end.map(e=>e.s||e)].map(s=>s.replace(/a stop .*wide?r?/,'a stop')),sets=stories.map(x=>new Set(lines(x)))
  let best=null;for(let i=0;i<40;i++){const w=words(a,stories.length*40+i),own=sets.map(x=>lines(w).filter(l=>x.has(l)).length),n=Math.max(0,...own)*20+own.reduce((p,q)=>p+q,0);if(!best||n<best.n)best={n,w}}
  Object.assign(a,best.w)
  const own=scripts?.asOf===feed.asOf&&scripts.published===feed.published&&scripts.scripts[card.symbol]
  if(own&&own.status===status&&(!own.through||own.through===a.through)){const w=scripted(a,own);if(w){Object.assign(a,w);a.zone=null}}
  a.calls.sort((x,y)=>x.i-y.i)
  stories.push(a)
 }
 const rank={Target:0,Stopped:0,Open:1,Ambiguous:2,Missed:3,Invalidated:4}
 // Rank first, then give each video its own opening.
 stories.sort((a,b)=>(rank[a.status]??5)-(rank[b.status]??5)||Math.abs(b.move)-Math.abs(a.move))
 const used=[];for(const a of stories){a.hook=a.hooks.find(h=>!used.some(u=>h.replaceAll(a.card.name,'')===u))||a.hooks[0];used.push(a.hook.replaceAll(a.card.name,''));finish(a);a.title=a.hook.replace(/\.$/,'')}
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
 // Two even lines read better than one full line and a stray word.
 function balance(s,n,max,w){font(n,w);const rows=m=>{let c=1,row='';for(const x of s.split(' ')){if(row&&g.measureText(row+' '+x).width>m){c++;row=x}else row=row?row+' '+x:x}return c};const c=rows(max);if(c<2)return max;let m=max;while(m>max*.5&&rows(m-20)===c)m-=20;return m}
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
 function backdrop(){g.globalAlpha=1;g.fillStyle='#0b0e12';g.fillRect(0,0,W,H)}
 function chrome(right,foot){
  g.fillStyle=C.lime
  for(let i=0;i<3;i++){g.beginPath();const x=80+i*24;g.moveTo(x,178);g.lineTo(x+20,140);g.lineTo(x+34,140);g.lineTo(x+14,178);g.fill()}
  text('Boiler Room Market',178,174,36,C.ink,{w:700});text(right,W-80,174,30,C.dim,{w:600,align:'right'})
  text(foot,80,1610,27,C.dim,{w:500,max:W-160});text('boilerroommarket.com',80,1660,32,C.lime,{w:700})
 }
 return {text,wrap,balance,box,punch,backdrop,chrome,font}
}
// ---- The chart ----------------------------------------------------------
// Every video uses this one desktop-style chart, kept clean: candles, Bollinger Bands, two moving averages and the levels being discussed.
// All its colors and every weight used for markup live here, so the look can change in one place.
const CHART={bg:'#131722',grid:'#191e29',edge:'#2f3542',text:'#b2b5be',ink:'#e6e8ee',up:'#26a69a',down:'#ef5350',on:'#2962ff',
 ema34:'#ffb74d',sma200:'#e8eaf0',bands:'#6f8fc4',supply:'#f06292',demand:'#4c9aff',month:'#8abfff',
 line:3,study:2.5,ring:4,label:29,axis:28,volume:.38,box:.08,zoneFill:.3,band:'#ffffff12',zone:'#ef53501c'}
const FRAMES=[['15m','15m'],['1H','1h'],['4H','4h'],['1D','D'],['1W','W']]
const AXIS=896,MONTH=['1M','M']
// ---- The studies ---------------------------------------------------------
// EMA 34, SMA 200 and Bollinger Bands (20,2), from closes alone.
// A study that lacks the candles it needs stays null and is not drawn. `warm` holds the closes before the first drawn candle.
const LINES=[['ema34','EMA 34'],['sma200','SMA 200']]
function studies(rows,warm=[]){
 const c=[...warm,...rows.map(r=>r[4])],cut=x=>x.slice(warm.length)
 const sma=n=>{let s=0;return c.map((v,i)=>{s+=v-(i>=n?c[i-n]:0);return i>=n-1?s/n:null})}
 const ema=n=>{const seed=sma(n);let e=null;return c.map((v,i)=>e=i<n-1?null:i===n-1?seed[i]:e+(v-e)*2/(n+1))}
 const mid=sma(20),dev=c.map((_,i)=>i<19?null:Math.sqrt(c.slice(i-19,i+1).reduce((s,v)=>s+(v-mid[i])**2,0)/20))
 return {ema34:cut(ema(34)),sma200:cut(sma(200)),up:cut(mid.map((m,i)=>m==null?null:m+2*dev[i])),low:cut(mid.map((m,i)=>m==null?null:m-2*dev[i]))}
}
// The nearest supply and demand boxes, drawn only from swings already confirmed at candle `last`. Nothing after it is used.
function drawings(rows,last){
 const n=3,seen=rows.slice(0,last+1),now=seen.at(-1)[4],recent=seen.slice(-14),atr=recent.reduce((s,r)=>s+r[2]-r[3],0)/recent.length,swing=[]
 for(let i=n;i<seen.length-n;i++){
  const near=[...seen.slice(i-n,i),...seen.slice(i+1,i+n+1)]
  if(near.every(r=>r[2]<seen[i][2]))swing.push({k:1,i,v:seen[i][2]})
  if(near.every(r=>r[3]>seen[i][3]))swing.push({k:-1,i,v:seen[i][3]})
 }
 // A box runs from the end of the wick to the candle's body and dies once a later candle trades through it. Only the newest candle may poke through and close back.
 const box=k=>swing.filter(s=>s.k===k).map(s=>{
  const r=rows[s.i],body=k>0?Math.max(r[1],r[4]):Math.min(r[1],r[4]),h=clamp(Math.abs(s.v-body),atr*.35,atr)
  return {k,i:s.i,far:s.v,near:s.v-k*h}
 }).filter(z=>k*(z.near-now)>0&&k*(now-z.far)<0&&!seen.slice(z.i+1,-1).some(r=>k*((k>0?r[2]:r[3])-z.far)>0)).sort((a,b)=>k*(a.near-b.near))[0]
 return {supply:box(1),demand:box(-1)}
}
// Bigger calendar steps win a label first, the way a desktop chart does it.
function timeScale(rows,tf){
 const daily=/^1[DWM]$/.test(tf),part=(t,o)=>new Date(t).toLocaleString('en-US',{timeZone:daily?'UTC':'America/New_York',...o})
 let last=null
 return rows.map((r,i)=>{
  const T=typeof r[0]==='number'?r[0]:Date.parse(r[0]+'T00:00:00Z'),m=part(T,{month:'short'}),d=part(T,{day:'numeric'}),h=daily?0:+part(T,{hour:'numeric',hourCycle:'h23'}),q=daily?0:+part(T,{minute:'numeric'})
  const p=last;last={m,d};if(!p)return null
  if(tf==='1M')return m==='Jan'?{i,s:part(T,{year:'numeric'}),w:4}:{i,s:m,w:2}
  if(m!==p.m&&daily)return {i,s:m,w:4}
  if(d!==p.d)return {i,s:daily?d:m+' '+d,w:daily?1:3}
  return q?null:{i,s:part(T,{hour:'numeric'}),w:h%6===0?2:h%3===0?1:0}
 }).filter(Boolean)
}
function geometry({top,height,from,count,lo,hi,margin=30,rows=[],vol=false,slim=false}){
 const head=slim?top:top+80,Y=head+(slim?96:152),B=top+height-58,low=B-(vol&&rows.length&&rows.every(r=>r[5]>0)?100:24),slot=(AXIS-margin)/count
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
 const live=tags.filter(t=>t.p>0).sort((a,b)=>b.v-a.v||(a.last?1:-1)),spot=live.map(t=>y(t.v))
 for(let n=0;n<60;n++){for(let i=1;i<spot.length;i++){const d=46-spot[i]+spot[i-1];if(d>0){spot[i-1]-=d/2;spot[i]+=d/2}}spot.forEach((v,i)=>spot[i]=clamp(v,head+24+46*i,B-24-46*(spot.length-1-i)))}
 for(let v=Math.ceil(o.lo/step)*step;v<o.hi+raw*2;v+=step){const py=y(v);if(py<head+20||py>B-6)continue
  rule(0,py,AXIS,py,CHART.grid);if(py>head+30&&py<B-18&&spot.every(s=>Math.abs(s-py)>44))P.text(price(v),AXIS+20,py+10,CHART.axis,CHART.text,{w:500,max:135})}
 // Time scale
 const chosen=[];for(const k of [...scale].sort((a,b)=>b.w-a.w||a.i-b.i)){const px=x(k.i);if(px>(o.frames&&k.s.length>3?85:75)&&px<AXIS-60&&chosen.every(c=>Math.abs(x(c.i)-px)>(k.s.length>3?125:85)))chosen.push(k)}
 for(const k of chosen){rule(x(k.i),head,x(k.i),B,CHART.grid);P.text(k.s,x(k.i),B+40,CHART.axis,k.w>2?CHART.ink:CHART.text,{w:k.w>2?700:500,align:'center'})}
 g.save();g.beginPath();g.rect(0,head,AXIS,B-head);g.clip()
 o.under?.(q)
 let last=-1;const grow=i=>born?born(i):1;rows.forEach((_,i)=>{if(grow(i)>0)last=i})
 const labels=[],taken=q.taken=[],view=o.studies,d=o.drawings,edge=Math.min(AXIS,x(rows.length-1)+slot*3)
 if(d){
  for(const [z,c,name] of [[d.supply,CHART.supply,'Supply'],[d.demand,CHART.demand,'Demand']])if(z&&z.i<=last&&(o.boxes??1)>.02){
   // The box ends where a candle closes through it.
   const end=rows.findIndex((r,i)=>i>z.i&&i<=last&&z.k*(r[4]-z.far)>0),l=Math.max(0,x(z.i)-cw/2),w=(end<0?AXIS:x(end))-l,t=Math.min(y(z.near),y(z.far)),h=Math.abs(y(z.near)-y(z.far));if(w<=0)continue
   g.save();g.globalAlpha*=CHART.zoneFill*(o.boxes??1);P.box(l,t,w,h,0,c);g.restore()
   labels.push([name,c,Math.min(l+w,AXIS)-8,t+h/2+9])
  }
 }
 const path=(a,c,w,alpha=1)=>{g.save();g.globalAlpha*=alpha;g.strokeStyle=c;g.lineWidth=w;g.lineJoin='round';g.beginPath();let on=false;for(let i=0;i<=last;i++){if(a[i]==null||x(i)<-slot*2){on=false;continue}on?g.lineTo(x(i),y(a[i])):g.moveTo(x(i),y(a[i]));on=true}g.stroke();g.restore()}
 if(view){
  const from=view.up.findIndex(v=>v!=null)
  if(from>=0&&from<last){g.save();g.globalAlpha*=.07;g.fillStyle=CHART.bands;g.beginPath();for(let i=from;i<=last;i++)i===from?g.moveTo(x(i),y(view.up[i])):g.lineTo(x(i),y(view.up[i]));for(let i=last;i>=from;i--)g.lineTo(x(i),y(view.low[i]));g.fill();g.restore();path(view.up,CHART.bands,2,.85);path(view.low,CHART.bands,2,.85)}
 }
 const vol=o.vol&&rows.every(r=>r[5]>0)?Math.max(...rows.map(r=>r[5]||0)):0
 rows.forEach((r,i)=>{const p=grow(i);if(p<=0)return
  const c=r[4]>=r[1]?CHART.up:CHART.down,cx=x(i),mid=r[1],f=v=>y(mix(mid,v,clamp(p)));if(cx<-slot||cx>AXIS+slot)return
  if(vol){g.save();g.globalAlpha*=o.loud===i?1:CHART.volume;const h=84*(r[5]||0)/vol*clamp(p);P.box(cx-cw/2,B-h,cw,h,0,o.loud===i?C.gold:c);g.restore()}
  g.save();g.globalAlpha*=clamp(p*2);g.strokeStyle=c;g.lineWidth=Math.max(2,cw*.13);g.beginPath();g.moveTo(cx,f(r[2]));g.lineTo(cx,f(r[3]));g.stroke()
  P.box(cx-cw/2,Math.min(f(r[1]),f(r[4])),cw,Math.max(2.5,Math.abs(f(r[1])-f(r[4]))),0,c);g.restore()
 })
 if(view){for(const [k] of [...LINES].reverse())path(view[k],CHART[k],k==='sma200'?CHART.study+1:CHART.study)}
 o.over?.(q)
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
 // A small chart beside another one has room for its timeframe and its name only.
 if(o.slim){g.save();g.globalAlpha*=.97;P.box(2,head+2,AXIS-4,74,0,CHART.bg);g.restore();P.box(40,head+14,90,50,8,CHART.on);P.text(([...FRAMES,MONTH].find(f=>f[0]===tf)||[])[1]||tf,85,head+50,32,'#ffffff',{w:800,align:'center'});P.text(name,150,head+49,29,CHART.ink,{w:600,max:AXIS-180});g.restore();return q}
 // Timeframe row
 P.text(ticker,40,o.top+54,40,CHART.ink,{w:800});P.font(40,800);let bx=40+Math.max(190,g.measureText(ticker).width+50);rule(bx-24,o.top+18,bx-24,o.top+62)
 for(const [id,label] of o.frames||FRAMES){const on=id===tf;if(on)P.box(bx,o.top+14,90,52,8,CHART.on);P.text(label,bx+45,o.top+52,33,on?'#ffffff':'#787b86',{w:on?800:600,align:'center'});bx+=98}
 // Symbol line, then the newest closed candle. Lines pass behind them.
 g.save();g.globalAlpha*=.97;P.box(2,head+2,AXIS-4,130,0,CHART.bg);g.restore()
 const r=rows[last],when=r&&tf==='1D'?' · '+short(typeof r[0]==='number'?new Date(r[0]).toISOString().slice(0,10):r[0]):'';P.text(name+when,40,head+42,29,CHART.ink,{w:600,max:AXIS-70})
 if(r){const c=r[4]>=r[1]?CHART.up:CHART.down,prev=rows[last-1]?.[4]??r[1];let lx=40;P.font(27,600)
  for(const [k,v] of [['O',r[1]],['H',r[2]],['L',r[3]],['C',r[4]],['',null]]){const s=k?price(v):signed(100*(r[4]/prev-1),2)+'%';if(k){P.text(k,lx,head+82,27,CHART.text,{w:600});lx+=25}P.text(s,lx,head+82,27,c,{w:600});P.font(27,600);lx+=g.measureText(s).width+20}}
 // Names of the studies that could be computed, in their own colors.
 if(view){let lx=40;for(const [k,label] of [...LINES,['bands','BB 20,2']]){const has=k==='bands'?view.up[last]!=null:view[k][last]!=null;if(!has)continue;const at=k==='bands'?null:view[k][last],off=at!=null&&(at>o.hi||at<o.lo);P.text(label,lx,head+120,26,CHART[k]||CHART.ink,{w:700,alpha:off?.45:1});P.font(26,700);lx+=g.measureText(label).width+22}}
 g.restore();return q
}
// Daily candles kept in view before a plan.
const HISTORY=90,CLOSE=24
const planName=a=>a.card.name+' · 1D · '+(a.card.venue||'')
const TAG=a=>[['Target',a.card.target,C.up,'#0b1210'],['Trigger',a.card.trigger,C.gold,'#0b1210'],['Entry',a.card.entry,'#e6e8ee','#0b1210'],['Stop',a.card.stop,C.down,'#0b1210']]
const reach=(rows,...v)=>{const lo=Math.min(...v,...rows.map(b=>b[3])),hi=Math.max(...v,...rows.map(b=>b[2])),m=(hi-lo)*.04;return [lo-m,hi+m]}
const STAGES=['CONTEXT','SETUP','WRONG IF','OUTCOME']
function brand(g,P,right){
 g.fillStyle=C.lime;for(let i=0;i<3;i++){const x=56+i*22;g.beginPath();g.moveTo(x,176);g.lineTo(x+18,142);g.lineTo(x+31,142);g.lineTo(x+13,176);g.fill()}
 P.text('Boiler Room Market',148,172,33,C.ink,{w:700});P.text(right,W-56,172,28,C.dim,{w:600,align:'right'})
}
// One chart, in one place, for the whole video. It moves in once, when the setup starts.
function drawPlan(g,a,t){
 const P=painter(g),{card,k}=a,tone=a.result==='−1.0R'?C.down:['NO TRADE','NOT SCORED'].includes(a.result)?C.gold:a.n?TONE[a.status]:C.lime,TOP=212,TALL=1110,rows=a.rows,n0=a.past.length,all=rows.length
 const shown=a.bars.findLastIndex((_,i)=>t>=a.times[i]),lv=x=>a.on[x]==null?0:ease((t-a.on[x])/.5),setup=ease((t-a.t2)/.5)
 P.backdrop();brand(g,P,(k>0?'Long':'Short')+' idea · '+short(a.published))
 const level=(q,v,c,from,to,p,dash)=>{if(p<=0)return;g.save();g.globalAlpha*=clamp(p*2);g.strokeStyle=c;g.lineWidth=CHART.line;if(dash)g.setLineDash([12,9]);g.beginPath();g.moveTo(from,q.y(v));g.lineTo(mix(from,to,p),q.y(v));g.stroke();g.restore()}
 const ring=(x,y,p)=>{if(p<=0)return;g.save();g.globalAlpha*=p;g.strokeStyle=C.lime;g.lineWidth=CHART.ring;g.beginPath();g.arc(x,y,16*(1.5-.5*p),0,7);g.stroke();g.restore()}
 const near=Math.max(0,n0-CLOSE),wide={from:0,count:n0},tight={from:near,count:all-near}
 ;[wide.lo,wide.hi]=reach(rows.slice(0,n0));wide.lo-=(wide.hi-wide.lo)*.05;[tight.lo,tight.hi]=reach(rows.slice(near,n0),card.stop,card.target)
 // The scale before the outcome comes from what was known. It makes room for later candles only once they start.
 const after=reach(rows.slice(near),card.stop,card.target),f=a.n?ease((t-a.t3)/.7):0
 const z=clamp((t-a.t2)/1.4),e=z*z*(3-2*z),view=Object.fromEntries(Object.keys(wide).map(x=>[x,mix(wide[x],x==='lo'?mix(tight.lo,after[0],f):x==='hi'?mix(tight.hi,after[1],f):tight[x],e)])),margin=mix(250,150,e)
 const capNow=a.caps.findLast(c=>t>=c.t),weekly=t<a.tw,u=t-a.tw,enter=a.tw?clamp((t-a.tw)/.18):1,named=m=>(m.m?a.big.rows.find(r=>r[0].startsWith(m.m)):m.d?rows.find(r=>r[0].endsWith(m.d)):a.week.rows.find(r=>r[0].endsWith(m.w)))[FIELD[m.f]],again=x=>Math.max(0,...a.again.filter(r=>r.show.includes(x)).map(r=>ease((t-r.t)/.4)))
 const drawn=Math.max(4,n0-(a.tw?4:45)),beat=a.tw?.22:Math.max(.03,(a.t2*.55-.6)/(n0-drawn)),last=shown>=0?a.bars[shown]:a.past[clamp(Math.ceil((u-.1)/beat)-1+drawn,drawn-1,n0-1)],done=a.calls.find(c=>['close','stop','target','both'].includes(c.does)),ends=done?a.times[done.i]+2:Infinity,gone=1-ease((t-ends)/.4),wait=a.n&&(!done||done.does==='close'||done.i>0)?ease((t-a.times[0])/.3)*gone:0
 // While the plan waits for its close, the trigger is the level on the chart. A crowded entry line steps aside, then it is the level to come back to.
 // When the entry is the trigger, the one tag changes its name.
 const same=price(card.trigger)===price(card.entry),crowd=(v,w)=>{const s=geometry({top:TOP,height:TALL,margin:150,...tight});return Math.abs(s.y(v)-s.y(w))<48},crowd2=(v,w)=>{const s=geometry({top:TOP,height:TALL,margin:250,...wide});return Math.abs(s.y(v)-s.y(w))<48},tight2=crowd(card.trigger,card.entry),tagAt=x=>x==='Trigger'?Math.max(again('trigger'),wait,gone*(same?(t>=a.on.entry?0:lv('trigger')):lv('trigger')*(tight2?1-lv('entry'):1))):x==='Entry'?(same?+(t>=a.on.entry):lv('entry'))*(same||tight2?1-Math.max(wait,again('trigger')):1)*(capNow.stage===3&&capNow.mark?.some(m=>m.line)?1-ease((t-capNow.t-.1)/.4):1):lv(x.toLowerCase())
 // Context levels are named on the price scale, beside their own price, like the plan's levels.
 const ten=1-setup,shares=a.month&&[['ceil',a.ceil],['floor',a.floor]].some(([x,v])=>a.on[x]!=null&&crowd2(a.month.v,v)),edgeOf=a.on.ceil!=null?'ceil':'floor',late=shares&&a.on.month>a.on[edgeOf],monthAt=a.month?lv('month')*ten*(shares&&!late?1-lv(edgeOf):1):0,zone=a.zone&&a.drawings[a.zone],zoneInk=a.zone==='demand'?CHART.demand:CHART.supply,marks=[...(a.month?[{name:a.month.tag,v:a.month.v,c:CHART.month,ink:'#0b1210',p:monthAt}]:[]),...[['10-day high',a.ceil,'ceil'],['10-day low',a.floor,'floor']].map(([name,v,x])=>({name,v,c:'#c3ccd4',ink:'#0b1210',p:(a.tw?ease((u-1.1)/.3):1)*lv(x)*ten*(late?1-lv('month'):1)})),...(capNow.mark||[]).filter(m=>m.line&&!capNow.week&&!capNow.big).map(m=>({name:m.line,v:named(m),c:CHART.month,ink:'#0b1210',p:ease((t-capNow.t-.1)/.4)})),...(zone?[{name:a.zone==='demand'?'Demand':'Supply',v:zone.near,c:zoneInk,ink:'#0b1210',p:lv('zone')*ten}]:[])]
 if(weekly||a.tw&&enter<1){
  // The newest candles of each chart arrive as the talking starts. A level named on the month stays on the week.
  const big=t<a.tm,w=big?a.big:a.week,wr=w.rows,wn=wr.length-1,from=big?0:a.tm,late=big?8:6,pace=big?.2:.14,born=i=>i<=wn-late?1:ease((t-from-.15-(i-wn+late-1)*pace)/.25),seen=wr.findLastIndex((_,i)=>born(i)>0),marks=a.caps.filter(c=>big?c.big:c.week).flatMap(c=>c.mark.map((m,j)=>{const i=m.m&&!big?-1:wr.findIndex(r=>m.m?r[0].startsWith(m.m):r[0].endsWith(m.w));return {...m,v:named(m),i,p:Math.min(ease((t-c.t-.2-j*(a.tm?.3:.4))/.4)*(a.tm&&!m.line&&t>=c.t+say(c.s)+(c.ask?PAUSE:0)?0:1),i<0?1:born(i))}})),end=big?a.tm:a.tw,
   // Halfway through, the chart moves in on the part being discussed. Every marked candle stays in view, and so does an older low (or high, for a short) just past them.
   close=Math.max(0,Math.min(Math.floor(wn*.45),...marks.filter(m=>m.i>=0).map(m=>m.i-2))),deep=(r=>k>0?r[3]:-r[2]),past=Math.min(...wr.slice(close).map(deep)),older=wr.slice(0,close).findIndex(r=>deep(r)<past&&deep(r)>past-Math.abs(past)*.05),near=older<0?close:Math.max(0,older-1),zoom=(z=>z*z*(3-2*z))(clamp((t-from-(end-from)*.42)/2.2)),all=[reach(wr,...marks.filter(m=>m.i<0).map(m=>m.v)),reach(wr.slice(near),...marks.map(m=>m.v))],lo=mix(all[0][0],all[1][0],zoom),hi=mix(all[0][1],all[1][1],zoom)
  chart(g,P,{top:TOP,height:TALL,margin:200,from:near*zoom,count:wr.length-near*zoom,lo,hi,rows:wr,tf:big?'1M':'1W',...(a.tm?{frames:[...FRAMES,MONTH]}:{}),alpha:weekly?1:1-enter,ticker:card.symbol,name:planName(a).replace('1D',big?'1M':'1W'),scale:w.scale,studies:w.studies,born,
   tags:[...marks.filter(m=>m.line).map(m=>({name:m.line,v:m.v,c:CHART.month,ink:'#0b1210',p:m.p})),{v:wr[seen][4],c:wr[seen][4]>=wr[seen][1]?CHART.up:CHART.down,last:true,p:1}],
   over:q=>{for(const m of marks){if(m.line)level(q,m.v,CHART.month,m.i<0?0:Math.max(0,q.x(m.i)),AXIS,m.p,true);if(m.i>=0)ring(q.x(m.i),q.y(m.v),m.p)}}})
 }
 if(!weekly)chart(g,P,{top:TOP,height:TALL,margin,...view,rows,tf:'1D',...(a.tm?{frames:[...FRAMES,MONTH]}:{}),ticker:card.symbol,name:planName(a),scale:a.scale,studies:a.studies,drawings:a.zone?{[a.zone]:zone}:null,boxes:lv('zone')*ten,
  alpha:enter,
  born:i=>i<n0?i<drawn?1:(u-.1-(i-drawn)*beat)/.2:(t-a.times[i-n0])/.3,
  tags:[...TAG(a).map(([name,v,c,ink])=>({name,v,c,ink,p:tagAt(name)})),...marks,{v:last[4],c:last[4]>=last[1]?CHART.up:CHART.down,last:true,p:1}],
  under:q=>{
   // The position box starts where the plan was published.
   const X=Math.max(0,q.x(n0-.5));for(const [v,c,p] of [[card.target,CHART.up,lv('target')],[card.stop,CHART.down,lv('stop')]])if(p>0){g.save();g.globalAlpha*=CHART.box*p;P.box(X,Math.min(q.y(card.entry),q.y(v)),AXIS-X,Math.abs(q.y(card.entry)-q.y(v)),0,c);g.restore()}
  },
  over:q=>{
   const m=a.month;if(m)level(q,m.v,CHART.month,q.x(m.i-.5),AXIS,monthAt,true)
   // The ten-day range and the month’s open are context. They leave when the plan's own levels arrive.
   for(const [x,v] of [['ceil',a.ceil],['floor',a.floor]])if(a.on[x]!=null&&ten>0)level(q,v,C.dim,q.x(n0-11.5),AXIS,(a.tw?ease((u-1.1)/.3):1)*lv(x)*ten*(late?1-lv('month'):1),false)
   const X=Math.max(0,q.x(n0-.5));for(const [name,v,c] of TAG(a))level(q,v,c,X,AXIS,tagAt(name),name==='Trigger')
   // One ring marks the candle being discussed.
   const c=a.calls.findLast(c=>c.does!=='wait'&&t>=c.t-.05);if(c&&!(capNow.end&&capNow.mark?.some(m=>m.d))){const b=a.bars[c.i],p=ease((t-c.t+.05)/.35),at={close:a.status==='Missed'&&!a.scripted&&k*((k>0?b[2]:b[3])-card.target)>=0?card.target:b[4],turn:b[4],back:b[4],fill:card.entry,stop:card.stop,target:card.target,best:k>0?b[2]:b[3],worst:k>0?b[3]:b[2],note:b[FIELD[c.at||'close']]}[c.does]
    for(const v of c.does==='both'?[card.stop,card.target,card.entry].filter(v=>v>=b[3]&&v<=b[2]).slice(0,2):[at])ring(q.x(n0+c.i),q.y(c.does==='target'?v:clamp(v,b[3],b[2])),p)}
   // A candle named in the context is ringed while its line is up.
   if(capNow.mark&&!capNow.week&&!capNow.big)capNow.mark.forEach((m,j)=>{if(m.line)level(q,named(m),CHART.month,0,AXIS,ease((t-capNow.t-.1)/.4),true);if(!m.d)return;const i=rows.findIndex(r=>r[0].endsWith(m.d));ring(q.x(i),q.y(rows[i][FIELD[m.f]]),Math.min(ease((t-capNow.t-.2-j*.35)/.35),ease((u-.2-(i-drawn)*beat)/.35)))})
  }})
 // Where we are in the idea, then the line itself. Both always sit in the same place.
 const cap=capNow,since=t-cap.t;let x=56
 STAGES.forEach((s,i)=>{const on=i===cap.stage,label=on&&cap.end?s+': '+a.result:on&&cap.ask?'YOUR CALL':s;P.text(label,x,1386,28,on?(cap.end?tone:C.lime):'#5d6974',{w:800,track:1.5});P.font(28,800);x+=g.measureText(label).width+label.length*1.5+38})
 P.wrap(cap.s,56,1462,54,P.balance(cap.s,54,W-112,750),C.ink,{w:750,alpha:cap.t?clamp(since/.22):1})
 // The silence has a visible end.
 if(cap.ask){const p=clamp((t-a.pause)/PAUSE),y=1585;if(p>0){P.box(56,y,W-112,6,3,C.line);P.box(56,y,(W-112)*(1-p),6,3,C.lime)}}
 P.text('Research only. Hypothetical plan on daily candles, no fees or slippage.',56,1634,26,C.dim,{w:500});P.text(t<a.tm?'Monthly chart added later.':a.n?'Through '+short(a.through)+'.':'Published '+short(a.published)+'.',56,1674,26,C.dim,{w:500});P.text('boilerroommarket.com',W-56,1674,29,C.lime,{w:700,align:'right'})
}
function drawScore(g,a,t){
 const P=painter(g),A=2.8,B=8.4,D=13.2
 P.backdrop()
 P.chrome('Through '+short(a.through),'Research only. Hypothetical plans, daily candles, no fees or slippage.')
 const scene=(from,to,draw)=>{if(from)from+=.2;if(t<from||t>to+.2)return;const p=ease((t-from)/.35),q=ease((t-to)/.2);g.save();g.globalAlpha=(from?p:1)*(1-q);draw(t-from);g.restore()}
 scene(0,A,u=>{
  P.text(String(a.total),66,800,420,C.lime,{w:900});P.punch(['trade ideas.',a.wins+a.losses?a.wins+' won, '+a.losses+' lost.':'No confirmed result.'],80,960,130,u+1)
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
  P.wrap(done?'Measured from the published entry, stop and target. Levels never changed.':(a.moves.reduce((m,x)=>Math.abs(x.v)>Math.abs(m.v)?x:m).v<0?'But the biggest move went the wrong way. ':'')+'None has a confirmed win or loss yet. The fill, the stop and the target decide what counts.',80,900,54,W-160,C.ink,{alpha:(u-.7)*3})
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
   if(v.steps){let n=i-k;for(const [j,count] of v.steps){if(n<count)return cue(j)+.15+n*Math.min(.45,Math.max(.03,(cue(j+1)-cue(j)-.4)/count));n-=count}return cue(cues.length)}
   const a=cue(v.on)+.15,z=v.until==null?a+.1:cue(v.until+1)-.4;return a+(i-k)*Math.max(.05,(z-a)/Math.max(1,rows.length-k))})
  const skip=r.bars[b.tf].indexOf(rows[0]),all=studies(r.bars[b.tf],(r.warm?.[b.tf]||[]).map(x=>x[1]))
  const marked=b.boxes?drawings(rows,Math.max(20,k-1)):null
  return {...b,start,end:t,cues,rows,born,cue,scale:timeScale(rows,b.tf),studies:Object.fromEntries(Object.entries(all).map(([k,v])=>[k,v.slice(skip,skip+rows.length).map(x=>k==='sma200'&&SPAN[b.tf]<SPAN['4H']?null:x)])),drawings:marked}
 })
 // The date in New York, which is not always the date in London.
 const ny=new Date(r.asOf).toLocaleDateString('en-CA',{timeZone:'America/New_York'})
 return {...r,type:'read',seconds:t+1.2,beats,at,through:ny,lesson:r.thesis,text:beats.flatMap(b=>b.say).join(' '),stamp:day(ny,{month:'short',day:'numeric'})+', '+nyTime(r.asOf)+' ET'}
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
  const view=Object.fromEntries(Object.keys(wide).map(k=>[k,mix(wide[k],tight[k],z)])),rest=geometry({top:TOP,height:TALL,rows,vol:!!b.volume,...(z>.5?tight:wide)})
  g.save();g.beginPath();g.rect(0,TOP,W,TALL);g.clip();g.translate(W/2,TOP+TALL/2);g.scale(zoom,zoom);g.translate(-W/2,-TOP-TALL/2)
  chart(g,P,{top:TOP,height:TALL,...view,rows,tf:b.tf,alpha,ticker:a.symbol+'USD',name:a.name+' / U.S. Dollar · '+b.tf+' · '+a.venue.split(' ')[0],scale:b.scale,born:grown,vol:!!b.volume,loud:b.volume?index(b.volume):-1,studies:b.studies,drawings:b.drawings,
   tags:[...lv.map(l=>({v:l.v,c:INK[l.tone]||C.ink,p:l.p})),...(b.role==='plan'?[]:[{v:last[4],c:last[4]>=last[1]?CHART.up:CHART.down,last:true,p:1}])],
   under:q=>{for(const k of b.marks||[]){const p=on(k.on)
    if(k.kind==='band'){const [u,v]=k.levels.map(l=>q.y(a.at(a.levels[l].ref)));P.box(0,Math.min(u,v),AXIS*p,Math.abs(u-v),0,CHART.band)}
    else if(k.kind==='zone'){const l=q.x(index(k.from)-.5);P.box(l,q.head,(q.x(index(k.to)+.5)-l)*p,q.B-q.head,0,CHART.zone)}}},
   over:q=>{
    const taken=q.taken
    for(const k of b.marks||[]){
     if(k.kind==='zone'||k.kind==='band')continue
     if(k.kind==='focus'){const p=on(k.on),y0=q.y(a.at(a.levels[k.level].ref));g.save();g.globalAlpha*=.28*p;g.strokeStyle=INK[a.levels[k.level].tone]||C.ink;g.lineWidth=22;g.beginPath();g.moveTo(0,y0);g.lineTo(AXIS*p,y0);g.stroke();g.restore();continue}
     if(k.kind==='gap'){const p=on(k.on);if(p<=0)continue;const x0=q.x(newest)+16,[y0,y1]=[q.y(last[4]),q.y(a.at(a.levels[k.levels[1]].ref))];g.save();g.strokeStyle=C.lime;g.lineWidth=5;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0,mix(y0,y1,p));g.moveTo(x0-13,y0);g.lineTo(x0+13,y0);if(p>.95){g.moveTo(x0-13,y1);g.lineTo(x0+13,y1)}g.stroke();g.restore();continue}
     // A ring waits for its candle.
     const i=k.ref?index(k.ref[1]):-1,p=Math.min(ease((t-b.cue(k.on)-(k.wait||0))/.4),i<0||b.born[i]<0?1:ease((t-b.born[i]-.2)/.3))
     g.save();g.globalAlpha*=p
     if(k.kind==='time'){const cx=q.x(index(k.time)-.5),side=k.right&&cx<AXIS-180,y0=q.head+170;g.setLineDash([6,9]);g.strokeStyle=CHART.text;g.lineWidth=2;g.beginPath();g.moveTo(cx,q.head+100);g.lineTo(cx,q.B);g.stroke();P.text(k.label,cx+(side?12:-12),y0,CHART.label,CHART.ink,{w:700,align:side?'left':'right'});taken.push([cx-(side?0:170),y0-30,170,36])}
     else{const cx=q.x(i),cy=q.y(a.at(k.ref)),r=k.kind==='dot'?8:14;g.strokeStyle=C.lime;g.lineWidth=k.kind==='dot'?3:CHART.ring;g.beginPath();g.arc(cx,cy,r*(1.5-.5*p),0,7);g.stroke();if(p>0)taken.push([cx-r,cy-r,2*r,2*r])
      if(k.tag){const high=k.ref[2]==='high'&&cy-62<q.head+134,tx=clamp(cx-(high?86:k.left||0),64,AXIS-64),ty=high?cy+11:cy+(k.ref[2]==='high'?-30:52);P.text(price(a.at(k.ref)),tx,ty,32,C.lime,{w:800,align:'center'});taken.push([tx-64,ty-30,128,40])}}
     g.restore()
    }
    // Each level carries its name, on the emptiest stretch of its line.
    for(const l of lv){
     P.font(CHART.label,700);const w=g.measureText(l.label).width+8,ly=q.y(l.v),c=INK[l.tone]||C.ink,far=q.right-w-8
     const ry=rest.y(l.v),[lx,sy]=quiet([ry-38,ry+8].flatMap(yy=>[14,far*.25,far*.5,far*.75,far].map(xx=>[xx,yy])),w,32,rows,rest,taken),ty=ly+sy-ry;taken.push([lx,sy,w,32])
     if(l.p<=0)continue;g.save();g.globalAlpha*=l.p;g.strokeStyle=c;g.lineWidth=CHART.line;g.beginPath();g.moveTo(0,ly);g.lineTo(AXIS*l.p,ly);g.stroke();P.text(l.label,lx,ty+26,CHART.label,c,{w:700,alpha:Math.abs(2*z-1)**3});g.restore()
    }
   }})
  g.restore()
 }
 // One chart leaves before the next arrives, so two are never on top of each other.
 const p=n?clamp((t-beat.start)/.36):1;if(p<.5)scene(a.beats[n-1],1-2*p,1);else scene(beat,2*p-1||1e-3,1)
 g.globalAlpha=1
 brand(g,P,a.stamp)
 // Captions follow the speech rhythm. The live word is lit.
 const cue=beat.cues.findLast(c=>t>=c.t)||beat.cues[0],list=cue.s.split(' '),live=cue.at?cue.at.findLastIndex(x=>t>=x-.03):Math.floor((t-cue.t)*3)
 const size=62,room=P.balance(cue.s,62,W-112,750)+16;P.font(size,750);const rows=[];let row=[],w=0
 list.forEach((word,i)=>{const ww=g.measureText(word+' ').width;if(row.length&&w+ww>room){rows.push(row);row=[];w=0}row.push([word,i,w]);w+=ww});rows.push(row)
 rows.forEach((r,j)=>r.forEach(([word,i,wx])=>P.text(word,56+wx,1424+j*74,size,i<=live?C.ink:'#6f7c86',{w:750,track:.01})))
 P.text('Closed candles, New York time. Daily candles end at 7 PM ET.',56,1634,26,C.dim,{w:500});P.text('Education, not advice.'+(a.voice?' AI voice.':''),56,1674,26,C.dim,{w:500});P.text('boilerroommarket.com',W-56,1674,29,C.lime,{w:700,align:'right'})
}
// ---- Lower timeframe studies ----------------------------------------------
// A published plan, then the smaller charts inside it. Everything below the daily chart was added later and says so.
// A study is a list of scenes. Each scene has one or two charts and the lines said over them.
const STUDY={box:{dim:'#9aa7b2',blue:CHART.demand,pink:CHART.supply},lens:C.lime}
function readStudy(r){
 // Dates are in the plan's year unless they carry their own.
 const at=(tf,s)=>/^1[DWM]$/.test(tf)?(/^\d{4}-/.test(s)?'':r.published.slice(0,5))+s:Date.parse(r.published.slice(0,5)+s+(s.includes(':')?'Z':':00Z'))
 const four=new Map();for(const x of r.bars['1H']||[]){const k=Math.floor(x[0]/SPAN['4H'])*SPAN['4H'];(four.get(k)||four.set(k,[]).get(k)).push(x)}
 const bars={...r.bars,'4H':[...four].filter(([,x])=>x.length===4).map(([k,x])=>[k,x[0][1],Math.max(...x.map(b=>b[2])),Math.min(...x.map(b=>b[3])),x[3][4]])}
 const value=([tf,s,f])=>{const b=bars[tf].find(x=>x[0]===at(tf,s));if(!b)throw Error(r.id+' has no '+tf+' candle at '+s);return b[FIELD[f]]}
 let t=0;const caps=[]
 const scenes=r.scenes.map(sc=>{
  const start=t,panes=sc.panes.map(p=>{
   const all=bars[p.tf],i0=all.findIndex(b=>b[0]>=at(p.tf,p.from)),i1=all.findLastIndex(b=>b[0]<=at(p.tf,p.end)),rows=all.slice(i0,i1+1),st=studies(all,(r.warm?.[p.tf]||[])),cut=Object.fromEntries(Object.entries(st).map(([k,v])=>[k,v.slice(i0,i1+1).map(v=>k==='ema34'||p.tf==='1D'&&!sc.split?v:null)]))
   const shown=rows.findLastIndex(b=>b[0]<=at(p.tf,p.start||p.end));return {...p,rows,shown,born:rows.map((_,i)=>i<=shown?-1:Infinity),studies:cut,scale:timeScale(rows,p.tf),ranges:[]}})
  const held={on:[],names:[],boxes:[],badges:[]},lines=sc.lines.map(([s,o={}])=>{
   const from=t,c={s,...o,t:from,scene:sc};const more=panes.filter(p=>o.to?.[p.tf]).map(p=>{const to=p.rows.findLastIndex(b=>b[0]<=at(p.tf,o.to[p.tf]));return [p,to,to-p.shown]}),most=Math.max(0,...more.map(m=>m[2]));let dur=Math.max(say(s),most*.03+1)
   // Two charts finish together, so neither one gets ahead of the other.
   const span=Math.min(.42*most,o.quick||dur-.9);for(const [p,to,n] of more){for(let j=1;j<=n;j++)p.born[p.shown+j]=from+j/n*span;p.shown=to}
   dur+=o.hold||0
   for(const x of o.off||[])for(const k of ['on','names','boxes'])held[k].filter(y=>(y.id||y)===x||y.id===x).forEach(y=>y.gone??=from)
   for(const x of o.on||[])held.on.push({id:x,t:from+.2})
   for(const m of o.marks||[]){const own=panes.find(p=>p.tf===m.at[0]),b=own?.born[own.rows.findIndex(x=>x[0]===at(...m.at))];if(m.line)held.names.push({...m,id:m.line,v:value(m.at),t:Math.max(from+.2,b>0?b+.25:0)});if(m.n)held.badges.push({...m,v:value(m.at),t:from+.2})}
   for(const b of [].concat(o.box||[])){const x={...r.boxes[b.id],...b},p=panes.find(p=>p.tf===(b.tf||panes.at(-1).tf)),full=x.to?p.born[p.rows.findIndex(y=>y[0]===x.to)]:0;held.boxes.push({...x,t:Math.max(from+.2,full>0?full+.2:0)})}
   t+=dur;if(o.ask){c.pause=t;t+=PAUSE}c.end=t;caps.push(c)
   for(const [pi,p] of panes.entries()){const seen=p.rows.slice(0,p.shown+1),vs=[...held.on.filter(x=>x.gone==null&&(p.levels??true)).map(x=>r.levels[x.id]),...held.names.filter(x=>x.gone==null&&(x.pane||x.at[0])===p.tf).map(x=>x.v),...held.boxes.filter(b=>b.gone==null&&(b.tf||panes.at(-1).tf)===p.tf).flatMap(b=>[b.bottom,b.top])],tall=Math.max(...vs,...seen.map(b=>b[2]))-Math.min(...vs,...seen.map(b=>b[3]));
    // The chart holds what has happened so far and a little room, so neither scale gives away what comes next.
    p.ranges.push({t:from,n:Math.min(p.rows.length,Math.ceil((p.shown+1)*1.16)+2),r:reach(seen,...vs,...held.badges.filter(m=>m.at[0]===p.tf).map(m=>m.v+(m.at[2]==='low'?-1:1)*tall*.1))})}
   return c})
  return {...sc,raw:sc,start,end:t,panes,lines,held}
 })
 return {...r,type:'study',year:r.published.slice(0,5),at,value,scenes,caps,seconds:t+.6,through:r.published,title:r.title,text:caps.map(c=>c.s).join(' '),lesson:caps.at(-1).s}
}
const LEVEL={target:['Target',C.up],trigger:['Trigger',C.gold],entry:['Entry','#e6e8ee'],stop:['Stop',C.down]}
function drawStudy(g,a,t){
 const P=painter(g),TOP=212,TALL=1110,cap=a.caps.findLast(c=>t>=c.t)||a.caps[0],n=a.scenes.findLastIndex(s=>t>=s.start),now=a.scenes[n]
 P.backdrop();brand(g,P,(a.side>0?'Long':'Short')+' idea · '+short(a.published))
 const fade=(x,d=.4)=>Math.min(ease((t-x.t)/d),x.gone==null?1:1-ease((t-x.gone)/.3))
 const scene=(sc,alpha)=>{
  const tall=sc.split?[440,656]:[TALL]
  sc.panes.forEach((p,pi)=>{
   const top=TOP+(pi?tall[0]+14:0),{rows}=p,i=Math.max(0,p.ranges.findLastIndex(x=>t>=x.t)),r=p.ranges[i],z=p.ranges[i-1]||r,e=ease((t-r.t)/.7),main=pi===sc.panes.length-1,grown=j=>p.born[j]<0?1:ease((t-p.born[j])/.25),newest=rows.findLastIndex((_,j)=>grown(j)>0),last=rows[newest],small=p.tf!=='1D',big=/^1[WM]$/.test(p.tf),index=s=>rows.findIndex(b=>b[0]===a.at(p.tf,s))
   const mine=x=>(x.pane||x.at[0])===p.tf,boxes=sc.held.boxes.filter(b=>(b.tf||sc.panes.at(-1).tf)===p.tf),levels=p.levels===false?[]:sc.held.on,names=sc.held.names.filter(mine)
   const from=b=>Math.max(0,rows.findIndex(x=>x[0]>=b.from)),live=b=>!boxes.some(y=>y.id===b.id&&y.t>b.t&&t>=y.t)
   chart(g,P,{top,height:tall[pi],slim:sc.split,margin:p.room??60,from:0,count:mix(z.n,r.n,e),lo:mix(z.r[0],r.r[0],e),hi:mix(z.r[1],r.r[1],e),rows,tf:p.tf,frames:[...FRAMES,MONTH],alpha,ticker:a.symbol,name:a.name+' · '+(big?(p.tf==='1M'?'Monthly':'Weekly')+' · Coinbase':small?FRAMES.find(f=>f[0]===p.tf)[1]+' · Coinbase':'Daily · '+a.venue),scale:p.scale,studies:p.studies,born:grown,
    tags:[...levels.map(l=>({name:LEVEL[l.id][0],v:a.levels[l.id],c:LEVEL[l.id][1],ink:'#0b1210',p:fade(l)})),...names.map(m=>({name:m.line,v:m.v,c:CHART.month,ink:'#0b1210',p:fade(m)})),{v:last[4],c:last[4]>=last[1]?CHART.up:CHART.down,last:true,p:1}],
    under:q=>{for(const b of boxes){const k=fade(b);if(k<=0||!live(b))continue;const x0=q.x(from(b)-.5),x1=b.to?q.x(rows.findLastIndex(x=>x[0]<=b.to)+.5):AXIS,c=STUDY.box[b.c||'blue'],y0=q.y(b.top),h=q.y(b.bottom)-y0
     g.save();g.globalAlpha*=k*.26;P.box(x0,y0,(x1-x0),h,0,c);if(b.to&&b.reach){g.globalAlpha*=.5;P.box(x1,y0,AXIS-x1,h,0,c)}g.restore();g.save();g.globalAlpha*=k*.9;g.strokeStyle=c;g.lineWidth=2;for(const v of [b.top,b.bottom]){g.beginPath();g.moveTo(x0,q.y(v));g.lineTo(b.to&&!b.reach?x1:AXIS,q.y(v));g.stroke()}g.restore()}},
    over:q=>{
     const taken=q.taken
     for(const l of [...levels.map(l=>({...l,v:a.levels[l.id],c:LEVEL[l.id][1],x:0})),...names.map(m=>({...m,c:CHART.month,x:m.pane?0:q.x(index(m.at[1]))}))]){const k=fade(l);if(k<=0)continue;g.save();g.globalAlpha*=k;g.strokeStyle=l.c;g.lineWidth=CHART.line;g.setLineDash([12,9]);g.beginPath();g.moveTo(l.x,q.y(l.v));g.lineTo(mix(l.x,AXIS,k),q.y(l.v));g.stroke();g.restore()}
     // The part of the chart the next one opens up.
     if(cap.lens&&cap.scene===sc.raw&&cap.lens.tf===p.tf){const k=ease((t-cap.t-.3)/.5),i0=index(cap.lens.from),i1=Math.min(newest,index(cap.lens.to)),part=rows.slice(i0,i1+1),y0=q.y(Math.max(...part.map(b=>b[2])))-16,y1=q.y(Math.min(...part.map(b=>b[3])))+16,x0=q.x(i0-.5)-6,x1=q.x(i1+.5)+6;if(k>0){g.save();g.globalAlpha*=k;g.strokeStyle=STUDY.lens;g.lineWidth=4;g.beginPath();g.roundRect(x0,y0,x1-x0,y1-y0,10);g.stroke();g.globalAlpha*=.08;g.fillStyle=STUDY.lens;g.fill();g.restore()}}
     const spot=m=>{const j=index(m.at[1]);return [q.x(j),q.y(a.value(m.at)),j]}
     if(cap.scene===sc.raw)(cap.marks||[]).filter(m=>mine(m)&&!m.n&&!m.pane).forEach((m,j)=>{const [cx,cy,ix]=spot(m),k=Math.min(ease((t-cap.t-.2-j*.35)/.35),p.born[ix]<0?1:ease((t-p.born[ix]-.2)/.3));if(k<=0)return;g.save();g.globalAlpha*=k;g.strokeStyle=C.lime;g.lineWidth=CHART.ring;g.beginPath();g.arc(cx,cy,16*(1.5-.5*k),0,7);g.stroke();g.restore();taken.push([cx-20,cy-20,40,40])})
     for(const m of sc.held.badges.filter(mine)){const [cx,cy,ix]=spot(m),k=Math.min(fade(m),p.born[ix]<0?1:ease((t-p.born[ix]-.1)/.3)),y=m.side?cy:cy+(m.at[2]==='low'?44:-44);if(k<=0)continue;g.save();g.globalAlpha*=k;g.fillStyle=C.lime;g.beginPath();g.arc(cx-(m.side?40:0),y,25,0,7);g.fill();P.text(String(m.n),cx-(m.side?40:0),y+11,32,'#0b1210',{w:850,align:'center'});g.restore();taken.push([cx-27,y-27,54,54])}
     for(const b of boxes){const k=fade(b);if(k<=0||!b.label||!live(b))continue;P.font(CHART.label,750);const w=g.measureText(b.label).width,x0=q.x(from(b)-.5),c=STUDY.box[b.c||'blue'],[lx,ly]=quiet([q.y(b.top)-40,q.y(b.bottom)+8].flatMap(y=>[0,.25,.5,.75,1].map(f=>[mix(Math.max(48,x0+4),AXIS-w-16,f),y])).filter(([,y])=>y>q.Y-20&&y<q.B-36),w,32,rows.slice(0,newest+1),q,taken);g.save();g.globalAlpha*=k;P.box(lx-8,ly-2,w+16,38,6,CHART.bg);P.text(b.label,lx,ly+26,CHART.label,c,{w:750});g.restore()}
    }})
   })
 }
 // A straight cut, the way a chart changes timeframe.
 scene(now,1)
 g.globalAlpha=1
 const since=t-cap.t,tag=cap.ask?'YOUR CALL':cap.part||(cap.tag??(now.panes.at(-1).tf==='1D'?'PUBLISHED PLAN':'ADDED LATER'));P.text(tag,56,1386,28,cap.ask||cap.part?C.lime:tag==='PUBLISHED PLAN'?C.dim:C.gold,{w:800,track:1.5})
 P.wrap(cap.s,56,1462,54,P.balance(cap.s,54,W-112,750),C.ink,{w:750,alpha:cap.t?clamp(since/.22):1})
 if(cap.ask){const k=clamp((t-cap.pause)/PAUSE),y=1585;if(k>0){P.box(56,y,W-112,6,3,C.line);P.box(56,y,(W-112)*(1-k),6,3,C.lime)}}
 const wide=now.panes.some(p=>/^1[WM]$/.test(p.tf)),extra=now.panes.some(p=>p.tf!=='1D');P.text(wide?'Published hypothetical plan. Month and week added later, Coinbase prices.':extra?'Hypothetical plan. Smaller charts added later, Coinbase prices, New York time.':'Research only. Hypothetical plan on daily candles, no fees or slippage.',56,1634,26,C.dim,{w:500});const noted=now.note&&now.panes.some(p=>p.rows.some((b,j)=>b[0]>=Date.parse(now.noteAt)&&t>=p.born[j]));P.text(noted?now.note:'Education, not advice.',56,1674,26,C.dim,{w:500});P.text('boilerroommarket.com',W-56,1674,29,C.lime,{w:700,align:'right'})
}
function draw(g,a,t){g.save();g.clearRect(0,0,W,H);(a.type==='study'?drawStudy:a.type==='read'?drawRead:a.type==='score'?drawScore:drawPlan)(g,a,clamp(t,0,a.seconds));g.restore()}

// ---- Sound: a recorded voice or nothing. No music and no effects. ----
function sound(a,rate=44100,voice=null){const out=new Float32Array(Math.ceil(a.seconds*rate));if(voice)out.set(voice.subarray?.(0,out.length)??voice.slice(0,out.length));return out}
return {W,H,build,draw,sound,price,short,signed,studies,drawings,readStudy}
}
