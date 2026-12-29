// Bundled with local-client/catalog.mjs, the shared chart functions and health.mjs.
const siteOrigin='https://boiler-room-market.aloftloon64.chatgpt.site'
const jsonFile=name=>JSON.parse(files[name][1])
function apiJSON(value,status=200,extra={}){
 return new Response(JSON.stringify(value),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'PAYMENT-REQUIRED, PAYMENT-RESPONSE',...extra}})
}
function summary({symbol,name,group,close,change,side,setup,rr},feed){
 const evidence=feed.sources.followUp
 const item=evidence?.edition===feed.asOf && evidence.published===feed.published
  ? feed.followUp?.find(x=>x.symbol===symbol) : null
 let followUp=null
 if(item){
  const {symbol:_,...state}=item
  const bar=item.status==='On hold'?null:evidence.bars[symbol].at(-1)
  followUp={...state,hypothetical:true,through:bar?.[0]??null,reviewedClose:bar?.[4]??null}
 }
 return {symbol,name,group,close,changePercent:change,direction:side===1?'long':'short',setup,rr,followUp}
}
async function research(name,args){
 const {symbol,limit=20,interval='1D',group,direction,within,netuid,id}=args
 const d=jsonFile('ideas.json'),a=d.cards.find(r=>r.symbol===symbol)
 const meta={asOf:d.asOf,published:d.published,interval:'1D',source:siteOrigin+'/ideas.json',execution:false,notice:'Dated research, not live quotes. Conditional scenarios exclude trading costs.'}
 if(name==='contract')return contractData(args.chain,args.address)
 if(name==='health')return health(d)
 if(name==='markets')return {...meta,data:d.cards.map(card=>summary(card,d)).filter(x=>(!group||group===x.group)&&(!direction||direction===x.direction)).slice(0,limit)}
 if(name==='idea'&&a){
  const {trigger,entry,stop,target,venue,note,url,stats}=a
  const snapshot=summary(a,d),evidence=d.sources.followUp
  const metrics=evidence?.metrics?.[symbol]
  const reviewedValuation=a.group==='Stocks'&&metrics&&evidence.through&&snapshot.followUp?.through===evidence.through
   ? {through:evidence.through,stats:metrics} : null
  return {...meta,data:{...snapshot,trigger,entry,stop,target,venue,note,url,stats,reviewedValuation}}
 }
 if(name==='candles'&&a){
  const weekly=interval==='1W'
  const bars=weekly?weeklyView(a.bars):a.bars
  return {...meta,interval,symbol,source:a.url,columns:['date','open','high','low','close'],dateMeaning:weekly?'First included session, Monday weeks, edge weeks may be partial':'Session date',data:bars.slice(-limit).map(b=>b.slice(0,5))}
 }
 if(name==='graham'){
  const rows=jsonFile('data.json').filter(x=>(!symbol||symbol===x.t)&&(within==null||Number.isFinite(x.gap)&&Math.abs(x.gap)<=within)).sort((a,b)=>Math.abs(a.gap??Infinity)-Math.abs(b.gap??Infinity))
  if(symbol&&!rows.length&&within==null)return null
  return {asOf:'2026-12-11',source:siteOrigin+'/data.json',execution:false,notice:'Static equity screen. Null means unavailable. Buy level uses a 20% margin of safety.',data:rows.slice(0,limit).map(x=>({symbol:x.t,name:x.n,sector:x.sec,close:x.p,graham:x.g,buyLevel:x.g>0?Number((.8*x.g).toFixed(2)):null,gapPercent:x.gap}))}
 }
 if(name==='journal')return {...meta,notice:'Hypothetical replay including historical simulations. No actual fills.',data:d.journal.filter(r=>!symbol||r.symbol===symbol).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,limit)}
 if(name==='lessons'){
  const rows=jsonFile('episodes.json').filter(e=>!id||id===e.id)
  return {data:rows.map(({id:key,name,desc,seconds,chapters,sources})=>({id:key,name,desc,seconds,sources,url:siteOrigin+'/#social/'+key,...(id?{chapters}:{})}))}
 }
 if(name==='pool_context'){
 const {context}=await poolContext(args.chain,args.pool,async path=>{
 const r=await fetch('https://api.geckoterminal.com/api/v2'+path,{signal:AbortSignal.timeout(9000),redirect:'error'})
 if(!r.ok)throw Error()
 return r.json()
 })
 return {...context,execution:false,unit:'USD',source:'https://www.geckoterminal.com/'+args.chain+'/pools/'+args.pool}
 }
 if(name==='subnet'){
  const day=86400000,mid=Math.floor(Date.now()/day)*day,w=interval==='1W',step=w?day*7:interval==='1H'?3600000:day,end=interval==='1H'?Math.floor(Date.now()/step)*step:w?mid-(new Date(mid).getUTCDay()+6)%7*day:mid
  const source='https://api.tao.com/data/v1/bittensor/subnets/'+netuid+'/prices?interval='+interval.toLowerCase()+'&start='+new Date(end-(interval==="1D"?200:80)*step).toISOString()+'&end='+new Date(end).toISOString()
  const r=await fetch(source,{signal:AbortSignal.timeout(10000),redirect:'error'})
  if(!r.ok)return {unavailable:true,netuid,interval,source,reason:'TAO.com HTTP '+r.status}
  const body=await r.json()
  const a=body.currency==='tao'&&subnetStudy(body._embedded.prices,step,end)
  if(!a)return {unavailable:true,netuid,interval,source,reason:'Need consecutive closed TAO candles through '+new Date(end).toISOString(),received:body._embedded?.prices?.length||0}
  const {bars,time,...study}=a,plan=tokenPlan(bars)
  if(plan)delete plan.bars
  let context
  if(interval==='1H'){
   const daily=await research('subnet',{netuid,interval:'1D'}).catch(()=>null)
   context=contextFor(bars,daily?.data?.bars||[],end)
  }
  return {netuid,source,interval,context,asOf:new Date(end).toISOString(),lastBarOpen:new Date(time).toISOString(),unit:'TAO per alpha',execution:false,notice:'Closed candles only. Prior 20 bars for study, prior 10 for conditional plan. No assumed short availability.',data:{...study,plan,bars},columns:["UTC milliseconds","open","high","low","close"]}
 }
 return null
}
async function mcp(req){
 if(req.method!=='POST')return apiJSON({error:'POST required'},405)
 const raw=await req.text()
 if(raw.length>16384)return apiJSON({error:'Too large'},413)
 let m
 try{m=JSON.parse(raw)}catch{return apiJSON({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid JSON'}},400)}
 const id=m?.id??null,reply=result=>apiJSON({jsonrpc:'2.0',id,result}),error=(code,message)=>apiJSON({jsonrpc:'2.0',id,error:{code,message}})
 if(m?.jsonrpc!=='2.0'||typeof m.method!=='string')return error(-32600,'Invalid request')
 if(m.method.startsWith('notifications/'))return new Response(null,{status:202})
 if(m.method==='server/discover')return reply({supportedVersions:['2026-07-28'],capabilities:{tools:{}}})
 if(m.method==='initialize')return reply({protocolVersion:'2025-11-25',serverInfo:{name:'boiler-room-market',version:'1.0.0'},capabilities:{tools:{}}})
 if(m.method==='ping')return reply({})
 if(m.method==='tools/list')return reply({tools})
 if(m.method!=='tools/call')return error(-32601,'Unknown method')
 let args
 try{args=validate(m.params.name,m.params.arguments)}catch{return error(-32602,'Invalid tool or arguments')}
 try{
 const out=await research(m.params.name,args)
 if(!out||out.unavailable)return reply({isError:true,content:[{type:'text',text:'No matching data'}]})
 return reply({content:[{type:'text',text:JSON.stringify(out)}]})
 }catch{return reply({isError:true,content:[{type:'text',text:'Provider unavailable or insufficient history'}]})}
}
async function agents(req,u,env){
 if(u.pathname==='/mcp')return mcp(req)
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'PAYMENT-SIGNATURE'}})
 if(req.method!=='GET')return apiJSON({error:'Read only'},405)
 const name=u.pathname.slice('/api/v1/'.length)
 if(!name||name==='manifest')return apiJSON({name:'Boiler Room Market',version:1,baseURL:siteOrigin+'/api/v1/',method:'GET',parameters:'query string',tools,execution:false,x402:paymentInfo(env)})
 if(name==='brief')return brief(req,u,env)
 if(!tools.some(x=>x.name===name))return apiJSON({error:'Unknown resource'},404)
 let args
 try{args=validate(name,Object.fromEntries(u.searchParams),true)}catch(e){return apiJSON({error:e.message},400)}
 try{
 const result=await research(name,args)
 return result?.unavailable?apiJSON(result,503):result?apiJSON(result):apiJSON({error:'No matching data'},404)
 }catch{return apiJSON({error:'Provider unavailable or insufficient closed candles'},503)}
}
// Test network only. No chain, facilitator, asset, amount or recipient supplied by callers.
const network='eip155:84532',asset='0x036CbD53842c5426634e7929541eC2318f3dCF7e'
function paymentInfo(env){
 const enabled=/^0x[\da-f]{40}$/i.test(env.SEPOLIA_RECIPIENT||'')&& !/^0x0+$/i.test(env.SEPOLIA_RECIPIENT)
 return {enabled,version:2,network,asset,scheme:'exact',amount:'10000',payTo:enabled?env.SEPOLIA_RECIPIENT:null,testnet:true,resource:siteOrigin+'/api/v1/brief'}
}
function encodeHeader(o){return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o))))}
async function brief(req,u,env){
 const p=paymentInfo(env)
 if(!p.enabled)return apiJSON({error:'Test route disabled'},503)
 if(u.search)return apiJSON({error:'No parameters accepted'},400)
 const terms={network,scheme:'exact',asset,amount:p.amount,payTo:p.payTo,maxTimeoutSeconds:60,extra:{name:'USDC',version:'2'}}
 const resource={url:p.resource,description:'Testnet research snapshot',mimeType:'application/json'}
 const challenge=error=>{
 const body={x402Version:2,error,resource,accepts:[terms]}
 return apiJSON(body,402,{'PAYMENT-REQUIRED':encodeHeader(body)})
 }
 const sig=req.headers.get('payment-signature')
 if(!sig)return challenge('Base Sepolia test USDC required')
 if(sig.length>12000)return challenge('Invalid payment')
 let payload
 try{payload=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(sig),c=>c.charCodeAt(0))))}catch{return challenge('Invalid payment')}
 if(payload?.x402Version!==2||payload.resource?.url!==resource.url||!payload.payload?.signature||!['amount','asset','payTo','network','scheme','maxTimeoutSeconds'].every(k=>payload.accepted?.[k]===terms[k]))return challenge('Payment mismatch')
 const auth=payload.payload.authorization
 if(typeof auth?.to!=='string'||auth.to.toLowerCase()!==p.payTo.toLowerCase()||auth.value!==p.amount||!/^0x[0-9a-f]{64}$/i.test(auth.nonce)||!/^\d{1,12}$/.test(auth.validBefore)||Number(auth.validBefore)>Date.now()/1000+65||Number(auth.validBefore)<=Date.now()/1000)return challenge('Invalid authorization')
 async function facilitator(action){
 const result=await fetch('https://x402.org/facilitator/'+action,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(18000),body:JSON.stringify({x402Version:2,paymentPayload:payload,paymentRequirements:terms})})
 if(!result.ok)throw Error()
 return result.json()
 }
 try{
 const verified=await facilitator('verify')
 if(verified.isValid!==true)return challenge('Verification failed')
 const snapshot={edition:await research('health',{}),markets:await research('markets',{}),value:await research('graham',{within:10})}
 const receipt=await facilitator('settle')
 if(receipt.success!==true||receipt.network!==network||!/^0x[0-9a-f]{64}$/i.test(receipt.transaction))return apiJSON({error:'Settlement not confirmed. Check chain before retrying.'},502)
 return apiJSON(snapshot,200,{'PAYMENT-RESPONSE':encodeHeader(receipt)})
 }catch{return apiJSON({error:'Facilitator unavailable. Check chain before retrying.'},503)}
}
// Only the authenticated owner can wrap the test keystore password to an ephemeral Mac key.
async function wrapPassword(req,u,env){
 if(!req.headers.get('oai-authenticated-user-id')||!env.ADMIN_EMAIL||req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()!==env.ADMIN_EMAIL.trim().toLowerCase())return send('Owner only',403)
 if(req.method!=='POST'||req.headers.get('Origin')!==u.origin||req.headers.get('Content-Type')!=='application/json'||!env.SEPOLIA_UNLOCK)return send('Denied',403)
 try{
 const raw=await req.text()
 if(raw.length>1500)throw Error()
 const {spki}=JSON.parse(raw)
 const key=await crypto.subtle.importKey('spki',Uint8Array.from(atob(spki),c=>c.charCodeAt(0)),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt'])
 if(key.algorithm.modulusLength!==3072)throw Error()
 const wrapped=await crypto.subtle.encrypt({name:'RSA-OAEP'},key,new TextEncoder().encode(env.SEPOLIA_UNLOCK))
 return send(btoa(String.fromCharCode(...new Uint8Array(wrapped))))
 }catch{return send('Invalid Mac pairing key',400)}
}
