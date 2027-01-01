// Lower timeframe studies: a published plan, then the price action inside it on smaller charts.
// node studio/studies.mjs check             every pattern, claim, caption and layout rule on every study
// node studio/studies.mjs score SCORES.json record an independent production review of the set, pass or fail
// A trial. Studies are drawn by studio/reels.mjs --draft and are not read by the site or the feed.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {inverseGaps,fairValueGaps,breakers,marketMaker} from './patterns.mjs'
import {roll} from './tape.mjs'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'studio/studies'),H=36e5,STEP={'15m':9e5,'1H':H,'4H':4*H}
export const allStudies=()=>fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>/^[a-z0-9-]+\.json$/.test(f)).sort().map(f=>JSON.parse(fs.readFileSync(path.join(dir,f)))):[]
const book=path.join(root,'studio/studies.review.json')
// The review belongs to this drawing code and these exact studies.
export const digest=()=>createHash('sha256').update(fs.readFileSync(path.join(root,'public/reels.js'),'utf8')+JSON.stringify(allStudies())).digest('hex').slice(0,16)
const FIND={ifvg:inverseGaps,fvg:fairValueGaps,breaker:breakers}
const bars=r=>({...r.bars,'4H':roll(r.bars['1H'],H,4*H)})
// Every pattern of one kind in the study's own candles, and how the tested ones did in the day after the first test.
export function rate(r,{kind,tf,since}){
 const t=Date.parse(since+'T00:00:00Z'),x=FIND[kind](bars(r)[tf],STEP[tf]).filter(p=>p.known>=t&&p.back!=null)
 return {tested:x.length,failed:x.filter(p=>p.failed!=null&&p.failed-p.back<=24*H).length}
}
export function findings(r){
 const B=bars(r);return Object.fromEntries(Object.entries(r.patterns).map(([id,p])=>{
  const all=p.kind==='mmxm'?marketMaker(B['1H'],H,B['4H'],4*H):FIND[p.kind](B[p.tf],STEP[p.tf]),x=all.find(y=>y.side===p.side&&y.known===Date.parse(p.known))
  if(!x)throw Error(r.id+': the rules do not find '+p.kind+' known at '+p.known);return [id,x]}))
}
// "1H@12-16T18.low" is a candle by its UTC start, "max(1H.high,12-18T08,12-18T14:15)" a run of them, "gap.top" a pattern.
export function holds(a,claim,found){
 const F={open:1,high:2,low:3,close:4},B=bars(a),num=v=>{if(!Number.isFinite(v))throw Error('No value in '+claim);return '('+v+')'}
 const js=claim.replace(/\b(min|max)\((\w+)\.(\w+),([\dT:-]+),([\dT:-]+)\)/g,(_,fn,tf,f,x,y)=>{const v=B[tf].filter(b=>b[0]>=a.at(tf,x)&&b[0]<=a.at(tf,y)).map(b=>b[F[f]]);return num(v.length?Math[fn](...v):NaN)})
  .replace(/\b(1[HD]|4H|15m)@([\dT:-]+)\.(\w+)/g,(_,tf,s,f)=>num(a.value([tf,s,f])))
  .replace(/\brate\((\w+),(\w+),([\d-]+)\)\.(\w+)/g,(_,kind,tf,since,f)=>num(rate(a,{kind,tf,since})[f]))
  .replace(/\bhours\(([\dT:-]+),([\dT:-]+)\)/g,(_,x,y)=>num((a.at('1H',y)-a.at('1H',x))/H))
  .replace(/\b(plan)\.(\w+)/g,(_,p,f)=>num(a.levels[f])).replace(/\b([a-z]+)\.(\w+)/g,(_,id,f)=>num(found[id]?.[f]))
 if(!/^[\d\s().+*\/<>=-]+$/.test(js)||!/[<>=]/.test(js))throw Error('Cannot read '+claim+' as '+js)
 return Function('return '+js)()===true
}
export function check(r,kit,feed){
 const bad=[],no=(ok,msg)=>{if(!ok)bad.push(msg)}
 try{
  const a=kit.readStudy(r),found=findings(r)
  // The plan is the published one, to the cent, and its daily candles are the published ones.
  const card=feed.cards.find(c=>c.symbol===r.symbol),later=feed.sources.followUp.bars[r.symbol]
  if(feed.published===r.published){for(const k of ['trigger','entry','stop','target'])no(r.levels[k]===card[k],'The published '+k+' was changed')
   for(const b of [...card.bars,...later]){const x=r.bars['1D'].find(x=>x[0]===b[0]);if(x)no(x.slice(1,5).every((v,i)=>v===b[i+1]),'Daily candle differs from the published one: '+b[0])}}
  for(const [tf,rows] of Object.entries(r.bars)){if(tf==='1D')continue
   rows.forEach((b,i)=>{no(b[3]>0&&b[2]>=Math.max(b[1],b[4])&&b[3]<=Math.min(b[1],b[4]),'Bad candle '+tf);for(let t=(rows[i-1]?.[0]??b[0])+STEP[tf];t<b[0];t+=STEP[tf])no(r.gaps?.[tf]?.includes(new Date(t).toISOString()),'Unreported gap in '+tf+' at '+new Date(t).toISOString())})}
  for(const s of a.scenes)for(const p of s.panes)for(const gone of r.gaps?.[p.tf==='4H'?'1H':p.tf]||[])if(Date.parse(gone)>p.rows[0][0]&&Date.parse(gone)<p.rows.at(-1)[0]&&p.tf!=='1D')no(/no candle/.test(s.note||''),'A missing candle on screen is not mentioned: '+gone)
  for(const [id,b] of Object.entries(r.boxes))no(b.bottom===found[id].bottom&&b.top===found[id].top&&b.from===found[id].from,'Box '+id+' is not where the rules put it')
  for(const c of a.caps){
   for(const q of c.is||[])no(holds(a,q,found),'The candles say otherwise: '+c.s+' ['+q+']')
   no(!/\d/.test(c.s.replace(/\b(?:1|4)-hour\b|\b15-minute\b/g,'')),'Number in a caption: '+c.s);no(!/[—–]/.test(c.s),'Dash: '+c.s);no(c.s.split(' ').length<=17,'Too long: '+c.s)
   // A pattern is named only once the chart has reached the close that made it one.
   for(const b of [].concat(c.box||[]))if(b.named){const tf=r.patterns[b.id].tf,p=c.scene.panes.find(p=>p.tf===tf)||c.scene.panes.at(-1),live=a.scenes.find(s=>s.raw===c.scene).panes.find(x=>x.tf===p.tf),n=live.rows.filter((_,i)=>live.born[i]<=c.t).at(-1);no(n[0]+STEP[p.tf]>=found[b.id].known,'Named before it was known: '+c.s)}
   for(const m of c.marks||[])a.value(m.at)
  }
  const ask=a.caps.filter(c=>c.ask);no(ask.length===1&&ask[0].end-ask[0].pause>2,'One stop for the viewer, in silence')
  no(a.seconds>=45&&a.seconds<=100,'Runs '+a.seconds.toFixed(0)+' seconds')
  no(a.scenes[0].panes[0].tf==='1D','The published daily chart comes first')
 }catch(e){bad.push(e.stack.split('\n').slice(0,2).join(' '))}
 return bad
}
if(process.argv[1]&&path.resolve(process.argv[1])===import.meta.filename){
 const {kit,inspect,CARD}=await import('./stories.mjs'),[action,arg]=process.argv.slice(2),log=fs.existsSync(book)?JSON.parse(fs.readFileSync(book)):[],feed=JSON.parse(fs.readFileSync(path.join(root,'public/ideas.json')));let n=0
 for(const r of allStudies()){const a=kit.readStudy(r),bad=[...check(r,kit,feed),...inspect(a)];n+=bad.length;console.log(r.id,a.seconds.toFixed(1)+'s',bad.length?'\n  '+bad.join('\n  '):'ok')}
 const score=log.filter(x=>x.digest===digest()).at(-1);console.log(digest(),score?'scored '+Object.values(score.marks).reduce((s,m)=>s+m.score,0)+' of 16':'not reviewed')
 if(action==='score'){const x=JSON.parse(fs.readFileSync(path.resolve(arg)));if(x.digest!==digest())throw Error('These scores are for a different edit');if(!x.reviewer||x.wrote!==false)throw Error('Name the reviewer. The writer cannot score.');for(const k of Object.keys(CARD))if(![0,1,2].includes(x.marks?.[k]?.score)||!x.marks[k].why)throw Error('Score and explain '+k);fs.writeFileSync(book,JSON.stringify([...log,x],null,1)+'\n')}
 if(n)process.exit(2)
}
