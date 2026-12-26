import wasm from '../node_modules/@jitl/quickjs-wasmfile-release-sync/dist/emscripten-module.wasm'
import {execute} from './runner.mjs'
const json=(value,status=200,extra={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}})
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})}
const valid=t=>typeof t==='string'&&/^[a-z][a-z0-9-]{1,45}$/.test(t)
function str(value,field,max){
 if(typeof value!=='string'||!value.trim()||value.length>max)fail('Use 1–'+max+' characters for '+field+'.')
 return value
}
const hex=bytes=>[...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('')
const digest=s=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(hex)
const summary=`SELECT a.slug,a.active AS version,a.latest,a.changed,v.preview,
 json_extract(v.config,'$.name') AS name,json_extract(v.config,'$.sample') AS sample,
 json_extract(v.config,'$.kind') AS kind,a.owner=? AS mine
 FROM agents a JOIN agent_versions v ON a.slug=v.slug AND a.active=v.version`
async function evaluate(def,input,env){
 let value=str(input,'input',6000)
 const trace=[]
 for(const step of def.steps||[def]){
 if(step.source){
 try{value=await execute(step.source,value,wasm)}
 catch{fail('Could not run '+step.name+'. Use a single synchronous default function returning 1–6000 characters. Network, imports and long-running code are disabled.',422)}
 }
 if(step.instructions){
 const day='hosted-'+new Date().toISOString().slice(0,10)
 const used=await env.DB.prepare('INSERT INTO quota(day,calls) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET calls=calls+1 WHERE calls<48 RETURNING calls').bind(day).first()
 if(!used)fail('Hosted AI has reached its daily limit. JavaScript agents still run.',429)
 try{
 const res=await env.AI.run('@cf/ibm-granite/granite-4.0-h-micro',{messages:[{role:'system',content:step.instructions},{role:'user',content:value}],temperature:.1,max_tokens:500})
 const answer=res.choices?.[0]?.message?.content??res.response??res.content??res.choices?.[0]?.text
 value=Array.isArray(answer)?answer.map(x=>x.text).join(''):answer
 }catch{fail('Model unavailable. Try again shortly.',503)}
 if(typeof value!=='string'||!value.trim()||value.length>6000)fail('Model returned no usable text. Try a shorter example.',502)
 }
 trace.push({name:step.name,output:value})
 }
 return {output:value,trace}
}
async function api(req,env,url){
 const db=env.DB
 const parts=url.pathname.split('/').slice(3)
 const slug=parts[0],operation=parts[1]
 const post=req.method==='POST'
 if(!post&&req.method!=='GET')fail('Method not supported',405)
 if(post&&(!req.headers.get('content-type')?.includes('application/json')||req.headers.get('Origin')&&req.headers.get('Origin')!==url.origin))fail('Check request origin and content type.',403)
 if(parts.length>2||slug&&!valid(slug))fail('Use a lowercase slug of 2–46 letters, digits or hyphens, starting with a letter.')
 const token=req.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
 const cookie=req.headers.get('Cookie')?.match(/(?:^|; )__Host-nexo=([0-9a-f]{32})(?:;|$)/)?.[1]
 let owner=''
 if(token){
 const id=await digest(token)
 owner=(await db.prepare('SELECT owner FROM agent_access WHERE digest=?').bind(id).first())?.owner||id
 }else if(cookie&&!req.headers.has('Authorization'))owner=await digest('browser-'+cookie)
 const link=r=>({...r,url:url.origin+'/#agent/'+r.slug,endpoint:url.origin+'/api/agents/'+r.slug+'/run'})
 if(!slug&&!post){
 const mine=url.searchParams.has('mine')
 const q=(url.searchParams.get('q')||'').toLowerCase().slice(0,80)
 const start=Math.max(0,parseInt(url.searchParams.get('offset'))||0)
 const {results}=await db.prepare(summary+` WHERE (?=0 OR a.owner=?) AND (instr(a.slug,?)>0 OR instr(lower(json_extract(v.config,'$.name')),?)>0) ORDER BY a.changed DESC,a.slug LIMIT 50 OFFSET ?`).bind(owner,+mine,owner,q,q,start).all()
 return json(results.map(link))
 }
 let body={}
 if(post){
 const raw=await req.text()
 if(raw.length>48000)fail('Agent file too large.',413)
 try{body=JSON.parse(raw)}catch{fail('Send valid JSON.')}
 if(!body||typeof body!=='object'||Array.isArray(body))fail('Send a JSON object.')
 }
 if(post&&!slug&&body.action==='issue'){
 if(!cookie||token||!owner||req.headers.get('Origin')!==url.origin)fail('Open the marketplace in this browser.',403)
 const key=hex(crypto.getRandomValues(new Uint8Array(32)))
 await db.prepare('INSERT INTO agent_access(owner,digest) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET digest=excluded.digest').bind(owner,await digest(key)).run()
 return json({token:key})
 }
 const get=async(id,v)=>{
 if(!valid(id))fail('Invalid agent ID.')
 const row=await db.prepare('SELECT a.owner,a.active,a.latest,v.version,v.config,v.preview FROM agents a JOIN agent_versions v ON a.slug=v.slug WHERE a.slug=? AND v.version=COALESCE(?,a.active)').bind(id,v??null).first()
 if(!row)fail('Agent or version not found.',404)
 return {...row,def:JSON.parse(row.config)}
 }
 const detail=async id=>{
 const r=await get(id)
 return link({...r.def,slug:id,version:r.version,latest:r.latest,preview:r.preview,mine:!!owner&&owner===r.owner})
 }
 if(slug&&!operation&&!post)return json(await detail(slug))
 if(slug&&operation==='run'&&post){
 const r=await get(slug,body.version)
 return json({slug,version:r.version,...await evaluate(r.def,body.input,env)})
 }
 if(!owner||!post)fail('Open Nexo first or use the Nexo CLI.',401)
 if(!slug){
 const def={name:str(body.name,'name',35).trim(),sample:str(body.sample,'public example',800)}
 const id=body.slug
 if(!valid(id))fail('Use a lowercase slug of 2–46 letters, digits or hyphens.')
 const old=await db.prepare('SELECT * FROM agents WHERE slug=?').bind(id).first()
 if(old&&old.owner!==owner)fail('This address belongs to another publisher. Choose a new slug.',409)
 if((body.base??0)!==(old?.latest??0))fail('Version changed. Refresh before publishing.',409)
 const version=(old?.latest||0)+1
 if(version>40)fail('Version limit reached.',409)
 if(!old&&(await db.prepare('SELECT COUNT(*) AS total FROM agents WHERE owner=?').bind(owner).first()).total>=24)fail('Workspace limit reached.',409)
 if(body.steps){
 if(body.source||body.instructions||!Array.isArray(body.steps)||!body.steps.length||body.steps.length>4)fail('Choose one to four steps.')
 def.steps=[]
 for(const s of body.steps){
 const {def:r,version:v}=await get(s.slug,s.version)
 def.steps.push(...(r.steps||[{...r,slug:s.slug,version:v}]))
 }
 if(def.steps.length>4||JSON.stringify(def).length>40000)fail('Keep the workflow under four steps and 40 KB.')
 def.kind='Workflow'
 }else{
 if(body.source)def.source=str(body.source,'JavaScript',12000)
 if(body.instructions)def.instructions=str(body.instructions,'instructions',3000)
 if(!def.source&&!def.instructions)fail('Supply JavaScript, AI instructions or steps.')
 def.kind=def.instructions?'AI':'JavaScript'
 }
 const run=await evaluate(def,def.sample,env)
 const now=Date.now()
 const change=old?db.prepare('UPDATE agents SET latest=?,active=?,changed=? WHERE slug=? AND owner=? AND latest=?').bind(version,version,now,id,owner,old.latest):db.prepare('INSERT INTO agents VALUES(?,?,?,?,?)').bind(id,owner,1,1,now)
 try{await db.batch([change,db.prepare('INSERT INTO agent_versions VALUES(?,?,?,?,?)').bind(id,version,JSON.stringify(def),run.output.slice(0,800),now)])}
 catch{fail('Could not save this version. Refresh and retry.',409)}
 return json(await detail(id),201)
 }
 const row=await get(slug)
 if(row.owner!==owner)fail('Only the publisher can change this agent.',403)
 if(operation==='rollback'){
 if(!Number.isInteger(body.version))fail('Choose a version.')
 await get(slug,body.version)
 await db.prepare('UPDATE agents SET active=?,changed=? WHERE slug=? AND owner=?').bind(body.version,Date.now(),slug,owner).run()
 return json(await detail(slug))
 }
 if(operation==='remove'&&body.confirm===slug){
 await db.prepare('DELETE FROM agents WHERE slug=? AND owner=?').bind(slug,owner).run()
 return json({removed:slug})
 }
 fail('Unknown operation.',404)
}
export async function agents(req,env,url){
 try{return await api(req,env,url)}
 catch(e){return json({error:e.status?e.message:'Agent service unavailable.'},e.status||500)}
}
