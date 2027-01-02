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
const written=fs.readFileSync(path.join(root,'public/scripts.json'),'utf8')
export const scripts=JSON.parse(written)
export const digest=createHash('sha256').update(code+written).digest('hex').slice(0,16)
// Eight questions, 0 to 2 each. Any zero fails. So does a total under 13.
export const CARD={
 hook:'With the sound off, do the first two seconds give one specific reason to keep watching?',
 story:'Is it one idea told in order (context, setup, what proves it wrong, what happened) without jumping around?',
 trader:'Read it aloud. Is it how a trader explains one idea, with the prices left on the chart?',
 chart:'Is the chart clean, with only what is being discussed, and do the words arrive with the candle that decided it?',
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
// A claim beside a scripted line, worked out from the candles. "12-11.low" is a day, "w12-07.low" is the week starting that Monday, "m2026-03.low" a month.
const FIELDS={open:1,high:2,low:3,close:4}
export function holds(a,claim){
 const sma=a.studies.sma200,daily=f=>(r,i)=>f==='sma200'?sma[i]:f==='range'?+(r[2]-r[3]>Math.abs(a.card.entry-a.card.stop)):r[FIELDS[f]],weekly=f=>r=>f==='body'?r[4]-r[1]:r[FIELDS[f]]
 const find=(week,d)=>{const rows=week?a.week.rows:a.rows,i=rows.findIndex(r=>r[0].endsWith(d));if(i<0)throw Error(a.id+' has no candle on '+d);return [rows,i]}
 const month=(_,m,f)=>{const r=a.big?.rows.find(r=>r[0].startsWith(m));if(!r)throw Error(a.id+' has no month '+m);return '('+r[FIELDS[f]]+')'}
 const js=claim.replace(/\bm(\d{4}-\d\d)\.(\w+)/g,month).replace(/\b(min|max|count)\((w\.)?(\w+)(?:,(\d\d-\d\d),(\d\d-\d\d))?\)/g,(_,fn,w,f,from,to)=>{
  // Every candle of the plan's year counts here, including those left of the drawn chart.
  const year=a.published.slice(0,5),rows=w?a.week.rows:[...a.older,...a.rows],skip=w?0:a.older.length,v=rows.map((r,i)=>[r[0],(w?weekly:daily)(f)(r,i-skip)]).filter(([d])=>!from||d>=year+from&&d<=year+to).map(x=>x[1]);if(!v.length)throw Error('No candles in '+claim);return '('+(fn==='count'?v.reduce((p,q)=>p+q,0):Math[fn](...v))+')'})
  .replace(/days\((\d\d-\d\d),(\d\d-\d\d)\)/g,(_,x,y)=>(Date.parse(a.rows[find(0,y)[1]][0])-Date.parse(a.rows[find(0,x)[1]][0]))/864e5)
  .replace(/\b(w)?(\d\d-\d\d)\.(\w+)/g,(_,w,d,f)=>{const [rows,i]=find(w,d);return '('+(w?weekly:daily)(f)(rows[i],i)+')'})
  .replace(/\bdays200\b/g,a.studies.sma200.filter(v=>v!=null).length).replace(/\bbars\b/g,a.past.length).replace(/\bmonth\b/g,a.month?.v).replace(/\b(ceil|floor)\b/g,(_,f)=>a[f]).replace(/\b(trigger|entry|stop|target)\b/g,(_,f)=>a.card[f])
 if(!/^[\d\s().+*\/<>=-]+$/.test(js)||!/[<>=]/.test(js))throw Error('Cannot read the claim '+claim+' as '+js)
 return Function('return '+js)()===true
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
  if(a.type==='plan')for(const x of on)if(x.size<40&&/^(Target|Trigger|Entry|Stop|10-day high|10-day low|\w{3} open)$/.test(x.s)&&!on.some(y=>y.x>x.x&&y.x-x.x-x.w<60&&Math.abs(y.y-x.y)<10&&y.s===kit.price(x.s==='10-day high'?a.ceil:x.s==='10-day low'?a.floor:/open$/.test(x.s)?a.month.v:a.card[x.s.toLowerCase()])))bad.add(x.s+' sits beside another price')
  // A caption about the close needs the trigger on the chart.
  const now=a.type==='plan'&&a.caps.findLast(c=>t>=c.t);if(now&&t>now.t+.5){const need=now.call?.does==='wait'||now.call?.does==='close'&&t<now.t+1.5?'Trigger':now.call?.does==='close'&&t>now.t+2.4?'Entry':null;if(need&&!on.some(x=>x.s===need))bad.add(need+' is not on the chart: '+now.s)}
  const key=on.map(x=>x.s).join('|');if(key!==last){last=key;since=t}
  // The question before the outcome is meant to hold.
  const ask=a.type!=='score'&&a.caps?.findLast(c=>t>=c.t)?.ask
  if(t-since>(ask?6.5:5.5))bad.add('Nothing new for over 5 seconds after '+since.toFixed(0)+'s')
  if(a.type==='plan')for(const c of a.caps)if(t>=c.t&&on.some(x=>x.y>1400&&c.s.startsWith(x.s)))seen.set(c,(seen.get(c)||0)+STEP)
  if(a.type==='plan'&&on.filter(x=>x.y>1415&&x.y+x.h<1625).length>2)bad.add('Caption runs past two lines: '+a.caps.findLast(c=>t>=c.t).s)
 }
 if(a.type==='plan'&&a.n&&a.seconds-since>5)bad.add('The last line holds for '+(a.seconds-since).toFixed(1)+' seconds')
 if(a.type==='plan'){
  for(const c of a.caps){const time=seen.get(c)||0,need=c.s.split(' ').length/3.9;if(!time)bad.add('Never shown: '+c.s);else if(time<need)bad.add(`Up for ${time.toFixed(1)}s, too short to read: ${c.s}`)
   // Prices are read off the chart, never out of a caption.
   if(/\d/.test(c.s.replace(/\b(?:10|200)-day\b/g,'').replaceAll(a.card.name,'')))bad.add('Number in a caption: '+c.s)}
  // Each claim is worked out again from the candles.
  const {card,k,bars}=a,far=b=>k>0?b[2]:b[3],near=b=>k>0?b[3]:b[2],no=(ok,c)=>{if(!ok)bad.add('The candles say otherwise: '+c.s)}
  for(const c of a.calls){const b=bars[c.i],stop=k*(near(b)-card.stop)<=0,target=k*(far(b)-card.target)>=0
   no({wait:()=>k*(b[4]-card.trigger)<=0||stop,close:()=>k*(b[4]-card.trigger)>0&&bars.slice(0,c.i).every(x=>k*(x[4]-card.trigger)<=0),fill:()=>b[3]<=card.entry&&b[2]>=card.entry,stop:()=>stop,target:()=>target,both:()=>target&&stop||b[3]<=card.entry&&b[2]>=card.entry&&(target||stop),back:()=>k*(b[4]-card.entry)>0,turn:()=>k*(b[4]-card.stop)>0,worst:()=>{const end=a.calls.find(x=>x.i>c.i&&['target','back'].includes(x.does))?.i??bars.length,from=a.calls.find(x=>x.does==='stop').i;return bars.slice(from,end).every(x=>k*(near(x)-near(b))>=0)},note:()=>c.is?.length>0,best:()=>bars.slice(a.into+1).every(x=>k*(far(x)-far(b))<=0)&&!target}[c.does]?.(),c)
   if(/first candle|Day one/.test(c.s))no(c.i===0,c)
   if(c.does==='close'&&(k*(far(b)-card.target)>=0)!==/already tagged the target/.test(c.s)&&a.status==='Missed'&&!a.scripted)bad.add('That candle already reached the target: '+c.s)
   if(/opened through|opened straight/.test(c.s))no(k*(b[1]-card.stop)<=0,c)
   if(/gapped/.test(c.s))no(k*(near(b)-card.target)>0,c)
   if(/without a|[Nn]o (?:pullback|bounce)/.test(c.s))no(bars.slice(bars.findIndex(x=>x[0]===a.confirmed)+1,c.i).every(x=>k*(near(x)-card.entry)>0),c)
  }
  if(a.scripted)for(const c of a.caps)for(const q of c.is||[])if(!holds(a,q))bad.add('The candles say otherwise: '+c.s+' ['+q+']')
  if(a.n&&(!a.ask||a.t3-a.pause<2))bad.add('The chart does not stop before the outcome')
  // The weekly line names a real extreme.
  for(const c of a.scripted?[]:a.caps.filter(c=>c.week))for(const m of c.mark)no(a.week.rows.every(r=>m.f==='high'?r[2]<=a.week.rows.find(x=>x[0]===m.w)[2]:r[3]>=a.week.rows.find(x=>x[0]===m.w)[3]),c)
  const last=a.past.at(-1),line=!a.scripted&&a.caps.find(c=>/200-day/.test(c.s)),mo=a.month&&Math.sign(last[4]-a.month.v),sma=a.studies.sma200[a.past.length-1],slow=sma&&Math.sign(last[4]-sma)
  const zone=a.zone&&a.drawings[a.zone],at=a.caps.find(c=>/\b(?:demand|supply)\b/.test(c.s))
  if(!!at!==!!zone)bad.add('A box is drawn without being mentioned, or the other way round')
  if(at)no(zone.i<a.past.length-3&&k*(near(last)-zone.near)<=0&&k*(last[4]-zone.far)>0&&a.past.slice(zone.i+1,-1).every(x=>k*(near(x)-zone.far)>=0),at)
  if(line&&/right on/.test(line.s))no((/\bover\b/.test(line.s)?slow>0:slow<0)&&Math.abs(last[4]-a.month.v)<a.past.slice(-10).reduce((s,b)=>s+b[2]-b[3],0)/50,line)
  else if(line)no(/still over the 200/.test(line.s)?slow>0&&mo<0:/still under the 200/.test(line.s)?slow<0&&mo>0:/\bover\b/.test(line.s)?slow>0&&mo>0:slow<0&&mo<0,line)
  if(a.past.length>10){const ten=a.past.slice(-11,-1);if(a.ceil!==Math.max(...ten.map(b=>b[2]))||a.floor!==Math.min(...ten.map(b=>b[3])))bad.add('The 10-day range is not the last ten candles')}
  const risk=Math.abs(card.entry-card.stop),room=a.caps.find(c=>/ as wide| wider/.test(c.s)),most=a.caps.find(c=>/most days/i.test(c.s)),stopAt=a.calls.find(c=>c.does==='stop')?.i
  if(most)no(a.past.slice(-10).filter(b=>b[2]-b[3]>risk).length>=7,most)
  if(room){const end=a.calls.find(c=>c.does==='target')?.i??bars.length-1,x=Math.max(...bars.slice(stopAt,end+1).map(b=>k*(card.entry-near(b))))/risk,m=/more than (twice|\w+(?= times))/.exec(room.s)?.[1],n=['','','twice','three','four','five','six','seven','eight','nine','ten'].indexOf(m)
   no(n>1?x>=n&&x<n+1:/a little/.test(room.s)?x<1.25:/more than half again/.test(room.s)?x>1.5&&x<1.75:/about half again/.test(room.s)?x>1.24&&x<=1.5:/almost twice/.test(room.s)&&x>=1.75&&x<2,room)}
 }
 const said=a.title+' '+a.text+' '+(a.caps||[]).map(c=>c.s).join(' ')
 for(const [name,re] of [['Stock phrase',STALE],['Promise or instruction',PROMISE],['Claims a credential or a position',PERSONA]]){const m=re.exec(said);if(m)bad.add(name+': '+m[0])}
 if(/[—–]/.test(said))bad.add('Dash in the text')
 if(a.seconds<6||a.seconds>85)bad.add('Runs '+a.seconds.toFixed(1)+' seconds')
 return [...bad]
}
export function inspectFeed(stories){
 const plans=stories.filter(a=>a.type==='plan'&&a.n),bad=[]
 for(const [name,f] of [['opening',a=>a.hook.replaceAll(a.card.name,'')],['closing line',a=>a.lesson.replaceAll(a.card.symbol,'')]]){
  const n={};for(const a of plans)n[f(a)]=(n[f(a)]||0)+1
  for(const [s,c] of Object.entries(n))if(c>2)bad.push(`${c} videos share one ${name}: ${s}`)
 }
 for(const [i,a] of plans.entries())for(const b of plans.slice(0,i)){const both=a.caps.filter(c=>b.caps.some(x=>x.s===c.s)).length;if(both>5)bad.push(`${a.id} and ${b.id} share ${both} captions`)}
 plans.forEach((a,i)=>{if(i&&a.hook.replaceAll(a.card.name,'')===plans[i-1].hook.replaceAll(plans[i-1].card.name,''))bad.push('Two in a row open the same way: '+a.title)})
 return bad
}
export function passed(){
 const s=fs.existsSync(book)?JSON.parse(fs.readFileSync(book)).filter(x=>x.digest===digest).at(-1):null
 const total=s?Object.keys(CARD).reduce((n,k)=>n+(s.marks[k]?.score??0),0):0
 return {digest,total,passed:!!s&&total>=13&&Object.keys(CARD).every(k=>s.marks[k]?.score>=1)}
}
if(process.argv[1]&&path.resolve(process.argv[1])===import.meta.filename){
 const [action,arg]=process.argv.slice(2),stories=kit.build(JSON.parse(fs.readFileSync(path.join(root,'public/ideas.json'))),[],depth,scripts)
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
