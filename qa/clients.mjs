import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {mkdirSync,readFileSync,mkdtempSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
mkdirSync('qa/out',{recursive:true})
const cwd=mkdtempSync('qa/out/client-'),slug='test-'+randomBytes(5).toString('hex'),script=resolve(cwd,'nexo.mjs')
const host='https://nexo-market-web.penguinpecker1.workers.dev'
const response=await fetch(host+'/nexo.mjs')
assert.ok(response.ok)
const data=Buffer.from(await response.arrayBuffer())
assert.ok(data.equals(readFileSync('public/nexo.mjs')))
writeFileSync(script,data)
const env={NEXO_TOKEN:randomBytes(32).toString('hex'),PATH:process.env.PATH}
const cli=(...args)=>execFileSync(process.execPath,[script,...args],{cwd,env,encoding:'utf8'})
const client=new Client({name:'nexo-test',version:'1.0.0'})
const tool=async(name,args)=>{const r=await client.callTool({name,arguments:args});if(r.isError)throw Error(r.content[0].text);return JSON.parse(r.content[0].text)}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[script,'mcp'],env}))
 cli('init',slug)
 const created=JSON.parse(cli('deploy'))
 assert.equal(created.version,1);assert.equal(created.preview,'1 min read')
 assert.equal((await tool('get_agent',{slug})).mine,true)
 assert.equal((await tool('list_agents',{query:slug}))[0].slug,slug)
 assert.equal((await tool('run_agent',{slug,input:'a '.repeat(225)})).output,'2 min read')
 console.log('Download matches build, CLI init and deploy, MCP discover and run passed')
 const v2=await tool('deploy_agent',{slug,name:'Reading time',base:1,publish:true,source:"export default s => s.toUpperCase()",sample:"nexo"})
 assert.equal(v2.version,2)
 assert.equal(JSON.parse(cli('run',slug,'custom text')).output,'CUSTOM TEXT')
 await tool('rollback_agent',{slug,version:1})
 assert.equal(JSON.parse(cli('get',slug)).version,1)
 assert.equal(JSON.parse(cli('rollback',slug,'2')).version,2)
 const r=await fetch(created.endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({input:'third party'})})
 assert.equal((await r.json()).output,'THIRD PARTY')
 console.log('MCP deploy, CLI run, both rollbacks and unauthenticated run passed')
}finally{
 await client.close()
 const own=JSON.parse(cli('list','--mine'))
 if(own.some(a=>a.slug===slug))cli('remove',slug,'--confirm')
 assert.equal((await fetch(host+'/api/agents/'+slug)).status,404)
 console.log('CLI unpublish passed')
}
