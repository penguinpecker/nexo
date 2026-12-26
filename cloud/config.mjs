import {writeFileSync} from 'node:fs'

const database_id = process.argv[2] || process.env.NEXO_D1_ID
if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(database_id || '')) {
  throw new Error('Provide the D1 UUID with node cloud/config.mjs <database-id> or NEXO_D1_ID')
}

const base = {
  main: './worker.mjs',
  compatibility_date: '2026-06-01',
  workers_dev: true,
  preview_urls: false,
  ai: {binding: 'AI'},
  assets: {binding: 'ASSETS', directory: '../public', run_worker_first: true, html_handling: 'none'},
  d1_databases: [{binding: 'DB', database_name: 'nexo-market-releases', database_id}]
}

for (const role of ['publish', 'market']) {
  const config = {...base, name: 'nexo-' + role + '-web', vars: {ROLE: role}}
  writeFileSync(new URL(role + '.json', import.meta.url), JSON.stringify(config, null, 2) + '\n')
}
