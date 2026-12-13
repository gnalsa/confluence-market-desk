import {DatabaseSync} from 'node:sqlite'
import worker from './dist/server/index.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_usage.sql','utf8'))
const env={ADMIN_EMAIL:'owner@example.test',DB:{batch:ss=>ss.map(q=>q.run()),prepare:q=>({run:()=>db.prepare(q).run(),bind:(...args)=>({run:()=>db.prepare(q).run(...args),all:()=>({results:db.prepare(q).all(...args)})})})}}
const go=(path,h={},body)=>worker.fetch(new Request('https://desk.test'+path,{headers:h,method:body?'POST':'GET',body}),env)
const auth={'oai-authenticated-user-id':'test','oai-authenticated-user-email':'owner@example.test'}
assert.equal((await go('/api/usage')).status,401)
assert.equal((await go('/api/usage',{...auth,'oai-authenticated-user-email':'other@example.test'})).status,403)
assert.equal((await go('/admin.html')).status,404)
assert((await (await go('/admin')).text()).includes('Sign in with ChatGPT'))
assert((await (await go('/admin',auth)).text()).includes('Usage analytics'))
const h={origin:'https://desk.test','Content-Type':'application/json'},event='{"kind":"page","subject":"Marketplace"}'
assert.equal((await go('/api/count',{},event)).status,403)
assert.equal((await go('/api/count',h,'{"kind":"page","subject":"other"}')).status,400)
for(let i=0;i<2;i++)assert.equal((await go('/api/count',h,event)).status,204)
assert.equal((await (await go('/api/usage',auth)).json()).results[0].total,2)
for(const path of ['/','/ideas.json','/source.zip','/dex.js'])assert.equal((await go(path)).status,200)
console.log('Authorization, database counting, and public routes passed')
const healthReport=await (await go('/api/health')).json()
assert.equal(healthReport.markets,JSON.parse(fs.readFileSync('public/ideas.json')).cards.length)
assert.deepEqual(healthReport.invalid,[])
assert((await (await go('/')).text()).includes('Boiler Room Market'))
assert((await (await go('/admin',auth)).text()).includes("fetch('/api/health')"))
for(const {id} of await (await go('/episodes.json')).json()){
 const r=await go('/'+id+'.mp4',{Range:'bytes=0-15'})
 assert.equal(r.status,206)
 assert.equal(Buffer.from(await r.arrayBuffer()).toString('ascii',4,8),'ftyp')
 assert.equal((await go('/'+id+'.vtt')).headers.get('Content-Type').split(';')[0],'text/vtt')
 const tail=await go('/'+id+'.mp4',{Range:'bytes=-32'})
 assert.equal((await tail.arrayBuffer()).byteLength,32)
 assert.equal((await go('/'+id+'.mp4',{Range:'bytes=999999999-'})).status,416)
}
console.log('Social Feed media and seeking passed')
