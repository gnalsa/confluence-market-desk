let feed,group='All',q='',sort='Featured',current
const sheet=$('sheet'),num=v=>v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),direction=a=>a.side>0?'Long':'Short',themes={NQ:'#2457b8',ES:'#b6354d',BTC:'#e48f18',ETH:'#5a66b7',GC:'#9f7226',CL:'#55566b',ZN:'#196574',NVDA:'#56881a',YM:'#653c9c',ZEC:'#ad7a25',TSLA:'#b53a41',SPCX:'#24456d',AMD:'#963633',ANT:'#b26449'}
const icon=a=>`<span class=coin style="background:${themes[a.symbol]||'#375472'}">${({BTC:'₿',ETH:'◆',GC:'Au',CL:'WTI',ZN:'10Y',ZEC:'ⓩ',NVDA:'NV',GOOGL:'G',TSLA:'T',SPCX:'X'})[a.symbol]||a.symbol}</span>`
const tvLink=a=>'https://www.tradingview.com/chart/?symbol='+encodeURIComponent(a.tv)
const link=(url,name,c='')=>`<a class="btn ${c}" target="_blank" rel="noopener noreferrer" href="${url}">${name}</a>`
function nav(n){
 $('episode')?.pause()
 page=n
 if(n===6)history.replaceState(null,'','#dex');else if(location.hash==='#dex')history.replaceState(null,'',location.pathname);if(n!==8&&(n===7||location.hash==='#subnets'||location.hash.startsWith('#social')))history.replaceState(null,'',location.pathname+location.search+(n===7?'#subnets':''))
 document.querySelector('header small').textContent=n===7?'Bittensor · TAO':'Global markets · USD'
 $('nav').innerHTML=['Marketplace','Equity desk','Screener','Research','Track record','Methodology','DEX pools','Subnets','Social Feed'].map((v,i)=>'<button class="'+(i===n?'active':'')+'" onclick="nav('+i+')">'+v+'</button>').join('')
 $('nav').children[0].after($('nav').lastElementChild)
 track('page',['Marketplace','Equity','Screener','Research','Record','Method','DEX','Subnets','Social'][n]);if(n===8)social();if(n===7)subnets();if(n===6)dex();if(n===0)market()
 if(n===1)desk()
 if(n===2)screenList()
 if(n===3)research()
 if(n===4)record(false)
 if(n===5){method();$('app').insertAdjacentHTML('afterbegin',rules())}
 window.scrollTo(0,0)
}
function rules(){return `<section class="panel pad copy note"><h1>Marketplace rules</h1><p>The market board is a dated research edition. TradingView loads newer provider data on demand and may be delayed. Continuous futures and crypto pairs can differ from the reference contract or venue. Bond futures are approximate decimal quotes. Always check the active contract, expiry and tick size.</p><p>Range v1 uses up to ten preceding sessions. A close below the floor favors a short. A sweep and recovery of the floor, a close above the ceiling, or a positive candle inside the range favors a long. Other candles favor shorts. Require a later close beyond the signal high or low. On a subsequent bar, watch the midpoint between the signal close and trigger for a retest. The opposite extreme is the stop. The projected target is two risk units, not a probability estimate.</p><p>Six equity plans from Dec 11 use discretionary levels instead. Fundamental context is separate from each technical rule. Featured order is editorial. Ratios are per unit and exclude trading costs. No creator is represented as endorsing any trade.</p><p>Replay uses only earlier candles to form a signal. An invalidation before confirmation cancels it. If the target comes before entry, the idea is missed. Uncertain same-bar sequences are marked ambiguous. No intraday fill, gap loss or performance is assumed. Rolling series can cross futures rolls. Confirm contract continuity before drawing conclusions.</p></section>`}
let viewInterval='1D'
function chart(a,view=a.interval||'1D'){
 let original=a.bars.slice(-26),grouped=view==='1W'&&!a.interval
 let bars=grouped?weeklyView(original):original,min=Math.min(a.target,a.stop,...bars.map(r=>r[3])),max=Math.max(a.target,a.stop,...bars.map(r=>r[2])),y=n=>9+126*(max-n)/(max-min),w=253/bars.length,u=y(a.entry),v=y(a.target),z=y(a.stop)
 const crypto=a.group==='Crypto'
 const days=grouped&&crypto?original.filter(([date])=>Date.parse(date)>=bars.at(-1)[5]).length:0
 const coverage=days&&days<7?'Partial final week · '+days+' of 7 days':'Edge weeks may be partial'
 return timeLabel(original,view,a.utc||crypto)+(grouped?'<div class=tiny>Weekly view · '+coverage+' · Daily plan</div>':'')+`<svg class=rangechart viewBox="0 0 380 153" role="img" aria-label="${esc(a.symbol)} ${view} candles with green reward and red risk projection"><path d="M0 15H380M0 53H380M0 91H380M0 129H380M50 0V144M122 0V144M194 0V144M266 0V144M338 0V144" stroke="#253039" stroke-width=".7"/>${bars.map(([d,o,h,l,c],i)=>{let col=c>=o?'#3ac9a2':'#ef6976',cx=(i+.5)*w;return `<g fill="${col}"><title>${d} · O ${o} H ${h} L ${l} C ${c}</title><path d="M${cx} ${y(h)}V${y(l)}" stroke="${col}"/><rect x="${cx-Math.min(12,w*.32)}" width="${Math.min(24,w*.64)}" y="${Math.min(y(o),y(c))}" height="${Math.max(1,Math.abs(y(o)-y(c)))}"/></g>`}).join('')}<path d="M0 ${y(a.close)}H258" stroke="#818d96" stroke-dasharray="3 3"/>${[[v,'#42d4ac'],[z,'#fa6876']].map(([k,c])=>`<rect x="258" y="${Math.min(k,u)}" width="120" height="${Math.abs(k-u)}" fill="${c}" opacity=".24"/><path d="M258 ${k}H378" stroke="${c}"/>`).join('')}<path d="M258 ${u}H378" stroke="#d6e3eb" stroke-dasharray="4 2"/><text x="318" y="${Math.min(136,Math.max(15,(u+v)/2+4))}" text-anchor="middle" fill="#b4ffdf" font-size="12" font-weight="bold">${fmt(a.rr)}R</text></svg>`
}
function book(a){return '<div class=book>'+[['Entry',a.entry,''],['Stop',a.stop,'down'],['Target',a.target,'up']].map(([k,v,c])=>`<div><small>${k}</small><b class="${c}">${num(v)}</b></div>`).join('')+'</div>'}
function reviewDates(){
 const {through,cryptoThrough}=feed.sources.followUp
 return cryptoThrough?'Stocks through '+through+' · Crypto through '+cryptoThrough+' UTC':'Through '+through
}
function followLabel(symbol){
 const result=feed.followUp?.find(x=>x.symbol===symbol)
 if(!result)return ''
 const tone=result.status==='Invalidated'?'down':'dim'
 const bar=result.status==='On hold'?null:feed.sources.followUp.bars?.[symbol]?.at(-1)
 const event=result.resolved||result.entered||result.confirmed
 const when=event&&result.status!=='On hold'?(result.status==='Open'?' since ':' on ')+event:''
 const close=bar?'<br>Reviewed close '+num(bar[4])+' · '+bar[0]:''
 return `<div class="${tone}"><small>${result.status}${when}${close}</small></div>`
}
function market(){
$('app').innerHTML=`<div class="bar hero"><div><h1>Trade ideas</h1><p>Daily setups · ${feed.asOf} close · ${feed.cards.length} markets</p></div><div class=flex><button class="btn cta" onclick="nav(8)">Social Feed</button><a href="/agents" class=btn>Agents</a><button class=btn onclick="live()">Market charts</button><button class="btn cta" onclick="nav(6)">DEX pools</button><button class=btn onclick="nav(7)">Subnets</button></div></div>${feed.followUp?`<div class="panel pad note"><b>Partial review · ${reviewDates()}</b><p>The ticker, card headers and setup levels use the ${feed.asOf} close. Dated statuses show the latest reviewed close. Futures are on hold for contract verification.</p><button class=btn onclick="nav(4)">Review published plans</button></div>`:''}<div class=tape>${feed.cards.slice(0,6).map(a=>`<button onclick="openIdea('${a.symbol}')">${a.symbol}<b>${num(a.close)}</b><span class=${color(a.change)}>${pct(a.change)}</span></button>`).join('')}</div><div class=controls><div class=filters id=groups></div><div class=flex><select id=intervalChoice aria-label="Candle interval" onchange="viewInterval=this.value;paint()"><option value="1D">1D · Daily</option><option value="1W">1W · Weekly</option></select><input type=search id=query aria-label="Find a market" placeholder="Search markets" oninput="q=this.value;paint()"><select id=order aria-label="Sort ideas" onchange="sort=this.value;paint()"><option>Featured</option><option>Highest R</option><option>Largest move</option><option>Long only</option><option>Short only</option></select></div></div><div id=cards class=market></div><p class=foot>Conditional research as of ${feed.asOf}. Prices and market access vary by venue. Verify the current chart and any invalidation before acting. <a href="ideas.json">Agent feed · JSON</a> · <a href="source.zip" download>Source archive</a></p>`
$('intervalChoice').value=viewInterval;$('query').value=q;$('order').value=sort;paint()
}
function paint(){
$('groups').innerHTML=['All','Indices','Stocks','Crypto','Bonds','Commodities'].map(k=>`<button class="${k===group?'selected':''}" onclick="group='${k}';paint()">${k}</button>`).join('')+'<button onclick="nav(7)">Bittensor</button><button onclick="nav(6)">DEX pools</button>'
let list=feed.cards.filter(a=>(group==='All'||a.group===group)&&(a.symbol+' '+a.name).toLowerCase().includes(q.trim().toLowerCase())&&(!sort.includes('only')||sort.startsWith(direction(a))))
if(sort==='Highest R')list.sort((a,b)=>b.rr-a.rr)
if(sort==='Largest move')list.sort((a,b)=>Math.abs(b.change)-Math.abs(a.change))
$('cards').innerHTML=list.map(a=>`<button class="panel idea" onclick="openIdea('${a.symbol}')"><div class=bar><div class=flex>${icon(a)}<div><strong>${a.symbol}</strong><div class=dim>${a.name}</div></div></div><div class=right><b style="font-size:17px">${num(a.close)}</b><div class=${color(a.change)}>${pct(a.change)}</div></div></div><div class=tags><span class=${direction(a).toLowerCase()}>${direction(a)}</span><span>${a.setup}</span><span>${fmt(a.rr)}R</span></div>${chart(a,viewInterval)}${book(a)}${followLabel(a.symbol)}</button>`).join('')||'<p>No matching setups. Try another market or filter.</p>'
}
function panel(title,html){sheet.innerHTML=`<div class="top bar"><h2>${title}</h2><button class=close aria-label="Close" onclick="sheet.close()">×</button></div><div class=pad>${html}</div>`;if(!sheet.open)sheet.showModal();sheet.scrollTop=0}
function live(sym='NQ'){track('chart',sym);
let a=feed.cards.find(d=>d.symbol===sym)
panel('TradingView',`<div class="bar"><select aria-label="Choose symbol" onchange="live(this.value)">${feed.cards.map(v=>'<option '+(v===a?'selected':'')+' value="'+v.symbol+'">'+v.symbol+' · '+v.name+'</option>').join('')}</select>${link(tvLink(a),'Open in TradingView')}</div><div class="watch space" id=provider></div><small>Quotes may be delayed. Continuous futures and exchange pairs may differ from the plan. Use the position drawing tool to compare levels.</small><div class=space>${book(a)}</div><button class="btn space" onclick="openIdea('${sym}')">Review idea</button>`)
$('provider').className='space';tvStudy($('provider'),[sym],viewInterval)
}
function planContext(a,state){
 const status=state?.status
 const messages={
  'On hold':'Contract data is unverified. The original levels are shown for reference only.',
  Invalidated:'The stop level was reached before entry. A later recovery does not restart this plan.',
  Missed:'Price reached the target before a qualifying retest. No entry or gain was recorded.',
  Open:'The hypothetical entry was reached on '+state?.entered+'. The original stop and target remain under review.',
  Stopped:'The hypothetical stop was reached after entry.',
  Target:'The hypothetical target was reached after entry.',
  Ambiguous:'The daily range cannot establish the order of events. No outcome is assumed.'
 }
 if(status==='Ambiguous'&&state.entered&&state.entered<state.resolved){
  const bar=feed.sources.followUp?.bars?.[a.symbol]?.find(([date])=>date===state.resolved)
  if(bar&&bar[3]<=Math.min(a.stop,a.target)&&bar[2]>=Math.max(a.stop,a.target)){
   messages.Ambiguous='Unscored. The daily range of '+num(bar[3])+'–'+num(bar[2])+' reached both the stop and target after the hypothetical entry on '+state.entered+'. The candle cannot show which came first.'
  }
 }
 if(status && status!=='Waiting' && status!=='Confirmed'){
  return '<b>'+status+(state.resolved?' · '+state.resolved:'')+'</b><p>'+messages[status]+'</p><small>Original trigger '+num(a.trigger)+' · Projected reward '+fmt(a.rr)+'R</small>'
 }
 const condition=status==='Confirmed'?'Trigger '+num(a.trigger)+' confirmed on '+state.confirmed+'.':'Require a daily close '+(a.side===1?'above ':'below ')+num(a.trigger)+'.'
 return '<b>Conditional plan · '+fmt(a.rr)+'R</b><p>'+condition+' Wait for a later retest of '+num(a.entry)+'. Cancel if '+num(a.stop)+' breaks first. The projected target is '+num(a.target)+'.</p>'
}
function openIdea(sym){
const state=feed.followUp?.find(x=>x.symbol===sym)
const pending=!state||['Waiting','Confirmed'].includes(state.status)
track('idea',sym);let a=current=feed.cards.find(d=>d.symbol===sym),equity=a.group==='Stocks',crypto=a.group==='Crypto',spot=crypto||equity,broker=equity?['https://robinhood.com/us/en/stocks/'+sym+'/','Review on Robinhood']:crypto?['https://www.coinbase.com/price/'+a.name.toLowerCase(),'Review on Coinbase']:['https://robinhood.com/us/en/about/futures/','Robinhood futures guide']
let stock=data.find(d=>d.t===sym)
const updated=feed.followUp && feed.sources.followUp.metrics[sym]
panel(sym+' · '+a.name,`<div class=bar><span class="pill ${direction(a).toLowerCase()}">${direction(a)} · ${a.setup}</span><small>${feed.asOf} · ${a.venue}</small></div>${followLabel(sym)}<div id=ideaTV></div><h3>Dated setup · ${feed.asOf}</h3>${chart(a,viewInterval)}${book(a)}
<div class=feature>${planContext(a,state)}</div>
<h3>Fundamental context</h3><small>${updated?"Ratios · "+feed.sources.followUp.through:"Reference · "+feed.asOf}</small><p>${a.note}</p>${equity?['PS Ratio','Operating Margin','FCF Yield'].map(k=>fact(k==='PS Ratio'?'Price / sales':k,(updated||a.stats)[k]||'—')).join('')+fact('Graham buy level · Dec 11, 2026',stock?.g?cash(.8*stock.g):'Unavailable'):'<p class=dim>'+feed.sources.macro[0][2]+'</p>'}
${fact('Prior range',num(a.floor)+' – '+num(a.ceil))}
<div class="flex wrap space">${link(a.url,'Price evidence')}${equity?link('https://stockanalysis.com/stocks/'+sym.toLowerCase()+'/statistics/','Company ratios'):''}${plans[sym]?'<button class=btn onclick="sheet.close();t=\''+sym+'\';mode=0;nav(1)">Edit equity projection</button>':''}</div>
<div class="panel pad space"><h3>Review with a provider</h3>
${spot&&a.side===1&&!pending?'':spot&&a.side===1?'<p>Estimate a hypothetical cash purchase at the planned entry. No fees, spread or slippage included. A stop can fill at a worse price.</p><label>Budget in USD<input id=budget type=number min=0 step=.01 placeholder="Enter amount" oninput="sizePlan()"></label><div id=estimate></div>':'<p>'+(spot?'A spot purchase cannot implement a short. This link provides market information only.':'These are futures points, not cash prices. Check the specific contract, multiplier and margin. The guide does not prefill an order.')+'</p>'}
<div class="flex wrap space">${link(...broker,'cta')}${sym==='ETH'?link('https://app.uniswap.org/explore/pools/base/0xe070797535b13431808f8fc81fdbe7b41362960ed0b55bc2b6117c49c51b7eb9','ETH / USDC on Base'):''}</div>
<p class=dim>${crypto?'Coinbase spot and onchain swaps use different markets. Verify the chain, asset, liquidity and fees. No wrapped asset is substituted.':equity?'US brokerage shares only. Robinhood Chain Stock Tokens are unavailable in the US.':'Continuous charts can change contracts. Verify expiry and price before any trade.'} No money moves here.${pending&&spot&&a.side===1?' Budget stays in memory and is never sent to a provider.':''}</p><div class="flex wrap">${link('ideas.json','Agent data')}${crypto?link('https://help.coinbase.com/wallet/browser-extension/supported-networks-and-assets','Network support'):link('https://robinhood.com/us/en/crypto/chain/','Chain availability')}</div></div>`)
tvStudy($("ideaTV"),[sym],viewInterval)
}
function sizePlan(){let a=current,v=$('budget').valueAsNumber,qty=Math.floor(v/a.entry*1e6)/1e6;$('estimate').innerHTML=Number.isFinite(qty)&&qty>0?fact('Estimated units',qty.toFixed(6))+fact('Loss at stop',cash(qty*(a.entry-a.stop)))+fact('Gain at target',cash(qty*(a.target-a.entry))):'<small>Enter a positive budget large enough for one millionth of a unit.</small>'}
function research(now=Date.now()){
 const s=feed.sources,recent=[],earlier=[]
 for(const item of s.items){
  const date=Date.parse(item[0])
  if(date<=now)(date>=now-30*86400000?recent:earlier).push(item)
 }
 const videos=rows=>`<div class="sourcegrid">${rows.map(([d,c,id,n,m,t])=>`<div class="panel pad note"><small>${d} · @${c}</small><h3>${n}</h3><p>${m}</p><div class="flex wrap">${link('https://www.youtube.com/watch?v='+id,'Watch source')}<button class=btn onclick="openIdea('${t}')">Compare ${t}</button></div></div>`).join('')}</div>`
 $('app').innerHTML=`<h1>Research desk</h1><p class=dim>Market data, primary releases and selected videos. Commentary is our own. Video topics are based on published titles and descriptions.</p><div class="sourcegrid space">${s.macro.map(([d,n,m,u])=>`<div class="panel pad note"><small>${d} · Evidence</small><h2>${n}</h2><p>${m}</p>${link(u,'View source')}</div>`).join('')}</div><h2 class=space>Last 30 days</h2>${recent.length?videos(recent):'<p>No reviewed videos in this window.</p>'}${earlier.length?'<h2 class=space>Earlier sources</h2>'+videos(earlier):''}<h2>Channel directory</h2><div class="flex wrap space">${s.channels.map(c=>link('https://www.youtube.com/@'+c,'@'+c)).join('')}</div>`}
function record(back){
 const interim=!back&&feed.followUp&&!feed.archived.length
 const rows=back?feed.journal:interim?feed.followUp.map(x=>({...feed.cards.find(a=>a.symbol===x.symbol),published:feed.published,...x})):feed.archived
$('app').innerHTML=`<div class="bar"><h1>Track record</h1><div class=tabs><button class="${back?'':'active'}" onclick="record(false)">Forward</button><button class="${back?'active':''}" onclick="record(true)">Replay</button></div></div><p class="note dim">${back?'Historical simulations · '+feed.from+' to '+feed.asOf+' · '+rows.length+' events. These signals were reconstructed after the fact.':'Published ideas are evaluated only on full days after publication. These are hypothetical outcomes, not brokerage fills.'}</p>${interim?`<div class="panel pad note"><b>Partial review · ${reviewDates()}</b><p>Only sessions after ${feed.published} count. Confirmed means the close passed the trigger. A later retest is required for entry. Invalidated means the plan ended before entry. On hold means the contract data is unverified.</p><button class=btn onclick="nav(3)">Review evidence</button></div>`:''}${rows.length?`<div class="panel table"><table><thead><tr><th>${back?'Signal date':'Published'}</th><th>Market</th>${interim?'<th>Reviewed close</th>':''}<th>Side</th><th>Trigger</th><th>Entry</th><th>Stop</th><th>Target</th><th>Confirmed</th><th>Entered</th><th>Status</th><th>Resolved</th></tr></thead><tbody>${rows.map(a=>'<tr>'+[a.published||a.date,interim?link(a.url,a.symbol):a.symbol,...(interim?[a.status==='On hold'?'—':num(feed.sources.followUp.bars[a.symbol].at(-1)[4])+'<br><small>'+feed.sources.followUp.bars[a.symbol].at(-1)[0]+'</small>']:[]),direction(a),a.trigger,a.entry,a.stop,a.target,a.confirmed||'—',a.entered||'—',a.status,a.resolved||'—'].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:'<div class="panel pad note"><h2>First edition awaiting evaluation</h2><p>19 plans use the December 11 close. No subsequent sessions have been evaluated. Explore the historical replay to inspect the rules.</p><button class=btn onclick="record(true)">View historical replay</button></div>'}${rules()}`}
window.onresize=draw
Promise.all(['data','ideas'].map(n=>fetch(n+'.json',{cache:'no-cache'}).then(r=>r.json()))).then(([d,f])=>{data=d;feed=f;nav(location.hash.startsWith('#social')?8:location.hash==='#subnets'?7:location.hash==='#dex'?6:0)}).catch(err=>{$('app').textContent='Market data unavailable. Reload to retry.';console.error(err)})
function track(kind,subject){
 if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl||location.hostname==='127.0.0.1')return
 fetch('/api/count',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,subject}),keepalive:true,credentials:'omit'}).catch(()=>{})
}
document.addEventListener('click',e=>{
 let a=e.target.closest('a');if(!a)return
 let name=({'robinhood.com':'Robinhood','www.coinbase.com':'Coinbase','app.uniswap.org':'Base','www.tradingview.com':'TradingView','www.geckoterminal.com':'GeckoTerminal'})[a.hostname]
 if(name)track('provider',name)
})

function tvStudy(root,symbols,initial='1D'){
 const options=feed.cards.filter(a=>symbols.includes(a.symbol)&&a.tv).sort((a,b)=>Number(a.tv.endsWith("!"))-Number(b.tv.endsWith("!")))
 if(!options.length)return
 root.innerHTML='<div class="bar space"><div><b>TradingView</b><div class="tvseries" aria-live="polite"></div></div><div class="flex wrap"><select aria-label="Chart instrument"></select><div class=tabs></div></div></div><div style="height:clamp(360px,54vh,640px);margin:12px 0"></div><div class=tvcredit></div><p class=dim>Provider data may be delayed. New York time. The dated study stays fixed when you switch intervals.</p>'
 const sel=root.querySelector('select'),tabs=root.querySelector('.tabs'),slot=root.children[1]
 for(const a of options)sel.add(new Option(a.tv,a.symbol))
 const times={'1H':'60','4H':'240','1D':'D','1W':'W'}
 function load(label){
 const a=options[sel.selectedIndex]
 root.querySelector('.tvseries').textContent=a.tv.endsWith('!')
  ? 'Continuous chart · '+a.tv+' · Plan contract · '+a.venue.replace(/ (\d{2})$/,' 20$1')+'. Verify the month before comparing levels.'
  : ''
 for(const b of tabs.children){b.classList.toggle('active',b.textContent===label);b.setAttribute('aria-pressed',b.textContent===label)}
 root.querySelector('.tvcredit').innerHTML=link(tvLink(a)+'&interval='+times[label],a.tv+' on TradingView ↗')
 slot.hidden=a.symbol==='NQ'
 if(slot.hidden){
 slot.replaceChildren()
 root.querySelector('.tvcredit').insertAdjacentHTML('afterbegin','<p>NQ futures require TradingView’s own site. Choose an interval above to open the continuous NQ chart in a new tab.</p>')
 return
 }
 slot.innerHTML='<div class="tradingview-widget-container" style="height:100%;width:100%"><div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div></div>'
 const js=document.createElement('script')
 js.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js'
 js.textContent=JSON.stringify({symbol:a.tv,interval:times[label],theme:'dark',autosize:true,allow_symbol_change:false,hide_side_toolbar:false,locale:'en',timezone:'America/New_York',style:'1'})
 js.onerror=()=>{if(js.isConnected)slot.textContent='Widget unavailable. Open the chart below.'}
 slot.firstChild.append(js)
 }
 for(const k in times){const b=document.createElement('button');b.textContent=k;b.onclick=()=>load(k);tabs.append(b)}
 sel.onchange=()=>load(tabs.querySelector('.active').textContent)
 load(initial)
}
