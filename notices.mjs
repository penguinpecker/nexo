import {build} from 'esbuild'
import {readFileSync, writeFileSync} from 'node:fs'

const packages = new Set()
for (const [entry, platform] of [['src/app.jsx','browser'], ['cli.mjs','node'], ['cloud/runner.mjs','browser']]) {
  const result = await build({
    entryPoints: [entry], platform, bundle: true, write: false, metafile: true,
    format: 'esm', jsx: 'automatic', external: ['/logic.js', '/runtime/*'],
    define: {'process.env.NODE_ENV': '"production"'}
  })
  for (const input of Object.keys(result.metafile.inputs)) {
    const match = input.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)
    if (match) packages.add(match[0])
  }
}

const notices = [...packages].sort().map(dir => {
  const {name, version, license} = JSON.parse(readFileSync(dir + '/package.json'))
  return name + ' ' + version + ' (' + license + ')\n\n' + readFileSync(dir + '/LICENSE', 'utf8').trim()
})
writeFileSync('public/third-party-licenses.txt', notices.join('\n\n' + '-'.repeat(72) + '\n\n') + '\n')
