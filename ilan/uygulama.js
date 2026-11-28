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
    { k: 'kpss', ad: 'KPSS tercih dönemleri', acik: 'ÖSYM merkezi yerleştirme, P94 ile binlerce kadro', hazir: true },
    { k: 'typ', ad: 'TYP (Toplum Yararına Program)', acik: 'Okul, belediye gibi yerlerde geçici işler', hazir: true },
  ];
  const OZEL_DURUM = [['engelli', 'Engelli belgem var'], ['eski hükümlü', 'Eski hükümlüyüm'], ['tmy', 'TMY kapsamındayım']];
  const DURUMLAR = ['Kaydettim', 'Başvurdum', 'Sınav / mülakat', 'Kazandım', 'Olmadı'];
  const SEV_KEY = ['ilkokul', 'ortaokul', 'lise', 'onlisans', 'lisans', 'yukseklisans'];
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('radar.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('radar.' + k, JSON.stringify(v)); } catch {} },
  };
  const VARSAYILAN = { egitim: 2, puanTuru: 'P94', puan: '', il: 'İzmir', ilce: '', cinsiyet: '', yas: '', ehliyet: '', kategoriler: KATEGORI.map(x => x.k), ozelKapsam: 'yakin', ozelDurum: [], isler: [], surum: 2 };
  let profil = store.get('profil', null);
  if (profil) { if (!profil.surum && profil.ozelKapsam === 'ilce') profil.ozelKapsam = 'yakin'; profil = { ...VARSAYILAN, ...profil, surum: 2 }; }
  let veri = store.get('veri', { ilanlar: [] });
  let ozel = store.get('ozel', { ilanlar: [] });
  let basvuru = store.get('basvuru', {});
  let sekme = 'uygun', filtre = 'hepsi', ufiltre = 'hepsi';
  let taslak = null, adim = 0;
  let arama = '', hepsiniGoster = false;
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
  }

  // ---------- Kurulum soruları ----------
  const ILLER = ['Adana','Adıyaman','Afyonkarahisar','Ağrı','Aksaray','Amasya','Ankara','Antalya','Ardahan','Artvin','Aydın','Balıkesir','Bartın','Batman','Bayburt','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa','Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Düzce','Edirne','Elazığ','Erzincan','Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Iğdır','Isparta','İstanbul','İzmir','Kahramanmaraş','Karabük','Karaman','Kars','Kastamonu','Kayseri','Kırıkkale','Kırklareli','Kırşehir','Kilis','Kocaeli','Konya','Kütahya','Malatya','Manisa','Mardin','Mersin','Muğla','Muş','Nevşehir','Niğde','Ordu','Osmaniye','Rize','Sakarya','Samsun','Siirt','Sinop','Sivas','Şanlıurfa','Şırnak','Tekirdağ','Tokat','Trabzon','Tunceli','Uşak','Van','Yalova','Yozgat','Zonguldak'];
  function kurulum(yeni) {
    taslak = JSON.parse(JSON.stringify(yeni ? VARSAYILAN : profil));
    adim = 0; kurulumCiz();
    $('#nav').hidden = true;
  }
  function opt(ad, deger, secili) { return `<button class="opt${secili ? ' on' : ''}" data-v="${esc(deger)}">${esc(ad)}</button>`; }
  function kurulumCiz() {
    const s = taslak;
    const ozelVar = (veri.ozelIller || []).some(x => low(x.il) === low(s.il));
    const sayfalar = [
      () => `<h2>Merhaba 👋</h2><p class="sub">Birkaç soru soracağım; ilanları senin durumuna göre süzeceğim. Bilgilerin sadece bu telefonda kalır.</p>
        <div class="field"><label>En son bitirdiğin okul</label><div class="opts" data-k="egitim">${E.SEV_AD.map((a, i) => opt(a, i, s.egitim == i)).join('')}</div></div>
        <div class="field"><label>Cinsiyet</label><div class="opts" data-k="cinsiyet">${opt('Kadın', 'kadin', s.cinsiyet === 'kadin')}${opt('Erkek', 'erkek', s.cinsiyet === 'erkek')}</div><small>Bazı kadrolar (uzman erbaş, bekçi vb.) tek cinsiyete açılıyor.</small></div>
        <div class="field"><label>Sürücü belgen (ehliyet) var mı?</label><div class="opts" data-k="ehliyet">${opt('Var', 'var', s.ehliyet === 'var')}${opt('Yok', 'yok', s.ehliyet === 'yok')}</div><small>Şoför ve bazı işçi kadrolarında isteniyor.</small></div>
        <div class="field"><label>Yaşın</label><input type="number" inputmode="numeric" data-k="yas" value="${esc(s.yas)}" placeholder="ör. 19"></div>`,
      () => `<h2>KPSS</h2><p class="sub">Girmediysen boş bırak.</p>
        <div class="field"><label>Puan türü</label><div class="opts" data-k="puanTuru">${['P94', 'P93', 'P3', 'P10'].map(p => opt(p, p, s.puanTuru === p)).join('')}</div><small>Lise mezunları için P94, ön lisans P93, lisans P3.</small></div>
        <div class="field"><label>Puanın</label><input type="number" inputmode="decimal" step="0.01" data-k="puan" value="${esc(s.puan)}" placeholder="ör. 70"></div>`,
      () => `<h2>Nerede oturuyorsun?</h2><p class="sub">Kamu işçi ilanlarında e-Devlet'teki adresin esas alınıyor; özel sektörde de yakın işleri öne çıkarırım.</p>
        <div class="field"><label>İl</label><select data-k="il">${ILLER.map(i => `<option${i === s.il ? ' selected' : ''}>${i}</option>`).join('')}</select></div>
        <div class="field"><label>İlçe</label><input type="text" data-k="ilce" value="${esc(s.ilce)}" placeholder="ör. Menemen"></div>`,
      () => `<h2>Neleri görmek istersin?</h2><p class="sub">İstediğini aç, istediğini kapat. Sonra Profil'den değiştirebilirsin.</p>
        <div class="field"><div class="secim" data-k="kategoriler">${KATEGORI.map(x => `<button class="sec-k${s.kategoriler.includes(x.k) ? ' on' : ''}" data-v="${x.k}"><b>${esc(x.ad)}${x.hazir ? '' : ' <span class="tag">yakında</span>'}</b><span>${esc(x.acik)}${x.k === 'ozel' && !ozelVar ? ` · ${esc(s.il)} için henüz yok` : ''}</span></button>`).join('')}</div></div>
        ${s.kategoriler.includes('ozel') ? `<div class="field"><label>Özel sektörde ne kadar uzak olsun?</label><div class="opts" data-k="ozelKapsam">${opt('Sadece ilçem', 'ilce', s.ozelKapsam === 'ilce')}${opt('İlçem ve yakını', 'yakin', s.ozelKapsam === 'yakin')}${opt('Tüm ' + s.il, 'il', s.ozelKapsam === 'il')}</div>${s.ilce && window.Radar.yakinlar(s.il, s.ilce).length ? `<small>Yakını: ${esc(window.Radar.yakinlar(s.il, s.ilce).join(', '))}</small>` : ''}</div>` : ''}
        <div class="field"><label>Ne iş istiyorsun? (isteğe bağlı)</label><div class="opts" data-k="isler" data-coklu>${A.GRUPLAR.map(gr => opt(gr.ad, gr.ad, s.isler.includes(gr.ad))).join('')}${s.isler.filter(x => !A.GRUPLAR.some(gr => gr.ad === x)).map(x => opt(x, x, true)).join('')}</div>
          <div style="display:flex;gap:6px;margin-top:8px"><input type="text" id="isEkle" placeholder="Başka bir iş yaz, ör. kreş" style="flex:1"><button class="opt" id="isEkleBtn">Ekle</button></div><small>Seçersen “Sana uygun” sadece bu işleri gösterir; boş bırakırsan hepsini.</small></div>
        <div class="field"><label>Özel durum (varsa)</label><div class="opts" data-k="ozelDurum" data-coklu>${OZEL_DURUM.map(([k, a]) => opt(a, k, s.ozelDurum.includes(k))).join('')}</div><small>Bazı kamu ilanları sadece bu gruplara açılıyor.</small></div>`,
    ];
    $('#app').innerHTML = `<div class="wrap"><header><div class="brand"><i>R</i><b>İlan Radar</b></div></header>
      <div class="steps">${sayfalar.map((_, i) => `<i class="${i <= adim ? 'on' : ''}"></i>`).join('')}</div>
      ${sayfalar[adim]()}
      <button class="btn" id="ileri">${adim < sayfalar.length - 1 ? 'Devam' : 'İlanları göster'}</button>
      ${adim ? '<button class="btn alt" id="geri">Geri</button>' : profil ? '<button class="btn alt" id="vazgec">Vazgeç</button>' : ''}</div>`;
    document.querySelectorAll('.opts,.secim').forEach(o => o.addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      const k = o.dataset.k, v = b.dataset.v;
      if ('coklu' in o.dataset || k === 'kategoriler') { const a = s[k]; a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); }
      else s[k] = k === 'egitim' ? +v : (s[k] === v && (k === 'cinsiyet' || k === 'ehliyet') ? '' : v);
      kurulumCiz();
    }));
    document.querySelectorAll('input[data-k],select[data-k]').forEach(i => i.addEventListener('input', () => { s[i.dataset.k] = i.value; }));
    $('#ileri').onclick = () => {
      if (adim < sayfalar.length - 1) { adim++; kurulumCiz(); window.scrollTo(0, 0); return; }
      const ilDegisti = !profil || low(profil.il) !== low(s.il);
      profil = { ...s, puan: s.puan ? +s.puan : null, yas: s.yas ? +s.yas : null, ilce: String(s.ilce).trim() };
      store.set('profil', profil); taslak = null; sekme = 'uygun'; ufiltre = 'hepsi'; ciz(); window.scrollTo(0, 0);
      if (ilDegisti) yukle();
    };
    if ($('#isEkleBtn')) $('#isEkleBtn').onclick = () => { const v = $('#isEkle').value.trim(); if (v && !s.isler.includes(v)) s.isler.push(v); kurulumCiz(); };
    if ($('#geri')) $('#geri').onclick = () => { adim--; kurulumCiz(); };
    if ($('#vazgec')) $('#vazgec').onclick = () => { taslak = null; ciz(); };
  }

  // ---------- Listeler ----------
  const sonuclar = () => window.Radar.sonuclar(veri, ozel, profil, arama);
  function kart({ i, s }, nedenGoster) {
    const g = E.gun(i.sonBasvuru);
    const b = basvuru[i.id];
    const etiket = s.durum === 'uygun' ? '<span class="tag ok">Sana uygun</span>' : s.durum === 'belki' ? '<span class="tag warn">Kontrol et</span>' : '';
    const ust = i.sektor === 'ozel' ? `Özel sektör · ${esc(i.calisma || 'İŞKUR')}` : esc(i.kurum);
    return `<div class="card" data-id="${esc(i.id)}">
      <div class="kurum">${ust}</div>
      <h3>${esc(i.baslik)}</h3>
      <div class="row">${etiket}<span class="tag">${esc(TUR[E.kategori(i)] || 'Diğer')}</span><span class="tag${s.ilceAyni ? ' acc' : ''}">📍 ${esc(i.ilce ? i.ilce + ', ' : '')}${esc(i.il || '?')}</span>
      ${i.kadroSayisi ? `<span class="tag">${i.kadroSayisi} kişi</span>` : ''}${g != null ? `<span class="tag${g <= 3 ? ' warn' : ''}">⏳ ${g} gün</span>` : ''}${b ? `<span class="tag acc">${esc(b.d)}</span>` : ''}</div>
      ${nedenGoster ? `<ul class="why">${s.nedenler.slice(0, 4).map(n => `<li class="${n.k}">${esc(n.t)}</li>`).join('')}</ul>` : ''}
    </div>`;
  }
  function ust(baslik, alt) {
    const t = veri.guncelleme ? new Date(veri.guncelleme).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
    return `<header><div class="brand"><i>R</i><div><b>${baslik}</b><div class="sub">${alt || 'Güncellendi ' + t + ' · ' + (veri.kaynaklar || ['ilan.gov.tr']).join(' + ')}</div></div></div></header>`;
  }
  function aramaKutusu() {
    const kayitli = profil.isler || [];
    return `<div class="ara"><input type="search" id="ara" placeholder="Ne iş arıyorsun? ör. kasiyer, büro, temizlik" value="${esc(arama)}" autocomplete="off" enterkeyhint="search"><div class="oneri" id="oneri"></div></div>
      ${arama ? `<div class="chips"><button class="chip on" id="araSil">“${esc(arama)}” ✕</button>${kayitli.includes(arama) ? '' : '<button class="chip" id="araKaydet">☆ Aradığım işlere ekle</button>'}</div>`
      : kayitli.length && sekme === 'uygun' ? `<div class="chips"><span class="sub" style="align-self:center">Aradığın:</span>${kayitli.map(x => `<button class="chip${hepsiniGoster ? '' : ' on'}" data-sil="${esc(x)}">${esc(x)} ✕</button>`).join('')}<button class="chip${hepsiniGoster ? ' on' : ''}" id="hepsini">${hepsiniGoster ? 'Sadece bunlar' : 'Hepsini göster'}</button></div>` : ''}`;
  }
  function aramaBagla(tum) {
    const inp = $('#ara'); if (!inp) return;
    const kutu = $('#oneri');
    const goster = () => {
      const o = A.oneriler(tum, inp.value);
      kutu.innerHTML = o.map(x => `<button data-o="${esc(x.t)}">${x.grup ? '🔎 ' : ''}${esc(x.t)}${x.c ? `<span>${x.c}</span>` : ''}</button>`).join('');
      kutu.classList.toggle('on', !!o.length && document.activeElement === inp);
    };
    inp.addEventListener('input', goster); inp.addEventListener('focus', goster);
    inp.addEventListener('blur', () => setTimeout(() => kutu.classList.remove('on'), 150));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { arama = inp.value.trim(); inp.blur(); ciz(); } });
    kutu.addEventListener('mousedown', e => { const b = e.target.closest('[data-o]'); if (b) { e.preventDefault(); arama = b.dataset.o; ciz(); } });
    if ($('#araSil')) $('#araSil').onclick = () => { arama = ''; ciz(); };
    if ($('#araKaydet')) $('#araKaydet').onclick = () => { profil.isler = [...(profil.isler || []), arama]; store.set('profil', profil); arama = ''; hepsiniGoster = false; toast('Aradığın işlere eklendi'); sekme = 'uygun'; ciz(); };
    document.querySelectorAll('[data-sil]').forEach(b => b.onclick = () => { profil.isler = profil.isler.filter(x => x !== b.dataset.sil); store.set('profil', profil); ciz(); });
    if ($('#hepsini')) $('#hepsini').onclick = () => { hepsiniGoster = !hepsiniGoster; ciz(); };
  }
  let yeniSurum = null;
  fetch('indir/surum.json?t=' + Math.floor(Date.now() / 36e5)).then(r => r.json()).then(s => { yeniSurum = s; if (!taslak && !$('#sheet').classList.contains('on')) ciz(); }).catch(() => {});
  const uygulamaIcinde = () => !!window.RadarApp;
  // Uygulama içindeyse ve sitede daha yeni APK varsa güncelleme kartı
  function uygulamaKarti() {
    if (!yeniSurum || !uygulamaIcinde()) return '';
    let k = 0; try { k = window.RadarApp.surum(); } catch {}
    return k < yeniSurum.kod ? `<a class="card duyuru" href="${esc(yeniSurum.apk)}"><div class="kurum">Güncelleme</div><h3>Yeni sürüm var (${esc(yeniSurum.surum)}): dokun, indir ve kur</h3><div class="sub">${esc(yeniSurum.notlar || '')}</div></a>` : '';
  }
  // Özel sektör mesafesini liste üstünden tek dokunuşla değiştir
  function mesafeCipleri() {
    if (!profil.kategoriler.includes('ozel') || !profil.ilce) return '';
    const k = profil.ozelKapsam || 'yakin';
    return `<div class="chips"><span class="sub" style="align-self:center">Özel sektör:</span>${[['ilce', profil.ilce], ['yakin', profil.ilce + ' + yakını'], ['il', 'Tüm ' + profil.il]].map(([v, a]) => `<button class="chip${k === v ? ' on' : ''}" data-kapsam="${v}">${esc(a)}</button>`).join('')}</div>`;
  }
  function duyuruKartlari() {
    return window.Radar.duyurular(veri, profil).slice(0, 3).map(d => `<a class="card duyuru" href="${esc(d.url)}" target="_blank" rel="noopener"><div class="kurum">ÖSYM · ${d.tip === 'tercih' ? 'tercih dönemi' : d.tip === 'sonuc' ? 'sonuçlar' : 'sınav başvurusu'}${d.yayim ? ' · ' + esc(E.tarih(d.yayim)) : ''}</div><h3>${esc(d.baslik)}</h3><div class="sub">${esc(d.ozet)}</div></a>`).join('');
  }
  // Şartları açıkça tutan ilanlar önce: cinsiyet/yaş açıkça uyan, kendi ilçesinde, il içinde
  const onPuan = ({ i, s }) => s.nedenler.filter(n => n.k === 'ok').length + (s.ilceAyni ? 2 : 0) + (s.yakin ? 1 : 0)
    + ((i.kadrolar || []).some(k => profil.cinsiyet && k.cinsiyet === profil.cinsiyet) ? 2 : 0) + (i.yasUst ? 1 : 0);
  const sektor = x => x.i.sektor === 'ozel' ? 'ozel' : 'kamu';
  function cipler(liste, aktif) {
    const say = { kamu: 0, ozel: 0 }; liste.forEach(x => say[sektor(x)]++);
    if (!say.kamu || !say.ozel) return '';
    return `<div class="chips">${[['hepsi', 'Hepsi', liste.length], ['kamu', 'Kamu', say.kamu], ['ozel', 'Özel sektör', say.ozel]].map(([k, a, n]) => `<button class="chip${aktif === k ? ' on' : ''}" data-u="${k}">${a} · ${n}</button>`).join('')}</div>`;
  }
  function ciz() {
    if (!profil) return kurulum(true);
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === sekme));
    $('#nav').hidden = false;
    const hepsi = sonuclar();
    let h = '';
    if (sekme === 'uygun') {
      const isler = !arama && !hepsiniGoster ? profil.isler || [] : [];
      const tumu = hepsi.filter(x => x.s.durum !== 'degil' && A.herhangi(x.i, isler))
        .sort((a, b) => (a.s.durum === 'uygun' ? 0 : 1) - (b.s.durum === 'uygun' ? 0 : 1) || onPuan(b) - onPuan(a) || (a.i.sonBasvuru || '9').localeCompare(b.i.sonBasvuru || '9'));
      const liste = ufiltre === 'hepsi' ? tumu : tumu.filter(x => sektor(x) === ufiltre);
      const tam = liste.filter(x => x.s.durum === 'uygun').length;
      h = ust('Sana uygun') + `<div class="stat"><div><b>${tam}</b><span>uygun</span></div><div><b>${liste.length - tam}</b><span>kontrol et</span></div><div><b>${hepsi.length}</b><span>açık ilan</span></div></div>`
        + uygulamaKarti() + aramaKutusu() + mesafeCipleri() + cipler(tumu, ufiltre) + (arama ? '' : duyuruKartlari())
        + (liste.length ? liste.map(x => kart(x, true)).join('') : `<div class="empty">${arama ? `“${esc(arama)}” için sana uygun açık ilan yok.<br>Tüm ilanlar sekmesinde şartları tutmayanlar da görünür.` : `Şu an senin şartlarına uyan açık ilan yok.<br>Yeni ilanlar günde 4 kez taranıyor.<br><br>Profil'den daha fazla kategori ya da iş ekleyebilirsin.`}</div>`);
    } else if (sekme === 'tum') {
      const kats = [...new Set(hepsi.map(x => E.kategori(x.i)))];
      const f = filtre === 'hepsi' ? hepsi : filtre === 'il' ? hepsi.filter(x => x.s.yakin) : hepsi.filter(x => E.kategori(x.i) === filtre);
      h = ust('Tüm ilanlar') + aramaKutusu() + `<div class="chips">${[['hepsi', 'Hepsi'], ['il', profil.il], ...kats.map(k => [k, TUR[k] || k])].map(([k, a]) => `<button class="chip${filtre === k ? ' on' : ''}" data-f="${k}">${esc(a)}</button>`).join('')}</div>`
        + (f.length ? f.map(x => kart(x, false)).join('') : '<div class="empty">Bu filtrede ilan yok.</div>');
    } else if (sekme === 'basvuru') {
      const ids = Object.keys(basvuru).sort((a, b) => basvuru[b].z - basvuru[a].z);
      const bul = id => [...(veri.ilanlar || []), ...(ozel.ilanlar || [])].find(i => i.id === id) || basvuru[id].ilan;
      h = ust('Başvurularım', ids.length + ' ilan takipte') + (ids.length ? ids.map(id => {
        const i = bul(id); return i ? kart({ i, s: E.eslestir(i, profil) }, false) : '';
      }).join('') : '<div class="empty">Bir ilanı açıp “Kaydettim” ya da “Başvurdum” dersen burada takip edersin.</div>');
    } else {
      const p = profil;
      h = ust('Profil', 'Bilgilerin sadece bu telefonda') + `<div class="card" style="cursor:default">
        <div class="kadro"><b>Öğrenim</b><div class="m">${E.SEV_AD[p.egitim]}</div></div>
        <div class="kadro"><b>KPSS</b><div class="m">${p.puan ? p.puanTuru + ' · ' + p.puan : 'Girilmedi'}</div></div>
        <div class="kadro"><b>Yer</b><div class="m">${esc(p.ilce ? p.ilce + ', ' : '')}${esc(p.il)}</div></div>
        <div class="kadro"><b>Kişisel</b><div class="m">${p.cinsiyet === 'kadin' ? 'Kadın' : p.cinsiyet === 'erkek' ? 'Erkek' : '—'} · ${p.yas || '—'} yaş · ehliyet ${p.ehliyet || '—'}${p.ozelDurum.length ? ' · ' + esc(p.ozelDurum.join(', ')) : ''}</div></div>
        <div class="kadro"><b>Gösterilenler</b><div class="m">${KATEGORI.filter(x => p.kategoriler.includes(x.k)).map(x => esc(x.ad) + (x.hazir ? '' : ' (yakında)')).join(', ') || 'Hiçbiri'}${p.kategoriler.includes('ozel') ? ` · özel sektör: ${p.ozelKapsam === 'ilce' ? 'sadece ilçem' : p.ozelKapsam === 'yakin' ? 'ilçem ve yakını' : 'tüm il'}` : ''}</div></div></div>
        <div class="card" style="cursor:default"><div class="kadro"><b>Aradığın işler</b><div class="m">${(p.isler || []).length ? p.isler.map(esc).join(', ') : 'Hepsi (seçmedin)'}</div></div></div>
        <button class="btn" id="duzenle">Bilgilerimi ve tercihlerimi değiştir</button>
        <div class="sec">Android uygulaması</div>
        <div class="card" style="cursor:default">${uygulamaIcinde()
          ? `<div class="kadro"><b>Bildirimler açık</b><div class="m">Birkaç saatte bir yeni ilanlara bakar; sana uygun yeni ilan çıkınca telefonuna bildirim gelir.</div></div>`
          : `<div class="kadro"><b>Yeni ilan çıkınca bildirim al</b><div class="m">Android telefona kur: indir, aç, “bu kaynaktan yüklemeye izin ver” de. Play Store'da olmadığı için telefon bir kez uyarır.</div></div><a class="btn" href="indir/ilan-radar.apk" download>Android uygulamasını indir (APK)</a>`}</div>
        <div class="sec">Kaynaklar</div>
        <div class="card" style="cursor:default">
          <div class="kadro"><b>ilan.gov.tr</b><div class="m">Kamu personel alımı duyuruları (memur, sözleşmeli, işçi)</div></div>
          <div class="kadro"><b>İŞKUR e-Şube</b><div class="m">Kamu işçi ilanları (tüm Türkiye) ve özel sektör ilanları (${(veri.ozelIller || []).map(x => esc(x.il)).join(', ') || '—'})</div></div>
          <div class="kadro"><b>İŞKUR TYP</b><div class="m">Toplum Yararına Program başvuruları (tüm Türkiye)</div></div>
          <div class="kadro"><b>ÖSYM</b><div class="m">KPSS tercih ve yerleştirme duyuruları</div></div></div>
        <p class="note">İlanlar günde 4 kez otomatik okunur; kamu ilanları yapay zekâyla özetlenir. Özet hatalı olabilir; başvurmadan önce resmi ilan metnini mutlaka oku. Başvuru resmi sitede yapılır, bu uygulama başvuru almaz.</p>`;
    }
    $('#app').innerHTML = `<div class="wrap">${h}</div>`;
    document.querySelectorAll('.card[data-id]').forEach(c => c.onclick = () => ac(c.dataset.id));
    document.querySelectorAll('.chip[data-f]').forEach(c => c.onclick = () => { filtre = c.dataset.f; ciz(); });
    document.querySelectorAll('.chip[data-u]').forEach(c => c.onclick = () => { ufiltre = c.dataset.u; ciz(); });
    if ($('#duzenle')) $('#duzenle').onclick = () => kurulum(false);
    document.querySelectorAll('[data-kapsam]').forEach(b => b.onclick = () => { profil.ozelKapsam = b.dataset.kapsam; store.set('profil', profil); ciz(); });
    aramaBagla(hepsi.map(x => x.i));
  }

  // ---------- Detay ----------
  function detay(id) {
    const i = [...(veri.ilanlar || []), ...(ozel.ilanlar || [])].find(x => x.id === id) || basvuru[id]?.ilan; if (!i) return;
    const s = E.eslestir(i, profil), b = basvuru[id];
    const iskur = i.kaynak === 'İŞKUR';
    const sh = $('#sheet');
    sh.innerHTML = `<div class="wrap">
      <button class="back" id="kapat">← Geri</button>
      <div class="kurum">${i.sektor === 'ozel' ? 'Özel sektör · işyeri adı İŞKUR\'a giriş yapınca görünür' : esc(i.kurum)}</div>
      <h2>${esc(i.baslik)}</h2>
      <div class="row"><span class="tag">${esc(TUR[E.kategori(i)] || 'Diğer')}</span><span class="tag">📍 ${esc(i.ilce ? i.ilce + ', ' : '')}${esc(i.il || '?')}</span>${i.calisma ? `<span class="tag">${esc(i.calisma)}</span>` : ''}${i.basvuruYolu ? `<span class="tag">Başvuru: ${esc(i.basvuruYolu)}</span>` : ''}</div>
      <p>${esc(i.ozet)}</p>
      <div class="sec">${s.durum === 'uygun' ? 'Neden sana uygun' : s.durum === 'belki' ? 'Kontrol etmen gerekenler' : 'Neden uygun değil'}</div>
      <ul class="why">${s.nedenler.map(n => `<li class="${n.k}">${esc(n.t)}</li>`).join('')}</ul>
      <div class="sec">${i.sektor === 'ozel' ? 'Pozisyon' : 'Kadrolar'}</div>
      <div class="card" style="cursor:default">${s.kadrolar.map(k => `<div class="kadro"><b>${esc(k.unvan)}</b>${k.sayi ? ' · ' + k.sayi + ' kişi' : ''}
        <div class="m">${k.ogrenimMin ? sevAd(k.ogrenimMin) + (k.ogrenimMax && k.ogrenimMax !== k.ogrenimMin ? '–' + sevAd(k.ogrenimMax) : '') : 'Öğrenim ?'}${k.bolum ? ' · ' + esc(k.bolum) : ''}${k.cinsiyet && k.cinsiyet !== 'farketmez' ? ' · ' + (k.cinsiyet === 'kadin' ? 'Kadın' : 'Erkek') : ''}
        ${k.sonuc[0] === 'ok' ? ' · <span style="color:var(--ok)">sana uygun</span>' : k.sonuc[0] === 'x' ? ' · <span style="color:#b42318">' + esc(k.sonuc[1]) + '</span>' : ''}</div></div>`).join('') || '<div class="m">Kadro bilgisi okunamadı</div>'}
        ${i.nitelik ? `<div class="kadro"><b>Aranan nitelikler</b><div class="m">${esc(i.nitelik)}</div></div>` : ''}</div>
      <div class="sec">Takip</div>
      <div class="durum">${DURUMLAR.map(d => `<button class="opt${b && b.d === d ? ' on' : ''}" data-d="${d}">${d}</button>`).join('')}</div>
      <a class="btn" href="${esc(i.url)}" target="_blank" rel="noopener">${iskur ? 'İŞKUR\'da aç ↗' : 'Resmi ilanı aç ↗'}</a>
      ${i.iskurUrl ? `<a class="btn alt" href="${esc(i.iskurUrl)}" target="_blank" rel="noopener">İŞKUR başvuru sayfası ↗</a>` : ''}
      <button class="btn alt" id="paylas">Paylaş</button>
      <p class="note">Kaynak: ${esc(i.kaynak || 'ilan.gov.tr')} · İlan no: ${esc(i.ilanNo || '-')}${i.yayim ? ' · Yayım: ' + esc(E.tarih(i.yayim)) : ''}. ${iskur ? 'İŞKUR\'da başvuru için e-Devlet ile giriş gerekir.' : 'Özet yapay zekâyla çıkarıldı; resmi metin esastır.'}</p>
    </div>`;
    sh.classList.add('on');
    $('#kapat').onclick = () => history.back();
    sh.querySelectorAll('[data-d]').forEach(x => x.onclick = () => {
      if (b && b.d === x.dataset.d) delete basvuru[id];
      else basvuru[id] = { d: x.dataset.d, z: Date.now(), ilan: i };
      store.set('basvuru', basvuru);
      const y = sh.scrollTop; detay(id); sh.scrollTop = y;
      toast(basvuru[id] ? 'Başvurularım’a eklendi' : 'Takipten çıkarıldı');
    });
    $('#paylas').onclick = async () => {
      const metin = `${i.baslik}\n${i.ozet || ''}\nSon başvuru: ${i.sonBasvuru ? E.tarih(i.sonBasvuru) : '-'}\n${i.url}`;
      try { if (window.RadarApp && window.RadarApp.paylas) window.RadarApp.paylas(metin); else if (navigator.share) await navigator.share({ title: i.baslik, text: metin }); else { await navigator.clipboard.writeText(metin); toast('Kopyalandı'); } } catch {}
    };
  }
  // Detay geçmişe eklenir ki telefonun geri tuşu detayı kapatsın
  function ac(id) { history.pushState({ d: id }, ''); detay(id); $('#sheet').scrollTop = 0; }
  function kapat() { $('#sheet').classList.remove('on'); ciz(); }
  window.addEventListener('popstate', () => { if ($('#sheet').classList.contains('on')) kapat(); });

  // Android uygulaması içinde çalışıyorsa profili bildirim servisine ver
  const android = () => { try { if (window.RadarApp && profil) window.RadarApp.profilKaydet(JSON.stringify(profil)); } catch {} };
  const eskiSet = store.set; store.set = (k, v) => { eskiSet(k, v); if (k === 'profil') android(); };
  android();

  document.querySelectorAll('nav button').forEach(b => b.onclick = () => { sekme = b.dataset.t; ciz(); window.scrollTo(0, 0); });
  ciz(); yukle();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
