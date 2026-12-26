#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs'
import {ids,initial} from './public/logic.js'
const [command,slug,arg]=process.argv.slice(2),base='http://127.0.0.1:'+(process.env.PORT||4186)
async function api(body){
 const res=await fetch(base+'/api/sites',body?{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json',Origin:base,'X-Nexo':'local'}}:{})
 const json=await res.json()
 if(!res.ok)throw Error(json.error);return json
}
try{
 if(command==='init')writeFileSync('nexo.json',JSON.stringify({agents:ids,input:initial},null,2)+'\n',{flag:'wx'})
 else if(['deploy','list','rollback'].includes(command)){
 let rows=await api()
 if(command==='deploy'){
 const {agents,input}=JSON.parse(readFileSync(arg||'nexo.json','utf8'))
 rows=await api({slug,input,agents,action:'publish',base:rows.find(r=>r.slug===slug)?.versions.length||0})
 }
 if(command==='rollback')rows=await api({slug,action:'rollback',version:Number(arg)})
 for(const row of rows)console.log(row.slug,'v'+row.active,row.url)
 }else console.log('nexo init | deploy <site> [nexo.json] | rollback <site> <version> | list')
}catch(e){console.error(e.message);process.exitCode=1}
