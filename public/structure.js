// Closed bars in UTC, shortened to the contiguous suffix. Never fill missing sessions.
function contiguous(rows,step,end){
 const byTime=new Map(),dups=new Set()
 for(const row of rows){
 const [t,o,h,l,c]=row
 if(byTime.has(t))dups.add(t)
 if([t,o,h,l,c].every(Number.isFinite)&&l>0&&l<=Math.min(o,c)&&h>=Math.max(o,c))byTime.set(t,row)
 }
 const out=[]
 for(let t=end-step;byTime.has(t)&&!dups.has(t);t-=step)out.unshift(byTime.get(t))
 return out
}
function rollup(rows,step,n,end,offset=0){
 const span=n*step,cut=Math.floor((end-offset)/span)*span+offset,out=[]
 for(let t=cut-span;t>=rows[0]?.[0];t-=span){
 const chunk=rows.filter(r=>r[0]>=t&&r[0]<t+span)
 if(chunk.length!==n)break
 out.unshift([t,chunk[0][1],Math.max(...chunk.map(r=>r[2])),Math.min(...chunk.map(r=>r[3])),chunk.at(-1)[4]])
 }
 return out
}
function structure(rows){
 if(!rows||rows.length<7)return {bias:'unknown',count:rows?.length||0}
 const range=r=>({high:Math.max(...r.map(b=>b[2])),low:Math.min(...r.map(b=>b[3]))})
 const bias=r=>{
 const a=range(r.slice(-6,-3)),b=range(r.slice(-3))
 return b.high>a.high&&b.low>a.low?'bullish':b.high<a.high&&b.low<a.low?'bearish':'mixed'
 }
 const short=range(rows.slice(-4,-1)),long=rows.length>=21?range(rows.slice(-21,-1)):null
 const [time,,h,l,c]=rows.at(-1),prior=bias(rows.slice(0,-1)),now=bias(rows)
 const event=a=>!a?null:c>a.high?'closed above high':c<a.low?'closed below low':h>a.high&&l<a.low?'swept both':h>a.high&&c<a.high?'high rejected':l<a.low&&c>a.low?'low reclaimed':'inside'
 return {bias:now,prior,changed:now!==prior,barOpen:new Date(time).toISOString(),close:c,short,long,shortEvent:event(short),longEvent:event(long)}
}
function contextFor(hourly,daily,end){
 const hour=3600000,day=hour*24,mid=Math.floor(end/day)*day
 const h=contiguous(hourly,hour,end),d=contiguous(daily,day,mid)
 if(h.length<25)throw Error('Incomplete hourly history')
 const plan=tokenPlan(h)
 if(plan)delete plan.bars
 const frames={'1H':structure(h),'4H':structure(rollup(h,hour,4,end)),'1D':structure(d),'1W':structure(rollup(d,day,7,mid,4*day))}
 const higher=Object.values(frames).slice(1),available=higher.filter(x=>x.bias!=='unknown').length
 const agree=plan?higher.filter(x=>x.bias===(plan.side>0?'bullish':'bearish')).length:null
 return {asOf:new Date(end).toISOString(),plan,frames,agree,available,total:3,method:'Compare high and low of last three closed bars with preceding three. Levels exclude latest bar. Agreement is not a probability.'}
}
async function poolContext(chain,id,load){
 const hr=3600000,end=Math.floor(Date.now()/hr)*hr
 const path='/networks/'+chain+'/pools/'+id+'/ohlcv/'
 const bars=async(unit,count)=>{
 const value=await load(path+unit+'?aggregate=1&limit='+count+'&currency=usd&token=base')
 return value.data.attributes.ohlcv_list.map(([t,...rest])=>[t*1000,...rest])
 }
 const [h,d]=await Promise.all([bars('hour',160),bars('day',200).catch(()=>[])])
 const context=contextFor(h,d,end)
 return {context,rows:contiguous(h,hr,end).slice(-25).map(([t,...r])=>[t/1000,...r])}
}
function structureView(ctx,expanded=false,unit="USD"){
 const fmt=x=>Number(x.toPrecision(6)),range=r=>r?fmt(r.low)+' – '+fmt(r.high):'Need 21 bars'
 const badge=b=>b==='bullish'?'up':b==='bearish'?'down':'dim'
 const frames=Object.entries(ctx.frames)
 const headline=ctx.plan?(ctx.agree+' / 3 higher frames align with '+(ctx.plan.side>0?'long':'short')):'No valid setup'
 return `<section class="confluence"><b>${headline}</b>${ctx.available<3?' · '+(3-ctx.available)+' missing':''}<div class=frames>${frames.map(([key,x])=>`<div><small>${key}</small><b class="${badge(x.bias)}">${x.bias==='unknown'?'N/A':x.bias}</b></div>`).join('')}</div>${expanded?`<p>${unit} · Closed bars through ${ctx.asOf.slice(0,16).replace('T',' ')} UTC. Agreement measures structure, not the odds of a win.</p>${frames.map(([key,x])=>`<div class="panel pad space"><b>${key} · ${x.bias}</b> ${x.changed?' · shifted from '+x.prior:''}${x.short?'<p>Prior 3 low – high · '+range(x.short)+' · '+x.shortEvent+'</p><p>Prior 20 low – high · '+range(x.long)+(x.longEvent?' · '+x.longEvent:'')+'</p><small>Latest bar opened '+x.barOpen.slice(0,16).replace('T',' ')+' UTC</small>':' · Insufficient closed bars'}</div>`).join('')}<p>${ctx.method} A higher high and higher low is bullish. A lower high and lower low is bearish. Other combinations are mixed. The weekly candle starts on Monday UTC.</p>`:''}</section>`
}
