import {newQuickJSWASMModuleFromVariant,newVariant} from 'quickjs-emscripten-core'
import base from '@jitl/quickjs-wasmfile-release-sync'
let quick
export async function execute(source,input,wasm){
 // Separate QuickJS runtime for every invocation. No host APIs or module loader.
 const engine=await (quick??=newQuickJSWASMModuleFromVariant(wasm?newVariant(base,{wasmModule:wasm}):base))
 const fn=source.trim().replace(/^export\s+default\s+/,'').replace(/;\s*$/,'')
 let ticks=0
 const code='(()=>{"use strict"; const run=('+fn+'\n);const value=run('+JSON.stringify(input)+');if(value==null||typeof value.then==="function")throw Error("expected synchronous output");return typeof value==="string"?value:JSON.stringify(value)})()'
 const value=engine.evalCode(code,{memoryLimitBytes:3*1024*1024,maxStackSizeBytes:128*1024,shouldInterrupt:()=>++ticks>24})
 if(typeof value!=='string'||value.length>6000||!value.trim())throw Error('Bad output')
 return value
}
