import {chrome} from './view.mjs'
import {spawn,execFileSync} from 'node:child_process'
import {readFileSync,mkdirSync,mkdtempSync} from 'node:fs'
import {once} from 'node:events'
import {unzipSync,strFromU8} from 'fflate'
import assert from 'node:assert/strict'
mkdirSync('qa/out',{recursive:true})
const live=process.env.NEXO_URL?.replace(/\/$/,'')
const PORT=String(18000+Math.floor(Math.random()*2000)),base=live||'http://127.0.0.1:'+PORT
const env={...process.env,PORT,NEXO_STORE:mkdtempSync('qa/out/test-state-')}
const boot=async()=>{const s=spawn('node',['server.mjs'],{env,stdio:['ignore','pipe','inherit']});await once(s.stdout,'data');return s}
let srv=live?null:await boot()
const browser=await chrome()
const errs=[]
const page=await browser.newPage({viewport:{width:1380,height:920}})
page.setDefaultTimeout(live?20000:6500)
const button=(b,p=page)=>p.getByRole('button',{name:b,exact:true})
const click=async b=>button(b).click()
const snap=async n=>page.screenshot({path:'qa/out/'+n+'.png',fullPage:true})
const text=async t=>page.getByText(t,{exact:true}).first().waitFor()
const field=async(k,v)=>page.locator('input[name='+k+']').fill(String(v))
const api=async(url)=>fetch(url).then(r=>r.json())
page.on('pageerror',e=>errs.push(e.message))
try{
 await page.goto(base);await text('Room Scout')
 assert.equal(await page.locator('article:not([data-hosted])').count(),6)
 await click('Pause previews');await click('Save Poster Press');await click('Saved');assert.equal(await page.locator('article').count(),1)
 await click('All agents');await click('List view');await click('Grid view');await page.getByPlaceholder('Search agents').fill('print')
 await click('Clear search');await click('Play previews');await click('Dark theme');await snap('dark');await click('Light theme')
 await click('Try Room Scout');await field('guests',95);await click('Run agent');await text('Hall A · ₹30,000')
 await button('Download ZIP').waitFor();await page.waitForTimeout(400);await snap('room');await click('Add to Studio');await click('Close')
 console.log('Marketplace, filters, save, theme, trial and Studio handoff passed')
 for(const a of ['Poster Press','Budget Split','Pass Maker','Slot Finder','Print Quotes'])await click('Add to Studio · '+a)
 await page.getByRole('link',{name:/Studio/}).click();await field('copies',2);await field('title','Nexo');await field('hours',3)
 await field('venueWindow','09:00-18:00');await field('speakerWindow','15:00-18:00');await field('crewWindow','14:00-18:00')
 await click('Run together');await button('Download ZIP').waitFor();await text('Printster · ₹161.50');await text('₹19,838.50 remaining');await snap('studio')
 await page.getByText('Run details',{exact:true}).click()
 await text('95');assert.equal(await page.getByText('₹95',{exact:true}).count(),0)
 for(const url of ['https://www.iisc.ac.in/locations/jn-tata-auditorium/','https://printster.in/print/facts','https://printpdfonline.com/pricing'])assert.ok(await page.locator('a[href="'+url+'"]').count())
 const download=async b=>{const [d]=await Promise.all([page.waitForEvent('download'),b.click()]);return unzipSync(readFileSync(await d.path()))}
 const pack=await download(button('Download ZIP'))
 assert.ok(pack['passes/095.svg']);assert.ok(strFromU8(pack['passes/095.svg']).includes('#095'));assert.equal(JSON.parse(strFromU8(pack['results.json'])).slots.start,15)
 console.log('Studio run and ZIP with 95 individually numbered passes passed')
 await click('Deploy set');await field('slug','nexo-test');await click(live?'Publish now':'Publish locally');await text('Test connection')
 const site=(await page.evaluate(()=>fetch('/api/sites').then(r=>r.json())))[0]
 if(live){
 assert.deepEqual(await api(base+'/api/sites'),[])
 const published=await api(site.url+'/site.json')
 for(const k of ['venueWindow','speakerWindow','crewWindow'])assert.equal(published.input[k],'')
 }
 assert.notEqual(site.url,base)
 await click('Test connection');await click('Cancel');await click('Test connection');await click('Allow');await text('Connection verified')
 await page.waitForTimeout(300);await snap('deployments')
 const copy=await download(page.getByRole('link',{name:'ZIP',exact:true}));for(const f of ['index.html','runtime/engine.js','agent-manifest.json','nexo_test_events.network.json','_headers'])assert.ok(copy[f])
 const p=await browser.newPage();p.setDefaultTimeout(live?18000:5500);await p.goto(site.url);await p.getByText('Room Scout',{exact:true}).waitFor()
 assert.equal(await p.locator('article').count(),6)
 await button('Try Room Scout',p).click()
 await p.locator('input[name=guests]').fill('76')
 await button('Run agent',p).click();await button('Download ZIP',p).waitFor()
 await p.getByText('Hall B · ₹25,000',{exact:true}).waitFor()
 await button('Close',p).click()
 console.log('Independent visitor ran the published room tool')
 await click('New version');await page.locator('dialog .picks button').last().click();await click('Publish v2');await text('v2')
 await p.reload();await p.locator('.card').first().waitFor();assert.equal(await p.locator('article').count(),5)
 await page.locator('.release summary').click();await click('Restore');await click('Restore version');await text('v1')
 await p.reload();await p.locator('.card').first().waitFor();assert.equal(await p.locator('article').count(),6)
 await click('Test connection');await click('Allow');await text('Connection verified')
 console.log('Published site, release ZIP, consent, cross-origin actions, updates, rollback passed')
 await page.getByRole('link',{name:'Marketplace'}).click()
 if(live){
 const calls=[]
 page.on('request',r=>{if(r.url().endsWith('/chat/completions'))calls.push(r.postDataJSON())})
 page.on('response',r=>{if(r.url().endsWith('/chat/completions'))console.log('Workers AI',r.status())})
 await click('Open chat');await page.locator('[data-agent-check=input]').fill('Which IISc seminar hall fits 95 guests? Use the room tool and give the hall name and listed rental.');await click('Send')
 const answer=page.locator('.messages .nexo,.chat .error')
 await answer.waitFor({timeout:50000})
 assert.match(await answer.innerText(),/Hall A/i);assert.match(await answer.innerText(),/30,?000/)
 assert.ok(calls.some(c=>c.messages.some(m=>m.role==='tool'&&m.content.includes('Hall A'))))
 await click('Close');console.log('Live tool call and model answer passed')
 }else{
 await page.route('https://api.otari.ai/**',async route=>{
 const body=route.request().postDataJSON()
 const done=body.messages.some(m=>m.role==='tool')
 const delta=done?{role:'assistant',content:'Tool output received'}:{role:'assistant',tool_calls:[{index:0,id:'tool1',type:'function',function:{name:'website_run_space',arguments:'{"guests":44}'}}]}
 const event={choices:[{index:0,delta,finish_reason:done?'stop':'tool_calls'}]}
 await route.fulfill({status:200,contentType:'text/event-stream',headers:{'access-control-allow-origin':'*'},body:'data: '+JSON.stringify(event)+'\n\ndata: [DONE]\n\n'})
 })
 await click('Open chat');await page.getByPlaceholder('Otari API key').fill('otk_test_local');await click('Connect')
 await page.locator('[data-agent-check=input]').fill('Find a venue');await click('Send');await text('Tool output received');await click('Disconnect');await click('Close')
 console.log('Chat tool call and rendered response passed with local mock provider')
 }
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'})
 await page.reload();await click('Try Poster Press');await field('title','Fieldwork');await click('Run agent');await button('Download ZIP').waitFor()
 await snap('mobile-trial');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);await click('Close')
 await page.getByRole('link',{name:/Studio/}).click();await click('Run together');await button('Download ZIP').waitFor()
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
 console.log('Phone layout and reduced motion passed')
 const forbidden=await fetch(base+'/api/sites',{method:'POST',headers:{Origin:site.url,'Content-Type':'application/json','X-Nexo':'local'},body:'{}'});assert.equal(forbidden.status,403)
 if(live){
 await page.setViewportSize({width:1380,height:920})
 await page.getByRole('link',{name:/Deployments/}).click()
 await page.locator('.release summary').click();await click('Unpublish');await click('Unpublish site');await text('No releases yet')
 assert.equal((await fetch(site.url+'/site.json')).status,404)
 console.log('Origin policy, session isolation, private windows, unpublish passed')
 }else{
 srv.kill();await once(srv,'exit');srv=await boot()
 assert.equal((await api(site.url+'/site.json')).version,1)
 const cli=(...args)=>execFileSync('node',['local.mjs',...args],{env,encoding:'utf8'})
 assert.match(cli('list'),/nexo-test v1/);cli('rollback','nexo-test','2');assert.equal((await api(site.url+'/site.json')).version,2)
 console.log('Origin policy, server restart, version persistence and CLI passed')
 }
 assert.deepEqual(errs,[])
}catch(e){console.error(errs);console.error((await page.locator('body').innerText()).slice(-700));await snap('error');throw e}finally{
 if(live)await page.evaluate(async()=>{
 const sites=await fetch('/api/sites').then(r=>r.json())
 for(const s of sites.filter(s=>s.slug==='nexo-test'))await fetch('/api/sites',{method:'POST',headers:{'Content-Type':'application/json','X-Nexo':'local'},body:JSON.stringify({action:'unpublish',slug:s.slug,id:s.url.split('/').pop()})})
 }).catch(console.error)
 await browser.close();srv?.kill()
}
