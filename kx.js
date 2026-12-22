(function(){
const S=window.SITE,P=S.projects,{byId,esc,KISA}=window.BK,$=s=>document.querySelector(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
/* KAPTORIX ekranı */
const o2=window.ORB($('#kxOrb'));const setS=s=>o2.set(s);
let ai=null,offline=true;if(window.claude&&window.claude.use)window.claude.use('sample').then(s=>{if(s){ai=s;offline=false}}).catch(()=>{});
const STACK='Donanımda Arduino UNO, ESP32, ESP32-CAM ve MPU6050; yazılımda Python, JavaScript, C++ ve Three.js; yapay zekâda Gemini Live, Claude ve çoklu ajan sistemleri.';
const AL={okur:['okur','kendi model'],kaptorix:['kaptorix','jarvis','asistan','sesli'],arena:['arena','mahalle','komşu','simülasyon'],mahkeme:['mahkeme','dava','duruşma'],agentoffice:['agentoffice','agent office','ofis'],devre:['devre','breadboard','doktor'],nabiz:['nabız','nabiz','kumanda'],ders:['ders','kütüphane','lms'],emanet:['emanet','kayıp','eşya'],lab:['lab asist','parça tan'],yarisma:['yarışma','yarisma'],ag:['ağ atıcı','örümcek','eldiven'],izinde:['izinde','gizli rota','10 kasım','oyun'],saksi:['saksı','saksi','bitki'],kelebek:['kelebek']};
const has=(t,ws)=>ws.some(w=>t.includes(w));
function local(q){const t=q.toLocaleLowerCase('tr'),hit=Object.entries(AL).filter(([id,ws])=>has(t,ws)).map(([id])=>id);
 if(hit.length&&!has(t,['en iyi','öne çıkan','en dikkat']))return{text:byId[hit[0]].desc,cards:hit.slice(0,2),sor:['Bunu nasıl yaptı?','Başka hangi projeleri var?']};
 if(has(t,['merhaba','selam']))return{text:'Merhaba! Ben KAPTORIX, Baran\'ın asistanıyım. Projelerini, kullandığı teknolojileri ya da stajını sorabilirsin.',cards:[],sor:['Baran kimdir?','Öne çıkan projeleri neler?']};
 if(has(t,['kim','hakkında','tanı']))return{text:'Baran Kaplan bilişim öğrencisi, stajını Aliağa Robotik\'te yapıyor. Donanımı yazılımla buluşturan projeler geliştiriyor; çoğu masada yaşadığı gerçek bir sorundan doğuyor.',cards:['kaptorix','devre'],sor:['Öne çıkan projeleri neler?','Hangi teknolojileri kullanıyor?']};
 if(has(t,['en iyi','öne çıkan','en dikkat','etkileyici']))return{text:'Öne çıkanlar: iş ilanlarını okuyan kendi eğittiği model Küçük Okur, öğrencinin devre hatasını kendisi bulan Devre Doktoru ve bilgisayarı sesle yöneten KAPTORIX.',cards:['okur','devre','kaptorix'],sor:['Küçük Okur nasıl çalışıyor?','Mahalle Arena ne?']};
 if(has(t,['teknoloji','dil','kullan','yazılım']))return{text:STACK,cards:[],sor:['Donanım projeleri neler?','Yapay zekâ projeleri neler?']};
 if(has(t,['staj','aliağa','robotik']))return{text:'Stajını Aliağa Robotik\'te yapıyor. Orada 77 dersi internetsiz çalışan bir uygulamada toplayıp bütün bilgisayarlara kurdu, Yarışma Merkezi\'ni ve Devre Doktoru\'nu geliştirdi.',cards:['ders','devre'],sor:['Ders Kütüphanesi nasıl çalışıyor?','Hangi teknolojileri kullanıyor?']};
 if(has(t,['donanım','arduino','esp','elektronik']))return{text:'Donanım tarafında Devre Doktoru, Nabız ve Ağ Atıcı öne çıkıyor; hepsi Arduino ya da ESP32 üzerinde çalışıyor.',cards:['devre','nabiz','ag'],sor:['Nabız ne yapıyor?','Ağ Atıcı nasıl çalışıyor?']};
 if(has(t,['yapay zek','ajan']))return{text:'Yapay zekâ tarafında kendi eğittiği Küçük Okur modeli var. Mahalle Arena, Mahkeme Simülatörü ve AgentOffice\'te ise birden fazla ajan birbiriyle konuşup karar veriyor.',cards:['okur','arena','mahkeme'],sor:['Mahkeme nasıl çalışıyor?','Mahalle Arena ne?']};
 if(has(t,['github','kod','ulaş']))return{text:'Kodlarına GitHub\'dan ulaşabilirsin: github.com/BaranKaplan35.',cards:['agentoffice'],sor:['Baran kimdir?','Öne çıkan projeleri neler?']};
 return{text:'Bunu tam çıkaramadım. Baran\'ın projelerini, kullandığı teknolojileri ya da stajını sorabilirsin.',cards:[],sor:['Baran kimdir?','Öne çıkan projeleri neler?']}}
const FACTS=P.map(p=>'- '+p.id+' | '+p.name+' | '+p.kind+' | durum: '+p.status+' | '+p.desc+(p.role?' | rolü: '+p.role:'')).join('\n');const HIST=[];
const prompt=q=>'Sen KAPTORIX\'sin: Baran Kaplan\'ın kendi geliştirdiği sesli asistan. Şu an Baran\'ın web sitesindeki sohbet ekranında ziyaretçilere onu anlatıyorsun.\nBildiklerin (yalnızca bunları kullan, uydurma):\n- Bilişim öğrencisi, stajını Aliağa Robotik\'te yapıyor.\n- Teknolojiler: '+STACK+'\n- Yolculuk: '+S.timeline.map(e=>e[0]+': '+e[1]).join('; ')+'\n- GitHub: github.com/BaranKaplan35\n- İletişim: raintigerstudio@gmail.com, sayfanın altındaki iletişim bölümü\n- Teknik lisede bilişim okuyor, 12. sınıf\n- Raintiger Studio adında bir oyun stüdyosu kurdu, üç oyun geliştiriyor: Çınar Apartmanı, Buzul Dalışı, Gevrek & Çay Büfe\n- Projeler:\n'+FACTS+'\nKurallar: Türkçe, sıcak ve profesyonel; Baran\'dan üçüncü şahıs olarak bahset; 2-3 cümle, en fazla 55 kelime; bilmediğini söyle; kişisel bilgi verme; markdown ve emoji kullanma.\nEn sona ayrı satırlarda ekle:\n[[KART: ilgili proje kimlikleri, virgülle, en fazla 2]]\n[[SOR: 2 kısa takip sorusu, | ile]]\n\nKonuşma:\n'+HIST.slice(-6).map(h=>(h[0]==='u'?'Ziyaretçi: ':'KAPTORIX: ')+h[1]).join('\n')+'\nZiyaretçi: '+q;
const vis=t=>{const i=t.indexOf('[[');return(i<0?t:t.slice(0,i)).replace(/\*/g,'').trim()};
const parse=t=>({text:vis(t),cards:((t.match(/\[\[KART:([^\]]*)\]\]/)||[])[1]||'').split(',').map(x=>x.trim()).filter(x=>byId[x]).slice(0,2),sor:((t.match(/\[\[SOR:([^\]]*)\]\]/)||[])[1]||'').split('|').map(x=>x.trim()).filter(Boolean).slice(0,2)});
const kl=$('#kxl');let busy=false;
function add(cls){const d=document.createElement('div');d.className='m '+cls;kl.append(d);kl.scrollTop=kl.scrollHeight;return d}
async function ask(q){q=String(q||'').trim();if(!q||busy)return;busy=true;$('#kxq').value='';kl.querySelectorAll('.kq').forEach(x=>x.remove());add('u').textContent=q;HIST.push(['u',q]);
 const a=add('a');a.innerHTML='<div class="typing"></div>';const tx=a.firstChild;setS('thinking');let r=null;
 if(ai&&!offline){try{let got=false;const res=await Promise.race([ai(prompt(q),{modelTier:'quick',cache:false,onText:({text})=>{if(!got){got=true;setS('speaking')}tx.textContent=vis(text);kl.scrollTop=kl.scrollHeight}}),wait(30000).then(()=>{throw{code:'timeout'}})]);r=parse(res.text||'');if(!r.text)r=null}catch(e){if(e&&(e.code==='not_granted'||e.code==='rate_limited'))offline=true}}
 if(!r){r=local(q);await wait(450);setS('speaking');let s='';for(const w of r.text.split(' ')){s+=(s?' ':'')+w;tx.textContent=s;kl.scrollTop=kl.scrollHeight;await wait(26)}}
 tx.textContent=r.text;HIST.push(['a',r.text]);
 if(r.cards.length)a.insertAdjacentHTML('beforeend','<div class="kc">'+r.cards.map(id=>'<button data-k="'+id+'"><b>'+esc(byId[id].name)+'</b><span>'+esc(KISA[id])+'</span></button>').join('')+'</div>');
 const f=document.createElement('div');f.className='kq';f.innerHTML=(r.sor.length?r.sor:['Baran kimdir?']).map(s=>'<button>'+esc(s)+'</button>').join('');kl.append(f);kl.scrollTop=kl.scrollHeight;
 setTimeout(()=>setS('idle'),700);busy=false}
$('#kxf').addEventListener('submit',e=>{e.preventDefault();ask($('#kxq').value)});
kl.addEventListener('click',e=>{const q=e.target.closest('.kq button');if(q){ask(q.textContent);return}const k=e.target.closest('[data-k]');if(k){window.BK.tak(k.dataset.k)}});
{add('a').textContent='Merhaba, ben KAPTORIX. Projelerini, stajını ya da kullandığı teknolojileri sorabilirsin.';const f=document.createElement('div');f.className='kq';f.innerHTML=['Baran kimdir?','Öne çıkan projeleri neler?','Stajında neler yaptı?'].map(s=>'<button>'+s+'</button>').join('');kl.append(f)}
})();
