// ÖSYM duyuruları: KPSS tercih / yerleştirme dönemlerini yakalar.
// Önce robots.txt'ye bakar; izin yoksa hiç okumaz.
const ANA = 'https://www.osym.gov.tr/';

async function izinVar(yol) {
  try {
    const r = await fetch(ANA + 'robots.txt', { headers: { 'User-Agent': 'ilan-takip (ogrenci projesi)' } });
    if (!r.ok) return true; // robots.txt yoksa kısıt yok sayılır
    let bizim = false; const yasak = [];
    for (const satir of (await r.text()).split(/\r?\n/)) {
      const [k, ...v] = satir.split(':'); const d = v.join(':').trim();
      if (/^user-agent$/i.test(k.trim())) bizim = d === '*';
      else if (bizim && /^disallow$/i.test(k.trim()) && d) yasak.push(d);
    }
    return !yasak.some(y => yol.startsWith(y));
  } catch { return false; }
}

export async function kpssDuyurular(page) {
  if (!(await izinVar('/'))) return { atlandi: 'robots.txt izin vermiyor', duyurular: [] };
  await page.goto(ANA, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2500);
  const topla = () => page.$$eval('a[href]', as => as.map(a => ({ t: a.innerText.replace(/\s+/g, ' ').trim(), h: a.href })));
  let linkler = await topla();
  const tum = linkler.find(l => /tüm duyurular|duyurular/i.test(l.t) && l.h.startsWith('https://www.osym.gov.tr'));
  if (tum) { try { await page.goto(tum.h, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(2000); linkler = linkler.concat(await topla()); } catch {} }
  const gorulen = new Set();
  return {
    duyurular: linkler
      .filter(l => /KPSS/i.test(l.t) && /tercih|yerleştirme|kılavuz|kadro/i.test(l.t) && l.t.length < 200)
      .filter(l => !gorulen.has(l.h) && gorulen.add(l.h))
      .filter(l => { const y = (l.t.match(/20(\d\d)/) || [])[0]; return !y || +y >= new Date().getFullYear() - (new Date().getMonth() < 2 ? 1 : 0); })
      .slice(0, 12)
      .map(l => {
        const m = l.t.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
        return {
          id: 'osym-' + l.h.replace(/\W+/g, '').slice(-40), url: l.h, kaynak: 'ÖSYM', tur: 'kpss', sektor: 'kamu', duyuru: true,
          baslik: l.t.replace(/\d{1,2}\.\d{1,2}\.\d{4}/, '').trim(), kurum: 'ÖSYM', il: null,
          yayim: m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null,
          ozet: 'ÖSYM merkezi yerleştirme duyurusu. Tercih kılavuzunda P94 (lise), P93 (ön lisans) ve P3 (lisans) kadroları yer alır; tercih tarihlerini kaçırma.',
          kadrolar: [], kpss: { gerekli: true, puanTurleri: [], tabanPuan: null }, ekSartlar: [],
        };
      }),
  };
}
