/* PharmaCalc — esquemas didáticos em 4 passos (SVG próprio). Uso: Esquemas.abrir('pbp'|'alvo', funcaoVer3D) */
(function(){
'use strict';
function s(c){return '<svg viewBox="0 0 320 130" role="img" aria-hidden="true">'+c+'</svg>';}
function contas(x,y,n,f){var o='';for(var i=0;i<n;i++)o+='<circle cx="'+(x+i*17)+'" cy="'+y+'" r="9.5" fill="'+(f||'#B9A6EC')+'" stroke="#6D5BB5" stroke-width="1.5"/>';return o;}
function memb(y){var o='';for(var i=0;i<20;i++)o+='<circle cx="'+(8+i*16)+'" cy="'+y+'" r="7" fill="#BFDBFE" stroke="#60A5FA"/><circle cx="'+(8+i*16)+'" cy="'+(y+13)+'" r="7" fill="#BFDBFE" stroke="#60A5FA"/>';return o;}
function txt(x,y,t,cor){var w=t.length*6.6+16;return '<rect x="'+(x-w/2)+'" y="'+(y-11)+'" width="'+w+'" height="21" rx="7" fill="#fff" stroke="'+cor+'" stroke-width="1.5"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="11" font-weight="700" fill="'+cor+'">'+t+'</text>';}
/* PBP: corpo azul com encaixe no topo */
function pbp(x,y,k){return '<g transform="translate('+x+' '+y+') scale('+(k||1)+')"><path d="M-36 0C-40-30-20-40-13-30Q0-8 13-30C20-40 40-30 36 0C34 24 18 32 0 32S-34 24-36 0Z" fill="#60A5FA" stroke="#1D4ED8" stroke-width="2.5"/></g>';}
/* beta-lactâmico: peça laranja que se encaixa */
function beta(x,y){return '<g transform="translate('+x+' '+y+')"><path d="M-13-9Q0-16 13-9Q12 9 0 11Q-12 9-13-9Z" fill="#FBBF24" stroke="#B45309" stroke-width="2"/></g>';}
function proib(x,y){return '<circle cx="'+x+'" cy="'+y+'" r="19" fill="none" stroke="#DC2626" stroke-width="6"/><path d="M'+(x-13)+' '+(y-13)+'l26 26" stroke="#DC2626" stroke-width="6"/>';}
function lig(x,y1,y2,cor){return '<path d="M'+x+' '+y1+'V'+y2+'" stroke="'+cor+'" stroke-width="6" stroke-linecap="round"/>';}
function lise(){var o='<path d="M70 40h62l-12 17 14 12-16 13 9 14H70a37 28 0 0 1 0-56Z" fill="#B9A6EC" stroke="#6D5BB5" stroke-width="3"/><path d="M250 40h-62l-10 18 16 11-18 14 8 13h66a37 28 0 0 0 0-56Z" fill="#B9A6EC" stroke="#6D5BB5" stroke-width="3"/>';
  [[160,32,7],[150,108,6],[168,70,5],[178,112,4],[142,22,4],[40,30,5],[284,104,6],[292,34,4],[30,102,4]].forEach(function(g){o+='<circle class="e-go" cx="'+g[0]+'" cy="'+g[1]+'" r="'+g[2]+'" fill="#8B7BD0"/>';});return o;}
/* precursor: açúcares + cadeia com D-Ala-D-Ala */
function prec(){var p='<path d="M120 100V76l-13-20M120 76l13-20" stroke="#6D5BB5" stroke-width="3" fill="none"/>';
  return contas(86,108,5)+p+'<circle cx="120" cy="80" r="10" fill="#F87171" stroke="#B91C1C"/><circle cx="108" cy="58" r="11" fill="#F87171" stroke="#B91C1C"/><circle cx="132" cy="58" r="11" fill="#F87171" stroke="#B91C1C"/>';}
function glico(x,y){return '<g transform="translate('+x+' '+y+')"><path d="M-33 6C-38-24-16-38 6-34C30-32 44-10 34 10C28 24 12 22 14 10C24 6 24-16 4-17C-16-18-20 0-10 12C-8 26-30 26-33 6Z" fill="#FBBF24" stroke="#B45309" stroke-width="2.5"/></g>';}

var E={
 pbp:{titulo:'Beta-lactâmicos', quem:'Penicilinas, cefalosporinas, carbapenêmicos e monobactâmicos',
  passos:[
   ['Ligação às PBPs','O beta-lactâmico encaixa no sítio ativo das proteínas ligadoras de penicilina (PBPs), que montam a parede.',
     s(memb(102)+pbp(160,70)+'<g class="e-vai">'+beta(160,26)+'</g>'+txt(248,30,'Beta-lactâmico','#B45309')+txt(58,60,'PBP','#1D4ED8'))],
   ['Transpeptidase inibida','A PBP fica ocupada e não faz mais as ligações cruzadas entre as cadeias de peptidoglicano.',
     s(memb(102)+pbp(160,70)+beta(160,52)+proib(206,46)+txt(68,34,'PBP inativada','#B91C1C'))],
   ['Parede enfraquecida','Sem ligações cruzadas, a parede fica fraca e com falhas.',
     s(contas(20,30,7)+contas(180,30,7)+contas(20,66,5)+contas(152,72,2)+contas(222,66,5)+contas(20,102,6)+contas(196,102,6)+lig(54,40,56,'#22C55E')+lig(250,40,56,'#22C55E')+lig(105,40,49,'#CBD5E1')+lig(214,76,92,'#CBD5E1'))],
   ['Lise bacteriana','Com o desequilíbrio entre síntese e degradação da parede, a célula não resiste à pressão osmótica e se rompe.',
     s(lise())]],
  fim:'Gram-positivos e Gram-negativos · o espectro varia conforme a classe'},
 alvo:{titulo:'Glicopeptídeos', quem:'Vancomicina e teicoplanina',
  passos:[
   ['O alvo: D-Ala-D-Ala','O precursor do peptidoglicano termina em duas D-alaninas.',
     s(prec()+txt(225,48,'D-Ala-D-Ala','#B91C1C')+txt(262,108,'Precursor','#6D5BB5'))],
   ['Ligação ao alvo','O glicopeptídeo envolve o D-Ala-D-Ala e se prende a ele. Ele se liga ao substrato, não à enzima.',
     s(prec()+'<g class="e-vai">'+glico(122,52)+'</g>'+txt(238,40,'Glicopeptídeo','#B45309'))],
   ['Montagem bloqueada','O volume da molécula impede a transglicosilase de alongar a cadeia e a transpeptidase de fazer as ligações cruzadas.',
     s(prec()+glico(122,52)+'<path d="M196 44c14-20 42-12 38 6c-3 16-20 8-26 18c-10 10-30-4-12-24Z" fill="#86EFAC" stroke="#15803D" stroke-width="2"/>'+proib(178,56)+txt(246,98,'Enzimas da parede','#15803D'))],
   ['Parede comprometida','A parede nova não é formada corretamente e a bactéria, ao crescer, sofre lise.',
     s(lise())]],
  fim:'Só Gram-positivos (grandes demais para atravessar a membrana externa)'}
};

var CSS='.esq{position:fixed;inset:0;z-index:50;background:#F1F5F9;display:flex;flex-direction:column;font-family:var(--font);color:#0B1F3A}'+
'.esq header{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#0B1F3A;color:#fff}.esq header b{flex:1;font-size:13.5px}'+
'.esq header button{font-family:var(--font);font-size:11px;font-weight:700;border:0;border-radius:9px;padding:8px 11px;cursor:pointer}'+
'.esq .v3{background:#0A7EA4;color:#fff}.esq .x{background:rgba(255,255,255,.14);color:#fff}'+
'.esq .rol{overflow-y:auto;padding:10px 12px 20px}.esq .quem{font-size:11.5px;color:#475569;margin:0 2px 8px}'+
'.esq section{background:#fff;border:1px solid #DBE4EE;border-radius:14px;padding:10px 12px;margin:0 auto 10px;max-width:520px}'+
'.esq h3{display:flex;align-items:center;gap:8px;font-size:13px;margin:0 0 4px}.esq h3 i{font-style:normal;width:22px;height:22px;border-radius:50%;background:#1E3A8A;color:#fff;display:grid;place-items:center;font-size:11.5px}'+
'.esq p{font-size:12px;line-height:1.5;margin:0 0 4px}.esq svg{display:block;width:100%;max-width:360px;margin:0 auto}'+
'.esq .fim{max-width:520px;margin:0 auto;background:#DCFCE7;border:1.5px solid #15803D;color:#14532D;border-radius:12px;padding:10px 12px;font-size:12.5px;font-weight:700;text-align:center}'+
'@keyframes e-vai{0%{transform:translate(70px,-14px)}55%,100%{transform:none}}@keyframes e-go{50%{opacity:.25}}'+
'.esq .e-vai{animation:e-vai 2.6s ease-in-out infinite}.esq .e-go{animation:e-go 1.8s ease-in-out infinite}'+
'@media (prefers-reduced-motion:reduce){.esq .e-vai,.esq .e-go{animation:none}}';

var el=null;
function garantirCSS(){if(!document.getElementById('esq-css')){var st=document.createElement('style');st.id='esq-css';st.textContent=CSS;document.head.appendChild(st);}}
function fechar(){if(el){el.remove();el=null;}}
function abrir(k,ver3d){
  var d=E[k]; if(!d) return; fechar(); garantirCSS();
  el=document.createElement('div'); el.className='esq'; el.setAttribute('role','dialog'); el.setAttribute('aria-label',d.titulo);
  el.innerHTML='<header><b>'+d.titulo+'</b>'+(ver3d?'<button class="v3">Ver em 3D</button>':'')+'<button class="x" aria-label="Fechar">✕</button></header><div class="rol"><div class="quem">'+d.quem+'</div>'+
    d.passos.map(function(p,i){return '<section><h3><i>'+(i+1)+'</i>'+p[0]+'</h3><p>'+p[1]+'</p>'+p[2]+'</section>';}).join('')+
    '<div class="fim">'+d.fim+'</div></div>';
  el.querySelector('.x').addEventListener('click',fechar);
  if(ver3d) el.querySelector('.v3').addEventListener('click',function(){fechar(); ver3d();});
  document.body.appendChild(el);
}

/* mini-animação em loop no topo da ficha: percorre os 4 passos do esquema da classe */
var MINI={wall:['pbp','alvo'],pbp:['pbp'],alvo:['alvo'],'30s':['amino','tetra'],'50s':['macro','clinda','linez'],dna:['quino'],quino:['quino'],folato:['folato'],folate:['folato'],polim:['polimix'],mem:['polimix']};
var CSSM='.mini{background:#fff;color:#0B1F3A;border-radius:12px;padding:8px 10px 7px;margin:0 0 .55rem}.mini .mt{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:5px}'+
'.mini .mt button{font-family:var(--font);font-size:10px;font-weight:700;border:1px solid #CBD5E1;background:#F1F5F9;color:#334155;border-radius:11px;padding:3px 8px;cursor:pointer}.mini .mt button.on{background:#0B1F3A;border-color:#0B1F3A;color:#fff}'+
'.mini .mf{cursor:pointer;transition:opacity .25s}.mini .mf svg{max-width:250px}.mini .mc{font-size:11px;line-height:1.45;margin-top:3px;min-height:48px}.mini .mc b{display:block;font-size:11.5px;margin-bottom:1px}'+
'.mini .md{display:flex;gap:5px;justify-content:center;margin-top:3px}.mini .md i{width:7px;height:7px;border-radius:50%;background:#CBD5E1}.mini .md i.on{background:#1E3A8A}'+
'@keyframes e-vai{0%{transform:translate(70px,-14px)}55%,100%{transform:none}}@keyframes e-go{50%{opacity:.25}}.mini .e-vai{animation:e-vai 2.6s ease-in-out infinite}.mini .e-go{animation:e-go 1.8s ease-in-out infinite}'+
'@media (prefers-reduced-motion:reduce){.mini .e-vai,.mini .e-go{animation:none}}';
var miniTimer=null;
function mini(cena,sel){
  var corpo=document.getElementById('sheet-body'), lista=MINI[sel]; if(miniTimer){clearInterval(miniTimer);miniTimer=null;}
  if(!corpo||!lista||['bact','ribo','gira','folato','polim','parede'].indexOf(cena)<0) return; lista=lista.filter(function(k){return E[k];}); if(!lista.length) return;
  if(!document.getElementById('mini-css')){var st=document.createElement('style');st.id='mini-css';st.textContent=CSSM;document.head.appendChild(st);}
  var box=document.createElement('div'); box.className='mini';
  box.innerHTML=(lista.length>1?'<div class="mt">'+lista.map(function(k,i){return '<button data-k="'+k+'" class="'+(i?'':'on')+'">'+E[k].titulo+'</button>';}).join('')+'</div>':'')+
    '<div class="mf" role="img" aria-label="Animação do mecanismo"></div><div class="mc" aria-live="off"></div><div class="md"><i></i><i></i><i></i><i></i></div>';
  corpo.insertBefore(box,corpo.firstChild);
  var k=lista[0], i=0, parado=false, reduz=window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var mf=box.querySelector('.mf'), mc=box.querySelector('.mc'), pts=box.querySelectorAll('.md i');
  function mostra(){var p=E[k].passos[i]; mf.innerHTML=p[2]; mc.innerHTML='<b>'+(i+1)+'. '+p[0]+'</b>'+p[1]; for(var j=0;j<pts.length;j++) pts[j].classList.toggle('on',j===i);}
  function avanca(){i=(i+1)%E[k].passos.length; mostra();}
  mostra();
  mf.addEventListener('click',function(){parado=true; avanca();});
  box.querySelectorAll('.mt button').forEach(function(b){b.addEventListener('click',function(){k=b.dataset.k; i=0; parado=false; box.querySelectorAll('.mt button').forEach(function(x){x.classList.toggle('on',x===b);}); mostra();});});
  if(!reduz) miniTimer=setInterval(function(){ if(!box.isConnected){clearInterval(miniTimer);miniTimer=null;return;} if(!parado) avanca(); },3200);
}
/* botões "Esquema" na ficha do alvo (a Parede tem os seus em mecanismos-parede.js) */
var ALVOS={'30s':['amino','tetra'],'50s':['macro','clinda','linez'],dna:['quino'],quino:['quino'],folato:['folato'],polim:['polimix'],folate:['folato'],mem:['polimix']};
function painel(cena,sel){
  mini(cena,sel);
  if(window.Resist) window.Resist.botao(cena,sel);
  var corpo=document.getElementById('sheet-body'), lista=ALVOS[sel]; if(!corpo||!lista||(cena!=='bact'&&cena!=='ribo'&&cena!=='gira'&&cena!=='folato'&&cena!=='polim')) return;
  var box=document.createElement('div'); box.className='mec-btns';
  lista.forEach(function(k){ if(!E[k]) return; var b=document.createElement('button'); b.className='mec-b'; b.dataset.esq=k; b.textContent='▤ Esquema: '+E[k].titulo;
    b.addEventListener('click',function(){
      var tem3d=document.querySelector('.mec-b[data-mec="'+k+'"]');
      abrir(k,tem3d?function(){var t=document.querySelector('.mec-b[data-mec="'+k+'"]'); if(t&&!t.classList.contains('on')) t.click();}:null);
    }); box.appendChild(b);});
  var h=corpo.querySelector('h2'), depois=corpo.querySelector('.mec-btns');
  corpo.insertBefore(box,depois?depois.nextSibling:h.nextSibling);
}
window.Esquemas={abrir:abrir,fechar:fechar,painel:painel,registrar:function(k,d){E[k]=d;},ajuda:{s:s,txt:txt,proib:proib,lise:lise,memb:memb,pbp:pbp,beta:beta,contas:contas,lig:lig,css:garantirCSS}};
})();
