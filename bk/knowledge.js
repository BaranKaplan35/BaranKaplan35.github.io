// Her yanıtın hedefi portföyün içindeki ilgili bölüm.
const items=[
 ['staj','Stajda ne geliştirdi?','İnternet kesildiğinde dersler yarıda kalıyordu. Baran, Aliağa Robotik’teki 77 dersi çevrimdışı çalışan Ders Kütüphanesi’nde topladı. Şu an 24 bilgisayarda kullanılıyor.','Ders Kütüphanesi','/projeler/ders-kutuphanesi/','folder',/staj|aliaga|robotik|ders|kutuphane|cevrimdisi|lms/],
 ['class','24 bilgisayarda ne çalışıyor?','Ders Kütüphanesi 24 bilgisayarda kendi arşivini açıyor. Öğrenciler internet olmadan 12 sertifika programının derslerine ve etkinliklerine ulaşabiliyor.','Sınıftaki fotoğrafları gör','/projeler/ders-kutuphanesi/#galeri','grid',/24\s*(bilgisayar|pc)|sinif|fotograf|sertifika program/],
 ['games','İlk oyunu hangisi?','Raintiger Studio’nun ilk oyunu Good Night Nuri. Geceleri canlanan bir heykeli oynuyorsun. Bekçi Nuri fenerini sana çevirdiğinde poz vermen gerekiyor. Tarayıcıda ücretsiz oynayabilirsin.','Good Night Nuri','/studio/good-night-nuri/','play',/nuri|ilk oyun|oyna|muz[e]|ilk cikan/],
 ['studio','Raintiger adı nereden geliyor?','Baran’ın adı yağmur, soyadı da Kaplan. İngilizce karşılıkları olan “rain” ve “tiger” yan yana gelince Raintiger Studio ortaya çıkmış.','Stüdyonun hikâyesi','/hakkimda/#raintiger','town',/raintiger|studyo|marka|oyun sirket/],
 ['next','Sırada hangi oyunlar var?','Baran şu anda Gevrek & Çay Büfe, Sekizinci Fener ve Buzul Dalışı üzerinde çalışıyor. Biri mahalle büfesinde, biri korsan gemilerinde, diğeri buzulların arasında geçiyor.','Geliştirilen oyunlar','/studio/','play',/oyun|gelistiriliyor|sirada/],
 ['vr','VR oyunlarını kim yaptı?','Baran, Aliağa Robotik için Şeker Kılıcı, Yılbaşı Bandosu, Gece Kızağı ve Dev Robot’u hazırladı. Galeride arkadaşı Emre’nin dört oyunu da var.','VR galerisini aç','/vr/','grid',/\bvr\b|sanal gerceklik/],
 ['cafe','Büfede ne yapıyorum?','Gevrek & Çay Büfe’de İzmir’de bir büfeyi açıp işletiyorsun. Çay demlerken bir yandan tost hazırlıyor, bir yandan müdavimleri tanıyorsun.','Gevrek & Çay Büfe','/studio/gevrek-cay-bufe/','town',/bufe|gevrek/],
 ['pirate','Korsanın omzunda ne var?','Bir ahtapot! Sekizinci Fener’de kahramanı denizden o kurtarıyor. Sonra ikisi birlikte altı geminin peşine düşüyor.','Sekizinci Fener','/studio/sekizinci-fener/','play',/korsan|sekizinci|ahtapot/],
 ['ice','Pıtır kim?','Pıtır, Buzul Dalışı’nın pengueni. Karlı yamaçtan hızlanıp suya dalıyor. Sudan çıkınca kuzey ışıklarının arasına fırlıyor.','Buzul Dalışı','/studio/buzul-dalisi/','play',/penguen|buzul|pitir/],
 ['model','Küçük Okur nasıl çalışıyor?','Küçük Okur bir ilandaki kelimelerin çevresine bakarak “tercih edilir” ile “zorunludur” arasındaki farkı öğreniyor. İlk kez gördüğü 210 ilanın 185’inde tüm koşulları doğru buldu.','Modeli tarayıcıda dene','/projeler/kucuk-okur/#deneme','circuit',/kucuk okur|model|scikit|yapay zeka|210|185/],
 ['job','Güzel İşim ne işe yarıyor?','Güzel İşim, iş ilanındaki şartlarla profilini telefonunda karşılaştırıyor. Hangi ilana neden uygun olduğunu gösteriyor. Özel sektör ilanlarını Küçük Okur okuyor.','Uygulama ekranlarına bak','/projeler/guzel-isim/#galeri','grid',/guzel isim|ilan|is arama/],
 ['cirak','Çırak ne yapıyor?','Çırak, Windows’u Türkçe konuşarak kullanmanı sağlıyor. Pencereleri diziyor, düğmelere basıyor, söylediğini yazıyor. İnternetsiz çalışıyor ve Microsoft Store’da ücretsiz.','Çırak','/projeler/cirak/','mic',/cirak|windows|konusarak|microsoft store/],
 ['yetisir','Yetişir miyim? nedir?','Yetişir miyim?, İzmir’de evden kaçta çıkman gerektiğini söylüyor. Otobüsü, raylı sistemi ve vapuru birlikte hesaplıyor. Tahmin modeli her gece yeniden eğitiliyor.','Yetişir miyim?','/projeler/yetisir-miyim/','pin',/yetisir|otobus|izban|vapur|ulasim|metro/],
 ['hardware','Devre Doktoru ne yapıyor?','Öğrencinin devresinde bir LED yanmadığında her kabloyu tek tek kontrol etmek gerekiyor. Baran bu işi Arduino UNO ile yapacak bir kart geliştiriyor. Kartın amacı yanlış pini ya da kopuk bağlantıyı bulmak.','Devre Doktoru','/projeler/devre-doktoru/','circuit',/devre|donanim|\bled\b|arduino|esp32|elektronik/],
 ['assistant','KAPTORIX neler yapabiliyor?','Baran’ın bilgisayarındaki sürüm sesle çalışıyor. Gemini Live ile 32 araç arasından seçim yaparak örneğin takvime bakıyor veya akıllı prizi kapatıyor. Burada sana portföyü gezdirebilirim.','KAPTORIX’in hikâyesi','/projeler/kaptorix/','mic',/kaptorix|asistan|sesli|sen kimsin|ne yapabiliyorsun|gemini live/],
 ['arena','Mahalle Arena nasıl işliyor?','Mahallede sekiz yapay zekâ komşu yaşıyor. Her biri önceki konuşmalarını hatırlıyor ve ne zaman çalışacağına ya da kahvehaneye gideceğine kendisi karar veriyor.','Mahalle Arena','/projeler/mahalle-arena/','town',/mahalle|arena|komsu|satranc/],
 ['court','Mahkemede kimler konuşuyor?','Mahkeme Simülatörü’nde yazdığın bir kurgu üzerine savcı, avukat, tanık ve hâkim sırayla konuşuyor. Her biri kendi rolünü ve önceki konuşmaları dikkate alıyor.','Mahkeme Simülatörü','/projeler/mahkeme-simulatoru/','folder',/mahkeme|durusma/],
 ['skills','Hangi teknolojileri kullanıyor?','Baran model eğitirken Python ve scikit-learn, mobil uygulamalarda Java, oyunlarında Godot kullanıyor. Web tarafında JavaScript, donanımda C++ ve Arduino ile çalışıyor.','Özgeçmişe bak','/cv/','file',/teknoloji|beceri|hangi dil|programlama|python|javascript|godot|ozgecmis|\bcv\b/],
 ['cert','Hangi sertifikaları var?','Baran Ocak 2027’de Microsoft’un yapay zekâ ajanı kurma sınavını %100 ile geçti. Google’ın Gemini öğrenci sınavından %91 aldı, üç de Google Cloud rozeti var. 288 saatlik MEB onaylı web tasarımı kursunu da bitirdi.','Sertifikalara bak','/cv/','file',/sertifika|belge|rozet|microsoft applied|sinav/],
 ['reach','Baran’a nasıl ulaşırım?','Baran’a raintigerstudio@gmail.com adresinden yazabilirsin. İletişim sayfasında GitHub ve LinkedIn bağlantılarını da bulabilirsin.','İletişim bilgileri','/iletisim/','envelope',/iletisim|ulas|posta|mail|linkedin|github|teklif|mesaj|is birligi/],
 ['projects','Hangi projeleri inceleyebilirim?','Microsoft Store’daki Çırak’a, İzmir ulaşımı için Yetişir miyim?’e, sınıfta kullanılan Ders Kütüphanesi’ne ya da bir model denemek için Küçük Okur’a bakabilirsin.','Tüm projeleri gör','/projeler/','folder',/projeler|yazilim|calismalari/],
 ['about','Baran kim?','Baran Kaplan İzmir’de teknik lisede bilişim okuyor. Aliağa Robotik’te staj yapıyor ve kendi oyunlarını Raintiger Studio adıyla geliştiriyor. Haziran 2027’de mezun olmayı planlıyor.','Hikâyesini oku','/hakkimda/','file',/kim|baran|egitim|izmir|okul|lise|mezun|hikaye|tanit/]
];
export const topics=Object.fromEntries(items.map(([key,q,text,link,href,icon,pattern])=>[key,{key,q,text,link,href,icon,pattern}]));
const first=['reach','cirak','yetisir','class','pirate','vr','cafe','ice','games','arena','court','assistant','job','hardware','model','cert','skills','staj','studio','next','projects','about'];
const fold=q=>q.toLocaleLowerCase('tr-TR').replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[?!.,]+/g,' ').replace(/\s+/g,' ').trim();
export function matchTopic(q){
 const normalized=fold(q);
 return topics[first.find(key=>topics[key].pattern.test(normalized))];
}
// Answer recurring, factual questions locally. Leave ambiguous questions to the existing service.
const familiar={
 staj:/staj|aliaga|ders kutuphanesi|lms/,
 class:/24 (bilgisayar|pc)|kac (bilgisayar|pc)|kac ders/,
 games:/nuri|ilk oyun|muzede/,
 studio:/ismi|adi|anlami|ne demek|nereden|nerden|neden raintiger/,
 next:/sirada|gelistir|oyunlari|hangi oyun/,
 vr:/vr|sanal gerceklik/,cafe:/bufe|gevrek/,pirate:/korsan|ahtapot|sekizinci fener/,ice:/penguen|pitir|buzul/,
 model:/okur|basari|model|dogru|test/,
 cirak:/cirak|windows|konusarak|microsoft store/,yetisir:/yetisir|otobus|izban|vapur|ulasim|metro/,
 job:/guzel isim|is ilan/,hardware:/devre|arduino/,
 assistant:/kaptorix|asistan|sesli|sen kimsin/,
 arena:/mahalle|arena/,court:/mahkeme|durusma/,
 cert:/sertifika|belge|rozet|sinav/,
 skills:/teknoloji|yazilim dil|programlama|hangi dil|ozgecmis|beceri|\bcv\b/,reach:/iletisim|eposta|ulas|mail|e-posta|linkedin|github/,
 projects:/proje|calisma/,about:/kim|egitim|okul|mezun|nerede|ne zaman|ne yapiyor|tanit/
};
export function localTopic(q){
 const plain=fold(q);
 const exact=Object.values(topics).find(item=>fold(item.q)===plain);
 if(exact)return exact;
 if(plain.length>95||/karsilastir|farki|detayli|ucret|ne kadar|ne zaman cik|dogum|kac yas|telefon numara|kodu|butce|gelir/.test(plain))return;
 if(/kac (bilgisayar|pc)|24 (pc|bilgisayar)/.test(plain))return topics.class;
 if(/kac ders/.test(plain))return topics.staj;
 if(/ilk oyun|ilk cikan/.test(plain))return topics.games;
 if(/hangi oyun|sirada|oyunlari neler/.test(plain)&&!/vr|sanal gerceklik/.test(plain))return topics.next;
 if(/hangi (teknoloji|dil)|programlama dilleri/.test(plain))return topics.skills;
 const item=matchTopic(plain);
 if(item&&familiar[item.key]?.test(plain))return item;
}
const starts={
 'ders-kutuphanesi':['class','staj','hardware'], 'kucuk-okur':['model','job','skills'],
 'cirak':['cirak','assistant','yetisir'], 'yetisir-miyim':['yetisir','model','cirak'],
 'guzel-isim':['job','model','skills'], 'devre-doktoru':['hardware','staj','class'],
 'kaptorix':['assistant','model','skills'], 'mahalle-arena':['arena','court','model'],
 'mahkeme-simulatoru':['court','arena','model'], 'good-night-nuri':['games','studio','next'],
 'gevrek-cay-bufe':['cafe','games','next'], 'sekizinci-fener':['pirate','games','studio'],
 'buzul-dalisi':['ice','next','games'], 'studio':['studio','games','next'],
 'vr':['vr','games','studio'], 'projeler':['projects','cirak','yetisir'],
 'hakkimda':['about','staj','studio'], 'cv':['skills','staj','projects'], 'iletisim':['reach','about','skills']
};
export function suggestions(path){
 const route=path.split('/').filter(Boolean).pop();
 const ids=path==='/kaptorix/'?['about','staj','assistant']:starts[route]||['staj','games','skills'];
 return [...new Set([...ids,'reach','projects'])].slice(0,4);
}
export const notes=['about','skills','cert','projects','staj','games','next','model','cirak','yetisir','assistant','reach'].map(key=>topics[key].text).join('\n');
