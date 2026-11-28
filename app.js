/* Baran Kaplan — ürün sitesi davranışı */
(function(){
const S=window.SITE,P=S.projects,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wait=ms=>new Promise(r=>setTimeout(r,ms)),byId=Object.fromEntries(P.map(p=>[p.id,p]));
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const href=p=>p.link==='arena'?S.arena:p.link==='mahkeme'?S.mahkeme:p.link||'';
const TAG={kaptorix:'Bilgisayarımı sesle yöneten kişisel asistan.',arena:'Sekiz yapay zekâ komşunun kendi hayatını yaşadığı 3D mahalle.',mahkeme:'Davanı yaz; savcı, avukat ve hâkim ajanlar tartışsın.',agentoffice:'Yapay zekâ ajanlarının 3D bir ofiste birlikte çalıştığı uygulama.',devre:'Devredeki yanlış kabloyu kendisi bulan akıllı breadboard.',nabiz:'Arduino ve ESP32 projelerine internetsiz telefon kumandası.',ders:'77 dersi internetsiz çalışan tek bir uygulamada topladım.',emanet:'Kayıp ve bulunan eşyaları yapay zekâyla eşleştiren platform.',lab:'Fotoğraftan elektronik parçayı tanıyan asistan.',yarisma:'Yarışma projelerini ve öğrenci hesaplarını tek ekranda toplar.',ag:'Bilekten savrulan hareketle ekranda ağ atan sistem.',izinde:'10 Kasım için yapılan iki oyun: 3D galeri ve gece yolculuğu.',saksi:'Bitkinin durumunu sensörlerle izleyen sistem.',kelebek:'ESP32 ile kanat çırparak uçan biyonik kelebek.'};
const COL={kaptorix:'#0a84ff',arena:'#ff8a00',mahkeme:'#b8860b',agentoffice:'#8b5cf6',devre:'#12a150',nabiz:'#e11d48',ders:'#0891b2',emanet:'#d97706',lab:'#4f46e5',yarisma:'#ea580c',ag:'#dc2626',izinde:'#92400e',saksi:'#16a34a',kelebek:'#f59e0b'};
const CATN={ai:'Yapay zekâ',hw:'Donanım',sw:'Yazılım',game:'Oyun'};
const IMG={arena:'img/arena-kahve.jpg',mahkeme:'img/mahkeme-itiraz.jpg',kaptorix:'img/kaptorix-chat.jpg',devre:'img/devre.jpg'};
const I=d=>'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const ICO={kaptorix:I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),arena:I('<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>'),mahkeme:I('<path d="M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0zM8 21h8"/>'),agentoffice:I('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 20a5 5 0 0 1 10 0M11 20a5 5 0 0 1 10 0"/>'),
 devre:I('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6v6H9zM9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3"/>'),nabiz:I('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),ders:I('<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7M8 11h5"/>'),emanet:I('<path d="M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>'),lab:I('<path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><circle cx="12" cy="12" r="3.5"/>'),
 yarisma:I('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>'),ag:I('<path d="M4 20L20 4M4 20l6-14M4 20l14-6M9 11c2 0 4 2 4 4M12 7c3 1 5 3 5 5"/>'),izinde:I('<path d="M3 17l3 3h12l3-3zM12 3v14M12 4l6 9h-6"/>'),saksi:I('<path d="M7 14h10l-1.5 7h-7zM12 14V8M12 8c0-3 2-5 5-5 0 3-2 5-5 5zM12 10c0-2-2-4-4-4 0 2 2 4 4 4z"/>'),kelebek:I('<path d="M12 7v13M12 8c-2-4-8-5-8-1 0 3 3 5 8 5M12 8c2-4 8-5 8-1 0 3-3 5-8 5M12 12c-3 0-6 2-5 5 1 2 4 0 5-3M12 12c3 0 6 2 5 5-1 2-4 0-5-3"/>')};
const ARROW='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const UP='<i><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></i>';
const CHK='<svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#e7f7ee"/><path d="M7 12.5l3.2 3L17 9" fill="none" stroke="#12a150" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* bağlantılar */
['#heroArena','#ctaArena'].forEach(s=>$(s).href=S.arena);['#annGo','#ctaMahkeme'].forEach(s=>$(s).href=S.mahkeme||S.arena);

/* menü */
const hd=$('#hd');addEventListener('scroll',()=>hd.classList.toggle('sc',scrollY>10),{passive:true});
$('#burger').onclick=()=>$('#mnav').classList.add('open');$('#mclose').onclick=()=>$('#mnav').classList.remove('open');$$('#mnav a').forEach(a=>a.addEventListener('click',()=>$('#mnav').classList.remove('open')));

/* teknoloji şeridi */
const TECH=['Arduino UNO','ESP32','ESP32-CAM','Python','JavaScript','C++','Three.js','Gemini Live API','Claude','MPU6050','Web Serial','Godot','Render','Android'];
$('#mq').innerHTML=[...TECH,...TECH].map(t=>'<span>'+esc(t)+'</span>').join('');

/* öne çıkanlar */
const SL=[
 {id:'arena',img:'img/arena-kahve.jpg',vid:'vid/arena-web.mp4',cap:'Gerçek kayıt: uygulamanın kendisinden, kurgusuz görüntüler',q:'Sekiz yapay zekâ komşu acıkıyor, çalışıyor, borç alıp veriyor ve dedikodu yayıyor. Kimse senaryo yazmıyor; her olay komşuların ihtiyaçlarından ve ilişkilerinden doğuyor.',rows:[['8','yapay zekâ komşu, her biri kendi kararında'],['2','gerçek kurallı oyun: satranç ve tavla'],['7','kendiliğinden çıkan mahalle olayı']]},
 {id:'kaptorix',img:'img/kaptorix-chat.jpg',cap:'Gerçek ekran: KAPTORIX\'in web sürümü',q:'Açık kaynak bir asistanı adından arayüzüne kadar baştan kurdum. Takvimi okuyor, ekranı analiz ediyor, akıllı prizdeki lambayı yakıyor; telefondan ve Telegram\'dan da ulaşılabiliyor.',rows:[['32','araç: takvim, hatırlatıcı, ekran analizi ve fazlası'],['16','eylem modülü'],['3','erişim yolu: bilgisayar, telefon, Telegram']]},
 {id:'devre',img:'img/devre.jpg',cap:'3D görselleştirme: Arduino UNO ve breadboard',q:'Bir öğrencinin devresi çalışmayınca kabloları tek tek kontrol etmek yerine, breadboard hatanın nerede olduğunu kendisi söylüyor.',rows:[['UNO','her kursta bulunan kartla çalışıyor'],['0','dış referans: doğru devreyi kendisi anlıyor'],['+1','Nabız ile birleşik prototip yolda']]},
 {id:'mahkeme',img:'img/mahkeme-itiraz.jpg',vid:'vid/mahkeme-web.mp4',cap:'Gerçek kayıt: dava açılışından karara kadar',q:'Ziyaretçi kendi davasını yazıyor. Savcı suçluyor, avukat savunuyor, tanık konuşuyor; ziyaretçi "İtiraz!" diyerek araya girebiliyor ve hâkim gerekçeli kararını açıklıyor.',rows:[['6','rol, her biri ayrı bir yapay zekâ ajanı'],['3','itiraz hakkı'],['1','gerekçeli ve damgalı karar']]}];
$('#slides').innerHTML=SL.map(s=>{const p=byId[s.id],h=href(p);return '<article class="sl"><div><div class="img">'+(s.vid?'<video src="'+s.vid+'" poster="'+s.img+'" muted loop playsinline preload="metadata" aria-label="'+esc(p.name)+' tanıtım videosu"></video>':'<img src="'+s.img+'" alt="'+esc(p.name)+' ekranı">')+'</div><div class="cap">'+esc(s.cap)+'</div></div><div><span class="chip" style="background:color-mix(in srgb,'+COL[s.id]+' 12%,#fff);color:'+COL[s.id]+'">'+esc(p.kind)+'</span><h3>'+esc(p.name)+'</h3><p class="q">'+esc(s.q)+'</p><div class="rows">'+s.rows.map(r=>'<div>'+UP+'<b>'+esc(r[0])+'</b><span>'+esc(r[1])+'</span></div>').join('')+'</div><div class="btns"><button class="btn p" data-p="'+s.id+'">Detaylı incele '+ARROW+'</button>'+(h?'<a class="lnk" href="'+esc(h)+'" target="_blank" rel="noopener">'+(h.includes('github')?'GitHub':'Canlı dene')+' ↗</a>':'')+'</div></div></article>'}).join('');
let ci=0,ct=null,carVis=false;new IntersectionObserver(es=>{carVis=es[0].isIntersecting;$$('#slides video').forEach(v=>{if(carVis&&v.closest('.sl')===$$('#slides .sl')[ci])v.play().catch(()=>{});else v.pause()})},{threshold:.25}).observe($('#car'));$('#cdots').innerHTML=SL.map((s,i)=>'<button aria-label="'+esc(byId[s.id].name)+'"></button>').join('');
function go(i){ci=(i+SL.length)%SL.length;$$('#slides video').forEach((v,k)=>{const on=v.closest('.sl')===$$('#slides .sl')[ci];if(on&&carVis)v.play().catch(()=>{});else v.pause()});$('#slides').style.transform='translateX(-'+ci*100+'%)';$$('#cdots button').forEach((b,k)=>b.classList.toggle('on',k===ci));clearTimeout(ct);if(!RM)ct=setTimeout(()=>go(ci+1),8000)}
$('#cprev').onclick=()=>go(ci-1);$('#cnext').onclick=()=>go(ci+1);$$('#cdots button').forEach((b,k)=>b.onclick=()=>go(k));
let sx=null;$('#slides').addEventListener('touchstart',e=>sx=e.touches[0].clientX,{passive:true});$('#slides').addEventListener('touchend',e=>{if(sx==null)return;const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>50)go(ci+(d<0?1:-1));sx=null});
$('#car').addEventListener('mouseenter',()=>clearTimeout(ct));$('#car').addEventListener('mouseleave',()=>go(ci));go(0);

/* avantajlar */
const FT=[['devre','Gerçek sorunlardan doğuyor','Devre Doktoru, kabloları tek tek kontrol etmekten bıktığımız bir derste doğdu.',I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>')],
 ['nabiz','Donanım ve yazılım bir arada','Arduino, ESP32 ve sensörleri; web, mobil ve masaüstü arayüzlerle birleştiriyorum.',I('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>')],
 ['arena','Yapay zekâ ajanları','Mahalle Arena\'da sekiz, Mahkeme\'de altı ajan birbiriyle konuşup karar veriyor.',I('<path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8z"/>')],
 ['ders','Sahada kullanılıyor','Ders Kütüphanesi kurumdaki bütün bilgisayarlarda kurulu ve her gün derste açılıyor.',I('<path d="M20 6L9 17l-5-5"/>')]];
$('#feats').innerHTML=FT.map((f,i)=>'<div class="ft rv" style="--d:'+i*90+'ms"><span class="ic">'+f[3]+'</span><h3>'+f[1]+'</h3><p>'+f[2]+'</p><button class="lnk" data-p="'+f[0]+'" style="background:none;border:0;padding:0">Keşfet '+ARROW+'</button></div>').join('');

/* ürün satırları */
const frame=(src,url,alt)=>'<div class="frame"><div class="bar"><i></i><i></i><i></i><span>'+esc(url)+'</span></div><img src="'+src+'" alt="'+esc(alt)+'"></div>';
$('#prows').innerHTML=
 '<div class="pr"><div class="tx rv"><span class="chip">Ders Kütüphanesi</span><h3><b>77 ders</b>, internete hiç ihtiyaç duymadan</h3><p>Kurumun derslerini internetsiz çalışan tek bir uygulamada topladım. Önce bir sunucu denedim; yavaş kalınca her bilgisayara yerel kopya ve tek tıkla güncelleme yöntemine geçtim.</p><ul class="checks"><li>'+CHK+'Kurumdaki bütün bilgisayarlarda kurulu</li><li>'+CHK+'LEGO ve bilişim dersleri ayrı uygulamalar</li><li>'+CHK+'Tabletler için tek dosyalık APK sürümleri</li></ul><button class="lnk" data-p="ders" style="background:none;border:0;padding:0;margin-top:22px">Detaylı incele '+ARROW+'</button></div><div class="vis rv" style="--d:120ms"><div class="big"><div><b>77</b><span>ders</span></div><div><b>~40 GB</b><span>içerik</span></div><div><b>0</b><span>internet bağlantısı</span></div><div class="w"><em>Windows uygulaması</em><em>Android APK</em><em>Tek tıkla güncelleme</em><em>LEGO ve bilişim ayrı</em></div></div></div></div>'+
 '<div class="pr rev"><div class="tx rv"><span class="chip">KAPTORIX</span><h3>Bilgisayarımı <b>sesle</b> yöneten asistan</h3><p>Gemini Live ile sesimi gerçek zamanlı anlıyor, isteğe göre doğru aracı seçip işi kendisi yapıyor. Bu sitenin sağ altındaki asistan da onun web sürümü.</p><ul class="checks"><li>'+CHK+'32 araç ve 16 eylem modülü</li><li>'+CHK+'Telefon uygulaması ve Telegram köprüsü</li><li>'+CHK+'Kendi tasarladığım 3B atom arayüzü</li></ul><button class="lnk" data-p="kaptorix" style="background:none;border:0;padding:0;margin-top:22px">Detaylı incele '+ARROW+'</button></div><div class="vis rv" style="--d:120ms">'+frame('img/kaptorix.jpg','KAPTORIX · web sürümü','KAPTORIX web arayüzü')+'</div></div>'+
 '<div class="pr"><div class="tx rv"><span class="chip">Mahalle Arena</span><h3>Kimsenin <b>senaryo yazmadığı</b> bir mahalle</h3><p>Her komşunun açlığı, enerjisi, parası, mesleği, hafızası ve ilişkileri var. Kahvehanede gerçek kurallarla satranç, gerçek zarla tavla oynanıyor.</p><ul class="checks"><li>'+CHK+'Kendi yazdığım satranç motoru</li><li>'+CHK+'Kulaktan kulağa değişen dedikodular</li><li>'+CHK+'İstenirse sohbetleri yapay zekâ yazıyor</li></ul><button class="lnk" data-p="arena" style="background:none;border:0;padding:0;margin-top:22px">Detaylı incele '+ARROW+'</button></div><div class="vis rv" style="--d:120ms">'+frame('img/arena-full.jpg','Mahalle Arena','Mahalle Arena tam ekran görüntüsü')+'</div></div>';

/* katalog */
const ORDER=['arena','mahkeme','kaptorix','devre','nabiz','agentoffice','ders','emanet','lab','yarisma','ag','izinde','saksi','kelebek'];let filt='all';
function tabs(){const T=[['all','Tümü']].concat(Object.entries(CATN));$('#tabs').innerHTML=T.map(([k,l])=>'<button role="tab" aria-selected="'+(k===filt)+'" class="'+(k===filt?'on':'')+'" data-f="'+k+'">'+l+'</button>').join('')}
const card=(id,i=0)=>{const p=byId[id],h=href(p);return '<article class="card" style="--c:'+COL[id]+';animation-delay:'+i*40+'ms">'+(IMG[id]?'<a class="th" href="#/p/'+id+'"><img src="'+IMG[id]+'" alt="'+esc(p.name)+'"></a>':'<a class="th ico" href="#/p/'+id+'"><span>'+ICO[id]+'</span></a>')+'<div class="bd"><div class="ct"><span class="chip">'+CATN[p.cat]+'</span><small>'+esc(p.status)+'</small></div><h3><a href="#/p/'+id+'">'+esc(p.name)+'</a></h3><p>'+esc(TAG[id])+'</p><div class="ac"><a class="lnk" href="#/p/'+id+'">Detaylar '+ARROW+'</a>'+(h?'<a class="lnk" href="'+esc(h)+'" target="_blank" rel="noopener">'+(h.includes('github')?'GitHub':'Canlı')+' ↗</a>':'')+'</div></div></article>'};
function grid(){$('#grid').innerHTML=ORDER.filter(id=>filt==='all'||byId[id].cat===filt).map((id,i)=>card(id,i)).join('')}
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;filt=b.dataset.f;tabs();grid()});tabs();grid();

/* yolculuk ve SSS */
$('#tl').innerHTML=S.timeline.map((e,i)=>'<li class="rv'+(i===S.timeline.length-1?' now':'')+'" style="--d:'+(i%4)*80+'ms"><time>'+esc(e[0])+'</time><h3>'+esc(e[1])+'</h3><p>'+esc(e[2])+'</p></li>').join('');
const FAQ=[['Neler yapıyorsun?','Arduino ve ESP32 ile çalışan cihazlar, bunları yöneten web ve masaüstü uygulamaları, bir de yapay zekâ ajanlarının birbiriyle konuştuğu simülasyonlar geliştiriyorum.'],
 ['Projelerin gerçekten kullanılıyor mu?','Evet. Ders Kütüphanesi kurumdaki bütün bilgisayarlarda kurulu, KAPTORIX\'i kendi bilgisayarımda her gün kullanıyorum. Mahalle Arena ve Mahkeme Simülatörü ise tarayıcıdan herkesin deneyebileceği şekilde yayında.'],
 ['Hangi teknolojileri kullanıyorsun?','Donanımda Arduino UNO, ESP32, ESP32-CAM ve MPU6050; yazılımda Python, JavaScript, C++ ve Three.js; yapay zekâda Gemini Live, Claude ve çoklu ajan sistemleri.'],
 ['Stajını nerede yapıyorsun?','Aliağa Robotik\'te. Projelerimin çoğu oradaki derslerde karşılaştığım gerçek sorunlardan doğdu.'],
 ['Kodlarına nereden ulaşabilirim?','GitHub hesabım github.com/BaranKaplan35. AgentOffice orada açık kaynak olarak duruyor.'],
 ['Sağ alttaki asistan ne?','O KAPTORIX, benim kendi sesli asistanımın web sürümü. Projelerim hakkında ne sorarsan sitedeki bilgilere dayanarak cevaplıyor.']];
$('#faq').innerHTML=FAQ.map((f,i)=>'<details class="rv"'+(i===0?' open':'')+'><summary>'+esc(f[0])+'<i>+</i></summary><div class="a">'+esc(f[1])+'</div></details>').join('');

/* görünme ve sayaç */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;e.target.classList.add('in');io.unobserve(e.target);e.target.querySelectorAll('[data-count]').forEach(n=>{const to=+n.dataset.count;if(RM){n.textContent=to;return}const t0=performance.now(),f=t=>{const k=Math.min(1,(t-t0)/1600);n.textContent=Math.round(to*(1-Math.pow(1-k,4)));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}),{threshold:.15});
const reveal=el=>RM?el.classList.add('in'):io.observe(el);$$('.rv').forEach(reveal);

/* detay sayfasına geçiş */
document.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b&&!b.closest('#kx')){e.preventDefault();location.hash='#/p/'+b.dataset.p}});
/* KAPTORIX balonu */
const o1=window.ORB($('#kxBtnOrb')),o2=window.ORB($('#kxOrb'));const setS=s=>{o1.set(s);o2.set(s)};
let ai=null,offline=true;if(window.claude&&window.claude.use)window.claude.use('sample').then(s=>{if(s){ai=s;offline=false;$('#kxm').textContent='KAPTORIX, Baran\'ın kendi asistanı · yapay zekâ açık'}}).catch(()=>{});
const STACK='Donanımda Arduino UNO, ESP32, ESP32-CAM ve MPU6050; yazılımda Python, JavaScript, C++ ve Three.js; yapay zekâda Gemini Live, Claude ve çoklu ajan sistemleri.';
const AL={kaptorix:['kaptorix','jarvis','asistan','sesli'],arena:['arena','mahalle','komşu','simülasyon'],mahkeme:['mahkeme','dava','duruşma'],agentoffice:['agentoffice','agent office','ofis'],devre:['devre','breadboard','doktor'],nabiz:['nabız','nabiz','kumanda'],ders:['ders','kütüphane','lms'],emanet:['emanet','kayıp','eşya'],lab:['lab asist','parça tan'],yarisma:['yarışma','yarisma'],ag:['ağ atıcı','örümcek','eldiven'],izinde:['izinde','gizli rota','10 kasım','oyun'],saksi:['saksı','saksi','bitki'],kelebek:['kelebek']};
const has=(t,ws)=>ws.some(w=>t.includes(w));
function local(q){const t=q.toLocaleLowerCase('tr'),hit=Object.entries(AL).filter(([id,ws])=>has(t,ws)).map(([id])=>id);
 if(hit.length&&!has(t,['en iyi','öne çıkan','en dikkat']))return{text:byId[hit[0]].desc,cards:hit.slice(0,2),sor:['Bunu nasıl yaptı?','Başka hangi projeleri var?']};
 if(has(t,['merhaba','selam']))return{text:'Merhaba! Ben KAPTORIX, Baran\'ın asistanıyım. Projelerini, kullandığı teknolojileri ya da stajını sorabilirsin.',cards:[],sor:['Baran kimdir?','Öne çıkan projeleri neler?']};
 if(has(t,['kim','hakkında','tanı']))return{text:'Baran Kaplan bilişim öğrencisi, stajını Aliağa Robotik\'te yapıyor. Donanımı yazılımla buluşturan projeler geliştiriyor; çoğu masada yaşadığı gerçek bir sorundan doğuyor.',cards:['kaptorix','devre'],sor:['Öne çıkan projeleri neler?','Hangi teknolojileri kullanıyor?']};
 if(has(t,['en iyi','öne çıkan','en dikkat','etkileyici']))return{text:'Öne çıkanlar: öğrencinin devre hatasını kendisi bulan Devre Doktoru, bilgisayarı sesle yöneten KAPTORIX ve sekiz yapay zekâ komşunun yaşadığı Mahalle Arena.',cards:['devre','kaptorix','arena'],sor:['Devre Doktoru nasıl çalışıyor?','Mahalle Arena ne?']};
 if(has(t,['teknoloji','dil','kullan','yazılım']))return{text:STACK,cards:[],sor:['Donanım projeleri neler?','Yapay zekâ projeleri neler?']};
 if(has(t,['staj','aliağa','robotik']))return{text:'Stajını Aliağa Robotik\'te yapıyor. Orada 77 dersi internetsiz çalışan bir uygulamada toplayıp bütün bilgisayarlara kurdu, Yarışma Merkezi\'ni ve Devre Doktoru\'nu geliştirdi.',cards:['ders','devre'],sor:['Ders Kütüphanesi nasıl çalışıyor?','Hangi teknolojileri kullanıyor?']};
 if(has(t,['donanım','arduino','esp','elektronik']))return{text:'Donanım tarafında Devre Doktoru, Nabız ve Ağ Atıcı öne çıkıyor; hepsi Arduino ya da ESP32 üzerinde çalışıyor.',cards:['devre','nabiz','ag'],sor:['Nabız ne yapıyor?','Ağ Atıcı nasıl çalışıyor?']};
 if(has(t,['yapay zek','ajan']))return{text:'Yapay zekâ tarafında Mahalle Arena, Mahkeme Simülatörü ve AgentOffice var; üçünde de birden fazla ajan birbiriyle konuşup karar veriyor.',cards:['arena','mahkeme','agentoffice'],sor:['Mahkeme nasıl çalışıyor?','Mahalle Arena ne?']};
 if(has(t,['github','kod','ulaş']))return{text:'Kodlarına GitHub\'dan ulaşabilirsin: github.com/BaranKaplan35.',cards:['agentoffice'],sor:['Baran kimdir?','Öne çıkan projeleri neler?']};
 return{text:'Bunu tam çıkaramadım. Baran\'ın projelerini, kullandığı teknolojileri ya da stajını sorabilirsin.',cards:[],sor:['Baran kimdir?','Öne çıkan projeleri neler?']}}
const FACTS=P.map(p=>'- '+p.id+' | '+p.name+' | '+p.kind+' | durum: '+p.status+' | '+p.desc+(p.role?' | rolü: '+p.role:'')).join('\n');const HIST=[];
const prompt=q=>'Sen KAPTORIX\'sin: Baran Kaplan\'ın kendi geliştirdiği sesli asistan. Şu an Baran\'ın web sitesinin köşesindeki sohbet kutusunda ziyaretçilere onu anlatıyorsun.\nBildiklerin (yalnızca bunları kullan, uydurma):\n- Bilişim öğrencisi, stajını Aliağa Robotik\'te yapıyor.\n- Teknolojiler: '+STACK+'\n- Yolculuk: '+S.timeline.map(e=>e[0]+': '+e[1]).join('; ')+'\n- GitHub: github.com/BaranKaplan35\n- Projeler:\n'+FACTS+'\nKurallar: Türkçe, sıcak ve profesyonel; Baran\'dan üçüncü şahıs olarak bahset; 2-3 cümle, en fazla 55 kelime; bilmediğini söyle; kişisel bilgi verme; markdown ve emoji kullanma.\nEn sona ayrı satırlarda ekle:\n[[KART: ilgili proje kimlikleri, virgülle, en fazla 2]]\n[[SOR: 2 kısa takip sorusu, | ile]]\n\nKonuşma:\n'+HIST.slice(-6).map(h=>(h[0]==='u'?'Ziyaretçi: ':'KAPTORIX: ')+h[1]).join('\n')+'\nZiyaretçi: '+q;
const vis=t=>{const i=t.indexOf('[[');return(i<0?t:t.slice(0,i)).replace(/\*/g,'').trim()};
const parse=t=>({text:vis(t),cards:((t.match(/\[\[KART:([^\]]*)\]\]/)||[])[1]||'').split(',').map(x=>x.trim()).filter(x=>byId[x]).slice(0,2),sor:((t.match(/\[\[SOR:([^\]]*)\]\]/)||[])[1]||'').split('|').map(x=>x.trim()).filter(Boolean).slice(0,2)});
const kl=$('#kxl');let busy=false;
function add(cls){const d=document.createElement('div');d.className='m '+cls;kl.append(d);kl.scrollTop=kl.scrollHeight;return d}
async function ask(q){q=String(q||'').trim();if(!q||busy)return;busy=true;$('#kxq').value='';kl.querySelectorAll('.kq').forEach(x=>x.remove());add('u').textContent=q;HIST.push(['u',q]);
 const a=add('a');a.innerHTML='<div class="typing"></div>';const tx=a.firstChild;setS('thinking');let r=null;
 if(ai&&!offline){try{let got=false;const res=await Promise.race([ai(prompt(q),{modelTier:'quick',cache:false,onText:({text})=>{if(!got){got=true;setS('speaking')}tx.textContent=vis(text);kl.scrollTop=kl.scrollHeight}}),wait(30000).then(()=>{throw{code:'timeout'}})]);r=parse(res.text||'');if(!r.text)r=null}catch(e){if(e&&(e.code==='not_granted'||e.code==='rate_limited'))offline=true}}
 if(!r){r=local(q);await wait(450);setS('speaking');let s='';for(const w of r.text.split(' ')){s+=(s?' ':'')+w;tx.textContent=s;kl.scrollTop=kl.scrollHeight;await wait(26)}}
 tx.textContent=r.text;HIST.push(['a',r.text]);
 if(r.cards.length)a.insertAdjacentHTML('beforeend','<div class="kc">'+r.cards.map(id=>'<button data-k="'+id+'" style="--c:'+COL[id]+'"><b>'+esc(byId[id].name)+'</b><span>'+esc(TAG[id])+'</span></button>').join('')+'</div>');
 const f=document.createElement('div');f.className='kq';f.innerHTML=(r.sor.length?r.sor:['Baran kimdir?']).map(s=>'<button>'+esc(s)+'</button>').join('');kl.append(f);kl.scrollTop=kl.scrollHeight;
 setTimeout(()=>setS('idle'),700);busy=false}
$('#kxf').addEventListener('submit',e=>{e.preventDefault();ask($('#kxq').value)});
kl.addEventListener('click',e=>{const q=e.target.closest('.kq button');if(q){ask(q.textContent);return}const k=e.target.closest('[data-k]');if(k){location.hash='#/p/'+k.dataset.k}});
let greeted=false;function openKx(){$('#kx').classList.add('open');if(!greeted){greeted=true;const a=add('a');a.textContent='Merhaba, ben KAPTORIX. Baran\'ın projeleri hakkında ne merak ediyorsan sorabilirsin.';const f=document.createElement('div');f.className='kq';f.innerHTML=['Baran kimdir?','Öne çıkan projeleri neler?','Stajında neler yaptı?'].map(s=>'<button>'+s+'</button>').join('');kl.append(f)}setTimeout(()=>$('#kxq').focus(),300)}
window.BK={esc,byId,href,TAG,COL,CATN,ICO,ARROW,CHK,UP,card,reveal};
$('#kxb').onclick=()=>$('#kx').classList.contains('open')?$('#kx').classList.remove('open'):openKx();$('#kxX').onclick=()=>$('#kx').classList.remove('open');$('#ctaKx').onclick=openKx;
})();
