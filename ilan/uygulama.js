(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const E = window.Eslestir, A = window.Arama, G = window.GuzelIsim;
  const TUR = { memur: 'Memur', sozlesmeli: 'Sözleşmeli', isci: 'Kamu işçi', gecici: 'Geçici', ozel: 'Özel sektör', typ: 'TYP', kpss: 'KPSS', diger: 'Diğer' };
  // Profilde açılıp kapatılabilen kategoriler. hazir:false olanlar veri gelince kendiliğinden çalışır.
  const KATEGORI = [
    { k: 'memur', ad: 'Kamu memur', acik: 'Bakanlık, belediye, üniversite kadroları', hazir: true },
    { k: 'sozlesmeli', ad: 'Kamu sözleşmeli', acik: '4/B sözleşmeli personel alımları', hazir: true },
    { k: 'isci', ad: 'Kamu işçi', acik: 'İŞKUR üzerinden kura ile alınan sürekli işçiler', hazir: true },
    { k: 'ozel', ad: 'Özel sektör', acik: 'İŞKUR\'daki yakınındaki özel sektör ilanları', hazir: true },
    { k: 'kpss', ad: 'KPSS duyuruları', acik: 'ÖSYM\'nin tercih, sınav ve sonuç duyuruları listenin başında', hazir: true },
    { k: 'typ', ad: 'TYP (Toplum Yararına Program)', acik: 'Okul, belediye gibi yerlerde geçici işler', hazir: true },
  ];
  const OZEL_DURUM = [['engelli', 'Engelli belgem var', 'Engelli belgesi var'], ['eski hükümlü', 'Eski hükümlüyüm', 'Eski hükümlü'], ['tmy', 'TMY kapsamındayım', 'TMY kapsamında']];
  const BELGELER = [['src', 'SRC'], ['psiko', 'Psikoteknik'], ['myk', 'MYK'], ['ustalik', 'Ustalık / kalfalık'], ['operator', 'Operatörlük'], ['guvenlik', 'Özel güvenlik kartı'], ['hijyen', 'Hijyen'], ['ing', 'İngilizce']];
  const DURUMLAR = ['Kaydettim', 'Başvurdum', 'Sınav / mülakat', 'Kazandım', 'Olmadı'];
  const SEV_KEY = ['ilkokul', 'ortaokul', 'lise', 'onlisans', 'lisans', 'yukseklisans'];
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('guzelisim.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('guzelisim.' + k, JSON.stringify(v)); } catch {} },
    sil(k) { try { localStorage.removeItem('guzelisim.' + k); } catch {} },
  };
  const VARSAYILAN = { egitim: 2, puanTuru: 'P94', puan: '', il: 'İzmir', ilce: '', cinsiyet: '', yas: '', ehliyet: '', kategoriler: KATEGORI.map(x => x.k), ozelKapsam: 'yakin', ozelDurum: [], belgeler: [], isler: [], bolum: '', kamuKapsam: 'il', surum: 2 };
  let profil = store.get('profil', null);
  if (profil) { if (!profil.surum && profil.ozelKapsam === 'ilce') profil.ozelKapsam = 'yakin'; profil = { ...VARSAYILAN, ...profil, surum: 2 }; }
  let veri = store.get('veri', { ilanlar: [] });
  let ozel = store.get('ozel', { ilanlar: [] });   // eski sürümden kalan kopya; yenisi tarayıcının dosya önbelleğinde durur
  let basvuru = store.get('basvuru', {});
  let gizli = store.get('gizli', {});               // "Bu ilanı gizle" denenler: { id: başlık }
  // "Yakınım için ara": anne, kardeş gibi kişilerin profilleri ve takip listeleri. Hepsi bu telefonda kalır.
  let kisiler = store.get('kisiler', []); // [{ id, ad, profil, basvuru, gizli, bilinen }]
  let aktif = 'ben';
  const aktifKisi = () => kisiler.find(k => k.id === aktif);
  const ben = () => aktif === 'ben';
  const D = (sen, o) => ben() ? sen : o; // ekran yazısı: kendisi için / yakını için
  const kisiyeYaz = (alan, deger) => { const k = aktifKisi(); if (k) { k[alan] = deger; store.set('kisiler', kisiler); } else store.set(alan, deger); };
  const profilYaz = () => kisiyeYaz('profil', profil), basvuruYaz = () => kisiyeYaz('basvuru', basvuru), gizliYaz = () => kisiyeYaz('gizli', gizli);
  function kisiSec(id) {
    const eskiIl = profil && profil.il;
    aktif = kisiler.some(k => k.id === id) ? id : 'ben';
    const k = aktifKisi();
    profil = k ? { ...VARSAYILAN, ...k.profil } : { ...VARSAYILAN, ...store.get('profil', {}) };
    basvuru = k ? k.basvuru || {} : store.get('basvuru', {});
    gizli = k ? k.gizli || {} : store.get('gizli', {});
    F = bosFiltre(); arama = ''; hepsiniGoster = false; ufiltre = 'hepsi'; secili = null;
    if (low(eskiIl) !== low(profil.il)) yukle();
    ciz(); window.scrollTo(0, 0);
  }
  // Eşleştirme metinleri "sen" diye yazılır; yakını için bakarken üçüncü kişiye çevrilir
  const dil = t => ben() ? t : t.replace(/senin puanın/g, 'puanı').replace(/seninkinin/g, 'onunkinin').replace(/seninki/g, 'onunki').replace(/, sen (\d+)/g, ', yaşı $1').replace(/sen de oradasın/g, 'o da orada').replace(/sen de (\S+)'([dt][ae])s[iı]n/g, "o da $1'$2")
    .replace(/bölümünle uyuşuyor/g, 'bölümüyle uyuşuyor').replace(/profilinde yaşın boş/g, 'profilinde yaşı boş').replace(/ehliyetin var/g, 'ehliyeti var').replace(/sende var/g, 'onda var').replace(/tecilli olman/g, 'tecilli olması');
  let ekstra = [];                                   // paylaşılan bağlantıyla gelen, listede olmayan ilanlar
  let sekme = 'uygun', ufiltre = 'hepsi';
  let taslak = null, adim = 0, yeniKisi = null;
  let arama = '', hepsiniGoster = false;
  const F0 = { sirala: 'onerilen', turler: [], ilceler: [], calisma: '', sure: '', etiket: [], ucret: false, yeni: false, ilet: false, sadeceUygun: false, sadeceKontrol: false };
  const bosFiltre = () => ({ ...F0, turler: [], ilceler: [], etiket: [] });
  let F = { ...bosFiltre(), ...store.get('filtreler', {}) };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const low = s => (s || '').toLocaleLowerCase('tr-TR');
  const sevAd = k => E.SEV_AD[SEV_KEY.indexOf(k)];
  const genis = () => matchMedia('(min-width:1000px)').matches;   // bilgisayar düzeni: liste ve ilan ayrıntısı yan yana
  const uygulamaIcinde = () => !!window.GuzelIsimApp;
  const kilavuzGun = n => new Date(Date.now() + 3 * 36e5 - n * 864e5).toISOString().slice(0, 10);   // Türkiye saatiyle n gün önce
  const yeniMi = i => !!i.eklendi && i.eklendi >= kilavuzGun(1);

  // Kısa bildirim. islem verilirse düğmesi olur ("Geri al") ve daha uzun kalır.
  let toastSure;
  function toast(t, islem) {
    const el = $('#toast'); clearTimeout(toastSure);
    el.innerHTML = `<span>${esc(t)}</span>${islem ? `<button>${esc(islem.ad)}</button>` : ''}`;
    el.classList.toggle('islemli', !!islem);
    if (islem) el.querySelector('button').onclick = () => { el.classList.remove('on'); islem.yap(); };
    el.classList.add('on'); toastSure = setTimeout(() => el.classList.remove('on'), islem ? 6000 : 2200);
  }

  // ---------- İlanları indirme ----------
  // Önce telefonda duran son kopya gösterilir, aynı anda sunucudan yenisi istenir (değişmediyse hiç inmez).
  // Büyük şehirlerin dosyası birkaç MB olduğu için localStorage yerine tarayıcının dosya önbelleğinde durur.
  const VERI_ONBELLEK = 'guzelisim-veri';
  const tamAdres = yol => new URL(yol, location.origin + location.pathname).href;
  async function onbellekten(yol) { try { const r = await (await caches.open(VERI_ONBELLEK)).match(tamAdres(yol)); return r ? await r.json() : null; } catch { return null; } }
  async function agdan(yol) {
    const r = await fetch(yol, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const kopya = r.clone();
    const o = await r.json();
    try { await (await caches.open(VERI_ONBELLEK)).put(tamAdres(yol), kopya); } catch {}
    return o;
  }
  const inis = { suruyor: false, hata: false };      // ekran "yükleniyor / internet yok" durumunu buradan bilir
  const ozelDosya = () => profil && (veri.ozelIller || []).find(x => low(x.il) === low(profil.il));
  const ozelGerek = () => profil && profil.kategoriler.includes('ozel') && (!!ozelDosya() || !(veri.ozelIller || []).length);
  const ozelHazir = () => (ozel.ilanlar || []).length > 0 && low(ozel.il) === low(profil.il);
  const veriEksik = () => !(veri.ilanlar || []).length || (ozelGerek() && !ozelHazir());
  let yukSira = 0;
  async function yukle() {
    const sira = ++yukSira, guncel = () => sira === yukSira;
    inis.suruyor = true; inis.hata = false;
    const goster = () => { if (!guncel()) return; if (taslak) { if (!document.activeElement || !/INPUT|SELECT/.test(document.activeElement.tagName)) kurulumCiz(); } else veriDegisti(); };
    const ozelOnbellek = async () => {
      const d = ozelDosya(); if (!d || ozelHazir()) return;
      const o = await onbellekten('veri/' + d.dosya); if (o && guncel() && !ozelHazir()) { ozel = o; goster(); }
    };
    await ozelOnbellek();
    try { const v = await agdan('veri/ilanlar.json'); if (guncel()) { veri = v; store.set('veri', veri); } } catch { inis.hata = true; }
    if (!guncel()) return;
    const d = ozelDosya();
    if (d) {
      await ozelOnbellek();
      try { const o = await agdan('veri/' + d.dosya); if (guncel()) { ozel = o; inis.hata = false; } } catch { inis.hata = true; }
    } else if (profil && (veri.ozelIller || []).length) ozel = { ilanlar: [] };
    if (!guncel()) return;
    inis.suruyor = false;
    if (ozelHazir() || !ozelGerek()) store.sil('ozel');
    goster(); android();
    if (hashIlan() && hashIlan() !== secili) bagliIlaniAc();
  }
  // Yeni veri geldi: telefonda ilan ayrıntısı açıksa altındaki liste kapanınca yenilenir
  let kirli = false;
  function veriDegisti() { if (!genis() && $('#sheet').classList.contains('on')) kirli = true; else ciz(); ayrintiTazele(); }
  // Yeni veri inince açık duran ilan da yenilensin (kaydırma yeri bozulmadan); bilgisi değişmediyse dokunma
  let acikVeri = '', acikMisafir = false;
  function ayrintiTazele() {
    const sh = $('#sheet'), i = secili && sh.innerHTML && ilanVer(secili);
    if (!i || JSON.stringify(i) === acikVeri) return;
    const y = sh.scrollTop; ayrinti(secili, acikMisafir); sh.scrollTop = y;
  }
  window.addEventListener('online', () => { if (profil && !inis.suruyor && inis.hata) yukle(); });
  // Uygulama arka planda saatlerce açık kalabiliyor: geri dönülünce veri 1 saatten eskiyse yenile
  let sonInis = Date.now();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && uygulamaIcinde() && sekme === 'profil' && profil && !taslak) ciz();   // bildirim izni ayarlardan değişmiş olabilir
    if (!document.hidden && profil && !taslak && Date.now() - sonInis > 36e5) { sonInis = Date.now(); yukle(); } });

  // ---------- Geri tuşu ve adres ----------
  // Adres: #tum, #takip, #profil sekmeler; #i=<ilan no> açık ilan. Telefonun geri tuşu açık olanı kapatır
  // (süzgeç paneli, ilan, kurulum adımı), sonra ana sekmeye döner, en sonda uygulamadan çıkar.
  const ADRES = { uygun: '', tum: '#tum', basvuru: '#takip', profil: '#profil' };
  const taban = () => location.pathname + location.search;
  const hashHam = () => { const m = location.hash.match(/^#i=(.+)$/); try { return m ? decodeURIComponent(m[1]) : ''; } catch { return ''; } };
  const hashIlan = () => hashHam().split('~')[0] || null, hashIl = () => hashHam().split('~')[1] || '';
  const hashSekme = () => Object.keys(ADRES).find(k => ADRES[k] && ADRES[k] === location.hash) || 'uygun';
  let atla = null;                                   // kendi yaptığımız geri sarmada popstate'i bir kez sustur
  const geriSar = (n, sonra) => { if (!n) return sonra && sonra(); atla = sonra || (() => {}); history.go(-n); };
  // Çift dokunuşta iki kez geri gidip sayfadan çıkmasın
  let geriBekliyor = 0;
  const geri = () => { if (Date.now() - geriBekliyor < 400) return; geriBekliyor = Date.now(); history.back(); };
  let panelKapat = null;                             // açık panel varsa onu kapatan işlev
  function panelAc(kok, kapaninca) {
    const once = document.activeElement;
    document.body.appendChild(kok); history.pushState({ panel: 1 }, '');
    panelKapat = () => { panelKapat = null; kok.remove(); document.body.classList.remove('kilit'); if (once && once.focus && document.contains(once)) once.focus({ preventScroll: true }); if (kapaninca) kapaninca(); };
    document.body.classList.add('kilit');
    kok.addEventListener('click', e => { if (e.target === kok) geri(); });
    kok.addEventListener('keydown', e => {           // Tab panelin içinde dönsün
      if (e.key !== 'Tab') return;
      const l = [...kok.querySelectorAll('button,input,select,a[href]')].filter(x => x.offsetParent); if (!l.length) return;
      if (e.shiftKey && document.activeElement === l[0]) { e.preventDefault(); l[l.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === l[l.length - 1]) { e.preventDefault(); l[0].focus(); }
    });
    const ilk = kok.querySelector('button'); if (ilk) ilk.focus({ preventScroll: true });
  }
  window.addEventListener('popstate', () => {
    geriBekliyor = 0;
    if (atla) { const f = atla; atla = null; f(); return; }
    if (panelKapat) return panelKapat();
    if (taslak) {                                    // kurulum sürüyor; profili olmayan kişi paylaşılan ilana bakıyor da olabilir
      if (hashIlan()) return bagliIlaniAc();
      if ($('#sheet').classList.contains('on')) { ayrintiGizle(); kilitle(); }
      adim = (history.state && history.state.a) || 0; kurulumCiz(); window.scrollTo(0, 0); return;
    }
    adresiUygula();
  });
  function adresiUygula() {
    if (!profil) { if (hashIlan()) bagliIlaniAc(); else if (!taslak) kurulum(true); return; }
    const id = hashIlan();
    if (id) { if (id !== secili || !$('#sheet').classList.contains('on')) bagliIlaniAc(); return; }
    const t = hashSekme(), degisti = t !== sekme; sekme = t;
    if ($('#sheet').classList.contains('on')) { ayrintiKapat(degisti); if (!degisti) return; }
    if (degisti) { ciz(); window.scrollTo(0, 0); }
  }
  function sekmeAc(t) {
    if ($('#sheet').classList.contains('on') && !genis()) return;
    if (t === sekme) { window.scrollTo({ top: 0, behavior: 'smooth' }); if (hashIlan()) history.replaceState(null, '', taban() + ADRES[t]); return; }
    const evdeydi = sekme === 'uygun';
    sekme = t; seciliElle = false; $('#sheet').classList.remove('on');
    if (t === 'uygun' && history.state && history.state.s) geriSar(1, () => { if (location.hash) history.replaceState(null, '', taban()); });
    else history[evdeydi && !hashIlan() ? 'pushState' : 'replaceState'](t === 'uygun' ? null : { s: t }, '', taban() + ADRES[t]);
    ciz(); window.scrollTo(0, 0);
  }

  // ---------- Kurulum soruları ----------
  const ILLER = ['Adana','Adıyaman','Afyonkarahisar','Ağrı','Aksaray','Amasya','Ankara','Antalya','Ardahan','Artvin','Aydın','Balıkesir','Bartın','Batman','Bayburt','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa','Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Düzce','Edirne','Elazığ','Erzincan','Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Iğdır','Isparta','İstanbul','İzmir','Kahramanmaraş','Karabük','Karaman','Kars','Kastamonu','Kayseri','Kırıkkale','Kırklareli','Kırşehir','Kilis','Kocaeli','Konya','Kütahya','Malatya','Manisa','Mardin','Mersin','Muğla','Muş','Nevşehir','Niğde','Ordu','Osmaniye','Rize','Sakarya','Samsun','Siirt','Sinop','Sivas','Şanlıurfa','Şırnak','Tekirdağ','Tokat','Trabzon','Tunceli','Uşak','Van','Yalova','Yozgat','Zonguldak'];
  function kurulum(yeni, kisi) {
    yeniKisi = kisi ? { ad: '' } : null;
    taslak = JSON.parse(JSON.stringify(kisi ? { ...VARSAYILAN, il: profil.il, ilce: profil.ilce } : yeni ? VARSAYILAN : profil));
    adim = 0; kurulumCiz();
    $('#nav').hidden = true; ayrintiGizle(); window.scrollTo(0, 0);
  }
  const ic = (ad, sinif = '') => `<svg class="i ${sinif}" aria-hidden="true"><use href="#i-${ad}"/></svg>`;
  const LOGO = `<svg class="logo" viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="114" fill="#1b3a6b"/><path d="M196 192v-24a36 36 0 0 1 36-36h48a36 36 0 0 1 36 36v24" fill="none" stroke="#fff" stroke-width="30"/><rect x="104" y="186" width="304" height="206" rx="46" fill="#fff"/><circle cx="202" cy="262" r="18" fill="#1b3a6b"/><circle cx="310" cy="262" r="18" fill="#1b3a6b"/><path d="M194 310q62 56 124 0" fill="none" stroke="#1b3a6b" stroke-width="28" stroke-linecap="round"/></svg>`;
  // ---------- Kurulumda canlı sayı ----------
  // Seçilen ilin özel ilanları kurulum sürerken arkadan iner: son adımda düğmede "158 ilanı göster" yazar,
  // kurulum bitince liste beklemeden açılır. Bilgisayarda sayı soldaki tanıtımda da görünür.
  let on = { il: '', veri: null }, saySure;
  async function onIndir(il) {
    if (low(on.il) === low(il) || !(veri.ozelIller || []).length) return;
    const istek = on = { il, veri: null }, d = veri.ozelIller.find(x => low(x.il) === low(il));
    if (!d) { on.veri = { il, ilanlar: [] }; return; }
    try { istek.veri = low(ozel.il) === low(il) && (ozel.ilanlar || []).length ? ozel : await agdan('veri/' + d.dosya); } catch { istek.il = ''; }
    if (on === istek) canliSay();
  }
  const binlik = n => n.toLocaleString('tr-TR');
  function canliSay() {
    clearTimeout(saySure);
    saySure = setTimeout(() => {
      if (!taslak) return;
      const kutu = $('#tSayi'), gorunur = !!(kutu && kutu.offsetParent), ona = !!yeniKisi || !ben();
      let l = null;
      if (adim >= 2 && String(taslak.ilce || '').trim() && on.veri && low(on.il) === low(taslak.il) && (adim === 3 || gorunur)) {
        const p = { ...VARSAYILAN, ...taslak, puan: +taslak.puan || null, yas: +taslak.yas || null };
        l = G.sonuclar(veri, on.veri, p, '').filter(x => x.s.durum !== 'degil' && A.herhangi(x.i, p.isler));
      }
      if (gorunur) {
        const iller = (veri.ozelIller || []).map(x => x.il), toplam = (veri.ilanlar || []).length + (veri.ozelIller || []).reduce((t, x) => t + (x.adet || 0), 0);
        const tam = l ? l.filter(x => x.s.durum === 'uygun').length : 0, kontrol = l ? l.length - tam : 0;
        kutu.innerHTML = l ? `<b>${binlik(tam)}</b><span>ilan şu an ${ona ? 'ona' : 'sana'} uyuyor.${kontrol ? ` ${binlik(kontrol)} ilanda bir şartı da ${ona ? 'sizin' : 'senin'} kontrol etmen${ona ? 'iz' : ''} gerekiyor.` : ''}</span>`
          : toplam ? `<b>${binlik(toplam)}</b><span>açık ilan. Kamu ilanları tüm Türkiye'den${iller.length ? `, özel sektör ${esc(iller.slice(0, -1).join(', '))}${iller.length > 1 ? ' ve ' : ''}${esc(iller[iller.length - 1])} illerinden` : ''}.</span>` : '';
      }
      if (adim === 3 && l) $('#ileri').textContent = l.length ? `${binlik(l.length)} ilanı göster` : 'İlanları göster';
    }, 120);
  }
  const tanitim = () => `<aside class="tanitim"><div class="t-marka">${LOGO}<b>Güzel İşim</b></div>
      <div class="t-orta"><h1 class="t-baslik">Kamu ve özel iş ilanlarından sana uyanları ayırır.</h1>
        <ul><li>${ic('tik')}<span>Okul, yaş, cinsiyet, ehliyet ve adres şartına her ilanda senin yerine bakar.</span></li>
          <li>${ic('tik')}<span>Kamu ilanları, İŞKUR'daki özel sektör ilanları ve ÖSYM duyuruları gün içinde birkaç kez yenilenir.</span></li>
          <li>${ic('tik')}<span>Üyelik yok. Yazdıkların bu cihazda kalır.</span></li></ul></div>
      <div class="t-sayi" id="tSayi">${$('#tSayi') ? $('#tSayi').innerHTML : ''}</div></aside>`;
  function opt(ad, deger, secili) { return `<button class="opt${secili ? ' on' : ''}" aria-pressed="${!!secili}" data-v="${esc(deger)}">${esc(ad)}</button>`; }
  function kurulumCiz() {
    const s = taslak, o = !!yeniKisi || !ben(), K = (sen, oo) => o ? oo : sen; // o: yakını için dolduruluyor
    const ozelVar = (veri.ozelIller || []).some(x => low(x.il) === low(s.il));
    const ilceListe = G.ilceler(s.il);
    const yakin = s.ilce ? G.yakinlar(s.il, s.ilce) : [];
    const sayfalar = [
      [K('Seni tanıyalım', yeniKisi ? 'Kimin için arıyorsun?' : aktifKisi()?.ad + ' hakkında'), K('Kamu ve özel sektör ilanlarının şartlarına bu bilgilerle bakıp sana uyanları göstereceğim. Üyelik yok, bilgilerin sadece bu cihazda saklanır.', 'Onun bilgileriyle ayrı bir liste hazırlayacağım. Bilgiler sadece bu cihazda saklanır.'), () => `
        ${yeniKisi ? `<div class="alan"><label for="k-ad">Adı ya da yakınlığı</label><input id="k-ad" type="text" maxlength="20" value="${esc(yeniKisi.ad)}" placeholder="Örneğin Annem"><div class="secenek" style="margin-top:8px">${['Annem', 'Babam', 'Eşim', 'Kardeşim', 'Arkadaşım'].map(a => `<button class="opt${yeniKisi.ad === a ? ' on' : ''}" data-ad="${a}">${a}</button>`).join('')}</div></div>` : ''}
        <div class="alan"><span class="etiket">${K('Bitirdiğin en son okul', 'Bitirdiği en son okul')}</span><div class="secenek" data-k="egitim">${E.SEV_AD.map((a, i) => opt(a, i, s.egitim == i)).join('')}</div></div>
        ${s.egitim >= 3 ? `<div class="alan"><label for="k-bolum">${K('Bölümün', 'Bölümü')}</label><input id="k-bolum" type="text" data-k="bolum" value="${esc(s.bolum || '')}" placeholder="Örneğin bilgisayar programcılığı"><small>Ön lisans ve lisans ilanlarının çoğu belirli bölüm ister; bölüm yazarsan buna göre kontrol ederim.</small></div>` : ''}
        <div class="alan"><span class="etiket">${K('Cinsiyet', 'Cinsiyeti')}</span><div class="secenek" data-k="cinsiyet">${opt('Kadın', 'kadin', s.cinsiyet === 'kadin')}${opt('Erkek', 'erkek', s.cinsiyet === 'erkek')}</div><small>Bazı kadrolar yalnızca tek cinsiyete açılır.</small></div>
        <div class="alan"><span class="etiket">${K('Sürücü belgen var mı?', 'Sürücü belgesi var mı?')}</span><div class="secenek" data-k="ehliyet">${opt('Var', 'var', s.ehliyet === 'var')}${opt('Yok', 'yok', s.ehliyet === 'yok')}</div><small>Şoförlük, kuryelik ve forklift ilanlarında aranır.</small></div>
        <div class="alan"><label for="k-yas">${K('Yaşın', 'Yaşı')}</label><input id="k-yas" type="number" inputmode="numeric" min="15" max="80" data-k="yas" value="${esc(s.yas)}" placeholder="Örneğin 19"></div>`],
      [K('KPSS puanın', 'KPSS puanı'), K('Sınava girmediysen bu adımı boş geçebilirsin.', 'Sınava girmediyse bu adımı boş geçebilirsin.'), () => `
        <div class="alan"><span class="etiket">Puan türü</span><div class="secenek" data-k="puanTuru">${['P94', 'P93', 'P3', 'P10'].map(p => opt(p, p, s.puanTuru === p)).join('')}</div><small>Lise için P94, ön lisans için P93, lisans için P3.</small></div>
        <div class="alan"><label for="k-puan">Puan</label><input id="k-puan" type="number" inputmode="decimal" step="0.01" min="0" max="100" data-k="puan" value="${esc(s.puan)}" placeholder="Örneğin 70"></div>`],
      [K('Nerede oturuyorsun?', 'Nerede oturuyor?'), K('Kamu işçi ilanlarında e-Devlet\'teki adresin esas alınır. Özel sektörde evine yakın işleri öne çıkarırım.', 'Kamu işçi ilanlarında e-Devlet\'teki adresi esas alınır. Özel sektörde evine yakın işleri öne çıkarırım.'), () => `
        <div class="alan"><label for="k-il">İl</label><select id="k-il" data-k="il">${ILLER.map(i => `<option${i === s.il ? ' selected' : ''}>${i}</option>`).join('')}</select>${(veri.ozelIller || []).length && !ozelVar ? `<small>${esc(s.il)} için özel sektör ilanları henüz yok, kamu ilanlarını gösteririm. Özel sektör şimdilik ${esc((veri.ozelIller || []).map(x => x.il).join(', '))} için var.</small>` : ''}</div>
        <div class="alan"><label for="k-ilce">İlçe</label>${ilceListe.length
          ? `<select id="k-ilce" data-k="ilce"><option value="">Seç</option>${ilceListe.map(x => `<option${low(x) === low(s.ilce) ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`
          : `<input id="k-ilce" type="text" data-k="ilce" value="${esc(s.ilce)}" placeholder="İlçeni yaz">`}</div>
        <div class="alan"><span class="etiket">Kamu ilanlarını nereden göstereyim?</span><div class="secenek" data-k="kamuKapsam">${opt('Sadece ' + s.il, 'il', (s.kamuKapsam || 'il') === 'il')}${opt('Tüm Türkiye', 'turkiye', s.kamuKapsam === 'turkiye')}</div><small>Memur ve sözleşmeli ilanların çoğunda ikamet şartı yok; başka şehre taşınabilirsen Tüm Türkiye'yi seç.</small></div>`],
      [K('Hangi ilanları görmek istersin?', 'Hangi ilanlara bakayım?'), 'Seçimlerini daha sonra Profil\'den değiştirebilirsin.', () => `
        <div class="alan"><div class="kat" data-k="kategoriler">${KATEGORI.map(x => `<button class="${s.kategoriler.includes(x.k) ? 'on' : ''}" aria-pressed="${s.kategoriler.includes(x.k)}" data-v="${x.k}"><span class="kutu">${ic('tik')}</span><span><b>${esc(x.ad)}</b><span>${esc(x.acik)}${x.k === 'ozel' && !ozelVar ? `. ${esc(s.il)} için henüz eklenmedi.` : ''}</span></span></button>`).join('')}</div></div>
        ${s.kategoriler.includes('ozel') ? `<div class="alan"><span class="etiket">Özel sektörde ne kadar uzağa bakılsın?</span><div class="secenek" data-k="ozelKapsam">${opt(K('Sadece ilçem', 'Sadece ilçesi'), 'ilce', s.ozelKapsam === 'ilce')}${opt(K('İlçem ve yakını', 'İlçesi ve yakını'), 'yakin', s.ozelKapsam === 'yakin')}${opt('Tüm ' + s.il, 'il', s.ozelKapsam === 'il')}</div>${yakin.length ? `<small>Yakın ilçeler: ${esc(yakin.join(', '))}</small>` : ''}</div>` : ''}
        <div class="alan"><span class="etiket">${K('Aradığın işler (isteğe bağlı)', 'Aradığı işler (isteğe bağlı)')}</span><div class="secenek" data-k="isler" data-coklu>${A.GRUPLAR.map(gr => opt(gr.ad, gr.ad, s.isler.includes(gr.ad))).join('')}${s.isler.filter(x => !A.GRUPLAR.some(gr => gr.ad === x)).map(x => opt(x, x, true)).join('')}</div>
          <div class="yanyana"><input type="text" id="isEkle" placeholder="Başka bir iş yaz" aria-label="Başka bir iş yaz"><button class="opt" id="isEkleBtn">Ekle</button></div><small>Seçersen ana sayfada yalnızca bu işler listelenir.</small></div>
        <div class="alan"><span class="etiket">${K('Belgelerin ve dilin (varsa)', 'Belgeleri ve dili (varsa)')}</span><div class="secenek" data-k="belgeler" data-coklu>${BELGELER.map(([k, a]) => opt(a, k, s.belgeler.includes(k))).join('')}</div><small>${K('Bunları isteyen ilanlarda sana uyup uymadığını söyleyebilmem için.', 'Bunları isteyen ilanlarda ona uyup uymadığını söyleyebilmem için.')}</small></div>
        <div class="alan"><span class="etiket">Özel durum (varsa)</span><div class="secenek" data-k="ozelDurum" data-coklu>${OZEL_DURUM.map(([k, a, b]) => opt(K(a, b), k, s.ozelDurum.includes(k))).join('')}</div><small>Bazı kamu ilanları yalnızca bu gruplara açılır.</small></div>`],
    ];
    const [baslik, aciklama, govde] = sayfalar[adim];
    document.body.dataset.sekme = 'kurulum';
    $('#app').innerHTML = `${tanitim()}<main class="wrap kur${yeniKisi ? ' yakin' : ''}"><div class="bar">${adim ? `<button class="geri" id="geri" aria-label="Geri">${ic('geri')}</button>` : LOGO}<div><h1>${yeniKisi ? 'Yakının için ara' : 'Güzel İşim'}</h1></div></div>
      ${bekleyen && !adim ? `<div class="ilan-notu">${ic('liste')}<span>Bilgilerini girince ilan yeniden açılacak ve sana uyup uymadığı yazacak.</span></div>` : ''}
      <div class="adim">Adım ${adim + 1} / ${sayfalar.length}</div><div class="ilerleme"><i style="width:${(adim + 1) / sayfalar.length * 100}%"></i></div>
      <h2>${baslik}</h2><p class="aciklama">${aciklama}</p>${govde()}
      <button class="btn" id="ileri">${adim < sayfalar.length - 1 ? 'Devam et' : 'İlanları göster'}</button>
      ${!adim && profil ? '<button class="btn ikinci" id="vazgec">Vazgeç</button>' : ''}</main>`;
    $$('.secenek,.kat').forEach(o => o.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      const k = o.dataset.k, v = b.dataset.v;
      if ('coklu' in o.dataset || k === 'kategoriler') { const a = s[k]; a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); }
      else s[k] = k === 'egitim' ? +v : (s[k] === v && (k === 'cinsiyet' || k === 'ehliyet') ? '' : v);
      if (k === 'egitim' && !s.puan) s.puanTuru = s.egitim >= 4 ? 'P3' : s.egitim === 3 ? 'P93' : 'P94';
      kurulumCiz();
      const yeni = document.querySelector(`[data-k="${k}"] [data-v="${CSS.escape(v)}"]`); if (yeni) yeni.focus({ preventScroll: true });
    }));
    if ($('#k-ad')) $('#k-ad').oninput = e => { yeniKisi.ad = e.target.value; $$('[data-ad]').forEach(b => b.classList.toggle('on', b.dataset.ad === yeniKisi.ad)); };
    $$('[data-ad]').forEach(b => b.onclick = () => { yeniKisi.ad = b.dataset.ad; kurulumCiz(); });
    $$('input[data-k],select[data-k]').forEach(i => i.addEventListener('input', () => {
      s[i.dataset.k] = i.value;
      if (i.dataset.k === 'il') { s.ilce = ''; kurulumCiz(); $('#k-il').focus({ preventScroll: true }); }
      else if (i.dataset.k === 'ilce') canliSay();
    }));
    if (adim >= 2) onIndir(s.il);
    canliSay();
    $('#ileri').onclick = ileri;
    $$('.kur input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); i.id === 'isEkle' ? isEkle() : ileri(); } }));
    function isEkle() { const v = $('#isEkle').value.trim(); if (v && !s.isler.includes(v)) s.isler.push(v); kurulumCiz(); }
    if ($('#isEkleBtn')) $('#isEkleBtn').onclick = isEkle;
    if ($('#geri')) $('#geri').onclick = geri;
    if ($('#vazgec')) $('#vazgec').onclick = () => { taslak = null; yeniKisi = null; ciz(); };
    function ileri() {
      const hata = adim === 0 && yeniKisi && !yeniKisi.ad.trim() ? 'Kimin için olduğunu yaz' : adim === 0 && s.yas !== '' && s.yas != null && !(+s.yas >= 15 && +s.yas <= 80) ? 'Yaşı kontrol et'
        : adim === 1 && s.puan !== '' && s.puan != null && !(+s.puan > 0 && +s.puan <= 100) ? 'KPSS puanı 0 ile 100 arasında olmalı'
        : adim === 2 && ilceListe.length && !ilceListe.some(x => low(x) === low(s.ilce)) ? 'İlçeyi seç' : '';
      if (hata) { toast(hata); return; }
      if (adim < sayfalar.length - 1) { adim++; history.pushState({ a: adim }, ''); kurulumCiz(); window.scrollTo(0, 0); return; }
      const ilDegisti = !profil || low(profil.il) !== low(s.il);
      profil = { ...s, puan: s.puan ? +s.puan : null, yas: s.yas ? +s.yas : null, ilce: String(s.ilce).trim() };
      if (yeniKisi) { const k = { id: 'k' + Date.now(), ad: yeniKisi.ad.trim(), profil, basvuru: {}, gizli: {}, bilinen: [] }; kisiler.push(k); aktif = k.id; basvuru = {}; gizli = {}; F = bosFiltre(); yeniKisi = null; }
      profilYaz(); taslak = null; sekme = 'uygun'; ufiltre = 'hepsi'; secili = null; const n = adim; adim = 0;
      if (on.veri && low(on.il) === low(profil.il) && (on.veri.ilanlar || []).length) ozel = on.veri;   // zaten indi, liste beklemesin
      on = { il: '', veri: null };
      if (ilDegisti) yukle();
      ciz(); window.scrollTo(0, 0);
      // Kurulum adımlarını geçmişten sil ki geri tuşu eski adımlara dönmesin
      geriSar(n, () => { history.replaceState(null, '', taban()); if (bekleyen) bagliIlaniAc(); });
    }
  }

  // ---------- Listeler ----------
  // Eşleştirme 2.500 ilanda bile pahalı değil ama her dokunuşta tekrarlamaya da gerek yok
  let sonAnahtar = '', sonSonuc = [];
  function sonuclar() {
    const a = [veri.guncelleme, (veri.ilanlar || []).length, ozel.il, ozel.guncelleme, (ozel.ilanlar || []).length, kilavuzGun(0), arama, JSON.stringify(profil), Object.keys(gizli).join()].join('|');
    if (a !== sonAnahtar) { sonSonuc = G.sonuclar(veri, ozel, profil, arama).filter(x => !gizli[x.i.id]); sonAnahtar = a; }
    return sonSonuc;
  }
  // Başlığında geçmeyen ama metninde geçen ilanlar ("excel", "ingilizce" gibi aramalar için)
  const metinSonuclari = () => !arama ? [] : G.sonuclar(veri, ozel, profil, '').filter(x => !gizli[x.i.id] && !A.eslesir(x.i, arama) && A.metinde(x.i, arama));

  const yerAd = i => E.cokIlli(i) ? (profil && E.yerelYerler(i, profil).length ? `${profil.il} ve başka iller` : 'Birçok il') : i.ilce ? `${i.ilce}, ${i.il || ''}` : (i.il || 'Yer belirtilmemiş');
  const yerKisa = i => i.ilce && low(i.il) === low(profil.il) ? i.ilce : yerAd(i);   // kendi ilindeki ilanda ilçe yeter
  const etiketSatiri = (i, n) => { const l = E.etiketler(i).slice(0, n).map(k => E.ETIKET_AD[k]); if (i.ilet) l.unshift(i.ilet.tel ? 'Telefon yazıyor' : 'E-posta yazıyor'); return l.length ? `<div class="et">${l.map(a => `<span>${a}</span>`).join('')}</div>` : ''; };
  const telYaz = t => t.replace(/^(\d{4})(\d{3})(\d\d)(\d\d)$/, '$1 $2 $3 $4');
  // İşverenin ilan metnine yazdığı telefon ve e-posta: özel ilanların bir kısmına İŞKUR'a girmeden de ulaşılabiliyor
  // Bakanlık alımı: kişinin ilindeki kadrolar, her biri kendi İŞKUR sayfasına bağlı. İlinde yoksa kadro olan iller.
  const yerlerBlogu = i => {
    const hepsi = i.yerler || []; if (!hepsi.length) return '';
    const l = profil ? E.yerelYerler(i, profil) : [], kendi = y => profil.ilce && low(y.ilce) === low(profil.ilce);
    if (!l.length) {
      const iller = new Map(); for (const y of hepsi) iller.set(y.il, (iller.get(y.il) || 0) + (y.sayi || 0));
      return `<div class="blok"><h3>Kadro olan iller</h3><p class="kucuk">${[...iller].sort((a, b) => String(a[0]).localeCompare(String(b[0]), 'tr')).map(([il, s]) => esc(il || 'Belirtilmemiş') + (s ? ` (${s})` : '')).join(', ')}</p></div>`;
    }
    const satirlar = [...l].sort((a, b) => kendi(b) - kendi(a) || String(a.ilce || '').localeCompare(String(b.ilce || ''), 'tr'))
      .map(y => `<a class="yer" href="${esc(y.url)}" target="_blank" rel="noopener"><span><b>${esc(unvan(y.unvan))}</b><span>${[y.ilce && esc(y.ilce), y.sayi && `${y.sayi} kişi`].filter(Boolean).join(', ')}</span></span>${ic('dis')}</a>`);
    return `<div class="blok"><h3>${esc(E.bulunma(profil.il))}ki kadrolar</h3>${satirlar.slice(0, 6).join('')}${satirlar.length > 6 ? `<details class="yerler"><summary>${satirlar.length - 6} kadro daha</summary>${satirlar.slice(6).join('')}</details>` : ''}<p class="kucuk">Her birinin İŞKUR'da ayrı ilanı var, istediğine oradan başvur.</p></div>`;
  };
  const iletisimBlogu = i => !i.ilet ? '' : `<div class="blok"><h3>İşveren ilana iletişim bilgisi yazmış</h3><div class="ilet">${(i.ilet.tel || []).map(t => `<div><a href="tel:${esc(t)}">${ic('telefon')}${telYaz(esc(t))}</a><button class="metin-dugme" data-kopyala="${esc(t)}">Kopyala</button></div>`).join('')}${(i.ilet.eposta || []).map(e => `<div><a href="mailto:${esc(e)}?subject=${encodeURIComponent('İş başvurusu: ' + unvan(i.baslik))}">${ic('posta')}${esc(e)}</a><button class="metin-dugme" data-kopyala="${esc(e)}">Kopyala</button></div>`).join('')}</div><p class="kucuk">Ararken ilanı İŞKUR'da gördüğünü söyle. Başvuru için senden para isteyen olursa verme.</p></div>`;
  const ucretEk = i => ((i.ucret && i.ucret.ek) || []).map(e => '+ ' + e).join(' ');
  const ucretSatiri = i => i.ucret ? `<div class="ucret">${ic('para')}<b>${esc(i.ucret.yazi)}</b>${ucretEk(i) ? `<span>${esc(ucretEk(i))}</span>` : ''}</div>` : '';
  const gunYazi = g => g < 0 ? 'Süresi doldu' : g === 0 ? 'Bugün son gün' : g === 1 ? 'Yarın son gün' : g + ' gün kaldı';
  const metaSatiri = (i, s, yer) => { const g = E.gun(i.sonBasvuru); return `<span class="${s && s.ilceAyni ? 'yakin' : ''}">${ic('pin')}${esc(yer)}</span>${g != null ? `<span class="${g < 0 ? 'bitti' : g <= 3 ? 'acil' : ''}">${ic('saat')}${gunYazi(g)}</span>` : ''}${i.kadroSayisi ? `<span>${ic('kisi')}${i.kadroSayisi} kişi</span>` : ''}`; };
  // Takipteki ilan listeden kalktı mı? O ilin dosyası elimizde yoksa bilinmez, bir şey söylenmez.
  const yayindanKalkti = i => { const l = i.sektor === 'ozel' ? (ozelHazir() && low(ozel.il) === low(i.il) ? ozel.ilanlar : null) : (veri.ilanlar || []).length ? veri.ilanlar : null; return !!l && !l.some(x => x.id === i.id); };
  function kart({ i, s }, nedenGoster) {
    const b = basvuru[i.id], g = E.gun(i.sonBasvuru);
    const rozet = (b ? `<span class="rozet notr">${esc(b.d)}</span>` : s.durum === 'uygun' ? '<span class="rozet">Uygun</span>' : s.durum === 'belki' ? '<span class="rozet uyari">Kontrol et</span>' : '<span class="rozet notr">Uymuyor</span>')
      + (sekme === 'basvuru' && !(g < 0) && yayindanKalkti(i) ? '<span class="rozet uyari">Yayından kalktı</span>' : yeniMi(i) && sekme !== 'basvuru' ? '<span class="rozet yeni">Yeni</span>' : '');
    const kurum = i.sektor === 'ozel' ? `Özel sektör, ${esc(low(i.calisma) || 'İŞKUR ilanı')}` : esc(bas(i.kurum));
    const sira = { x: 0, q: 1, ok: 2 };
    const nedenler = nedenGoster ? s.nedenler.filter(n => !/^Son başvuru/.test(n.t)).sort((a, b) => (b.o || 0) - (a.o || 0) || sira[a.k] - sira[b.k]).slice(0, 3) : [];
    return `<article class="kart${genis() && secili === i.id ? ' secili' : ''}" data-id="${esc(i.id)}">
      <div class="ust"><div class="ad"><h3><a href="${esc(ilanAdresi(i))}">${esc(unvan(i.baslik))}</a></h3><div class="kurum">${kurum}</div></div>${kaydetDugmesi(i, b)}</div>
      <div class="meta">${rozet}${metaSatiri(i, s, yerKisa(i))}</div>${ucretSatiri(i)}${etiketSatiri(i, 3)}
      ${nedenler.length ? `<ul class="neden">${nedenler.map(n => `<li class="${n.k}">${ic(n.k === 'ok' ? 'tik' : n.k === 'q' ? 'soru' : 'carpi')}<span>${esc(dil(n.t))}</span></li>`).join('')}</ul>` : ''}
    </article>`;
  }
  const kaydetDugmesi = (i, b) => `<button class="kaydet${b ? ' on' : ''}" data-kaydet="${esc(i.id)}" aria-pressed="${!!b}" aria-label="${b ? 'Takipten çıkar' : 'Kaydet'}: ${esc(i.baslik)}">${ic('ayrac')}</button>`;
  // Paylaşılabilir adres. Özel sektör ilanında ilin adı da yazılır ki açan kişi bütün şehirlerin dosyasını indirmesin.
  const slug = s => A.sade(s).replace(/ /g, '-');
  const ilanAdresi = i => '#i=' + encodeURIComponent(i.id + (i.sektor === 'ozel' && i.il ? '~' + slug(i.il) : ''));

  // Kurum adları büyük harfle geliyor: "MENEMEN BELEDİYESİ" -> "Menemen Belediyesi"
  // İŞKUR metinlerinin çoğu TAMAMEN BÜYÜK HARF: okunur cümle düzenine çevir
  function cumle(s) {
    s = String(s || '').replace(/\*{2,}/g, '').trim(); const h = s.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '');
    if (h.length < 20 || h.replace(/[^A-ZÇĞİÖŞÜ]/g, '').length / h.length < .6) return s;
    return s.toLocaleLowerCase('tr-TR').replace(/(^|[.!?:;•\n]\s*)([a-zçğıöşü])/g, (m, a, c) => a + c.toLocaleUpperCase('tr-TR')).replace(/(^|[^a-zçğıöşü])(sgk|cnc|işkur|avm|src|myk|kpss|osb|kdv|erp|sap)(?![a-zçğıöşü])/gi, (m, a, w) => a + w.toLocaleUpperCase('tr-TR'));
  }
  // İŞKUR metninin başı saklanıyor; kelimenin ortasında bittiyse son yarım kelimeyi at ve devamı olduğunu göster
  const kirpik = (s, sinir) => s.length >= sinir - 2 && !/[.!?]\s*$/.test(s) ? s.replace(/\s+\S*$/, '') + '…' : s;
  const unvan = s => String(s || '').replace(/(\S)\(/g, '$1 (').replace(/\)(?=[^\s)/,.])/g, ') ').replace(/\s+\)/g, ')');
  function bas(s) { if (!s) return ''; return s === s.toLocaleUpperCase('tr-TR') ? s.toLocaleLowerCase('tr-TR').replace(/(^|[\s(./-]+)(\p{L})/gu, (m, a, c) => a + c.toLocaleUpperCase('tr-TR')).replace(/(^|\s)(Ve|İle|Ait)(?=\s|$)/g, (m, a, w) => a + w.toLocaleLowerCase('tr-TR')).replace(/\(\p{L}{2,6}\)/gu, k => k.toLocaleUpperCase('tr-TR')) : s; }

  const kisiDugmesi = () => `<button class="kisi" data-kisiler aria-label="${ben() ? 'Ben' : esc(aktifKisi().ad)}, kimin için arandığını değiştir">${ic('profil')}<span>${ben() ? 'Ben' : esc(aktifKisi().ad)}</span></button>`;
  // Kamu ve özel ilanlar ayrı toplanır: kişi ikisine de bakıyorsa eski olanın saati yazılır ki veri olduğundan taze görünmesin
  function guncellemeYazisi() {
    const kamuVar = !profil.kategoriler.length || profil.kategoriler.some(k => k !== 'ozel');
    const g = [kamuVar && veri.guncelleme, ozelGerek() && ozelHazir() && ozel.guncelleme].filter(Boolean).sort()[0] || veri.guncelleme;
    if (!g) return inis.suruyor ? 'İlanlar indiriliyor' : '';
    const d = new Date(g), saat = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), gun = new Date(d.getTime() + 3 * 36e5).toISOString().slice(0, 10);
    const t = gun === kilavuzGun(0) ? 'bugün ' + saat : gun === kilavuzGun(1) ? 'dün ' + saat : d.toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    return inis.hata && !inis.suruyor ? 'İnternet yok, kayıtlı ilanlar (' + t + ')' : 'Son güncelleme ' + t;
  }
  const ust = (baslik, alt) => `<div class="bar">${LOGO}<div class="yazi"><h1>${baslik}</h1><div class="alt${inis.hata && !inis.suruyor && !alt ? ' uyari' : ''}">${alt || guncellemeYazisi()}</div></div>${kisiDugmesi()}</div>${sekme === 'profil' ? '' : '<h2 class="duyulur">İlanlar</h2>'}`;

  function aramaKutusu() {
    const kayitli = profil.isler || [];
    const n = aktifFiltre();
    return `<div class="ara-satir"><div class="ara">${ic('ara')}<input type="search" id="ara" placeholder="İş ara, örneğin kasiyer" value="${esc(arama)}" autocomplete="off" enterkeyhint="search" aria-label="İş ara"><div class="oneri" id="oneri"></div></div><button class="fbtn${n ? ' on' : ''}" id="filtreAc" aria-label="Filtrele${n ? ', ' + n + ' filtre açık' : ''}">${ic('filtre')}<span>Filtrele</span>${n ? `<b>${n}</b>` : ''}</button></div>${filtreCipleri()}
      ${arama ? `<div class="filtre"><button class="chip on" id="araSil" aria-label="Aramayı temizle: ${esc(arama)}">${esc(arama)} ${ic('carpi')}</button>${kayitli.includes(arama) ? '' : `<button class="chip" id="araKaydet">${ic('yildiz')}Aradığım işlere ekle</button>`}</div>`
      : kayitli.length && sekme === 'uygun' ? `<div class="filtre"><span class="etk">Aradığın işler</span>${kayitli.map(x => `<button class="chip${hepsiniGoster ? '' : ' on'}" data-sil="${esc(x)}" aria-label="${esc(x)} kaldır">${esc(x)} ${ic('carpi')}</button>`).join('')}<button class="chip${hepsiniGoster ? ' on' : ''}" id="hepsini">${hepsiniGoster ? 'Yalnızca bunlar' : 'Tüm işleri göster'}</button></div>` : ''}`;
  }
  function araYap(q) { arama = q; ciz(); window.scrollTo(0, 0); }
  function aramaBagla(tum) {
    const inp = $('#ara'); if (!inp) return;
    const kutu = $('#oneri');
    const goster = () => {
      const o = A.oneriler(tum, inp.value);
      kutu.innerHTML = o.map(x => `<button data-o="${esc(x.t)}">${ic(x.grup ? 'ara' : 'liste')}<span>${esc(x.t)}</span>${x.c ? `<em>${x.c} ilan</em>` : ''}</button>`).join('');
      kutu.classList.toggle('on', !!o.length && document.activeElement === inp);
    };
    inp.addEventListener('input', () => { if (!inp.value && arama) { araYap(''); $('#ara').focus(); } else goster(); });
    inp.addEventListener('focus', goster);
    inp.addEventListener('blur', () => setTimeout(() => kutu.classList.remove('on'), 150));
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const q = inp.value.trim(); inp.blur(); araYap(q); }
      else if (e.key === 'Escape') kutu.classList.remove('on');
      else if (e.key === 'ArrowDown' && kutu.classList.contains('on')) { e.preventDefault(); kutu.querySelector('button').focus(); }
    });
    kutu.addEventListener('mousedown', e => { const b = e.target.closest('[data-o]'); if (b) { e.preventDefault(); araYap(b.dataset.o); } });
    kutu.addEventListener('keydown', e => {
      const b = e.target.closest('[data-o]'); if (!b) return;
      if (e.key === 'Enter') { e.preventDefault(); araYap(b.dataset.o); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); (b.nextElementSibling || b).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (b.previousElementSibling || inp).focus(); }
      else if (e.key === 'Escape') { inp.focus(); kutu.classList.remove('on'); }
    });
    if ($('#araSil')) $('#araSil').onclick = () => araYap('');
    if ($('#araKaydet')) $('#araKaydet').onclick = () => { profil.isler = [...(profil.isler || []), arama]; profilYaz(); arama = ''; hepsiniGoster = false; toast('Aradığın işlere eklendi'); if (sekme !== 'uygun') sekmeAc('uygun'); else ciz(); };
    $$('[data-sil]').forEach(b => b.onclick = () => { const eski = profil.isler, x = b.dataset.sil; profil.isler = eski.filter(y => y !== x); profilYaz(); ciz(); toast(x + ' kaldırıldı', { ad: 'Geri al', yap: () => { profil.isler = eski; profilYaz(); ciz(); } }); });
    if ($('#hepsini')) $('#hepsini').onclick = () => { hepsiniGoster = !hepsiniGoster; ciz(); };
  }
  let yeniSurum = null;
  if (uygulamaIcinde()) fetch('indir/surum.json', { cache: 'no-cache' }).then(r => r.json()).then(s => { yeniSurum = s; if (profil && !taslak) veriDegisti(); }).catch(() => {});
  // Uygulama içindeyse ve sitede daha yeni APK varsa güncelleme kartı
  function uygulamaKarti() {
    if (!yeniSurum || !uygulamaIcinde()) return '';
    let k = 0; try { k = window.GuzelIsimApp.surum(); } catch {}
    return k < yeniSurum.kod ? `<a class="kart duyuru" href="${esc(yeniSurum.apk)}" style="margin-top:12px"><div class="ust"><div class="ad"><h3>Yeni sürüm hazır (${esc(yeniSurum.surum)})</h3><div class="kurum">${k < 10 ? 'Yeni Güzel İşim uygulamasını kur, sonra bu eskisini telefondan sil.' : esc(yeniSurum.notlar || '')}</div></div><span class="rozet">Güncelle</span></div></a>` : '';
  }
  // ---------- Kişi değiştirme ----------
  function kisiPaneli() {
    const kok = document.createElement('div'); kok.className = 'panel-zemin';
    const satir = (id, ad, p) => `<button class="kisi-satir${aktif === id ? ' on' : ''}" data-kisi="${id}">${ic('profil')}<span><b>${esc(ad)}</b><span>${p ? esc([E.SEV_AD[p.egitim], p.yas ? p.yas + ' yaş' : '', p.ilce || p.il].filter(Boolean).join(', ')) : ''}</span></span>${aktif === id ? ic('tik') : ''}</button>`;
    kok.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="Kimin için"><div class="panel-bas"><b>Kimin için bakıyorsun?</b><button class="geri" data-kapat aria-label="Kapat">${ic('carpi')}</button></div>
      <div class="panel-govde">${satir('ben', 'Ben', store.get('profil', null))}${kisiler.map(k => satir(k.id, k.ad, k.profil)).join('')}</div>
      <div class="panel-alt"><button class="btn" id="kEkle">Yakınım için ekle</button></div></div>`;
    let sonra = null;
    kok.addEventListener('click', e => {
      const b = e.target.closest('[data-kisi]');
      if (b) sonra = () => { if (b.dataset.kisi !== aktif) kisiSec(b.dataset.kisi); };
      else if (e.target.closest('#kEkle')) sonra = () => kurulum(true, true);
      else if (!e.target.closest('[data-kapat]')) return;
      geri();
    });
    panelAc(kok, () => sonra && sonra());
  }
  // ---------- Filtreler ----------
  const SIRALA = [['onerilen', 'Önerilen'], ['yeni', 'En yeni'], ['son', 'Son başvurusu yakın'], ['kisi', 'En çok kişi alan'], ['ucret', 'Ücreti yüksek olan']];
  const SURE = [['3', '3 gün içinde bitenler'], ['7', 'Bu hafta bitenler'], ['14', '2 hafta içinde bitenler']];
  const aktifFiltre = (f = F) => f.turler.length + f.ilceler.length + f.etiket.length + (f.calisma ? 1 : 0) + (f.sure ? 1 : 0) + (f.sadeceUygun || f.sadeceKontrol ? 1 : 0) + (f.ucret ? 1 : 0) + (f.yeni ? 1 : 0) + (f.ilet ? 1 : 0) + (f.sirala !== 'onerilen' ? 1 : 0);
  function filtreUygula(l, f = F) {
    return l.filter(({ i, s }) => {
      if (f.turler.length && !f.turler.includes(E.kategori(i))) return false;
      if (f.ilceler.length && !f.ilceler.some(c => low(c) === low(i.ilce))) return false;
      if (f.calisma === 'tam' && /kısmi/i.test(i.calisma || '')) return false;
      if (f.calisma === 'kismi' && !/kısmi/i.test(i.calisma || '')) return false;
      if (f.sure) { const g = E.gun(i.sonBasvuru); if (g == null || g > +f.sure) return false; }
      if (f.etiket.length) { const e = E.etiketler(i); if (!f.etiket.every(k => e.includes(k))) return false; }
      if (f.ucret && !i.ucret) return false;
      if (f.yeni && !yeniMi(i)) return false;
      if (f.ilet && !i.ilet) return false;
      if (f.sadeceUygun && s.durum !== 'uygun') return false;
      if (f.sadeceKontrol && s.durum !== 'belki') return false;
      return true;
    });
  }
  function sirala(l, f = F) {
    const sb = x => x.i.sonBasvuru || '9999';
    if (f.sirala === 'yeni') return l.sort((a, b) => (b.i.eklendi || b.i.yayim || '').localeCompare(a.i.eklendi || a.i.yayim || '') || sb(a).localeCompare(sb(b)));
    if (f.sirala === 'son') return l.sort((a, b) => sb(a).localeCompare(sb(b)));
    // Aylık karşılığına göre: günlük ücret 26 iş günü, "asgari ücret" rakamsız olduğu için rakamlıların altında
    const aylik = ({ ucret: u }) => !u ? -1 : u.asgari ? 1 : u.enAz * (u.donem === 'gun' ? 26 : 1);
    if (f.sirala === 'ucret') return l.sort((a, b) => aylik(b.i) - aylik(a.i));
    if (f.sirala === 'kisi') return l.sort((a, b) => (b.i.kadroSayisi || 0) - (a.i.kadroSayisi || 0));
    return l;
  }
  function filtreCipleri() {
    const c = [];
    if (F.sirala !== 'onerilen') c.push(['sirala', SIRALA.find(x => x[0] === F.sirala)[1]]);
    F.turler.forEach(t => c.push(['tur:' + t, TUR[t] || t]));
    F.ilceler.forEach(t => c.push(['ilce:' + t, t]));
    F.etiket.forEach(t => c.push(['et:' + t, E.ETIKET_AD[t] || t]));
    if (F.calisma) c.push(['calisma', F.calisma === 'tam' ? 'Tam zamanlı' : 'Kısmi zamanlı']);
    if (F.sure) c.push(['sure', SURE.find(x => x[0] === F.sure)[1]]);
    if (F.ucret) c.push(['ucret', 'Ücreti yazan']);
    if (F.yeni) c.push(['yeni', 'Yeni eklenenler']);
    if (F.ilet) c.push(['ilet', 'İletişim yazan']);
    if (F.sadeceUygun) c.push(['uygun', 'Yalnızca uygunlar']);
    if (F.sadeceKontrol) c.push(['kontrol', 'Kontrol edilecekler']);
    if (!c.length) return '';
    return `<div class="filtre">${c.map(([k, a]) => `<button class="chip on" data-fkaldir="${esc(k)}" aria-label="${esc(a)} filtresini kaldır">${esc(a)} ${ic('carpi')}</button>`).join('')}<button class="chip" id="filtreTemizle">Temizle</button></div>`;
  }
  function filtreYaz(f) { F = f; store.set('filtreler', F); ciz(); }
  function filtreKaldir(k) {
    if (k === 'sirala') F.sirala = 'onerilen';
    else if (k.startsWith('tur:')) F.turler = F.turler.filter(x => x !== k.slice(4));
    else if (k.startsWith('ilce:')) F.ilceler = F.ilceler.filter(x => x !== k.slice(5));
    else if (k.startsWith('et:')) F.etiket = F.etiket.filter(x => x !== k.slice(3));
    else if (k === 'calisma') F.calisma = '';
    else if (k === 'sure') F.sure = '';
    else if (k === 'ucret') F.ucret = false;
    else if (k === 'yeni') F.yeni = false;
    else if (k === 'ilet') F.ilet = false;
    else if (k === 'uygun') F.sadeceUygun = false;
    else if (k === 'kontrol') F.sadeceKontrol = false;
    filtreYaz(F);
  }
  // Süzgeç seçenekleri: telefonda alttan açılan panelde (seç, sonra "N ilanı göster"), bilgisayarda solda (anında uygulanır)
  let havuz = [], tumIlce = false;
  function filtreAlanlari(T) {
    const say = (f, l = havuz) => l.reduce((n, x) => n + (f(x) ? 1 : 0), 0);
    const kats = [...new Set(havuz.map(x => E.kategori(x.i)))];
    const ilceSay = {}; havuz.forEach(({ i }) => { if (i.ilce) ilceSay[i.ilce] = (ilceSay[i.ilce] || 0) + 1; });
    T.ilceler.forEach(k => { if (!ilceSay[k]) ilceSay[k] = 0; });
    const ilceler = Object.entries(ilceSay).sort((a, b) => b[1] - a[1]);
    const etSay = {}; havuz.forEach(({ i }) => E.etiketler(i).forEach(k => etSay[k] = (etSay[k] || 0) + 1));
    const ets = Object.keys(E.ETIKET_AD).filter(k => etSay[k] || T.etiket.includes(k));
    const ucSay = say(x => x.i.ucret), yeniSay = say(x => yeniMi(x.i)), iletSay = say(x => x.i.ilet);
    const secim = (ad, deger, secili, veri) => `<button class="opt${secili ? ' on' : ''}" aria-pressed="${!!secili}" ${veri}="${esc(deger)}">${esc(ad)}</button>`;
    const alan = (ad, ic, not) => `<div class="alan"><span class="etiket">${ad}</span><div class="secenek">${ic}</div>${not ? `<small>${not}</small>` : ''}</div>`;
    return alan('Sıralama', SIRALA.map(([k, a]) => secim(a, k, T.sirala === k, 'data-ps')).join(''))
      + (kats.length > 1 || T.turler.length ? alan('İlan türü', [...new Set([...kats, ...T.turler])].map(k => secim(TUR[k] || k, k, T.turler.includes(k), 'data-pt')).join('')) : '')
      + (ilceler.length > 1 || T.ilceler.length ? alan('İlçe', (tumIlce ? ilceler : ilceler.slice(0, 12)).map(([k, n]) => secim(`${k} (${n})`, k, T.ilceler.includes(k), 'data-pi')).join('') + (ilceler.length > 12 ? `<button class="opt metin" data-ptumilce>${tumIlce ? 'Daha az göster' : `Tümünü göster (${ilceler.length})`}</button>` : '')) : '')
      + (ucSay || T.ucret ? alan('Ücret', secim(`Ücreti yazan ilanlar (${ucSay})`, '1', T.ucret, 'data-pm'), 'İlanların çoğu ücreti yazmıyor, görüşmede söylüyor.') : '')
      + (iletSay || T.ilet ? alan('Doğrudan ulaşım', secim(`Telefon ya da e-posta yazan (${iletSay})`, '1', T.ilet, 'data-pw')) : '')
      + (yeniSay || T.yeni ? alan('Eklenme', secim(`Dün ve bugün eklenenler (${yeniSay})`, '1', T.yeni, 'data-py')) : '')
      + alan('Son başvuru', SURE.map(([k, a]) => secim(a, k, T.sure === k, 'data-pu')).join(''))
      + (ets.length ? alan('Çalışma koşulları', ets.map(k => secim(`${E.ETIKET_AD[k]} (${etSay[k] || 0})`, k, T.etiket.includes(k), 'data-pe')).join(''), 'Özel sektör ilanlarının yalnızca bir kısmı bunları yazıyor; yazmayan ilanlar gizlenir.') : '')
      + alan('Çalışma şekli', secim('Tam zamanlı', 'tam', T.calisma === 'tam', 'data-pc') + secim('Kısmi zamanlı', 'kismi', T.calisma === 'kismi', 'data-pc'), 'Kamu ilanları tam zamanlı sayılır.')
      + (sekme === 'uygun' ? alan('Uygunluk', secim('Yalnızca tam uygun olanlar', '1', T.sadeceUygun, 'data-pg'), '“Kontrol et” denen ilanları gizler.') : '');
  }
  function filtreTikla(e, T) {   // seçimi T'ye işler; bir seçeneğe basıldıysa true döner
    const b = e.target.closest('button'); if (!b) return false;
    const d = b.dataset, ac_kapa = (a, v) => a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v);
    if ('ps' in d) T.sirala = d.ps;
    else if ('pt' in d) ac_kapa(T.turler, d.pt);
    else if ('pi' in d) ac_kapa(T.ilceler, d.pi);
    else if ('pe' in d) ac_kapa(T.etiket, d.pe);
    else if ('pu' in d) T.sure = T.sure === d.pu ? '' : d.pu;
    else if ('pc' in d) T.calisma = T.calisma === d.pc ? '' : d.pc;
    else if ('pg' in d) { T.sadeceUygun = !T.sadeceUygun; T.sadeceKontrol = false; }
    else if ('pm' in d) T.ucret = !T.ucret;
    else if ('py' in d) T.yeni = !T.yeni;
    else if ('pw' in d) T.ilet = !T.ilet;
    else if ('ptumilce' in d) tumIlce = !tumIlce;
    else return false;
    return true;
  }
  function filtrePaneli() {
    let T = JSON.parse(JSON.stringify(F)), uygula = false;
    const kok = document.createElement('div'); kok.className = 'panel-zemin';
    kok.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="Filtrele ve sırala">
        <div class="panel-bas"><b>Filtrele ve sırala</b><button class="geri" data-kapat aria-label="Kapat">${ic('carpi')}</button></div>
        <div class="panel-govde"></div>
        <div class="panel-alt"><button class="btn ikinci" id="pSifirla">Temizle</button><button class="btn" id="pUygula"></button></div></div>`;
    const govde = kok.querySelector('.panel-govde');
    const kisa = () => { const y = govde.scrollTop; govde.innerHTML = filtreAlanlari(T); govde.scrollTop = y; const n = filtreUygula(havuz, T).length; kok.querySelector('#pUygula').textContent = n ? `${n} ilanı göster` : 'Bu seçimle ilan yok'; };
    govde.addEventListener('click', e => { if (filtreTikla(e, T)) kisa(); });
    kok.querySelector('#pSifirla').onclick = () => { T = bosFiltre(); kisa(); };
    kok.querySelector('#pUygula').onclick = () => { uygula = true; geri(); };
    kok.querySelector('[data-kapat]').onclick = geri;
    kisa(); panelAc(kok, () => { if (uygula) { filtreYaz(T); window.scrollTo(0, 0); } });
  }

  // Kamu ilanlarının yeri: sadece ilim / tüm Türkiye (sayılarıyla)
  function kamuCipleri() {
    const kat = profil.kategoriler.filter(k => ['memur', 'sozlesmeli', 'isci', 'typ'].includes(k));
    if (!kat.length || !(veri.ilanlar || []).length) return '';
    const acik = (veri.ilanlar || []).filter(i => i.sektor !== 'ozel' && kat.includes(E.kategori(i)) && !gizli[i.id] && (i.sonBasvuru == null || E.gun(i.sonBasvuru) >= 0) && E.eslestir(i, profil).durum !== 'degil');
    const ilde = acik.filter(i => G.kamuYerTutar(i, { ...profil, kamuKapsam: 'il' })).length;
    const k = profil.kamuKapsam || 'il';
    return `<div class="filtre"><span class="etk">Kamu ilanları</span>${[['il', `${profil.il} ${ilde}`], ['turkiye', `Tüm Türkiye ${acik.length}`]].map(([v, a]) => `<button class="chip${k === v ? ' on' : ''}" aria-pressed="${k === v}" data-kamu="${v}">${esc(a)}</button>`).join('')}</div>`;
  }
  // Özel sektör mesafesini liste üstünden tek dokunuşla değiştir
  function mesafeCipleri() {
    if (!profil.kategoriler.includes('ozel') || !profil.ilce || !ozelGerek()) return '';
    const k = profil.ozelKapsam || 'yakin';
    return `<div class="filtre"><span class="etk">Özel sektör</span>${[['ilce', profil.ilce], ['yakin', 'Yakını dahil'], ['il', 'Tüm ' + profil.il]].map(([v, a]) => `<button class="chip${k === v ? ' on' : ''}" aria-pressed="${k === v}" data-kapsam="${v}">${esc(a)}</button>`).join('')}</div>`;
  }
  function duyuruKartlari() {
    if (!(veri.ilanlar || []).length) return '';
    const tip = { tercih: 'Tercih dönemi', sonuc: 'Sonuçlar açıklandı', sinav: 'Sınav başvurusu' };
    const kapali = store.get('kapaliDuyuru', []), hepsi = G.duyurular(veri, profil), taze = hepsi.filter(d => !kapali.includes(d.id)).slice(0, 2);
    if (!hepsi.length) return profil.puan && profil.kategoriler.includes('kpss') ? `<a class="kart duyuru" href="https://www.osym.gov.tr/" target="_blank" rel="noopener"><div class="ust"><div class="ad"><h3>Şu an yeni KPSS duyurusu yok</h3><div class="kurum">Tercih dönemi duyurulunca burada görünür. Kesin tarihler ÖSYM'nin sitesinde.</div></div>${ic('dis')}</div></a>` : '';
    const alt = { tercih: 'Tarihler, kadrolar ve kılavuz ÖSYM\'nin sayfasında.', sonuc: 'Sonucuna ÖSYM\'nin sayfasından bakabilirsin.', sinav: 'Kılavuz ve başvuru tarihleri ÖSYM\'nin sayfasında.' };
    return taze.map(d => `<div class="kart duyuru"><div class="ust"><div class="ad"><h3><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(G.duyuruAdi(d))}</a></h3><div class="kurum">${alt[d.tip] || ''}</div></div><button class="kaydet" data-duyurukapat="${esc(d.id)}" aria-label="Bu duyuruyu kapat">${ic('carpi')}</button></div><div class="meta"><span class="rozet">${tip[d.tip] || 'Duyuru'}</span><span>ÖSYM${d.yayim ? ', ' + esc(E.tarih(d.yayim)) : ''}</span></div></div>`).join('');
  }
  // Şartları açıkça tutan ilanlar önce: cinsiyet/yaş açıkça uyan, kendi ilçesinde, il içinde
  const onPuan = ({ i, s }) => s.nedenler.filter(n => n.k === 'ok').length + (s.ilceAyni ? 2 : 0) + (s.yakin ? 1 : 0)
    + ((i.kadrolar || []).some(k => profil.cinsiyet && k.cinsiyet === profil.cinsiyet) ? 2 : 0) + (i.yasUst ? 1 : 0) + (yeniMi(i) ? 1 : 0);
  const sektor = x => x.i.sektor === 'ozel' ? 'ozel' : 'kamu';
  function bolumler(liste, aktif) {
    const say = { kamu: 0, ozel: 0 }; liste.forEach(x => say[sektor(x)]++);
    if ((!say.kamu || !say.ozel) && aktif === 'hepsi') return '';
    return `<div class="bolum" role="group" aria-label="Kamu ya da özel">${[['hepsi', 'Tümü', liste.length], ['kamu', 'Kamu', say.kamu], ['ozel', 'Özel', say.ozel]].map(([k, a, n]) => `<button aria-pressed="${aktif === k}" class="${aktif === k ? 'on' : ''}" data-u="${k}">${a}<em>${n}</em></button>`).join('')}</div>`;
  }
  const bosDurum = (b, m, dugme = '') => `<div class="bos"><b>${b}</b>${m}${dugme}</div>`;
  const iskelet = `<div class="iskelet" role="status" aria-label="İlanlar yükleniyor">${'<div class="kart"><i style="width:62%"></i><i style="width:40%"></i><i style="width:78%"></i></div>'.repeat(4)}</div>`;

  // Uzun listeler parça parça çizilir: İstanbul'da 2.500 kartı birden çizmek telefonu saniyelerce donduruyordu
  const PARCA = 24;
  let cizilecek = [], cizilen = 0, istenen = PARCA, listeAnahtari = '', gozcu = null;
  const parcaHtml = (a, b) => cizilecek.slice(a, b).map(x => x.ara ? `<h2 class="ara-baslik">${esc(x.ara)}</h2>` : kart(x, sekme === 'uygun')).join('');
  function listeBagla() {
    if (gozcu) { gozcu.disconnect(); gozcu = null; }
    const son = $('#dahasi'); if (!son) return;
    const ekle = () => {
      if (cizilen >= cizilecek.length) return;
      const b = Math.min(cizilen + PARCA, cizilecek.length);
      son.insertAdjacentHTML('beforebegin', parcaHtml(cizilen, b)); cizilen = istenen = b;
      if (cizilen >= cizilecek.length) { gozcu.disconnect(); son.remove(); } else { gozcu.unobserve(son); gozcu.observe(son); }
    };
    gozcu = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) ekle(); }, { rootMargin: '1200px 0px' });
    gozcu.observe(son);
  }
  function liste(l, bos, on = '') {
    cizilecek = l; cizilen = Math.min(istenen, l.length);
    return `<div class="liste" id="liste">${on}${l.length ? parcaHtml(0, cizilen) + (cizilen < l.length ? '<div id="dahasi" class="dahasi">Diğer ilanlar yükleniyor</div>' : '') : bos}</div>`;
  }

  function ciz() {
    if (!profil) return taslak ? kurulumCiz() : kurulum(true);
    kirli = false;
    document.body.dataset.sekme = sekme;
    $$('nav button[data-t]').forEach(b => { b.classList.toggle('on', b.dataset.t === sekme); b.setAttribute('aria-current', b.dataset.t === sekme ? 'page' : 'false'); });
    $('#nav').hidden = false;
    $('#nav [data-t=uygun] span').textContent = D('Sana uygun', 'Ona uygun');
    const takipte = Object.keys(basvuru).length; $('#takipSayi').textContent = takipte || ''; $('#navSag').innerHTML = kisiDugmesi();
    const anahtar = JSON.stringify([sekme, ufiltre, F, arama, aktif, hepsiniGoster, profil.kamuKapsam, profil.ozelKapsam, profil.isler]);
    const listeDegisti = anahtar !== listeAnahtari; if (listeDegisti) { listeAnahtari = anahtar; istenen = PARCA; }
    const odak = document.activeElement && document.activeElement.id === 'ara' && genis(), yanKaydir = $('.yan') ? $('.yan').scrollTop : 0;
    const bekle = inis.suruyor && veriEksik(), inmedi = !inis.suruyor && inis.hata && veriEksik();
    const tekrar = '<button class="btn" id="tekrar">Tekrar dene</button>';
    const yuklenemedi = bosDurum('İlanlar indirilemedi', 'İnternet bağlantını kontrol edip tekrar dene.', tekrar);
    const ozelNotu = profil.kategoriler.includes('ozel') && (veri.ozelIller || []).length && !ozelDosya() ? `<p class="dipnot">${esc(profil.il)} için özel sektör ilanları henüz yok, yalnızca kamu ilanlarını görüyorsun. Özel sektör şimdilik ${esc(veri.ozelIller.map(x => x.il).join(', '))} için var.</p>` : '';
    let h = '', yan = false;
    if (sekme === 'uygun' || sekme === 'tum') {
      yan = true;
      const hepsi = sonuclar(), uygunMu = sekme === 'uygun';
      const isler = uygunMu && !arama && !hepsiniGoster ? profil.isler || [] : [];
      havuz = uygunMu ? hepsi.filter(x => x.s.durum !== 'degil' && A.herhangi(x.i, isler)) : hepsi;
      const tumu = uygunMu ? sirala(filtreUygula(havuz)
        .sort((a, b) => (a.s.durum === 'uygun' ? 0 : 1) - (b.s.durum === 'uygun' ? 0 : 1) || onPuan(b) - onPuan(a) || (a.i.sonBasvuru || '9').localeCompare(b.i.sonBasvuru || '9'))) : sirala(filtreUygula(havuz));
      const l = uygunMu && ufiltre !== 'hepsi' ? tumu.filter(x => sektor(x) === ufiltre) : tumu;
      const metinde = arama ? sirala(filtreUygula(metinSonuclari().filter(x => !uygunMu || x.s.durum !== 'degil'))).filter(x => !uygunMu || ufiltre === 'hepsi' || sektor(x) === ufiltre) : [];
      const gosterilecek = metinde.length ? [...l, { ara: l.length ? `İlan metninde “${arama}” geçenler (${metinde.length})` : `Başlığında yok, ilan metninde “${arama}” geçen ${metinde.length} ilan var` }, ...metinde] : l;
      if (uygunMu) {
        // Sayı, dokununca kaç ilan kalacağını söyler: "uygun" seçiliyken "kontrol edilecek" sıfıra düşmez
        const taban = F.sadeceUygun || F.sadeceKontrol ? filtreUygula(havuz, { ...F, sadeceUygun: false, sadeceKontrol: false }).filter(x => ufiltre === 'hepsi' || sektor(x) === ufiltre) : l;
        const tam = taban.filter(x => x.s.durum === 'uygun').length, yeni = l.filter(x => yeniMi(x.i)).length, say = n => bekle && !n ? '…' : n;
        const goz = (n, ad, alan, sinif = '') => `<button class="${sinif}${F[alan] ? ' on' : ''}" data-ozet="${alan}" aria-pressed="${!!F[alan]}"><b>${say(n)}</b>${ad}</button>`;
        h = ust(ben() ? 'Sana uygun' : esc(aktifKisi().ad) + ' için') + uygulamaKarti()
          + `<div class="ozet">${goz(tam, 'uygun ilan', 'sadeceUygun', 'ilk')}${goz(taban.length - tam, 'kontrol edilecek', 'sadeceKontrol')}${goz(yeni, 'yeni eklenen', 'yeni')}</div>`
          + aramaKutusu() + kamuCipleri() + mesafeCipleri() + bolumler(tumu, ufiltre)
          + liste(gosterilecek, bekle ? iskelet : inmedi ? yuklenemedi : arama
            ? bosDurum(`“${esc(arama)}” için uygun ilan bulunamadı`, 'Tüm ilanlar sekmesinde şartlarını tutmayan ilanlar da listelenir.')
            : ufiltre === 'kamu' && (profil.kamuKapsam || 'il') === 'il' ? bosDurum(`${esc(E.bulunma(profil.il))} şu an ${D('sana uygun', 'ona uygun')} kamu ilanı yok`, 'Yukarıdan “Tüm Türkiye”yi seçersen ikamet şartı olmayan diğer şehirlerdeki ilanları da görürsün.')
            : aktifFiltre() ? bosDurum('Bu filtrelerle ilan yok', 'Filtreleri gevşetmeyi ya da temizlemeyi dene.')
            : bosDurum('Şu an şartlara uyan açık ilan yok', 'İlanlar gün içinde birkaç kez güncellenir. Profil\'den kategori ekleyebilir ya da özel sektör mesafesini genişletebilirsin.'), arama ? '' : duyuruKartlari()) + ozelNotu;
      } else {
        h = ust('Tüm ilanlar', bekle ? 'İlanlar indiriliyor' : l.length === havuz.length ? `${havuz.length} açık ilan` : `${havuz.length} ilandan ${l.length} tanesi`) + aramaKutusu() + kamuCipleri() + mesafeCipleri()
          + liste(gosterilecek, bekle ? iskelet : inmedi ? yuklenemedi : arama && !aktifFiltre() ? bosDurum(`“${esc(arama)}” için ilan bulunamadı`, 'Daha kısa bir kelime dene, örneğin “kasa” ya da “depo”.') : aktifFiltre() ? bosDurum('Bu filtrelerle ilan yok', 'Filtreleri gevşetmeyi ya da temizlemeyi dene.') : bosDurum('Şu an açık ilan yok', 'Profil\'den kategori ekleyebilir ya da özel sektör mesafesini genişletebilirsin.')) + ozelNotu;
      }
    } else if (sekme === 'basvuru') {
      const bul = id => [...(veri.ilanlar || []), ...(ozel.ilanlar || [])].find(i => i.id === id) || basvuru[id].ilan;
      const l = Object.keys(basvuru).sort((a, b) => basvuru[b].z - basvuru[a].z).map(bul).filter(Boolean).map(i => ({ i, s: E.eslestir(i, profil) }));
      const bitti = x => E.gun(x.i.sonBasvuru) < 0 && x.i.sonBasvuru, acik = l.filter(x => !bitti(x)), biten = l.filter(bitti);
      h = ust('Takip', l.length ? `${l.length} ilan takipte` : 'Başvurularını buradan izle')
        + liste(biten.length ? [...acik, { ara: `Süresi dolanlar (${biten.length})` }, ...biten] : acik, bosDurum('Henüz takip ettiğin ilan yok', 'Bir ilandaki kaydet simgesine dokun ya da ilanı açıp durumunu “Başvurdum” olarak işaretle; burada görünür.'));
    } else h = profilSayfasi();
    $('#app').innerHTML = `<div class="wrap${yan ? ' duzen yanli' : sekme === 'basvuru' ? ' duzen' : ''}">${yan ? `<aside class="yan" aria-label="Filtreler"><div class="yan-bas"><b>Filtrele ve sırala</b>${aktifFiltre() ? '<button class="metin-dugme" data-yantemiz>Temizle</button>' : ''}</div>${filtreAlanlari(F)}</aside>` : ''}<main class="orta">${h}</main></div>`;
    if ($('.yan')) $('.yan').scrollTop = yanKaydir;
    listeBagla(); aramaBagla(sekme === 'uygun' || sekme === 'tum' ? sonuclar().map(x => x.i) : []);
    if (sekme === 'profil') profilBagla();
    if (odak && $('#ara')) { $('#ara').focus(); const n = $('#ara').value.length; $('#ara').setSelectionRange(n, n); $('#oneri').classList.remove('on'); }
    // Arama ya da filtre değişti ve sağdaki ilan artık listede yok: ilk sonuca geç
    if (listeDegisti && genis() && seciliElle && !cizilecek.some(x => x.i && x.i.id === secili) && !(ekstra.some(i => i.id === secili) && hashIlan())) {
      seciliElle = false; if (hashIlan()) history.replaceState(history.state && history.state.s ? { s: history.state.s } : null, '', taban() + ADRES[sekme]);
    }
    yanAyrinti();
  }

  // Bütün dokunuşlar tek yerden dinlenir; liste yeniden çizilince düğmeleri tekrar bağlamak gerekmez
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a,article'); if (!b || !profil || taslak) return;   // kurulum kendi düğmelerini bağlar
    const d = b.dataset;
    if ('t' in d && b.closest('#nav')) { e.preventDefault(); return sekmeAc(d.t); }
    if (b.closest('#navSag,.bar') && 'kisiler' in d) return kisiPaneli();
    if ('kaydet' in d) { e.preventDefault(); return kaydet(d.kaydet); }
    if ('duyurukapat' in d) { store.set('kapaliDuyuru', [...store.get('kapaliDuyuru', []), d.duyurukapat].slice(-30)); return ciz(); }
    if (!b.closest('#app')) return;
    if (b.closest('.yan')) { if ('yantemiz' in d) { filtreYaz(bosFiltre()); window.scrollTo(0, 0); } else { const T = JSON.parse(JSON.stringify(F)); if (filtreTikla(e, T)) { const yer = [...b.attributes].find(a => a.name.startsWith('data-p')); 'ptumilce' in d ? ciz() : (filtreYaz(T), window.scrollTo(0, 0)); const y = yer && $(`.yan [${yer.name}="${CSS.escape(yer.value)}"]`); if (y) y.focus({ preventScroll: true }); } } return; }
    if ('ozet' in d) {   // üstteki sayılar: uygun ile kontrol edilecek aynı anda seçilemez
      const ac = !F[d.ozet]; if (d.ozet !== 'yeni') F.sadeceUygun = F.sadeceKontrol = false;
      F[d.ozet] = ac; return filtreYaz(F);
    }
    if ('u' in d) { ufiltre = d.u; return ciz(); }
    if ('kamu' in d) { profil.kamuKapsam = d.kamu; profilYaz(); return ciz(); }
    if ('kapsam' in d) { profil.ozelKapsam = d.kapsam; profilYaz(); return ciz(); }
    if ('fkaldir' in d) return filtreKaldir(d.fkaldir);
    if (b.id === 'filtreAc') return filtrePaneli();
    if (b.id === 'filtreTemizle') return filtreYaz(bosFiltre());
    if (b.id === 'tekrar') { yukle(); return ciz(); }
    const k = b.closest('.kart[data-id]');
    if (k) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;   // yeni sekmede açmak isteyene karışma
      e.preventDefault(); ac(k.dataset.id);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (panelKapat) geri(); else if (!genis() && $('#sheet').classList.contains('on')) geri(); return; }
    if (panelKapat || taslak || !profil || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && $('#ara')) { e.preventDefault(); $('#ara').focus(); $('#ara').select(); }
    // Listede bir ilan seçiliyken yukarı / aşağı oklarıyla gez
    const k = document.activeElement.closest && document.activeElement.closest('.kart[data-id]');
    if (k && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      let y = k; do y = e.key === 'ArrowDown' ? y.nextElementSibling : y.previousElementSibling; while (y && !y.matches('.kart[data-id]'));
      if (y) { e.preventDefault(); y.querySelector('h3 a').focus({ preventScroll: true }); y.scrollIntoView({ block: 'nearest' }); if (genis()) ac(y.dataset.id); }
    }
  });

  function kaydet(id) {
    const b = basvuru[id], i = ilanVer(id); if (!i) return;
    if (b && b.d !== 'Kaydettim') { toast(`Bu ilan “${b.d}” olarak işaretli`, { ad: 'Takipten çıkar', yap: () => { delete basvuru[id]; basvuruYaz(); takipYenile(id); } }); return; }
    if (b) { delete basvuru[id]; toast('Takipten çıkarıldı', { ad: 'Geri al', yap: () => { basvuru[id] = b; basvuruYaz(); takipYenile(id); } }); }
    else { basvuru[id] = { d: 'Kaydettim', z: Date.now(), ilan: i }; toast(uygulamaIcinde() && E.gun(i.sonBasvuru) > 2 ? 'Kaydedildi, bitmeden 2 gün önce hatırlatacağım' : 'Takip listesine eklendi'); }
    basvuruYaz(); takipYenile(id);
  }
  // Kaydetme işareti değişince bütün listeyi baştan çizmek yerine yalnızca o kartı yenile (kaydırma yeri bozulmaz)
  function takipYenile(id) {
    if (sekme === 'basvuru' && (genis() || !$('#sheet').classList.contains('on'))) ciz();
    else {
      const k = $(`#app .kart[data-id="${CSS.escape(id)}"]`), x = cizilecek.find(x => x.i && x.i.id === id);
      if (k && x) k.outerHTML = kart(x, sekme === 'uygun'); else kirli = true;
      if (sekme === 'basvuru') kirli = true;
      const n = Object.keys(basvuru).length; $('#takipSayi').textContent = n || '';
    }
    if (secili === id && ($('#sheet').classList.contains('on') || genis())) { const y = $('#sheet').scrollTop; ayrinti(id); $('#sheet').scrollTop = y; }
  }

  // ---------- Profil ----------
  const TEMALAR = [['', 'Otomatik'], ['acik', 'Açık'], ['koyu', 'Koyu']];
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1), androidMi = /Android/i.test(navigator.userAgent);
  // Tarayıcı "uygulama gibi kur"a izin veriyorsa bilgisayarda Profil'de düğmesi çıkar
  let kurIstegi = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); kurIstegi = e; if (sekme === 'profil' && profil && !taslak) ciz(); });
  window.addEventListener('appinstalled', () => { kurIstegi = null; if (sekme === 'profil' && profil && !taslak) ciz(); });
  // Eski uygulama sürümleri izni bildirmiyor; onlarda açık sayılır
  const bildirimAcik = () => { try { return !window.GuzelIsimApp.bildirimAcik || window.GuzelIsimApp.bildirimAcik(); } catch { return true; } };
  function profilSayfasi() {
    const p = profil, gizliSay = Object.keys(gizli).length, baslik = t => `<h2 class="bolum-baslik">${t}</h2>`;
    const satir = (a, b) => `<div class="satir"><dt>${a}</dt><dd>${b}</dd></div>`;
    const kur = uygulamaIcinde()
      ? bildirimAcik() ? `<div class="blok"><p class="ilk">Bildirimler açık. Uygulama birkaç saatte bir yeni ilanları kontrol eder ve sana uygun yeni bir ilan çıktığında bildirim gönderir. “Kaydettim” dediğin ilanın bitmesine 2 gün kala da hatırlatır.</p></div>`
        : `<div class="blok"><p class="ilk">Bildirimler kapalı. Açarsan sana uygun yeni bir ilan çıktığında haber veririm, kaydettiğin ilanın bitmesine 2 gün kala da hatırlatırım.</p></div><button class="btn" id="bildirimAc">Bildirimleri aç</button>`
      : ios ? `<div class="blok"><p class="ilk">iPhone için ayrı uygulama yok ama bu sayfa uygulama gibi çalışır: Safari'de paylaş düğmesine, sonra “Ana Ekrana Ekle”ye dokun. Bildirim yalnızca Android uygulamasında var.</p></div>`
      : androidMi ? `<div class="blok"><p class="ilk">Yeni uygun ilan çıktığında bildirim almak için uygulamayı telefonuna kur. Play Store dışından indirildiği için telefon kurulumda bir kez onay ister.</p></div><a class="btn" href="indir/guzel-isim.apk" download="guzel-isim.apk">${ic('indir')}Android uygulamasını indir</a>`
      : (kurIstegi ? `<div class="blok"><p class="ilk">Güzel İşim'i bilgisayarında ayrı bir pencerede, uygulama gibi açabilirsin.</p></div><button class="btn ikinci" id="masaustu">${ic('indir')}Bilgisayara kur</button>` : '') + `<div class="blok karekod"><img src="../guzel-isim/img/qr.svg" alt="Android uygulamasının karekodu" width="132" height="132"><p class="ilk">Yeni ilan çıkınca telefonuna bildirim gelsin istersen karekodu Android telefonunun kamerasıyla okut. Buradaki bilgilerin telefona geçmez, orada bir kez daha girersin.</p></div>`;
    return ust(ben() ? 'Profil' : esc(aktifKisi().ad), 'Bilgiler yalnızca bu cihazda saklanır') + `<div class="profil"><section>
        <div class="blok"><dl>${satir('Öğrenim', E.SEV_AD[p.egitim] + (p.egitim >= 3 && p.bolum ? ', ' + esc(p.bolum) : ''))}${satir('KPSS', p.puan ? `${p.puanTuru}, ${p.puan} puan` : 'Girilmedi')}${satir(D('Yaşadığın yer', 'Yaşadığı yer'), esc(p.ilce ? p.ilce + ', ' + p.il : p.il))}
          ${satir('Cinsiyet', p.cinsiyet === 'kadin' ? 'Kadın' : p.cinsiyet === 'erkek' ? 'Erkek' : 'Belirtilmedi')}${satir('Yaş', p.yas || 'Belirtilmedi')}${satir('Sürücü belgesi', p.ehliyet === 'var' ? 'Var' : p.ehliyet === 'yok' ? 'Yok' : 'Belirtilmedi')}
          ${p.belgeler.length ? satir('Belgeler ve dil', esc(BELGELER.filter(([k]) => p.belgeler.includes(k)).map(x => x[1]).join(', '))) : ''}
          ${p.ozelDurum.length ? satir('Özel durum', esc(p.ozelDurum.join(', '))) : ''}</dl></div>
        <div class="blok"><dl>${satir('Gösterilenler', KATEGORI.filter(x => p.kategoriler.includes(x.k)).map(x => esc(x.ad)).join(', ') || 'Hiçbiri')}
          ${satir('Kamu ilanları', (p.kamuKapsam || 'il') === 'il' ? 'Sadece ' + esc(p.il) : 'Tüm Türkiye')}
          ${p.kategoriler.includes('ozel') ? satir('Özel sektör', p.ozelKapsam === 'ilce' ? D('Yalnızca ilçem', 'Yalnızca ilçesi') : p.ozelKapsam === 'yakin' ? D('İlçem ve yakını', 'İlçesi ve yakını') : 'Tüm il') : ''}
          ${satir(D('Aradığın işler', 'Aradığı işler'), (p.isler || []).length ? esc(p.isler.join(', ')) : 'Tümü')}
          ${gizliSay ? satir('Gizlenen ilanlar', `${gizliSay} ilan <button class="metin-dugme" id="gizliGeri">Geri getir</button>`) : ''}</dl></div>
        <button class="btn ikinci" id="duzenle">${D('Bilgilerimi düzenle', 'Bilgilerini düzenle')}</button>
        ${ben() ? '' : `<button class="btn ikinci" id="kisiSil">Bu kişiyi sil</button>`}
        ${baslik('Yakınım için ara')}
        <div class="blok"><p class="ilk">Annen, kardeşin ya da arkadaşın için ayrı bir liste aç. Ona uyan ilanları gör, WhatsApp'tan gönder.${uygulamaIcinde() && kisiler.length ? ' Yeni ilan çıkınca onun için de bildirim gelir.' : ''}${kisiler.some(k => low(k.profil.il) !== low(store.get('profil', {}).il)) ? ' Başka ilde oturanlar için bildirim yalnızca kamu ilanlarında çalışır.' : ''}</p></div>
        <button class="btn ikinci" id="kisiEkle">${ic('profil')}${kisiler.length ? 'Kişi değiştir ya da ekle' : 'Yakınım için ekle'}</button>
      </section><section>
        ${baslik('Görünüm')}
        <div class="blok"><div class="secenek tema">${TEMALAR.map(([k, a]) => `<button class="opt${(store.get('tema', '') || '') === k ? ' on' : ''}" aria-pressed="${(store.get('tema', '') || '') === k}" data-gorunum="${k}">${a}</button>`).join('')}</div></div>
        ${baslik(uygulamaIcinde() ? 'Bildirimler' : ios ? 'iPhone\'da kullan' : androidMi ? 'Android uygulaması' : 'Uygulamayı kur')}${kur}
        ${baslik('Kaynaklar')}
        <div class="blok"><dl>${satir('ilan.gov.tr', 'Kamu personel alımları')}${satir('İŞKUR', `Kamu işçi ilanları ve ${esc((veri.ozelIller || []).map(x => x.il).join(', ') || 'seçili iller')} özel sektör ilanları`)}${satir('İŞKUR TYP', 'Toplum Yararına Program başvuruları')}</dl></div>
        <p class="dipnot">İlanlar gün içinde birkaç kez resmi kaynaklardan okunur. Kamu ilanlarının özetlerini yapay zekâ çıkarır, özel sektör ilanlarını kendi modelimiz <a href="../okur/" target="_blank" rel="noopener">Küçük Okur</a> okur; ikisi de yanılabilir. Başvurmadan önce resmi ilan metnini oku. Başvurular ilgili kurumun sitesinden yapılır. <a href="../guzel-isim/gizlilik.html" target="_blank" rel="noopener">Gizlilik politikası</a></p>
        <p class="dipnot">Güzel İşim bir <a href="https://raintigerstudio.com" target="_blank" rel="noopener">Raintiger Studio</a> uygulamasıdır. Geliştiren: Baran Kaplan. Öneri ve hata için <a href="mailto:raintigerstudio@gmail.com?subject=${encodeURIComponent('Güzel İşim')}">raintigerstudio@gmail.com</a></p>
      </section></div>`;
  }
  function profilBagla() {
    $('#kisiEkle').onclick = () => kisiler.length ? kisiPaneli() : kurulum(true, true);
    $('#duzenle').onclick = () => kurulum(false);
    if ($('#masaustu')) $('#masaustu').onclick = () => { const k = kurIstegi; kurIstegi = null; k.prompt(); ciz(); };
    if ($('#bildirimAc')) $('#bildirimAc').onclick = () => window.GuzelIsimApp.bildirimAyari();
    if ($('#gizliGeri')) $('#gizliGeri').onclick = () => { const eski = gizli; gizli = {}; gizliYaz(); ciz(); toast('Gizlenen ilanlar geri geldi', { ad: 'Geri al', yap: () => { gizli = eski; gizliYaz(); ciz(); } }); };
    if ($('#kisiSil')) $('#kisiSil').onclick = e => {
      if (!e.currentTarget.dataset.emin) { e.currentTarget.dataset.emin = 1; e.currentTarget.textContent = 'Silmek için bir daha dokun'; return; }
      const ad = aktifKisi().ad; kisiler = kisiler.filter(k => k.id !== aktif); store.set('kisiler', kisiler); sekme = 'uygun'; history.replaceState(null, '', taban()); kisiSec('ben'); toast(ad + ' silindi');
    };
    $$('[data-gorunum]').forEach(b => b.onclick = () => { store.set('tema', b.dataset.gorunum); window.temaUygula(); ciz(); });
  }

  // ---------- İlan ayrıntısı ----------
  let secili = null, seciliElle = false;             // açık ilan; seciliElle: kişi kendisi seçti (bilgisayarda ilk ilan kendiliğinden gösterilir)
  const ilanVer = id => [...(veri.ilanlar || []), ...(ozel.ilanlar || []), ...ekstra].find(x => x.id === id) || (basvuru[id] && basvuru[id].ilan);
  function vurgula() { $$('#app .kart[data-id]').forEach(k => k.classList.toggle('secili', genis() && k.dataset.id === secili)); }
  function ayrintiGizle() { secili = null; seciliElle = false; $('#sheet').classList.remove('on'); $('#sheet').innerHTML = ''; }

  function ayrinti(id, misafir) {
    const i = ilanVer(id); if (!i) return false;
    acikVeri = JSON.stringify(i); acikMisafir = !!misafir;
    const s = E.eslestir(i, profil || VARSAYILAN), b = basvuru[id];
    const iskur = i.kaynak === 'İŞKUR', ozelMi = i.sektor === 'ozel', g = E.gun(i.sonBasvuru), bitti = g != null && g < 0;
    const satir = (a, v) => v ? `<div class="satir"><dt>${a}</dt><dd>${v}</dd></div>` : '';
    const sh = $('#sheet');
    const metin = String(i.ozet || '').trim().length > 3 ? kirpik(cumle(i.ozet), 320) : '';
    sh.innerHTML = `<div class="wrap">
      <div class="bar"><button class="geri" id="kapat" aria-label="Geri">${ic('geri')}</button><div class="yazi"><h1>İlan ayrıntısı</h1></div><button class="geri paylas" data-paylas aria-label="Paylaş">${ic('paylas')}</button></div>
      <div class="baslik"><div class="kurum">${ozelMi ? 'Özel sektör' : esc(bas(i.kurum))}</div><h2>${esc(unvan(i.baslik))}</h2><div class="meta">${metaSatiri(i, misafir ? null : s, yerAd(i))}</div>${ucretSatiri(i)}</div>
      ${misafir ? `<div class="blok cagri"><h3>Bu ilan sana uyuyor mu?</h3><p>Okulunu, yaşını ve oturduğun yeri gir; Güzel İşim bu ilanı ve sana uyan diğerlerini kontrol etsin. Üyelik yok, bilgilerin bu cihazda kalır.</p><button class="btn" id="misafirGir">Bana uygun mu, bak</button></div>`
      : `<div class="blok"><h3>${bitti ? 'Başvuru kapandı' : s.durum === 'uygun' ? D('Neden sana uygun', 'Neden ona uygun') : s.durum === 'belki' ? 'Kontrol edilecekler' : 'Neden uygun değil'}</h3>
        <ul class="neden">${s.nedenler.map(n => `<li class="${n.k}">${ic(n.k === 'ok' ? 'tik' : n.k === 'q' ? 'soru' : 'carpi')}<span>${esc(dil(n.t))}</span></li>`).join('')}</ul></div>`}
      ${metin ? `<div class="blok"><h3>${ozelMi ? 'İlan metninden' : 'İlan özeti'}</h3><p>${esc(metin)}</p>${metin.endsWith('…') ? '<p class="kucuk">Metnin başı. Tamamı resmi ilanda.</p>' : ''}</div>` : ''}
      ${i.sart && i.sart.arti ? `<div class="blok"><h3>Olursa artı sayılır</h3><p class="kucuk arti">${esc(E.belgeYaz(i.sart.arti))}. Şart değil, tercih sebebi yazıyor.</p></div>` : ''}
      ${iletisimBlogu(i)}${yerlerBlogu(i)}
      ${E.etiketler(i).length ? `<div class="blok"><h3>İlanda yazan çalışma koşulları</h3><div class="et buyuk">${E.etiketler(i).map(k => `<span>${E.ETIKET_AD[k]}</span>`).join('')}</div><p class="kucuk">İlan metninden okundu, görüşmede bir daha sor.</p></div>` : ''}
      <div class="blok"><dl>
        ${satir('Tür', esc(TUR[E.kategori(i)] || 'Diğer'))}
        ${satir('Çalışma yeri', esc(yerAd(i)))}
        ${satir('Ücret', i.ucret ? `<b>${esc(i.ucret.yazi)}</b>${ucretEk(i) ? ' ' + esc(ucretEk(i)) : ''}` : ozelMi && !i.eksik ? 'İlanda yazmıyor, görüşmede sor' : '')}
        ${satir('Çalışma şekli', esc(i.calisma || ''))}
        ${satir('Son başvuru', i.sonBasvuru ? `${esc(E.tarih(i.sonBasvuru))} (${low(gunYazi(g))})` : '')}
        ${satir('Başvuru yeri', esc(i.basvuruYolu || ''))}
        ${satir('İşveren', ozelMi ? 'İŞKUR\'a giriş yapınca görünür' : '')}
        ${satir('İlan numarası', i.ilanNo ? `<span class="secilir">${esc(i.ilanNo)}</span> <button class="metin-dugme" data-kopyala="${esc(i.ilanNo)}">Kopyala</button>` : '')}
      </dl></div>
      <div class="blok"><h3>${ozelMi ? 'Pozisyon' : 'Kadrolar'}</h3><div style="height:8px"></div>${s.kadrolar.map(k => `<div class="kadro"><b>${esc(unvan(k.unvan))}</b>${k.sayi ? `, ${k.sayi} kişi` : ''}
        <div class="m">${k.ogrenimMin ? sevAd(k.ogrenimMin) + (k.ogrenimMax && k.ogrenimMax !== k.ogrenimMin ? ' ile ' + low(sevAd(k.ogrenimMax)) + ' arası' : ' ve üstü') : 'Öğrenim şartı okunamadı'}${k.bolum ? `, ${esc(k.bolum)}` : ''}${k.cinsiyet && k.cinsiyet !== 'farketmez' ? `, yalnızca ${k.cinsiyet === 'kadin' ? 'kadın' : 'erkek'}` : ''}
        ${misafir ? '' : k.sonuc[0] === 'ok' ? `<br><span class="ok">${D('Sana uygun', 'Ona uygun')}</span>` : k.sonuc[0] === 'x' ? `<br><span class="x">${esc(k.sonuc[1])}</span>` : ''}</div></div>`).join('') || '<div class="kadro"><div class="m">Kadro bilgisi okunamadı</div></div>'}
        ${i.nitelik ? `<div class="kadro"><b>Aranan nitelikler</b><div class="m">${esc(kirpik(cumle(i.nitelik), 200))}</div></div>` : ''}</div>
      ${misafir ? '' : `<div class="blok"><h3>${D('Başvuru durumun', 'Başvuru durumu')}</h3><div class="takip">${DURUMLAR.map(d => `<button class="opt${b && b.d === d ? ' on' : ''}" aria-pressed="${!!(b && b.d === d)}" data-d="${d}">${d}</button>`).join('')}</div></div>`}
      ${i.iskurUrl && !(profil && E.yerelYerler(i, profil).length) ? `<a class="btn ikinci" href="${esc(i.iskurUrl)}" target="_blank" rel="noopener">İŞKUR başvuru sayfası ${ic('dis')}</a>` : ''}
      <div class="ikili"><button class="btn ikinci" data-paylas>${ic('paylas')}Paylaş</button>${misafir ? '' : `<button class="btn ikinci" id="gizle">${ic('gizle')}Bu ilanı gizle</button>`}</div>
      <p class="dipnot">Kaynak: ${esc(i.kaynak || 'ilan.gov.tr')}${i.yayim ? `, yayım tarihi ${esc(E.tarih(i.yayim))}` : ''}. ${iskur ? 'İŞKUR\'da başvuru için e-Devlet ile giriş yapman gerekir.' : 'Özet yapay zekâ ile çıkarılmıştır; resmi ilan metni esastır.'} <a href="mailto:raintigerstudio@gmail.com?subject=${encodeURIComponent('Güzel İşim: hatalı ilan ' + (i.ilanNo || i.id))}&body=${encodeURIComponent('İlan: ' + i.baslik + '\n' + i.url + '\n\nYanlış olan: ')}">Bu ilanda hata mı var? Bildir</a></p>
      <div class="eylem">${misafir ? '' : `<button class="btn ikinci kaydet-buyuk${b ? ' on' : ''}" data-kaydet="${esc(i.id)}" aria-pressed="${!!b}">${ic('ayrac')}<span>${b ? esc(b.d) : 'Kaydet'}</span></button>`}<a class="btn" href="${esc(i.url)}" target="_blank" rel="noopener">${iskur ? 'İlanı İŞKUR\'da aç' : 'Resmi ilanı aç'} ${ic('dis')}</a></div>
    </div>`;
    secili = id;
    $('#kapat').onclick = geri;
    sh.querySelectorAll('[data-d]').forEach(x => x.onclick = () => {
      const b = basvuru[id];
      if (b && b.d === x.dataset.d) delete basvuru[id];
      else basvuru[id] = { d: x.dataset.d, z: Date.now(), ilan: i };
      basvuruYaz(); takipYenile(id);
      const g = basvuru[id] && basvuru[id].d === 'Kaydettim' && E.gun(i.sonBasvuru);
      toast(!basvuru[id] ? 'Takipten çıkarıldı' : uygulamaIcinde() && g > 2 ? 'Kaydedildi, bitmeden 2 gün önce hatırlatacağım' : 'Takip listesine eklendi');
    });
    sh.querySelectorAll('[data-paylas]').forEach(x => x.onclick = () => paylas(i));
    sh.querySelectorAll('[data-kopyala]').forEach(x => x.onclick = () => kopyala(x.dataset.kopyala, 'Kopyalandı'));
    if ($('#gizle')) $('#gizle').onclick = () => {
      const elle = !genis(); gizli[id] = String(i.baslik).slice(0, 80); gizliYaz();
      const geriAl = { ad: 'Geri al', yap: () => { delete gizli[id]; gizliYaz(); ciz(); } };
      if (elle) { kirli = true; geri(); } else { ayrintiGizle(); if (hashIlan()) history.replaceState(null, '', taban() + ADRES[sekme]); ciz(); }
      toast('İlan gizlendi', geriAl);
    };
    if ($('#misafirGir')) $('#misafirGir').onclick = () => { bekleyen = { id, il: hashIl() }; geri(); };
    return true;
  }
  async function kopyala(metin, tamam) {
    try { await navigator.clipboard.writeText(metin); }
    catch { const t = document.createElement('textarea'); t.value = metin; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); }
    toast(tamam);
  }
  async function paylas(i) {
    const link = `https://barankaplan35.github.io/ilan/${ilanAdresi(i)}`;
    const metin = `${i.baslik}\n${yerAd(i)}${i.ucret && !i.ucret.asgari ? ', ' + i.ucret.yazi : ''}${i.sonBasvuru ? ', son başvuru ' + E.tarih(i.sonBasvuru) : ''}\nGüzel İşim'de aç: ${link}`;
    // Bilgisayarda paylaşma penceresi yerine bağlantıyı kopyalamak daha kullanışlı
    if (!uygulamaIcinde() && genis()) return kopyala(metin, 'İlan bağlantısı kopyalandı');
    let cv = null;
    try { cv = await window.IlanKarti.ciz(i); } catch {}
    try {
      const K = window.GuzelIsimApp;
      if (K && K.paylasGorsel && cv) { K.paylasGorsel(cv.toDataURL('image/png').split(',')[1], metin); return; }
      if (K && K.paylas) { K.paylas(metin); return; }
      const blob = cv && await new Promise(r => cv.toBlob(r, 'image/png'));
      const dosya = blob && new File([blob], 'guzel-isim.png', { type: 'image/png' });
      if (dosya && navigator.canShare && navigator.canShare({ files: [dosya] })) { await navigator.share({ files: [dosya], text: metin, title: i.baslik }); return; }
      if (navigator.share) { await navigator.share({ title: i.baslik, text: metin }); return; }
      kopyala(metin, 'İlan bağlantısı kopyalandı');
    } catch (e) { if (e && e.name !== 'AbortError') kopyala(metin, 'İlan bağlantısı kopyalandı'); }
  }

  // İlanı aç. Telefonda tam ekran açılır ve geçmişe eklenir ki geri tuşu kapatsın; bilgisayarda sağda görünür.
  function ac(id) {
    const i = ilanVer(id); if (!i) return;
    const adres = taban() + ilanAdresi(i), durum = { d: id, s: history.state && history.state.s };
    if (genis() && history.state && history.state.d) history.replaceState(durum, '', adres); else history.pushState(durum, '', adres);
    seciliElle = true; ayrinti(id); $('#sheet').classList.add('on'); $('#sheet').scrollTop = 0; vurgula(); kilitle();
  }
  const kilitle = () => document.body.classList.toggle('kilit', !!panelKapat || (!genis() && $('#sheet').classList.contains('on')));
  function ayrintiKapat(yenidenCizilecek) {
    $('#sheet').classList.remove('on'); kilitle();
    if (genis()) { seciliElle = false; return; }
    secili = null;
    if (!yenidenCizilecek && kirli) ciz();
  }
  // Bilgisayarda sağ taraf boş kalmasın: kişi bir ilan seçmediyse listenin ilki gösterilir
  function yanAyrinti() {
    if (!genis()) return;
    const sh = $('#sheet');
    if (sekme === 'profil') return;
    if (seciliElle && secili && ilanVer(secili) && !gizli[secili]) { if (!sh.innerHTML) ayrinti(secili); vurgula(); return; }
    const ilk = cizilecek.find(x => x.i);
    if (!ilk) { secili = null; sh.innerHTML = `<div class="wrap"><div class="bos">${ic('liste')}<b>${inis.suruyor && veriEksik() ? 'İlanlar yükleniyor' : 'Gösterilecek ilan yok'}</b></div></div>`; return; }
    if (secili !== ilk.i.id || !sh.innerHTML) { ayrinti(ilk.i.id); sh.scrollTop = 0; }
    vurgula();
  }
  // Pencere genişliği telefon ve bilgisayar düzeni arasında değişirse baştan çiz
  matchMedia('(min-width:1000px)').addEventListener('change', () => { if (profil && !taslak) { kilitle(); if (!genis() && !$('#sheet').classList.contains('on')) ayrintiGizle(); ciz(); } });

  // Paylaşılan bağlantı (#i=<ilan no>~<il>) ile gelindiyse o ilanı aç. Profili olmayan da ilanı hemen görür.
  let bekleyen = null, aranan = null;
  async function ilanBul(id, il) {
    if (ilanVer(id)) return true;
    if (!(veri.ilanlar || []).length) { try { veri = await agdan('veri/ilanlar.json'); store.set('veri', veri); } catch { return null; } if (ilanVer(id)) return true; }
    const l = (veri.ozelIller || []).filter(d => low(d.il) !== low(ozel.il) || !(ozel.ilanlar || []).length);
    let ag = false;
    for (const d of il ? [...l].sort((a, b) => (slug(b.il) === il) - (slug(a.il) === il)) : l) {
      try { const o = await onbellekten('veri/' + d.dosya).then(x => x && (x.ilanlar || []).some(y => y.id === id) ? x : agdan('veri/' + d.dosya)); ag = true; const b = (o.ilanlar || []).find(x => x.id === id); if (b) { ekstra.push(b); return true; } } catch {}
      if (il && slug(d.il) === il) break;            // ili belli olan ilan için diğer şehirleri indirme
    }
    return ag || !l.length ? false : null;           // null: internet yok, bilinmiyor
  }
  async function bagliIlaniAc() {
    const id = hashIlan() || (bekleyen && bekleyen.id), il = hashIl() || (bekleyen && bekleyen.il);
    if (!id || aranan === id) return;
    if (taslak && bekleyen && !hashIlan()) return;   // kurulum sürüyor
    aranan = id; const misafir = !profil, sh = $('#sheet');
    if (!ilanVer(id)) { sh.innerHTML = `<div class="wrap"><div class="bar"><button class="geri" id="kapat" aria-label="Geri">${ic('geri')}</button><div class="yazi"><h1>İlan ayrıntısı</h1></div></div>${iskelet}</div>`; sh.classList.add('on'); $('#kapat').onclick = geri; }
    const var_ = await ilanBul(id, il); aranan = null;
    if (hashIlan() && hashIlan() !== id) return bagliIlaniAc();
    if (!hashIlan() && !bekleyen) return;            // beklerken geri dönüldü
    if (!misafir) bekleyen = null;
    if (!var_) {
      sh.innerHTML = `<div class="wrap"><div class="bar"><button class="geri" id="kapat" aria-label="Geri">${ic('geri')}</button><div class="yazi"><h1>İlan ayrıntısı</h1></div></div>${bosDurum(var_ === null ? 'İlan indirilemedi' : 'Bu ilan artık yayında değil', var_ === null ? 'İnternet bağlantını kontrol edip tekrar dene.' : 'Süresi dolmuş ya da işveren ilanı kapatmış olabilir.', `<button class="btn" id="guncel">${var_ === null ? 'Tekrar dene' : 'Güncel ilanlara bak'}</button>`)}</div>`;
      sh.classList.add('on'); seciliElle = true; $('#kapat').onclick = geri; $('#guncel').onclick = () => var_ === null ? bagliIlaniAc() : geri(); kilitle(); return;
    }
    if (!hashIlan()) return ac(id);                  // kurulum bitti, bekleyen ilanı aç
    seciliElle = true; ayrinti(id, misafir); sh.classList.add('on'); sh.scrollTop = 0; vurgula(); kilitle();
  }

  // ---------- Android uygulaması ----------
  // Bildirim servisine gereken her şeyi profille birlikte ver: kendi profilin, kaydettiğin ilanların
  // son günleri ve yakınlarının profilleri. Hepsi telefonda kalır.
  function android() {
    if (!window.GuzelIsimApp) return;
    try {
      const p = eskiGet('profil', null); if (!p) return;
      const takip = [['', eskiGet('basvuru', {})], ...kisiler.map(k => [k.ad + ' için: ', k.basvuru || {}])].flatMap(([on, l]) => Object.values(l)
        .filter(x => x.d === 'Kaydettim' && x.ilan && x.ilan.sonBasvuru && E.gun(x.ilan.sonBasvuru) >= 0)
        .map(x => ({ id: x.ilan.id, b: on + unvan(x.ilan.baslik).slice(0, 80), s: x.ilan.sonBasvuru, y: x.ilan.ilce || x.ilan.il || '' })));
      // Yakınların o an listede olan ilanları "bilinen" sayılır; bildirim yalnızca sonradan çıkanlar için gider
      for (const k of kisiler) {
        if (!(veri.ilanlar || []).length) continue;
        k.bilinen = [...new Set([...(k.bilinen || []), ...G.uygunlar(veri, ozel, { ...VARSAYILAN, ...k.profil }).map(x => x.i.id)])].slice(-4000);
      }
      if (kisiler.length) eskiSet('kisiler', kisiler);
      const yakinlar = kisiler.map(k => ({ id: k.id, ad: k.ad, profil: { ...VARSAYILAN, ...k.profil }, bilinen: k.bilinen || [] }));
      window.GuzelIsimApp.profilKaydet(JSON.stringify({ ...VARSAYILAN, ...p, takip, yakinlar }));
    } catch {}
  }
  const eskiGet = store.get, eskiSet = store.set;
  store.set = (k, v) => { eskiSet(k, v); if (['profil', 'basvuru', 'kisiler'].includes(k)) android(); };

  // ---------- Başlangıç ----------
  window.addEventListener('hashchange', () => { if (!atla && !panelKapat && !taslak) adresiUygula(); });
  if (profil) sekme = hashSekme();
  if (hashIlan()) {                                  // paylaşılan bağlantı: altına ana sayfayı koy ki geri tuşu listeye dönsün
    const h = location.hash, id = hashIlan(); history.replaceState(null, '', taban()); history.pushState({ d: id }, '', taban() + h);
  }
  const ilkYukleme = yukle();                        // önce indirme başlar ki ilk çizim "yükleniyor" durumunu bilsin
  ciz();
  if (hashIlan()) bagliIlaniAc();
  ilkYukleme.catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
