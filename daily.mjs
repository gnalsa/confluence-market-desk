// Freeze new trade ideas from the latest reviewed closes. Run during the daily release, just before engine.mjs.
// Usage: node daily.mjs. The publication time is always the real clock.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {signal,marketRows,dailyIdeas,sessionDate} from './engine.mjs'
const day=86400000
const active=['Waiting','Confirmed','Open']
// One running idea per market, across the original and daily series.
// A market is skipped, never filled, when its newest reviewed close is old.
export function newIdeas({markets,rows,running,previous,now}){
 const ideas=[],skipped={}
 for(const [symbol,[,group,,venue]] of Object.entries(markets)){
  const bars=rows[symbol]||[],date=bars.at(-1)?.[0]
  const age=date?Math.round((Date.parse(sessionDate(now,group))-Date.parse(date))/day):Infinity
  // Crypto must be the last complete UTC day. Other markets allow a long weekend.
  if(group==='Crypto'?age!==1:!(age>=0&&age<=4)){skipped[symbol]='No current reviewed close';continue}
  if(running.has(symbol)){skipped[symbol]='Earlier idea still running';continue}
  if(previous[symbol]>=date){skipped[symbol]='No new close since its last idea';continue}
  if(bars.length<11){skipped[symbol]='Fewer than 11 closes';continue}
  const {side,setup,trigger,entry,stop,target}=signal(bars,symbol)
  if(!(side*(entry-stop)>0&&side*(target-entry)>0&&target>0)){skipped[symbol]='No usable price range';continue}
  ideas.push({symbol,date,side,setup,trigger,entry,stop,target,close:bars.at(-1)[4],venue})
 }
 return {ideas,skipped}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const now=Date.now(),read=p=>JSON.parse(fs.readFileSync(p)),markets=read('research/markets.json')
 const feed=read('public/ideas.json'),earlier=dailyIdeas()
 const running=new Set([...(feed.followUp||[]),...feed.archived,...earlier].filter(x=>active.includes(x.status)).map(x=>x.symbol))
 const previous={}
 for(const x of earlier)if(!(previous[x.symbol]>x.date))previous[x.symbol]=x.date
 const {ideas,skipped}=newIdeas({markets,rows:Object.fromEntries(Object.keys(markets).map(s=>[s,marketRows(s)])),running,previous,now})
 for(const [symbol,why] of Object.entries(skipped))console.log(symbol+': '+why)
 if(ideas.length){
  const publishedAt=new Date(now).toISOString(),path='research/daily/'+publishedAt.slice(0,10)+'.json'
  fs.mkdirSync('research/daily',{recursive:true})
  // 'wx' refuses to replace an edition that already exists.
  fs.writeFileSync(path,JSON.stringify({publishedAt,rule:'range-v1',execution:false,ideas},null,1),{flag:'wx'})
  console.log(ideas.length+' ideas frozen in '+path)
 }else console.log('No new ideas')
}
