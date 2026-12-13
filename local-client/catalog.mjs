const symbol={type:'string',pattern:'^[A-Za-z0-9.-]{1,12}$'}
const limit={type:'integer',minimum:1,maximum:30}
const define=(name,description,properties={},required=[])=>({name,description,inputSchema:{type:'object',properties,required,additionalProperties:false}})
export const tools=[
 define('markets','List dated daily scenarios. Filter by asset class, long or short. No order execution.',{group:{type:'string',enum:['Stocks','Crypto','Indices','Bonds','Commodities']},direction:{type:'string',enum:['long','short']},limit}),
 define('idea','Read one conditional daily setup, trigger, invalidation, risk and source.',{symbol},['symbol']),
 define('candles','Read archived OHLC candles. Weekly candles aggregate the available daily history and may include partial weeks.',{symbol,interval:{type:'string',enum:['1D','1W']},limit},['symbol']),
 define('graham','Screen stocks by absolute percentage gap to 80% of the Graham number, or look up a ticker.',{symbol,within:{type:'integer',minimum:0,maximum:100},limit}),
 define('journal','Review simulated trade outcomes. Historical simulations are not live performance.',{symbol,limit}),
 define('subnet','Read Bittensor TAO per alpha price history and technical study by numeric subnet ID. Requires provider availability.',{netuid:{type:'integer',minimum:1,maximum:65535},interval:{type:'string',enum:['1H','1D','1W']}},['netuid']),
 define('contract','Read token holders, pool reserves, public contract methods, economic claims and source timestamps. No signing.',{chain:{type:'string',enum:['eth','base','arbitrum','optimism','polygon_pos']},address:{type:'string',pattern:'^0x[0-9a-fA-F]{40}$'}},['chain','address']),
 define('pool_context','Compare closed 1H, 4H, 1D and 1W structure for a GeckoTerminal pool in USD. Pass the pool address, not the token.',{chain:{type:'string',pattern:'^[a-z0-9_-]{1,40}$'},pool:{type:'string',pattern:'^[A-Za-z0-9_-]{12,130}$'}},['chain','pool']),
 define('lessons','List educational episodes or read an episode transcript.',{id:{type:'string',enum:['lab','risk','reclaim']}}),
 define('health','Read edition date, age, data quality and research coverage.')
]
export function validate(name,input={},query=false){
 const s=tools.find(t=>t.name===name)?.inputSchema
 if(!s||!input||typeof input!=='object'||Array.isArray(input))throw Error('Unknown tool or invalid arguments')
 const out={}
 for(let [k,v] of Object.entries(input)){
  if(!Object.hasOwn(s.properties,k))throw Error('Unexpected argument')
  const f=s.properties[k]
  if(f.type==='integer'){
   if(query&&typeof v==='string'&&/^\d+$/.test(v))v=Number(v)
   if(!Number.isSafeInteger(v)||v<f.minimum||v>f.maximum)throw Error('Invalid '+k)
  }else if(typeof v!=='string'||f.enum&&!f.enum.includes(v)||f.pattern&&!new RegExp(f.pattern).test(v))throw Error('Invalid '+k)
  out[k]=k==='symbol'?v.toUpperCase():v
 }
 if(s.required.some(k=>!Object.hasOwn(out,k)))throw Error('Missing required input')
 return out
}
