import test from 'node:test'
import assert from 'node:assert/strict'
import {execute} from '../cloud/runner.mjs'
test('Hosted code accepts text and returns text or JSON',async()=>{
 assert.equal(await execute('export default function(input){return {value:input}}','A"\nB'),JSON.stringify({value:'A"\nB'}))
 assert.equal(await execute('x=>x.toUpperCase()','nexo'),'NEXO')
})
test('Fresh runtime for each invocation with no network, process or filesystem API',async()=>{
 assert.equal(await execute('x=>{globalThis.value=x;return x}','local'),'local')
 assert.equal(await execute("x=>[typeof globalThis.value,typeof fetch,typeof process,typeof require]",'local'),JSON.stringify(Array(4).fill('undefined')))
})
test('Reject async, empty, oversize, broken and non-terminating agents',async()=>{
 for(const f of ['async x=>x','x=>""','x=>"X".repeat(6100)','x=>{','x=>{while(true){}}'])await assert.rejects(execute(f,'input'))
})
