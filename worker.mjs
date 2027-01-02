const allowed={
 page:['Marketplace','Equity','Screener','Research','Record','Method','DEX','Subnets','Social'],
 media:['lab audio','lab video','reclaim audio','reclaim video','risk audio','risk video'],
 provider:['Robinhood','Coinbase','Base','TradingView','GeckoTerminal'],
 pool:['DEX']
}
allowed.chart=allowed.idea=['NQ','ES','YM','CL','GC','ZN','ETH','ZEC','BTC','NVDA','AMD','TSLA','SPCX','ANT','GOOGL','BAC','ACGL','DVN','GM']
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'}
function send(content,status=200,type='text/plain; charset=utf-8'){return new Response(content,{status,headers:{...headers,'Content-Type':type}})}
const html='text/html; charset=utf-8'
export default {async fetch(req,env){
 const u=new URL(req.url),path=u.pathname
 if(path==='/api/owner/wrap')return wrapPassword(req,u,env)
 if(path==='/mcp'||path.startsWith('/api/v1/'))return agents(req,u,env)
 if(path==='/agents')return send(files['agents.html'][1],200,html)
 if(path==='/tested')return send(files['tested.html'][1],200,html)
 if(path==='/api/count'){
  if(req.method!=='POST'||req.headers.get('Origin')!==u.origin||req.headers.get('Content-Type')!=='application/json')return send('Denied',403)
  if(req.headers.get('DNT')==='1'||req.headers.get('Sec-GPC')==='1')return send(null,204)
  if(Number(req.headers.get('content-length'))>160)return send('Too large',413)
  const body=await req.text()
  if(body.length>160)return send('Too large',413)
  let event;try{event=JSON.parse(body)}catch{return send('Invalid',400)}
  const {kind,subject}=event||{}
  if(typeof kind!=='string'||!Object.hasOwn(allowed,kind)||!allowed[kind].includes(subject)||Object.keys(event).length!==2)return send('Invalid',400)
  await env.DB.batch([env.DB.prepare("INSERT INTO usage_daily(day,kind,subject,total) VALUES(date('now'),?,?,1) ON CONFLICT(day,kind,subject) DO UPDATE SET total=total+1").bind(kind,subject),env.DB.prepare("DELETE FROM usage_daily WHERE day < date('now','-89 days')")])
  return send(null,204)
 }
 if(!['GET','HEAD'].includes(req.method))return send('Unsupported',405)
 if(path==='/api/quotes')return send(JSON.stringify(await cachedQuotes()),200,'application/json')
 if(path==='/api/health')return send(JSON.stringify(health(JSON.parse(files['ideas.json'][1]))),200,'application/json')
 if(['/admin','/admin/','/api/usage'].includes(path)){
  const id=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
  if(!id||!email){
   if(path==='/api/usage')return send('Sign-in required',401)
   return send('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Owner sign-in</title><link rel="stylesheet" href="/index.css"><main style="max-width:520px;margin:10vh auto"><section class="panel pad"><h1>Owner analytics</h1><p class="note">Sign in with the authorized ChatGPT account to view aggregate activity.</p><a class="btn cta" target="_top" href="/signin-with-chatgpt?return_to=%2Fadmin">Sign in with ChatGPT</a> <a class=btn href="/">Marketplace</a></section></main>',200,html)
  }
  if(!env.ADMIN_EMAIL||email!==env.ADMIN_EMAIL.trim().toLowerCase())return send('Access limited to the site owner.',403)
  if(path!=='/api/usage')return send(ADMIN,200,html)
  const n=Number(u.searchParams.get('days')||7)
  if(![1,7,30,90].includes(n))return send('Invalid interval',400)
  const {results}=await env.DB.prepare("SELECT day,kind,subject,total FROM usage_daily WHERE day >= date('now',?) ORDER BY day DESC").bind('-'+(n-1)+' days').all()
  return send(JSON.stringify({days:n,results}),200,'application/json')
 }
 const key=path==='/'?'index.html':path.slice(1)
 if(!Object.hasOwn(files,key))return send('Not found',404)
 const [mime,value]=files[key]
 if(mime==='image/jpeg'||mime==='video/mp4'){
 const raw=atob(value),size=raw.length,bytes=new Uint8Array(size)
 for(let i=0;i<size;i++)bytes[i]=raw.charCodeAt(i)
 const h={...headers,'Content-Type':mime,'Accept-Ranges':'bytes','Cache-Control':'public, max-age=3600'}
 let start=0,end=size-1,status=200
 const part=/^bytes=([0-9]*)-([0-9]*)$/.exec(req.headers.get('Range')||'')
 if(part&&(part[1]||part[2])){
 start=part[1]?Number(part[1]):Math.max(0,size-Number(part[2]))
 if(part[1]&&part[2])end=Math.min(end,Number(part[2]))
 if(start>end)return new Response(null,{status:416,headers:{...h,'Content-Range':'bytes */'+size}})
 status=206
 h['Content-Range']='bytes '+start+'-'+end+'/'+size
 }
 h['Content-Length']=String(end-start+1)
 return new Response(req.method==='HEAD'?null:bytes.subarray(start,end+1),{status,headers:h})
 }
 return send(req.method==='HEAD'?null:key.endsWith('.zip')?Uint8Array.from(atob(value),c=>c.charCodeAt(0)):value,200,mime)
}}
