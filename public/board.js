// The default dashboard. It reads published plans and reviewed closes and scores nothing.
const planResult={Open:'In trade',Waiting:'Waiting for trigger',Confirmed:'Waiting for entry',Target:'Target hit',Stopped:'Stopped out',Invalidated:'Stop hit before entry',Missed:'Target hit before entry',Ambiguous:'Unscored','On hold':'On hold'}
// Direction since publication, against the newest closed candle available for each market.
function trackIdeas(feed,quotes={}){
 const follow=feed.sources.followUp
 return feed.cards.map(card=>{
  const state=feed.followUp?.find(x=>x.symbol===card.symbol)||{status:'On hold'}
  const row={card,symbol:card.symbol,side:card.side,state,status:state.status,move:null,last:null}
  const bars=follow?.bars?.[card.symbol]
  if(state.status==='On hold'||!bars?.length)return row
  // Crypto trades through the weekend, so its baseline is the publication day's close.
  const before=bars.filter(([date])=>date<=feed.published).at(-1)
  const base=before?{date:before[0],close:before[4]}:{date:feed.asOf,close:card.close}
  const bar=bars.at(-1)
  if(bar[0]<=feed.published)return row
  let last={close:bar[4],at:bar[0],interval:'1D'}
  const q=card.group==='Crypto'&&quotes[card.symbol]
  if(q&&Date.parse(q.closed)>Date.parse(bar[0])+86400000)last={close:q.close,at:q.closed,interval:q.interval,source:q.source}
  const prior=bars.at(-2)?.[4]??card.close
  const long=(last.close/base.close-1)*100
  return {...row,base,last,long,move:card.side*long,day:(bar[4]/prior-1)*100,dayDate:bar[0],
   r:state.status==='Open'?card.side*(last.close-card.entry)/Math.abs(card.entry-card.stop):null}
 })
}
// The same markets, dates and equal weights with every idea held long. Direction only, no entries, stops or costs.
function againstLong(priced){
 const side=key=>({right:priced.filter(r=>r[key]>0).length,average:priced.reduce((sum,r)=>sum+r[key],0)/priced.length})
 return priced.length?{n:priced.length,calls:side('move'),long:side('long')}:null
}
function versusTable(c){
 const gap=c.calls.average-c.long.average,even=Math.abs(gap)<.05,pts=v=>(v>=.05?'+':'')+(Math.abs(v)<.05?0:v).toFixed(1)+'%'
 const row=(label,x)=>`<tr><th scope=row>${label}</th><td>${x.right} of ${c.n}</td><td class="${color(x.average)}">${pts(x.average)}</td></tr>`
 return `<div class=versus><h3>${even?'Our calls and simply being long are about even':gap>0?'Our calls are ahead of simply being long':'Simply being long did better than our calls'}</h3><table><thead><tr><th scope=col>Same ${many(c.n,'market')}</th><th scope=col>Moved the right way</th><th scope=col>Average move</th></tr></thead><tbody>${row('Our calls',c.calls)}${row('Long on every one',c.long)}</tbody></table><p>Both rows use the same dates and prices and count every market equally. This compares direction only, without entries, stops or costs. <a href="/tested">What we tested, and what failed</a></p></div>`
}
function scoreIdeas(rows){
 const priced=rows.filter(r=>r.move!==null),is=(...s)=>rows.filter(r=>s.includes(r.status))
 return {priced,
  winning:priced.filter(r=>r.move>0).sort((a,b)=>b.move-a.move),
  losing:priced.filter(r=>r.move<0).sort((a,b)=>a.move-b.move),
  open:is('Open'),pending:is('Waiting','Confirmed'),held:is('On hold'),
  entered:rows.filter(r=>r.state.entered),stoppedFirst:is('Invalidated'),missed:is('Missed'),targets:is('Target'),stopped:is('Stopped'),unscored:is('Ambiguous')}
}
const shortDate=d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
const quoteLabel=s=>['Bitfinex BTC/USD','Bitfinex ETH/USD','Bitfinex ZEC/USD'].includes(s)?s:'Source not identified'
const candle=l=>l.interval==='1D'?shortDate(l.at)+' close':l.interval+' close '+shortDate(l.at)+' '+l.at.slice(11,16)+' UTC · '+quoteLabel(l.source)
const many=(n,word)=>n+' '+word+(n===1?'':'s')
const sideTag=r=>`<span class="mini ${r.side>0?'long':'short'}">${r.side>0?'Long':'Short'}</span>`
function moveRow(r,scale){
 return `<button class=mover onclick="openIdea('${r.symbol}')"><span><b>${r.symbol}</b> ${sideTag(r)}<small>${planResult[r.status]}</small></span><span class=movebar><i class="${r.move<0?'against':''}" style="width:${Math.max(1.5,Math.abs(r.move)/scale*100).toFixed(1)}%"></i></span><span class=right><b class="${color(r.move)}">${pct(r.move)}</b><small>${num(r.last.close)} · ${candle(r.last)}</small></span></button>`
}
function openTrade(r){
 const {entry,stop,target}=r.card,at=v=>Math.min(100,Math.max(0,(v-stop)/(target-stop)*100)).toFixed(1)
 return `<button class="panel trade" onclick="openIdea('${r.symbol}')"><div class=bar><div class=flex>${icon(r.card)}<div><strong>${r.symbol}</strong> ${sideTag(r)}<div class=dim>${r.card.name} · in trade since ${shortDate(r.state.entered)}</div></div></div><div class=right><b class="big ${color(r.r)}">${r.r>0?'+':''}${fmt(r.r)}R</b><div class=dim>${num(r.last.close)} · ${candle(r.last)}</div></div></div>
 <div class=rail><i style="left:0;width:${at(entry)}%" class=risk></i><i style="left:${at(entry)}%;right:0" class=reward></i><u style="left:${at(r.last.close)}%"></u></div>
 <div class=book><div><small>Stop</small><b>${num(stop)}</b></div><div><small>Entry</small><b>${num(entry)}</b></div><div><small>Latest close</small><b>${num(r.last.close)}</b></div><div><small>Target</small><b>${num(target)}</b></div></div></button>`
}
function planTable(rows){
 const ordered=[...rows].sort((a,b)=>(b.move??-Infinity)-(a.move??-Infinity)||0)
 return `<div class="panel table plans"><table><thead><tr><th>Market</th><th>Plan result</th><th>Side</th><th>Latest close</th><th>Since published</th><th>Last day</th><th>Entry</th><th>Stop</th><th>Target</th></tr></thead><tbody>${ordered.map(r=>`<tr class="${r.move===null?'held':''}"><td><button class=link onclick="openIdea('${r.symbol}')">${r.symbol}</button></td><td>${planResult[r.status]}${r.state.resolved||r.state.entered?'<br><small>'+shortDate(r.state.resolved||r.state.entered)+'</small>':''}</td><td>${r.side>0?'Long':'Short'}</td><td>${r.last?num(r.last.close)+'<br><small>'+candle(r.last)+'</small>':'—'}</td><td class="${r.move===null?'':color(r.move)}">${r.move===null?'—':pct(r.move)}</td><td>${r.move===null?'—':pct(r.day)}</td><td>${num(r.card.entry)}</td><td>${num(r.card.stop)}</td><td>${num(r.card.target)}</td></tr>`).join('')}</tbody></table></div>`
}
function board(feed,quotes){
 const rows=trackIdeas(feed,quotes),s=scoreIdeas(rows),n=s.priced.length
 if(!n)return `<div class="panel pad note"><b>No closes reviewed since publication</b><p>These plans were published ${shortDate(feed.published)}. Tracking starts with the first reviewed close after that date.</p></div>`
 const scale=Math.max(...s.priced.map(r=>Math.abs(r.move)),.01),share=s.winning.length/(s.winning.length+s.losing.length||1)*100
 const tally=[[s.open,'In trade'],[s.pending,'Waiting for entry'],[s.targets,'Target hit'],[s.stopped,'Stopped out'],[s.stoppedFirst,'Stop hit before entry'],[s.missed,'Target hit before entry'],[s.unscored,'Unscored'],[s.held,'On hold']]
 return `<section class="panel pad score"><div class=bar><div class=count><b class=up>${s.winning.length}</b><span>winning</span></div><div class="count end"><span>losing</span><b class=down>${s.losing.length}</b></div></div>
 <div class=split role=img aria-label="${s.winning.length} winning ideas, ${s.losing.length} losing ideas">${s.winning.length?`<i style="flex:${share}"></i>`:''}${s.losing.length?`<i class=against style="flex:${100-share}"></i>`:''}</div>
 <p>Winning means price has moved the way the idea called since it was published ${shortDate(feed.published)}. It does not mean a trade made money: ${s.entered.length} of ${n} reached the planned entry, ${s.stoppedFirst.length} hit the stop first and ${s.missed.length} hit the target without an entry. Hourly crypto prices come from Bitfinex and can differ from the reviewed closes, so their comparisons are indicative only.</p>
 ${versusTable(againstLong(s.priced))}
 <dl class=tally>${tally.map(([list,label])=>`<div><dt>${label}</dt><dd>${list.length}</dd></div>`).join('')}</dl></section>
 <h2 class=section>Current trades</h2>${s.open.length?`<div class=trades>${s.open.map(openTrade).join('')}</div>`:'<p class=dim>No plan is in a trade right now.</p>'}
 <div class=sides><section><h2 class=section>Top winning ideas</h2><div class=panel>${s.winning.slice(0,5).map(r=>moveRow(r,scale)).join('')||'<p class="pad dim">None right now.</p>'}</div></section>
 <section><h2 class=section>All losing ideas</h2><div class=panel>${s.losing.map(r=>moveRow(r,scale)).join('')||'<p class="pad dim">None right now.</p>'}</div></section></div>
 <h2 class=section>All published plans</h2><p class=dim>${s.pending.length?many(s.pending.length,'plan')+' still waiting for an entry: '+s.pending.map(r=>r.symbol).join(', ')+'.':'No plan is waiting for an entry.'}${s.held.length?' '+s.held.map(r=>r.symbol).join(', ')+(s.held.length===1?' is':' are')+' on hold while contract prices are verified, so no move is shown.':''}</p>${planTable(rows)}`
}
function boardDates(feed,quotes){
 const live=trackIdeas(feed,quotes).filter(r=>r.last?.source),follow=feed.sources.followUp
 if(!follow)return 'Setups from the '+shortDate(feed.asOf)+' close'
 return 'Stocks: '+shortDate(follow.through)+' close · Crypto reviewed: '+shortDate(follow.cryptoThrough||follow.through)+' close'+(live.length?' · Hourly updates: '+live.map(r=>r.symbol+' '+candle(r.last)).join('; '):'')
}
if(typeof window!=='undefined'){
 let boardQuotes={}
 window.showBoard=()=>{
  if(!$('board'))return
  $('board').innerHTML=board(feed,boardQuotes)
  $('boardDates').textContent=boardDates(feed,boardQuotes)
 }
 // Provider quotes for the markets TradingView allows on other sites. Exchange futures are not among them.
 window.loadTape=()=>{
  const root=$('livetape'),js=document.createElement('script')
  root.innerHTML='<div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div></div>'
  js.src='https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js'
  js.async=true
  js.textContent=JSON.stringify({symbols:feed.cards.filter(a=>a.tv&&!a.tv.endsWith('!')).map(a=>({proName:a.tv,description:a.symbol})),showSymbolLogo:false,colorTheme:'dark',isTransparent:true,displayMode:'compact',locale:'en'})
  js.onerror=()=>{if(js.isConnected)root.textContent='Current quotes are unavailable. The reviewed closes below still apply.'}
  root.firstChild.append(js)
 }
 window.refreshBoard=async()=>{
  if(page!==0||document.hidden)return
  const read=url=>fetch(url,{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null)
  const [live,next]=await Promise.all([read('/api/quotes'),read('ideas.json')])
  boardQuotes=live?.quotes||{}
  if(page!==0)return
  if(next?.cards&&JSON.stringify(next)!==JSON.stringify(feed)){feed=next;const y=scrollY;market(false);scrollTo(0,y)}
  else showBoard()
 }
 setInterval(refreshBoard,5*60000)
 document.addEventListener('visibilitychange',refreshBoard)
}
