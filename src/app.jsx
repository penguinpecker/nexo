import {registry,listing,Preview,Editor,AgentPage,Chain} from './hosted.jsx'
import {useState as state,useEffect as effect,useRef as ref,useCallback} from 'react'
import {createRoot} from 'react-dom/client'
import {MagnifyingGlass,Sun,Moon,BookmarkSimple,Plus,X,Check,ArrowUpRight,ArrowUp,ArrowCounterClockwise,DownloadSimple,Play,Pause,FlowArrow,CloudArrowUp,ChatCircleDots,Rows,SquaresFour,ArrowsClockwise,CheckCircle,FileArrowUp} from '@phosphor-icons/react'
import {agent,catalog,order,limits,money,labels,normalize,plan,checkedIds,windowKeys} from '/logic.js'
import {Mark,Art} from './art.jsx'
import {brief,delay,workflow,exportWork,releases,probe,assistant} from './flow.js'
const active=v=>v.versions.find(x=>x.version===v.active)
const get=(s,v)=>{try{return JSON.parse(localStorage.getItem('nexo-'+s))??v}catch{return v}}
function useSaved(key,initial){
 const [value,set]=state(()=>get(key,initial));effect(()=>{try{localStorage.setItem('nexo-'+key,JSON.stringify(value))}catch{}},[value,key]);return [value,set]
}
const has=(list,id)=>list.includes(id)
const flip=(list,id)=>has(list,id)?list.filter(v=>v!==id):[...list,id]
const Icon=({name,children,...props})=><button type="button" title={name} aria-label={name} className="icon" {...props}>{children}</button>
const Spin=()=> <ArrowsClockwise className="spin"/>
function Modal({title,close,children,wide=false,extra=''}){
 const el=ref(null)
 effect(()=>{const d=el.current;d.showModal();return ()=>d.close()},[])
 return <dialog className={(wide?'wide ':'')+extra} aria-label={title} ref={el} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===el.current)close()}}><div className="pad"><div className="modal-error" role="alert"></div>
 <div className="row between modalTitle"><h2>{title}</h2><Icon name="Close" onClick={close}><X/></Icon></div>{children}</div></dialog>
}
function Fields({keys,data,set}){
 return <div className="fields">{keys.map(k=><label className={k==='title'||k==='date'||k.endsWith('Window')?'span':''} key={k}>{labels[k]}
 {k==='color'?<div className="inks">{['#ff633a','#f5de80','#bbc9ff','#aae5cc','#19204f'].map(color=><button key={color} type="button" aria-label={({ '#ff633a':'Vermilion','#f5de80':'Butter','#bbc9ff':'Periwinkle','#aae5cc':'Mint','#19204f':'Midnight'})[color]} aria-pressed={data.color===color} style={{background:color}} onClick={()=>set({...data,color})}>{data.color===color&&<Check color={color==='#19204f'?'white':'#161819'} weight="bold"/>}</button>)}</div>:
 <input placeholder={k.endsWith('Window')?'09:00–17:00':undefined} required={!k.endsWith('Window')} maxLength={16} name={k} type={limits[k]?'number':k==='date'?'date':'text'} min={limits[k]?.[0]} max={limits[k]?.[1]} value={data[k]} onChange={e=>set({...data,[k]:e.target.value})}/>}</label>)}</div>
}
function Output({id,r}){
 const pairs={budget:[['Venue',r.venue],['Print',r.printing],['Balance',r.left]],print:r.bids,space:[['Capacity',r.capacity+' seats'],['Rental',money(r.venue||0)]],slots:[['Venue',r.room],['Windows',r.windows?.filter(a=>a.length).length+' of 3']],passes:[['Time',r.time||'Unscheduled'],['Passes',r.guests]],poster:[]}[id]
 return <div className="result"><strong>{r.label}</strong>{pairs.map(([k,v])=><div key={k} className="row between"><span>{k}</span><b>{typeof v==='number'&&id!=='passes'?money(v):v}</b></div>)}<small>{r.note}</small>{r.sources&&<div className="sources">{r.sources.map(s=><a key={s.url} target="_blank" rel="noreferrer" href={s.url}>{s.name} ↗</a>)}<time>{r.checked}</time></div>}</div>
}
function preview(data,fallback){try{return plan(data)}catch{return plan(fallback)}}
function Try({id,close,input,selected,toggle,save,notify}){
 const a=agent(id),[data,set]=state(input),[result,done]=state(null),[busy,run]=state(false),el=ref(null),[pass,turn]=state(1)
 const r=result||preview(data,input)[id]
 async function submit(e){e.preventDefault();run(true)
 try{const out=await workflow([id],data,()=>{});done(out[id]);save(normalize(data));turn(1)}catch(err){notify(err.message)}finally{run(false)}}
 return <Modal title={a.name} close={close} wide><div className="split" ref={el}>
 <div><div data-art={id} className={'canvas '+(busy?'processing':'')}><Art id={id} key={String(!!result)} r={r} num={pass} still={!!result}/></div>
 {id==='passes'&&result&&<input aria-label="Pass number" type="range" min="1" max={r.guests} value={pass} onChange={e=>turn(+e.target.value)}/>}
 {result?<Output id={id} r={r}/>:<div className="previewtext">{r.label}</div>}</div>
 <form onSubmit={submit}><fieldset disabled={busy}><Fields keys={a.fields} data={data} set={v=>{set(v);done(null)}}/></fieldset>
 <div className="actions">{result?<button type="button" className="primary" onClick={()=>exportWork({[id]:result},el.current,normalize(data)).catch(e=>notify(e.message))}><DownloadSimple/> Download ZIP</button>:<button disabled={busy} className="primary">{busy?<Spin/>:<Play weight="fill"/>} {busy?'Running':'Run agent'}</button>}
 <button type="button" onClick={()=>toggle(id)}>{has(selected,id)?<><Check/> In Studio</>:<><Plus/> Add to Studio</>}</button>
 <small>Runs in your browser</small></div></form></div></Modal>
}
function Market({more,load,agents,open,input,selected,toggle,paused,setPaused}){
 const [filter,choose]=state('All'),[q,query]=state(''),[saved,bookmark]=useSaved('bookmarks',[]),[layout,display]=useSaved('layout','grid'),search=ref(null)
 effect(()=>{const keys=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'&&!document.querySelector('dialog')){e.preventDefault();search.current.focus()}};window.addEventListener('keydown',keys);return()=>window.removeEventListener('keydown',keys)},[])
 const filtered=agents.filter(a=>(filter==='All'||a.kind===filter||(filter==='Saved'&&has(saved,a.id)))&&(a.name+' '+a.kind+' '+a.detail).toLowerCase().includes(q.trim().toLowerCase()))
 const all=plan(input)
 return <><div className="row between heading"><h1>Marketplace</h1><div className="search row"><MagnifyingGlass/><input ref={search} aria-label="Search agents" placeholder="Search agents" value={q} onChange={e=>query(e.target.value)}/>{q?<Icon name="Clear search" onClick={()=>query('')}><X/></Icon>:<kbd>⌘ K</kbd>}</div></div>
 <div className="row between toolbar"><div className="tabs row">{['All',...new Set(agents.map(a=>a.kind)),'Saved'].map(k=><button key={k} aria-pressed={filter===k} onClick={()=>choose(k)}>{k==='Saved'&&<BookmarkSimple weight={filter===k?'fill':'regular'}/>}{k==='All'?'All agents':k}</button>)}</div>
 <div className="row modes"><Icon name={paused?'Play previews':'Pause previews'} onClick={()=>setPaused(!paused)}>{paused?<Play weight="fill"/>:<Pause weight="fill"/>}</Icon><i/>{['grid','list'].map((v,i)=><Icon name={i?'List view':'Grid view'} key={v} aria-pressed={layout===v} onClick={()=>display(v)}>{i?<Rows/>:<SquaresFour weight="fill"/>}</Icon>)}</div></div>
 <section className={'catalog '+layout}>{filtered.map((a,i)=><article key={a.id} className="card" data-hosted={a.slug} style={{'--idx':Math.min(i,8)}}>
 <button className="cover" aria-label={'Preview '+a.name} onClick={()=>open(a.id)}>{a.slug?<Preview a={a}/>:<Art id={a.id} r={all[a.id]}/>}<span className="over"><Play weight="fill"/> Try agent</span></button>
 <div className="caption row"><button className="text" onClick={()=>open(a.id)}>{a.name}</button><div className="row">
 <Icon name={(has(saved,a.id)?'Unsave ':'Save ')+a.name} aria-pressed={has(saved,a.id)} onClick={()=>bookmark(flip(saved,a.id))}><BookmarkSimple weight={has(saved,a.id)?'fill':'regular'}/></Icon>
 <Icon name={(selected.includes(a.id)?'Remove from Studio · ':'Add to Studio · ')+a.name} aria-pressed={selected.includes(a.id)} onClick={()=>toggle(a.id)}>{selected.includes(a.id)?<Check/>:<Plus/>}</Icon>
 <button className="run" aria-label={'Try '+a.name} onClick={()=>open(a.id)}><Play weight="fill"/>Try</button></div></div>
 </article>)}</section>
 {more&&<button onClick={load}>Load more agents</button>}
 {!filtered.length&&<div className="empty"><h2>{filter==='Saved'&&!q?'No saved agents':'No matches'}</h2><button onClick={()=>{choose('All');query('')}}>All agents</button></div>}
 </>
}
function Studio({agents,selected,setSelected,input,save,notify,publish,local}){
 const [data,set]=state(input),[out,outputs]=state({}),[running,run]=state(null),area=ref(null),[log,events]=state([])
 const sorted=order.filter(id=>selected.includes(id)),all=preview(data,input)
 const change=()=>{outputs({});events([])}
 const fields=[...new Set(sorted.flatMap(id=>agent(id).fields))]
 async function start(e){e.preventDefault();change()
 try{const values=normalize(data);save(values)
 await workflow(sorted,values,(id,from,r)=>{run(id);if(r){outputs(prev=>({...prev,[id]:r}));events(items=>[...items,{id,from,r}])}})}
 catch(e){notify(e.message)}finally{run(null)}}
 return <><div className="heading row between"><h1>Studio</h1>{local&&<button disabled={!sorted.length||!!running} onClick={()=>{try{const ready=normalize(data);save(ready);publish(sorted,ready)}catch(e){notify(e.message)}}}><CloudArrowUp/>Deploy set</button>}</div>
 <div className="workspace"><form onSubmit={start}><fieldset disabled={!!running}><div className="picks">{agents.map(a=><button type="button" key={a.id} aria-pressed={selected.includes(a.id)} onClick={()=>{change();setSelected(flip(selected,a.id))}}><i style={{background:a.bg}}/>{a.name}{selected.includes(a.id)?<Check/>:<Plus/>}</button>)}</div>
 {fields.length>0&&<Fields keys={fields} data={data} set={x=>{set(x);change()}}/>}
 <button disabled={!sorted.length} className="primary">{running?<Spin/>:<Play weight="fill"/>}{running?'Running':'Run together'}</button></fieldset></form>
 <section ref={area} className="path">{!sorted.length&&<div className="empty"><FlowArrow size={42}/><h2>Choose your agents</h2><button onClick={()=>setSelected(agents.map(a=>a.id))}>Select all</button></div>}
 {sorted.map((id,i)=><div className={'step row '+(running===id?'current':out[id]?'complete':'')} key={id}>
 <div className="node">{out[id]?<Check weight="bold"/>:running===id?<Spin/>:i+1}</div><div data-art={id}><Art id={id} r={out[id]||all[id]} still={running!==id}/></div>
 <div className="steptext"><strong>{agent(id).name}</strong>{out[id]&&<p>{out[id].label}</p>}{running===id&&<p>Running…</p>}</div>
 <Icon name={'Remove '+agent(id).name} disabled={!!running} onClick={()=>{setSelected(flip(selected,id));change()}}><X/></Icon>
 </div>)}
 {!!log.length&&!running&&<div className="finish"><button className="primary" onClick={()=>exportWork(out,area.current,data).catch(e=>notify(e.message))}><DownloadSimple/>Download ZIP</button>
 <details><summary>Run details</summary>{log.map(({id,from,r})=><div className="trace" key={id}>{[...from,id].map(k=>agent(k).name).join(' → ')}<Output id={id} r={r}/></div>)}</details></div>}</section></div></>
}
function Deploy({draft,close,notify,refresh,sites,cloud}){
 const [slug,set]=state(draft.slug||''),[list,choose]=state(draft.agents),[input,change]=state(draft.input),[stage,progress]=state(''),[err,error]=state('')
 const old=sites.find(s=>s.slug===slug)
 async function publish(e){
 e.preventDefault();error('')
 try{
 checkedIds(list);progress('Validating');await delay(300)
 const params={slug,agents:list,input:normalize(input),action:'publish',base:old?.versions.length||0};if(cloud)for(const k of windowKeys)params.input[k]=''
 progress('Publishing')
 const result=await releases(params)
 refresh(result);close();setTimeout(()=>notify('Published '+slug+' · v'+(params.base+1)),30);location.hash='deployments'
 }catch(e){error(e.message);progress('')}}
 async function load(e){try{const file=e.target.files[0];if(!file)return;if(file.size>16000)throw Error('Use a Nexo JSON file under 16 KB')
 const config=JSON.parse(await file.text()),agents=checkedIds(config.agents),data=normalize(config.input)
 choose(agents);change(data);if(!draft.slug&&config.slug)set(String(config.slug));error('')
 }catch(e){error(e.message)}}
 return <Modal title={draft.slug?'New version':cloud?'Publish site':'Deploy locally'} close={()=>!stage&&close()}><form onSubmit={publish}><fieldset disabled={!!stage}>
 <label>Site name<input name="slug" value={slug} required disabled={!!draft.slug} placeholder="forma-studio" pattern="[a-z][a-z0-9\-]{1,30}" title="2–31 lowercase letters, digits or hyphens" onChange={e=>set(e.target.value.toLowerCase())}/></label>
 <div className="picks">{catalog.map(a=><button key={a.id} type="button" aria-pressed={list.includes(a.id)} onClick={()=>choose(flip(list,a.id))}><i style={{background:a.bg}}/>{a.name}{list.includes(a.id)?<Check/>:<Plus/>}</button>)}</div>
 <div className="row between"><label className="upload"><FileArrowUp/>Import nexo.json<input type="file" accept=".json" onChange={load}/></label><span className="sub">{input.title} · {input.guests} guests</span></div>
 {cloud&&<small>Public link · {input.date} · {money(input.budget)} · {input.hours}h · {input.copies} pages per guest. Availability is omitted. Manage releases in this browser.</small>}{old&&<small>Replace {old.slug} v{old.active} with v{old.versions.length+1}. Earlier versions stay available.</small>}
 {err&&<p className="error">{err}</p>}<button disabled={!list.length||!!stage} className="primary">{stage?<><Spin/>{stage}</>:<><CloudArrowUp/>Publish {old?'v'+(old.versions.length+1):cloud?'now':'locally'}</>}</button>
 </fieldset></form></Modal>
}
function Sites({sites,deploy,update,notify,cloud}){
 const [busy,test]=state(''),[last,save]=state({}),[confirm,review]=state(null)
 async function check(s){
 test(s.slug);review(null)
 try{const rows=await probe(s);save(p=>({...p,[s.slug]:{v:s.active,rows}}))}
 catch(e){save(p=>({...p,[s.slug]:{v:s.active,error:e.message}}))}finally{test('')}}
 async function rollback(){
 const {site,version,remove}=confirm
 review(null);test(site.slug)
 try{update(await releases(remove?{action:'unpublish',slug:site.slug,id:site.url.split('/').pop()}:{action:'rollback',slug:site.slug,version}));save({});notify(remove?'Site unpublished':site.slug+' restored to v'+version)}
 catch(e){notify(e.message)}finally{test('')}}
 return <><div className="heading row between"><h1>{cloud?'Event sets':'Deployments'}</h1><button onClick={()=>releases().then(update).catch(e=>notify(e.message))}><ArrowsClockwise/>Refresh</button></div>
 {!sites.length?<div className="empty"><CloudArrowUp size={46}/><h2>No releases yet</h2><button className="primary" onClick={()=>deploy()}><Plus/>{cloud?'Deploy event set':'Deploy locally'}</button></div>:sites.map(s=>{
 const v=active(s),status=last[s.slug]?.v===s.active?last[s.slug]:null
 return <div className="release" key={s.slug}>
 <div className="row between wrap"><div><h2>{s.slug} <span className="version">v{s.active}</span></h2><a className="siteLink" href={s.url} target="_blank" rel="noreferrer">{s.url}<ArrowUpRight/></a></div>
 <div className="row wrap">
 <button disabled={!!busy} onClick={()=>review({site:s})}>{busy===s.slug?<Spin/>:<FlowArrow/>}Test connection</button>
 <button disabled={!!busy} onClick={()=>deploy(v.agents,v.input,s.slug)}><Plus/>New version</button>
 <a className="btn" href={'/api/export?slug='+s.slug} download><DownloadSimple/>ZIP</a>
 </div></div>
 <div className="strip row">{v.agents.map(id=><div key={id}><Art id={id} r={plan(v.input)[id]} still/></div>)}</div>
 {status&&(status.error?<p className="error">{status.error}</p>:<div className="probe"><h3><CheckCircle weight="fill"/> Connection verified</h3>{status.rows.map(x=><div key={x}>{x}</div>)}</div>)}
 <details><summary>Versions · {s.versions.length}</summary>{s.versions.slice().reverse().map(x=><div key={x.version} className="row between history"><strong>v{x.version}</strong><span>{x.agents.length} agent{x.agents.length===1?'':'s'}</span><span className="sub">{new Date(x.created).toLocaleString()}</span>{x.version===s.active?<span>Current</span>:<button disabled={!!busy} onClick={()=>review({site:s,version:x.version})}><ArrowCounterClockwise/>Restore</button>}</div>)}{cloud&&<button className="error" onClick={()=>review({site:s,remove:true})}>Unpublish</button>}</details>
 </div>})}
 {confirm&&<Modal title={confirm.remove?'Unpublish site?':confirm.version?'Restore v'+confirm.version+'?':'Test connection?'} close={()=>review(null)}><p className="intro">{confirm.remove?'Delete all versions of '+confirm.site.slug+' and remove its public link?':confirm.version?'Switch '+confirm.site.slug+' to the saved version at '+confirm.site.url+'?':'Read the network and run its read-only tools at '+confirm.site.url+'? No personal data is sent.'}</p><div className="row end"><button onClick={()=>review(null)}>Cancel</button><button className="primary" onClick={()=>confirm.version||confirm.remove?rollback():check(confirm.site)}>{confirm.remove?'Unpublish site':confirm.version?'Restore version':'Allow'}</button></div></Modal>}</>
}
function Chat({close,cloud,canScout}){
 const [key,set]=state(''),[request,input]=state(''),[messages,log]=state([]),[busy,setBusy]=state(false),[ready,connect]=state(cloud),[err,error]=state(''),engine=ref(),scroll=ref()
 effect(()=>{scroll.current.scrollTop=scroll.current.scrollHeight},[messages,busy])
 async function save(e){e.preventDefault();error('')
 try{engine.current=await assistant(key.trim());connect(true)}catch(e){error(e.message)}}
 async function send(e){
 e.preventDefault();if(!request.trim()||busy)return
 if(!ready){error('Add an Otari key to use chat.');return}
 error('');setBusy(true);log(old=>[...old,['you',request]]);input('')
 try{if(!engine.current)engine.current=await assistant('');const r=await engine.current.runTurn(request);log(old=>[...old,['nexo',r.text||'No answer returned.']])}
 catch(e){error(key.trim()?e.message.replaceAll(key.trim(),'[hidden]'):e.message)}finally{setBusy(false)}
 }
 return <Modal title="Ask Nexo" close={close} extra="chat">
 {cloud?<small>Cloudflare Workers AI · Gemma 4</small>:ready?<div className="row between"><span className="sub">Otari · Key in memory</span><button disabled={busy} onClick={()=>{connect(false);set('');log([]);engine.current=null}}>Disconnect</button></div>:<form onSubmit={save}><label>Otari API key<div className="row"><input required data-agent-check="key" type="password" placeholder="Otari API key" value={key} autoComplete="off" onChange={e=>set(e.target.value)}/><button data-agent-check="key-save" className="primary">Connect</button></div></label><small>Chat sends prompts and tool results to Otari. Closing chat clears the key.</small></form>}
 <div className="messages" ref={scroll} aria-live="polite">{messages.length===0&&<button onClick={()=>input(canScout?'Which IISc seminar hall fits 95 guests and what does it cost?':'Which event tools can I run here?')}>{canScout?'Find a room for 95 guests':'Show available tools'} <ArrowUpRight/></button>}{messages.map(([who,text],i)=><p key={i} className={who}>{text}</p>)}{busy&&<Spin/>}</div>
 {err&&<p className="error">{err}</p>}<form className="row" onSubmit={send}><input data-agent-check="input" value={request} placeholder="Ask about your event" aria-label="Message" onChange={e=>input(e.target.value)}/><button aria-label="Send" disabled={busy} className="primary" data-agent-check="send"><ArrowUp weight="bold"/></button></form>
 </Modal>
}
function App({config}){
 const local=!config.version,links=local?['Marketplace','Studio','Deployments']:['Marketplace','Studio']
 const cloud=local&&config.cloud
 const [owned,mine]=state([]),[live,update]=state([]),[more,pages]=state(false),[studio,mode]=state(null)
 const agents=config.ids.map(agent),initial=local?[]:config.ids
 const [stored,setSelected]=useSaved('set-'+location.pathname+'-'+config.slug+'-'+config.version,initial),[input,save]=state(config.input)
 const selected=stored.filter(id=>config.ids.includes(id))
 const chain=stored.map(id=>live.find(a=>a.id===id)).filter(Boolean)
 const mixed=chain.map(a=>a.id).concat(selected)
 const setBuilt=ids=>{mode('event');setSelected([...stored.filter(id=>id.startsWith('@')),...ids])}
 const [sites,refresh]=state([]),[hash,route]=state(location.hash),[modal,open]=state(null),[toast,note]=state(''),[paused,pause]=useSaved('paused',false),[theme,switchTheme]=useSaved('appearance','light')
 const tab=links.find(s=>s.toLowerCase()===hash.slice(1))||links[0],timer=ref()
 const notify=useCallback(text=>{clearTimeout(timer.current);const area=document.querySelector('dialog .modal-error');if(area){area.textContent=text;timer.current=setTimeout(()=>area.textContent='',2600)}else{note(text);timer.current=setTimeout(()=>note(''),3000)}},[])
 const fetchAgents=async(append=false)=>{
 if(!cloud)return
 try{
 const result=await registry('?offset='+(append?live.length:0))
 if(!append)mine(result.length===50?await registry('?mine=1'):result.filter(a=>a.mine))
 const fresh=result.map(listing)
 update(append?[...live,...fresh.filter(x=>!live.some(y=>y.id===x.id))]:fresh);pages(result.length===50)
 }catch(e){notify(e.message)}
 }
 const toggle=(id,item)=>{
 const add=!stored.includes(id),hosted=id.startsWith('@')
 if(add&&hosted&&item&&!live.some(x=>x.id===id))update(prev=>[listing(item),...prev])
 if(add&&hosted&&chain.length>=4)return notify('Use up to four hosted agents.')
 setSelected(flip(stored,id));mode(hosted?'hosted':'event')
 if(!modal)notify((hosted?live.find(a=>a.id===id)?.name||'Agent':agent(id).name)+(add?' added to Studio':' removed from Studio'))
 }
 const edit=draft=>open({editor:draft})
 const visit=slug=>{location.hash='agent/'+slug;open({hosted:slug})}
 const browse=id=>id.startsWith('@')?visit(id.slice(1)):open(id)
 const published=a=>{fetchAgents();visit(a.slug)}
 const showChain=cloud&&(studio?studio==='hosted':stored.some(id=>id.startsWith('@'))||!selected.length)
 function deploy(agents=selected.length?selected:config.ids,values=input,slug=''){open({draft:{agents,input:values,slug}})}
 effect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('nexo-theme',theme)}catch{}},[theme])
 effect(()=>{const handler=()=>{route(location.hash);const slug=cloud&&location.hash.match(/^#agent\/([a-z][a-z0-9-]{1,45})$/)?.[1]
 open(slug?{hosted:slug}:null);window.scrollTo(0,0)}
 handler();window.addEventListener('hashchange',handler);fetchAgents()
 if(local)releases().then(refresh).catch(e=>notify(e.message))
 return()=>window.removeEventListener('hashchange',handler)},[])
 const close=()=>{open(null);if(location.hash.startsWith('#agent/'))location.hash='marketplace'}
 return <div className={paused?'paused':''}>
 <header><div className="shell row">
 <a href="#marketplace" className="logo row"><Mark/>Nexo</a>
 <nav className="row">{links.map((k,i)=><a key={k} href={'#'+k.toLowerCase()} aria-current={tab===k?'page':undefined}>{k}{i===1&&mixed.length>0&&<span className="count">{mixed.length}</span>}</a>)}</nav>
 <div className="row utilities"><Icon name={theme==='light'?'Dark theme':'Light theme'} onClick={()=>switchTheme(theme==='light'?'dark':'light')}>{theme==='light'?<Moon/>:<Sun/>}</Icon>
 <button className="ask" aria-label="Open chat" onClick={()=>open('chat')}><ChatCircleDots weight="bold"/><span>Ask Nexo</span></button>
 {local&&<button className="primary" onClick={()=>cloud?edit({}):deploy()}><CloudArrowUp weight="bold"/>Deploy</button>}</div>
 </div></header>
 <main className="shell" key={tab}>
 {tab==='Studio'&&cloud&&<div className="tabs row"><button aria-pressed={showChain} onClick={()=>mode('hosted')}>Hosted agents</button><button aria-pressed={!showChain} onClick={()=>mode('event')}>Event tools</button></div>}
 {tab==='Marketplace'?<Market agents={[...live,...agents]} input={input} selected={mixed} toggle={toggle} paused={paused} open={browse} setPaused={pause} more={more} load={()=>fetchAgents(true)}/>:tab==='Studio'?showChain?<><h1 className="heading">Studio</h1>{!chain.length?<div className="empty"><h2>Choose an agent</h2><div className="row wrap">{live.slice(0,4).map(a=><button key={a.slug} onClick={()=>toggle(a.id)}><Plus/>{a.name}</button>)}<a className="btn" href="#marketplace">Browse all</a></div></div>:<Chain key={chain.map(a=>a.id).join()} items={chain} edit={edit} toggle={toggle} reorder={ids=>setSelected([...selected,...ids])}/> }</>:<Studio {...{agents,selected,input,save,notify,local}} setSelected={setBuilt} publish={deploy}/>:<>
 {cloud&&<section className="myAgents"><div className="row between"><h2>My agents</h2><button onClick={()=>edit({})}>Deploy agent</button></div>
 {owned.map(a=><button className="row between" key={a.slug} onClick={()=>visit(a.slug)}>{a.name} · v{a.version}<ArrowUpRight/></button>)}</section>}
 <Sites cloud={config.cloud} {...{sites,deploy,notify}} update={refresh}/></>}
 </main>
 {modal?.editor?<Modal title={modal.editor.update?'Publish update':modal.editor.steps?'Publish workflow':'Deploy agent'} close={close}><Editor draft={modal.editor} finish={published}/></Modal>:modal?.hosted?<Modal title="Hosted agent" wide close={close}><AgentPage key={modal.hosted} slug={modal.hosted} selected={mixed} toggle={toggle} edit={edit} close={close} refresh={fetchAgents} notify={notify}/></Modal>:modal==='chat'?<Chat close={close} cloud={config.cloud} canScout={config.ids.includes('space')}/>:modal?.draft?<Deploy cloud={config.cloud} draft={modal.draft} {...{refresh,sites,close,notify}}/>:modal&&<Try id={modal} {...{close,input,selected,toggle,save,notify}}/>}
 {toast&&<div className="toast" role="status">{toast}</div>}
 </div>
}
const root=createRoot(document.getElementById('root'))
brief().then(c=>root.render(<App config={c}/>)).catch(()=>root.render(<main>Nexo could not load this site. <button onClick={()=>location.reload()}>Retry</button></main>))
