/* KAPTORIX'in piksel atomu. Konuşurken hızlanır, düşünürken sararır. */
window.ORB=function(cv){const q=cv.getContext('2d'),N=36;cv.width=cv.height=N;let s='idle',a=0,v=1,son=0,ist=0,gor=false;const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,RK={idle:['#4ff0e6','#1f8f98'],thinking:['#ffd24a','#a8791f'],speaking:['#9ffcf5','#2fc3cf']},H={idle:1,thinking:2.4,speaking:3.2};
 const ciz=()=>{const[k,z]=RK[s]||RK.idle;q.clearRect(0,0,N,N);for(let h=0;h<3;h++){const t=h*1.047+a*.12;for(let i=0;i<44;i++){const u=i/44*6.283,x=Math.cos(u)*16,y=Math.sin(u)*5.5;q.fillStyle=z;q.fillRect(Math.round(18+x*Math.cos(t)-y*Math.sin(t)),Math.round(18+x*Math.sin(t)+y*Math.cos(t)),1,1)}const u=a*(1+h*.2)+h*2,x=Math.cos(u)*16,y=Math.sin(u)*5.5;q.fillStyle='#fff';q.fillRect(Math.round(17.500+x*Math.cos(t)-y*Math.sin(t)),Math.round(17.500+x*Math.sin(t)+y*Math.cos(t)),2,2)}
  const r=s==='speaking'&&Math.sin(a*4)>0?5:4;q.fillStyle=k;q.fillRect(19-r,20-r,r*2-2,r*2-4);q.fillRect(20-r,19-r,r*2-4,r*2-2);q.fillStyle='#fff';q.fillRect(16,16,3,3)};
 const f=n=>{ist=0;const d=Math.min(.05,(n-son)/1000);son=n;v+=((H[s]||1)-v)*.08;a+=d*v;ciz();if(gor)ist=requestAnimationFrame(f)};
 ciz();if(!RM)new IntersectionObserver(e=>{gor=e[0].isIntersecting;if(gor&&!ist){son=performance.now();ist=requestAnimationFrame(f)}}).observe(cv);
 return{set(x){s=x;if(RM)ciz()}}};
