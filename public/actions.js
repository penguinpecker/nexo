import {agent,limits,checkedIds,result} from './logic.js'
export async function registerActions(actions){
 const config=await fetch(new URL('site.json',import.meta.url)).then(r=>r.json())
 const bridge=location.pathname.endsWith('/bridge/action-bridge.html')
 for(const id of checkedIds(config.ids)){
 const a=agent(id),properties={}
 for(const f of a.fields)properties[f]=limits[f]?{type:'integer',minimum:limits[f][0],maximum:limits[f][1],default:config.input[f]}:{type:'string',maxLength:f==='title'?16:20,default:config.input[f]}
 actions.register({name:'run_'+id,description:a.detail+' Optional inputs override the published event brief.',effect:'read',availability:bridge?'bridge':'local-only',callerOrigins:bridge?['*']:[],inputSchema:{type:'object',properties,additionalProperties:false},
 execute(args){const data={...config.input,...args};const out=result(id,data);return out}})
 }
}
