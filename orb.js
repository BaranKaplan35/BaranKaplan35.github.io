/* KAPTORIX çekirdeği — Baran'ın masaüstü asistanındaki 3B atomun web sürümü */
(function(){
const STATE={idle:{c:[225,225,230],sp:1.05},listening:{c:[225,225,230],sp:1.05},thinking:{c:[255,214,10],sp:1.7},speaking:{c:[10,132,255],sp:2.4},error:{c:[255,69,58],sp:.8}};
window.ORB=function(cv){const ctx=cv.getContext('2d');let W=0,H=0,dpr=1,gY=0,state='idle',col=[225,225,230],sp=1.05,amp=0,ampT=0,t0=performance.now();
 const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const ORBITS=[[.9,1.15,0],[.9,1.15,2.094],[.9,1.15,4.189],[.66,.75,1.05],[.66,.75,3.14],[.44,1.4,.5]];
 const E=ORBITS.map((o,i)=>({o,ph:i*1.3,v:.9+(i%3)*.25}));
 function fit(){dpr=Math.min(devicePixelRatio||1,2);const r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
 new ResizeObserver(fit).observe(cv);fit();
 const P=(x,y,z,S)=>{const f=3.2/(3.2-z/S*.9);return[W/2+x*f,H/2+y*f,z]};
 function pt(o,a,S){const[r,tilt,yaw]=o;let x=Math.cos(a)*r*S,y=Math.sin(a)*r*S,z=0;const cy=Math.cos(tilt),sy=Math.sin(tilt);[y,z]=[y*cy-z*sy,y*sy+z*cy];const ya=yaw+gY,cyw=Math.cos(ya),syw=Math.sin(ya);[x,z]=[x*cyw+z*syw,-x*syw+z*cyw];return P(x,y,z,S)}
 function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-t0)/1000);t0=now;const tgt=STATE[state];
  for(let i=0;i<3;i++)col[i]+=(tgt.c[i]-col[i])*.06;sp+=(tgt.sp-sp)*.05;
  if(state==='speaking'){ampT-=dt;if(ampT<=0){amp=.35+Math.random()*.65;ampT=.08+Math.random()*.12}}else amp*=.9;
  if(!RM)gY+=.42*sp*dt;
  if(W<8||H<8)return;const S=Math.min(W,H)*.42*(1+amp*.05),c=col.map(Math.round).join(',');ctx.clearRect(0,0,W,H);
  const hg=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,S*1.35);hg.addColorStop(0,'rgba('+c+','+(.2+amp*.15)+')');hg.addColorStop(.45,'rgba('+c+',.07)');hg.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=hg;ctx.fillRect(0,0,W,H);
  const segs=[];ORBITS.forEach((o,k)=>{const n=110;let prev=pt(o,0,S);for(let i=1;i<=n;i++){const a=i/n*Math.PI*2,p=pt(o,a,S);segs.push({z:(p[2]+prev[2])/2,a:prev,b:p,w:k<3?1.4:k<5?1.1:.9});prev=p}});
  const now2=now/1000;const els=E.map(e=>{const p=pt(e.o,now2*e.v*sp*.9+e.ph,S);return{z:p[2],p}});
  const items=[...segs.map(s=>({z:s.z,s})),...els.map(e=>({z:e.z,e})),{z:0,core:1}].sort((a,b)=>a.z-b.z);
  ctx.lineCap='round';
  for(const it of items){if(it.s){const s=it.s,d=(s.z/S+1)/2;ctx.strokeStyle='rgba('+c+','+(.12+d*.55).toFixed(3)+')';ctx.lineWidth=s.w*(.6+d*.7);ctx.beginPath();ctx.moveTo(s.a[0],s.a[1]);ctx.lineTo(s.b[0],s.b[1]);ctx.stroke()}
   else if(it.e){const[x,y,z]=it.e.p,d=(z/S+1)/2,r=2+d*3.2;const g=ctx.createRadialGradient(x,y,0,x,y,r*4);g.addColorStop(0,'rgba(255,255,255,'+(.5+d*.5)+')');g.addColorStop(.3,'rgba('+c+','+(.35+d*.4)+')');g.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*4,0,7);ctx.fill()}
   else{const R=S*(.2+amp*.04),g=ctx.createRadialGradient(W/2-R*.35,H/2-R*.35,R*.05,W/2,H/2,R);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.35,'rgba('+c+',.95)');g.addColorStop(1,'rgba('+c+',.25)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(W/2,H/2,R,0,7);ctx.fill();
    const g2=ctx.createRadialGradient(W/2,H/2,R*.8,W/2,H/2,R*2.2);g2.addColorStop(0,'rgba('+c+',.35)');g2.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=g2;ctx.beginPath();ctx.arc(W/2,H/2,R*2.2,0,7);ctx.fill()}}}
 requestAnimationFrame(frame);
 return{set(s){state=STATE[s]?s:'idle'},get(){return state}}};
})();
