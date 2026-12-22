(function () {
  const $ = s => document.querySelector(s);
  const E = window.Eslestir, A = window.Arama;
  const TUR = { memur: 'Memur', sozlesmeli: 'Sözleşmeli', isci: 'Kamu işçi', gecici: 'Geçici', ozel: 'Özel sektör', typ: 'TYP', kpss: 'KPSS', diger: 'Diğer' };
  // Profilde açılıp kapatılabilen kategoriler. hazir:false olanlar veri gelince kendiliğinden çalışır.
  const KATEGORI = [
    { k: 'memur', ad: 'Kamu memur', acik: 'Bakanlık, belediye, üniversite kadroları', hazir: true },
    { k: 'sozlesmeli', ad: 'Kamu sözleşmeli', acik: '4/B sözleşmeli personel alımları', hazir: true },
    { k: 'isci', ad: 'Kamu işçi', acik: 'İŞKUR üzerinden kura ile alınan sürekli işçiler', hazir: true },
    { k: 'ozel', ad: 'Özel sektör', acik: 'İŞKUR\'daki yakınındaki özel sektör ilanları', hazir: true },
    { k: 'kpss', ad: 'KPSS tercih hatırlatması', acik: 'Tarihleri otomatik okuyamıyorum; ÖSYM sayfasına kısayol koyarım', hazir: true },
    { k: 'typ', ad: 'TYP (Toplum Yararına Program)', acik: 'Okul, belediye gibi yerlerde geçici işler', hazir: true },
  ];
  const OZEL_DURUM = [['engelli', 'Engelli belgem var', 'Engelli belgesi var'], ['eski hükümlü', 'Eski hükümlüyüm', 'Eski hükümlü'], ['tmy', 'TMY kapsamındayım', 'TMY kapsamında']];
  const DURUMLAR = ['Kaydettim', 'Başvurdum', 'Sınav / mülakat', 'Kazandım', 'Olmadı'];
  const SEV_KEY = ['ilkokul', 'ortaokul', 'lise', 'onlisans', 'lisans', 'yukseklisans'];
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('guzelisim.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('guzelisim.' + k, JSON.stringify(v)); } catch {} },
  };
  const VARSAYILAN = { egitim: 2, puanTuru: 'P94', puan: '', il: 'İzmir', ilce: '', cinsiyet: '', yas: '', ehliyet: '', kategoriler: KATEGORI.map(x => x.k), ozelKapsam: 'yakin', ozelDurum: [], isler: [], bolum: '', kamuKapsam: 'il', surum: 2 };
  let profil = store.get('profil', null);
  if (profil) { if (!profil.surum && profil.ozelKapsam === 'ilce') profil.ozelKapsam = 'yakin'; profil = { ...VARSAYILAN, ...profil, surum: 2 }; }
  let veri = store.get('veri', { ilanlar: [] });
  let ozel = store.get('ozel', { ilanlar: [] });
  let basvuru = store.get('basvuru', {});
  // "Yakınım için ara": anne, kardeş gibi kişilerin profilleri ve takip listeleri. Hepsi bu telefonda kalır.
  let kisiler = store.get('kisiler', []); // [{ id, ad, profil, basvuru, bilinen }]
  let aktif = 'ben';
  const aktifKisi = () => kisiler.find(k => k.id === aktif);
  const ben = () => aktif === 'ben';
  const D = (sen, o) => ben() ? sen : o; // ekran yazısı: kendisi için / yakını için
  function profilYaz() { const k = aktifKisi(); if (k) { k.profil = profil; store.set('kisiler', kisiler); } else store.set('profil', profil); }
  function basvuruYaz() { const k = aktifKisi(); if (k) { k.basvuru = basvuru; store.set('kisiler', kisiler); } else store.set('basvuru', basvuru); }
  function kisiSec(id) {
    const eskiIl = profil && profil.il;
    aktif = kisiler.some(k => k.id === id) ? id : 'ben';
    const k = aktifKisi();
    profil = k ? { ...VARSAYILAN, ...k.profil } : { ...VARSAYILAN, ...store.get('profil', {}) };
    basvuru = k ? k.basvuru || {} : store.get('basvuru', {});
    F = { ...F0, turler: [], ilceler: [], etiket: [] }; arama = ''; hepsiniGoster = false; ufiltre = 'hepsi';
    ciz(); window.scrollTo(0, 0);
    if (low(eskiIl) !== low(profil.il)) yukle();
  }
  // Eşleştirme metinleri "sen" diye yazılır; yakını için bakarken üçüncü kişiye çevrilir
  const dil = t => ben() ? t : t.replace(/senin puanın/g, 'puanı').replace(/seninki/g, 'onunki').replace(/, sen (\d+)/g, ', yaşı $1').replace(/sen de oradasın/g, 'o da orada').replace(/sen de (\S+)'(d|t)([ea])sin/g, "o da $1'$2$3").replace(/bölümünle uyuşuyor/g, 'bölümüyle uyuşuyor').replace(/profilinde yaşın boş/g, 'profilinde yaşı boş');
  let ekstra = [];
  let sekme = 'uygun', filtre = 'hepsi', ufiltre = 'hepsi';
  let taslak = null, adim = 0, yeniKisi = null;
  let arama = '', hepsiniGoster = false;
  const F0 = { sirala: 'onerilen', turler: [], ilceler: [], calisma: '', sure: '', etiket: [], ucret: false, sadeceUygun: false };
  let F = { ...F0, ...store.get('filtreler', {}) };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 1800); };
  const low = s => (s || '').toLocaleLowerCase('tr-TR');
  const sevAd = k => E.SEV_AD[SEV_KEY.indexOf(k)];

  async function yukle() {
    const v = Math.floor(Date.now() / 6e5);
    try {
      const r = await fetch('veri/ilanlar.json?t=' + v);
      if (r.ok) { veri = await r.json(); store.set('veri', veri); }
    } catch {}
    try {
      const d = profil && (veri.ozelIller || []).find(x => low(x.il) === low(profil.il));
      if (d) { const r = await fetch('veri/' + d.dosya + '?t=' + v); if (r.ok) { ozel = await r.json(); store.set('ozel', ozel); } }
      else ozel = { ilanlar: [] };
    } catch {}
    if (taslak) kurulumCiz(); else if (!$('#sheet').classList.contains('on')) ciz();
    if (hashIlan() || bekleyen) bagliIlaniAc();
  }

  // ---------- Kurulum soruları ----------
  const ILLER = ['Adana','Adıyaman','Afyonkarahisar','Ağrı','Aksaray','Amasya','Ankara','Antalya','Ardahan','Artvin','Aydın','Balıkesir','Bartın','Batman','Bayburt','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa','Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Düzce','Edirne','Elazığ','Erzincan','Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Iğdır','Isparta','İstanbul','İzmir','Kahramanmaraş','Karabük','Karaman','Kars','Kastamonu','Kayseri','Kırıkkale','Kırklareli','Kırşehir','Kilis','Kocaeli','Konya','Kütahya','Malatya','Manisa','Mardin','Mersin','Muğla','Muş','Nevşehir','Niğde','Ordu','Osmaniye','Rize','Sakarya','Samsun','Siirt','Sinop','Sivas','Şanlıurfa','Şırnak','Tekirdağ','Tokat','Trabzon','Tunceli','Uşak','Van','Yalova','Yozgat','Zonguldak'];
  function kurulum(yeni, kisi) {
    yeniKisi = kisi ? { ad: '' } : null;
    taslak = JSON.parse(JSON.stringify(kisi ? { ...VARSAYILAN, il: profil.il, ilce: profil.ilce } : yeni ? VARSAYILAN : profil));
    adim = 0; kurulumCiz();
    $('#nav').hidden = true;
  }
  const ic = (ad, sinif = '') => `<svg class="i ${sinif}"><use href="#i-${ad}"/></svg>`;
  const LOGO = `<svg class="logo" viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="114" fill="#1b3a6b"/><path d="M196 192v-24a36 36 0 0 1 36-36h48a36 36 0 0 1 36 36v24" fill="none" stroke="#fff" stroke-width="30"/><rect x="104" y="186" width="304" height="206" rx="46" fill="#fff"/><circle cx="202" cy="262" r="18" fill="#1b3a6b"/><circle cx="310" cy="262" r="18" fill="#1b3a6b"/><path d="M194 310q62 56 124 0" fill="none" stroke="#1b3a6b" stroke-width="28" stroke-linecap="round"/></svg>`;
  function opt(ad, deger, secili) { return `<button class="opt${secili ? ' on' : ''}" data-v="${esc(deger)}">${esc(ad)}</button>`; }
  function kurulumCiz() {
    const s = taslak, o = !!yeniKisi || !ben(), K = (sen, oo) => o ? oo : sen; // o: yakını için dolduruluyor
    const ozelVar = (veri.ozelIller || []).some(x => low(x.il) === low(s.il));
    const ilceListe = window.GuzelIsim.ilceler(s.il);
    const yakin = s.ilce ? window.GuzelIsim.yakinlar(s.il, s.ilce) : [];
    const sayfalar = [
      [K('Seni tanıyalım', yeniKisi ? 'Kimin için arıyorsun?' : aktifKisi()?.ad + ' hakkında'), K('İlanların şartlarını bu bilgilerle kontrol edeceğim. Bilgilerin sadece bu telefonda saklanır.', 'Onun bilgileriyle ayrı bir liste hazırlayacağım. Bilgiler sadece bu telefonda saklanır.'), () => `
        ${yeniKisi ? `<div class="alan"><label for="k-ad">Adı ya da yakınlığı</label><input id="k-ad" type="text" maxlength="20" value="${esc(yeniKisi.ad)}" placeholder="Örneğin Annem"><div class="secenek" style="margin-top:8px">${['Annem', 'Babam', 'Eşim', 'Kardeşim', 'Arkadaşım'].map(a => `<button class="opt${yeniKisi.ad === a ? ' on' : ''}" data-ad="${a}">${a}</button>`).join('')}</div></div>` : ''}
        <div class="alan"><span class="etiket">${K('Bitirdiğin en son okul', 'Bitirdiği en son okul')}</span><div class="secenek" data-k="egitim">${E.SEV_AD.map((a, i) => opt(a, i, s.egitim == i)).join('')}</div></div>
        ${s.egitim >= 3 ? `<div class="alan"><label for="k-bolum">${K('Bölümün', 'Bölümü')}</label><input id="k-bolum" type="text" data-k="bolum" value="${esc(s.bolum || '')}" placeholder="Örneğin bilgisayar programcılığı"><small>Ön lisans ve lisans ilanlarının çoğu belirli bölüm ister; bölüm yazarsan buna göre kontrol ederim.</small></div>` : ''}
        <div class="alan"><span class="etiket">${K('Cinsiyet', 'Cinsiyeti')}</span><div class="secenek" data-k="cinsiyet">${opt('Kadın', 'kadin', s.cinsiyet === 'kadin')}${opt('Erkek', 'erkek', s.cinsiyet === 'erkek')}</div><small>Bazı kadrolar yalnızca tek cinsiyete açılır.</small></div>
        <div class="alan"><span class="etiket">${K('Sürücü belgen var mı?', 'Sürücü belgesi var mı?')}</span><div class="secenek" data-k="ehliyet">${opt('Var', 'var', s.ehliyet === 'var')}${opt('Yok', 'yok', s.ehliyet === 'yok')}</div><small>Şoförlük, kuryelik ve forklift ilanlarında aranır.</small></div>
        <div class="alan"><label for="k-yas">${K('Yaşın', 'Yaşı')}</label><input id="k-yas" type="number" inputmode="numeric" data-k="yas" value="${esc(s.yas)}" placeholder="Örneğin 19"></div>`],
      [K('KPSS puanın', 'KPSS puanı'), K('Sınava girmediysen bu adımı boş geçebilirsin.', 'Sınava girmediyse bu adımı boş geçebilirsin.'), () => `
        <div class="alan"><span class="etiket">Puan türü</span><div class="secenek" data-k="puanTuru">${['P94', 'P93', 'P3', 'P10'].map(p => opt(p, p, s.puanTuru === p)).join('')}</div><small>Lise için P94, ön lisans için P93, lisans için P3.</small></div>
        <div class="alan"><label for="k-puan">Puan</label><input id="k-puan" type="number" inputmode="decimal" step="0.01" data-k="puan" value="${esc(s.puan)}" placeholder="Örneğin 70"></div>`],
      [K('Nerede oturuyorsun?', 'Nerede oturuyor?'), K('Kamu işçi ilanlarında e-Devlet\'teki adresin esas alınır. Özel sektörde evine yakın işleri öne çıkarırım.', 'Kamu işçi ilanlarında e-Devlet\'teki adresi esas alınır. Özel sektörde evine yakın işleri öne çıkarırım.'), () => `
        <div class="alan"><label for="k-il">İl</label><select id="k-il" data-k="il">${ILLER.map(i => `<option${i === s.il ? ' selected' : ''}>${i}</option>`).join('')}</select></div>
        <div class="alan"><label for="k-ilce">İlçe</label>${ilceListe.length
          ? `<select id="k-ilce" data-k="ilce"><option value="">Seç</option>${ilceListe.map(x => `<option${low(x) === low(s.ilce) ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>`
          : `<input id="k-ilce" type="text" data-k="ilce" value="${esc(s.ilce)}" placeholder="İlçeni yaz">`}</div>
        <div class="alan"><span class="etiket">Kamu ilanlarını nereden göstereyim?</span><div class="secenek" data-k="kamuKapsam">${opt('Sadece ' + s.il, 'il', (s.kamuKapsam || 'il') === 'il')}${opt('Tüm Türkiye', 'turkiye', s.kamuKapsam === 'turkiye')}</div><small>Memur ve sözleşmeli ilanların çoğunda ikamet şartı yok; başka şehre taşınabilirsen Tüm Türkiye'yi seç.</small></div>`],
      [K('Hangi ilanları görmek istersin?', 'Hangi ilanlara bakayım?'), 'Seçimlerini daha sonra Profil\'den değiştirebilirsin.', () => `
        <div class="alan"><div class="kat" data-k="kategoriler">${KATEGORI.map(x => `<button class="${s.kategoriler.includes(x.k) ? 'on' : ''}" data-v="${x.k}"><span class="kutu">${ic('tik')}</span><span><b>${esc(x.ad)}</b><span>${esc(x.acik)}${x.k === 'ozel' && !ozelVar ? `. ${esc(s.il)} için henüz eklenmedi.` : ''}</span></span></button>`).join('')}</div></div>
        ${s.kategoriler.includes('ozel') ? `<div class="alan"><span class="etiket">Özel sektörde ne kadar uzağa bakılsın?</span><div class="secenek" data-k="ozelKapsam">${opt(K('Sadece ilçem', 'Sadece ilçesi'), 'ilce', s.ozelKapsam === 'ilce')}${opt(K('İlçem ve yakını', 'İlçesi ve yakını'), 'yakin', s.ozelKapsam === 'yakin')}${opt('Tüm ' + s.il, 'il', s.ozelKapsam === 'il')}</div>${yakin.length ? `<small>Yakın ilçeler: ${esc(yakin.join(', '))}</small>` : ''}</div>` : ''}
        <div class="alan"><span class="etiket">${K('Aradığın işler (isteğe bağlı)', 'Aradığı işler (isteğe bağlı)')}</span><div class="secenek" data-k="isler" data-coklu>${A.GRUPLAR.map(gr => opt(gr.ad, gr.ad, s.isler.includes(gr.ad))).join('')}${s.isler.filter(x => !A.GRUPLAR.some(gr => gr.ad === x)).map(x => opt(x, x, true)).join('')}</div>
          <div class="yanyana"><input type="text" id="isEkle" placeholder="Başka bir iş yaz"><button class="opt" id="isEkleBtn">Ekle</button></div><small>Seçersen ana sayfada yalnızca bu işler listelenir.</small></div>
        <div class="alan"><span class="etiket">Özel durum (varsa)</span><div class="secenek" data-k="ozelDurum" data-coklu>${OZEL_DURUM.map(([k, a, b]) => opt(K(a, b), k, s.ozelDurum.includes(k))).join('')}</div><small>Bazı kamu ilanları yalnızca bu gruplara açılır.</small></div>`],
    ];
    const [baslik, aciklama, govde] = sayfalar[adim];
    $('#app').innerHTML = `<div class="wrap kur"><div class="bar">${adim ? `<button class="geri" id="geri" aria-label="Geri">${ic('geri')}</button>` : LOGO}<div><h1>${yeniKisi ? 'Yakının için ara' : 'Güzel İşim'}</h1></div></div>
      <div class="adim">Adım ${adim + 1} / ${sayfalar.length}</div><div class="ilerleme"><i style="width:${(adim + 1) / sayfalar.length * 100}%"></i></div>
      <h2>${baslik}</h2><p class="aciklama">${aciklama}</p>${govde()}
      <button class="btn" id="ileri">${adim < sayfalar.length - 1 ? 'Devam et' : 'İlanları göster'}</button>
      ${!adim && profil ? '<button class="btn ikinci" id="vazgec">Vazgeç</button>' : ''}</div>`;
    document.querySelectorAll('.secenek,.kat').forEach(o => o.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      const k = o.dataset.k, v = b.dataset.v;
      if ('coklu' in o.dataset || k === 'kategoriler') { const a = s[k]; a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); }
      else s[k] = k === 'egitim' ? +v : (s[k] === v && (k === 'cinsiyet' || k === 'ehliyet') ? '' : v);
      if (k === 'egitim' && !s.puan) s.puanTuru = s.egitim >= 4 ? 'P3' : s.egitim === 3 ? 'P93' : 'P94';
      kurulumCiz();
    }));
    if ($('#k-ad')) $('#k-ad').oninput = e => { yeniKisi.ad = e.target.value; document.querySelectorAll('[data-ad]').forEach(b => b.classList.toggle('on', b.dataset.ad === yeniKisi.ad)); };
    document.querySelectorAll('[data-ad]').forEach(b => b.onclick = () => { yeniKisi.ad = b.dataset.ad; kurulumCiz(); });
    document.querySelectorAll('input[data-k],select[data-k]').forEach(i => i.addEventListener('input', () => {
      s[i.dataset.k] = i.value;
      if (i.dataset.k === 'il') { s.ilce = ''; kurulumCiz(); }
    }));
    $('#ileri').onclick = () => {
      const hata = adim === 0 && yeniKisi && !yeniKisi.ad.trim() ? 'Kimin için olduğunu yaz' : adim === 0 && s.yas !== '' && s.yas != null && !(+s.yas >= 15 && +s.yas <= 80) ? 'Yaşı kontrol et'
        : adim === 1 && s.puan !== '' && s.puan != null && !(+s.puan > 0 && +s.puan <= 100) ? 'KPSS puanı 0 ile 100 arasında olmalı'
        : adim === 2 && ilceListe.length && !ilceListe.some(x => low(x) === low(s.ilce)) ? 'İlçeyi seç' : '';
      if (hata) { toast(hata); return; }
      if (adim < sayfalar.length - 1) { adim++; kurulumCiz(); window.scrollTo(0, 0); return; }
      const ilDegisti = !profil || low(profil.il) !== low(s.il);
      profil = { ...s, puan: s.puan ? +s.puan : null, yas: s.yas ? +s.yas : null, ilce: String(s.ilce).trim() };
      if (yeniKisi) { const k = { id: 'k' + Date.now(), ad: yeniKisi.ad.trim(), profil, basvuru: {}, bilinen: [] }; kisiler.push(k); aktif = k.id; basvuru = {}; F = { ...F0, turler: [], ilceler: [], etiket: [] }; yeniKisi = null; }
      profilYaz(); taslak = null; sekme = 'uygun'; ufiltre = 'hepsi'; ciz(); window.scrollTo(0, 0);
      if (ilDegisti) yukle().then(bagliIlaniAc); else bagliIlaniAc();
    };
    if ($('#isEkleBtn')) $('#isEkleBtn').onclick = () => { const v = $('#isEkle').value.trim(); if (v && !s.isler.includes(v)) s.isler.push(v); kurulumCiz(); };
    if ($('#geri')) $('#geri').onclick = () => { adim--; kurulumCiz(); };
    if ($('#vazgec')) $('#vazgec').onclick = () => { taslak = null; yeniKisi = null; ciz(); };
  }

  // ---------- Listeler ----------
  const sonuclar = () => window.GuzelIsim.sonuclar(veri, ozel, profil, arama);
  const yerAd = i => i.ilce ? `${i.ilce}, ${i.il || ''}` : (i.il || 'Yer belirtilmemiş');
  const etiketSatiri = (i, n) => { const l = E.etiketler(i).slice(0, n); return l.length ? `<div class="et">${l.map(k => `<span>${E.ETIKET_AD[k]}</span>`).join('')}</div>` : ''; };
  const ucretEk = i => ((i.ucret && i.ucret.ek) || []).map(e => '+ ' + e).join(' ');
  function kart({ i, s }, nedenGoster) {
    const g = E.gun(i.sonBasvuru);
    const b = basvuru[i.id];
    const rozet = b ? `<span class="rozet notr">${esc(b.d)}</span>` : s.durum === 'uygun' ? '<span class="rozet">Uygun</span>' : s.durum === 'belki' ? '<span class="rozet uyari">Kontrol et</span>' : '';
    const kurum = i.sektor === 'ozel' ? `Özel sektör, ${esc((i.calisma || '').toLocaleLowerCase('tr-TR') || 'İŞKUR ilanı')}` : esc(bas(i.kurum));
    const sira = { x: 0, q: 1, ok: 2 };
    const nedenler = s.nedenler.filter(n => !/^Son başvuru/.test(n.t)).sort((a, b) => sira[a.k] - sira[b.k]).slice(0, 3);
    return `<div class="kart" data-id="${esc(i.id)}" role="button" tabindex="0">
      <div class="ust"><div style="flex:1"><h3>${esc(unvan(i.baslik))}</h3><div class="kurum">${kurum}</div></div>${rozet}</div>
      <div class="meta"><span class="${s.ilceAyni ? 'yakin' : ''}">${ic('pin')}${esc(yerAd(i))}</span>${i.kadroSayisi ? `<span>${ic('kisi')}${i.kadroSayisi} kişi</span>` : ''}${g != null ? `<span class="${g <= 3 ? 'acil' : ''}">${ic('saat')}${g <= 0 ? 'Bugün son gün' : g + ' gün kaldı'}</span>` : ''}</div>
      ${i.ucret ? `<div class="ucret">${ic('para')}<b>${esc(i.ucret.yazi)}</b>${ucretEk(i) ? `<span>${esc(ucretEk(i))}</span>` : ''}</div>` : ''}
      ${etiketSatiri(i, 3)}
      ${nedenGoster && nedenler.length ? `<ul class="neden">${nedenler.map(n => `<li class="${n.k}">${ic(n.k === 'ok' ? 'tik' : n.k === 'q' ? 'soru' : 'carpi')}<span>${esc(dil(n.t))}</span></li>`).join('')}</ul>` : ''}
    </div>`;
  }
  // Kurum adları büyük harfle geliyor: "MENEMEN BELEDİYESİ" -> "Menemen Belediyesi"
  // İŞKUR metinlerinin çoğu TAMAMEN BÜYÜK HARF: okunur cümle düzenine çevir
  function cumle(s) {
    s = String(s || '').replace(/\*{2,}/g, '').trim(); const h = s.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '');
    if (h.length < 20 || h.replace(/[^A-ZÇĞİÖŞÜ]/g, '').length / h.length < .6) return s;
    return s.toLocaleLowerCase('tr-TR').replace(/(^|[.!?:;•\n]\s*)([a-zçğıöşü])/g, (m, a, c) => a + c.toLocaleUpperCase('tr-TR')).replace(/(^|[^a-zçğıöşü])(sgk|cnc|işkur|avm|src|myk|kpss|osb|kdv|erp|sap)(?![a-zçğıöşü])/gi, (m, a, w) => a + w.toLocaleUpperCase('tr-TR'));
  }
  const unvan = s => String(s || '').replace(/(\S)\(/g, '$1 (').replace(/\)(?=[^\s)/,.])/g, ') ').replace(/\s+\)/g, ')');
  function bas(s) { if (!s) return ''; return s === s.toLocaleUpperCase('tr-TR') ? s.toLocaleLowerCase('tr-TR').replace(/(^|[\s(./-])(\S)/g, (m, a, c) => a + c.toLocaleUpperCase('tr-TR')).replace(/\b(Ve|İle|Ait)\b/g, w => w.toLocaleLowerCase('tr-TR')) : s; }
  function ust(baslik, alt) {
    const t = veri.guncelleme ? new Date(veri.guncelleme).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
    return `<div class="bar">${LOGO}<div><h1>${baslik}</h1><div class="alt">${alt || (t ? 'Son güncelleme ' + t : '')}</div></div><button class="kisi" id="kisiAc" aria-label="Kimin için arandığını değiştir">${ic('profil')}<span>${ben() ? 'Ben' : esc(aktifKisi().ad)}</span></button></div>`;
  }
  function aramaKutusu() {
    const kayitli = profil.isler || [];
    const n = aktifFiltre();
    return `<div class="ara-satir"><div class="ara">${ic('ara')}<input type="search" id="ara" placeholder="İş ara, örneğin kasiyer" value="${esc(arama)}" autocomplete="off" enterkeyhint="search" aria-label="İş ara"><div class="oneri" id="oneri"></div></div><button class="fbtn${n ? ' on' : ''}" id="filtreAc" aria-label="Filtrele">${ic('filtre')}<span>Filtrele</span>${n ? `<b>${n}</b>` : ''}</button></div>${filtreCipleri()}
      ${arama ? `<div class="filtre"><button class="chip on" id="araSil">${esc(arama)} ${ic('carpi')}</button>${kayitli.includes(arama) ? '' : `<button class="chip" id="araKaydet">${ic('yildiz')}Aradığım işlere ekle</button>`}</div>`
      : kayitli.length && sekme === 'uygun' ? `<div class="filtre"><span class="etk">Aradığın işler</span>${kayitli.map(x => `<button class="chip${hepsiniGoster ? '' : ' on'}" data-sil="${esc(x)}" aria-label="${esc(x)} kaldır">${esc(x)} ${ic('carpi')}</button>`).join('')}<button class="chip${hepsiniGoster ? ' on' : ''}" id="hepsini">${hepsiniGoster ? 'Yalnızca bunlar' : 'Tüm işleri göster'}</button></div>` : ''}`;
  }
  function aramaBagla(tum) {
    const inp = $('#ara'); if (!inp) return;
    const kutu = $('#oneri');
    const goster = () => {
      const o = A.oneriler(tum, inp.value);
      kutu.innerHTML = o.map(x => `<button data-o="${esc(x.t)}">${ic(x.grup ? 'ara' : 'liste')}<span>${esc(x.t)}</span>${x.c ? `<em>${x.c} ilan</em>` : ''}</button>`).join('');
      kutu.classList.toggle('on', !!o.length && document.activeElement === inp);
    };
    inp.addEventListener('input', goster); inp.addEventListener('focus', goster);
    inp.addEventListener('blur', () => setTimeout(() => kutu.classList.remove('on'), 150));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { arama = inp.value.trim(); inp.blur(); ciz(); } });
    kutu.addEventListener('mousedown', e => { const b = e.target.closest('[data-o]'); if (b) { e.preventDefault(); arama = b.dataset.o; ciz(); } });
    if ($('#araSil')) $('#araSil').onclick = () => { arama = ''; ciz(); };
    if ($('#araKaydet')) $('#araKaydet').onclick = () => { profil.isler = [...(profil.isler || []), arama]; profilYaz(); arama = ''; hepsiniGoster = false; toast('Aradığın işlere eklendi'); sekme = 'uygun'; ciz(); };
    document.querySelectorAll('[data-sil]').forEach(b => b.onclick = () => { profil.isler = profil.isler.filter(x => x !== b.dataset.sil); profilYaz(); ciz(); });
    if ($('#hepsini')) $('#hepsini').onclick = () => { hepsiniGoster = !hepsiniGoster; ciz(); };
  }
  let yeniSurum = null;
  fetch('indir/surum.json?t=' + Math.floor(Date.now() / 36e5)).then(r => r.json()).then(s => { yeniSurum = s; if (!taslak && !$('#sheet').classList.contains('on')) ciz(); }).catch(() => {});
  const uygulamaIcinde = () => !!window.GuzelIsimApp;
  // Uygulama içindeyse ve sitede daha yeni APK varsa güncelleme kartı
  function uygulamaKarti() {
    if (!yeniSurum || !uygulamaIcinde()) return '';
    let k = 0; try { k = window.GuzelIsimApp.surum(); } catch {}
    return k < yeniSurum.kod ? `<a class="kart duyuru" href="${esc(yeniSurum.apk)}" style="margin-top:12px"><div class="ust"><div style="flex:1"><h3>Yeni sürüm hazır (${esc(yeniSurum.surum)})</h3><div class="kurum">${esc(yeniSurum.notlar || '')}</div></div><span class="rozet">Güncelle</span></div></a>` : '';
  }
  // ---------- Kişi değiştirme ----------
  function kisiPaneli() {
    const kok = document.createElement('div'); kok.className = 'panel-zemin';
    const satir = (id, ad, p) => `<button class="kisi-satir${aktif === id ? ' on' : ''}" data-kisi="${id}">${ic('profil')}<span><b>${esc(ad)}</b><span>${p ? esc([E.SEV_AD[p.egitim], p.yas ? p.yas + ' yaş' : '', p.ilce || p.il].filter(Boolean).join(', ')) : ''}</span></span>${aktif === id ? ic('tik') : ''}</button>`;
    kok.innerHTML = `<div class="panel" role="dialog" aria-label="Kimin için"><div class="panel-bas"><b>Kimin için bakıyorsun?</b><button class="geri" id="kKapat" aria-label="Kapat">${ic('carpi')}</button></div>
      <div class="panel-govde">${satir('ben', 'Ben', store.get('profil', null))}${kisiler.map(k => satir(k.id, k.ad, k.profil)).join('')}</div>
      <div class="panel-alt"><button class="btn" id="kEkle">Yakınım için ekle</button></div></div>`;
    const kapat = () => kok.remove();
    kok.addEventListener('click', e => {
      if (e.target === kok || e.target.closest('#kKapat')) return kapat();
      const b = e.target.closest('[data-kisi]'); if (b) { kapat(); if (b.dataset.kisi !== aktif) kisiSec(b.dataset.kisi); return; }
      if (e.target.closest('#kEkle')) { kapat(); kurulum(true, true); window.scrollTo(0, 0); }
    });
    document.body.appendChild(kok);
  }
  // ---------- Filtreler ----------
  const SIRALA = [['onerilen', 'Önerilen'], ['yeni', 'En yeni'], ['son', 'Son başvurusu yakın'], ['kisi', 'En çok kişi alan'], ['ucret', 'Ücreti yüksek olan']];
  const SURE = [['3', '3 gün içinde bitenler'], ['7', 'Bu hafta bitenler'], ['14', '2 hafta içinde bitenler']];
  const aktifFiltre = () => F.turler.length + F.ilceler.length + F.etiket.length + (F.calisma ? 1 : 0) + (F.sure ? 1 : 0) + (F.sadeceUygun ? 1 : 0) + (F.ucret ? 1 : 0) + (F.sirala !== 'onerilen' ? 1 : 0);
  function filtreUygula(l, f = F) {
    return l.filter(({ i, s }) => {
      if (f.turler.length && !f.turler.includes(E.kategori(i))) return false;
      if (f.ilceler.length && !f.ilceler.some(c => low(c) === low(i.ilce))) return false;
      if (f.calisma === 'tam' && /kısmi/i.test(i.calisma || '')) return false;
      if (f.calisma === 'kismi' && !/kısmi/i.test(i.calisma || '')) return false;
      if (f.sure) { const g = E.gun(i.sonBasvuru); if (g == null || g > +f.sure) return false; }
      if (f.etiket.length) { const e = E.etiketler(i); if (!f.etiket.every(k => e.includes(k))) return false; }
      if (f.ucret && !i.ucret) return false;
      if (f.sadeceUygun && s.durum !== 'uygun') return false;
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
    if (F.sadeceUygun) c.push(['uygun', 'Yalnızca uygunlar']);
    if (!c.length) return '';
    return `<div class="filtre">${c.map(([k, a]) => `<button class="chip on" data-fkaldir="${esc(k)}">${esc(a)} ${ic('carpi')}</button>`).join('')}<button class="chip" id="filtreTemizle">Temizle</button></div>`;
  }
  function filtreKaldir(k) {
    if (k === 'sirala') F.sirala = 'onerilen';
    else if (k.startsWith('tur:')) F.turler = F.turler.filter(x => x !== k.slice(4));
    else if (k.startsWith('ilce:')) F.ilceler = F.ilceler.filter(x => x !== k.slice(5));
    else if (k.startsWith('et:')) F.etiket = F.etiket.filter(x => x !== k.slice(3));
    else if (k === 'calisma') F.calisma = '';
    else if (k === 'sure') F.sure = '';
    else if (k === 'ucret') F.ucret = false;
    else if (k === 'uygun') F.sadeceUygun = false;
    store.set('filtreler', F); ciz();
  }
  // Filtre paneli: seçimler anında sayılır, "N ilanı göster" ile uygulanır
  let havuz = [];
  function filtrePaneli() {
    let T = JSON.parse(JSON.stringify(F));
    const kok = document.createElement('div'); kok.className = 'panel-zemin';
    const kats = [...new Set(havuz.map(x => E.kategori(x.i)))];
    const ilceSay = {}; havuz.forEach(({ i }) => { if (i.ilce) ilceSay[i.ilce] = (ilceSay[i.ilce] || 0) + 1; });
    const ilceler = Object.entries(ilceSay).sort((a, b) => b[1] - a[1]);
    const etSay = {}; havuz.forEach(({ i }) => E.etiketler(i).forEach(k => etSay[k] = (etSay[k] || 0) + 1));
    const ets = Object.keys(E.ETIKET_AD).filter(k => etSay[k]);
    const ucSay = havuz.filter(x => x.i.ucret).length;
    let tumIlce = false;
    const secim = (ad, deger, secili, veri) => `<button class="opt${secili ? ' on' : ''}" ${veri}="${esc(deger)}">${esc(ad)}</button>`;
    const kisa = () => {
      const say = filtreUygula(havuz, T).length;
      kok.innerHTML = `<div class="panel" role="dialog" aria-label="Filtrele">
        <div class="panel-bas"><b>Filtrele ve sırala</b><button class="geri" id="pKapat" aria-label="Kapat">${ic('carpi')}</button></div>
        <div class="panel-govde">
          <div class="alan"><span class="etiket">Sıralama</span><div class="secenek">${SIRALA.map(([k, a]) => secim(a, k, T.sirala === k, 'data-ps')).join('')}</div></div>
          <div class="alan"><span class="etiket">İlan türü</span><div class="secenek">${kats.map(k => secim(TUR[k] || k, k, T.turler.includes(k), 'data-pt')).join('')}</div></div>
          ${ilceler.length > 1 ? `<div class="alan"><span class="etiket">İlçe</span><div class="secenek">${(tumIlce ? ilceler : ilceler.slice(0, 12)).map(([k, n]) => secim(`${k} (${n})`, k, T.ilceler.includes(k), 'data-pi')).join('')}${ilceler.length > 12 && !tumIlce ? '<button class="opt" id="pTumIlce">Tümünü göster</button>' : ''}</div></div>` : ''}
          ${ucSay ? `<div class="alan"><span class="etiket">Ücret</span><div class="secenek">${secim(`Ücreti yazan ilanlar (${ucSay})`, '1', T.ucret, 'data-pm')}</div><small>İlanların çoğu ücreti yazmıyor, görüşmede söylüyor.</small></div>` : ''}
          <div class="alan"><span class="etiket">Son başvuru</span><div class="secenek">${SURE.map(([k, a]) => secim(a, k, T.sure === k, 'data-pu')).join('')}</div></div>
          ${ets.length ? `<div class="alan"><span class="etiket">Çalışma koşulları</span><div class="secenek">${ets.map(k => secim(`${E.ETIKET_AD[k]} (${etSay[k]})`, k, T.etiket.includes(k), 'data-pe')).join('')}</div><small>Özel sektör ilanlarının yalnızca bir kısmı bunları yazıyor; yazmayan ilanlar gizlenir.</small></div>` : ''}
          <div class="alan"><span class="etiket">Çalışma şekli</span><div class="secenek">${secim('Tam zamanlı', 'tam', T.calisma === 'tam', 'data-pc')}${secim('Kısmi zamanlı', 'kismi', T.calisma === 'kismi', 'data-pc')}</div><small>Kamu ilanları tam zamanlı sayılır.</small></div>
          ${sekme === 'uygun' ? `<div class="alan"><span class="etiket">Uygunluk</span><div class="secenek">${secim('Yalnızca tam uygun olanlar', '1', T.sadeceUygun, 'data-pg')}</div><small>“Kontrol et” denen ilanları gizler.</small></div>` : ''}
        </div>
        <div class="panel-alt"><button class="btn ikinci" id="pSifirla">Temizle</button><button class="btn" id="pUygula">${say} ilanı göster</button></div></div>`;
      const tik = (sel, f) => kok.querySelectorAll(sel).forEach(b => b.onclick = () => { f(b); kisa(); });
      const ac_kapa = (a, v) => a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v);
      tik('[data-ps]', b => T.sirala = b.dataset.ps);
      tik('[data-pt]', b => ac_kapa(T.turler, b.dataset.pt));
      tik('[data-pi]', b => ac_kapa(T.ilceler, b.dataset.pi));
      tik('[data-pe]', b => ac_kapa(T.etiket, b.dataset.pe));
      tik('[data-pu]', b => T.sure = T.sure === b.dataset.pu ? '' : b.dataset.pu);
      tik('[data-pc]', b => T.calisma = T.calisma === b.dataset.pc ? '' : b.dataset.pc);
      tik('[data-pm]', () => T.ucret = !T.ucret);
      tik('[data-pg]', () => T.sadeceUygun = !T.sadeceUygun);
      if (kok.querySelector('#pTumIlce')) kok.querySelector('#pTumIlce').onclick = () => { tumIlce = true; kisa(); };
      kok.querySelector('#pSifirla').onclick = () => { T = JSON.parse(JSON.stringify(F0)); kisa(); };
      kok.querySelector('#pKapat').onclick = kapat;
      kok.querySelector('#pUygula').onclick = () => { F = T; store.set('filtreler', F); kapat(); ciz(); window.scrollTo(0, 0); };
    };
    const kapat = () => kok.remove();
    kok.addEventListener('click', e => { if (e.target === kok) kapat(); });
    document.body.appendChild(kok); kisa();
  }

  // Kamu ilanlarının yeri: sadece ilim / tüm Türkiye (sayılarıyla)
  function kamuCipleri() {
    const kat = profil.kategoriler.filter(k => ['memur', 'sozlesmeli', 'isci', 'typ'].includes(k));
    if (!kat.length) return '';
    const acik = (veri.ilanlar || []).filter(i => i.sektor !== 'ozel' && kat.includes(E.kategori(i)) && (i.sonBasvuru == null || E.gun(i.sonBasvuru) >= 0) && E.eslestir(i, profil).durum !== 'degil');
    const ilde = acik.filter(i => window.GuzelIsim.kamuYerTutar(i, { ...profil, kamuKapsam: 'il' })).length;
    const k = profil.kamuKapsam || 'il';
    return `<div class="filtre"><span class="etk">Kamu ilanları</span>${[['il', `${profil.il} ${ilde}`], ['turkiye', `Tüm Türkiye ${acik.length}`]].map(([v, a]) => `<button class="chip${k === v ? ' on' : ''}" data-kamu="${v}">${esc(a)}</button>`).join('')}</div>`;
  }
  // Özel sektör mesafesini liste üstünden tek dokunuşla değiştir
  function mesafeCipleri() {
    if (!profil.kategoriler.includes('ozel') || !profil.ilce) return '';
    const k = profil.ozelKapsam || 'yakin';
    return `<div class="filtre"><span class="etk">Özel sektör</span>${[['ilce', profil.ilce], ['yakin', 'Yakını dahil'], ['il', 'Tüm ' + profil.il]].map(([v, a]) => `<button class="chip${k === v ? ' on' : ''}" data-kapsam="${v}">${esc(a)}</button>`).join('')}</div>`;
  }
  function duyuruKartlari() {
    const tip = { tercih: 'Tercih dönemi', sonuc: 'Sonuçlar açıklandı', sinav: 'Sınav başvurusu' };
    // ÖSYM sitesi otomatik okumaya izin vermiyor: yeni duyuru yoksa kullanıcıyı açıkça ÖSYM'ye yönlendir
    const taze = window.GuzelIsim.duyurular(veri, profil).slice(0, 2);
    if (!taze.length) return profil.puan && profil.kategoriler.includes('kpss') ? `<a class="kart duyuru" href="https://www.osym.gov.tr/" target="_blank" rel="noopener"><div class="ust"><div style="flex:1"><h3>KPSS tercihini ÖSYM'den takip et</h3><div class="kurum">Tercih dönemlerini otomatik takip edemiyorum, buradan bildirim gelmez.</div></div>${ic('dis')}</div></a>` : '';
    return taze.map(d => `<a class="kart duyuru" href="${esc(d.url)}" target="_blank" rel="noopener"><div class="ust"><div style="flex:1"><h3>${esc(d.baslik)}</h3><div class="kurum">ÖSYM${d.yayim ? ', ' + esc(E.tarih(d.yayim)) : ''}</div></div><span class="rozet">${tip[d.tip] || 'Duyuru'}</span></div></a>`).join('');
  }
  // Şartları açıkça tutan ilanlar önce: cinsiyet/yaş açıkça uyan, kendi ilçesinde, il içinde
  const onPuan = ({ i, s }) => s.nedenler.filter(n => n.k === 'ok').length + (s.ilceAyni ? 2 : 0) + (s.yakin ? 1 : 0)
    + ((i.kadrolar || []).some(k => profil.cinsiyet && k.cinsiyet === profil.cinsiyet) ? 2 : 0) + (i.yasUst ? 1 : 0);
  const sektor = x => x.i.sektor === 'ozel' ? 'ozel' : 'kamu';
  function bolumler(liste, aktif) {
    const say = { kamu: 0, ozel: 0 }; liste.forEach(x => say[sektor(x)]++);
    if ((!say.kamu || !say.ozel) && aktif === 'hepsi') return '';
    return `<div class="bolum" role="tablist">${[['hepsi', 'Tümü', liste.length], ['kamu', 'Kamu', say.kamu], ['ozel', 'Özel', say.ozel]].map(([k, a, n]) => `<button role="tab" aria-selected="${aktif === k}" class="${aktif === k ? 'on' : ''}" data-u="${k}">${a}<em>${n}</em></button>`).join('')}</div>`;
  }
  const bosDurum = (b, m) => `<div class="bos"><b>${b}</b>${m}</div>`;
  function ciz() {
    if (!profil) return kurulum(true);
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === sekme));
    $('#nav').hidden = false;
    $('#nav [data-t=uygun] span').textContent = D('Sana uygun', 'Ona uygun');
    const hepsi = sonuclar();
    let h = '';
    if (sekme === 'uygun') {
      const isler = !arama && !hepsiniGoster ? profil.isler || [] : [];
      havuz = hepsi.filter(x => x.s.durum !== 'degil' && A.herhangi(x.i, isler));
      const tumu = sirala(filtreUygula(havuz)
        .sort((a, b) => (a.s.durum === 'uygun' ? 0 : 1) - (b.s.durum === 'uygun' ? 0 : 1) || onPuan(b) - onPuan(a) || (a.i.sonBasvuru || '9').localeCompare(b.i.sonBasvuru || '9')));
      const liste = ufiltre === 'hepsi' ? tumu : tumu.filter(x => sektor(x) === ufiltre);
      const tam = liste.filter(x => x.s.durum === 'uygun').length;
      h = ust(ben() ? 'Sana uygun' : esc(aktifKisi().ad) + ' için') + uygulamaKarti()
        + `<div class="ozet"><div class="ilk"><b>${tam}</b>uygun ilan</div><div><b>${liste.length - tam}</b>kontrol edilecek</div><div><b>${hepsi.length}</b>açık ilan</div></div>`
        + aramaKutusu() + kamuCipleri() + mesafeCipleri() + bolumler(tumu, ufiltre)
        + `<div class="liste">${arama ? '' : duyuruKartlari()}${liste.length ? liste.map(x => kart(x, true)).join('') : arama
          ? bosDurum(`“${esc(arama)}” için uygun ilan bulunamadı`, 'Tüm ilanlar sekmesinde şartlarını tutmayan ilanlar da listelenir.')
          : ufiltre === 'kamu' && (profil.kamuKapsam || 'il') === 'il' ? bosDurum(`${esc(profil.il)}'de şu an ${D('sana uygun', 'ona uygun')} kamu ilanı yok`, 'Yukarıdan “Tüm Türkiye”yi seçersen ikamet şartı olmayan diğer şehirlerdeki ilanları da görürsün.')
          : aktifFiltre() ? bosDurum('Bu filtrelerle ilan yok', 'Filtreleri gevşetmeyi ya da temizlemeyi dene.')
          : bosDurum('Şu an şartlara uyan açık ilan yok', 'İlanlar günde dört kez güncellenir. Profil\'den kategori ekleyebilir ya da özel sektör mesafesini genişletebilirsin.')}</div>`;
    } else if (sekme === 'tum') {
      havuz = hepsi;
      const f = sirala(filtreUygula(hepsi));
      h = ust('Tüm ilanlar', `${f.length} / ${hepsi.length} açık ilan`) + aramaKutusu() + kamuCipleri() + mesafeCipleri()
        + `<div class="liste">${f.length ? f.map(x => kart(x, false)).join('') : bosDurum('Bu filtrelerle ilan yok', 'Filtreleri gevşetmeyi ya da temizlemeyi dene.')}</div>`;
    } else if (sekme === 'basvuru') {
      const ids = Object.keys(basvuru).sort((a, b) => basvuru[b].z - basvuru[a].z);
      const bul = id => [...(veri.ilanlar || []), ...(ozel.ilanlar || [])].find(i => i.id === id) || basvuru[id].ilan;
      h = ust('Takip', ids.length ? ids.length + ' ilan takipte' : 'Başvurularını buradan izle') + `<div class="liste">${ids.length ? ids.map(id => {
        const i = bul(id); return i ? kart({ i, s: E.eslestir(i, profil) }, false) : '';
      }).join('') : bosDurum('Henüz takip ettiğin ilan yok', 'Bir ilanı açıp durumunu “Kaydettim” ya da “Başvurdum” olarak işaretlediğinde burada görünür.')}</div>`;
    } else {
      const p = profil;
      const satir = (a, b) => `<div class="satir"><dt>${a}</dt><dd>${b}</dd></div>`;
      h = ust(ben() ? 'Profil' : esc(aktifKisi().ad), 'Bilgiler yalnızca bu cihazda saklanır')
        + `<div class="blok"><dl>${satir('Öğrenim', E.SEV_AD[p.egitim] + (p.egitim >= 3 && p.bolum ? ', ' + esc(p.bolum) : ''))}${satir('KPSS', p.puan ? `${p.puanTuru}, ${p.puan} puan` : 'Girilmedi')}${satir(D('Yaşadığın yer', 'Yaşadığı yer'), esc(p.ilce ? p.ilce + ', ' + p.il : p.il))}
          ${satir('Cinsiyet', p.cinsiyet === 'kadin' ? 'Kadın' : p.cinsiyet === 'erkek' ? 'Erkek' : 'Belirtilmedi')}${satir('Yaş', p.yas || 'Belirtilmedi')}${satir('Sürücü belgesi', p.ehliyet === 'var' ? 'Var' : p.ehliyet === 'yok' ? 'Yok' : 'Belirtilmedi')}
          ${p.ozelDurum.length ? satir('Özel durum', esc(p.ozelDurum.join(', '))) : ''}</dl></div>
        <div class="blok"><dl>${satir('Gösterilenler', KATEGORI.filter(x => p.kategoriler.includes(x.k)).map(x => esc(x.ad)).join(', ') || 'Hiçbiri')}
          ${satir('Kamu ilanları', (p.kamuKapsam || 'il') === 'il' ? 'Sadece ' + esc(p.il) : 'Tüm Türkiye')}
          ${p.kategoriler.includes('ozel') ? satir('Özel sektör', p.ozelKapsam === 'ilce' ? D('Yalnızca ilçem', 'Yalnızca ilçesi') : p.ozelKapsam === 'yakin' ? D('İlçem ve yakını', 'İlçesi ve yakını') : 'Tüm il') : ''}
          ${satir(D('Aradığın işler', 'Aradığı işler'), (p.isler || []).length ? esc(p.isler.join(', ')) : 'Tümü')}</dl></div>
        <button class="btn ikinci" id="duzenle">${D('Bilgilerimi düzenle', 'Bilgilerini düzenle')}</button>
        ${ben() ? '' : `<button class="btn ikinci" id="kisiSil">Bu kişiyi sil</button>`}
        <div class="bolum-baslik">Yakınım için ara</div>
        <div class="blok"><p style="padding-top:12px">Annen, kardeşin ya da arkadaşın için ayrı bir liste aç. Ona uyan ilanları gör, WhatsApp'tan gönder.${uygulamaIcinde() && kisiler.length ? ' Yeni ilan çıkınca onun için de bildirim gelir.' : ''}${kisiler.some(k => low(k.profil.il) !== low(store.get('profil', {}).il)) ? ' Başka ilde oturanlar için bildirim yalnızca kamu ilanlarında çalışır.' : ''}</p></div>
        <button class="btn ikinci" id="kisiEkle">${ic('profil')}${kisiler.length ? 'Kişi değiştir ya da ekle' : 'Yakınım için ekle'}</button>
        <div class="bolum-baslik">Android uygulaması</div>
        <div class="blok">${uygulamaIcinde()
          ? `<p style="padding-top:12px">Bildirimler açık. Uygulama birkaç saatte bir yeni ilanları kontrol eder ve sana uygun yeni bir ilan çıktığında bildirim gönderir. “Kaydettim” dediğin ilanın bitmesine 2 gün kala da hatırlatır.</p>`
          : `<p style="padding-top:12px">Yeni uygun ilan çıktığında bildirim almak için uygulamayı Android telefonuna kur. Play Store dışından indirildiği için telefon kurulumda bir kez onay ister.</p>`}</div>
        ${uygulamaIcinde() ? '' : `<a class="btn" href="indir/guzel-isim.apk" download="guzel-isim.apk">${ic('indir')}Android uygulamasını indir</a>`}
        <div class="bolum-baslik">Kaynaklar</div>
        <div class="blok"><dl>${satir('ilan.gov.tr', 'Kamu personel alımları')}${satir('İŞKUR', `Kamu işçi ilanları ve ${esc((veri.ozelIller || []).map(x => x.il).join(', ') || 'seçili iller')} özel sektör ilanları`)}${satir('İŞKUR TYP', 'Toplum Yararına Program başvuruları')}</dl></div>
        <p class="dipnot">İlanlar günde dört kez resmi kaynaklardan okunur. Kamu ilanlarının özetleri yapay zekâ ile çıkarılır ve hatalı olabilir; başvurmadan önce resmi ilan metnini oku. Başvurular ilgili kurumun sitesinden yapılır. <a href="../guzel-isim/gizlilik.html" target="_blank" rel="noopener" style="color:inherit">Gizlilik politikası</a></p>
        <p class="dipnot">Güzel İşim bir <a href="https://raintigerstudio.com" target="_blank" rel="noopener" style="color:inherit">Raintiger Studio</a> uygulamasıdır. Geliştiren: Baran Kaplan. Öneri ve hata için <a href="mailto:raintigerstudio@gmail.com?subject=Güzel İşim" style="color:inherit">raintigerstudio@gmail.com</a></p>`;
    }
    $('#app').innerHTML = `<div class="wrap">${h}</div>`;
    document.querySelectorAll('.kart[data-id]').forEach(c => { c.onclick = () => ac(c.dataset.id); c.onkeydown = e => { if (e.key === 'Enter') ac(c.dataset.id); }; });
    document.querySelectorAll('.chip[data-f]').forEach(c => c.onclick = () => { filtre = c.dataset.f; ciz(); });
    document.querySelectorAll('[data-u]').forEach(c => c.onclick = () => { ufiltre = c.dataset.u; ciz(); });
    $('#kisiAc').onclick = kisiPaneli;
    if ($('#kisiEkle')) $('#kisiEkle').onclick = () => kisiler.length ? kisiPaneli() : (kurulum(true, true), window.scrollTo(0, 0));
    if ($('#kisiSil')) $('#kisiSil').onclick = e => {
      if (!e.currentTarget.dataset.emin) { e.currentTarget.dataset.emin = 1; e.currentTarget.textContent = 'Silmek için bir daha dokun'; return; }
      const ad = aktifKisi().ad; kisiler = kisiler.filter(k => k.id !== aktif); store.set('kisiler', kisiler); sekme = 'uygun'; kisiSec('ben'); toast(ad + ' silindi');
    };
    if ($('#duzenle')) $('#duzenle').onclick = () => kurulum(false);
    if ($('#filtreAc')) $('#filtreAc').onclick = filtrePaneli;
    if ($('#filtreTemizle')) $('#filtreTemizle').onclick = () => { F = { ...F0, turler: [], ilceler: [], etiket: [] }; store.set('filtreler', F); ciz(); };
    document.querySelectorAll('[data-fkaldir]').forEach(b => b.onclick = () => filtreKaldir(b.dataset.fkaldir));
    document.querySelectorAll('[data-kamu]').forEach(b => b.onclick = () => { profil.kamuKapsam = b.dataset.kamu; profilYaz(); ciz(); });
    document.querySelectorAll('[data-kapsam]').forEach(b => b.onclick = () => { profil.ozelKapsam = b.dataset.kapsam; profilYaz(); ciz(); });
    aramaBagla(hepsi.map(x => x.i));
  }

  // ---------- Detay ----------
  function detay(id) {
    const i = [...(veri.ilanlar || []), ...(ozel.ilanlar || []), ...ekstra].find(x => x.id === id) || basvuru[id]?.ilan; if (!i) return;
    const s = E.eslestir(i, profil), b = basvuru[id];
    const iskur = i.kaynak === 'İŞKUR';
    const g = E.gun(i.sonBasvuru);
    const satir = (a, v) => v ? `<div class="satir"><dt>${a}</dt><dd>${v}</dd></div>` : '';
    const sh = $('#sheet');
    sh.innerHTML = `<div class="wrap">
      <div class="bar"><button class="geri" id="kapat" aria-label="Geri">${ic('geri')}</button><div><h1>İlan ayrıntısı</h1></div></div>
      <div class="baslik"><div class="kurum">${i.sektor === 'ozel' ? 'Özel sektör' : esc(bas(i.kurum))}</div><h2>${esc(unvan(i.baslik))}</h2></div>
      <div class="blok"><h3>${s.durum === 'uygun' ? D('Neden sana uygun', 'Neden ona uygun') : s.durum === 'belki' ? 'Kontrol edilecekler' : 'Neden uygun değil'}</h3>
        <ul class="neden">${s.nedenler.map(n => `<li class="${n.k}">${ic(n.k === 'ok' ? 'tik' : n.k === 'q' ? 'soru' : 'carpi')}<span>${esc(dil(n.t))}</span></li>`).join('')}</ul></div>
      <div class="blok"><dl>
        ${satir('Tür', esc(TUR[E.kategori(i)] || 'Diğer'))}
        ${satir('Çalışma yeri', esc(yerAd(i)))}
        ${satir('Ücret', i.ucret ? `<b>${esc(i.ucret.yazi)}</b>${ucretEk(i) ? ' ' + esc(ucretEk(i)) : ''}` : i.sektor === 'ozel' && !i.eksik ? 'İlanda yazmıyor, görüşmede sor' : '')}
        ${satir('Çalışma şekli', esc(i.calisma || ''))}
        ${satir('Son başvuru', i.sonBasvuru ? `${esc(E.tarih(i.sonBasvuru))}${g != null ? ` (${g <= 0 ? 'bugün' : g + ' gün kaldı'})` : ''}` : '')}
        ${satir('Başvuru yeri', esc(i.basvuruYolu || ''))}
        ${satir('İşveren', i.sektor === 'ozel' ? 'İŞKUR\'a giriş yapınca görünür' : '')}
      </dl></div>
      ${E.etiketler(i).length ? `<div class="blok"><h3>İlanda yazan çalışma koşulları</h3><div class="et buyuk">${E.etiketler(i).map(k => `<span>${E.ETIKET_AD[k]}</span>`).join('')}</div><p class="kucuk">İlan metninden okundu, görüşmede bir daha sor.</p></div>` : ''}
      ${String(i.ozet || '').trim().length > 3 ? `<div class="blok"><h3>${i.sektor === 'ozel' ? 'İlan metninden' : 'İlan özeti'}</h3><p>${esc(cumle(i.ozet))}</p></div>` : ''}
      <div class="blok"><h3>${i.sektor === 'ozel' ? 'Pozisyon' : 'Kadrolar'}</h3><div style="height:8px"></div>${s.kadrolar.map(k => `<div class="kadro"><b>${esc(unvan(k.unvan))}</b>${k.sayi ? `, ${k.sayi} kişi` : ''}
        <div class="m">${k.ogrenimMin ? sevAd(k.ogrenimMin) + (k.ogrenimMax && k.ogrenimMax !== k.ogrenimMin ? ' ile ' + sevAd(k.ogrenimMax).toLocaleLowerCase('tr-TR') + ' arası' : ' ve üstü') : 'Öğrenim şartı okunamadı'}${k.bolum ? `, ${esc(k.bolum)}` : ''}${k.cinsiyet && k.cinsiyet !== 'farketmez' ? `, yalnızca ${k.cinsiyet === 'kadin' ? 'kadın' : 'erkek'}` : ''}
        ${k.sonuc[0] === 'ok' ? `<br><span class="ok">${D('Sana uygun', 'Ona uygun')}</span>` : k.sonuc[0] === 'x' ? `<br><span class="x">${esc(k.sonuc[1])}</span>` : ''}</div></div>`).join('') || '<div class="kadro"><div class="m">Kadro bilgisi okunamadı</div></div>'}
        ${i.nitelik ? `<div class="kadro"><b>Aranan nitelikler</b><div class="m">${esc(cumle(i.nitelik))}</div></div>` : ''}</div>
      <div class="blok"><h3>${D('Başvuru durumun', 'Başvuru durumu')}</h3><div class="takip">${DURUMLAR.map(d => `<button class="opt${b && b.d === d ? ' on' : ''}" data-d="${d}">${d}</button>`).join('')}</div></div>
      <a class="btn" href="${esc(i.url)}" target="_blank" rel="noopener">${iskur ? 'İlanı İŞKUR\'da aç' : 'Resmi ilanı aç'} ${ic('dis')}</a>
      ${i.iskurUrl ? `<a class="btn ikinci" href="${esc(i.iskurUrl)}" target="_blank" rel="noopener">İŞKUR başvuru sayfası ${ic('dis')}</a>` : ''}
      <button class="btn ikinci" id="paylas">${ic('paylas')}Paylaş</button>
      <p class="dipnot"><a href="mailto:raintigerstudio@gmail.com?subject=${encodeURIComponent('Güzel İşim: hatalı ilan ' + (i.ilanNo || i.id))}&body=${encodeURIComponent('İlan: ' + i.baslik + '\n' + i.url + '\n\nYanlış olan: ')}" style="color:inherit">Bu ilanda hata mı var? Bildir</a></p>
      <p class="dipnot">Kaynak: ${esc(i.kaynak || 'ilan.gov.tr')}, ilan numarası ${esc(i.ilanNo || 'yok')}${i.yayim ? `, yayım tarihi ${esc(E.tarih(i.yayim))}` : ''}. ${iskur ? 'İŞKUR\'da başvuru için e-Devlet ile giriş yapman gerekir.' : 'Özet yapay zekâ ile çıkarılmıştır; resmi ilan metni esastır.'}</p>
    </div>`;
    sh.classList.add('on');
    $('#kapat').onclick = () => history.back();
    sh.querySelectorAll('[data-d]').forEach(x => x.onclick = () => {
      const b = basvuru[id];
      if (b && b.d === x.dataset.d) delete basvuru[id];
      else basvuru[id] = { d: x.dataset.d, z: Date.now(), ilan: i };
      basvuruYaz();
      const y = sh.scrollTop; detay(id); sh.scrollTop = y;
      const g = basvuru[id] && basvuru[id].d === 'Kaydettim' && E.gun(i.sonBasvuru);
      toast(!basvuru[id] ? 'Takipten çıkarıldı' : uygulamaIcinde() && g > 2 ? 'Kaydedildi, bitmeden 2 gün önce hatırlatacağım' : 'Takip listesine eklendi');
    });
    $('#paylas').onclick = async () => {
      const link = `https://barankaplan35.github.io/ilan/#i=${encodeURIComponent(i.id)}`;
      const metin = `${i.baslik}\n${yerAd(i)}${i.sonBasvuru ? ', son başvuru ' + E.tarih(i.sonBasvuru) : ''}\nGüzel İşim'de aç: ${link}`;
      let cv = null;
      try { cv = await window.IlanKarti.ciz(i); } catch {}
      try {
        if (window.GuzelIsimApp && window.GuzelIsimApp.paylasGorsel && cv) { window.GuzelIsimApp.paylasGorsel(cv.toDataURL('image/png').split(',')[1], metin); return; }
        if (window.GuzelIsimApp && window.GuzelIsimApp.paylas) { window.GuzelIsimApp.paylas(metin); return; }
        const blob = cv && await new Promise(r => cv.toBlob(r, 'image/png'));
        const dosya = blob && new File([blob], 'guzel-isim.png', { type: 'image/png' });
        if (dosya && navigator.canShare && navigator.canShare({ files: [dosya] })) { await navigator.share({ files: [dosya], text: metin, title: i.baslik }); return; }
        if (navigator.share) { await navigator.share({ title: i.baslik, text: metin }); return; }
        if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'guzel-isim.png'; a.click(); }
        await navigator.clipboard.writeText(metin); toast('Kart indirildi, bağlantı kopyalandı');
      } catch {}
    };
  }
  // Paylaşılan bağlantı (#i=<ilan id>) ile gelindiyse o ilanı aç; profil yoksa önce kurulum
  let bekleyen = null;
  const hashIlan = () => { const m = location.hash.match(/^#i=(.+)$/); return m ? decodeURIComponent(m[1]) : null; };
  async function bagliIlaniAc() {
    const id = bekleyen || hashIlan(); if (!id) return;
    if (!profil || taslak) { bekleyen = id; return; }
    bekleyen = null;
    history.replaceState(null, '', location.pathname + location.search);
    const var_ = () => [...(veri.ilanlar || []), ...(ozel.ilanlar || []), ...ekstra].some(x => x.id === id);
    if (!var_()) {
      for (const d of veri.ozelIller || []) {
        try { const o = await fetch('veri/' + d.dosya).then(r => r.json()); const b = (o.ilanlar || []).find(x => x.id === id); if (b) { ekstra.push(b); break; } } catch {}
      }
    }
    if (var_()) ac(id); else toast('Bu ilanın süresi dolmuş olabilir');
  }
  window.addEventListener('hashchange', bagliIlaniAc);

  // Detay geçmişe eklenir ki telefonun geri tuşu detayı kapatsın
  function ac(id) { history.pushState({ d: id }, ''); detay(id); $('#sheet').scrollTop = 0; }
  function kapat() { $('#sheet').classList.remove('on'); ciz(); }
  window.addEventListener('popstate', () => { if ($('#sheet').classList.contains('on')) kapat(); });

  // Android uygulaması içindeyse bildirim servisine gereken her şeyi profille birlikte ver:
  // kendi profilin, kaydettiğin ilanların son günleri ve yakınlarının profilleri. Hepsi telefonda kalır.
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
        k.bilinen = [...new Set([...(k.bilinen || []), ...window.GuzelIsim.uygunlar(veri, ozel, { ...VARSAYILAN, ...k.profil }).map(x => x.i.id)])].slice(-4000);
      }
      if (kisiler.length) eskiSet('kisiler', kisiler);
      const yakinlar = kisiler.map(k => ({ id: k.id, ad: k.ad, profil: { ...VARSAYILAN, ...k.profil }, bilinen: k.bilinen || [] }));
      window.GuzelIsimApp.profilKaydet(JSON.stringify({ ...VARSAYILAN, ...p, takip, yakinlar }));
    } catch {}
  }
  const eskiGet = store.get, eskiSet = store.set;
  store.set = (k, v) => { eskiSet(k, v); if (['profil', 'basvuru', 'kisiler', 'ozel'].includes(k)) android(); };
  android();

  document.querySelectorAll('nav button').forEach(b => b.onclick = () => { sekme = b.dataset.t; ciz(); window.scrollTo(0, 0); });
  ciz(); yukle();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
