// Fixed rules for the price action patterns a video may name. See studio/PATTERNS.md.
// Rows are closed candles [time, open, high, low, close, volume] from one venue. Every result says when it was `known`.
import {swings} from './tape.mjs'
export const RULES={atr:14,gap:.25,swing:3,life:48,range:24,tight:4}
const mean=(rows,i,n)=>{const x=rows.slice(Math.max(0,i-n+1),i+1);return x.reduce((s,r)=>s+r[2]-r[3],0)/x.length}
// Flips a chart upside down, so each rule is written once, for the long side.
const flip=rows=>rows.map(([t,o,h,l,c,v])=>[t,-o,-l,-h,-c,v])
const both=find=>rows=>[...find(rows).map(x=>({...x,side:1})),...find(flip(rows)).map(x=>({...x,side:-1,top:-x.bottom,bottom:-x.top,...(x.swept==null?{}:{swept:-x.swept}),...(x.broke==null?{}:{broke:-x.broke}),...(x.low==null?{}:{low:-x.low})}))].sort((a,b)=>a.known-b.known)
// What price did with a support box after it was known: first return, whether that candle held, and the first close through it.
function after(rows,from,top,bottom){
 let back=null,fail=null
 for(let i=from+1;i<rows.length;i++){if(back==null&&rows[i][3]<=top)back=i;if(rows[i][4]<bottom){fail=i;break}}
 return {back:back==null?null:rows[back][0],held:back!=null&&(fail==null||fail>back),failed:fail==null?null:rows[fail][0]}
}
function gaps(rows,step){
 const out=[]
 for(let i=1;i<rows.length-1;i++){
  const [a,b,c]=[rows[i-1],rows[i],rows[i+1]]
  if(c[3]-a[2]>=RULES.gap*mean(rows,i-1,RULES.atr)&&b[4]>a[2])out.push({kind:'fvg',i,from:a[0],time:b[0],known:c[0]+step,bottom:a[2],top:c[3]})
 }
 return out
}
export const fairValueGaps=(rows,step)=>both(r=>gaps(r,step).map(g=>({...g,...after(r,g.i+1,g.top,g.bottom)})))(rows)
// A down gap that a later candle closes all the way above. From then on it is read as support.
export const inverseGaps=(rows,step)=>both(r=>{
 const out=[]
 for(const g of gaps(flip(r),step)){
  const top=-g.bottom,bottom=-g.top,j=r.findIndex((x,i)=>i>g.i+1&&i<=g.i+1+RULES.life&&x[4]>top)
  if(j>0)out.push({kind:'ifvg',from:g.from,time:g.time,flipped:r[j][0],known:r[j][0]+step,bottom,top,...after(r,j,top,bottom)})
 }
 return out
})(rows)
// Low, high, lower low, then a close above that high. The box is the last up candle at or before the high.
export const breakers=(rows,step)=>both(r=>{
 const s=swings(r,RULES.swing).map(x=>({...x,i:r.findIndex(y=>y[0]===x.time)})).sort((a,b)=>a.i-b.i),out=[]
 for(const c of s.filter(x=>x.side==='low')){
  const b=s.filter(x=>x.side==='high'&&x.i<c.i).at(-1),a=b&&s.filter(x=>x.side==='low'&&x.i<b.i).at(-1)
  if(!a||c.price>=a.price)continue
  const j=r.findIndex((x,i)=>i>=c.i+RULES.swing&&i<=c.i+RULES.life&&x[4]>b.price),early=r.slice(c.i+1,c.i+RULES.swing).findIndex(x=>x[4]>b.price)
  // A close through before the low is three candles old counts from the moment the low is confirmed.
  const at=early>=0?c.i+RULES.swing:j;if(at<0||at>=r.length||r.slice(c.i+1,at).some(x=>x[3]<c.price))continue
  let u=b.i;while(u>a.i&&r[u][4]<=r[u][1])u--
  if(r[u][4]<=r[u][1])continue
  out.push({kind:'breaker',from:r[u][0],time:r[u][0],swept:a.price,sweptAt:r[a.i][0],broke:b.price,brokeFrom:b.time,low:c.price,lowAt:c.time,known:r[at][0]+step,bottom:r[u][3],top:r[u][2],...after(r,at,r[u][2],r[u][3])})
 }
 return out
})(rows)
// A tight day, a break down in at least two legs, a turn from under an older higher timeframe low, a close above the last lower high that leaves a gap, and a trip back to the tight day.
export const marketMaker=(rows,step,big,bigStep)=>both(r=>{
 const B=rows===r?big:flip(big),s=swings(r,RULES.swing).map(x=>({...x,i:r.findIndex(y=>y[0]===x.time)})).sort((a,b)=>a.i-b.i),older=swings(B,RULES.swing).filter(x=>x.side==='low'),G=gaps(r,step),out=[]
 for(const c of s.filter(x=>x.side==='low')){
  const sweep=older.filter(x=>x.time+(RULES.swing+1)*bigStep<=r[c.i][0]&&x.price>c.price&&!B.some(y=>y[0]>x.time&&y[0]+bigStep<=r[c.i][0]-bigStep&&y[4]<x.price)).at(-1);if(!sweep)continue
  // The newest tight range that ended before the low and sits wholly above it.
  let base=null;for(let e=c.i-RULES.swing*2;e>=Math.max(RULES.range,c.i-RULES.range*7);e--){const w=r.slice(e-RULES.range+1,e+1),hi=Math.max(...w.map(x=>x[2])),lo=Math.min(...w.map(x=>x[3]));if(hi-lo<=RULES.tight*mean(r,e,RULES.range)&&lo>sweep.price&&r.slice(e+1,c.i+1).some(x=>x[4]<lo)){base={e,hi,lo};break}}
  if(!base)continue
  const highs=s.filter(x=>x.side==='high'&&x.i>base.e&&x.i<c.i),lows=s.filter(x=>x.side==='low'&&x.i>base.e&&x.i<=c.i);if(lows.length<2||!highs.length||highs.some(h=>h.price>base.hi))continue
  const last=highs.at(-1),turn=r.findIndex((x,i)=>i>c.i&&i<=c.i+RULES.life&&x[4]>last.price);if(turn<0||r.slice(c.i+1,turn).some(x=>x[3]<c.price))continue
  const gap=G.find(g=>g.i>c.i&&g.i<=turn+1);if(!gap)continue
  const back=r.findIndex((x,i)=>i>turn&&i<=turn+RULES.range*7&&x[2]>=base.lo),dead=r.findIndex((x,i)=>i>turn&&x[3]<c.price)
  out.push({kind:'market maker model',from:r[base.e-RULES.range+1][0],time:r[base.e][0],bottom:base.lo,top:base.hi,swept:sweep.price,sweptAt:sweep.time,low:c.price,lowAt:c.time,broke:last.price,brokeFrom:last.time,known:Math.max(r[turn][0],r[gap.i+1][0])+step,complete:back>0&&(dead<0||back<dead)?r[back][0]:null})
 }
 return out
})(rows)
