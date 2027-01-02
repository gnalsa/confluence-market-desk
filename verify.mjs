import {DatabaseSync} from 'node:sqlite'
import worker from './dist/server/index.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_usage.sql','utf8'))
const env={ADMIN_EMAIL:'owner@example.test',DB:{batch:ss=>ss.map(q=>q.run()),prepare:q=>({run:()=>db.prepare(q).run(),bind:(...args)=>({run:()=>db.prepare(q).run(...args),all:()=>({results:db.prepare(q).all(...args)})})})}}
const go=(path,h={},body)=>worker.fetch(new Request('https://desk.test'+path,{headers:h,method:body?'POST':'GET',body}),env)
const auth={'oai-authenticated-user-id':'test','oai-authenticated-user-email':'owner@example.test'}
assert.equal((await go('/api/usage')).status,401)
assert.equal((await go('/api/usage',{...auth,'oai-authenticated-user-email':'other@example.test'})).status,403)
assert.equal((await go('/admin.html')).status,404)
assert((await (await go('/admin')).text()).includes('Sign in with ChatGPT'))
assert((await (await go('/admin',auth)).text()).includes('Usage analytics'))
const h={origin:'https://desk.test','Content-Type':'application/json'},event='{"kind":"page","subject":"Marketplace"}'
assert.equal((await go('/api/count',{},event)).status,403)
assert.equal((await go('/api/count',h,'{"kind":"page","subject":"other"}')).status,400)
for(let i=0;i<2;i++)assert.equal((await go('/api/count',h,event)).status,204)
assert.equal((await (await go('/api/usage',auth)).json()).results[0].total,2)
for(const path of ['/','/ideas.json','/source.zip','/dex.js'])assert.equal((await go(path)).status,200)
{
 const tested=await go('/tested')
 assert.equal(tested.status,200)
 assert((await tested.text()).includes('What we tested'))
 assert((await (await go('/')).text()).includes('href="/tested"'))
}
console.log('Authorization, database counting, and public routes passed')
const healthReport=await (await go('/api/health')).json()
assert.equal(healthReport.markets,JSON.parse(fs.readFileSync('public/ideas.json')).cards.length)
assert.deepEqual(healthReport.invalid,[])
assert((await (await go('/')).text()).includes('Boiler Room Market'))
assert.match(await (await go('/')).text(),/<meta name=description content="[^"]{50,200}">/)
assert((await (await go('/admin',auth)).text()).includes("fetch('/api/health')"))
for(const {id} of await (await go('/episodes.json')).json()){
 const r=await go('/'+id+'.mp4',{Range:'bytes=0-15'})
 assert.equal(r.status,206)
 assert.equal(Buffer.from(await r.arrayBuffer()).toString('ascii',4,8),'ftyp')
 assert.equal((await go('/'+id+'.vtt')).headers.get('Content-Type').split(';')[0],'text/vtt')
 const tail=await go('/'+id+'.mp4',{Range:'bytes=-32'})
 assert.equal((await tail.arrayBuffer()).byteLength,32)
 assert.equal((await go('/'+id+'.mp4',{Range:'bytes=999999999-'})).status,416)
}
console.log('Social Feed media and seeking passed')
const api=(url,init={},over={})=>worker.fetch(new Request('https://desk.test'+url,init),{...env,...over})
const call=async(method,params)=> (await api('/mcp',{method:'POST',body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})})).json()
assert.equal((await call('tools/list')).result.tools.length,10)
assert.equal((await call('tools/call',{name:'idea',arguments:{symbol:'nq'}})).result.content[0].type,'text')
assert.equal((await call('tools/call',{name:'admin'})).error.code,-32602)
assert.equal((await go('/api/v1/idea?symbol=missing')).status,404)
assert.equal((await go('/api/v1/markets?limit=-1')).status,400)
assert.equal((await go('/api/v1/brief')).status,503)
assert.equal((await go('/api/owner/wrap')).status,403)
const testEnv={SEPOLIA_RECIPIENT:'0x'+'1'.repeat(40),SEPOLIA_UNLOCK:'test-only-password'}
const key=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:3072,hash:'SHA-256',publicExponent:new Uint8Array([1,0,1])},true,['encrypt','decrypt'])
const spki=Buffer.from(await crypto.subtle.exportKey('spki',key.publicKey)).toString('base64')
const wrapped=await api('/api/owner/wrap',{method:'POST',headers:{...auth,...h},body:JSON.stringify({spki})},testEnv)
assert.equal(Buffer.from(await crypto.subtle.decrypt({name:'RSA-OAEP'},key.privateKey,Buffer.from(await wrapped.text(),'base64'))).toString(),testEnv.SEPOLIA_UNLOCK)
const challenge=await api('/api/v1/brief',{},testEnv)
assert.equal(challenge.status,402)
const {resource,accepts:[accepted]}=JSON.parse(atob(challenge.headers.get('payment-required')))
assert.equal(accepted.network,'eip155:84532')
const payer='0x'+'2'.repeat(40)
const stub={x402Version:2,resource,accepted,payload:{signature:'fixture',authorization:{from:payer,to:accepted.payTo,value:accepted.amount,nonce:'0x'+'3'.repeat(64),validBefore:String(Math.floor(Date.now()/1000)+45)}}}
const orig=globalThis.fetch
try{
 let events=[]
 globalThis.fetch=async url=>{events.push(url.split('/').at(-1));return Response.json({isValid:true,success:true,network:accepted.network,transaction:'0x'+'4'.repeat(64)})}
 const paid=await api('/api/v1/brief',{headers:{'payment-signature':btoa(JSON.stringify(stub))}},testEnv)
 assert.equal(paid.status,200);assert(paid.headers.has('payment-response'));assert.deepEqual(events,['verify','settle'])
 globalThis.fetch=async()=>Response.json({isValid:false})
 assert.equal((await api('/api/v1/brief',{headers:{'payment-signature':btoa(JSON.stringify(stub))}},testEnv)).status,402)
}finally{globalThis.fetch=orig}
console.log('REST, MCP, owner wrapping and simulated x402 checks passed')
const asset='0xd533a949740bb3306d119cc777fa900ba034cd52'
const analyze=(name,addr)=>api('/api/v1/contract?chain='+name+'&address='+addr)
try{
 globalThis.fetch=async()=>{throw Error('offline')}
 const cv=await (await analyze('eth',asset)).json()
 assert(cv.snapshot&&cv.rows[0].label==='Voting escrow'&&cv.top10>0&&cv.top10<100&&cv.observedLiquidity>0)
 assert(cv.controls.includes('mint')&&cv.reads.includes('minter'))
 const copy=await (await analyze('base',asset)).json()
 assert.equal(copy.profile,undefined)
 assert.equal(copy.top10,null)
 assert.equal(copy.valuation,null)
 assert.equal((await analyze('bad',asset)).status,400)
 assert.equal((await analyze('eth','CRV')).status,400)
}finally{globalThis.fetch=orig}
console.log('Contract identity, ABI, holder snapshot and unknowns passed')

// A provider outage leaves the dashboard on reviewed closes.
try{
 globalThis.fetch=async()=>{throw Error('offline')}
 const quotes=await go('/api/quotes')
 assert.equal(quotes.status,200)
 assert.deepEqual(await quotes.json().then(q=>[q.execution,q.quotes,q.unavailable]),[false,{},['BTC','ETH','ZEC']])
 assert.equal((await go('/board.js')).status,200)
}finally{globalThis.fetch=orig}

// Agent summaries must keep frozen prices distinct from dated, hypothetical updates.
{
 const feed=JSON.parse(fs.readFileSync('public/ideas.json'))
 const listing=await (await go('/api/v1/markets')).json()
 assert.equal(listing.execution,false)
 assert.equal(listing.asOf,feed.asOf)
 assert.equal(listing.published,feed.published)
 for(const row of listing.data){
  const card=feed.cards.find(x=>x.symbol===row.symbol)
  const detail=await (await go('/api/v1/idea?symbol='+row.symbol)).json()
  assert.equal(detail.execution,false)
  assert.equal(row.close,card.close)
  for(const k of ['entry','trigger','target','stop'])assert.equal(detail.data[k],card[k])
  const item=feed.followUp?.find(x=>x.symbol===row.symbol)
  if(!item){assert.equal(detail.data.reviewedValuation,null);assert.equal(row.followUp,null);assert.equal(detail.data.followUp,null);continue}
  const {symbol,...state}=item
  const expected={...state,hypothetical:true,through:item.status==='On hold'?null:(card.group==='Crypto'?feed.sources.followUp.cryptoThrough??feed.sources.followUp.through:feed.sources.followUp.through)}
  expected.reviewedClose=expected.through===null?null:feed.sources.followUp.bars[symbol].find(bar=>bar[0]===expected.through)[4]
  const metrics=feed.sources.followUp.metrics?.[symbol]
  const valuation=card.group==='Stocks'&&expected.through&&metrics?{through:expected.through,stats:metrics}:null
  assert.deepEqual(detail.data.stats,card.stats)
  assert.deepEqual(detail.data.reviewedValuation,valuation)
  assert.equal(detail.data.close,card.close)
  assert.deepEqual(row.followUp,expected)
  assert.deepEqual(detail.data.followUp,expected)
  const result=await call('tools/call',{name:'idea',arguments:{symbol}})
  const idea=JSON.parse(result.result.content[0].text).data
  assert.deepEqual(idea.followUp,expected)
  assert.deepEqual(idea.reviewedValuation,valuation)
  assert.deepEqual(idea.stats,card.stats)
 }
 console.log('Frozen levels and dated agent status passed',listing.data.length)
}
