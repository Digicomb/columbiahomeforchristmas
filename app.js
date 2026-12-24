/* Change the planned departure here. Every time on the page follows it. -05:00 is Eastern Standard Time. */
const START='2026-12-26T09:00:00-05:00';

const $=id=>document.getElementById(id),T=window.TRIP,TOTAL=T.total,MIN=6e4;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get:k=>{try{return localStorage.getItem('chc-'+k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem('chc-'+k):localStorage.setItem('chc-'+k,v)}catch(e){}}};
// ?now=2026-12-26T13:00 pretends it's that time (Eastern), to try the page before the trip
const sim=/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(new URLSearchParams(location.search).get('now')||'')?new URLSearchParams(location.search).get('now'):null;
const skew=sim?new Date(sim+':00-05:00')-Date.now():0,now=()=>Date.now()+skew;
const TZ={timeZone:'America/New_York'},hm=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',...TZ}),r5=t=>hm(Math.round(t/(5*MIN))*5*MIN);
const dur=m=>{m=Math.max(0,Math.round(m));const h=Math.floor(m/60);return[h&&h+' h',(m%60||!h)&&m%60+' min'].filter(Boolean).join(' ')};
const ago=t=>{const m=(now()-new Date(t))/MIN;return m<1.5?'just now':dur(m)+' ago'};
if(sim){$('practice').hidden=false;$('ptime').textContent=new Date(now()).toLocaleString('en-US',{weekday:'long',hour:'numeric',minute:'2-digit',...TZ})}

/* the plan: miles to minutes and back */
const P=T.plan,PEND=P[P.length-1][1];
const minAt=mi=>{for(let i=1;i<P.length;i++){const[a,s]=P[i-1],[b,e]=P[i];if(b>=mi)return b>a?s+(e-s)*Math.max(0,mi-a)/(b-a):s}return PEND};
const miAt=m=>{if(m<=0)return 0;for(let i=1;i<P.length;i++){const[a,s]=P[i-1],[b,e]=P[i];if(e>=m)return e>s?a+(b-a)*(m-s)/(e-s):b}return TOTAL};
let rows=[],gps=null; // check-ins, and this phone's own position
const plannedStart=()=>{const v=store.get('left');return v&&/^\d\d:\d\d$/.test(v)?+new Date(`${START.slice(0,10)}T${v}:00-05:00`):+new Date(START)};
// the best clue wins: this phone's position, then the last check-in, then the clock
function trip(){const t=now(),L=rows.length?rows[rows.length-1]:null;let a={mi:0,t:plannedStart(),by:'clock'};
 if(L){const w=where(L.lon,L.lat);if(w.off<15&&+new Date(L.created_at)>=a.t-5*36e5)a={mi:snap(w.mi),t:+new Date(L.created_at),by:'check-in'}}
 if(gps&&t-gps.t<20*MIN&&gps.off<15&&(a.by==='check-in'||t>=a.t||gps.mi>8))a={mi:snap(gps.mi),t:gps.t,by:'gps'};
 const base=a.t-minAt(a.mi)*MIN,started=a.by!=='clock'||t>=a.t;let mi=started?miAt((t-base)/MIN):0;
 return{started,mi,base,eta:base+PEND*MIN,done:mi>=TOTAL-1,by:a.by,at:m=>base+minAt(m)*MIN}}
const snap=mi=>{const s=T.stops.find(s=>Math.abs(s.mi-mi)<1.5);return s?s.mi:mi<4?0:mi>TOTAL-6?TOTAL:mi};
const hv=(a,b)=>{const r=Math.PI/180,x=Math.sin((b[1]-a[1])*r/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin((b[0]-a[0])*r/2)**2;return 7917.6*Math.asin(Math.sqrt(x))};
const LINE=(()=>{const c=T.route,cum=[0];for(let i=1;i<c.length;i++)cum.push(cum[i-1]+hv(c[i-1],c[i]));const k=TOTAL/cum[cum.length-1];return{c,mi:cum.map(x=>x*k)}})();
const segNear=(c,p)=>{let d=1e9,i=0,f=0;const k=Math.cos(p[1]*Math.PI/180);for(let j=1;j<c.length;j++){const a=c[j-1],b=c[j],x=(b[0]-a[0])*k,y=b[1]-a[1],u=(p[0]-a[0])*k,v=p[1]-a[1],t=Math.max(0,Math.min(1,(u*x+v*y)/(x*x+y*y||1))),q=Math.hypot(u-t*x,v-t*y)*69.1;if(q<d){d=q;i=j;f=t}}return{off:d,i,f}};
const where=(lon,lat)=>{const s=segNear(LINE.c,[lon,lat]);let mi=LINE.mi[s.i-1]+(LINE.mi[s.i]-LINE.mi[s.i-1])*s.f;if(lat<34.05&&lon>-81.15)mi=0;if(lat>38.24&&lon<-85.7)mi=TOTAL;return{mi,off:s.off}};
const ptAt=m=>{let i=LINE.mi.findIndex(x=>x>=m);if(i<0)i=LINE.c.length-1;return[LINE.c[i][1],LINE.c[i][0]]};

/* hero scene */
{let s='<circle cx="985" cy="150" r="52" fill="#ffc93c"/>';
 const hill=(f,y,a,w,p)=>{let d='M-20 480';for(let x=-20;x<=1220;x+=20)d+=`L${x} ${(y+Math.sin(x/w+p)*a+Math.sin(x/(w*.43)+p*2)*a*.35).toFixed(1)}`;return`<path d="${d}L1220 480Z" fill="${f}"/>`};
 const fir=(x,y,h,c)=>`<path class="fir" d="M${x} ${y-h}l${h*.24} ${h*.42}h${-h*.1}l${h*.18} ${h*.4}h${-h*.64}l${h*.18} ${-h*.4}h${-h*.1}z" fill="${c}"/><path d="M${x} ${y-h}l${h*.13} ${h*.23}q${-h*.13} ${h*.07} ${-h*.26} 0z" fill="#fff"/><rect x="${x-h*.04}" y="${y-h*.18}" width="${h*.08}" height="${h*.18}" fill="#8a5a3c"/>`;
 s+=hill('#c9bbf2',354,22,150,1.1)+hill('#a8e0c4',376,13,190,2.6);
 [[40,398,58],[418,400,54],[1055,390,86],[1118,398,58],[1172,394,76]].forEach(f=>s+=fir(...f,'#1c7657'));
 s+=hill('#ffffff',394,8,210,.4)+'<path d="M-20 432q310 -34 620 -10t620 -6v44q-310 -16 -620 6t-620 12z" fill="#4a4076"/><path d="M-20 455q310 -34 620 -11t620 -6" fill="none" stroke="#ffc93c" stroke-width="4" stroke-dasharray="26 20"/>';
 s+='<g class="bob"><use id="sleigh" href="#van" y="318" width="340" height="138"/></g>';
 s+=`<g transform="translate(985 392)"><circle r="24" cy="6" fill="#fff" stroke="#cfe3ea" stroke-width="2"/><circle r="16" cy="-28" fill="#fff" stroke="#cfe3ea" stroke-width="2"/><circle cx="-5" cy="-32" r="2" fill="#2d2454"/><circle cx="6" cy="-32" r="2" fill="#2d2454"/><path d="M0 -28l13 4-13 2z" fill="#f08a24"/><path d="M-15 -17q15 9 30 0v7q-15 8 -30 0z" fill="#cf2847"/></g>`;
 let w='M-10 14',b='';const C=['#cf2847','#ffc93c','#1c7657','#7a5fd0'];for(let i=0;i<6;i++){const x=i*204-10;w+=`q102 52 204 0`;for(let k=1;k<6;k++){const u=k/6,X=x+204*u,Y=14+104*u*(1-u);b+=`<ellipse cx="${X}" cy="${Y+10}" rx="7" ry="10" fill="${C[(i*5+k)%4]}"/>`}}
 $('scene').innerHTML=s+`<g id="lights"><path d="${w}" fill="none" stroke="#2d2454" stroke-width="3"/>${b}</g>`;
 // keep the lights at the top when the picture is cropped
 const fit=()=>{const r=$('scene').getBoundingClientRect(),k=Math.max(r.width/1200,r.height/480);$('lights').setAttribute('transform',`translate(0 ${480-r.height/k})`);$('sleigh').setAttribute('x',Math.min(590,600+r.width/k/2-355))};fit();addEventListener('resize',fit)}

/* are we there yet? */
let asked=0;
const SILLY=[m=>`About ${Math.max(1,Math.round(m/3))} more songs. You pick the next one.`,m=>`Only ${Math.max(1,Math.round(m/10))} short cartoons to go.`,m=>`About ${Math.max(1,Math.round(m/1.2))} more Jingle Bells. Please don’t.`,m=>`${Math.max(1,Math.round(m/20))} more naps, if they’re tiny ones.`,m=>`That’s ${Math.round(m*18).toLocaleString('en-US')} more blinks. Start counting!`];
$('yet').onclick=()=>{const s=trip(),t=now();let a;
 if(s.done)a='YES! We’re home! Big hugs for everybody!';
 else if(!s.started){const day=x=>Math.floor((x-5*36e5)/864e5),n=day(s.base)-day(t);a=n>0?`Not yet! ${n} more sleep${n>1?'s':''} until we go.`:'Not yet! We haven’t even buckled up.'}
 else{const m=(s.eta-t)/MIN,nx=T.stops.find(x=>x.mi>s.mi+1);a=asked%3===2&&nx?`Not yet, but we stop in about ${dur((s.at(nx.mi)-t)/MIN)}. Next up: ${nx.n}!`:m<20?'Almost! Shoes on, coats ready!':'Not yet! '+SILLY[asked%SILLY.length](m)}
 asked++;$('ans').textContent=a};

/* trip clock */
function clock(){const s=trip(),t=now(),dl=[];let h;
 if(s.done){h='Home for Christmas!'}
 else if(!s.started){h=`Leaving ${new Date(s.base).toLocaleDateString('en-US',{weekday:'long',...TZ})} at ${hm(s.base)}`;const m=(s.base-t)/MIN;dl.push(['Wheels roll in',m>1440?`${Math.floor(m/1440)} day${m>=2880?'s':''} ${Math.floor(m%1440/60)} h`:dur(m)],['Miles',`${TOTAL}`],['Home around',r5(s.eta)])}
 else{const nx=T.stops.find(x=>x.mi>s.mi+.5),on=T.stops.find(x=>Math.abs(x.mi-s.mi)<=.5);h=`Home around ${r5(s.eta)}`;dl.push(['Miles to go',`${Math.round(TOTAL-s.mi)} of ${TOTAL}`]);if(on)dl.push(['Right now',on.n]);if(nx)dl.push(['Next bathroom',`${nx.n}, about ${r5(s.at(nx.mi))}`]);dl.push(['Based on',{clock:'the planned drive',"check-in":'the last check-in',gps:'where this phone is'}[s.by]])}
 $('c1').textContent=h;$('c2').innerHTML=dl.map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('');board(s);times(s)}
const left=$('left'),showLeft=()=>{left.value=new Date(plannedStart()).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',...TZ});$('lreset').hidden=!store.get('left')};
left.onchange=()=>{if(left.value){store.set('left',left.value);showLeft();clock();drawWx()}};$('lreset').onclick=()=>{store.set('left',null);showLeft();clock();drawWx()};

/* stops: [mile, icon, colour, title, tags, text, stop number]. A stop number shows arrival at that stop. */
const S=T.stops.map(s=>s.mi);
const TL=[
 [0,'🏠','#ffc93c','Leave Columbia',[],'The trip is timed from the main post office on Assembly Street. Full tank, empty bladders. Take I-126 to I-26 west and stay on it for 150 miles.'],
 [S[0],'🐮','#ffb3c1','Quick bathroom: <span class="nb">Chick-fil-A</span>, Spartanburg',['10 min','I-26 exit 21B'],'1503 W O Ezell Blvd, under a mile off the highway. Nobody orders a meal yet. A passenger checks the gorge here. Backup: Cracker Barrel off exit 19B.'],
 [113.7,'🎉','','North Carolina line',[],'Skip the welcome center at mile 68. It’s closed for rebuilding until spring. The climb up Saluda Grade starts soon, and ears will pop.'],
 [151.9,'🔀','','Asheville: I-40 or plan B',[],'Take I-40 west unless the gorge is closed or more than 45 minutes slow. For plan B, stay on I-26 west, take I-81 south, and have lunch in Johnson City instead of Canton.'],
 [S[1],'🍟','#ffb3c1','Lunch: Canton, NC',['35 min','I-40 exit 31'],'Bojangles, Arby’s, Wendy’s and McDonald’s are side by side on Champion Drive, so everybody wins. This is the last good bathroom before the slow road. Everybody goes.'],
 [T.gorgeMi[0],'🐢','','The turtle road: Pigeon River Gorge',[],'One lane, 35 mph, about 12 miles. Good time for a movie. Tennessee starts at the end of it.'],
 [S[2],'🦫','#ffb3c1','Gas and bathroom: Buc-ee’s, Sevierville',['20 min','I-40 exit 407','Fill the tank'],'One of the biggest in the world, with 120 gas pumps and famously clean bathrooms. Send one grown-up in with the girls while the other pumps gas. It will be packed: grab snacks, agree on a meeting spot and skip the toy aisle.'],
 [S[3],'🐴','#ffb3c1','Quick bathroom: Kentucky Welcome Center',['10 min','I-75 mile 1.5'],'Just over Jellico Mountain and right off the highway. Let the girls run a lap. Ramps may be narrowed for construction.','w26'],
 [401.9,'⛽','','Only if somebody has to go: Buc-ee’s, Richmond',[],'I-75 exit 83. Skip it if everyone’s happy.'],
 [430.4,'🌇','','Lexington: I-75 to I-64 west',[],'Exit 118. The sun sets about 5:25, and I-64 points right at it. Sunglasses ready, headlights on.'],
 [S[4],'🌟','#ffb3c1','Last bathroom: Woodford County rest area',['10 min','I-64 mile 61'],'In and out. About an hour to go. Call ahead so dinner is ready.','w28'],
 [505,'🌉','','Ohio River bridge',[],'From I-64, take exit 5A to I-65 north. Everyone cheers at the Indiana sign.'],
 [TOTAL,'🎄','#ffc93c','Home in Jeffersonville',[],'Timed to the post office on Court Avenue, just over the bridge. Hugs, dinner and second Christmas.']];
let shut={};
$('tl').innerHTML=TL.map((x,i)=>`<li class="${x[4].length||i===0||i===TL.length-1?'':'drive'}"><time data-t="${i}"></time><div class="dot"><b style="--c:${x[2]||'#e4def8'}">${x[1]}</b></div><div class="tx"><h3>${x[3]}</h3>${x[4].map(g=>`<span class="tag">${g}</span>`).join('')}${x[6]?`<span id="${x[6]}"></span>`:''}<p>${x[5]}</p></div></li>`).join('');
/* where it could slow down */
const TT=[[3,30,'I-26 leaving Columbia','Usually easy on a Saturday morning. The I-20 interchange is a big work zone, so watch for shifted lanes.'],
 [90,97,'Spartanburg, I-26 at I-85','Busy interchange with a lot of trucks. Pick your lane early.'],
 [133,152,'Hendersonville to Asheville, I-26','Widening and connector work. Blasting is paused for the holidays, but lanes are tight.'],
 [184,199,'Pigeon River Gorge, I-40','The big one. 35 mph on a clear day, and longer when it backs up.'],
 [232,264,'I-81 merge to Knoxville, I-40','Holiday traffic from the Smokies and I-81 all joins here. The route uses I-640 around downtown.'],
 [308,322,'Jellico Mountain, I-75','Steep, curvy grades with slow trucks. Stay right and take it easy going down.'],
 [340,350,'Corbin, I-75','Widening work zone near miles 23 to 28.'],
 [410,437,'Richmond to Lexington, I-75','The busiest stretch in Kentucky, at sunset. Lexington’s widening finished in November, which helps.'],
 [490,507,'Louisville, I-64 to I-65','Dark by now. Lanes split fast near downtown, so follow the signs for I-65 north.']];
$('tt').innerHTML=TT.map((x,i)=>`<tr><td>${x[2]}</td><td data-w="${i}" style="white-space:nowrap"></td><td>${x[3]}</td></tr>`).join('');
function times(s){document.querySelectorAll('[data-t]').forEach(e=>{const m=TL[e.dataset.t][0];e.textContent=m===0?hm(s.base):r5(s.at(m))});document.querySelectorAll('[data-w]').forEach(e=>{const x=TT[e.dataset.w];e.textContent=r5(s.at(x[0]))})}
/* Kentucky posts whether each rest area is open */
fetch('https://maps.kytc.ky.gov/arcgis/rest/services/RealTime/RestAreaLocations_Ext_Prd/MapServer/0/query?where=OBJECTID%20IN(26,28)&outFields=OBJECTID,FacilityName,Status&returnGeometry=false&f=json').then(r=>r.json()).then(j=>j.features.forEach(f=>{const a=f.attributes,e=$('w'+a.OBJECTID);if(!e||!/Whitley|Woodford/.test(a.FacilityName)||!a.Status)return;const ok=/^open/i.test(a.Status);e.innerHTML=`<span class="tag${ok?'':' shut'}">${ok?'Open now, says Kentucky':esc(a.Status)}</span>`})).catch(()=>{});

/* board game: one square per 20 miles, plus home */
const SQ=[['🏁','Start! Buckle up'],['👋','Wave at a truck'],['🎵','Sing Jingle Bells'],['🔴','Find something red'],['🚽','Potty stop!'],['🎉','North Carolina! Cheer!'],['👂','Mountains! Pop your ears'],['🐻','Growl like a bear'],['🍟','Lunch time!'],['🐢','Turtle road. Whisper!'],['🎸','Tennessee! Air guitar'],['🦌','Make antlers'],['🦫','Beaver time!'],['🚌','Count 3 buses'],['❄️','Be a snowflake'],['🐴','Kentucky! Potty stop'],['🐄','Moo at a cow'],['😝','Silliest face wins'],['🎅','Ho ho ho!'],['🤫','Quiet as a mouse'],['🔵','Find something blue'],['🐎','Gallop! Horse farms'],['🌟','Last potty stop!'],['💡','Count Christmas lights'],['🤗','Hug your sister'],['🌉','Bridge! Hello, Indiana'],['<svg viewBox="0 0 67 100" role="img" aria-label="The state of Indiana"><use href="#indiana"/></svg>','INDIANA!']];
const COL=['#ffc93c','#ffb3c1','#a9dcee','#a8e0c4','#c9bbf2'],wide=matchMedia('(min-width:761px)');
function board(s){const n=wide.matches?9:3,here=s.done?26:Math.min(25,Math.floor(s.mi/20)),key=[n,here,s.started].join();if(board.k===key)return;board.k=key;
 $('board').innerHTML=SQ.map((q,i)=>{const r=Math.floor(i/n),back=r%2,c=back?n-i%n:i%n+1;return`<div class="sq${i<here?' done':''}${i===here?' here':''}${back?' back':''}${i===26?' last':''}" style="grid-area:${r+1}/${c};background:${COL[i%5]}"${i===here?' aria-current="step"':''}><span class="em">${q[0]}</span><span>${q[1]}</span>${i===here?'<svg class="van" viewBox="0 0 300 122" role="img" aria-label="The minivan sleigh is here"><use href="#van"/></svg>':''}</div>`}).join('')}
wide.addEventListener('change',()=>clock());

/* I spy */
const SPY=[['🐄','Cow'],['🐴','Horse'],['🚛','Big truck'],['🚌','Bus'],['🚒','Fire truck'],['🚓','Police car'],['🚂','Train'],['✈️','Airplane'],['🎅','Santa'],['🎄','Christmas tree'],['⛄','Snowman'],['🦫','Beaver sign'],['🐶','Dog in a car'],['⛪','Church'],['🌉','Big bridge'],['🌅','Pink sky']];
const TEAM=[['⭐','Star','#ffc93c'],['❄️','Snowflake','#a9dcee'],['🍪','Cookie','#ffb3c1']];let who=+store.get('who')||0,cards;
try{cards=JSON.parse(store.get('spy'))}catch(e){}if(!Array.isArray(cards)||cards.length!==3)cards=[[],[],[]];
function spy(){$('players').innerHTML=TEAM.map((t,i)=>`<button data-p="${i}" aria-pressed="${i===who}" style="--c:${t[2]}">${t[0]} ${t[1]}: ${cards[i].length}</button>`).join('');
 $('spy').style.setProperty('--c',TEAM[who][2]);$('spy').innerHTML=SPY.map((x,i)=>`<button data-s="${i}" aria-pressed="${cards[who].includes(i)}"><span>${x[0]}</span>${x[1]}</button>`).join('');
 const n=cards[who].length;$('spymsg').textContent=n===16?`Team ${TEAM[who][1]} found everything! Pick the next song!`:n>=8?`Wow, ${n} found! ${16-n} to go.`:n?`${n} found. Keep looking!`:''}
const keep=()=>{store.set('spy',JSON.stringify(cards));store.set('who',who);spy()};
$('players').onclick=e=>{const b=e.target.closest('[data-p]');if(b){who=+b.dataset.p;keep();$('players').children[who].focus()}};
$('spy').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const i=+b.dataset.s,c=cards[who];c.includes(i)?c.splice(c.indexOf(i),1):c.push(i);keep();$('spy').children[i].focus()};
$('spyreset').onclick=()=>{cards[who]=[];keep()};spy();

/* weather when they get there: saved copy first, then the live hourly forecast */
const WX=window.WX0;let stamp=null,fresh=0;
function drawWx(){const s=trip();$('wx').innerHTML=WX.map(r=>{const t=s.at(r[1]),h=+new Date(t).toLocaleString('en-US',{hour:'numeric',hourCycle:'h23',...TZ}),x=r[3].find(q=>q[0]===h)||r[3][r[3].length-1];return x?`<tr><td><b>${r[0]}</b><br><span class="small">about ${r5(t)}</span></td><td><b>${x[1]}°F</b><br>${esc(x[2])}${x[3]>=20?`, ${x[3]}% chance of rain`:''}</td></tr>`:''}).join('');
 if(fresh)$('wxnote').textContent=fresh===WX.length?`Live National Weather Service forecast for the time you’ll be there. Checked ${hm(now())}.`:'National Weather Service forecast. Some places couldn’t be refreshed and show the December 24 forecast.'}
Promise.allSettled(WX.map(async r=>{const x=await fetch(`https://api.weather.gov/gridpoints/${r[2]}/forecast/hourly`);if(!x.ok)throw 0;const h=(await x.json()).properties.periods.filter(p=>p.startTime.startsWith(START.slice(0,10))).map(p=>[+p.startTime.slice(11,13),p.temperature,p.shortForecast,p.probabilityOfPrecipitation?.value||0]);if(h.length){r[3]=h;fresh++}})).then(()=>fresh&&drawWx());
showLeft();clock();drawWx();setInterval(clock,20000);

/* live roads */
const SB='https://trpfvlxoxsprjzenuhti.supabase.co/rest/v1/rpc/',KEY='sb_publishable_bCCBqRlktzqNmxtHXv2gRQ_NBcW0Qgr';
const rpc=(f,b)=>fetch(SB+f,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(b)});
const SPLIT=151.9,MERGE=231.8,GO={26:'W',40:'W',640:'W',75:'N',64:'W',65:'N',81:'S'};
const PL=[['Newberry',34.29,-81.6],['Clinton',34.49,-81.86],['Spartanburg',34.95,-82.0],['Saluda',35.24,-82.35],['Hendersonville',35.33,-82.44],['Asheville',35.57,-82.59],['Canton',35.55,-82.85],['the gorge',35.72,-83.03],['Newport',35.95,-83.2],['Dandridge',36.02,-83.42],['Sevierville',35.98,-83.6],['Knoxville',35.98,-83.92],['Clinton, TN',36.15,-84.05],['Jellico',36.58,-84.12],['Corbin',36.94,-84.12],['London, KY',37.13,-84.1],['Berea',37.57,-84.3],['Richmond, KY',37.73,-84.31],['Lexington',38.06,-84.44],['Frankfort',38.14,-84.85],['Shelbyville',38.18,-85.22],['Louisville',38.25,-85.7],['Mars Hill',35.83,-82.55],['Johnson City',36.32,-82.38],['Kingsport',36.47,-82.5],['Greeneville',36.27,-82.95],['Morristown',36.12,-83.25]];
const nearTo=p=>PL.reduce((m,q)=>hv([q[2],q[1]],p)<hv([m[2],m[1]],p)?q:m)[0];
// put a report on the route (or on plan B while that's still a choice), only if it's ahead
function place(s,p){const w=where(p[0],p[1]);if(w.off<.4)return w.mi>s.mi-1?{mi:w.mi,near:nearTo(p)}:null;if(s.mi<SPLIT+2&&segNear(T.loop,p).off<.4)return{mi:SPLIT+1,loop:1,near:nearTo(p)};return null}
async function tnReports(s){if(s.mi>320)return[];const q=new URLSearchParams({where:'ROAD_TYPE=3',geometry:'-84.6,35.5,-81.9,36.8',geometryType:'esriGeometryEnvelope',inSR:4326,outSR:4326,spatialRel:'esriSpatialRelIntersects',outFields:'TYPE,SUBTYPE,STREET,PUBLISH_DATETIME',returnGeometry:true,f:'json'});
 const r=await fetch('https://spatial.tdot.tn.gov/ArcGIS/rest/services/WAZE/Waze_Smartway/MapServer/0/query?'+q),j=await r.json();if(!Array.isArray(j.features))throw Error('feed');
 return j.features.map(f=>{const a=f.attributes,age=Date.now()-a.PUBLISH_DATETIME,u=a.SUBTYPE||'',m=/^I-(\d+)\s+([NSEW])\b/.exec(a.STREET||'');
  const k=a.TYPE==='ROAD_CLOSED'?['Road closed',4]:a.TYPE==='ACCIDENT'?['Crash',3]:a.TYPE==='JAM'?/STAND/.test(u)?['Stopped traffic',2]:/HEAVY/.test(u)?['Heavy traffic',2]:null:/ICE|SNOW/.test(u)?['Ice or snow',3]:/FLOOD/.test(u)?['Water on the road',3]:/FOG/.test(u)?['Fog',1]:/ON_ROAD_CAR/.test(u)?['Stopped car in the road',1]:/ON_ROAD_OBJECT/.test(u)?['Something in the road',1]:null;
  if(!k||age>(k[1]===4?432e5:72e5)||m&&GO[m[1]]&&GO[m[1]]!==m[2])return null;const p=place(s,[f.geometry.x,f.geometry.y]);return p&&{...p,what:k[0],sev:k[1],road:m?'I-'+m[1]:'',t:a.PUBLISH_DATETIME}}).filter(Boolean)}
// DriveNC, through the lookup already set up for the Asheville trip (it stops after December 31)
const LET={Northbound:'N',Southbound:'S',Eastbound:'E',Westbound:'W'};
async function ncReports(s){if(s.mi>200)return{reps:[],signs:[]};let j;for(let i=0;i<7;i++){const r=await rpc('avb_roads',{});if(!r.ok)throw Error(r.status);j=await r.json();if(!j.on)throw Error('off');if(!j.pending)break;await new Promise(z=>setTimeout(z,1500))}
 const t=Date.now(),R=f=>!j[f]?.at||t-new Date(j[f].at)>9e5?null:j[f].rows||[];if(!R('events'))throw Error('old');
 const spot=x=>{if(x.lat==null)return null;const m=/^I-?\s?(\d+)/.exec(x.road||''),n=m?m[1]:/^US-?\s?(19|23)\b/.test(x.road||'')?'26':'';if(!GO[n]||LET[x.dir]&&LET[x.dir]!==GO[n])return null;const p=place(s,[+x.lon,+x.lat]);return p&&{...p,road:'I-'+n}};
 const reps=R('events').map(x=>{if(x.start&&x.start*1e3>t||x.end&&x.end*1e3<t||/\bramp\b/i.test(x.text||''))return null;const p=spot(x);if(!p)return null;
  if(!x.full&&x.updated&&t-x.updated*1e3>12096e5)return null;const k=x.full&&!x.repeat?['Road closed',4]:x.full?['Scheduled closure',2]:x.type==='accidentsAndIncidents'?['Incident',/shoulder/i.test(x.text||'')?1:3]:x.type==='weatherConditions'?['Lane closed',2]:t-(x.start||0)*1e3>2592e6?null:['Road work',1];
  return k&&{...p,what:k[0],sev:k[1],nc:1,text:String(x.text||'').replace(/\s*\bID\b\s*:?\s*\d+\.?\s*$/i,'').replace(/\s+/g,' ').trim(),t:x.updated?x.updated*1e3:0}}).filter(Boolean);
 const signs=(R('signs')||[]).map(x=>{const p=spot(x);if(!p||p.loop)return null;const m=[].concat(x.msgs||[]).map(q=>String(q).replace(/<[^>]*>|\[[^\]]*\]|\s+/g,' ').replace(/ +/g,' ').trim()).filter(q=>/CRASH|INCIDENT|CLOS|DELAY|SLOW|STOP|CONGEST|DETOUR|ICE|ICY|SNOW|FOG|\bMIN\b/i.test(q)&&!/WIDE LOAD|NO_MESSAGE/i.test(q));return m.length?{...p,text:m.join(' / ')}:null}).filter(Boolean).filter((x,i,a)=>a.findIndex(y=>y.text===x.text)===i).slice(0,2);
 return{reps,signs}}
const tt=u=>fetch('https://api.tomtom.com/'+u+'key='+encodeURIComponent(window.TT_KEY)).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
async function timeRoad(id,s){const M=id==='i40'?[195,268,340,410,475]:[0,0,268,340,410,475],pins=T.pins[id].filter((p,i)=>!M[i]||M[i]>s.mi+4);let a=[34.00678,-81.03883],head='';
 if(s.mi>4){const i=Math.max(1,LINE.mi.findIndex(x=>x>=s.mi)),p=LINE.c[i-1],q=LINE.c[i];a=[p[1],p[0]];head='vehicleHeading='+(Math.round(Math.atan2((q[0]-p[0])*Math.cos(p[1]*Math.PI/180),q[1]-p[1])*180/Math.PI)+360)%360+'&'}
 const later=!s.started&&s.base-Date.now()>6e5?`departAt=${new Date(s.base).toISOString().slice(0,19)}Z&`:'';
 const j=await tt(`routing/1/calculateRoute/${[a,...pins,[38.27616,-85.74004]].map(p=>p.map(x=>x.toFixed(5)).join(',')).join(':')}/json?traffic=true&travelMode=car&routeType=fastest&routeRepresentation=summaryOnly&${head}${later}`),r=j.routes[0].summary;
 return{id,min:r.travelTimeInSeconds/60,delay:(r.trafficDelayInSeconds||0)/60,mi:r.lengthInMeters/1609.34,blocked:r.lengthInMeters/1609.34>TOTAL-s.mi+(id==='i40'?15:85)}}
// crash and jam reports for the next 150 miles, or around the gorge before the trip starts
async function ttReports(s){const from=s.started?s.mi:150,F=encodeURIComponent('{incidents{type,geometry{type,coordinates},properties{iconCategory,magnitudeOfDelay,delay,roadNumbers,startTime}}}');
 const boxes=[0,75].map(d=>LINE.c.filter((c,i)=>LINE.mi[i]>=from+d-1&&LINE.mi[i]<=from+d+75)).filter(c=>c.length>1).map(c=>[Math.min(...c.map(p=>p[0]))-.02,Math.min(...c.map(p=>p[1]))-.02,Math.max(...c.map(p=>p[0]))+.02,Math.max(...c.map(p=>p[1]))+.02].map(x=>x.toFixed(3)).join(','));
 const all=await Promise.all(boxes.map(b=>tt(`traffic/services/5/incidentDetails?bbox=${b}&fields=${F}&language=en-US&timeValidityFilter=present&`)));
 return all.flatMap(j=>j.incidents||[]).map(f=>{const a=f.properties,g=f.geometry.coordinates,c=f.geometry.type==='Point'?g:g[g.length>>1],k={1:['Crash',3],5:['Ice',3],8:['Road closed',4],11:['Flooding',3],14:['Broken-down vehicle',1]}[a.iconCategory]||(a.iconCategory===6&&a.magnitudeOfDelay>=2?['Heavy traffic',2]:null);
  if(!k||!(a.roadNumbers||[]).some(n=>/^I-?\s?\d/.test(n)))return null;
  if(g.length>1&&f.geometry.type!=='Point'){const x=where(g[0][0],g[0][1]),y=where(g[g.length-1][0],g[g.length-1][1]);if(x.off<1&&y.off<1&&y.mi<x.mi-.05)return null} // other side of the highway
  const p=place(s,c);return p&&{...p,what:k[0],sev:k[1],road:'',delay:a.delay?Math.round(a.delay/60):0,t:a.startTime?+new Date(a.startTime):0}}).filter(Boolean)}
function advise(s,by,reps){const a=by.i40,b=by.loop,shutG=reps.some(r=>!r.loop&&r.sev===4&&r.mi>SPLIT&&r.mi<MERGE&&(r.nc||!a))||a?.blocked,shutL=b?.blocked||reps.some(r=>r.loop&&r.sev===4&&(r.nc||!b)),ahead=reps.filter(r=>!r.loop&&r.sev>=3);
 if(s.done)return{h:'You made it!',p:'No more roads to check.'};
 if(s.mi<SPLIT){if(shutG&&shutL)return{h:'Trouble on both mountain roads',p:'Stop before Asheville and check the DriveNC map before choosing.',bad:1};
  if(shutG)return{h:'Take plan B: stay on I-26',p:'I-40 looks closed or blocked in the gorge. Follow I-26 west to I-81 south.',bad:1,pick:'loop'};
  if(a&&b&&!shutL){const g=a.min-b.min;if(g>0)return{h:'Take plan B: stay on I-26',p:`I-40 is so slow that going around is about ${dur(g)} faster.`,pick:'loop'};return{h:'Take I-40 at Asheville',p:`${s.started?'Right now it’s':`For a ${hm(s.base)} start, it looks`} about ${dur(-g)} faster than going around on I-26.${s.started?'':' Check again at the Spartanburg stop.'}`,pick:'i40'}}
  return{h:'Plan on I-40 at Asheville',p:'Take I-26 instead only if the gorge is closed or more than 45 minutes slow. Check a maps app at the Spartanburg stop.'}}
 if(a?.blocked||ahead.some(r=>r.sev===4))return{h:'Possible closure ahead',p:'Have a passenger check a maps app before you go much farther.',bad:1};
 if(a)return a.delay>=10?{h:`About ${dur(a.delay)} of delay ahead`,p:'This is still the way to go.'}:{h:'Looking good ahead',p:'No big delays between you and home.'};
 return ahead.length?{h:'Heads up: trouble reported ahead',p:'Have a passenger check a maps app for the delay.'}:{h:'Keep rolling',p:'No crashes reported ahead in the areas this page can see.'}}
let run=0;
async function traffic(){const s=trip(),me=++run,ok=p=>p.then(v=>({v}),()=>({fail:1}));if(s.done){$('road').innerHTML='<h2>You made it!</h2><p>No more roads to check.</p>';return}
 const live=!!window.TT_KEY&&!sim,ids=s.mi<SPLIT?['i40','loop']:['i40'],[tn,nc,ti,...rt]=await Promise.all([ok(tnReports(s)),ok(ncReports(s)),live?ok(ttReports(s)):{fail:1},...(live?ids.map(i=>ok(timeRoad(i,s))):[])]);if(me!==run)return;
 const by={};rt.forEach(r=>{if(r.v)by[r.v.id]=r.v});const seen=[];
 const reps=[...(nc.v?.reps||[]),...(tn.v||[]),...(ti.v||[])].sort((a,b)=>b.sev-a.sev||(b.nc||0)-(a.nc||0)||a.mi-b.mi).filter(x=>!seen.some(y=>y.what===x.what&&!!y.loop===!!x.loop&&(x.loop?y.near===x.near:Math.abs(y.mi-x.mi)<3))&&seen.push(x)),A=advise(s,by,reps);
 const got=[tn.v&&s.mi<320&&'Tennessee (Waze reports, through TDOT)',nc.v&&s.mi<200&&'North Carolina (DriveNC)',ti.v&&'crashes and jams for the next 150 miles (TomTom)'].filter(Boolean),miss=[tn.fail&&'Tennessee',nc.fail&&'North Carolina',(ti.fail||!Object.keys(by).length)&&'live drive times'].filter(Boolean);
 $('road').innerHTML=`<h2${A.bad?' class="bad"':''}>${esc(A.h)}</h2><p>${esc(A.p)}</p>
 ${Object.keys(by).length?`<div class="rds">${ids.map(i=>by[i]).filter(Boolean).map(r=>`<div class="rd${A.pick===r.id?' pick':''}"><b>${r.blocked?'Possible closure':dur(r.min)}</b>${r.id==='loop'?'Plan B, I-26 and I-81':s.mi<SPLIT?'I-40 through the gorge':'The rest of the way'}<br><span class="small">${Math.round(r.mi)} miles, ${r.delay>=5?dur(r.delay)+' of delay':'no big delay'}, not counting stops</span></div>`).join('')}</div>`:''}
 ${reps.length||nc.v?.signs.length?`<ul>${reps.slice(0,6).map(x=>`<li><b>${x.what}</b>${x.road?' on '+x.road:''} near ${x.near}${x.loop?' (plan B road)':''}${x.text?': '+esc(x.text.slice(0,190)):''}${x.delay?`, about ${x.delay} min of delay`:''}${x.t&&Date.now()-x.t<864e5?` (${ago(x.t+skew)})`:''}</li>`).join('')}${(nc.v?.signs||[]).map(x=>`<li><b>Highway sign</b> near ${x.near}: “${esc(x.text)}”</li>`).join('')}</ul>`:''}
 <p class="small" style="margin-top:12px">${got.length?`Checked ${hm(now())}: ${got.join(', ')}. `:''}${miss.length?`Not available right now: ${miss.join(', ')}. `:''}South Carolina${ti.v?'':' and Kentucky'} crash maps: <a href="https://www.511sc.org/">511 SC</a>${ti.v?'':', <a href="https://goky.ky.gov/">GoKY</a>'}.</p>`}

/* map */
if(window.L){
const ll=c=>[c[1],c[0]],el=$('map'),map=L.map('map',{scrollWheelZoom:false,zoomSnap:.25,minZoom:5,maxZoom:13,maxBounds:T.bounds,maxBoundsViscosity:1});
map.attributionControl.setPrefix(false).addAttribution('AWS Terrain Tiles · Natural Earth · © OpenStreetMap contributors');L.control.scale({metric:false,position:'bottomright'}).addTo(map);
const V={all:[[33.85,-85.95],[38.5,-80.8]],gorge:[[35.2,-84.1],[36.6,-82.1]],ky:[[36.5,-85.9],[38.4,-83.9]]},go=(v,a=true)=>map.fitBounds(V[v],{padding:[10,10],animate:a});
map.createPane('flow').style.zIndex=450;map.createPane('live').style.zIndex=640;
const ST={snow:{state:{color:'#6a5ea6',weight:2.5,opacity:.75,dashArray:'2 7',lineCap:'round'},I:{color:'#fff',weight:2.4,opacity:.85},river:{color:'#6db9d6',weight:1.8,opacity:.9},lake:{color:'#6db9d6',weight:1,fillColor:'#a9dcee',fillOpacity:1}},
 modern:{state:{color:'#46535f',weight:1.4,opacity:.8,dashArray:'6 4'},I:{color:'#a14a2c',weight:2,opacity:.65},F:{color:'#7b6338',weight:1,opacity:.45},river:{color:'#3f87bd',weight:1.4,opacity:.85},lake:{color:'#3f87bd',weight:.6,fillColor:'#9cc7e6',fillOpacity:.95}}};
const lbl=(la,lo,t,c)=>L.marker([la,lo],{interactive:false,keyboard:false,icon:L.divIcon({className:'lbl '+c,html:/left/.test(c)?`<span>${t}</span>`:t,iconSize:/left/.test(c)?[0,0]:null,iconAnchor:[/left/.test(c)?12:/st/.test(c)?0:-12,10]})});
const pin=(s,c)=>L.divIcon({className:'',html:`<div class="pin ${c}">${s}</div>`,iconSize:[32,32],iconAnchor:[16,16]});
let g;function draw(m){const s=ST[m];g?.remove();g=L.layerGroup().addTo(map);const add=x=>x.addTo(g);
 add(L.imageOverlay(`terrain-${m}.webp`,T.bounds));T.lakes.forEach(l=>add(L.polygon(l.map(ll),{...s.lake,interactive:false})));T.rivers.forEach(r=>add(L.polyline(r.c.map(ll),{...s.river,interactive:false})));T.states.forEach(a=>add(L.polyline(a.map(ll),{...s.state,interactive:false})));
 T.roads.forEach(r=>s[r.l]&&add(L.polyline(r.c.map(ll),{...s[r.l],interactive:false})));
 add(L.polyline(T.loop.map(ll),{color:'#fff',weight:8,opacity:.8,interactive:false}));add(L.polyline(T.loop.map(ll),{color:'#2d2454',weight:4,dashArray:'9 7'}).bindTooltip('Plan B: I-26 and I-81, about 40 to 50 minutes longer',{sticky:true}));
 add(L.polyline(T.gorge.map(ll),{color:'#ffc93c',weight:20,opacity:.95}).bindTooltip('One lane, 35 mph',{sticky:true}));add(L.polyline(T.route.map(ll),{color:'#fff',weight:10,interactive:false}));add(L.polyline(T.route.map(ll),{color:'#cf2847',weight:5.5,interactive:false}));
 [['Kentucky',37.4,-86.2],['Tennessee',35.6,-85.6],['North Carolina',35.75,-81.0],['South Carolina',34.5,-80.75],['Georgia',34.0,-84.2],['Indiana',38.95,-86.7],['Virginia',37.15,-80.6],['West Virginia',38.6,-81.4]].forEach(a=>add(lbl(a[1],a[2],a[0],'st')));
 [['Columbia',34.0007,-81.0348,'big'],['Spartanburg',34.9496,-81.932,'big'],['Greenville',34.8526,-82.394,'sm left'],['Asheville',35.5951,-82.5515,'big'],['Knoxville',35.9606,-83.9207,'big left'],['Johnson City',36.3134,-82.3535,'sm'],['Kingsport',36.5484,-82.5618,'sm'],['Corbin',36.9487,-84.0969,'sm'],['London',37.129,-84.0833,'sm'],['Berea',37.5687,-84.2963,'sm'],['Lexington',38.0406,-84.5037,'big'],['Louisville',38.2527,-85.7585,'big left'],['Atlanta',33.749,-84.388,'sm'],['Charlotte',35.2271,-80.8431,'big'],['Nashville',36.1627,-86.7816,'big'],['Chattanooga',35.0456,-85.3097,'big']].forEach(p=>{add(L.circleMarker([p[1],p[2]],{radius:3.5,color:'#2d2454',weight:2,fillColor:'#fff',fillOpacity:1,interactive:false}));add(lbl(p[1],p[2],p[0],p[3]))});
 T.board.forEach(b=>add(L.circleMarker([b[1],b[0]],{radius:4,color:'#cf2847',weight:2,fillColor:'#fff',fillOpacity:1}).bindTooltip('Mile '+b[2])));
 const pop=(m,i,c,n,i2)=>add(L.marker(ptAt(m),{title:n,icon:pin(i,c)}).bindPopup(()=>`<b>${n}</b><br>About ${r5(trip().at(m))}${i2?'<br>'+i2:''}`));
 pop(0,'★','e','Leave Columbia');T.stops.forEach((x,i)=>{const q=TL.find(t=>t[0]===x.mi);pop(x.mi,i+1,'',esc(x.n),q[4].join(' · '))});pop((T.gorgeMi[0]+T.gorgeMi[1])/2,'!','w','Pigeon River Gorge','One lane, 35 mph, 12 miles');pop(TOTAL,'★','e','Home in Jeffersonville');
 document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m))}
let touched=false;['pointerdown','keydown'].forEach(e=>el.addEventListener(e,()=>touched=true,{passive:true}));
document.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>{touched=true;go(b.dataset.z)});document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>draw(b.dataset.m));
const zc=()=>el.classList.toggle('lo',map.getZoom()<7);map.on('zoomend',zc);go('all',false);draw('snow');zc();
map.on('click',()=>map.scrollWheelZoom.enable());el.addEventListener('mouseleave',()=>map.scrollWheelZoom.disable());
new ResizeObserver(()=>{map.invalidateSize({animate:false});if(!touched)go('all',false)}).observe(el);
const say=t=>$('mapmsg').textContent=t;
/* TomTom traffic colours */
let flow=null;const bF=$('b-flow');bF.hidden=!window.TT_KEY;
bF.onclick=()=>{if(flow){flow.remove();flow=null;bF.setAttribute('aria-pressed','false');say('');return}
 let good=0,bad=0;flow=L.tileLayer('https://api.tomtom.com/traffic/map/4/tile/flow/relative0/{z}/{x}/{y}.png?tileSize=256&key='+encodeURIComponent(window.TT_KEY),{pane:'flow',opacity:.9,attribution:'Traffic © TomTom'}).on('tileload',()=>good++).on('tileerror',()=>{if(!good&&++bad===3)say('Traffic colors aren’t available right now.')}).addTo(map);
 bF.setAttribute('aria-pressed','true');say('Green is moving, yellow is slow, red is very slow.')};
/* this phone's position: used only here, never sent */
let watch=null,mk=null,first;const bM=$('b-me');
bM.onclick=()=>{if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null;mk?.remove();mk=null;gps=null;bM.setAttribute('aria-pressed','false');bM.textContent='Show where we are';say('');clock();return}
 if(!navigator.geolocation)return say('This browser can’t share its location.');first=true;bM.setAttribute('aria-pressed','true');bM.textContent='Hide where we are';say('Finding you…');
 watch=navigator.geolocation.watchPosition(p=>{const c=[p.coords.latitude,p.coords.longitude],w=where(c[1],c[0]);gps={mi:w.mi,off:w.off,t:now()};mk?mk.setLatLng(c):mk=L.marker(c,{pane:'live',keyboard:false,icon:L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[20,20],iconAnchor:[10,10]})}).addTo(map);
  say(w.off<15?`You’re at about mile ${Math.round(w.mi)} of ${TOTAL}. Your location stays on this phone.`:`You’re about ${Math.round(w.off)} miles off the planned route.`);clock();if(first){first=false;touched=true;map.setView(c,Math.max(map.getZoom(),9));traffic()}
 },e=>{say(e.code===1?'Location is blocked for this site. Allow it in your browser’s settings, then try again.':'Still looking for a signal…');if(e.code===1){navigator.geolocation.clearWatch(watch);watch=null;bM.setAttribute('aria-pressed','false');bM.textContent='Show where we are'}},{enableHighAccuracy:true,maximumAge:15000,timeout:30000})};
/* check-ins: quietly off until the database script has been run */
const trail=L.layerGroup().addTo(map);let ckOn=false,lastId='';const bC=$('b-check'),form=$('ckform'),code=$('ck-code'),msg=(t,b)=>{$('ck-msg').textContent=t;$('ck-msg').className=b?'bad':''};
async function load(){try{const r=await rpc('chc_trail',{});if(r.status===404)return;if(!r.ok)throw 0;const j=await r.json();ckOn=true;if(sim)return;rows=j;trail.clearLayers();setup();
 if(!rows.length){$('seen').textContent='No check-ins yet.';return}
 L.polyline(rows.map(x=>[x.lat,x.lon]),{pane:'live',color:'#2d2454',weight:3,dashArray:'2 7',interactive:false}).addTo(trail);
 rows.forEach(x=>L.marker([x.lat,x.lon],{pane:'live',title:'Check-in',icon:L.divIcon({className:'',html:'<div class="ckdot"></div>',iconSize:[16,16],iconAnchor:[8,8]})}).bindPopup(`<b>${hm(x.created_at)}</b>${x.note?'<br>“'+esc(x.note)+'”':''}`).addTo(trail));
 const l=rows[rows.length-1],w=where(l.lon,l.lat);$('seen').textContent=`Last check-in: ${hm(l.created_at)} (${ago(l.created_at)}), ${w.off<15?Math.round(TOTAL-w.mi)+' miles from home':'off the planned route'}${l.note?': “'+l.note+'”':''}`;clock();if(l.created_at!==lastId){if(lastId)traffic();lastId=l.created_at}
 }catch(e){$('seen').textContent='Couldn’t load check-ins right now.'}}
const setup=()=>{const h=location.hash==='#setup';bC.hidden=!ckOn||!(store.get('code')||h);if(ckOn&&h&&form.hidden){bC.click();msg('Enter the check-in code once to set up this phone.');form.scrollIntoView({block:'center'})}};addEventListener('hashchange',setup);
bC.onclick=()=>{form.hidden=false;code.hidden=!!store.get('code');msg('')};$('ck-cancel').onclick=()=>form.hidden=true;
form.onsubmit=e=>{e.preventDefault();const c=(store.get('code')||code.value).trim().toUpperCase();if(!c)return msg('Enter the check-in code first.',1);if(!navigator.geolocation)return msg('This browser can’t share its location.',1);$('ck-send').disabled=true;msg('Getting your location…');
 const end=()=>$('ck-send').disabled=false;
 navigator.geolocation.getCurrentPosition(async p=>{try{const r=await rpc('chc_checkin',{p_code:c,p_lat:p.coords.latitude,p_lon:p.coords.longitude,p_note:$('ck-note').value}),j=await r.json().catch(()=>({}));
  if(!r.ok){const m=String(j.message||'');if(/bad code/.test(m)){store.set('code',null);code.hidden=false;throw Error('That code didn’t work. Check it and try again.')}if(/wait a minute|outside/.test(m)){store.set('code',c);code.hidden=true}throw Error(/wait a minute/.test(m)?'Someone checked in less than a minute ago, so you’re covered. This phone is set up for next time.':/outside/.test(m)?'This phone is set up, but it’s outside the trip area right now.':'Check-in failed. Try again in a moment.')}
  store.set('code',c);code.hidden=true;$('ck-note').value='';if(location.hash==='#setup')history.replaceState(null,'',location.pathname);msg('Checked in. Thanks!');await load();setTimeout(()=>form.hidden=true,4000)
 }catch(x){msg(x instanceof TypeError?'No connection. Try again when you have signal.':x.message,1)}finally{end()}},x=>{end();msg(x.code===1?'Location is blocked for this site. Allow it, then try again.':'Couldn’t get your location. Try again.',1)},{enableHighAccuracy:true,timeout:30000,maximumAge:60000})};
load();setInterval(load,120000);
}else{$('map').textContent='The map couldn’t load. Check your connection and refresh.'}
traffic();setInterval(()=>{if(!document.hidden)traffic()},600000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)clock()});
