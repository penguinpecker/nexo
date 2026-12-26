import {useState as state,useEffect as effect} from 'react'
import {ArrowDown,ArrowUp,Check,CloudArrowUp,DownloadSimple,Play,Plus,ShareNetwork,Trash,X,TerminalWindow,GitFork,Copy} from '@phosphor-icons/react'
export async function registry(path='',body){
 const res=await fetch('/api/agents'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 if(!res.headers.get('content-type')?.includes('json'))throw Error('Agent service unavailable')
 const data=await res.json()
 if(!res.ok)throw Error(data.error)
 return data
}
export const listing=a=>({...a,id:'@'+a.slug,detail:a.slug+' '+a.sample+' '+a.kind,kind:'Community',runtime:a.kind})
const colors=['#bbdbfd','#ffbeaa','#c1ead5','#f6ddb4','#dfd1fb','#c6d7ff']
const compact=(s,k)=>s.length>k?s.slice(0,k-1)+'…':s
export function Preview({a}){
 const n=[...a.slug].reduce((s,c,i)=>s+c.charCodeAt(0)*(i+1),0)
 const palette=a.preview.match(/#[a-f0-9]{6}\b/gi)?.slice(0,5)
 return <div className="playback" style={{backgroundColor:a.runtime==='Workflow'?'#e2d5ff':colors[n%colors.length]}}>
 <div className="demoInput">{compact(a.sample,66)}</div>
 <span className="connector"><i/></span>
 <div className={'demoReply '+(a.preview.length<26?'bigReply':'')}>
 {palette?.length>0&&<div className="palette">{palette.map((hex,i)=><i key={i} style={{background:hex}}/>)}</div>}
 <span>{compact(a.preview,88)}</span></div></div>
}
const skeleton="export default input => input.trim().split(/\\s+/).length + ' words'"
const safeSlug=s=>s.toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,46)
const fields=(a={})=>({name:a.name||'',slug:a.slug||'',sample:a.sample||'',...(a.source?{source:a.source}:{}),...(a.instructions?{instructions:a.instructions}:{}),...(a.steps?{steps:a.steps.map(({slug,version})=>({slug,version}))}:{})})
function ErrorText({error}){return error?<p className="error" role="alert">{error}</p>:null}
function Access(){
 const [token,set]=state(''),[err,fail]=state('')
 async function issue(){try{set((await registry('',{action:'issue'})).token)}catch(e){fail(e.message)}}
 return <div className="stack">
 <a className="btn" href="/nexo.mjs" download><DownloadSimple/>Download nexo.mjs</a>
 <small>Node.js 22+ · Run from your project folder.</small>
 <pre>node nexo.mjs init{'\n'}node nexo.mjs deploy{'\n'}node nexo.mjs list --mine</pre>
 <strong>MCP · stdio</strong>
 <pre>{JSON.stringify({mcpServers:{nexo:{command:'node',args:['/absolute/path/to/nexo.mjs','mcp']}}},null,2)}</pre>
 <small>The CLI and MCP share a local publisher identity. Set NEXO_TOKEN to manage this browser’s agents instead. Generating a token replaces the previous one.</small>
 {token?<><input type="password" value={token} readOnly aria-label="Publisher token"/><button onClick={()=>navigator.clipboard.writeText(token).then(()=>set('')).catch(()=>fail('Copy failed. Select the token above.'))}>Copy token and hide</button></>:<button onClick={issue}>Generate publisher token</button>}
 <ErrorText error={err}/></div>
}
export function Editor({draft,finish}){
 const [form,set]=state(fields(draft)),[tab,choose]=state(draft.steps?'Workflow':draft.instructions&&!draft.source?'AI':'JavaScript'),[err,fail]=state(''),[busy,spin]=state(false),[manual,lock]=state(!!draft.slug)
 const patch=o=>set(v=>({...v,...o}))
 async function read(e){
 const f=e.target.files[0];if(!f)return
 try{
 if(f.size>48000)throw Error('File too large')
 const txt=await f.text()
 const obj=f.name.endsWith('.json')?JSON.parse(txt):{source:txt,name:f.name.replace(/\.m?js$/,'')}
 if(!obj.source&&!obj.instructions&&!obj.steps)throw Error('Use source, instructions or steps in your JSON file.')
 set(fields({...obj,slug:draft.update?draft.slug:obj.slug||safeSlug(obj.name||'')}));lock(!!obj.slug)
 choose(obj.steps?'Workflow':obj.source?'JavaScript':'AI');fail('')
 }catch(e){fail(e.message)}
 }
 async function submit(e){
 e.preventDefault();spin(true);fail('')
 try{
 const data={name:form.name,slug:form.slug,sample:form.sample,base:draft.update?draft.latest:0}
 if(tab==='Workflow')data.steps=form.steps
 else if(tab==='JavaScript'){data.source=form.source||skeleton;if(form.instructions)data.instructions=form.instructions}
 else data.instructions=form.instructions
 finish(await registry('',data))
 }catch(e){fail(e.message)}finally{spin(false)}
 }
 const tabs=tab==='Workflow'?['Workflow']:['JavaScript','AI',...(!draft.update?['CLI / MCP']:[])]
 return <div className="host stack">
 <div className="tabs row">{tabs.map(k=><button key={k} onClick={()=>choose(k)} aria-pressed={tab===k}>{k}</button>)}</div>
 {tab==='CLI / MCP'?<Access/>:<form className="stack" onSubmit={submit}>
 {tab!=='Workflow'&&<label className="upload"><CloudArrowUp/>Upload .js or .json<input type="file" accept=".js,.mjs,.json" onChange={read}/></label>}
 <div className="fields"><label>Name<input name="name" required maxLength="35" placeholder="Word Count" value={form.name} onChange={e=>patch({name:e.target.value,...(!manual?{slug:safeSlug(e.target.value)}:{})})}/></label>
 <label>Public slug<input name="slug" required disabled={!!draft.update} value={form.slug} maxLength="46" placeholder="word-count" onChange={e=>{lock(true);patch({slug:e.target.value})}}/></label></div>
 {tab==='JavaScript'&&<><label>JavaScript<textarea spellCheck="false" className="code" rows="5" maxLength="12000" value={form.source??skeleton} onChange={e=>patch({source:e.target.value})} required/></label>
 <small>One synchronous function. Text in, text or JSON out. No imports or network access.</small></>}
 {(tab==='AI'||tab==='JavaScript'&&form.instructions!==undefined)&&<label>AI instructions<textarea rows="4" required value={form.instructions||''} onChange={e=>patch({instructions:e.target.value})} placeholder="Turn the input into one short, clear headline."/></label>}
 {tab==='Workflow'&&<strong>{form.steps.map(s=>s.slug).join(' → ')}</strong>}
 <label>Public example<textarea name="sample" maxLength="800" rows="2" required value={form.sample} placeholder="Enter the input for the live preview" onChange={e=>patch({sample:e.target.value})}/></label>
 <small>Source, instructions, example and result will be public. Leave out secrets. Keep this browser’s cookie to manage releases.</small>
 <ErrorText error={err}/><button className="primary" disabled={busy}>{busy?'Testing example…':draft.update?'Publish update':'Publish agent'}</button>
 </form>}</div>
}
const saveFile=a=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(fields(a),null,2)],{type:'application/json'}))
 const el=document.createElement('a');el.href=url;el.download=a.slug+'.json';el.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
export function AgentPage({slug,selected,toggle,edit,notify,refresh,close}){
 const [a,set]=state(),[input,value]=state(''),[result,show]=state(),[err,fail]=state(''),[busy,spin]=state(false),[confirm,warn]=state(false)
 effect(()=>{registry('/'+slug).then(x=>{set(x);value(x.sample)}).catch(e=>fail(e.message))},[slug])
 async function act(op,data){
 spin(true);fail('')
 try{
 const x=await registry('/'+slug+'/'+op,data)
 if(op==='run')show(x)
 else{refresh();if(op==='remove'){close();notify('Agent removed')}else{set(x);value(x.sample);show(null)}}
 }catch(e){fail(e.message)}finally{spin(false)}
 }
 const copy=async s=>{try{await navigator.clipboard.writeText(s);notify('Copied')}catch{fail('Select the address to copy it.')}}
 if(!a)return <div>{err||'Loading agent…'}</div>
 const key='@'+slug,inSet=selected.includes(key)
 return <div className="host agentPage stack">
 <div className="row between wrap"><h2>{a.name} <span className="version">v{a.version}</span></h2><div className="row wrap"><button onClick={()=>copy(a.url)}><ShareNetwork/>Copy link</button>
 <button onClick={()=>toggle(key,a)}>{inSet?<Check/>:<Plus/>}{inSet?'In Studio':'Add to Studio'}</button></div></div>
 <div className="hostSplit"><div className="stack">
 <label>Input<textarea name="agent-input" disabled={busy} rows="5" maxLength="6000" value={input} onChange={e=>{value(e.target.value);show(null)}}/></label>
 <button className="primary" disabled={busy||!input.trim()} onClick={()=>act('run',{input,version:a.version})}><Play weight="fill"/>{busy?'Working…':'Run agent'}</button>
 <small>{a.kind} · Hosted on Cloudflare. Keep sensitive data out of inputs.</small>
 </div><div className="stack"><strong>{result?'Run result':'Example result'}</strong>
 <output key={result?'live':'sample'}>{result?result.output:a.preview}</output>
 {result?.trace?.length>1&&<section className="stack runTrace"><strong>Run details</strong>{result.trace.map((s,i)=><p key={i}>{s.name} → {s.output}</p>)}</section>}
 </div></div>
 <ErrorText error={err}/>
 <div className="row wrap"><button onClick={()=>edit({...a,slug:slug.slice(0,36)+'-copy',name:(a.name+' copy').slice(0,35)})}><GitFork/>Remix</button>
 <button onClick={()=>saveFile(a)}><DownloadSimple/>Download JSON</button>
 <button onClick={()=>copy(a.endpoint)}><Copy/>Copy endpoint</button></div>
 <details><summary>Source & API</summary><pre>{a.source||''}{a.instructions?'\n'+a.instructions:''}{a.steps?JSON.stringify(a.steps,null,2):''}</pre><pre>POST {a.endpoint}{'\n'}{JSON.stringify({input:a.sample,version:a.version})}</pre></details>
 {a.mine&&<div className="row wrap"><button onClick={()=>edit({...a,update:true})}>New version</button>
 {a.latest>1&&<select aria-label="Active version" value={a.version} disabled={busy} onChange={e=>act('rollback',{version:Number(e.target.value)})}>{Array.from({length:a.latest},(_,i)=><option key={i} value={i+1}>v{i+1}</option>)}</select>}
 <button disabled={busy} className="error" onClick={()=>confirm?act('remove',{confirm:slug}):warn(true)}><Trash/>{confirm?'Delete all versions':'Unpublish agent'}</button></div>}
 </div>
}
export function Chain({items,edit,toggle,reorder}){
 const [query,set]=state(items[0]?.sample||''),[runs,store]=state([]),[busy,spin]=state(false),[err,fail]=state('')
 const move=(index,n)=>{
 const ids=items.map(a=>a.id)
 ids.splice(index+n,0,ids.splice(index,1)[0]);reorder(ids)
 }
 async function run(){
 spin(true);store([]);fail('')
 try{let input=query
 for(const a of items){
 const r=await registry('/'+a.slug+'/run',{input,version:a.version})
 input=r.output;store(prev=>[...prev,r.output])
 }}catch(e){fail(e.message)}finally{spin(false)}
 }
 return <section className="host workspace pipeline"><fieldset className="stack" disabled={busy}>
 <label>Workflow input<textarea rows="6" value={query} maxLength="6000" onChange={e=>{set(e.target.value);store([])}}/></label>
 <button className="primary" onClick={run} disabled={!query.trim()}><Play/>{busy?'Running…':'Run workflow'}</button>
 <button onClick={()=>edit({steps:items,sample:query})}><CloudArrowUp/>Publish workflow</button>
 <a className="btn" href="#marketplace">Add agents</a>
 <small>Each result becomes the next input. Publishing copies the selected versions and runs your example publicly.</small>
 <ErrorText error={err}/></fieldset>
 <fieldset disabled={busy} className="stack">{items.map((a,i)=><div key={a.id} className="stage stack">
 <div className="row between"><strong>{i+1}. {a.name}</strong>
 <div className="row"><button className="icon" aria-label={'Move up '+a.name} disabled={!i} onClick={()=>move(i,-1)}><ArrowUp/></button>
 <button className="icon" aria-label={'Move down '+a.name} disabled={i===items.length-1} onClick={()=>move(i,1)}><ArrowDown/></button>
 <button className="icon" aria-label={'Remove '+a.name} onClick={()=>toggle(a.id)}><X/></button></div></div>
 {runs[i]?<output>{runs[i]}</output>:<small>{busy&&runs.length===i?'Running…':a.slug+' · v'+a.version}</small>}</div>)}</fieldset></section>
}
