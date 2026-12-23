// Küçük Okur: Türkçe iş ilanından şart çıkaran küçük model. Bağımlılığı yok; tarayıcıda ve Node'da çalışır.
// Nasıl çalışır: metindeki aday kelimeleri bulur (servis, ehliyet, deneyimli, 25...), her birinin çevresine bakıp
// "bu gerçekten bir şart mı?" sorusuna öğrenilmiş ağırlıklarla (model.json) cevap verir.
const SIN={cinsiyet:['erkek','kadin'],askerlik:[true],deneyim:['gerekli','gerekmez'],vardiya:['var','yok'],servis:['var','yok'],yemek:['var','yok'],tatil:['haftasonu','pazar']};
const H='[a-zçğıöşüâîû0-9_]*';
const ADAY={cinsiyet:`(erkek|kadın|bayan|kız|hanım)${H}|bay|baylar|beyler`,askerlik:`asker${H}|terhis${H}|tecil${H}|muaf${H}`,
deneyim:`deney${H}|deneyiz${H}|dneyim${H}|tecrü${H}|tecru${H}|tecri${H}|vasıf${H}|y?e+tiştir${H}|yetişme${H}|yetiştirl${H}|mezun${H}|çalışmış|öğrenme${H}|öğretil${H}|öğretir${H}|öğretec${H}|eğitim`,
vardiya:`vardiya${H}|gece|\\d+`,servis:`serv${H}|güzergah${H}|güzergâh${H}`,yemek:`yeme[kğ]${H}|öğle${H}|öğün|kahvaltı${H}|yemekhane${H}`,
tatil:`tatil${H}|izin${H}|pazar|pazarı|pazarları|pazardır|pazartesi|cumartesi${H}|haftasonu${H}|sonu|kapalı|çalışılma${H}`};
for(const k in ADAY)ADAY[k]=new RegExp('^(?:'+ADAY[k]+')$');
const SINIF=new Set('a a1 a2 b b1 be c c1 c1e ce d d1 d1e de e f g m forklift otomobil motosiklet motor motorsiklet binek'.split(' '));
const SOZ={forklift:'G',otomobil:'B',motosiklet:'A',motor:'A',motorsiklet:'A',binek:'B'};
const SAYI={bir:1,iki:2,'üç':3,'dört':4,'beş':5,'altı':6,yedi:7,sekiz:8,dokuz:9,on:10};
const OLUM=new RegExp(`^(?:yok|yoktur|bulunma(?!k)${H}|bulunmuy${H}|değil${H}|olma(?:yan|dığı|dan|z)${H}|aranma(?!k)${H}|gerekm(?!ek)${H}|verilme(?!k)${H}|yapılma(?!k)${H})$`);
const CIRAK=/^(?:y?e+tiş|öğren|öğret|mezun|eğitim|vasıf)/,YET=/^(?:y?e+tiştir|yetişme|yetiştirl)/,SIZ=/^(?:vasıfsız|deneyimsiz|tecrübesiz|tecribesiz|deneyizsiz)/;
const TERCIH=new Set(['cinsiyet','askerlik','deneyim','yas','yil','ehl','ehv']);
const GEN=6,sayi=w=>/^\d+$/.test(w),kok=w=>sayi(w)?(w.length<3?'#':'###'):w.slice(0,5);

/** Kelimeler (t), kelimeden önceki ayraç (a: 0 yok, 1 virgül, 2 cümle sonu) ve metindeki yeri (yer). */
export function jetonla(s){
  const k=s.replace(/İ/g,'i').replace(/I/g,'ı').toLowerCase().replace(/–/g,'-');
  const t=[],a=[],yer=[];let son=0;
  for(const m of k.matchAll(/\d+|[a-zçğıöşüâîû]+|[-\/+:|\n]|[,.;•*?!]/g)){
    let w=m[0];if(/[,.;•*?!]/.test(w)){son=Math.max(son,w===','?1:2);continue}
    if(w==='\n')w='|';t.push(w);a.push(w==='|'?2:son);yer.push([m.index,m.index+w.length]);son=w==='|'?2:0}
  const tek=w=>/^[a-z]$/.test(w||'');
  for(let i=0;i<t.length-2;i++)if(tek(t[i])&&t[i+1]==='+'&&tek(t[i+2])&&!a[i+1]&&!a[i+2]){t.splice(i,3,t[i]+t[i+2]);yer.splice(i,3,[yer[i][0],yer[i+2][1]]);a.splice(i+1,2)}
  return {t,a,yer};
}
function pencere(t,i){
  const f=['m:'+kok(t[i]),'M:'+(sayi(t[i])?'#':t[i])],n=t.length,K={};
  for(let d=-GEN;d<=GEN;d++){if(!d)continue;const w=t[i+d];
    if(w!==undefined){const k=K[d]=kok(w);f.push(d+':'+k,(d<0?'L:':'R:')+k);if(Math.abs(d)<=3&&!sayi(w))f.push((d<0?'l:':'r:')+w)}else K[d]='$'}
  f.push(`x:${K[-1]}_${K[1]}`,`y:${K[-2]}_${K[-1]}`,`z:${K[1]}_${K[2]}`,`q:${K[1]}_${K[2]}_${K[3]}`,`p:${K[-3]}_${K[-2]}_${K[-1]}`);
  if(i+2<n&&'-/'.includes(t[i+1])&&sayi(t[i+2]))f.push('ab');
  if(i>=2&&'-/'.includes(t[i-1])&&sayi(t[i-2]))f.push('as');
  return f;
}
const terci=w=>w.startsWith('terci')||w.startsWith('terih');
/** 0 tercih değil, 1 belirsiz, 2 kesin tercih ("tercihen ...", "... tercih sebebidir") */
export function tercih(t,a,i){
  let v=0;
  for(let d=0;d<14;d++){const j=i-d;if(j<0)break;if(d&&terci(t[j])&&/[ea]n$/.test(t[j]))return v?1:2;if(a[j]===2)break;if(a[j]===1)v++}
  v=0;
  for(let d=1;d<10;d++){const j=i+d;if(j>=t.length||a[j]===2)break;if(a[j]===1)v++;
    if(terci(t[j])){if(t[j].startsWith('tercihen'))return !v&&(j+1>=t.length||a[j+1])?2:0;return v?1:2}
    if(t[j].startsWith('öncelik')||t[j].startsWith('avantaj'))return v?1:2}
  return 0;
}
/** Belgedeki farklı mesai aralıklarının sayısı (08:00-16:00 gibi) */
function saatler(t){const s=new Set();for(let i=0;i<t.length-2;i++)if(sayi(t[i])&&t[i+1]===':'&&sayi(t[i+2])&&t[i+2].length===2&&i+4<t.length&&'-/'.includes(t[i+3])&&sayi(t[i+4]))s.add(+t[i]+'_'+ +t[i+4]);return s.size}
function ek(k,t,a,i,b,saat){
  const f=b.slice(),n=t.length;let c=0;
  if(TERCIH.has(k)){c=tercih(t,a,i);if(c)f.push('TER','TER'+c);
    for(let d=1;d<6;d++){if(i-d<0||a[i-d+1]===2)break;if(/^(maks|max)/.test(t[i-d])||(t[i-d]==='fazla'&&i-d&&t[i-d-1]==='en')){f.push('MAKS');break}}}
  for(let d=0;d<6;d++){if(i+d>=n||(d&&a[i+d]===2))break;if(OLUM.test(t[i+d])){f.push('YOK','YOK'+d);break}}
  if(k==='vardiya')f.push('saat'+Math.min(4,saat));
  if(k==='deneyim'&&CIRAK.test(t[i])&&!t[i].startsWith('vasıflı'))f.push('CIR');
  if(i+1<n&&a[i+1])f.push('ay'+a[i+1]);if(a[i])f.push('on'+a[i]);
  return f;
}
function adaylar(k,t,a){
  const b=[],r=[],saat=k==='vardiya'?saatler(t):0,ekle=(v,i,x)=>r.push([v,i,pencere(t,i).concat(x||[],ek(k,t,a,i,b,saat))]);
  if(k==='deneyim'){if(t.some(w=>YET.test(w)))b.push('B:yetis');if(t.some(w=>SIZ.test(w)))b.push('B:siz');if(t.some((w,i)=>w==='yeni'&&(t[i+1]||'').startsWith('mezun')))b.push('B:yeni')}
  if(k==='cinsiyet'&&t.some(w=>w.startsWith('erkek')||w==='bay'||w==='baylar')&&t.some(w=>/^(kadın|bayan|hanım)/.test(w)))b.push('B:iki');
  let son=-9;
  t.forEach((w,i)=>{
    if(ADAY[k]){if(!ADAY[k].test(w))return;
      if(k==='vardiya'&&sayi(w)){if(saat<2||i-son<12||!(t[i+1]===':'||w==='24'))return;son=i}
      if(k==='deneyim'&&w.startsWith('mezun')&&t[i-1]!=='yeni')return;
      ekle(k==='deneyim'&&CIRAK.test(w)&&!w.startsWith('vasıflı')?true:null,i)}
    else if(k==='yas'){if(/^\d\d$/.test(w)&&+w>=14&&+w<=70)ekle(+w,i,['v'+Math.floor(+w/5)])}
    else if(k==='yil'){const v=/^\d\d?$/.test(w)?+w:SAYI[w];if(v&&v<=30)ekle(v,i,['v'+v])}
    else if(k==='ehl'){if(!SINIF.has(w))return;
      if(w==='forklift'&&!t.slice(Math.max(0,i-3),i+5).some(x=>x.startsWith('ehliyet')||x.startsWith('sürücü')))return;
      if((w==='binek'||w==='motor')&&!t.slice(i,i+4).some(x=>x.startsWith('ehliyet')))return;
      ekle(SOZ[w]||w.toUpperCase(),i)}
    else{if(t.slice(Math.max(0,i-4),i+4).some(x=>SINIF.has(x)))return;if(w.startsWith('ehliyet')||(w==='sürücü'&&(t[i+1]||'').startsWith('belge')))ekle(null,i)}
  });return r;
}
/** model.json'u alır, metin => {sonuc, kanit} fonksiyonu döndürür. kanit[alan] = {yer:[baş,son], emin:0-1} */
export function yukle(j){
  const M={};for(const k in j){const {o,b,s,q}=j[k],n=b.length,m=new Map();s.split(' ').forEach((x,i)=>m.set(x,i*n));M[k]={o,b,q,m,n}}
  return metin=>{
    const {t,a,yer}=jetonla(metin),r={},kanit={};
    const olas=k=>adaylar(k,t,a).map(([v,i,f])=>{const {o,b,q,m,n}=M[k],z=b.slice();for(const y of new Set(f)){const x=m.get(y);if(x!==undefined)for(let c=0;c<n;c++)z[c]+=q[x+c]*o}
      const e=Math.max(...z),p=z.map(x=>Math.exp(x-e)),T=p.reduce((x,y)=>x+y);return [v,p.map(x=>x/T),i]});
    for(const k in SIN){let en=.5,s=null;for(const [v,p,i] of olas(k))for(let c=1;c<p.length;c++){if(k==='deneyim'&&v&&c===1)continue;if(p[c]>en){en=p[c];s=SIN[k][c-1];kanit[k]=[i,en]}}r[k]=s}
    let x=.5,y=.5,z=.5;r.yas_alt=r.yas_ust=r.deneyim_yil=null;
    for(const [v,p,i] of olas('yas')){if(p[1]>x){x=p[1];r.yas_alt=v;kanit.yas_alt=[i,x]}if(p[2]>y){y=p[2];r.yas_ust=v;kanit.yas_ust=[i,y]}}
    for(const [v,p,i] of olas('yil'))if(p[1]>z){z=p[1];r.deneyim_yil=v;kanit.deneyim_yil=[i,z]}
    let e=[];for(const [v,p,i] of olas('ehl'))if(p[1]>.5&&!e.includes(v)){e.push(v);kanit.ehliyet=[i,p[1]]}
    if(!e.length)for(const [,p,i] of olas('ehv'))if(p[1]>.5){e=['?'];kanit.ehliyet=[i,p[1]]}
    r.ehliyet=e.length?e:null;
    for(const k in kanit)kanit[k]={yer:yer[kanit[k][0]],emin:kanit[k][1]};
    return {sonuc:r,kanit};
  };
}
