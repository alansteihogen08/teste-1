/* PharmaCalc — módulo Resistência (beta-lactâmicos): esquemas de 4 passos por escape. Depende de js/esquemas.js
   Onde houver estrutura real (PDB), registrar com Resist.registrar3d(chave, funcao). */
(function(){
'use strict';
var H=window.Esquemas&&window.Esquemas.ajuda; if(!H) return;
var s=H.s, txt=H.txt, proib=H.proib, memb=H.memb, pbp=H.pbp, beta=H.beta, contas=H.contas, lig=H.lig;
function p(d,f,c,w){return '<path d="'+d+'" fill="'+(f||'none')+'" stroke="'+(c||'none')+'" stroke-width="'+(w||2)+'" stroke-linecap="round" stroke-linejoin="round"/>';}
function circ(x,y,r,f,st){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+(st||'none')+'" stroke-width="1.5"/>';}
function t(x,y,tx,cor,sz){return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+(sz||8)+'" font-weight="800" fill="'+(cor||'#fff')+'">'+tx+'</text>';}
function vai(x){return '<g class="e-vai">'+x+'</g>';}
/* enzima (verde) com sítio ativo no topo */
function enz(x,y,k){return '<g transform="translate('+x+' '+y+') scale('+(k||1)+')">'+p('M-46 8C-52-26-20-42 10-38C40-34 58-8 46 14C38 30 18 36 0 30C-20 40-44 30-46 8Z','#86EFAC','#15803D',2.5)+circ(0,-24,9,'#fff','#15803D')+'</g>';}
function ser(x,y){return circ(x,y,8,'#DC2626','#7F1D1D')+t(x,y+3,'Ser');}
function zn(x,y){return circ(x,y,8.5,'#94A3B8','#475569')+t(x,y+3,'Zn');}
function agua(x,y){return circ(x,y,9,'#7DD3FC','#0369A1')+t(x,y+3,'H₂O','#0C4A6E',7);}
/* fármaco aberto (anel hidrolisado) */
function aberto(x,y){return '<g transform="translate('+x+' '+y+')">'+p('M-15-9Q-6-14-2-10L-2 9Q-9 11-14 8Z','#FDE68A','#B45309')+p('M4-10Q9-14 15-9Q14 8 7 10Q5 9 4 9Z','#FDE68A','#B45309')+p('M0-12l-3 8 4 5-3 9','none','#DC2626',2)+'</g>';}
function bomba(cor){return '<rect x="148" y="28" width="28" height="86" rx="12" fill="'+(cor||'#C4B5FD')+'" stroke="#6D28D9" stroke-width="2.5"/>';}
/* membrana externa com porina: gap = largura do canal (0 = sem porina) */
function mext(y,gap){var o='';for(var i=0;i<20;i++){var x=8+i*16; if(gap>0&&Math.abs(x-160)<gap/2+8) continue; o+='<circle cx="'+x+'" cy="'+y+'" r="7" fill="#BFDBFE" stroke="#60A5FA"/><circle cx="'+x+'" cy="'+(y+13)+'" r="7" fill="#BFDBFE" stroke="#60A5FA"/>';}
  if(gap>0) o+='<rect x="'+(160-gap/2-7)+'" y="'+(y-12)+'" width="7" height="38" rx="3" fill="#2563EB"/><rect x="'+(160+gap/2)+'" y="'+(y-12)+'" width="7" height="38" rx="3" fill="#2563EB"/>';
  return o;}

var E={
 r_ser:{titulo:'Serina (classes A, C e D)', quem:'Enzimas com serina no sítio ativo. Classe A: ESBL (TEM, SHV, CTX-M) e KPC. Classe C: AmpC. Classe D: OXA, incluindo OXA-48.',
  passos:[
   ['A enzima','A beta-lactamase tem uma serina no sítio ativo. Ela fica no periplasma, onde o fármaco chega.',
     s(memb(108)+enz(110,64)+ser(110,40)+vai(beta(250,30))+txt(56,16,'Beta-lactamase','#15803D')+txt(262,76,'Beta-lactâmico','#B45309'))],
   ['Ligação e acilação','A serina ataca o anel beta-lactâmico e forma uma ligação covalente temporária com o fármaco.',
     s(memb(108)+enz(110,64)+beta(110,32)+'<path d="M110 40V46" stroke="#DC2626" stroke-width="5" stroke-linecap="round"/>'+ser(110,44)+txt(246,34,'Ligação covalente','#B91C1C'))],
   ['Hidrólise','Uma molécula de água desfaz a ligação e abre o anel beta-lactâmico.',
     s(memb(108)+enz(110,64)+aberto(110,30)+agua(212,34)+'<path d="M196 36H150" stroke="#0369A1" stroke-width="2.5" stroke-dasharray="4 3" fill="none"/>'+txt(262,78,'Água','#0369A1'))],
   ['Fármaco inativo','O fármaco sai da enzima já aberto e inativo. A enzima fica livre para repetir o ciclo.',
     s(memb(108)+enz(96,66)+ser(96,42)+aberto(236,34)+txt(236,74,'Fármaco inativo','#B91C1C')+txt(60,16,'Enzima livre','#15803D'))]],
  fim:'Mesmo mecanismo nas classes A, C e D; elas diferem no perfil de substratos (ex.: KPC e OXA-48 hidrolisam carbapenêmicos)',
  ref:[['Tooke 2019','7a3e43f4-73a8-4942-91e5-845f3e16f892'],['Bush 2009','119d5210-a1fe-4f50-b10a-6d0243eed107']]},
 r_zn:{titulo:'Zinco (classe B)', quem:'Metalo-beta-lactamases, como NDM, VIM e IMP.',
  passos:[
   ['A enzima','As metalo-beta-lactamases usam íons de zinco no sítio ativo, em vez de serina.',
     s(memb(108)+enz(110,66)+zn(88,42)+zn(132,42)+vai(beta(250,30))+txt(84,16,'Metalo-beta-lactamase','#15803D')+txt(262,76,'Beta-lactâmico','#B45309'))],
   ['Água ativada','O zinco prende e ativa uma molécula de água, que ataca o anel beta-lactâmico.',
     s(memb(108)+enz(110,66)+zn(88,42)+zn(132,42)+agua(110,42)+beta(110,16)+txt(250,56,'Zinco ativa a água','#475569'))],
   ['Anel aberto','O anel é aberto sem formar ligação covalente com a enzima.',
     s(memb(108)+enz(110,66)+zn(88,42)+zn(132,42)+aberto(110,26)+txt(238,56,'Sem ligação covalente','#15803D'))],
   ['Fármaco inativo','O fármaco aberto é liberado. Esse grupo hidrolisa também os carbapenêmicos.',
     s(memb(108)+enz(96,66)+zn(74,42)+zn(118,42)+aberto(236,34)+txt(236,74,'Fármaco inativo','#B91C1C'))]],
  fim:'Exemplos: NDM, VIM, IMP · hidrolisam carbapenêmicos',
  ref:[['Tooke 2019','7a3e43f4-73a8-4942-91e5-845f3e16f892'],['Hall 2005','dbb04a39-9f3e-4d63-b792-87b7367a4f34']]},
 r_efl:{titulo:'Efluxo', quem:'Bombas que expulsam o fármaco, como a AcrAB-TolC (Enterobacterales) e a MexAB-OprM (P. aeruginosa).',
  passos:[
   ['O fármaco entra','O fármaco atravessa a membrana externa e chega ao periplasma.',
     s(memb(34)+memb(104)+beta(70,76)+vai(beta(110,60))+txt(62,14,'Exterior','#475569')+txt(256,76,'Periplasma','#475569'))],
   ['A bomba o captura','Uma bomba da família RND capta o fármaco no periplasma ou na membrana interna.',
     s(memb(34)+memb(104)+bomba('#A78BFA')+beta(134,82)+txt(252,64,'Bomba de efluxo','#6D28D9'))],
   ['Expulsão','A bomba, que usa a força próton-motriz, lança o fármaco para fora da célula.',
     s(memb(34)+memb(104)+bomba()+'<path d="M162 90V30" stroke="#6D28D9" stroke-width="3" stroke-dasharray="5 4" fill="none"/>'+beta(162,10)+txt(252,64,'Expulsão','#6D28D9'))],
   ['Pouco fármaco dentro','O fármaco é expulso à medida que entra e não alcança a concentração necessária para agir.',
     s(memb(34)+memb(104)+bomba()+beta(60,10)+beta(110,12)+beta(220,10)+beta(262,12)+beta(90,76)+txt(246,80,'Pouco fármaco','#B91C1C'))]],
  fim:'Exemplos: AcrAB-TolC, MexAB-OprM · também expulsam outras classes de antibióticos',
  ref:[['Li 2015','f9800791-23c9-4f3f-b5f3-1b29e5f906aa'],['Jang 2023','d9e778ca-a9a8-49ab-9d7a-b57f8dc9d91e']]},
 r_perm:{titulo:'Permeabilidade (porinas)', quem:'Os beta-lactâmicos são hidrofílicos e entram na bactéria Gram-negativa pelas porinas, como OmpK35 e OmpK36 na Klebsiella.',
  passos:[
   ['Entrada pela porina','O fármaco atravessa a membrana externa pelo canal da porina.',
     s(mext(70,30)+vai(beta(160,28))+beta(160,108)+txt(256,24,'Exterior','#475569')+txt(256,112,'Periplasma','#475569')+txt(60,40,'Porina','#1D4ED8'))],
   ['Porina alterada','A bactéria diminui a quantidade da porina ou a modifica, e o canal se estreita.',
     s(mext(70,10)+beta(160,22)+txt(250,36,'Canal estreito','#B91C1C'))],
   ['Menos fármaco entra','Sem a porina, pouco fármaco chega ao periplasma.',
     s(mext(70,0)+beta(110,28)+beta(160,22)+beta(210,28)+proib(160,32)+txt(256,112,'Quase não entra','#B91C1C'))],
   ['Resistência somada','Sozinha, a perda de porina costuma elevar pouco a resistência. Junto com beta-lactamase ou efluxo, pode levar a resistência alta aos carbapenêmicos.',
     s(mext(54,0)+enz(110,96,0.5)+aberto(250,112)+txt(256,24,'Porina alterada','#B91C1C')+txt(250,84,'+ outra barreira','#B45309'))]],
  fim:'Exemplo: perda ou alteração de OmpK35/OmpK36 em K. pneumoniae',
  ref:[['Rocker 2020','4cac67ae-4831-4ab6-a4f8-5e1e70ffbc5e'],['Qin 2026','d857e6c5-35a4-46c1-a077-802856a0a5a9']]},
 r_pbp2a:{titulo:'Alteração do sítio (PBP2a)', quem:'O MRSA adquire o gene mecA e produz uma PBP extra, a PBP2a.',
  passos:[
   ['Uma PBP a mais','O MRSA produz a PBP2a, que também monta a parede, além das PBPs normais.',
     s(memb(102)+'<g transform="translate(160 70)"><path d="M-36 0C-40-30-20-40-13-30Q0-8 13-30C20-40 40-30 36 0C34 24 18 32 0 32S-34 24-36 0Z" fill="#FCA5A5" stroke="#B91C1C" stroke-width="2.5"/></g>'+vai(beta(250,30))+txt(62,40,'PBP2a (mecA)','#B91C1C'))],
   ['Sítio fechado','O sítio ativo da PBP2a fica protegido por alças e quase não é acessível aos beta-lactâmicos.',
     s(memb(102)+'<g transform="translate(160 70)"><path d="M-36 0C-40-30-20-40-13-30Q0-8 13-30C20-40 40-30 36 0C34 24 18 32 0 32S-34 24-36 0Z" fill="#FCA5A5" stroke="#B91C1C" stroke-width="2.5"/></g>'+'<path d="M140 40Q160 22 180 40" fill="none" stroke="#7F1D1D" stroke-width="6" stroke-linecap="round"/>'+txt(250,54,'Sítio fechado','#7F1D1D'))],
   ['O fármaco não acila','O beta-lactâmico quase não se liga, e a enzima continua ativa.',
     s(memb(102)+'<g transform="translate(160 70)"><path d="M-36 0C-40-30-20-40-13-30Q0-8 13-30C20-40 40-30 36 0C34 24 18 32 0 32S-34 24-36 0Z" fill="#FCA5A5" stroke="#B91C1C" stroke-width="2.5"/></g>'+'<path d="M140 40Q160 22 180 40" fill="none" stroke="#7F1D1D" stroke-width="6" stroke-linecap="round"/>'+beta(160,16)+proib(214,34))],
   ['Parede mantida','A transpeptidação continua e a parede segue sendo montada: o MRSA sobrevive ao beta-lactâmico.',
     s(contas(20,30,7)+contas(180,30,7)+contas(20,66,7)+contas(180,66,7)+contas(20,102,7)+lig(54,40,56,'#22C55E')+lig(250,40,56,'#22C55E')+lig(105,76,92,'#22C55E')+lig(214,76,92,'#22C55E')+txt(262,118,'Parede íntegra','#15803D'))]],
  fim:'Exemplo: mecA/PBP2a (MRSA) · a ceftarolina é uma cefalosporina ativa contra MRSA',
  nota:'Um modelo propõe que a ceftarolina se ligue a um sítio alostérico, distante do sítio ativo, e o abra para uma segunda molécula. Esse efeito ainda é discutido na literatura.',
  ref:[['Otero 2013','af7f1f88-9c40-4945-8007-373c5a1d3cac'],['Rosado 2025','4ac029f8-2b48-4f69-b182-081f6b3f51e1'],['Chiang 2020','f985ce2e-d23e-4193-91e3-10eeb424e4ec']]}
};
var ORDEM=['r_ser','r_zn','r_efl','r_perm','r_pbp2a'], tres={}, el=null, atual=null;
var CSS2='.esq .rtabs{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;background:#fff;border-bottom:1px solid #DBE4EE}.esq .rtabs button{flex:0 0 auto;font-family:var(--font);font-size:11px;font-weight:700;border:1px solid #CBD5E1;background:#F1F5F9;color:#334155;border-radius:14px;padding:6px 11px;cursor:pointer}.esq .rtabs button.on{background:#0B1F3A;border-color:#0B1F3A;color:#fff}'+
'.esq .nota{max-width:520px;margin:0 auto 10px;font-size:11.5px;line-height:1.5;color:#475569;background:#fff;border:1px dashed #94A3B8;border-radius:12px;padding:8px 12px}.esq .refs{max-width:520px;margin:10px auto 0;font-size:10.5px;color:#64748B}.esq .refs a{color:#1D4ED8}';
function url(id){return 'https://consensus.app/papers/details/w:'+id+'/?utm_source=claude_desktop';}
function mostrar(k){
  atual=k; var d=E[k], rol=el.querySelector('.rol');
  rol.innerHTML='<div class="quem">'+d.quem+'</div>'+d.passos.map(function(q,i){return '<section><h3><i>'+(i+1)+'</i>'+q[0]+'</h3><p>'+q[1]+'</p>'+q[2]+'</section>';}).join('')+
    '<div class="fim">'+d.fim+'</div>'+(d.nota?'<div class="nota" style="margin-top:10px">'+d.nota+'</div>':'')+
    '<div class="refs">Referência: '+d.ref.map(function(r){return '<a href="'+url(r[1])+'" target="_blank" rel="noopener">'+r[0]+'</a>';}).join(' · ')+'</div>';
  el.querySelectorAll('.rtabs button').forEach(function(b){b.classList.toggle('on',b.dataset.k===k);});
  var v=el.querySelector('.v3'); if(v) v.hidden=!tres[k]; rol.scrollTop=0;
}
function fechar(){if(el){el.remove();el=null;}}
function abrir(k){
  fechar(); H.css(); if(!document.getElementById('res-css')){var st=document.createElement('style');st.id='res-css';st.textContent=CSS2;document.head.appendChild(st);}
  el=document.createElement('div'); el.className='esq'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Resistência aos beta-lactâmicos');
  el.innerHTML='<header><b>Resistência · beta-lactâmicos</b><button class="v3" hidden>Ver em 3D</button><button class="x" aria-label="Fechar">✕</button></header>'+
    '<div class="rtabs">'+ORDEM.map(function(o){return '<button data-k="'+o+'">'+E[o].titulo+'</button>';}).join('')+'</div><div class="rol"></div>';
  el.querySelector('.x').addEventListener('click',fechar);
  el.querySelector('.v3').addEventListener('click',function(){var f=tres[atual]; fechar(); if(f) f();});
  el.querySelectorAll('.rtabs button').forEach(function(b){b.addEventListener('click',function(){mostrar(b.dataset.k);});});
  document.body.appendChild(el); mostrar(k||ORDEM[0]);
}
function botao(cena,sel){
  if(!((cena==='parede'&&sel==='pbp')||(cena==='bact'&&sel==='wall'))) return;
  var corpo=document.getElementById('sheet-body'), h=corpo&&corpo.querySelector('h2'); if(!h) return;
  var box=document.createElement('div'); box.className='mec-btns';
  var b=document.createElement('button'); b.className='mec-b'; b.dataset.res='1'; b.textContent='⚠ Resistência'; b.addEventListener('click',function(){abrir();});
  box.appendChild(b); h.parentNode.insertBefore(box,h.nextSibling);
}
Object.keys(E).forEach(function(k){window.Esquemas.registrar(k,E[k]);});
window.Resist={abrir:abrir,fechar:fechar,botao:botao,registrar3d:function(k,fn){tres[k]=fn;}};
})();
