// The production review for the automatic trade idea videos. See studio/REVIEW-CYCLE.md.
// node studio/stories.mjs check              timing, layout, wording and variety on every video; prints the digest
// node studio/stories.mjs sheet DIR          one contact sheet per kind of video, for the reviewer (needs Chrome and FFmpeg)
// node studio/stories.mjs score SCORES.json  record a production review of that exact edition of public/reels.js
// It judges how a video is made. It does not judge whether the trade idea was good.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {STALE,PROMISE,PERSONA} from './review.mjs'
const root=path.resolve(import.meta.dirname,'..'),code=fs.readFileSync(path.join(root,'public/reels.js'),'utf8'),book=path.join(root,'studio/stories.review.json')
export const depth=JSON.parse(fs.readFileSync(path.join(root,'public/depth.json')))
export const kit=Function(code+'\nreturn reelKit()')()
export const digest=createHash('sha256').update(code).digest('hex').slice(0,16)
// Eight questions, 0 to 2 each. Any zero fails. So does a total under 13.
export const CARD={
 hook:'With the sound off, do the first two seconds give one specific reason to keep watching?',
 story:'Is it setup, event, consequence, with each step following from the last?',
 trader:'Do the calls sound like a trader talking through candles, not a status code or a form letter?',
 chart:'Can you see the candle that decided it, and do the words arrive with that candle?',
 pace:'Is every line up long enough to read, with no stretch where nothing happens?',
 phone:'Is it readable at phone size, with nothing colliding, clipped or under the app buttons?',
 variety:'Watch five in a row. Do they feel like five videos and not one template?',
 honest:'Is a miss or a loss as loud as a win, and is it plain that no trade was real?'
}
const day=d=>new Date(d.slice(0,10)+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
// Records what is drawn and where. Letter widths are estimates, so limits below leave room.
function recorder(){
 let m={x:0,y:0,s:1,a:1,font:20},stack=[],texts=[]
 const width=(s,f)=>[...String(s)].reduce((n,c)=>n+(/[ilI.,:;’'|!1 ]/.test(c)?.3:/[mwMW%+−]/.test(c)?.86:/[A-Z0-9]/.test(c)?.64:.54),0)*f
 const g=new Proxy({},{get:(o,k)=>({
  save:()=>{stack.push({...m,al:o.textAlign})},restore:()=>{const p=stack.pop();m=p;o.textAlign=p.al},
  translate:(x,y)=>{m={...m,x:m.x+x*m.s,y:m.y+y*m.s}},scale:s=>{m={...m,s:m.s*s}},
  measureText:s=>({width:width(s,m.font)}),createRadialGradient:()=>({addColorStop(){}}),
  fillText:(s,x,y)=>{const w=width(s,m.font)*m.s,X=m.x+x*m.s-(o.textAlign==='right'?w:o.textAlign==='center'?w/2:0),Y=m.y+y*m.s;texts.push({s:String(s),x:X,w,y:Y-m.font*m.s*.72,h:m.font*m.s*(/[gjpqy,]/.test(s)?.92:.72),size:m.font*m.s,a:m.a})}
 })[k]??(k==='globalAlpha'?m.a:k in o?o[k]:()=>{}),set:(o,k,v)=>{if(k==='globalAlpha')m={...m,a:v};else if(k==='font')m={...m,font:+/([\d.]+)px/.exec(v)[1]};else o[k]=v;return true}})
 return {g,take:()=>{const t=texts;texts=[];return t}}
}
export function inspect(a){
 const bad=new Set(),{g,take}=recorder(),STEP=.1,seen=new Map();let last='',since=0
 for(let t=0;t<a.seconds;t+=STEP){
  kit.draw(g,a,t);const on=take().filter(x=>x.a>.6&&x.s.trim())
  for(const x of on){
   if(x.size<25)bad.add('Text too small for a phone: '+x.s)
   if(x.x<40||x.x+x.w>1050||x.y<110||x.y+x.h>1690)bad.add('Text off the safe area: '+x.s)
   for(const y of on)if(x!==y&&x.y<y.y+y.h+3&&y.y<x.y+x.h+3&&x.x<y.x+y.w-8&&y.x<x.x+x.w-8)bad.add('Text collides: '+[x.s,y.s].sort().join(' / '))
  }
  // A level's name has to sit beside its own price.
  if(a.type==='plan')for(const x of on)if(x.size<40&&/^(Target|Entry|Stop)$/.test(x.s)&&!on.some(y=>y.x>x.x&&y.x-x.x-x.w<60&&Math.abs(y.y-x.y)<10&&y.s===kit.price(a.card[x.s.toLowerCase()])))bad.add(x.s+' sits beside another price')
  const key=on.map(x=>x.s).join('|');if(key!==last){last=key;since=t}
  if(t-since>5.5)bad.add('Nothing new for over 5 seconds after '+since.toFixed(0)+'s')
  if(a.type==='plan')for(const line of [...a.calls.map(c=>c.s),...a.plan,a.lesson]){const first=line.split(' ').slice(0,3).join(' ');if(on.some(x=>x.s.startsWith(first)))seen.set(line,(seen.get(line)||0)+STEP)}
 }
 if(a.type==='plan'&&a.n&&a.seconds-since>3.2)bad.add('The last line holds for '+(a.seconds-since).toFixed(1)+' seconds')
 if(a.type==='plan')for(const [line,time] of seen)if(time<line.split(' ').length/4.4)bad.add(`Up for ${time.toFixed(1)}s, too short to read: ${line}`)
 if(a.type==='plan'&&a.n)for(const c of a.calls)if(!seen.has(c.s))bad.add('Never shown: '+c.s)
 // What a line says a candle did has to be inside that candle.
 const num=s=>+s.replace(/,/g,'').replace(/\.$/,''),off=(x,y)=>Math.abs(x-y)>(y>=10000?.51:.0051)
 for(const c of a.calls||[]){
  const b=a.bars[c.i],m=/(?:Tags the|Takes out the|There’s the \w+ to|There goes the|^Trades(?: through)?) ([\d,.]+)/.exec(c.s)||/^\w+ \d+: ([\d,.]+) trades/.exec(c.s),v=m&&num(m[1]),e=v>=10000?.51:.0051
  if(m&&(v<b[3]-e||v>b[2]+e))bad.add('That candle did not trade there: '+c.s)
  const gives=/^The ([\d,.]+) stop gives way/.exec(c.s);if(gives&&(num(gives[1])<b[3]||num(gives[1])>b[2]))bad.add('That candle did not trade there: '+c.s)
  const back=/closes back (?:over|under) ([\d,.]+)/.exec(c.s);if(back&&(num(back[1])!==+a.card.entry.toFixed(a.card.entry>=10000?0:2)||a.k*(b[4]-a.card.entry)<=0))bad.add('That candle did not close there: '+c.s)
  const g=/(?:gaps past|Gaps past the) ([\d,.]+)/i.exec(c.s);if(g&&num(g[1])>=b[3]&&num(g[1])<=b[2])bad.add('That was not a gap: '+c.s)
 }
 // A call stays up until the next one, so it has to be true of every candle it covers.
 ;(a.calls||[]).forEach((c,i)=>{
  const under=a.bars.slice(c.i,a.calls[i+1]?.i??a.n),k=a.k,date=/^(\w+ \d+): /.exec(c.s)
  if(/^Now\b/.test(c.s))bad.add('Says now, but stays up after that candle: '+c.s)
  if(date&&date[1]!==day(a.bars[c.i][0]))bad.add('Wrong date: '+c.s)
  const back=/has to come back to ([\d,.]+)/.exec(c.s);if(back&&under.slice(1).some(b=>k*((k>0?b[3]:b[2])-a.card.entry)<=0))bad.add('It already came back: '+c.s)
  if(/so far/.test(c.s)&&under.some(b=>k*((k>0?b[2]:b[3])-num(/^([\d,.]+)/.exec(c.s)[1]))>(num(/^([\d,.]+)/.exec(c.s)[1])>=10000?.51:.0051)))bad.add('Price went further while this was up: '+c.s)
 })
 if(/\blater\b/.test(a.lesson||''))bad.add('Later than what? '+a.lesson)
 const gapDays=/(\d+) (?:day|session)s? after the stop/.exec(a.lesson||'')
 if(gapDays&&+gapDays[1]!==a.calls.find(c=>/That was the target/.test(c.s))?.i-a.at)bad.add('Wrong count: '+a.lesson)
 const far=/After the .+ close, the (lowest|highest) it got was ([\d,.]+)/.exec(a.lesson||'')
 if(far){const rows=a.bars.filter(b=>b[0]>a.confirmed),x=far[1]==='lowest'?Math.min(...rows.map(b=>b[3])):Math.max(...rows.map(b=>b[2]));if(off(num(far[2]),x))bad.add('Not the '+far[1]+': '+a.lesson)}
 const then=/It (fell|ran) to ([\d,.]+) first/.exec(a.lesson||'')
 if(then){const hit=a.calls.find(c=>/That was the target/.test(c.s))?.i??a.n-1,rows=a.bars.slice(a.at,hit+1),x=then[1]==='fell'?Math.min(...rows.map(b=>b[3])):Math.max(...rows.map(b=>b[2]));if(off(num(then[2]),x))bad.add('Not the extreme: '+a.lesson)}
 const said=a.title+' '+a.text+' '+(a.calls||[]).map(c=>c.s).join(' ')
 for(const [name,re] of [['Stock phrase',STALE],['Promise or instruction',PROMISE],['Claims a credential or a position',PERSONA]]){const m=re.exec(said);if(m)bad.add(name+': '+m[0])}
 if(/[—–]/.test(said))bad.add('Dash in the text')
 if(a.seconds<6||a.seconds>30)bad.add('Runs '+a.seconds.toFixed(1)+' seconds')
 return [...bad]
}
export function inspectFeed(stories){
 const plans=stories.filter(a=>a.type==='plan'&&a.n),bad=[]
 for(const [name,f] of [['opening',a=>a.hook.join(' ')],['closing line',a=>a.lesson]]){
  const n={};for(const a of plans)n[f(a)]=(n[f(a)]||0)+1
  for(const [s,c] of Object.entries(n))if(c>2)bad.push(`${c} videos share one ${name}: ${s}`)
 }
 plans.forEach((a,i)=>{if(i&&a.hook.join()===plans[i-1].hook.join())bad.push('Two in a row open the same way: '+a.title)})
 return bad
}
export function passed(){
 const s=fs.existsSync(book)?JSON.parse(fs.readFileSync(book)).filter(x=>x.digest===digest).at(-1):null
 const total=s?Object.keys(CARD).reduce((n,k)=>n+(s.marks[k]?.score??0),0):0
 return {digest,total,passed:!!s&&total>=13&&Object.keys(CARD).every(k=>s.marks[k]?.score>=1)}
}
if(process.argv[1]&&path.resolve(process.argv[1])===import.meta.filename){
 const [action,arg]=process.argv.slice(2),stories=kit.build(JSON.parse(fs.readFileSync(path.join(root,'public/ideas.json'))),[],depth)
 if(action==='check'){
  const bad=[...inspectFeed(stories),...stories.flatMap(a=>inspect(a).map(x=>a.id+': '+x))]
  console.log(JSON.stringify({...passed(),videos:stories.length,problems:bad},null,1));if(bad.length)process.exit(2)
 }else if(action==='sheet'){
  // One of each kind, then enough others to judge whether they repeat.
  const pick=[...new Set([...stories.filter((a,i)=>stories.findIndex(b=>b.type+b.status===a.type+a.status)===i),...stories])].slice(0,6),dir=path.resolve(arg)
  execFileSync('node',[path.join(root,'studio/reels.mjs'),'--fast',dir,...pick.map(a=>a.id)],{stdio:'inherit'})
  for(const a of pick)execFileSync('ffmpeg',['-v','error','-y','-i',path.join(dir,a.id+'-'+a.through+'.mp4'),'-vf','fps=1,scale=270:-1,tile=10x3','-frames:v','1',path.join(dir,a.id+'.png')])
 }else if(action==='score'){
  const x=JSON.parse(fs.readFileSync(path.resolve(arg)));if(x.digest!==digest)throw Error('These scores are for a different edition of public/reels.js')
  if(!x.reviewer||x.wrote!==false)throw Error('Name the reviewer. Whoever changed the videos cannot score them.')
  for(const k of Object.keys(CARD))if(![0,1,2].includes(x.marks?.[k]?.score)||!x.marks[k].why)throw Error('Score and explain '+k)
  fs.writeFileSync(book,JSON.stringify([...(fs.existsSync(book)?JSON.parse(fs.readFileSync(book)):[]),x],null,1)+'\n');console.log(passed())
 }else throw Error('Use check, sheet or score')
}
