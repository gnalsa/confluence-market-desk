async function subnetDirectory(get,base){
 let path='bittensor/subnets?limit=100',map=new Map()
 for(let i=0;path&&i<20;i++){
 let d
 try{d=await get(path)
 if(!Array.isArray(d?._embedded?.subnets)||!d._embedded.subnets.length)throw Error()
 }catch(err){if(map.size)break;throw err}
 for(const r of d._embedded.subnets)if(Number.isSafeInteger(r.netuid)&&r.netuid>0&&typeof r.name==='string')map.set(r.netuid,r)
 const next=d._links?.next?.href
 path=next?.startsWith(base+'bittensor/subnets?')?next.slice(base.length):null
 }
 if(!map.size)throw Error()
 return {map,path}
}
function subnetStudy(rows,step,end){
 const bars=rows.map(r=>[Date.parse(r.time),+r.open_tao,+r.high_tao,+r.low_tao,+r.close_tao])
 .filter(b=>b[0]+step<=end).sort((a,b)=>a[0]-b[0]).slice(-200)
 if(bars.length<21||bars.at(-1)[0]+step!==end||bars.some(([t,o,h,l,c],i)=>![o,h,l,c].every(v=>Number.isFinite(v)&&v>0)||h<Math.max(o,c)||l>Math.min(o,c)||i&&t-bars[i-1][0]!==step))return null
 const prior=bars.slice(-21,-1),low=Math.min(...prior.map(b=>b[3])),high=Math.max(...prior.map(b=>b[2]))
 let ema=bars.slice(0,20).reduce((s,b)=>s+b[4],0)/20
 for(const b of bars.slice(20))ema+=(b[4]-ema)*2/21
 const [time,o,h,l,c]=bars.at(-1)
 const signal=c>high?'Breakout':c<low?'Breakdown':l<low&&h>high?'Outside reversal range':l<low&&c>low?'Possible spring':h>high&&c<high?'Failed breakout':c>ema?'Above EMA':'At or below EMA'
 return {bars,low,high,ema,c,signal,time}
}
if(typeof window!=='undefined')(()=>{
 const profiles={
 64:['Chutes','Inference','Developers pay for model inference. Published rates let buyers compare cost per token.','Compare repeat paid requests and latency at the same model quality. A price advantage disappears if GPU costs exceed billings after rewards fall.','https://chutes.ai/pricing/'],
 4:['Targon','Confidential compute','Teams handling private workloads may pay a premium for verifiable, isolated compute.','Check independent attestations and renewed GPU contracts. Weak isolation or idle capacity undermines the premium.','https://bittensor.ai/subnets/4'],
 22:['Desearch','Search API','Data teams can buy search results through a metered API. Fresh coverage could reduce their collection costs.','Track returning API keys with paid invoices. Losing upstream access or serving duplicate results erodes the advantage.','https://www.desearch.ai/docs/guide/introduction/pricing-and-billing'],
 50:['Synth','Forecasting','Probabilistic forecasts could help trading teams estimate market risk. A forecasting benchmark alone cannot establish sales.','Require out-of-sample calibration against a simple baseline and proof of current distribution. Reject the thesis if the edge vanishes after costs.','https://bittensor.ai/subnets/50'],
 51:['lium.io','GPU rentals','Developers rent GPU time by the second. Broad hardware availability can attract short workloads.','Compare billed GPU hours with available hours and provider costs. Persistent downtime or low utilization breaks the case.','https://lium.io/pricing'],
 56:['Gradients','Model training','Miners compete on model training. ML teams could pay for a better model at a fixed budget.','Look for paid jobs beyond tournaments and reproducible test gains. Reject gains that only appear on the contest benchmark.','https://www.gradients.io/app/miners'],
 62:['Ridges','Coding agents','Ridgeline offers software tasks for credits and access through locked stake. This gives users a reason to hold alpha.','Compare paid completions with free staker tasks and measure accepted patches. Incentive-only usage would weaken the case for recurring sales.','https://app.ridges.ai/'],
 75:['Hippius','Object storage','Teams with frequent downloads may benefit from S3-compatible storage without egress fees.','Check retained paid terabytes, retrieval reliability and bandwidth cost. Heavy downloads could erase storage margins.','https://hippius.com/blog/s3-pricing']
 }
 const base='https://api.tao.com/data/v1/',day=86400000
 const get=async path=>{const r=await fetch(base+path,{credentials:'omit',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();return r.json()}
 const note=r=>profiles[r.netuid]?.[0].toLowerCase()===r.name?.toLowerCase()?profiles[r.netuid]:null
 const value=(n,d=2)=>asNum(n)==null?'—':Number(n).toLocaleString('en-US',{maximumFractionDigits:d})
 const px=n=>value(n,8),date=t=>new Date(t).toISOString().slice(0,10)
 const cache=new Map()
 class SubnetHourlyGap extends Error {}
 function checkSubnetHours(rows,end){
  const hour=3600000
  const times=[...new Set(rows.map(r=>Date.parse(r.time)).filter(t=>t>=end-80*hour&&t<end&&t%hour===0))].sort((a,b)=>a-b)
  if(times.length<2)return
  const seen=new Set(times),missing=[]
  for(let t=times[0]+hour;t<times.at(-1);t+=hour)if(!seen.has(t))missing.push(t)
  if(!missing.length)return
  const stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC'
  const count=missing.length
  const dates=missing.slice(0,2).map(stamp).join(', ')+(count>2?' and '+(count-2)+' more':'')
  throw new SubnetHourlyGap('Hourly setup unavailable · '+count+' missing hourly candle'+(count===1?'':'s')+' · '+dates)
 }
 async function historyFor(n,key,step,end){
 const id=[n,key,end].join('/')
 if(!cache.has(id)){
 const req=get('bittensor/subnets/'+n+'/prices?interval='+key+'&start='+new Date(end-(key==="1d"?200:80)*step).toISOString()+'&end='+new Date(end).toISOString()).then(d=>{
 const study=d.currency==='tao'&&subnetStudy(d._embedded.prices,step,end)
 if(!study&&key==='1h'&&d.currency==='tao')checkSubnetHours(d._embedded.prices,end)
 if(!study)throw Error()
 return study
 }).catch(e=>{cache.delete(id);throw e})
 cache.set(id,req)
 }
 return cache.get(id)
 }
 async function hourStudy(n,end,expanded){
 const mid=Math.floor(end/day)*day
 const [h,d]=await Promise.all([historyFor(n,'1h',3600000,end).catch(e=>{
  if(e instanceof SubnetHourlyGap)return e
  throw e
 }),historyFor(n,'1d',day,mid).catch(()=>null)])
 if(h instanceof SubnetHourlyGap)return '<p class=dim>'+h.message+'</p>'
 return tokenView(h.bars,'1H','SN'+n,'TAO')+structureView(contextFor(h.bars,d?.bars||[],end),expanded,'TAO per alpha')
 }
 function fillCards(){
 const key=$('snint').value,step=key==='1w'?day*7:day,mid=Math.floor(Date.now()/day)*day
 const end=step===day?mid:mid-((new Date(mid).getUTCDay()+6)%7)*day
 const nodes=Array.from($('snlist').querySelectorAll('[data-study]'))
 async function next(){
 while(nodes.length){
 const node=nodes.shift()
 if(!node.isConnected)return
 const n=Number(node.dataset.study)
 try{
 if(key==='1h'){node.innerHTML=await hourStudy(n,Math.floor(Date.now()/3600000)*3600000,false);continue}
 const study=await historyFor(n,key,step,end)
 node.innerHTML=tokenView(study.bars,key.toUpperCase(),'SN'+n,'TAO')
 }catch{node.innerHTML='<p class=dim>'+key.toUpperCase()+' chart unavailable. Requires 21 recent closed candles.</p>'}
 }
 }
 for(let i=0;i<3;i++)next()
 }
 let all=[],seq=0
 window.subnets=async()=>{
 const id=++seq;cache.clear()
 $('app').innerHTML=`<section class=sn><div class="bar hero"><div><h1>Bittensor subnets</h1><p>One alpha priced in TAO · Returns relative to holding TAO</p></div><button class=btn onclick="subnets()">Refresh</button></div>
 <div class="controls snhead"><input type=search placeholder="Name, SN or sector" aria-label="Search subnets" id=snq><select id=sns aria-label="Order subnets"><option value=profile>Business profiles first</option><option value=market_cap_tao>Market cap</option><option value=net_tao_flow_7d_tao>7D net inflow</option><option value=price_change_7d_percent>7D return</option><option value=volume_24h_tao>24h volume</option></select><select id=snint aria-label="Subnet candle interval"><option value=1d>1D · Daily</option><option value=1h>1H · Hourly</option><option value=1w>1W · Weekly</option><option value=list>Metrics only</option></select><button class=btn id=snf>Profiles only</button></div>
 <p class=tiny id=snstatus>Loading TAO.com market data…</p><p class=tiny>Hypothetical 2R plans use the prior ten bars and the most recent closed candle. UTC dates show candle opens. Prices in TAO per alpha. Short scenarios illustrate downside risk. Availability and fills are unverified.</p><div class=market id=snlist></div><button class="btn space" id=moreSN>Show more subnets</button><p class=foot>Protocol emissions and trading flows are separate from sales. Alpha carries no assumed claim on earnings. Review slippage, registration changes and TAO exposure. Research only. <a href="https://docs.tao.com/data/">Data by TAO.com</a></p></section>`
 let shown=6,only=false,status='Connecting to TAO.com'
 all=[]
 function draw(){
 const query=$('snq').value.toLowerCase().trim(),k=$('sns').value
 const rows=all.filter(r=>(!only||note(r))&&('sn'+r.netuid+' '+r.name+' '+(note(r)?.[1]||'')).toLowerCase().includes(query))
 .sort((a,b)=>k==='profile'?Number(!!note(b))-Number(!!note(a))||a.netuid-b.netuid:(asNum(b[k])??-Infinity)-(asNum(a[k])??-Infinity))
 const charts=$('snint').value!=='list',visible=charts?rows.slice(0,shown):rows
 $('moreSN').hidden=visible.length>=rows.length
 $('snstatus').textContent=visible.length+' shown · '+rows.length+' of '+all.length+' subnets · '+status
 $('snlist').innerHTML=visible.map(r=>`<button class="panel idea" onclick="snOpen(${r.netuid})"><div class=bar><span class=flex><span class=coin>SN${r.netuid}</span><strong>${esc(r.name)}</strong></span><span class=tiny>${note(r)?.[1]||'Market data'}</span></div>${charts&&r.updated_at?'<div data-study="'+r.netuid+'"><p>Loading closed candles…</p></div>':''}<div class=book><div><small>TAO / α</small><b>${px(r.price_tao)}</b></div>${['24h','7d','30d'].map(t=>'<div><small>'+t+'</small>'+chg(asNum(r['price_change_'+t+'_percent']))+'</div>').join('')}</div><div class=tags><span>7d flow τ ${value(r.net_tao_flow_7d_tao,1)}</span><span>24h vol τ ${value(r.volume_24h_tao,1)}</span><span>${note(r)?'Thesis + chart':'Chart'} ↗</span></div></button>`).join('')||(all.length?'<p>No matching subnets.</p>':'')
 if(charts)fillCards()
 }
 $('moreSN').onclick=()=>{shown+=6;draw()}
 $('snq').oninput=$('sns').onchange=$('snint').onchange=()=>{shown=6;draw()}
 $('snf').onclick=()=>{only=!only;$('snf').textContent=only?'Show all':'Profiles only';draw()}
 draw()
 try{
 const {map,path}=await subnetDirectory(get,base)
 if(id!==seq||page!==7)return
 all=[...map.values()]
 const oldest=Math.min(...all.map(r=>Date.parse(r.updated_at)))
 status=(path?'Partial list · Refresh to retry · ':'')+'TAO.com · '+(Number.isFinite(oldest)?(Date.now()-oldest>3600000?'Delayed · ':'')+new Date(oldest).toISOString().slice(0,16).replace('T',' ')+' UTC':'Time unavailable')
 }catch{if(id!==seq||page!==7)return;all=Object.entries(profiles).map(([n,p])=>({netuid:+n,name:p[0]}));status='Market feed unavailable · Archived profiles from Dec 13, 2026 · Retry with Refresh'}
 if(id===seq&&page===7)draw()
 }
 function chart(a){
 const top=Math.max(...a.bars.map(b=>b[2])),bottom=Math.min(...a.bars.map(b=>b[3])),y=v=>146-(v-bottom)*132/(top-bottom||1),w=600/a.bars.length
 return `<svg class=snchart viewBox="0 0 600 160" role=img aria-label="TAO candles with prior support and resistance">${[a.low,a.high].map(v=>'<path stroke="#a4afbc" stroke-dasharray="4 5" d="M0 '+y(v)+'h600"/>').join('')}${a.bars.map(([,o,h,l,c],i)=>`<g stroke="${c>=o?'#40d2aa':'#ff787e'}" transform="translate(${(i+.5)*w},0)"><path d="M0 ${y(l)}V${y(h)}"/><path stroke-width="${w*.67}" d="M0 ${y(o)}V${y(c)+(o===c?1:0)}"/></g>`).join('')}</svg>`
 }
 const facts=items=>'<div class=snfacts>'+items.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'
 window.snOpen=async n=>{
 const r=all.find(x=>x.netuid===n),p=note(r)
 panel('SN'+n+' · '+esc(r.name),`<div class=copy><div class=tiny>TAO units · ${esc(r.updated_at||'Archived profile only')}</div>
 ${facts([['Price / α',px(r.price_tao)],['Market cap',value(r.market_cap_tao)],['Fully diluted',value(r.fdv_tao)],['24h emissions',value(r.emissions_24h_tao)],['24h volume',value(r.volume_24h_tao)],['7d net flow',value(r.net_tao_flow_7d_tao)]])}
 <div id=snread class="panel pad"></div><h2>Hourly setup · Higher frames</h2><div id=snh>Checking hourly candles…</div><div id=snd>Loading daily candles…</div><div id=snw>Loading weekly candles…</div>
 <h2>${p?p[1]:'Business model pending review'}</h2>${p?`<p>${p[2]}</p><b>What would weaken the thesis?</b><p>${p[3]}</p><small>Reviewed Dec 13, 2026 · </small>${link(p[4],'Research source ↗')}`:'<p>Identify a paying buyer, a repeatable service and the cost per delivery before relying on a price signal.</p>'}
 <p>External revenue and margins remain unverified here. Check whether customer payments create demand for alpha and whether the service can survive lower emissions. No equity valuation or automatic orders.</p>${link('https://bittensor.ai/subnets/'+n,'Check subnet history ↗')}</div>`)
 const read=$('snread'),studies={},hr=$('snh')
 hourStudy(n,Math.floor(Date.now()/3600000)*3600000,true).then(html=>hr.innerHTML=html).catch(()=>hr.textContent='Hourly history unavailable. Check the daily and weekly views below.')
 read.textContent='Comparing daily and weekly signals…'
 const now=Date.now(),mid=Math.floor(now/day)*day
 for(const [key,label,step,end] of [['1d','Daily',day,mid],['1w','Weekly',7*day,mid-((new Date(mid).getUTCDay()+6)%7)*day]]){
 const el=$(key==='1d'?'snd':'snw')
 ;(async()=>{
 try{
 if(!r.updated_at)throw Error()
 const a=await historyFor(n,key,step,end)
 studies[label]=a
 el.innerHTML=`<h2>${label} · ${a.signal}</h2>${chart(a)}<small>${date(a.bars[0][0])} – ${date(a.time)} · UTC bar opens · Closed candles only</small>${facts([['Close',px(a.c)],['EMA 20',px(a.ema)],['Prior 20 low',px(a.low)],['Prior 20 high',px(a.high)]])}
 <p>${a.c>a.high?'Watch for a retest of '+px(a.high)+'. A close back below it invalidates the breakout.':a.c<a.low?'Support broke. Wait for a close back above '+px(a.low)+' before considering a recovery.':'Watch for a sweep and reclaim of '+px(a.low)+'. A subsequent close below that level invalidates the recovery. Resistance sits at '+px(a.high)+'.'}</p><h3>Conditional 2R scenario · TAO</h3>${tokenView(a.bars,key.toUpperCase(),'SN'+n,'TAO')}`
 }catch{el.textContent=label+' chart unavailable · Requires 21 consecutive recent closed candles.'}
 finally{
 if(!studies[label])read.textContent='Two-timeframe comparison unavailable.'
 if(studies.Daily&&studies.Weekly){
 const {Daily:d,Weekly:w}=studies
 const bias=b=>b.signal==='Possible spring'?1:b.signal==='Failed breakout'?-1:Math.sign(b.c-b.ema)
 const agree=bias(d)*bias(w)
 read.textContent=(agree<0?'Mixed signals':agree===0?'Neutral':bias(d)>0?'Bullish alignment':'Bearish alignment')+' · Daily '+d.signal.toLowerCase()+' / weekly '+w.signal.toLowerCase()+'. Direction uses the close vs EMA 20, with spring and failed breakout reversals taking precedence.'
 }
 }
 })()
 }
 }
})()
