
/* ===== V1.17 : apparence (thèmes, mode sombre), navigation (menu du bas, recherche, aide, visite), membres (filtres, photo, carte QR, reçu), rappels, verset, partage WhatsApp, sauvegarde visible, installation, langues. Tout s'ajoute par-dessus V1.16 : rien n'est retiré. ===== */
(function(){
'use strict';
const Z=t=>String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=i=>document.getElementById(i);
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null};
const warn=(t,e)=>{try{console.warn('V1.17 '+t,e)}catch(_){}};
const safe=(fn,tag)=>function(){try{return fn.apply(this,arguments)}catch(e){warn(tag||'',e)}};
const egNow=()=>{try{return curEgl()}catch(e){return ''}};
const ownL=a=>{try{return own(a||[])}catch(e){return Array.isArray(a)?a:[]}};
const isIn=()=>{try{return !!me}catch(e){return false}};
const canN=k=>{try{return typeof canNav==='function'?!!canNav(k):!!can(k)}catch(e){return false}};
const canA=(m,a)=>{try{return !!canAct(m,a)}catch(e){return false}};
const fr=d=>{if(!d)return '—';const p=String(d).slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(d)};
const MOIS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const asciiOf=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\x20-\x7e]/g,'');
const initials=n=>{const p=String(n||'').trim().split(/\s+/).filter(Boolean);return p.length?(p[0][0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase():'👤'};
const hue=n=>{let a=0;for(const c of String(n||''))a=(a*31+c.charCodeAt(0))%360;return a};

/* ---------- Langues : français, kiswahili, lingála (le français sert de repli) ---------- */
const LANGS={fr:'Français',sw:'Kiswahili',ln:'Lingála'};
const T={
 fr:{hello:'Bonjour',welcome:'Bienvenue',thanks:'Merci',bless:'Que Dieu vous bénisse',sabbath:'Bon Sabbat !',home:'Accueil',members:'Membres',finance:'Finance',more:'Plus',search:'Rechercher',help:'Aide',theme:'Thème',mode:'Mode',lang:'Langue',saved:'Enregistré avec succès',install:'Installer l’application',backup:'Sauvegarde',share:'Partager',nothing:'Rien pour le moment',verse:'Verset du jour',week:'Cette semaine',tour:'Visite guidée',menu:'Menu complet',close:'Fermer',offline:'Hors ligne : vos données restent enregistrées sur l’appareil',online:'Connexion rétablie',searchph:'Rechercher un membre, une activité, un bien…',nores:'Aucun résultat',auto:'Auto',light:'Clair',dark:'Sombre',reminders:'Rappels de la semaine',allgood:'Rien d’urgent cette semaine'},
 sw:{hello:'Habari',welcome:'Karibu',thanks:'Asante',bless:'Mungu akubariki',sabbath:'Sabato njema!',home:'Nyumbani',members:'Wanachama',finance:'Fedha',more:'Zaidi',search:'Tafuta',help:'Msaada',theme:'Mwonekano',mode:'Hali',lang:'Lugha',saved:'Imehifadhiwa',install:'Sakinisha programu',backup:'Hifadhi nakala',share:'Shiriki',nothing:'Bado hakuna kitu',verse:'Mstari wa leo',week:'Wiki hii',tour:'Ziara ya mwongozo',menu:'Menyu kamili',close:'Funga',offline:'Nje ya mtandao: data yako imehifadhiwa kwenye kifaa',online:'Mtandao umerudi',searchph:'Tafuta mwanachama, shughuli, mali…',nores:'Hakuna matokeo',auto:'Otomatiki',light:'Nuru',dark:'Giza',reminders:'Vikumbusho vya wiki',allgood:'Hakuna jambo la dharura wiki hii'},
 ln:{hello:'Mbote',welcome:'Boyei malamu',thanks:'Matondi',bless:'Nzambe apambola yo',sabbath:'Sabata malamu!',search:'Luka',lang:'Lokota'}
};
const lang=()=>{const l=LS('egl_v17_lang');return LANGS[l]?l:'fr'};
const t=k=>(T[lang()]&&T[lang()][k])||T.fr[k]||k;

/* ---------- Thèmes et mode sombre ---------- */
const THEMES={
 bleu:{n:'Bleu Sabbat',pri:'#12324a',pri2:'#1f5a7f',acc:'#c8962e'},
 vert:{n:'Vert Éden',pri:'#14532d',pri2:'#2f7d4b',acc:'#d4a017'},
 bordeaux:{n:'Bordeaux',pri:'#6b1d2a',pri2:'#9a3a4a',acc:'#c8962e'},
 violet:{n:'Violet royal',pri:'#33256b',pri2:'#5a45a8',acc:'#e0a526'},
 ardoise:{n:'Ardoise',pri:'#263238',pri2:'#455a64',acc:'#26a69a'}
};
const themeKey=()=>{const k=LS('egl_v17_theme')||(isIn()||true?((typeof db!=='undefined'&&db&&db.set&&db.set.theme)||''):'')||'bleu';return THEMES[k]?k:'bleu'};
const modeKey=()=>{const m=LS('egl_v17_mode');return ['auto','light','dark'].includes(m)?m:'auto'};
const mq=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
function applyLook(){
  try{
    const th=THEMES[themeKey()],r=document.documentElement;
    r.style.setProperty('--pri',th.pri);r.style.setProperty('--pri2',th.pri2);r.style.setProperty('--acc',th.acc);
    const dark=modeKey()==='dark'||(modeKey()==='auto'&&mq&&mq.matches);
    r.dataset.mode=dark?'dark':'light';
    let m=document.querySelector('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m)}
    m.content=dark?'#101418':th.pri;
  }catch(e){warn('look',e)}
}
try{if(mq)(mq.addEventListener?mq.addEventListener('change',applyLook):mq.addListener(applyLook))}catch(e){}
applyLook();

/* ---------- Toast ---------- */
function toast17(msg,kind){
  try{
    let c=G('v17toast');if(!c){c=document.createElement('div');c.id='v17toast';document.body.appendChild(c)}
    const d=document.createElement('div');d.className='v17t '+(kind||'ok');d.textContent=msg;c.appendChild(d);
    setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),350)},2600);
  }catch(e){}
}
window.v17Toast=toast17;

/* ---------- Impression brute (sans en-tête de rapport) ---------- */
function printRaw(html,title,css){
  const w=window.open('','_blank');
  if(!w){alert('Le navigateur a bloqué l’ouverture de la fenêtre d’impression. Autorisez les fenêtres pop-up pour ce site puis réessayez.');return false}
  w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>'+E(title||'GEGISS')+'</title><style>*{box-sizing:border-box}body{margin:0;padding:16px;font:14px/1.45 system-ui,Arial,sans-serif;color:#16252f;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+(css||'')+'</style></head><body>'+html+'</body></html>');
  w.document.close();setTimeout(function(){try{w.focus();w.print()}catch(e){}},450);return true;
}

/* ---------- QR code (bibliothèque MIT de Kazuhiko Arase, intégrée) ---------- */
var __qrm={},__qrc={};function __qreq(n){n=n.replace('./','');if(__qrc[n])return __qrc[n].exports;var m=__qrc[n]={exports:{}};__qrm[n](m,m.exports);return m.exports}
__qrm['QRMode']=function(module,exports){module.exports = {
    MODE_NUMBER :       1 << 0,
    MODE_ALPHA_NUM :    1 << 1,
    MODE_8BIT_BYTE :    1 << 2,
    MODE_KANJI :        1 << 3
};

};
__qrm['QRErrorCorrectLevel']=function(module,exports){module.exports = {
	L : 1,
	M : 0,
	Q : 3,
	H : 2
};


};
__qrm['QRMaskPattern']=function(module,exports){module.exports = {
	PATTERN000 : 0,
	PATTERN001 : 1,
	PATTERN010 : 2,
	PATTERN011 : 3,
	PATTERN100 : 4,
	PATTERN101 : 5,
	PATTERN110 : 6,
	PATTERN111 : 7
};

};
__qrm['QRMath']=function(module,exports){var QRMath = {

	glog : function(n) {
	
		if (n < 1) {
			throw new Error("glog(" + n + ")");
		}
		
		return QRMath.LOG_TABLE[n];
	},
	
	gexp : function(n) {
	
		while (n < 0) {
			n += 255;
		}
	
		while (n >= 256) {
			n -= 255;
		}
	
		return QRMath.EXP_TABLE[n];
	},
	
	EXP_TABLE : new Array(256),
	
	LOG_TABLE : new Array(256)

};
	
for (var i = 0; i < 8; i++) {
	QRMath.EXP_TABLE[i] = 1 << i;
}
for (var i = 8; i < 256; i++) {
	QRMath.EXP_TABLE[i] = QRMath.EXP_TABLE[i - 4]
		^ QRMath.EXP_TABLE[i - 5]
		^ QRMath.EXP_TABLE[i - 6]
		^ QRMath.EXP_TABLE[i - 8];
}
for (var i = 0; i < 255; i++) {
	QRMath.LOG_TABLE[QRMath.EXP_TABLE[i] ] = i;
}

module.exports = QRMath;

};
__qrm['QRPolynomial']=function(module,exports){var QRMath = __qreq('./QRMath');

function QRPolynomial(num, shift) {
	if (num.length === undefined) {
		throw new Error(num.length + "/" + shift);
	}

	var offset = 0;

	while (offset < num.length && num[offset] === 0) {
		offset++;
	}

	this.num = new Array(num.length - offset + shift);
	for (var i = 0; i < num.length - offset; i++) {
		this.num[i] = num[i + offset];
	}
}

QRPolynomial.prototype = {

	get : function(index) {
		return this.num[index];
	},
	
	getLength : function() {
		return this.num.length;
	},
	
	multiply : function(e) {
	
		var num = new Array(this.getLength() + e.getLength() - 1);
	
		for (var i = 0; i < this.getLength(); i++) {
			for (var j = 0; j < e.getLength(); j++) {
				num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i) ) + QRMath.glog(e.get(j) ) );
			}
		}
	
		return new QRPolynomial(num, 0);
	},
	
	mod : function(e) {
	
		if (this.getLength() - e.getLength() < 0) {
			return this;
		}
	
		var ratio = QRMath.glog(this.get(0) ) - QRMath.glog(e.get(0) );
	
		var num = new Array(this.getLength() );
		
		for (var i = 0; i < this.getLength(); i++) {
			num[i] = this.get(i);
		}
		
		for (var x = 0; x < e.getLength(); x++) {
			num[x] ^= QRMath.gexp(QRMath.glog(e.get(x) ) + ratio);
		}

		return new QRPolynomial(num, 0).mod(e);
	}
};

module.exports = QRPolynomial;

};
__qrm['QR8bitByte']=function(module,exports){var QRMode = __qreq('./QRMode');

function QR8bitByte(data) {
	this.mode = QRMode.MODE_8BIT_BYTE;
	this.data = data;
}

QR8bitByte.prototype = {

	getLength : function() {
		return this.data.length;
	},
	
	write : function(buffer) {
		for (var i = 0; i < this.data.length; i++) {

			buffer.put(this.data.charCodeAt(i), 8);
		}
	}
};

module.exports = QR8bitByte;

};
__qrm['QRBitBuffer']=function(module,exports){function QRBitBuffer() {
	this.buffer = [];
	this.length = 0;
}

QRBitBuffer.prototype = {

	get : function(index) {
		var bufIndex = Math.floor(index / 8);
		return ( (this.buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
	},
	
	put : function(num, length) {
		for (var i = 0; i < length; i++) {
			this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
		}
	},
	
	getLengthInBits : function() {
		return this.length;
	},
	
	putBit : function(bit) {
	
		var bufIndex = Math.floor(this.length / 8);
		if (this.buffer.length <= bufIndex) {
			this.buffer.push(0);
		}
	
		if (bit) {
			this.buffer[bufIndex] |= (0x80 >>> (this.length % 8) );
		}
	
		this.length++;
	}
};

module.exports = QRBitBuffer;

};
__qrm['QRRSBlock']=function(module,exports){var QRErrorCorrectLevel = __qreq('./QRErrorCorrectLevel');

function QRRSBlock(totalCount, dataCount) {
	this.totalCount = totalCount;
	this.dataCount  = dataCount;
}

QRRSBlock.RS_BLOCK_TABLE = [





	[1, 26, 19],
	[1, 26, 16],
	[1, 26, 13],
	[1, 26, 9],

	[1, 44, 34],
	[1, 44, 28],
	[1, 44, 22],
	[1, 44, 16],

	[1, 70, 55],
	[1, 70, 44],
	[2, 35, 17],
	[2, 35, 13],

	[1, 100, 80],
	[2, 50, 32],
	[2, 50, 24],
	[4, 25, 9],

	[1, 134, 108],
	[2, 67, 43],
	[2, 33, 15, 2, 34, 16],
	[2, 33, 11, 2, 34, 12],

	[2, 86, 68],
	[4, 43, 27],
	[4, 43, 19],
	[4, 43, 15],

	[2, 98, 78],
	[4, 49, 31],
	[2, 32, 14, 4, 33, 15],
	[4, 39, 13, 1, 40, 14],

	[2, 121, 97],
	[2, 60, 38, 2, 61, 39],
	[4, 40, 18, 2, 41, 19],
	[4, 40, 14, 2, 41, 15],

	[2, 146, 116],
	[3, 58, 36, 2, 59, 37],
	[4, 36, 16, 4, 37, 17],
	[4, 36, 12, 4, 37, 13],

	[2, 86, 68, 2, 87, 69],
	[4, 69, 43, 1, 70, 44],
	[6, 43, 19, 2, 44, 20],
	[6, 43, 15, 2, 44, 16],

	[4, 101, 81],
	[1, 80, 50, 4, 81, 51],
	[4, 50, 22, 4, 51, 23],
	[3, 36, 12, 8, 37, 13],

	[2, 116, 92, 2, 117, 93],
	[6, 58, 36, 2, 59, 37],
	[4, 46, 20, 6, 47, 21],
	[7, 42, 14, 4, 43, 15],

	[4, 133, 107],
	[8, 59, 37, 1, 60, 38],
	[8, 44, 20, 4, 45, 21],
	[12, 33, 11, 4, 34, 12],

	[3, 145, 115, 1, 146, 116],
	[4, 64, 40, 5, 65, 41],
	[11, 36, 16, 5, 37, 17],
	[11, 36, 12, 5, 37, 13],

	[5, 109, 87, 1, 110, 88],
	[5, 65, 41, 5, 66, 42],
	[5, 54, 24, 7, 55, 25],
	[11, 36, 12],

	[5, 122, 98, 1, 123, 99],
	[7, 73, 45, 3, 74, 46],
	[15, 43, 19, 2, 44, 20],
	[3, 45, 15, 13, 46, 16],

	[1, 135, 107, 5, 136, 108],
	[10, 74, 46, 1, 75, 47],
	[1, 50, 22, 15, 51, 23],
	[2, 42, 14, 17, 43, 15],

	[5, 150, 120, 1, 151, 121],
	[9, 69, 43, 4, 70, 44],
	[17, 50, 22, 1, 51, 23],
	[2, 42, 14, 19, 43, 15],

	[3, 141, 113, 4, 142, 114],
	[3, 70, 44, 11, 71, 45],
	[17, 47, 21, 4, 48, 22],
	[9, 39, 13, 16, 40, 14],

	[3, 135, 107, 5, 136, 108],
	[3, 67, 41, 13, 68, 42],
	[15, 54, 24, 5, 55, 25],
	[15, 43, 15, 10, 44, 16],

	[4, 144, 116, 4, 145, 117],
	[17, 68, 42],
	[17, 50, 22, 6, 51, 23],
	[19, 46, 16, 6, 47, 17],

	[2, 139, 111, 7, 140, 112],
	[17, 74, 46],
	[7, 54, 24, 16, 55, 25],
	[34, 37, 13],

	[4, 151, 121, 5, 152, 122],
	[4, 75, 47, 14, 76, 48],
	[11, 54, 24, 14, 55, 25],
	[16, 45, 15, 14, 46, 16],

	[6, 147, 117, 4, 148, 118],
	[6, 73, 45, 14, 74, 46],
	[11, 54, 24, 16, 55, 25],
	[30, 46, 16, 2, 47, 17],

	[8, 132, 106, 4, 133, 107],
	[8, 75, 47, 13, 76, 48],
	[7, 54, 24, 22, 55, 25],
	[22, 45, 15, 13, 46, 16],

	[10, 142, 114, 2, 143, 115],
	[19, 74, 46, 4, 75, 47],
	[28, 50, 22, 6, 51, 23],
	[33, 46, 16, 4, 47, 17],

	[8, 152, 122, 4, 153, 123],
	[22, 73, 45, 3, 74, 46],
	[8, 53, 23, 26, 54, 24],
	[12, 45, 15, 28, 46, 16],

	[3, 147, 117, 10, 148, 118],
	[3, 73, 45, 23, 74, 46],
	[4, 54, 24, 31, 55, 25],
	[11, 45, 15, 31, 46, 16],

	[7, 146, 116, 7, 147, 117],
	[21, 73, 45, 7, 74, 46],
	[1, 53, 23, 37, 54, 24],
	[19, 45, 15, 26, 46, 16],

	[5, 145, 115, 10, 146, 116],
	[19, 75, 47, 10, 76, 48],
	[15, 54, 24, 25, 55, 25],
	[23, 45, 15, 25, 46, 16],

	[13, 145, 115, 3, 146, 116],
	[2, 74, 46, 29, 75, 47],
	[42, 54, 24, 1, 55, 25],
	[23, 45, 15, 28, 46, 16],

	[17, 145, 115],
	[10, 74, 46, 23, 75, 47],
	[10, 54, 24, 35, 55, 25],
	[19, 45, 15, 35, 46, 16],

	[17, 145, 115, 1, 146, 116],
	[14, 74, 46, 21, 75, 47],
	[29, 54, 24, 19, 55, 25],
	[11, 45, 15, 46, 46, 16],

	[13, 145, 115, 6, 146, 116],
	[14, 74, 46, 23, 75, 47],
	[44, 54, 24, 7, 55, 25],
	[59, 46, 16, 1, 47, 17],

	[12, 151, 121, 7, 152, 122],
	[12, 75, 47, 26, 76, 48],
	[39, 54, 24, 14, 55, 25],
	[22, 45, 15, 41, 46, 16],

	[6, 151, 121, 14, 152, 122],
	[6, 75, 47, 34, 76, 48],
	[46, 54, 24, 10, 55, 25],
	[2, 45, 15, 64, 46, 16],

	[17, 152, 122, 4, 153, 123],
	[29, 74, 46, 14, 75, 47],
	[49, 54, 24, 10, 55, 25],
	[24, 45, 15, 46, 46, 16],

	[4, 152, 122, 18, 153, 123],
	[13, 74, 46, 32, 75, 47],
	[48, 54, 24, 14, 55, 25],
	[42, 45, 15, 32, 46, 16],

	[20, 147, 117, 4, 148, 118],
	[40, 75, 47, 7, 76, 48],
	[43, 54, 24, 22, 55, 25],
	[10, 45, 15, 67, 46, 16],

	[19, 148, 118, 6, 149, 119],
	[18, 75, 47, 31, 76, 48],
	[34, 54, 24, 34, 55, 25],
	[20, 45, 15, 61, 46, 16]
];

QRRSBlock.getRSBlocks = function(typeNumber, errorCorrectLevel) {
	
	var rsBlock = QRRSBlock.getRsBlockTable(typeNumber, errorCorrectLevel);
	
	if (rsBlock === undefined) {
		throw new Error("bad rs block @ typeNumber:" + typeNumber + "/errorCorrectLevel:" + errorCorrectLevel);
	}

	var length = rsBlock.length / 3;
	
	var list = [];
	
	for (var i = 0; i < length; i++) {

		var count = rsBlock[i * 3 + 0];
		var totalCount = rsBlock[i * 3 + 1];
		var dataCount  = rsBlock[i * 3 + 2];

		for (var j = 0; j < count; j++) {
			list.push(new QRRSBlock(totalCount, dataCount) );	
		}
	}
	
	return list;
};

QRRSBlock.getRsBlockTable = function(typeNumber, errorCorrectLevel) {

	switch(errorCorrectLevel) {
	case QRErrorCorrectLevel.L :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
	case QRErrorCorrectLevel.M :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
	case QRErrorCorrectLevel.Q :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
	case QRErrorCorrectLevel.H :
		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
	default :
		return undefined;
	}
};

module.exports = QRRSBlock;

};
__qrm['QRUtil']=function(module,exports){var QRMode = __qreq('./QRMode');
var QRPolynomial = __qreq('./QRPolynomial');
var QRMath = __qreq('./QRMath');
var QRMaskPattern = __qreq('./QRMaskPattern');

var QRUtil = {

    PATTERN_POSITION_TABLE : [
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],        
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70],
        [6, 26, 50, 74],
        [6, 30, 54, 78],
        [6, 30, 56, 82],
        [6, 30, 58, 86],
        [6, 34, 62, 90],
        [6, 28, 50, 72, 94],
        [6, 26, 50, 74, 98],
        [6, 30, 54, 78, 102],
        [6, 28, 54, 80, 106],
        [6, 32, 58, 84, 110],
        [6, 30, 58, 86, 114],
        [6, 34, 62, 90, 118],
        [6, 26, 50, 74, 98, 122],
        [6, 30, 54, 78, 102, 126],
        [6, 26, 52, 78, 104, 130],
        [6, 30, 56, 82, 108, 134],
        [6, 34, 60, 86, 112, 138],
        [6, 30, 58, 86, 114, 142],
        [6, 34, 62, 90, 118, 146],
        [6, 30, 54, 78, 102, 126, 150],
        [6, 24, 50, 76, 102, 128, 154],
        [6, 28, 54, 80, 106, 132, 158],
        [6, 32, 58, 84, 110, 136, 162],
        [6, 26, 54, 82, 110, 138, 166],
        [6, 30, 58, 86, 114, 142, 170]
    ],

    G15 : (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
    G18 : (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
    G15_MASK : (1 << 14) | (1 << 12) | (1 << 10)    | (1 << 4) | (1 << 1),

    getBCHTypeInfo : function(data) {
        var d = data << 10;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
            d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) ) );    
        }
        return ( (data << 10) | d) ^ QRUtil.G15_MASK;
    },

    getBCHTypeNumber : function(data) {
        var d = data << 12;
        while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
            d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) ) );    
        }
        return (data << 12) | d;
    },

    getBCHDigit : function(data) {

        var digit = 0;

        while (data !== 0) {
            digit++;
            data >>>= 1;
        }

        return digit;
    },

    getPatternPosition : function(typeNumber) {
        return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
    },

    getMask : function(maskPattern, i, j) {
        
        switch (maskPattern) {
            
        case QRMaskPattern.PATTERN000 : return (i + j) % 2 === 0;
        case QRMaskPattern.PATTERN001 : return i % 2 === 0;
        case QRMaskPattern.PATTERN010 : return j % 3 === 0;
        case QRMaskPattern.PATTERN011 : return (i + j) % 3 === 0;
        case QRMaskPattern.PATTERN100 : return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 === 0;
        case QRMaskPattern.PATTERN101 : return (i * j) % 2 + (i * j) % 3 === 0;
        case QRMaskPattern.PATTERN110 : return ( (i * j) % 2 + (i * j) % 3) % 2 === 0;
        case QRMaskPattern.PATTERN111 : return ( (i * j) % 3 + (i + j) % 2) % 2 === 0;

        default :
            throw new Error("bad maskPattern:" + maskPattern);
        }
    },

    getErrorCorrectPolynomial : function(errorCorrectLength) {

        var a = new QRPolynomial([1], 0);

        for (var i = 0; i < errorCorrectLength; i++) {
            a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0) );
        }

        return a;
    },

    getLengthInBits : function(mode, type) {

        if (1 <= type && type < 10) {


            switch(mode) {
            case QRMode.MODE_NUMBER     : return 10;
            case QRMode.MODE_ALPHA_NUM  : return 9;
            case QRMode.MODE_8BIT_BYTE  : return 8;
            case QRMode.MODE_KANJI      : return 8;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 27) {


            switch(mode) {
            case QRMode.MODE_NUMBER     : return 12;
            case QRMode.MODE_ALPHA_NUM  : return 11;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 10;
            default :
                throw new Error("mode:" + mode);
            }

        } else if (type < 41) {


            switch(mode) {
            case QRMode.MODE_NUMBER     : return 14;
            case QRMode.MODE_ALPHA_NUM  : return 13;
            case QRMode.MODE_8BIT_BYTE  : return 16;
            case QRMode.MODE_KANJI      : return 12;
            default :
                throw new Error("mode:" + mode);
            }

        } else {
            throw new Error("type:" + type);
        }
    },

    getLostPoint : function(qrCode) {
        
        var moduleCount = qrCode.getModuleCount();
        var lostPoint = 0;
        var row = 0; 
        var col = 0;

        
        for (row = 0; row < moduleCount; row++) {

            for (col = 0; col < moduleCount; col++) {

                var sameCount = 0;
                var dark = qrCode.isDark(row, col);

                for (var r = -1; r <= 1; r++) {

                    if (row + r < 0 || moduleCount <= row + r) {
                        continue;
                    }

                    for (var c = -1; c <= 1; c++) {

                        if (col + c < 0 || moduleCount <= col + c) {
                            continue;
                        }

                        if (r === 0 && c === 0) {
                            continue;
                        }

                        if (dark === qrCode.isDark(row + r, col + c) ) {
                            sameCount++;
                        }
                    }
                }

                if (sameCount > 5) {
                    lostPoint += (3 + sameCount - 5);
                }
            }
        }


        for (row = 0; row < moduleCount - 1; row++) {
            for (col = 0; col < moduleCount - 1; col++) {
                var count = 0;
                if (qrCode.isDark(row,     col    ) ) count++;
                if (qrCode.isDark(row + 1, col    ) ) count++;
                if (qrCode.isDark(row,     col + 1) ) count++;
                if (qrCode.isDark(row + 1, col + 1) ) count++;
                if (count === 0 || count === 4) {
                    lostPoint += 3;
                }
            }
        }


        for (row = 0; row < moduleCount; row++) {
            for (col = 0; col < moduleCount - 6; col++) {
                if (qrCode.isDark(row, col) && 
                        !qrCode.isDark(row, col + 1) && 
                         qrCode.isDark(row, col + 2) && 
                         qrCode.isDark(row, col + 3) && 
                         qrCode.isDark(row, col + 4) && 
                        !qrCode.isDark(row, col + 5) && 
                         qrCode.isDark(row, col + 6) ) {
                    lostPoint += 40;
                }
            }
        }

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount - 6; row++) {
                if (qrCode.isDark(row, col) &&
                        !qrCode.isDark(row + 1, col) &&
                         qrCode.isDark(row + 2, col) &&
                         qrCode.isDark(row + 3, col) &&
                         qrCode.isDark(row + 4, col) &&
                        !qrCode.isDark(row + 5, col) &&
                         qrCode.isDark(row + 6, col) ) {
                    lostPoint += 40;
                }
            }
        }

        
        var darkCount = 0;

        for (col = 0; col < moduleCount; col++) {
            for (row = 0; row < moduleCount; row++) {
                if (qrCode.isDark(row, col) ) {
                    darkCount++;
                }
            }
        }
        
        var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
        lostPoint += ratio * 10;

        return lostPoint;       
    }

};

module.exports = QRUtil;

};
__qrm['index']=function(module,exports){

















var QR8bitByte = __qreq('./QR8bitByte');
var QRUtil = __qreq('./QRUtil');
var QRPolynomial = __qreq('./QRPolynomial');
var QRRSBlock = __qreq('./QRRSBlock');
var QRBitBuffer = __qreq('./QRBitBuffer');

function QRCode(typeNumber, errorCorrectLevel) {
	this.typeNumber = typeNumber;
	this.errorCorrectLevel = errorCorrectLevel;
	this.modules = null;
	this.moduleCount = 0;
	this.dataCache = null;
	this.dataList = [];
}

QRCode.prototype = {
	
	addData : function(data) {
		var newData = new QR8bitByte(data);
		this.dataList.push(newData);
		this.dataCache = null;
	},
	
	isDark : function(row, col) {
		if (row < 0 || this.moduleCount <= row || col < 0 || this.moduleCount <= col) {
			throw new Error(row + "," + col);
		}
		return this.modules[row][col];
	},

	getModuleCount : function() {
		return this.moduleCount;
	},
	
	make : function() {

		if (this.typeNumber < 1 ){
			var typeNumber = 1;
			for (typeNumber = 1; typeNumber < 40; typeNumber++) {
				var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, this.errorCorrectLevel);

				var buffer = new QRBitBuffer();
				var totalDataCount = 0;
				for (var i = 0; i < rsBlocks.length; i++) {
					totalDataCount += rsBlocks[i].dataCount;
				}

				for (var x = 0; x < this.dataList.length; x++) {
					var data = this.dataList[x];
					buffer.put(data.mode, 4);
					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
					data.write(buffer);
				}
				if (buffer.getLengthInBits() <= totalDataCount * 8)
					break;
			}
			this.typeNumber = typeNumber;
		}
		this.makeImpl(false, this.getBestMaskPattern() );
	},
	
	makeImpl : function(test, maskPattern) {
		
		this.moduleCount = this.typeNumber * 4 + 17;
		this.modules = new Array(this.moduleCount);
		
		for (var row = 0; row < this.moduleCount; row++) {
			
			this.modules[row] = new Array(this.moduleCount);
			
			for (var col = 0; col < this.moduleCount; col++) {
				this.modules[row][col] = null;//(col + row) % 3;
			}
		}
	
		this.setupPositionProbePattern(0, 0);
		this.setupPositionProbePattern(this.moduleCount - 7, 0);
		this.setupPositionProbePattern(0, this.moduleCount - 7);
		this.setupPositionAdjustPattern();
		this.setupTimingPattern();
		this.setupTypeInfo(test, maskPattern);
		
		if (this.typeNumber >= 7) {
			this.setupTypeNumber(test);
		}
	
		if (this.dataCache === null) {
			this.dataCache = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.dataList);
		}
	
		this.mapData(this.dataCache, maskPattern);
	},

	setupPositionProbePattern : function(row, col)  {
		
		for (var r = -1; r <= 7; r++) {
			
			if (row + r <= -1 || this.moduleCount <= row + r) continue;
			
			for (var c = -1; c <= 7; c++) {
				
				if (col + c <= -1 || this.moduleCount <= col + c) continue;
				
				if ( (0 <= r && r <= 6 && (c === 0 || c === 6) ) || 
                     (0 <= c && c <= 6 && (r === 0 || r === 6) ) || 
                     (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
					this.modules[row + r][col + c] = true;
				} else {
					this.modules[row + r][col + c] = false;
				}
			}		
		}		
	},
	
	getBestMaskPattern : function() {
	
		var minLostPoint = 0;
		var pattern = 0;
	
		for (var i = 0; i < 8; i++) {
			
			this.makeImpl(true, i);
	
			var lostPoint = QRUtil.getLostPoint(this);
	
			if (i === 0 || minLostPoint >  lostPoint) {
				minLostPoint = lostPoint;
				pattern = i;
			}
		}
	
		return pattern;
	},
	
	createMovieClip : function(target_mc, instance_name, depth) {
	
		var qr_mc = target_mc.createEmptyMovieClip(instance_name, depth);
		var cs = 1;
	
		this.make();

		for (var row = 0; row < this.modules.length; row++) {
			
			var y = row * cs;
			
			for (var col = 0; col < this.modules[row].length; col++) {
	
				var x = col * cs;
				var dark = this.modules[row][col];
			
				if (dark) {
					qr_mc.beginFill(0, 100);
					qr_mc.moveTo(x, y);
					qr_mc.lineTo(x + cs, y);
					qr_mc.lineTo(x + cs, y + cs);
					qr_mc.lineTo(x, y + cs);
					qr_mc.endFill();
				}
			}
		}
		
		return qr_mc;
	},

	setupTimingPattern : function() {
		
		for (var r = 8; r < this.moduleCount - 8; r++) {
			if (this.modules[r][6] !== null) {
				continue;
			}
			this.modules[r][6] = (r % 2 === 0);
		}
	
		for (var c = 8; c < this.moduleCount - 8; c++) {
			if (this.modules[6][c] !== null) {
				continue;
			}
			this.modules[6][c] = (c % 2 === 0);
		}
	},
	
	setupPositionAdjustPattern : function() {
	
		var pos = QRUtil.getPatternPosition(this.typeNumber);
		
		for (var i = 0; i < pos.length; i++) {
		
			for (var j = 0; j < pos.length; j++) {
			
				var row = pos[i];
				var col = pos[j];
				
				if (this.modules[row][col] !== null) {
					continue;
				}
				
				for (var r = -2; r <= 2; r++) {
				
					for (var c = -2; c <= 2; c++) {
					
						if (Math.abs(r) === 2 || 
                            Math.abs(c) === 2 ||
                            (r === 0 && c === 0) ) {
							this.modules[row + r][col + c] = true;
						} else {
							this.modules[row + r][col + c] = false;
						}
					}
				}
			}
		}
	},
	
	setupTypeNumber : function(test) {
	
		var bits = QRUtil.getBCHTypeNumber(this.typeNumber);
        var mod;
	
		for (var i = 0; i < 18; i++) {
			mod = (!test && ( (bits >> i) & 1) === 1);
			this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
		}
	
		for (var x = 0; x < 18; x++) {
			mod = (!test && ( (bits >> x) & 1) === 1);
			this.modules[x % 3 + this.moduleCount - 8 - 3][Math.floor(x / 3)] = mod;
		}
	},
	
	setupTypeInfo : function(test, maskPattern) {
	
		var data = (this.errorCorrectLevel << 3) | maskPattern;
		var bits = QRUtil.getBCHTypeInfo(data);
        var mod;

		for (var v = 0; v < 15; v++) {
	
			mod = (!test && ( (bits >> v) & 1) === 1);
	
			if (v < 6) {
				this.modules[v][8] = mod;
			} else if (v < 8) {
				this.modules[v + 1][8] = mod;
			} else {
				this.modules[this.moduleCount - 15 + v][8] = mod;
			}
		}

		for (var h = 0; h < 15; h++) {
	
			mod = (!test && ( (bits >> h) & 1) === 1);
			
			if (h < 8) {
				this.modules[8][this.moduleCount - h - 1] = mod;
			} else if (h < 9) {
				this.modules[8][15 - h - 1 + 1] = mod;
			} else {
				this.modules[8][15 - h - 1] = mod;
			}
		}

		this.modules[this.moduleCount - 8][8] = (!test);
	
	},
	
	mapData : function(data, maskPattern) {
		
		var inc = -1;
		var row = this.moduleCount - 1;
		var bitIndex = 7;
		var byteIndex = 0;
		
		for (var col = this.moduleCount - 1; col > 0; col -= 2) {
	
			if (col === 6) col--;
	
			while (true) {
	
				for (var c = 0; c < 2; c++) {
					
					if (this.modules[row][col - c] === null) {
						
						var dark = false;
	
						if (byteIndex < data.length) {
							dark = ( ( (data[byteIndex] >>> bitIndex) & 1) === 1);
						}
	
						var mask = QRUtil.getMask(maskPattern, row, col - c);
	
						if (mask) {
							dark = !dark;
						}
						
						this.modules[row][col - c] = dark;
						bitIndex--;
	
						if (bitIndex === -1) {
							byteIndex++;
							bitIndex = 7;
						}
					}
				}
								
				row += inc;
	
				if (row < 0 || this.moduleCount <= row) {
					row -= inc;
					inc = -inc;
					break;
				}
			}
		}
		
	}

};

QRCode.PAD0 = 0xEC;
QRCode.PAD1 = 0x11;

QRCode.createData = function(typeNumber, errorCorrectLevel, dataList) {
	
	var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectLevel);
	
	var buffer = new QRBitBuffer();
	
	for (var i = 0; i < dataList.length; i++) {
		var data = dataList[i];
		buffer.put(data.mode, 4);
		buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
		data.write(buffer);
	}

	var totalDataCount = 0;
	for (var x = 0; x < rsBlocks.length; x++) {
		totalDataCount += rsBlocks[x].dataCount;
	}

	if (buffer.getLengthInBits() > totalDataCount * 8) {
		throw new Error("code length overflow. (" + 
            buffer.getLengthInBits() + 
            ">" +  
            totalDataCount * 8 + 
            ")");
	}

	if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
		buffer.put(0, 4);
	}

	while (buffer.getLengthInBits() % 8 !== 0) {
		buffer.putBit(false);
	}

	while (true) {
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD0, 8);
		
		if (buffer.getLengthInBits() >= totalDataCount * 8) {
			break;
		}
		buffer.put(QRCode.PAD1, 8);
	}

	return QRCode.createBytes(buffer, rsBlocks);
};

QRCode.createBytes = function(buffer, rsBlocks) {

	var offset = 0;
	
	var maxDcCount = 0;
	var maxEcCount = 0;
	
	var dcdata = new Array(rsBlocks.length);
	var ecdata = new Array(rsBlocks.length);
	
	for (var r = 0; r < rsBlocks.length; r++) {

		var dcCount = rsBlocks[r].dataCount;
		var ecCount = rsBlocks[r].totalCount - dcCount;

		maxDcCount = Math.max(maxDcCount, dcCount);
		maxEcCount = Math.max(maxEcCount, ecCount);
		
		dcdata[r] = new Array(dcCount);
		
		for (var i = 0; i < dcdata[r].length; i++) {
			dcdata[r][i] = 0xff & buffer.buffer[i + offset];
		}
		offset += dcCount;
		
		var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
		var rawPoly = new QRPolynomial(dcdata[r], rsPoly.getLength() - 1);

		var modPoly = rawPoly.mod(rsPoly);
		ecdata[r] = new Array(rsPoly.getLength() - 1);
		for (var x = 0; x < ecdata[r].length; x++) {
            var modIndex = x + modPoly.getLength() - ecdata[r].length;
			ecdata[r][x] = (modIndex >= 0)? modPoly.get(modIndex) : 0;
		}

	}
	
	var totalCodeCount = 0;
	for (var y = 0; y < rsBlocks.length; y++) {
		totalCodeCount += rsBlocks[y].totalCount;
	}

	var data = new Array(totalCodeCount);
	var index = 0;

	for (var z = 0; z < maxDcCount; z++) {
		for (var s = 0; s < rsBlocks.length; s++) {
			if (z < dcdata[s].length) {
				data[index++] = dcdata[s][z];
			}
		}
	}

	for (var xx = 0; xx < maxEcCount; xx++) {
		for (var t = 0; t < rsBlocks.length; t++) {
			if (xx < ecdata[t].length) {
				data[index++] = ecdata[t][xx];
			}
		}
	}

	return data;

};

module.exports = QRCode;

};
window.__QRCode=__qreq('index');window.__QRLevel=__qreq('QRErrorCorrectLevel');

function qrSvg(text,px){
  try{
    const Q=window.__QRCode,L=window.__QRLevel;if(!Q)return '';
    const q=new Q(-1,L.M);q.addData(asciiOf(text).slice(0,180));q.make();
    const n=q.getModuleCount();let d='';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" width="'+(px||90)+'" height="'+(px||90)+'" shape-rendering="crispEdges"><rect x="-2" y="-2" width="'+(n+4)+'" height="'+(n+4)+'" fill="#fff"/><path d="'+d+'" fill="#000"/></svg>';
  }catch(e){warn('qr',e);return ''}
}
window.v17Qr=qrSvg;

/* ---------- Styles ---------- */
if(!G('v17css')){const s=document.createElement('style');s.id='v17css';s.textContent=`
:root{--pri2:#1f5a7f}
/* thème : les composants V1.15/V1.16 suivent la couleur choisie */
.v15k.a{background:linear-gradient(135deg,var(--pri),var(--pri2))!important}
.v15k.b{background:linear-gradient(135deg,color-mix(in srgb,var(--acc) 70%,#000),var(--acc))!important}
.v16hero,.v16mb .v16hero2,.v16badge{background:linear-gradient(135deg,var(--pri),var(--pri2) 62%,var(--acc))!important}
.v16seg button.on{background:linear-gradient(135deg,var(--pri),var(--pri2))!important;border-color:var(--pri)!important}
.v16form>.row:last-child .pri,.v16mb button.pri{background:var(--pri)!important}
/* mode sombre : inversion douce, images et bandeaux colorés conservés */
html[data-mode=dark]{--bg:#f1f1f1;filter:invert(1) hue-rotate(180deg)}
html[data-mode=dark] img,html[data-mode=dark] video,html[data-mode=dark] iframe,html[data-mode=dark] canvas,html[data-mode=dark] header,html[data-mode=dark] .hero,html[data-mode=dark] .v15k,html[data-mode=dark] .v16hero,html[data-mode=dark] .v16hero2,html[data-mode=dark] .v16badge,html[data-mode=dark] .v16av,html[data-mode=dark] .v17keep,html[data-mode=dark] #intro,html[data-mode=dark] .login>.card>img,html[data-mode=dark] .v17avt,html[data-mode=dark] .v16seg button.on,html[data-mode=dark] button.pri,html[data-mode=dark] button.ok,html[data-mode=dark] button.ko{filter:invert(1) hue-rotate(180deg)}
html[data-mode=dark] .card,html[data-mode=dark] nav,html[data-mode=dark] .v16sec,html[data-mode=dark] .v17sheet,html[data-mode=dark] .v17modal{background:#e3e3e3!important}
html[data-mode=dark] input,html[data-mode=dark] select,html[data-mode=dark] textarea{background:#efefef!important}
html[data-mode=dark] .login{background-attachment:fixed}
@media print{html[data-mode=dark]{filter:none}}
/* mouvement */
@keyframes v17in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
#main.v17in>*{animation:v17in .28s ease both}
#main.v17in>*:nth-child(2){animation-delay:.04s}#main.v17in>*:nth-child(3){animation-delay:.08s}#main.v17in>*:nth-child(4){animation-delay:.12s}
@media(prefers-reduced-motion:reduce){#main.v17in>*{animation:none}*{scroll-behavior:auto!important}}
/* toasts */
#v17toast{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:100003;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none;width:min(92vw,420px)}
.v17t{background:#fff;color:#16252f;border:1px solid #d5dde3;border-left:5px solid #2e7d4f;border-radius:14px;padding:11px 16px;font-weight:700;box-shadow:0 10px 30px #0003;animation:v17in .25s ease both;max-width:100%}
.v17t.warn{border-left-color:#c8962e}.v17t.err{border-left-color:#b3372f}.v17t.out{opacity:0;transition:opacity .3s}
/* menu du bas */
#v17bn{position:fixed;left:0;right:0;bottom:0;z-index:7;display:flex;align-items:stretch;justify-content:space-around;background:#fff;border-top:1px solid var(--bd);box-shadow:0 -6px 20px #12324a1f;padding:4px 4px max(4px,env(safe-area-inset-bottom));height:calc(60px + env(safe-area-inset-bottom,0px))}
#v17bn button{flex:1 1 0;min-width:0;border:0;background:none;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:11px;font-weight:600;color:var(--mut);padding:2px 0;cursor:pointer}
#v17bn button b{font-size:21px;line-height:1.1;font-weight:400}
#v17bn button.on{color:var(--pri)}#v17bn button.on b{transform:translateY(-1px) scale(1.12)}
#v17bn button.on:after{content:"";width:22px;height:3px;border-radius:3px;background:var(--acc);margin-top:1px}
#v17bn button.v17srch b{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,var(--pri),var(--pri2));color:#fff;font-size:20px;margin-top:-18px;box-shadow:0 6px 16px #12324a55;border:3px solid #fff}
body.v17hasbn main{padding-bottom:86px}body.v17hasbn footer{margin-bottom:64px}
body.v17hasbn .v16form>.row:last-child{bottom:60px}
body.v17hasbn .v17bell{bottom:76px!important}
@media(min-width:800px){#v17bn{display:none!important}body.v17hasbn main{padding-bottom:16px}body.v17hasbn footer{margin-bottom:0}body.v17hasbn .v16form>.row:last-child{bottom:0}}
header .v17hb{width:auto;min-width:38px;height:36px;padding:0 10px;background:#ffffff22;color:#fff;border:1px solid #ffffff55;border-radius:10px;font-size:16px}
@media(max-width:799px){header .v17hb{display:none}}
/* feuille « Plus » et fenêtres */
.v17ov{position:fixed;inset:0;z-index:100002;background:#0008;display:flex;align-items:flex-end;justify-content:center;animation:v17f .2s ease both}
@keyframes v17f{from{opacity:0}to{opacity:1}}
@keyframes v17up{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}
.v17sheet,.v17modal{background:#fff;color:#16252f;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 16px max(18px,env(safe-area-inset-bottom));animation:v17up .25s ease both}
.v17modal{border-radius:20px;margin:auto 12px;width:calc(100% - 24px)}
.v17ov.mid{align-items:center}
.v17sheet h3,.v17modal h3{margin:0 0 4px}
.v17grab{width:44px;height:5px;border-radius:5px;background:#cfd8de;margin:0 auto 10px}
.v17tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin:10px 0}
.v17tile{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:12px;border:1px solid var(--bd);border-radius:16px;background:#fafcfd;text-align:left;min-height:84px;cursor:pointer}
.v17tile b{font-size:24px;font-weight:400}.v17tile span{font-weight:700;font-size:13px}.v17tile small{color:var(--mut);font-size:11.5px}
.v17sec{margin:14px 0 6px;font:700 13px Georgia,serif;color:var(--pri);text-transform:uppercase;letter-spacing:.06em}
.v17sw{display:flex;gap:10px;flex-wrap:wrap}
.v17sw button{width:46px;height:46px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px var(--bd);padding:0;cursor:pointer}
.v17sw button.on{box-shadow:0 0 0 3px var(--acc)}
.v17seg2{display:flex;gap:6px}.v17seg2 button{flex:1;min-height:42px;border-radius:12px;font-weight:700}.v17seg2 button.on{background:var(--pri);color:#fff;border-color:var(--pri)}
/* recherche */
.v17sbox{background:#fff;color:#16252f;width:100%;max-width:620px;border-radius:0 0 20px 20px;padding:12px 14px 14px;max-height:92vh;overflow:auto;animation:v17up .2s ease both}
.v17ov.top{align-items:flex-start}
.v17sbox input{font-size:17px;min-height:50px;border-radius:14px;border:2px solid var(--acc);padding:0 14px}
.v17res{margin-top:8px}.v17res h4{margin:12px 0 4px;font:700 12px Georgia,serif;color:var(--pri);text-transform:uppercase;letter-spacing:.06em}
.v17it{display:flex;align-items:center;gap:10px;padding:10px;border-radius:12px;cursor:pointer;border:1px solid transparent}
.v17it:hover,.v17it.f{background:#f1f5f8;border-color:var(--bd)}
.v17it .v17avt{flex:0 0 38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:#fff;background:var(--pri);font-size:13px;overflow:hidden}
.v17it .v17avt img{width:100%;height:100%;object-fit:cover}
.v17it small{color:var(--mut)}.v17it mark{background:#ffe9a8;border-radius:3px;padding:0 1px}
/* aide, ? */
.v17q{width:24px;height:24px;border-radius:50%;padding:0;margin-left:8px;font-weight:700;font-size:13px;background:var(--acc);color:#fff;border:0;vertical-align:middle;cursor:pointer}
/* visite guidée */
#v17tour{position:fixed;inset:0;z-index:100004}
.v17spot{position:fixed;border-radius:14px;box-shadow:0 0 0 9999px #000a;transition:all .25s;pointer-events:none}
.v17tip{position:fixed;left:12px;right:12px;max-width:380px;margin:auto;background:#fff;color:#16252f;border-radius:18px;padding:14px 16px;box-shadow:0 12px 40px #0006}
.v17tip h4{margin:0 0 4px}.v17tip .row{margin-top:10px}
/* écrans vides */
.v17empty{text-align:center;padding:26px 14px}
.v17empty .v17ei{width:78px;height:78px;border-radius:50%;margin:0 auto 10px;display:grid;place-items:center;font-size:36px;background:linear-gradient(135deg,#f6f1e3,#fff);border:2px dashed var(--acc)}
.v17empty b{display:block;font:700 17px Georgia,serif;margin-bottom:4px}.v17empty p{margin:0 0 12px;color:var(--mut)}
/* liste des membres */
.v17f .row{gap:8px;flex-wrap:wrap;align-items:center}.v17f input,.v17f select{width:auto;min-height:42px;border-radius:12px;flex:1 1 150px}
.v17f .chipb{min-height:42px;border-radius:99px;padding:0 14px;font-weight:700}.v17f .chipb.on{background:var(--pri);color:#fff;border-color:var(--pri)}
.v17pill{display:inline-block;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:700;background:#e6edf2;color:#35495a}
.v17pill.s-actif{background:#dff3e6;color:#1d6b3f}.v17pill.s-inactif{background:#eceff1;color:#5d6d78}.v17pill.s-censure{background:#fde6d3;color:#a1520f}.v17pill.s-radie{background:#fbdcdc;color:#a12b2b}.v17pill.s-transfere{background:#e4e0f7;color:#473a9a}.v17pill.s-autre{background:#fff1c9;color:#8a6a1c}
.v17mn{display:flex;align-items:center;gap:9px}
.v17mn .v17avt{flex:0 0 34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:#fff;font-size:12px;overflow:hidden}
.v17mn .v17avt img{width:100%;height:100%;object-fit:cover}
.v17act button{padding:4px 8px;margin:1px}
.v17mc{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--bd);border-radius:14px;margin:8px 0;background:#fff}.v17mc .v17avt{flex:0 0 42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:700;overflow:hidden}.v17mc .v17avt img{width:100%;height:100%;object-fit:cover}.v17mi{flex:1;min-width:0}.v17mi b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.v17ms{font-size:12.5px;color:var(--mut);margin-top:2px}.v17mx{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end;max-width:132px}.v17mx button{padding:6px 9px;min-width:36px}
/* photo dans le formulaire */
.v17ph{display:flex;align-items:center;gap:14px}
.v17ph .v17avt{flex:0 0 84px;height:84px;border-radius:50%;display:grid;place-items:center;font-size:30px;font-weight:700;color:#fff;overflow:hidden;border:3px solid var(--acc)}
.v17ph .v17avt img{width:100%;height:100%;object-fit:cover}
/* rappels, verset */
.v17rem{border-left:5px solid var(--acc);border-radius:14px}
.v17rem h3{margin:0 0 8px}.v17rl{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--bd);cursor:pointer}.v17rl:first-of-type{border-top:0}
.v17rl b{font-size:20px}.v17rl small{color:var(--mut)}
.v17verse{background:linear-gradient(135deg,#fffaf0,#fff);border-radius:14px}
.v17verse q{display:block;font:italic 16px/1.5 Georgia,serif;quotes:"« " " »"}
.v17verse small{color:var(--mut);font-weight:700}
.v17bar{padding:8px 12px!important}
.v17warn{background:#fff4dc;border:1px solid #ecd9a0;border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
#v17tb{position:fixed;bottom:12px;left:12px;z-index:100000;display:none;gap:8px}
#v17tb button,#v17tb select{width:auto;min-height:38px;border-radius:99px;padding:0 12px;background:#ffffffee;border:1px solid #ffffff;font-weight:700;color:#16252f;box-shadow:0 4px 14px #0003}
.v17off{display:none;background:#a8791a;color:#fff;font-size:12px;padding:3px 10px;border-radius:99px}
body.v17offline .v17off{display:inline-block}
`;document.head.appendChild(s)}

/* ---------- Fenêtres ---------- */
function closeOv(){document.querySelectorAll('.v17ov').forEach(x=>x.remove());document.removeEventListener('keydown',escKey,true)}
function escKey(e){if(e.key==='Escape')closeOv()}
function openOv(html,cls){
  closeOv();
  const o=document.createElement('div');o.className='v17ov '+(cls||'');o.innerHTML=html;
  o.addEventListener('click',e=>{if(e.target===o)closeOv()});
  document.body.appendChild(o);document.addEventListener('keydown',escKey,true);return o;
}
window.v17Close=closeOv;

/* ---------- Sauvegarde : état lisible ---------- */
function lastSaveTs(){
  try{
    const s=(db&&db.set&&db.set.last)||'';const m=String(s).match(/(\d{2})\/(\d{2})\/(\d{4})[ ,]+(\d{2}):(\d{2})(?::(\d{2}))?/);
    if(m)return new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5],+(m[6]||0)).getTime();
  }catch(e){}
  return +LS('egl_v17_seen')||0;
}
function ago(ts){
  if(!ts)return 'jamais';const s=Math.max(0,Math.round((Date.now()-ts)/1000));
  if(s<45)return 'à l’instant';if(s<3600)return 'il y a '+Math.round(s/60)+' min';if(s<86400)return 'il y a '+Math.round(s/3600)+' h';return 'il y a '+Math.round(s/86400)+' j';
}
const lastExportTs=()=>Math.max(+LS('egl_v17_lastexport')||0,+LS('egl_lastfile')||0);
function doExport(){
  try{
    if(window.DataVault&&DataVault.exportDialog)DataVault.exportDialog();else if(typeof exp==='function')exp();
    LS('egl_v17_lastexport',String(Date.now()));
  }catch(e){warn('export',e)}
}
window.v17Export=doExport;

/* ---------- Menu « Plus » ---------- */
let installEv=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e});
window.addEventListener('appinstalled',()=>{installEv=null;toast17('✅ Application installée')});
function installApp(){
  if(installEv){installEv.prompt();installEv.userChoice.finally(()=>{installEv=null});return}
  openOv(`<div class=v17modal><h3>📲 ${E(t('install'))}</h3><p>Pour garder GEGISS sur l’écran d’accueil du téléphone :</p><p><b>Android (Chrome)</b> : menu ⋮ → « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p><p><b>iPhone (Safari)</b> : bouton Partager → « Sur l’écran d’accueil ».</p><p class=mut><small>L’installation complète nécessite que le fichier soit ouvert depuis une adresse web sécurisée (https). Ouvert depuis le téléphone, il fonctionne déjà sans connexion et garde vos données.</small></p><div class=row><button class=pri onclick="v17Close()">${E(t('close'))}</button></div></div>`,'mid');
}
function themeSelHTML(){const mk=modeKey(),cu=LS('egl_v17_cust')==='1';
  const b=(k,ic,l,on)=>`<button type=button class="${on?'pri':''}" style="display:block;width:100%;margin:6px 0;text-align:left" onclick="v17Pick('${k}')">${ic} ${l}${on?' ✓':''}</button>`;
  return `<div class=v17modal><h3>🎨 Thème d’affichage</h3>${b('dark','🌙','Éclairage sombre',!cu&&mk==='dark')}${b('auto','🌗','Automatique',!cu&&mk==='auto')}${b('light','☀️','Clair',!cu&&mk==='light')}${b('custom','🎨','Personnaliser',cu)}
  ${cu?`<div class=v17sw>${Object.keys(THEMES).map(k=>`<button type=button title="${E(THEMES[k].n)}" class="${themeKey()===k?'on':''}" style="background:linear-gradient(135deg,${THEMES[k].pri} 55%,${THEMES[k].acc} 55%)" onclick="v17Theme('${k}')"></button>`).join('')}</div>${isIn()&&(['admin','pasteur'].includes(me.role)||GL(['params'],'edit'))?`<label style="margin-top:8px;display:flex;gap:8px;align-items:center;text-transform:none;letter-spacing:0;font-weight:500"><input type=checkbox style="width:auto" ${db.set&&db.set.theme?'checked':''} onchange="v17ThemeAll(this.checked)"> Appliquer ce thème à toute l’église</label>`:''}`:''}
  <div class=row style="margin-top:10px"><button class=pri onclick="v17Close()">${E(t('close'))}</button></div></div>`}
function themeSel(){openOv(themeSelHTML(),'mid')}
function pickMode(k){if(k==='custom'){LS('egl_v17_cust','1')}else{LS('egl_v17_mode',k);LS('egl_v17_cust','0');try{localStorage.setItem('g_dark',k)}catch(e){}}
  applyLook();try{const dk=k==='dark'||(k==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);if(k!=='custom')document.documentElement.classList.toggle('gdark',dk)}catch(e){}
  try{closeOv()}catch(e){}themeSel()}
function cycleMode(){themeSel()}
function setTheme(k){LS('egl_v17_theme',k);applyLook();try{closeOv()}catch(e){}themeSel()}
function setLang(l){LS('egl_v17_lang',l);closeOv();try{if(isIn()){const c=cur;go(c)}else if(typeof loginUI==='function'&&!G('f_mnom'))loginUI()}catch(e){}decorate();toast17('🌍 '+LANGS[l])}
function themeAll(on){
  try{if(!isIn()||!(['admin','pasteur'].includes(me.role)||GL(['params'],'edit')))return;db.set.theme=on?themeKey():'';save();toast17(on?'🎨 Thème appliqué à toute l’église':'Thème d’église retiré')}catch(e){warn('themeAll',e)}
}
function sheetHTML(){
  const mk=modeKey(),mkL={auto:'🌗 '+t('auto'),light:'☀️ '+t('light'),dark:'🌙 '+t('dark')}[mk];
  const ts=lastSaveTs(),le=lastExportTs();
  const staff=isIn();
  return `<div class=v17sheet><div class=v17grab></div><h3>⚙️ ${E(t('more'))}</h3>
  ${staff?`<p class=mut style="margin:0"><small>🛡️ ${E(t('backup'))} : <b>${E(ago(ts))}</b> · export fichier : <b>${le?E(ago(le)):'jamais'}</b></small></p>`:''}
  <div class=v17tiles>
   ${staff?`<div class=v17tile onclick="v17Close();tg()"><b>☰</b><span>${E(t('menu'))}</span></div>`:''}
   ${staff?`<div class=v17tile onclick="v17Close();v17Search()"><b>🔍</b><span>${E(t('search'))}</span></div>`:''}
   <div class=v17tile onclick="v17Mode()"><b>🌓</b><span>Thème d’affichage</span><small>${mkL}</small></div>
   ${staff?`<div class=v17tile onclick="v17Close();v17Help()"><b>❓</b><span>${E(t('help'))}</span><small>Cette page</small></div>`:''}
   ${staff?`<div class=v17tile onclick="v17Close();v17Tour(true)"><b>🧭</b><span>${E(t('tour'))}</span></div>`:''}
   ${staff?`<div class=v17tile onclick="v17Close();v17ShareProg()"><b>📲</b><span>${E(t('share'))}</span><small>Programme WhatsApp</small></div>`:''}
   <div class=v17tile onclick="v17Install()"><b>📲</b><span>${E(t('install'))}</span></div>
   ${staff?`<div class=v17tile onclick="v17Export()"><b>💾</b><span>${E(t('backup'))}</span><small>Exporter un fichier</small></div>`:''}
  </div>
  <div class=v17sec>🌍 ${E(t('lang'))}</div>
  <div class=v17seg2>${Object.keys(LANGS).map(l=>`<button class="${lang()===l?'on':''}" onclick="v17Lang('${l}')">${E(LANGS[l])}</button>`).join('')}</div>
  <div class=row style="margin-top:14px"><button class=pri onclick="v17Close()">${E(t('close'))}</button></div></div>`;
}
function refreshSheet(){const o=document.querySelector('.v17ov .v17sheet');if(o){const sc=o.scrollTop;o.outerHTML=sheetHTML();const n=document.querySelector('.v17ov .v17sheet');if(n)n.scrollTop=sc}}
function openSheet(){openOv(sheetHTML())}
Object.assign(window,{v17Pick:pickMode,v17ThemeSel:themeSel,v17Sheet:openSheet,v17Mode:cycleMode,v17Theme:setTheme,v17Lang:setLang,v17ThemeAll:themeAll,v17Install:installApp});

/* ---------- Menu du bas (téléphone) ---------- */
function bnItems(){
  const A=['membres','depts','visiteurs','acts'].find(canN),B=['finance','secretariat','camp','sorties','statsFin','contact'].find(canN);
  const name=k=>({membres:t('members'),finance:t('finance')}[k]||(typeof lab==='function'?lab(k):k));
  const L=[['accueil','🏠',t('home'),"go('accueil')"]];
  if(A)L.push([A,(IC&&IC[A])||'👥',name(A).length>11?name(A).slice(0,10)+'…':name(A),"go('"+A+"')"]);
  L.push(['_s','🔍','',"v17Search()"]);
  if(B)L.push([B,(IC&&IC[B])||'💰',name(B).length>11?name(B).slice(0,10)+'…':name(B),"go('"+B+"')"]);
  L.push(['_m','⋯',t('more'),"v17Sheet()"]);
  return L;
}
function ensureBN(){
  const want=isIn()&&G('nav')&&innerWidth<800;
  let b=G('v17bn');
  if(!want){if(b)b.remove();document.body.classList.remove('v17hasbn');return}
  const L=bnItems(),sig=L.map(x=>x[0]+x[2]).join('|')+lang();
  if(!b){b=document.createElement('div');b.id='v17bn';document.body.appendChild(b)}
  if(b.dataset.sig!==sig){
    b.dataset.sig=sig;
    b.innerHTML=L.map(x=>`<button type=button onclick="${x[3]}" data-k="${x[0]}" class="${x[0]==='_s'?'v17srch':''}${x[0]==='_m'?' v17more':''}" aria-label="${E(x[2]||t('search'))}"><b>${x[1]}</b>${x[2]?E(x[2]):''}</button>`).join('');
  }
  b.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.k===cur));
  document.body.classList.add('v17hasbn');
}
function ensureHeaderBtns(){
  const h=document.querySelector('header');if(!h||h.querySelector('.v17hb'))return;
  const out=[...h.querySelectorAll('button')].find(b=>/🚪/.test(b.textContent));
  const mk=(txt,fn,title)=>{const b=document.createElement('button');b.className='v17hb';b.type='button';b.textContent=txt;b.title=title;b.setAttribute('onclick',fn);return b};
  const off=document.createElement('span');off.className='v17off';off.textContent='📴 Hors ligne';
  [mk('🔍','v17Search()',t('search')),mk('⚙️','v17Sheet()',t('more')),off].forEach(el=>out?h.insertBefore(el,out):h.appendChild(el));
}
function ensureTB(){
  let b=G('v17tb');
  if(isIn()){if(b)b.style.display='none';return}
  if(!b){b=document.createElement('div');b.id='v17tb';document.body.appendChild(b)}
  const sig=lang()+modeKey();
  if(b.dataset.sig!==sig){b.dataset.sig=sig;b.innerHTML=`<button type=button onclick="v17Mode2()" title="${E(t('mode'))}">${{auto:'🌗',light:'☀️',dark:'🌙'}[modeKey()]}</button><select onchange="v17Lang(this.value)" aria-label="${E(t('lang'))}">${Object.keys(LANGS).map(l=>`<option value=${l}${lang()===l?' selected':''}>${E(LANGS[l])}</option>`).join('')}</select>`}
  b.style.display='flex';
}
window.v17Mode2=()=>{themeSel()};

/* ---------- Recherche rapide ---------- */
function openMember(id){
  closeOv();
  try{go('membres');if(canA('membres','edit'))frm('membres',id)}catch(e){warn('openMember',e)}
}
function searchGroups(){
  const G0=[];
  const add=(titre,ico,mod,arr,keys,view)=>{if(!canN(mod))return;G0.push({titre,ico,mod,arr:ownL(arr).filter(x=>x&&typeof x==='object'),keys,view})};
  add('Membres','👥','membres',db.membres,m=>[m.nom,m.tel,m.dept,m.statut,m.adr],m=>({t:m.nom,s:[m.statut||'Membre',m.dept,m.tel].filter(Boolean).join(' · '),av:m,fn:()=>openMember(m.id)}));
  add('Départements','🏛️','depts',db.depts,d=>[d.nom,d.resp],d=>({t:d.nom,s:d.resp?'Resp. '+d.resp:'',ico:'🏛️',fn:()=>{closeOv();go('depts')}}));
  add('Activités','📅','acts',db.acts,a=>[a.nom,a.lieu,a.dept],a=>({t:a.nom,s:[fr(a.date),a.lieu,a.dept].filter(x=>x&&x!=='—').join(' · '),ico:'📅',fn:()=>{closeOv();go('acts')}}));
  add('Biens','🏠','biens',db.biens,b=>[b.nom,b.etat,b.diacre],b=>({t:b.nom,s:[b.etat,b.regPar].filter(Boolean).join(' · '),ico:'🏠',fn:()=>{closeOv();go('biens')}}));
  add('Visiteurs','🚶','visiteurs',db.visiteurs,v=>[v.nom,v.tel],v=>({t:v.nom,s:v.tel||'',ico:'🚶',fn:()=>{closeOv();go('visiteurs')}}));
  add('Courriers et documents','🗂️','secretariat',[...(db.docs||[]),...(db.corr||[])],d=>[d.objet,d.ref,d.mb,d.type],d=>({t:d.objet||d.ref,s:[d.ref,d.type,d.st].filter(Boolean).join(' · '),ico:'🗂️',fn:()=>{closeOv();go('secretariat')}}));
  return G0;
}
function hl(s,q){
  const x=String(s||'');if(!q)return E(x);
  const zi=Z(x).indexOf(Z(q));if(zi<0||Z(x).length!==x.length)return E(x);
  return E(x.slice(0,zi))+'<mark>'+E(x.slice(zi,zi+q.length))+'</mark>'+E(x.slice(zi+q.length));
}
function runSearch(q){
  const box=G('v17res');if(!box)return;q=q.trim();
  if(!q){box.innerHTML=`<p class=mut style="text-align:center;margin:18px 0">${E(t('searchph'))}</p>`;return}
  const nq=Z(q);let html='',first=null,total=0;
  /* modules */
  try{
    const mods=(MODS||[]).filter(m=>canN(m[0])&&Z(m[1]).includes(nq)).slice(0,5);
    if(mods.length){html+='<h4>🧭 Aller à</h4>'+mods.map(m=>{const id='v17m_'+m[0];if(!first)first=()=>{closeOv();go(m[0])};window[id]=()=>{closeOv();go(m[0])};return `<div class=v17it onclick="${id}()"><span class=v17avt style="background:var(--acc)">${(IC&&IC[m[0]])||'📄'}</span><div><b>${hl(m[1],q)}</b></div></div>`}).join('');total+=mods.length}
  }catch(e){}
  searchGroups().forEach(g=>{
    const hits=g.arr.filter(x=>g.keys(x).some(v=>Z(v).includes(nq))).slice(0,6);
    if(!hits.length)return;total+=hits.length;
    html+=`<h4>${g.ico} ${E(g.titre)}</h4>`+hits.map(x=>{
      const v=g.view(x),id='v17r_'+Math.random().toString(36).slice(2,8);window[id]=v.fn;if(!first)first=v.fn;
      const av=v.av?(v.av.photo?`<span class=v17avt><img alt="" src="${E(v.av.photo)}"></span>`:`<span class=v17avt style="background:hsl(${hue(v.av.nom)} 45% 38%)">${E(initials(v.av.nom))}</span>`):`<span class=v17avt style="background:var(--pri)">${v.ico||'•'}</span>`;
      return `<div class=v17it onclick="${id}()">${av}<div><b>${hl(v.t,q)}</b><br><small>${E(v.s||'')}</small></div></div>`}).join('');
  });
  box.innerHTML=total?html:`<p class=mut style="text-align:center;margin:22px 0">🔎 ${E(t('nores'))} « ${E(q)} »</p>`;
  window._v17first=first;
}
function openSearch(){
  if(!isIn())return;
  const o=openOv(`<div class=v17sbox><div class=row style="gap:8px"><input id=v17q type=search placeholder="🔍 ${E(t('searchph'))}" autocomplete=off style="flex:1"><button type=button onclick="v17Close()" style="width:auto">✖</button></div><div class=v17res id=v17res></div></div>`,'top');
  const i=G('v17q');let tm=null;
  i.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(()=>runSearch(i.value),120)});
  i.addEventListener('keydown',e=>{if(e.key==='Enter'&&window._v17first){e.preventDefault();window._v17first()}});
  runSearch('');setTimeout(()=>i.focus(),60);
}
window.v17Search=openSearch;
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&isIn()&&!/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||'')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();openSearch()}
});

/* ---------- Aide intégrée ---------- */
const HELP={
 accueil:['Tableau de bord','Les trois cartes du haut montrent le nombre de membres, de départements et d’utilisateurs connectés en direct. Sous la carte, « Rappels » liste les anniversaires et les démarches à traiter.','Touchez une carte ou une ligne pour ouvrir la page concernée.'],
 membres:['Membres','Ajoutez, modifiez ou recherchez les membres. Utilisez les filtres (statut, département, chantre, J.A) et le tri au-dessus de la liste.','🪪 imprime la carte de membre avec QR code, 🧾 le reçu des dons, 💬 ouvre WhatsApp. La photo se prend dans la fiche.'],
 bapteme:['Baptême','Un baptisé est lié à la liste des membres par l’étape « Intégration » (rattachement à la fiche existante ou création d’un membre).','Pensez à vérifier la date de baptême : l’âge est calculé tout seul.'],
 depts:['Départements','Créez les départements et choisissez le départementaire parmi les membres.','Ouvrez un département pour ses activités, ses finances et ses chorales.'],
 acts:['Activités','Planifiez les activités de l’église par département, avec lieu, date et budget.','Les activités des 7 prochains jours apparaissent dans le tableau de bord.'],
 finance:['Finance','Enregistrez dîmes, offrandes et autres contributions, puis imprimez le rapport des donateurs.','Chaque saisie met à jour les soldes. Un reçu annuel est disponible depuis la liste des membres.'],
 sorties:['Dépenses','Une dépense suit un circuit : demande, validation du pasteur, paiement par le trésorier.','Gardez la pièce justificative en pièce jointe.'],
 secretariat:['Secrétariat','Courriers, documents, transferts de membres. Les membres transférés vers votre église arrivent ici : touchez « Inscrire membre transféré ».','Vous pouvez imprimer la liste complète des membres avec leur statut.'],
 biens:['Gestion des biens','Enregistrez les biens avec leur état. Imprimez la liste des biens en bon et en mauvais état.','Chaque bien garde le nom de la personne qui l’a enregistré et la date.'],
 ecole:['École du Sabbat','Gérez les classes, leurs membres et les contributions.','L’état financier de chaque membre apparaît dans son espace.'],
 calendrier:['Programme de la semaine','Le programme est visible par les membres. Le bouton WhatsApp le partage en un geste.','Mettez-le à jour avant le Sabbat.'],
 params:['Paramètres','Profil de l’église, sons, sauvegarde et réglages avancés.','Faites une sauvegarde fichier chaque semaine.'],
 users:['Utilisateurs','Créez les comptes du personnel et donnez à chacun les droits utiles.','Un compte bloqué se débloque ici.'],
 rapport:['Rapports','Rapports d’activité et états financiers à imprimer.','Choisissez la période avant d’imprimer.']
};
function openHelp(){
  const k=(typeof cur!=='undefined'&&cur)||'accueil',h=HELP[k]||[(typeof lab==='function'&&MODS.some(m=>m[0]===k)?lab(k):'Cette page'),'Utilisez le bouton « + Ajouter » pour créer une fiche, ✎ pour modifier. La loupe 🔍 retrouve n’importe quel membre, bien ou courrier.','Besoin d’aide ? Touchez 🧭 « Visite guidée » dans le menu « Plus ».'];
  openOv(`<div class=v17modal><h3>❓ ${E(h[0])}</h3><p>${E(h[1])}</p><p class=mut>${E(h[2])}</p><div class=row><button onclick="v17Close();v17Tour(true)">🧭 ${E(t('tour'))}</button><button class=pri onclick="v17Close()">${E(t('close'))}</button></div></div>`,'mid');
}
window.v17Help=openHelp;

/* ---------- Visite guidée ---------- */
function tourSteps(){
  const mob=innerWidth<800,S=[];
  S.push({t:'👋 '+t('welcome')+(isIn()?', '+me.nom:''),x:'GEGISS rassemble vos membres, vos finances et votre secrétariat. Voici l’essentiel en quelques étapes.'});
  S.push({t:mob?'Le menu du bas':'Le menu',x:mob?'Accueil, membres, finance : vos pages principales sont toujours à portée de pouce.':'Le bouton « Menu » ouvre toutes les pages de l’application.',sel:mob?'#v17bn':'header .mg'});
  S.push({t:'🔍 '+t('search'),x:'Tapez quelques lettres pour retrouver un membre, un bien, une activité ou un courrier. Astuce : la touche « / » sur ordinateur.',sel:mob?'#v17bn .v17srch':'header .v17hb'});
  S.push({t:'⚙️ '+t('more'),x:'Mode sombre, thèmes de couleur, langue, partage du programme sur WhatsApp, sauvegarde et installation.',sel:mob?'#v17bn .v17more':'header .v17hb:nth-of-type(2)'});
  if(G('main')&&G('main').querySelector('.v15dash'))S.push({t:'📊 Tableau de bord',x:'Les chiffres se mettent à jour tout seuls. Touchez une carte pour ouvrir la page.',sel:'#main .v15dash'});
  S.push({t:'❓ '+t('help'),x:'Le petit bouton « ? » à côté des titres explique la page. Bonne gestion !'});
  return S;
}
let tourI=0,tourS=[];
function drawTour(){
  const box=G('v17tour');if(!box)return;const s=tourS[tourI];if(!s)return endTour();
  let r=null;try{const el=s.sel&&document.querySelector(s.sel);if(el){el.scrollIntoView({block:'center'});r=el.getBoundingClientRect()}}catch(e){}
  const sp=box.querySelector('.v17spot'),tip=box.querySelector('.v17tip');
  if(r&&r.width){sp.style.cssText=`left:${r.left-6}px;top:${r.top-6}px;width:${r.width+12}px;height:${r.height+12}px`}
  else sp.style.cssText='left:50%;top:50%;width:0;height:0';
  const below=!r||(r.top<innerHeight/2);
  tip.style.top=below?(r?Math.min(r.bottom+16,innerHeight-190):Math.max(80,innerHeight/2-90))+'px':'auto';
  tip.style.bottom=below?'auto':(innerHeight-r.top+16)+'px';
  tip.innerHTML=`<h4>${E(s.t)}</h4><p style="margin:0">${E(s.x)}</p><div class=row><small class=mut>${tourI+1} / ${tourS.length}</small><span style="flex:1"></span><button type=button onclick="v17TourEnd()">Passer</button><button type=button class=pri onclick="v17TourNext()">${tourI+1>=tourS.length?'Terminer':'Suivant →'}</button></div>`;
}
function endTour(){const b=G('v17tour');if(b)b.remove();try{if(isIn())LS('egl_v17_tour_'+me.id,'1')}catch(e){}}
function startTour(force){
  if(!isIn()||G('v17tour')||G('ensMod'))return;
  if(!force&&LS('egl_v17_tour_'+me.id))return;
  closeOv();tourS=tourSteps();tourI=0;
  const b=document.createElement('div');b.id='v17tour';b.innerHTML='<div class=v17spot></div><div class=v17tip></div>';document.body.appendChild(b);drawTour();
}
window.v17Tour=startTour;window.v17TourEnd=endTour;window.v17TourNext=()=>{tourI++;if(tourI>=tourS.length)endTour();else drawTour()};

/* ---------- Données dérivées sur les membres ---------- */
const statLabel=m=>{const s=m.statut||'Membre';return (s==='Membre'&&m.active!==false)?'Actif':s==='Membre'?'Inactif':s};
const pillCls=s=>({Actif:'s-actif',Inactif:'s-inactif','Censuré':'s-censure','Radié':'s-radie','Transféré':'s-transfere'}[s]||'s-autre');
let chorCache={t:0,s:''};
const chorStr=()=>{if(Date.now()-chorCache.t>3000){try{chorCache={t:Date.now(),s:Z(JSON.stringify(db.chor||[]))}}catch(e){chorCache={t:Date.now(),s:''}}}return chorCache.s};
const isChor=m=>m.choriste==='Oui'?true:m.choriste==='Non'?false:(!!Z(m.nom)&&chorStr().indexOf(Z(m.nom))>=0);
const isJa=m=>m.ja==='Oui'?true:m.ja==='Non'?false:(db.jaClubs||[]).some(j=>Z(j.nom)===Z(m.nom));
const avatarHTML=(m,cls)=>m&&m.photo?`<span class="${cls||'v17avt'}"><img alt="" src="${E(m.photo)}"></span>`:`<span class="${cls||'v17avt'}" style="background:hsl(${hue(m&&m.nom)} 45% 38%)">${E(initials(m&&m.nom))}</span>`;
const thisEgl=m=>(m&&m.egl)||egNow();
const waLink=(tel,txt)=>{
  let d=String(tel||'').replace(/[^\d+]/g,'');if(!d)return '';
  if(d[0]==='+')d=d.slice(1);else if(d[0]==='0')d=((db.set&&db.set.cc)||'243')+d.slice(1);
  return 'https://wa.me/'+d+(txt?'?text='+encodeURIComponent(txt):'');
};

/* Nouveau champ : date de naissance (fiche membre) */
try{
  const f=S.membres.f;
  if(!f.some(x=>x[0]==='naiss')){const i=f.findIndex(x=>x[0]==='bapt');f.splice(i>=0?i:2,0,['naiss','Date de naissance','date'])}
}catch(e){warn('naiss',e)}

/* ---------- Photo du membre ---------- */
let ph={id:'',data:undefined};
function resizePhoto(file,cb){
  const rd=new FileReader();
  rd.onload=()=>{const im=new Image();im.onload=()=>{
    try{const n=128,c=document.createElement('canvas');c.width=c.height=n;const s=Math.min(im.width,im.height),sx=(im.width-s)/2,sy=(im.height-s)/2;
      const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,n,n);x.drawImage(im,sx,sy,s,s,0,0,n,n);cb(c.toDataURL('image/jpeg',.62))}catch(e){warn('photo',e)}
  };im.onerror=()=>toast17('Photo illisible','err');im.src=rd.result};
  rd.readAsDataURL(file);
}
function paintPhoto(){
  const v=G('v17phv');if(!v)return;
  const nom=(G('f_nom')||{}).value||'';
  if(ph.data){v.innerHTML='<img alt="" src="'+E(ph.data)+'">';v.style.background=''}
  else{v.textContent=initials(nom);v.style.background='hsl('+hue(nom)+' 45% 38%)'}
}
function addPhotoBlock(id){
  const body=document.querySelector('#main .v16form .v16body');if(!body||G('v17phsec'))return;
  const m=id?(db.membres||[]).find(x=>x.id===id):null;
  ph={id:id||'',data:m&&m.photo?m.photo:undefined};
  const s=document.createElement('section');s.className='v16sec';s.id='v17phsec';
  s.innerHTML='<header>📷 Photo</header><div class=v16g><div class="fgrp wide v17ph"><div class=v17avt id=v17phv></div><div><div class=row style="gap:8px"><button type=button id=v17phb>📷 Prendre ou choisir</button><button type=button id=v17phx>Retirer</button></div><input type=file accept="image/*" id=v17phf hidden><p class=mut style="margin:6px 0 0"><small>Photo réduite automatiquement. Elle apparaît dans la liste, la recherche et la carte de membre.</small></p></div></div></div>';
  body.insertBefore(s,body.firstChild);
  G('v17phb').onclick=()=>G('v17phf').click();
  G('v17phx').onclick=()=>{ph.data='';paintPhoto()};
  G('v17phf').onchange=e=>{const f=e.target.files&&e.target.files[0];if(f)resizePhoto(f,d=>{ph.data=d;paintPhoto()})};
  const nm=G('f_nom');if(nm)nm.addEventListener('input',()=>{if(!ph.data)paintPhoto()});
  paintPhoto();
  /* bouton carte en mode modification */
  if(id){const row=document.querySelector('#main .v16form>.row:last-child');if(row&&!G('v17cardb')){const b=document.createElement('button');b.id='v17cardb';b.textContent='🪪 Carte';b.setAttribute('type','button');b.onclick=()=>window.v17Card(id);row.insertBefore(b,row.lastElementChild)}}
}
function attachPhoto(m,id,nom){
  const fire=()=>{
    try{
      if(G('f_nom'))return false;
      if(ph.data===undefined)return true;
      const mm=id?(db.membres||[]).find(x=>x.id===id):(db.membres||[]).filter(x=>Z(x.nom)===Z(nom)).sort((a,b)=>(b.ts||0)-(a.ts||0))[0];
      if(!mm)return false;
      if(ph.data)mm.photo=ph.data;else delete mm.photo;
      save();ph={id:'',data:undefined};return true;
    }catch(e){warn('attach',e);return true}
  };
  [300,1100,2500].forEach(t0=>setTimeout(()=>{if(ph.data!==undefined)fire()},t0));
}

/* ---------- Carte de membre (QR) ---------- */
const addYear=(d,n)=>{const x=new Date((d||today())+'T00:00:00');x.setFullYear(x.getFullYear()+(n||1));return x.toISOString().slice(0,10)};
const rndCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let o='';const r=(window.crypto&&crypto.getRandomValues)?crypto.getRandomValues(new Uint8Array(10)):Array.from({length:10},()=>Math.random()*256);for(let i=0;i<10;i++)o+=A[r[i]%A.length];return o.slice(0,5)+'-'+o.slice(5)};
/* Émission de la carte : code QR personnel + validité d'un an (renouvelée automatiquement à l'échéance) */
function issueCard(m,persist){
  let ch=false;
  if(!m.qrk){m.qrk=rndCode();ch=true}
  if(!m.cardIssued||addYear(m.cardIssued,1)<today()){m.cardIssued=today();ch=true}
  if(ch&&persist!==false){try{save()}catch(e){}}
  return {code:m.qrk,from:m.cardIssued,to:addYear(m.cardIssued,1)};
}
window.v17IssueCard=issueCard;
/* Catégorie affichée sur la carte : Directeur + département, Chantre, Ancien, etc. */
function cardCat(m){
  const F=m.sexe==='F',out=[];
  const same=x=>!x.egl||!m.egl||Z(x.egl)===Z(m.egl);
  const dirs=(db.depts||[]).filter(d=>d&&d.resp&&Z(d.resp)===Z(m.nom)&&same(d)).map(d=>d.nom);
  const f=String(m.fonction||'').trim();
  if(f&&f!=='Directeur de département'&&f!=='Membre')out.push(f);
  if(f==='Directeur de département'||dirs.length){const dn=dirs.length?dirs.join(', '):(m.dept||'');out.push((F?'Directrice':'Directeur')+(dn?' — '+dn:''))}
  const u=(db.users||[]).find(x=>x&&Z(x.nom)===Z(m.nom)&&!x.blocked);
  if(u&&u.role==='pasteur'&&!out.includes('Pasteur'))out.push('Pasteur');
  if(u&&u.role==='ancien1'&&!out.some(x=>/ancien/i.test(x)))out.push('Ancien');
  if(isChor(m)&&!out.some(x=>/chantre/i.test(x)))out.push('Chantre');
  if(!out.length)out.push(m.categorie==='Enfants'?'Enfant':'Membre');
  return out.slice(0,3).join(' · ');
}
window.v17CardCat=cardCat;
function churchLogo(){try{return (db.set&&db.set.logo)||window.SDA_LOGO||''}catch(e){return ''}}
function cardHTML(m){
  const pri=getComputedStyle(document.documentElement).getPropertyValue('--pri').trim()||'#12324a',acc=getComputedStyle(document.documentElement).getPropertyValue('--acc').trim()||'#c8962e';
  const is=issueCard(m,true);
  const no='M-'+String(m.id||'').replace(/[^a-z0-9]/gi,'').slice(-6).toUpperCase();
  let tk='';try{tk=window.gqToken?window.gqToken(m):''}catch(e){}const qr=qrSvg(tk||('GEGISS|'+no),80);
  const photo=m.photo?`<img src="${E(m.photo)}" alt="">`:`<span>${E(initials(m.nom))}</span>`;
  const lg=churchLogo();
  return `<div class=c85><div class=c85h style="background:linear-gradient(135deg,${pri},${acc})"><div class=c85t><small>Carte de membre</small><b>${E(thisEgl(m)||'Église')}</b></div>${lg?`<span class=c85l><img src="${E(lg)}" alt=""></span>`:''}</div>
  <div class=c85b><div class=c85p style="background:hsl(${hue(m.nom)} 45% 38%)">${photo}</div><div class=c85i><b class=c85n>${E(m.nom)}</b><div class=c85c>${E(cardCat(m))}</div><div class=c85s>Membre depuis <b>${E(fr(m.date))}</b></div><div class=c85s>Baptisé(e) le <b>${E(fr(m.bapt))}</b></div></div><div class=c85q>${qr}<div class=c85k>${E(is.code)}</div></div></div>
  <div class=c85f><span>N° <b>${E(no)}</b></span><span>Valable du <b>${E(fr(is.from))}</b> au <b>${E(fr(is.to))}</b></span></div></div>`;
}
window.v17CardHTML=cardHTML;
const CARD_CSS='.c85{width:85.6mm;height:54mm;border-radius:4mm;overflow:hidden;border:.3mm solid #8a98a3;display:inline-block;margin:3mm;vertical-align:top;background:#fff;color:#16252f;page-break-inside:avoid;font:8.5pt/1.3 system-ui,Arial,sans-serif;position:relative;text-align:left;box-sizing:border-box}.c85 *{box-sizing:border-box}.c85h{height:13mm;color:#fff;padding:1.8mm 3mm;display:flex;align-items:center;justify-content:space-between;gap:2mm}.c85t{min-width:0}.c85t small{display:block;opacity:.92;font-size:6.5pt;letter-spacing:.12em;text-transform:uppercase}.c85t b{display:block;font:700 10pt Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.c85l{flex:0 0 10mm;width:10mm;height:10mm;border-radius:50%;background:#fff;display:grid;place-items:center;overflow:hidden}.c85l img{width:8.4mm;height:8.4mm;object-fit:contain}.c85b{display:flex;gap:2.5mm;padding:2.5mm 3mm 0;height:33mm}.c85p{flex:0 0 19mm;height:24mm;border-radius:2mm;overflow:hidden;display:grid;place-items:center;color:#fff;font:700 20pt Georgia,serif}.c85p img{width:100%;height:100%;object-fit:cover;display:block}.c85i{flex:1;min-width:0;line-height:1.35}.c85n{font:700 10pt Georgia,serif;display:block;margin-bottom:.8mm}.c85c{color:#12324a;font-weight:600;font-size:7.8pt;margin-bottom:1mm}.c85s{color:#5d6d78;font-size:7.2pt}.c85q{flex:0 0 16mm;align-self:flex-start}.c85q svg{width:16mm;height:16mm;display:block}.c85k{font:700 5.4pt/1.2 ui-monospace,Menlo,monospace;text-align:center;letter-spacing:.02em;margin-top:.4mm;color:#16252f}.c85f{position:absolute;left:0;right:0;bottom:0;height:7mm;background:#f1f4f6;border-top:.2mm solid #d5dce1;display:flex;justify-content:space-between;align-items:center;padding:0 3mm;font-size:6.6pt;color:#4a5b66}@page{size:A4;margin:10mm}';
if(!G('v21cardcss')){const st=document.createElement('style');st.id='v21cardcss';st.textContent=CARD_CSS.replace('@page{size:A4;margin:10mm}','');document.head.appendChild(st)}
window.v17Card=function(id){
  const m=(db.membres||[]).find(x=>x.id===id);if(!m)return;
  if(printRaw(cardHTML(m),'Carte de membre — '+m.nom,CARD_CSS)){try{log('Impression : carte de membre '+m.nom)}catch(e){}}
};
window.v17CardsAll=function(){
  const ids=[...document.querySelectorAll('#main tr[data-v17id]')].filter(r=>r.style.display!=='none').map(r=>r.dataset.v17id).slice(0,80);
  const L=ids.map(i=>(db.membres||[]).find(x=>x.id===i)).filter(Boolean);
  if(!L.length)return toast17('Aucun membre à imprimer','warn');
  if(printRaw(L.map(cardHTML).join(''),'Cartes de membre',CARD_CSS)){try{log('Impression : '+L.length+' carte(s) de membre')}catch(e){}}
};

/* ---------- Reçu de dons ---------- */
function donsOf(m,year){
  const out=[],ok=x=>(x.pers===m.nom)&&(!x.egl||!m.egl||Z(x.egl)===Z(m.egl)),yr=d=>String(d||'').slice(0,4)===String(year);
  (db.entrees||[]).filter(ok).forEach(e=>{if(+e.montant>0&&yr(e.date))out.push({d:e.date,n:['Dîme','Offrande'].includes(e.type)?e.type:'Autre contribution',dev:e.dev||'USD',v:+e.montant})});
  (db.camp||[]).filter(ok).forEach(e=>{if(+e.montant>0&&yr(e.date))out.push({d:e.date,n:'Camp meeting',dev:e.dev||'USD',v:+e.montant})});
  ((db.ecole&&db.ecole.contributions)||[]).filter(c=>c.memberId===m.id&&+c.montant>0&&yr(c.date)).forEach(c=>out.push({d:c.date,n:'École du Sabbat',dev:c.dev||'USD',v:+c.montant}));
  (db.chorFin||[]).filter(c=>c.s==='E'&&c.pers===m.nom&&(!c.egl||!m.egl||Z(c.egl)===Z(m.egl))&&+c.montant>0&&yr(c.date)).forEach(c=>out.push({d:c.date,n:'Chorale',dev:c.dev||'USD',v:+c.montant}));
  return out.sort((a,b)=>String(a.d).localeCompare(String(b.d)));
}
window.v17Receipt=function(id,year){
  const m=(db.membres||[]).find(x=>x.id===id);if(!m)return;
  year=year||(G('v17ry')&&G('v17ry').value)||new Date().getFullYear();
  const L=donsOf(m,year);if(!L.length)return toast17('Aucun don enregistré en '+year,'warn');
  const tot={},nat={};L.forEach(x=>{tot[x.dev]=(tot[x.dev]||0)+x.v;const k=x.n+'|'+x.dev;nat[k]=(nat[k]||0)+x.v});
  const ref='REC-'+year+'-'+String(m.id).replace(/[^a-z0-9]/gi,'').slice(-5).toUpperCase();
  const egl=thisEgl(m),f=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
  const qr=qrSvg('GEGISS|'+ref+'|'+asciiOf(m.nom).slice(0,28)+'|'+Object.keys(tot).map(d=>d+tot[d]).join(','),96);
  const css='.h{text-align:center;border-bottom:3px double #c8962e;padding-bottom:8px;margin-bottom:14px}.h b{font:700 15pt Georgia,serif;display:block}table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #9aa7b0;padding:5px 8px;text-align:left;font-size:10.5pt}th{background:#f1ece0}.t td{font-weight:700;background:#faf7ef}.f{display:flex;justify-content:space-between;align-items:flex-end;margin-top:26px;gap:20px}.sg{width:48%;text-align:center;border-top:1px solid #333;padding-top:4px}@page{size:A4;margin:14mm 12mm}';
  const html=`<div class=h><small>Mission Évangélique des Adventistes du 7ème Jour</small><b>Église locale de ${E(egl)}</b><div>REÇU ANNUEL DES CONTRIBUTIONS — ${E(year)}</div></div>
  <p>Référence : <b>${E(ref)}</b> · Édité le ${E(fr(today()))}</p><p>Nous attestons avoir reçu de <b>${E(m.nom)}</b>${m.tel?' (tél. '+E(m.tel)+')':''}, pendant l’année <b>${E(year)}</b>, les contributions suivantes :</p>
  <table><tr><th>Nature</th><th>Devise</th><th>Total</th></tr>${Object.keys(nat).map(k=>{const [n,d]=k.split('|');return `<tr><td>${E(n)}</td><td>${E(d)}</td><td>${f(nat[k])}</td></tr>`}).join('')}${Object.keys(tot).map(d=>`<tr class=t><td colspan=2>TOTAL ${E(d)}</td><td>${f(tot[d])}</td></tr>`).join('')}</table>
  <h4>Détail des versements</h4><table><tr><th>Date</th><th>Nature</th><th>Montant</th></tr>${L.map(x=>`<tr><td>${E(fr(x.d))}</td><td>${E(x.n)}</td><td>${f(x.v)} ${E(x.dev)}</td></tr>`).join('')}</table>
  <div class=f><div class=sg>Trésorier(ère)</div><div>${qr}</div><div class=sg>Pasteur / Ancien</div></div><p style="color:#5d6d78;font-size:9pt;margin-top:12px">Ce reçu est généré par GEGISS à partir des enregistrements de l’église. Le code QR contient la référence pour vérification.</p>`;
  if(printRaw(html,'Reçu '+ref,css)){try{log('Reçu de dons généré : '+m.nom+' '+year)}catch(e){}}
};

/* ---------- Partage WhatsApp ---------- */
function shareOpen(text){
  const u='https://wa.me/?text='+encodeURIComponent(text);
  const w=window.open(u,'_blank');
  if(!w){try{navigator.clipboard.writeText(text);toast17('📋 Texte copié : collez-le dans WhatsApp','warn')}catch(e){toast17('Impossible d’ouvrir WhatsApp','err')}}
}
function progText(eg){
  const s=((db.progSem||{})[eg])||{},p=((db.progPas||{})[eg])||{};
  let x='📅 *Programme de la semaine — '+eg+'*\n\n'+(s.contenu||'Programme à venir.');
  if(p.contenu&&p.statut==='Publié')x+='\n\n🙏 *Programme du Pasteur*\n'+p.contenu;
  return x+'\n\n_Envoyé depuis GEGISS_';
}
window.v17ShareProg=function(eg){shareOpen(progText(typeof eg==='string'&&eg?eg:egNow()))};
window.v17ShareVerse=function(){const v=verseOfDay();shareOpen('📖 *'+t('verse')+'*\n\n« '+v[0]+' »\n— '+v[1]+' (Louis Segond 1910)\n\n_GEGISS_')};
window.v17Wa=function(id){const m=(db.membres||[]).find(x=>x.id===id);if(!m)return;const u=waLink(m.tel,'Bonjour '+m.nom+', ');if(u)window.open(u,'_blank')};

/* ---------- Verset du jour (Louis Segond 1910) ---------- */
const VERSES=[
['Car Dieu a tant aimé le monde qu’il a donné son Fils unique, afin que quiconque croit en lui ne périsse point, mais qu’il ait la vie éternelle.','Jean 3.16'],
['L’Éternel est mon berger : je ne manquerai de rien.','Psaume 23.1'],
['Je puis tout par celui qui me fortifie.','Philippiens 4.13'],
['Confie-toi en l’Éternel de tout ton cœur, et ne t’appuie pas sur ta sagesse.','Proverbes 3.5'],
['Ne crains rien, car je suis avec toi ; ne promène pas des regards inquiets, car je suis ton Dieu ; je te fortifie, je viens à ton secours.','Ésaïe 41.10'],
['Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos.','Matthieu 11.28'],
['Ta parole est une lampe à mes pieds, et une lumière sur mon sentier.','Psaume 119.105'],
['Nous savons, du reste, que toutes choses concourent au bien de ceux qui aiment Dieu.','Romains 8.28'],
['Car je connais les projets que j’ai formés sur vous, dit l’Éternel, projets de paix et non de malheur, afin de vous donner un avenir et de l’espérance.','Jérémie 29.11'],
['Cherchez premièrement le royaume et la justice de Dieu ; et toutes ces choses vous seront données par-dessus.','Matthieu 6.33'],
['Dieu est pour nous un refuge et un appui, un secours qui ne manque jamais dans la détresse.','Psaume 46.2'],
['Or la foi est une ferme assurance des choses qu’on espère, une démonstration de celles qu’on ne voit pas.','Hébreux 11.1'],
['Voici, je me tiens à la porte, et je frappe. Si quelqu’un entend ma voix et ouvre la porte, j’entrerai chez lui.','Apocalypse 3.20'],
['Que chacun donne comme il l’a résolu en son cœur, sans tristesse ni contrainte ; car Dieu aime celui qui donne avec joie.','2 Corinthiens 9.7'],
['Remets ton sort à l’Éternel, mets en lui ta confiance, et il agira.','Psaume 37.5'],
['Si quelqu’un d’entre vous manque de sagesse, qu’il la demande à Dieu, qui donne à tous simplement et sans reproche, et elle lui sera donnée.','Jacques 1.5'],
['Déchargez-vous sur lui de tous vos soucis, car lui-même prend soin de vous.','1 Pierre 5.7'],
['Que votre lumière luise ainsi devant les hommes, afin qu’ils voient vos bonnes œuvres, et qu’ils glorifient votre Père qui est dans les cieux.','Matthieu 5.16'],
['Souviens-toi du jour du repos pour le sanctifier.','Exode 20.8'],
['Ceux qui se confient en l’Éternel renouvellent leur force. Ils prennent le vol comme les aigles.','Ésaïe 40.31'],
['Celui qui demeure sous l’abri du Très-Haut repose à l’ombre du Tout-Puissant.','Psaume 91.1'],
['Car ce n’est pas un esprit de timidité que Dieu nous a donné, mais un esprit de force, d’amour et de sagesse.','2 Timothée 1.7'],
['Tout ce que vous faites, faites-le de bon cœur, comme pour le Seigneur et non pour des hommes.','Colossiens 3.23'],
['Je lève mes yeux vers les montagnes… D’où me viendra le secours ? Mon secours vient de l’Éternel, qui a fait les cieux et la terre.','Psaume 121.1-2'],
['Dieu est amour.','1 Jean 4.8'],
['Ce que l’Éternel demande de toi, c’est que tu pratiques la justice, que tu aimes la miséricorde, et que tu marches humblement avec ton Dieu.','Michée 6.8']
];
function verseOfDay(){const d=new Date(),n=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5);return VERSES[n%VERSES.length]}
const verseCard=()=>{const v=verseOfDay();return `<div class="card v17verse"><div class=row><small>📖 ${E(t('verse'))}</small><button type=button onclick="v17ShareVerse()" style="width:auto;padding:4px 10px" title="${E(t('share'))}">📲</button></div><q>${E(v[0])}</q><small>${E(v[1])} · Louis Segond 1910</small></div>`};

/* ---------- Rappels de la semaine ---------- */
function daysUntil(ds){
  if(!ds)return null;const m=String(ds).match(/^(\d{4})-(\d{2})-(\d{2})/);if(!m)return null;
  const n=new Date();n.setHours(0,0,0,0);let o=new Date(n.getFullYear(),+m[2]-1,+m[3]);if(o<n)o=new Date(n.getFullYear()+1,+m[2]-1,+m[3]);
  return {d:Math.round((o-n)/864e5),age:o.getFullYear()-(+m[1]),dd:+m[3],mm:+m[2]};
}
const when=d=>d===0?'aujourd’hui':d===1?'demain':'dans '+d+' jours';
function remindersHTML(){
  const L=[],M=ownL(db.membres).filter(m=>m&&m.nom&&!['Radié','Transféré'].includes(m.statut));
  M.forEach(m=>{const b=daysUntil(m.naiss);if(b&&b.d<=7)L.push({k:b.d,ico:'🎂',t:'Anniversaire : '+m.nom+(b.age>0&&b.age<120?' ('+b.age+' ans)':''),s:b.dd+' '+MOIS[b.mm-1]+' — '+when(b.d),go:'membres'})});
  ownL(db.jaClubs).forEach(j=>{const b=daysUntil(j.dn);if(b&&b.d<=7)L.push({k:b.d,ico:'🎂',t:'Anniversaire J.A : '+j.nom+(b.age>0&&b.age<120?' ('+b.age+' ans)':''),s:b.dd+' '+MOIS[b.mm-1]+' — '+when(b.d),go:'depts'})});
  M.forEach(m=>{const b=daysUntil(m.bapt);if(b&&b.d<=7&&b.age>0&&b.age<100)L.push({k:b.d+.1,ico:'💧',t:'Anniversaire de baptême : '+m.nom+' ('+b.age+' an'+(b.age>1?'s':'')+')',s:b.dd+' '+MOIS[b.mm-1]+' — '+when(b.d),go:'membres'})});
  ownL(db.membres).filter(m=>m&&m.statut==='Censuré'&&m.censFin).forEach(m=>{const j=Math.ceil((new Date(m.censFin+'T00:00')-Date.now())/864e5);if(j<=14)L.push({k:20+j,ico:'⏳',t:'Censure de '+m.nom+(j>0?' : fin dans '+j+' jour(s)':' : période terminée'),s:'Fin le '+fr(m.censFin),go:'membres'})});
  try{
    if((['admin','secretaire','pasteur'].includes(me.role)||GL(['secretariat'],'view'))){
      const c=(db.corr||[]).filter(x=>x&&x.type==='Transfert de membre'&&x.membre&&Z(x.a)===Z(egNow())&&x.st!=='Traité').length;
      if(c)L.push({k:-2,ico:'📥',t:c+' membre(s) transféré(s) à inscrire',s:'Secrétariat › « Inscrire membre transféré »',go:'secretariat'});
    }
    if((['admin','pasteur'].includes(me.role)||GL(['secretariat'],'view'))){
      const c=ownL(db.docs).filter(d=>d.st==='Envoyé au Pasteur').length;
      if(c)L.push({k:-1,ico:'✍️',t:c+' document(s) à signer',s:'En attente de votre validation',go:'accueil'});
    }
  }catch(e){}
  L.sort((a,b)=>a.k-b.k);
  const body=L.length?L.slice(0,8).map(x=>`<div class=v17rl onclick="go('${x.go}')"><b>${x.ico}</b><div>${E(x.t)}<br><small>${E(x.s)}</small></div></div>`).join(''):`<p class=mut style="margin:0">✅ ${E(t('allgood'))}</p>`;
  return `<div class="card v17rem"><h3>🔔 ${E(t('reminders'))}</h3>${body}</div>`;
}

/* ---------- Liste des membres : filtres, tri, pastilles, actions ---------- */
let mf={q:'',st:'',dp:'',chor:false,ja:false,so:'nom'};
function decorMembers(){
  if(typeof cur==='undefined'||cur!=='membres')return;
  const main=G('main');if(!main)return;
  const table=[...main.querySelectorAll('table')].find(tb=>tb.querySelector('button[onclick*="frm(\'membres\'"]'));
  if(!table||table.dataset.v17)return;
  table.dataset.v17=1;
  const heads=[...table.querySelectorAll('tr:first-child th')].map(h=>Z(h.textContent));
  const iSt=heads.findIndex(h=>h.startsWith('statut'));
  const rows=[...table.querySelectorAll('tr')].slice(1);
  rows.forEach(tr=>{
    const b=tr.querySelector('button[onclick*="frm(\'membres\'"]');const mt=b&&(b.getAttribute('onclick')||'').match(/frm\('membres','([^']+)'\)/);if(!mt)return;
    const m=(db.membres||[]).find(x=>x.id===mt[1]);if(!m)return;
    tr.dataset.v17id=m.id;
    const c0=tr.cells[0];if(c0&&!c0.querySelector('.v17mn'))c0.innerHTML='<div class=v17mn>'+avatarHTML(m)+'<span>'+E(m.nom)+'</span></div>';
    if(iSt>=0&&tr.cells[iSt]){const s=statLabel(m);tr.cells[iSt].innerHTML='<span class="v17pill '+pillCls(s)+'">'+E(s)+'</span>'}
    const last=tr.cells[tr.cells.length-1];
    if(last&&!last.querySelector('.v17act')){
      const w=document.createElement('span');w.className='v17act';
      w.innerHTML='<button type=button title="Carte de membre" onclick="v17Card(\''+m.id+'\')">🪪</button><button type=button title="Reçu de dons" onclick="v17Receipt(\''+m.id+'\')">🧾</button>'+(m.tel?'<button type=button title="WhatsApp" onclick="v17Wa(\''+m.id+'\')">💬</button>':'');
      last.appendChild(w);
    }
  });
  /* affichage en cartes sur téléphone */
  let items=rows;
  if(innerWidth<700){
    const wrap=document.createElement('div');wrap.className='v17cards';
    items=rows.filter(tr=>tr.dataset.v17id).map(tr=>{
      const m=(db.membres||[]).find(x=>x.id===tr.dataset.v17id),s=statLabel(m);
      const c=document.createElement('div');c.className='v17mc';c.dataset.v17id=m.id;
      c.innerHTML=avatarHTML(m)+'<div class=v17mi><b>'+E(m.nom)+'</b><div class=v17ms><span class="v17pill '+pillCls(s)+'">'+E(s)+'</span>'+(m.dept||m.departement?' · '+E(m.dept||m.departement):'')+(m.tel?' · '+E(m.tel):'')+'</div></div><div class=v17mx></div>';
      const x=c.querySelector('.v17mx');
      tr.querySelectorAll('button').forEach(b=>{if(!b.closest('.v17act'))x.appendChild(b.cloneNode(true))});
      x.insertAdjacentHTML('beforeend','<button type=button title="Carte de membre" onclick="v17Card(\''+m.id+'\')">🪪</button><button type=button title="Reçu de dons" onclick="v17Receipt(\''+m.id+'\')">🧾</button>'+(m.tel?'<button type=button title="WhatsApp" onclick="v17Wa(\''+m.id+'\')">💬</button>':''));
      wrap.appendChild(c);return c;
    });
    const tw=table.closest('.tw')||table;tw.style.display='none';tw.insertAdjacentElement('afterend',wrap);
  }
  /* barre de filtres */
  if(G('v17mf'))G('v17mf').remove();
  const depts=[...new Set(ownL(db.membres).map(m=>m.dept||m.departement).filter(Boolean))].sort();
  const sts=['Actif','Inactif','Censuré','Radié','Transféré','Témoignage'];
  const bar=document.createElement('div');bar.id='v17mf';bar.className='card v17f';
  bar.innerHTML=`<div class=row><input id=v17fq type=search placeholder="🔍 Nom ou téléphone" value="${E(mf.q)}"><select id=v17fs><option value="">Tous les statuts</option>${sts.map(s=>`<option${mf.st===s?' selected':''}>${s}</option>`).join('')}</select><select id=v17fd><option value="">Tous les départements</option>${depts.map(d=>`<option${mf.dp===d?' selected':''}>${E(d)}</option>`).join('')}</select></div>
  <div class=row style="margin-top:8px"><button type=button class="chipb${mf.chor?' on':''}" id=v17fc>🎵 Chantres</button><button type=button class="chipb${mf.ja?' on':''}" id=v17fj>🧭 J.A</button><select id=v17fo style="flex:0 1 190px"><option value=nom${mf.so==='nom'?' selected':''}>Tri : Nom A → Z</option><option value=nomd${mf.so==='nomd'?' selected':''}>Tri : Nom Z → A</option><option value=new${mf.so==='new'?' selected':''}>Tri : plus récents</option><option value=old${mf.so==='old'?' selected':''}>Tri : plus anciens</option></select><button type=button onclick="v17CardsAll()" title="Imprimer les cartes des membres affichés">🪪 Cartes</button><span id=v17cnt class=mut style="margin-left:auto"></span></div>`;
  main.insertBefore(bar,main.firstChild);
  const apply=()=>{
    mf.q=G('v17fq').value;mf.st=G('v17fs').value;mf.dp=G('v17fd').value;mf.so=G('v17fo').value;
    const q=Z(mf.q);let n=0;
    const list=items.filter(tr=>tr.dataset.v17id);
    list.forEach(tr=>{
      const m=(db.membres||[]).find(x=>x.id===tr.dataset.v17id);if(!m){return}
      let ok=true;
      if(q&&!(Z(m.nom).includes(q)||Z(m.tel).includes(q)))ok=false;
      if(ok&&mf.st&&statLabel(m)!==mf.st)ok=false;
      if(ok&&mf.dp&&(m.dept||m.departement)!==mf.dp)ok=false;
      if(ok&&mf.chor&&!isChor(m))ok=false;
      if(ok&&mf.ja&&!isJa(m))ok=false;
      tr.style.display=ok?'':'none';if(ok)n++;
    });
    const key=tr=>{const m=(db.membres||[]).find(x=>x.id===tr.dataset.v17id)||{};return m};
    const cmp={nom:(a,b)=>String(key(a).nom).localeCompare(String(key(b).nom),'fr'),nomd:(a,b)=>String(key(b).nom).localeCompare(String(key(a).nom),'fr'),new:(a,b)=>String(key(b).date||'').localeCompare(String(key(a).date||''))||(key(b).ts||0)-(key(a).ts||0),old:(a,b)=>String(key(a).date||'').localeCompare(String(key(b).date||''))||(key(a).ts||0)-(key(b).ts||0)}[mf.so];
    if(cmp){const p=list[0]&&list[0].parentNode;if(p)list.slice().sort(cmp).forEach(tr=>p.appendChild(tr))}
    G('v17cnt').textContent=n+' / '+list.length+' membre(s)';
    const host=innerWidth<700?(items[0]&&items[0].parentNode)||table:table,em=host.parentElement&&host.parentElement.querySelector('.v17nores');
    if(!n&&!em){const d=document.createElement('p');d.className='mut v17nores';d.textContent='🔎 Aucun membre ne correspond aux filtres.';host.insertAdjacentElement('afterend',d)}
    if(n&&em)em.remove();
  };
  ['v17fq','v17fs','v17fd','v17fo'].forEach(i=>G(i).addEventListener(i==='v17fq'?'input':'change',apply));
  G('v17fc').onclick=()=>{mf.chor=!mf.chor;G('v17fc').classList.toggle('on',mf.chor);apply()};
  G('v17fj').onclick=()=>{mf.ja=!mf.ja;G('v17fj').classList.toggle('on',mf.ja);apply()};
  apply();
}

/* ---------- Tableau de bord : verset, rappels, salutation ---------- */
function decorDash(){
  if(typeof cur==='undefined'||cur!=='accueil'||!isIn())return;
  const main=G('main');if(!main)return;
  /* salutation traduite + bénédiction */
  const h2=main.querySelector('.hero h2,h2');
  if(h2&&!h2.dataset['v17'+lang()]){
    h2.dataset['v17'+lang()]=1;
    if(lang()!=='fr')h2.textContent=h2.textContent.replace(/^(Bonjour|Bon après-midi|Bonsoir|Habari|Mbote)/,t('hello'));
    if(!main.querySelector('.v17bl')){const day=new Date().getDay(),s=document.createElement('small');s.className='v17bl';s.style.display='block';s.textContent='🙏 '+((day===5||day===6)?t('sabbath'):t('bless'));h2.insertAdjacentElement('afterend',s)}
    else{const s=main.querySelector('.v17bl'),day=new Date().getDay();s.textContent='🙏 '+((day===5||day===6)?t('sabbath'):t('bless'))}
  }
  let box=G('v17dsh');
  const html=verseCard()+remindersHTML();
  if(!box){
    box=document.createElement('div');box.id='v17dsh';
    const anchor=main.querySelector('.v15dash')||main.querySelector('.hero');
    if(anchor&&anchor.parentElement===main)anchor.insertAdjacentElement('afterend',box);else if(anchor&&anchor.closest('.card'))anchor.closest('.card').insertAdjacentElement('afterend',box);else main.insertBefore(box,main.firstChild);
  }
  if(box.dataset.h!==html){box.dataset.h=html;box.innerHTML=html}
  /* rappel de sauvegarde */
  const roles=['admin','pasteur','secretaire','tresorier'];
  if(roles.includes(me.role)&&!G('v17bk')&&(db.membres||[]).length>0){
    const le=lastExportTs(),dis=+LS('egl_v17_bkdis')||0;
    if((!le||Date.now()-le>7*864e5)&&Date.now()-dis>864e5){
      const w=document.createElement('div');w.id='v17bk';w.className='v17warn';
      w.innerHTML='<span style="flex:1 1 220px">💾 <b>Pensez à sauvegarder.</b> Dernière sauvegarde fichier : '+(le?E(ago(le)):'aucune')+'.</span><button type=button class=pri onclick="v17Export()" style="width:auto">Exporter maintenant</button><button type=button style="width:auto" onclick="this.parentElement.remove();try{localStorage.setItem(\'egl_v17_bkdis\',Date.now())}catch(e){}">Plus tard</button>';
      main.insertBefore(w,main.firstChild);
    }
  }
  /* animation des compteurs, une seule fois à l'ouverture de la page */
  if(false){
    main.querySelectorAll('.v15k .n').forEach(el=>{
      if(el.dataset.v17a)return;el.dataset.v17a=1;const v=parseInt(el.textContent.replace(/\s/g,''),10);
      if(!(v>0)||v>100000||String(v)!==el.textContent.replace(/\s/g,''))return;
      const t0=performance.now();el.textContent='0';
      const step=n=>{const p=Math.min(1,(n-t0)/650);el.textContent=Math.round(v*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step);else el.textContent=String(v)};requestAnimationFrame(step);
    });
  }
}

/* ---------- Programme : bouton WhatsApp ---------- */
function decorProg(){
  if(typeof cur==='undefined'||cur!=='calendrier'||!isIn())return;
  const main=G('main');if(!main||G('v17shbar'))return;
  const d=document.createElement('div');d.id='v17shbar';d.className='card v17bar';
  d.innerHTML='<div class=row><span>📲 Envoyer le programme aux membres</span><button type=button class=ok onclick="v17ShareProg()" style="width:auto">Partager sur WhatsApp</button></div>';
  main.insertBefore(d,main.firstChild);
}

/* ---------- Écrans vides et boutons d'aide ---------- */
const ADD={membres:['Ajouter un membre',"frm('membres')"],bapteme:['Enregistrer un baptisé',"frm('bapteme')"],acts:['Planifier une activité',"frm('acts')"],depts:['Créer un département',"frm('depts')"],camp:['Enregistrer une contribution',"frm('camp')"],finance:['Enregistrer une entrée',"frm('finance')"],statsSec:['Enregistrer un culte',"frm('statsSec')"]};
function decorEmpty(){
  const main=G('main');if(!main||!isIn())return;
  main.querySelectorAll(':scope .card>p.mut').forEach(p=>{
    if(p.dataset.v17e)return;const x=p.textContent.trim();
    if(!/^Aucun(e)?\b/.test(x)||x.length>110||p.closest('.v16form')||p.closest('#v17dsh'))return;
    p.dataset.v17e=1;
    const k=(typeof cur!=='undefined'&&cur)||'',a=(window._dep&&k==='depts')?null:ADD[k];let ok0=true;
    const hh=((p.closest('.card')||{}).querySelector?(p.closest('.card').querySelector('h2,h3')||{}).textContent:'')||'';
    if(k==='finance'||(k==='camp'&&/Ravitaillements et transferts|Fonds à envoyer/.test(hh)))ok0=false;
    const ok=a&&ok0&&(canA(k,'add')||bpUD(k));
    const ico=(IC&&IC[k])||'📭';
    const d=document.createElement('div');d.className='v17empty';
    d.innerHTML='<div class=v17ei>'+ico+'</div><b>'+E(x.replace(/\.$/,''))+'</b><p>'+E(t('nothing'))+(ok?' — commencez ici.':'.')+'</p>'+(ok?'<button type=button class=pri onclick="'+a[1]+'" style="width:auto">＋ '+E(a[0])+'</button>':'');
    p.replaceWith(d);
  });
}
function decorHelp(){
  const main=G('main');if(!main||!isIn()||main.querySelector('.v17q'))return;
  const h=[...main.querySelectorAll('h2,h3')].find(x=>!x.closest('.v16form')&&!x.closest('#v17dsh')&&!x.closest('.v17rem'));
  if(!h)return;
  const b=document.createElement('button');b.type='button';b.className='v17q';b.textContent='?';b.title=t('help');b.setAttribute('aria-label',t('help'));b.onclick=e=>{e.stopPropagation();openHelp()};
  h.appendChild(b);
}

/* ---------- Espace membre : verset, semaine, reçu ---------- */
function decorPortal(mid){
  const root=G('root');if(!root||G('v17pv'))return;
  const m=(db.membres||[]).find(x=>x.id===mid);if(!m)return;
  const cards=[...root.querySelectorAll('.card')];
  const hero=cards.find(c=>c.classList.contains('v16hero2'))||cards.find(c=>/Bonjour|Habari|Mbote/.test((c.querySelector('h2')||{}).textContent||''));
  if(hero){
    const h=hero.querySelector('h2');
    if(h&&lang()!=='fr')[...h.childNodes].forEach(n=>{if(n.nodeType===3)n.textContent=n.textContent.replace(/^\s*Bonjour/,' '+t('hello'))});
    const day=new Date().getDay(),s=document.createElement('div');s.style.cssText='font-size:13px;opacity:.9;margin-top:4px;color:#fff';s.textContent='🙏 '+((day===5||day===6)?t('sabbath'):t('bless'));hero.appendChild(s);
    const w=document.createElement('div');w.id='v17pv';w.innerHTML=verseCard();hero.insertAdjacentElement('afterend',w);
  }
  /* cette semaine */
  const eg=m.egl||egNow(),prog=((db.progSem||{})[eg]||{}).contenu||'';
  const acts=(db.acts||[]).filter(a=>a&&a.date>=today()&&(!a.egl||Z(a.egl)===Z(eg))&&(!a.dept||Z(a.dept)===Z(m.dept))).sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(0,4);
  const week=document.createElement('div');week.className='card';week.id='v17wk';
  week.style.cssText='border-radius:20px;padding:18px;text-align:left';
  week.innerHTML=`<h3 style="margin:0 0 8px">📅 ${E(t('week'))}</h3>${prog?`<p style="white-space:pre-wrap;margin:0 0 8px">${E(prog.length>260?prog.slice(0,260)+'…':prog)}</p>`:'<p class=mut style="margin:0 0 8px">Le programme de la semaine n’est pas encore publié.</p>'}${acts.length?'<h4 style="margin:8px 0 4px">'+E(m.dept?'Activités de '+m.dept:'Activités')+'</h4>'+acts.map(a=>`<div class=v17rl style="cursor:default"><b>📌</b><div>${E(a.nom)}<br><small>${E(fr(a.date))}${a.lieu?' · '+E(a.lieu):''}</small></div></div>`).join(''):''}<div class=row style="margin-top:8px"><button type=button onclick="v17ShareProg('${E(eg).replace(/'/g,'’')}')">📲 ${E(t('share'))}</button></div>`;
  const info=G('v15mi');(info||hero||root.firstElementChild).insertAdjacentElement('afterend',week);
  /* reçu des dons */
  const fin=[...root.querySelectorAll('.card')].find(c=>/Mon état financier/.test(c.textContent));
  if(fin&&!G('v17rc')){
    const y=new Date().getFullYear(),d=document.createElement('div');d.id='v17rc';d.className='row';d.style.marginTop='10px';
    d.innerHTML=`<select id=v17ry style="width:auto">${[y,y-1,y-2].map(v=>`<option>${v}</option>`).join('')}</select><button type=button class=pri onclick="v17Receipt('${m.id}')" style="width:auto">🧾 Mon reçu de dons</button>`;
    fin.appendChild(d);
  }
}

/* ---------- Divers : cloche, état de sauvegarde, hors ligne ---------- */
function decorMisc(){
  document.querySelectorAll('body>*').forEach(el=>{
    if(el.classList.contains('v17bell')||el.id==='root'||el.tagName==='SCRIPT'||el.tagName==='STYLE')return;
    try{if((el.textContent||'').trim()==='🔔'&&getComputedStyle(el).position==='fixed')el.classList.add('v17bell')}catch(e){}
  });
  const who=document.querySelector('nav .who');
  if(who){let s=G('v17sv');if(!s){s=document.createElement('small');s.id='v17sv';s.style.display='block';who.appendChild(s)}s.textContent='🛡️ '+t('backup')+' : '+ago(lastSaveTs())}
}
function onlineState(){const loc=/^(localhost|127\.|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);document.body.classList.toggle('v17offline',!navigator.onLine&&!loc)}
window.addEventListener('offline',()=>{onlineState();toast17('📴 '+t('offline'),'warn')});
window.addEventListener('online',()=>{onlineState();toast17('🌐 '+t('online'))});
onlineState();

/* ---------- Manifeste (installation sur l'écran d'accueil) ---------- */
try{
  const logo=(typeof INTRO_LOGO!=='undefined')?INTRO_LOGO:'';
  const mf2={name:'GEGISS — Gestion de l’Église',short_name:'GEGISS',display:'standalone',orientation:'portrait',start_url:location.href.split('#')[0],background_color:'#12324a',theme_color:'#12324a',lang:'fr',icons:logo?[{src:logo,sizes:'512x512',type:'image/webp',purpose:'any'}]:[]};
  const l=document.createElement('link');l.rel='manifest';l.href=URL.createObjectURL(new Blob([JSON.stringify(mf2)],{type:'application/manifest+json'}));document.head.appendChild(l);
  if(logo){const a=document.createElement('link');a.rel='apple-touch-icon';a.href=logo;document.head.appendChild(a)}
  const m1=document.createElement('meta');m1.name='apple-mobile-web-app-capable';m1.content='yes';document.head.appendChild(m1);
  const m2=document.createElement('meta');m2.name='mobile-web-app-capable';m2.content='yes';document.head.appendChild(m2);
}catch(e){warn('manifest',e)}

/* ---------- Orchestrateur ---------- */
let busy=false,tmr=null,tourT=null;
const obs=new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(decorate,120)});
function observe(){const r=G('root');if(r)obs.observe(r,{childList:true,subtree:true})}
function decorate(){
  if(busy)return;busy=true;obs.disconnect();
  try{
    [applyLook,ensureBN,ensureHeaderBtns,ensureTB,decorMembers,decorDash,decorProg,decorEmpty,decorHelp,decorMisc].forEach(f=>{try{f()}catch(e){warn(f.name,e)}});
    /* visite guidée à la première connexion */
    if(isIn()&&!LS('egl_v17_tour_'+me.id)&&!tourT&&cur==='accueil'&&G('main')&&G('main').querySelector('.v15dash')){
      tourT=setTimeout(()=>{tourT=null;try{startTour(false)}catch(e){warn('tour',e)}},1500);
    }
  }finally{observe();busy=false}
}
window.v17Refresh=decorate;
window.addEventListener('resize',()=>{clearTimeout(tmr);tmr=setTimeout(decorate,150)});
setInterval(()=>{try{if(isIn()){const s=G('v17sv');if(s)s.textContent='🛡️ '+t('backup')+' : '+ago(lastSaveTs())}}catch(e){}},20000);

/* ---------- Accroches sur les fonctions existantes ---------- */
const _go=window.go;
if(typeof _go==='function'&&!_go.__v17){
  const g=function(){
    const r=_go.apply(this,arguments);
    try{window._v17goAt=Date.now();const m=G('main');if(m){m.classList.remove('v17in');void m.offsetWidth;m.classList.add('v17in');setTimeout(()=>m.classList.remove('v17in'),600)}}catch(e){}
    try{clearTimeout(tmr);tmr=setTimeout(decorate,30)}catch(e){}
    return r;
  };
  g.__v17=1;window.go=g;
}
const _frm=window.frm;
if(typeof _frm==='function'&&!_frm.__v17){
  const f=function(m,id){const r=_frm.apply(this,arguments);try{if(m==='membres'){addPhotoBlock(id)}}catch(e){warn('frm17',e)}return r};
  f.__v17=1;window.frm=f;
}
const _sv=window.sv;
if(typeof _sv==='function'&&!_sv.__v17){
  const s=function(m,id){
    const nom=(G('f_nom')||{}).value||'';
    const r=_sv.apply(this,arguments);
    try{
      if(m==='membres')attachPhoto(m,id,nom);
      [260,900].forEach(t0=>setTimeout(()=>{try{
        const f0=S[m]&&S[m].f&&S[m].f[0][0];
        if(f0&&!G('f_'+f0)&&!window._v17sv){window._v17sv=1;toast17('✅ '+t('saved'));setTimeout(()=>{window._v17sv=0},1500)}
      }catch(e){}},t0));
    }catch(e){warn('sv17',e)}
    return r;
  };
  s.__v17=1;window.sv=s;
}
['memberHome'].forEach(n=>{
  const f=window[n];if(typeof f!=='function'||f.__v17)return;
  const w=function(mid){const r=f.apply(this,arguments);try{decorPortal(mid)}catch(e){warn('portail17',e)}try{ensureTB()}catch(e){}return r};
  w.__v17=1;window[n]=w;
});
['memberUI','loginUI','landing','memberNone','memberNoCode','memberNoCodeFor'].forEach(n=>{
  const f=window[n];if(typeof f!=='function'||f.__v17)return;
  const w=function(){const r=f.apply(this,arguments);try{ensureTB()}catch(e){}return r};
  w.__v17=1;window[n]=w;
});
const _rp=window.rpCal;
if(typeof _rp==='function'&&!_rp.__v17){
  const w=function(){const r=_rp.apply(this,arguments);try{const b=G('pcBox'),eg=(G('f_pceg')||{}).value||(db.eg&&db.eg.nom)||'';if(b&&!G('v17pcs')){const d=document.createElement('div');d.id='v17pcs';d.className='row';d.style.margin='8px 0';const bt=document.createElement('button');bt.type='button';bt.className='ok';bt.textContent='📲 Partager sur WhatsApp';bt.onclick=()=>window.v17ShareProg(eg);d.appendChild(bt);b.insertAdjacentElement('afterend',d)}}catch(e){warn('rpCal17',e)}return r};
  w.__v17=1;window.rpCal=w;
}
/* ---------- Démarrage ---------- */
observe();decorate();
setTimeout(decorate,600);
})();

