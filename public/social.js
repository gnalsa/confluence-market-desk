(()=>{
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
function deskFeature(){
 return `<article class="panel pad pilot">
 <small>FIELD NOTES &nbsp; / &nbsp; NVDA &nbsp; / &nbsp; DEC 7–11, 2026 &nbsp; · &nbsp; INTERACTIVE STORY</small>
 <h2>What did confirmation cost?</h2>
 <p>Friday gave Nvidia bulls a good argument. It also gave them a worse price.</p>
 <div class=splitstudy><div><div class=book><div><small>Friday</small><b class=up>+1.56%</b></div><div><small>Week</small><b class=down>−8.13%</b></div><div><small>Reclaim</small><b>99¢</b></div></div>
 <p>Monday set a floor at $126.54. Thursday closed below it. On Friday, sellers pushed down to $123.88, then gave back the whole move. By the bell, Nvidia was 99 cents above Monday’s low.</p>
 <p>Here’s the catch. Friday never traded as high as Thursday’s high. Even a move through Friday’s $128.92 would leave Wednesday’s $134.39 peak overhead. A bounce and a weekly down move can coexist.</p>
 <details><summary>What would change the read?</summary><p>A daily close back under $126.54 would weaken the reclaim. A close through $134.39 followed by a retest that holds would weaken the lower-high case. Neither event would, on its own, establish a weekly reversal. The previous Friday closed at $138.81.</p></details>
 </div><div class=experiment>
 <b>Try the same thesis at two prices</b>
 <div class="flex wrap space"><button class=btn data-price=12753>Friday close</button><button class=btn data-price=12892>Friday high</button></div>
 <p><label>Hypothetical entry <output id=quote></output><input id=price type=range min=12654 max=13200 step=1 value=12753 style="width:100%;accent-color:#b8ef81"></label></p>
 <div id=payoff aria-live=polite></div>
 <small>Fixed stop $123.88 · First obstacle $134.39. One R equals entry minus stop. No fills assumed. Gaps, fees and slippage can increase losses.</small>
 </div></div><p>At Friday’s close, a two-to-one payoff requires $134.83. That’s 44 cents through Wednesday’s high. Waiting for Friday’s high pushes the requirement to $139.00. If the plan needs two units of reward before Wednesday’s high, the highest cent you can pay is $127.38. The third choice is to let it go.</p>
 ${link('https://stockanalysis.com/stocks/nvda/history/','Verify daily bars ↗')} <small>Historical exercise · Separate from the archived videos</small>
 </article>`
}
function bindStudy(){
 const price=$('price')
 price.oninput=()=>{
 const p=+price.value,r=p-12388,g=13439-p,m=n=>'$'+(n/100).toFixed(2)
 $('quote').textContent=m(p)
 $('payoff').innerHTML=`<strong style="font-size:32px">${(g/r).toFixed(2)}R</strong> to Wednesday’s high
 <div style="display:flex;height:9px;margin:14px 0;background:#42d4ac"><span style="width:${100*r/(r+g)}%;background:#ef6976"></span></div>
 <div class=bar><b class=down>Risk ${m(r)}</b><b class=up>Room ${m(g)}</b></div><p>2R requires ${m(p+2*r)} · ${Math.floor(10000/r)} whole shares fit a hypothetical $100 risk limit before costs.</p>`
 }
 document.querySelectorAll('[data-price]').forEach(b=>b.onclick=()=>{price.value=b.dataset.price;price.oninput()})
 price.oninput()
}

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
 root.innerHTML=`<div class="bar hero"><div><h1>Social Feed</h1><p>Chart lessons from The Desk · Archive · Synthetic narration · Daily candles</p></div><div class=filters id=mediaFilters></div></div>
 ${key?'':deskFeature()}<div class=studio><section id=feature></section><section class=queue><div class=bar><h2>Episodes</h2><span class=dim id=epCount></span></div><div id=epList></div><p class=foot>Historical examples · December 7–11, 2026<br>Hypothetical trades exclude fees and slippage unless stated. Educational use only.</p></section></div>`
 if(!key)bindStudy()
 function list(){
 $('mediaFilters').innerHTML=['All','Shorts','Long form','Audio'].map(x=>`<button class="${x===filter?'selected':''}" aria-pressed="${x===filter}">${x}</button>`).join('')
 const ls=episodes.filter(e=>filter==='Shorts'?!e.wide:filter==='Long form'?e.wide:true)
 $('epCount').textContent=ls.length+' available'
 $('epList').innerHTML=ls.map(e=>`<button class="ep ${e===active?'now':''}" data-id="${e.id}" aria-pressed="${e===active}"><span class=thumb><img alt="" src="/${e.id}.jpg?v=2"><span>${clock(e.seconds)}</span></span><span><small>${audio?'Audio':e.wide?'Long form':'Short'} · ${Object.keys(e.sources).join(' / ')}</small><b>${esc(e.name)}</b><small>${e===active?'Selected':'The Desk'}</small></span></button>`).join('')
 }
 function show(start=0,resume=false){
document.getElementById("episode")?.pause()
 const e=active,el=audio?'audio':'video'
 if(key||resume||audio)history.replaceState(null,'','#social/'+e.id+(audio?'/listen':''))
 $('feature').innerHTML=`<article class="panel episode"><div class="stage ${audio?'listen':e.wide?'wide':'short'}">
 ${audio?'<div class="soundmark" aria-hidden=true>'+Array.from({length:37},(_,i)=>'<i style="height:'+Math.round(14+Math.abs(Math.sin(i*1.27))*Math.sin(i/37*Math.PI)*70)+'px"></i>').join('')+'</div>':''}
 <${el} controls playsinline preload=metadata aria-label="${esc(e.name)}" id=episode src="/${e.id}.mp4?v=2" ${audio?'':'poster="/'+e.id+'.jpg?v=2"'}>${audio?'':`<track kind=captions label="English" srclang=en src="/${e.id}.vtt?v=2" default>`}</${el}></div>
 <div class=pad><div class=bar><small>THE DESK · ${clock(e.seconds)} · ${Object.keys(e.sources).join(' / ')}</small><div class=flex><button class=btn id=swap>${audio?'Watch video':'Listen only'}</button><button class=btn id=shareEp>Share</button></div></div>
 <h2>${esc(e.name)}</h2><p class=dim>${esc(e.desc)}</p>
 <div class=bar><b id=cue aria-live=polite></b><select id=chapters aria-label="Jump to chapter">${e.chapters.map((c,i)=>`<option value="${i}">${clock(c.t)} · ${esc(c.title)}</option>`).join('')}</select></div>
 <details><summary>Transcript &amp; timestamps</summary>${e.chapters.map((c,i)=>`<p><button data-cue="${i}">${clock(c.t)} · ${esc(c.title)}</button><br>${esc(c.text)}</p>`).join('')}</details>
 <div class=tags>${Object.entries(e.sources).map(([s,url])=>link(url,s+' history')).join('')}<a class=btn href="/${e.id}.mp4?v=2" download>Download MP4</a></div><p id=notice role=status></p></div></article><div class="panel pad space" id=episodeTV></div>`
 tvStudy($("episodeTV"),Object.keys(e.sources))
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
