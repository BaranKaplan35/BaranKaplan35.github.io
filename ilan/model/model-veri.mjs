// Model verisi: bir ilin özel sektör ilanlarının TAM metnini İŞKUR'dan okur, sonra her ilanı
// Gemini'ye (öğretmen) okutup şartlarını çıkarır. Sonuç ../model-veri/<il>.json dosyasına yazılır.
// Uygulamanın verisine dokunmaz; sadece Güzel İşim'in küçük modelini eğitmek ve ölçmek için.
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import * as iskur from '../toplayici/iskur.mjs';

const AI = 'https://baran-ai.barankaplan1233.workers.dev';
const ORIGIN = 'https://barankaplan35.github.io';
const IL = process.env.IL || 'İzmir';
const ADET = +process.env.ADET || 100000;           // deneme için az sayıda ilan
const slug = s => s.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c])).replace(/[^a-z0-9]+/g, '-');
const wait = ms => new Promise(r => setTimeout(r, ms));
const GIRDI = new URL(`../veri/ozel-${slug(IL)}.json`, import.meta.url);
const CIKTI = new URL(`../model-veri/${slug(IL)}.json`, import.meta.url);

// İlanın serbest metni: "İş Tanımı / Genel Hususlar" başlığından "Meslek Bilgileri"ne kadar (İŞKUR'un standart uyarısı hariç)
function govde(t) {
  const m = t.match(/(?:İş Tanımı|Genel Hususlar ve Özel Şartlar)\s*\n([\s\S]*?)\n\s*Meslek Bilgileri/);
  let g = m ? m[1] : '';
  g = g.replace(/TALEBE BAŞVURACAK ADAYLARIN DİKKATİNE:[\s\S]*?(?:\n11\)[^\n]*\n|$)/, '').replace(/[ \t\u00a0]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  return g.slice(0, 5000);
}

const KILAVUZ = `Sadece metinde AÇIKÇA yazanı yaz. Yazmıyorsa null. Tahmin etme.
- yas_alt / yas_ust: yaş sınırı (sayı). "30 yaşını aşmamış" → yas_ust 30; "25-35 yaş arası" → 25 ve 35; "18 yaşından büyük" → yas_alt 18.
- cinsiyet: sadece kadın aranıyorsa "kadin" (bayan, kadın, kız, hanım); sadece erkek aranıyorsa "erkek" (bay, erkek). İkisi de olur, "tercihen" ya da yazmıyorsa null. "Kız öğrenci yurdu" gibi işyeri adı cinsiyet şartı değildir.
- ehliyet: istenen sürücü belgesi sınıfları listesi, ör. ["B"], ["C","E"]. Forklift ehliyeti "G" sayılır. Sınıf yazmadan ehliyet isteniyorsa ["?"]. "Tercihen" ya da sadece "araç kullanabilen" ise null.
- askerlik: askerliğini yapmış / muaf / tecilli / ilişiği olmayan şartı varsa true, yoksa null.
- deneyim: "gerekli" (deneyimli, tecrübeli, en az X yıl, daha önce çalışmış; İŞKUR listesinden seçilen "İş Tecrübesi" ya da "Yeterli Mesleki/Teknik Bilgi ve Tecrübe" de gerekli sayılır), "gerekmez" (deneyimsiz olur, deneyim şartı aranmaz, yetiştirilmek üzere, yeni mezun, "deneyimli veya yetiştirilmek üzere"). "Tercih sebebi" ya da "tercihen" ise null.
- deneyim_yil: istenen en az yıl (sayı), yoksa null.
- vardiya: "var" (vardiyalı, 2/3 vardiya, gece vardiyası, birden çok vardiya saati), "yok" (tek vardiya, vardiyasız, vardiya: yok), yoksa null.
- servis: "var" ya da "yok" ("servis" kelimesi açıkça geçmeli; sadece semt listesi yetmez). yemek: "var" (yemek verilir, yemek kartı, yemek ücreti) ya da "yok". İşin kendisi yemek yapmaksa bu yemek hakkı değildir.
- tatil: "haftasonu" (cumartesi ve pazar tatil), "pazar" (sadece pazar tatil). Sadece "hafta içi 08-18" yazması ya da "haftada bir gün izin" tatil sayılmaz → null.`;

const PROMPT = ilanlar => `Aşağıda Türkiye'deki özel sektör iş ilanları var. Her ilan için şartları çıkar.
${KILAVUZ}

SADECE şu yapıda JSON döndür, anahtar ilan numarası:
{"1": {"yas_alt": null, "yas_ust": null, "cinsiyet": null, "ehliyet": null, "askerlik": null, "deneyim": null, "deneyim_yil": null, "vardiya": null, "servis": null, "yemek": null, "tatil": null}, "2": {...}}

${ilanlar.map((i, k) => `### İLAN ${k + 1}\nBaşlık: ${i.baslik}\n${i.govde || i.ozet || ''}`).join('\n\n')}`;

async function ogret(grup) {
  for (let deneme = 0; deneme < 5; deneme++) {
    try {
      const t0 = Date.now();
      const r = await fetch(AI, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: ORIGIN }, body: JSON.stringify({ input: PROMPT(grup), json: true }) });
      if (r.status === 429) { await wait(30000); continue; }
      if (!r.ok) throw new Error('AI ' + r.status);
      let t = ((await r.json()).text || '').replace(/^```(?:json)?\s*|\s*```$/g, '');
      const o = JSON.parse(t.match(/\{[\s\S]*\}/)[0]);
      const ms = Date.now() - t0;
      grup.forEach((i, k) => { i.ogretmen = o[String(k + 1)] || null; i.ogretmenMs = Math.round(ms / grup.length); });
      return;
    } catch (e) { console.log('öğretmen hatası', String(e).slice(0, 120)); await wait(8000); }
  }
}

const veri = JSON.parse(await fs.readFile(GIRDI, 'utf8'));
let eski = [];
try { eski = JSON.parse(await fs.readFile(CIKTI, 'utf8')); } catch {}
const hazir = new Map(eski.map(i => [i.id, i]));
const tarayici = await chromium.launch();
const page = await tarayici.newPage();
// İŞKUR ilan sayfası ancak arama yapıldıktan sonra açılıyor; önce ilin açık ilanlarını listele.
const satir = await iskur.listele(page, { kamu: false, il: IL, maxSayfa: 400 });
const link = new Map(satir.map(r => ['iskur-' + r.no, r.link]));
const acik = new Set(link.keys());
console.log(IL, 'listede açık ilan', acik.size);
const ilanlar = veri.ilanlar.filter(i => i.url && i.sektor === 'ozel' && (acik.has(i.id) || hazir.get(i.id)?.tum)).slice(0, ADET);
const sonuc = [];
let n = 0;
for (const i of ilanlar) {
  if (hazir.get(i.id)?.tum) { sonuc.push(hazir.get(i.id)); continue; }
  const k = { id: i.id, il: IL, baslik: i.baslik, url: i.url, ozet: i.ozet, nitelik: i.nitelik, kural: { et: i.et || [], yasAlt: i.yasAlt ?? null, yasUst: i.yasUst ?? null, cinsiyet: i.kadrolar?.[0]?.cinsiyet || null } };
  try {
    k.url = link.get(i.id) || i.url;
    await page.goto(k.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => /Öğrenim|Meslek Bilgileri/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
    const tum = await page.evaluate(() => document.body.innerText);
    if (/İlan bulunamadı/.test(tum) && tum.length < 300) throw new Error('ilan bulunamadı');
    k.tum = tum.slice(0, 15000);
    k.govde = govde(tum);
  } catch (e) { k.hata = String(e).slice(0, 160); }
  sonuc.push(k);
  if (++n % 50 === 0) { console.log(IL, n, 'ilan okundu'); await fs.writeFile(CIKTI, JSON.stringify(sonuc)); }
  await wait(500);
}
await tarayici.close();
await fs.writeFile(CIKTI, JSON.stringify(sonuc));
console.log(IL, 'metinler bitti', sonuc.length, 'hatalı', sonuc.filter(i => i.hata).length);

const ogretilecek = sonuc.filter(i => !i.ogretmen && i.govde);
for (let s = 0; s < ogretilecek.length; s += 8) {
  await ogret(ogretilecek.slice(s, s + 8));
  if ((s / 8) % 10 === 0) { console.log(IL, 'öğretmen', s, '/', ogretilecek.length); await fs.writeFile(CIKTI, JSON.stringify(sonuc)); }
  await wait(4000);
}
await fs.writeFile(CIKTI, JSON.stringify(sonuc));
console.log(IL, 'bitti. öğretmen etiketi olan', sonuc.filter(i => i.ogretmen).length);
