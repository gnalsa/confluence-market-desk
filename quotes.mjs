// Latest closed hourly candle from each crypto plan's own venue. Display only.
// Never written to the research record, and never used to score or change a plan.
const quoteHour=3600000
const quoteSources={
 BTC:['Bitfinex BTC/USD','https://api-pub.bitfinex.com/v2/candles/trade:1h:tBTCUSD/hist?limit=3',([t,,c,h,l])=>[t,h,l,c]],
 ETH:['Binance ETH/USDT','https://data-api.binance.vision/api/v3/klines?symbol=ETHUSDT&interval=1h&limit=3',([t,,h,l,c])=>[t,h,l,c]],
 ZEC:['Binance ZEC/USDT','https://data-api.binance.vision/api/v3/klines?symbol=ZECUSDT&interval=1h&limit=3',([t,,h,l,c])=>[t,h,l,c]]
}
export function closedCandle(rows,read,now){
 const bars=rows.map(r=>read(r).map(Number)).filter(([t,h,l,c])=>[t,h,l,c].every(Number.isFinite)&&l>0&&l<=c&&c<=h&&t+quoteHour<=now)
 const [t,,,close]=bars.sort((a,b)=>b[0]-a[0])[0]||[]
 // An old candle is reported as unavailable, not shown as current.
 return close&&now-t<3*quoteHour?{close,closed:new Date(t+quoteHour).toISOString()}:null
}
export async function latestQuotes(load=fetch,now=Date.now()){
 const quotes={},unavailable=[]
 await Promise.all(Object.entries(quoteSources).map(async([symbol,[source,url,read]])=>{
  try{
   const r=await load(url,{signal:AbortSignal.timeout(6000),redirect:'error'})
   if(!r.ok)throw Error()
   const bar=closedCandle(await r.json(),read,now)
   if(!bar)throw Error()
   quotes[symbol]={...bar,interval:'1H',source}
  }catch{unavailable.push(symbol)}
 }))
 return {checked:new Date(now).toISOString(),execution:false,quotes,unavailable:unavailable.sort()}
}
let quoteCache
// One upstream read per closed hour, or per minute while a source is failing.
export function cachedQuotes(now=Date.now(),load=fetch){
 if(!quoteCache||now>=quoteCache.until){
  const entry={until:now+60000,value:null}
  entry.value=latestQuotes(load,now).then(v=>{
   const next=(Math.floor(now/quoteHour)+1)*quoteHour
   if(!v.unavailable.length&&Object.values(v.quotes).every(q=>Date.parse(q.closed)===next-quoteHour))entry.until=next+20000
   return v
  })
  quoteCache=entry
 }
 return quoteCache.value
}
