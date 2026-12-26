import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {zipSync} from 'fflate'
const files=Object.fromEntries(['LICENSE','NOTICE','THIRD_PARTY_NOTICES.md'].map(name=>[name,readFileSync(name)]))
for(const f of readdirSync('public',{recursive:true,withFileTypes:true})){
 if(!f.isFile()||f.name==='nexo-base.zip'||f.name==='nexo.mjs')continue
 const file=f.parentPath+'/'+f.name
 files[file.split('public/')[1]]=readFileSync(file)
}
writeFileSync('public/nexo-base.zip',zipSync(files,{level:3}))
