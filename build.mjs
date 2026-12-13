import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
let files={}
for(let name of ['index.html','data.json','ideas.json','app.js','market.js','subnets.js','dex.js','market.css','source.zip']){
 const type={html:'text/html; charset=utf-8',css:'text/css',js:'application/javascript',zip:'application/zip',json:'application/json'}[name.split('.').pop()]
 files[name]=[type,fs.readFileSync('public/'+name,name==='source.zip'?'base64':'utf8')]
}
files['index.css']=['text/css',read('public/index.html').split('<style>')[1].split('</style>')[0]+read('public/market.css')]
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true})
if(fs.existsSync('.openai/hosting.json'))fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.writeFileSync('dist/server/index.js','const files='+JSON.stringify(files)+',ADMIN='+JSON.stringify(read('admin.html'))+';\n'+read('health.mjs')+'\n'+read('worker.mjs'))
