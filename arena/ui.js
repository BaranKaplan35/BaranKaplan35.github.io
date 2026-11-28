/* Mahalle Arena — arayüz ve ana döngü */
(function(){
const MA=window.MA,W=MA.W,A=MA.A,$=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=v=>Math.round(Math.max(0,Math.min(100,v)));

/* akış */
const feed=$('#feed');
MA.on('feed',d=>{const li=document.createElement('li');li.innerHTML='<time>'+esc(d.time)+'</time>'+(d.tag?'<b class="tag">'+esc(d.tag)+'</b>':'')+'<span'+(d.hot?' class="hot"':'')+'></span>';li.lastChild.textContent=d.text;feed.prepend(li);while(feed.children.length>60)feed.lastChild.remove()});

/* komşu kartı */
const NEEDS=[['hunger','Tokluk'],['energy','Enerji'],['social','Sosyallik'],['fun','Eğlence']];
const ACT={sleep:'uyuyor',work:'çalışıyor',away:'mahalle dışında',taxi:'taksiyle yolda',home:'evde',hang:'takılıyor',buy:'alışverişte',game:'oyunda'};
function where(a){if(a.hidden){if(a.insideAt==='home')return a.act&&a.act.type==='sleep'?'Evde uyuyor':'Evinde';if(a.insideAt==='car')return 'Taksiyle şehirde';if(a.insideAt&&a.insideAt.startsWith('away'))return a.job&&a.job.label?a.job.label.replace('ye','de').replace('ya','da'):'Mahalle dışında';}
 if(a.moving)return 'Yolda';if(a.game)return 'Kahvehanede '+(a.game.kind==='chess'?'satranç':'tavla')+' oynuyor';if(a.talking)return 'Sohbet ediyor';const p=a.act&&MA.P[a.act.place];return p?p.in[0].toUpperCase()+p.in.slice(1)+' '+(ACT[a.act.type]||''):'Etrafa bakıyor'}
function renderInspector(){const a=MA.byId[W.selected];if(!a)return;const m=MA.mood(a);
 const rel=A.filter(o=>o!==a).map(o=>[o,MA.getAff(a,o)]).sort((x,y)=>y[1]-x[1]);
 const rums=Object.values(a.rum).slice(-3).reverse();const debts=Object.entries(a.debts);
 $('#ins').innerHTML='<div class="ih"><i style="background:'+a.color+'"></i><div><h2>'+esc(a.name)+'</h2><span>'+esc(a.role)+' · <b class="md md'+(m.v>64?2:m.v>42?1:0)+'">'+m.label+'</b></span></div><div class="nav"><button class="mini" data-nav="-1" aria-label="Önceki komşu">‹</button><button class="mini" data-nav="1" aria-label="Sonraki komşu">›</button></div></div>'+
 '<div class="now"><span>'+esc(where(a))+'</span><p>“'+esc(a.thought||'...')+'”</p></div>'+
 '<div class="stats"><div class="needs">'+NEEDS.map(([k,l])=>{const v=pct(a.n[k]);return '<div class="nd"><span>'+l+'</span><div class="bar"><i style="width:'+v+'%;background:'+(v>60?'#2e8b57':v>30?'#f4a300':'#d64545')+'"></i></div><b>'+v+'</b></div>'}).join('')+'</div>'+
 '<div class="money"><small>Cüzdan</small><strong>'+Math.round(a.money)+' ₺</strong>'+(debts.length?'<small>Borç: '+debts.map(([k,v])=>esc(MA.byId[k].call)+' '+v+' ₺').join(', ')+'</small>':'')+'</div></div>'+
 '<div class="cols"><div><h3>Aklında kalanlar</h3><ul class="mem">'+(a.mem.slice(0,6).map(x=>'<li><time>'+esc(x.time)+'</time>'+esc(x.text)+'</li>').join('')||'<li class="emp">Bugün henüz bir şey olmadı.</li>')+'</ul>'+
 '<h3>Bildiği dedikodular</h3><ul class="mem">'+(rums.map(r=>'<li>“'+esc(r.text)+'”'+(r.src?' <em>· '+esc(MA.ek(MA.byId[r.src].call,'dan'))+' duydu</em>':'')+'</li>').join('')||'<li class="emp">Kulağına bir şey gelmedi.</li>')+'</ul></div>'+
 '<div><h3>İlişkileri</h3>'+rel.map(([o,v])=>'<div class="rl"><span>'+esc(o.call)+'</span><div class="cbar"><i style="'+(v>=0?'left:50%;width:'+v*10+'%':'right:50%;width:'+(-v)*10+'%')+';background:'+(v>=2?'#2e8b57':v<=-2?'#d64545':'#f4a300')+'"></i></div><b>'+(v>0?'+':'')+v+'</b></div>').join('')+'</div></div>'}
$('#ins').addEventListener('click',e=>{const b=e.target.closest('[data-nav]');if(!b)return;const i=A.findIndex(a=>a.id===W.selected);MA.select(A[(i+ +b.dataset.nav+A.length)%A.length].id);if(MA.world.ready)MA.world.view('char')});
MA.on('select',()=>{renderInspector();renderPeople()});

/* komşular listesi */
function renderPeople(){$('#people').innerHTML=A.map(a=>'<button class="pp'+(a.id===W.selected?' on':'')+'" data-id="'+a.id+'"><i style="background:'+a.color+'"></i><div>'+esc(a.name)+'<em>'+esc(where(a))+'</em></div><b>'+Math.round(a.money)+' ₺</b></button>').join('')}
$('#people').addEventListener('click',e=>{const b=e.target.closest('.pp');if(!b)return;MA.select(b.dataset.id);if(MA.world.ready){MA.world.view('char');$('#fig').scrollIntoView({behavior:'smooth',block:'center'})}});

/* oyun masaları */
const GL={K:'♚',Q:'♛',R:'♜',B:'♝',N:'♞',P:'♟'},DF=['','⚀','⚁','⚂','⚃','⚄','⚅'];let lastBoard=MA.chess.init(),lastMove=null;
MA.on('chessmove',({g,m})=>{lastBoard=g.b;lastMove=m;renderGames()});
function board(){let h='';for(let r=7;r>=0;r--)for(let f=0;f<8;f++){const i=r*8+f,p=lastBoard[i],hl=lastMove&&(lastMove.f===i||lastMove.t===i);h+='<div class="sq '+((r+f)%2?'l':'d')+(hl?' last':'')+'">'+(p?'<span class="'+(p[0]==='w'?'pw':'pb')+'">'+GL[p[1]]+'</span>':'')+'</div>'}return h}
function chatLog(g){return '<ul class="tchat">'+g.log.map(x=>'<li><b style="color:'+x.who.color+'">'+esc(x.who.call)+'</b><span>'+esc(x.t)+'</span></li>').join('')+'</ul>'}
function renderGames(){const c=MA.games.chess,t=MA.games.tavla;
 if(c&&c.started&&c.ply===0){lastBoard=c.b;lastMove=null}
 $('#gChess').innerHTML='<div class="gh"><h3>Satranç masası</h3><button class="mini wide" data-view="chess">İzle</button></div>'+
  (c?'<p class="gp"><span>Beyaz: <b>'+esc(c.p[0].name)+'</b></span><span>Siyah: <b>'+esc(c.p[1].name)+'</b></span></p>':'<p class="gp emp">Masa boş. Canı sıkılan iki komşu kahveye gelince oyun başlar.</p>')+
  '<div class="board">'+board()+'</div>'+
  (c?'<p class="st">'+(c.over?(c.winner?esc(c.winner.call)+' kazandı ('+c.how+')':'Berabere'):c.started?'Hamle '+(Math.floor(c.ply/2)+1)+' · sıra '+(c.turn==='w'?esc(c.p[0].call):esc(c.p[1].call)):'Oyuncular masaya oturuyor...')+'</p><p class="mv">'+c.moves.slice(-14).map((s,i,arr)=>'<span'+(i===arr.length-1?' class="now"':'')+'>'+esc(s)+'</span>').join(' ')+'</p>'+chatLog(c):'');
 $('#gTavla').innerHTML='<div class="gh"><h3>Tavla masası</h3><button class="mini wide" data-view="tavla">İzle</button></div>'+
  (t?'<p class="gp"><span>'+esc(t.p[0].name)+'</span><span>'+esc(t.p[1].name)+'</span></p>'+
  (t.pips?'<div class="pips">'+t.p.map((x,i)=>'<div class="nd"><span>'+esc(x.call)+'</span><div class="bar"><i style="width:'+Math.round((100-t.pips[i]))+'%;background:'+x.color+'"></i></div><b>'+t.pips[i]+'</b></div>').join('')+'</div><p class="dice">'+(t.dice?DF[t.dice[0]]+DF[t.dice[1]]:'⚀⚀')+'</p><p class="st">'+(t.over?(t.winner?esc(t.winner.call)+' kazandı'+(t.how==='mars'?' · mars!':''):''):'Kalan yol: az olan kazanır')+'</p>'+chatLog(t):'<p class="st">Oyuncular masaya oturuyor...</p>')
  :'<p class="gp emp">Masa boş. Zarlar bekliyor.</p><p class="dice dim">⚄⚅</p>')}
MA.on('game',renderGames);MA.on('tavlaroll',renderGames);
document.addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b&&MA.world.ready){MA.world.view(b.dataset.view);$('#fig').scrollIntoView({behavior:'smooth',block:'center'})}});

/* ekonomi */
function renderEco(){const s=W.sales,rich=A.slice().sort((a,b)=>b.money-a.money),mx=rich[0].money||1;
 $('#eco').innerHTML='<div class="kp"><div><strong>'+(s.ekmek+s.simit)+'</strong><small>ekmek ve simit</small></div><div><strong>'+s.cay+'</strong><small>çay</small></div><div><strong>'+(s.bakkal+s.tost)+'</strong><small>bakkal ve tost</small></div></div>'+
 '<p class="pr">Fiyatlar: ekmek '+W.price.ekmek+' ₺ · simit '+W.price.simit+' ₺ · çay '+W.price.cay+' ₺</p>'+
 rich.map(a=>'<div class="nd"><span>'+esc(a.call)+'</span><div class="bar"><i style="width:'+Math.round(a.money/mx*100)+'%;background:'+a.color+'"></i></div><b>'+Math.round(a.money)+'</b></div>').join('')+
 '<p class="pr">'+W.convos+' sohbet'+(W.aiConvos?' ('+W.aiConvos+' tanesi gerçek yapay zekâ)':'')+' · '+Object.keys(MA.RUMS).length+' dedikodu dolaşımda</p>'}

/* olaylar, hız, yapay zekâ */
document.querySelectorAll('[data-ev]').forEach(b=>b.addEventListener('click',()=>{MA.events[b.dataset.ev]();b.disabled=true;setTimeout(()=>b.disabled=false,5000)}));
document.querySelectorAll('[data-speed]').forEach(b=>b.addEventListener('click',()=>{W.speed=+b.dataset.speed;document.querySelectorAll('[data-speed]').forEach(x=>x.setAttribute('aria-pressed',x===b))}));
const aiB=$('#ai');aiB.addEventListener('click',async()=>{if(W.ai){W.ai=false;aiState();return}aiB.disabled=true;aiB.querySelector('small').textContent='bağlanıyor...';const ok=await MA.enableAI();aiB.disabled=false;
 if(!ok){aiB.querySelector('small').textContent='bu görünümde kullanılamıyor';return}aiState();MA.emit('feed',{text:'Gerçek yapay zekâ açıldı: komşular artık kendi kafalarına göre konuşuyor.',hot:true,tag:'YZ',time:MA.hhmm()})});
function aiState(){aiB.setAttribute('aria-pressed',W.ai);aiB.querySelector('small').textContent=W.ai?'açık · sohbetleri yapay zekâ yazıyor':'kapalı · hazır diyaloglar';}
MA.on('ai',aiState);

/* sahne butonları */
MA.on('view',m=>{document.querySelectorAll('.chip[data-view]').forEach(c=>c.classList.toggle('on',c.dataset.view===m));const f=$('#cFollow'),a=MA.byId[W.selected];f.hidden=m!=='char';if(m==='char')f.textContent='Takip: '+a.name+'  ✕'});
$('#cFollow').addEventListener('click',()=>MA.world.view('over'));

/* başlat */
MA.start();renderGames();
try{MA.initWorld($('#fig'),$('#labels'))}catch(e){console.error(e);const d=document.createElement('div');d.id='nogl';d.textContent='3D sahne bu cihazda açılamadı. Mahalle yine de yaşıyor: olay akışını, komşu kartını ve oyun masalarını aşağıdan izleyebilirsin.';$('#fig').append(d)}
let last=performance.now();
function loop(t){const dt=Math.min(.1,(t-last)/1000);last=t;MA.step(dt);if(MA.world.ready)MA.world.frame(t);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
setInterval(()=>{$('#clock').textContent=MA.clock();$('#pw').hidden=MA.power();renderInspector();renderPeople();renderEco()},700);
setInterval(renderGames,1500);
renderInspector();renderPeople();renderEco();
})();
