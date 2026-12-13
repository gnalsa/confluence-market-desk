// A time label belongs to the bars actually drawn, independent of signal cadence.
function weeklyView(rows){
 const weeks=[]
 for(const [date,o,h,l,c] of rows){
 const t=Date.parse(date),mon=t-((new Date(t).getUTCDay()+6)%7)*86400000
 let a=weeks.at(-1)
 if(!a||a[5]!==mon)weeks.push([date,o,h,l,c,mon])
 else {a[2]=Math.max(a[2],h);a[3]=Math.min(a[3],l);a[4]=c}
 }
 return weeks
}
function timeLabel(rows,interval,utc=false){
 const hour=interval==='1H',weekly=interval==='1W'
 const format=t=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC',...(hour?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:{})}).format(new Date(t))
 const first=rows[0][0],end=rows.at(-1)[0],year=new Date(end).getUTCFullYear()
 const left=format(first)+(new Date(first).getUTCFullYear()===year?'':', '+new Date(first).getUTCFullYear())
 return `<div class=interval><b>${interval} · ${hour?'Hourly':weekly?'Weekly':'Daily'}</b><span>${left} – ${format(end)}, ${year}${utc?' UTC':''}</span></div>`
}
function tokenPlan(rows){
 if(rows.length<11||rows.some((r,i)=>!r.slice(1,5).every(x=>Number.isFinite(x)&&x>0)||r[2]<Math.max(r[1],r[4])||r[3]>Math.min(r[1],r[4])||i>0&&r[0]<=rows[i-1][0]))return null
 const [,o,h,l,c]=rows.at(-1),before=rows.slice(-11,-1)
 const floor=Math.min(...before.map(r=>r[3])),ceil=Math.max(...before.map(r=>r[2]))
 const sweep=l<floor&&c>floor,long=sweep||c>ceil||c>=o&&c>=floor
 const trigger=long?h:l,stop=long?l:h,entry=(trigger+c)/2,target=entry+2*(entry-stop)
 if(!(h>l&&target>0&&Math.abs(entry-stop)>1e-12))return null
 return {bars:rows,close:c,entry,trigger,stop,target,side:long?1:-1,rr:2,setup:sweep?'Support reclaim':c<floor?'Support breakdown':c>ceil?'Range breakout':long?'High break & retest':'Low break & retest'}
}
function tokenView(rows,interval,symbol,unit){
 const a=tokenPlan(rows),f=v=>Number(v.toPrecision(6)).toString()
 if(!a)return '<p class=dim>Insufficient price range for a scenario.</p>'
 const bias=a.side>0?'Long':'Short'
 return `<div class=tags><span class=${bias.toLowerCase()}>${bias}</span><span>${a.setup}</span><span>2.00R</span></div>${chart({...a,symbol,interval,utc:true})}<div class=book>${[['Entry',a.entry,''],['Stop',a.stop,'down'],['Target',a.target,'up']].map(([key,v,c])=>'<div><small>'+key+'</small><b class="'+c+'">'+f(v)+'</b></div>').join('')}</div><div class="tiny trigger">Conditional · Close ${a.side>0?'above':'below'} ${f(a.trigger)} ${unit}, then retest entry</div>`
}
