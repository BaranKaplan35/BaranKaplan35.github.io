/* Proje detay sayfaları: #/p/<id> */
(function(){
const S=window.SITE,P=S.projects,X=window.BK,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const {esc,byId,href,TAG,COL,CATN,ICO,ARROW,CHK,UP}=X;
const VID={arena:{src:'vid/arena-web.mp4',poster:'img/arena-kahve.jpg'},mahkeme:{src:'vid/mahkeme-web.mp4',poster:'img/mahkeme-itiraz.jpg'}};
const HERO={guzelisim:'guzel-isim/img/og.jpg',kaptorix:'img/kaptorix-chat.jpg',devre:'img/devre.jpg'};
const GAL={
 guzelisim:[['guzel-isim/img/og.jpg','Tanıtım sitesi: bilgilerini seç, sana uyan ilan sayısı anında değişsin'],['guzel-isim/img/liste.jpg','Uygulama: sana uyan ilanlar ve nedenleri'],['guzel-isim/img/detay.jpg','İlan ayrıntısı: hangi şart neden tutuyor'],['guzel-isim/img/arama.jpg','Arama eş anlamlıları biliyor: kasa yazınca kasiyer']],
 arena:[['img/arena-kahve.jpg','Kahvehanede satranç ve tavla aynı anda oynanıyor'],['img/arena-chess.jpg','Satranç hamlelerini kendi yazdığım motor seçiyor'],['img/arena-gece.jpg','Akşam: sokak lambaları yanıyor, sohbet sürüyor'],['img/arena-full.jpg','Uygulamanın tamamı: mahalle, olay akışı, komşu kartları']],
 mahkeme:[['img/mahkeme-itiraz.jpg','Avukat itiraz ediyor, hâkim karar veriyor'],['img/mahkeme-karar.jpg','Gerekçeli ve damgalı karar'],['img/mahkeme.jpg','Duruşma salonu ve tutanak']],
 kaptorix:[['img/kaptorix.jpg','KAPTORIX\'in web sürümü: dönen 3B atom'],['img/kaptorix-chat.jpg','Soruya göre ilgili projeleri kart olarak gösteriyor']],
 devre:[['img/devre.jpg','3D görselleştirme: Arduino UNO ve breadboard']]};
const STATS={
 arena:[['8','yapay zekâ komşu'],['2','gerçek kurallı oyun'],['7','kendiliğinden çıkan olay']],
 mahkeme:[['6','rol, her biri ayrı ajan'],['3','itiraz hakkı'],['1','gerekçeli karar']],
 kaptorix:[['32','araç'],['16','eylem modülü'],['3','erişim yolu']],
 ders:[['77','ders'],['~40 GB','içerik'],['0','internet bağlantısı']],
 guzelisim:[['3','resmi kaynak'],['4','tarama / gün'],['0 TL','ücret, reklam yok']]};
const ORDER=['guzelisim','arena','mahkeme','kaptorix','devre','nabiz','agentoffice','ders','emanet','lab','yarisma','ag','izinde','saksi','kelebek'];
const media=id=>{const p=byId[id];
 if(VID[id])return '<div class="frame dv"><div class="bar"><i></i><i></i><i></i><span>'+esc(p.name)+' · gerçek kayıt</span></div><video src="'+VID[id].src+'" poster="'+VID[id].poster+'" muted loop playsinline preload="metadata" aria-label="'+esc(p.name)+' tanıtım videosu"></video><button class="vplay" aria-label="Sesi aç/kapat" hidden></button></div>';
 if(HERO[id])return '<div class="frame dv"><div class="bar"><i></i><i></i><i></i><span>'+esc(p.name)+'</span></div><img src="'+HERO[id]+'" alt="'+esc(p.name)+' ekranı"></div>';
 return '<div class="dicon" style="--c:'+COL[id]+'"><span>'+ICO[id]+'</span><b>'+esc(p.kind)+'</b></div>'};
function render(id){const p=byId[id];if(!p){location.hash='';return}const c=COL[id],h=href(p),i=ORDER.indexOf(id),prev=byId[ORDER[(i+ORDER.length-1)%ORDER.length]],next=byId[ORDER[(i+1)%ORDER.length]];
 const rel=ORDER.filter(x=>x!==id&&byId[x].cat===p.cat).concat(ORDER.filter(x=>x!==id&&byId[x].cat!==p.cat)).slice(0,3);
 const gh=h&&h.includes('github');let desc=p.desc;if(desc.slice(0,28)===TAG[id].slice(0,28)){const k=desc.indexOf('. ');desc=k>0?desc.slice(k+2):''}
 $('#detail').innerHTML=
 '<section class="dhero" style="--c:'+c+'"><div class="wrap"><nav class="crumb" aria-label="Konum"><a href="#">Ana sayfa</a><span>›</span><a href="#projeler">Projeler</a><span>›</span><b>'+esc(p.name)+'</b></nav><div class="dgrid">'+
  '<div class="dtx"><div class="dchips"><span class="chip" style="background:color-mix(in srgb,'+c+' 13%,#fff);color:color-mix(in srgb,'+c+' 82%,#000)">'+esc(p.kind)+'</span><span class="pill"><i></i>'+esc(p.status)+'</span></div><h1>'+esc(p.name)+'</h1><p class="dtag">'+esc(TAG[id])+'</p><p class="ddesc">'+esc(p.desc)+'</p>'+
  '<div class="btns">'+(h?'<a class="btn p" href="'+esc(h)+'" target="_blank" rel="noopener">'+(gh?'GitHub\'da incele':(p.cta||'Canlı dene'))+' <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M8 7h9v9"/></svg></a>':'')+'<a class="btn s" href="#projeler">Tüm projeler</a></div>'+
  '<dl class="dmeta"><div><dt>Rolüm</dt><dd>'+esc(p.role||'-')+'</dd></div><div><dt>Kategori</dt><dd>'+CATN[p.cat]+'</dd></div></dl></div>'+
  '<div class="dmedia">'+media(id)+'</div></div></div></section>'+
 (STATS[id]?'<section class="wrap"><div class="dstats rv">'+STATS[id].map(s=>'<div>'+UP+'<b>'+esc(s[0])+'</b><span>'+esc(s[1])+'</span></div>').join('')+'</div></section>':'')+
 '<section class="sec"><div class="wrap"><div class="sh rv"><span class="chip">Hikâyesi</span><h2>Neden ve <b>nasıl</b> yaptım</h2></div><div class="ps">'+
  '<article class="pcard rv"><span class="lab">Sorun</span><h3>'+esc(p.problemTitle||'')+'</h3><p>'+esc(p.problem||'')+'</p></article>'+
  '<article class="pcard sol rv" style="--d:100ms;--c:'+c+'"><span class="lab">Çözüm</span><h3>'+esc(p.solutionTitle||'')+'</h3><p>'+esc(p.solution||'')+'</p></article></div></div></section>'+
 (p.steps?'<section class="sec soft"><div class="wrap"><div class="sh rv"><span class="chip">Nasıl çalışıyor</span><h2><b>'+p.steps.length+' adımda</b> '+esc(p.name)+'</h2></div><ol class="dsteps">'+p.steps.map((s,k)=>'<li class="rv" style="--d:'+k*110+'ms;--c:'+c+'"><b>'+String(k+1).padStart(2,'0')+'</b><h3>'+esc(s[0])+'</h3><p>'+esc(s[1])+'</p></li>').join('')+'</ol></div></section>':'')+
 (GAL[id]&&GAL[id].length>1?'<section class="sec"><div class="wrap"><div class="sh rv"><span class="chip">Ekranlar</span><h2>Gerçek <b>görüntüler</b></h2></div><div class="gal">'+GAL[id].map((g,k)=>'<figure class="rv" style="--d:'+(k%2)*100+'ms"><img src="'+g[0]+'" alt="'+esc(g[1])+'"><figcaption>'+esc(g[1])+'</figcaption></figure>').join('')+'</div></div></section>':'')+
 '<section class="sec'+(GAL[id]&&GAL[id].length>1?' soft':'')+'"><div class="wrap dtech"><div class="rv"><span class="chip">Teknoloji</span><h2>Kullandıklarım</h2><div class="tagz">'+(p.tags||[]).map(t=>'<em>'+esc(t)+'</em>').join('')+'</div><p>'+esc(p.stack||'')+'</p></div>'+
  (p.next?'<div class="nextc rv" style="--d:100ms"><span class="lab">Sırada</span><p>'+esc(p.next)+'</p></div>':'')+'</div></section>'+
 '<section class="sec"><div class="wrap"><div class="pn rv"><a href="#/p/'+prev.id+'"><small>← Önceki proje</small><b>'+esc(prev.name)+'</b></a><a href="#/p/'+next.id+'" class="r"><small>Sonraki proje →</small><b>'+esc(next.name)+'</b></a></div>'+
  '<div class="sh rv" style="margin-top:80px"><span class="chip">Daha fazlası</span><h2>Bunlara da <b>göz at</b></h2></div><div class="grid">'+rel.map(X.card).join('')+'</div></div></section>';
 document.title=p.name+' · Baran Kaplan';
 $$('#detail .rv').forEach(X.reveal);
 const v=$('#detail video');if(v){const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?v.play().catch(()=>{}):v.pause()),{threshold:.3});io.observe(v)}}
function route(){const m=location.hash.match(/^#\/p\/([a-z]+)/);const d=$('#detail'),h=$('#home');
 if(m&&byId[m[1]]){h.hidden=true;d.hidden=false;render(m[1]);scrollTo(0,0);$('#kx').classList.remove('open')}
 else{if(!d.hidden){d.hidden=true;d.innerHTML='';h.hidden=false;document.title='Baran Kaplan · Projeler'}
  const t=location.hash.length>1&&document.getElementById(location.hash.slice(1));if(t)requestAnimationFrame(()=>t.scrollIntoView());else if(!location.hash||location.hash==='#')scrollTo(0,0)}}
addEventListener('hashchange',route);route();
X.open=id=>{location.hash='#/p/'+id};
})();
