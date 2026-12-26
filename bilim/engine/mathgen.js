// 1–4 сынып математикасының ортақ генераторлары. ID параметрлері ":" арқылы: "add:20", "mul:7", "units:len".
// Әр тапсырманың жауабы есептеледі (дұрыстығы құрылымы бойынша кепілді).
(function(){
const {R,pick,shuf,opts,emo,big}=U;
const near=(a,k,lo)=>{const s=new Set([a]);let g=0;while(s.size<(k||3)&&g++<200){const d=pick([1,2,3,10,-1,-2,-3,-10,5,-5]);const x=a+d;if(x>=(lo??0))s.add(x)}const o=shuf([...s]);return {o:o.map(x=>big(x)),a:o.indexOf(a)}};
const B=x=>`<b>${x}</b>`;
const EM=["🍎","🍐","🐟","⭐","🎈","🌸","🚗","🍓","🐤","⚽"];
// тек «-да» жалғауы дұрыс жалғанатын есімдер
const NAMES=["Әлия","Арман","Дана","Нұрлан","Аружан","Ерасыл","Айша","Санжар","Алина","Асан"];
const THINGS=[["алма","🍎"],["дәптер","📒"],["қарындаш","✏️"],["кітап","📕"],["шар","🎈"],["кәмпит","🍬"],["гүл","🌸"],["асық","🦴"]];
const box=s=>`<div class="seq" style="font-size:38px;letter-spacing:1px">${s}</div>`;
const ROM=[[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
const roman=n=>{let s="";for(const [v,r] of ROM)while(n>=v){s+=r;n-=v}return s};
const svgAngle=d=>{const a=d*Math.PI/180,x=20+90*Math.cos(-a),y=100+90*Math.sin(-a);return `<svg width="160" height="120" viewBox="0 0 130 110"><line x1="20" y1="100" x2="120" y2="100" stroke="#333" stroke-width="4"/><line x1="20" y1="100" x2="${x}" y2="${y}" stroke="#333" stroke-width="4"/>${d===90?'<rect x="20" y="85" width="15" height="15" fill="none" stroke="#e53935" stroke-width="2"/>':""}</svg>`};
const rect=(a,b)=>{const W=Math.min(200,a*22),H=Math.min(120,b*22);return `<svg width="${W+60}" height="${H+40}"><rect x="30" y="10" width="${W}" height="${H}" fill="#fff59d" stroke="#333" stroke-width="3"/><text x="${30+W/2}" y="${H+30}" text-anchor="middle" font-size="16">${a} см</text><text x="8" y="${10+H/2}" font-size="16">${b}</text></svg>`};
const fracPic=(k,n)=>`<svg width="${n*36+10}" height="50">${[...Array(n)].map((_,i)=>`<rect x="${5+i*36}" y="5" width="34" height="40" fill="${i<k?"#42a5f5":"#fff"}" stroke="#333" stroke-width="2"/>`).join("")}</svg>`;

const G={
 // ---- сандар, санау ----
 cnt(N){N=+N;const n=R(Math.max(1,Math.floor(N/2)),N),e=pick(EM);return {q:"Неше зат бар? Сана.",v:`<div class="objs" style="font-size:34px">${Array(n).fill(e).join(" ")}</div>`,...near(n,3,1)}},
 cmp(N){N=+N;let a=R(0,N),b=R(0,N);if(Math.random()<.2)b=a;const s=a>b?">":a<b?"<":"=";return {q:`Қай белгі қойылады? ${a} ... ${b}`,v:box(`${a} ☐ ${b}`),...opts(s,[">","<","="],x=>`<span class="bigd">${x}</span>`)}},
 comp(N){N=+N;const a=R(2,N),x=R(1,a-1);return {q:`${a} санының құрамы: ${x} және неше?`,v:box(`${a} = ${x} + ?`),...near(a-x,3,0)}},
 seq(p){const [N,st]=String(p).split("~").map(Number);const s=st||1,a=R(0,Math.max(0,N-4*s));const arr=[a,a+s,a+2*s,a+3*s],m=R(0,3);return {q:"Қай сан жетіспейді?",v:box(arr.map((x,i)=>i===m?"?":x).join(", ")),...near(arr[m],3,0)}},
 nb(N){N=+N;const n=R(1,N-1),b=Math.random()<.5;return {q:`${n} санының ${b?"алдындағы":"кейінгі"} санды тап.`,v:"",...near(b?n-1:n+1,3,0)}},
 tens(N){N=+N;const n=R(11,Math.min(99,N)),t=Math.floor(n/10);return {q:`${n} санында неше ондық бар?`,v:box(n),...near(t,3,0)}},
 place(N){N=+N;const n=R(Math.max(100,N/10),N-1);const places=[["бірлік",1],["ондық",10],["жүздік",100],["мыңдық",1000],["он мыңдық",10000],["жүз мыңдық",100000]].filter(p=>p[1]<=n);const [nm,v]=pick(places);const d=Math.floor(n/v)%10;
   return {q:`${n.toLocaleString("ru")} санының ${nm} разрядындағы цифр қандай?`,v:box(n.toLocaleString("ru")),...opts(String(d),[...new Set(String(n).split(""))].concat(["0","1","9"]),x=>`<span class="bigd">${x}</span>`)}},
 even(N){N=+N;const n=R(1,N),e=n%2===0;return {q:`${n} — жұп сан ба, тақ сан ба?`,v:box(n),...opts(e?"жұп":"тақ",["жұп","тақ"])}},
 half(N){N=+N;const n=2*R(1,N/2);return {q:`${n} санының жартысы нешеге тең?`,v:box(`${n} : 2 = ?`),...near(n/2,3,0)}},
 roman(N){N=+N;const n=R(1,N);return {q:`Рим цифрымен жазылған санды тап: ${roman(n)}`,v:box(roman(n)),...near(n,3,1)}},
 // ---- амалдар ----
 add(N){N=+N;const a=R(0,N),b=R(0,N-a);return {q:`${a} + ${b} = ?`,v:box(`${a} + ${b} = ?`),...near(a+b,3,0)}},
 sub(N){N=+N;const a=R(1,N),b=R(0,a);return {q:`${a} − ${b} = ?`,v:box(`${a} − ${b} = ?`),...near(a-b,3,0)}},
 addc(N){N=+N;let a,b,g=0;do{a=R(11,N-10);b=R(2,N-a)}while(((a%10)+(b%10)<10)&&g++<50);return {q:`Ондықтан аттап қос: ${a} + ${b} = ?`,v:box(`${a} + ${b} = ?`),...near(a+b,3,0)}},
 subc(N){N=+N;let a,b,g=0;do{a=R(20,N);b=R(2,a-1)}while(((a%10)>=(b%10))&&g++<50);return {q:`Ондықтан аттап азайт: ${a} − ${b} = ?`,v:box(`${a} − ${b} = ?`),...near(a-b,3,0)}},
 miss(N){N=+N;const a=R(0,N),b=R(a,N);const plus=Math.random()<.5;return plus?{q:`${a} + ? = ${b}`,v:box(`${a} + ☐ = ${b}`),...near(b-a,3,0)}:{q:`${b} − ? = ${a}`,v:box(`${b} − ☐ = ${a}`),...near(b-a,3,0)}},
 mul(k){k=+k||R(2,9);const b=R(1,10);return {q:`${k} · ${b} = ?`,v:box(`${k} · ${b} = ?`),...near(k*b,3,0)}},
 div(k){k=+k||R(2,9);const b=R(1,10);return {q:`${k*b} : ${k} = ?`,v:box(`${k*b} : ${k} = ?`),...near(b,3,0)}},
 mulT(){const a=R(2,9),b=R(2,9);return Math.random()<.5?{q:`${a} · ${b} = ?`,v:box(`${a} · ${b} = ?`),...near(a*b,3,0)}:{q:`${a*b} : ${a} = ?`,v:box(`${a*b} : ${a} = ?`),...near(b,3,0)}},
 groups(){const k=R(2,5),n=R(2,5),e=pick(EM);return {q:`${n} топта ${k}-тен зат бар. Барлығы неше?`,v:`<div class="objs" style="font-size:28px">${Array(n).fill(Array(k).fill(e).join("")).join(" | ")}</div>`,...near(k*n,3,0)}},
 mulround(N){N=+N;const a=R(2,9)*pick([10,100]),b=R(2,9);return Math.random()<.5?{q:`${a} · ${b} = ?`,v:box(`${a} · ${b} = ?`),...near(a*b,3,0)}:{q:`${a*b} : ${b} = ?`,v:box(`${a*b} : ${b} = ?`),...near(a,3,0)}},
 mul2d(N){N=+N;const a=R(11,N),b=R(2,9);return {q:`${a} · ${b} = ?`,v:box(`${a} · ${b} = ?`),...near(a*b,3,0)}},
 div2d(N){N=+N;const b=R(2,9),q=R(11,Math.floor(N/b));return {q:`${q*b} : ${b} = ?`,v:box(`${q*b} : ${b} = ?`),...near(q,3,0)}},
 divrem(){const b=R(3,9),q=R(2,9),r=R(1,b-1),a=b*q+r;return {q:`${a} : ${b} = ? (қалдығы қандай?)`,v:box(`${a} : ${b} = ${q} (қалд. ?)`),...near(r,3,0)}},
 mulbig(){const a=R(12,99)*pick([1,10]),b=R(12,49);return {q:`${a} · ${b} = ?`,v:box(`${a} · ${b} = ?`),...near(a*b,3,0)}},
 divbig(){const b=R(12,49),q=R(12,99);return {q:`${b*q} : ${b} = ?`,v:box(`${b*q} : ${b} = ?`),...near(q,3,0)}},
 order(){const a=R(2,20),b=R(2,9),c=R(2,9);const forms=[[`${a} + ${b} · ${c}`,a+b*c],[`(${a} + ${b}) · ${c}`,(a+b)*c],[`${a+b*c} − ${b} · ${c}`,a]];const [s,v]=pick(forms);return {q:`Өрнектің мәнін тап: ${s}`,v:box(s),...near(v,3,0)}},
 prop(){const a=R(2,99),b=R(2,99),c=R(2,9);const [s,v]=pick([[`${a} + ${b} = ${b} + ?`,a],[`${c} · ${b} = ${b} · ?`,c],[`(${a} + ${b}) + 10 = ${a} + (? + 10)`,b]]);return {q:`Амалдардың қасиетін қолдан: ${s}`,v:box(s),...near(v,3,0)}},
 // ---- теңдеу, өрнек ----
 eq(kind){const k=kind||pick(["add","sub","mul","div"]);let s,x;
   if(k==="add"){x=R(1,50);const a=R(1,50);s=`x + ${a} = ${x+a}`}else if(k==="sub"){x=R(10,90);const a=R(1,x-1);s=`x − ${a} = ${x-a}`}else if(k==="mul"){x=R(2,10);const a=R(2,9);s=`${a} · x = ${a*x}`}else{const a=R(2,9);x=R(2,10)*a;s=`x : ${a} = ${x/a}`}
   return {q:`Теңдеуді шеш: ${s}`,v:box(s),...near(x,3,0)}},
 ineq(){const a=R(1,15),b=a+R(3,6);const n=b-a-1;return {q:`${a} < x < ${b} қос теңсіздігінің неше натурал шешімі бар?`,v:box(`${a} < x < ${b}`),...near(n,3,0)}},
 letexpr(){const a=R(2,30),b=R(2,9);return {q:`a = ${b} болса, ${a} + a · 2 өрнегінің мәні неше?`,v:box(`${a} + a · 2`),...near(a+b*2,3,0)}},
 truth(N){N=+N;const a=R(1,N),b=R(1,N);const sgn=pick([">","<"]);const t=sgn===">"?a>b:a<b;return {q:`${a} ${sgn} ${b} — бұл пікір ақиқат па, жалған ба?`,v:box(`${a} ${sgn} ${b}`),...opts(t?"ақиқат":"жалған",["ақиқат","жалған"])}},
 set(){const S=shuf([...Array(20)].map((_,i)=>i+1)).slice(0,5).sort((a,b)=>a-b);const inn=Math.random()<.5;const x=inn?pick(S):pick([...Array(20)].map((_,i)=>i+1).filter(v=>!S.includes(v)));return {q:`${x} саны {${S.join("; ")}} жиынына тиісті ме?`,v:box(`${x} ? {${S.join("; ")}}`),...opts(inn?"∈ тиісті":"∉ тиісті емес",["∈ тиісті","∉ тиісті емес"])}},
 // ---- шамалар ----
 units(kind){const U={len:[["1 дм","см",10],["1 м","дм",10],["1 м","см",100],["1 км","м",1000]],mass:[["1 кг","г",1000],["1 ц","кг",100],["1 т","кг",1000],["1 т","ц",10]],time:[["1 сағат","минут",60],["1 минут","секунд",60],["1 тәулік","сағат",24],["1 апта","тәулік",7],["1 жыл","ай",12],["1 ғасыр","жыл",100]]}[kind];
   const [a,u,v]=pick(U);const k=R(1,kind==="time"?3:9);return {q:`${k===1?a:a.replace("1 ",k+" ")} = ? ${u}`,v:box(`${k===1?a:a.replace("1 ",k+" ")} = ? ${u}`),...near(k*v,3,0)}},
 clock(min){const h=R(1,12),m=min==="30"?pick([0,30]):min==="5"?5*R(0,11):0;const ah=(h%12+m/60)*30-90,am=m*6-90;const P=(a,r)=>[50+r*Math.cos(a*Math.PI/180),50+r*Math.sin(a*Math.PI/180)];const [hx,hy]=P(ah,24),[mx,my]=P(am,36);
   const nums=[...Array(12)].map((_,i)=>{const a=((i+1)*30-90)*Math.PI/180;return `<text x="${50+38*Math.cos(a)}" y="${54+38*Math.sin(a)}" font-size="9" text-anchor="middle">${i+1}</text>`}).join("");
   const fmt=(H,M)=>`${H}:${String(M).padStart(2,"0")}`;const right=fmt(h,m);const w=[fmt(h%12+1,m),fmt(h,(m+30)%60),fmt((h+10)%12+1,m)];
   return {q:"Сағат неше болды?",v:`<svg width="160" height="160" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#333" stroke-width="3"/>${nums}<line x1="50" y1="50" x2="${hx}" y2="${hy}" stroke="#333" stroke-width="4" stroke-linecap="round"/><line x1="50" y1="50" x2="${mx}" y2="${my}" stroke="#e53935" stroke-width="2.5" stroke-linecap="round"/></svg>`,...opts(right,w)}},
 money(){const coins=[1,2,5,10,20,50,100,200];const L=shuf(coins).slice(0,R(2,4));const s=L.reduce((a,b)=>a+b,0);return {q:`Барлығы неше теңге? ${L.join(" тг + ")} тг`,v:`<div class="objs">${L.map(c=>`<span style="display:inline-flex;width:58px;height:58px;border-radius:50%;background:#ffd54f;border:3px solid #b28704;align-items:center;justify-content:center;font-weight:800">${c}</span>`).join("")}</div>`,...near(s,3,0)}},
 change(){const p=R(15,95),pay=p<=50?50:100;return {q:`Тауар ${p} теңге. ${pay} теңге бердің. Қанша қайтарады?`,v:"",...near(pay-p,3,0)}},
 // ---- геометрия ----
 angle(){const [d,n]=pick([[90,"тік бұрыш"],[40,"сүйір бұрыш"],[60,"сүйір бұрыш"],[120,"доғал бұрыш"],[140,"доғал бұрыш"]]);return {q:"Бұл қандай бұрыш?",v:svgAngle(d),...opts(n,["тік бұрыш","сүйір бұрыш","доғал бұрыш"])}},
 angleDeg(){const d=pick([30,45,60,90,120,150]);return {q:`Бұрыштың шамасы ${d}°. Бұл қандай бұрыш?`,v:svgAngle(d),...opts(d===90?"тік бұрыш":d<90?"сүйір бұрыш":"доғал бұрыш",["тік бұрыш","сүйір бұрыш","доғал бұрыш"])}},
 poly(){const [n,nm]=pick([[3,"үшбұрыш"],[4,"төртбұрыш"],[5,"бесбұрыш"],[6,"алтыбұрыш"]]);const pts=[...Array(n)].map((_,i)=>{const a=2*Math.PI*i/n-Math.PI/2;return `${50+40*Math.cos(a)},${50+40*Math.sin(a)}`}).join(" ");return {q:"Бұл фигураның неше бұрышы бар?",v:`<svg width="130" height="130" viewBox="0 0 100 100"><polygon points="${pts}" fill="#c5e1a5" stroke="#333" stroke-width="3"/></svg>`,...near(n,3,2),why:nm}},
 perim(sq){const a=R(2,9),b=sq==="sq"?a:R(2,9);return {q:`${sq==="sq"?"Шаршының":"Тіктөртбұрыштың"} қабырғалары ${a} см және ${b} см. Периметрі неше см?`,v:rect(a,b),...near(2*(a+b),3,1)}},
 area(sq){const a=R(2,9),b=sq==="sq"?a:R(2,9);return {q:`${sq==="sq"?"Шаршының":"Тіктөртбұрыштың"} ұзындығы ${a} см, ені ${b} см. Ауданы неше шаршы см?`,v:rect(a,b),...near(a*b,3,1)}},
 sideFromArea(){const a=R(2,9),b=R(2,9);return {q:`Тіктөртбұрыштың ауданы ${a*b} см², ұзындығы ${a} см. Ені неше см?`,v:"",...near(b,3,1)}},
 volume(){const a=R(2,6),b=R(2,6),c=R(2,6);return {q:`Тікбұрышты параллелепипедтің өлшемдері ${a} см, ${b} см, ${c} см. Көлемі неше см³?`,v:"",...near(a*b*c,3,1)}},
 cubeParts(){const [q,a]=pick([["Текшенің неше жағы бар?",6],["Текшенің неше төбесі бар?",8],["Текшенің неше қыры бар?",12]]);return {q,v:emo("🧊",80),...near(a,3,1)}},
 circle(){const r=R(2,9);return Math.random()<.5?{q:`Шеңбердің радиусы ${r} см. Диаметрі неше см?`,v:"",...near(2*r,3,1)}:{q:`Шеңбердің диаметрі ${2*r} см. Радиусы неше см?`,v:"",...near(r,3,1)}},
 // ---- бөлшек, үлес, пайыз ----
 fracPic(){const n=R(2,8),k=R(1,n-1);return {q:"Фигураның қандай бөлігі боялған?",v:fracPic(k,n),...opts(`${k}/${n}`,[`${n-k}/${n}`,`${k}/${n+1}`,`1/${n}`,`${k+1}/${n}`].filter(x=>x!==`${k}/${n}`),x=>`<span class="bigd" style="font-size:34px">${x}</span>`)}},
 partOf(){const n=R(2,9),m=n*R(2,9);return {q:`${m} санының 1/${n} бөлігін тап.`,v:box(`${m} · 1/${n} = ?`),...near(m/n,3,0)}},
 wholeOf(){const n=R(2,9),p=R(2,9);return {q:`Санның 1/${n} бөлігі ${p}-ке тең. Санды тап.`,v:"",...near(p*n,3,0)}},
 fracCmp(){const n=R(3,12);let a=R(1,n-1),b=R(1,n-1);while(a===b)b=R(1,n-1);return {q:`Қай бөлшек үлкен: ${a}/${n} әлде ${b}/${n}?`,v:box(`${a}/${n} ☐ ${b}/${n}`),...opts(`${Math.max(a,b)}/${n}`,[`${Math.min(a,b)}/${n}`],x=>`<span class="bigd" style="font-size:34px">${x}</span>`)}},
 fracAdd(){const n=R(4,12),a=R(1,n-2),b=R(1,n-1-a);return {q:`${a}/${n} + ${b}/${n} = ?`,v:box(`${a}/${n} + ${b}/${n}`),...opts(`${a+b}/${n}`,[`${a+b}/${2*n}`,`${a*b}/${n}`,`${Math.abs(a-b)}/${n}`],x=>`<span class="bigd" style="font-size:30px">${x}</span>`)}},
 percent(){const [p,d]=pick([[10,10],[25,4],[50,2],[20,5]]);const m=d*R(2,20);return {q:`${m} санының ${p}%-ы нешеге тең?`,v:"",...near(m/d,3,0)}},
 sqcube(){const n=R(2,9),c=Math.random()<.5;return c?{q:`${n} санының кубы нешеге тең? (${n}·${n}·${n})`,v:"",...near(n*n*n,3,0)}:{q:`${n} санының квадраты нешеге тең? (${n}·${n})`,v:"",...near(n*n,3,0)}},
 // ---- мәтінді есептер ----
 word(kind){const nm=pick(NAMES),[th,e]=pick(THINGS);let a=R(3,9),b=R(2,9),q,ans;
   if(kind==="add"){q=`${nm}да ${a} ${th} бар еді. Тағы ${b} ${th} берді. Барлығы неше ${th}?`;ans=a+b}
   else if(kind==="sub"){a=a+b;q=`${nm}да ${a} ${th} бар еді. Досына ${b} ${th} берді. Неше ${th} қалды?`;ans=a-b}
   else if(kind==="mul"){q=`Әр қорапта ${a} ${th} бар. ${b} қорапта барлығы неше ${th}?`;ans=a*b}
   else if(kind==="div"){q=`${a*b} ${th} ${b} балаға тең бөлінді. Әр бала неше ${th} алды?`;ans=a}
   else if(kind==="more"){q=`${nm}да ${a} ${th} бар, Айгүлде одан ${b} артық. Айгүлде неше ${th}?`;ans=a+b}
   else if(kind==="times"){q=`${nm}да ${a} ${th} бар, Айгүлде одан ${b} есе көп. Айгүлде неше ${th}?`;ans=a*b}
   else {const c=R(2,5);q=`Дүкенге ${a} қорап ${th} әкелді, әр қорапта ${b} ${th}. ${c} ${th} сатылды. Неше ${th} қалды?`;ans=a*b-c}
   return {q,v:emo(e,60),...near(ans,3,0)}},
 motion(kind){const v=R(2,9)*10,t=R(2,6),s=v*t;const k=kind||pick(["s","v","t"]);
   if(k==="s")return {q:`Көлік сағатына ${v} км жылдамдықпен ${t} сағат жүрді. Қанша км жол жүрді?`,v:emo("🚗",60),...near(s,3,0)};
   if(k==="v")return {q:`Көлік ${t} сағатта ${s} км жүрді. Жылдамдығы неше км/сағ?`,v:emo("🚗",60),...near(v,3,0)};
   if(k==="meet"){const v2=R(2,9)*10;return {q:`Екі көлік бір-біріне қарсы ${v} км/сағ және ${v2} км/сағ жылдамдықпен шықты. ${t} сағаттан кейін кездесті. Арақашықтық неше км болған?`,v:"",...near((v+v2)*t,3,0)}}
   return {q:`Көлік ${v} км/сағ жылдамдықпен ${s} км жүрді. Қанша сағат жүрді?`,v:emo("🚗",60),...near(t,3,0)}},
 work(){const p=R(2,9)*5,t=R(2,8);return pick([{q:`Шебер сағатына ${p} бөлшек жасайды. ${t} сағатта неше бөлшек жасайды?`,v:"",...near(p*t,3,0)},{q:`Шебер ${t} сағатта ${p*t} бөлшек жасады. Сағатына неше бөлшек жасайды?`,v:"",...near(p,3,0)}])},
 price(){const c=R(2,9)*10,n=R(2,9);return pick([{q:`Бір дәптердің бағасы ${c} теңге. ${n} дәптердің құны неше теңге?`,v:emo("📒",50),...near(c*n,3,0)},{q:`${n} дәптердің құны ${c*n} теңге. Бір дәптердің бағасы неше теңге?`,v:emo("📒",50),...near(c,3,0)}])},
 // ---- деректер, логика ----
 pict(){const F=shuf([["🍎","алма"],["🍐","алмұрт"],["🍓","құлпынай"],["🍋","лимон"]]).slice(0,3).map(([e,n])=>[e,n,R(1,6)]);const mx=F.reduce((a,b)=>b[2]>a[2]?b:a);if(F.filter(f=>f[2]===mx[2]).length>1)mx[2]++;
   return {q:"Пиктограмма бойынша: қай жеміс ең көп?",v:`<div style="text-align:left;display:inline-block;font-size:26px">${F.map(([e,n,k])=>`<div>${n}: ${e.repeat(k)}</div>`).join("")}</div>`,o:F.map(f=>emo(f[0],48)),a:F.indexOf(mx)}},
 combo(){const n=R(3,4);const f=n===3?6:24;return {q:`${n} түрлі түсті жалауды қатарға неше түрлі тәсілмен орналастыруға болады?`,v:"",...near(f,3,1),why:n===3?"3·2·1 = 6":"4·3·2·1 = 24"}},
 pattern(){const S=pick([["🔺","🔵"],["⭐","⭐","🌙"],["🟥","🟨","🟦"]]);const L=[...Array(7)].map((_,i)=>S[i%S.length]);const nx=S[7%S.length];return {q:"Тізбекті жалғастыр: келесі фигура қандай?",v:`<div style="font-size:36px">${L.join(" ")} ?</div>`,...opts(nx,["🔺","🔵","⭐","🌙","🟥","🟨","🟦"],x=>emo(x,48))}},
 weekdays(){const W=["дүйсенбі","сейсенбі","сәрсенбі","бейсенбі","жұма","сенбі","жексенбі"],i=R(0,6),k=R(1,3);return {q:`Бүгін ${W[i]}. ${k} күннен кейін қай күн болады?`,v:"",...opts(W[(i+k)%7],W)}}
};
// Дыбыстау: сандары бар сұрақтарда тек жалпы нұсқау айтылады (сандар экранда)
const SAY={cnt:"Заттарды сана.",cmp:"Қай белгі қойылады?",comp:"Санның құрамын тап.",seq:"Қай сан жетіспейді?",nb:"Көрші санды тап.",tens:"Неше ондық бар?",place:"Разрядтағы цифрды тап.",even:"Жұп па, тақ па?",half:"Санның жартысын тап.",roman:"Рим цифрын оқы.",
 add:"Қосындыны тап.",sub:"Айырманы тап.",addc:"Ондықтан аттап қос.",subc:"Ондықтан аттап азайт.",miss:"Белгісіз санды тап.",mul:"Көбейтіндіні тап.",div:"Бөліндіні тап.",mulT:"Көбейту кестесін еске түсір.",groups:"Барлығы неше зат?",mulround:"Ауызша есепте.",mul2d:"Көбейтіндіні тап.",div2d:"Бөліндіні тап.",divrem:"Қалдықты тап.",mulbig:"Жазбаша көбейт.",divbig:"Жазбаша бөл.",order:"Өрнектің мәнін тап.",prop:"Амалдардың қасиетін қолдан.",
 eq:"Теңдеуді шеш.",ineq:"Қос теңсіздіктің шешімдерін сана.",letexpr:"Өрнектің мәнін тап.",truth:"Пікір ақиқат па, жалған ба?",set:"Сан жиынға тиісті ме?",units:"Шамаларды түрлендір.",money:"Ақшаны сана.",change:"Қайтарымды есепте.",poly:"Бұрыштарын сана.",perim:"Периметрін тап.",area:"Ауданын тап.",sideFromArea:"Тіктөртбұрыштың енін тап.",volume:"Көлемін тап.",circle:"Радиус пен диаметрді есіңе түсір.",
 partOf:"Санның бөлігін тап.",wholeOf:"Бөлігі бойынша санды тап.",fracCmp:"Бөлшектерді салыстыр.",fracAdd:"Бөлшектерді қос.",percent:"Пайызды есепте.",sqcube:"Квадратын немесе кубын тап.",word:"Есепті оқып, шығар.",motion:"Қозғалысқа берілген есепті шығар.",work:"Өнімділікке берілген есепті шығар.",price:"Баға, сан, құн есебін шығар.",combo:"Нұсқалар санын тап.",weekdays:"Апта күнін анықта."};
for(const k of Object.keys(G)){const f=G[k];G[k]=p=>{const t=f(p);if(/\d/.test(t.q))t.say=SAY[k]||"Тапсырманы орында.";return t}}
U.register(G);window.G=G;
})();
