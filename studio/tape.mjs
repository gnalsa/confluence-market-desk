// Evidence for a price action read. Closed candles only, from one venue, with gaps reported and never filled.
// node studio/tape.mjs BTC OUTPUT.json     Coinbase Exchange public candles. No key, account or order access.
import fs from 'node:fs'
import path from 'node:path'
const M=60000,H=60*M,D=24*H
export const STEP={'15m':15*M,'1H':H,'4H':4*H,'1D':D,'1W':7*D}
const MONDAY=4*D // 1970-01-05
const iso=t=>new Date(t).toISOString()
export const ny=t=>new Date(t).toLocaleString('en-US',{timeZone:'America/New_York',weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET'
export function roll(rows,step,span,offset=0){
 const out=new Map()
 for(const r of rows){const t=Math.floor((r[0]-offset)/span)*span+offset;(out.get(t)||out.set(t,[]).get(t)).push(r)}
 return [...out].filter(([,x])=>x.length===span/step).map(([t,x])=>[t,x[0][1],Math.max(...x.map(r=>r[2])),Math.min(...x.map(r=>r[3])),x.at(-1)[4],x.reduce((s,r)=>s+r[5],0)])
}
// A swing needs n closed candles on each side, so the newest n candles can never be one.
export function swings(rows,n){
 const out=[]
 for(let i=n;i<rows.length-n;i++){
  const near=[...rows.slice(i-n,i),...rows.slice(i+1,i+n+1)]
  if(near.every(r=>r[2]<rows[i][2]))out.push({side:'high',price:rows[i][2],time:rows[i][0]})
  if(near.every(r=>r[3]>rows[i][3]))out.push({side:'low',price:rows[i][3],time:rows[i][0]})
 }
 return out
}
export function trend(rows,n){
 const s=swings(rows,n),h=s.filter(x=>x.side==='high').slice(-2),l=s.filter(x=>x.side==='low').slice(-2)
 if(h.length<2||l.length<2)return {bias:'unclear',highs:h,lows:l}
 const up=h[1].price>h[0].price&&l[1].price>l[0].price,down=h[1].price<h[0].price&&l[1].price<l[0].price
 return {bias:up?'higher highs and higher lows':down?'lower highs and lower lows':'mixed',highs:h,lows:l}
}
// Raid: trades through a level and closes back. Break: first close through it.
export function events(rows,levels){
 const out=[]
 for(const lv of levels)for(let i=1;i<rows.length;i++){
  const [t,,h,l,c]=rows[i],p=rows[i-1][4];if(t<lv.known)continue
  const add=kind=>out.push({kind,level:lv.name,price:lv.price,time:t,et:ny(t),candle:rows[i].slice(1,5)})
  if(p>=lv.price&&l<lv.price&&c>lv.price)add('raid below, closed back above')
  else if(p<=lv.price&&h>lv.price&&c<lv.price)add('raid above, closed back below')
  else if(p<=lv.price&&c>lv.price)add('close above')
  else if(p>=lv.price&&c<lv.price)add('close below')
 }
 return out.sort((a,b)=>a.time-b.time)
}
async function candles(product,step,count,now){
 const map=new Map(),end=Math.floor(now/step)*step
 for(let to=end;to>end-count*step;to-=300*step){
  const from=Math.max(to-300*step,end-count*step)
  const r=await fetch(`https://api.exchange.coinbase.com/products/${product}/candles?granularity=${step/1000}&start=${iso(from)}&end=${iso(to-step)}`,{headers:{'User-Agent':'market-research'}})
  if(!r.ok)throw Error('Candle request failed '+r.status)
  for(const [t,l,h,o,c,v] of await r.json())if(t*1000<end)map.set(t*1000,[t*1000,o,h,l,c,v])
 }
 const rows=[...map.values()].sort((a,b)=>a[0]-b[0]),gaps=[]
 for(let i=1;i<rows.length;i++)if(rows[i][0]-rows[i-1][0]!==step)gaps.push(iso(rows[i-1][0]+step))
 return {rows,gaps}
}
export async function evidence(symbol,now=Date.now()){
 if(!/^[A-Z0-9]{2,8}$/.test(symbol))throw Error('Bad symbol')
 const product=symbol+'-USD'
 const [q,h,d]=await Promise.all([candles(product,15*M,576,now),candles(product,H,1500,now),candles(product,D,330,now)])
 const bars={'15m':q.rows,'1H':h.rows,'4H':roll(h.rows,H,4*H),'1D':d.rows,'1W':roll(d.rows,D,7*D,MONDAY)}
 const asOf=q.rows.at(-1)[0]+15*M,today=Math.floor(asOf/D)*D,week=Math.floor((asOf-MONDAY)/(7*D))*7*D+MONDAY
 const y=d.rows.at(-1),w=bars['1W'].at(-1),levels=[]
 if(y[0]!==today-D||w[0]!==week-7*D)throw Error('Last closed day or week is missing')
 const add=(name,price,known)=>levels.push({name,price,known})
 add('prior day high',y[2],today);add('prior day low',y[3],today);add('prior week high',w[2],week);add('prior week low',w[3],week)
 const open=d.rows.find(r=>r[0]===week)??q.rows.find(r=>r[0]===week);if(open)add('weekly open',open[1],week)
 for(const s of swings(bars['4H'],3).slice(-8))add('4H swing '+s.side+' '+ny(s.time),s.price,s.time+16*H)
 const recent=q.rows.filter(r=>r[0]>=asOf-3*D)
 return {symbol,venue:'Coinbase Exchange '+product,url:`https://exchange.coinbase.com/trade/${product}`,asOf:iso(asOf),asOfET:ny(asOf),
  gaps:{'15m':q.gaps,'1H':h.gaps,'1D':d.gaps},trend:{'1W':trend(bars['1W'],2),'1D':trend(bars['1D'],2),'4H':trend(bars['4H'],3),'1H':trend(bars['1H'],3),'15m':trend(q.rows,4)},
  levels,events:events(recent,levels),bars}
}
if(process.argv[1]&&path.resolve(process.argv[1])===import.meta.filename){
 const [symbol,out]=process.argv.slice(2);if(!symbol||!out)throw Error('Usage: node studio/tape.mjs BTC OUTPUT.json')
 const e=await evidence(symbol);fs.writeFileSync(out,JSON.stringify(e));console.log(symbol,e.asOfET,'close',e.bars['15m'].at(-1)[4],'gaps',Object.values(e.gaps).flat().length)
}
