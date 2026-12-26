import {chromium} from 'playwright-core'
export const chrome=()=>chromium.launch({...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),headless:true,args:['--disable-background-networking','--disable-default-apps']})
if(process.argv[1]?.endsWith('view.mjs')){
 const browser=await chrome()
 try{
 const p=await browser.newPage()
 p.on('pageerror',console.error);p.on('console',m=>console.log(m.text()))
 await p.goto('http://127.0.0.1:4186');await p.waitForTimeout(1100)
 for(const width of [1440,390,1024,768]){
 await p.setViewportSize({width,height:960});await p.waitForTimeout(150)
 await p.screenshot({path:'qa/out/screen'+width+'.png',fullPage:width!==390})
 console.log(width,await p.evaluate(()=>[document.documentElement.scrollWidth,document.body.innerText.slice(0,100)]))
 }
 }finally{await browser.close()}
}
