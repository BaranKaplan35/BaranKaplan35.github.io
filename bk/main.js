const $ = q => document.querySelector(q);
const themes = $('#theme');
function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  themes.querySelector('use').setAttribute('href',dark?'#sun':'#moon');
  themes.title = (dark?'Açık':'Koyu') + ' temaya geç';
  themes.setAttribute('aria-label',themes.title);
}
setTheme(document.documentElement.classList.contains('dark'))
themes.onclick = () => {
  const dark = !document.documentElement.classList.contains('dark');
  setTheme(dark);themes.classList.remove('swapped');void themes.offsetWidth;themes.classList.add('swapped');
  try {localStorage.setItem('baran-tema',dark?'koyu':'acik')}catch{}
}
const saat = new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function clock(){
 const time=saat.format(new Date());
 $('#time').textContent=time;
 $('#time').dateTime=time;
 const [h,m]=time.split(':').map(Number);
 $('#hour').setAttribute('transform','rotate('+((h%12)*30+m/2)+')');
 $('#minute').setAttribute('transform','rotate('+(m*6)+')');
}
if($('#time')){clock();setInterval(clock,10000)}

const menu=$('#menu'), toggle=$('#toggle');
function setMenu(open){
 menu.classList.toggle('visible',open);
 toggle.setAttribute('aria-expanded',String(open));
 toggle.setAttribute('aria-label',open?'Menüyü kapat':'Menüyü aç');
 toggle.querySelector('use').setAttribute('href',open?'#close':'#bars');
}
toggle.onclick=()=>setMenu(!menu.classList.contains('visible'));
document.addEventListener('click',e=>{
 if(menu.classList.contains('visible')&&!toggle.contains(e.target))setMenu(false);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.classList.contains('visible')){setMenu(false);toggle.focus()}
});
document.addEventListener('focusin',e=>{
 if(menu.classList.contains('visible')&&!$('.bar').contains(e.target))setMenu(false);
});
matchMedia('(max-width:800px)').addEventListener('change',()=>setMenu(false));
const switches=document.querySelectorAll('[data-mode]');
for(const control of switches) control.onclick=()=>{
  $('#projects').dataset.view=control.dataset.mode;
  for(const option of switches)option.setAttribute('aria-pressed',String(control===option));
};

const all=q=>[...document.querySelectorAll(q)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
if($('#print'))$('#print').onclick=()=>print();
if($('#copy')){
 let reset;
 $('#copy').onclick=async function(){
  const address=this.previousElementSibling,label=this.querySelector('span');
  const status=$('.notice');
  try{
   await navigator.clipboard.writeText(address.textContent.trim());
   this.querySelector('use').setAttribute('href','#tick');
   this.classList.add('copied');label.textContent='Kopyalandı';
   status.textContent='E-posta adresi kopyalandı.';
  }catch{
   const r=document.createRange();r.selectNodeContents(address);
   const sel=getSelection();sel.removeAllRanges();sel.addRange(r);label.textContent='Adres seçildi';
   status.textContent='Adresi seçtim. Kopyala komutunu kullanabilirsin.';
  }
  status.classList.add('visible');clearTimeout(reset);
  reset=setTimeout(()=>{status.classList.remove('visible');this.classList.remove('copied');label.textContent='Kopyala';this.querySelector('use').setAttribute('href','#copyIcon')},2600);
 };
}
const filters=all('[data-filter]');
for(const control of filters)control.onclick=()=>{
 const choice=control.dataset.filter;
 for(const button of filters)button.setAttribute('aria-pressed',String(control===button));
 for(const card of all('#projects .project'))card.hidden=choice!=='hepsi'&&!card.dataset.categories.split(' ').includes(choice);
 $('#amount').textContent=all('#projects .project:not([hidden])').length+' proje';
};
const gallery=$('#gallery');
if(gallery){
 const photos=all('.photo img'), bar=all('.photo-nav button');
 const target=$('.gallery'), zoomable=$('.zoomable');
 let selected=0;
 function frame(){
   const view=$('.zoom-view');
   view.scrollLeft=(view.scrollWidth-view.clientWidth)/2;view.scrollTop=0;
 }
 function zoom(on){
   gallery.classList.toggle('zoom',on);
   zoomable.querySelector('use').setAttribute('href',on?'#shrink':'#zoom');
   zoomable.setAttribute('aria-label',on?'Fotoğrafı küçült':'Fotoğrafı büyüt');
   frame();
 }
 function display(n){
   selected=(n+photos.length)%photos.length;
   const photo=photos[selected];
   target.src=photo.src;target.alt=photo.alt;
   $('.photo-nav span').textContent=photo.alt;
   frame();
 }
 target.onload=frame;
 photos.forEach((p,i)=>p.parentElement.onclick=()=>{gallery.showModal();display(i);zoom(false)});
 bar.forEach((b,i)=>b.onclick=()=>display(selected+(i?1:-1)));
 gallery.querySelector('.close').onclick=()=>gallery.close();
 zoomable.onclick=()=>zoom(!gallery.classList.contains('zoom'));
 gallery.onclick=e=>{if(e.target===gallery)gallery.close()};
 gallery.oncancel=e=>{if(gallery.classList.contains('zoom')){e.preventDefault();zoom(false)}};
 gallery.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();display(selected+(e.key==='ArrowLeft'?-1:1))}
 };
}
const slide=$('.navslide'),current=$('nav [aria-current],nav .active');
function locate(item){
 if(!item){slide.style.opacity='0';return}
 slide.style.cssText='width:'+item.offsetWidth+'px;transform:translateX('+item.offsetLeft+'px);opacity:1';
}
for(const a of all('nav a')){
 a.onmouseenter=a.onfocus=()=>locate(a);
 a.onblur=()=>locate(current);
}
menu.onmouseleave=()=>locate(current);
window.addEventListener('resize',()=>locate(current));
document.fonts.ready.then(()=>locate(current));
const specialization=$('.specialty span');
if(specialization){
 const messages=['Yazılım geliştiriyorum.','Yapay zekâ modelleri eğitiyorum.','Devreler tasarlıyorum.','Oyun yapıyorum.'];
 let i=0;
 setInterval(()=>{
  if(document.hidden||reduce.matches)return;
  specialization.textContent=messages[++i%messages.length];
  specialization.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:380,easing:'ease-out'});
 },4300);
}
if('IntersectionObserver' in window&&!reduce.matches){
 const watcher=new IntersectionObserver(entries=>{
  for(const e of entries){
   if(!e.isIntersecting)continue;
   watcher.unobserve(e.target);
   const el=e.target;
   el.classList.add('seen');
   if(el.tagName!=='B')continue;
   const original=el.textContent,match=original.match(/^([\d.]+)(.*)$/);
   if(!match)continue;
   const goal=Number(match[1].replaceAll('.','')),start=performance.now();
   el.setAttribute('aria-label',original);
   function roll(t){
    const progress=Math.min(1,Math.max(0,(t-start)/670));
    el.textContent=progress===1?original:Math.round(goal*(1-(1-progress)**3)).toLocaleString('tr-TR')+match[2];
    if(progress<1)requestAnimationFrame(roll);
   }
   requestAnimationFrame(roll);
  }
 },{threshold:.08});
 all('.chapters section,.snapshot,.photos,#stats b,.vr-item').forEach(el=>watcher.observe(el));
}
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
 for(const area of all('.project,.intro')){
  const art=area.querySelector('.art,.scene');if(!art)continue;
  let frame;
  area.onpointermove=e=>{
   if(reduce.matches)return;
   const b=area.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{
    art.style.transform=art.classList.contains('scene')?'translate('+x*12+'px,'+y*8+'px)':'perspective(900px) rotateY('+x*10+'deg) rotateX('+(-y*9)+'deg)';
    art.style.setProperty('--glint',Math.round(50+x*100)+'%');
   });
  };
  area.onpointerleave=()=>{cancelAnimationFrame(frame);art.style.transform=''};
 }
}
