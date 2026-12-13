(()=>{
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
let episodes
window.social=async()=>{
 const root=$('app')
 root.innerHTML='<p role=status>Loading Social Feed…</p>'
 try{
 episodes??=await fetch('/episodes.json').then(r=>r.json())
 if(page!==8)return
 let [_,key,mode]=location.hash.split('/')
 let active=episodes.find(x=>x.id===key)||episodes.find(x=>x.wide)||episodes[0]
 let audio=mode==='listen',filter='All'
 root.innerHTML=`<div class="bar hero"><div><h1>Social Feed</h1><p>Chart lessons from The Desk · Neural narration · Daily candles</p></div><div class=filters id=mediaFilters></div></div>
 <div class=studio><section id=feature></section><section class=queue><div class=bar><h2>Episodes</h2><span class=dim id=epCount></span></div><div id=epList></div><p class=foot>Historical examples · December 7–11, 2026<br>Hypothetical trades exclude fees and slippage unless stated. Educational use only.</p></section></div>`
 function list(){
 $('mediaFilters').innerHTML=['All','Shorts','Long form','Audio'].map(x=>`<button class="${x===filter?'selected':''}" aria-pressed="${x===filter}">${x}</button>`).join('')
 const ls=episodes.filter(e=>filter==='Shorts'?!e.wide:filter==='Long form'?e.wide:true)
 $('epCount').textContent=ls.length+' available'
 $('epList').innerHTML=ls.map(e=>`<button class="ep ${e===active?'now':''}" data-id="${e.id}" aria-pressed="${e===active}"><span class=thumb><img alt="" src="/${e.id}.jpg?v=2"><span>${clock(e.seconds)}</span></span><span><small>${audio?'Audio':e.wide?'Long form':'Short'} · ${Object.keys(e.sources).join(' / ')}</small><b>${esc(e.name)}</b><small>${e===active?'Selected':'The Desk'}</small></span></button>`).join('')
 }
 function show(start=0,resume=false){
document.getElementById("episode")?.pause()
 const e=active,el=audio?'audio':'video'
 history.replaceState(null,'','#social/'+e.id+(audio?'/listen':''))
 $('feature').innerHTML=`<article class="panel episode"><div class="stage ${audio?'listen':e.wide?'wide':'short'}">
 ${audio?'<div class="soundmark" aria-hidden=true>'+Array.from({length:37},(_,i)=>'<i style="height:'+Math.round(14+Math.abs(Math.sin(i*1.27))*Math.sin(i/37*Math.PI)*70)+'px"></i>').join('')+'</div>':''}
 <${el} controls playsinline preload=metadata aria-label="${esc(e.name)}" id=episode src="/${e.id}.mp4?v=2" ${audio?'':'poster="/'+e.id+'.jpg?v=2"'}>${audio?'':`<track kind=captions label="English" srclang=en src="/${e.id}.vtt?v=2" default>`}</${el}></div>
 <div class=pad><div class=bar><small>THE DESK · ${clock(e.seconds)} · ${Object.keys(e.sources).join(' / ')}</small><div class=flex><button class=btn id=swap>${audio?'Watch video':'Listen only'}</button><button class=btn id=shareEp>Share</button></div></div>
 <h2>${esc(e.name)}</h2><p class=dim>${esc(e.desc)}</p>
 <div class=bar><b id=cue aria-live=polite></b><select id=chapters aria-label="Jump to chapter">${e.chapters.map((c,i)=>`<option value="${i}">${clock(c.t)} · ${esc(c.title)}</option>`).join('')}</select></div>
 <details><summary>Transcript &amp; timestamps</summary>${e.chapters.map((c,i)=>`<p><button data-cue="${i}">${clock(c.t)} · ${esc(c.title)}</button><br>${esc(c.text)}</p>`).join('')}</details>
 <div class=tags>${Object.entries(e.sources).map(([s,url])=>link(url,s+' history')).join('')}<a class=btn href="/${e.id}.mp4?v=2" download>Download MP4</a></div><p id=notice role=status></p></div></article>`
 const player=$('episode')
 if(start)player.currentTime=start
 const play=()=>player.play().catch(()=>{if(player.isConnected)$('notice').textContent='Press play to continue.'})
 if(resume)play()
 player.onplay=()=>{$('notice').textContent='';track('media',e.id+(audio?' audio':' video'));player.onplay=null}
 player.onerror=()=>{if(player.isConnected)$('notice').textContent='Playback unavailable. Read the transcript or download the episode.'}
 let prev=-1
 const update=()=>{
 const i=Math.max(0,e.chapters.findLastIndex(c=>c.t<=player.currentTime))
 if(i!==prev&&player.isConnected){$('cue').textContent='Chapter '+(i+1)+' / '+e.chapters.length;$('chapters').value=i;prev=i}
 }
 player.ontimeupdate=update;update()
 const seek=i=>{player.currentTime=e.chapters[i].t;play()}
 $('chapters').onchange=ev=>seek(+ev.target.value)
 $('feature').onclick=ev=>{if(ev.target.dataset.cue!=null)seek(+ev.target.dataset.cue)}
 $('swap').onclick=()=>{audio=!audio;filter=audio?'Audio':'All';show(player.currentTime,!player.paused)}
 $('shareEp').onclick=async()=>{try{if(navigator.share)await navigator.share({title:e.name,url:location.href});else{await navigator.clipboard.writeText(location.href);$('notice').textContent='Link copied.'}}catch(err){if(err.name!=='AbortError')$('notice').textContent=location.href}}
 list()
 }
 $('mediaFilters').onclick=ev=>{
 if(ev.target.tagName!=='BUTTON')return
 const p=$('episode'),old=active
 filter=ev.target.textContent
 if(filter==='Shorts'&&active.wide)active=episodes.find(e=>!e.wide)
 if(filter==='Long form')active=episodes.find(e=>e.wide)
 const changed=audio!==(filter==='Audio');audio=filter==='Audio'
 if(old!==active)show();else if(changed)show(p.currentTime,!p.paused);else list()
 }
 $('epList').onclick=ev=>{let b=ev.target.closest('[data-id]');if(!b)return;active=episodes.find(e=>e.id===b.dataset.id);show(0,true);$('feature').scrollIntoView({block:'start'})}
 if(audio)filter='Audio'
 show()
 }catch(err){if(page===8)root.textContent='Could not load episodes. Refresh to try again.'}
}
})()
