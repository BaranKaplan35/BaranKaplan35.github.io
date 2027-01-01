import {topics,matchTopic,suggestions,localTopic,notes} from './knowledge.js?v=6';

const shell=document.querySelector('.kx-shell');
const get=s=>shell.querySelector(s);
const dialog=document.getElementById('kx-pop');
const trigger=document.getElementById('kx-launch');
const scroll=get('.kx-scroll'),log=get('.kx-log'),starters=get('.kx-starters');
const form=get('.kx-form'),field=form.elements.soru,submit=get('.kx-submit'),reset=get('.kx-reset');
const current=location.pathname.replace(/index\.html$/,'');
const choices=suggestions(current),key='bk:kaptorix:tab:v1';
let history=[],pending=null;
const find=id=>Object.hasOwn(topics,id)?topics[id]:undefined;
const make=(tag,cls,txt)=>{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(txt)node.textContent=txt;
 return node;
};
function symbol(icon){
 const ns='http://www.w3.org/2000/svg';
 const s=document.createElementNS(ns,'svg'),ref=document.createElementNS(ns,'use');
 s.setAttribute('aria-hidden','true');ref.setAttribute('href','#'+icon);s.append(ref);
 return s;
}
function turn(text,user=false,topic,note){
 const item=make('div',user?'kx-turn kx-me':'kx-turn');
 if(note)item.append(make('span','kx-info',note));
 item.append(make('p','',text));
 if(topic){
  const link=make('a','kx-link');
  link.href=topic.href;
  link.append(symbol(topic.icon),document.createTextNode(topic.link));
  if(current===topic.href.split('#')[0]&&dialog){
   link.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    dialog.close();
    if(!topic.href.includes('#')){e.preventDefault();document.querySelector('main').scrollIntoView({block:'start'})}
   });
  }
  item.append(link);
 }
 log.append(item);
 return item;
}
function controls(){
 const has=Boolean(history.length||pending);
 scroll.classList.toggle('has-log',has);reset.hidden=!has;starters.replaceChildren();
 starters.hidden=Boolean(pending);
 if(pending)return;
 let ids=choices;
 if(has){
  const recent=history.slice(-2).map(item=>item.id);
  ids=[...new Set([...choices,'model','assistant','studio','about','projects'])].filter(id=>!recent.includes(id)).slice(0,2);
 }
 for(const id of ids){
  const t=topics[id],button=make('button');
  button.type='button';
  button.append(symbol(t.icon),document.createTextNode(t.q));
  button.onclick=()=>{
   if(pending)return;
   const kb=button.matches(':focus-visible');
   turn(t.q,true);finish({question:t.q,answer:t.text,id});
   if(kb)scroll.focus({preventScroll:true});
  };
  starters.append(button);
 }
}
function end(){
 if(!dialog||dialog.open)scroll.scrollTop=scroll.scrollHeight;
}
function showAnswer(entry){
 const node=turn(entry.answer,false,find(entry.id),entry.note);
 controls();
 requestAnimationFrame(()=>{
  if(!node.isConnected)return;
  end();
  // Keep the start of an unusually long answer in view.
  const gap=scroll.getBoundingClientRect().top-node.getBoundingClientRect().top;
  if(gap>0)scroll.scrollTop-=gap+10;
 });
}
function finish(entry){
 history.push(entry);
 if(history.length>10){history.shift();log.firstElementChild?.remove();log.firstElementChild?.remove()}
 try{sessionStorage.setItem(key,JSON.stringify(history))}catch{}
 showAnswer(entry);
}
function load(){
 let saved=[];
 try{saved=JSON.parse(sessionStorage.getItem(key)||'[]')}catch{}
 history=Array.isArray(saved)?saved.filter(v=>v&&typeof v.question==='string'&&typeof v.answer==='string').slice(-10):[];
 log.replaceChildren();
 for(const item of history){turn(item.question,true);turn(item.answer,false,find(item.id),item.note)}
 controls();end();
}
function busy(request){
 pending=request;
 const label=request?'Yanıtı durdur':'Gönder';
 submit.classList.toggle('waiting',!!request);submit.setAttribute('aria-label',label);submit.title=label;
 submit.type=request?'button':'submit';field.readOnly=!!request;
 controls();
}
function stop(){
 if(!pending)return;
 const {controller,question,node,wait}=pending;
 controller.abort();node.remove();wait.remove();busy(null);
 field.value=question;field.focus({preventScroll:true});
}
submit.addEventListener('click',e=>{if(pending){e.preventDefault();stop()}});
reset.onclick=()=>{
 if(pending)stop();
 history=[];log.replaceChildren();field.value='';
 try{sessionStorage.removeItem(key)}catch{}
 controls();scroll.scrollTop=0;scroll.focus({preventScroll:true});
};
async function ask(question){
 const local=localTopic(question),topic=local||matchTopic(question);
 const node=turn(question,true);
 field.value='';
 if(/^(selam|selamlar|merhaba|hey|merhabalar)[!?. ]*$/i.test(question)){
  finish({question,answer:'Merhaba! Ben KAPTORIX. Baran’ın stajı, oyunları veya geliştirdiği uygulamalar hakkında konuşabiliriz. Nereden başlayalım?',id:'projects'});
  return;
 }
 if(local){
  finish({question,answer:local.text,id:local.key});
  return;
 }
 const wait=make('div','kx-turn kx-pending');
 wait.setAttribute('role','status');wait.setAttribute('aria-label','KAPTORIX yanıtlıyor');
 wait.append(make('i'),make('i'),make('i'));log.append(wait);
 const controller=new AbortController(),req={controller,node,wait,question};
 busy(req);end();
 const timer=setTimeout(()=>controller.abort(),12000);
 let answer,note='';
 try{
  const input='Baran Kaplan’ın portföy asistanı KAPTORIX olarak ziyaretçinin yalnızca portföyle ilgili sorularını yanıtla. Sadece aşağıdaki bilgilerden yararlan. Bilmediğin bir ayrıntı sorulursa portföyde yer almadığını söyle. Türkçe, iki veya üç kısa cümle yaz. Düz metin kullan. URL verme.\n'+notes+'\n'+(topic?.text||'')+'\nZiyaretçinin sorusu: '+question;
  const response=await fetch('https://baran-ai.barankaplan1233.workers.dev',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input,stream:true}),signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'
  });
  if(!response.ok)throw Error('remote');
  const raw=(await response.text()).trim();
  answer=raw.startsWith('{')?JSON.parse(raw).text:raw;
  if(typeof answer!=='string'||!answer.trim()||/^(<|data:|\[DONE\])/.test(answer)||answer.length>2400)throw Error('empty');
 }catch{
  note='Canlı yanıt alınamadı. Portföyden bir not';
  answer=topic?.text||'Bu soruya hazır bir yanıtım yok. Aşağıdan bir konu seçebilir veya doğrudan Baran’a yazabilirsin.';
 }finally{clearTimeout(timer)}
 if(req!==pending)return;
 wait.remove();busy(null);finish({question,answer,id:topic?.key||(!note?null:'reach'),note});
}
form.onsubmit=e=>{
 e.preventDefault();
 const q=field.value.trim();
 if(q&&!pending)ask(q);
};
load();
window.addEventListener('pageshow',e=>{if(e.persisted&&!pending)load()});
if(dialog&&trigger&&typeof dialog.showModal==='function'){
 function fit(){
  if(!dialog.open)return;
  const viewport=window.visualViewport;
  if(!viewport)return;
  const lift=Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop);
  dialog.style.setProperty('--kx-lift',lift+'px');
  dialog.style.setProperty('--kx-available',viewport.height+'px');
 }
 function open(){
  if(dialog.open)return;
  if(!pending)load();
  dialog.showModal();trigger.setAttribute('aria-expanded','true');fit();end();
 }
 trigger.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();open();
 });
 get('.kx-close').onclick=()=>dialog.close();
 get('a.kx-icon').addEventListener('click',e=>{
  if(!pending)return;
  e.preventDefault();
  dialog.classList.toggle('kx-expanded');
 });
 dialog.addEventListener('close',()=>{
  dialog.classList.remove('kx-expanded');
  trigger.setAttribute('aria-expanded','false');
  trigger.focus({preventScroll:true});
 });
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)dialog.close();
 });
 // At rest, let the label float just inside an image if a caption would be covered.
 const reserve=()=>{
  const height=document.documentElement.clientHeight;
  const root=document.querySelector('main');
  let offset=0;
  if(root.getBoundingClientRect().left<225){
   for(const label of root.querySelectorAll('.section-head,.intro-actions,.legend,.case .actions')){
    const r=label.getBoundingClientRect();
    if(!r.width||r.left>218)continue;
    const bottom=height-(r.top+scrollY);
    if(bottom>-5&&bottom-r.height<80&&bottom<170)offset=Math.max(offset,bottom+14);
   }
  }
  trigger.style.setProperty('--kx-rest',offset+'px');
 };
 const compact=()=>trigger.classList.toggle('kx-compact',scrollY>55||innerWidth<=740);
 reserve();document.fonts.ready.then(reserve);
 window.addEventListener('resize',reserve);
 new ResizeObserver(reserve).observe(document.querySelector('main'));
 compact();window.addEventListener('scroll',compact,{passive:true});
 window.visualViewport?.addEventListener('resize',fit);
 window.visualViewport?.addEventListener('scroll',fit);
}
