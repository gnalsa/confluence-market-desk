import fs from 'node:fs'
import assert from 'node:assert/strict'
const get=n=>JSON.parse(fs.readFileSync('research/'+n+'.json'))
const history=get('history'),markets=get('markets'),metrics=get('metrics'),original=get('original'),sources=get('sources')
const end=process.argv[2]||history.NQ.rows.at(-1)[0],from=new Date(Date.parse(end)-29*86400000).toISOString().slice(0,10)
const round=n=>Math.round(n*100)/100
export function signal(rows,symbol){
 const [,o,h,l,c]=rows.at(-1),prev=rows.slice(-11,-1),floor=Math.min(...prev.map(r=>r[3])),ceil=Math.max(...prev.map(r=>r[2]))
 const sweep=l<floor&&c>floor,up=sweep||c>ceil||c>=o&&c>=floor
 const side=up?1:-1,trigger=up?h:l,stop=up?l:h
 const tick=({NQ:.25,ES:.25,YM:1,GC:.1})[symbol]||.01,entry=round(Math.round((trigger+c)/(2*tick))*tick),target=round(entry+2*(entry-stop))
 return {side,trigger,entry,stop,target,floor,ceil,setup:sweep?'Support reclaim':c<floor?'Support breakdown':c>ceil?'Range breakout':up?'High break & retest':'Low break & retest'}
}
export function replay(plan,rows){
 const {side:k,trigger,entry,stop,target}=plan
 let status='Waiting',confirmed=null,entered=null
 for(const [date,o,h,l,c] of rows){
 const loss=k===1?l<=stop:h>=stop,win=k===1?h>=target:l<=target,touch=l<=entry&&h>=entry
 const result=status=>({status,confirmed,entered,resolved:date})
 if(status==='Waiting'){
 if(loss)return result('Invalidated')
 if(k*(c-trigger)>0){status='Confirmed';confirmed=date}
 }else if(status==='Confirmed'){
 if(loss&&touch)return result('Ambiguous')
 if(loss)return result('Invalidated')
 if(win)return result(touch?'Ambiguous':'Missed')
 if(touch){entered=date;status='Open'}
 }else if(loss||win)return result(loss&&win?'Ambiguous':loss?'Stopped':'Target')
 }
 return {status,confirmed,entered}
}
const cards=[],journal=[]
for(const [symbol,[name,group,tv,venue,note]] of Object.entries(markets)){
 const {rows,url}=history[symbol]
 assert(url.startsWith('https://'))
 rows.forEach(([d,o,h,l,c,v],i)=>{assert((!i||d>rows[i-1][0])&&[o,h,l,c,v].every(Number.isFinite)&&l>0&&h>=Math.max(o,c)&&l<=Math.min(o,c)&&v>=0,symbol+d)})
 const r=rows.filter(a=>a[0]<=end)
 assert(r.length>=10&&r.at(-1)[0]===end,symbol)
 const p=signal(r,symbol),old=original[symbol]
 if(old&&end==='2026-12-11')Object.assign(p,{side:1,setup:old[1],trigger:old[2],entry:old[3],stop:old[4],target:old[5],thesis:old[6]})
 const close=r.at(-1)[4],change=round(100*(close/r.at(-2)[4]-1))
 cards.push({symbol,name,group,tv,venue,note,url,close,change,...p,stats:metrics[symbol]||{},bars:r.slice(-31),rr:round((p.target-p.entry)/(p.entry-p.stop))})
 for(let i=10;i<r.length-1;i++){
 if(r[i][0]<from)continue
 const a=signal(r.slice(0,i+1),symbol)
 if(!['Support reclaim','Support breakdown','Range breakout'].includes(a.setup))continue
 journal.push({symbol,date:r[i][0],...a,...replay(a,r.slice(i+1))})
 }
}
const path='research/editions/'+end+'.json'
fs.mkdirSync('research/editions',{recursive:true})
const editions=fs.readdirSync('research/editions').filter(f=>f.endsWith('.json')).sort()
const archived=editions.flatMap(f=>JSON.parse(fs.readFileSync('research/editions/'+f)).filter(a=>a.date<end).map(a=>({...a,...replay(a,history[a.symbol].rows.filter(r=>r[0]>(a.published||a.date)&&r[0]<=end))})))
const published=fs.existsSync(path)?JSON.parse(fs.readFileSync(path))[0].published:new Date().toISOString().slice(0,10)
const draft=cards.map(({symbol,side,setup,trigger,entry,stop,target,venue})=>({date:end,published,symbol,side,setup,trigger,entry,stop,target,venue}))
if(!fs.existsSync(path))fs.writeFileSync(path,JSON.stringify(draft,null,2))
else assert.deepEqual(JSON.parse(fs.readFileSync(path)),draft,'Frozen edition changed')
// A partial check never advances the edition or joins either performance series.
export function reviewBars(evidence,symbol,published){
 const through=markets[symbol][1]==='Crypto' ? evidence.cryptoThrough??evidence.through : evidence.through
 return evidence.bars[symbol]?.filter(([date])=>date>published && date<=through)
}
const evidence=sources.followUp
const followUp=evidence?.edition===end && evidence.published===published
 ? draft.map(plan=>{
   const bars=reviewBars(evidence,plan.symbol,published)
   return {symbol:plan.symbol,...(bars?.length?replay(plan,bars):{status:'On hold'})}
 }) : undefined
fs.writeFileSync('public/ideas.json',JSON.stringify({asOf:end,published,from,rule:'range-v1',execution:false,cards,journal:journal.sort((a,b)=>b.date.localeCompare(a.date)),archived,sources,followUp}))
console.log(cards.length,journal.length)
