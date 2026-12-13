const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const compact=n=>n==null?'—':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:2}).format(n)
const asNum=n=>n==null||n===''||!Number.isFinite(Number(n))?null:Number(n)
const chg=n=>n==null?'—':'<span class="'+color(n)+'">'+pct(n)+'</span>'
const cleanID=n=>typeof n==='string'&&/^[A-Za-z0-9_:.-]{1,180}$/.test(n)&&!n.includes('..')
const gt='https://api.geckoterminal.com/api/v2'
let pools=[],dexSeq=0,dexFetched='',dexOrigin='',poolTab=0
async function gecko(path){
 const r=await fetch(gt+path,{signal:AbortSignal.timeout(12000),credentials:'omit'})
 if(!r.ok)throw Error(r.status===429?'Provider rate limit reached. Try again in a minute.':'Pool data is temporarily unavailable.')
 return r.json()
}
function normPool(v){
 let a=v.attributes||{},chain=v.id?.split('_')[0],id=a.address,base=v.relationships?.base_token?.data?.id?.slice(chain?.length+1),quote=v.relationships?.quote_token?.data?.id?.slice(chain?.length+1)
 if(![chain,id,base].every(cleanID))return
 let liq=asNum(a.reserve_in_usd),volume=asNum(a.volume_usd?.h24),hour=asNum(a.price_change_percentage?.h1),day=asNum(a.price_change_percentage?.h24),six=asNum(a.price_change_percentage?.h6),cap=asNum(a.market_cap_usd),fdv=asNum(a.fdv_usd),age=Math.floor((Date.now()-Date.parse(a.pool_created_at))/86400000),tr=a.transactions?.h24||{},buys=asNum(tr.buys),sells=asNum(tr.sells),ratio=cap>0&&fdv>0?fdv/cap:null
 let checks=[['Pool liquidity ≥ $250K',liq>=250000],['24h volume ≥ $50K',volume>=50000],['Pool age ≥ 30 days',age>=30],['FDV / market cap between 1 and 2',ratio>=1&&ratio<=2],['1h and 6h momentum positive',hour>0&&six>0],['24h change between 0% and 25%',day>0&&day<=25]]
 return {id,base,quote,chain,name:a.name||'Unnamed pool',dex:v.relationships?.dex?.data?.id,liq,volume,hour,six,day,cap,fdv,age,buys,sells,ratio,checks,price:asNum(a.base_token_price_usd),score:checks.filter(c=>c[1]).length,url:'https://www.geckoterminal.com/'+chain+'/pools/'+id}
}
function dex(){
 $('app').innerHTML=`<div class="bar hero"><div><h1>Onchain markets</h1><p>Explore token pools across GeckoTerminal networks. No wallet required.</p></div>${link('https://www.geckoterminal.com/','Data by GeckoTerminal')}</div>
 <form onsubmit="event.preventDefault();scan()" class="panel pad"><div class="flex wrap"><input maxlength=150 id=contract style="flex:2;min-width:185px;margin:0" placeholder="Token address, pool address or symbol" aria-label="Search contracts"><input id=network maxlength=40 placeholder="Chain ID or blank" aria-label="Network slug" style="width:170px;margin:0"><button class="btn cta">Scan pools</button></div>
 <div class="filters space">${['All networks','base','robinhood','eth','solana','arbitrum','bsc','polygon_pos','avax','optimism'].map((n,i)=>`<button type=button onclick="networkPick('${i?n:''}')">${n}</button>`).join('')}</div>
 <small>Blank search loads a trending sample. Enter a GeckoTerminal network slug and an exact token address for its pools. Searches go to the data provider.</small></form>
 <section class="panel pad space"><div class=bar><h2>Contract research</h2><button class="btn cta" onclick="inspectTyped()">Analyze token above</button></div><p>Enter a token address and network, or explore a case study. Holder and code coverage varies on eth, base, arbitrum, optimism and polygon_pos.</p><div class="flex wrap"><button class=btn onclick="inspectToken('eth',crv)">Curve · CRV</button><button class=btn onclick="inspectToken('eth',frax)">Frax · formerly FXS</button><button class=btn onclick="moshNote()">MOSH · research notes</button></div></section>
 <div class=controls><span id=scanstatus role=status class=dim></span><div class="flex wrap"><select aria-label="Rank pools" id=rank onchange="dexTable()"><option>Most checks</option><option>Liquidity</option><option>Volume</option><option>24h gain</option></select><label><input type=checkbox style="width:auto" id=depth onchange="dexTable()"> $250K+ liquidity</label><button class=btn onclick="scan()">Refresh</button></div></div>
 <div id=pools></div><section class="panel pad note"><h3>How to interpret the checks</h3><p>Each point is one research filter. Unknown data earns zero points. A high count can still include a fraudulent token, wash trading or removable liquidity. Confirm the network and exact contract independently. Inspect token distribution, unlocks, admin permissions, audited code, fees and actual revenue before considering exposure.</p><small>Only returned pools are ranked. Contracts without trading pairs, unsupported chains and pools outside the provider’s page are excluded. This is market analysis, not a smart contract audit.</small></section>`
 scan()
}
function networkPick(n){$('network').value=n;$('contract').value='';scan()}
async function scan(){
 const seq=++dexSeq,net=$('network').value.trim().toLowerCase(),term=$('contract').value.trim()
 const status=$('scanstatus')
 if(net&&!/^[a-z0-9_-]{1,40}$/.test(net)){status.textContent='Use a valid network slug.';return}
 const exact=term.length>=28&&cleanID(term),path=term?net&&exact?'/networks/'+net+'/tokens/'+encodeURIComponent(term)+'/pools':'/search/pools?query='+encodeURIComponent(term)+(net?'&network='+net:''):'/networks/'+(net?net+'/':'')+'trending_pools'
 status.textContent='Fetching recent pools…';$('pools').innerHTML='';pools=[]
 try{
 let res=await gecko(path)
 if(seq!==dexSeq||page!==6)return
 const unique=new Map()
 for(let raw of res.data){let a=normPool(raw);if(!a||net&&a.chain!==net)continue
 const eq=id=>/^0x[0-9a-f]+$/i.test(term)?term.toLowerCase()===id?.toLowerCase():term===id
 if(exact&&!eq(a.base)&&!eq(a.id)&&!eq(a.quote))continue
 unique.set(a.chain+'_'+a.id,a)}
 pools=[...unique.values()];dexFetched=new Date().toLocaleTimeString();dexOrigin=term?'Search':'Trending';dexTable()
 }catch(e){if(seq!==dexSeq||page!==6)return
 status.textContent=e.message.includes('rate limit')?e.message:'Live scan unavailable. No cached prices shown.'
 $('pools').innerHTML='<div class="panel pad note"><h3>Continue at the data source</h3><p>Try a different chain, check the token address or retry after a minute.</p><div class="flex wrap">'+link('https://www.geckoterminal.com/'+(net||''),'GeckoTerminal')+link('https://dexscreener.com/search?q='+encodeURIComponent(term||net||'WETH'),'DEX Screener')+'</div></div>'}
}
function dexTable(){
 if(dexSeq&&dexFetched){
 let k=['score','liq','volume','day'][$('rank').selectedIndex],idx=pools.map((a,i)=>i).filter(i=>!$('depth').checked||pools[i].liq>=250000).sort((a,b)=>(pools[b][k]??-Infinity)-(pools[a][k]??-Infinity)||pools[b].liq-pools[a].liq)
 $('scanstatus').textContent=dexOrigin+' · '+idx.length+' of '+pools.length+' pools · fetched '+dexFetched
 $('pools').innerHTML=idx.length?`<div class="market sn space" id=poolcards>${idx.slice(0,3).map(i=>`<button class="panel idea" onclick="poolDetail(${i})"><strong>${esc(pools[i].name)}</strong><div class=dim>${esc(pools[i].chain)} · Base token in USD · ${compact(pools[i].liq)} liquidity</div><div id="price${i}"><p>Loading hourly chart…</p></div></button>`).join('')}</div><p class=foot>Hourly scenarios for the first three pools in this ranking. Borrowing, liquidity and execution are unverified. Select any pool for details.</p><div class="panel table"><table><thead><tr><th>Pool / network</th><th>Checks</th><th>Price USD</th><th>Liquidity</th><th>24h volume</th><th>1h</th><th>6h</th><th>24h</th><th>FDV</th><th>Age</th></tr></thead><tbody>${idx.map(i=>{let a=pools[i];return `<tr><td><button class=link onclick="poolDetail(${i})">${esc(a.name)}</button><br><small>${esc(a.chain)} · ${esc(a.dex)} · ${esc(a.id.slice(0,6))}…${esc(a.id.slice(-4))}</small></td><td>${a.score}/6</td><td>${a.price==null?'—':a.price.toPrecision(5)}</td><td>${compact(a.liq)}</td><td>${compact(a.volume)}</td><td>${chg(a.hour)}</td><td>${chg(a.six)}</td><td>${chg(a.day)}</td><td>${compact(a.fdv)}</td><td>${a.age>=0?a.age+'d':'—'}</td></tr>`}).join('')}</tbody></table></div>`:'<p>No matching pools in this result. Check the address or clear the liquidity filter.</p>'
 for(const i of idx.slice(0,3)){
 const node=$('price'+i)
 poolBars(pools[i]).then(r=>{node.innerHTML=tokenView(r.map(([t,...v])=>[t*1000,...v]),'1H','DEX pool','USD')+structureView(pools[i].context)}).catch(()=>{node.textContent='Hourly chart unavailable. Select for pool details.'})
 }
 }}
async function poolBars(a){
 if(a.recent&&Date.now()-a.recent.at(-1)[0]*1000<7200000)return a.recent
 const {rows:r,context}=await poolContext(a.chain,a.id,gecko)
 a.context=context;a.recent=r
 return r
}
async function poolDetail(i){
 const a=pools[i],req=++poolTab
 track('pool','DEX')
 panel(esc(a.name),`<small>${esc(a.chain)} · ${esc(a.dex)} · ${a.score}/6 checks · fetched ${dexFetched}</small>
 <div class="flex wrap space">${Object.hasOwn(networks,a.chain)?[a.base,a.quote].map((x,i)=>evmAddress(x)?`<button class="btn cta" onclick="inspectToken('${a.chain}','${x}')">Analyze ${i?'quote':'base'} token</button>`:'').join(''):'Holder and contract coverage unavailable for this chain.'}</div><div class="panel pad space" style="overflow-wrap:anywhere"><small>Base token</small><div class=mono>${esc(a.base)}</div><small>Quote token</small><div class=mono>${esc(a.quote)}</div><small>Pool</small><div class=mono>${esc(a.id)}</div></div><div id=ohlc class=space>Loading completed hourly candles…</div>
 <h3 class=space>Market structure</h3>${fact('Liquidity / 24h volume',compact(a.liq)+' / '+compact(a.volume))}${fact('Market cap / FDV',compact(a.cap)+' / '+compact(a.fdv))}${fact('24h buys / sells',(a.buys??'—')+' / '+(a.sells??'—'))}${fact('1h / 6h / 24h',chg(a.hour)+' / '+chg(a.six)+' / '+chg(a.day))}
 <h3 class=space>Research checks</h3>${a.checks.map(([label,ok])=>fact(label,ok?'Pass':'Unmet or unknown')).join('')}
 <p>Pool age is not token age. FDV can overstate supply risk and volume can be manipulated. Verify the exact address and protocol economics independently.</p>${link(a.url,'Inspect pool on GeckoTerminal')}`)
 try{
 const r=await poolBars(a)
 if(req!==poolTab||!$('ohlc'))return
 let low=Math.min(...r.slice(0,-1).map(v=>v[3])),high=Math.max(...r.slice(0,-1).map(v=>v[2])),[,o,h,l,c]=r.at(-1)
 if(!(high>low))throw Error()
 let state=c>high?'Breakout. Watch for a retest holding above the prior high.':c<low?'Breakdown. A recovery above the previous floor would weaken the bearish case.':l<low&&c>low?'Support reclaimed. A break below the sweep low would invalidate the reversal.':h>high?'Failed breakout. Buyers need to recover the range high.':'Inside the range. Wait for a close outside and a retest.'
 let min=Math.min(low,l),max=Math.max(high,h),y=n=>8+99*(max-n)/(max-min)
 $('ohlc').innerHTML=structureView(a.context,true)+'<h3>Hourly base-token price · USD</h3>'+timeLabel(r.map(v=>[v[0]*1000]),'1H',true)+'<svg viewBox="0 0 400 116" style="width:100%">'+[low,high].map(v=>'<path stroke="#98a6b4" stroke-dasharray="3 4" d="M0 '+y(v)+'H400"/>').join('')+r.map(([,o,h,l,c],j)=>'<path stroke="'+(c>=o?'#40d2aa':'#ff787e')+'" d="M'+(j*16+8)+' '+y(h)+'V'+y(l)+'"/><rect x="'+(j*16+3)+'" width="10" y="'+y(Math.max(o,c))+'" height="'+Math.max(1,Math.abs(y(o)-y(c)))+'" fill="'+(c>=o?'#40d2aa':'#ff787e')+'"/>').join('')+'</svg>'+fact('Previous 24 hours',low.toPrecision(5)+' – '+high.toPrecision(5))+'<p>'+state+'</p><h3>Hypothetical 2R scenario · USD</h3>'+tokenView(r.map(([t,...v])=>[t*1000,...v]),'1H','DEX pool','USD')+'<p>Uses the prior ten hourly candles. No assumption of borrow availability, liquidity or executable fills.</p>'
 }catch{if(req===poolTab&&$('ohlc'))$('ohlc').textContent='Hourly signal unavailable. Requires 25 recent, consecutive closed candles.'}
}

function inspectTyped(){
 const chain=$('network').value.trim().toLowerCase(),address=$('contract').value.trim()
 if(!Object.hasOwn(networks,chain)||!evmAddress(address))return $('scanstatus').textContent='Choose eth, base, arbitrum, optimism or polygon_pos and enter the full token address for contract research.'
 inspectToken(chain,address)
}
async function inspectToken(chain,address){
 if(!Object.hasOwn(networks,chain)||!evmAddress(address))return
 panel('Contract research','<div id=report class=note>Checking the token, holder balances, contract interface and trading venues…</div>')
 const out=$('report'),id=address.toLowerCase()
 let a
 try{
 const r=await fetch('/api/v1/contract?chain='+chain+'&address='+id)
 if(!r.ok)throw Error()
 a=await r.json()
 }catch{try{a=(await (await fetch('/contracts.json')).json())[chain==='eth'?id:'']}catch{}}
 if(!out.isConnected)return
 if(!a){out.textContent='Contract lookup unavailable. Verify the chain and token address.';return}
 const p=a.profile,fmtPct=x=>x==null?'Unknown':x.toFixed(2)+'%',short=x=>x.slice(0,7)+'…'+x.slice(-5)
 const top=a.markets[0],share=top?100*top.liquidity/a.observedLiquidity:null
 const read=x=>link(a.explorer+x+'#readContract','Read contract ↗')
 out.innerHTML=`<div class=tags><span>${esc(chain)}</span><span>${a.snapshot?'Saved snapshot':'Fetched'} · ${esc(a.fetched.slice(0,16).replace('T',' '))} UTC</span></div>
 <h2>${esc(p?.name||a.symbol||'Unclassified token')}</h2><p style="overflow-wrap:anywhere">${id}</p>
 <div class="flex wrap">${read(id)}${link(a.blockscout+'?tab=holders','Holder explorer ↗')}${link(a.explorer+id+'#code','Source code ↗')}</div>
 <h3>How does the token benefit?</h3>
 ${p?`<p>${esc(p.mechanism)}</p><p>${esc(p.test)}</p>${link(p.docs,'Protocol documentation ↗')}${Object.entries(p.related).map(([k,v])=>fact(k,link(a.explorer+v+'#readContract',short(v)+' ↗'))).join('')}`:'<p>Economic rights unverified. A symbol cannot establish a link to a business. For a community token with no claim on cash flow, focus on liquidity, distribution and issuance. For protocol tokens, trace the fee recipient and eligibility rules first.</p>'}
 <h3>Exit liquidity</h3>
 ${fact('Reported reserves · '+a.observedPools+' pools',compact(a.observedLiquidity))}${fact('Largest share of sample',fmtPct(share))}
 ${top?`<p>If the deepest sampled pool disappeared, ${compact(Math.max(0,a.observedLiquidity-top.liquidity))} of reported reserves would remain in this sample. Concentrated liquidity can sit outside the current range. These are total pool values, not a sell quote.</p>`:'<p>No priced pools returned. Liquidity is unknown.</p>'}
 ${a.markets.map(m=>fact(link(a.dex+m.pool,esc(m.venue+' · '+m.pair)),compact(m.liquidity)+' · '+compact(m.volume)+' vol / 24h')).join('')}
 <h3>Supply and control</h3>
 ${fact('Chain supply',a.supply?.toLocaleString('en-US',{maximumFractionDigits:3})||'Unknown')}${fact('Holder addresses',esc(a.holders??'Unknown'))}${fact('Top ten / chain supply',fmtPct(a.top10))}
 <p>Contracts can pool many users. Wallets can share one owner. Bridge balances can represent supply on other chains. A large address alone cannot prove insider control.</p>
 ${a.rows.map(h=>`<div style="margin:12px 0">${fact(link(a.explorer+h.address,short(h.address))+' '+esc(h.label||'')+(h.contract===true?' · contract':h.contract===false?' · wallet':''),fmtPct(h.percent))}<div style="height:4px;background:#26323b"><div style="height:100%;width:${Math.min(100,h.percent||0)}%;background:${h.contract?'#80aff6':'#bfed85'}"></div></div></div>`).join('')}
 <h3>Contract mechanics</h3>${fact('Explorer source verification',a.verified===true?'Verified':a.verified===false?'Unverified':'Unknown')}${fact('Proxy type',esc(a.proxy||'Undetermined'))}
 ${(a.implementations||[]).map(x=>link(a.explorer+x+'#code','Implementation '+short(x))).join('')}
 <p>Control functions found in the public interface</p><div class=tags>${a.controls.map(k=>'<span>'+esc(k)+'</span>').join('')||'No matches or no interface available'}</div>
 <p>${/mint/i.test(a.controls.join())?'Minting can dilute supply. Inspect the minter and any caps. ':''}${/set|upgrade|grant/i.test(a.controls.join())?'Check which governance or admin account can change parameters. ':''}Function names alone do not establish permissions. A verified source or an empty list does not establish safety.</p>
 <details><summary>Inspect read methods (${a.reads.length})</summary><p style="overflow-wrap:anywhere">${a.reads.map(esc).join(' · ')}</p>${read(id)}<p>Use read methods to check supply, ownership or the minter where available. No signing is required.</p></details>
 <h3>Margin of safety · scenario only</h3>
 <p>Value withheld. There is no verified recurring cash flow per token here. This sensitivity test capitalizes sustainable distributions to eligible holders after dilution and costs. Exclude depositor assets, trading volume and token subsidies. Use consistent USD and supply periods.</p>
 <div class="flex wrap"><label>Annual net payout ($)<input type=number min=0 id=netPay placeholder="Evidence required"></label><label>Eligible units<input type=number min=0 id=eligible placeholder="Same claim basis"></label><label>Required return (%)<input type=number min=0 id=hurdle placeholder="Your assumption"></label><label>Safety discount (%)<input type=number min=0 max=100 id=discount placeholder="Your assumption"></label></div>
 <p id=scenario aria-live=polite></p><small>Illustrative zero-growth model. A lock-dependent payout per voting unit is not a price target for a liquid token. Data from Blockscout and DEX Screener may differ in timing. No automated audit or execution.</small>`
 out.oninput=()=>{
 const [n,u,r,d]=['netPay','eligible','hurdle','discount'].map(k=>$(k).valueAsNumber)
 const v=n/u*100/r
 $('scenario').textContent=n>=0&&u>0&&r>0&&d>=0&&d<=100&&Number.isFinite(v)?'Per eligible unit · $'+v.toPrecision(5)+' capitalized · $'+(v*(1-d/100)).toPrecision(5)+' discounted · $'+(v*.5*(1-d/100)).toPrecision(5)+' if payouts halve':'Complete all four assumptions to test the scenario.'
 }
}
function moshNote(){
 panel('MOSH · Unmatched contract',`<h2>What would make the token valuable?</h2><p>MOSH Exchange describes a Robinhood Chain exchange where lockers vote on which pools receive emissions and voters may collect fees. This description has not been tied to a verified token address here.</p><p>Follow the flow from swap fees to the voter rewards contract. Compare realized fees against emissions, check who holds the liquidity position, and verify who can change the minter. A high token-denominated yield can coexist with falling ownership per token.</p><p>Do not infer an earnings share for ordinary holders. Valuation withheld pending full address and contract verification.</p>${link('https://mosh.exchange/docs','Project claims ↗')}`)
}
