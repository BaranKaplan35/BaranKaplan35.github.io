/* Mahkeme Simülatörü — 3D duruşma salonu (three.js r128) */
(function(){
const C=window.COURT={ready:false};
C.init=function(fig,labels,CAST){
const T=window.THREE;if(!T||!T.OrbitControls)throw new Error('three yok');
const R=Math.random,now=()=>performance.now();
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;fig.prepend(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#2a1a14').convertSRGBToLinear();scene.fog=new T.Fog(scene.background,26,46);
const camera=new T.PerspectiveCamera(38,1,.1,200);const controls=new T.OrbitControls(camera,renderer.domElement);
Object.assign(controls,{enableDamping:true,dampingFactor:.08,maxPolarAngle:1.45,minDistance:2.5,maxDistance:22,enablePan:false});
const lin=c=>new T.Color(c).convertSRGBToLinear();const MC={};
const M=(c,o)=>{const k=c+(o?JSON.stringify(o):'');if(MC[k])return MC[k];const p=Object.assign({roughness:.8,flatShading:true},o);if(p.emissive)p.emissive=lin(p.emissive);return MC[k]=new T.MeshStandardMaterial(Object.assign(p,{color:lin(c)}))};
const BX=(w,h,d)=>new T.BoxGeometry(w,h,d);
function add(g,m,x,y,z,p,cast=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;(p||scene).add(o);return o}
const tex=(w,h,draw)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};

/* ışık */
scene.add(new T.HemisphereLight(lin('#fff1dc'),lin('#5a3a28'),.9));
const sun=new T.DirectionalLight(lin('#ffe2b8'),2.2);sun.position.set(9,12,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:40});sun.shadow.bias=-.0005;scene.add(sun);
const spot=new T.SpotLight(lin('#fff0d0'),0,24,.32,.7,1);spot.position.set(0,9,2);scene.add(spot);scene.add(spot.target);

/* salon */
const plank=tex(512,512,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=['#7a4a2c','#6f4227','#83512f','#744629'][i%4];x.fillRect(0,i*64,w,64);x.fillStyle='rgba(0,0,0,.18)';x.fillRect(0,i*64,w,2);for(let j=0;j<3;j++){const o=(i*137+j*170)%w;x.fillRect(o,i*64,2,64)}}});plank.wrapS=plank.wrapT=T.RepeatWrapping;plank.repeat.set(4,4);
add(new T.PlaneGeometry(22,20),new T.MeshStandardMaterial({map:plank,roughness:.7}),0,0,0,scene,false).rotation.x=-Math.PI/2;
const wall=M('#e9dcc6'),pan=M('#5a3420'),trim=M('#3e2416');
add(BX(22,9,.4),wall,0,4.5,-8.4);add(BX(22,3,.5),pan,0,1.5,-8.2);add(BX(22,.2,.6),trim,0,3.05,-8.2);
[-11,11].forEach(x=>{add(BX(.4,9,20),wall,x,4.5,0);add(BX(.5,3,20),pan,x+(x<0?.1:-.1),1.5,0)});
for(let i=-2;i<=2;i++)add(BX(.3,9,.3),M('#d8c8ad'),i*4.4,4.5,-8.1);
const ins=tex(1024,96,(x)=>{x.fillStyle='#3e2416';x.fillRect(0,0,1024,96);x.fillStyle='#e8c46a';x.font='700 54px Archivo, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('ADALET MÜLKÜN TEMELİDİR',512,50)});
add(BX(9.4,.95,.1),trim,0,6.6,-8.12,scene,false);const ip=new T.Mesh(new T.PlaneGeometry(9,.85),new T.MeshBasicMaterial({map:ins}));ip.position.set(0,6.6,-8.05);scene.add(ip);
const sc=new T.Group();sc.position.set(0,4.9,-8);scene.add(sc);const gold=M('#d9b04a',{metalness:.6,roughness:.35});
add(BX(.08,1.1,.08),gold,0,0,0,sc);add(BX(1.4,.06,.06),gold,0,.5,0,sc);[-.7,.7].forEach(x=>{add(new T.CylinderGeometry(.24,.12,.08,12),gold,x,.12,0,sc);add(BX(.02,.4,.02),gold,x,.32,0,sc)});
[-5,5].forEach(x=>{add(BX(1.6,3.6,.1),M('#bcd7ea',{emissive:'#cfe6ff',emissiveIntensity:.5}),x+(x<0?-3.4:3.4),4.6,-8.15,scene,false)});
[[10.75,-3],[10.75,3]].forEach(([x,z])=>{add(BX(.1,4,2),M('#bcd7ea',{emissive:'#d8ecff',emissiveIntensity:.7}),x,4.5,z,scene,false);add(BX(.2,4.3,.15),trim,x,4.5,z-1.05);add(BX(.2,4.3,.15),trim,x,4.5,z+1.05)});
/* kürsü */
add(BX(9.6,1,2.8),pan,0,.5,-6.6);add(BX(9.8,.1,3),trim,0,1.02,-6.6);
add(BX(9.6,1.25,.5),M('#6a3c22'),0,1.62,-5.2);add(BX(9.9,.12,.8),trim,0,2.3,-5.3);for(let i=-4;i<=4;i++)add(BX(.06,1,.04),M('#4a2a18'),i*1.05,1.62,-4.94,scene,false);
const chairB=(x,z,tall)=>{add(BX(.9,tall?2.6:1.5,.2),M('#3e2416'),x,1.85+(tall?1.1:.6),z-.55);add(BX(.9,.15,.9),M('#3e2416'),x,1.85,z);add(BX(.5,.85,.5),M('#3e2416'),x,1.45,z)};
chairB(0,-6.6,true);chairB(2.7,-6.6);chairB(-2.7,-6.6);
add(BX(.6,.4,.06),M('#1b1d22'),-2.7,2.6,-5.45);add(BX(.56,.34,.02),M('#6aa9ff',{emissive:'#6aa9ff',emissiveIntensity:.8}),-2.7,2.6,-5.41,scene,false);
const gavel=new T.Group();gavel.position.set(.7,2.4,-5.4);scene.add(gavel);add(new T.CylinderGeometry(.06,.06,.32,10),M('#6b3f22'),0,0,0,gavel).rotation.z=Math.PI/2;add(new T.CylinderGeometry(.015,.015,.4,6),M('#8d5a3b'),.12,.02,.16,gavel).rotation.x=Math.PI/2;
add(new T.CylinderGeometry(.14,.16,.05,12),M('#6b3f22'),.7,2.37,-5.35);
for(let i=0;i<4;i++)add(BX(.42,.03,.3),M(i%2?'#f2f2f2':'#e8e0cc'),-.6+i*.03,2.38+i*.02,-5.4,scene,false);
/* masalar */
function table(x,z,w){add(BX(w,.08,.9),M('#7a4a2c'),x,.86,z);[-1,1].forEach(s=>add(BX(.08,.86,.8),M('#5a3420'),x+s*(w/2-.1),.43,z))}
table(-3.6,-2.6,2.6);add(BX(.5,.04,.36),M('#f2f2f2'),-3.9,.91,-2.6,scene,false);add(BX(.5,.04,.36),M('#e8e0cc'),-3.3,.92,-2.5,scene,false);
add(BX(1,1.1,.7),M('#6a3c22'),3.6,.55,-2.7);add(BX(1.2,.08,.9),trim,3.6,1.14,-2.7);
add(BX(3.2,.9,.12),M('#5a3420'),0,.45,-1.9);add(BX(3.4,.08,.16),trim,0,.92,-1.9);
const stool=(x,z)=>{add(BX(.55,.08,.55),M('#3e2416'),x,.5,z);add(BX(.55,.7,.08),M('#3e2416'),x,.85,z+.27);[-1,1].forEach(a=>[-1,1].forEach(b=>add(BX(.05,.5,.05),M('#2a180e'),x+a*.22,.25,z+b*.22)))};
stool(-3.6,-1.6);stool(0,-.9);stool(2.4,.2);
for(let r=0;r<3;r++)[-1,1].forEach(s=>{const z=3.2+r*1.5,x=s*3.4;add(BX(5,.1,.6),M('#6a3c22'),x,.5,z);add(BX(5,.9,.1),M('#5a3420'),x,.9,z+.3);[-2.3,2.3].forEach(dx=>add(BX(.1,.5,.5),M('#3e2416'),x+dx,.25,z))});
add(BX(9,.9,.1),M('#5a3420'),0,.45,2.4);add(BX(9.2,.08,.16),trim,0,.92,2.4);
/* toz zerreleri */
const dg=new T.BufferGeometry(),dp=[];for(let i=0;i<220;i++)dp.push((R()-.5)*18,R()*7,(R()-.5)*14);dg.setAttribute('position',new T.Float32BufferAttribute(dp,3));
const dust=new T.Points(dg,new T.PointsMaterial({color:0xfff0c8,size:.04,transparent:true,opacity:.6}));scene.add(dust);

/* karakterler */
const skin=M('#f1c7a0'),shoe=M('#1f1b18'),eye=M('#161616');
const P={hakim:[0,1.35,-6.6,0,1],savci:[2.7,1.35,-6.6,0,1],katip:[-2.7,1.35,-6.6,0,1],avukat:[-3.6,0,-1.6,Math.PI,1],sanik:[0,0,-.9,Math.PI,1],musteki:[2.4,0,.2,Math.PI,1],tanik:[4.4,0,3.2,Math.PI,1]};
const WIT=[3.6,0,-2.05,Math.PI];
function person(id,o){const g=new T.Group();scene.add(g);const cl=M(o.color),hair=M(o.hair||'#2b211a');const robe=o.robe;
 const leg=x=>{const p=new T.Group();p.position.set(x,.75,0);g.add(p);add(BX(.24,.72,.26),M(robe?'#1b1b1e':'#2d3142'),0,-.36,0,p);add(BX(.26,.12,.36),shoe,0,-.7,.05,p);return p};
 const arm=x=>{const p=new T.Group();p.position.set(x,1.5,0);g.add(p);add(BX(.2,.7,.22),robe?M('#141416'):cl,0,-.33,0,p);add(BX(.17,.16,.19),skin,0,-.74,0,p);return p};
 const c={g,lL:leg(-.15),lR:leg(.15),aL:arm(-.47),aR:arm(.47)};
 c.body=add(BX(.74,.84,.44),robe?M('#141416'):cl,0,1.16,0,g);if(robe){add(BX(.8,.5,.48),M('#141416'),0,.7,0,g);add(BX(.5,.14,.05),M(o.collar),0,1.5,.23,g);add(BX(.12,.5,.05),M(o.collar),-.2,1.25,.23,g);add(BX(.12,.5,.05),M(o.collar),.2,1.25,.23,g)}
 else if(o.tie)add(BX(.1,.5,.03),M(o.tie),0,1.2,.23,g);
 c.head=new T.Group();c.head.position.set(0,1.88,0);g.add(c.head);add(BX(.52,.52,.5),skin,0,0,0,c.head);add(BX(.56,.16,.54),hair,0,.3,0,c.head);add(BX(.56,.34,.12),hair,0,.12,-.22,c.head);
 c.eyes=[-.11,.11].map(x=>add(BX(.07,.09,.03),eye,x,.04,.26,c.head,false));
 if(o.must)add(BX(.3,.07,.04),M('#2b2b2b'),0,-.1,.26,c.head,false);if(o.glasses)[-.12,.12].forEach(x=>add(BX(.17,.13,.02),M('#222'),x,.04,.275,c.head,false));if(o.bun)add(new T.IcosahedronGeometry(.16,0),hair,0,.22,-.3,c.head);
 if(o.cat){c.head.visible=false;add(BX(.5,.42,.46),M('#e08a3c'),0,1.9,0,g);[-.14,.14].forEach(x=>add(BX(.1,.14,.08),M('#e08a3c'),x,2.18,.05,g));[-.1,.1].forEach(x=>add(BX(.06,.08,.03),eye,x,1.94,.24,g,false))}
 const p=P[id]||o.pos;c.x=p[0];c.y=p[1];c.z=p[2];c.rot=p[3];c.want=p[3];c.sit=true;c.tx=c.x;c.tz=c.z;c.phase=0;c.blink=now()+R()*4000;
 const el=document.createElement('div');el.className='lab';el.innerHTML='<div class="bub" style="border-color:'+o.color+'"></div><div class="nm"></div>';el.querySelector('.nm').textContent=o.label;labels.append(el);c.el=el;c.bub=el.firstChild;
 return c}
const people={};Object.entries(CAST).forEach(([id,o])=>people[id]=person(id,o));
const crowd=[];[['#3b6fd8',-4.6,3.2],['#c0392b',-2.2,3.2],['#2e8b57',3.6,3.2],['#8e44ad',-3.4,4.7],['#d4a017',2.2,4.7],['#16a085',4.6,6.2],['#7f8c8d',-1.6,6.2]].forEach(([c,x,z],i)=>{const p=person('aud'+i,{color:c,hair:['#2b211a','#5a3a22','#1e1e1e','#8a8a8a'][i%4],label:'',pos:[x,0,z,Math.PI]});p.el.style.display='none';p.aud=true;crowd.push(p)});

/* kamera */
const over={pos:new T.Vector3(0,8.4,11.8),tgt:new T.Vector3(0,1.3,-3.4)};const F={who:null,t:0,mode:'over'};
const tp=new T.Vector3(),cp=new T.Vector3(),tmp=new T.Vector3();controls.target.copy(over.tgt);camera.position.set(0,12,22);
function resize(){const w=fig.clientWidth,h=fig.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=camera.aspect<.9?50:38;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(fig);resize();
controls.addEventListener('start',()=>{F.t=0});
C.focus=id=>{F.who=id?people[id]:null;F.mode=id?'who':'over';F.t=2.4};
C.say=(id,text,on)=>{const c=people[id];if(!c)return;if(text!=null)c.bub.textContent=text;c.bub.classList.toggle('on',!!on);c.talking=!!on};
C.stand=(id,v)=>{const c=people[id];if(c)c.sit=!v};
C.walk=(id,to)=>{const c=people[id];if(!c)return;c.sit=false;c.tx=to[0];c.tz=to[2];c.after=to[3]};
C.witnessToStand=()=>C.walk('tanik',WIT);
C.label=(id,t)=>{const c=people[id];if(c)c.el.querySelector('.nm').textContent=t};
C.color=(id,col)=>{};
let bang=0;C.gavel=()=>{bang=now();spot.intensity=0};
C.reset=()=>{const c=people.tanik,p=P.tanik;c.x=c.tx=p[0];c.z=c.tz=p[2];c.want=p[3];c.sit=true;c.after=null;Object.keys(people).forEach(k=>C.say(k,'',false));C.focus(null)};
C.spotOn=id=>{const c=people[id];if(!c){spot.intensity=0;return}spot.target.position.set(c.x,1.6,c.z);spot.intensity=5};

/* kare */
let last=now();
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.1,(t-last)/1000);last=t;
 const a=dust.geometry.attributes.position.array;for(let i=1;i<a.length;i+=3){a[i]+=dt*.05;if(a[i]>7)a[i]=0}dust.geometry.attributes.position.needsUpdate=true;
 const gk=(now()-bang)/1000;gavel.rotation.z=gk<.6?-Math.sin(Math.min(1,gk/.6)*Math.PI*2)*.9:0;
 for(const c of [...Object.values(people),...crowd]){const g=c.g;const dx=c.tx-c.x,dz=c.tz-c.z,d=Math.hypot(dx,dz);const mv=d>.03;
  if(mv){const s=Math.min(1.9*dt,d);c.x+=dx/d*s;c.z+=dz/d*s;c.want=Math.atan2(dx,dz);c.phase+=dt*9}else if(c.after!=null){c.want=c.after}
  const df=((c.want-c.rot+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;c.rot+=df*Math.min(1,dt*7);g.rotation.y=c.rot;
  const sit=c.sit&&!mv;g.position.set(c.x,c.y+(sit?-.28:0)+(mv?Math.abs(Math.sin(c.phase))*.05:0),c.z);
  const sw=mv?Math.sin(c.phase)*.6:0;const lg=sit?-Math.PI/2:sw;c.lL.rotation.x+=(lg-c.lL.rotation.x)*.25;c.lR.rotation.x+=((sit?-Math.PI/2:-sw)-c.lR.rotation.x)*.25;
  const ar=c.talking?-.8+Math.sin(t*.007)*.4:sit?-.25:-sw*.8;c.aR.rotation.x+=(ar-c.aR.rotation.x)*.2;c.aL.rotation.x+=((c.talking?-.3:sit?-.25:sw*.8)-c.aL.rotation.x)*.2;
  c.body.scale.y=1+Math.sin(t*.003+c.x)*.012;c.head.rotation.x=c.talking?Math.sin(t*.01)*.07:0;
  if(c.aud)c.head.rotation.y=Math.sin(t*.0006+c.x)*.4;
  if(now()>c.blink){c.eyes.forEach(e=>e.scale.y=.1);if(now()>c.blink+120){c.eyes.forEach(e=>e.scale.y=1);c.blink=now()+2200+R()*4000}}}
 /* kamera */
 let wantT,wantP;if(F.mode==='who'&&F.who){const c=F.who;tp.set(c.x,c.y+(c.sit?1.75:2.05),c.z);const fx=Math.sin(c.rot),fz=Math.cos(c.rot);cp.set(tp.x+fx*4.2-fz*1.4,tp.y+.55,tp.z+fz*4.2+fx*1.4);wantT=tp;wantP=cp}else{wantT=over.tgt;wantP=over.pos}
 if(F.t>0){F.t-=dt;controls.target.lerp(wantT,.07);camera.position.lerp(wantP,.06)}
 controls.update();renderer.render(scene,camera);
 const W=fig.clientWidth,H=fig.clientHeight;
 for(const c of Object.values(people)){tmp.set(c.x,c.y+(c.sit?2.25:2.6),c.z).project(camera);const on=tmp.z<1&&Math.abs(tmp.x)<1.1&&Math.abs(tmp.y)<1.1;c.el.style.display=on?'':'none';if(!on)continue;
  let x=(tmp.x+1)/2*W;const y=(1-tmp.y)/2*H;if(c.talking){const hw=Math.min(150,W/2);x=Math.max(hw,Math.min(W-hw,x))}c.el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';c.el.classList.toggle('far',!c.talking&&F.mode==='who')}}
requestAnimationFrame(frame);C.focus(null);C.ready=true};
})();
