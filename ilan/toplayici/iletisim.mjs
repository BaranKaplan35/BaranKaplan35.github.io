// İşverenin ilan metnine başvuru için yazdığı telefon ve e-posta. Yazmıyorsa null döner.
// Sonuç: { tel: ['05321234567', ...], eposta: ['ik@firma.com', ...] } (en fazla ikişer tane)
const TEL = /(?<![\d.,/])(?:\+?90[\s.\-)]*|\(?0[\s.\-(]*)?\(?([2-5]\d{2})\)?[\s.\-/]*(\d{3})[\s.\-]*(\d{2})[\s.\-]*(\d{2})(?![\d]|[.,]\d)/g;
const EPOSTA = /[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi;
export function iletisimBul(metin) {
  const t = metin.replace(/\u00a0/g, ' '), tel = [], eposta = [];
  for (const m of t.matchAll(TEL)) {
    // Alan kodu gerçek bir kod olmalı: 5xx cep, 2xx-4xx şehir. Başında 0 yoksa ve cep değilse telefon sayma (ilan ya da vergi numarası olabilir).
    const no = m[1] + m[2] + m[3] + m[4], sifirli = /^[^\d]*(\+?90|0)/.test(m[0]) || /^\([2-4]\d\d\)/.test(m[0]);   // "(232) 281 ..."
    if (!sifirli && !/^5[0-5]/.test(no)) continue;
    if (/^5/.test(no) ? !/^5[0-5]\d/.test(no) : !/^(2[1-9]|3[1-9]|4[1-9])\d/.test(no)) continue;
    if (/^(\d)\1+$/.test(no.slice(3))) continue;
    if (/(iban|tr\d\d|vergi|ilan no|sicil)[^\n]{0,20}$/i.test(t.slice(Math.max(0, m.index - 30), m.index))) continue;
    if (!tel.includes('0' + no)) tel.push('0' + no);
  }
  for (const m of t.matchAll(EPOSTA)) { const e = m[0].toLowerCase().replace(/ı/g, 'i').replace(/\.+$/, ''); if (!eposta.includes(e)) eposta.push(e); }
  return tel.length || eposta.length ? { ...(tel.length ? { tel: tel.slice(0, 2) } : {}), ...(eposta.length ? { eposta: eposta.slice(0, 2) } : {}) } : null;
}
