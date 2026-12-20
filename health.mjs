// Shared by the live Worker and the release checks. No account or visitor data.
export function health(d,now=Date.now()){
 const day=86400000,cutoff=Date.parse(d.asOf),ageDays=Math.floor((now-cutoff)/day)
 const invalid=d.cards.filter(a=>!a.bars.length||a.bars.at(-1)[0]!==d.asOf||a.bars.some(([t,o,h,l,c],i)=>
  !Number.isFinite(Date.parse(t))||(i>0&&t<=a.bars[i-1][0])||![o,h,l,c].every(Number.isFinite)||h<Math.max(o,c)||l>Math.min(o,c))).map(a=>a.symbol)
 const issues=[]
 if(!d.cards.length||invalid.length||!Number.isFinite(ageDays)||ageDays<0||d.execution!==false)issues.push('Invalid research data')
 if(ageDays>3)issues.push('Latest market close is over three calendar days old')
 // The common market edition may be current for equities but behind in UTC crypto days.
 const cryptoLagDays=d.cards.some(a=>a.group==='Crypto')&&Number.isFinite(ageDays)?Math.max(0,ageDays-1):null
 if(cryptoLagDays>0)issues.push('Crypto snapshot trails the latest completed UTC day by '+cryptoLagDays+(cryptoLagDays===1?' day':' days'))
 const cited=new Set(d.sources.items.filter(([t])=>Date.parse(t)>=now-30*day&&Date.parse(t)<=now).map(x=>x[1]))
 // Report interim coverage separately. It cannot clear a common snapshot warning.
 const evidence=d.sources.followUp
 let followUp=null
 if(evidence && evidence.edition===d.asOf && evidence.published===d.published && Array.isArray(d.followUp)){
  const held=d.followUp.filter(x=>x.status==='On hold').map(x=>x.symbol)
  followUp={through:evidence.through,reviewed:d.followUp.length-held.length,held}
  if(evidence.cryptoThrough)followUp.cryptoThrough=evidence.cryptoThrough
 }
 return {followUp,status:issues.length?'review':'ok',issues,cryptoLagDays,asOf:d.asOf,ageDays,markets:d.cards.length,invalid,cited30d:cited.size,channels:d.sources.channels.length,observations:d.journal.length,closed:d.journal.filter(j=>['Stopped','Target'].includes(j.status)).length,rule:d.rule}
}
