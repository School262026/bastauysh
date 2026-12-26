// Қазақ тілінің жалғаулары: үндестік заңы бойынша (сингармонизм + дыбыс үндестігі)
(function(){
const V="аәеоөұүыіиу",BACK="аоұы";
const isV=c=>"аәеоөұүыі".includes(c);
const lastV=w=>{for(let i=w.length-1;i>=0;i--)if(isV(w[i]))return w[i];return "а"};
const back=w=>BACK.includes(lastV(w))||/[у]$/.test(w)&&!/[әеөүі]/.test(w);
const L=w=>w.slice(-1);
const VOWELEND=w=>isV(L(w));                 // у, и сөз соңында дауыссыз сияқты: таудың, тауды
const SON=c=>"рйулмнңи".includes(c);           // үнді
const VOICED=c=>"жз".includes(c);               // ұяң (б,в,г,д сөз соңында қатаңға жақын)
const MNN=c=>"мнң".includes(c);
const pick2=(w,a,b)=>back(w)?a:b;
const K={
 plural:w=>{const c=L(w);const s=VOWELEND(w)||"рйуи".includes(c)?"л":"лмнңзж".includes(c)?"д":"т";return w+s+pick2(w,"ар","ер")},
 ilik:w=>{const c=L(w);const s=VOWELEND(w)||MNN(c)?"н":(SON(c)||VOICED(c))?"д":"т";return w+s+pick2(w,"ың","ің")},
 barys:w=>{const c=L(w);const s=(VOWELEND(w)||SON(c)||VOICED(c))?pick2(w,"ға","ге"):pick2(w,"қа","ке");return w+s},
 tabys:w=>{const c=L(w);const s=VOWELEND(w)?"н":(SON(c)||VOICED(c))?"д":"т";return w+s+pick2(w,"ы","і")},
 zhatys:w=>{const c=L(w);const s=(VOWELEND(w)||SON(c)||VOICED(c))?"д":"т";return w+s+pick2(w,"а","е")},
 shygys:w=>{const c=L(w);const s=MNN(c)?"н":(VOWELEND(w)||SON(c)||VOICED(c))?"д":"т";return w+s+pick2(w,"ан","ен")},
 komek:w=>{const c=L(w);const s=(VOWELEND(w)||SON(c))?"мен":VOICED(c)?"бен":"пен";return w+s}
};
const CASES=[["атау","кім? не?",w=>w],["ілік","кімнің? ненің?",K.ilik],["барыс","кімге? неге? қайда?",K.barys],["табыс","кімді? нені?",K.tabys],["жатыс","кімде? неде? қайда?",K.zhatys],["шығыс","кімнен? неден? қайдан?",K.shygys],["көмектес","кіммен? немен?",K.komek]];
window.KAZ={K,CASES,back,isV,lastV};
})();
