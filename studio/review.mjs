// The review cycle for price action reads. See studio/REVIEW-CYCLE.md.
// node studio/review.mjs check ID              data, structure and language checks; prints the digest
// node studio/review.mjs score ID SCORES.json  record an editorial review of that exact digest
// node studio/review.mjs approve ID DIGEST     record the owner's approval of that exact digest
// node studio/review.mjs release               write approved reads to public/reads.json
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
const root=path.resolve(import.meta.dirname,'..'),at=id=>path.join(root,'studio/reads',id+'.json'),ledger=id=>path.join(root,'studio/reads',id+'.review.json')
const load=p=>JSON.parse(fs.readFileSync(p)),save=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,1)+'\n')
export const digest=r=>createHash('sha256').update(JSON.stringify(r)).digest('hex').slice(0,16)
const STEP={'15m':9e5,'1H':36e5,'4H':144e5,'1D':864e5,'1W':6048e5},RANK=['15m','1H','4H','1D','1W'],FIELD={open:1,high:2,low:3,close:4,volume:5}
// Eight questions, 0 to 2 each. Any zero fails. So does a total under 13.
export const CARD={
 voice:'Read it aloud. Would a trader with years at the screen say it this way, with levels named and prices left on the chart?',
 topdown:'Does the higher timeframe come first, and does it change how the lower one is read?',
 thesis:'Is there one idea, stated early, that every beat serves?',
 tape:'Does it read what candles did at a level, not list prices or indicators?',
 timing:'Does the clock matter: a session open, a candle close, a weekly level?',
 risk:'Is it clear what proves the read wrong, and what would make standing aside right?',
 picture:'Is the chart clean, does it point at each thing as it is said, and does it stay put long enough to follow on a phone?',
 specific:'Swap in another ticker. Does the script fall apart? It should.'
}
export const STALE=/\b(let'?s dive|dive in|buckle up|in conclusion|in summary|it'?s important to note|it'?s worth noting|as we can see|as you can see|key takeaway|game.?changer|navigate|landscape|delve|crucial|robust|leverage the|stay tuned|smash that|not just .{1,30} but|remember,|in today'?s video|welcome back|without further ado|only time will tell|exciting|to the moon)\b/i
export const PROMISE=/\b(guarantee[ds]?|can'?t lose|risk.?free|easy money|free money|will (?:definitely|certainly|surely)|sure thing|100%|buy now|sell now)\b/i
export const PERSONA=/\b(CMT|CFA|certified|chartered|licensed|as an expert|years of experience|my (?:clients|fund|desk|account|position|students)|I(?:'m| am) (?:long|short)|I (?:bought|sold|trade[sd]?))\b/i
export function check(r,now=Date.now()){
 const bad=[],no=(ok,msg)=>{if(!ok)bad.push(msg)},plain=s=>s.replaceAll('’',"'")
 const bar=(tf,t)=>r.bars[tf]?.find(b=>b[0]===Date.parse(t))
 const pick=c=>c.times.map(t=>value([c.tf,t,'low']))
 const value=ref=>{if(typeof ref==='string')ref=r.levels[ref]?.ref;const v=ref&&bar(ref[0],ref[1])?.[FIELD[ref[2]]];if(!Number.isFinite(v))throw Error('No candle for '+JSON.stringify(ref));return v}
 try{
  no(/^[a-z0-9-]+$/.test(r.id)&&r.type==='read'&&r.url?.startsWith('https://')&&r.venue&&r.thesis,'Missing id, thesis, venue or source')
  const end=Date.parse(r.asOf);no(end<=now,'Dated in the future')
  for(const [tf,rows] of Object.entries(r.bars)){
   no(STEP[tf]&&rows.length>5,'Unknown or short timeframe '+tf)
   rows.forEach((b,i)=>{no(b.slice(1).every(Number.isFinite)&&b[3]>0&&b[2]>=Math.max(b[1],b[4])&&b[3]<=Math.min(b[1],b[4]),'Bad candle '+tf+' '+b[0]);no(!i||b[0]-rows[i-1][0]===STEP[tf],'Gap in '+tf+' at '+new Date(b[0]).toISOString())})
   no(rows.at(-1)[0]+STEP[tf]<=end,tf+' includes an unfinished candle')
  }
  // Closes before the drawn candles, so a moving average is not started cold. A missing one has to be named, never filled.
  for(const [tf,w] of Object.entries(r.warm||{})){
   const rows=r.bars[tf],t=[...w.map(x=>x[0]),rows?.[0][0]]
   no(rows&&w.every(x=>x.length===2&&x[1]>0),'Bad earlier closes '+tf)
   for(let i=1;i<t.length;i++)for(let g=t[i-1]+STEP[tf];g<t[i];g+=STEP[tf])no(r.warmGaps?.[tf]?.includes(new Date(g).toISOString()),'Unreported gap in earlier '+tf+' closes at '+new Date(g).toISOString())
   no(t.every((x,i)=>!i||x>t[i-1]),'Earlier closes out of order '+tf)
  }
  const lines=r.beats.flatMap(b=>b.say),text=plain(lines.join(' ')),all=plain(r.title+' '+text)
  // Every price on screen traces to a candle.
  const known=new Map(r.facts)
  for(const [s,ref] of r.facts)no(Math.round(value(ref)).toLocaleString('en-US')===s||value(ref).toFixed(2)===s.replaceAll(',',''),s+' does not match its candle ('+value(ref)+')')
  for(const n of all.match(/\d[\d,]*\.?\d*%?/g)||[]){const s=n.replace(/[,.]$/,'');if(/^\d{1,2}$/.test(s))continue;no(known.has(s),'Untraced number '+s)}
  for(const l of Object.values(r.levels))value(l.ref)
  // Every statement about what price did is tested.
  for(const c of r.claims){
   no(text.includes(plain(c.says)),'Claim is not in the script: '+c.says)
   const p=c.price&&value(c.price),b=c.at&&bar(c.tf,c.at),rows=c.tf&&r.bars[c.tf].filter(b=>(!c.from||b[0]>=Date.parse(c.from))&&(!c.to||b[0]<=Date.parse(c.to)))
   if(c.at&&!b){bad.push('No candle for claim: '+c.says);continue}
   const ok={apart:()=>{const x=value(c.a)-value(c.b);return x>=c.min&&x<=c.max},span:()=>Math.floor((Date.parse(c.to)-Date.parse(c.from))/36e5)===c.hours,openBelow:()=>b[1]<p,openAbove:()=>b[1]>p,rising:()=>pick(c).every((x,i,a)=>!i||x>a[i-1]),near:()=>Math.max(...pick(c))-Math.min(...pick(c))<=c.within,closeAbove:()=>b[4]>p,closeBelow:()=>b[4]<p,highAbove:()=>b[2]>p,highBelow:()=>b[2]<p,lowBelow:()=>b[3]<p,
    closesAbove:()=>rows.filter(b=>b[4]>p).length===c.count,closesBelow:()=>rows.filter(b=>b[4]<p).length===c.count,topVolume:()=>rows.every(x=>x===b||x[5]<b[5])}[c.test]
   no(ok?.(),'Claim fails on the candles: '+c.says)
  }
  // Top down, then the trigger, then what would prove it wrong.
  const roles=r.beats.map(b=>b.role),hi=roles.indexOf('higher'),lo=roles.indexOf('trigger'),plan=roles.indexOf('plan')
  no(hi>=0&&lo>hi&&plan>lo,'Order must be higher timeframe, trigger, plan')
  if(hi>=0&&lo>=0)no(RANK.indexOf(r.beats[hi].tf)>RANK.indexOf(r.beats[lo].tf),'The trigger must sit below the higher timeframe')
  // A cropped chart can turn a crash into an uptrend.
  if(hi>=0){const b=r.beats[hi],rows=r.bars[b.tf];no(rows.length>=30&&Date.parse(b.from)<=rows[0][0]&&!b.to,'The first higher timeframe chart must show at least 30 candles and everything on file')}
  no(r.invalidation&&r.beats[r.invalidation.beat]?.role==='plan'&&r.levels[r.invalidation.level]&&r.invalidation.level in r.beats[r.invalidation.beat].levels,'No invalidation level in the plan')
  no(/\b(\d{1,2}:\d{2}|open|close[sd]?|seven|eight|nine|ten|eleven|noon|london|new york|asia|tokyo)\b/i.test(text),'No key time')
  // Language that sounds generated, promises an outcome or claims a person.
  for(const [name,re] of [['Stock phrase',STALE],['Promise or instruction',PROMISE],['Claims a credential or a position',PERSONA]]){const m=re.exec(all);no(!m,name+': '+m?.[0])}
  no(!/[—–]/.test(all),'Dash in spoken text')
  const sent=text.match(/[^.?!]+[.?!]/g).map(s=>s.trim()),n=sent.map(s=>s.split(/\s+/).length),mean=n.reduce((a,b)=>a+b)/n.length,sd=Math.sqrt(n.reduce((a,b)=>a+(b-mean)**2,0)/n.length)
  no(sd>=3,'Sentences are all the same length');no(Math.max(...n)<=26,'A sentence is too long to say')
  const open=sent.map(s=>s.split(' ').slice(0,2).join(' ').toLowerCase());no(open.every((o,i)=>!i||o!==open[i-1]),'Two sentences in a row open the same way')
  // Prices belong on the chart. Two spoken ones is the most a listener can hold.
  no((all.match(/\d[\d,]*\d{3}/g)||[]).length<=2,'More than two prices are read out. Point at the level by name and leave the price on the chart')
  no(r.beats.length<=5,'More than five scenes. Stay on one chart longer')
  const words=text.split(/\s+/).length;no(words>=90&&words<=260,'Script is '+words+' words. Keep it between 90 and 260')
  for(const s of lines)no(s.split(/\s+/).length<=14,'Caption is too long: '+s)
  // A recording belongs to these exact words.
  if(r.voice){
   const w=r.voice.words;no(/^[a-z0-9-]+\.m4a$/.test(r.voice.file)&&/^[0-9a-f]{64}$/.test(r.voice.sha256)&&/\bAI\b/.test(r.voice.by),'Name the recording, its hash and that the voice is AI')
   no(w.length===lines.length&&lines.every((s,i)=>w[i].length===s.split(' ').length),'Voice timing does not match the script')
   const flat=w.flat();no(flat.every((x,i)=>x>=0&&(!i||x>flat[i-1]))&&flat.at(-1)<r.voice.seconds,'Voice timing runs backwards')
  }
  for(const [i,b] of r.beats.entries())for(const l of Object.keys(b.levels))no(r.levels[l],'Unknown level in beat '+i)
 }catch(e){bad.push(e.message)}
 return bad
}
export function status(r,log){
 const d=digest(r),problems=check(r),score=log.scores?.filter(s=>s.digest===d).at(-1),approval=log.approvals?.find(a=>a.digest===d)
 const total=score&&Object.keys(CARD).reduce((n,k)=>n+(score.marks[k]?.score??0),0),passed=!!score&&total>=13&&Object.keys(CARD).every(k=>score.marks[k]?.score>=1)
 return {digest:d,problems,total,passed,approved:!!approval,release:!problems.length&&passed&&!!approval}
}
export const published=(r,log)=>({...r,review:{digest:digest(r),score:status(r,log).total}})
export const readAll=()=>{const dir=path.join(root,'studio/reads');return fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>/^[a-z0-9-]+\.json$/.test(f)).sort().reverse().map(f=>{const id=f.slice(0,-5);return [load(at(id)),fs.existsSync(ledger(id))?load(ledger(id)):{}]}):[]}
if(process.argv[1]&&path.resolve(process.argv[1])===import.meta.filename){
 const [action,id,arg]=process.argv.slice(2)
 if(action==='release'){const out=readAll().filter(([r,l])=>status(r,l).release).map(([r,l])=>published(r,l));fs.writeFileSync(path.join(root,'public/reads.json'),JSON.stringify(out));console.log(out.length,'approved reads released')}
 else{
  if(!/^[a-z0-9-]+$/.test(id||''))throw Error('Give a read id')
  const r=load(at(id)),log=fs.existsSync(ledger(id))?load(ledger(id)):{scores:[],approvals:[]},s=status(r,log)
  if(action==='check'){console.log(JSON.stringify(s,null,1));if(s.problems.length)process.exit(2)}
  else if(action==='score'){
   const x=load(path.resolve(arg));if(x.digest!==s.digest)throw Error('These scores are for a different edit')
   if(!x.reviewer||x.wrote!==false)throw Error('Name the reviewer. The writer cannot score their own read.')
   for(const k of Object.keys(CARD))if(![0,1,2].includes(x.marks?.[k]?.score)||!x.marks[k].why)throw Error('Score and explain '+k)
   log.scores.push(x);save(ledger(id),log);console.log(status(r,log))
  }else if(action==='approve'){
   if(s.problems.length||!s.passed||arg!==s.digest)throw Error('Approve only the exact edit that passed both checks')
   log.approvals.push({digest:arg,by:'owner',date:new Date().toISOString().slice(0,10)});save(ledger(id),log);console.log('Approved',arg)
  }else throw Error('Use check, score, approve or release')
 }
}
