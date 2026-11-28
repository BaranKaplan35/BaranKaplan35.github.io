/* Mahalle Arena — 3D dünya (three.js r128) */
(function(){
const MA=window.MA;
MA.world={ready:false};
MA.initWorld=function(fig,labels){
const T=window.THREE;if(!T||!T.OrbitControls)throw new Error('three yok');
const W=MA.W,A=MA.A,R=Math.random,pick=a=>a[Math.floor(R()*a.length)],now=()=>performance.now();
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
fig.prepend(renderer.domElement);
const scene=new T.Scene();scene.fog=new T.Fog(0x9fd8f5,60,140);
const camera=new T.PerspectiveCamera(36,1,.1,500);
const controls=new T.OrbitControls(camera,renderer.domElement);
Object.assign(controls,{enableDamping:true,dampingFactor:.08,maxPolarAngle:1.33,minDistance:3.2,maxDistance:85});

const lin=c=>new T.Color(c).convertSRGBToLinear();
const MC={};const M=(c,o)=>{const k=c+(o?JSON.stringify(o):'');if(MC[k])return MC[k];const p=Object.assign({roughness:.86,flatShading:true},o);if(p.emissive)p.emissive=lin(p.emissive);return MC[k]=new T.MeshStandardMaterial(Object.assign(p,{color:lin(c)}))};
const BX=(w,h,d)=>new T.BoxGeometry(w,h,d);
function add(geo,mat,x,y,z,parent,cast=true){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;(parent||scene).add(m);return m}
const tex=(w,h,draw)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};

/* ---------- ışık ---------- */
const hemi=new T.HemisphereLight(lin('#dcefff'),lin('#7a9a5c'),.75);scene.add(hemi);
const sun=new T.DirectionalLight(lin('#ffffff'),2.1);sun.position.set(-20,34,22);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-34,right:34,top:30,bottom:-30,near:1,far:110});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;scene.add(sun);scene.add(sun.target);

/* ---------- zemin ---------- */
const cobble=tex(256,256,(x,w,h)=>{x.fillStyle='#cfc6b6';x.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let c=0;c<8;c++){const o=r%2?16:0;x.fillStyle=pick(['#ddd5c6','#d6cdbd','#e2dbcd','#d1c8b8']);x.beginPath();x.roundRect?x.roundRect(c*32+o+2,r*32+2,28,28,6):x.rect(c*32+o+2,r*32+2,28,28);x.fill()}});
cobble.wrapS=cobble.wrapT=T.RepeatWrapping;cobble.repeat.set(26,2);
const asph=tex(256,256,(x,w,h)=>{x.fillStyle='#5b6068';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){x.fillStyle=R()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.08)';x.fillRect(R()*w,R()*h,2,2)}});
asph.wrapS=asph.wrapT=T.RepeatWrapping;asph.repeat.set(20,2);
const walk=new T.MeshStandardMaterial({map:cobble,roughness:.95});const road=new T.MeshStandardMaterial({map:asph,roughness:.9});
add(new T.PlaneGeometry(320,320),M('#8fb06c'),0,-.03,0,scene,false).rotation.x=-Math.PI/2;
add(BX(56,.12,4),walk,0,.06,-2.75);add(BX(56,.22,.25),M('#bdb5a6'),0,.11,-.75);
add(BX(56,.04,4.6),road,0,.02,1.55);for(let x=-27;x<=27;x+=3.2)add(BX(1.4,.02,.14),M('#f4f4f4'),x,.05,2.15,scene,false);
add(BX(56,.22,.25),M('#bdb5a6'),0,.11,3.95);
add(BX(56,.1,9),M('#74ad57'),0,.05,8.5);add(BX(2.4,.03,9),M('#d9c49b'),0,.11,8.5,scene,false);
add(BX(56,.1,1.4),walk,0,.06,13.7);add(BX(56,.1,12),M('#c8bea8'),0,.04,-10.8,scene,false);
const ped=new T.Group();scene.add(ped);for(let i=0;i<6;i++)add(BX(.32,.02,3.5),M('#f4f4f4'),-1.4+i*.56,.05,1.55,ped,false);ped.position.x=-1;

/* ---------- dokular ---------- */
const signTex=t=>tex(512,96,(x)=>{x.fillStyle='#23262e';x.fillRect(0,0,512,96);x.fillStyle='#f4a300';x.fillRect(0,86,512,10);x.fillStyle='#fff';x.font='700 54px Rubik, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,256,44)});
const flagTex=()=>tex(300,200,(x)=>{const G=200;x.fillStyle='#e30a17';x.fillRect(0,0,300,G);x.fillStyle='#fff';x.beginPath();x.arc(.5*G,G/2,.25*G,0,7);x.fill();x.fillStyle='#e30a17';x.beginPath();x.arc(.625*G,G/2,.2*G,0,7);x.fill();x.fillStyle='#fff';x.beginPath();for(let i=0;i<10;i++){const a=Math.PI+i*Math.PI/5,r=i%2?.05*G:.125*G;x.lineTo(.98*G+Math.cos(a)*r,G/2+Math.sin(a)*r)}x.fill()});
const taxiTex=tex(256,64,(x)=>{x.fillStyle='#1b1d22';x.fillRect(0,0,256,64);x.fillStyle='#ffd21f';x.font='800 40px Rubik, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('TAKSİ',128,34)});

/* ---------- binalar ---------- */
const winMat=new T.MeshStandardMaterial({color:lin('#9cc9e0'),emissive:lin('#ffcf6b'),emissiveIntensity:0,roughness:.2,metalness:.15});
const houseWin={};
function bld(o){const d=o.d||5,g=new T.Group();g.position.set(o.x,0,o.zf);g.rotation.y=o.face==='s'?Math.PI:0;scene.add(g);const wm=o.win||winMat;
 add(BX(o.w,o.h,d),M(o.wall),0,o.h/2,-d/2,g);add(BX(o.w+.08,.5,d+.08),M('#9b8f80'),0,.25,-d/2,g);
 if(o.roof==='flat'){add(BX(o.w+.3,.3,d+.3),M('#ece6dc'),0,o.h+.15,-d/2,g);add(BX(1.6,.1,1),M('#2b3d5c',{metalness:.4,roughness:.3}),-.8,o.h+.9,-d/2,g).rotation.x=-.6;add(new T.CylinderGeometry(.35,.35,1.6,10),M('#e9e9e9',{flatShading:false}),-.8,o.h+1.3,-d/2-.9,g).rotation.z=Math.PI/2;
  const dish=add(new T.SphereGeometry(.45,12,6,0,Math.PI*2,0,1.1),M('#f2f2f2',{side:T.DoubleSide}),1.4,o.h+.8,-d/2,g);dish.rotation.x=-1.1}
 else{add(BX(o.w+.4,.25,d+.4),M('#ece6dc'),0,o.h,-d/2,g);const rg=new T.Group();rg.position.set(0,o.h+1.2,-d/2);rg.scale.z=d/o.w;g.add(rg);add(new T.ConeGeometry(o.w*.74,2.3,4),M(o.roofC||'#c0462d'),0,0,0,rg).rotation.y=Math.PI/4;
  if(o.chim)add(BX(.6,1.6,.6),M('#8d6e63'),o.w*.28,o.h+1.3,-d*.7,g)}
 add(BX(1.5,2.45,.08),M('#ece6dc'),0,1.22,.03,g);add(BX(1.2,2.2,.12),M(o.doorC||'#6b3f22'),0,1.1,.06,g);add(BX(.08,.08,.1),M('#d4a017',{metalness:.6}),.42,1.1,.14,g);add(BX(1.9,.15,.55),M('#b0a593'),0,.08,.28,g);
 const win=(x,y,w,h,pot)=>{add(BX(w+.2,h+.2,.06),M('#ece6dc'),x,y,.03,g);add(BX(w,h,.1),wm,x,y,.06,g,false);add(BX(w+.3,.1,.26),M('#ece6dc'),x,y-h/2-.08,.13,g);
  if(pot){add(BX(w*.7,.22,.2),M('#b5562f'),x,y-h/2+.06,.2,g);for(let i=0;i<3;i++)add(new T.IcosahedronGeometry(.12,0),M(pick(['#e74c3c','#f4a300','#c77dff','#ffffff'])),x-w*.25+i*w*.25,y-h/2+.26,.22,g,false)}};
 [-1,1].forEach(s=>win(s*o.w*.3,1.6,1.3,1.2));
 const fl=o.floors||1;for(let k=1;k<fl;k++){const y=1.6+k*2.6;[-1,0,1].forEach(s=>win(s*o.w*.3,y,1.05,1.2,o.pots&&R()<.5));
  if(o.balc){add(BX(o.w*.42,.12,.9),M('#ece6dc'),0,y-.75,.45,g);for(let i=0;i<7;i++)add(BX(.05,.6,.05),M('#3a3f48'),-o.w*.2+i*o.w*.4/6,y-.4,.87,g,false);add(BX(o.w*.42,.05,.05),M('#3a3f48'),0,y-.1,.87,g,false)}
  if(o.ac&&R()<.6)add(BX(.7,.5,.35),M('#e8e8e8'),(R()<.5?-1:1)*o.w*.47,y,-.6,g)}
 if(o.back){for(let k=0;k<fl;k++){const y=1.6+k*2.6;[-1,1].forEach(sx=>{add(BX(1.25,1.4,.06),M('#ece6dc'),sx*o.w*.28,y,-d-.03,g);add(BX(1.05,1.2,.1),wm,sx*o.w*.28,y,-d-.06,g,false)})}add(BX(1.1,2,.1),M('#6b3f22'),0,1,-d-.05,g)}
 if(o.name){const sw=o.w*.72,sh=sw/5.33,sy=fl>1?3.3:o.h-1.05;add(BX(sw+.16,sh+.16,.08),M('#1b1d22'),0,sy,.05,g);const p=new T.Mesh(new T.PlaneGeometry(sw,sh),new T.MeshBasicMaterial({map:signTex(o.name)}));p.position.set(0,sy,.1);g.add(p)}
 if(o.awn)for(let i=0;i<7;i++){const a=add(BX(o.w*.86/7,.06,1.2),M(i%2?'#ffffff':o.awn),-o.w*.43+o.w*.86/14+i*o.w*.86/7,2.78,.55,g);a.rotation.x=.35}
 return g}
bld({x:-13,zf:-4.75,w:7,h:4.6,wall:'#fbf8f1',name:'KAHVEHANE',awn:'#b3261e'});
bld({x:-4.5,zf:-4.75,w:6,h:5,wall:'#f3d36b',name:'BAKKAL',awn:'#2e8b57'});
bld({x:4.5,zf:-4.75,w:6,h:5.4,wall:'#f2a36b',name:'FIRIN'});
bld({x:13,zf:-4.75,w:7,h:6.9,wall:'#b9d7ea',name:'MUHTARLIK',floors:2});
bld({x:-21.5,zf:-4.75,w:5.4,h:10,wall:'#e8b4a0',roof:'flat',floors:4,balc:1,ac:1,pots:1,d:6});
bld({x:21.5,zf:-4.75,w:5.4,h:10,wall:'#c9d6bf',roof:'flat',floors:4,balc:1,ac:1,pots:1,d:6});
const HC={s1:['#f6d7b0','#a8452f'],s2:['#d9e4f0','#8c3b2a'],s3:['#f7e3a1','#b5502f'],s4:['#e7c7d7','#9a4630']};
Object.entries(HC).forEach(([k,[wall,roofC]])=>{houseWin[k]=new T.MeshStandardMaterial({color:lin('#9cc9e0'),emissive:lin('#ffcf6b'),emissiveIntensity:0,roughness:.2,metalness:.15});
 bld({x:MA.HOMES[k].x,zf:14.05,face:'s',w:6,h:5.6,wall,roofC,floors:2,win:houseWin[k],chim:1,pots:1,back:1,doorC:pick(['#2f4f8f','#2e8b57','#6b3f22'])})});
for(let i=0;i<18;i++){const w=3+R()*4,h=6+R()*11;add(BX(w,h,4),M(pick(['#c9b8a8','#b7c4cf','#d8c3a5','#a9b5a0','#c7a99a'])),-42+i*4.9+R(),h/2,-22-R()*6,scene,false)}
for(let i=0;i<14;i++){const w=3+R()*4,h=5+R()*8;add(BX(w,h,4),M(pick(['#c9b8a8','#b7c4cf','#d8c3a5','#a9b5a0'])),-36+i*5.4+R(),h/2,25+R()*6,scene,false)}
/* çitler ve çamaşır ipleri */
[[-23.5,-18.2],[-11.8,-8.2],[-1.8,1.8],[8.2,11.8],[18.2,23.5]].forEach(([a,b])=>{const n=Math.round((b-a)/.45);for(let i=0;i<=n;i++)add(BX(.08,.6,.08),M('#ffffff'),a+i*(b-a)/n,.35,14.3,scene,false);add(BX(b-a,.06,.06),M('#ffffff'),(a+b)/2,.55,14.3,scene,false)});
const clothes=[];[[-11.6,-8.4],[8.4,11.6]].forEach(([a,b])=>{[a,b].forEach(x=>add(new T.CylinderGeometry(.05,.05,2.8,6),M('#6b6b6b'),x,1.4,15.4));add(BX(b-a,.02,.02),M('#dddddd'),(a+b)/2,2.7,15.4,scene,false);
 for(let i=0;i<5;i++){const c=new T.Mesh(new T.PlaneGeometry(.45,.6),M(pick(['#e74c3c','#3498db','#f1c40f','#ffffff','#9b59b6','#2ecc71']),{side:T.DoubleSide}));c.geometry.translate(0,-.3,0);c.position.set(a+.4+i*(b-a-.8)/4,2.7,15.4);c.castShadow=true;scene.add(c);clothes.push(c)}});

/* ---------- dükkân detayları ---------- */
[-1,1].forEach((s,j)=>{const x=-4.5+s*2.15;add(BX(1.2,.7,.85),M('#a0703f'),x,.35,-4.1);const col=j?['#e74c3c','#c0392b']:['#f39c12','#e67e22'];for(let i=0;i<6;i++)add(new T.IcosahedronGeometry(.14,0),M(col[i%2]),x-.38+(i%3)*.38,.82,-4.3+Math.floor(i/3)*.4)});
add(BX(.7,2,.7),M('#8d6e63'),6.1,6.4,-8.4);
const smoke=[];for(let i=0;i<9;i++){const m=add(new T.IcosahedronGeometry(.35,0),new T.MeshStandardMaterial({color:lin('#eeeeee'),transparent:true,opacity:.5,flatShading:true}),6.1,7.5,-8.4,scene,false);m.userData.o=i/9;smoke.push(m)}
add(BX(1.6,.9,.6),M('#7a4a2a'),2.6,.45,-4.25);for(let i=0;i<5;i++)add(new T.TorusGeometry(.13,.05,6,10),M('#c98b3c'),2.05+i*.27,.95,-4.25).rotation.x=Math.PI/2;
const cat=new T.Group();cat.position.set(5.9,.12,-4.1);scene.add(cat);const CM=M('#e08a3c');
add(BX(.55,.26,.26),CM,0,.13,0,cat);add(BX(.24,.22,.22),CM,.34,.2,0,cat);add(BX(.06,.08,.06),CM,.4,.34,.06,cat);add(BX(.06,.08,.06),CM,.4,.34,-.06,cat);const tail=add(BX(.35,.06,.06),CM,-.4,.2,0,cat);
[[-.2,.38],[.15,.42]].forEach(([dx,dz])=>{add(BX(.22,.13,.13),M('#f2b36b'),dx,.07,dz,cat);add(BX(.1,.1,.1),M('#f2b36b'),dx+.14,.12,dz,cat)});
add(new T.CylinderGeometry(.05,.06,7,8),M('#cfcfcf',{flatShading:false,metalness:.5,roughness:.4}),17.4,3.5,-4.2);
const flag=new T.Mesh(new T.PlaneGeometry(1.7,1.13),new T.MeshStandardMaterial({map:flagTex(),side:T.DoubleSide}));flag.geometry.translate(.85,0,0);flag.position.set(17.45,6.3,-4.2);flag.castShadow=true;scene.add(flag);
const tvMat=new T.MeshStandardMaterial({color:lin('#0c0c0c'),emissive:lin('#2f9a5a'),emissiveIntensity:0,roughness:.3});
add(BX(1.5,.95,.14),M('#151515'),-15.1,1.62,-4.6);add(new T.PlaneGeometry(1.34,.8),tvMat,-15.1,1.62,-4.52,scene,false);
/* oyun masaları */
const CT=MA.CT,TT=MA.TT;
function table(t){add(BX(1.8,.08,1.8),M('#8d5a3b'),t.x,.8,t.z);add(new T.CylinderGeometry(.1,.18,.78,8),M('#6b3f22'),t.x,.39,t.z);[[-.72,.72],[.72,-.72]].forEach(([dx,dz])=>add(new T.CylinderGeometry(.045,.032,.13,8),new T.MeshStandardMaterial({color:lin('#b3261e'),transparent:true,opacity:.85,roughness:.15}),t.x+dx,.91,t.z+dz))}
table(CT);table(TT);Object.values(MA.SEATS).forEach(ss=>ss.forEach(s=>add(new T.CylinderGeometry(.28,.24,.45,10),M('#6b3f22'),s[0]+(s[2]>0?-.05:.05),.225,s[1])));
add(BX(1.56,.03,1.56),M('#4a2e1c'),CT.x,.85,CT.z);for(let r=0;r<8;r++)for(let f=0;f<8;f++)add(BX(.18,.03,.18),M((r+f)%2?'#f0d9b5':'#9c6a43'),CT.x+(r-3.5)*.18,.865,CT.z+(f-3.5)*.18,scene,false);
add(BX(1.2,.06,1.5),M('#5a3420'),TT.x,.87,TT.z);add(BX(1.1,.02,.68),M('#e9d3a8'),TT.x,.905,TT.z-.36,scene,false);add(BX(1.1,.02,.68),M('#e9d3a8'),TT.x,.905,TT.z+.36,scene,false);
for(let s=0;s<2;s++)for(let i=0;i<6;i++){const tri=add(new T.ConeGeometry(.05,.3,3),M(i%2?'#b3261e':'#2a2522'),TT.x-.48+i*.19,.92,TT.z+(s?.53:-.53),scene,false);tri.rotation.x=s?-Math.PI/2:Math.PI/2;tri.scale.y=.05}
const checker=(c,x,z,n)=>{for(let i=0;i<n;i++)add(new T.CylinderGeometry(.055,.055,.025,12),M(c),x,.93+i*.026,z,scene,false)};checker('#f4efe6',TT.x-.45,TT.z-.5,5);checker('#2a2522',TT.x+.45,TT.z+.5,5);checker('#f4efe6',TT.x+.3,TT.z-.3,3);checker('#2a2522',TT.x-.3,TT.z+.3,3);
const dieTex=n=>tex(64,64,(x)=>{x.fillStyle='#fbfbf6';x.fillRect(0,0,64,64);x.fillStyle='#b3261e';const P={1:[[32,32]],2:[[18,18],[46,46]],3:[[16,16],[32,32],[48,48]],4:[[18,18],[46,18],[18,46],[46,46]],5:[[16,16],[48,16],[32,32],[16,48],[48,48]],6:[[18,14],[46,14],[18,32],[46,32],[18,50],[46,50]]}[n];P.forEach(([a,b])=>{x.beginPath();x.arc(a,b,6,0,7);x.fill()})});
const dieMats=[3,4,1,6,2,5].map(n=>new T.MeshStandardMaterial({map:dieTex(n),roughness:.4}));
const UP={1:[0,0,0],6:[Math.PI,0,0],2:[-Math.PI/2,0,0],5:[Math.PI/2,0,0],3:[0,0,Math.PI/2],4:[0,0,-Math.PI/2]};
const dice=[0,1].map(i=>{const p=new T.Group();p.position.set(TT.x+(i?.12:-.12),.95,TT.z+(i?.1:-.08));scene.add(p);const m=new T.Mesh(BX(.1,.1,.1),dieMats);m.castShadow=true;p.add(m);return{p,m,v:i?5:6}});
dice.forEach(d=>d.m.rotation.set(...UP[d.v]));let rollT=-1e9;
MA.on('tavlaroll',g=>{rollT=now();g.dice.forEach((v,i)=>{dice[i].v=v;dice[i].p.rotation.y=R()*6})});

/* 3D satranç taşları */
const PW=M('#f4efe6',{roughness:.45}),PB=M('#2a2522',{roughness:.45});
function piece(t,w){const g=new T.Group(),m=w?PW:PB,cy=(a,b,h,y)=>add(new T.CylinderGeometry(a,b,h,10),m,0,y,0,g);cy(.066,.075,.04,.02);
 if(t==='P'){cy(.034,.05,.08,.08);add(new T.SphereGeometry(.04,10,8),m,0,.15,0,g)}
 if(t==='R'){cy(.05,.056,.14,.11);cy(.062,.062,.05,.2)}
 if(t==='N'){cy(.04,.056,.1,.09);add(BX(.06,.13,.09),m,0,.19,0,g);add(BX(.11,.05,.06),m,.04,.23,0,g)}
 if(t==='B'){cy(.03,.056,.14,.11);add(new T.ConeGeometry(.045,.11,10),m,0,.23,0,g);add(new T.SphereGeometry(.02,8,6),m,0,.3,0,g)}
 if(t==='Q'){cy(.034,.06,.18,.13);add(new T.SphereGeometry(.052,10,8),m,0,.25,0,g);add(new T.SphereGeometry(.026,8,6),m,0,.31,0,g)}
 if(t==='K'){cy(.04,.062,.2,.14);add(BX(.08,.05,.08),m,0,.26,0,g);add(BX(.022,.09,.022),m,0,.32,0,g);add(BX(.07,.022,.022),m,0,.33,0,g)}
 if(t==='N')g.rotation.y=w?0:Math.PI;g.scale.setScalar(1.15);scene.add(g);return g}
const sqPos=i=>new T.Vector3(CT.x+((i>>3)-3.5)*.18,.88,CT.z+(i%8-3.5)*.18);
let P3={},builtFor=null;const anims=[];
function buildChess(b){Object.values(P3).forEach(m=>scene.remove(m));P3={};b.forEach((p,i)=>{if(!p)return;const m=piece(p[1],p[0]==='w');m.position.copy(sqPos(i));P3[i]=m})}
buildChess(MA.chess.init());
MA.on('chessmove',({g,m})=>{if(builtFor!==g)return;if(P3[m.t]){const c=P3[m.t];const off=new T.Vector3((R()-.5)*.5,-.05,(m.p[0]==='w'?1:-1)*(1.05+R()*.15));anims.push({m:c,a:c.position.clone(),b:c.position.clone().add(off),t0:now(),rm:true})}
 const mv=P3[m.f];delete P3[m.f];if(mv){P3[m.t]=mv;anims.push({m:mv,a:mv.position.clone(),b:sqPos(m.t),t0:now(),promo:m.promo?m.p[0]:null,sq:m.t})}});

/* ---------- park ---------- */
[[-20,6],[-15,9.5],[-9.5,6.2],[-6,10.6],[7,10.5],[11.5,6.3],[16,9],[21,6.5],[-18.5,11.6],[19,11.8],[-12.5,12],[13,12]].forEach(([x,z])=>{const s=.8+R()*.5;add(new T.CylinderGeometry(.14*s,.2*s,1.3*s,6),M('#6b4a2e'),x,.65*s,z);
 add(new T.IcosahedronGeometry(1.15*s,0),M(pick(['#4f9a45','#468f3e','#5aa04b'])),x,1.9*s,z).rotation.y=R()*3;add(new T.IcosahedronGeometry(.72*s,0),M('#62b153'),x+.3,2.6*s,z-.2)});
for(let i=0;i<30;i++)add(new T.IcosahedronGeometry(.1,0),M(pick(['#f4a300','#e74c3c','#ffffff','#c77dff','#ff8fab'])),-22+R()*44,.18,4.6+R()*8,scene,false);
add(BX(2.6,.1,.6),M('#8a5a36'),0,.55,9.4);add(BX(2.6,.6,.1),M('#8a5a36'),0,.9,9.7);[-1.1,1.1].forEach(x=>add(BX(.12,.55,.5),M('#2d3142'),x,.27,9.4));
add(new T.CylinderGeometry(1.4,1.5,.45,14),M('#bdb5a6'),-6.5,.22,7.5);const water=add(new T.CylinderGeometry(1.22,1.22,.06,20),new T.MeshStandardMaterial({color:lin('#4fb3d9'),roughness:.05,metalness:.3}),-6.5,.43,7.5,scene,false);
add(new T.CylinderGeometry(.18,.25,1,8),M('#bdb5a6'),-6.5,.8,7.5);const jet=[];for(let i=0;i<8;i++){const d=add(new T.SphereGeometry(.06,6,4),new T.MeshStandardMaterial({color:lin('#bfe9ff'),transparent:true,opacity:.8}),-6.5,1.3,7.5,scene,false);d.userData.o=i/8;jet.push(d)}
const lampMat=new T.MeshStandardMaterial({color:lin('#fff6d8'),emissive:lin('#ffc861'),emissiveIntensity:0});const lamps=[];
[[-19,-1.15,1],[-7.6,-1.15,1],[.9,-1.15,1],[6.8,-1.15,1],[17.6,-1.15,1],[-3,12.9,0],[10,12.9,0],[-17,12.9,0]].forEach(([x,z,l])=>{add(new T.CylinderGeometry(.07,.1,3.6,8),M('#2d3142'),x,1.8,z);add(BX(.5,.14,.5),M('#2d3142'),x,3.68,z);add(new T.SphereGeometry(.17,10,8),lampMat,x,3.5,z,scene,false);
 if(l){const L=new T.PointLight(lin('#ffcf7a'),0,12,2);L.position.set(x,3.3,z+.05);scene.add(L);lamps.push(L)}});

/* ---------- gökyüzü ---------- */
const clouds=[];for(let i=0;i<7;i++){const g=new T.Group();for(let j=0;j<4;j++){const m=new T.Mesh(new T.IcosahedronGeometry(1+R()*1.3,0),M('#ffffff'));m.position.set(j*1.4,R()*.6,R());g.add(m)}g.position.set(-45+i*14,18+R()*5,-24+R()*30);scene.add(g);clouds.push(g)}
const sg=new T.BufferGeometry(),sp=[];for(let i=0;i<420;i++){const a=R()*6.28,e=.15+R()*1.3;sp.push(Math.cos(a)*Math.cos(e)*170,Math.sin(e)*170,Math.sin(a)*Math.cos(e)*170)}
sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));const starMat=new T.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false});scene.add(new T.Points(sg,starMat));
const moon=add(new T.SphereGeometry(3,16,12),new T.MeshBasicMaterial({color:0xfff6dd,fog:false,transparent:true,opacity:0}),40,60,-90,scene,false);
const RN=900,rp=new Float32Array(RN*6);for(let i=0;i<RN;i++){const x=-28+R()*56,y=R()*22,z=-14+R()*32;rp.set([x,y,z,x-.06,y-.6,z],i*6)}
const rgeo=new T.BufferGeometry();rgeo.setAttribute('position',new T.BufferAttribute(rp,3));const rain=new T.LineSegments(rgeo,new T.LineBasicMaterial({color:0xd4e3ff,transparent:true,opacity:.5}));rain.visible=false;scene.add(rain);

/* ---------- arabalar ---------- */
const headMat=new T.MeshStandardMaterial({color:lin('#fffbe6'),emissive:lin('#fff2c0'),emissiveIntensity:0});const tailMat=new T.MeshStandardMaterial({color:lin('#c0392b'),emissive:lin('#ff2a1a'),emissiveIntensity:0});
function car(color,taxi){const g=new T.Group();scene.add(g);const b=M(color,{roughness:.4,metalness:.2});
 add(BX(2.7,.55,1.3),b,0,.55,0,g);add(BX(1.55,.5,1.2),b,-.15,1.05,0,g);add(BX(1.45,.42,1.22),M('#2a3646',{roughness:.15,metalness:.4}),-.15,1.06,0,g,false);
 const wh=[];[[-.85,-.62],[.85,-.62],[-.85,.62],[.85,.62]].forEach(([x,z])=>{const w=add(new T.CylinderGeometry(.27,.27,.2,12),M('#1b1b1b'),x,.27,z,g);w.rotation.x=Math.PI/2;wh.push(w)});
 [-.4,.4].forEach(z=>{add(BX(.06,.14,.28),headMat,1.36,.6,z,g,false);add(BX(.06,.12,.26),tailMat,-1.36,.6,z,g,false)});
 if(taxi){add(BX(.6,.22,.3),M('#1b1d22'),-.15,1.42,0,g);[-1,1].forEach(s=>{const p=new T.Mesh(new T.PlaneGeometry(.56,.16),new T.MeshBasicMaterial({map:taxiTex}));p.position.set(-.15,1.42,s*.16);if(s<0)p.rotation.y=Math.PI;g.add(p)})}
 return{g,wh}}
const taxi=car('#ffcc1a',true);
const traffic=[{c:car('#3b6fd8'),lane:1.25,dir:1,on:false,wait:3,x:0,v:7},{c:car('#e5e5e5'),lane:3.0,dir:-1,on:false,wait:7,x:0,v:6},{c:car('#c0392b'),lane:3.0,dir:-1,on:false,wait:14,x:0,v:8}];
traffic.forEach(t=>{t.c.g.visible=false;if(t.dir<0)t.c.g.rotation.y=Math.PI});

/* ---------- karakterler ---------- */
const skin=M('#f1c7a0'),pants=M('#2d3142'),shoe=M('#26221f'),eye=M('#161616');
A.forEach(c=>{const g=new T.Group();scene.add(g);const cl=M(c.color),hair=M(c.hair);
 const leg=x=>{const p=new T.Group();p.position.set(x,.75,0);g.add(p);add(BX(.24,.72,.26),pants,0,-.36,0,p);add(BX(.26,.12,.36),shoe,0,-.7,.05,p);return p};
 const arm=x=>{const p=new T.Group();p.position.set(x,1.5,0);g.add(p);add(BX(.2,.7,.22),cl,0,-.33,0,p);add(BX(.17,.16,.19),skin,0,-.74,0,p);return p};
 c.lL=leg(-.15);c.lR=leg(.15);c.aL=arm(-.47);c.aR=arm(.47);c.body=add(BX(.72,.82,.42),cl,0,1.16,0,g);
 c.head=new T.Group();c.head.position.set(0,1.88,0);g.add(c.head);add(BX(.52,.52,.5),skin,0,0,0,c.head);add(BX(.56,.16,.54),hair,0,.3,0,c.head);add(BX(.56,.34,.12),hair,0,.12,-.22,c.head);
 c.eyes=[-.11,.11].map(x=>add(BX(.07,.09,.03),eye,x,.04,.26,c.head,false));
 const must=()=>add(BX(.3,.07,.04),M('#2b2b2b'),0,-.1,.26,c.head,false);
 if(c.id==='riza'){must();add(BX(.1,.5,.03),M('#b3261e'),0,1.22,.22,g)}
 if(c.id==='nermin'){add(new T.IcosahedronGeometry(.16,0),hair,0,.22,-.3,c.head);[-.12,.12].forEach(x=>add(BX(.17,.13,.02),M('#222'),x,.04,.275,c.head,false));add(BX(.74,.42,.46),M('#5a3a8f'),0,.7,0,g)}
 if(c.id==='huseyin'){must();add(BX(.6,.72,.05),M('#d8c9a3'),0,1.05,.22,g)}
 if(c.id==='ayse'){add(new T.CylinderGeometry(.27,.24,.42,10),M('#ffffff'),0,.5,0,c.head);add(BX(.6,.72,.05),M('#ffffff'),0,1.05,.22,g)}
 if(c.id==='cemal'){must();add(BX(.6,.72,.05),M('#1e1e1e'),0,1.05,.22,g);const tr=new T.Group();tr.position.set(0,-.82,.12);tr.rotation.x=1.2;c.aR.add(tr);add(BX(.46,.03,.34),M('#c9c9c9',{metalness:.6,roughness:.3}),0,0,.08,tr);add(new T.CylinderGeometry(.045,.032,.13,8),new T.MeshStandardMaterial({color:lin('#b3261e'),transparent:true,opacity:.85}),0,.08,.08,tr)}
 if(c.id==='deniz'){add(BX(.55,.62,.24),M('#f4a300'),0,1.2,-.33,g);add(BX(.6,.08,.08),M('#222'),0,.33,0,c.head)}
 if(c.id==='esra'){add(BX(.18,.4,.16),hair,0,0,-.33,c.head).rotation.x=.4;add(BX(.6,.3,.05),M('#ffffff'),0,1.35,.22,g)}
 if(c.id==='kemal'){must();add(BX(.6,.12,.6),M('#3a3a3a'),0,.4,.05,c.head);add(BX(.5,.05,.25),M('#3a3a3a'),0,.35,.35,c.head)}
 g.traverse(o=>{if(o.isMesh)o.userData.cid=c.id});c.g=g;
 const el=document.createElement('div');el.className='lab';el.innerHTML='<div class="bub" style="border-color:'+c.color+'"></div><div class="nm"><i></i><span></span></div>';el.querySelector('span').textContent=MA.nm(c)==='Muhtar'?'Muhtar Rıza':MA.nm(c);labels.append(el);c.el=el;c.bub=el.firstChild;c.dot=el.querySelector('i');c.blinkT=now()+R()*4000});
const ring=new T.Mesh(new T.RingGeometry(.55,.72,32),new T.MeshBasicMaterial({color:0xf4a300,transparent:true,opacity:.9,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;scene.add(ring);

/* ---------- kamera ---------- */
const overDir=new T.Vector3(.26,.66,.7).normalize();let overDist=46;const home=new T.Vector3(0,0,4.2);
const F={mode:'over',t:3.2};MA.world.F=F;
controls.target.copy(home);
function resize(){const w=fig.clientWidth,h=fig.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();overDist=camera.aspect<.9?64:camera.aspect<1.4?52:44}
new ResizeObserver(resize).observe(fig);resize();
camera.position.copy(home).addScaledVector(new T.Vector3(-.5,.8,.4).normalize(),130);
MA.world.view=(mode)=>{F.mode=mode;F.t=mode==='char'?2:2.2;MA.emit('view',mode)};
controls.addEventListener('start',()=>{if(F.mode!=='char')F.t=0});
const ray=new T.Raycaster(),mv=new T.Vector2();let down=null;
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=renderer.domElement.getBoundingClientRect();
 mv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mv,camera);const h=ray.intersectObjects(A.filter(a=>!a.hidden).map(a=>a.g),true);
 if(h.length){MA.select(h[0].object.userData.cid);MA.world.view('char')}});

/* ---------- kare ---------- */
const cDay=lin('#9fd8f5'),cDusk=lin('#f4a073'),cNight=lin('#1a2650'),cRain=lin('#8a96a3'),bg=new T.Color(),sunW=lin('#fff6ea'),sunO=lin('#ff8f4f'),hDay=lin('#dcefff'),hNight=lin('#6a7cc0'),moonC=lin('#9fb4ff');
const v=new T.Vector3(),prev=new T.Vector3(),want=new T.Vector3();let last=now();
MA.world.frame=(t)=>{const dt=Math.min(.1,(t-last)/1000);last=t;
 const m=MA.hour(),rn=MA.raining(),pw=MA.power();
 let s=m>=7&&m<17?1:m>=17&&m<20?1-(m-17)/3:m>=5&&m<7?(m-5)/2:0;const dusk=Math.max(0,m>=16&&m<21?1-Math.abs(m-18.4)/2.2:m>=5&&m<8?1-Math.abs(m-6.3)/1.4:0);if(rn)s*=.6;
 bg.copy(cNight).lerp(cDay,s).lerp(cDusk,dusk*.6*(rn?.3:1));if(rn)bg.lerp(cRain,.45*s);scene.background=bg;scene.fog.color.copy(bg);
 sun.intensity=.45+1.65*s;sun.color.copy(moonC).lerp(sunW,Math.min(1,s*1.6)).lerp(sunO,dusk*.75);hemi.intensity=.62+.2*s;hemi.color.copy(hNight).lerp(hDay,s);
 const ang=((m-6)/12)*Math.PI;sun.position.set(-Math.cos(ang)*34,Math.max(8,Math.sin(ang)*36),20);
 const night=Math.max(0,Math.min(1,(.55-s)/.4));starMat.opacity=rn?0:Math.max(0,1-s*2.5);moon.material.opacity=rn?0:night;
 winMat.emissiveIntensity=pw?night*1.6:0;lampMat.emissiveIntensity=pw?night*2.4:0;lamps.forEach(L=>L.intensity=pw?night*1.6:0);headMat.emissiveIntensity=night*2;tailMat.emissiveIntensity=night*1.5;
 Object.entries(houseWin).forEach(([k,mt])=>{const occ=A.some(a=>a.home===k&&a.hidden&&a.insideAt==='home'&&!(a.act&&a.act.type==='sleep'));mt.emissiveIntensity+=((pw&&occ?night*1.7:0)-mt.emissiveIntensity)*.05});
 rain.visible=rn;if(rn){const a=rgeo.attributes.position.array;for(let i=0;i<RN;i++){const o=i*6;a[o+1]-=26*dt;a[o+4]-=26*dt;if(a[o+4]<0){a[o+1]=22;a[o+4]=21.4}}rgeo.attributes.position.needsUpdate=true}
 walk.roughness=road.roughness=rn?.3:.92;walk.metalness=road.metalness=rn?.3:0;
 tvMat.emissiveIntensity=W.match&&pw?1.3:0;if(W.match)tvMat.emissive.setHSL(.33,.6,.25+.08*Math.sin(t*.02));
 clouds.forEach(g=>{g.position.x+=dt*.6;if(g.position.x>50)g.position.x=-50});
 smoke.forEach(p=>{const l=((t/4000)+p.userData.o)%1;p.position.set(6.1+Math.sin(l*5+p.userData.o*9)*.4+l*1.2,7.5+l*4,-8.4);p.scale.setScalar(.6+l*1.6);p.material.opacity=(.45*(1-l))*(MA.byId.ayse.atWork?1:.35)});
 jet.forEach(p=>{const l=((t/1400)+p.userData.o)%1,a=p.userData.o*6.28;p.position.set(-6.5+Math.cos(a)*l*.9,1.3+Math.sin(l*Math.PI)*.7,7.5+Math.sin(a)*l*.9);p.material.opacity=MA.W.mins<MA.W.waterUntil?0:.8*(1-l)});
 flag.rotation.y=Math.sin(t*.002)*.25;tail.rotation.y=Math.sin(t*.003)*.5;clothes.forEach((c,i)=>c.rotation.x=Math.sin(t*.002+i)*.25);cat.visible=!W.catLost;
 /* satranç */
 const gc=MA.games.chess;if(gc&&gc.started&&builtFor!==gc){builtFor=gc;anims.length=0;buildChess(gc.b)}
 for(let i=anims.length-1;i>=0;i--){const a=anims[i],k=Math.min(1,(now()-a.t0)/650);a.m.position.lerpVectors(a.a,a.b,k);a.m.position.y+=Math.sin(k*Math.PI)*.3;
  if(k>=1){anims.splice(i,1);if(a.rm)setTimeout(()=>scene.remove(a.m),2500);if(a.promo){scene.remove(a.m);const q=piece('Q',a.promo==='w');q.position.copy(sqPos(a.sq));P3[a.sq]=q}}}
 /* zarlar */
 const rk=Math.min(1,(now()-rollT)/700);dice.forEach((d,i)=>{if(rk<1){d.p.position.y=.95+Math.sin(rk*Math.PI)*.35;d.m.rotation.set(t*.03+i,t*.025,t*.02)}else{d.p.position.y=.95;d.m.rotation.set(...UP[d.v])}});
 /* araçlar */
 const tx=W.taxi;taxi.g.visible=tx.state!=='away';let tz=1.25;if(tx.state==='parked')tz=-.15;else if(tx.state==='leaving')tz=-.15+Math.min(1,Math.max(0,(tx.x-9)/4))*1.4;else if(tx.state==='returning')tz=1.25-Math.min(1,Math.max(0,(tx.x-5)/4))*1.4;
 taxi.g.position.set(tx.state==='parked'?9:tx.x,0,tz);if(tx.state!=='parked')taxi.wh.forEach(w=>w.rotation.y+=dt*12);
 traffic.forEach(c=>{if(!c.on){c.wait-=dt*Math.min(W.speed,3);if(c.wait<=0){c.on=true;c.x=-40*c.dir;c.c.g.visible=true}return}c.x+=c.dir*c.v*Math.min(W.speed,3)*dt;c.c.g.position.set(c.x,0,c.lane);c.c.wh.forEach(w=>w.rotation.y+=dt*12);if(Math.abs(c.x)>40){c.on=false;c.c.g.visible=false;c.wait=4+R()*12}});
 /* karakterler */
 for(const c of A){const g=c.g;g.visible=!c.hidden;if(c.hidden){c.el.style.display='none';continue}
  const sit=c.pose==='sit';g.position.set(c.x,sit?(c.game?-.3:-.2):0,c.z);
  const wantR=sit&&c.seatRot!=null?c.seatRot:c.want;if(wantR!=null){const d=((wantR-c.rot+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;c.rot+=d*Math.min(1,dt*8)}g.rotation.y=c.rot;
  const talking=c.say&&c.sayUntil>now();c.phase=(c.phase||0)+(c.moving?dt*9*Math.min(W.speed,3):0);
  if(sit){c.lL.rotation.x=c.lR.rotation.x=-Math.PI/2;const ar=c.game?-.9:-.2;c.aL.rotation.x+=(ar-c.aL.rotation.x)*.2;c.aR.rotation.x+=((talking&&!c.game?-.6:ar)-c.aR.rotation.x)*.2}
  else{const sw=c.moving?Math.sin(c.phase)*.65:0;c.lL.rotation.x+=(sw-c.lL.rotation.x)*.3;c.lR.rotation.x+=(-sw-c.lR.rotation.x)*.3;c.aL.rotation.x+=(-sw*.8-c.aL.rotation.x)*.3;
   const ar=c.id==='cemal'&&c.atWork?-1.2:talking?-.7+Math.sin(t*.008)*.35:sw*.8;c.aR.rotation.x+=(ar-c.aR.rotation.x)*.3;g.position.y+=c.moving?Math.abs(Math.sin(c.phase))*.06:Math.sin(t*.002+c.x)*.008}
  c.body.scale.y=1+Math.sin(t*.003+c.z)*.012;c.head.rotation.x=talking?Math.sin(t*.01)*.08:0;
  if(now()>c.blinkT){c.eyes.forEach(e=>e.scale.y=.1);if(now()>c.blinkT+120){c.eyes.forEach(e=>e.scale.y=1);c.blinkT=now()+2000+R()*4000}}}
 const sel=MA.byId[W.selected];ring.visible=!!sel&&!sel.hidden;if(ring.visible){ring.position.set(sel.x,.14,sel.z);const k=1+Math.sin(t*.006)*.08;ring.scale.set(k,k,k)}
 /* kamera */
 let dist;if(F.mode==='char'&&sel&&!sel.hidden){want.set(sel.x,1.3,sel.z);dist=9.5}else if(F.mode==='chess'){want.set(CT.x,.9,CT.z);dist=5.4}else if(F.mode==='tavla'){want.set(TT.x,.9,TT.z);dist=5.2}else{want.copy(home);dist=overDist}
 if(F.mode==='char'||F.t>0){prev.copy(controls.target);controls.target.lerp(want,.12);camera.position.add(v.copy(controls.target).sub(prev))}
 if(F.t>0){F.t-=dt;const dir=F.mode==='over'?overDir:v.copy(camera.position).sub(controls.target).normalize();camera.position.lerp(prev.copy(controls.target).addScaledVector(dir,dist),F.mode==='over'&&F.t>2?.04:.09)}
 controls.target.x=Math.max(-28,Math.min(28,controls.target.x));controls.target.z=Math.max(-14,Math.min(20,controls.target.z));
 controls.update();renderer.render(scene,camera);
 /* etiketler */
 const Wd=fig.clientWidth,Hd=fig.clientHeight,cd=camera.position.distanceTo(controls.target);
 for(const c of A){if(c.hidden)continue;v.set(c.x,c.pose==='sit'?2.45:2.75,c.z).project(camera);const on=v.z<1&&Math.abs(v.x)<1.15&&Math.abs(v.y)<1.15;c.el.style.display=on?'':'none';if(!on)continue;
  const talkingL=c.say&&c.sayUntil>now();let x=(v.x+1)/2*Wd;const y=(1-v.y)/2*Hd;if(talkingL){const hw=Math.min(115,Wd/2);x=Math.max(hw,Math.min(Wd-hw,x))}c.el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';
  const talking=c.say&&c.sayUntil>now();if(talking&&c.bub.textContent!==c.say)c.bub.textContent=c.say;c.bub.classList.toggle('on',!!talking);c.bub.classList.toggle('dots',c.say==='…');
  c.el.classList.toggle('far',cd>40&&!talking&&c.id!==W.selected);c.el.classList.toggle('sel',c.id===W.selected);
  const md=MA.mood(c).v;c.dot.style.background=md>64?'#3ddc84':md>42?'#f4a300':'#ff5a4e'}
};
MA.world.ready=true;
};
})();
