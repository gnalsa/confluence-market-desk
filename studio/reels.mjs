// Export feed stories as 1080x1920 MP4 files for posting. No paid service or network feed is used.
// node studio/reels.mjs [--draft] [--voice=FOLDER] OUTPUT_DIR [story-id ...]   (needs FFmpeg and Google Chrome or Chromium)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readAll} from './review.mjs'
const args=process.argv.slice(2),draft=args.includes('--draft'),voices=args.find(a=>a.startsWith('--voice='))?.slice(8),[dir,...ids]=args.filter(a=>!a.startsWith('--')),FPS=args.includes('--fast')?6:30,RATE=44100
if(!dir)throw Error('Usage: node studio/reels.mjs OUTPUT_DIR [story-id ...]')
const root=path.resolve(import.meta.dirname,'..'),out=path.resolve(dir)
if(out.startsWith(root+path.sep))throw Error('Choose a folder outside the repository. Media is not committed.')
fs.mkdirSync(out,{recursive:true})
const code=fs.readFileSync(path.join(root,'public/reels.js'),'utf8'),feed=JSON.parse(fs.readFileSync(path.join(root,'public/ideas.json')))
// --draft adds unapproved reads, for review copies only.
const reads=draft?readAll().map(x=>x[0]):JSON.parse(fs.readFileSync(path.join(root,'public/reads.json')))
const kit=Function(code+'\nreturn reelKit()')(),stories=kit.build(feed,reads,JSON.parse(fs.readFileSync(path.join(root,'public/depth.json'))),JSON.parse(fs.readFileSync(path.join(root,'public/scripts.json'))))
// Lower timeframe studies and their tools are private and not in this repository. Where they are installed, --draft draws them for review copies.
const desk=path.join(root,'studio/studies.mjs'),trial=draft&&fs.existsSync(desk)?(await import(desk)).allStudies():[];for(const r of trial)stories.push(kit.readStudy(r))
const unknown=ids.filter(id=>!stories.some(a=>a.id===id));if(unknown.length)throw Error('Unknown story: '+unknown.join(', '))
const chrome=[process.env.CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>p&&fs.existsSync(p))
if(!chrome)throw Error('Set CHROME to a Chrome or Chromium binary.')
// A recording is private source. It must be the exact take the captions were timed to.
function recording(v){
 if(!voices)throw Error('This read has a recording. Give its folder with --voice=FOLDER')
 const file=path.join(path.resolve(voices),path.basename(v.file))
 if(createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==v.sha256)throw Error('This is not the recording the captions were timed to: '+file)
 const b=execFileSync('ffmpeg',['-v','error','-i',file,'-f','f32le','-ac','1','-ar',RATE,'-'],{maxBuffer:2**28});return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))
}
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'brm-reels-'))
const browser=spawn(chrome,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','about:blank'],{stdio:['ignore','ignore','pipe']})
try{
 const address=await new Promise((ok,no)=>{let log='';browser.stderr.on('data',b=>{log+=b;const m=/ws:\/\/[^\s]+/.exec(log);if(m)ok(m[0])});browser.on('exit',()=>no(Error('Chrome exited: '+log)))})
 const pages=await (await fetch('http://'+new URL(address).host+'/json')).json()
 const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no})
 let n=0;const wait=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(!wait.has(m.id))return;const [ok,no]=wait.get(m.id);wait.delete(m.id);const bad=m.error||m.result.exceptionDetails;bad?no(Error(JSON.stringify(bad))):ok(m.result.result?.value)}
 const run=expression=>new Promise((ok,no)=>{wait.set(++n,[ok,no]);ws.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression,returnByValue:true}}))})
 await run(code+`;globalThis.K=reelKit();globalThis.S=K.build(${JSON.stringify(feed)},${JSON.stringify(reads)},${fs.readFileSync(path.join(root,'public/depth.json'),'utf8')},${fs.readFileSync(path.join(root,'public/scripts.json'),'utf8')}).concat(${JSON.stringify(trial)}.map(K.readStudy));globalThis.cv=document.createElement('canvas');cv.width=K.W;cv.height=K.H;globalThis.g=cv.getContext('2d',{willReadFrequently:true});0`)
 for(const a of stories.filter(a=>!ids.length||ids.includes(a.id))){
  const wav=path.join(profile,a.id+'.f32'),pcm=kit.sound(a,RATE,a.voice?recording(a.voice):null);fs.writeFileSync(wav,Buffer.from(pcm.buffer))
  const file=path.join(out,(a.type!=='plan'&&a.type!=='score'?a.id+(draft?'-DRAFT':''):a.id+'-'+a.through)+'.mp4')
  const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-','-f','f32le','-ar',RATE,'-ac','1','-i',wav,'-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-c:v','libx264','-preset',FPS<30?'veryfast':'medium','-crf','18','-af','loudnorm=I=-16:LRA=8:TP=-1.5','-ar','48000','-c:a','aac','-b:a','160k','-movflags','+faststart','-t',a.seconds.toFixed(3),file],{stdio:['pipe','inherit','inherit']})
  const done=new Promise((ok,no)=>ff.on('close',c=>c?no(Error('ffmpeg '+c)):ok()))
  for(let f=0;f<Math.round(a.seconds*FPS);f++){
   const jpg=await run(`K.draw(g,S.find(a=>a.id==='${a.id}'),${f/FPS});cv.toDataURL('image/jpeg',.95).slice(23)`)
   if(!ff.stdin.write(Buffer.from(jpg,'base64')))await new Promise(ok=>ff.stdin.once('drain',ok))
  }
  ff.stdin.end();await done;console.log(file,a.seconds.toFixed(1)+'s')
 }
 ws.close()
}finally{browser.kill();await new Promise(ok=>setTimeout(ok,400));fs.rmSync(profile,{recursive:true,force:true,maxRetries:5})}
