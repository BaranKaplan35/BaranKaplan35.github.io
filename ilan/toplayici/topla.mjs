// İlan toplayıcı: ilan.gov.tr'deki kamu personel alımı ilanlarını, sayfayı normal bir
// ziyaretçi gibi açarak okur; her yeni ilanın metnini yapay zekâyla özetleyip
// ilan/veri/ilanlar.json dosyasına yazar. Akademik kadro ilanları atlanır.
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import * as iskur from './iskur.mjs';
import { oku, govde, TAM } from './okur.mjs';

// Eski kayıtlardaki yarım deneyim satırlarını düzelt ("1 Yıl  3 deneyim" -> "1 yıl 3 ay deneyim")
const deneyimDuzelt = i => {
  if (!i || !Array.isArray(i.ekSartlar)) return i;
  i.ekSartlar = i.ekSartlar.map(s => { const m = s.match(/^(.*) alanında (.*) deneyim$/); if (!m) return s; const d = iskur.deneyimMetni(m[2]); return d ? `${m[1]} alanında ${d} deneyim` : null; }).filter(Boolean);
  return i;
};
import { kpssDuyurular } from './osym.mjs';
// Etiketler (servis var, yemek var...) uygulamayla aynı kuraldan çıksın diye eslestir.js burada da kullanılır
globalThis.window = globalThis;
await import('../eslestir.js');

const BASE = 'https://www.ilan.gov.tr';
const LIST = p => `${BASE}/ilan/tum-ilanlar/personel-alimi?ats=5&currentPage=${p}`;
const AI = 'https://baran-ai.barankaplan1233.workers.dev';
const ORIGIN = 'https://barankaplan35.github.io';
const OUT = new URL('../veri/ilanlar.json', import.meta.url);
// MOD=kamu: ilan.gov.tr + İŞKUR kamu + TYP + ÖSYM.  MOD=ozel IL=<il>: tek ilin özel sektör ilanları.
const MOD = process.env.MOD || 'kamu', IL = process.env.IL || '';
const LOG = new URL(`../veri/son-calisma${MOD === 'ozel' ? '-' + (process.env.IL || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c])).replace(/[^a-z0-9]+/g, '-') : ''}.json`, import.meta.url);
const MAX_PAGES = 15;       // 12 ilan/sayfa
const MAX_NEW = 80;         // bir çalışmada en fazla bu kadar yeni ilan okunur
const PAUSE = 1500;
const SURUM = 3;   // okuma tarifi değişince artırılır, eski ilanlar yeniden okunur
const TAZELE = +(process.env.TAZELE || 200);   // tam metni henüz okunmamış eski özel ilanlardan bir çalışmada yeniden açılacak sayı
// Süre bütçesi: İŞKUR yavaşladığında iş GitHub'ın sınırına takılıp topladıklarını kaybetmesin; kalanı sonraki çalışmaya bırakılır
const BASLANGIC = Date.now(), SURE = +(process.env.SURE_DK || 40) * 6e4;
const vakitVar = () => Date.now() - BASLANGIC < SURE;
iskur.sinir.son = BASLANGIC + SURE;
// Özel sektör ilanları toplanan iller. maxSayfa: İŞKUR listesinde gezilecek sayfa (15 ilan/sayfa),
// maxDetay: bir çalışmada açılacak yeni ilan sayısı (büyük illerde birkaç çalışmada dolar).
const OZEL_ILLER = [
  { il: 'İzmir', maxSayfa: 150, maxDetay: 700 },
  { il: 'Manisa', maxSayfa: 80, maxDetay: 600 },
  { il: 'İstanbul', maxSayfa: 300, maxDetay: 700 },
  { il: 'Ankara', maxSayfa: 200, maxDetay: 700 },
  { il: 'Bursa', maxSayfa: 150, maxDetay: 700 },
  { il: 'Kocaeli', maxSayfa: 150, maxDetay: 700 },
];
const slug = s => s.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c])).replace(/[^a-z0-9]+/g, '-');       // çıkarım şeması değişince eski ilanlar yeniden okunur

const wait = ms => new Promise(r => setTimeout(r, ms));
const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // TR tarihi
const log = { basla: new Date().toISOString(), listelenen: 0, yeni: 0, okunan: 0, hatalar: [] };

async function load() {
  try { return JSON.parse(await fs.readFile(OUT, 'utf8')); } catch { return { guncelleme: null, ilanlar: [] }; }
}

function meta(text, label) {
  const m = text.match(new RegExp(label + '\\s*\\n\\s*([^\\n]+)'));
  return m ? m[1].trim() : null;
}

function trDate(s) { // 26.11.2026 -> 2026-11-26
  const m = s && s.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

const PROMPT = (meta, text) => `Aşağıda bir Türkiye kamu personel alımı ilanının resmi metni var. Metni dikkatle oku ve SADECE aşağıdaki JSON yapısında cevap ver. Metinde olmayan bilgiyi uydurma, bilinmiyorsa null yaz.

{
  "baslik": "kısa ilan başlığı",
  "il": "işe alınacakların çalışacağı il, 'İzmir' gibi yaz. Kurumun merkezine ya da merkez teşkilatına alım yapılıyorsa merkezin olduğu il (bakanlık ve genel müdürlüklerde Ankara). Yalnızca metinde kadroların birden çok ilde ya da taşra teşkilatında olduğu yazıyorsa 'Türkiye geneli'",
  "ilce": "ilçe varsa, yoksa null",
  "tur": "isci | memur | sozlesmeli | gecici | diger",
  "kadroSayisi": toplam alınacak kişi sayısı (sayı) ya da null,
  "kadrolar": [ { "unvan": "...", "sayi": sayı|null, "ogrenimMin": "ilkokul|ortaokul|lise|onlisans|lisans|yukseklisans|null", "ogrenimMax": "daha yüksek mezunlar başvuramıyorsa aynı değerlerden biri; 'en az lise' gibi yalnız alt sınır varsa null", "bolum": "aranan bölüm/alan (öğrenim düzeyini buraya yazma) ya da null", "cinsiyet": "kadin | erkek | farketmez" } ]  (en fazla 15 kadro yaz; daha fazlaysa benzerlerini tek satırda birleştir),
  "kpss": { "gerekli": true|false, "puanTurleri": ["P94", ...], "tabanPuan": sayı|null },
  "yasUst": üst yaş sınırı (sayı) ya da null,
  "ozelGrup": ilanın tamamı yalnızca belli bir gruba açıksa "engelli", "eski hükümlü" ya da "tmy" (terörle mücadelede yaralananlar), değilse null,
  "ikamet": "ilce | il | yok | belirsiz"  (başvuru için o ilçede/ilde ikamet etme şartı var mı; İŞKUR işçi alımlarında Adres Kayıt Sistemi'ndeki yerleşim yeri esas alınıyorsa ilanın düzeyine göre ilce ya da il yaz),
  "basvuruYolu": "İŞKUR | Kariyer Kapısı | e-Devlet | Kurum sitesi | Şahsen/Posta | Diğer",
  "basvuruBaslangic": "YYYY-MM-DD" ya da null,
  "sonBasvuru": "YYYY-MM-DD" ya da null (metinde "yayımlandığı tarihten itibaren N gün" gibi bir ifade varsa yayım tarihinden hesapla),
  "iptal": true|false (bu bir iptal/erteleme/düzeltme duyurusu mu),
  "ekSartlar": ["ehliyet, sertifika, boy-kilo, askerlik gibi önemli ek şartlar; en fazla 5 kısa madde"],
  "ozet": "ilanı 1-2 sade Türkçe cümleyle özetle: kim, kaç kişi, hangi eğitimle, nasıl başvurulur"
}

İlan bilgileri: kurum: ${meta.kurum || '-'} | şehir: ${meta.sehir || '-'} | yayım tarihi: ${meta.yayim || '-'}

İLAN METNİ:
${text.slice(0, 11000)}`;

const KISA = '\n\nÖNEMLİ: Cevabın kısa olsun yoksa yarıda kesiliyor. kadrolar en fazla 6 satır (benzerleri birleştir), bolum alanı en fazla 8 kelime, ekSartlar en fazla 3 kısa madde, ozet tek cümle.';

// Yapay zekâ cevabı uzunluk sınırında yarıda kesilirse: son tam kadroya kadar kes, açık parantezleri kapat.
function onar(t) {
  t = t.slice(t.indexOf('{'));
  for (let son = t.length; son > 50; son = t.lastIndexOf('}', son - 1)) {
    let p = t.slice(0, son + 1), yigin = [], tirnak = false;
    for (let i = 0; i < p.length; i++) {
      const c = p[i];
      if (c === '"' && p[i - 1] !== '\\') tirnak = !tirnak;
      else if (!tirnak && (c === '{' || c === '[')) yigin.push(c === '{' ? '}' : ']');
      else if (!tirnak && (c === '}' || c === ']')) yigin.pop();
    }
    if (tirnak) continue;
    try { return JSON.parse(p.replace(/,\s*$/, '') + yigin.reverse().join('')); } catch {}
  }
  return null;
}

// Yapay zekâ il adını bazen "MUĞLA" diye veriyor
const adYaz = s => s && s === s.toLocaleUpperCase('tr-TR') ? s.toLocaleLowerCase('tr-TR').replace(/(^|[\s-])\S/g, c => c.toLocaleUpperCase('tr-TR')) : s;
async function extract(m, text) {
  for (let deneme = 0; deneme < 3; deneme++) {
    try {
      const r = await fetch(AI, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
        body: JSON.stringify({ input: PROMPT(m, text) + (deneme ? KISA : ''), json: true }),
      });
      if (r.status === 429) { await wait(20000); continue; }
      if (!r.ok) throw new Error('AI ' + r.status);
      let t = (await r.json()).text || '';
      t = t.replace(/^```(?:json)?\s*|\s*```$/g, '');
      try { return JSON.parse(t.match(/\{[\s\S]*\}/)[0]); }
      catch (e) { const o = onar(t); if (o && deneme >= 1) { o.kesik = true; return o; } throw e; }
    } catch (e) {
      if (deneme === 2) throw e;
      await wait(4000);
    }
  }
}

// Özel sektör metnindeki yaş, cinsiyet, ehliyet ve tecrübe cümleleri. Bildirim servisi uzun metinleri
// (ozet, nitelik) sildiği için eslestir.js bu kısa alanı okur; ayırma kuralı eslestir.js ile aynı kalmalı.
const metinCumleleri = i => [i.nitelik, i.ozet].filter(Boolean).join('\n').split(/[\n•*;]|\.\s|,\s|\s-\s/).map(s => s.trim())
  .filter(s => /yaş|erkek|(^|\s)bay\s|bayan|kadın|ehliyet|sürücü belge|araç kullan|tecrübe|deneyim/i.test(s.toLocaleLowerCase('tr-TR'))).map(s => s.slice(0, 200)).slice(0, 12);

// Telefona inen dosya küçülsün: özel ilanlarda hep aynı ya da boş olan alanlar yazılmaz (uygulama yokluğunu boş sayar).
// ms yalnızca Küçük Okur'un henüz okumadığı ilanlarda gerekir.
function sadelestir(i) {
  if (i.sart) delete i.ms;
  delete i.kpss; delete i.ikamet;
  for (const k of ['kurum', 'ozelGrup', 'yasAlt', 'yasUst', 'nitelik', 'kadroSayisi']) if (i[k] == null) delete i[k];
  for (const k of i.kadrolar || []) if (k.bolum == null) delete k.bolum;
  return i;
}

// Uygulamanın yükleyeceği özel sektör dosyaları: yalnızca toplanmış olanlar
async function mevcutIller() {
  const l = [];
  for (const { il } of OZEL_ILLER) {
    const dosya = `ozel-${slug(il)}.json`;
    try { const d = JSON.parse(await fs.readFile(new URL('../veri/' + dosya, import.meta.url), 'utf8')); l.push({ il, dosya, adet: (d.ilanlar || []).length }); } catch {}
  }
  return l;
}

// İŞKUR özel sektör ilanları: tek il, ayrı dosya
async function ozelTopla(page, { il, maxSayfa, maxDetay }) {
  log.iskurOzel = log.iskurOzel || {};
  const dosya = new URL(`../veri/ozel-${slug(il)}.json`, import.meta.url);
  let eski = { ilanlar: [] };
  try { eski = JSON.parse(await fs.readFile(dosya, 'utf8')); } catch {}
  const onceki = new Map(eski.ilanlar.map(i => [i.id, deneyimDuzelt(i)]));
  // Açılmış ilanların tam metni GitHub'ın iş önbelleğinde saklanır (siteye konmaz). Model ya da kural gelişince ilan sayfasını yeniden açmak gerekmez.
  const metinDosya = new URL(`../metin/${slug(il)}.json`, import.meta.url), metinler = new Map();
  try { JSON.parse(await fs.readFile(metinDosya, 'utf8')).forEach(m => m.govde && metinler.set(m.id, m)); } catch {}
  const st = log.iskurOzel[il] = { listelenen: 0, okunan: 0 };
  try {
    const satir = await iskur.listele(page, { kamu: false, il, maxSayfa });
    st.listelenen = satir.length;
    if (satir.yarim) st.yarim = satir.yarim;
    const sonuc = [];
    let acilan = 0, tazelenen = 0;
    for (const r of satir) {
      const id = 'iskur-' + r.no;
      if (onceki.has(id) && r.link) onceki.get(id).url = r.link;   // eski numaralı adresler artık açılmıyor
      const eskisi = onceki.get(id);
      if (eskisi && !eskisi.eksik && (eskisi.tam >= TAM || metinler.has(id) || tazelenen >= TAZELE || !vakitVar())) { sonuc.push(eskisi); continue; }
      if (eskisi && !eskisi.eksik) {   // eski ilan: Küçük Okur tam metni okusun diye bir kez daha açılır
        tazelenen++;
        try { sonuc.push({ ...(await iskur.detay(page, r, false)), eklendi: eskisi.eklendi }); st.tazelenen = (st.tazelenen || 0) + 1; }
        catch { sonuc.push(eskisi); }
        await wait(600);
        continue;
      }
      if (acilan >= maxDetay || !vakitVar()) { sonuc.push(onceki.get(id) || { ...iskur.satirdan(r, false), eklendi: today() }); continue; }
      try { sonuc.push({ ...(await iskur.detay(page, r, false)), eklendi: today() }); acilan++; st.okunan++; }
      catch (e) { log.hatalar.push({ id, hata: String(e).slice(0, 160) }); }
      await wait(600);
    }
    if (satir.length) {
      const t = today();
      const koru = iskur.korunacak(eski.ilanlar, satir, t);
      if (koru.length) { sonuc.push(...koru); st.korunan = koru.length; }
      const ilanlar = sonuc.filter(i => !i.sonBasvuru || i.sonBasvuru >= t).sort((a, b) => (b.eklendi || '').localeCompare(a.eklendi || '') || (a.sonBasvuru || '9').localeCompare(b.sonBasvuru || '9'));
      for (const i of ilanlar) {
        const acildi = /Meslek Bilgileri/.test(i.sayfa || ''), metin = i.sayfa && govde(i.sayfa); delete i.sayfa;
        if (metin) metinler.set(i.id, { id: i.id, il, baslik: i.baslik, govde: metin });
        const okunacak = metin || ((i.tam || 0) < TAM && metinler.has(i.id) ? metinler.get(i.id).govde : '');
        if (i.eksik) { i.ms = metinCumleleri(i); delete i.et; i.et = globalThis.Eslestir.etiketler(i); }
        else if (okunacak || !i.tam) { oku(i, okunacak); if (acildi) i.tam = TAM; }   // tam metni zaten okunmuş ilanın sonucu korunur
        sadelestir(i);
      }
      const saklanan = ilanlar.map(i => metinler.get(i.id)).filter(Boolean);
      await fs.mkdir(new URL('../metin/', import.meta.url), { recursive: true });
      await fs.writeFile(metinDosya, JSON.stringify(saklanan));
      st.metin = saklanan.length;
      st.tamMetin = ilanlar.filter(i => i.tam).length;
      await fs.writeFile(dosya, JSON.stringify({ guncelleme: new Date().toISOString(), kaynak: 'İŞKUR', il, ilanlar }));
      st.toplam = ilanlar.length;
      st.eksik = ilanlar.filter(i => i.eksik).length;
    }
  } catch (e) { log.hatalar.push({ kaynak: 'iskur-ozel-' + il, hata: String(e).slice(0, 300) }); }
}

async function main() {
  if (MOD === 'ozel') {
    const cfg = OZEL_ILLER.find(x => x.il === IL);
    if (!cfg) throw new Error('Bilinmeyen il: ' + IL);
    const browser = await chromium.launch();
    const page = await browser.newPage({ locale: 'tr-TR', userAgent: 'Mozilla/5.0 (ilan-takip; ogrenci projesi; github.com/BaranKaplan35)' });
    await ozelTopla(page, cfg);
    await browser.close();
    log.bitir = new Date().toISOString();
    await fs.writeFile(LOG, JSON.stringify(log, null, 1));
    console.log(JSON.stringify(log));
    return;
  }
  const data = await load();
  const known = new Map(data.ilanlar.map(i => [i.id, deneyimDuzelt(i)]));
  let duyurular = data.duyurular || [];
  // Her adımdan sonra kaydet: İŞKUR yavaşlayıp iş yarıda kalınca o ana kadar okunanlar kaybolmasın.
  // Süresi geçenler atılır, son başvurusu yakın olan üste gelir.
  const kaydet = async () => {
    const t = today(), ilanlar = [...known.values()].filter(i => !i.sonBasvuru || i.sonBasvuru >= t).sort((a, b) => (a.sonBasvuru || '9999').localeCompare(b.sonBasvuru || '9999'));
    log.toplam = ilanlar.length;
    await fs.writeFile(OUT, JSON.stringify({ guncelleme: new Date().toISOString(), kaynaklar: ['ilan.gov.tr', 'İŞKUR'], duyurular, ozelIller: await mevcutIller(), ilanlar }, null, 1));
    await fs.writeFile(LOG, JSON.stringify(log, null, 1));
  };
  // Bir sayfa takılıp kalırsa GitHub işi iptal ediyor ve hiçbir şey kaydedilmiyordu: süre dolunca eldekiyle kendimiz bitirelim
  const bekci = setTimeout(async () => {
    log.hatalar.push({ kaynak: 'sure', hata: 'Süre doldu, o ana kadar okunanlar kaydedildi' });
    await kaydet().catch(() => {}); console.log(JSON.stringify(log)); process.exit(0);
  }, SURE);
  const browser = await chromium.launch();
  const page = await browser.newPage({ locale: 'tr-TR', userAgent: 'Mozilla/5.0 (ilan-takip; ogrenci projesi; github.com/BaranKaplan35)' });

  // 1) Listeyi sayfa sayfa gez
  const listed = new Map();
  for (let p = 1; p <= MAX_PAGES; p++) {
    await page.goto(LIST(p), { waitUntil: 'domcontentloaded', timeout: 60000 });
    try { await page.waitForSelector('a[href^="/ilan/"]', { timeout: 20000 }); } catch { break; }
    await wait(1500);
    const links = await page.$$eval('a[href^="/ilan/"]', as => as
      .map(a => ({ href: a.getAttribute('href'), text: a.innerText.trim() }))
      .filter(x => /^\/ilan\/\d+\//.test(x.href)));
    let added = 0;
    for (const l of links) {
      const id = l.href.split('/')[2];
      if (!listed.has(id)) { listed.set(id, l); added++; }
    }
    if (!added) break;
    await wait(PAUSE);
  }
  log.listelenen = listed.size;

  // 2) Yeni ilanların detayını oku
  const fresh = [...listed.entries()]
    .filter(([id, l]) => (!known.has(id) || known.get(id).v !== SURUM) && !/akademik-personel-alimlari/.test(l.href));
  log.yeni = fresh.length;
  for (const [id, l] of fresh.slice(0, MAX_NEW)) {
    try {
      const url = BASE + encodeURI(decodeURI(l.href));
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction(() => /İlan Bilgileri/.test(document.body.innerText), null, { timeout: 25000 });
      const [text, body] = await page.evaluate(() => [(document.querySelector('main') || document.body).innerText, document.body.innerText]);
      const m = {
        kurum: meta(body, 'İlan Sahibi'),
        no: meta(body, 'İlan Numarası'),
        sehir: meta(body, 'Şehir'),
        yayim: trDate(meta(body, 'Resmî Gazete Yayım Tarihi') || meta(body, 'Yayım Tarihi') || meta(body, 'İlan Tarihi') || meta(body, 'Yayın Tarihi') || (body.slice(body.lastIndexOf('İlan Bilgileri')).match(/\d{2}\.\d{2}\.\d{4}/) || [])[0]),
      };
      const x = await extract(m, text);
      x.il = adYaz(x.il); x.ilce = adYaz(x.ilce);
      known.set(id, { id, url, kaynak: 'ilan.gov.tr', kurum: m.kurum, ilanNo: m.no, sehir: m.sehir, yayim: m.yayim, ...x, v: SURUM, eklendi: known.get(id)?.eklendi || today(), ...(known.get(id)?.yerler ? { yerler: known.get(id).yerler, yerlerTam: known.get(id).yerlerTam, iskurUrl: known.get(id).iskurUrl } : {}) });
      log.okunan++;
    } catch (e) {
      log.hatalar.push({ id, hata: String(e).slice(0, 200) });
    }
    await wait(PAUSE);
  }

  await kaydet();

  // 3) ÖSYM KPSS tercih / yerleştirme duyuruları (kısa sürüyor, İŞKUR'dan önce)
  try {
    const d = await kpssDuyurular(page);
    if (d.atlandi) log.osym = d.atlandi;
    else if (!d.duyurular.length && duyurular.length) { log.osym = 0; log.hatalar.push({ kaynak: 'osym', hata: 'Sayfada duyuru görünmedi, eldekiler korundu' }); }
    else { duyurular = d.duyurular; log.osym = d.duyurular.length; }
  } catch (e) { log.hatalar.push({ kaynak: 'osym', hata: String(e).slice(0, 300) }); }
  await kaydet();

  // 4) İŞKUR kamu işçi ilanları (tüm Türkiye)
  log.iskurKamu = { listelenen: 0, okunan: 0 };
  try {
    const satir = await iskur.listele(page, { kamu: true });
    log.iskurKamu.listelenen = satir.length;
    const gorulen = new Set(satir.map(r => 'iskur-' + r.no));
    const koru = new Set(iskur.korunacak([...known.values()].filter(i => i.kaynak === 'İŞKUR' && i.tur !== 'typ'), satir, today()).map(i => i.id));
    for (const [id, i] of known) if (i.kaynak === 'İŞKUR' && !gorulen.has(id) && !koru.has(id)) known.delete(id); // kapanan ilanlar
    // Bakanlıkların büyük alımları İŞKUR'da il il ayrı ilan olarak duruyor. ilan.gov.tr'deki tek ilana bağlanır,
    // hangi ilde kaç kişi alınacağı "yerler"e yazılır. Eşleşme liste satırından anlaşılır, sayfayı açmak gerekmez.
    const resmi = [...known.values()].filter(i => i.kaynak !== 'İŞKUR'), yerler = new Map();
    for (const r of satir) {
      const id = 'iskur-' + r.no;
      if (known.has(id)) continue;
      const kisa = iskur.satirdan(r, true), es = resmi.find(i => iskur.ayniMi(kisa, i));
      if (es) { if (!yerler.has(es)) yerler.set(es, []); yerler.get(es).push(iskur.yer(r, kisa)); continue; }
      if (!vakitVar()) { log.iskurKamu.kalan = (log.iskurKamu.kalan || 0) + 1; continue; }   // sonraki çalışmada açılır
      try {
        const x = await iskur.detay(page, r, true);
        known.set(id, { ...x, v: SURUM, eklendi: today() });
        log.iskurKamu.okunan++;
      } catch (e) { log.hatalar.push({ id, hata: String(e).slice(0, 200) }); }
      await wait(PAUSE);
    }
    for (const i of resmi) {
      const l = yerler.get(i);
      if (l && (satir.yarim === false || l.length >= (i.yerler || []).length)) {
        i.yerler = l; i.iskurUrl = l[0].url; i.yerlerTam = satir.yarim === false;
        if (i.yerlerTam && new Set(l.map(y => y.il)).size === 1 && l[0].il) i.il = l[0].il;   // hepsi tek ildeymiş
      }
      else if (!l && satir.yarim === false && i.yerler) { delete i.yerler; delete i.yerlerTam; delete i.iskurUrl; }   // İŞKUR'daki ilanları kapanmış
    }
    log.iskurKamu.eslesen = [...yerler.values()].reduce((a, l) => a + l.length, 0);
  } catch (e) { log.hatalar.push({ kaynak: 'iskur-kamu', hata: String(e).slice(0, 300) }); }
  await kaydet();

  // 5) TYP (Toplum Yararına Program), tüm Türkiye. Liste okunamazsa eldekiler kalır.
  log.typ = 0;
  try {
    const l = await iskur.typ(page);
    for (const [id, i] of known) if (i.tur === 'typ') known.delete(id);
    for (const x of l) { known.set(x.id, { ...x, v: SURUM, eklendi: today() }); log.typ++; }
  } catch (e) { log.hatalar.push({ kaynak: 'typ', hata: String(e).slice(0, 300) }); }

  clearTimeout(bekci);
  await browser.close().catch(() => {});
  log.bitir = new Date().toISOString();
  await kaydet();
  console.log(JSON.stringify(log));
}

main().catch(async e => {
  log.hatalar.push({ genel: String(e).slice(0, 500) });
  await fs.writeFile(LOG, JSON.stringify(log, null, 1)).catch(() => {});
  console.error(e);
  process.exit(1);
});
