import {useId} from 'react'
import {agent,money,dateText} from '/logic.js'
const range=n=>Array.from({length:n},(_,i)=>i)
export const N=({fill='currentColor'})=><g fill={fill}><path d="M2 36V11L11 4v25zM14 4l12 12v20L14 24zM29 11l9-7v25l-9 7z"/></g>
export const Mark=()=> <svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><N/></svg>
const P=(x,y,z)=>[200+(x-y)*.9,65+(x+y)*.435-z]
function Box({x,y,z,w,d,h,p}){
 const a=P(x,y,z),b=P(x+w,y,z),c=P(x+w,y+d,z),e=P(x,y+d,z)
 const up=([i,j])=>[i,j-h],poly=ar=>ar.map(q=>q.join(',')).join(' ')
 return <g><polygon fill={p[1]} points={poly([e,c,up(c),up(e)])}/><polygon fill={p[2]} points={poly([b,c,up(c),up(b)])}/><polygon fill={p[0]} points={poly([up(a),up(b),up(c),up(e)])}/></g>
}
const indigo=['#777be0','#3b4095','#22285d'],ivory=['#fff','#c6c7ea','#999bcc'],wall=['#fff','#edeffd','#9da6dc']
function Room({r}){
 const cols=r.capacity===120?12:10,rows=r.capacity/cols,dx=141/cols,dy=115/rows,q=Math.min(12,dx-1,dy-1)
 return <g transform="translate(2 2)">
 <ellipse cx="200" cy="160" rx="137" ry="72" fill="#192565" opacity=".09"/>
 <Box x={-3} y={-3} z={-9} w={180} d={180} h={9} p={wall}/>
 <Box x={-3} y={-3} z={0} w={180} d={4} h={57} p={wall}/>
 <Box x={-3} y={0} z={0} w={4} d={177} h={57} p={['#fff','#eff1ff','#d9def9']}/>
 {range(14).map(i=><Box key={i} x={1} y={20+i*11} z={4} w={1.8} d={1.6} h={47} p={ivory}/>)}
 <Box x={6} y={3} z={0} w={165} d={32} h={7} p={indigo}/>
 <Box x={36} y={1} z={12} w={104} d={3} h={42} p={['#6266b7','#171948','#303883']}/>
 <g transform="matrix(.9 .435 0 1 229 27)">
 {range(17).map(i=><rect key={i} x={i*6} y={18} width={3.6} height={12+7*Math.sin(i)} fill="#8b91ed" className="level" style={{animationDelay:-i*.29+'s'}}/>)}
 <rect x="34" y="4" width="34" height="38" fill="#171948"/><g transform="translate(39 10) scale(.58)"><N fill="#fff"/></g></g>
 {[12,150].map(x=><g key={x}><Box x={x} y={8} z={7} w={10} d={9} h={23} p={['#585b8a','#292e57','#181c3c']}/><Box x={x+3} y={17} z={10} w={4} d={.5} h={2} p={ivory}/></g>)}
 {range(r.capacity).map(i=>{const row=Math.floor(i/cols),col=i%cols,x=9+dx*col+(col>=cols/2?18:0),y=45+row*dy,full=i<r.guests
 return <g key={i} className="seat" style={{'--d':(row*.18+col*.055)+'s'}}>
 <Box x={x+.2*q} y={y+.2*q} z={0} w={q} d={q} h={1} p={['#c4c8e8','#cdd1f1','#cdd1f1']}/>
 <Box x={x} y={y} z={1} w={q*.82} d={q*.72} h={q*.4} p={full?indigo:ivory}/>
 <Box x={x} y={y+q*.61} z={2} w={q*.82} d={q*.22} h={q*.84} p={full?['#8b93ff','#494db5','#30357d']:ivory}/>
 </g>})}
 </g>
}
function Poster({r}){
 const ink=['#242621','#19204f'].includes(r.color)?'#fff5df':'#211e1b'
 const size=Math.min(100,560/r.title.length)
 return <g fill={ink}>
 <rect width="400" height="250" fill={r.color}/>
 <g transform="translate(323 189) scale(.83) rotate(-25)"><g className="rotate">
 {range(34).map(i=><path key={i} d="M12 0 Q55 -27 149 -8 L149 4 Q54 -21 12 2Z" fill={ink} transform={'rotate('+360*i/34+')'}/>)}</g></g>
 <g className="titleIn"><text x="19" y={18+size} fontSize={size} fontFamily="Anton" letterSpacing="-2" textLength={Math.min(200,size*r.title.length*.51)} lengthAdjust="spacingAndGlyphs">{r.title.toUpperCase()}</text></g>
 <g transform="translate(25 190) scale(.72)"><N fill={ink}/></g>
 <text x="25" y="239" fontSize="12" fontWeight="700" letterSpacing="1">{dateText(r.date)}</text>
 </g>
}
function Segment({start,end,fill,dx,dy}){
 const at=(t,r,offset=0)=>[200+dx+r*Math.cos(t),110+dy+r*.54*Math.sin(t)+offset]
 const face=(r,inside=false)=>{
 const from=inside?Math.max(Math.PI,start):start,to=inside?end:Math.min(Math.PI,end)
 return to>from?<path fill={fill[1]} d={`M${at(from,r)} A${r} ${r*.54} 0 0 1 ${at(to,r)} L${at(to,r,35)} A${r} ${r*.54} 0 0 0 ${at(from,r,35)}Z`}/>:null}
 const arc=(r,t)=>`A${r} ${r*.54} 0 ${end-start>Math.PI?1:0} ${t}`
 return <g>{face(52,true)}
 {[start,end].map(a=><polygon key={a} points={[at(a,52),at(a,121),at(a,121,35),at(a,52,35)].join(' ')} fill={fill[1]}/>)}
 {face(121)}
 <path fill={fill[0]} d={`M${at(start,121)} ${arc(121,1)} ${at(end,121)} L${at(end,52)} ${arc(52,0)} ${at(start,52)} Z`}/></g>
}
function Budget({r}){
 let a=0
 const colors=[['#15493d','#0c332d'],['#e7ff9f','#a6c55c'],['#439f7c','#297458'],['#f7f6df','#ccc9ae']]
 const slices=r.allocations.map((v,i)=>{const start=a;a+=v/(r.budget-Math.min(0,r.left))*Math.PI*2;return {start,end:a,fill:colors[i],mid:(a+start)/2}}).filter(s=>s.end>s.start)
 return <g><ellipse cx="200" cy="151" rx="124" ry="69" fill="#6ab59c" opacity=".35"/>
 {slices.sort((a,b)=>Math.sin(a.mid)-Math.sin(b.mid)).map(s=><g key={s.start} className="slice" style={{'--dx':Math.cos(s.mid)*17+'px','--dy':Math.sin(s.mid)*16+'px','--d':s.start*.1+'s'}}><Segment {...s} dx={Math.cos(s.mid)*5} dy={Math.sin(s.mid)*7}/></g>)}
 </g>
}
function Slots({r}){
 const low=Math.floor(Math.min(9,...r.windows.flat().map(w=>w[0]))),high=Math.ceil(Math.max(18,...r.windows.flat().map(w=>w[1])))
 const pos=t=>91+(t-low)*234/(high-low)
 return <g transform="translate(200,125) rotate(-5) translate(-200,-125)">
 {range(3).map(i=><rect key={i} x={48-i*2} y={43-i*5} width="309" height="184" rx="10" fill={['#be984a','#f9ecc7','#fffdf4'][i]}/>)}
 <text x="62" y="68" fontWeight="750" fontSize="17" fill="#27271c">{dateText(r.date)}</text>
 {range(9).map(i=><g key={i}><text x={91+i*26} y="93" fontSize="10" fill="#827869">{Math.round(low+i*(high-low)/9)}</text><path d={'M'+(91+i*26)+' 99v100'} stroke="#ece6d6"/></g>)}
 {r.windows.map((slots,i)=><g key={i}><circle cx="68" cy={114+34*i} r="11" fill={['#f78046','#9f8ffc','#829cb1'][i]}/>
 <text x="68" y={118+34*i} textAnchor="middle" fill="#181b19" fontSize="10" fontWeight="750">{[r.room[0],'S','C'][i]}</text>
 {!slots.length&&<rect className="grow" style={{'--d':i*.24+'s'}} x="91" y={101+34*i} width="234" height="25" rx="6" fill="none" stroke={["#f78046","#9f8ffc","#829cb1"][i]} strokeWidth="1.5" strokeDasharray="5 3"/>}{slots.map(([a,b])=><rect key={a} className="grow" style={{'--d':i*.24+'s'}} x={pos(a)} y={101+34*i} width={pos(b)-pos(a)} height="25" rx="6" fill={['#f78046','#9f8ffc','#829cb1'][i]}/>)}</g>)}
 {r.time?<g className="slot"><rect x={pos(r.start)} y="97" width={pos(r.start+r.hours)-pos(r.start)} height="101" rx="6" fill="#20241c" opacity=".88"/>{range(3).map(i=><path key={i} d={'M'+((pos(r.start)+pos(r.start+r.hours))/2-6)+' '+(114+34*i)+'l4 4 8-9'} stroke="white" strokeWidth="2" fill="none"/>)}</g>:<g className="slot"><rect x="178" y="93" width="48" height="108" rx="8" fill="#282923"/>{[0,1,2].map(j=><path key={j} d={"M194 "+(114+34*j)+"h16m-8-8v16"} stroke="#fff" strokeWidth="2"/>)}</g>}
 {range(6).map(i=><rect key={i} x={70+51*i} y="24" width="6" height="19" rx="3" fill="#312b1b"/>)}
 </g>
}
function Print({r}){
 return <g>{r.bids.slice().reverse().map(([name,cost],i)=><g key={i} transform={'translate('+(79+i*79)+' '+(42-i*6)+') rotate('+[-12,7,-4][i]+' 82 92)'}>
 <g className="paper" style={{'--d':i*.28+'s'}}>
 <path d={'M0 0h168v182'+ 'l-6 -5 -6 5'.repeat(14)+'z'} fill={['#ffe4ec','#fffaf3'][i]} stroke="#ac6679" strokeWidth=".8"/>
 <text x="14" y="29" fontSize="17" fontWeight="750">{name}</text>
 <path d="M14 44H154M14 100H154" stroke="#796860" strokeDasharray="3 3"/>
 <text x="14" y="65" fontFamily="monospace" fontSize="12">{r.quantity} A4 SIDES</text>
 <text x="14" y="91" fontSize="26" fontWeight="640">{money(cost)}</text>
 <g fill="#312c26">{range(34).map(j=><rect key={j} x={16+j*4} y="130" height="26" width={1+(j*j%5)*.55}/>)}</g>
 {i===1&&<g className="stamp"><g transform="rotate(-12 120 106)" fill="#b10027"><rect x="90" y="95" width="70" height="22" rx="2" fill="#fffaf3" stroke="#b10027" strokeWidth="2"/><text x="99" y="110" fontSize="12" fontWeight="800">LOWEST</text></g></g>}</g></g>)}</g>
}
function Ticket({r,num=1}){
 return <g>
 {[0,1].map(i=><g key={i} transform={'translate(200 125) rotate('+(i?-10:8)+') translate(-200 -125)'}>
 <g className={i?'ticket':'ticketBack'}>
 <path d="M52 54H348Q357 54 357 63V116a10 10 0 0 0 0 20V187Q357 196 348 196H52Q43 196 43 187V136a10 10 0 0 0 0-20V63Q43 54 52 54" fill={i?'#18394d':'#4a97b3'}/>
 <path d="M270 54v142" stroke="#b8dfe9" strokeDasharray="3 4"/>
 <g fill="#ecf4e7">
 <text x="62" y="80" fontSize="10" fontWeight="650" letterSpacing="1.6">ADMIT ONE</text>
 <text x="62" y="139" fontSize="60" fontFamily="Anton" textLength={Math.min(185,31*r.title.length)} lengthAdjust="spacingAndGlyphs">{r.title.toUpperCase()}</text>
 <text x="62" y="174" fontSize="13">{dateText(r.date)} · {r.room}</text>{r.time&&<text x="62" y="188" fontSize="10">{r.time}</text>}
 {range(29).map(j=><rect key={j} x="289" y={71+3.2*j} width="46" height={1+(j*j%5)*.45}/>)}
 <text x="312" y="181" textAnchor="middle" fontSize="10" letterSpacing="2">#{String(num).padStart(3,'0')}</text>
 </g></g></g>)}
 </g>
}
const visual={space:Room,poster:Poster,budget:Budget,slots:Slots,print:Print,passes:Ticket}
export function Art({id,r,num,still=false}){
 const uid=useId().replace(/[^a-z0-9]/gi,''),Component=visual[id]
 return <svg viewBox="0 0 400 250" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={agent(id).name+' — '+r.label} className={'art '+(still?'still':'')} fontFamily="Geist,sans-serif" fill="#22231e">
 <defs><pattern id={uid} width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".52" fill="#171c21" opacity=".15"/></pattern></defs>
 <rect width="400" height="250" fill={agent(id).bg}/><Component r={r} num={num}/><rect width="400" height="250" fill={'url(#'+uid+')'} opacity=".4"/>
 </svg>
}
