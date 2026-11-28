/* Mahalle Arena — küçük satranç motoru: yasal hamleler, şah/mat, 2 katlı arama */
(function(){
const MA=window.MA=window.MA||{};
const V={P:1,N:3,B:3.2,R:5,Q:9,K:0};
const TR={K:'Ş',Q:'V',R:'K',B:'F',N:'A',P:''};
const KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
const KG=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const RK=KG.slice(0,4),BS=KG.slice(4);
const on=(r,f)=>r>=0&&r<8&&f>=0&&f<8;
function init(){const b=new Array(64).fill(null),back='RNBQKBNR';for(let i=0;i<8;i++){b[i]='w'+back[i];b[8+i]='wP';b[48+i]='bP';b[56+i]='b'+back[i]}return b}
const sq=i=>'abcdefgh'[i%8]+((i>>3)+1);
function attacked(b,i,by){const f=i%8,r=i>>3;
 const pr=r+(by==='w'?-1:1);for(const df of[-1,1])if(on(pr,f+df)&&b[pr*8+f+df]===by+'P')return true;
 for(const[dr,df]of KN)if(on(r+dr,f+df)&&b[(r+dr)*8+f+df]===by+'N')return true;
 for(const[dr,df]of KG){let rr=r+dr,ff=f+df,st=1;while(on(rr,ff)){const p=b[rr*8+ff];if(p){if(p[0]===by){const t=p[1],dg=dr&&df;if(t==='Q'||(t==='R'&&!dg)||(t==='B'&&dg)||(t==='K'&&st===1))return true}break}rr+=dr;ff+=df;st++}}
 return false}
function pseudo(b,c){const out=[];
 for(let i=0;i<64;i++){const p=b[i];if(!p||p[0]!==c)continue;const t=p[1],f=i%8,r=i>>3;
  const add=j=>{const q=b[j];if(q&&q[0]===c)return false;out.push({f:i,t:j,p,cap:q,promo:t==='P'&&((j>>3)===7||(j>>3)===0)});return !q};
  if(t==='P'){const d=c==='w'?1:-1,r1=r+d;if(!on(r1,f))continue;
   if(!b[r1*8+f]){out.push({f:i,t:r1*8+f,p,cap:null,promo:r1===7||r1===0});if(r===(c==='w'?1:6)&&!b[(r+2*d)*8+f])out.push({f:i,t:(r+2*d)*8+f,p,cap:null})}
   for(const df of[-1,1]){if(!on(r1,f+df))continue;const q=b[r1*8+f+df];if(q&&q[0]!==c)out.push({f:i,t:r1*8+f+df,p,cap:q,promo:r1===7||r1===0})}}
  else if(t==='N'||t==='K'){for(const[dr,df]of t==='N'?KN:KG)if(on(r+dr,f+df))add((r+dr)*8+f+df)}
  else for(const[dr,df]of t==='R'?RK:t==='B'?BS:KG){let rr=r+dr,ff=f+df;while(on(rr,ff)){if(!add(rr*8+ff))break;rr+=dr;ff+=df}}}
 return out}
function apply(b,m){const n=b.slice();n[m.t]=m.promo?m.p[0]+'Q':m.p;n[m.f]=null;return n}
function inCheck(b,c){const k=b.indexOf(c+'K');return k<0||attacked(b,k,c==='w'?'b':'w')}
function legal(b,c){return pseudo(b,c).filter(m=>!inCheck(apply(b,m),c))}
function material(b,c){let s=0;for(const p of b)if(p)s+=(p[0]===c?1:-1)*V[p[1]];return s}
/* skill 0: acemi, 1: orta, 2: usta */
function choose(b,c,skill){const ms=legal(b,c);if(!ms.length)return null;const o=c==='w'?'b':'w',noise=[2.4,.9,.3][skill]??.9;
 let best=null,bs=-1e9;
 for(const m of ms){const n=apply(b,m);let s;
  if(skill>0){const rep=legal(n,o);if(!rep.length)s=inCheck(n,o)?1000:-3;else{s=1e9;for(const r of rep){const v=material(apply(n,r),c);if(v<s)s=v}}}
  else s=material(n,c);
  if(inCheck(n,o))s+=.25;const ff=m.t%8,rr=m.t>>3;s+=(3.5-Math.abs(3.5-ff))*.04+(3.5-Math.abs(3.5-rr))*.04;
  if(m.p[1]==='K')s-=.2;s+=Math.random()*noise;
  if(s>bs){bs=s;best=m}}
 return best}
function san(b,m){const t=m.p[1];let s=TR[t];if(t==='P'&&m.cap)s='abcdefgh'[m.f%8];if(m.cap)s+='x';s+=sq(m.t);if(m.promo)s+='=V';
 const n=apply(b,m),o=m.p[0]==='w'?'b':'w';if(inCheck(n,o))s+=legal(n,o).length?'+':'#';return s}
MA.chess={init,legal,apply,inCheck,choose,san,sq,V};
})();
