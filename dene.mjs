// Uygulamadaki "İlanı İŞKUR'da aç" bağlantısı, daha önce İŞKUR'a hiç girmemiş bir tarayıcıda doğrudan açılıyor mu?
import { chromium, devices } from 'playwright';
const L = ['https://esube.iskur.gov.tr/Istihdam/AcikIsIlanDetay.aspx?uiID=E57Eff3qqKhrpC2Fs4GJkQ%3d%3d&isyeriTuru=%C3%96zel',
  'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanDetay.aspx?uiID=EJgLT2I875rY0pLP%2fYn4Hg%3d%3d&isyeriTuru=%C3%96zel',
  'https://esube.iskur.gov.tr/Istihdam/AcikIsIlanDetay.aspx?uiID=Em4AlyXtVq2Zyub%2bb1tlIw%3d%3d&isyeriTuru=Kamu'];
const b = await chromium.launch();
for (const [ad, ayar] of [['bilgisayar', { locale: 'tr-TR' }], ['telefon', { ...devices['Pixel 7'], locale: 'tr-TR' }]]) for (const u of L) {
  const c = await b.newContext(ayar), p = await c.newPage();
  try { const r = await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForTimeout(2500);
    const t = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
    console.log(ad, r.status(), t.length, /Meslek Bilgileri/.test(t) ? 'İLAN AÇILDI' : 'AÇILMADI', '|', t.slice(0, 220), '| genişlik', await p.evaluate(() => [innerWidth, document.documentElement.scrollWidth]));
  } catch (e) { console.log(ad, 'hata', String(e).slice(0, 160)); }
  await c.close(); await new Promise(r => setTimeout(r, 1500));
}
await b.close();
