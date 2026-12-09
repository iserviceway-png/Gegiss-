
(function(){
const P=[];for(let n=2;P.length<64;n++)if(P.every(p=>n%p))P.push(n);
const K=P.map(p=>Math.floor((Math.cbrt(p)%1)*4294967296)),H0=P.slice(0,8).map(p=>Math.floor((Math.sqrt(p)%1)*4294967296));
const rr=(x,n)=>(x>>>n)|(x<<(32-n));
function sha256(bytes){const l=bytes.length,a=bytes.slice();a.push(0x80);while(a.length%64!==56)a.push(0);[Math.floor(l*8/4294967296),(l*8)>>>0].forEach(v=>{for(let i=3;i>=0;i--)a.push((v>>>(i*8))&255)});
const H=H0.map(x=>x|0),w=new Array(64);
for(let o=0;o<a.length;o+=64){for(let i=0;i<16;i++)w[i]=a[o+4*i]<<24|a[o+4*i+1]<<16|a[o+4*i+2]<<8|a[o+4*i+3];
for(let i=16;i<64;i++){const s0=rr(w[i-15],7)^rr(w[i-15],18)^(w[i-15]>>>3),s1=rr(w[i-2],17)^rr(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)|0}
let [A,B,C,D,E,F,G,Hh]=H;
for(let i=0;i<64;i++){const S1=rr(E,6)^rr(E,11)^rr(E,25),ch=(E&F)^(~E&G),t1=(Hh+S1+ch+(K[i]|0)+w[i])|0,S0=rr(A,2)^rr(A,13)^rr(A,22),mj=(A&B)^(A&C)^(B&C),t2=(S0+mj)|0;Hh=G;G=F;F=E;E=(D+t1)|0;D=C;C=B;B=A;A=(t1+t2)|0}
[A,B,C,D,E,F,G,Hh].forEach((v,i)=>H[i]=(H[i]+v)|0)}
const out=[];H.forEach(v=>{for(let i=3;i>=0;i--)out.push((v>>>(i*8))&255)});return out}
const u8=s=>[...new TextEncoder().encode(s)],hex=b=>b.map(x=>x.toString(16).padStart(2,'0')).join('');
function hmac(key,msg){let k=u8(key);if(k.length>64)k=sha256(k);while(k.length<64)k.push(0);return hex(sha256(k.map(x=>x^0x5c).concat(sha256(k.map(x=>x^0x36).concat(u8(msg))))))}
const ECC=[10,16,26,18,24,16,18,22,22,26],NB=[1,1,2,2,2,4,4,4,5,5];
const raw=v=>{let n=(16*v+128)*v+64;if(v>=2){const a=Math.floor(v/7)+2;n-=(25*a-10)*a-55;if(v>=7)n-=36}return n};
const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
function rs(data,deg){const d=Array(deg).fill(0);d[deg-1]=1;let r=1;for(let i=0;i<deg;i++){for(let j=0;j<deg;j++){d[j]=mul(d[j],r);if(j+1<deg)d[j]^=d[j+1]}r=mul(r,2)}const res=Array(deg).fill(0);for(const b of data){const f=b^res.shift();res.push(0);d.forEach((c,i)=>res[i]^=mul(c,f))}return res}
function make(text){const bytes=u8(text);let ver=1;
for(;ver<=10;ver++){const cap=Math.floor(raw(ver)/8)-ECC[ver-1]*NB[ver-1];if(Math.ceil((4+(ver<10?8:16)+bytes.length*8)/8)<=cap)break}
if(ver>10)throw Error('trop long');const size=ver*4+17,cap=Math.floor(raw(ver)/8)-ECC[ver-1]*NB[ver-1],bits=[],put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
put(4,4);put(bytes.length,ver<10?8:16);bytes.forEach(b=>put(b,8));put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);for(let p=0xEC;bits.length<cap*8;p^=0xEC^0x11)put(p,8);
const data=[];for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=b<<1|bits[i+j];data.push(b)}
const nb=NB[ver-1],el=ECC[ver-1],rc=Math.floor(raw(ver)/8),ns=nb-rc%nb,sl=Math.floor(rc/nb),blocks=[];
for(let i=0,k=0;i<nb;i++){const dl=sl-el+(i<ns?0:1),d=data.slice(k,k+dl);k+=dl;const e=rs(d,el);if(i<ns)d.push(0);blocks.push(d.concat(e))}
const all=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-el||j>=ns)all.push(b[i])});
const m=Array.from({length:size},()=>Array(size).fill(false)),f=Array.from({length:size},()=>Array(size).fill(false)),set=(x,y,d)=>{m[y][x]=d;f[y][x]=true};
for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
const fp=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<size&&y>=0&&y<size)set(x,y,d!==2&&d!==4)}};fp(3,3);fp(size-4,3);fp(3,size-4);
const na=ver===1?0:Math.floor(ver/7)+2,pos=[];if(ver>1){const step=Math.ceil((ver*4+4)/(na*2-2))*2;pos.push(6);for(let p=size-7;pos.length<na;p-=step)pos.splice(1,0,p)}
for(let i=0;i<na;i++)for(let j=0;j<na;j++){if((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0))continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(pos[i]+dx,pos[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}
const fmt=mk=>{const d=mk;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412,g=i=>((b>>>i)&1)!==0;
for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
for(let i=0;i<8;i++)set(size-1-i,8,g(i));for(let i=8;i<15;i++)set(8,size-15+i,g(i));set(8,size-8,true)};
fmt(0);
if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(ver<<12)|r;for(let i=0;i<18;i++){const bt=((b>>>i)&1)!==0,a=size-11+i%3,c=Math.floor(i/3);set(a,c,bt);set(c,a,bt)}}
let i=0;for(let right=size-1;right>=1;right-=2){if(right===6)right=5;for(let v=0;v<size;v++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?size-1-v:v;if(!f[y][x]&&i<all.length*8){m[y][x]=((all[i>>>3]>>>(7-(i&7)))&1)!==0;i++}}}
const MS=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
const ap=k=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!f[y][x]&&MS[k](x,y))m[y][x]=!m[y][x]};
const pen=()=>{let p=0;const L=[];for(let y=0;y<size;y++)L.push(m[y].map(Number).join(''));for(let x=0;x<size;x++){let s='';for(let y=0;y<size;y++)s+=+m[y][x];L.push(s)}
L.forEach(s=>{(s.match(/0{5,}|1{5,}/g)||[]).forEach(t=>p+=t.length-2);p+=40*((s.match(/(?=10111010000|00001011101)/g)||[]).length)});
for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){const c=m[y][x];if(c===m[y][x+1]&&c===m[y+1][x]&&c===m[y+1][x+1])p+=3}
let d=0;m.forEach(r=>r.forEach(c=>d+=c));return p+Math.floor(Math.abs(d*20-size*size*10)/(size*size))*10};
let best=0,bp=1e9;for(let k=0;k<8;k++){ap(k);fmt(k);const p=pen();if(p<bp){bp=p;best=k}ap(k)}
ap(best);fmt(best);return{size,m}}
function svg(text,px){const q=make(text),n=q.size+8;let d='';q.m.forEach((r,y)=>r.forEach((c,x)=>{if(c)d+=`M${x+4} ${y+4}h1v1h-1z`}));
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${px||220}" height="${px||220}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`}
window.gQR={make,svg,hmac,sha256};
})();

