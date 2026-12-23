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
const TYPES={tech:'Technique',steady:'Easy steady',int:'Intervals',skill:'Drill review',recov:'Short easy'},ALL={...TYPES,other:'Other erg session',test:'2-minute test',sa:'Strength A',sb:'Strength B'};
const EX=STRENGTH.EX,DAY=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],isLift=t=>t==='sa'||t==='sb';
const TESTS=[['Familiarization','2027-01-04'],['Baseline','2027-01-11'],['Mid','2027-03-08'],['End','2027-04-19']];
const DEF={start:'2027-01-04',easy:50,race:69,code:'',erg:'',testSide:'L',per:4,d1:0,d2:3,home:true,unit:'lb'};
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
 if(typeof d.u==='string')o.u=d.u==='kg'?'kg':'lb';
 if(isLift(d.type)&&d.sets&&typeof d.sets==='object'){o.sets={};for(const k of Object.keys(EX)){const x=d.sets[k];if(!x||!Array.isArray(x.s))continue;const l=x.s.slice(0,12).filter(a=>Array.isArray(a)&&Number.isFinite(a[1])).map(a=>[Number.isFinite(a[0])?a[0]:0,a[1]]);if(l.length)o.sets[k]={s:l,hi:Number.isFinite(x.hi)?x.hi:0,...(x.hard?{hard:true}:{})}}}
 return o;
}

/* ---------- sessions ---------- */
let sel={wk:null,type:null,short:false,first:null,swap:false},page='today';
const today=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};
const curWeek=()=>Math.min(28,Math.max(1,Math.floor(days(parse(S().start),today())/7)+1));
const week=()=>sel.wk??curWeek(),wkDate=w=>addDays(parse(S().start),(w-1)*7);
const other=s=>s==='L'?'R':'L';
const testIn=w=>TESTS.find(([,d])=>{const k=days(wkDate(w),parse(d));return k>=0&&k<7});
/* Lays the week out around the two strength days. The hardest erg session goes as far from strength as it can,
   with a rest day after it. The guide sets one or two erg sessions; the short ones are added here. */
function sched(w,swap=false,trim=true){
 const s=S(),per=+s.per,A=+s.d1,B=+s.d2,light=LIGHT.includes(w),test=!!testIn(w),main=test?'test':ROUNDS[w]&&!swap?'int':'steady';
 const gap=d=>Math.min(...[A,B].map(x=>Math.min((d-x+7)%7,(x-d+7)%7))),open=[0,1,2,3,4,5,6].filter(d=>d!==A&&d!==B);
 const key=open.reduce((a,b)=>gap(b)>=gap(a)?b:a),next=[1,2,3,4,5].map(i=>(key+i)%7).find(d=>open.includes(d)),left=open.filter(d=>d!==key&&d!==next);
 if(test&&left.includes((key+6)%7))left.splice(left.indexOf((key+6)%7),1);
 const lastD=left.at(-1);
 let e=test?(per<3?[[left[0],'tech'],[key,'test']]:[[left[0],'tech'],[left[1],'recov'],[key,'test']])
  :per<3?[[left[0],'tech'],[key,main]]:light?[[left[0],'tech'],[lastD,'skill'],[key,'recov']]
  :per<4||w<=RAMP?[[left[0],'tech'],[lastD,'skill'],[key,main]]:[[left[0],'tech'],[left[1],'recov'],[lastD,'skill'],[key,main]];
 if(trim&&w===curWeek()&&cutting())e=e.filter(([,t])=>!['recov','skill'].includes(t)||doneIn(w,t));
 return [...e,[A,'sa'],[B,'sb']].sort((a,b)=>a[0]-b[0]);
}
const minsOf=(w,t)=>t==='int'?13+3*ROUNDS[w]:t==='skill'||t==='recov'?SHORT:t==='test'?16:MIN[w-1];
const weekMin=(w,swap)=>sched(w,swap).reduce((n,[,t])=>n+(isLift(t)?0:minsOf(w,t)),0);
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
const early=d=>d<S().start; // practice before week 1 does not tick off the plan
const doneIn=(w,t)=>logs().some(l=>l.week===w&&l.type===t&&!early(l.date));

/* ---------- load and pain: session load is minutes x effort ---------- */
const wkOf=d=>Math.floor(days(parse(S().start),parse(d))/7)+1;
function loads(){const m={};for(const l of logs()){const w=wkOf(l.date),o=m[w]??={erg:0,lift:0,n:0,miss:0};o.n++;const min=l.type==='test'?16:+l.min||0;if(l.rpe==null)o.miss++;else o[isLift(l.type)?'lift':'erg']+=min*l.rpe}return m}
function warning(){
 const t=today(),sore=logs().filter(l=>l.pain>=4&&days(parse(l.date),t)<7&&days(parse(l.date),t)>=0).length;
 if(sore>1)return `You logged pain of 4 or more in ${sore} sessions this past week.`;
 const m=loads(),w=wkOf(ymd(t)),sum=o=>o.erg+o.lift,ref=[];for(let k=w-1;k>w-7&&ref.length<3;k--)if(m[k]&&m[k].n>2&&!m[k].miss&&!LIGHT.includes(k))ref.push(sum(m[k]));
 if(!ref.length||!m[w])return '';const avg=ref.reduce((a,b)=>a+b)/ref.length;
 return avg>0&&sum(m[w])>avg*4/3?`This week's training load is already ${Math.round((sum(m[w])/avg-1)*100)}% above your recent weeks.`:'';
}
const cutting=()=>LS.get('keep',0)!==wkOf(ymd(today()))&&!!warning();

/* ---------- strength history ---------- */
const conv=(v,from,to)=>from===to||!v?v:to==='kg'?Math.round(v/2.2046*2)/2:Math.round(v*2.2046);
const past=(k,skip)=>logs().filter(l=>l.id!==skip&&l.sets?.[k]).map(l=>({date:l.date,light:LIGHT.includes(l.week),pain:l.pain,hard:l.sets[k].hard,hi:l.sets[k].hi,sets:l.sets[k].s.map(([a,b])=>[conv(a,l.u||'lb',S().unit),b])}));
const setText=(k,l,u)=>{const x=EX[k],un=x.kind==='time'?' s':'';const w=[...new Set(l.map(a=>a[0]||0))];return w.length===1?(w[0]?`${w[0]} ${u} × `:'')+l.map(a=>a[1]+un).join(', '):l.map(a=>(a[0]?`${a[0]} ${u} × `:'')+a[1]+un).join(', ')};
const goal=p=>`${p.sets} × ${p.lo===p.hi?p.hi:p.lo+' to '+p.hi}${EX[p.k].kind==='time'?' s':''}`;
const liftPlan=(w,t,skip)=>STRENGTH.list(w,t,S().home).map(k=>STRENGTH.plan(k,w,past(k,skip)));

/* ---------- drawing ---------- */
const pt=(r,a)=>[(160+r*Math.sin(a)).toFixed(2),(160-r*Math.cos(a)).toFixed(2)].join(' ');
const arc=(r,a,b)=>`M${pt(r,a)}A${r} ${r} 0 ${b-a>Math.PI?1:0} 1 ${pt(r,b)}`;
const tone=g=>g.k==='brisk'||g.k==='test'?'var(--red)':g.k==='drill'?'var(--ink)':/Warm|Cool|Build|Note|^Easy$/.test(g.name)?'var(--pale)':'var(--steel)';
function rings(segs){
 const T=total(segs),gap=.012;let t=0,o='';
 for(const g of segs){const a=t/T*2*Math.PI+gap,b=(t+g.sec)/T*2*Math.PI-gap,r=g.side==='R'?129:148;t+=g.sec;if(g.side&&b>a)o+=`<path data-s="1" d="${arc(r,a,b)}" stroke="${tone(g)}" stroke-width="15" fill="none"/>`;else o+='<path data-s="1"/>'}
 return `<circle cx="160" cy="160" r="159" fill="var(--back,none)"/><circle cx="160" cy="160" r="148" fill="none" stroke="var(--line)" stroke-width="1"/><circle cx="160" cy="160" r="129" fill="none" stroke="var(--line)" stroke-width="1"/>`+o;
}
function wheel(segs,big,small){
 const blades=Array.from({length:18},(_,i)=>`<path transform="rotate(${i*20} 160 160)" d="M160 104C168 88 171 72 166 55L178 57C184 76 180 94 169 106Z" fill="#8f0f19"/><path transform="rotate(${i*20} 160 160)" d="M160 104C168 88 171 72 166 55" fill="none" stroke="#f0606a" stroke-width="1.6"/>`).join('');
 return `<svg viewBox="0 0 320 320" role="img" aria-label="${small} session alternating left and right sides"><defs><linearGradient id="gw" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#ee3a46"/><stop offset="1" stop-color="#b81622"/></linearGradient></defs>${rings(segs)}<circle cx="160" cy="164" r="111" fill="#0002"/><circle cx="160" cy="160" r="111" fill="url(#gw)"/>${blades}<circle cx="160" cy="160" r="107" fill="none" stroke="#ff8a92" stroke-width="1.5" opacity=".7"/><circle cx="160" cy="163" r="60" fill="#0003"/><circle cx="160" cy="160" r="58" fill="var(--cap)"/><text x="160" y="172" text-anchor="middle" font-size="54" font-weight="780" fill="var(--ink)">${big}</text><text x="160" y="193" text-anchor="middle" font-size="15" font-weight="600" fill="var(--dim)">minutes</text></svg>`;
}
function plate(ps){
 const n=ps.reduce((a,p)=>a+p.sets,0),gap=.014,space=.05,unit=(2*Math.PI-space*ps.length)/n;let a=0,o='';
 ps.forEach((p,i)=>{for(let j=0;j<p.sets;j++){o+=`<path d="${arc(140,a+gap,a+unit-gap)}" stroke="${EX[p.k].quick?'var(--red)':i%2?'var(--steel)':'var(--ink)'}" stroke-width="24" fill="none"/>`;a+=unit}a+=space});
 return `<svg viewBox="0 0 320 320" role="img" aria-label="${n} sets across ${ps.length} exercises"><defs><linearGradient id="gp" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#66788a"/><stop offset="1" stop-color="#2a3846"/></linearGradient></defs><circle cx="160" cy="160" r="159" fill="var(--back,none)"/>${o}<circle cx="160" cy="164" r="112" fill="#0002"/><circle cx="160" cy="160" r="112" fill="url(#gp)"/><circle cx="160" cy="160" r="105" fill="none" stroke="#727b89" stroke-width="1.5"/><circle cx="160" cy="160" r="86" fill="none" stroke="#d51f2c" stroke-width="13"/><circle cx="160" cy="160" r="74" fill="none" stroke="#1a1d22" stroke-width="2"/><circle cx="160" cy="163" r="60" fill="#0004"/><circle cx="160" cy="160" r="58" fill="var(--cap)"/><text x="160" y="172" text-anchor="middle" font-size="54" font-weight="780" fill="var(--ink)">${n}</text><text x="160" y="193" text-anchor="middle" font-size="15" font-weight="600" fill="var(--dim)">sets</text></svg>`;
}
/* The lake behind the dial. Ice covers the far water in week 1 and is gone by week 25. */
function lake(w,red){
 const left=Math.max(0,1-(w-1)/24),H=Math.round(74*left);let ice='';
 if(H>3){let d=`M0 0H900V${H*.7}`;for(let x=900,i=0;x>0;i++){const k=34+(i*47+w*13)%58,y=H-Math.min(H*.35,13)*(1+Math.sin(i*2.3+w))/2;d+=`L${x-k*.8} ${y.toFixed(1)}L${x-k} ${(y-Math.min(H*.1,4)*Math.cos(i*1.7)).toFixed(1)}`;x-=k}ice=`<path d="${d}Z" fill="#dce9f1" opacity=".78"/>`}
 for(let i=0;i<(left?12:0);i++){const x=40+(i*271+w*37)%820,y=H+8+(i*29)%44,r=(9+(i*13)%20)*(.35+left*.65);ice+=`<path d="M${x-r} ${y}L${x-r*.5} ${y-r*.2}L${x+r*.7} ${y-r*.17}L${x+r} ${y+r*.05}L${x+r*.3} ${y+r*.22}L${x-r*.6} ${y+r*.18}Z" fill="#dce9f1" opacity=".7"/>`}
 const glint=Array.from({length:9},(_,i)=>`<path d="M${450-(96-i*8)+(i%2?9:-7)} ${88+i*13}h${2*(96-i*8)-(i%3)*18}" stroke="${red?'#f0525d':'#c3d3df'}" stroke-width="${4.5-i*.3}" stroke-linecap="round" opacity="${(.5-i*.045).toFixed(2)}"/>`).join('');
 return `<svg viewBox="0 -40 900 260" width="900" height="260"><path d="M0 0V-9Q60 -20 130 -13T270 -17T400 -8T540 -15T690 -10T820 -21L900 -12V0Z" fill="var(--shore)"/>${ice}${glint}</svg>`;
}
const ICO={lift:'<path d="M3 9.5v5M6.2 6.5v11M17.8 6.5v11M21 9.5v5M6.2 12h11.6"/>',erg:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3.5v5.900M20.500 12h-5.900M12 20.500v-5.900M3.500 12h5.900"/>',short:'<circle cx="12" cy="12" r="5.500"/><circle cx="12" cy="12" r="1.200"/>',test:'<circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500V9M9.500 2.500h5M12 2.500v3.500"/>',done:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',rest:'<path d="M9 12h6"/>'};
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`,icoOf=t=>isLift(t)?'lift':t==='test'?'test':t==='skill'||t==='recov'?'short':'erg';
const strip=(w,plan,tap=true)=>DAY.map((d,i)=>{const x=plan.find(p=>p[0]===i);if(!x)return `<span class="off"><small>${d}</small>${ico('rest')}</span>`;const t=x[1],ok=doneIn(w,t),c=(ok?'ok ':'')+(t==='int'||t==='test'?'hard':''),in_=`<small>${d}</small>${ico(ok?'done':icoOf(t))}`,lab=`${d}, ${ALL[t]}${ok?', done':''}`;return tap?`<button data-type="${t}" class="${c}" aria-pressed="${t===sel.type}" aria-label="${lab}">${in_}</button>`:`<span class="${c}" role="img" aria-label="${lab}">${in_}</span>`}).join('');
function draw(){
 const s=S(),w=week(),plan=sched(w,sel.swap),types=plan.map(x=>x[1]),wkLogs=logs().filter(l=>l.week===w);
 if(!types.includes(sel.type)){const d=(today().getDay()+6)%7,t=w===curWeek()&&days(parse(s.start),today())>=0&&plan.find(x=>x[0]===d&&!doneIn(w,x[1]));sel.type=t?t[1]:types.find(t=>!doneIn(w,t))||types[0]}
 const lift=isLift(sel.type),ergN=types.filter(t=>!isLift(t)).length;
 const first=sel.first||lastFirst(),segs=build(w,lift?'recov':sel.type,sel.short,first),T=total(segs),st=wkDate(w),before=days(today(),parse(s.start));
 $('t-title').textContent='Week '+w+(LIGHT.includes(w)?', lighter':'');
 $('t-sub').textContent=nice(st)+' to '+nice(addDays(st,6))+(before>0?'. Week 1 starts in '+before+' day'+(before>1?'s':''):'');
 {const d=types.filter(t=>doneIn(w,t)).length;$('t-prog').textContent=d?`${d} of ${plan.length} sessions done`:`${ergN} erg and 2 strength sessions`}
 $('wk-prev').disabled=w<2;$('wk-next').disabled=w>27;
 $('t-types').innerHTML=strip(w,plan);
 $('t-name').textContent=ALL[sel.type];
 const ps=lift?liftPlan(w,sel.type):null;
 {const ph=w>24?4:w>16?3:w>8?2:1;document.body.dataset.ph=ph;document.querySelector('meta[name=theme-color]').content=['#0b1a2b','#10253b','#123350','#154563'][ph-1];$('lake').innerHTML=lake(w,!lift)}
 $('dial').innerHTML=lift?plate(ps):wheel(segs,Math.round(T/60),clock(T));$('t-cap').textContent=lift?'On the dial, each block is one set, in order.':'On the dial, the outer ring is left and the inner ring is right.';
 {const m=w===curWeek()?warning():'',kept=LS.get('keep',0)===w;$('warn').hidden=!m;$('warn-t').textContent=m+(kept?' You chose to keep the short erg sessions.':+s.per>2?' The short erg sessions are off this week\'s plan. Keep strength light, and use the bike if you are sore.':' Keep strength light, and use the bike if you are sore.');$('warn-x').hidden=kept||+s.per<3;if(m)$('t-prog').textContent+='. Load warning below'}
 $('start').textContent='Start '+(sel.type==='test'?'2-minute test':lift?'strength '+(sel.type==='sa'?'A':'B'):TYPES[sel.type].toLowerCase());
 $('short').hidden=!['tech','steady'].includes(sel.type);$('swap').hidden=!ROUNDS[w]||!['int','steady'].includes(sel.type)||!!testIn(w);$('swap').textContent=sel.swap?'Do intervals instead':'Do easy steady instead';$('first').hidden=lift||sel.type==='test';$('place').hidden=!lift;$('place').textContent='Place: '+(s.home?'home':'gym');$('short').setAttribute('aria-pressed',sel.short);
 $('first').textContent='First side: '+(first==='L'?'left':'right');
 $('t-cue').textContent=lift?'Leave clean reps in reserve':WK[w-1][0];
 const groups=[];segs.forEach(g=>{const l=groups.at(-1),n=sel.type==='int'&&/Brisk|^Easy$/.test(g.name)?'rounds':g.name;if(l&&l.n===n){l.sec+=g.sec;l.c++}else groups.push({n,g,sec:g.sec,c:1})});
 $('t-steps').innerHTML=lift?ps.map((p,i)=>{const x=EX[p.k],l=past(p.k)[0];return `<li class="lift"><i class="${x.quick?'brisk':i%2?'':'drill'}"></i><b>${goal(p)}</b><div><h3>${esc(x.name)}</h3><p class="dim">${esc(x.cue)}.${x.side?' Each side.':''}${l?' Last: '+esc(setText(p.k,l.sets,s.unit))+'.':''}</p>${p.ready?'<p class="up">Ready to progress</p>':''}</div></li>`}).join(''):groups.map(({n,g,sec,c})=>{let h,p;
  if(n==='rounds'){h=ROUNDS[w]+' rounds: 1 minute brisk, 2 minutes easy';p=`Brisk is effort 6 to 7 at about ${s.race-UNDER[w]} spm. If effort goes past 7, lower the rate. No sprinting.`}
  else if(g.k==='drill'){h=n;p=g.cue+' Change sides every minute. Adapted for the erg from Card '+DR[WK[sel.type==='skill'&&w>1?w-2:w-1][1]][1]+'.'}
  else if(n==='Easy paddling'){h=n;p=`${sel.type==='recov'?'Very light, effort 2 to 3. ':''}You can talk in full sentences, at about ${g.spm} spm. Change sides every ${clock(g.sec)}.`}
  else if(n==='Rest'||n==='Test'){h=n;p=g.cue+'.'}
  else{h=n;p=g.spm?`About ${g.spm} spm`+(sel.type==='test'?'.':', half on each side.'):g.cue+'.'}
  const c1=n==='rounds'?'brisk':g.k==='drill'?'drill':n==='Easy paddling'?'':'soft';return `<li><i class="${c1}"></i><b>${clock(sec)}</b><div><h3>${esc(h)}</h3><p class="dim">${esc(p)}</p></div></li>`}).join('');
 $('t-note').textContent=lift?(w>16?'The quick work in this block needs your week 16 coach review first. ':'')+(LIGHT.includes(w)?'Lighter week: easier loads, and complete your coach review in the hub. ':'')+'Stop an exercise if it hurts or your movement changes, and save a concern for your coach. Tick the session off in the hub too.':sel.type==='int'?'Only after your week 16 coach review in the hub. Do this at most once a week, and at least a day away from strength work.'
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
 const all=logs(),erg=all.filter(l=>l.type!=='test'&&!isLift(l.type)),mins=erg.reduce((t,l)=>t+(+l.min||0),0);
 const last=erg.find(l=>l.dist>0&&l.min>0);
 $('l-stats').innerHTML=[[Math.round(mins),'erg minutes'],[all.filter(l=>isLift(l.type)).length,'strength sessions'],...(last?[[clock(last.min*30000/last.dist),'last pace per 500 m']]:[])].map(([a,b])=>`<div><dt>${b}</dt><dd>${a}</dd></div>`).join('');
 const entry=l=>`<div class="card"><h3>${esc(l.type==='test'?'2-minute test, '+l.cp:ALL[l.type]||'Session')}</h3><p>${esc([long(parse(l.date)),l.week&&'week '+l.week].filter(Boolean).join(', '))}</p><p class="dim">${esc([l.min&&l.type!=='test'&&l.min+' min',l.dist&&l.dist+' m',l.spm&&l.spm+' spm',l.watts&&l.watts+' W',l.rpe!=null&&'effort '+l.rpe,l.pain>0&&'pain '+l.pain,l.erg].filter(Boolean).join(', '))}</p>${l.sets?'<ul class="sets">'+Object.entries(l.sets).map(([k,x])=>`<li><b>${esc(EX[k].name)}</b> ${esc(setText(k,x.s,l.u||'lb'))}${x.hard?', too hard':''}</li>`).join('')+'</ul>':''}${l.notes?`<p>${esc(l.notes)}</p>`:''}<div><button class="link" data-edit="${esc(l.id)}">Edit</button><button class="link" data-del="${esc(l.id)}">Delete</button></div></div>`;
 const was=new Map([...$('l-list').querySelectorAll('details')].map(d=>[d.dataset.w,d.open])),grp=new Map();for(const l of all){const k=wkOf(l.date);grp.has(k)?grp.get(k).push(l):grp.set(k,[l])}
 $('l-list').innerHTML=!all.length?'<p class="note">Finish a guided session or add one by hand, and it shows here.</p>':[...grp].map(([k,ls],i)=>`<details data-w="${k}"${was.get(String(k))??i<1?' open':''}><summary><b>${k>0&&k<29?'Week '+k:'Week of '+nice(wkDate(k))}</b><span class="dim">${ls.length} session${ls.length>1?'s':''}, ${Math.round(ls.reduce((n,l)=>n+(l.type==='test'?16:+l.min||0),0))} min</span></summary>${ls.map(entry).join('')}</details>`).join('');
 $('l-csv').hidden=$('l-back').hidden=!all.length;chart();
}
function plot(svg,q,fmt=n=>n.toFixed(0)){ // q: [{v,date}]
 const W=svg.clientWidth;svg.style.display=q.length>1?'':'none';if(q.length<2||!W)return;
 const v=q.map(a=>a.v),lo=Math.min(...v),hi=Math.max(...v),r=(hi-lo)||1,x=i=>30+i*(W-66)/(q.length-1),y=n=>hi===lo?100:160-(n-lo)/r*120;
 svg.innerHTML=`<polyline points="${v.map((n,i)=>x(i)+','+y(n)).join(' ')}" fill="none" stroke="var(--steel)" stroke-width="3" stroke-linejoin="round"/>`+v.map((n,i)=>`<circle cx="${x(i)}" cy="${y(n)}" r="6" fill="${i===v.length-1?'var(--red)':'var(--steel)'}"/>`+(i===0||i===v.length-1?`<text x="${x(i)}" y="${y(n)-12}" text-anchor="middle">${fmt(n)}</text><text x="${x(i)}" y="190" text-anchor="${i?'end':'start'}">${nice(parse(q[i].date))}</text>`:'')).join('');
}
function chart(){
 const p=logs().filter(l=>l.type==='steady'&&l.dist>0&&l.min>0).reverse(),key=l=>(l.erg||'').trim().toLowerCase(),q=p.filter(l=>key(l)===key(p.at(-1)));
 $('l-chartnote').textContent=q.length>1?`Metres per minute in easy steady sessions${q[0].erg?' on '+q[0].erg:''}. Look for more metres at the same effort.`:'After two easy steady sessions with a distance on the same setting, your trend shows here.';
 plot($('l-chart'),q.map(l=>({v:l.dist/l.min,date:l.date})));
 // lifts
 const u=S().unit,have=Object.keys(EX).filter(k=>past(k).length),sl=$('l-lift');sl.closest('label').hidden=!have.length;
 const cur=have.includes(sl.value)?sl.value:have[0];if(sl.dataset.k!==have.join()){sl.innerHTML=have.map(k=>`<option value="${k}">${EX[k].name}</option>`).join('');sl.dataset.k=have.join()}if(cur)sl.value=cur;
 const h=cur?past(cur).reverse():[],wt=h.some(a=>a.sets.some(b=>b[0]>0)),val=a=>Math.max(...a.sets.map(b=>wt?b[0]:b[1]));
 $('l-liftnote').textContent=!have.length?'Your lifts show here after your first strength session.':h.length<2?`${EX[cur].name}: ${setText(cur,h[0].sets,u)}. Log it once more to see a trend.`:`${wt?'Heaviest set in '+u:EX[cur].kind==='time'?'Longest set in seconds':'Most reps in a set'} for ${EX[cur].name.toLowerCase()}.`;
 plot($('l-liftchart'),h.map(a=>({v:val(a),date:a.date})),n=>String(n));
 // weekly load
 const m=loads(),c=wkOf(ymd(today())),ks=Object.keys(m).map(Number).filter(k=>k<=c).sort((a,b)=>a-b).slice(-8),max=Math.max(1,...ks.map(k=>m[k].erg+m[k].lift)),miss=ks.reduce((n,k)=>n+m[k].miss,0);
 $('l-load').innerHTML=ks.map(k=>`<div><span>${k>0&&k<29?'Week '+k:nice(wkDate(k))}</span><span class="lb"><i style="width:${m[k].erg/max*100}%"></i><i class="s" style="width:${m[k].lift/max*100}%"></i></span><b>${Math.round(m[k].erg+m[k].lift)}</b></div>`).join('');
 $('l-loadnote').textContent=!ks.length?'Minutes times effort, added up each week. It shows once you log a session with an effort score.':'Minutes times effort. Red is erg, dark is strength.'+(miss?` ${miss} session${miss>1?'s have':' has'} no effort score, so ${miss>1?'they are':'it is'} not counted.`:'');
}
function drawPlan(){
 const PH={1:'Foundation',9:'Build strength',17:'Strength into power',25:'Ready for water'},cw=curWeek();
 $('p-chart').innerHTML=MIN.map((m,i)=>`<button data-wk="${i+1}" class="${LIGHT.includes(i+1)?'l ':''}${i+1===cw?'now':''}" aria-label="Week ${i+1}, ${weekMin(i+1)} minutes">${sched(i+1).some(x=>x[1]==='int')?`<i class="r" style="height:${minsOf(i+1,'int')*1.4}px"></i>`:''}<i style="height:${(weekMin(i+1)-(sched(i+1).some(x=>x[1]==='int')?minsOf(i+1,'int'):0))*1.4}px"></i></button>`).join('');
 $('p-weeks').innerHTML=MIN.map((m,i)=>{const w=i+1,st=wkDate(w),t=testIn(w);
  return (PH[w]?`<h2>${PH[w]}</h2>`:'')+`<button class="wk${w===cw?' now':''}" data-wk="${w}"><span><b>Week ${w}</b><span class="dim">${nice(st)}</span></span><span>${esc(WK[i][0])}<span class="dim">${esc(DR[WK[i][1]][0])}</span>${t?`<em>${t[0]} test</em>`:''}</span><span class="num"><b>${weekMin(w)} min</b><span class="dim">${LIGHT.includes(w)?'lighter':sched(w).length-2+' erg'}</span></span></button>`}).join('');
 if(!$('p-set').contains(document.activeElement)){const s=S();for(const k of['start','per','easy','race','code','erg','d1','d2','unit'])$('s-'+k).value=s[k];$('s-home').value=s.home?'home':'gym'}
}

/* ---------- pages ---------- */
function show(p,push=true){page=p;for(const v of['today','test','log','plan','form','lift','done'])$('v-'+v).hidden=v!==p;document.body.classList.toggle('lifting',p==='lift');document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));if(push&&p!=='form'&&p!=='lift'&&p!=='done'&&location.hash!=='#'+p)location.hash=p;scrollTo(0,0);if(p==='log')chart()}
const route=()=>{if(L&&page==='lift')return;const h=location.hash.slice(1);show(['today','test','log','plan'].includes(h)?h:'today',false)};
addEventListener('hashchange',route);
// The address does not change when a form or the done screen covers a page, so the tabs handle their own taps.
document.querySelector('nav').onclick=e=>{const l=e.target.closest('a');if(!l)return;e.preventDefault();const lost=page==='form'&&edit;show(l.hash.slice(1));if(lost)toast('That entry is not saved yet.','Go back',()=>{if(edit)show('form')})};
let toastT;function toast(m,label,fn){const t=$('toast');t.hidden=false;t.firstChild.textContent=m;const b=t.lastChild;b.hidden=!label;b.textContent=label||'';b.onclick=()=>{t.hidden=true;fn?.()};clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,8000)}

/* ---------- log form ---------- */
const WORD={rpe:['Rest','Very easy','Easy','Moderate','Somewhat hard','Hard','Hard','Very hard','Very hard','Very hard','Maximal'],pain:['None','Mild','Mild','Mild','Moderate','Moderate','Moderate','Severe','Severe','Severe','Severe']};
function scale(k){const v=$('f-'+k).value,w=$('f-'+k+'-w');w.textContent=v===''?w.dataset.none:v+', '+WORD[k][Math.round(+v)].toLowerCase();$('f-'+k+'-b').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',v!==''&&Math.round(+v)===i))}
for(const k of['rpe','pain']){$('f-'+k+'-b').innerHTML=WORD[k].map((w,i)=>`<button type="button" data-n="${i}" aria-label="${i}, ${w}">${i}</button>`).join('');$('f-'+k+'-b').onclick=e=>{const b=e.target.closest('button');if(!b)return;const f=$('f-'+k);f.value=f.value===b.dataset.n?'':b.dataset.n;scale(k);LS.set('draft',{edit,v:vals()})}}
let edit=null;const FF=['date','type','cp','min','dist','spm','rpe','pain','side','erg','notes'];
let L=LS.get('lift',null);
$('f-type').innerHTML=Object.entries({...TYPES,other:ALL.other}).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
function openForm(d,id=null,from=page){
 edit={id,base:d,from:from==='form'?'log':from,isTest:d.type==='test'};
 const s=S(),v={date:ymd(new Date()),erg:s.erg,...d};
 for(const k of FF)$('f-'+k).value=v[k]??(k==='side'?'Both':k==='type'?'other':k==='cp'?'Baseline':'');
 formMode();LS.set('draft',{edit,v:vals()});show('form');
}
function formMode(){scale('rpe');scale('pain');const t=edit.isTest,s=isLift(edit.base.type);$('f-title').textContent=edit.id?'Edit entry':t?'Test result':'How did it go?';$('f-sub').textContent=t?'Distance in 2 minutes is the number that counts.':edit.base.week?`Week ${edit.base.week}, ${ALL[edit.base.type]||''}`:'Add an erg session.';$('f-typebox').hidden=$('f-minbox').hidden=t;$('f-cpbox').hidden=!t;$('f-dist').required=t;$('f-min').required=!t;
 if(s){$('f-title').textContent=edit.id?'Edit entry':'Strength done';$('f-typebox').hidden=true}for(const k of['dist','spm','side','erg'])$('f-'+k).closest('label').hidden=s;$('f-hint').hidden=s;$('f-sets').hidden=!s}
const vals=()=>Object.fromEntries(FF.map(k=>[k,$('f-'+k).value]));
$('form').oninput=()=>LS.set('draft',{edit,v:vals()});
$('form').onsubmit=e=>{e.preventDefault();
 const v=vals(),d={...edit.base,date:v.date,side:v.side,erg:v.erg.trim(),notes:v.notes.trim(),at:edit.base.at||Date.now()};delete d.id;
 for(const k of['min','dist','spm','rpe','pain'])d[k]=v[k]===''?null:+v[k];
 if(isLift(edit.base.type)){delete d.side;delete d.erg}
 if(edit.isTest){d.type='test';d.cp=v.cp;d.min=2;d.first=null}else if(!isLift(edit.base.type))d.type=v.type;
 if(!d.week){const w=Math.floor(days(parse(S().start),parse(v.date))/7)+1;d.week=w>=1&&w<=28?w:null}
 if(early(d.date))d.week=null;
 const back=edit.from,fresh=!edit.id&&back==='today'&&d.type!=='test',id=edit.id||'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),kept=put(id,d);
 if(d.erg&&!S().erg)put('settings',{...S(),erg:d.erg});
 LS.set('draft',null);edit=null;sel.type=null;sel.first=null;draw();if(fresh&&kept)return drawDone(id);show(d.type==='test'?'test':back==='today'?'log':back);
 toast(d.pain>=4?'Saved. With pain at '+d.pain+', drop the short sessions this week, use the bike next time and save a concern for your coach in the hub.':d.type==='test'?'Test saved.':isLift(d.type)?'Saved. Tick '+ALL[d.type]+' off in the hub too.':'Saved. Log '+(d.min||'')+' minutes in the hub too.')};
function drawDone(id){
 const d=docs[id],w=d.week,lift=isLift(d.type),plan=w?sched(w):[],n=plan.filter(x=>doneIn(w,x[1])).length,all=n===plan.length,u=S().unit;
 $('d-sub').textContent=[ALL[d.type],w?'week '+w:early(d.date)&&'practice'].filter(Boolean).join(', ');$('d-title').textContent=w&&all?'Week '+w+' done':'Session done';
 const sets=lift?Object.values(d.sets||{}).reduce((t,x)=>t+x.s.length,0):0;
 $('d-stats').innerHTML=[[d.min&&Math.round(d.min),'minutes'],[sets,sets===1?'set':'sets'],[d.dist,'metres'],[d.dist&&d.min&&clock(d.min*30000/d.dist),'per 500 m'],[d.rpe==null?0:String(d.rpe),'effort']].filter(x=>x[0]).slice(0,4).map(([a,b])=>`<div><dt>${b}</dt><dd>${esc(a)}</dd></div>`).join('');
 $('d-week').innerHTML=w?strip(w,plan,false):'';$('d-week').hidden=!w;$('d-prog').textContent=w?`${n} of ${plan.length} sessions done this week`:early(d.date)?`Practice does not count toward the plan. Week 1 starts ${long(parse(S().start))}.`:'';$('d-hub').hidden=!w;
 $('d-warn').hidden=!(d.pain>=4);$('d-warn').textContent=`You logged pain at ${d.pain}. Drop the short sessions this week, use the bike next time and save a concern for your coach in the hub.`;
 const top=l=>Math.max(0,...l.map(s=>s[0]||0)),best=lift?Object.entries(d.sets||{}).flatMap(([k,x])=>{const old=past(k,id).filter(o=>o.date<=d.date),me=top(x.s);return old.length&&me>0&&me>Math.max(...old.map(o=>top(o.sets)))?[`${EX[k].name} ${me} ${u}`]:[]}):[];
 $('d-best').hidden=!best.length;$('d-best').textContent='Heaviest so far: '+best.join(', ')+'.';
 const di=(today().getDay()+6)%7,todo=plan.filter(x=>!doneIn(w,x[1])),nx=w===curWeek()?todo.find(x=>x[0]>=di)||todo[0]:todo[0],nw=w&&!nx&&w<28?sched(w+1)[0]:null,LD=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
 $('d-nexth').parentNode.hidden=!(nx||nw);$('d-nexth').textContent=nx?'Next: '+ALL[nx[1]]:nw?'Next week: '+ALL[nw[1]]:'';
 $('d-next').textContent=nx?(w===curWeek()&&nx[0]<di?`Planned for ${LD[nx[0]]}. Do it when you have the time, or let it go.`:`Planned for ${LD[nx[0]]}.`):nw?`Planned for ${LD[nw[0]]}.`:'';
 $('d-hub').textContent=lift?`Tick ${ALL[d.type]} off in the hub too.`:`Log ${d.min||'your'} minutes in the hub too.`;
 show('done');
}
$('d-ok').onclick=()=>show('today');$('d-log').onclick=()=>show('log');
$('f-cancel').onclick=()=>{const b=edit?.from||'log';LS.set('draft',null);edit=null;show(b)};

/* ---------- timer ---------- */
let run=null,tick=null,ac=null,lock=null,sound=LS.get('snd',LS.get('sound',true)?'voice':'off');
const SND={voice:'Voice on',beep:'Beeps only',off:'Sound off'},nextSnd=()=>{sound={voice:'beep',beep:'off',off:'voice'}[sound];LS.set('snd',sound);audio();if(sound==='voice')say('Voice on');else if(sound==='beep')beep(700,.2)};
function say(t){if(sound!=='voice'||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-CA';u.rate=1.05;speechSynthesis.speak(u)}catch{}}
const hush=()=>{try{window.speechSynthesis?.cancel()}catch{}};
const now=()=>Date.now(),pos=()=>run.acc+(run.t0?(now()-run.t0)/1000:0);
function beep(f,len,at=0,vol=.35){if(sound==='off'||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len)}
function audio(){try{ac??=new (window.AudioContext||webkitAudioContext)();ac.resume()}catch{}}
const buzz=()=>{try{navigator.vibrate?.(300)}catch{}};
async function wake(){try{lock=await navigator.wakeLock?.request('screen')}catch{lock=null}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;ac?.resume?.().catch(()=>{});if(run?.t0){wake();step()}else if(L&&!L.quick)wake()});
function begin(segs,meta){audio();run={segs,meta,acc:0,t0:now(),i:-1,cd:-1};saveRun();wake();openRun()}
const saveRun=()=>LS.set('run',run&&{segs:run.segs,meta:run.meta,acc:run.acc,t0:run.t0});
function openRun(){$('rdial').innerHTML=`<svg viewBox="0 0 320 320">${rings(run.segs)}<circle id="rhand" r="7" fill="#fff"/><text id="rclock" x="160" y="188" text-anchor="middle" font-size="82" font-weight="800" fill="#fff" style="font-variant-numeric:tabular-nums"></text></svg>`;$('runner').hidden=false;document.body.style.overflow='hidden';clearInterval(tick);tick=setInterval(step,150);step()}
const startOf=i=>total(run.segs.slice(0,i));
function step(){
 if(!run)return;const p=pos(),T=total(run.segs);if(p>=T)return finish(T);
 let i=0,a=0;while(p>=a+run.segs[i].sec){a+=run.segs[i].sec;i++}
 const g=run.segs[i],left=Math.ceil(a+g.sec-p-.001),n=run.segs[i+1];
 if(i!==run.i){if(run.i>=0||p<1){beep(g.k==='brisk'||g.k==='test'?1040:700,.6);buzz();const o=run.segs[i-1];say((g.side&&g.side!==o?.side?(g.side==='L'?'Left side. ':'Right side. '):'')+(g.name===o?.name?'':g.name+'. ')+(g.spm&&g.spm!==o?.spm?g.spm+' strokes a minute.':''))}run.i=i;run.cd=-1;run.told=left<12}
 if(left<=10&&!run.told&&n&&run.t0){run.told=true;if(n.side&&g.side&&n.side!==g.side)say('Change to '+(n.side==='L'?'left':'right')+' in ten.');else if(n.k!==g.k)say(n.name+' in ten.')}
 if(left<=3&&left!==run.cd&&run.t0){run.cd=left;beep(520,.12)}
 $('runner').className=(g.k==='brisk'||g.k==='test'?'brisk ':'')+(g.side||'');
 $('rside').textContent=g.side?(g.side==='L'?'Left':'Right'):g.name;
 $('rclock').textContent=clock(left);
 const lab=(g.side?g.name:'')+(g.spm?(g.side?', ':'')+g.spm+' spm':'');$('rspm').lastChild.textContent=lab;$('rspm').firstChild.style.display=g.spm&&run.t0?'':'none';$('rspm').firstChild.style.animationDuration=60/(g.spm||50)+'s';
 $('rcue').textContent=g.cue;
 const nx=!n?'Last block':left<=15?'Next: '+[n.side&&(n.side!==g.side?'change to '+(n.side==='L'?'left':'right'):'same side'),n.name.toLowerCase()].filter(Boolean).join(', '):'';
 if($('rnext').textContent!==nx)$('rnext').textContent=nx;
 $('r-count').textContent=clock(Math.ceil(T-p))+' left';const [hx,hy]=pt(g.side==='R'?129:148,p/T*2*Math.PI).split(' ');$('rhand').setAttribute('cx',hx);$('rhand').setAttribute('cy',hy);$('rdial').querySelectorAll('[data-s]').forEach((e,k)=>e.style.opacity=k<i?.3:1);
 $('r-pause').textContent=run.t0?'Pause':'Resume';$('r-sound').textContent=SND[sound];
}
function jump(p){run.acc=Math.max(0,p);if(run.t0)run.t0=now();run.i=-1;saveRun();step()}
$('r-pause').onclick=()=>{audio();if(run.t0){run.acc=pos();run.t0=0;hush();lock?.release?.().catch(()=>{})}else{run.t0=now();wake()}saveRun();step()};
$('r-skip').onclick=()=>jump(startOf(run.i+1));
$('r-back').onclick=()=>{const s=startOf(run.i);jump(pos()-s>3||!run.i?s:startOf(run.i-1))};
$('r-sound').onclick=()=>{nextSnd();step()};
$('r-end').onclick=()=>{const p=pos();if(p<60){stop();toast('Session closed. Nothing was logged.')}else finish(p)};
function stop(){clearInterval(tick);tick=null;run=null;saveRun();$('runner').hidden=true;document.body.style.overflow='';try{lock?.release?.()?.catch?.(()=>{})}catch{}lock=null}
function finish(p){const m=run.meta,done=p>=total(run.segs)-1;if(done){beep(700,.3);beep(880,.3,.3);beep(1040,.7,.6)}stop();if(done)say('Session done. Nice work.');
 if(m.type==='test'&&!done&&p<780){toast('Test stopped early. Nothing was logged.');return}
 openForm({...m,min:m.type==='test'?2:Math.round(p/60)},null,m.type==='test'?'test':'today')}

/* ---------- strength session ---------- */
let rt=null;
const saveL=()=>LS.set('lift',L);
function openLift(type,w,{quick=false,id=null,base=null}={}){
 audio();let ps=liftPlan(w,type,id);
 if(base?.sets){const u=base.u||'lb';ps=Object.entries(base.sets).map(([k,x])=>({...(ps.find(p=>p.k===k)||STRENGTH.plan(k,w,past(k,id))),hi:x.hi||0,hard:x.hard,log:x.s.map(([a,b])=>[conv(a,u,S().unit),b])})).concat(ps.filter(p=>!base.sets[p.k]))}
 L={type,w,quick,id,base,t0:quick?0:Date.now(),i:quick?0:-1,rest:0,ps:ps.map(p=>({log:[],...p})),cur:null,ed:-1};
 if(!quick)wake();saveL();show('lift');drawLift();
}
const EXU=()=>S().unit==='kg'?2.5:5;
function setCur(){const p=L.ps[L.i];if(!p)return;const x=EX[p.k],e=L.ed>=0?p.log[L.ed]:p.log.at(-1),l=past(p.k,L.id)[0];
 const wt=e?e[0]:l?Math.max(...l.sets.map(s=>s[0]||0)):0;L.cur=[x.kind==='load'||(x.kind==='time'&&!x.bare)?wt:0,L.ed>=0?e[1]:p.hi]}
function drawLift(){
 if(!L)return;const n=L.ps.length,p=L.ps[L.i];$('g-count').textContent=ALL[L.type]+(L.t0?', '+Math.max(0,Math.round((Date.now()-L.t0)/60000))+' min':'');$('g-sound').textContent=SND[sound];
 $('g-bar').innerHTML=L.ps.map((q,i)=>`<button data-go="${i}" class="${i===L.i?'now':''}" aria-label="${esc(EX[q.k].name)}, ${q.log.length} of ${q.sets} sets">${Array.from({length:Math.max(q.sets,q.log.length)},(_,j)=>`<i class="${j<q.log.length?'on':''}"></i>`).join('')}</button>`).join('');
 $('g-prev').disabled=L.i<=(L.quick?0:-1);$('g-next').textContent=L.i===n-1?'Finish':L.i<0?'Start sets':'Next exercise';
 const all=p&&p.log.length>=p.sets;$('g-next').className=L.i<0||all?'go':'';
 if(!p){$('g-body').innerHTML='<h1>Warm up</h1><ul class="warm"><li>3 minutes of easy movement</li><li>6 squats</li><li>6 unloaded hinges</li><li>6 wall push-ups</li><li>4 gentle upper-back turns each side</li></ul>';return}
 if(!L.cur)setCur();const x=EX[p.k],u=S().unit,l=past(p.k,L.id)[0],time=x.kind==='time',weight=x.kind==='load'||(time&&!x.bare),num=L.ed>=0?L.ed+1:p.log.length+1;
 const stepper=(id,label,v,by)=>`<div class="stp"><label for="${id}">${label}</label><div><button type="button" data-by="-${by}" data-f="${id}" aria-label="Less">−</button><input id="${id}" type="number" inputmode="decimal" min="0" max="999" step="any" value="${v}"><button type="button" data-by="${by}" data-f="${id}" aria-label="More">+</button></div></div>`;
 $('g-body').innerHTML=`<h1>${esc(x.name)}</h1><p class="aim">${goal(p)}${x.side?' each side':''}</p><p class="big">${esc(x.cue)}.${p.left?` Stop with ${p.left} good rep${String(p.left)==='1'?'':'s'} left.`:''}</p>
 ${l?`<p class="dim">Last time, ${nice(parse(l.date))}: ${esc(setText(p.k,l.sets,u))}</p>`:''}${p.tip&&!p.log.length?`<p class="hint${p.ready?' rdy':''}">${esc(p.tip)}${p.ready&&weight?` <button type="button" id="g-up">Try ${l?Math.max(...l.sets.map(s=>s[0]||0))+EXU():EXU()} ${u}</button>`:''}</p>`:''}
 <div class="done">${p.log.map((a,j)=>`<button type="button" data-ed="${j}" class="${j===L.ed?'now':''}" aria-label="Edit set ${j+1}"><small>Set ${j+1}</small>${esc(setText(p.k,[a],u))}</button>`).join('')}</div>
 ${all&&L.ed<0?'<p class="allset">All sets done.</p><button type="button" id="g-more">Add another set</button>':`<div class="stps">${weight?stepper('g-w','Weight, '+u,L.cur[0],time||u==='lb'?5:2.5):''}${stepper('g-r',time?'Seconds':'Reps',L.cur[1],time?5:1)}</div><button type="button" class="go" id="g-done">${L.ed>=0?'Save set '+num:'Set '+num+' done'}</button>${L.ed>=0?'<button type="button" id="g-rm">Remove set</button>':''}`}
 ${p.log.length?`<button type="button" id="g-hard" aria-pressed="${!!p.hard}">Too hard, or lost control</button>`:''}
 <details><summary>How to do it</summary><p>${esc(x.how)}</p><p><b>Easier:</b> ${esc(x.easier)}</p></details>`;
}
const readCur=()=>{if($('g-r'))L.cur=[$('g-w')?Math.max(0,+$('g-w').value||0):0,Math.max(0,+$('g-r').value||0)]};
function restTick(){const o=$('g-rest');if(!L||!L.rest){o.hidden=true;clearInterval(rt);rt=null;return}
 const s=Math.ceil((L.rest-Date.now())/1000);o.hidden=false;$('g-restt').textContent=clock(Math.max(0,s));o.style.setProperty('--p',Math.max(0,s)/L.restLen);
 if(s<=0){const late=s<-5;L.rest=0;saveL();if(!late){beep(880,.5);buzz();const p=L.ps[L.i];say('Rest over. '+(p&&p.log.length<p.sets?'Set '+(p.log.length+1)+'.':''))}restTick()}}
function rest(sec){L.restLen=sec;L.rest=Date.now()+sec*1000;saveL();clearInterval(rt);rt=setInterval(restTick,250);restTick()}
function go(i){if(i>=L.ps.length)return doneLift();L.i=i;L.cur=null;L.ed=-1;saveL();drawLift();scrollTo(0,0);if(!L.quick&&L.ps[i]&&!L.ps[i].log.length)say(EX[L.ps[i].k].name+'. '+EX[L.ps[i].k].cue)}
function doneLift(){
 const sets={};for(const p of L.ps)if(p.log.length){const o=sets[p.k];sets[p.k]=o?{...o,s:[...o.s,...p.log]}:{s:p.log,hi:p.hi,...(p.hard?{hard:true}:{})}}
 if(!Object.keys(sets).length){closeLift();show('today');return toast('No sets logged, so nothing was saved.')}
 const m=L,b={...(m.base||{}),type:m.type,week:m.w,u:S().unit,sets};if(b.min==null)b.min=m.t0?Math.min(150,Math.max(1,Math.round((Date.now()-m.t0)/60000))):45;
 closeLift();openForm(b,m.id,m.id?'log':'today');
}
function closeLift(){L=null;LS.set('lift',null);clearInterval(rt);rt=null;$('g-rest').hidden=true;hush();try{lock?.release?.()?.catch?.(()=>{})}catch{}lock=null}
$('v-lift').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!L)return;const p=L.ps[L.i];audio();
 if(b.dataset.go!=null)return go(+b.dataset.go);
 if(b.dataset.by){const f=$(b.dataset.f);f.value=Math.max(0,Math.round(((+f.value||0)+ +b.dataset.by)*10)/10);readCur();return saveL()}
 if(b.dataset.ed!=null){const j=+b.dataset.ed;L.ed=L.ed===j?-1:j;setCur();saveL();return drawLift()}
 switch(b.id){
  case'g-done':readCur();if(!(L.cur[1]>0))return toast('Enter at least 1.');
   if(L.ed>=0){p.log[L.ed]=[...L.cur];L.ed=-1;setCur()}
   else{p.log.push([...L.cur]);if(!L.quick&&(p.log.length<p.sets||L.i<L.ps.length-1))rest(p.rest);if(p.log.length<p.sets)setCur()}
   saveL();return drawLift();
  case'g-rm':p.log.splice(L.ed,1);L.ed=-1;setCur();saveL();return drawLift();
  case'g-more':p.sets=p.log.length+1;setCur();saveL();return drawLift();
  case'g-hard':p.hard=!p.hard;saveL();return drawLift();
  case'g-up':{const l=past(p.k,L.id)[0];L.cur=[Math.max(...l.sets.map(s=>s[0]||0))+EXU(),L.cur[1]];p.ready=false;p.tip='New weight. If you lose control, go back to the last one.';saveL();return drawLift()}
  case'g-prev':return go(L.i-1);
  case'g-next':return go(L.i+1);
  case'g-plus':L.rest+=15000;L.restLen+=15;saveL();return restTick();
  case'g-skip':L.rest=0;saveL();return restTick();
  case'g-sound':nextSnd();return drawLift();
  case'g-end':return doneLift();
 }
});
$('v-lift').addEventListener('input',()=>{if(L){readCur();saveL()}});
$('f-sets').onclick=()=>{const v=vals(),d={...edit.base,date:v.date,notes:v.notes};for(const k of['min','rpe','pain'])d[k]=v[k]===''?null:+v[k];const id=edit.id;LS.set('draft',null);edit=null;openLift(d.type,d.week||curWeek(),{quick:true,id,base:d})};
$('l-lift').onchange=chart;
$('place').onclick=()=>{const s=S();put('settings',{...s,home:!s.home})};
$('warn-x').onclick=()=>{LS.set('keep',curWeek());draw()};

/* ---------- events ---------- */
$('wk-prev').onclick=()=>{sel.wk=Math.max(1,week()-1);sel.type=null;draw()};
$('wk-next').onclick=()=>{sel.wk=Math.min(28,week()+1);sel.type=null;draw()};
$('t-types').onclick=e=>{const b=e.target.closest('[data-type]');if(b){sel.type=b.dataset.type;draw();$('t-types').querySelector('[aria-pressed=true]').focus()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-wk]');if(b){sel.wk=+b.dataset.wk;sel.type=null;draw();show('today')}});
$('short').onclick=()=>{sel.short=!sel.short;draw()};
$('swap').onclick=()=>{sel.swap=!sel.swap;sel.type=sel.swap?'steady':'int';draw()};
$('t-log').onclick=()=>{const w=week(),t=sel.type;if(isLift(t))return openLift(t,w,{quick:true});openForm(t==='test'?{type:'test',cp:nextCp(),side:S().testSide==='L'?'Left':'Right'}:{type:t,week:w,min:sel.short&&(t==='tech'||t==='steady')?SHORT:minsOf(w,t),side:'Both'})};
$('first').onclick=()=>{sel.first=other(sel.first||lastFirst());draw()};
$('start').onclick=()=>{const w=week(),f=sel.first||lastFirst();if(isLift(sel.type))return openLift(sel.type,w);if(sel.type==='test')return $('x-start').click();begin(build(w,sel.type,sel.short,f),{type:sel.type,week:w,first:f,side:'Both'})};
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
const COLS=['date','week','type','cp','min','dist','spm','rpe','pain','side','erg','notes'],HEAD=['Date','Week','Session','Checkpoint','Minutes','Distance (m)','Rate (spm)','Effort','Pain','Side','Perg setup','Notes','Strength sets'];
const rows=()=>logs().reverse().map(l=>[...COLS.map(k=>k==='type'?ALL[l.type]:l[k]??''),l.sets?Object.entries(l.sets).map(([k,x])=>EX[k].name+': '+setText(k,x.s,l.u||'lb')).join('; '):'']);
const cell=v=>{v=String(v);if(/^[=+@-]/.test(v)&&isNaN(v))v="'"+v;return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
$('l-csv').onclick=()=>give('winter-perg-log.csv','\ufeff'+[HEAD,...rows()].map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv');
$('l-back').onclick=async()=>{if(await give(`winter-perg-backup-${ymd(new Date())}.json`,JSON.stringify({app:'winter-perg',v:1,docs},null,1),'application/json')){LS.set('backup',Date.now());LS.set('changed',0);sync()}};
$('l-rest').onclick=()=>$('l-file').click();
$('l-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const b=JSON.parse(await f.text());if(b.app!=='winter-perg'||!b.docs)throw 0;const old=docs,next={...LS.get('docs',docs)};let n=0;
  for(const [id,d] of Object.entries(b.docs)){if(id==='settings'||!/^[\w-]{1,40}$/.test(id)||id==='__proto__')continue;const c=clean(d);if(c){next[id]=c;n++}}
  const s=b.docs.settings;if(s&&!next.settings&&/^\d{4}-\d\d-\d\d$/.test(s.start))next.settings={...DEF,start:s.start,easy:+s.easy||50,race:+s.race||69,code:String(s.code||'').slice(0,8),erg:String(s.erg||'').slice(0,60),testSide:s.testSide==='R'?'R':'L',per:[2,3,4].includes(s.per)?s.per:4,home:s.home!==false,unit:s.unit==='kg'?'kg':'lb',...(()=>{const g=Math.abs(s.d1-s.d2);return [s.d1,s.d2].every(x=>Number.isInteger(x)&&x>=0&&x<7)&&g>1&&g<6?{d1:Math.min(s.d1,s.d2),d2:Math.max(s.d1,s.d2)}:{}})()};
  docs=next;if(!LS.set('docs',docs)){docs=old;throw 0}draw();toast(n+' entries restored.','Undo',()=>{docs=old;LS.set('docs',docs);draw()});
 }catch{toast('That file is not a Winter Perg backup, or it could not be saved.')}};
$('tip-x').onclick=()=>{LS.set('tip',1);$('tip').hidden=true};
$('p-set').onsubmit=e=>{e.preventDefault();{const g=Math.abs($('s-d1').value-$('s-d2').value);if(g<2||g>5)return toast('Pick two strength days with at least one day between them.')}document.activeElement.blur();put('settings',{...S(),start:$('s-start').value,per:+$('s-per').value,d1:Math.min(+$('s-d1').value,+$('s-d2').value),d2:Math.max(+$('s-d1').value,+$('s-d2').value),unit:$('s-unit').value,home:$('s-home').value==='home',easy:+$('s-easy').value,race:+$('s-race').value,code:$('s-code').value.trim(),erg:$('s-erg').value.trim()});sel.wk=null;draw();toast('Settings saved.')};
const ro=new ResizeObserver(()=>chart());ro.observe($('l-chartbox'));

/* ---------- boot ---------- */
route();draw();
const dr=LS.get('draft',null),rr=LS.get('run',null);
if(rr?.segs){run={...rr,i:-1,cd:-1};if(run.t0&&(now()-run.t0)/1000>total(run.segs)-run.acc+7200)stop();else openRun()}
else if(L?.ps){show('lift');drawLift();if(L.rest)rest(Math.max(1,(L.rest-Date.now())/1000));if(!L.quick)wake()}
else if(dr?.edit){edit=dr.edit;for(const k of FF)$('f-'+k).value=dr.v[k]??'';formMode();show('form')}
$('tip').hidden=!!LS.get('tip',0)||matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
