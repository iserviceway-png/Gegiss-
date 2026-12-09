
/* GEGISS — noyau de sécurité (chargé en tout premier) */
(function(){
'use strict';
if(window.__gsec)return;window.__gsec=1;
/* 1. anti-clickjacking : l'application ne s'affiche pas dans le cadre d'un autre site */
try{if(window.top!==window.self){document.documentElement.style.display='none';window.top.location=window.self.location}}catch(e){document.documentElement.style.display='none'}
/* 2. JSON.parse : retire les clés dangereuses (__proto__, constructor, prototype) des données importées / synchronisées */
(function(){const P=JSON.parse,BAD={'__proto__':1,'constructor':1,'prototype':1};
  JSON.parse=function(t,rv){return P.call(JSON,t,function(k,v){if(BAD[k]===1&&Object.prototype.hasOwnProperty.call(BAD,k))return undefined;return rv?rv.call(this,k,v):v})}})();
/* 3. liens dangereux : javascript:, data:text/html, data:image/svg+xml ne sont jamais ouverts par un clic */
document.addEventListener('click',function(e){const a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;
  const u=String(a.getAttribute('href')||'').trim().toLowerCase().replace(/[\u0000- ]/g,'');
  if(/^javascript:/.test(u)||/^data:(text\/html|image\/svg|application\/xhtml)/.test(u)||/^vbscript:/.test(u)){e.preventDefault();e.stopImmediatePropagation();try{alert('⛔ Lien bloqué pour votre sécurité.')}catch(x){}}
  else if(a.target==='_blank'&&!/noopener/.test(a.rel||'')){a.rel=((a.rel||'')+' noopener noreferrer').trim()}
},true);
/* 4. SHA-256 + PBKDF2-HMAC-SHA256 synchrones (mots de passe et codes membres) */
const K=new Int32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const IV=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
const W=new Int32Array(64);
function comp(S,B){ /* S: Int32Array(8) état, B: Int32Array(16) bloc (mots big-endian) → S mis à jour */
  let i,a=S[0],b=S[1],c=S[2],d=S[3],e=S[4],f=S[5],g=S[6],h=S[7],t1,t2,x,y;
  for(i=0;i<16;i++)W[i]=B[i];
  for(i=16;i<64;i++){x=W[i-15];y=W[i-2];W[i]=(W[i-16]+(((x>>>7)|(x<<25))^((x>>>18)|(x<<14))^(x>>>3))+W[i-7]+(((y>>>17)|(y<<15))^((y>>>19)|(y<<13))^(y>>>10)))|0}
  for(i=0;i<64;i++){t1=(h+(((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7)))+((e&f)^(~e&g))+K[i]+W[i])|0;
    t2=((((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10)))+((a&b)^(a&c)^(b&c)))|0;
    h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0}
  S[0]=(S[0]+a)|0;S[1]=(S[1]+b)|0;S[2]=(S[2]+c)|0;S[3]=(S[3]+d)|0;S[4]=(S[4]+e)|0;S[5]=(S[5]+f)|0;S[6]=(S[6]+g)|0;S[7]=(S[7]+h)|0}
function words(bytes,off){const w=new Int32Array(16);for(let i=0;i<16;i++){const j=off+i*4;w[i]=(bytes[j]<<24)|(bytes[j+1]<<16)|(bytes[j+2]<<8)|bytes[j+3]}return w}
function sha(bytes){const S=Int32Array.from(IV),n=bytes.length,tot=((n+9+63)>>6)<<6,p=new Uint8Array(tot);p.set(bytes);p[n]=0x80;const bits=n*8;p[tot-4]=(bits>>>24)&255;p[tot-3]=(bits>>>16)&255;p[tot-2]=(bits>>>8)&255;p[tot-1]=bits&255;p[tot-8]=Math.floor(bits/4294967296)&255;
  for(let o=0;o<tot;o+=64)comp(S,words(p,o));const out=new Uint8Array(32);for(let i=0;i<8;i++){out[i*4]=S[i]>>>24;out[i*4+1]=(S[i]>>>16)&255;out[i*4+2]=(S[i]>>>8)&255;out[i*4+3]=S[i]&255}return out}
const u8=s=>new TextEncoder().encode(s);
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
function pbkdf2(pw,salt,iter){
  let key=u8(pw);if(key.length>64)key=sha(key);
  const ip=new Uint8Array(64).fill(0x36),op=new Uint8Array(64).fill(0x5c);for(let i=0;i<key.length;i++){ip[i]^=key[i];op[i]^=key[i]}
  const ist=Int32Array.from(IV),ost=Int32Array.from(IV);comp(ist,words(ip,0));comp(ost,words(op,0));
  function hm(msgWords){ /* msgWords: Int32Array(16) bloc déjà complété pour un message de 32 octets (+64 de clé) */
    const s=Int32Array.from(ist);comp(s,msgWords);const b=new Int32Array(16);for(let i=0;i<8;i++)b[i]=s[i];b[8]=0x80000000|0;b[15]=(64+32)*8;
    const o=Int32Array.from(ost);comp(o,b);return o}
  /* U1 = HMAC(P, salt || INT(1)) : message de longueur variable → calcul complet */
  const sm=new Uint8Array(salt.length+4);sm.set(salt);sm[salt.length+3]=1;
  const full=new Uint8Array(64+sm.length);full.set(ip);full.set(sm,64);const d1=sha(full);
  const f2=new Uint8Array(96);f2.set(op);f2.set(d1,64);const u1=sha(f2);
  let U=words(u1,0);const T=Int32Array.from(U.subarray(0,8));
  for(let i=1;i<iter;i++){const m=new Int32Array(16);for(let j=0;j<8;j++)m[j]=U[j];m[8]=0x80000000|0;m[15]=(64+32)*8;
    const r=hm(m);for(let j=0;j<8;j++){T[j]^=r[j];U[j]=r[j]}}
  const out=new Uint8Array(32);for(let i=0;i<8;i++){out[i*4]=T[i]>>>24;out[i*4+1]=(T[i]>>>16)&255;out[i*4+2]=(T[i]>>>8)&255;out[i*4+3]=T[i]&255}return out}
const ITER=60000,SALT=u8('GEGISS|pbkdf2|v2|');
const cache=new Map();
window.__gstrong=function(s){s=String(s);let r=cache.get(s);if(r)return r;r='p2$'+hex(pbkdf2(s,SALT,ITER)).slice(0,40);if(cache.size>60)cache.clear();cache.set(s,r);return r};
window.__gsha256=s=>hex(sha(u8(String(s))));
window.__gpbkdf2=(p,s,i)=>hex(pbkdf2(p,u8(s),i));
})();

