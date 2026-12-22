{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const pad=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),days=(a,b)=>Math.round((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/864e5);
const nice=d=>d.toLocaleDateString('en-CA',{day:'numeric',month:'short'}),long=d=>d.toLocaleDateString('en-CA',{weekday:'long',day:'numeric',month:'long'});
const clock=s=>Math.floor(s/60)+':'+pad(Math.round(s%60));
const LS={get(k,f){try{return JSON.parse(localStorage.getItem('perg.'+k))??f}catch{return f}},set(k,v){try{localStorage.setItem('perg.'+k,JSON.stringify(v));return true}catch{return false}}};

/* ---------- program data ---------- */
const MIN=[20,20,25,25,30,30,35,25,30,30,30,25,35,35,35,25,40,40,40,25,40,40,40,25,30,30,30,25];
const ROUNDS={17:4,18:4,19:5,21:6,22:6,23:6},UNDER={17:9,18:7,19:5,21:4,22:2,23:0},LIGHT=[8,12,16,20,24,28];
const DR={
 tall:['Tall Paddling for Breathing',12,'Take 5 deep breaths curled up, then 5 sitting tall. Paddle easily and keep the tall shape.'],
 rot:['80/100 Rotation',4,'10 strokes at about 80% of your reach, then 10 at 100% controlled rotation. Keep the spine long.'],
 pause:['Pause Before the Catch',3,'Hold for one count at full reach, then set the blade and take one clean stroke. Build to 3, then 5 strokes in a row.'],
 catch:['Catch and Pull',5,'Set the catch, count one out loud, then sit up and pull. Go very slowly.'],
 body:['Use Your Body',11,'10 strokes each: hands, then add arms, shoulders, core rotation, hip rotation, and pushing off the heels.'],
 legs:['Legs Cycling',11,'Change your foot position each minute: paddle-side foot forward, then the other. Notice which one lets you push.'],
 hang:['Hang Time - Float it Back',8,'Pull at normal speed, then float the paddle back 2 to 3 times slower.'],
 rate:['Stroke Rate',7,'10 slow strokes, count 3-2-1-Up, then 10 at a higher rate. Keep the length the same.']};
const WK=[['Sit tall','tall'],['Hinge from the hips','tall'],['Rotate first','rot'],['Show your back','rot'],['Set early','pause'],['Bury first','catch'],['Quiet entry','pause'],['Sit tall','tall'],['Rotate, then reach','body'],['Legs and hips','body'],['Drive with the legs','legs'],['Out at the hip','hang'],['Let it run','hang'],['Stay long','rot'],['Catch, then go','catch'],['Set early','pause'],['Rate up, stay long','rate'],['Legs and hips','rate'],['Bury first','rate'],['Sit tall','tall'],['Stay long','rate'],['Rotate first','rate'],['Fast but powerful','rate'],['Let it run','hang'],['Rotate, then reach','rot'],['Bury first','catch'],['Legs and hips','body'],['Sit tall','tall']];
const TYPES={tech:'Technique',steady:'Easy steady',int:'Intervals',skill:'Drill review',recov:'Short easy'},ALL={...TYPES,other:'Other erg session',test:'2-minute test'};
const TESTS=[['Familiarization','2027-01-04'],['Baseline','2027-01-11'],['Mid','2027-03-08'],['End','2027-04-19']];
const DEF={start:'2027-01-04',easy:50,race:69,code:'',erg:'',testSide:'L',per:4};
const SHORT=15,RAMP=3; // minutes in an added session; weeks before the fourth session starts

/* ---------- store: this device only, with backup files ---------- */
let docs=LS.get('docs',{});
const S=()=>({...DEF,...(docs.settings||{})});
const logs=()=>Object.entries(docs).filter(([k])=>k!=='settings').map(([id,d])=>({id,...d})).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.at||0)-(a.at||0));
function put(id,d){docs=LS.get('docs',docs);if(d)docs[id]=d;else delete docs[id];const ok=LS.set('docs',docs);LS.set('changed',LS.get('changed',0)+1);draw();if(!ok)setTimeout(()=>toast('This browser could not save. Check private browsing or free up space.'),50);return ok}
addEventListener('storage',e=>{if(e.key==='perg.docs'){docs=LS.get('docs',{});draw()}});
function sync(){const b=LS.get('backup',null),n=LS.get('changed',0);$('sync').textContent='Your log lives only on this device, in this browser. Nothing is uploaded. '+(b?`Last backup ${nice(new Date(b))}${n?`, with ${n} change${n>1?'s':''} since`:''}.`:'Save a backup file now and then, for example after each test.')}
async function give(name,text,type){
 const f=new File([text],name,{type});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return true}catch(e){if(e.name==='AbortError')return false}}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return true;
}
function clean(d){ // accept only known fields from a backup file
 if(!d||typeof d!=='object'||!/^\d{4}-\d\d-\d\d$/.test(d.date)||!Object.hasOwn(ALL,d.type))return null;const o={date:d.date,type:d.type};
 for(const k of['week','min','dist','spm','watts','rpe','pain','at'])o[k]=Number.isFinite(d[k])?d[k]:null;
 for(const k of['cp','side','erg','notes','first'])if(typeof d[k]==='string')o[k]=d[k].slice(0,1000);
 return o;
}

/* ---------- sessions ---------- */
let sel={wk:null,type:null,short:false,first:null,swap:false},page='today';
const today=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const curWeek=()=>Math.min(28,Math.max(1,Math.floor(days(parse(S().start),today())/7)+1));
const week=()=>sel.wk??curWeek(),wkDate=w=>addDays(parse(S().start),(w-1)*7);
const other=s=>s==='L'?'R':'L';
const testIn=w=>TESTS.find(([,d])=>{const k=days(wkDate(w),parse(d));return k>=0&&k<7});
/* The week around strength on Monday and Thursday. The winter guide sets one or two sessions; the short ones are added here. */
function sched(w,swap=false){
 const per=+S().per,main=ROUNDS[w]&&!swap?'int':'steady',light=LIGHT.includes(w);
 if(testIn(w))return per<3?[['Tue','tech'],['Sat','test']]:[['Tue','tech'],['Wed','recov'],['Sat','test']];
 if(per<3)return [['Tue','tech'],['Sat',main]];
 if(light)return [['Tue','tech'],['Fri','skill'],['Sat','recov']];
 return per<4||w<=RAMP?[['Tue','tech'],['Fri','skill'],['Sat',main]]:[['Tue','tech'],['Wed','recov'],['Fri','skill'],['Sat',main]];
}
const minsOf=(w,t)=>t==='int'?13+3*ROUNDS[w]:t==='skill'||t==='recov'?SHORT:t==='test'?16:MIN[w-1];
const weekMin=(w,swap)=>sched(w,swap).reduce((n,[,t])=>n+minsOf(w,t),0);
function split(sec,n,first,base){let s=first;return Array.from({length:n},()=>{const g={...base,sec:sec/n,side:s};s=other(s);return g})}
function build(w,type,short,first){
 const s=S(),cue=WK[w-1][0],d=DR[WK[type==='skill'&&w>1?w-2:w-1][1]],e=+s.easy-(type==='recov'?5:0),warm={k:'easy',name:'Warm-up',spm:Math.max(30,e-5),cue:'Easy. Loosen the hips and shoulders'},cool={k:'easy',name:'Cool-down',spm:Math.max(30,e-5),cue:'Easy. Breathe'};
 if(type==='int'){
  const n=ROUNDS[w],spm=s.race-UNDER[w],out=split(480,4,first,warm);let side=first;
  for(let i=0;i<n;i++){out.push({k:'brisk',name:'Brisk '+(i+1)+' of '+n,sec:60,side,spm,cue});out.push({k:'easy',name:'Easy',sec:60,side,spm:e-5,cue:'Easy. Settle your breathing'});side=other(side);out.push({k:'easy',name:'Easy',sec:60,side,spm:e-5,cue:'Get set for the next one'})}
  return out.concat(split(300,2,first,cool));
 }
 if(type==='test')return testSegs();
 const M=(short?15:minsOf(w,type))*60,dr=type==='skill'?240:type==='tech'?(short?240:M>=1800?480:240):0,rest=M-240-dr-120;
 let n=Math.max(2,Math.round(rest/2/150)*2),c=Math.floor(rest/n/10)*10;const left=rest-c*n;
 return [...split(240,2,first,warm),...(dr?split(dr,dr/60,first,{k:'drill',name:d[0],spm:0,cue:d[2]}):[]),...split(c*n,n,first,{k:'easy',name:'Easy paddling',spm:e,cue}),...split(120+left,2,first,cool)];
}
function testSegs(){const s=S(),d=s.testSide,e=+s.easy;return [...split(480,4,d,{k:'easy',name:'Warm-up',spm:e,cue:'Easy. Loosen the hips and shoulders'}),{k:'easy',name:'Build',sec:60,side:d,spm:e+10,cue:'A little firmer, still in control'},{k:'easy',name:'Easy',sec:60,side:d,spm:e-5,cue:'Settle'},{k:'rest',name:'Rest',sec:60,cue:'Reset the monitor to zero. Check the resistance setting'},{k:'test',name:'Test',sec:120,side:d,cue:'Build, hold, then lift in the last 30 seconds'},{k:'easy',name:'Note your distance',sec:60,cue:'Read the monitor now, then paddle easily'},...split(120,2,other(d),{k:'easy',name:'Cool-down',spm:e-5,cue:'Easy. Breathe'})]}
const total=a=>a.reduce((t,g)=>t+g.sec,0);
function lastFirst(){const l=logs().find(x=>x.first);return l?other(l.first):'L'}
const doneIn=(w,t)=>logs().some(l=>l.week===w&&l.type===t);

/* ---------- drawing ---------- */
const pt=(r,a)=>[(160+r*Math.sin(a)).toFixed(2),(160-r*Math.cos(a)).toFixed(2)].join(' ');
const arc=(r,a,b)=>`M${pt(r,a)}A${r} ${r} 0 ${b-a>Math.PI?1:0} 1 ${pt(r,b)}`;
const tone=g=>g.k==='brisk'||g.k==='test'?'var(--red)':g.k==='drill'?'var(--ink)':/Warm|Cool|Build|Note|^Easy$/.test(g.name)?'var(--pale)':'var(--steel)';
function rings(segs){
 const T=total(segs),gap=.012;let t=0,o='';
 for(const g of segs){const a=t/T*2*Math.PI+gap,b=(t+g.sec)/T*2*Math.PI-gap,r=g.side==='R'?129:148;t+=g.sec;if(g.side&&b>a)o+=`<path data-s="1" d="${arc(r,a,b)}" stroke="${tone(g)}" stroke-width="15" fill="none"/>`;else o+='<path data-s="1"/>'}
 return `<circle cx="160" cy="160" r="148" fill="none" stroke="var(--line)" stroke-width="1"/><circle cx="160" cy="160" r="129" fill="none" stroke="var(--line)" stroke-width="1"/>`+o;
}
function wheel(segs,big,small){
 const blades=Array.from({length:18},(_,i)=>`<path transform="rotate(${i*20} 160 160)" d="M160 104C168 88 171 72 166 55L178 57C184 76 180 94 169 106Z" fill="#8f0f19"/><path transform="rotate(${i*20} 160 160)" d="M160 104C168 88 171 72 166 55" fill="none" stroke="#f0606a" stroke-width="1.6"/>`).join('');
 return `<svg viewBox="0 0 320 320" role="img" aria-label="${small} session alternating left and right sides"><defs><linearGradient id="gw" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#ee3a46"/><stop offset="1" stop-color="#b81622"/></linearGradient></defs>${rings(segs)}<circle cx="160" cy="164" r="111" fill="#0002"/><circle cx="160" cy="160" r="111" fill="url(#gw)"/>${blades}<circle cx="160" cy="160" r="107" fill="none" stroke="#ff8a92" stroke-width="1.5" opacity=".7"/><circle cx="160" cy="163" r="60" fill="#0003"/><circle cx="160" cy="160" r="58" fill="var(--cap)"/><text x="160" y="172" text-anchor="middle" font-size="54" font-weight="780" fill="var(--ink)">${big}</text><text x="160" y="193" text-anchor="middle" font-size="15" font-weight="600" fill="var(--dim)">minutes</text></svg>`;
}
function draw(){
 const s=S(),w=week(),plan=sched(w,sel.swap),types=plan.map(x=>x[1]),wkLogs=logs().filter(l=>l.week===w);
 if(!types.includes(sel.type))sel.type=types.find(t=>!doneIn(w,t))||'tech';
 const first=sel.first||lastFirst(),segs=build(w,sel.type,sel.short,first),T=total(segs),st=wkDate(w),before=days(today(),parse(s.start));
 $('t-title').textContent='Week '+w+(LIGHT.includes(w)?', lighter':'');
 $('t-sub').textContent=nice(st)+' to '+nice(addDays(st,6))+(before>0?'. Week 1 starts in '+before+' day'+(before>1?'s':''):'');
 $('t-prog').textContent=wkLogs.length?`${wkLogs.length} of ${plan.length} sessions done, ${Math.round(wkLogs.reduce((n,l)=>n+(l.type==='test'?16:+l.min||0),0))} of ${weekMin(w,sel.swap)} minutes`:`${plan.length} sessions, ${weekMin(w,sel.swap)} minutes`;
 $('wk-prev').disabled=w<2;$('wk-next').disabled=w>27;
 $('t-types').innerHTML=plan.map(([d,t])=>`<button data-type="${t}" aria-pressed="${t===sel.type}"><small>${doneIn(w,t)?'Done ✓':d}</small>${t==='test'?'2-min test':TYPES[t]}</button>`).join('');
 $('dial').innerHTML=wheel(segs,Math.round(T/60),clock(T));
 $('start').textContent='Start '+(sel.type==='test'?'2-minute test':TYPES[sel.type].toLowerCase());
 $('short').hidden=!['tech','steady'].includes(sel.type);$('swap').hidden=!ROUNDS[w]||!['int','steady'].includes(sel.type)||!!testIn(w);$('swap').textContent=sel.swap?'Do intervals instead':'Do easy steady instead';$('first').hidden=sel.type==='test';$('short').setAttribute('aria-pressed',sel.short);
 $('first').textContent='First side: '+(first==='L'?'left':'right');
 $('t-cue').textContent=WK[w-1][0];
 const groups=[];segs.forEach(g=>{const l=groups.at(-1),n=sel.type==='int'&&/Brisk|^Easy$/.test(g.name)?'rounds':g.name;if(l&&l.n===n){l.sec+=g.sec;l.c++}else groups.push({n,g,sec:g.sec,c:1})});
 $('t-steps').innerHTML=groups.map(({n,g,sec,c})=>{let h,p;
  if(n==='rounds'){h=ROUNDS[w]+' rounds: 1 minute brisk, 2 minutes easy';p=`Brisk is effort 6 to 7 at about ${s.race-UNDER[w]} spm. If effort goes past 7, lower the rate. No sprinting.`}
  else if(g.k==='drill'){h=n;p=g.cue+' Change sides every minute. Adapted for the erg from Card '+DR[WK[sel.type==='skill'&&w>1?w-2:w-1][1]][1]+'.'}
  else if(n==='Easy paddling'){h=n;p=`${sel.type==='recov'?'Very light, effort 2 to 3. ':''}You can talk in full sentences, at about ${g.spm} spm. Change sides every ${clock(g.sec)}.`}
  else if(n==='Rest'||n==='Test'){h=n;p=g.cue+'.'}
  else{h=n;p=`About ${g.spm} spm`+(sel.type==='test'?'.':', half on each side.')}
  const c1=n==='rounds'?'brisk':g.k==='drill'?'drill':n==='Easy paddling'?'':'soft';return `<li><i class="${c1}"></i><b>${clock(sec)}</b><div><h3>${esc(h)}</h3><p class="dim">${esc(p)}</p></div></li>`}).join('');
 $('t-note').textContent=sel.type==='int'?'Only after your week 16 coach review in the hub. Do this at most once a week, and at least a day away from strength work.'
  :sel.type==='test'?'Do this rested, with a day off the erg and strength work before it. The easy steady and drill review sessions drop out this week to make room.'
  :sel.type==='skill'||sel.type==='recov'?'An added session, on top of the one or two in the hub\'s winter guide. Keep it easy. It is the first to drop when your shoulders or back are sore, or you slept badly.'
  :LIGHT.includes(w)?'Lighter week. Do less on purpose, and complete your coach review in the hub.'
  :'This is one of your main sessions and takes the place of the hub\'s easy endurance, so log the same minutes there. If you are sore, unwell or short of sleep, take the short day or use the bike.';
 drawTest();drawLog();drawPlan();sync();
}
const testsOf=()=>logs().filter(l=>l.type==='test'&&l.dist>0).reverse();
function drawTest(){
 const s=S(),r=testsOf(),nx=TESTS.find(([n,d])=>days(today(),addDays(parse(d),6))>=0&&!r.some(x=>x.cp===n));
 $('x-next').textContent=nx?`Next: ${nx[0].toLowerCase()}, week of ${long(parse(nx[1]))}.${nx[0]==='Familiarization'?' This one is practice and does not count.':''} It takes the place of one erg session.`:'All four planned tests are done or past.';
 $('x-side').textContent='Test side: '+(s.testSide==='L'?'left':'right');
 const max=Math.max(1,...r.map(x=>x.dist)),b=r.find(x=>x.cp==='Baseline'),f=r.find(x=>x.cp==='Familiarization');
 $('x-results').innerHTML=r.length?'<h2>Your results</h2>'+r.map(x=>{
   const ch=b&&x!==b&&x.cp!=='Familiarization'?` (${x.dist>=b.dist?'+':'−'}${Math.abs(Math.round((x.dist-b.dist)*10)/10)} m from baseline)`:'';
   return `<div class="card"><h3>${esc(x.cp)}: ${esc(x.dist)} m${ch}</h3><div class="tbar${x===r.at(-1)?' new':''}" style="width:${Math.max(4,x.dist/max*100)}%" aria-hidden="true"></div><p class="dim">${esc([nice(parse(x.date)),x.side,x.spm&&x.spm+' spm',x.erg].filter(Boolean).join(', '))}</p><div><button class="link" data-edit="${esc(x.id)}">Edit</button><button class="link" data-sheet="${esc(x.id)}">Copy row for the Sagwan sheet</button></div></div>`}).join('')
   +(b&&f?`<p class="note">Familiarization and baseline differ by ${Math.abs(Math.round((b.dist-f.dist)*10)/10)} m with almost no training between them. Treat a later change of that size as noise, not progress. This is a rough guide from one pair of tests.</p>`:'')
   +(new Set(r.map(x=>(x.erg||'').trim().toLowerCase())).size>1?'<p class="note">These tests list different Perg setups, so the distances may not compare.</p>':'')
  :'<p class="note">No results yet. Your first test is practice, and the second sets your baseline.</p>';
}
function drawLog(){
 const all=logs(),erg=all.filter(l=>l.type!=='test'),mins=erg.reduce((t,l)=>t+(+l.min||0),0);
 const last=erg.find(l=>l.dist>0&&l.min>0);
 $('l-stats').innerHTML=[[Math.round(mins),'minutes'],[erg.length,'sessions'],...(last?[[clock(last.min*30000/last.dist),'last pace per 500 m']]:[])].map(([a,b])=>`<div><dt>${b}</dt><dd>${a}</dd></div>`).join('');
 $('l-list').innerHTML=!all.length?'<p class="note">Finish a guided session or add one by hand, and it shows here.</p>':all.map(l=>`<div class="card"><h3>${esc(l.type==='test'?'2-minute test, '+l.cp:ALL[l.type]||'Session')}</h3><p>${esc([long(parse(l.date)),l.week&&'week '+l.week].filter(Boolean).join(', '))}</p><p class="dim">${esc([l.min&&l.type!=='test'&&l.min+' min',l.dist&&l.dist+' m',l.spm&&l.spm+' spm',l.watts&&l.watts+' W',l.rpe!=null&&'effort '+l.rpe,l.pain>0&&'pain '+l.pain,l.erg].filter(Boolean).join(', '))}</p>${l.notes?`<p>${esc(l.notes)}</p>`:''}<div><button class="link" data-edit="${esc(l.id)}">Edit</button><button class="link" data-del="${esc(l.id)}">Delete</button></div></div>`).join('');
 $('l-csv').hidden=$('l-back').hidden=!all.length;chart();
}
function chart(){
 const p=logs().filter(l=>l.type==='steady'&&l.dist>0&&l.min>0).reverse(),key=l=>(l.erg||'').trim().toLowerCase(),q=p.filter(l=>key(l)===key(p.at(-1))),svg=$('l-chart'),W=svg.clientWidth;
 svg.style.display=q.length>1?'':'none';
 $('l-chartnote').textContent=q.length>1?`Metres per minute in easy steady sessions${q[0].erg?' on '+q[0].erg:''}. Look for more metres at the same effort.`:'After two easy steady sessions with a distance on the same setting, your trend shows here.';
 if(q.length<2||!W)return;
 const v=q.map(l=>l.dist/l.min),lo=Math.min(...v),hi=Math.max(...v),r=(hi-lo)||1,x=i=>24+i*(W-60)/(q.length-1),y=n=>160-(n-lo)/r*120;
 svg.innerHTML=`<polyline points="${v.map((n,i)=>x(i)+','+y(n)).join(' ')}" fill="none" stroke="var(--steel)" stroke-width="3" stroke-linejoin="round"/>`+v.map((n,i)=>`<circle cx="${x(i)}" cy="${y(n)}" r="6" fill="${i===v.length-1?'var(--red)':'var(--steel)'}"/>`+(i===0||i===v.length-1?`<text x="${x(i)}" y="${y(n)-12}" text-anchor="middle">${n.toFixed(0)}</text><text x="${x(i)}" y="190" text-anchor="${i?'end':'start'}">${nice(parse(q[i].date))}</text>`:'')).join('');
}
function drawPlan(){
 const PH={1:'Foundation',9:'Build strength',17:'Strength into power',25:'Ready for water'},cw=curWeek();
 $('p-chart').innerHTML=MIN.map((m,i)=>`<button data-wk="${i+1}" class="${LIGHT.includes(i+1)?'l ':''}${i+1===cw?'now':''}" aria-label="Week ${i+1}, ${weekMin(i+1)} minutes">${sched(i+1).some(x=>x[1]==='int')?`<i class="r" style="height:${minsOf(i+1,'int')*1.4}px"></i>`:''}<i style="height:${(weekMin(i+1)-(sched(i+1).some(x=>x[1]==='int')?minsOf(i+1,'int'):0))*1.4}px"></i></button>`).join('');
 $('p-weeks').innerHTML=MIN.map((m,i)=>{const w=i+1,st=wkDate(w),t=testIn(w);
  return (PH[w]?`<h2>${PH[w]}</h2>`:'')+`<button class="wk${w===cw?' now':''}" data-wk="${w}"><span><b>Week ${w}</b><span class="dim">${nice(st)}</span></span><span>${esc(WK[i][0])}<span class="dim">${esc(DR[WK[i][1]][0])}</span>${t?`<em>${t[0]} test</em>`:''}</span><span><b>${weekMin(w)} min</b><span class="dim">${sched(w).length} sessions${LIGHT.includes(w)?', lighter':''}</span></span></button>`}).join('');
 if(!$('p-set').contains(document.activeElement)){const s=S();for(const k of['start','per','easy','race','code','erg'])$('s-'+k).value=s[k]}
}

/* ---------- pages ---------- */
function show(p,push=true){page=p;for(const v of['today','test','log','plan','form'])$('v-'+v).hidden=v!==p;document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));if(push&&p!=='form'&&location.hash!=='#'+p)location.hash=p;scrollTo(0,0);if(p==='log')chart()}
const route=()=>{const h=location.hash.slice(1);show(['today','test','log','plan'].includes(h)?h:'today',false)};
addEventListener('hashchange',route);
let toastT;function toast(m,label,fn){const t=$('toast');t.hidden=false;t.firstChild.textContent=m;const b=t.lastChild;b.hidden=!label;b.textContent=label||'';b.onclick=()=>{t.hidden=true;fn?.()};clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,8000)}

/* ---------- log form ---------- */
let edit=null;const FF=['date','type','cp','min','dist','spm','rpe','pain','side','erg','notes'];
$('f-type').innerHTML=Object.entries({...TYPES,other:ALL.other}).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
function openForm(d,id=null,from=page){
 edit={id,base:d,from:from==='form'?'log':from,isTest:d.type==='test'};
 const s=S(),v={date:ymd(new Date()),erg:s.erg,...d};
 for(const k of FF)$('f-'+k).value=v[k]??(k==='side'?'Both':k==='type'?'other':k==='cp'?'Baseline':'');
 formMode();LS.set('draft',{edit,v:vals()});show('form');
}
function formMode(){const t=edit.isTest;$('f-title').textContent=edit.id?'Edit entry':t?'Test result':'How did it go?';$('f-sub').textContent=t?'Distance in 2 minutes is the number that counts.':edit.base.week?`Week ${edit.base.week}, ${ALL[edit.base.type]||''}`:'Add an erg session.';$('f-typebox').hidden=$('f-minbox').hidden=t;$('f-cpbox').hidden=!t;$('f-dist').required=t;$('f-min').required=!t}
const vals=()=>Object.fromEntries(FF.map(k=>[k,$('f-'+k).value]));
$('form').oninput=()=>LS.set('draft',{edit,v:vals()});
$('form').onsubmit=e=>{e.preventDefault();
 const v=vals(),d={...edit.base,date:v.date,side:v.side,erg:v.erg.trim(),notes:v.notes.trim(),at:edit.base.at||Date.now()};delete d.id;
 for(const k of['min','dist','spm','rpe','pain'])d[k]=v[k]===''?null:+v[k];
 if(edit.isTest){d.type='test';d.cp=v.cp;d.min=2;d.first=null}else d.type=v.type;
 if(!d.week){const w=Math.floor(days(parse(S().start),parse(v.date))/7)+1;d.week=w>=1&&w<=28?w:null}
 const back=edit.from;put(edit.id||'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),d);
 if(d.erg&&!S().erg)put('settings',{...S(),erg:d.erg});
 LS.set('draft',null);edit=null;sel.type=null;sel.first=null;draw();show(d.type==='test'?'test':back==='today'?'log':back);
 toast(d.pain>=4?'Saved. With pain at '+d.pain+', drop the short sessions this week, use the bike next time and save a concern for your coach in the hub.':d.type==='test'?'Test saved.':'Saved. Log '+(d.min||'')+' minutes in the hub too.')};
$('f-cancel').onclick=()=>{const b=edit?.from||'log';LS.set('draft',null);edit=null;show(b)};

/* ---------- timer ---------- */
let run=null,tick=null,ac=null,lock=null,sound=LS.get('sound',true);
const now=()=>Date.now(),pos=()=>run.acc+(run.t0?(now()-run.t0)/1000:0);
function beep(f,len,at=0,vol=.35){if(!sound||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len)}
function audio(){try{ac??=new (window.AudioContext||webkitAudioContext)();ac.resume()}catch{}}
async function wake(){try{lock=await navigator.wakeLock?.request('screen')}catch{lock=null}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&run?.t0){wake();step()}});
function begin(segs,meta){audio();run={segs,meta,acc:0,t0:now(),i:-1,cd:-1};saveRun();wake();openRun()}
const saveRun=()=>LS.set('run',run&&{segs:run.segs,meta:run.meta,acc:run.acc,t0:run.t0});
function openRun(){$('rdial').innerHTML=`<svg viewBox="0 0 320 320">${rings(run.segs)}<circle id="rhand" r="7" fill="#fff"/><text id="rclock" x="160" y="188" text-anchor="middle" font-size="82" font-weight="800" fill="#fff" style="font-variant-numeric:tabular-nums"></text></svg>`;$('runner').hidden=false;document.body.style.overflow='hidden';clearInterval(tick);tick=setInterval(step,150);step()}
const startOf=i=>total(run.segs.slice(0,i));
function step(){
 if(!run)return;const p=pos(),T=total(run.segs);if(p>=T)return finish(T);
 let i=0,a=0;while(p>=a+run.segs[i].sec){a+=run.segs[i].sec;i++}
 const g=run.segs[i],left=Math.ceil(a+g.sec-p-.001),n=run.segs[i+1];
 if(i!==run.i){if(run.i>=0||p<1){beep(g.k==='brisk'||g.k==='test'?1040:700,.6);if(navigator.vibrate)try{navigator.vibrate(300)}catch{}}run.i=i;run.cd=-1}
 if(left<=3&&left!==run.cd&&run.t0){run.cd=left;beep(520,.12)}
 $('runner').className=g.k==='brisk'||g.k==='test'?'brisk':g.k==='rest'||!run.t0?'rest':'';
 $('rside').textContent=g.side?(g.side==='L'?'Left':'Right'):g.name;
 $('rclock').textContent=clock(left);
 const lab=(g.side?g.name:'')+(g.spm?(g.side?', ':'')+g.spm+' spm':'');$('rspm').lastChild.textContent=lab;$('rspm').firstChild.style.display=g.spm&&run.t0?'':'none';$('rspm').firstChild.style.animationDuration=60/(g.spm||50)+'s';
 $('rcue').textContent=g.cue;
 const nx=!n?'Last block':left<=15?'Next: '+[n.side&&(n.side!==g.side?'change to '+(n.side==='L'?'left':'right'):'same side'),n.name.toLowerCase()].filter(Boolean).join(', '):'';
 if($('rnext').textContent!==nx)$('rnext').textContent=nx;
 $('r-count').textContent=clock(Math.ceil(T-p))+' left';const [hx,hy]=pt(g.side==='R'?129:148,p/T*2*Math.PI).split(' ');$('rhand').setAttribute('cx',hx);$('rhand').setAttribute('cy',hy);$('rdial').querySelectorAll('[data-s]').forEach((e,k)=>e.style.opacity=k<i?.3:1);
 $('r-pause').textContent=run.t0?'Pause':'Resume';$('r-sound').textContent=sound?'Sound on':'Sound off';$('r-sound').setAttribute('aria-pressed',sound);
}
function jump(p){run.acc=Math.max(0,p);if(run.t0)run.t0=now();run.i=-1;saveRun();step()}
$('r-pause').onclick=()=>{audio();if(run.t0){run.acc=pos();run.t0=0;lock?.release?.().catch(()=>{})}else{run.t0=now();wake()}saveRun();step()};
$('r-skip').onclick=()=>jump(startOf(run.i+1));
$('r-back').onclick=()=>{const s=startOf(run.i);jump(pos()-s>3||!run.i?s:startOf(run.i-1))};
$('r-sound').onclick=()=>{sound=!sound;LS.set('sound',sound);audio();if(sound)beep(700,.2);step()};
$('r-end').onclick=()=>{const p=pos();if(p<60){stop();toast('Session closed. Nothing was logged.')}else finish(p)};
function stop(){clearInterval(tick);tick=null;run=null;saveRun();$('runner').hidden=true;document.body.style.overflow='';try{lock?.release?.()?.catch?.(()=>{})}catch{}lock=null}
function finish(p){const m=run.meta,done=p>=total(run.segs)-1;if(done){beep(700,.3);beep(880,.3,.3);beep(1040,.7,.6)}stop();
 if(m.type==='test'&&!done&&p<780){toast('Test stopped early. Nothing was logged.');return}
 openForm({...m,min:m.type==='test'?2:Math.round(p/60)},null,m.type==='test'?'test':'today')}

/* ---------- events ---------- */
$('wk-prev').onclick=()=>{sel.wk=Math.max(1,week()-1);sel.type=null;draw()};
$('wk-next').onclick=()=>{sel.wk=Math.min(28,week()+1);sel.type=null;draw()};
$('t-types').onclick=e=>{const b=e.target.closest('[data-type]');if(b){sel.type=b.dataset.type;draw();$('t-types').querySelector('[aria-pressed=true]').focus()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-wk]');if(b){sel.wk=+b.dataset.wk;sel.type=null;draw();show('today')}});
$('short').onclick=()=>{sel.short=!sel.short;draw()};
$('swap').onclick=()=>{sel.swap=!sel.swap;sel.type=sel.swap?'steady':'int';draw()};
$('t-log').onclick=()=>{const w=week(),t=sel.type;openForm(t==='test'?{type:'test',cp:nextCp(),side:S().testSide==='L'?'Left':'Right'}:{type:t,week:w,min:sel.short&&(t==='tech'||t==='steady')?SHORT:minsOf(w,t),side:'Both'})};
$('first').onclick=()=>{sel.first=other(sel.first||lastFirst());draw()};
$('start').onclick=()=>{const w=week(),f=sel.first||lastFirst();if(sel.type==='test')return $('x-start').click();begin(build(w,sel.type,sel.short,f),{type:sel.type,week:w,first:f,side:'Both'})};
$('x-side').onclick=()=>{const s=S();put('settings',{...s,testSide:other(s.testSide)})};
const nextCp=()=>{const r=testsOf();return (TESTS.find(([n])=>!r.some(x=>x.cp===n))||TESTS[3])[0]};
$('x-start').onclick=()=>begin(testSegs(),{type:'test',cp:nextCp(),side:S().testSide==='L'?'Left':'Right'});
$('x-add').onclick=()=>openForm({type:'test',cp:nextCp(),side:S().testSide==='L'?'Left':'Right'});
$('l-add').onclick=()=>openForm({type:'steady',side:'Both'});
const copy=async(t,m)=>{try{await navigator.clipboard.writeText(t);toast(m)}catch{toast('Your browser blocked copying. Try again from the page itself.')}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-edit],[data-del],[data-sheet]');if(!b)return;const{edit:ed,del,sheet}=b.dataset,id=ed||del||sheet,d=docs[id];if(!d)return;
 if(ed)openForm({...d},id);
 else if(del){put(id,null);toast('Entry deleted.','Undo',()=>put(id,d))}
 else copy([d.date,d.cp,S().code,'2-minute erg',d.dist,'m','Self',[d.side+' side',d.erg,d.notes].filter(Boolean).join('; ')].map(x=>String(x??'').replace(/[\t\n\r]+/g,' ')).join('\t'),'Row copied. Paste it in the Tests tab.')});
const COLS=['date','week','type','cp','min','dist','spm','rpe','pain','side','erg','notes'],HEAD=['Date','Week','Session','Checkpoint','Minutes','Distance (m)','Rate (spm)','Effort','Pain','Side','Perg setup','Notes'];
const rows=()=>logs().reverse().map(l=>COLS.map(k=>k==='type'?ALL[l.type]:l[k]??''));
const cell=v=>{v=String(v);if(/^[=+@-]/.test(v)&&isNaN(v))v="'"+v;return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
$('l-csv').onclick=()=>give('winter-perg-log.csv','\ufeff'+[HEAD,...rows()].map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv');
$('l-back').onclick=async()=>{if(await give(`winter-perg-backup-${ymd(new Date())}.json`,JSON.stringify({app:'winter-perg',v:1,docs},null,1),'application/json')){LS.set('backup',Date.now());LS.set('changed',0);sync()}};
$('l-rest').onclick=()=>$('l-file').click();
$('l-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const b=JSON.parse(await f.text());if(b.app!=='winter-perg'||!b.docs)throw 0;const old=docs,next={...LS.get('docs',docs)};let n=0;
  for(const [id,d] of Object.entries(b.docs)){if(id==='settings'||!/^[\w-]{1,40}$/.test(id)||id==='__proto__')continue;const c=clean(d);if(c){next[id]=c;n++}}
  const s=b.docs.settings;if(s&&!next.settings&&/^\d{4}-\d\d-\d\d$/.test(s.start))next.settings={...DEF,start:s.start,easy:+s.easy||50,race:+s.race||69,code:String(s.code||'').slice(0,8),erg:String(s.erg||'').slice(0,60),testSide:s.testSide==='R'?'R':'L',per:[2,3,4].includes(s.per)?s.per:4};
  docs=next;if(!LS.set('docs',docs)){docs=old;throw 0}draw();toast(n+' entries restored.','Undo',()=>{docs=old;LS.set('docs',docs);draw()});
 }catch{toast('That file is not a Winter Perg backup, or it could not be saved.')}};
$('tip-x').onclick=()=>{LS.set('tip',1);$('tip').hidden=true};
$('p-set').onsubmit=e=>{e.preventDefault();document.activeElement.blur();put('settings',{...S(),start:$('s-start').value,per:+$('s-per').value,easy:+$('s-easy').value,race:+$('s-race').value,code:$('s-code').value.trim(),erg:$('s-erg').value.trim()});sel.wk=null;draw();toast('Settings saved.')};
const ro=new ResizeObserver(()=>chart());ro.observe($('l-chartbox'));

/* ---------- boot ---------- */
route();draw();
const dr=LS.get('draft',null),rr=LS.get('run',null);
if(rr?.segs){run={...rr,i:-1,cd:-1};if(run.t0&&(now()-run.t0)/1000>total(run.segs)-run.acc+7200)stop();else openRun()}
else if(dr?.edit){edit=dr.edit;for(const k of FF)$('f-'+k).value=dr.v[k]??'';formMode();show('form')}
$('tip').hidden=!!LS.get('tip',0)||matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
