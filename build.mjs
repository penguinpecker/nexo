import {build} from 'esbuild'
await build({entryPoints:['src/app.jsx'],bundle:true,format:'esm',minify:true,external:['/logic.js','/runtime/*'],outfile:'public/app.js',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}})
await build({entryPoints:['cli.mjs'],platform:'node',target:'node22',bundle:true,format:'esm',minify:true,outfile:'public/nexo.mjs',banner:{js:"import {createRequire as nexoRequire} from 'node:module'; const require=nexoRequire(import.meta.url)"}})
