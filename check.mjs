import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const prev=fs.readFileSync('public/ideas.json','utf8')
const {replay,signal}=await import('./engine.mjs')
assert.equal(fs.readFileSync('public/ideas.json','utf8'),prev,'Run node engine.mjs before packaging')
for(let f of ['app','market','subnets','dex'])execFileSync('node',['--check','public/'+f+'.js'])
const d=JSON.parse(prev),p={side:1,entry:10,trigger:11,target:14,stop:8}
const c=['1',10,13,9,12],e=['2',11,12,9,11]
for(const [r,out] of [[[c],'Confirmed'],[[c,e],'Open'],[[c,e,['3',11,15,7,14]],'Ambiguous'],[[c,e,['3',11,15,9,14]],'Target'],[[c,e,['3',11,12,7,8]],'Stopped'],[[['1',9,13,7,12]],'Invalidated'],[[c,['2',13,15,11,14]],'Missed']])assert.equal(replay(p,r).status,out)
assert.equal(replay({side:-1,entry:10,trigger:9,target:6,stop:12},[['1',10,11,8,8],['2',9,10,8,9],['3',8,9,5,6]]).status,'Target')
assert.equal(d.execution,false)
assert.equal(new Set(d.cards.map(a=>a.symbol)).size,d.cards.length)
for(const a of d.cards){
 assert(a.side*(a.target-a.entry)>0&&a.side*(a.entry-a.stop)>0)
 assert.equal(a.bars.at(-1)[0],d.asOf)
 assert(a.rr>0&&Number.isFinite(a.rr))
}
assert.equal(new Set(d.sources.items.map(r=>r[2])).size,d.sources.items.length)
for(const [date,channel,id] of d.sources.items){assert(d.sources.channels.includes(channel)&&/^[A-Za-z0-9_-]{11}$/.test(id));assert(Number.isFinite(Date.parse(date)))}
for(const j of d.journal){if(j.entered)assert(j.entered>j.confirmed);if(j.confirmed)assert(j.confirmed>j.date)}
assert(!/[<>]/.test(prev.replaceAll(' & ',' '))||!prev.includes('<'))
console.log('Passed state transitions and edition checks')
const study=Function(fs.readFileSync('public/subnets.js','utf8')+'\nreturn subnetStudy')()
const bars=Array.from({length:21},(_,i)=>({time:new Date(i*1000).toISOString(),open_tao:5,high_tao:6,low_tao:4,close_tao:5}))
assert.equal(study(bars,1000,21000).ema,5)
bars[20].low_tao=3
assert.equal(study(bars,1000,21000).signal,'Possible spring')
assert.equal(study(bars,1000,20000),null)
assert.equal(study(bars,1000,22000),null)
bars[20].close_tao=7
assert.equal(study(bars,1000,21000),null)
import {health} from './health.mjs'
const at=Date.parse(d.asOf)
assert.equal(health(d,at).status,'ok')
assert.equal(health(d,at+4*86400000).status,'review')
const bad=structuredClone(d)
bad.cards[0].bars[0][2]=-Infinity
assert.deepEqual(health(bad,at).invalid,[d.cards[0].symbol])
const directory=Function(fs.readFileSync('public/subnets.js','utf8')+'\nreturn subnetDirectory')()
const first={_embedded:{subnets:[{netuid:64,name:'Chutes'}]},_links:{next:{href:'https://example.test/bittensor/subnets?cursor=next'}}}
const fail=async()=>{throw Error('offline')}
await assert.rejects(directory(fail,'https://example.test/'))
const partial=await directory(async p=>p.includes('cursor')?fail():first,'https://example.test/')
assert.equal(partial.map.size,1)
assert(partial.path)
console.log(health(d))
execFileSync('node',['--check','public/social.js'])
const episodes=JSON.parse(fs.readFileSync('public/episodes.json'))
assert(episodes.some(x=>x.wide&&x.seconds>=240)&&episodes.some(x=>!x.wide&&x.seconds<60))
for(const e of episodes){
 assert(/^[a-z0-9-]+$/.test(e.id)&&e.chapters[0].t===0)
 assert(e.chapters.every((c,i)=>c.t<e.seconds&&(!i||c.t>e.chapters[i-1].t)&&c.text))
 assert(fs.readFileSync('public/'+e.id+'.vtt','utf8').startsWith('WEBVTT'))
}
