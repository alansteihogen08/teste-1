/* PharmaCalc — esquemas em 4 passos: ribossomo, DNA, folato e membrana (desenhos próprios). Depende de js/esquemas.js */
(function(){
'use strict';
var H=window.Esquemas&&window.Esquemas.ajuda; if(!H) return;
var s=H.s, txt=H.txt, proib=H.proib, lise=H.lise;
function p(d,f,c,w){return '<path d="'+d+'" fill="'+(f||'none')+'" stroke="'+(c||'none')+'" stroke-width="'+(w||2)+'" stroke-linecap="round" stroke-linejoin="round"/>';}
function c(x,y,r,f,st,cl){return '<circle'+(cl?' class="'+cl+'"':'')+' cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+(st||'none')+'" stroke-width="1.5"/>';}
function farm(x,y,cor,borda){return '<g transform="translate('+x+' '+y+')">'+p('M-11-6L0-12L11-6V6L0 12L-11 6Z',cor||'#FBBF24',borda||'#B45309')+'</g>';}
function vai(t){return '<g class="e-vai">'+t+'</g>';}
/* ribossomo: 50S em cima (verde), mRNA no meio, 30S embaixo (laranja) */
function r50(x,y){return p('M'+(x-58)+' '+(y+18)+'c-12-34 22-58 58-54c38-4 70 22 58 54c-30-10-86-10-116 0Z','#6EE7B7','#047857');}
function r30(x,y){return p('M'+(x-56)+' '+y+'c28-9 84-9 112 0c8 22-24 34-56 34s-64-12-56-34Z','#FCD34D','#B45309');}
function mrna(y){return p('M30 '+y+'H290',null,'#475569',4);}
function trna(x,y,cor){return '<g transform="translate('+x+' '+y+')">'+p('M0 0V-24M-9-14H9',null,cor||'#7C3AED',6)+c(0,-31,6,'#F9A8D4','#BE185D')+'</g>';}
function prot(x,y,n,ruim){var o='';for(var i=0;i<n;i++)o+=c(x+i*14,y-Math.round(7*Math.sin(i*1.2)),7,ruim&&i%3===1?'#F87171':'#FDE68A',ruim&&i%3===1?'#B91C1C':'#CA8A04');return o;}
function ribo(x){return r50(x,66)+mrna(88)+r30(x,90);}
/* bactéria inteira */
function bac(x,y,cor,borda){return p('M'+(x-52)+' '+(y-26)+'h104a26 26 0 0 1 0 52h-104a26 26 0 0 1 0-52Z',cor||'#B9A6EC',borda||'#6D5BB5',3);}
function parada(){return bac(160,64,'#CBD5E1','#64748B')+p('M150 50v28M170 50v28',null,'#475569',8)+txt(160,116,'Não se multiplica','#475569');}
function morte(){return lise();}
/* DNA: duas fitas */
function fita(x1,x2,y){var o=p('M'+x1+' '+y+'H'+x2,null,'#7C3AED',5)+p('M'+x1+' '+(y+26)+'H'+x2,null,'#A855F7',5);for(var x=x1+8;x<x2;x+=16)o+=p('M'+x+' '+(y+4)+'v18',null,'#C4B5FD',4);return o;}
function girase(x){return p('M'+(x-46)+' 40c10-30 82-30 92 0c14 14 14 46 0 58c-10 26-82 26-92 0c-14-12-14-44 0-58Z','rgba(96,165,250,.35)','#1D4ED8',2.5);}
/* membrana externa de Gram-negativo com LPS */
function me(y,furo){var o='';for(var i=0;i<20;i++){if(furo&&i>7&&i<12)continue;var x=8+i*16;o+=p('M'+x+' '+(y-8)+'q-4-8 0-16',null,'#DC2626',2.5)+c(x,y,7,'#FECACA','#DC2626')+c(x,y+15,7,'#FECACA','#DC2626');}return o;}
function mi(y,furo){var o='';for(var i=0;i<20;i++){if(furo&&i>7&&i<12)continue;var x=8+i*16;o+=c(x,y,6,'#BFDBFE','#60A5FA')+c(x,y+12,6,'#BFDBFE','#60A5FA');}return o;}
function cation(x,y){return '<g transform="translate('+x+' '+y+')">'+p('M0 14q-6 8 2 16q6 8-2 14',null,'#B45309',4)+c(0,0,13,'#FBBF24','#B45309')+p('M-6 0H6M0-6V6',null,'#7C2D12',3)+'</g>';}
/* via do folato */
function caixa(x,y,t,cor,f){return '<rect x="'+(x-42)+'" y="'+(y-14)+'" width="84" height="28" rx="9" fill="'+(f||'#F8FAFC')+'" stroke="'+cor+'" stroke-width="2"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="11" font-weight="700" fill="'+cor+'">'+t+'</text>';}
function seta(x1,x2,y){return p('M'+x1+' '+y+'H'+x2+'m-7-5l7 5l-7 5',null,'#475569',2.5);}
function via(b1,b2){var cor1=b1?'#94A3B8':'#0369A1', cor2=b2||b1?'#94A3B8':'#0369A1';
  return caixa(48,66,'PABA','#0369A1')+seta(92,114,66)+caixa(160,66,'DHF',cor1)+seta(206,228,66)+caixa(272,66,'THF',cor2)+txt(104,26,'DHPS','#1D4ED8')+txt(218,26,'DHFR','#15803D')+
    (b1?proib(103,66)+farm(103,108)+txt(152,110,'SMX','#B45309'):'')+(b2?proib(217,66)+farm(217,108,'#FB7185','#BE123C')+txt(266,110,'TMP','#BE123C'):'');}

var R=window.Esquemas.registrar;
R('amino',{titulo:'Aminoglicosídeos',quem:'Amicacina, gentamicina e tobramicina · subunidade 30S',passos:[
  ['Entrada na bactéria','O fármaco atravessa o envelope por um transporte que depende de oxigênio. Por isso não age em anaeróbios.',s(bac(196,66)+vai(farm(60,66))+txt(62,108,'Aminoglicosídeo','#B45309'))],
  ['Ligação à subunidade 30S','Liga-se ao rRNA 16S no sítio A, onde o ribossomo confere o código do mRNA.',s(ribo(160)+vai(farm(176,94))+txt(272,116,'30S','#B45309')+txt(272,36,'50S','#047857'))],
  ['Leitura errada','O ribossomo aceita tRNAs incorretos e produz proteínas defeituosas.',s(ribo(120)+farm(136,94)+trna(120,88,'#DC2626')+prot(188,40,9,true)+txt(240,118,'Proteína errada','#B91C1C'))],
  ['Dano à membrana e morte','Proteínas defeituosas se inserem na membrana e a danificam. Entra mais fármaco e a bactéria morre.',s(morte())]],
  fim:'Aeróbios, sobretudo Gram-negativos · sem ação em anaeróbios'});
R('tetra',{titulo:'Tetraciclinas',quem:'Doxiciclina, minociclina e tigeciclina · subunidade 30S',passos:[
  ['O tRNA precisa entrar','Para a proteína crescer, um aminoacil-tRNA deve se encaixar no sítio A.',s(ribo(160)+vai(trna(176,88))+txt(258,30,'aminoacil-tRNA','#6D28D9'))],
  ['Ligação à subunidade 30S','A tetraciclina se prende ao rRNA 16S junto ao sítio A.',s(ribo(160)+vai(farm(176,92))+txt(272,116,'30S','#B45309'))],
  ['tRNA barrado','O aminoacil-tRNA não consegue se encaixar e a cadeia não cresce.',s(ribo(150)+farm(170,90)+trna(238,66)+proib(210,56)+prot(70,34,3))],
  ['Crescimento interrompido','Sem proteínas novas, a bactéria para de se multiplicar. O sistema imune faz a eliminação.',s(parada())]],
  fim:'Amplo espectro · em geral bacteriostático'});
R('macro',{titulo:'Macrolídeos',quem:'Azitromicina, claritromicina e eritromicina · subunidade 50S',passos:[
  ['A proteína sai por um túnel','A cadeia recém-formada atravessa um túnel dentro da subunidade 50S.',s(ribo(150)+p('M150 80C150 54 170 40 214 30',null,'#fff',17)+prot(158,66,2)+prot(188,42,3)+txt(262,76,'Túnel de saída','#047857'))],
  ['Ligação ao túnel','O macrolídeo se aloja no rRNA 23S, na entrada do túnel, e o estreita.',s(ribo(150)+p('M150 80C150 54 170 40 214 30',null,'#fff',17)+vai(farm(166,52))+txt(56,30,'Macrolídeo','#B45309'))],
  ['Cadeia bloqueada','O bloqueio depende da sequência: muitas cadeias crescem poucos aminoácidos, esbarram no fármaco e param.',s(ribo(150)+p('M150 80C150 54 170 40 214 30',null,'#fff',17)+farm(166,52)+c(150,80,6,'#FDE68A','#CA8A04')+c(150,68,6,'#FDE68A','#CA8A04')+proib(232,34))],
  ['Crescimento interrompido','Sem proteínas completas, a bactéria para de se multiplicar.',s(parada())]],
  fim:'Em geral bacteriostático'});
R('clinda',{titulo:'Clindamicina',quem:'Lincosamida · subunidade 50S',passos:[
  ['Onde a cadeia é montada','O centro peptidiltransferase, na 50S, une um aminoácido ao outro.',s(ribo(150)+trna(138,88)+trna(164,88)+prot(96,30,4)+txt(244,14,'Peptidiltransferase','#047857'))],
  ['Ligação à 50S','A clindamicina se prende ao rRNA 23S nesse centro.',s(ribo(150)+vai(farm(152,58))+txt(62,30,'Clindamicina','#B45309'))],
  ['Ligação peptídica impedida','A ponta do tRNA não se posiciona e a cadeia não cresce.',s(ribo(150)+farm(152,56)+trna(214,82)+proib(200,42)+prot(80,30,3))],
  ['Menos proteínas e toxinas','A bactéria para de crescer. A produção de toxinas também diminui.',s(parada())]],
  fim:'Em geral bacteriostático · reduz toxinas de estafilococos e estreptococos'});
R('linez',{titulo:'Linezolida',quem:'Oxazolidinona · subunidade 50S',passos:[
  ['O ribossomo precisa se montar','Para começar uma proteína, 30S e 50S se unem sobre o mRNA e formam o 70S.',s(r50(160,52)+mrna(88)+r30(160,90)+p('M250 40v30m-7-8l7 8l7-8',null,'#475569',3))],
  ['Ligação à 50S','A linezolida se prende ao rRNA 23S no centro peptidiltransferase.',s(r50(160,56)+vai(farm(160,56))+mrna(88)+r30(160,90)+txt(62,30,'Linezolida','#B45309'))],
  ['70S não se forma','O complexo de iniciação não é montado e a tradução não começa. Em certas sequências, também bloqueia a elongação.',s(r50(100,44)+farm(100,44)+mrna(100)+r30(206,92)+proib(176,48))],
  ['Crescimento interrompido','Sem iniciar proteínas, a bactéria não se multiplica.',s(parada())]],
  fim:'Só Gram-positivos · bacteriostático para estafilococos e enterococos'});
R('quino',{titulo:'Quinolonas',quem:'Ciprofloxacino, levofloxacino e moxifloxacino',passos:[
  ['A enzima corta o DNA','A DNA girase e a topoisomerase IV cortam as duas fitas para aliviar a torção e depois as religam.',s(fita(20,140,52)+fita(180,300,52)+girase(160)+txt(270,24,'Girase','#1D4ED8'))],
  ['Ligação no corte','A quinolona se encaixa no DNA cortado, junto à enzima.',s(fita(20,140,52)+fita(180,300,52)+girase(160)+vai(farm(150,65)+farm(172,65))+txt(56,24,'Quinolona','#B45309'))],
  ['Religação impedida','O complexo fica travado com o DNA partido. A replicação colide com ele.',s(fita(20,140,52)+fita(180,300,52)+girase(160)+farm(150,65)+farm(172,65)+proib(160,108))],
  ['Quebra do DNA e morte','As quebras de fita dupla se acumulam e a bactéria morre.',s(morte())]],
  fim:'Bactericida · atua em Gram-negativos e Gram-positivos'});
R('folato',{titulo:'Sulfametoxazol + trimetoprima',quem:'Dois bloqueios na mesma via',passos:[
  ['A bactéria fabrica folato','Ela produz o próprio folato, necessário para formar as bases do DNA. O ser humano o obtém da dieta.',s(via())],
  ['SMX bloqueia a DHPS','O sulfametoxazol imita o PABA e ocupa a primeira enzima.',s(via(true))],
  ['TMP bloqueia a DHFR','A trimetoprima inibe a segunda enzima e o THF não se forma. Sem THF, cai também a produção do precursor: um fármaco potencia o outro.',s(via(true,true))],
  ['Sem DNA novo','Faltam purinas e timidina. A bactéria não consegue se replicar.',s(parada())]],
  fim:'Sinergia: cada fármaco potencia o outro'});
R('polimix',{titulo:'Polimixinas',quem:'Polimixina B e colistina · só Gram-negativos',passos:[
  ['O alvo: LPS','A membrana externa dos Gram-negativos é coberta por lipopolissacarídeo, estabilizado por Ca²⁺ e Mg²⁺.',s(me(58)+mi(98)+txt(160,20,'LPS','#B91C1C'))],
  ['Ligação ao LPS','A polimixina, carregada positivamente, se liga ao lipídio A e desloca o Ca²⁺ e o Mg²⁺.',s(me(58)+mi(98)+vai(cation(160,30))+txt(262,20,'Polimixina','#B45309'))],
  ['Membranas rompidas','Desorganiza a membrana externa e, com isso, chega à membrana interna e a permeabiliza.',s(me(58,true)+mi(98,true)+cation(132,54)+cation(188,78))],
  ['Vazamento e morte','O conteúdo da célula extravasa e a bactéria morre rapidamente.',s(morte())]],
  fim:'Só Gram-negativos'});
})();
