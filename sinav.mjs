// Küçük Okur'un kör sınavındaki ilanları öğretmene (Gemini) aynı kılavuzla bir kez okutur. Sonuç sonuc.json
import fs from 'node:fs/promises';
const AI = 'https://baran-ai.barankaplan1233.workers.dev';
const ORIGIN = 'https://barankaplan35.github.io';
const wait = ms => new Promise(r => setTimeout(r, ms));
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


const L = JSON.parse(await fs.readFile('sinav.json', 'utf8'));
for (let tur = 0; tur < 3; tur++) {
  const kalan = L.filter(i => !i.ogretmen); if (!kalan.length) break;
  for (let s = 0; s < kalan.length; s += 8) { await ogret(kalan.slice(s, s + 8)); console.log(tur, s, '/', kalan.length); await wait(4000); }
}
await fs.writeFile('sonuc.json', JSON.stringify(L.map(({ id, ogretmen, ogretmenMs }) => ({ id, ogretmen, ogretmenMs }))));
console.log('cevap gelen', L.filter(i => i.ogretmen).length, '/', L.length);
