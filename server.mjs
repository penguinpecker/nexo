import http from 'node:http'
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,renameSync,readdirSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {zipSync} from 'fflate'
import {defineSite} from './network.mjs'
import {checkedIds,normalize} from './public/logic.js'
const root=fileURLToPath(new URL('.',import.meta.url)),staticDir=path.join(root,'public')
const state=path.resolve(process.env.NEXO_STORE||path.join(root,'.nexo')),ownerPort=Number(process.env.PORT||4186)
mkdirSync(state,{recursive:true})
const filename=path.join(state,'releases.json')
let records=existsSync(filename)?JSON.parse(read(filename)):[],servers=new Map()
const host='127.0.0.1'
function save(next){write(filename+'.tmp',JSON.stringify(next,null,2));renameSync(filename+'.tmp',filename);records=next}
function files(dir,base='',out={}){
 for(const file of readdirSync(dir)){
 const p=path.join(dir,file),key=base+file
 if(key==='nexo-base.zip')continue
 if(statSync(p).isDirectory())files(p,key+'/',out)
 else out[key]=read(p)
 }return out
}
function bundle(params){
 const all=files(staticDir)
 for(const [key,value] of Object.entries(defineSite(params)))all[key]=Buffer.from(typeof value==='string'?value:JSON.stringify(value,null,2))
 for(const name of ['LICENSE','NOTICE','THIRD_PARTY_NOTICES.md'])all[name]=read(path.join(root,name))
 return all
}
const top=bundle()
function latest(){
 for(const file of ['app.js','style.css','actions.js','logic.js','index.html','mark.svg'])top[file]=read(path.join(staticDir,file))
 return top
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json','.txt':'text/plain'}
const reply=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
function serve(req,res,site){
 let key=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
 const network=JSON.parse(site['agent-manifest.json']).networks[0].name
 if(key===network||key===network+'/')key='index.html'
 if(!Object.hasOwn(site,key))return reply(res,404,{error:'Not found'})
 if(['agent-manifest.json',network+'.network.json','links.json'].includes(key))res.setHeader('Access-Control-Allow-Origin','*')
 if(key==='runtime/sandbox-worker.js')res.setHeader('Content-Security-Policy',"default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'")
 res.writeHead(200,{'Content-Type':mime[path.extname(key)]||'text/plain','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
 res.end(site[key])
}
const listen=(server,port)=>new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,host,()=>{server.off('error',fail);ok(server.address().port)})})
async function spawn(site,preferred=0){
 const entry={site}
 const server=http.createServer((req,res)=>{if(req.headers.host!==host+':'+entry.port)return reply(res,403,{});serve(req,res,entry.site)})
 try{entry.port=await listen(server,preferred)}catch(e){if(e.code!=='EADDRINUSE')throw e;entry.port=await listen(server,0)}
 entry.server=server;return entry
}
function publicList(){return records.map(r=>({...r,url:'http://'+host+':'+r.port,network:r.slug.replaceAll('-','_')+'_events'}))}
function snapshot(slug,v){return path.join(state,slug,String(v))}
function deployable(payload){
 const slug=payload.slug
 if(typeof slug!=='string'||!/^[a-z][a-z0-9-]{1,30}$/.test(slug)||slug==='nexo')throw Error('Use 2–31 lowercase letters, digits or hyphens, starting with a letter')
 return {slug,agents:checkedIds(payload.agents),input:normalize(payload.input)}
}
async function change(body){
 const {slug,action}=body
 const old=records.find(x=>x.slug===slug)
 if(action==='rollback'){
 const release=old?.versions.find(r=>r.version===body.version)
 if(!release)throw Error('Version unavailable')
 const site=files(snapshot(slug,body.version))
 if(!site['index.html']||!site['agent-manifest.json'])throw Error('Missing release')
 save(records.map(r=>r===old?{...r,active:body.version}:r));servers.get(slug).site=site
 }else if(action==='publish'){
 const params=deployable(body)
 if((old?.versions.length||0)!==body.base)throw Error('Deployment changed. Refresh before publishing.')
 const version=(old?.versions.length||0)+1,site=bundle({...params,version})
 const dir=snapshot(slug,version)
 for(const [k,v] of Object.entries(site)){const target=path.join(dir,k);mkdirSync(path.dirname(target),{recursive:true});write(target,v)}
 const next=old?servers.get(slug):await spawn(site)
 const record={slug,active:version,port:next.port,versions:[...(old?.versions||[]),{version,created:new Date().toISOString(),agents:params.agents,input:params.input}]}
 try{save([record,...records.filter(r=>r!==old)])}catch(e){if(!old)next.server.close();throw e}
 next.site=site;servers.set(slug,next)
 }else throw Error('Invalid action')
 return publicList()
}
let queue=Promise.resolve()
const server=http.createServer(async(req,res)=>{
 try{
 const authority=req.headers.host
 if(![host+':'+ownerPort,'localhost:'+ownerPort].includes(authority))return reply(res,403,{})
 const url=new URL(req.url,'http://'+authority)
 if(url.pathname==='/api/sites'){
 if(req.method==='GET')return reply(res,200,publicList())
 if(req.method!=='POST'||req.headers.origin!=='http://'+authority||req.headers['content-type']!=='application/json'||req.headers['x-nexo']!=='local')return reply(res,403,{error:'Open the local Nexo workspace.'})
 let text='';req.setEncoding('utf8')
 for await(const chunk of req){text+=chunk;if(text.length>16000)throw Error('Brief too large')}
 const payload=JSON.parse(text),task=queue.then(()=>change(payload));queue=task.catch(()=>{})
 return reply(res,200,await task)
 }
 if(url.pathname==='/api/export'){
 const slug=url.searchParams.get('slug')
 if(!servers.has(slug))throw Error('Unknown release')
 const zip=zipSync(servers.get(slug).site,{level:5})
 res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="'+slug+'.zip"'});return res.end(zip)
 }
 serve(req,res,req.url==='/'?latest():top)
 }catch(e){reply(res,400,{error:e.message})}
})
await listen(server,ownerPort)
for(const r of records){const item=await spawn(files(snapshot(r.slug,r.active)),r.port);r.port=item.port;servers.set(r.slug,item)}
save(records)
console.log('Nexo ready at http://'+host+':'+ownerPort)
