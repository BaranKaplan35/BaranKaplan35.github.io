/* Mahalle Arena — simülasyon: ihtiyaçlar, rutin, ekonomi, ilişkiler, hafıza, dedikodu, olaylar, oyunlar, diyalog */
(function(){
const MA=window.MA=window.MA||{};
const R=Math.random,pick=a=>a[Math.floor(R()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rint=(a,b)=>a+Math.floor(R()*(b-a+1));
const nowMs=()=>performance.now();
const VOW='aeıioöuüAEIİOÖUÜ';
const ek=MA.ek=(w,t,np)=>{const wd=w.split(' ').pop();let lv='e';for(let i=wd.length-1;i>=0;i--)if(VOW.includes(wd[i])){lv=wd[i].toLocaleLowerCase('tr');break}
 const back='aıou'.includes(lv)&&!/^(Cemal|Kemal|Celal|Hilal)$/.test(wd),ch=wd[wd.length-1].toLocaleLowerCase('tr'),endV=VOW.includes(ch),hard='fstkçşhp'.includes(ch);
 const s=t==='a'?(endV?'y':'')+(back?'a':'e'):t==='dan'?(hard?'t':'d')+(back?'an':'en'):t==='ı'?(endV?'y':'')+({a:'ı',ı:'ı',o:'u',u:'u',e:'i',i:'i',ö:'ü',ü:'ü'}[lv]||'i'):(endV?'y':'')+(back?'la':'le');
 return w+(np?'':"'")+s};
const DAYS=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'];

/* ---------- dünya durumu ---------- */
const W=MA.W={mins:3*1440+16*60+40,speed:1,rain:0,powerUntil:0,waterUntil:0,match:null,matchTonight:false,catLost:false,zamT:-9999,
 price:{ekmek:10,simit:15,cay:10,bakkal:45,tost:50},sales:{ekmek:0,simit:0,cay:0,bakkal:0,tost:0},
 ai:false,aiBusy:false,aiLast:0,aiBackoff:0,selected:'nermin',taxi:{state:'away',x:40},convos:0,aiConvos:0,lastHour:-1,lastTen:-1,lastTea:0,day:-1};
const hour=()=>(W.mins%1440)/60,dow=()=>Math.floor(W.mins/1440)%7,dayStart=()=>Math.floor(W.mins/1440)*1440;
const power=()=>W.mins>=W.powerUntil,water=()=>W.mins>=W.waterUntil,raining=()=>W.mins<W.rain;
MA.power=power;MA.raining=raining;MA.hour=hour;
const hhmm=()=>{const m=Math.floor(W.mins)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
MA.clock=()=>DAYS[dow()]+' '+hhmm();MA.hhmm=hhmm;

/* ---------- olay yolu ---------- */
const LS={};MA.on=(e,f)=>(LS[e]=LS[e]||[]).push(f);const emit=MA.emit=(e,d)=>(LS[e]||[]).forEach(f=>{try{f(d)}catch(err){console.error(err)}});
const feed=(text,hot,tag)=>emit('feed',{text,hot,tag,time:hhmm()});

/* ---------- mekânlar ---------- */
const CT=MA.CT={x:-11,z:-2.5},TT=MA.TT={x:-15.2,z:-2.5};
const SEATS=MA.SEATS={chess:[[CT.x-1.15,CT.z,Math.PI/2],[CT.x+1.15,CT.z,-Math.PI/2]],tavla:[[TT.x-1.15,TT.z,Math.PI/2],[TT.x+1.15,TT.z,-Math.PI/2]]};
const P=MA.P={
 kahve:{n:'Kahvehane',in:'kahvehanede',to:'kahvehaneye',counter:[-13,-4.0],slots:[[-16.6,-3.95],[-14.6,-3.95],[-11.6,-3.95],[-9.9,-3.95],[-16.6,-1.2],[-13,-1.3],[-9.9,-1.3],[-14.4,-1.2]]},
 bakkal:{n:'Bakkal',in:'bakkalda',to:'bakkala',counter:[-4.5,-4.0],slots:[[-5.7,-3.0],[-3.3,-3.0],[-4.5,-1.9],[-6.4,-1.5],[-2.6,-1.5]]},
 firin:{n:'Fırın',in:'fırında',to:'fırına',counter:[4.5,-4.0],slots:[[3.3,-3.0],[5.7,-3.0],[4.5,-1.9],[2.6,-1.5],[6.4,-1.5]]},
 muhtar:{n:'Muhtarlık',in:'muhtarlıkta',to:'muhtarlığa',counter:[13,-4.0],slots:[[11.8,-3.0],[14.2,-3.0],[13,-1.9],[11.2,-1.5]]},
 park:{n:'Park',in:'parkta',to:'parka',slots:[[-.6,9.3,'sit',Math.PI],[.6,9.3,'sit',Math.PI],[-1.6,7.3],[1.6,7.3],[-3.2,6.0],[3.0,6.2],[-9.6,8.6],[-4.6,5.5],[-8.2,5.3],[4.6,8.6],[8.6,7.6],[3.2,11]]},
 sokak:{n:'Sokak',in:'sokakta',to:'sokağa',slots:[[-19,-2.6],[-8.2,-3.2],[0,-3.2],[8.8,-2.0],[18.5,-2.8],[-18,12.4],[0,12.6],[10,12.4]]}
};
const HOMES=MA.HOMES={s1:{x:-15,door:[-15,13.2]},s2:{x:-5,door:[-5,13.2]},s3:{x:5,door:[5,13.2]},s4:{x:15,door:[15,13.2]},aw:{x:-21.5,door:[-21.5,-4.1]},ae:{x:21.5,door:[21.5,-4.1]}};
const EXITS={east:[34,-2.2],west:[-34,-2.2]};const TAXI_DOOR=MA.TAXI_DOOR=[9,-1.25];

/* ---------- komşular ---------- */
const all=[0,1,2,3,4,5,6],wk=[0,1,2,3,4];
const DEF=[
 {id:'riza',name:'Muhtar Rıza',call:'Rıza',role:'Mahallenin muhtarı',color:'#2f4f8f',hair:'#8a8a8a',home:'s1',job:{kind:'office',place:'muhtar',from:9,to:17,days:wk},money:900,tr:{social:.8,grumpy:.35,gossip:.5,generous:.5,skill:1},wake:7,sleep:23.2,desc:'gururlu, mahallesini sahiplenen, biraz kendini beğenmiş'},
 {id:'nermin',name:'Nermin Hoca',call:'Nermin',role:'Emekli edebiyat öğretmeni',color:'#7b4fbf',hair:'#c4c4c4',home:'s2',job:null,money:1400,tr:{social:.7,grumpy:.15,gossip:.3,generous:.8,skill:2},wake:6.5,sleep:22.6,desc:'bilge, nazik, satrançta çok iyi, öğüt vermeyi sever'},
 {id:'huseyin',name:'Bakkal Hüseyin',call:'Hüseyin',role:'Mahalle bakkalı',color:'#e67e22',hair:'#2b211a',home:'aw',job:{kind:'shop',place:'bakkal',from:8,to:21,days:all},money:700,tr:{social:.6,grumpy:.55,gossip:.75,generous:.3,skill:0},wake:7,sleep:23.5,desc:'hesabını bilen, dedikoduya bayılan, veresiye defterini dert eden'},
 {id:'ayse',name:'Fırıncı Ayşe',call:'Ayşe',role:'Fırın sahibi',color:'#d64545',hair:'#5a3a22',home:'s3',job:{kind:'shop',place:'firin',from:6,to:14,days:[0,1,2,3,4,5]},money:650,tr:{social:.75,grumpy:.2,gossip:.6,generous:.7,skill:0},wake:5.4,sleep:22,desc:'güler yüzlü, çalışkan, fırının kedisine düşkün'},
 {id:'cemal',name:'Kahveci Cemal',call:'Cemal',role:'Kahvehane işletmecisi',color:'#2e8b57',hair:'#1e1e1e',home:'aw',job:{kind:'shop',place:'kahve',from:8,to:23.5,days:all},money:500,tr:{social:.95,grumpy:.4,gossip:.9,generous:.5,skill:1},wake:7.2,sleep:24.2,desc:'herkesi tanıyan, şakacı, mahallenin haber merkezi'},
 {id:'deniz',name:'Deniz',call:'Deniz',role:'Üniversite öğrencisi',color:'#0f9fb5',hair:'#2a1d14',home:'s4',job:{kind:'away',place:'east',from:9,to:15,days:wk,label:'Üniversiteye'},money:250,tr:{social:.8,grumpy:.3,gossip:.4,generous:.45,skill:1},wake:8,sleep:25,desc:'meraklı, teknolojiye düşkün, biraz dağınık'},
 {id:'esra',name:'Hemşire Esra',call:'Esra',role:'Hemşire',color:'#e0609a',hair:'#3b2416',home:'ae',job:{kind:'away',place:'west',from:8,to:16,days:[0,1,2,4,5],label:'Hastaneye'},money:800,tr:{social:.55,grumpy:.3,gossip:.3,generous:.75,skill:1},wake:6.8,sleep:23,desc:'yorgun ama şefkatli, pratik, herkesin sağlığını dert eden'},
 {id:'kemal',name:'Taksici Kemal',call:'Kemal',role:'Taksici',color:'#7a5230',hair:'#2b2b2b',home:'ae',job:{kind:'taxi',from:10,to:18,days:[0,1,2,3,4,5]},money:600,tr:{social:.7,grumpy:.6,gossip:.6,generous:.4,skill:0},wake:8.5,sleep:24.3,desc:'konuşkan, trafikten şikâyetçi, futbol hastası'}
];
const A=MA.A=DEF.map(d=>Object.assign({},d,{x:0,z:0,tx:0,tz:0,rot:R()*6,want:null,hidden:false,insideAt:null,pose:'stand',seatRot:null,moving:false,act:null,onArrive:null,
 n:{hunger:rint(45,85),energy:rint(45,85),social:rint(30,75),fun:rint(30,75)},mem:[],rum:{},debts:{},say:null,sayUntil:0,talking:false,lastTalk:-999,thought:'',slot:null,face:null,earned:0,game:null,atWork:false}));
const byId=MA.byId=Object.fromEntries(A.map(a=>[a.id,a]));
const aff=MA.aff={},K=(a,b)=>a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;
const getAff=MA.getAff=(a,b)=>aff[K(a,b)]||0,addAff=(a,b,d)=>{aff[K(a,b)]=clamp(getAff(a,b)+d,-5,5)};
for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++)aff[K(A[i],A[j])]=rint(-1,2);
[['riza','nermin',2],['huseyin','kemal',-3],['ayse','esra',3],['cemal','riza',1],['deniz','nermin',3],['cemal','kemal',2],['huseyin','riza',-1]].forEach(([a,b,v])=>aff[K(byId[a],byId[b])]=v);
byId.kemal.debts.huseyin=120;byId.kemal.debtT={huseyin:W.mins-2000};
const addr=(x,from)=>x.id==='nermin'?'Hocam':x.id==='riza'?(from&&from.id==='deniz'?'Muhtar amca':'Muhtar'):x.call;
const nm=x=>x.id==='nermin'?'Nermin Hoca':x.id==='riza'?'Muhtar':x.call;
MA.nm=nm;
function remember(a,text,type,other,val){a.mem.unshift({t:W.mins,time:hhmm(),text,type,other,val:val||0});if(a.mem.length>14)a.mem.pop()}
function think(a,t){a.thought=t}
function say(a,t,ms){a.say=t;a.sayUntil=nowMs()+(ms||2900)/Math.min(W.speed,2)}
MA.say=say;
function mood(a){const n=a.n;let m=(n.hunger+n.energy+n.social+n.fun)/4;for(const x of a.mem.slice(0,4))if(W.mins-x.t<600)m+=x.val*4;return clamp(m,0,100)}
MA.mood=a=>{const m=mood(a);return{v:m,label:m>64?'keyifli':m>42?'idare eder':'huysuz'}};

/* ---------- yer ayırma ve hareket ---------- */
const occ={};
function release(a){if(a.slot){delete occ[a.slot];a.slot=null}}
function spot(a,place){release(a);const sl=P[place].slots;const free=sl.map((s,i)=>i).filter(i=>!occ[place+i]);
 if(!free.length){const s=pick(sl);return{x:s[0]+(R()-.5)*1.4,z:s[1]+(R()-.5)*1.2}}
 const i=pick(free);occ[place+i]=a.id;a.slot=place+i;const s=sl[i];return{x:s[0],z:s[1],sit:s[2]==='sit',rot:s[3]}}
function exitInside(a){if(!a.hidden)return;const w=a.insideAt;let p=null;
 if(w==='home')p=HOMES[a.home].door;else if(w&&w.startsWith('away:'))p=EXITS[w.slice(5)];else if(w==='car')p=TAXI_DOOR;
 if(p){a.x=p[0];a.z=p[1]}a.hidden=false;a.insideAt=null}
function goTo(a,x,z,cb){exitInside(a);a.pose='stand';a.seatRot=null;a.tx=x;a.tz=z;a.onArrive=cb||null}
function goHome(a,cb){if(a.hidden&&a.insideAt==='home'){cb&&cb();return}const d=HOMES[a.home].door;release(a);goTo(a,d[0],d[1],()=>{a.hidden=true;a.insideAt='home';cb&&cb()})}
function sitAt(a,s){if(s.sit){a.pose='sit';a.seatRot=s.rot}}
const ownerOf=p=>A.find(x=>x.job&&x.job.place===p&&(x.job.kind==='shop'||x.job.kind==='office'));
const isOpen=p=>{const o=ownerOf(p);return o&&o.atWork&&!o.hidden&&!o.moving};

/* ---------- rutin ---------- */
function sleepTime(a,h){if(a.sleep>=24){const s=a.sleep-24;return h>=s&&h<a.wake}return h>=a.sleep||h<a.wake}
function workTime(a,h){const j=a.job;return !!j&&j.days.includes(dow())&&h>=j.from&&h<j.to}
function endAct(a){if(a.act&&a.act.type==='work')a.atWork=false;release(a);a.pose='stand';a.seatRot=null;a.act=null}
function startSleep(a){let w=dayStart()+a.wake*60;if(W.mins>=w)w+=1440;think(a,pick(['Uykum geldi, eve gidiyorum','Yarın erken kalkacağım, yatma vakti','Gözlerim kapanıyor, iyi geceler']));
 a.act={type:'sleep',until:w};goHome(a)}
function startWork(a){const j=a.job,end=dayStart()+j.to*60;
 if(j.kind==='shop'||j.kind==='office'){const c=P[j.place].counter;release(a);goTo(a,c[0],c[1],()=>{a.atWork=true;a.want=0});a.act={type:'work',until:end,place:j.place};
  think(a,j.kind==='office'?'Mesai başladı, muhtarlığa gidiyorum':pick(['Dükkânı açma vakti','Müşteriler bekler, işe gidiyorum']))}
 else if(j.kind==='away'){const ex=EXITS[j.place];release(a);goTo(a,ex[0],ex[1],()=>{a.hidden=true;a.insideAt='away:'+j.place});a.act={type:'away',until:end};think(a,j.label+' gidiyorum')}
 else if(j.kind==='taxi'){release(a);goTo(a,TAXI_DOOR[0],TAXI_DOOR[1],()=>{a.hidden=true;a.insideAt='car';W.taxi.state='leaving';feed('Taksici Kemal taksisine binip yola çıktı.')});a.act={type:'taxi',until:end};think(a,'Taksiye gidiyorum, müşteri beklemez')}}
function startHang(a,place,mins,why){const s=spot(a,place);goTo(a,s.x,s.z,()=>sitAt(a,s));a.act={type:'hang',place,until:W.mins+(mins||rint(40,100))};if(why)think(a,why)}
function startBuy(a){const h=hour();const order=(h<12?['firin','bakkal','kahve']:['bakkal','kahve','firin']).filter(p=>ownerOf(p)!==a);
 const place=order.find(isOpen)||order[0];const s=spot(a,place);
 goTo(a,s.x,s.z,()=>arriveShop(a,place));a.act={type:'buy',place,until:W.mins+600};think(a,'Acıktım, '+P[place].to+' uğrayayım')}
function arriveShop(a,place){const o=ownerOf(place);
 if(o&&o.atWork&&!o.hidden){const item=place==='firin'?pick(['ekmek','simit']):place==='kahve'?'tost':'bakkal',pr=W.price[item],what=item==='bakkal'?pick(['peynir','süt','yumurta','makarna','zeytin']):item;
  a.act={type:'hang',place,until:W.mins+rint(10,25)};const c=P[place].counter;a.want=Math.atan2(c[0]-a.x,c[1]-a.z);
  if(a.money>=pr){a.money-=pr;o.money+=pr;o.earned+=pr;W.sales[item]++;a.n.hunger=clamp(a.n.hunger+45,0,100);remember(a,ek(P[place].n,'dan',1)+' '+what+' aldım','buy',o.id,1);
   if(!o.talking&&!a.talking)run(a,o,shopLines(a,o,item,pr,what),false);}
  else{if(!o.talking&&!a.talking)run(a,o,{l:[[0,'Veresiye yazar mısın '+addr(o,a)+'?'],[1,o.tr.generous>.4||getAff(a,o)>1?'Yazarım ama bu ay son':'Defter doldu, olmaz']],sum:a.call+', '+ek(o.call,'dan')+' veresiye istedi.',d:-1,fx:()=>{if(o.tr.generous>.4||getAff(a,o)>1){a.debts[o.id]=(a.debts[o.id]||0)+pr;a.n.hunger=clamp(a.n.hunger+45,0,100)}}},false)}}
 else{think(a,P[place].n+' kapalıymış, eve döneyim');remember(a,P[place].n+' kapalıydı, aç kaldım','closed',null,-1);a.act=null;startHomeAct(a,'eat')}}
function startHomeAct(a,kind){const m=kind==='eat'?rint(35,55):rint(50,110);a.act={type:'home',kind,until:W.mins+m};think(a,kind==='eat'?'Yemek vakti, eve gidiyorum':'Yoruldum, evde biraz dinleneyim');
 goHome(a,()=>{if(kind==='eat'){a.n.hunger=clamp(a.n.hunger+60,0,100)}})}
function decide(a){const h=hour();
 if(sleepTime(a,h))return startSleep(a);
 if(workTime(a,h))return startWork(a);
 const hun=(100-a.n.hunger)/100,soc=(100-a.n.social)/100,fun=(100-a.n.fun)/100,en=(100-a.n.energy)/100,rn=raining(),night=h>=20.5||h<6;
 const o=[
  ['buy',hun*hun*2.2*(a.money>15?1:.3)],
  ['eat',(h>=18.5&&h<21?1.4:.15)*hun+.02],
  ['kahve',soc*(.5+a.tr.social)+(W.match?3:0)+(rn?.4:0)],
  ['park',rn||night?0:soc*.5+fun*.35+.05],
  ['play',fun*.85],
  ['stroll',rn?0:.18],
  ['rest',en*.9+(h>=21?.5:0)],
  ['cat',W.catLost&&!rn?.5:0],
  ['paper',isOpen('muhtar')&&a.id!=='riza'?.12:0]];
 const ws=o.map(([k,v])=>[k,Math.max(0,v)**2+.005]);let s=R()*ws.reduce((t,x)=>t+x[1],0),ch='stroll';for(const[k,v]of ws){s-=v;if(s<=0){ch=k;break}}
 if(ch==='buy')return startBuy(a);
 if(ch==='eat')return startHomeAct(a,'eat');
 if(ch==='rest')return startHomeAct(a,'rest');
 if(ch==='kahve')return startHang(a,'kahve',null,W.match?'Maç başlıyor, kahveye koşayım!':pick(['Kahvede biraz oturup laflayayım','Bir çay içsem iyi olur','Kahvede ne var ne yok bakayım']));
 if(ch==='park')return startHang(a,'park',null,pick(['Parkta biraz hava alayım','Bankta oturup kafa dinleyeyim']));
 if(ch==='play'){startHang(a,'kahve',rint(50,90),pick(['Canım sıkıldı, kahvede bir el tavla atarım','Biri satranç oynar mı acaba?']));a.act.wantsGame=true;return}
 if(ch==='cat'){const s=pick([...P.park.slots,...P.sokak.slots]);goTo(a,s[0],s[1],()=>{if(W.catLost&&R()<.3)foundCat(a)});a.act={type:'hang',place:'sokak',until:W.mins+20};think(a,'Fırının kedisini arayayım');return}
 if(ch==='paper'){const s=spot(a,'muhtar');goTo(a,s.x,s.z,()=>{const r=byId.riza;if(r.atWork&&!r.talking&&!a.talking)run(a,r,pick(PAPER)(a,r),false)});a.act={type:'hang',place:'muhtar',until:W.mins+rint(15,30)};think(a,'Muhtarlıkta bir işim var');return}
 const sp=pick(['park','sokak','sokak']);startHang(a,sp,rint(15,30),pick(['Biraz yürüyüş iyi gelir','Mahallede bir tur atayım']))}

/* ---------- dedikodu ---------- */
const RUMS=MA.RUMS={};let rumN=0;
const RT=['{s} piyangodan para kazanmış','{s} gizlice yemek kursuna gidiyormuş','{s} İstanbul\'a taşınacakmış','{s} internette ünlü olmuş','{s} yeni araba bakıyormuş','{s} muhtarlığa aday olacakmış','{s} evlenecekmiş','{s} gece yarısı balkonda şarkı söylüyormuş','{s} sokak kedisine Paşa adını koymuş','{s} saz kursuna yazılmış','{s} çocukluk aşkıyla karşılaşmış'];
const MUT=[', hem de büyük ikramiye',' ama kimseye söylemiyormuş',', herkes konuşuyor',', kesin bilgi',' ve bütün mahalleyi davet edecekmiş',', üstelik bu ilk değilmiş'];
function seedRumor(teller,subj,text){const s=subj||pick(A.filter(x=>x!==teller));const id='r'+(++rumN);const t=text||pick(RT).replace('{s}',nm(s));RUMS[id]={id,subj:s.id,text:t,origin:teller.id};teller.rum[id]={text:t,src:null};return id}
const knowers=id=>A.filter(x=>x.rum[id]).length;

/* ---------- diyalog ---------- */
const GREET=h=>h<11?['Günaydın {b}!','Hayırlı sabahlar {b}']:h<17?['Selam {b}, nasılsın?','Merhaba {b}, ne var ne yok?']:h<21?['İyi akşamlar {b}','Akşam akşam nereye {b}?']:['Hâlâ ayakta mısın {b}?','Gecenin bu saatinde ne yapıyorsun {b}?'];
const SMALL=[
 ['Akşama ne pişiriyorsun?','Mercimek çorbası, yanına pilav','Canım çekti şimdi'],['Televizyondaki dizi başladı, izliyor musun?','Her bölüm ağlatıyor beni','Bu hafta final varmış'],
 ['Torunlar hafta sonu gelecek','Ne güzel, ev şenlenir'],['Balığa çıkmayı düşünüyorum','Bu havada mı? Üşürsün','Çay termosu yanımda'],
 ['Komşunun oğlu üniversiteyi kazanmış','Maşallah, çok çalıştı o çocuk'],['Bahçeye domates diktim','Bu yıl bol olsun','Sana da getiririm'],
 ['Elektrik faturası geldi, dudak uçuklatıyor','Bizimki de öyle, kombiyi kısıyoruz'],['Dün gece rüyamda deniz gördüm','Hayra yorulur, para gelecek demek'],
 ['Yeni açılan markete gittin mi?','Gittim ama bizim bakkal gibisi yok'],['Bu kış soğuk geçecekmiş','Odunları şimdiden alalım o zaman'],
 ['Gazetede bulmaca vardı, çözemedim','Ver bakayım, birlikte bakarız'],['Kahvenin çayı bugün bir başka','Cemal yeni demlik almış diyorlar'],
 ['Parka yeni banklar koyacaklarmış','Muhtar söz verdi, bakalım'],['Pazarda maydanoz bile pahalanmış','Her şeye zam geliyor'],
 ['Bayramda memlekete gidiyor musun?','Gidiyoruz, Konya\'ya','Selam söyle oralara'],['Akşam yürüyüşe çıkalım mı?','Olur, sahile kadar gideriz'],
 ['İnternetten ayakkabı aldım, küçük geldi','Değiştir, iade hakkın var'],['Çocuklar top oynarken cam kırmışlar','Bizim zamanımızda da kırılırdı'],
 ['Bugün mahalle ne kadar sessiz','Fırtına öncesi sessizlik bu'],['Yarın erken kalkmam lazım','Ben de, alarmı üç kere kurdum'],
 ['Sen çaycı mısın kahveci mi?','Çay tabii, kahve bayramda'],['Eskiden bu sokaktan at arabaları geçerdi','Şimdi taksiler geçiyor'],
 ['Fırından mis gibi koku geliyor','Ayşe poğaçaları çıkarmış'],['Telefonumu güncelledim, her şeyin yeri değişti','Bana da oldu, tuşları bulamıyorum'],
 ['Kızım yurtdışına gitmek istiyor','Gençler hep uzağı ister','İçim el vermiyor'],['Bahar gelince bahçede mangal yapalım','Mahalleyi topla, ben de geleyim'],
 ['Sabah ezanından önce uyandım, uyku tutmadı','Çay demle, kitap oku','Öyle yaptım zaten']];
const ROLE={
 riza:[['Mahalleye yeni çöp konteyneri geliyor','Nihayet, iyi haber'],['Bugün muhtarlığa üç dilekçe geldi','Muhtarlık zor iş vallahi'],['Belediyeyle görüştüm, yol yapılacak','Seçim yaklaşınca hep yapılır zaten']],
 nermin:[['Bir öğrencim ziyarete geldi, mühendis olmuş','Ne mutlu size Hocam'],['Eski bir romanı yeniden okudum','Kitap kurdusunuz Hocam'],['Gençler artık hiç mektup yazmıyor','Mesaj atıyorlar Hocam, aynı şey']],
 huseyin:[['Peynir fiyatları yine arttı','Bakkala da zor'],['Veresiye defteri doldu taştı','Herkes ay başını bekliyor'],['Toptancı bu hafta malı geç getirdi','Raflar boş kaldı o yüzden']],
 ayse:[['Bu sabah yüz simit çıkardım','Ellerine sağlık'],['Fırının kedisi yine tezgâha çıktı','O kedi fırının maskotu'],['Odun fırını gibisi yok, değil mi?','Ekmeğin tadı ondan']],
 cemal:[['Bugün kaç demlik çay demledim bilmiyorum','Senin çayın meşhur'],['Kahvenin tavlası eskidi, yenisini alacağım','Zarları da değiştir, hep düşeş atıyorlar'],['Kahvede herkes maç konuşuyor','Konuşmak bedava tabii']],
 deniz:[['Final haftası, uykusuzum','Çalışan kazanır'],['Yapay zekâ dersinde proje yapıyoruz','Anlat bakalım, ne işe yarıyormuş','Mahalleyi simüle ediyoruz!'],['Kütüphane çok kalabalıktı','Sınav zamanı herkes oraya koşar']],
 esra:[['Hastanede nöbet çok yorucuydu','Allah kolaylık versin'],['Herkes grip olmuş, dikkat edin','Sağ ol, sen de dinlen'],['Acilde bugün hiç oturmadım','Ayakta uyuyacaksın kızım']],
 kemal:[['Bugün havaalanına iki sefer yaptım','Taksicinin yolu bitmez'],['Trafik felaket, köprü kilitlendi','Sen yine iyi idare ediyorsun'],['Akşam maç var, yine kaybederiz','Moralini bozma, bu sefer olur']]};
const PAPER=[(a,r)=>({l:[[0,'İkametgâh lazım '+addr(r,a)],[1,'Hemen çıkarıyorum, otur bir çay iç']],sum:a.call+' muhtarlıktan ikametgâh aldı.',d:1}),
 (a,r)=>({l:[[0,'Sokak lambası yanmıyor, dilekçe vereceğim'],[1,'Yazdım, belediyeye ileteceğim'],[0,'Bu üçüncü dilekçe ama']],sum:a.call+' lamba için dilekçe verdi.',d:0}),
 (a,r)=>({l:[[0,'Parka bir kamelya yapsak?'],[1,'Güzel fikir, bütçeye bakarız']],sum:a.call+' muhtara parka kamelya önerdi.',d:1})];
function shopLines(a,o,item,pr,what){const L={ekmek:[['Bir ekmek lütfen '+addr(o,a)],['Buyur, sıcacık. '+pr+' lira']],simit:[['İki simit ver, çayın yanına'],['Al bakalım, susamı bol']],tost:[['Bir kaşarlı tost, bir de çay'],['Hemen geliyor, çayın taze']],bakkal:[['Biraz '+what+' alayım '+addr(o,a)],[pick(['Hemen veriyorum','Peynir taze geldi bugün'])]]}[item];
 return{l:[[0,L[0][0]],[1,L[1][0]]],sum:a.call+', '+P[o.job.place].in+' '+what+' aldı.',d:0}}
const fill=(t,a,b)=>t.replace(/\{a\}/g,addr(a,b)).replace(/\{b\}/g,addr(b,a));
function topics(a,b){const T=[],h=hour(),ag=getAff(a,b);
 T.push([1,()=>{const s=pick(SMALL);const l=[[0,s[0]],[1,b.tr.grumpy>.5&&R()<.4?pick(['Bana ne bundan','Neyse ne, boş ver']):s[1]]];if(s[2])l.push([0,s[2]]);return{l,sum:a.call+' ile '+b.call+' '+P[a.act&&a.act.place||'sokak'].in+' laflayıp dertleşti.',d:R()<.5?1:0}}]);
 if(ROLE[a.id])T.push([1,()=>{const s=pick(ROLE[a.id]);const l=s.map((x,i)=>[i%2,x]);return{l,sum:a.call+' '+ek(b.call,'a')+' işlerini anlattı.',d:1}}]);
 if(a.n.hunger<35)T.push([1.6,()=>({l:[[0,pick(['Karnım zil çalıyor','Sabahtan beri bir şey yemedim'])],[1,isOpen('firin')?'Fırına uğra, Ayşe simit çıkarmış':'Bakkaldan bir şeyler al bari']],sum:a.call+' acıktığından yakındı.',d:0})]);
 if(a.n.energy<30)T.push([1,()=>({l:[[0,'Gözlerim kapanıyor'],[1,'Bu akşam erken yat'],[0,'Keşke yatabilsem']],sum:a.call+' çok yorgun olduğunu söyledi.',d:0})]);
 if(a.n.fun<35&&a.act&&a.act.place==='kahve')T.push([1,()=>({l:[[0,'Canım çok sıkılıyor'],[1,'Bir el tavla atalım o zaman'],[0,'Yenilmeye hazır ol!']],sum:a.call+' ile '+b.call+' oyun sözü verdi.',d:1,fx:()=>{a.n.fun+=5}})]);
 if(a.money<90)T.push([2.2,()=>{const ok=b.money>250&&(b.tr.generous+ag*.08)>.5,amt=rint(5,15)*10;
  return ok?{l:[[0,'Bu ay çok sıkıştım, elimde para kalmadı'],[1,'Al şu '+amt+' lirayı, sonra verirsin'],[0,'Sağ ol '+addr(b,a)+', unutmam bu iyiliği']],sum:b.call+', '+ek(a.call,'a')+' '+amt+' lira borç verdi.',d:2,hot:false,fx:()=>{b.money-=amt;a.money+=amt;a.debts[b.id]=(a.debts[b.id]||0)+amt;a.debtT=a.debtT||{};a.debtT[b.id]=W.mins;remember(a,b.call+' bana '+amt+' lira borç verdi','lend',b.id,2);remember(b,ek(a.call,'a')+' '+amt+' lira borç verdim','lent',a.id,0)}}
  :{l:[[0,'Elimde hiç para kalmadı'],[1,b.tr.grumpy>.45?'Bana mı kaldın? Benim de yok':'Valla benim de durumum yok']],sum:a.call+' '+ek(b.call,'dan')+' borç istedi ama alamadı.',d:-1,fx:()=>remember(a,b.call+' bana borç vermedi','refuse',b.id,-1)}}]);
 if(a.debts[b.id]&&a.money>a.debts[b.id]+60)T.push([2.4,()=>{const amt=a.debts[b.id];return{l:[[0,'Borcunu getirdim '+addr(b,a)+', '+amt+' lira'],[1,'Acelesi yoktu, sağ ol']],sum:a.call+', '+ek(b.call,'a')+' borcunu ödedi.',d:1,fx:()=>{a.money-=amt;b.money+=amt;delete a.debts[b.id];remember(b,a.call+' borcunu ödedi','repaid',a.id,1)}}}]);
 if(b.debts[a.id]&&W.mins-((b.debtT||{})[a.id]||0)>1200)T.push([1.6,()=>({l:[[0,'Benim borç ne oldu '+addr(b,a)+'?'],[1,pick(['Ay başını bekle biraz','Haftaya, söz'])],[0,'Bekliyoruz bakalım']],sum:a.call+', '+ek(b.call,'dan')+' borcunu istedi.',d:-1,fx:()=>{b.debtT=b.debtT||{};b.debtT[a.id]=W.mins}})]);
 for(const id of Object.keys(a.rum)){if(b.rum[id])continue;const r=RUMS[id],subj=byId[r.subj];
  if(subj===b)T.push([a.tr.gossip*.45,()=>{const t=a.rum[id].text;return{l:[[0,'Senin hakkında bir şey duydum...'],[1,'Ne duydun?'],[0,'Diyorlar ki '+t.replace(nm(b),'sen').replace(/mış$/,'mışsın')],[1,pick(['Kim uyduruyor bunları? Hepsi yalan!','Bu mahallede hiç sır kalmıyor!'])]],sum:b.name+' hakkındaki dedikoduyu öğrendi ve çok kızdı!',hot:true,d:-1,fx:()=>{b.rum[id]={text:t,src:a.id};const src=a.rum[id].src?byId[a.rum[id].src]:a;addAff(b,src,-2);remember(b,src.call+' hakkımda dedikodu yaymış','gossiped',src.id,-2);b.n.fun=clamp(b.n.fun-12,0,100)}}}]);
  else if(subj!==a)T.push([a.tr.gossip*2.2,()=>{let t=a.rum[id].text;if(R()<a.tr.gossip*.4&&!/(ikramiye|söylemiyormuş|konuşuyor|kesin|davet|ilk değil)/.test(t))t+=pick(MUT);
   const ra=getAff(b,subj),rx=ra>=2?pick(['Yok artık! Sevindim onun adına',ek(nm(subj),'a')+' yakışmaz, inanmam']):ra<=-2?pick(['Hiç şaşırmadım','Ondan her şey beklenir']):pick(['Vallahi mi? Kimden duydun?','Sus, inanmam!']);
   const src=a.rum[id].src?byId[a.rum[id].src]:null;
   return{l:[[0,pick(['Duydun mu? ','Aramızda kalsın, ','Kulağıma geldi, '])+t+'!'],[1,rx],[0,src&&R()<.6?'Ben de '+ek(nm(src),'dan')+' duydum':'Herkes konuşuyor']],sum:a.call+', '+ek(b.call,'a')+' "'+t+'" dedikodusunu anlattı.',d:1,fx:()=>{b.rum[id]={text:t,src:a.id};const k=knowers(id);if(k===4||k===6)feed('Dedikodu yayılıyor: "'+RUMS[id].text+'" artık '+k+' kişinin ağzında.',true)}}}]);}
 const win=a.mem.find(m=>m.type==='win'&&W.mins-m.t<1440);if(win)T.push([1.2,()=>{const o=byId[win.other];return b===o?{l:[[0,'Az önceki oyunu hatırlıyor musun '+addr(b,a)+'?'],[1,'Şans eseri kazandın'],[0,'Rövanş ne zaman istersen']],sum:a.call+', '+ek(b.call,'a')+' yendiği oyunu hatırlattı.',d:-1}:{l:[[0,'Bugün '+ek(nm(o),'ı')+' '+win.game+' yendim!'],[1,pick(['Helal olsun! Sırada ben varım','Valla mı? İnanmam'])]],sum:a.call+' '+ek(nm(o),'ı')+' yendiğini anlattı.',d:1}}]);
 if(ag<=-3)T.push([2.6,()=>{const debt=a.debts[b.id]||b.debts[a.id];return{l:[[0,debt&&b.debts[a.id]?'Hâlâ borcunu vermedin '+addr(b,a)+'!':pick(['Sen geçen gün beni kimlere çekiştirdin?','Senin yüzünden bütün mahalle konuşuyor'])],[1,pick(['Ne çekiştirmesi, sen kendine bak!','Bana bak, sesini yükseltme!'])],[0,'Konuşmayalım daha iyi']],sum:a.name+' ile '+b.name+' kavga etti!',hot:true,d:-1,leave:true,
  fx:()=>{a.n.fun=clamp(a.n.fun-12,0,100);b.n.fun=clamp(b.n.fun-12,0,100);remember(a,b.call+' ile kavga ettik','fight',b.id,-3);remember(b,a.call+' ile kavga ettik','fight',a.id,-3);
   const wit=A.find(x=>x!==a&&x!==b&&!x.hidden&&Math.hypot(x.x-a.x,x.z-a.z)<7);if(wit){seedRumor(wit,a,nm(a)+' ile '+nm(b)+' kavga etmiş');feed(wit.call+' kavgayı gördü, haberi yaymaya hazırlanıyor.')}}}}]);
 const f=a.mem.find(m=>m.type==='fight'&&m.other===b.id);if(f&&a.tr.generous>.4)T.push([1.5,()=>({l:[[0,'Geçen gün için kusura bakma '+addr(b,a)],[1,b.tr.grumpy>.5?'Bir düşüneyim...':'Boş ver, olur öyle şeyler']],sum:a.call+' ile '+b.call+' barıştı.',d:b.tr.grumpy>.5?1:3,fx:()=>{a.mem=a.mem.filter(m=>m!==f);remember(a,b.call+' ile barıştık','makeup',b.id,2);remember(b,a.call+' ile barıştık','makeup',a.id,2)}})]);
 if(ag>=3)T.push([.8,()=>({l:[[0,'Sen olmasan bu mahalle çekilmez '+addr(b,a)],[1,'Asıl sen olmasan']],sum:a.call+' ile '+b.call+' arasında sıcak bir sohbet geçti.',d:1})]);
 if(raining())T.push([1.2,()=>({l:[[0,pick(['Şemsiyeyi evde unuttum','Bu yağmur hiç dinmeyecek mi?'])],[1,'Otur biraz, diner birazdan']],sum:a.call+' ile '+b.call+' yağmuru konuştu.',d:0})]);
 if(!water())T.push([1.3,()=>({l:[[0,'Sular yine kesik, bulaşıklar birikti'],[1,'Belediye akşama gelir dedi']],sum:a.call+' su kesintisinden yakındı.',d:0})]);
 if(!power())T.push([1.5,()=>({l:[[0,'Elektrik ne zaman gelecek?'],[1,'Muhtara sor, o bilir']],sum:a.call+' ile '+b.call+' elektrik kesintisini konuştu.',d:0})]);
 if(W.catLost)T.push([1.4,()=>({l:[[0,'Fırının kedisi kaybolmuş, gördün mü?'],[1,'Görmedim, ben de bakarım']],sum:a.call+' kayıp kediyi sordu.',d:1})]);
 if(W.mins-W.zamT<720)T.push([1.4,()=>({l:[[0,'Ekmeğe zam gelmiş, duydun mu?'],[1,'Duydum, '+W.price.ekmek+' lira olmuş'],[0,'Maaşa zam yok ama']],sum:a.call+' ile '+b.call+' zammı konuştu.',d:0})]);
 if(W.matchTonight&&!W.match)T.push([1.2,()=>({l:[[0,'Akşam maç var, kahvede misin?'],[1,pick(['Kaçırır mıyım hiç','Gelirim ama kaybederlerse küserim'])]],sum:a.call+' ile '+b.call+' akşamki maçı konuştu.',d:1})]);
 if(W.match)T.push([2,()=>({l:[[0,pick(['Hakem bizi yakıyor!','Bu defans ne böyle?'])],[1,pick(['Sabret, ikinci yarı bizim','Hocayı değiştirsinler artık'])]],sum:a.call+' ile '+b.call+' maçı yorumladı.',d:1})]);
 return T}
function gen(a,b){const T=topics(a,b);let s=R()*T.reduce((t,x)=>t+x[0],0),f=T[0][1];for(const[w,fn]of T){s-=w;if(s<=0){f=fn;break}}
 const c=f();if(W.mins-a.lastTalk>180&&R()<.45)c.l.unshift([0,pick(GREET(hour()))]);c.l=c.l.map(([w,t])=>[w,fill(t,a,b)]);return c}

/* ---------- konuşmayı oynat ---------- */
function run(a,b,c,counted=true){a.talking=b.talking=true;a.face=b;b.face=a;let i=0;
 const step=()=>{if(i>=c.l.length){a.talking=b.talking=false;a.face=b.face=null;a.lastTalk=b.lastTalk=W.mins;
   a.n.social=clamp(a.n.social+16,0,100);b.n.social=clamp(b.n.social+16,0,100);addAff(a,b,c.d||0);c.fx&&c.fx();
   if(counted){W.convos++;if(c.tag)W.aiConvos++}
   if(counted&&(c.d>=2||c.d<=-2||c.hot||c.tag||R()<.7))feed(c.sum,c.hot,c.tag);else if(!counted&&R()<.5)feed(c.sum);
   emit('talk',{a,b,c});if(c.leave){endAct(a);a.act=null}return}
  const [w,t]=c.l[i];const sp=w?b:a;say(sp,t,clamp(t.length*60+1100,1800,4200));emit('line',{who:sp,text:t,to:w?a:b});i++;setTimeout(step,clamp(t.length*55+1000,1700,3600)/Math.min(W.speed,2.5))};step()}
MA.run=run;

/* ---------- gerçek yapay zekâ ---------- */
function profile(x){const m=MA.mood(x);return nm(x)+' ('+x.role+'). Kişilik: '+x.desc+'. Ruh hali: '+m.label+'. Tokluk '+Math.round(x.n.hunger)+'/100, enerji '+Math.round(x.n.energy)+'/100, eğlence '+Math.round(x.n.fun)+'/100. Parası '+Math.round(x.money)+' TL'+(Object.keys(x.debts).length?', borçları: '+Object.entries(x.debts).map(([k,v])=>ek(byId[k].call,'a')+' '+v+' TL').join(', '):'')+'. Son anıları: '+(x.mem.slice(0,4).map(m=>m.text).join('; ')||'yok')+'. Bildiği dedikodular: '+(Object.values(x.rum).slice(-3).map(r=>r.text).join('; ')||'yok')+'.'}
function prompt(a,b){const ev=[];if(raining())ev.push('yağmur yağıyor');if(!power())ev.push('elektrik kesik');if(!water())ev.push('sular kesik');if(W.catLost)ev.push('fırının kedisi kayıp');if(W.match)ev.push('kahvede maç izleniyor');if(W.matchTonight&&!W.match)ev.push('akşam maç var');if(W.mins-W.zamT<720)ev.push('ekmeğe zam geldi');
 return 'Bir Türk mahallesi simülasyonunda iki komşunun kısa ve doğal bir sohbetini yaz.\n'+
 'A: '+profile(a)+'\nB: '+profile(b)+'\nAralarındaki ilişki puanı: '+getAff(a,b)+' (-5 düşman, 0 nötr, +5 çok yakın).\n'+
 'Yer: '+P[(a.act&&a.act.place)||'sokak'].n+'. Zaman: '+MA.clock()+'. Mahallede: '+(ev.join(', ')||'sakin bir gün')+'.\n'+
 'Kurallar: 2-4 replik, her replik en fazla 14 kelime; günlük, samimi Türkçe; karakterlerin durumuna, anılarına ve ilişkisine uygun; gerçek kişi, marka, takım adı, küfür ve politika yok; birbirlerine isimleriyle ya da "Hocam", "Muhtar" gibi hitap edebilirler.\n'+
 'Sadece şu JSON\'u döndür: {"lines":[{"who":"A","text":"..."}],"summary":"üçüncü şahıs, tek cümle, isimlerle","affinity":0,"rumor":null,"rumor_about":null,"lend":0}\n'+
 'affinity: sohbetin ilişkiye etkisi, -3 ile 3 arası tam sayı. rumor: A yeni bir masum dedikodu uydurup söylediyse metni (örn. "Kemal saz kursuna yazılmış"), yoksa null. rumor_about: dedikodunun konusu olan kişinin kimliği ('+A.map(x=>x.id+'='+x.call).join(', ')+') ya da null. lend: B, A\'ya borç para verdiyse miktar (TL), yoksa 0.'}
async function aiConvo(a,b){W.aiBusy=true;W.aiLast=nowMs();say(a,'…',6000);
 try{const v=await MA.sample.json(prompt(a,b),{modelTier:'quick'});if(!v||!Array.isArray(v.lines))return null;
  const l=v.lines.filter(x=>x&&(x.who==='A'||x.who==='B')&&typeof x.text==='string'&&x.text.trim()).slice(0,5).map(x=>[x.who==='A'?0:1,x.text.trim().slice(0,140)]);if(l.length<2)return null;
  const d=clamp(Math.round(+v.affinity||0),-3,3),lend=clamp(Math.round(+v.lend||0),0,300),ra=typeof v.rumor==='string'&&v.rumor.trim()?v.rumor.trim().slice(0,110):null,rs=ra&&byId[v.rumor_about]?byId[v.rumor_about]:null;
  const sum=typeof v.summary==='string'&&v.summary.trim()?v.summary.trim().slice(0,180):a.call+' ile '+b.call+' sohbet etti.';
  return{l,sum,d,tag:'YZ',hot:d<=-2,fx:()=>{remember(a,sum,'talk',b.id,d);remember(b,sum,'talk',a.id,d);
   if(lend&&b.money>=lend){b.money-=lend;a.money+=lend;a.debts[b.id]=(a.debts[b.id]||0)+lend;a.debtT=a.debtT||{};a.debtT[b.id]=W.mins}
   if(ra&&rs&&rs!==a){const id=seedRumor(a,rs,ra);b.rum[id]={text:ra,src:a.id};feed('Yeni dedikodu doğdu: "'+ra+'"',false,'YZ')}}}}
 catch(e){if(e&&e.code==='rate_limited')W.aiBackoff=nowMs()+90000;if(e&&e.code==='not_granted'){W.ai=false;emit('ai',false)}return null}
 finally{W.aiBusy=false}}
MA.enableAI=async()=>{try{if(!window.claude||!window.claude.use)return false;const s=await window.claude.use('sample');if(!s)return false;MA.sample=s;W.ai=true;
  const c=A.filter(x=>!x.hidden&&!x.talking&&!x.game&&!x.moving);let pair=null;for(const x of c){const y=c.find(o=>o!==x&&Math.hypot(o.x-x.x,o.z-x.z)<6);if(y){pair=[x,y];break}}
  if(pair)startConvo(pair[0],pair[1],true);return true}catch(e){return false}};
function startConvo(a,b,forceAI){a.talking=b.talking=true;a.face=b;b.face=a;
 const useAI=W.ai&&MA.sample&&!W.aiBusy&&nowMs()>W.aiBackoff&&(forceAI||nowMs()-W.aiLast>6000);
 if(useAI)aiConvo(a,b).then(v=>run(a,b,v||gen(a,b)));else run(a,b,gen(a,b))}

/* ---------- oyunlar ---------- */
const G=MA.games={chess:null,tavla:null};
const DIE=['','yek','dü','se','cihar','penç','şeş'],DBL={1:'Hep yek',2:'Dubara',3:'Dü se',4:'Dört cihar',5:'Pencü penç',6:'Düşeş'};
const call=(x,y)=>x===y?DBL[x]+'!':(x<y&&([x,y]=[y,x]),x===6&&y===5?'Şeş beş':DIE[x]+' '+DIE[y]);
function freeTable(){const f=['chess','tavla'].filter(k=>!G[k]);return f.length?pick(f):null}
function startGame(kind,a,b){const g={kind,p:[a,b],ready:0,started:false,over:false,ply:0,moves:[],log:[]};G[kind]=g;
 [a,b].forEach((x,i)=>{release(x);x.game=g;x.act={type:'game',place:'kahve',until:null};const s=SEATS[kind][i];goTo(x,s[0],s[1],()=>{x.pose='sit';x.seatRot=s[2];g.ready++;if(g.ready===2)begin(g)})});
 say(a,'Bir el '+(kind==='chess'?'satranç':'tavla')+' atalım mı '+addr(b,a)+'?',2600);setTimeout(()=>say(b,pick(['Olur, hazır ol!','Atalım, kaybeden çayları ısmarlar!'])),1400);
 feed(a.name+' ile '+b.name+' kahvehanede '+(kind==='chess'?'satranç':'tavla')+' oynamaya oturdu.');emit('game',g)}
function glog(g,who,t){g.log.push({who,t});if(g.log.length>6)g.log.shift();say(who,t,3200);emit('game',g)}
function begin(g){g.started=true;if(g.kind==='chess'){g.b=MA.chess.init();g.turn='w';g.last=null}else{g.pips=[100,100];g.turn=0;g.dice=null}tick(g)}
function tick(g){if(g.over)return;const delay=Math.max(90,(g.kind==='chess'?1100:1400)/W.speed);setTimeout(()=>{if(g.over)return;if(g.started&&g.p.some(x=>x.n.hunger<6||sleepTime(x,hour()))){const q=g.p.find(x=>x.n.hunger<6||sleepTime(x,hour()));say(q,q.n.hunger<6?'Karnım çok acıktı, oyunu bırakıyorum':'Uykum geldi, yarın devam ederiz',3000);return endGame(g,null,'yarıda')}g.kind==='chess'?chessMove(g):tavlaRoll(g);tick(g)},delay)}
function chessMove(g){const C=MA.chess,c=g.turn,me=g.p[c==='w'?0:1],op=g.p[c==='w'?1:0];
 const m=C.choose(g.b,c,me.tr.skill);if(!m){return endGame(g,C.inCheck(g.b,c)?op:null,C.inCheck(g.b,c)?'mat':'pat')}
 const s=C.san(g.b,m);g.b=C.apply(g.b,m);g.moves.push(s);g.last=m;g.ply++;g.turn=c==='w'?'b':'w';emit('chessmove',{g,m});
 if(m.cap&&m.cap[1]==='Q')glog(g,op,pick(['Vezirim gitti!','Olamaz, vezirim!','Bunu nasıl görmedim?']));
 else if(s.includes('#'))glog(g,me,'Mat! '+pick(['Oyun bitti.','Bir çay daha ısmarla bakalım.']));
 else if(s.includes('+')&&R()<.7)glog(g,me,pick(['Şah!','Şah, kaç bakalım!']));
 else if(m.cap&&R()<.4)glog(g,me,pick(['Bu taşı alıyorum.','Teşekkürler, afiyetle!','Bedava taş!']));
 else if(R()<.07)glog(g,me,pick(['Sıra sende, uyuma','Bu hamleyi beklemiyordun','Çaylar soğudu Cemal!','Düşünme bu kadar '+addr(op,me)]));
 if(m.cap&&V(m.cap)>=5&&R()<.5){const k=A.find(x=>x.act&&x.act.place==='kahve'&&!x.game&&!x.hidden&&!x.talking);if(k)setTimeout(()=>say(k,pick(['Vay be!','Ben olsam öyle oynamazdım','Hah, işte şimdi oldu!'])),1200)}
 const C2=MA.chess;if(!C2.legal(g.b,g.turn).length)return endGame(g,C2.inCheck(g.b,g.turn)?me:null,C2.inCheck(g.b,g.turn)?'mat':'pat');
 if(g.ply>=80)endGame(g,null,'süre')}
const V=c=>MA.chess.V[c[1]];
function tavlaRoll(g){const i=g.turn,me=g.p[i],op=g.p[1-i];const d1=rint(1,6),d2=rint(1,6),mv=d1===d2?4*d1:d1+d2;g.dice=[d1,d2];g.rollT=nowMs();g.pips[i]=Math.max(0,g.pips[i]-mv);g.ply++;
 glog(g,me,call(d1,d2));if(d1===d2&&R()<.5)setTimeout(()=>{if(!g.over)say(op,pick(['Zarları değiştirelim!','Yine mi çift? Hile var bunda','Şansa bak!']))},1300);
 emit('tavlaroll',g);if(g.pips[i]<=0)return endGame(g,me,g.pips[1-i]>=60?'mars':'oyun');g.turn=1-i}
function endGame(g,winner,how){if(g.over)return;g.over=true;g.winner=winner;g.how=how;const[a,b]=g.p,gn=g.kind==='chess'?'satrançta':'tavlada';
 if(winner){const loser=winner===a?b:a;feed(winner.name+', '+ek(loser.name,'ı')+' '+gn+' '+(how==='mars'?'mars ederek ':how==='mat'?'mat ederek ':'')+'yendi!',true);
  remember(winner,ek(loser.call,'ı')+' '+gn+' yendim','win',loser.id,2);winner.mem[0].game=gn;remember(loser,ek(winner.call,'a')+' '+gn+' yenildim','lose',winner.id,-1);addAff(a,b,R()<.5?1:-1);
  const cm=byId.cemal;if(cm.atWork&&loser!==cm&&loser.money>=W.price.cay*2){loser.money-=W.price.cay*2;cm.money+=W.price.cay*2;cm.earned+=W.price.cay*2;W.sales.cay+=2;setTimeout(()=>say(loser,'Tamam tamam, çaylar benden!'),1500)}
  setTimeout(()=>say(winner,how==='mars'?'Mars oldun '+addr(loser,winner)+'!':pick(['Bir el daha?','Rövanş istersen buradayım'])),300)}
 else{feed(a.name+' ile '+b.name+' '+(how==='yarıda'?gn.replace(/(ta|da)$/,'')+' oyununu yarıda bıraktı.':gn+' berabere kaldı.'));remember(a,b.call+' ile berabere kaldık','draw',b.id,0);remember(b,a.call+' ile berabere kaldık','draw',a.id,0)}
 [a,b].forEach(x=>{x.n.fun=clamp(x.n.fun+40,0,100);x.n.social=clamp(x.n.social+15,0,100)});emit('game',g);
 setTimeout(()=>{[a,b].forEach(x=>{x.game=null;x.pose='stand';x.seatRot=null;x.act=null;startHang(x,'kahve',rint(10,30))});if(G[g.kind]===g)G[g.kind]=null;emit('game',null)},6000/Math.sqrt(W.speed))}

/* ---------- olaylar ---------- */
function foundCat(a){W.catLost=false;feed(a.name+' fırının kedisini buldu! Ayşe çok sevindi.',true);say(a,'Buldum! Kedi buradaymış!',3500);remember(a,'Fırının kedisini buldum','cat',null,3);addAff(a,byId.ayse,2);emit('cat',true)}
const EV=MA.events={
 rain(m){W.rain=W.mins+(m||rint(60,150));feed('Gökyüzü karardı, şakır şakır yağmur başladı!',true);A.forEach(a=>{if(a.act&&a.act.type==='hang'&&(a.act.place==='park'||a.act.place==='sokak')&&!a.talking){endAct(a);startHang(a,pick(['kahve','bakkal']),null,'Islanmadan kendimi içeri atayım')}});const c=byId.cemal;if(c.atWork)say(c,'Herkes içeri, çaylar benden!')},
 power(m){W.powerUntil=W.mins+(m||rint(40,90));feed('Mahallenin elektriği kesildi!',true);const v=A.filter(a=>!a.hidden);if(v.length)say(pick(v),pick(['Yine mi elektrik! Dizim yarıda kaldı','Buzdolabındakiler bozulacak!']))},
 water(m){W.waterUntil=W.mins+(m||rint(120,240));feed('Mahallede su kesintisi başladı.',true)},
 cat(){if(W.catLost)return;W.catLost=true;feed('Fırının kedisi ortadan kayboldu! Ayşe herkese soruyor.',true);const y=byId.ayse;if(!y.hidden)say(y,'Kedimi gören var mı?',3500);emit('cat',false)},
 zam(){const k=pick(['ekmek','simit','cay','tost']);W.price[k]=Math.round(W.price[k]*1.2);W.zamT=W.mins;feed(({ekmek:'Ekmeğe',simit:'Simide',cay:'Çaya',tost:'Toste'})[k]+' zam geldi! Yeni fiyat '+W.price[k]+' lira.',true)},
 match(){if(W.match)return;W.match={until:W.mins+100,us:0,them:0};W.matchTonight=false;feed('Maç başladı! Kahvehanenin televizyonu açıldı.',true);
  A.forEach(a=>{if(!a.hidden&&a.act&&a.act.type==='hang'&&a.act.place!=='kahve'&&!a.talking){endAct(a);startHang(a,'kahve',110,'Maç başladı, kahveye!')}})},
 rumor(){const v=A.filter(a=>!a.hidden);const t=pick(v.length?v:A);const id=seedRumor(t);feed(t.name+' kulağına bir şey çalındı: "'+RUMS[id].text+'"',true);if(!t.hidden)say(t,'Bunu herkese anlatmam lazım...',3000)}
};
function hourly(h){
 if(h===0){const s=W.sales;feed('Yeni gün: '+DAYS[dow()]+'. Dün '+s.ekmek+' ekmek, '+s.simit+' simit, '+s.cay+' çay satıldı.');for(const k in s)s[k]=0;A.forEach(a=>a.earned=0)}
 if(h===18&&!W.matchTonight&&!W.match&&R()<.55){W.matchTonight=true;feed('Bu akşam saat 21:00\'de maç var, kahvehanede hep beraber izlenecek!')}
 if(h===21&&W.matchTonight)EV.match();
 if(!raining()&&R()<.06)EV.rain();
 if(power()&&h>7&&h<23&&R()<.02)EV.power();
 if(water()&&h>8&&h<20&&R()<.02)EV.water();
 if(!W.catLost&&h>8&&h<19&&R()<.03)EV.cat();
 if(W.catLost&&R()<.08){const c=A.filter(a=>!a.hidden&&!a.talking);if(c.length)foundCat(pick(c))}
 if(R()<.015)EV.zam();
 if(R()<.12){const c=A.filter(a=>!a.hidden&&a.tr.gossip>.5);if(c.length){const t=pick(c);seedRumor(t)}}}
function matchTick(){const m=W.match;if(!m)return;if(W.mins>=m.until){W.match=null;const r=m.us>m.them?'Bizim takım '+m.us+'-'+m.them+' kazandı! Kahvede bayram havası.':m.us<m.them?'Bizim takım '+m.us+'-'+m.them+' kaybetti. Kahvede derin bir sessizlik.':'Maç '+m.us+'-'+m.them+' berabere bitti.';feed(r,true);
  A.forEach(a=>{if(!a.hidden&&a.act&&a.act.place==='kahve'){a.n.fun=clamp(a.n.fun+(m.us>=m.them?25:-10),0,100);remember(a,r,'match',null,m.us>m.them?2:m.us<m.them?-1:0)}});return}
 const k=A.filter(a=>!a.hidden&&a.act&&a.act.place==='kahve'&&!a.talking);
 if(R()<.12){const us=R()<.55;us?m.us++:m.them++;feed(us?'GOOOL! Bizim takım attı: '+m.us+'-'+m.them:'Eyvah, gol yedik: '+m.us+'-'+m.them,true);k.forEach((a,i)=>setTimeout(()=>say(a,us?pick(['Goool!','Oley be!','İşte bu!']):pick(['Hayır!','Bu defans ne?','Kaleci uyuyor!']),2200),i*250))}
 else if(k.length&&R()<.5)say(pick(k),pick(['Hakem nereye bakıyor!','Ofsayt bu!','Pas ver pas!','Bir çay daha Cemal!']),2000)}

/* ---------- güncelleme ---------- */
let schedT=0;
MA.step=dt=>{const sp=W.speed,dm=dt*1.5*sp;W.mins+=dm;const h=hour(),walk=2.5*Math.min(sp,5)*dt;
 const hr=Math.floor(W.mins/60);if(hr!==W.lastHour){if(W.lastHour>=0)hourly(hr%24);W.lastHour=hr}
 const ten=Math.floor(W.mins/10);if(ten!==W.lastTen){W.lastTen=ten;matchTick()}
 if(W.mins-W.lastTea>30){W.lastTea=W.mins;const cm=byId.cemal;if(cm.atWork)A.forEach(a=>{if(a!==cm&&!a.hidden&&a.act&&a.act.place==='kahve'&&a.money>=W.price.cay&&R()<.6){a.money-=W.price.cay;cm.money+=W.price.cay;cm.earned+=W.price.cay;W.sales.cay++}})}
 for(const a of A){const n=a.n,sl=a.act&&a.act.type==='sleep'&&a.hidden;
  n.hunger=clamp(n.hunger-.11*dm,0,100);n.energy=clamp(n.energy+(sl?.24:-.065)*dm,0,100);n.social=clamp(n.social-(sl?.01:.12*(.5+a.tr.social))*dm,0,100);n.fun=clamp(n.fun-(sl?0:.07)*dm,0,100);
  if(a.atWork&&n.hunger<28){n.hunger+=40;if(!a.talking)say(a,pick(['Bir lokma bir şey yiyeyim','Tezgâhta bir simit kaptım']))}
  if(!a.hidden){const dx=a.tx-a.x,dz=a.tz-a.z,d=Math.hypot(dx,dz);a.moving=d>.04;
   if(a.moving){const s=Math.min(walk,d);a.x+=dx/d*s;a.z+=dz/d*s;a.want=Math.atan2(dx,dz)}
   if(!a.moving&&a.onArrive){const f=a.onArrive;a.onArrive=null;f()}
   if(!a.moving&&a.face)a.want=Math.atan2(a.face.x-a.x,a.face.z-a.z)}else a.moving=false;
  if(a.talking||a.game||a.moving)continue;
  if(a.act&&a.act.type!=='sleep'&&a.act.type!=='work'&&a.act.type!=='away'&&a.act.type!=='taxi'){if(sleepTime(a,h)||workTime(a,h)){endAct(a)}}
  if(!a.act){decide(a);continue}
  if(a.act.type==='taxi'){if(W.mins>=a.act.until&&W.taxi.state==='away'){W.taxi.state='returning';W.taxi.x=-36}continue}
  if(a.act.until!=null&&W.mins>=a.act.until)endAct(a)}
 const tx=W.taxi,tsp=7*Math.min(sp,4)*dt;
 if(tx.state==='leaving'){tx.x+=tsp;if(tx.x>36)tx.state='away'}
 else if(tx.state==='returning'){tx.x=Math.min(9,tx.x+tsp);if(tx.x>=9){tx.state='parked';const k=byId.kemal;k.hidden=false;k.insideAt=null;k.x=TAXI_DOOR[0];k.z=TAXI_DOOR[1];k.tx=k.x;k.tz=k.z;feed('Taksici Kemal günün işini bitirip mahalleye döndü.');endAct(k)}}
 schedT+=dt;if(schedT>1/Math.min(W.speed,4)){schedT=0;scheduler()}};
const greeted={};
function scheduler(){const vis=A.filter(a=>!a.hidden&&!a.talking&&!a.game);
 for(const a of vis)for(const b of vis){if(a===b||!(a.moving||b.moving))continue;const k=a.id+b.id;if(Math.hypot(a.x-b.x,a.z-b.z)<2.6&&W.mins-(greeted[k]||-999)>240){greeted[k]=greeted[b.id+a.id]=W.mins;const h=hour();
  say(a,pick(h<11?['Günaydın '+addr(b,a)+'!','Hayırlı sabahlar']:h<18?['Selam '+addr(b,a)+'!','Kolay gelsin!','Naber '+addr(b,a)+'?']:['İyi akşamlar '+addr(b,a),'Hayırlı akşamlar']),2000);setTimeout(()=>say(b,pick(['Selam!','Sana da!','Eyvallah']),1800),900);break}}const cand=A.filter(a=>!a.hidden&&!a.moving&&!a.talking&&!a.game&&a.act&&(a.act.type==='hang'||a.act.type==='work'));
 for(const a of cand){if(a.act.place!=='kahve'||!(a.act.wantsGame||a.n.fun<40))continue;const t=freeTable();if(!t)break;
  const b=cand.find(o=>o!==a&&o.act.place==='kahve'&&(o.n.fun<70||o.act.wantsGame)&&(!o.atWork||o.id==='cemal')&&getAff(a,o)>-3);if(b&&R()<.3){startGame(t,a,b);return}}
 const sh=cand.sort(()=>R()-.5);
 for(const a of sh)for(const b of sh){if(a===b||a.talking||b.talking)continue;const pa=a.act.place,pb=b.act.place;if(pa!==pb||Math.hypot(a.x-b.x,a.z-b.z)>6)continue;
  if(a.atWork&&b.atWork)continue;const fresh=(W.mins-a.lastTalk>15&&W.mins-b.lastTalk>15)?1:.08;const p=.5*(a.tr.social+b.tr.social)/2*fresh;if(R()<p){startConvo(a,b);return}}}

/* ---------- başlangıç ---------- */
MA.start=()=>{
 W.lastHour=Math.floor(W.mins/60);W.lastTen=Math.floor(W.mins/10);
 A.forEach(a=>{const d=HOMES[a.home].door;a.x=d[0];a.z=d[1];a.hidden=true;a.insideAt='home'});
 const k=byId.kemal;k.act={type:'taxi',until:dayStart()+18*60};k.insideAt='car';W.taxi.state='away';
 A.slice().sort((x,y)=>(y.job&&y.job.kind!=='away'?1:0)-(x.job&&x.job.kind!=='away'?1:0)).forEach(a=>{if(a===k)return;decide(a);if(a.act&&a.act.type==='away'){a.insideAt='away:'+a.job.place;a.hidden=true;a.onArrive=null;return}
  if(a.hidden&&a.insideAt==='home'&&a.onArrive===null)return;a.x=a.tx;a.z=a.tz;a.hidden=false;a.insideAt=null;if(a.onArrive){const f=a.onArrive;a.onArrive=null;f()}});
 const t=byId.huseyin;seedRumor(t,byId.kemal,'Kemal saz kursuna yazılmış');
 feed('Fırıncı Ayşe dükkânı kapattı, bugün 140 simit satmış.');feed('Kahveci Cemal akşam çaylarını demledi.');feed('Mahallede yeni bir gün batımı yaklaşıyor.')};
MA.select=id=>{W.selected=id;emit('select',byId[id])};
})();
