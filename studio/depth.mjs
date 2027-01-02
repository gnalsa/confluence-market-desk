// A year of daily candles behind each trade idea, so moving averages are real and not started cold.
// node studio/depth.mjs      writes public/depth.json. Public pages and exchange candles only, no key or account.
// Every date it shares with the published feed has to agree with it. A symbol that does not agree is left out and named.
import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),feed=JSON.parse(fs.readFileSync(path.join(root,'public/ideas.json')))
const DAY=864e5,date=t=>new Date(t).toISOString().slice(0,10),through=date(Date.now()-DAY)
const get=async url=>{const r=await fetch(url,{headers:{'User-Agent':'market-research'}});if(!r.ok)throw Error('HTTP '+r.status+' '+url);return r.json()}
const binance=pair=>async()=>({venue:'Binance '+pair,url:'https://www.binance.com/en/trade/'+pair,rows:(await get(`https://data-api.binance.vision/api/v3/klines?symbol=${pair}&interval=1d&limit=330`)).map(r=>[date(r[0]),+r[1],+r[2],+r[3],+r[4],+r[5]])})
const CRYPTO={BTC:async()=>({venue:'Bitfinex BTCUSD',url:'https://trading.bitfinex.com/t/BTC:USD',rows:(await get('https://api-pub.bitfinex.com/v2/candles/trade:1D:tBTCUSD/hist?limit=330')).map(([t,o,c,h,l,v])=>[date(t),o,h,l,c,v])}),ETH:binance('ETHUSDT'),ZEC:binance('ZECUSDT')}
const stock=s=>async()=>({venue:'stockanalysis.com',url:`https://stockanalysis.com/stocks/${s.toLowerCase()}/history/`,rows:(await get(`https://stockanalysis.com/api/symbol/s/${s}/history?range=1Y&period=Daily`)).data.map(r=>[r.t,r.o,r.h,r.l,r.c,r.v])})
// Finished calendar months for the monthly chart, from five years of daily candles. Stocks only for now.
const monthly=async s=>{const by=new Map(),now=date(Date.now()).slice(0,7);for(const r of (await get(`https://stockanalysis.com/api/symbol/s/${s}/history?range=5Y&period=Daily`)).data.sort((a,b)=>a.t<b.t?-1:1)){const k=r.t.slice(0,7),x=by.get(k);if(k===now)continue;if(x){x[2]=Math.max(x[2],r.h);x[3]=Math.min(x[3],r.l);x[4]=r.c}else by.set(k,[k+'-01',r.o,r.h,r.l,r.c])}return [...by.values()].slice(1)}
const out={through,series:{}},left=[]
for(const state of feed.followUp){
 if(state.status==='On hold')continue
 const card=feed.cards.find(c=>c.symbol===state.symbol),crypto=!!CRYPTO[card.symbol]
 try{
  const x=await (CRYPTO[card.symbol]||stock(card.symbol))(),rows=x.rows.filter(r=>r[0]<=through).sort((a,b)=>a[0]<b[0]?-1:1).map(r=>[r[0],...r.slice(1,5).map(v=>+v.toFixed(v>=10000?0:2)),Math.round(r[5])])
  for(const [i,r] of rows.entries()){
   if(!(r[3]>0&&r[2]>=Math.max(r[1],r[4])-.011&&r[3]<=Math.min(r[1],r[4])+.011))throw Error('Bad candle '+r[0])
   if(crypto&&i&&Date.parse(r[0])-Date.parse(rows[i-1][0])!==DAY)throw Error('Missing day before '+r[0])
  }
  const shared=[...card.bars,...(feed.sources.followUp.bars[card.symbol]||[])].map(b=>[b,rows.find(r=>r[0]===b[0])])
  const lost=shared.filter(([b,r])=>!r).map(([b])=>b[0]);if(lost.length)throw Error('No candle for '+lost.join(', '))
  // Crypto closes differ slightly between venues. Stocks have one official close.
  const off=shared.filter(([b,r])=>Math.abs(b[4]/r[4]-1)>(crypto?.003:.0002)).map(([b,r])=>b[0]+' '+b[4]+' vs '+r[4]);if(off.length)throw Error('Closes disagree: '+off.join('; '))
  out.series[card.symbol]={venue:x.venue,url:x.url,rows:rows.slice(-300),...(crypto?{}:{months:await monthly(card.symbol)})}
 }catch(e){left.push(card.symbol+': '+e.message)}
}
fs.writeFileSync(path.join(root,'public/depth.json'),JSON.stringify(out)+'\n')
console.log('Through',through,Object.entries(out.series).map(([s,x])=>s+' '+x.rows.length).join(', '));if(left.length)console.log('Left out:',left.join(' | '))
