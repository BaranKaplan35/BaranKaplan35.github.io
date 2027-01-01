import {yukle} from './okur/model.js';
const text=document.querySelector('#ad'), results=document.querySelector('#results');
const examples=['Aliağa’daki depomuzda çalışacak 22-40 yaş arası, en az 2 yıl deneyimli depo elemanı arıyoruz. Çalışma 3 vardiyadır. Servis ve yemek vardır. Pazar günleri tatildir.','Personel servisi için en az 3 yıl deneyimli şoför aranıyor. D sınıfı ehliyet şarttır. Hafta sonu tatil. Yemek kartı verilir.'];
const presets=[...document.querySelectorAll('[data-example]')];
let read;
function render(){
 presets.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(text.value===examples[i])));
 if(!read)return;
 const r=read(text.value).sonuc;
 results.replaceChildren();
 function field(label,value){
  const term=document.createElement('dt'),desc=document.createElement('dd');
  term.textContent=label;desc.textContent=value;results.append(term,desc);
 }
 if(r.yas_alt||r.yas_ust)field('Yaş',r.yas_alt&&r.yas_ust?r.yas_alt+'–'+r.yas_ust:r.yas_alt?'En az '+r.yas_alt:'En fazla '+r.yas_ust);
 if(r.ehliyet?.length)field('Ehliyet',r.ehliyet[0]==='?'?'Gerekli':r.ehliyet.join(', ')+' sınıfı');
 if(r.deneyim||r.deneyim_yil)field('Deneyim',r.deneyim==='gerekmez'?'Gerekmiyor':r.deneyim_yil?'En az '+r.deneyim_yil+' yıl':'Gerekli');
 for(const [k,label] of [['vardiya','Vardiya'],['yemek','Yemek'],['servis','Servis']])if(r[k])field(label,r[k]==='var'?'Var':'Yok');
 if(r.tatil)field('Tatil',r.tatil==='pazar'?'Pazar':'Hafta sonu');
 if(!results.childElementCount) results.textContent=text.value.trim()?'Bu metinde bir şart bulamadım.':'Bir ilan metni yaz.';
}
presets.forEach((btn,i)=>btn.onclick=()=>{text.value=examples[i];render()});
text.value=examples[0];text.oninput=render;
results.textContent='Model yükleniyor…';
fetch(new URL('./okur/model.json',import.meta.url)).then(response=>response.json()).then(data=>{
 read=yukle(data);render();
}).catch(()=>{results.textContent='Model açılamadı. Bağlantını kontrol edip sayfayı yeniden yükle.'});
