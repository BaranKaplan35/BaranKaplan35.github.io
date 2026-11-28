(function () {
  const $ = s => document.querySelector(s);
  const E = window.Eslestir;
  const TUR = { memur: 'Memur', sozlesmeli: 'Sözleşmeli', isci: 'İşçi', gecici: 'Geçici', diger: 'Diğer' };
  const DURUMLAR = ['Kaydettim', 'Başvurdum', 'Sınav / mülakat', 'Kazandım', 'Olmadı'];
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('radar.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('radar.' + k, JSON.stringify(v)); } catch {} },
  };
  let profil = store.get('profil', null);
  let veri = store.get('veri', { ilanlar: [] });
  let basvuru = store.get('basvuru', {});
  let sekme = 'uygun', filtre = 'hepsi';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 1800); };

  async function yukle() {
    try {
      const r = await fetch('veri/ilanlar.json?t=' + Math.floor(Date.now() / 6e5));
      if (r.ok) { veri = await r.json(); store.set('veri', veri); }
    } catch {}
    ciz();
  }

  // ---------- Kurulum soruları ----------
  const ILLER = ['Adana','Adıyaman','Afyonkarahisar','Ağrı','Aksaray','Amasya','Ankara','Antalya','Ardahan','Artvin','Aydın','Balıkesir','Bartın','Batman','Bayburt','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa','Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Düzce','Edirne','Elazığ','Erzincan','Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Iğdır','Isparta','İstanbul','İzmir','Kahramanmaraş','Karabük','Karaman','Kars','Kastamonu','Kayseri','Kırıkkale','Kırklareli','Kırşehir','Kilis','Kocaeli','Konya','Kütahya','Malatya','Manisa','Mardin','Mersin','Muğla','Muş','Nevşehir','Niğde','Ordu','Osmaniye','Rize','Sakarya','Samsun','Siirt','Sinop','Sivas','Şanlıurfa','Şırnak','Tekirdağ','Tokat','Trabzon','Tunceli','Uşak','Van','Yalova','Yozgat','Zonguldak'];
  let taslak, adim;
  function kurulum(yeni) {
    taslak = yeni ? { egitim: 2, puanTuru: 'P94', puan: '', il: 'İzmir', ilce: '', cinsiyet: '', yas: '', ehliyet: '', turler: [] } : { ...profil };
    adim = 0; kurulumCiz();
    $('#nav').hidden = true;
  }
  function opt(ad, deger, secili) { return `<button class="opt${secili ? ' on' : ''}" data-v="${esc(deger)}">${esc(ad)}</button>`; }
  function kurulumCiz() {
    const s = taslak;
    const sayfalar = [
      () => `<h2>Merhaba 👋</h2><p class="sub">Birkaç soru soracağım; ilanları senin durumuna göre süzeceğim. Bilgilerin sadece bu telefonda kalır.</p>
        <div class="field"><label>En son bitirdiğin okul</label><div class="opts" data-k="egitim">${E.SEV_AD.map((a, i) => opt(a, i, s.egitim == i)).join('')}</div></div>
        <div class="field"><label>Cinsiyet</label><div class="opts" data-k="cinsiyet">${opt('Kadın', 'kadin', s.cinsiyet === 'kadin')}${opt('Erkek', 'erkek', s.cinsiyet === 'erkek')}</div><small>Bazı kadrolar (uzman erbaş, bekçi vb.) tek cinsiyete açılıyor.</small></div>
        <div class="field"><label>Sürücü belgen (ehliyet) var mı?</label><div class="opts" data-k="ehliyet">${opt('Var', 'var', s.ehliyet === 'var')}${opt('Yok', 'yok', s.ehliyet === 'yok')}</div><small>Şoför ve bazı işçi kadrolarında isteniyor.</small></div>
        <div class="field"><label>Yaşın</label><input type="number" inputmode="numeric" data-k="yas" value="${esc(s.yas)}" placeholder="ör. 19"></div>`,
      () => `<h2>KPSS</h2><p class="sub">Girmediysen boş bırak.</p>
        <div class="field"><label>Puan türü</label><div class="opts" data-k="puanTuru">${['P94', 'P93', 'P3', 'P10'].map(p => opt(p, p, s.puanTuru === p)).join('')}</div><small>Lise mezunları için P94, ön lisans P93, lisans P3.</small></div>
        <div class="field"><label>Puanın</label><input type="number" inputmode="decimal" step="0.01" data-k="puan" value="${esc(s.puan)}" placeholder="ör. 70"></div>`,
      () => `<h2>Nerede oturuyorsun?</h2><p class="sub">İŞKUR'un işçi ilanlarında e-Devlet'teki adresin esas alınıyor; bu yüzden önemli.</p>
        <div class="field"><label>İl</label><select data-k="il">${ILLER.map(i => `<option${i === s.il ? ' selected' : ''}>${i}</option>`).join('')}</select></div>
        <div class="field"><label>İlçe</label><input type="text" data-k="ilce" value="${esc(s.ilce)}" placeholder="ör. Menemen"></div>`,
      () => `<h2>Hangi ilanlar?</h2><p class="sub">Hiçbirini seçmezsen hepsini gösteririm.</p>
        <div class="field"><div class="opts" data-k="turler" data-coklu>${Object.entries(TUR).filter(([k]) => k !== 'diger').map(([k, a]) => opt(a, k, s.turler.includes(k))).join('')}</div></div>`,
    ];
    $('#app').innerHTML = `<div class="wrap"><header><div class="brand"><i>R</i><b>İlan Radar</b></div></header>
      <div class="steps">${sayfalar.map((_, i) => `<i class="${i <= adim ? 'on' : ''}"></i>`).join('')}</div>
      ${sayfalar[adim]()}
      <button class="btn" id="ileri">${adim < sayfalar.length - 1 ? 'Devam' : 'İlanları göster'}</button>
      ${adim ? '<button class="btn alt" id="geri">Geri</button>' : ''}</div>`;
    document.querySelectorAll('.opts').forEach(o => o.addEventListener('click', e => {
      const b = e.target.closest('.opt'); if (!b) return;
      const k = o.dataset.k, v = b.dataset.v;
      if ('coklu' in o.dataset) { const a = s[k]; a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); }
      else s[k] = k === 'egitim' ? +v : (s[k] === v && (k === 'cinsiyet' || k === 'ehliyet') ? '' : v);
      kurulumCiz();
    }));
    document.querySelectorAll('input[data-k],select[data-k]').forEach(i => i.addEventListener('input', () => { s[i.dataset.k] = i.value; }));
    $('#ileri').onclick = () => {
      if (adim < sayfalar.length - 1) { adim++; kurulumCiz(); return; }
      profil = { ...s, puan: s.puan ? +s.puan : null, yas: s.yas ? +s.yas : null, ilce: s.ilce.trim() };
      store.set('profil', profil); $('#nav').hidden = false; sekme = 'uygun'; ciz(); window.scrollTo(0, 0);
    };
    if ($('#geri')) $('#geri').onclick = () => { adim--; kurulumCiz(); };
  }

  // ---------- Listeler ----------
  function sonuclar() {
    return (veri.ilanlar || []).map(i => ({ i, s: E.eslestir(i, profil) }))
      .filter(x => x.i.sonBasvuru == null || E.gun(x.i.sonBasvuru) >= 0);
  }
  function kart({ i, s }, nedenGoster) {
    const g = E.gun(i.sonBasvuru);
    const b = basvuru[i.id];
    const etiket = s.durum === 'uygun' ? '<span class="tag ok">Sana uygun</span>' : s.durum === 'belki' ? '<span class="tag warn">Kontrol et</span>' : '';
    return `<div class="card" data-id="${i.id}">
      <div class="kurum">${esc(i.kurum)}</div>
      <h3>${esc(i.baslik)}</h3>
      <div class="row">${etiket}<span class="tag">${esc(TUR[i.tur] || 'Diğer')}</span><span class="tag${s.yakin ? ' acc' : ''}">📍 ${esc(i.ilce ? i.ilce + ', ' : '')}${esc(i.il || '?')}</span>
      ${i.kadroSayisi ? `<span class="tag">${i.kadroSayisi} kişi</span>` : ''}${g != null ? `<span class="tag${g <= 3 ? ' warn' : ''}">⏳ ${g} gün</span>` : ''}${b ? `<span class="tag acc">${esc(b.d)}</span>` : ''}</div>
      ${nedenGoster ? `<ul class="why">${s.nedenler.slice(0, 4).map(n => `<li class="${n.k}">${esc(n.t)}</li>`).join('')}</ul>` : ''}
    </div>`;
  }
  function ust(baslik, alt) {
    const t = veri.guncelleme ? new Date(veri.guncelleme).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
    return `<header><div class="brand"><i>R</i><div><b>${baslik}</b><div class="sub">${alt || 'Son güncelleme ' + t}</div></div></div></header>`;
  }
  function ciz() {
    if (!profil) return kurulum(true);
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === sekme));
    $('#nav').hidden = false;
    const hepsi = sonuclar();
    let h = '';
    if (sekme === 'uygun') {
      const liste = hepsi.filter(x => x.s.durum !== 'degil')
        .sort((a, b) => (a.s.durum === 'uygun' ? 0 : 1) - (b.s.durum === 'uygun' ? 0 : 1) || (b.s.yakin - a.s.yakin) || (a.i.sonBasvuru || '9').localeCompare(b.i.sonBasvuru || '9'));
      const tam = liste.filter(x => x.s.durum === 'uygun').length;
      h = ust('Sana uygun') + `<div class="stat"><div><b>${tam}</b><span>uygun</span></div><div><b>${liste.length - tam}</b><span>kontrol et</span></div><div><b>${hepsi.length}</b><span>açık ilan</span></div></div>`
        + (liste.length ? liste.map(x => kart(x, true)).join('') : `<div class="empty">Şu an senin şartlarına uyan açık ilan yok.<br>Yeni ilanlar günde 4 kez taranıyor.</div>`);
    } else if (sekme === 'tum') {
      const f = filtre === 'hepsi' ? hepsi : filtre === 'il' ? hepsi.filter(x => x.s.yakin) : hepsi.filter(x => x.i.tur === filtre);
      h = ust('Tüm ilanlar') + `<div class="chips">${[['hepsi', 'Hepsi'], ['il', profil.il], ...Object.entries(TUR)].map(([k, a]) => `<button class="chip${filtre === k ? ' on' : ''}" data-f="${k}">${esc(a)}</button>`).join('')}</div>`
        + (f.length ? f.map(x => kart(x, false)).join('') : '<div class="empty">Bu filtrede ilan yok.</div>');
    } else if (sekme === 'basvuru') {
      const ids = Object.keys(basvuru).sort((a, b) => basvuru[b].z - basvuru[a].z);
      const bul = id => (veri.ilanlar || []).find(i => i.id === id) || basvuru[id].ilan;
      h = ust('Başvurularım', ids.length + ' ilan takipte') + (ids.length ? ids.map(id => {
        const i = bul(id); return i ? kart({ i, s: E.eslestir(i, profil) }, false) : '';
      }).join('') : '<div class="empty">Bir ilanı açıp “Kaydettim” ya da “Başvurdum” dersen burada takip edersin.</div>');
    } else {
      const p = profil;
      h = ust('Profil', 'Bilgilerin sadece bu telefonda') + `<div class="card" style="cursor:default">
        <div class="kadro"><b>Öğrenim</b><div class="m">${E.SEV_AD[p.egitim]}</div></div>
        <div class="kadro"><b>KPSS</b><div class="m">${p.puan ? p.puanTuru + ' · ' + p.puan : 'Girilmedi'}</div></div>
        <div class="kadro"><b>Yer</b><div class="m">${esc(p.ilce ? p.ilce + ', ' : '')}${esc(p.il)}</div></div>
        <div class="kadro"><b>Cinsiyet / yaş</b><div class="m">${p.cinsiyet === 'kadin' ? 'Kadın' : p.cinsiyet === 'erkek' ? 'Erkek' : '—'} · ${p.yas || '—'} yaş · ehliyet ${p.ehliyet || '—'}</div></div>
        <div class="kadro"><b>İlan türleri</b><div class="m">${p.turler.length ? p.turler.map(t => TUR[t]).join(', ') : 'Hepsi'}</div></div></div>
        <button class="btn" id="duzenle">Bilgilerimi değiştir</button>
        <p class="note">İlanlar ilan.gov.tr'deki kamu personel alımı duyurularından günde 4 kez otomatik okunur ve yapay zekâyla özetlenir. Özet hatalı olabilir; başvurmadan önce resmi ilan metnini mutlaka oku. Başvuru resmi sitede yapılır, bu uygulama başvuru almaz.</p>`;
    }
    $('#app').innerHTML = `<div class="wrap">${h}</div>`;
    document.querySelectorAll('.card[data-id]').forEach(c => c.onclick = () => detay(c.dataset.id));
    document.querySelectorAll('.chip').forEach(c => c.onclick = () => { filtre = c.dataset.f; ciz(); });
    if ($('#duzenle')) $('#duzenle').onclick = () => kurulum(false);
  }

  // ---------- Detay ----------
  function detay(id) {
    const i = (veri.ilanlar || []).find(x => x.id === id) || basvuru[id]?.ilan; if (!i) return;
    const s = E.eslestir(i, profil), b = basvuru[id];
    const sh = $('#sheet');
    sh.innerHTML = `<div class="wrap">
      <button class="back" id="kapat">← Geri</button>
      <div class="kurum">${esc(i.kurum)}</div>
      <h2>${esc(i.baslik)}</h2>
      <div class="row"><span class="tag">${esc(TUR[i.tur] || 'Diğer')}</span><span class="tag">📍 ${esc(i.ilce ? i.ilce + ', ' : '')}${esc(i.il || '?')}</span>${i.basvuruYolu ? `<span class="tag">Başvuru: ${esc(i.basvuruYolu)}</span>` : ''}</div>
      <p>${esc(i.ozet)}</p>
      <div class="sec">${s.durum === 'uygun' ? 'Neden sana uygun' : s.durum === 'belki' ? 'Kontrol etmen gerekenler' : 'Neden uygun değil'}</div>
      <ul class="why">${s.nedenler.map(n => `<li class="${n.k}">${esc(n.t)}</li>`).join('')}</ul>
      <div class="sec">Kadrolar</div>
      <div class="card" style="cursor:default">${s.kadrolar.map(k => `<div class="kadro"><b>${esc(k.unvan)}</b>${k.sayi ? ' · ' + k.sayi + ' kişi' : ''}
        <div class="m">${k.ogrenimMin ? E.SEV_AD[['ilkokul', 'ortaokul', 'lise', 'onlisans', 'lisans', 'yukseklisans'].indexOf(k.ogrenimMin)] : 'Öğrenim ?'}${k.bolum ? ' · ' + esc(k.bolum) : ''}${k.cinsiyet && k.cinsiyet !== 'farketmez' ? ' · ' + (k.cinsiyet === 'kadin' ? 'Kadın' : 'Erkek') : ''}
        ${k.sonuc[0] === 'ok' ? ' · <span style="color:var(--ok)">sana uygun</span>' : k.sonuc[0] === 'x' ? ' · <span style="color:#b42318">' + esc(k.sonuc[1]) + '</span>' : ''}</div></div>`).join('') || '<div class="m">Kadro bilgisi okunamadı</div>'}</div>
      <div class="sec">Takip</div>
      <div class="durum">${DURUMLAR.map(d => `<button class="opt${b && b.d === d ? ' on' : ''}" data-d="${d}">${d}</button>`).join('')}</div>
      <a class="btn" href="${esc(i.url)}" target="_blank" rel="noopener">Resmi ilanı aç ↗</a>
      <button class="btn alt" id="paylas">Paylaş</button>
      <p class="note">İlan no: ${esc(i.ilanNo || '-')} · Yayım: ${esc(i.yayim ? E.tarih(i.yayim) : '-')}. Özet yapay zekâyla çıkarıldı; resmi metin esastır.</p>
    </div>`;
    sh.classList.add('on'); sh.scrollTop = 0;
    $('#kapat').onclick = kapat;
    sh.querySelectorAll('[data-d]').forEach(x => x.onclick = () => {
      if (b && b.d === x.dataset.d) delete basvuru[id];
      else basvuru[id] = { d: x.dataset.d, z: Date.now(), ilan: i };
      store.set('basvuru', basvuru); detay(id); toast(basvuru[id] ? 'Başvurularım’a eklendi' : 'Takipten çıkarıldı');
    });
    $('#paylas').onclick = async () => {
      const metin = `${i.baslik}\n${i.ozet || ''}\nSon başvuru: ${i.sonBasvuru ? E.tarih(i.sonBasvuru) : '-'}\n${i.url}`;
      try { if (navigator.share) await navigator.share({ title: i.baslik, text: metin }); else { await navigator.clipboard.writeText(metin); toast('Kopyalandı'); } } catch {}
    };
    history.pushState({ d: id }, '');
  }
  function kapat() { $('#sheet').classList.remove('on'); ciz(); }
  window.addEventListener('popstate', () => { if ($('#sheet').classList.contains('on')) kapat(); });

  document.querySelectorAll('nav button').forEach(b => b.onclick = () => { sekme = b.dataset.t; ciz(); window.scrollTo(0, 0); });
  ciz(); yukle();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
