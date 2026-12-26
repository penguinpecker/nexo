import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,plan,ids,normalize} from '../public/logic.js'
import {defineSite} from '../network.mjs'
test('1,440 event briefs respect price, availability, capacity and totals',()=>{
 for(let guests=1;guests<=120;guests++)for(let hours=1;hours<=3;hours++)for(let copies=1;copies<=4;copies++){
 const r=plan({guests,hours,copies,venueWindow:'09:00-18:00',speakerWindow:'15:00-18:00',crewWindow:'14:00-18:00'}),s=r.slots,q=guests*copies
 assert.ok(r.space.capacity>=guests)
 assert.ok(s.windows.every(row=>row.some(([a,b])=>s.start>=a&&s.start+hours<=b)))
 assert.equal(r.print.printing,85*q/100)
 assert.equal(r.print.bids[1][1],(q<100?180:150)*q/100)
 assert.equal(r.space.venue,guests<=60?20000:guests<=90?25000:30000)
 assert.equal(r.budget.left,initial.budget-r.space.venue-r.print.printing)
 assert.equal(s.start,15)
 assert.equal(r.passes.time,s.time)
 }
})
test('over-budget and bad inputs',()=>{
 assert.equal(plan({}).slots.time,null)
 assert.equal(plan({venueWindow:'12:00-15:00',speakerWindow:'12:00-13:00',crewWindow:'13:00-15:00'}).slots.time,null)
 assert.ok(plan({budget:1}).budget.left<0)
 for(const x of [{date:'2028-02-31'},{title:' '},{guests:121},{guests:0},{hours:13},{crewWindow:'24:00-25:00'},{venueWindow:'09:00-08:00'},{copies:1.5}])assert.throws(()=>normalize(x))
 for(const x of [{slug:'../x'},{agents:[]},{agents:['oops']},{agents:['space','space']}])assert.throws(()=>defineSite(x))
})
test('all 63 agent combinations compile to matching manifests',()=>{
 for(let i=1;i<64;i++){
 const agents=ids.filter((_,n)=>i&(1<<n)),data=defineSite({agents}),m=data['agent-manifest.json'],net=data[m.networks[0].hocon.slice(2)]
 assert.equal(net.tools[0].name,m.networks[0].front_man)
 assert.deepEqual(net.tools.slice(2).map(t=>t.toolbox),agents.map(id=>'website_run_'+id))
 }
})
