import test from 'node:test'
import assert from 'node:assert/strict'
import {query,ask,rpc,start,origin} from './app.mjs'
import {tools,validate} from './catalog.mjs'
test('tool boundaries',async()=>{
 assert.equal((await rpc({method:'tools/list',id:2})).result.tools.length,tools.length)
 assert.throws(()=>validate('idea',{symbol:'NVDA',url:'bad'}))
 assert.throws(()=>validate('graham',{within:-1}))
 assert.throws(()=>validate('send',{}))
})
test('Ollama plan and x402 stop with mocked services',async()=>{
 const old=globalThis.fetch;let calls=[]
 globalThis.fetch=async(url,opts)=>{
 const u=new URL(url)
 if(u.hostname==='127.0.0.1'){
 if(u.pathname==='/api/tags')return Response.json({models:[{name:'qwen3:4b'}]})
 const planned=JSON.stringify({calls:[{name:'idea',params:'{"symbol":"NVDA"}'}]})
 return Response.json({message:{content:JSON.parse(opts.body).format?planned:'summary'}})
 }
 assert.equal(u.origin,origin);calls.push(u.pathname+u.search)
 if(u.pathname.endsWith('/brief'))return new Response('',{status:402,headers:{'payment-required':Buffer.from('{"accepts":[]}').toString('base64')}})
 return Response.json({data:{symbol:'NVDA'}})
 }
 try{
 const out=await ask({model:'qwen3:4b',question:'private question'})
 assert.equal(out.answer,'summary')
 assert.equal((await query('brief')).status,402)
 assert.deepEqual(calls,['/api/v1/idea?symbol=NVDA','/api/v1/brief'])
 }finally{globalThis.fetch=old}
})
