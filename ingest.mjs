import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const file='research/history.json',before=fs.readFileSync(file,'utf8'),old=JSON.parse(before),src=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const end=src.close,day=86400000
assert(/^\d{4}-\d{2}-\d{2}$/.test(end)&&Date.parse(end)<=Date.now()&&end>old.NQ.rows.at(-1)[0])
for(const [k,m] of Object.entries(old)){
 const add=src.bars[k]
 assert(add?.length&&add.at(-1)[0]===end,k+' missing')
 for(const r of add){assert(r.length===6&&/^\d{4}-\d{2}-\d{2}$/.test(r[0])&&r[0]>m.rows.at(-1)[0]&&Date.parse(r[0])-Date.parse(m.rows.at(-1)[0])<=5*day&&r.slice(1).every(Number.isFinite),k);m.rows.push(r)}
}
const snapshot='research/editions/'+end+'.json',out=fs.readFileSync('public/ideas.json')
assert(!fs.existsSync(snapshot))
try{
 fs.writeFileSync(file,JSON.stringify(old,null,1))
 for(const f of ['engine.mjs','check.mjs'])execFileSync('node',[f],{stdio:'inherit'})
}catch(e){fs.writeFileSync(file,before);fs.writeFileSync('public/ideas.json',out);fs.rmSync(snapshot,{force:true});throw e}
