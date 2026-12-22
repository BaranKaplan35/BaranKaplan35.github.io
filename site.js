(function(){
const S=window.SITE,byId=Object.fromEntries(S.projects.map(p=>[p.id,p])),$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KISA={okur:'İş ilanlarını okuyan, kendi eğittiğim 100 KB\'lık model.',guzelisim:'Sana uyan iş ilanını bulan Android uygulaması.',kaptorix:'Bilgisayarımı sesle yöneten kendi asistanım.',arena:'Sekiz yapay zekâ komşunun yaşadığı mahalle.',mahkeme:'Davanı yaz; savcı, avukat ve hâkim ajanlar tartışsın.',devre:'Devredeki hatayı kendisi bulan akıllı breadboard.',agentoffice:'Yapay zekâ ajanlarının 3D bir ofiste birlikte çalıştığı, kodu açık uygulama.',nabiz:'Arduino ve ESP32 projelerine internetsiz telefon kumandası. Bağlantı sorununu da teşhis ediyor.',ders:'77 dersi internetsiz çalışan tek bir uygulamada topladım. Kurumdaki bütün bilgisayarlarda kurulu.',emanet:'Kaybolan ve bulunan eşyaları yapay zekâyla eşleştiren, mesajlaşmalı platform.',lab:'Fotoğrafını çektiğin elektronik parçayı tanıyor, kurduğun devreyi kontrol ediyor.',yarisma:'Yarışma projelerini, öğrenci hesaplarını ve veli linklerini tek ekranda topluyor.',ag:'Bilekten savurunca ekranda ağ atan sistem. Bir arkadaşımla yapıyoruz.',izinde:'10 Kasım için yaptığım iki oyun: 3D hatıra galerisi ve gece denizinde Bandırma Vapuru.',saksi:'Bitkinin durumunu sensörlerle izleyen Arduino sistemi.',kelebek:'ESP32 ile kanat çırparak uçacak kelebek. Şimdilik araştırma aşamasında.'};
const GOR={okur:['img/okur.jpg'],arena:['img/arena-kahve.jpg','vid/arena-web.mp4'],mahkeme:['img/mahkeme-itiraz.jpg','vid/mahkeme-web.mp4'],guzelisim:['guzel-isim/img/kart.jpg'],devre:['img/devre.jpg']};
/* taslak başka adreste açılınca iç sayfalar canlı siteye gitsin */
const KOK=/github\.io$/.test(location.hostname)?'':'https://barankaplan35.github.io/',tam=u=>u&&!/^https?:/.test(u)?KOK+u:u;
const adres=p=>tam(p.link==='arena'?S.arena:p.link==='mahkeme'?S.mahkeme:p.link||'');$$('[data-ic]').forEach(a=>a.href=tam(a.getAttribute('href')));

const mn=$('#mn'),menu=$('#menu');mn.onclick=()=>{const a=menu.classList.toggle('acik');mn.setAttribute('aria-expanded',a)};menu.onclick=()=>{menu.classList.remove('acik');mn.setAttribute('aria-expanded',false)};
{const L=$$('#menu a'),go=new Map(L.map(a=>[$(a.hash),a]));go.set($('#diger'),L[0]);go.set($('#giris'),null);const io=new IntersectionObserver(e=>e.forEach(x=>{if(x.isIntersecting){L.forEach(a=>a.removeAttribute('aria-current'));go.get(x.target)?.setAttribute('aria-current','true')}}),{rootMargin:'-45% 0px -50%'});go.forEach((_,s)=>io.observe(s))}

if(!RM){const vo=new IntersectionObserver(e=>e.forEach(x=>x.isIntersecting?x.target.play().catch(()=>{}):x.target.pause()),{threshold:.25});$$('main video').forEach(v=>{v.preload='metadata';vo.observe(v)})}

const DIGER=['nabiz','ders','emanet','lab','yarisma','agentoffice','ag','izinde','saksi','kelebek'];
$('#liste').innerHTML=DIGER.map(id=>{const p=byId[id];return`<button data-p="${id}"><b>${esc(p.name)}</b><small>${esc(p.kind)}, ${esc(p.status.toLocaleLowerCase('tr'))}</small><span>${esc(KISA[id])}</span><i aria-hidden="true">+</i></button>`}).join('');

const pn=$('#pencere');function pencere(id){const p=byId[id];if(!p)return;const g=GOR[id],h=adres(p);
 pn.innerHTML=`<button class="dg kapat" data-kapat>Kapat</button>${g?(g[1]&&!RM?`<video class="med2" src="${g[1]}" poster="${g[0]}" muted loop playsinline autoplay aria-label="${esc(p.name)} kaydı"></video>`:`<img class="med2" src="${g[0]}" alt="${esc(p.name)}">`):''}<div class="yz"><h2>${esc(p.name)}</h2><p>${esc(p.desc)}</p>${h?`<div class="dgs"><a class="dg" href="${esc(h)}" target="_blank" rel="noopener">${h.includes('github.com')?'Kodunu aç':'Dene'}</a></div>`:''}${p.problem?`<h3>Sorun</h3><p>${esc(p.problem)}</p>`:''}${p.solution?`<h3>Çözümüm</h3><p>${esc(p.solution)}</p>`:''}${p.next?`<h3>Sırada</h3><p>${esc(p.next)}</p>`:''}<small>${esc(p.role||'')}<br>${esc(p.stack||'')}</small></div>`;
 if(!pn.open)pn.showModal();pn.scrollTop=0;pn.querySelector('video')?.play().catch(()=>{})}
pn.addEventListener('click',e=>{if(e.target===pn||e.target.closest('[data-kapat]'))pn.close()});pn.addEventListener('close',()=>pn.innerHTML='');
document.addEventListener('click',e=>{const p=e.target.closest('[data-p]');if(p)pencere(p.dataset.p)});
$('#kop').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText('raintigerstudio@gmail.com');b.textContent='Kopyalandı'}catch{getSelection().selectAllChildren($('.ep'));b.textContent='Seçildi, kopyala'}setTimeout(()=>b.textContent='Adresi kopyala',2200)};
window.BK={byId,esc,KISA,tak:pencere};
addEventListener('load',()=>{const m=(location.hash.match(/^#\/p\/([a-z]+)$/)||[])[1];if(m)pencere(m)});
})();
