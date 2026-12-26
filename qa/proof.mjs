import {chrome} from './view.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
mkdirSync('qa/out',{recursive:true})
const browser=await chrome()
const url="https://nexo-market-web.penguinpecker1.workers.dev/"
try{
 const p=await browser.newPage({viewport:{width:1440,height:950}})
 const app=p.waitForResponse(url+'app.js')
 await p.goto(url+'#agent/css-contrast')
 assert.ok((await(await app).body()).equals(readFileSync('public/app.js')),'Public bundle mismatch')
 await p.locator('dialog output').waitFor()
 await p.locator('dialog textarea').fill('body { background: #FFFFFF; color: #000000; }')
 await p.getByRole('button',{name:'Run agent',exact:true}).click()
 await p.locator('.runTrace').waitFor({timeout:10000})
 assert.equal(await p.locator('dialog output').innerText(),'21.00 : 1')
 console.log(await p.locator('.runTrace').innerText())
 await p.waitForTimeout(500);await p.screenshot({path:'qa/out/proof.png'})
 await p.getByRole('button',{name:'Close',exact:true}).click()
 await p.waitForTimeout(1600);await p.screenshot({path:'qa/out/marketplace.png',fullPage:true})
}finally{await browser.close()}
