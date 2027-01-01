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
 ${link('https://stockanalysis.com/stocks/nvda/history/','Verify daily bars ↗')} <small>Historical exercise · Companion to The price of waiting</small>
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

// The story feed draws the active story live. Nothing is downloaded and no quote is fetched.
let sound=false,ctx=null,stopStories=()=>{}
function storyFeed(root,wanted,reads){
 stopStories()
 const kit=reelKit(),stories=kit.build(feed,reads,depth,scripts),still=matchMedia('(prefers-reduced-motion: reduce)').matches
 const kinds=[['All',()=>true],['Price action',a=>a.type==='read'],['Entered',a=>['Open','Target','Stopped'].includes(a.status)],['Missed',a=>a.status==='Missed'],['Unclear',a=>a.status==='Ambiguous'],['Stopped first',a=>a.status==='Invalidated'],['Waiting',a=>['Waiting','Confirmed'].includes(a.status)]].filter(([,f])=>stories.some(f))
 let kind='All',shown=[],items=[],now=-1,t=0,playing=false,prev=0,raf=0,node=null,recorder=null,seen=null
 const paint=(i,at)=>kit.draw(items[i].g,shown[i],at)
 const size=(i,w)=>{const {cv,g}=items[i];if(cv.width!==w){cv.width=w;cv.height=w*16/9;g.scale(w/kit.W,w/kit.W)}}
 const hush=()=>{if(node){node.onended=null;try{node.stop()}catch{}node.disconnect();node=null}}
 // A read's recording is fetched only when somebody turns the sound on. Without it the captions still carry the read.
 const load=async a=>{if(a.voice&&!a.track)try{const r=await fetch('/'+a.voice.file);if(!r.ok)throw 0;a.track=(await ctx.decodeAudioData(await r.arrayBuffer())).getChannelData(0)}catch{a.track=[]}}
 function hear(dest){
  hush();const a=shown[now];if(!ctx||!playing||!(sound||dest)||!a?.voice)return
  if(a.voice&&!a.track){load(a).then(()=>{if(shown[now]===a&&playing)hear(dest)});return}
  const pcm=a.pcm||=kit.sound(a,ctx.sampleRate,a.track),buffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate)
  buffer.copyToChannel(pcm,0);node=ctx.createBufferSource();node.buffer=buffer
  if(dest)node.connect(dest);if(sound)node.connect(ctx.destination);node.start(0,Math.min(t,a.seconds-.05))
 }
 function ui(){
  const it=items[now];if(!it)return
  it.el.classList.toggle('paused',!playing);it.stage.setAttribute('aria-label',(playing?'Pause':'Play')+' · '+shown[now].title)
  for(const b of root.querySelectorAll('[data-act=sound]')){b.textContent=sound?'Sound on':'Sound off';b.setAttribute('aria-pressed',sound)}
 }
 function tick(at){
  if(!root.isConnected)return stop()
  if(!playing)return
  if(prev)t+=Math.min(.1,(at-prev)/1000)
  prev=at
  const a=shown[now]
  if(t>=a.seconds){
   if(recorder){paint(now,a.seconds);playing=false;recorder.stop();return}
   t=0;hear()
  }
  paint(now,t);items[now].bar.style.transform='scaleX('+t/a.seconds+')';raf=requestAnimationFrame(tick)
 }
 function play(){if(now<0)return;cancelAnimationFrame(raf);playing=true;prev=0;hear();ui();raf=requestAnimationFrame(tick)}
 function pause(){playing=false;cancelAnimationFrame(raf);hush();if(now>=0)ui()}
 function go(i){
  if(i===now||recorder||!items[i])return
  pause();if(now>=0){size(now,540);paint(now,1.8)}
  now=i;t=0;size(now,1080)
  if(still){t=shown[i].seconds;paint(i,t);t=0;ui()}else play()
 }
 function stop(){pause();seen?.disconnect();document.removeEventListener('visibilitychange',hidden)}
 const hidden=()=>{if(document.hidden&&!recorder)pause()}
 document.addEventListener('visibilitychange',hidden);stopStories=stop
 const audio=()=>{ctx||=new AudioContext();return ctx.resume()}
 async function save(note){
  const it=items[now],a=shown[now],type=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(x=>window.MediaRecorder?.isTypeSupported(x))
  if(!type||!it.cv.captureStream){note.textContent='This browser cannot save video. Try current Chrome or Safari.';return}
  pause();await audio();await load(a)
  const dest=ctx.createMediaStreamDestination(),stream=it.cv.captureStream(30),chunks=[]
  stream.addTrack(dest.stream.getAudioTracks()[0])
  const finish=()=>{recorder=null;root.classList.remove('saving')}
  recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8e6});root.classList.add('saving')
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  recorder.onerror=()=>{finish();note.textContent='The video could not be saved.'}
  recorder.onstop=()=>{
   const whole=t>=a.seconds;finish();hush();stream.getTracks().forEach(x=>x.stop());if(!root.isConnected)return
   if(!whole){note.textContent='Saving stopped. Keep this page open until it finishes.';return}
   const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(chunks,{type}));link.download='boiler-room-'+a.id+'-'+a.through+(type.includes('mp4')?'.mp4':'.webm');link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);note.textContent='Video saved.';t=0;play()
  }
  note.textContent='Recording '+Math.round(a.seconds)+' seconds. Keep this page open.'
  t=0;paint(now,0);recorder.start();playing=true;prev=0;hear(dest);ui();raf=requestAnimationFrame(tick)
 }
 function facts(a){
  if(a.type==='read')return Object.values(a.levels).sort((x,y)=>a.at(y.ref)-a.at(x.ref)).map(l=>`<div class=fact><span>${esc(l.label)}</span><b>${kit.price(a.at(l.ref))}</b></div>`).join('')
  if(a.type==='score')return a.groups.map(g=>`<div class=fact><span>${g.label}</span><b>${g.names.length}</b></div>`).join('')
  const c=a.card;return [['Direction',a.k>0?'Long':'Short'],['Trigger',kit.price(c.trigger)],['Entry',kit.price(c.entry)],['Stop',kit.price(c.stop)],['Target',kit.price(c.target)],...(a.n?[['Close '+kit.short(a.through),kit.price(a.close)],['Since the plan',kit.signed(a.move)+'%']]:[]),...(a.status==='Open'?[['Open result',kit.signed(a.r,2)+'R']]:[])].map(([x,y])=>`<div class=fact><span>${x}</span><b>${y}</b></div>`).join('')
 }
 function fill(target){
  pause();seen?.disconnect();now=-1
  const test=kinds.find(x=>x[0]===kind)[1];shown=stories.filter(test)
  root.innerHTML=`<div class="bar storybar"><div class=filters>${kinds.map(([x,f])=>`<button data-kind="${x}" class="${x===kind?'selected':''}" aria-pressed="${x===kind}">${x} ${stories.filter(f).length}</button>`).join('')}</div><div class="flex desktop"><button class=btn data-step=-1>↑ Previous</button><button class=btn data-step=1>Next ↓</button></div></div>
  <div class=stories tabindex=0 aria-label="Trade idea stories">${shown.map((a,i)=>`<article class=story data-i=${i}><div class=reel><button class=reelstage aria-description="${esc(a.text)}"><canvas width=540 height=960></canvas></button><i class=reelbar></i><div class=reelacts>${a.voice?'<button class=btn data-act=sound></button>':''}<button class=btn data-act=share>Share</button><button class=btn data-act=save>Save video</button></div></div><div class="panel pad storyinfo"><small>${a.type==='read'?esc(a.symbol)+' · PRICE ACTION · '+esc(a.stamp):a.type==='score'?'ALL TRADE IDEAS':esc(a.card.symbol)+' · '+esc(a.card.group).toUpperCase()} · ${Math.round(a.seconds)} SEC</small><h2>${esc(a.title)}</h2><p>${esc(a.lesson||a.text)}</p>${a.voice?`<p class=dim>Narrated by ${esc(a.voice.by)}</p>`:''}${facts(a)}<div class=tags>${a.type==='read'?link(a.url,'Price source'):a.type==='score'?'<button class=btn data-act=record>Track record</button>':'<button class=btn data-act=plan>Open the plan</button>'+link(a.card.url,'Price source')}</div><p class=storynote role=status></p></div></article>`).join('')}</div>`
  const box=root.querySelector('.stories')
  items=[...root.querySelectorAll('.story')].map(el=>{const cv=el.querySelector('canvas');return {el,cv,g:cv.getContext('2d'),stage:el.querySelector('.reelstage'),bar:el.querySelector('.reelbar'),note:el.querySelector('.storynote')}})
  items.forEach((it,i)=>{it.g.scale(.5,.5);it.stage.setAttribute('aria-label','Play · '+shown[i].title);paint(i,1.8)})
  seen=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)go(+e.target.dataset.i);else if(+e.target.dataset.i===now&&!recorder)pause()},{threshold:.6})
  const first=Math.max(0,shown.findIndex(a=>a.id===target));if(first)box.scrollTop=items[first].el.offsetTop-box.offsetTop
  items.forEach(it=>seen.observe(it.el))
  const step=d=>{if(!recorder)items[Math.min(items.length-1,Math.max(0,now+d))]?.el.scrollIntoView({behavior:still?'auto':'smooth',block:'nearest'})}
  box.onkeydown=e=>{if(e.target!==box)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();step(e.key==='ArrowDown'?1:-1)}if(e.key===' '){e.preventDefault();playing?pause():play()}}
  root.onclick=async e=>{
   const b=e.target.closest('button');if(!b||recorder)return
   if(b.dataset.kind){kind=b.dataset.kind;return fill()}
   if(b.dataset.step)return step(+b.dataset.step)
   const i=+b.closest('.story').dataset.i,a=shown[i],note=items[i].note
   if(i!==now)go(i)
   if(b.classList.contains('reelstage'))return playing?pause():play()
   const act=b.dataset.act
   if(act==='sound'){sound=!sound;if(sound)await audio();hear();ui()}
   if(act==='plan')openIdea(a.card.symbol)
   if(act==='record')nav(4)
   if(act==='save')save(note)
   if(act==='share'){const url=location.origin+'/#social/'+a.id;try{if(navigator.share)await navigator.share({title:a.title,url});else{await navigator.clipboard.writeText(url);note.textContent='Link copied.'}}catch(err){if(err.name!=='AbortError')note.textContent=url}}
  }
  ui()
 }
 fill(wanted)
 return stories
}

let episodes,reads,depth,scripts
window.social=async()=>{
 const root=$('app')
 root.innerHTML='<p role=status>Loading Social Feed…</p>'
 try{
 episodes??=await fetch('/episodes.json').then(r=>r.json())
 depth??=await fetch('/depth.json').then(r=>r.ok?r.json():null).catch(()=>null)
 scripts??=await fetch('/scripts.json').then(r=>r.ok?r.json():null).catch(()=>null)
 reads??=await fetch('/reads.json').then(r=>r.ok?r.json():[]).catch(()=>[])
 if(page!==8)return
 let [_,key,mode]=location.hash.split('/')
 let active=episodes.find(x=>x.id===key)||episodes.find(x=>x.wide)||episodes[0]
 const lesson=episodes.some(e=>e.id===key)
 let audio=mode==='listen',filter='All'
 root.innerHTML=`<div class="bar hero social-hero"><div><h1>Social Feed</h1><p>Price action reads and trade idea updates</p></div></div>
 <section id=storyFeed></section>
 <div class="bar hero lessons" id=lessons><div><h2>Narrated lessons</h2><p>The Desk · Narrated by Ellis (AI) · Daily candles</p></div><div class=filters id=mediaFilters></div></div>
 <div class=studio><section id=feature></section><section class=queue><div class=bar><h2>Episodes</h2><span class=dim id=epCount></span></div><div id=epList></div><p class=foot>Historical examples · December 7–11, 2026<br>Hypothetical trades exclude fees and slippage unless stated. Educational use only.</p></section></div>${deskFeature()}`
 bindStudy()
 storyFeed($('storyFeed'),key,reads)
 function list(){
 $('mediaFilters').innerHTML=['All','Shorts','Long form','Audio'].map(x=>`<button class="${x===filter?'selected':''}" aria-pressed="${x===filter}">${x}</button>`).join('')
 const ls=episodes.filter(e=>filter==='Shorts'?!e.wide:filter==='Long form'?e.wide:true)
 $('epCount').textContent=ls.length+' available'
 $('epList').innerHTML=ls.map(e=>`<button class="ep ${e===active?'now':''}" data-id="${e.id}" aria-pressed="${e===active}"><span class=thumb><img alt="" src="/${e.id}.jpg?v=10"><span>${clock(e.seconds)}</span></span><span><small>${audio?'Audio':e.wide?'Long form':'Short'} · ${Object.keys(e.sources).join(' / ')}</small><b>${esc(e.name)}</b><small>${e===active?'Selected':'The Desk'}</small></span></button>`).join('')
 }
 function show(start=0,resume=false){
document.getElementById("episode")?.pause()
 const e=active,el=audio?'audio':'video'
 if(lesson||resume||audio)history.replaceState(null,'','#social/'+e.id+(audio?'/listen':''))
 $('feature').innerHTML=`<article class="panel episode"><div class="stage ${audio?'listen':e.wide?'wide':'short'}">
 ${audio?'<div class="soundmark" aria-hidden=true>'+Array.from({length:37},(_,i)=>'<i style="height:'+Math.round(14+Math.abs(Math.sin(i*1.27))*Math.sin(i/37*Math.PI)*70)+'px"></i>').join('')+'</div>':''}
 <${el} controls playsinline preload=metadata aria-label="${esc(e.name)}" id=episode src="/${e.id}.mp4?v=10" ${audio?'':'poster="/'+e.id+'.jpg?v=10"'}>${audio?'':`<track kind=captions label="English" srclang=en src="/${e.id}.vtt?v=10">`}</${el}></div>
 <div class=pad><div class=bar><small>THE DESK · ${clock(e.seconds)} · ${Object.keys(e.sources).join(' / ')}</small><div class=flex><button class=btn id=swap>${audio?'Watch video':'Listen only'}</button><button class=btn id=shareEp>Share</button></div></div>
 <h2>${esc(e.name)}</h2><p class=dim>${esc(e.desc)}</p>
 <div class=bar><b id=cue aria-live=polite></b><select id=chapters aria-label="Jump to chapter">${e.chapters.map((c,i)=>`<option value="${i}">${clock(c.t)} · ${esc(c.title)}</option>`).join('')}</select></div>
 <details><summary>Transcript &amp; timestamps</summary>${e.chapters.map((c,i)=>`<p><button data-cue="${i}">${clock(c.t)} · ${esc(c.title)}</button><br>${esc(c.text)}</p>`).join('')}</details>
 <div class=tags>${Object.entries(e.sources).map(([s,url])=>link(url,s+' history')).join('')}<a class=btn href="/${e.id}.mp4?v=10" download>Download MP4</a></div><p id=notice role=status></p></div></article><div class="panel pad space" id=episodeTV></div>`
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
 $('shareEp').onclick=async()=>{try{const url=location.origin+'/#social/'+e.id+(audio?'/listen':'');if(navigator.share)await navigator.share({title:e.name,url});else{await navigator.clipboard.writeText(url);$('notice').textContent='Link copied.'}}catch(err){if(err.name!=='AbortError')$('notice').textContent=location.href}}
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
 if(lesson)$('lessons').scrollIntoView({block:'start'})
 }catch(err){if(page===8)root.textContent='Could not load episodes. Refresh to try again.'}
}
})()
