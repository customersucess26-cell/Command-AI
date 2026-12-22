/* Idiomas do Modo Offline: português (original), español e English.
   O app é escrito em português. Em ES e EN, este arquivo troca os textos na tela usando os dicionários
   i18n-es.js e i18n-en.js (chave = código do texto original). Nada sai do aparelho.
   Também guarda o país escolhido, que define os telefones de emergência mostrados. */
(function(){
const LS='modooffline.idioma';
let cfg={};try{cfg=JSON.parse(localStorage.getItem(LS)||'{}')||{}}catch(e){}
const nav=(navigator.languages&&navigator.languages[0])||navigator.language||'pt-BR';
const navL=nav.slice(0,2).toLowerCase(),navP=(nav.split('-')[1]||'').toUpperCase();
const LANGS=['pt','es','en'];
const PAISES_OK=['BR','PT','ES','MX','AR','CO','CL','US','GB'];
const lang=LANGS.includes(cfg.l)?cfg.l:(LANGS.includes(navL)?navL:'en');
let pais=PAISES_OK.includes(cfg.p)||cfg.p==='XX'?cfg.p:(PAISES_OK.includes(navP)?navP:navP?'XX':({pt:'BR',en:'US'}[lang]||'XX'));
if(navP==='UK'&&!cfg.p)pais='GB';

/* Mesmo código usado em i18n-build.py para gerar as chaves dos dicionários. */
function cyrb53(str){let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}
 h1=Math.imul(h1^(h1>>>16),2246822507);h1^=Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507);h2^=Math.imul(h1^(h1>>>13),3266489909);
 return (4294967296*(2097151&h2)+(h1>>>0)).toString(36)}
const limpa=s=>s.replace(/\s+/g,' ').trim();
const DIC=lang==='es'?(window.I18N_ES||{}):lang==='en'?(window.I18N_EN||{}):null;
const PADS=(window.I18N_PAD||[]).map(p=>{const partes=p.split('{}').map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));return {k:cyrb53(p),re:new RegExp('^'+partes.join('(.+?)')+'$'),ini:p.indexOf('{}')===0?'':p.slice(0,Math.min(4,p.indexOf('{}')<0?p.length:p.indexOf('{}')))}});
const cache=new Map();
function tr(txt){
 if(!DIC||!txt)return txt;
 const c=limpa(txt);if(!c||!/[A-Za-zÀ-ú]/.test(c))return txt;
 if(cache.has(c))return cache.get(c);
 let r=DIC[cyrb53(c)];
 if(r===undefined){for(const p of PADS){if(p.ini&&!c.startsWith(p.ini))continue;const m=c.match(p.re);if(!m)continue;const t=DIC[p.k];if(t===undefined)continue;let i=0;r=t.replace(/\{\}/g,()=>{const v=m[++i]||'';const tv=DIC[cyrb53(limpa(v))];return tv===undefined?v:tv});break}}
 if(r===undefined)r=c;
 cache.set(c,r);return r}
function trNo(n){const v=n.nodeValue;if(!v||!v.trim())return;const t=tr(v);if(t===limpa(v))return;const a=v.match(/^\s*/)[0],b=v.match(/\s*$/)[0];const novo=a+t+b;if(novo!==v)n.nodeValue=novo}
const PULA=/^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE)$/;
function pulaAtr(el){for(let e=el;e&&e!==document.body;e=e.parentElement){if(e.hasAttribute('data-notr'))return true}return false}
function pula(el){for(let e=el;e&&e!==document.body;e=e.parentElement){if(PULA.test(e.tagName)||e.isContentEditable||e.hasAttribute('data-notr')||(e.classList&&e.classList.contains('bub')&&e.classList.contains('me')))return true}return false}
const ATRS=['placeholder','title','aria-label','alt'];
function trAtrs(el){for(const a of ATRS){const v=el.getAttribute&&el.getAttribute(a);if(v){const t=tr(v);if(t!==limpa(v))el.setAttribute(a,t)}}}
function varre(raiz){
 if(raiz.nodeType===3){if(raiz.parentElement&&!pula(raiz.parentElement))trNo(raiz);return}
 if(raiz.nodeType!==1)return;
 if(!pulaAtr(raiz))trAtrs(raiz);raiz.querySelectorAll&&raiz.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(e=>{if(!pulaAtr(e))trAtrs(e)});
 if(pula(raiz))return;
 const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(n.parentElement&&!pula(n.parentElement))trNo(n)}}
function liga(){
 document.documentElement.lang=lang==='pt'?'pt-BR':lang==='es'?'es':'en';
 if(!DIC)return;
 document.title=tr(document.title);
 varre(document.body);
 new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')varre(m.target);else if(m.type==='attributes'){if(!pulaAtr(m.target))trAtrs(m.target)}else m.addedNodes.forEach(varre)}})
  .observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATRS});
 const oa=window.alert,oc=window.confirm,op=window.prompt;
 window.alert=m=>oa.call(window,tr(String(m)));window.confirm=m=>oc.call(window,tr(String(m)));window.prompt=(m,d)=>op.call(window,tr(String(m)),d);
 const ft=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...r){return ft.call(this,tr(String(t)),...r)};
 const loc=lang==='es'?'es':(pais==='GB'?'en-GB':'en-US'),dl=Date.prototype.toLocaleDateString,dt=Date.prototype.toLocaleTimeString,ds=Date.prototype.toLocaleString;
 Date.prototype.toLocaleDateString=function(l,o){return dl.call(this,l==='pt-BR'?loc:l,o)};Date.prototype.toLocaleTimeString=function(l,o){return dt.call(this,l==='pt-BR'?loc:l,o)};Date.prototype.toLocaleString=function(l,o){return ds.call(this,l==='pt-BR'?loc:l,o)};
}
function salva(l,p){localStorage.setItem(LS,JSON.stringify({l,p}))}
window.IDIOMA={lang,get pais(){return pais},tr,
 nomes:{pt:'Português',es:'Español',en:'English'},
 trocar(l,p){salva(l||lang,p||pais);location.reload()},
 definirPais(p){pais=p;salva(lang,p)},
 /* Instrução para a IA do cliente responder no idioma escolhido. */
 instrucaoIA(){return lang==='es'?'Responde siempre en español neutro.':lang==='en'?'Always reply in English.':'Responda sempre em português do Brasil.'}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',liga);else liga();
})();
