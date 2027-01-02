import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
let files={}
const lessons=JSON.parse(read('public/episodes.json'))
for(const lesson of lessons){
 for(const [ext,type] of Object.entries({jpg:'image/jpeg',mp4:'video/mp4',vtt:'text/vtt; charset=utf-8'})){
 const name=lesson.id+'.'+ext
 files[name]=[type,fs.readFileSync('public/'+name,ext==='vtt'?'utf8':'base64')]
 }
}
for(let name of ['contracts.json','contracts.js','agents.html','brm-mac.zip','structure.js','intervals.js','reels.js','social.js','episodes.json','reads.json','depth.json','scripts.json','index.html','data.json','ideas.json','app.js','market.js','subnets.js','dex.js','market.css','source.zip']){
 const type={html:'text/html; charset=utf-8',css:'text/css',js:'application/javascript',zip:'application/zip',json:'application/json'}[name.split('.').pop()]
 files[name]=[type,fs.readFileSync('public/'+name,name.endsWith('.zip')?'base64':'utf8')]
}
for(const {voice} of JSON.parse(read('public/reads.json')))if(voice)files[voice.file]=['audio/mp4',fs.readFileSync('public/'+voice.file,'base64')]
files['index.css']=['text/css',read('public/index.html').split('<style>')[1].split('</style>')[0]+read('public/market.css')]
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true})
if(fs.existsSync('.openai/hosting.json'))fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
files['board.js']=['application/javascript',read('public/board.js')]
fs.writeFileSync('dist/server/index.js','const files='+JSON.stringify(files)+',ADMIN='+JSON.stringify(read('admin.html'))+';\n'+read('health.mjs')+'\n'+['local-client/catalog.mjs','public/intervals.js','public/structure.js','public/subnets.js','public/contracts.js','agents.mjs','quotes.mjs','worker.mjs'].map(f=>read(f).split("if(typeof window!=='undefined')")[0]).join('\n'))
