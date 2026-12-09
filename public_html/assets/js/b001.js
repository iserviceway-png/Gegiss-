
/* MAJ 02/12-H : lecteur QR intégré (Chrome/Edge du PC n'ont pas BarcodeDetector) */
/* GEGISS 02/12-H : lecteur QR intégré (polyfill de BarcodeDetector pour Chrome/Edge/Firefox sur ordinateur). Aucun envoi réseau, aucune bibliothèque externe. */
(function(){
if('BarcodeDetector' in window)return;
const GE=new Uint8Array(512),GL=new Uint8Array(256);{let x=1;for(let i=0;i<255;i++){GE[i]=x;GL[x]=i;x<<=1;if(x&256)x^=0x11d}for(let i=255;i<512;i++)GE[i]=GE[i-255]}
const gm=(a,b)=>a&&b?GE[GL[a]+GL[b]]:0,gd=(a,b)=>a?GE[GL[a]+255-GL[b]]:0;
function rsDecode(cw,n){const S=[];let bad=0;for(let i=0;i<n;i++){let s=0;const a=GE[i];for(let j=0;j<cw.length;j++)s=gm(s,a)^cw[j];S.push(s);if(s)bad=1}
 if(!bad)return cw;
 let C=[1],B=[1],L=0,m=1,b=1;
 for(let k=0;k<n;k++){let d=S[k];for(let i=1;i<=L;i++)d^=gm(C[i]||0,S[k-i]);
  if(d===0){m++;continue}
  const T=C.slice(),coef=gd(d,b);while(C.length<m+B.length)C.push(0);for(let i=0;i<B.length;i++)C[i+m]^=gm(coef,B[i]);
  if(2*L<=k){L=k+1-L;B=T;b=d;m=1}else m++}
 if(L*2>n)return null;
 const len=cw.length,pos=[];
 for(let k=0;k<len;k++){let v=0;for(let i=0;i<C.length;i++)if(C[i])v^=gm(C[i],GE[(((255-k)%255)*i)%255]);if(v===0)pos.push(k)}
 if(pos.length!==L)return null;
 const out=cw.slice();
 for(const k of pos){const xi=(255-k)%255;let om=0;for(let j=0;j<L;j++){let o=0;for(let i=0;i<=j;i++)o^=gm(S[i],C[j-i]||0);om^=gm(o,GE[(xi*j)%255])}
  let lp=0;for(let i=1;i<C.length;i+=2)if(C[i])lp^=gm(C[i],GE[(xi*(i-1))%255]);
  if(!lp)return null;out[len-1-k]^=gm(GE[k%255],gd(om,lp))}
 for(let i=0;i<n;i++){let s=0;const a=GE[i];for(let j=0;j<out.length;j++)s=gm(s,a)^out[j];if(s)return null}
 return out}
const ECC=[[],[-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],[-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],[-1,17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30],[-1,13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30,28,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30]];
const NBL=[[],[-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],[-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49],[-1,1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81],[-1,1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20,23,23,25,27,29,34,34,35,38,40,43,45,48,51,53,56,59,62,65,68]];
/* niveau de correction : bits de format 0=M(2) 1=L(1) 2=H(3) 3=Q(4) -> indice des tables ci-dessus */
const LV=[2,1,3,4];
function alignPos(v){if(v===1)return[];const n=Math.floor(v/7)+2,size=v*4+17,step=v===32?26:Math.ceil((v*4+4)/(n*2-2))*2,r=[6];for(let p=size-7;r.length<n;p-=step)r.splice(1,0,p);return r}
function funcMap(v){const size=v*4+17,f=[];for(let i=0;i<size;i++)f.push(new Uint8Array(size));
 const set=(x,y)=>{if(x>=0&&y>=0&&x<size&&y<size)f[y][x]=1};
 for(let i=0;i<size;i++){set(6,i);set(i,6)}
 for(const [cx,cy] of [[3,3],[size-4,3],[3,size-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)set(cx+dx,cy+dy);
 const ap=alignPos(v),l=ap.length-1;ap.forEach((a,i)=>ap.forEach((b,j)=>{if((i===0&&j===0)||(i===0&&j===l)||(i===l&&j===0))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,b+dy)}));
 for(let i=0;i<9;i++){set(8,i);set(i,8)}for(let i=0;i<8;i++){set(size-1-i,8);set(8,size-1-i)}
 if(v>=7)for(let i=0;i<6;i++)for(let j=0;j<3;j++){set(size-11+j,i);set(i,size-11+j)}
 return f}
function bch(d){let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>9)*0x537);return(d<<10|r)&0x7fff}
const FMT=[];for(let d=0;d<32;d++)FMT.push(bch(d)^0x5412);
const pc=x=>{let c=0;while(x){c+=x&1;x>>=1}return c};
function readFormat(g,size){let a=0;for(let i=0;i<=5;i++)a|=g(8,i)<<i;a|=g(8,7)<<6;a|=g(8,8)<<7;a|=g(7,8)<<8;for(let i=9;i<15;i++)a|=g(14-i,8)<<i;
 let b=0;for(let i=0;i<8;i++)b|=g(size-1-i,8)<<i;for(let i=8;i<15;i++)b|=g(8,size-15+i)<<i;
 let best=-1,bd=99;for(let d=0;d<32;d++){const x=Math.min(pc(FMT[d]^a),pc(FMT[d]^b));if(x<bd){bd=x;best=d}}return bd<=3?best:-1}
const MASK=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
function decodeMatrix(g,size){const v=(size-17)/4;if(v<1||v>40||(size-17)%4)return null;
 const fm=readFormat(g,size);if(fm<0)return null;const ecl=LV[fm>>3],mask=MASK[fm&7],fn=funcMap(v),bits=[];
 for(let right=size-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?size-1-vert:vert;if(!fn[y][x])bits.push(g(x,y)^(mask(x,y)?1:0))}}
 const raw=Math.floor(bits.length/8),bytes=[];for(let i=0;i<raw;i++){let b=0;for(let k=0;k<8;k++)b=b<<1|bits[i*8+k];bytes.push(b)}
 const el=ECC[ecl][v],nb=NBL[ecl][v],ns=nb-raw%nb,sl=Math.floor(raw/nb),blocks=[];for(let j=0;j<nb;j++)blocks.push(new Array(sl+1).fill(0));
 let k=0;for(let i=0;i<=sl;i++)for(let j=0;j<nb;j++){if(i!==sl-el||j>=ns)blocks[j][i]=bytes[k++]}
 const data=[];
 for(let j=0;j<nb;j++){let blk=blocks[j];if(j<ns)blk=blk.slice(0,sl-el).concat(blk.slice(sl-el+1));else blk=blk.slice();
  const dl=blk.length-el,r=rsDecode(blk,el);if(!r)return null;for(let i=0;i<dl;i++)data.push(r[i])}
 /* flux de données */
 let p=0;const rd=n=>{let x=0;for(let i=0;i<n;i++){const by=data[p>>3];if(by===undefined)throw 0;x=x<<1|((by>>(7-(p&7)))&1);p++}return x};
 const AL='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';let out=[];
 try{while(p+4<=data.length*8){const m=rd(4);if(m===0)break;
  if(m===7){const e=rd(8);if(e&128)rd(8);continue}
  if(m===1){let n=rd(v<10?10:v<27?12:14),s='';while(n>=3){s+=String(rd(10)).padStart(3,'0');n-=3}if(n===2)s+=String(rd(7)).padStart(2,'0');else if(n===1)s+=String(rd(4));out.push(...[...s].map(c=>c.charCodeAt(0)))}
  else if(m===2){let n=rd(v<10?9:v<27?11:13),s='';while(n>=2){const x=rd(11);s+=AL[Math.floor(x/45)]+AL[x%45];n-=2}if(n===1)s+=AL[rd(6)];out.push(...[...s].map(c=>c.charCodeAt(0)))}
  else if(m===4){let n=rd(v<10?8:16);while(n--)out.push(rd(8))}
  else return null}}catch(e){}
 try{return new TextDecoder('utf-8').decode(new Uint8Array(out))}catch(e){return String.fromCharCode(...out)}}
/* ---------- image : binarisation locale ---------- */
function binarize(img,w,h,inv){const g=new Float32Array(w*h);for(let i=0;i<w*h;i++)g[i]=img[4*i]*0.299+img[4*i+1]*0.587+img[4*i+2]*0.114;
 const I=new Float64Array((w+1)*(h+1));for(let y=0;y<h;y++){let r=0;for(let x=0;x<w;x++){r+=g[y*w+x];I[(y+1)*(w+1)+x+1]=I[y*(w+1)+x+1]+r}}
 const R=Math.max(8,Math.round(Math.max(w,h)/16)),b=new Uint8Array(w*h);
 for(let y=0;y<h;y++){const y0=Math.max(0,y-R),y1=Math.min(h,y+R+1);for(let x=0;x<w;x++){const x0=Math.max(0,x-R),x1=Math.min(w,x+R+1),n=(x1-x0)*(y1-y0),s=I[y1*(w+1)+x1]-I[y0*(w+1)+x1]-I[y1*(w+1)+x0]+I[y0*(w+1)+x0],m=s/n;
  const dark=g[y*w+x]<m*0.9-4;b[y*w+x]=(inv?!dark:dark)?1:0}}
 return b}
/* ---------- repères (finders) ---------- */
function runsOk(r){const t=r[0]+r[1]+r[2]+r[3]+r[4];if(t<7)return 0;const u=t/7,tol=u*0.6;return Math.abs(r[0]-u)<tol&&Math.abs(r[1]-u)<tol&&Math.abs(r[2]-3*u)<3*tol&&Math.abs(r[3]-u)<tol&&Math.abs(r[4]-u)<tol?u:0}
function cross(b,w,h,x,y,dx,dy){const at=(i)=>{const xx=x+dx*i,yy=y+dy*i;return xx<0||yy<0||xx>=w||yy>=h?-1:b[yy*w+xx]};
 const r=[0,0,0,0,0];let i=0,fw=0,bk=0;
 if(at(0)!==1)return null;
 while(at(i)===1){fw++;i++}if(at(i)<0)return null;while(at(i)===0){r[3]++;i++}if(at(i)<0)return null;while(at(i)===1){r[4]++;i++}
 i=-1;while(at(i)===1){bk++;i--}if(at(i)<0)return null;while(at(i)===0){r[1]++;i--}if(at(i)<0)return null;while(at(i)===1){r[0]++;i--}
 r[2]=fw+bk;const u=runsOk(r);if(!u)return null;return{u,c:(fw-1-bk)/2}}
function finders(b,w,h){const C=[];
 for(let y=0;y<h;y++){const rl=[];let cur=b[y*w],n=1;for(let x=1;x<=w;x++){const v=x<w?b[y*w+x]:-1;if(v===cur){n++;continue}rl.push([cur,n,x]);cur=v;n=1}
  for(let i=0;i+4<rl.length;i++){if(rl[i][0]!==1)continue;const r=[rl[i][1],rl[i+1][1],rl[i+2][1],rl[i+3][1],rl[i+4][1]];const u=runsOk(r);if(!u)continue;
   const cx=Math.round(rl[i+2][2]-rl[i+2][1]/2-0.5),v=cross(b,w,h,cx,y,0,1);if(!v)continue;const ny=Math.round(y+v.c),hh=cross(b,w,h,cx,ny,1,0);if(!hh)continue;
   const px=cx+hh.c,py=y+v.c,us=(u+v.u+hh.u)/3;let f=C.find(c=>Math.abs(c.x-px)<us*2&&Math.abs(c.y-py)<us*2&&Math.abs(c.u-us)<us*0.6);
   if(f){f.x=(f.x*f.n+px)/(f.n+1);f.y=(f.y*f.n+py)/(f.n+1);f.u=(f.u*f.n+us)/(f.n+1);f.n++}else C.push({x:px,y:py,u:us,n:1})}}
 return C.filter(c=>c.n>=2).sort((a,b)=>b.n-a.n).slice(0,14)}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function triples(C){const out=[];for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++)for(let k=j+1;k<C.length;k++){const P=[C[i],C[j],C[k]];
  const us=P.map(p=>p.u),ur=Math.max(...us)/Math.min(...us);if(ur>1.7)continue;
  const d=[dist(P[1],P[2]),dist(P[0],P[2]),dist(P[0],P[1])];let h=0;for(let m=1;m<3;m++)if(d[m]>d[h])h=m;
  const o=[0,1,2].filter(m=>m!==h),a=d[o[0]],bq=d[o[1]];if(Math.abs(a-bq)/Math.max(a,bq)>0.25)continue;if(Math.abs(d[h]/Math.hypot(a,bq)-1)>0.2)continue;
  const tl=P[h],A=P[o[0]],B=P[o[1]],cr=(A.x-tl.x)*(B.y-tl.y)-(A.y-tl.y)*(B.x-tl.x);
  out.push({tl,tr:cr>0?A:B,bl:cr>0?B:A,score:P[0].n+P[1].n+P[2].n})}
 return out.sort((a,b)=>b.score-a.score)}
/* ---------- homographie ---------- */
function homog(s,d){const A=[];for(let i=0;i<4;i++){const[x,y]=s[i],[X,Y]=d[i];A.push([x,y,1,0,0,0,-X*x,-X*y,X]);A.push([0,0,0,x,y,1,-Y*x,-Y*y,Y])}
 for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];if(Math.abs(A[c][c])<1e-12)return null;
  for(let r=0;r<8;r++){if(r===c)continue;const f=A[r][c]/A[c][c];for(let k=c;k<9;k++)A[r][k]-=f*A[c][k]}}
 const h=[];for(let i=0;i<8;i++)h.push(A[i][8]/A[i][i]);return h}
const ap=(h,u,v)=>{const z=h[6]*u+h[7]*v+1;return[(h[0]*u+h[1]*v+h[2])/z,(h[3]*u+h[4]*v+h[5])/z]};
function tryTriple(b,w,h,T,dimAdj){const{tl,tr,bl}=T,u=(tl.u+tr.u+bl.u)/3;
 let dim=Math.round((dist(tl,tr)+dist(tl,bl))/2/u)+7;const r=((dim%4)+4)%4;if(r===0)dim++;else if(r===2)dim--;else if(r===3)dim+=2;dim+=dimAdj;if(dim<21||dim>177)return null;
 const ver=(dim-17)/4,ex=[(tr.x-tl.x)/(dim-7),(tr.y-tl.y)/(dim-7)],ey=[(bl.x-tl.x)/(dim-7),(bl.y-tl.y)/(dim-7)];
 const pred=(uu,vv)=>({x:tl.x+(uu-3.5)*ex[0]+(vv-3.5)*ey[0],y:tl.y+(uu-3.5)*ex[1]+(vv-3.5)*ey[1]});
 let brx=pred(dim-3.5,dim-3.5),bu=dim-3.5,bv=dim-3.5;
 if(ver>=2){const q=pred(dim-6.5,dim-6.5);let best=-1,sx=0,sy=0,sn=0;const st=0.25,R=Math.min(5,Math.max(2,ver/2+2));
  for(let dy=-R;dy<=R;dy+=st)for(let dx=-R;dx<=R;dx+=st){const cx=q.x+dx*ex[0]+dy*ey[0],cy=q.y+dx*ex[1]+dy*ey[1];let sc=0;
   for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const x=Math.round(cx+i*ex[0]+j*ey[0]),y=Math.round(cy+i*ex[1]+j*ey[1]);if(x<0||y<0||x>=w||y>=h){sc-=1;continue}const m=Math.max(Math.abs(i),Math.abs(j)),want=m===1?0:1;if(b[y*w+x]===want)sc++}
   if(sc>best){best=sc;sx=cx;sy=cy;sn=1}else if(sc===best){sx+=cx;sy+=cy;sn++}}
  if(best>=21){brx={x:sx/sn,y:sy/sn};bu=dim-6.5;bv=dim-6.5}}
 const H=homog([[3.5,3.5],[dim-3.5,3.5],[3.5,dim-3.5],[bu,bv]],[[tl.x,tl.y],[tr.x,tr.y],[bl.x,bl.y],[brx.x,brx.y]]);if(!H)return null;
 const grid=new Uint8Array(dim*dim);for(let y=0;y<dim;y++)for(let x=0;x<dim;x++){let s=0,n=0;
   for(const[ox,oy]of[[0,0],[-.28,0],[.28,0],[0,-.28],[0,.28]]){const[px,py]=ap(H,x+.5+ox,y+.5+oy),xi=Math.round(px),yi=Math.round(py);if(xi>=0&&yi>=0&&xi<w&&yi<h){s+=b[yi*w+xi];n++}}
   if(!n)return null;grid[y*dim+x]=s*2>n?1:0}
 return decodeMatrix((x,y)=>grid[y*dim+x],dim)}
function decodePixels(img,w,h){for(const inv of[false,true]){const b=binarize(img,w,h,inv),C=finders(b,w,h);if(C.length<3)continue;
  for(const T of triples(C).slice(0,6))for(const adj of[0,4,-4]){let r=null;try{r=tryTriple(b,w,h,T,adj)}catch(e){r=null}if(r)return r}}
 return null}
function toPixels(src,maxD){let w,h,cv=document.createElement('canvas');
 if(src&&src.data&&src.width){return{img:src.data,w:src.width,h:src.height}}
 const sw=src.videoWidth||src.naturalWidth||src.width,sh=src.videoHeight||src.naturalHeight||src.height;if(!sw||!sh)return null;
 const k=Math.min(1,maxD/Math.max(sw,sh));w=Math.max(1,Math.round(sw*k));h=Math.max(1,Math.round(sh*k));cv.width=w;cv.height=h;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(src,0,0,w,h);const d=c.getImageData(0,0,w,h);return{img:d.data,w,h}}
class BD{constructor(o){this.formats=(o&&o.formats)||['qr_code']}
 static async getSupportedFormats(){return['qr_code']}
 async detect(src){for(const m of[900,500]){const p=toPixels(src,m);if(!p)return[];const t=decodePixels(p.img,p.w,p.h);if(t)return[{rawValue:t,format:'qr_code',boundingBox:null,cornerPoints:[]}]}return[]}}
window.BarcodeDetector=BD;window.__qrPolyfill=true;window.__qrDecode=decodePixels;
})();

