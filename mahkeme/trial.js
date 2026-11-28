/* Mahkeme Simülatörü — duruşma akışı, çoklu ajan, yedek senaryo */
(function(){
const $=s=>document.querySelector(s),R=Math.random,pick=a=>a[Math.floor(R()*a.length)],wait=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CAST={hakim:{label:'Hâkim',color:'#b3261e',robe:1,collar:'#b3261e',hair:'#8a8a8a',glasses:1},savci:{label:'Savcı',color:'#c0392b',robe:1,collar:'#b3261e',hair:'#1e1e1e',must:1},
 katip:{label:'Zabıt kâtibi',color:'#4a6a8a',hair:'#5a3a22',tie:'#1b1d22'},avukat:{label:'Avukat',color:'#2e7d4f',robe:1,collar:'#2e7d4f',hair:'#2a1d14'},
 sanik:{label:'Sanık',color:'#e67e22',hair:'#2b211a'},musteki:{label:'Şikâyetçi',color:'#0f9fb5',hair:'#3b2416'},tanik:{label:'Tanık',color:'#7b4fbf',hair:'#c4c4c4',bun:1,glasses:1}};
const STEPS=['Açılış','İddia','Şikâyet','Savunma','Tanık','Sorgu','Mütalaa','Son söz','Karar'];
const EXAMPLES=[
 {t:'Son baklava',desc:'Kardeşim buzdolabındaki son baklavayı yedi, boş tabağı da geri koydu. Şimdi inkâr ediyor.',sanik:'Kardeşim Efe',sik:'Ben'},
 {t:'Kedi ve bardak',desc:'Kedimiz Paşa masadaki dolu bardağı göz göre göre aşağı itti ve hiç pişman görünmüyor.',sanik:'Kedi Paşa',sik:'Annem'},
 {t:'Grup ödevi',desc:'Grup ödevinde hiçbir şey yapmadı, ama sunumda en çok o konuştu ve bütün övgüyü aldı.',sanik:'Sınıf arkadaşım Kaan',sik:'Grup üyeleri'},
 {t:'Boş powerbank',desc:'Arkadaşım powerbank\'imi ödünç aldı, bir hafta sonra bomboş geri getirdi.',sanik:'Arkadaşım Mert',sik:'Ben'},
 {t:'Uzaktan kumanda',desc:'Babam maçın en heyecanlı yerinde kumandayı alıp belgesel kanalına geçti.',sanik:'Babam',sik:'Bütün aile'}];
const FB={
 open:['Duruşma açılmıştır. {baslik} görülmektedir. Sanık {sanik} hakkındaki şikâyet şöyle: {desc} Söz savcılıkta.'],
 iddia:['Sayın Hâkim, olay açıktır. Sanık {sanik} bu işi bile bile yapmıştır. Deliller ortada, mahalle vicdanı yaralanmıştır!','Savcılık olarak iddiamız net: {sanik} bu işi bile bile yapmıştır. Tanığımız da bunu doğrulayacak.'],
 sikayet:['O gün olanlara hâlâ inanamıyorum. {sanik} bunu nasıl yapar? Ben sadece hakkımı istiyorum.','Hâkim Bey, en çok da özür dilenmemesine üzüldüm. Sanki hiçbir şey olmamış gibi davranıyor!'],
 savunma:['Ben masumum Hâkim Bey! O sırada başka bir yerdeydim, yemin ederim.','Yanlış anlaşılma var! Ben sadece yardım etmeye çalışıyordum, gerisi tamamen tesadüf.'],
 savunma2:['Sayın Hâkim, müvekkilim hakkında tek bir somut delil yok. Şüpheden sanık yararlanır.','İddialar tahminden ibaret. Müvekkilimin tertemiz bir geçmişi var, beraatini talep ediyoruz.'],
 ifade:['Ben {tanik}. O gün her şeyi gördüm: {sanik} etrafına bakıp çok şüpheli davranıyordu.','Olay anında oradaydım. Bir ses duydum, döndüğümde {sanik} tam oradaydı ve yüzü kıpkırmızıydı.'],
 soru:['Tanık, olay anında gözlüğünüz takılı mıydı?','Tanık, olayı gerçekten gördünüz mü, yoksa sadece tahmin mi ediyorsunuz?'],
 cevap:['Şey... gözlüğüm yoktu ama sesini çok iyi tanırım!','Tam göremedim ama içimden bir ses onun olduğunu söylüyor.'],
 mutalaa:['Tüm deliller birlikte değerlendirildiğinde {sanik} suçludur. Hak ettiği cezayı almasını talep ediyorum.'],
 sonsoz:['Son sözüm: ben bu işi yapmadım. Yaptıysam da bir daha yapmayacağım!','Herkesten özür dilerim ama hâlâ masum olduğumu düşünüyorum.'],
 itiraz_avukat:['İtiraz ediyorum! Bu söylenen tamamen tahmine dayanıyor.','İtiraz ediyorum! Tanık yönlendiriliyor.'],
 itiraz_savci:['İtiraz ediyorum! Savunma konuyu saptırıyor.','İtiraz ediyorum! Bu soru davayla ilgisiz.'],
 hakim_itiraz:['İtiraz kabul edildi. Bu söz zapta geçmeyecek.','İtiraz reddedildi. Devam edin.']};
const CEZA=['bir hafta boyunca evdeki bulaşıkları yıkamaya','şikâyetçiye kendi eliyle bir çay demleyip ikram etmeye','üç gün boyunca en sevdiği tatlıdan uzak durmaya','herkesin önünde içten bir özür dilemeye','bir hafta boyunca çöpleri çıkarmaya'];
const ROLE={hakim:'Hâkim: tarafsız, ağırbaşlı, duruşmayı yöneten kişi',savci:'Savcı: sanığın suçlu olduğuna inanan, kararlı ve iddialı',avukat:'Sanığın avukatı: müvekkilini her koşulda savunan, zeki ve hazırcevap',
 sanik:'Sanık',musteki:'Şikâyetçi: davayı açan, kendini mağdur hisseden',tanik:'Tanık: olayı gördüğünü söyleyen, renkli kişilikli biri'};
const TASK={open:'Duruşmayı aç, davayı tek cümlede özetle ve sözü savcıya ver.',iddia:'İddianameyi açıkla: sanığı suçla ve delillerini say.',sikayet:'Olayı kendi gözünden, duygularınla anlat.',
 savunma:'Kendini savun: inkâr et, mazeret bul ya da duruma göre kısmen kabul et.',savunma2:'Müvekkilini savun, iddiadaki ve şikâyetteki boşlukları göster.',ifade:'Gördüklerini anlat. Önce kendini tek cümleyle tanıt.',
 soru:'Tanığa, ifadesindeki zayıf noktayı yakalayan tek ve keskin bir soru sor.',cevap:'Avukatın az önceki sorusuna cevap ver.',mutalaa:'Esas hakkındaki mütalaanı ver: kısa bir özet ve ceza talebi.',
 sonsoz:'Hâkim son sözünü soruyor; son sözünü söyle.',itiraz:'Az önce söylenene itiraz et. "İtiraz ediyorum!" diye başla ve kısa gerekçeni söyle.',hakim_itiraz:'Az önceki itiraz hakkında karar ver: "İtiraz kabul edildi" ya da "İtiraz reddedildi" diye başla, kısa gerekçe söyle.'};
const D={},S={running:false,log:[],obj:0,pend:false,fast:false,ai:null,offline:false,last:null};
let aiP=null;if(window.claude&&window.claude.use){aiP=Promise.race([window.claude.use('sample').catch(()=>null),wait(12000).then(()=>null)])}
let ac=null;function knock(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(60,t+.12);g.gain.setValueAtTime(.6,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.2)}catch(e){}}

/* yerleşim */
const ok3d=(()=>{try{window.COURT.init($('#fig'),$('#labels'),CAST);return true}catch(e){const d=document.createElement('div');d.className='nogl';d.textContent='3D salon bu cihazda açılamadı. Duruşma zabıtta yine de akacak.';$('#fig').append(d);return false}})();
const C=ok3d?window.COURT:{focus(){},say(){},stand(){},walk(){},witnessToStand(){},label(){},gavel(){},reset(){},spotOn(){}};
$('#ex').innerHTML=EXAMPLES.map((e,i)=>'<button type="button" data-i="'+i+'">'+esc(e.t)+'</button>').join('');
$('#ex').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;const x=EXAMPLES[+b.dataset.i];$('#desc').value=x.desc;$('#sanik').value=x.sanik;$('#sik').value=x.sik;$('#desc').focus()});
document.querySelectorAll('[data-tone]').forEach(b=>b.addEventListener('click',()=>document.querySelectorAll('[data-tone]').forEach(x=>x.setAttribute('aria-pressed',x===b))));
$('#steps').innerHTML=STEPS.map(s=>'<li>'+s+'</li>').join('');
function step(i){[...$('#steps').children].forEach((li,k)=>{li.className=k<i?'done':k===i?'cur':''})}
function aiBadge(t,on){const b=$('#aiState');b.textContent=t;b.classList.toggle('on',!!on)}
aiBadge('Yapay zekâ: duruşma başlayınca bağlanır');

/* zabıt */
function entry(role){const li=document.createElement('li');li.innerHTML='<b style="color:'+CAST[role].color+'">'+esc(CAST[role].label)+'</b><p class="typing"></p>';$('#log').append(li);li.scrollIntoView({block:'nearest',behavior:'smooth'});return li.lastChild}
function show(role,text,el){el.textContent=text;C.say(role,text,true);const box=$('#log');box.scrollTop=box.scrollHeight}
const fill=t=>t.replace(/\{(\w+)\}/g,(m,k)=>D[k]||m);
const clean=t=>String(t||'').replace(/^\s*(\*\*)?[A-ZÇĞİÖŞÜa-zçğıöşü ]{2,22}(\([^)]*\))?\s*:\s*(\*\*)?/,'').replace(/^["“”']+|["“”']+$/g,'').replace(/\*/g,'').trim().slice(0,420);
async function type(role,text,el){let s='';const n=S.fast?2:1;for(let i=0;i<text.length;i+=n){s=text.slice(0,i+n);show(role,s,el);await wait(16)}show(role,text,el)}
function ctx(){return 'Bu bir mahkeme simülasyonu oyunudur, gerçek bir dava değildir.\nOlay: '+D.desc+'\nDavanın adı: '+D.baslik+'\nSanık: '+D.sanik+'\nŞikâyetçi: '+(D.sikayetci==='Ben'?'davayı açan kişi (oyuncunun kendisi)':D.sikayetci)+'\nTanık: '+D.tanik+'\nTon: '+(D.tone==='ciddi'?'ciddi, gerçekçi bir duruşma':'esprili, biraz abartılı ama sevimli bir duruşma')+'\n\nŞimdiye kadarki zabıt:\n'+(S.log.map(([r,t])=>CAST[r].label+': '+t).join('\n')||'(henüz konuşma yok)')}
const RULES='\nKurallar: Türkçe yaz. Sadece bu karakterin ağzından çıkacak sözü yaz; isim etiketi, tırnak işareti ya da sahne açıklaması yazma. 1-3 cümle, en fazla 45 kelime. Önceki konuşmalara cevap ver, söylenenleri tekrar etme. Gerçek kişi, marka ya da siyaset yok; küfür yok; aile dostu ol.';
function withTO(p,ms){return Promise.race([p,wait(ms).then(()=>{throw{code:'timeout'}})])}
async function speak(role,task,fbKey,i){if(i!=null)step(i);C.focus(role);C.spotOn(role);if(!['hakim','savci','katip'].includes(role))C.stand(role,true);
 const el=entry(role);let text='';
 if(S.ai&&!S.offline){C.say(role,'…',true);el.textContent='…';
  try{const r=await withTO(S.ai(ctx()+'\n\nSen bu duruşmada şu roldesin: '+(role==='sanik'?'Sanık ('+D.sanik+'): kendini kurtarmaya çalışan kişi':ROLE[role])+'.\nGörevin: '+TASK[task]+RULES,{modelTier:'quick',cache:false,onText:({text:t})=>{const c=clean(t);if(c)show(role,c,el)}}),30000);text=clean(r&&r.text)}
  catch(e){if(e&&(e.code==='not_granted'||e.code==='rate_limited')){S.offline=true;aiBadge(e.code==='rate_limited'?'Yapay zekâ yoğun, hazır senaryoya geçildi':'Yapay zekâ izni verilmedi, hazır senaryo',false)}}}
 if(!text){text=fill(pick(FB[fbKey||task]));await type(role,text,el)}
 show(role,text,el);el.classList.remove('typing');S.log.push([role,text]);S.last=role;
 await wait(Math.max(1600,text.length*(S.fast?28:52)));C.say(role,text,false);if(!['hakim','savci','katip'].includes(role)&&role!=='tanik')C.stand(role,false);return text}
async function judge(text,i){if(i!=null)step(i);C.focus('hakim');const el=entry('hakim');await type('hakim',text,el);el.classList.remove('typing');S.log.push(['hakim',text]);await wait(Math.max(1300,text.length*(S.fast?25:45)));C.say('hakim',text,false)}
async function objections(){while(S.pend&&S.last!=='hakim'){S.pend=false;const by=['savci','musteki','tanik'].includes(S.last)?'avukat':'savci';const prev=S.last;
 await speak(by,'itiraz',by==='avukat'?'itiraz_avukat':'itiraz_savci');C.gavel();knock();await speak('hakim','hakim_itiraz');S.last=prev}}
$('#obj').addEventListener('click',()=>{if(!S.running||S.pend||S.obj>=3)return;S.pend=true;S.obj++;$('#obj').querySelector('small').textContent=(3-S.obj)+' hakkın kaldı';if(S.obj>=3)$('#obj').disabled=true;$('#obj').classList.add('pressed')});
$('#fast').addEventListener('click',()=>{S.fast=!S.fast;$('#fast').setAttribute('aria-pressed',S.fast)});

/* duruşma */
async function setup(){D.baslik=(D.sanik.split(' ').pop()||'Sanık')+' Davası';D.suc='olaydan sorumlu tutulmak';D.tanik='Komşu Ayten Hanım';
 if(S.ai){try{const v=await withTO(S.ai.json('Bir mahkeme simülasyonu oyunu için davayı hazırla. Olay: '+D.desc+'\nSanık: '+D.sanik+'\nŞikâyetçi: '+D.sikayetci+'\nSadece JSON döndür: {"baslik":"kısa ve akılda kalıcı dava adı, \'... Davası\' biçiminde","suc":"sanığa yöneltilen suçlamanın kısa tanımı, en fazla 10 kelime, mastar halinde (örn. son baklavayı izinsiz yemek)","tanik":"olaya tanık olan uydurma bir karakter, en fazla 4 kelime (örn. Komşu Ayten Hanım)"}. Gerçek kişi ya da marka kullanma.',{modelTier:'quick'}),25000);
  if(v&&typeof v.baslik==='string')D.baslik=v.baslik.slice(0,60);if(v&&typeof v.suc==='string')D.suc=v.suc.slice(0,90);if(v&&typeof v.tanik==='string')D.tanik=v.tanik.slice(0,40);aiBadge('Yapay zekâ: açık · her rolü ayrı bir ajan oynuyor',true)}
  catch(e){if(e&&(e.code==='not_granted'||e.code==='rate_limited')){S.offline=true;aiBadge('Yapay zekâ kullanılamadı, hazır senaryo',false)}}}
 else aiBadge('Yapay zekâ bu görünümde kapalı, hazır senaryo oynanıyor',false);
 C.label('sanik','Sanık · '+D.sanik);C.label('musteki',D.sikayetci==='Ben'?'Şikâyetçi':'Şikâyetçi · '+D.sikayetci);C.label('tanik','Tanık · '+D.tanik);$('#title').textContent=D.baslik}
async function run(){S.running=true;S.log=[];S.obj=0;S.pend=false;S.offline=false;$('#obj').disabled=false;$('#obj').querySelector('small').textContent='3 hakkın var';$('#log').innerHTML='';
 $('#form').hidden=true;$('#trial').hidden=false;$('#intro').classList.add('gone');$('#verdict').hidden=true;C.reset();step(0);
 S.ai=aiP?await aiP:null;if(S.ai)aiBadge('Yapay zekâ bağlanıyor...',false);await setup();
 const P=[['hakim','open',0],['savci','iddia',1],['musteki','sikayet',2],['sanik','savunma',3],['avukat','savunma2',3]];
 for(const[r,t,i]of P){await speak(r,t,null,i);await objections()}
 await judge('Tanığı dinleyelim. '+D.tanik+', lütfen kürsüye gelin.',4);C.witnessToStand();C.focus('tanik');await wait(2600);
 for(const[r,t,i]of[['tanik','ifade',4],['avukat','soru',5],['tanik','cevap',5]]){await speak(r,t,null,i);await objections()}
 C.walk('tanik',[4.4,0,3.2,Math.PI]);setTimeout(()=>C.stand('tanik',false),3200);
 await speak('savci','mutalaa',null,6);await objections();
 await judge('Sanık '+D.sanik+', son sözünüzü soruyorum.',7);await speak('sanik','sonsoz',null,7);
 $('#obj').disabled=true;step(8);C.focus('hakim');const el=entry('hakim');el.classList.remove('typing');el.textContent='Hâkim kararı düşünüyor...';C.say('hakim','Mahkeme kararını açıklıyor...',true);
 let v=null;if(S.ai&&!S.offline){try{v=await withTO(S.ai.json(ctx()+'\n\nSen bu duruşmanın hâkimisin. Zabıttaki her şeyi tartarak kararını ver. Sadece JSON döndür: {"karar":"SUÇLU" ya da "BERAAT","ceza":"suçluysa tona uygun, zararsız ve yaratıcı bir ceza, mastar ya da yönelme halinde kısa ifade (örn. bir hafta bulaşık yıkamaya); beraatse boş","gerekce":"2-3 cümlelik gerekçe, zabıttaki somut sözlere değinerek","son_soz":"tokmağı vurmadan önceki tek cümle"}. Gerçek hukuki tavsiye verme.',{modelTier:'quick'}),30000)}catch(e){}}
 const guilty=v&&typeof v.karar==='string'?/SU[ÇC]LU/i.test(v.karar):R()<.55;
 const ceza=guilty?(v&&typeof v.ceza==='string'&&v.ceza.trim()?v.ceza.trim().slice(0,140):pick(CEZA)):'';
 const ger=v&&typeof v.gerekce==='string'?v.gerekce.trim().slice(0,420):guilty?'Tanık ifadesi ile sanığın çelişkili savunması birlikte değerlendirildiğinde, '+D.sanik+' hakkındaki iddia yeterince ispatlanmıştır.':'Tanığın ifadesi kesinlik taşımadığından ve somut delil bulunmadığından, şüpheden sanık yararlanır ilkesi gereği '+D.sanik+' beraat etmiştir.';
 const son=v&&typeof v.son_soz==='string'?clean(v.son_soz):guilty?'Mahkememiz kararını vermiştir.':'Sanık serbesttir.';
 el.textContent=son;el.classList.remove('typing');S.log.push(['hakim',son]);C.say('hakim',son,true);await wait(2200);C.say('hakim','',false);
 for(let k=0;k<3;k++){C.gavel();knock();await wait(380)}
 $('#vK').textContent=guilty?'SUÇLU':'BERAAT';$('#vK').className='stamp '+(guilty?'red':'green');$('#vT').textContent=D.baslik;
 $('#vC').textContent=guilty?D.sanik+', '+ceza+' mahkûm edilmiştir.':D.sanik+' hakkındaki tüm suçlamalardan beraat etmiştir.';$('#vG').textContent=ger;
 $('#verdict').hidden=false;C.focus(null);S.verdict={guilty,ceza,ger};S.running=false;step(9)}
$('#form').addEventListener('submit',e=>{e.preventDefault();const d=$('#desc').value.trim();if(d.length<12){$('#err').textContent='Olayı biraz daha anlat, en az bir cümle.';$('#desc').focus();return}$('#err').textContent='';
 D.desc=d.slice(0,600);D.sanik=($('#sanik').value.trim()||'Sanık').slice(0,40);D.sikayetci=($('#sik').value.trim()||'Ben').slice(0,40);D.tone=$('[data-tone][aria-pressed=true]').dataset.tone;knock();run()});
$('#again').addEventListener('click',()=>{$('#verdict').hidden=true;$('#trial').hidden=true;$('#form').hidden=false;$('#intro').classList.remove('gone');$('#title').textContent='Davanı aç';C.reset();step(-1)});
$('#copy').addEventListener('click',async()=>{const v=S.verdict;if(!v)return;const t=D.baslik+'\nKarar: '+(v.guilty?'SUÇLU':'BERAAT')+'\n'+$('#vC').textContent+'\nGerekçe: '+v.ger+'\n(Mahkeme Simülatörü)';try{await navigator.clipboard.writeText(t);$('#copy').textContent='Kopyalandı'}catch(e){$('#copy').textContent='Kopyalanamadı'}setTimeout(()=>$('#copy').textContent='Kararı kopyala',2000)});
$('#log').addEventListener('click',()=>{});
})();
