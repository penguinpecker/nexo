import {agents} from "./agents.mjs"
import {defineSite} from '../network.mjs'
import {checkedIds,normalize,windowKeys} from '../public/logic.js'
import {unzipSync,zipSync,strToU8} from 'fflate'
const noCache={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{...noCache,...headers}})
const msg=(text,status=400)=>new Response(text,{status,headers:{...noCache,'Content-Type':'text/plain;charset=utf-8'}})
const nonce=()=>crypto.randomUUID().replaceAll('-','')
const idpattern=/^[a-f0-9]{32}$/
const model='@cf/google/gemma-4-26b-a4b-it'
const day=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
const peer=origin=>origin.replace('://nexo-market-web.', '://nexo-publish-web.')
async function modelCall(req,env,url){
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.includes('application/json'))return msg('Use the Nexo chat.',403)
 const raw=await req.text()
 if(raw.length>16000)return msg('Start a shorter conversation.',413)
 const body=JSON.parse(raw)
 const {messages,tools}=body
 if(!Array.isArray(messages)||messages.length>38||!messages.every(m=>['system','user','assistant','tool'].includes(m.role)&&(!m.content||typeof m.content==='string')))return msg('Invalid message.')
 if(tools&&(!Array.isArray(tools)||tools.length>8||tools.some(t=>!/^website_run_(poster|space|slots|print|budget|passes)$|^event_planner$/.test(t.function?.name))))return msg('Unknown tool.')
 const now=new Date().toISOString().slice(0,10)
 const count=await env.DB.prepare('INSERT INTO quota(day,calls) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET calls=calls+1 WHERE calls<48 RETURNING calls').bind(now).first()
 if(!count)return msg('Chat has reached today’s shared limit. The marketplace tools are still available.',429)
 try{
 const result=await env.AI.run(model,{messages,tools,max_tokens:550,temperature:0.1,stream:false,reasoning_effort:'none'})
 const m=result.choices?.[0]?.message??result
 const calls=(m.tool_calls||[]).map((t,i)=>{const f=t.function||t;return {index:i,id:t.id||'run_'+nonce(),type:'function',function:{name:f.name,arguments:typeof f.arguments==='string'?f.arguments:JSON.stringify(f.arguments||{})}}})
 const content=m.content??result.response??''
 if(!calls.length&&!content)return msg('The model returned no answer. Try a shorter request.',502)
 const delta={role:'assistant',...(content?{content}:{}),...(calls.length?{tool_calls:calls}:{})}
 const packet={id:'nexo-'+nonce(),object:'chat.completion.chunk',model,choices:[{index:0,delta,finish_reason:calls.length?'tool_calls':'stop'}],usage:result.usage}
 return new Response('data: '+JSON.stringify(packet)+'\n\ndata: [DONE]\n\n',{headers:{...noCache,'Content-Type':'text/event-stream'}})
 }catch(e){console.error('Inference rejected',e.name,e.message?.slice(0,105));return msg('Workers AI is unavailable. Try again shortly.',503)}
}
async function workspace(req,env,url){
 if(env.ROLE!=='market')return msg('Not found',404)
 const token=req.headers.get('Cookie')?.match(/(?:^|; )__Host-nexo=([0-9a-f]{32})(?:;|$)/)?.[1]
 const owner=token||nonce()
 const headers=token?{}:{'Set-Cookie':'__Host-nexo='+owner+'; Max-Age=31536000; Path=/; Secure; HttpOnly; SameSite=Strict'}
 const db=env.DB
 const list=async()=>{
 const {results}=await db.prepare('SELECT p.id,p.slug,p.active,r.version,r.created,r.config FROM projects p JOIN releases r ON p.id=r.project WHERE p.owner=? ORDER BY p.changed DESC,p.id,r.version').bind(owner).all()
 const byId=new Map()
 for(const row of results){
 if(!byId.has(row.id))byId.set(row.id,{slug:row.slug,url:peer(url.origin)+'/s/'+row.id,network:row.slug.replaceAll('-','_')+'_events',active:row.active,versions:[]})
 byId.get(row.id).versions.push({...JSON.parse(row.config),created:row.created,version:row.version})
 }
 return [...byId.values()]
 }
 if(url.pathname==='/api/export'){
 const site=(await list()).find(s=>s.slug===url.searchParams.get('slug'))
 if(!site)return msg('Unknown site',404)
 const config=site.versions.find(v=>v.version===site.active)
 const archive=await env.ASSETS.fetch(new Request(url.origin+'/nexo-base.zip'))
 if(!archive.ok)return msg('Archive unavailable',503)
 const files=unzipSync(new Uint8Array(await archive.arrayBuffer()))
 for(const [k,v] of Object.entries(defineSite({...config,slug:site.slug})))files[k]=strToU8(typeof v==='string'?v:JSON.stringify(v,null,2))
 return new Response(zipSync(files,{level:0}),{headers:{...noCache,'Content-Type':'application/zip','Content-Disposition':'attachment; filename="'+site.slug+'.zip"'}})
 }
 if(req.method==='GET')return json(await list(),200,headers)
 if(!token||req.method!=='POST'||req.headers.get('Origin')!==url.origin||req.headers.get('X-Nexo')!=='local'||req.headers.get('Content-Type')!=='application/json')return json({error:'Open the Nexo workspace in this browser.'},403)
 const raw=await req.text()
 if(raw.length>5000)return json({error:'Brief too large.'},413)
 const payload=JSON.parse(raw),{action,slug}=payload
 if(typeof slug!=='string'||!/^[a-z][a-z0-9-]{1,30}$/.test(slug)||slug==='nexo')return json({error:'Invalid site name.'},400)
 const prior=await db.prepare('SELECT * FROM projects WHERE slug=? AND owner=?').bind(slug,owner).first()
 if(action==='publish'){
 const input=normalize(payload.input)
 for(const key of windowKeys)input[key]=''
 const agents=checkedIds(payload.agents)
 const id=prior?.id||nonce(),version=(prior?.latest||0)+1,now=Date.now()
 if(payload.base!==version-1)return json({error:'Version changed. Refresh and try again.'},409)
 if(version>24||(!prior&&(await list()).length>=12))return json({error:'Workspace limit reached.'},409)
 defineSite({slug,version,input,agents})
 const project=prior?db.prepare('UPDATE projects SET active=?,latest=?,changed=? WHERE id=? AND latest=?').bind(version,version,now,id,version-1):db.prepare('INSERT INTO projects(id,owner,slug,active,latest,changed) VALUES(?,?,?,?,?,?)').bind(id,owner,slug,1,1,now)
 const write=db.prepare('INSERT INTO releases(project,version,created,config) VALUES(?,?,?,?)').bind(id,version,new Date(now).toISOString(),JSON.stringify({input,agents}))
 await db.batch([project,write])
 }else if(prior&&action==='rollback'&&Number.isInteger(payload.version)&&payload.version>0&&payload.version<=prior.latest){
 await db.prepare('UPDATE projects SET active=?,changed=? WHERE owner=? AND id=?').bind(payload.version,Date.now(),owner,prior.id).run()
 }else if(prior&&action==='unpublish'&&payload.id===prior.id){
 await db.prepare('DELETE FROM projects WHERE owner=? AND id=?').bind(owner,prior.id).run()
 }else return json({error:'Release not found.'},404)
 return json(await list())
}
export default {async fetch(req,env){
 try{
 const url=new URL(req.url)
 if(env.ROLE==="market"&&/^\/api\/agents(\/|$)/.test(url.pathname))return agents(req,env,url)
 if(url.pathname==='/api/model/chat/completions')return await modelCall(req,env,url)
 if(url.pathname==='/api/sites'||url.pathname==='/api/export')return await workspace(req,env,url)
 if(req.method!=='GET'&&req.method!=='HEAD')return msg('Read-only',405)
 const parts=url.pathname.match(/^\/s\/([0-9a-f]{32})(?:\/(.*))?$/)
 if(parts&&env.ROLE!=='publish')return msg('Not found',404)
 if(parts&&parts[2]===undefined)return Response.redirect(url.href.replace(url.pathname,url.pathname+'/'),302)
 const path=parts?parts[2]:url.pathname.slice(1)
 const manifest=path==='site.json'||path==='agent-manifest.json'||path==='links.json'||path==='bridge/agent-manifest.json'||path.endsWith('.network.json')||!path.includes('.')
 let config
 if(manifest){
 if(parts){
 const row=await env.DB.prepare('SELECT p.slug,r.version,r.config FROM projects p JOIN releases r ON p.id=r.project AND p.active=r.version WHERE p.id=?').bind(parts[1]).first()
 if(!row)return msg('This release is offline.',404)
 config=defineSite({...JSON.parse(row.config),slug:row.slug,version:row.version,cloud:url.origin})
 }else if(env.ROLE==='market')config=defineSite({input:{date:day()},cloud:url.origin})
 else return msg('Open a Nexo release link.',404)
 if(Object.hasOwn(config,path))return json(config[path],200,{'Access-Control-Allow-Origin':'*'})
 }
 const home=path===''||path===config?.['agent-manifest.json'].networks[0].name
 const target=new URL(url.origin)
 target.pathname=home?'/index.html':'/'+path
 const asset=await env.ASSETS.fetch(new Request(target,{method:req.method}))
 const headers=new Headers(asset.headers)
 headers.set('Referrer-Policy','no-referrer')
 headers.set('X-Content-Type-Options','nosniff')
 headers.set('Cache-Control','no-cache')
 if(path==='runtime/sandbox-worker.js')headers.set('Content-Security-Policy',"default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'")
 if(home||path==='index.html')headers.set('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'")
 return new Response(asset.body,{status:asset.status,headers})
 }catch(err){console.error('Nexo request failed',err.name);return json({error:'Request failed. Check your inputs and refresh.'},400)}
}}
