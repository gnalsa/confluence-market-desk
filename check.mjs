import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const prev=fs.readFileSync('public/ideas.json','utf8')
const {replay,signal,reviewBars}=await import('./engine.mjs')
assert.equal(fs.readFileSync('public/ideas.json','utf8'),prev,'Run node engine.mjs before packaging')
for(let f of ['app','market','subnets','dex'])execFileSync('node',['--check','public/'+f+'.js'])
const d=JSON.parse(prev),p={side:1,entry:10,trigger:11,target:14,stop:8}
const c=['1',10,13,9,12],e=['2',11,12,9,11]
for(const [r,out] of [[[c],'Confirmed'],[[c,e],'Open'],[[c,e,['3',11,15,7,14]],'Ambiguous'],[[c,e,['3',11,15,9,14]],'Target'],[[c,e,['3',11,12,7,8]],'Stopped'],[[['1',9,13,7,12]],'Invalidated'],[[c,['2',13,15,11,14]],'Missed']])assert.equal(replay(p,r).status,out)
assert.equal(replay({side:-1,entry:10,trigger:9,target:6,stop:12},[['1',10,11,8,8],['2',9,10,8,9],['3',8,9,5,6]]).status,'Target')
assert.equal(d.execution,false)
assert.equal(new Set(d.cards.map(a=>a.symbol)).size,d.cards.length)
for(const a of d.cards){
 assert(a.side*(a.target-a.entry)>0&&a.side*(a.entry-a.stop)>0)
 assert.equal(a.bars.at(-1)[0],d.asOf)
 assert(a.rr>0&&Number.isFinite(a.rr))
}
assert.equal(new Set(d.sources.items.map(r=>r[2])).size,d.sources.items.length)
for(const [date,channel,id] of d.sources.items){assert(d.sources.channels.includes(channel)&&/^[A-Za-z0-9_-]{11}$/.test(id));assert(Number.isFinite(Date.parse(date)))}
for(const j of d.journal){if(j.entered)assert(j.entered>j.confirmed);if(j.confirmed)assert(j.confirmed>j.date)}
assert(!/[<>]/.test(prev.replaceAll(' & ',' '))||!prev.includes('<'))
console.log('Passed state transitions and edition checks')
const study=Function(fs.readFileSync('public/subnets.js','utf8')+'\nreturn subnetStudy')()
const bars=Array.from({length:21},(_,i)=>({time:new Date(i*1000).toISOString(),open_tao:5,high_tao:6,low_tao:4,close_tao:5}))
assert.equal(study(bars,1000,21000).ema,5)
bars[20].low_tao=3
assert.equal(study(bars,1000,21000).signal,'Possible spring')
assert.equal(study(bars,1000,20000),null)
assert.equal(study(bars,1000,22000),null)
bars[20].close_tao=7
assert.equal(study(bars,1000,21000),null)
import {health} from './health.mjs'
const at=Date.parse(d.asOf)
assert.equal(health(d,at).status,'ok')
assert.equal(health(d,at+4*86400000).status,'review')
// At Monday UTC midnight a Friday cutoff omits two completed crypto days.
const weekend=Date.parse('2026-12-11')
const cryptoFixture={...d,asOf:'2026-12-11',cards:[{symbol:'BTC',group:'Crypto',bars:[['2026-12-11',2,3,1,2]]}]}
assert.equal(health(cryptoFixture,weekend+2*86400000-1).status,'ok')
assert.equal(health(cryptoFixture,weekend+3*86400000).cryptoLagDays,2)
assert.equal(health(cryptoFixture,weekend+3*86400000).status,'review')
assert.equal(health({...cryptoFixture,cards:[{...cryptoFixture.cards[0],group:'Stocks'}]},weekend+3*86400000).status,'ok')
const bad=structuredClone(d)
bad.cards[0].bars[0][2]=-Infinity
assert.deepEqual(health(bad,at).invalid,[d.cards[0].symbol])
const directory=Function(fs.readFileSync('public/subnets.js','utf8')+'\nreturn subnetDirectory')()
const first={_embedded:{subnets:[{netuid:64,name:'Chutes'}]},_links:{next:{href:'https://example.test/bittensor/subnets?cursor=next'}}}
const fail=async()=>{throw Error('offline')}
await assert.rejects(directory(fail,'https://example.test/'))
const partial=await directory(async p=>p.includes('cursor')?fail():first,'https://example.test/')
assert.equal(partial.map.size,1)
assert(partial.path)
console.log(health(d))
execFileSync('node',['--check','public/social.js'])
// Only a read that passed its checks, an independent review and the owner's approval can be on the site.
{
 const {check,status,published,readAll,digest,CARD}=await import('./studio/review.mjs')
 const all=readAll(),live=JSON.parse(fs.readFileSync('public/reads.json'))
 assert.deepEqual(live,all.filter(([r,l])=>status(r,l).release).map(([r,l])=>published(r,l)),'Run node studio/review.mjs release')
 for(const [r] of all)assert.deepEqual(check(r),[],r.id)
 const base=all[0]?.[0]
 if(base){
  const marks=n=>Object.fromEntries(Object.keys(CARD).map(k=>[k,{score:n,why:'x'}])),d=digest(base),yes=[{digest:d}]
  assert.equal(status(base,{}).release,false)
  assert.equal(status(base,{scores:[{digest:d,marks:marks(2)}]}).release,false,'Needs the owner')
  assert.equal(status(base,{approvals:yes}).release,false,'Needs a review')
  assert.equal(status(base,{scores:[{digest:d,marks:marks(1)}],approvals:yes}).release,false,'Eight ones is not a pass')
  assert.equal(status(base,{scores:[{digest:d,marks:{...marks(2),voice:{score:0}}}],approvals:yes}).release,false,'A zero fails')
  const good={scores:[{digest:d,marks:marks(2)}],approvals:yes};assert.equal(status(base,good).release,true)
  const edit=f=>{const c=structuredClone(base);f(c);return c}
  assert.equal(status(edit(c=>{c.title+=' '}),good).release,false,'An edit voids both')
  const broken=(f,re)=>assert(check(edit(f)).some(x=>re.test(x)),String(re))
  const first=c=>c.beats[0].say
  broken(c=>{first(c)[0]='It is sitting at 12,345 now.'},/Untraced number/)
  broken(c=>{c.facts.push(['12,345',Object.values(c.levels)[0].ref])},/does not match its candle/)
  broken(c=>{first(c)[0]='From 50,000 to 51,000 to 52,000.'},/More than two prices/)
  broken(c=>{c.beats.push(c.beats[0],c.beats[0],c.beats[0])},/More than five scenes/)
  broken(c=>{const x=c.claims.find(x=>x.test==='closeBelow');x.test='closeAbove'},/Claim fails/)
  broken(c=>{first(c)[0]='Let’s dive in.'},/Stock phrase/)
  broken(c=>{first(c)[0]='As a CMT, I like it.'},/credential/)
  broken(c=>{first(c)[0]='This is risk free.'},/Promise/)
  broken(c=>{c.beats.reverse()},/Order must be/)
  broken(c=>{delete c.invalidation},/No invalidation/)
  broken(c=>{c.bars['15m'].splice(20,1)},/Gap in 15m/)
  broken(c=>{c.asOf=new Date(Date.parse(c.asOf)-1).toISOString()},/unfinished candle/)
 }
 const {swings,events,roll}=await import('./studio/tape.mjs')
 const row=(t,o,h,l,c)=>[t,o,h,l,c,1]
 assert.deepEqual(swings([1,2,5,2,1].map((h,i)=>row(i,1,h,1-i/9,1)),2).map(x=>[x.side,x.time]),[['high',2]])
 const lv=[{name:'x',price:10,known:0}]
 assert.equal(events([row(0,11,12,10.5,11),row(1,11,11,9,10.5)],lv)[0].kind,'raid below, closed back above')
 assert.equal(events([row(0,9,9.5,8,9),row(1,9,12,9,11)],lv)[0].kind,'close above')
 assert.equal(roll([0,1,2].map(i=>row(i,1,2,1,2)),1,4).length,0,'Never roll up an incomplete candle')
}
// Stories restate the engine. They cannot invent a status, a level or a number.
{
 execFileSync('node',['--check','public/reels.js']);execFileSync('node',['--check','studio/reels.mjs']);execFileSync('node',['--check','studio/depth.mjs'])
 const kit=Function(fs.readFileSync('public/reels.js','utf8')+'\nreturn reelKit()')()
 // Drawing a missing value would put NaN or undefined on screen.
 const ink=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:(...args)=>{
  for(const v of args)assert(typeof v==='number'?Number.isFinite(v):!/NaN|undefined|null|Infinity/.test(String(v)),String(k)+' '+args)
  return k==='measureText'?{width:String(args[0]).length*20}:k==='createRadialGradient'?{addColorStop(){}}:undefined
 },set:(o,k,v)=>{assert(!/NaN|undefined/.test(String(v)),String(k)+' '+v);o[k]=v;return true}})
 const {readAll}=await import('./studio/review.mjs'),{inspect,inspectFeed,passed,depth,scripts}=await import('./studio/stories.mjs')
 const review=(f,reads=[])=>{
  const stories=kit.build(f,reads,depth,scripts)
  assert.equal(new Set(stories.map(a=>a.id)).size,stories.length)
  for(const a of stories){
   assert(a.seconds>5&&a.seconds<(a.type==='read'?100:86)&&!/NaN|undefined|null/.test(a.title+a.text),a.id)
   for(let t=0;t<=a.seconds;t+=.4)kit.draw(ink(),a,t)
  }
  return stories
 }
 review(d,readAll().map(x=>x[0]))
 const stories=review(d),plans=stories.filter(a=>a.type==='plan')
 assert.equal(plans.length,d.cards.length-(d.followUp?.filter(x=>x.status==='On hold').length??0))
 for(const a of plans){
  const card=d.cards.find(x=>x.symbol===a.card.symbol),state=d.followUp?.find(x=>x.symbol===a.card.symbol)
  assert.equal(a.card,card);assert.equal(a.status,state?.status??'Waiting')
  if(state?.resolved)assert.equal(a.bars[a.at][0],state.resolved)
  if(state?.entered)assert.equal(a.bars[a.into][0],state.entered)
  assert(a.bars.every(b=>b[0]>d.published))
  if(a.n)assert.equal(a.close,d.sources.followUp.bars[card.symbol].find(b=>b[0]===a.through)[4])
 }
 const score=stories.find(a=>a.type==='score')
 if(score)assert.equal(score.groups.reduce((n,g)=>n+g.names.length,0),d.cards.length)
 // A new edition has no later candles yet.
 const fresh=review({...d,followUp:undefined,sources:{...d.sources,followUp:undefined}})
 assert(fresh.length===d.cards.length&&fresh.every(a=>a.type==='plan'&&a.n===0))
 // Every engine outcome has a story, including those absent from today's feed.
 const plan={...d.cards[0],symbol:'TEST',group:'Stocks',side:1,entry:10,trigger:11,target:14,stop:8,floor:9,ceil:11,close:10.5,bars:[[d.asOf,10,11,9,10.5,1]]}
 const next=i=>new Date(Date.parse(d.published)+i*86400000).toISOString().slice(0,10)
 for(const [outcome,rows] of Object.entries({Waiting:[[10,10.8,9,10.5]],Confirmed:[[10.5,13,10.4,12]],Open:[[10.5,13,10.4,12],[12,12,9,11]],Target:[[10.5,13,10.4,12],[12,12,9,11],[11,15,9,14]],Stopped:[[10.5,13,10.4,12],[12,12,9,11],[11,12,7,8]],Missed:[[10.5,13,10.4,12],[13,15,11,14]],Ambiguous:[[10.5,13,10.4,12],[12,12,7,8]],Invalidated:[[9,10,7,9]]})){
  const bars=rows.map((r,i)=>[next(i+1),...r,1]),state=replay(plan,bars)
  assert.equal(state.status,outcome)
  const followUp={edition:d.asOf,published:d.published,through:bars.at(-1)[0],bars:{TEST:bars}}
  const [a]=review({...d,cards:[plan],followUp:[{symbol:'TEST',...state}],sources:{...d.sources,followUp}})
  assert.equal(a.status,outcome)
  assert.deepEqual(inspect(a),[],outcome)
 }
 // The studies are arithmetic on closes, and nothing drawn before a plan uses a later candle.
 {
  const rows=Array.from({length:260},(_,i)=>{const c=100+20*Math.sin(i/9)+i*.1;return ['d'+i,c-1,c+2,c-3,c,1]}),s=kit.studies(rows),c=rows.map(r=>r[4]),mean=(n,i)=>c.slice(i-n+1,i+1).reduce((p,q)=>p+q)/n,near=(p,q)=>assert(Math.abs(p-q)<1e-6)
  near(s.sma200[199],mean(200,199));assert(s.sma200[198]===null&&s.ema34[32]===null)
  near(s.ema34[90],s.ema34[89]+(c[90]-s.ema34[89])*2/35);near((s.up[70]+s.low[70])/2,mean(20,70));near(s.up[70]-mean(20,70),2*Math.sqrt(c.slice(51,71).reduce((p,v)=>p+(v-mean(20,70))**2,0)/20))
  for(const n of [40,90,160]){const other=[...rows.slice(0,n+1),...rows.slice(n+1).map(r=>[r[0],500,900,1,500,1])],strip=x=>JSON.stringify(x);assert.equal(strip(kit.drawings(rows,n)),strip(kit.drawings(other,n)));assert.deepEqual(kit.studies(rows.slice(0,n)).ema34,kit.studies(rows).ema34.slice(0,n))}
  for(const a of plans)if(a.n)assert(a.studies.ema34.length===a.rows.length&&['supply','demand'].every(z=>!a.drawings[z]||a.drawings[z].i+3<a.past.length))
  for(const [symbol,x] of Object.entries(depth.series)){const card=d.cards.find(c=>c.symbol===symbol);if(!card)continue;for(const b of card.bars){const r=x.rows.find(r=>r[0]===b[0]);assert(!r||Math.abs(b[4]/r[4]-1)<.003,symbol+' depth disagrees on '+b[0])}}
 }
 // The production review covers timing, layout, wording and variety. A change to the drawing code needs a new review.
 assert.deepEqual([...inspectFeed(stories),...stories.flatMap(inspect),...fresh.flatMap(inspect)],[])
 {
  const a=plans.find(a=>a.calls.length>1),find=(f,re)=>{const c=structuredClone(a);f(c);assert(inspect(c).some(x=>re.test(x)),String(re)+' '+inspect(c))}
  find(c=>{c.caps[0].s='This line runs on far past the space it was given. '.repeat(4)},/past two lines/)
  find(c=>{c.caps=c.caps.map((x,i)=>({...x,t:i*.4}))},/too short to read/)
  find(c=>{c.seconds+=12},/Nothing new/)
  find(c=>{c.caps[0].s='The stop is 123.88.'},/Number in a caption/)
  find(c=>{c.calls[0].does='target';c.calls[0].i=0;c.card.target=c.card.side*1e9},/candles say otherwise/)
  find(c=>{c.caps[1].s='Let’s dive in.'.replace('’',"'")},/Stock phrase/)
  // A scripted line is only as good as the claim beside it, and a script whose outcome has changed gives way to the automatic wording.
  const own=plans.find(a=>a.scripted);if(own){const c=structuredClone(own);c.caps.find(x=>x.is?.length).is=['trigger<0'];assert(inspect(c).some(x=>/candles say otherwise/.test(x)));const e=structuredClone(own);e.ask=null;assert(inspect(e).some(x=>/does not stop/.test(x)))
   const old=structuredClone(scripts);old.scripts[own.card.symbol].status='Waiting';assert(!kit.build(d,[],depth,old).find(a=>a.id===own.id).scripted)}
  // No music and no effects: without a recording, a video is silent.
  assert(stories.every(a=>kit.sound(a,8000).every(v=>v===0)))
  assert(inspectFeed([a,a,a]).length>=2)
 }
 // Lower timeframe studies and their tools are private. They are checked where they are installed. The site must not carry one, and each pattern has to be findable with nothing after the close that made it one.
 if(fs.existsSync('studio/studies.mjs')){
 const {allStudies,check:study,findings}=await import('./studio/studies.mjs')
 for(const r of allStudies()){
  assert.deepEqual([...study(r,kit,d),...inspect(kit.readStudy(r))],[],r.id);assert(!stories.some(a=>a.id===r.id))
  for(const [id,x] of Object.entries(findings(r))){const early=findings({...r,bars:{...r.bars,'1H':r.bars['1H'].filter(b=>b[0]+36e5<=x.known)}})[id];assert.deepEqual([early.bottom,early.top,early.known],[x.bottom,x.top,x.known],r.id+' is only visible later')}
 }
 }
 assert(passed().passed,'public/reels.js or public/scripts.json changed. Run the production review in studio/REVIEW-CYCLE.md')
}
const episodes=JSON.parse(fs.readFileSync('public/episodes.json'))
assert(episodes.some(x=>x.wide&&x.seconds>=240)&&episodes.some(x=>!x.wide&&x.seconds<60))
for(const e of episodes){
 assert(/^[a-z0-9-]+$/.test(e.id)&&e.chapters[0].t===0)
 assert(e.chapters.every((c,i)=>c.t<e.seconds&&(!i||c.t>e.chapters[i-1].t)&&c.text))
 assert(fs.readFileSync('public/'+e.id+'.vtt','utf8').startsWith('WEBVTT'))
}
execFileSync('node',['--check','public/intervals.js'])
const {tokenPlan,weeklyView,timeLabel}=Function(fs.readFileSync('public/intervals.js','utf8')+'\nreturn {tokenPlan,weeklyView,timeLabel}')()
assert.deepEqual(weeklyView([['2026-12-07',5,6,3,4],['2026-12-08',4,7,2,6],['2026-12-14',6,8,4,7]]).map(x=>x.slice(0,5)),[['2026-12-07',5,7,2,6],['2026-12-14',6,8,4,7]])
for(const a of d.cards){
 const rows=a.bars.slice(-26)
 assert(timeLabel(rows,'1D').includes('Daily'))
 assert(timeLabel(rows,'1W').includes('Weekly'))
 assert(weeklyView(rows).at(-1)[4]===rows.at(-1)[4])
}
// A frozen crypto chart may end midweek even after the review reaches Sunday.
{
 const ui=fs.readFileSync('public/market.js','utf8')
 const draw=Function('weeklyView','timeLabel','esc','fmt',ui.slice(ui.indexOf('function chart('),ui.indexOf('function book('))+'\nreturn chart')(weeklyView,timeLabel,String,String)
 const crypto=d.cards.filter(a=>a.group==='Crypto')
 for(const a of crypto)for(const view of ['1D','1W'])assert(draw(a,view).includes(' UTC'),a.symbol+' '+view)
 const bars=Array.from({length:7},(_,i)=>['2026-12-'+(14+i),10,12,9,11])
 const weekly=rows=>draw({...crypto[0],bars:rows},'1W')
 assert(weekly(bars.slice(0,5)).includes('Partial final week · 5 of 7 days'))
 assert(weekly(bars.slice(1)).includes('Partial final week · 6 of 7 days'))
 assert(!weekly(bars).includes('Partial final week'))
 assert(!draw({...crypto[0],bars:bars.slice(0,5)},'1D').includes('Partial final week'))
 for(const a of d.cards.filter(a=>a.group!=='Crypto'))assert(!draw(a,'1W').includes('of 7 days'))
}
const sample=Array.from({length:26},(_,i)=>[i*3600000,4,5,3,4.4])
assert(timeLabel(sample,'1H',true).includes('UTC'))
assert(Math.abs(tokenPlan(sample).target-8.1)<1e-8)
assert.equal(tokenPlan(sample.slice(-5)),null)
assert.equal(tokenPlan([...sample,[1e9,4,4.1,3,3.2]]).side,-1)
assert.equal(tokenPlan([...sample,[1e9,4,5,3,3.2]]),null,'Suppress impossible negative targets')
for(const e of episodes){
 const captions=fs.readFileSync('public/'+e.id+'.vtt','utf8')
 const lastEnd=[...captions.matchAll(/--> (\d+):(\d+):([\d.]+)/g)].at(-1)
 assert(Math.abs(Number(lastEnd[1])*3600+Number(lastEnd[2])*60+Number(lastEnd[3])-e.seconds)<0.002)
 const movie='public/'+e.id+'.mp4'
 if(fs.existsSync(movie)){
 const header=fs.readFileSync(movie).subarray(0,65536)
 const p=header.indexOf('mvhd')
 assert(p>0,'Missing fast-start media header')
 assert(Math.abs(header.readUInt32BE(p+20)/header.readUInt32BE(p+16)-e.seconds)<0.25,'Episode duration mismatch')
 }
}
execFileSync('node',['--test','local-client/test.mjs'])
const context=Function(fs.readFileSync('public/intervals.js','utf8')+'\n'+fs.readFileSync('public/structure.js','utf8')+'\nreturn contextFor')()
const end=Date.parse('2026-12-14'),day=86400000
const seq=(step,n)=>Array.from({length:n},(_,i)=>[end-step*(n-i),i+10,i+12,i+9,i+11])
const hs=seq(day/24,160),ds=seq(day,200),ctx=context(hs,ds,end)
assert.equal(ctx.agree,3)
assert.equal(ctx.frames['1W'].long.high,204)
assert.equal(context(hs,[],end).available,1)
assert.throws(()=>context(hs.slice(0,-1),ds,end))

// Keep interim observations outside the common bar history and the scored archive.
// A weekend close can advance crypto without advancing the last stock session.
{
 const dates=[['2026-12-18'],['2026-12-19'],['2026-12-20']]
 const sample={through:'2026-12-18',cryptoThrough:'2026-12-19',bars:{BTC:dates,NVDA:dates}}
 assert.deepEqual(reviewBars(sample,'BTC','2026-12-18'),[dates[1]])
 assert.deepEqual(reviewBars(sample,'NVDA','2026-12-18'),[])
}
// The reviewed US stocks share a calendar. A single missing day can move an
// entry even when the last close and the final status still match.
// Scheduled full closures only. Early closes remain required sessions.
// https://www.nyse.com/markets/hours-calendars
// https://www.nasdaq.com/market-activity/stock-market-holiday-schedule
const stockHolidays={
 2026:new Set('01-01 01-19 02-16 04-03 05-25 06-19 07-03 09-07 11-26 12-25'.split(' ')),
 2027:new Set('01-01 01-18 02-15 03-26 05-31 06-18 07-05 09-06 11-25 12-24'.split(' '))
}
function checkStockSessions(cards,bars,asOf,through){
 const stocks=cards.filter(a=>a.group==='Stocks'&&bars[a.symbol])
 const sessions=new Set(stocks.flatMap(a=>bars[a.symbol].map(row=>row[0])))
 for(const {symbol} of stocks){
  const seen=new Set(bars[symbol].map(row=>row[0]))
  for(const date of sessions)assert(seen.has(date),symbol+' missing stock session '+date)
 }
 if(!stocks.length)return
 // Peers cannot detect a shared omission. Check only verified calendar years.
 for(let t=Date.parse(asOf)+day;t<=Date.parse(through);t+=day){
  const dt=new Date(t),date=dt.toISOString().slice(0,10),closed=stockHolidays[dt.getUTCFullYear()]
  if(!closed)continue
  const expected=dt.getUTCDay()!==0&&dt.getUTCDay()!==6&&!closed.has(date.slice(5))
  assert.equal(sessions.has(date),expected,(expected?'Missing':'Unexpected')+' US stock session '+date)
 }
}
{
 const stocks=['AAA','BBB'].map(symbol=>({symbol,group:'Stocks'}))
 const dates=[['2026-12-23'],['2026-12-24'],['2026-12-28']]
 const check=rows=>checkStockSessions(stocks,{AAA:rows,BBB:rows},'2026-12-22','2026-12-28')
 check(dates)
 assert.throws(()=>check([dates[0],dates[2]]),/Missing US stock session 2026-12-24/)
 assert.throws(()=>check([...dates,['2026-12-25']]),/Unexpected US stock session 2026-12-25/)
 assert.throws(()=>checkStockSessions(stocks,{AAA:dates,BBB:[dates[0],dates[2]]},'2026-12-22','2026-12-28'),/BBB missing stock session 2026-12-24/)
}
// Comparing two outputs from the same incomplete source cannot detect a lost field.
// Check each supplied valuation against that stock's original metric names.
function checkValuation(card,metrics){
 if(metrics===undefined)return // no valuation update for this stock
 for(const key of Object.keys(card.stats)){
  const value=metrics?.[key]
  assert(typeof value==='string'&&value.trim(),card.symbol+' missing reviewed metric '+key)
 }
}
{
 const stock={symbol:'TEST',stats:{'FCF Yield':'1.00%'}}
 checkValuation(stock,{'FCF Yield':'n/a'})
 for(const metrics of [{},{'FCF Yield':'  '},{'FCF Yield':null}])
  assert.throws(()=>checkValuation(stock,metrics),/TEST missing reviewed metric FCF Yield/)
}
const follow=d.sources.followUp
if(follow?.edition===d.asOf){
 checkStockSessions(d.cards,follow.bars,d.asOf,follow.through)
 assert.equal(follow.published,d.published)
 assert(follow.through>follow.published && follow.reviewed>follow.through)
 if(follow.cryptoThrough){
  assert(follow.through<follow.cryptoThrough && follow.cryptoThrough<follow.reviewed)
  assert.equal(health(d).followUp.cryptoThrough,follow.cryptoThrough)
 }
 assert.deepEqual(d.followUp.map(x=>x.symbol),d.cards.map(a=>a.symbol))
 for(const item of d.followUp){
  const plan=d.cards.find(a=>a.symbol===item.symbol)
  if(plan.group==='Stocks')checkValuation(plan,follow.metrics?.[item.symbol])
  const bars=follow.bars[item.symbol]
  if(!bars){assert.equal(item.status,'On hold');continue}
  const cutoff=plan.group==='Crypto'?follow.cryptoThrough??follow.through:follow.through
  assert.equal(bars.at(-1)[0],cutoff)
  bars.forEach(([date,o,h,l,c],i)=>{
   assert([o,h,l,c].every(Number.isFinite)&&l>0&&l<=Math.min(o,c)&&h>=Math.max(o,c))
   const gap=Date.parse(date)-Date.parse(i?bars[i-1][0]:d.asOf)
   assert(gap>0 && (plan.group!=='Crypto'||gap===86400000))
  })
  assert.deepEqual(item,{symbol:plan.symbol,...replay(plan,bars.filter(b=>b[0]>d.published))})
 }
 if(follow.through==='2026-12-14'){
  const bySymbol=Object.fromEntries(d.followUp.map(x=>[x.symbol,x]))
  assert.equal(bySymbol.BTC.status,'Invalidated') // weekend closes preceded eligibility
  assert.equal(bySymbol.NQ.status,'On hold')
  assert.equal(bySymbol.ZEC.confirmed,'2026-12-14')
  assert(!d.followUp.some(x=>x.entered))
 }
}

// Monitoring must distinguish partial coverage from a fresh common edition.
{
 const through=new Date(at+4*day).toISOString().slice(0,10)
 const partial={...d,sources:{...d.sources,followUp:{edition:d.asOf,published:d.published,through}},
  followUp:[{symbol:'BTC',status:'Invalidated'},{symbol:'ES',status:'On hold'}]}
 const stale=at+5*day
 const common=health({...partial,followUp:undefined},stale)
 assert.equal(common.followUp,null)
 const report=health(partial,stale)
 assert.deepEqual(report.followUp,{through,reviewed:1,held:['ES']})
 assert.deepEqual({...report,followUp:null},common)
 assert.equal(health({...partial,asOf:through},stale).followUp,null)
 assert.equal(health({...partial,published:through},stale).followUp,null)
}

// A reviewed plan must not invite a fresh entry after it ends or goes on hold.
{
 const ui=fs.readFileSync('public/market.js','utf8').split('window.onresize=draw')[0]
 const render=Function('$','data','plans','fact','fmt',ui+`
 track=chart=tvStudy=()=>{}
 panel=(_,html)=>sheet.innerHTML=html
 return (snapshot,symbol)=>{feed=snapshot;openIdea(symbol);return sheet.innerHTML}
 `)(()=>({}),[],{},()=>'',String)
 const missing=[]
 for(const {symbol,status,resolved,entered,confirmed} of d.followUp??[]){
  const html=render(d,symbol)
  if(status==='On hold'){
   assert(!html.includes('Reviewed close'),symbol)
   continue
  }
  const [date,,,,close]=d.sources.followUp.bars[symbol].at(-1)
  const price=close.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
  const event=resolved||entered||confirmed
  const label=status+(event?(status==='Open'?' since ':' on ')+event:'')
  if(!html.includes(label+'<br>Reviewed close '+price+' · '+date))missing.push(symbol)
 }
 assert.deepEqual(missing,[],'Reviewed closes missing or misdated')
 const card=d.cards.find(x=>x.group==='Stocks'&&x.side===1)
 const show=status=>render({...d,sources:{...d.sources,followUp:{metrics:{},through:'2026-12-17'}},
  followUp:status?[{symbol:card.symbol,status,resolved:'2026-12-16'}]:undefined},card.symbol)
 for(const status of ['Invalidated','Missed','On hold','Open','Stopped','Target','Ambiguous']){
  const html=show(status)
  assert(!html.includes('Wait for a later retest')&&!html.includes('id=budget'),status)
  assert(html.includes(status)&&html.includes('Target')&&html.includes('Stop'))
  if(status==='Missed'||status==='Invalidated')assert(html.includes('2026-12-16'))
 }
 // Use the collision day, even when a later close is available.
 const collision=entered=>render({...d,sources:{...d.sources,followUp:{
  metrics:{},through:'2026-12-17',bars:{[card.symbol]:[
   ['2026-12-16',10,14.25,7.75,11],['2026-12-17',10,11,9,10]
  ]}}},cards:[{...card,entry:10,stop:8,target:14}],
  followUp:[{symbol:card.symbol,status:'Ambiguous',entered,resolved:'2026-12-16'}]},card.symbol)
 const both=collision('2026-12-15')
 assert(both.includes('7.75–14.25')&&both.includes('both the stop and target')&&both.includes('Unscored'))
 assert(!collision(null).includes('both the stop and target'))
 assert(!show('Ambiguous').includes('both the stop and target'))
 for(const status of [null,'Waiting','Confirmed'])assert(show(status).includes('id=budget'))
}

// The provider's continuous series can roll away from the dated plan contract.
{
 const source=fs.readFileSync('public/market.js','utf8')
 const renderStudy=Function('feed','document','Option','link','tvLink',source.slice(source.indexOf('function tvStudy('))+'\nreturn tvStudy')(
  d,{createElement:()=>({classList:{toggle(){}},setAttribute(){}})},class {},()=>'',()=>'' )
 const label={},select={selectedIndex:0,add(){}},tabs={children:[],append(b){this.children.push(b)},querySelector(){return this.children[2]}}
 const slot={replaceChildren(){},firstChild:{append(){}}}
 const nodes={select,'.tabs':tabs,'.tvcredit':{insertAdjacentHTML(){}},'.tvseries':label}
 const root={children:[{},slot],querySelector:key=>nodes[key]}
 const cards=d.cards.filter(a=>a.tv).sort((a,b)=>Number(a.tv.endsWith('!'))-Number(b.tv.endsWith('!')))
 renderStudy(root,cards.map(a=>a.symbol))
 for(const card of [...cards,cards[0]]){
  select.selectedIndex=cards.indexOf(card)
  select.onchange()
  for(const tab of tabs.children){
   tab.onclick()
   if(card.tv.endsWith('!')){
    assert(label.textContent?.includes('Continuous')&&label.textContent.includes(card.venue.replace(" "," 20")) && label.textContent.includes(card.tv),card.symbol)
   }else assert(!label.textContent)
  }
 }
 assert(!source.includes('that exact contract series'))
}

// Keep the research desk's rolling window aligned with public health.
{
 const ui=fs.readFileSync('public/market.js','utf8').split('window.onresize=draw')[0]
 const app={}
 const render=Function('$',ui+'\nreturn (sources,now)=>{feed={sources};research(now)}')(()=>app)
 const items=[['2026-11-28','A','earlierClip'],['2026-11-29','B','currentClip'],['2026-12-30','C','pendingClip']]
 const sources={items,macro:[],channels:['A','B','C']}
 for(const time of ['2026-12-28T00:30Z','2026-12-29T00:30Z']){
  const now=Date.parse(time)
  render(sources,now)
  const [recent,older='']=app.innerHTML.split('Earlier sources')
  assert(!recent.includes('earlierClip'))
  assert(older.includes('earlierClip'))
  assert.equal(recent.split('Watch source').length-1,health({...d,sources},now).cited30d)
  assert.equal(recent.includes('currentClip'),time.startsWith('2026-12-28'))
  assert.equal(older.includes('currentClip'),time.startsWith('2026-12-29'))
  assert(!app.innerHTML.includes('pendingClip'))
 }
}

// Internal gaps must be distinguished from short history without producing a setup.
{
 const src=fs.readFileSync('public/subnets.js','utf8')
 const hourly=Function('get','day',src.split("if(typeof window")[0]+
  src.slice(src.indexOf(' const cache=new Map()'),src.indexOf(' function fillCards()'))+'\nreturn hourStudy')
 const end=Date.parse('2026-12-31'),step=3600000
 const rows=Array.from({length:24},(_,i)=>({time:new Date(end-(24-i)*step).toISOString(),open_tao:2,high_tao:3,low_tao:1,close_tao:2}))
 const render=prices=>hourly(async()=>({currency:'tao',_embedded:{prices}}),24*step)(64,end,true)
 const gap=rows.filter((_,i)=>i!==7&&i!==8)
 assert.equal(study(gap,step,end),null)
 const message=await render(gap.slice().reverse())
 assert.match(message,/2 missing hourly candles/)
 assert.match(message,/2026-12-30 07:00 UTC/)
 assert.match(message,/2026-12-30 08:00 UTC/)
 assert(!message.includes('2R'))
 await assert.rejects(render(rows.slice(-8)))
 assert.equal(study(rows,step,end).bars.length,24)
}

// The dashboard describes price direction. It must not turn direction into results.
{
 execFileSync('node',['--check','public/board.js'])
 const load=Function('color','pct','num','fmt','icon',fs.readFileSync('public/board.js','utf8').split("if(typeof window!=='undefined')")[0]+'\nreturn {trackIdeas,scoreIdeas,board,boardDates}')
 const {trackIdeas,scoreIdeas,board,boardDates}=load(n=>n>=0?'up':'down',n=>(n>0?'+':'')+n.toFixed(2)+'%',String,n=>n.toFixed(2),()=>'')
 const plan=(symbol,group,side,more={})=>({symbol,name:symbol,group,side,close:100,entry:100,stop:100-10*side,target:100+20*side,...more})
 const fixture={asOf:'2026-12-11',published:'2026-12-13',
  cards:[plan('UP','Stocks',1),plan('DOWN','Stocks',1),plan('SHORT','Stocks',-1),plan('COIN','Crypto',1),plan('HELD','Indices',1)],
  followUp:[{symbol:'UP',status:'Open',entered:'2026-12-14'},{symbol:'DOWN',status:'Invalidated',resolved:'2026-12-14'},{symbol:'SHORT',status:'Waiting'},{symbol:'COIN',status:'Waiting'},{symbol:'HELD',status:'On hold'}],
  sources:{followUp:{through:'2026-12-14',cryptoThrough:'2026-12-14',bars:{
   UP:[['2026-12-14',100,106,99,105]],DOWN:[['2026-12-14',100,101,88,90]],SHORT:[['2026-12-14',100,111,99,110]],
   COIN:[['2026-12-12',100,130,99,120],['2026-12-13',120,201,119,200],['2026-12-14',200,201,150,190]]}}}}
 const rows=trackIdeas(fixture),by=Object.fromEntries(rows.map(r=>[r.symbol,r])),near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' '+b)
 near(by.UP.move,5);near(by.UP.r,.5);near(by.DOWN.move,-10);near(by.SHORT.move,-10)
 near(by.COIN.move,-5) // from the publication day's close, not the edition close
 assert.equal(by.HELD.move,null)
 assert.equal(by.DOWN.r,null,'An idea that never entered has no R')
 const score=scoreIdeas(rows)
 assert.deepEqual([score.winning.length,score.losing.length,score.held.length],[1,3,1])
 const late={COIN:{close:220,closed:'2026-12-15T05:00:00.000Z',interval:'1H',source:'Test'},UP:{close:1,closed:'2026-12-15T05:00:00.000Z',interval:'1H',source:'Test'}}
 const live=trackIdeas(fixture,late)
 near(live[3].move,10);near(live[0].move,5) // only crypto takes an hourly candle
 assert.deepEqual(live.map(r=>r.status),rows.map(r=>r.status),'A live candle cannot change a plan result')
 near(trackIdeas(fixture,{COIN:{...late.COIN,closed:'2026-12-14T20:00:00.000Z'}})[3].move,-5)
 for(const [data,quotes] of [[fixture,late],[d,{}],[{...fixture,followUp:undefined},{}]]){
  const html=board(data,quotes)
  assert(!/NaN|undefined|Infinity/.test(html))
 }
 // A mixed-clock display must retain each pair and date rather than borrowing the first clock.
 const recent=Date.parse(d.sources.followUp.cryptoThrough||d.sources.followUp.through)+86400000
 const overlay={BTC:{close:47000,closed:new Date(recent+3600000).toISOString(),interval:'1H',source:'Bitfinex BTC/USD'},ETH:{close:1550,closed:new Date(recent+7200000).toISOString(),interval:'1H',source:'Bitfinex ETH/USD'}}
 const labels=boardDates(d,overlay),markup=board(d,overlay)
 assert(labels.includes('Crypto reviewed:')&&labels.includes('01:00 UTC · Bitfinex BTC/USD')&&labels.includes('02:00 UTC · Bitfinex ETH/USD'))
 assert(markup.includes('Bitfinex ETH/USD')&&markup.includes('Bitfinex BTC/USD')&&markup.includes('indicative only'))
 assert.deepEqual(trackIdeas(d,overlay).map(r=>r.status),trackIdeas(d).map(r=>r.status))
 const real=scoreIdeas(trackIdeas(d))
 for(const r of real.losing)assert(board(d,{}).split('All losing ideas')[1].split('All published plans')[0].includes("openIdea('"+r.symbol+"')"),'Every losing idea is listed')
}
// Current candles must be closed, recent and valid, or reported as unavailable.
{
 const {closedCandle,latestQuotes,cachedQuotes}=await import('./quotes.mjs')
 const hour=3600000,now=Date.parse('2026-12-31T20:10Z'),open=Date.parse('2026-12-31T19:00Z'),same=r=>r
 assert.deepEqual(closedCandle([[open+hour,9,7,8],[open,6,4,5],[open-hour,3,1,2]],same,now),{close:5,closed:'2026-12-31T20:00:00.000Z'})
 assert.equal(closedCandle([[open-5*hour,6,4,5]],same,now),null)
 assert.equal(closedCandle([[open,4,6,5]],same,now),null)
 let calls=0
 const load=async url=>{calls++;if(url.includes('ZEC'))throw Error('offline');return {ok:true,json:async()=>[[open,10,12,13,9,1]]}}
 const out=await latestQuotes(load,now)
 assert.equal(out.quotes.BTC.close,12);assert.equal(out.quotes.ETH.close,12)
 assert.deepEqual(out.unavailable,['ZEC'])
 assert.deepEqual(out.reasons,{ZEC:'Request failed'})
 const refused=await latestQuotes(async()=>({ok:false,status:451}),now)
 assert.deepEqual([refused.quotes,refused.reasons.ETH],[{},'HTTP 451'])
 // The page names a source only if it knows it, so the two lists must agree.
 const labels=fs.readFileSync('public/board.js','utf8').split('const quoteLabel=')[1].split('\n')[0]
 for(const q of Object.values((await latestQuotes(async()=>({ok:true,json:async()=>[[open,10,12,13,9,1]]}),now)).quotes))assert(labels.includes("'"+q.source+"'"),q.source)
 calls=0
 await cachedQuotes(now,load);await cachedQuotes(now+30000,load)
 assert.equal(calls,3,'Visitors share one upstream read')
}
