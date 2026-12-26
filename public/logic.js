export const sources=[
 {name:'IISc Bengaluru',url:'https://www.iisc.ac.in/locations/jn-tata-auditorium/'},
 {name:'Printster',url:'https://printster.in/print/facts'},
 {name:'PrintPDFOnline',url:'https://printpdfonline.com/pricing'}
]
export const checked='2026-12-26'
export const catalog=[
 {id:'space',name:'Room Scout',kind:'Planning',bg:'#c7d0f7',fields:['guests'],detail:'Find the smallest matching IISc seminar hall and its published base rental. No availability check.'},
 {id:'poster',name:'Poster Press',kind:'Design',bg:'#ff633a',fields:['title','date','color'],detail:'Typeset a poster for an event.'},
 {id:'budget',name:'Budget Split',kind:'Finance',bg:'#bbe8d2',fields:['guests','copies','budget'],detail:'Deduct published hall and print rates from the specified budget. Excludes additional tax and shipping.'},
 {id:'slots',name:'Slot Finder',kind:'Planning',bg:'#f6de8e',fields:['guests','hours','date','venueWindow','speakerWindow','crewWindow'],detail:'Find overlap in three user-provided availability windows in India time. Never assume availability.'},
 {id:'print',name:'Print Quotes',kind:'Finance',bg:'#f3c1d4',fields:['guests','copies'],detail:'Compare listed single-sided black and white A4 rates. Excludes delivery and additional taxes.'},
 {id:'passes',name:'Pass Maker',kind:'Design',bg:'#b8dfe9',fields:['title','date','guests'],detail:'Generate sequential admission pass artwork for the event. No reservation is made.'}
]
export const ids=catalog.map(a=>a.id)
export const agent=id=>catalog.find(a=>a.id===id)
const today=new Date(Date.now()+19800000).toISOString().slice(0,10)
export const initial={title:'Nexo',date:today,guests:60,hours:1,copies:1,budget:50000,color:'#ff633a',venueWindow:'',speakerWindow:'',crewWindow:''}
export const labels={guests:'Guests',hours:'Hours',copies:'Pages per guest',title:'Event',budget:'Budget (₹)',date:'Date',color:'Ink',venueWindow:'Venue · IST',speakerWindow:'Speaker · IST',crewWindow:'Crew · IST'}
export const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2,minimumFractionDigits:Number.isInteger(n)?0:2})
export const limits={guests:[1,120],hours:[1,12],copies:[1,4],budget:[1,9999999]}
export const windowKeys=['venueWindow','speakerWindow','crewWindow']
function readHours(x){
 if(!x)return []
 const match=/^([01]\d|2[0-3]):([0-5]\d)\s*[-–]\s*([01]\d|2[0-3]):([0-5]\d)$/.exec(x)
 if(!match)throw Error('Enter availability as HH:MM–HH:MM')
 const [,a,b,c,d]=match.map(Number),from=a*60+b,to=c*60+d
 if(from>=to)throw Error('End time must follow start time.')
 return [[from/60,to/60]]
}
export function normalize(input={}){
 const data={...initial}
 for(const [key,[min,max]] of Object.entries(limits)){
 const n=Number(input[key]??initial[key])
 if(!Number.isInteger(n)||n<min||n>max)throw Error(labels[key]+' must be between '+min+' and '+max)
 data[key]=n}
 const title=String(input.title??initial.title).trim()
 if(!title||title.length>16)throw Error('Use 1–16 characters for the event')
 data.title=title
 if(input.color&&/^#[0-9a-f]{6}$/i.test(input.color))data.color=input.color
 if(input.date!==undefined){
 const date=String(input.date)
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Choose a valid date')
 data.date=date}
 for(const k of windowKeys){data[k]=String(input[k]||'').trim();readHours(data[k])}
 return data
}
export const dateText=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).toUpperCase()
const rooms=[['Hall C',60,20000],['Hall B',90,25000],['Hall A',120,30000]]
const clock=t=>[Math.floor(t),Math.round(t*60)%60].map(v=>String(v).padStart(2,'0')).join(':')
export function plan(raw){
 const data=normalize(raw)
 const {title,date,hours,guests,copies,budget,color}=data
 const [room,capacity,venue]=rooms.find(r=>r[1]>=guests)
 const quantity=copies*guests
 const bids=[['Printster',85*quantity/100],['PrintPDFOnline',(quantity<100?180:quantity<500?150:120)*quantity/100]].sort((a,b)=>a[1]-b[1])
 const [printer,printing]=bids[0],left=Math.round((budget-venue-printing)*100)/100
 const windows=windowKeys.map(k=>readHours(data[k]))
 const missing=windows.some(w=>!w.length)
 const first=missing?null:Math.max(...windows.map(w=>w[0][0]))
 const start=!missing&&Math.round(first*60)+hours*60<=Math.min(...windows.map(w=>Math.round(w[0][1]*60)))?first:null
 const time=start===null?null:clock(start)+' – '+clock(start+hours)+' IST'
 const allocations=[venue,printing,Math.max(0,left)]
 const note='Published rates. Additional tax and delivery excluded.'
 return {
 space:{label:room+' · '+money(venue),room,guests,capacity,venue,checked,sources:sources.slice(0,1),note:'IISc Bengaluru. Listed rental only. Confirm eligibility, taxes and availability with IISc.'},
 slots:{label:time||(missing?'Enter three availability windows':'No shared time'),room,windows,start,hours,date,time,missing,note:'Based only on entered availability. No booking.'},
 print:{label:printer+' · '+money(printing),quantity,bids,printer,printing,checked,sources:sources.slice(1),note:'A4, single-sided, black and white. '+note},
 budget:{label:left<0?money(-left)+' over budget':money(left)+' remaining',budget,venue,printing,left,allocations,checked,sources,note},
 poster:{label:title+' · '+dateText(date),title,date,color},
 passes:{label:guests+' passes · '+room,title,date,guests,room,time,note:'Pass artwork only. Does not confirm admission.'}
 }
}
export function result(id,data){const r=plan(data)[id];if(!r||!ids.includes(id))throw Error('Unknown agent');return r}
export function checkedIds(list){if(!Array.isArray(list)||!list.length||list.length>ids.length||new Set(list).size!==list.length||list.some(id=>!ids.includes(id)))throw Error('Select valid agents');return list}
export const order=['space','slots','print','budget','poster','passes']
export const dependencies={slots:['space'],budget:['space','print'],passes:['poster','slots','space']}
