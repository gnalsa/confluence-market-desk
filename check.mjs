import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const prev=fs.readFileSync('public/ideas.json','utf8')
const {replay,signal,reviewBars,laterBars}=await import('./engine.mjs')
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
 const load=Function('color','pct','num','fmt','icon','chart','book',fs.readFileSync('public/board.js','utf8').split("if(typeof window!=='undefined')")[0]+'\nreturn {trackIdeas,scoreIdeas,board,boardDates}')
 const {trackIdeas,scoreIdeas,board,boardDates}=load(n=>n>=0?'up':'down',n=>(n>0?'+':'')+n.toFixed(2)+'%',String,n=>n.toFixed(2),()=>'',()=>'',()=>'')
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
 // A finished trade keeps its result, and both kinds stay visible.
 const idea=(symbol,status,close,more={})=>({...plan(symbol,'Stocks',1),id:symbol+'-2026-12-14',date:'2026-12-14',publishedAt:'2026-12-15T00:30:00.000Z',setup:'Range breakout',rr:2,status,latest:{date:'2026-12-18',close,prior:close},...more})
 const series={...fixture,daily:[idea('A','Stopped',130,{entered:'2026-12-16',resolved:'2026-12-17'}),idea('B','Target',80,{entered:'2026-12-16',resolved:'2026-12-17'}),idea('C','Waiting',101,{bars:[]})]}
 const ds=scoreIdeas(trackIdeas(series))
 assert(ds.losing.some(r=>r.id==='A-2026-12-14')&&ds.winning.some(r=>r.id==='B-2026-12-14'))
 near(ds.losing.find(r=>r.daily).move,-10)
 const page=board(series,{})
 assert(page.includes("openDaily('A-2026-12-14')")&&page.includes('Newest trade ideas')&&!/NaN|undefined|Infinity/.test(page))
 // Thirty days later only running ideas remain from the first edition.
 const later=trackIdeas({...series,daily:[idea('C','Waiting',101,{publishedAt:'2027-01-20T00:30:00.000Z',latest:{date:'2027-01-20',close:101,prior:100}})]})
 assert.deepEqual(later.map(r=>r.symbol),['C','UP','SHORT','COIN'])
 const twice={...fixture,daily:[{...idea('COIN','Waiting',190,{latest:{date:'2026-12-14',close:190,prior:200}}),group:'Crypto'}]}
 assert.equal(boardDates(twice,late).split('COIN').length,2,'A market with two ideas has one clock')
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

// Daily ideas: current closes only, one running idea per market, judged on later sessions.
{
 const {newIdeas}=await import('./daily.mjs')
 const make=(end,n=12)=>Array.from({length:n},(_,i)=>[new Date(Date.parse(end)-(n-1-i)*86400000).toISOString().slice(0,10),10,12,9,11])
 const markets={S:['','Stocks','','X',''],C:['','Crypto','','X',''],F:['','Indices','','X','']}
 const now=Date.parse('2027-01-01T00:30Z') // Thursday evening in New York, just after the UTC day ends
 const rows={S:make('2026-12-31'),C:make('2026-12-31'),F:make('2026-12-11')}
 const run=(more={})=>newIdeas({markets,rows,running:new Set(),previous:{},now,...more})
 assert.deepEqual(run().ideas.map(x=>x.symbol),['S','C'])
 assert.equal(run().skipped.F,'No current reviewed close')
 assert.deepEqual(run({running:new Set(['S'])}).ideas.map(x=>x.symbol),['C'])
 assert.deepEqual(run({previous:{S:'2026-12-31'}}).ideas.map(x=>x.symbol),['C'])
 assert.deepEqual(run({rows:{...rows,C:make('2027-01-01')}}).ideas.map(x=>x.symbol),['S'],'An unfinished UTC day cannot form an idea')
 assert.deepEqual(run({rows:{...rows,C:make('2026-12-30')}}).ideas.map(x=>x.symbol),['S'])
 const at='2027-01-01T00:30:00.000Z',days=[['2026-12-31'],['2027-01-01'],['2027-01-02']]
 assert.deepEqual(laterBars(days,at,'Stocks').flat(),['2027-01-01','2027-01-02'])
 assert.deepEqual(laterBars(days,at,'Crypto').flat(),['2027-01-02'],'The UTC day already under way is excluded')
}
