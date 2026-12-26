import {Engine} from '/runtime/engine.js'
import {ActionBridgeClient} from '/runtime/action-transport.js'
import {AgentNetwork,validateNetwork} from '/runtime/kernel.js'
import {agent,normalize,checkedIds,order,dependencies} from '/logic.js'
import {zipSync,strToU8} from 'fflate'
export const siteBase=location.origin+(location.pathname.match(/^\/s\/[a-f0-9]{32}/)?.[0]||'')
export const brief=()=>fetch(siteBase+'/site.json').then(r=>r.json())
let enginePromise
export async function localAction(id,input){
 if(!enginePromise)enginePromise=(async()=>{const e=new Engine({originUrl:siteBase});e.onConsent=async()=>'decline';await e.loadTop();return e})()
 const engine=await enginePromise
 const item=[...engine.actions.entries.values()].find(a=>a.name==='run_'+id)
 if(item?.effect!=='read')throw Error('This tool is unavailable.')
 const args=Object.fromEntries(agent(id).fields.map(k=>[k,input[k]]))
 const plan=engine.actions.prepare({kind:'action',action:item.ref,arguments:args})
 const [receipt]=await engine.actions.execute(plan,async()=>true,crypto.randomUUID())
 if(receipt.status!=='succeeded'||receipt.result?.ok===false)throw Error(receipt.error||'Could not run agent.')
 return receipt.result
}
export const delay=ms=>new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms))
export async function workflow(selected,raw,step){
 const data=normalize(raw),out={}
 for(const id of order.filter(k=>selected.includes(k))){
 const sources=(dependencies[id]||[]).filter(k=>out[k])
 step(id,sources,undefined)
 const args={...data}
 if(out.space){args.guests=out.space.guests;args.hours=data.hours}
 if(out.poster){args.title=out.poster.title;args.date=out.poster.date}
 if(out.print)args.copies=out.print.quantity/args.guests
 const [r]=await Promise.all([localAction(id,args),delay(480)])
 if(id==='budget'&&((out.print&&out.print.printing!==r.printing)||(out.space&&out.space.venue!==r.venue)))throw Error('Prices changed. Run again.')
 if(id==='passes'&&out.slots)r.time=out.slots.time
 out[id]=r;step(id,sources,r)
 }
 return out
}
export function download(filename,data,type='application/json'){
 const href=URL.createObjectURL(new Blob([data],{type})),link=document.createElement('a')
 link.href=href;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(href),30000)
}
let fonts
async function svgFile(svg,num){
 if(!fonts)fonts=Promise.all(['geist','anton'].map(async f=>{
 const arr=new Uint8Array(await fetch('/'+f+'.woff2').then(r=>r.arrayBuffer()))
 return '@font-face{font-family:'+(f==='geist'?'Geist':'Anton')+';font-weight:'+(f==='geist'?'100 900':'400')+';src:url(data:font/woff2;base64,'+btoa(String.fromCharCode(...arr))+')}' }))
 const node=svg.cloneNode(true);node.setAttribute('width','1200');node.setAttribute('height','750')
 if(num)node.querySelector('.ticket text:last-child').textContent='#'+String(num).padStart(3,'0')
 const style=document.createElementNS('http://www.w3.org/2000/svg','style')
 style.textContent=(await fonts).join('');node.prepend(style)
 return new XMLSerializer().serializeToString(node)
}
export async function exportWork(out,root,data){
 const ids=Object.keys(out),zip={'results.json':strToU8(JSON.stringify(out,null,2)),'nexo.json':strToU8(JSON.stringify({agents:ids,input:data},null,2))}
 for(const id of ids){
 const svg=root.querySelector('[data-art="'+id+'"] svg')
 if(!svg)continue
 if(id==='passes')for(let i=1;i<=out.passes.guests;i++)zip['passes/'+String(i).padStart(3,'0')+'.svg']=strToU8(await svgFile(svg,i))
 else zip[id+'.svg']=strToU8(await svgFile(svg))
 }
 download('nexo-'+(ids.length===1?ids[0]:'event')+'.zip',zipSync(zip,{level:1}),'application/zip')
}
export async function releases(body){
 const res=await fetch('/api/sites',body?{method:'POST',headers:{'Content-Type':'application/json','X-Nexo':'local'},body:JSON.stringify(body)}:{})
 const data=await res.json();if(!res.ok)throw Error(data.error);return data
}
export async function probe(site){
 const base=site.url
 const load=async file=>{const r=await fetch(base+'/'+file,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error('Could not load '+file);return r.json()}
 const m=await load('agent-manifest.json'),entry=m.networks.find(n=>n.name===site.network)
 if(!entry||entry.hocon!=='./'+site.network+'.network.json')throw Error('Network mismatch')
 const def=await load(entry.hocon.slice(2))
 const validation=validateNetwork(new AgentNetwork(def,site.network))
 if(validation.errors.length)throw Error(validation.errors.join(', '))
 const bridge=new ActionBridgeClient(base+'/bridge/action-bridge.html','Nexo')
 try{
 await bridge.connect()
 const tools=await bridge.request('catalog')
 const current=site.versions.find(v=>v.version===site.active)
 const results=[]
 for(const id of checkedIds(current.agents)){
 const name='run_'+id
 if(!tools.some(t=>t.name===name&&t.effect==='read'))throw Error('Missing action '+id)
 const r=await bridge.request('execute',{name,requestId:crypto.randomUUID(),args:{}})
 if(!r.label)throw Error('No result from '+name)
 results.push(agent(id).name+' · '+r.label)
 }
 return results
 }finally{bridge.dispose()}
}
export async function assistant(key){
 const e=new Engine({originUrl:siteBase,byokKey:key})
 e.onConsent=async({peerOrigin,requestText})=>confirm('Contact '+peerOrigin+'?\n'+requestText)?'allow':'decline'
 await e.loadTop()
 return e
}
