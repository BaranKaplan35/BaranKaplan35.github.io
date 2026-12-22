/* Portre: Baran yağmur, Kaplan kaplan. Yağmur altında kaplan kapüşonlu Baran, piksel piksel. */
(function(){
const T=document.querySelector('#portre'),c=T.getContext('2d'),RM=matchMedia('(prefers-reduced-motion: reduce)').matches,W=96,H=120,G=104;T.width=W;T.height=H;
const R=(x,y,w,h,k,q=c)=>{q.fillStyle=k;q.fillRect(x|0,y|0,w,h)};
const rast=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const tuval=(w,h,f)=>{const a=document.createElement('canvas');a.width=w;a.height=h;f(a.getContext('2d'));return a};
const sp=(w,h,f,o='#0d0a12')=>tuval(w,h,q=>{f((x,y,a,b,k)=>R(x,y,a,b,k,q),q);const d=q.getImageData(0,0,w,h),s=d.data,dolu=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&s[(y*w+x)*4+3]>0,e=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!dolu(x,y)&&(dolu(x-1,y)||dolu(x+1,y)||dolu(x,y-1)||dolu(x,y+1)))e.push([x,y]);e.forEach(([x,y])=>R(x,y,1,1,o,q))});
const yuv=(p,cx,cy,rx,ry,k)=>{for(let y=Math.ceil(-ry);y<=ry;y++){const u=Math.round(rx*Math.sqrt(Math.max(0,1-(y*y)/(ry*ry))));p(Math.round(cx)-u,Math.round(cy)+y,u*2+1,1,k)}};
const O='#ff8a2e',Od='#d9601a',Oi='#ffb05c',K='#24121a',Kr='#fff0cf',Tn='#f5bf96',Tg='#dd9a72',Sc='#3d2119',Ac='#4ff0e6';

/* ---- Baran, kaplan kapüşonlu (büyük) ---- */
const baran=(goz,el,ky,led)=>sp(74,92,p=>{
 /* kuyruk */p(12,71,10,5,O);p(8,66-ky,5,9+ky,O);p(5,56-ky,5,13,O);p(3,52-ky,5,7,O);p(5,62-ky,5,2,K);p(3,52-ky,5,4,K);p(8,69-ky,5,2,K);
 /* bacak */p(24,72,9,12,'#1f4a5c');p(38,72,9,12,'#1f4a5c');p(24,72,3,12,'#2d6379');p(38,72,3,12,'#2d6379');p(21,83,12,5,Kr);p(38,83,12,5,Kr);p(21,86,12,2,O);p(38,86,12,2,O);
 /* gövde */p(21,47,29,26,O);p(19,50,33,20,O);p(19,50,4,20,Od);p(21,71,29,2,Od);yuv(p,35,60,8,10,Kr);p(19,54,6,2,K);p(19,59,5,2,K);p(19,64,6,2,K);p(46,54,6,2,K);p(47,59,5,2,K);p(46,64,6,2,K);
 /* sağ kol: breadboard tutuyor */p(48,50,7,12,O);p(50,54,5,2,K);p(44,60,11,5,O);p(49,60,2,5,K);p(34,62,22,9,'#f4efe2');p(34,66,22,1,'#d7cfbc');for(let i=0;i<9;i++){p(36+i*2,64,1,1,'#8d8678');p(36+i*2,68,1,1,'#8d8678')}p(39,61,1,4,'#e0473a');p(46,63,1,6,'#3f8fd8');p(50,57,3,5,led?'#ff5b4a':'#7a2a24');if(led)p(50,57,1,2,'#ffd6cf');p(42,66,5,5,Tn);p(42,70,5,1,Tg);
 /* sol kol: el sallıyor */if(el){p(14,44,7,10,O);p(10,38,6,9,O);p(11,42,5,2,K);p(8-(el>1?2:0),31,7,8,Tn);p(7-(el>1?2:0),29,2,4,Tn);p(10-(el>1?2:0),28,2,4,Tn);p(13-(el>1?2:0),30,2,4,Tn)}else{p(13,50,7,14,O);p(13,54,6,2,K);p(13,59,6,2,K);p(13,64,6,5,Tn);p(13,68,6,1,Tg)}
 /* kafa */yuv(p,16,10,7,7,O);yuv(p,54,10,7,7,O);yuv(p,16,11,4,4,Kr);yuv(p,54,11,4,4,Kr);yuv(p,35,27,25,21,O);for(let i=0;i<9;i++)p(11+(i*i/9|0),34+i,4,1,Od);p(22,45,26,2,Od);p(24,8,22,2,Oi);p(21,10,28,1,Oi);
 p(33,6,4,10,K);p(34,16,2,2,K);p(25,7,4,7,K);p(27,14,2,2,K);p(41,7,4,7,K);p(41,14,2,2,K);for(const[y,w]of[[22,7],[28,6],[34,7]]){p(10+(y>30?1:0),y,w,2,K);p(60-w-(y>30?1:0),y,w,2,K)}
 yuv(p,35,30,17,14,Tn);/* saç */p(22,18,26,4,Sc);p(19,21,32,3,Sc);p(18,24,9,3,Sc);p(30,24,6,2,Sc);p(43,24,8,2,Sc);p(18,27,4,4,Sc);p(48,26,4,3,Sc);p(24,18,12,1,'#5d3526');p(26,43,18,1,Tg);
 /* yüz */if(goz){for(const x of[25,40]){p(x,28,5,7,K);p(x,28,2,3,'#fff');p(x+3,33,1,1,'#8a5b4a')}}else for(const x of[25,40]){p(x,32,5,2,K);p(x,31,1,1,K);p(x+4,31,1,1,K)}
 p(21,35,4,2,'#f29a86');p(45,35,4,2,'#f29a86');p(34,34,2,2,Tg);p(30,37,1,1,'#8f3b2a');p(31,38,8,1,'#8f3b2a');p(39,37,1,1,'#8f3b2a');p(33,39,4,1,'#c25a48');
 /* kordon */p(30,47,1,7,Kr);p(40,47,1,6,Kr)});
const B={};const brn=(g,e,k,l)=>B[g+''+e+k+l]||(B[g+''+e+k+l]=baran(g,e,k,l));


const ARKA=(()=>{const a=document.createElement('canvas');a.width=W;a.height=H;const q=a.getContext('2d'),P=(x,y,w,h,k)=>{q.fillStyle=k;q.fillRect(x,y,w,h)};const b=['#0a2836','#0b2f3e','#0d3646','#0f3e4f','#124758','#154f61'];b.forEach((k,i)=>{P(0,i*18,W,18,k);if(i)for(let x=i%2;x<W;x+=2)P(x,i*18-1,1,1,k)});
 const r=rast(7);let x=-2;while(x<W){const w=8+(r()*10|0),h=22+(r()*34|0);P(x,G-h,w,h,'#0a3141');for(let i=x+2;i<x+w-2;i+=3)for(let j=G-h+3;j<G-4;j+=4)if(r()<.12)P(i,j,1,2,r()<.6?'#c98a3c':'#2e7686');x+=w+1}
 x=-4;while(x<W){const w=12+(r()*10|0),h=10+(r()*16|0);P(x,G-h,w,h,'#082733');x+=w}
 P(0,G,W,2,'#2c5360');P(0,G,W,1,'#5f8f99');return a})();
let t=0,son=0,ist=0,gor=false,sal=0;const yag=[...Array(46)].map(()=>[Math.random(),Math.random(),.7+Math.random()*.6]);
function ciz(){c.imageSmoothingEnabled=false;c.drawImage(ARKA,0,0);
 const el=sal>0||t%8<2?((t*5|0)%2?2:1):0,im=brn(t%4.3<.15?0:1,el,(t*1.4|0)%2,t%1.6<.8?1:0);
 c.globalAlpha=.4;R(22,G-1,40,2,'#05141c');c.globalAlpha=1;c.drawImage(im,10,G-90);
 R(0,G+2,W,H-G-2,'#071a26');for(let j=0;j<H-G-2;j++){c.globalAlpha=Math.max(0,.42-j*.03);c.drawImage(T,0,G-1-j*2,W,1,Math.round(Math.sin(j*1.3+t*3)*.6),G+2+j,W,1)}c.globalAlpha=1;
 c.fillStyle='#a9dbe4';yag.forEach(([a,b,v],i)=>{const y=(b*H+t*120*v)%(H+8)-6,x=((a*W*1.2-y*.2)%(W+8)+W+8)%(W+8)-4;c.globalAlpha=i%3?.45:.85;c.fillRect(x|0,y|0,1,v>1?4:3)});c.globalAlpha=1}
function kare(z){ist=0;const n=z/1000,dt=Math.min(.05,n-son);son=n;t+=dt;sal=Math.max(0,sal-dt);ciz();if(gor&&!document.hidden)ist=requestAnimationFrame(kare)}
const uyan=()=>{if(!ist&&!RM)ist=requestAnimationFrame(z=>{son=z/1000;kare(z)})};
T.addEventListener('click',()=>{sal=1.8;if(RM){t+=.5;ciz()}else uyan()});
new IntersectionObserver(e=>{gor=e[0].isIntersecting;if(gor)uyan()}).observe(T);document.addEventListener('visibilitychange',()=>!document.hidden&&uyan());ciz();
window.PORTRE={dene(a){t=a;ciz()},sprite:()=>brn(1,1,0,1).toDataURL()};
})();
