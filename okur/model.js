// Küçük Okur 3: Türkçe iş ilanından şart çıkaran küçük model. Bağımlılığı yok; tarayıcıda ve Node'da çalışır.
// Nasıl çalışır: metindeki aday kelimeleri bulur (servis, ehliyet, deneyimli, 25...), her birinin çevresine bakıp
// "bu gerçekten bir şart mı?" sorusuna öğrenilmiş ağırlıklarla (model.json) cevap verir.
const SIN={cinsiyet:['erkek','kadin'],askerlik:[true],deneyim:['gerekli','gerekmez'],vardiya:['var','yok'],servis:['var','yok'],yemek:['var','yok'],tatil:['haftasonu','pazar']};
const H='[a-zçğıöşüâîû0-9_]*';
const ADAY={cinsiyet:`(erkek|kadın|bayan|kız|hanım)${H}|bay|baylar|beyler`,askerlik:`a?asker${H}|terhis${H}|tecil${H}|muaf${H}`,
deneyim:`deney${H}|deneyiz${H}|dneyim${H}|tecrü${H}|tecru${H}|tecri${H}|vasıf${H}|y?e+tiştir${H}|yetişme${H}|yetiştirl${H}|mezun${H}|çalışmış|öğrenme${H}|öğretil${H}|öğretir${H}|öğretec${H}|eğitim`,
vardiya:`vardiya${H}|gece|aralık`,servis:`serv${H}|serrv${H}|güzergah${H}|güzergâh${H}`,yemek:`yeme[kğ]${H}|öğle${H}|öğün|kahvaltı${H}|yemekhane${H}|multinet|setcard|sodexo|ticket`,
tatil:`tatil${H}|izin${H}|pazar|pazarı|pazarları|pazardır|pazartesi|cumartesi${H}|haftasonu|haftaiçi|kapalı|çalışılma${H}`};
for(const k in ADAY)ADAY[k]=new RegExp('^(?:'+ADAY[k]+')$');
const SINIF=new Set('a a1 a2 b b1 be c c1 c1e ce d d1 d1e de e f g m forklift otomobil motosiklet motor motorsiklet binek'.split(' '));
const SOZ={forklift:'G',otomobil:'B',motosiklet:'A',motor:'A',motorsiklet:'A',binek:'B'};
const SAYI={bir:1,iki:2,'üç':3,'dört':4,'beş':5,'altı':6,yedi:7,sekiz:8,dokuz:9,on:10};
const OLUM=new RegExp(`^(?:yok|yoktur|bulunma(?!k)${H}|bulunmuy${H}|değil${H}|olma(?:yan|dığı|dan|z)${H}|aranma(?!k)${H}|gerekm(?!ek)${H}|verilme(?!k)${H}|yapılma(?!k)${H}|farketm${H}|etmez|etmiyor)$`);
const CIRAK=/^(?:y?e+tiş|öğren|öğret|mezun|eğitim|vasıf)/,YET=/^(?:y?e+tiştir|yetişme|yetiştirl)/,SIZ=/^(?:vasıfsız|deneyimsiz|tecrübesiz|tecribesiz|deneyizsiz)/;
// "kadın giyim", "kız öğrenci yurdu" kişiyi değil eşyayı ya da yeri anlatır
const ESYA=/^(?:giyim|kıyafet|giysi|terzi|kuaför|berber|ayakkabı|çanta|tekstil|moda|öğrenci|yurt|yurdu|reyon|koleksiyon|ürün|müşteri|hasta|saç|tuvalet|wc$|lavabo|soyunma|giyinme|konfeksiyon|elbise|pantolon|gömlek|triko|abiye|çocuk|misafir|sporcu|futbol|voleybol|basketbol|bakım[ıe]?$|hijyen|bağ[ıi]?$)/;
const TERCIH=new Set(['cinsiyet','askerlik','deneyim','yas','yil','ehl','ehv']);
const CMT=new Set(['ctesi','cmt','cmts','cmtesi','cumartsi','cumertesi','ctese','cumaertesi','cmrts']),VEYA=new Set(['veya','yada','ya','/','da','yahut']);
const ARA=/^(?:güzerg|im[kg]|hizmet|ücret|kart|var$|\/$|durum|para|servis)/,OLUR=/^(?:var|mevcut|sağlan|bulunmakta|veril(?!me[^k])|karşıla)/,ACIK=/^(?:öğren|y?e+tiş|istek|geliştir|hedefle|kazan|deneyimsiz|tecr[üi][bc]esiz)/;
const TATIL=[['CMT','cumartesi'],['PZR','pazar'],['HS','haftasonu'],['HI','haftaiçi'],['ARA','aralık'],['SAAT','saat']],BIR=new Set(['iki','ayda','diğer','dönüşümlü','yarım','yarın']);
const TOK=/(?<!\d)(?<!\d[.,])(\d{1,2})(?:[^\S\n]?:[^\S\n]?|[.,])(\d\d)(?![\d]|[.,]\d)|\d+|[a-zçğıöşüâîû]+|[-\/+:|\n]|[,.;•*?!]/g;
const GEN=6,sayi=w=>/^\d+$/.test(w),kok=w=>sayi(w)?(w.length<3?'#':'###'):w.slice(0,5),harf=w=>/^[a-zçğıöşüâîû]$/.test(w||'');

/** Kelimeler (t), kelimeden önceki ayraç (a: 0 yok, 1 virgül, 2 cümle sonu), metindeki yeri (yer), mesai aralıkları (R).
 *  Saatler tek kelimeye iner (08.30-17.30 -> aralık), kısaltmalar açılır (c.tesi -> cumartesi, h.içi -> haftaiçi). */
export function jetonla(s){
  const k=s.replace(/İ/g,'i').replace(/I/g,'ı').toLowerCase().replace(/[–—]/g,'-');
  const t=[],a=[],y=[],sa=new Map();let son=0;
  for(const m of k.matchAll(TOK)){
    let w=m[0];const b=m.index,e=b+w.length;
    if(m[1]!==undefined){
      if(+m[1]<=24&&+m[2]<60){sa.set(t.length,+m[1]+m[2]/60);t.push('saat');a.push(son);y.push([b,e]);son=0;continue}
      t.push(m[1],m[2]);a.push(son,w.includes(',')?1:2);y.push([b,b+m[1].length],[e-2,e]);son=0;continue}
    if(/[,.;•*?!]/.test(w)){son=Math.max(son,w===','?1:2);continue}
    if(w==='\n')w='|';t.push(w);a.push(w==='|'?2:son);y.push([b,e]);son=w==='|'?2:0}
  const T=[],A=[],Y=[],R=[],n=t.length;
  for(let i=0;i<n;){
    const w=t[i],w1=t[i+1]||'',w2=t[i+2]||'';let d=1,x=w;
    if(w==='saat'&&sa.has(i)&&(['-','/','ile','ila','ve'].includes(w1)||w1==='saat')&&((w2==='saat'&&sa.has(i+2))||(w1==='saat'&&sa.has(i+1)))){d=w1==='saat'?2:3;x='aralık';R.push([sa.get(i),sa.get(i+d-1)])}
    else if(/^0\d$/.test(w)&&(w1==='-'||w1==='/')&&/^\d\d$/.test(w2)&&+w2<=24){d=3;x='aralık';R.push([+w,+w2])}
    else if(w==='c'&&['tesi','tese','tes','tesı'].includes(w1)){d=2;x='cumartesi'}
    else if(CMT.has(w))x='cumartesi';
    else if((w==='h'||w==='hf'||w==='hafta')&&w1.startsWith('son')&&w1!=='son'&&w1!=='sonra'){d=2;x='haftasonu'}
    else if((w==='h'||w==='hf'||w==='hafta')&&/^i[çc]i/.test(w1)){d=2;x='haftaiçi'}
    else if(/^(?:haftason|hsonu)/.test(w))x='haftasonu';
    else if(/^haftai[çc]/.test(w))x='haftaiçi';
    else if(w==='pazat')x='pazar';
    else if(harf(w)&&w1==='+'&&harf(w2)&&!a[i+1]&&!a[i+2]){d=3;x=w+w2}
    T.push(x);A.push(a[i]);Y.push([y[i][0],y[i+d-1][1]]);i+=d}
  return {t:T,a:A,yer:Y,R};
}
/** Birbirinden en az 4 saat farklı başlayan, 5 saatten uzun mesai sayısı (2 ve üzeri vardiya demektir) */
function mesai(R){const b=[],mod=x=>((x%24)+24)%24;for(const [x,y] of R){if(mod(y-x)<5)continue;if(b.every(z=>Math.min(mod(x-z),mod(z-x))>=4))b.push(x)}return b.length}
function pencere(t,i){
  const f=['m:'+kok(t[i]),'M:'+(sayi(t[i])?'#':t[i])],n=t.length,K={};
  for(let d=-GEN;d<=GEN;d++){if(!d)continue;const w=t[i+d];
    if(w!==undefined){const k=K[d]=kok(w);f.push(d+':'+k,(d<0?'L:':'R:')+k);if(Math.abs(d)<=3&&!sayi(w))f.push((d<0?'l:':'r:')+w)}else K[d]='$'}
  f.push(`x:${K[-1]}_${K[1]}`,`y:${K[-2]}_${K[-1]}`,`z:${K[1]}_${K[2]}`,`q:${K[1]}_${K[2]}_${K[3]}`,`p:${K[-3]}_${K[-2]}_${K[-1]}`);
  if(i+2<n&&'-/'.includes(t[i+1])&&sayi(t[i+2]))f.push('ab');
  if(i>=2&&'-/'.includes(t[i-1])&&sayi(t[i-2]))f.push('as');
  return f;
}
const terci=w=>/^(?:terci|terih)/.test(w);
/** 0 tercih değil, 1 belirsiz, 2 kesin tercih ("tercihen ...", "... tercih sebebidir") */
export function tercih(t,a,i){
  let v=0;
  for(let d=0;d<14;d++){const j=i-d;if(j<0)break;if(d&&/^(?:terci|terih|teric)/.test(t[j])&&/[ea]n$/.test(t[j]))return v?1:2;if(a[j]===2)break;if(a[j]===1)v++}
  v=0;
  for(let d=1;d<10;d++){const j=i+d;if(j>=t.length||a[j]===2)break;if(a[j]===1)v++;
    if(terci(t[j])){if(t[j].startsWith('tercihen'))return !v&&(j+1>=t.length||a[j+1])?2:0;return v?1:2}
    if(t[j].startsWith('öncelik')||t[j].startsWith('avantaj'))return v?1:2}
  return 0;
}
/** Her kelime "Tercih sebepleri:" gibi bir başlığın altındaki maddelerde mi? */
function baslik(t,a){
  const r=new Array(t.length).fill(0);let ic=0;
  for(let i=0;i<t.length;){
    if(t[i].startsWith('terci')&&i+1<t.length&&/^(?:sebep|sebeb|neden)/.test(t[i+1])){let j=i+2;while(j<t.length&&j<i+6&&t[j]!==':'&&t[j]!=='|')j++;
      if(j<t.length&&(t[j]===':'||t[j]==='|')&&(i===0||a[i]===2||t[i-1]==='|')){ic=1;i=j}}
    else if(ic&&t[i]===':')ic=0;
    r[i]=ic;i++}
  return r;
}
function ek(k,t,a,i,b,tb,ms){
  const f=b.slice(),n=t.length;let c=0;
  if(TERCIH.has(k)){c=tercih(t,a,i);if(c)f.push('TER','TER'+c);if(tb[i])f.push('TBAS');
    for(let d=1;d<6;d++){if(i-d<0||a[i-d+1]===2)break;if(/^(maks|max)/.test(t[i-d])||(t[i-d]==='fazla'&&i-d&&t[i-d-1]==='en')){f.push('MAKS');break}}}
  for(let d=0;d<6;d++){if(i+d>=n||(d&&a[i+d]===2))break;if(OLUM.test(t[i+d])){f.push('YOK','YOK'+d);break}}
  if(k==='vardiya')f.push('mesai'+Math.min(3,ms));
  if((k==='servis'||k==='yemek')&&i+1<n){let j=i+1;while(j<n&&j<i+5&&a[j]!==2&&(t[j]===':'||ARA.test(t[j])))j++;
    if(j<n&&a[j]!==2){if(OLUM.test(t[j]))f.push('HEMENYOK');if(OLUR.test(t[j]))f.push('HEMENVAR')}}
  if(k==='cinsiyet')for(let d=1;d<4;d++){if(i+d>=n||a[i+d]===2)break;if(ESYA.test(t[i+d])){f.push('ESYA');break}if(/^a?asker/.test(t[i+d])){f.push('ASKR');break}}
  if(k==='deneyim'){if(CIRAK.test(t[i])&&!t[i].startsWith('vasıflı'))f.push('CIR');
    for(let d=1;d<9;d++){if(i+d>=n||a[i+d]===2)break;if(VEYA.has(t[i+d])&&t.slice(i+d,i+d+8).some(x=>ACIK.test(x))){f.push('VEYA');break}}}
  if(k==='tatil'){let l=i,r=i+1;while(l>0&&a[l]!==2&&i-l<9)l--;while(r<n&&a[r]!==2&&r-i<9)r++;const c=t.slice(l,r);
    for(const [x,y] of TATIL)if(c.some(w=>w.startsWith(y)&&w!=='pazartesi'))f.push('c'+x);if(c.some(w=>w.startsWith('dönüş')||BIR.has(w)))f.push('cBIR')}
  if(i+1<n&&a[i+1])f.push('ay'+a[i+1]);if(a[i])f.push('on'+a[i]);
  return f;
}
function adaylar(k,{t,a,R}){
  const b=[],r=[],ms=k==='vardiya'?mesai(R):0,tb=TERCIH.has(k)?baslik(t,a):null,ekle=(v,i,x)=>r.push([v,i,pencere(t,i).concat(x||[],ek(k,t,a,i,b,tb,ms))]);
  if(k==='deneyim'){if(t.some(w=>YET.test(w)))b.push('B:yetis');if(t.some(w=>SIZ.test(w)))b.push('B:siz');if(t.some((w,i)=>w==='yeni'&&(t[i+1]||'').startsWith('mezun')))b.push('B:yeni')}
  if(k==='cinsiyet'&&t.some(w=>w.startsWith('erkek')||w==='bay'||w==='baylar')&&t.some(w=>/^(kadın|bayan|hanım)/.test(w)))b.push('B:iki');
  if(k==='yas'&&!t.some(w=>w.startsWith('yaş')||w.startsWith('doğum')))b.push('B:yasyok');
  if(k==='tatil'){if(t.includes('cumartesi'))b.push('B:cmt');if(t.includes('haftaiçi'))b.push('B:hi')}
  t.forEach((w,i)=>{
    if(ADAY[k]){if(!ADAY[k].test(w)||(w==='aralık'&&ms<2)||(k==='deneyim'&&w.startsWith('mezun')&&t[i-1]!=='yeni'))return;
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
    const J=jetonla(metin),r={},kanit={};
    const olas=k=>adaylar(k,J).map(([v,i,f])=>{const {o,b,q,m,n}=M[k],z=b.slice();for(const y of new Set(f)){const x=m.get(y);if(x!==undefined)for(let c=0;c<n;c++)z[c]+=q[x+c]*o}
      const e=Math.max(...z),p=z.map(x=>Math.exp(x-e)),T=p.reduce((x,y)=>x+y);return [v,p.map(x=>x/T),i]});
    for(const k in SIN){let en=.5,s=null;for(const [v,p,i] of olas(k))for(let c=1;c<p.length;c++){if(k==='deneyim'&&v&&c===1)continue;if(p[c]>en){en=p[c];s=SIN[k][c-1];kanit[k]=[i,en]}}r[k]=s}
    let x=.5,y=.5,z=.5;r.yas_alt=r.yas_ust=r.deneyim_yil=null;
    for(const [v,p,i] of olas('yas')){if(p[1]>x){x=p[1];r.yas_alt=v;kanit.yas_alt=[i,x]}if(p[2]>y){y=p[2];r.yas_ust=v;kanit.yas_ust=[i,y]}}
    for(const [v,p,i] of olas('yil'))if(p[1]>z){z=p[1];r.deneyim_yil=v;kanit.deneyim_yil=[i,z]}
    let e=[];for(const [v,p,i] of olas('ehl'))if(p[1]>.5&&!e.includes(v)){e.push(v);kanit.ehliyet=[i,p[1]]}
    if(!e.length)for(const [,p,i] of olas('ehv'))if(p[1]>.5){e=['?'];kanit.ehliyet=[i,p[1]]}
    r.ehliyet=e.length?e:null;
    for(const k in kanit)kanit[k]={yer:J.yer[kanit[k][0]],emin:kanit[k][1]};
    return {sonuc:r,kanit};
  };
}
