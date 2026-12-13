const evmAddress=x=>/^0x[0-9a-f]{40}$/i.test(x)
const networks={eth:['eth','ethereum','etherscan.io'],base:['base','base','basescan.org'],arbitrum:['arbitrum','arbitrum','arbiscan.io'],optimism:['optimism','optimism','optimistic.etherscan.io'],polygon_pos:['polygon','polygon','polygonscan.com']}
const crv='0xd533a949740bb3306d119cc777fa900ba034cd52',frax='0x3432b6a60d23ca0dfca7761b7ab56459d9c964d0'
const protocols={
 [crv]:{name:'Curve · CRV',mechanism:'Traders pay swap fees. Liquidity providers and the protocol can receive different portions. Locking CRV creates nontransferable veCRV voting power. Eligible lockers can claim distributions through the fee distributor. Simply holding CRV does not confer that payout.',test:'Compare actual crvUSD distributions per unit of voting power with new CRV emissions, lock expiry and the opportunity cost of illiquidity. More pool volume can coexist with falling rewards per vote.',docs:'https://docs.curve.finance/developer/fees/fee-distributor/',related:{'Voting escrow':'0x5f3b5dfeb7b28cdbd7faba78963ee202a494e2a2','Fee distributor':'0xd16d5ec345dd86fb63c6a9c43c517210f1027914'}},
 [frax]:{name:'Frax · FRAX (formerly FXS)',mechanism:'This is the Ethereum asset formerly called FXS. Distinguish it from a dollar stablecoin. Locking for veFRAX can give voting power and ecosystem benefits. A vote is not a contractual claim on the protocol’s balance sheet.',test:'Reconcile supply across bridges before measuring dilution. Check actual rewards to lockers, who can change mint permissions and whether demand survives lower incentives. Do not count stablecoin backing as equity for this token.',docs:'https://docs.frax.com/fraxtal/frax/veFRAX',related:{}}
}
function digest(chain,address,token,holders,code,pairs){
 const [host,dex,scan]=networks[chain],id=address.toLowerCase()
 const profile=chain==='eth'?protocols[id]:undefined
 const total=Number(token?.total_supply),dec=Number(token?.decimals)
 const rows=(holders?.items||[]).filter(h=>evmAddress(h.address?.hash)&&Number(h.value)>=0).slice(0,10).map(h=>{
 const key=h.address.hash.toLowerCase(),tag=Object.entries(profile?.related||{}).find(([,v])=>v===key)?.[0]
 return {address:key,contract:h.address.is_contract??null,label:tag||h.address.name||null,percent:total>0?Number(h.value)/total*100:null}
 })
 const sum=rows.reduce((s,h)=>s+h.percent,0)
 const markets=(Array.isArray(pairs)?pairs:[]).filter(p=>p.chainId===dex&&[p.baseToken?.address,p.quoteToken?.address].some(a=>a?.toLowerCase()===id)&&evmAddress(p.pairAddress)&&p.liquidity?.usd>0).map(p=>({pool:p.pairAddress,pair:p.baseToken.symbol+' / '+p.quoteToken.symbol,venue:p.dexId,liquidity:+p.liquidity.usd,volume:p.volume?.h24??null})).sort((a,b)=>b.liquidity-a.liquidity)
 const unique=[...new Map(markets.map(m=>[m.pool.toLowerCase(),m])).values()]
 const functions=(code?.abi||[]).filter(f=>f.type==='function')
 const reads=functions.filter(f=>['view','pure'].includes(f.stateMutability)||f.constant).map(f=>f.name)
 const controls=functions.filter(f=>!reads.includes(f.name)&&/mint|blacklist|blocklist|upgrade|set.*(admin|owner|fee|tax|oracle|time|implementation)|pause|grantrole|setrole|burn|freeze/i.test(f.name)).map(f=>f.name)
 return {chain,address:id,profile,symbol:token?.symbol,supply:total>0&&Number.isInteger(dec)&&dec>=0&&dec<=36?total/10**dec:null,holders:token?.holders_count??null,rows,top10:rows.length===10&&total>0&&sum<=100.01?sum:null,verified:code?.is_verified??null,proxy:code?.proxy_type,implementations:code?.implementations?.map(x=>x.address_hash).filter(evmAddress),reads,controls,markets:unique.slice(0,6),observedPools:unique.length,observedLiquidity:unique.reduce((s,m)=>s+m.liquidity,0)||null,explorer:'https://'+scan+'/address/',blockscout:'https://'+host+'.blockscout.com/token/'+id,dex:'https://dexscreener.com/'+dex+'/',valuation:null,notice:'Address balances are not beneficial ownership. Pool reserves are not executable depth. ABI names do not establish who holds permissions. No earnings claim assumed.'}
}
async function contractData(chain,address){
 if(!Object.hasOwn(networks,chain)||!evmAddress(address))throw Error('Unsupported network or address')
 const [host,dex]=networks[chain],id=address.toLowerCase(),base='https://'+host+'.blockscout.com/api/v2/'
 const saved=chain==='eth'&&jsonFile('contracts.json')[id]
 const get=async url=>{try{const r=await fetch(url,{signal:AbortSignal.timeout(7000),redirect:'error'});if(r.ok)return await r.json()}catch{}}
 const inputs=await Promise.all([base+'tokens/'+id,base+'tokens/'+id+'/holders',base+'smart-contracts/'+id,'https://api.dexscreener.com/token-pairs/v1/'+dex+'/'+id].map(get))
 const fresh=digest(chain,id,...inputs)
 if(saved&&(!fresh.rows.length||!fresh.observedPools||!fresh.supply||!fresh.reads.length))return {...saved,snapshot:true}
 return {...fresh,fetched:new Date().toISOString(),snapshot:false}
}
