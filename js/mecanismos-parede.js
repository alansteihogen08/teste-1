/* PharmaCalc — PAREDE no modo Molécula: onde agem os beta-lactâmicos (PBP) e os glicopeptídeos (D-Ala-D-Ala).
   Átomos reais (PDB 3PBR e 1FVM, ver tools/pdb_parede.py); cada molécula mostrada é um EXEMPLO da classe.
   Peptidoglicano e movimentos são esquemáticos. */
(function(){
'use strict';
var M=null, obj=null, atual=null, t0=0, ultimo=-1, dados=null;
var PGJ='data/atlas/modelos/pg.json', DUR=10, GLB='data/atlas/modelos/parede-pbp3.glb', JSN='data/atlas/modelos/parede.json';
var parado=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var CLASSES={
  pbp:{nome:'Beta-lactâmicos', passos:[
    'A PBP (transpeptidase) faz as ligações cruzadas do peptidoglicano',
    'O beta-lactâmico entra no sítio ativo da PBP',
    'O anel beta-lactâmico se abre e se liga à serina catalítica',
    'PBP inativada: sem ligações cruzadas, a parede enfraquece e a bactéria morre']},
  alvo:{nome:'Glicopeptídeos', passos:[
    'O precursor da parede termina em D-Ala-D-Ala',
    'O glicopeptídeo se aproxima dessa ponta',
    'Encaixa e prende o D-Ala-D-Ala com pontes de hidrogênio',
    'O precursor não é incorporado: a parede não é montada']},
  malha:{nome:'Peptidoglicano', passos:[
    'Cada unidade tem dois açúcares (GlcNAc e MurNAc, em azul) e um pentapeptídeo',
    'A PBP liga a D-Ala 4 de um peptídeo à lisina do outro (verde): a ligação cruzada',
    'Nessa reação a D-Ala 5 é liberada; as ligações cruzadas dão rigidez à parede',
    'O D-Ala-D-Ala que não reagiu (laranja) é o alvo dos glicopeptídeos']}
};
var COR={H:'#ffffff',N:'#2563EB',O:'#EF4444',S:'#EAB308',CL:'#22C55E',P:'#FB923C',F:'#22C55E'};

function $(id){return document.getElementById(id);}
function lim(x){return x<0?0:x>1?1:x;}
function suave(x){x=lim(x);return x*x*(3-2*x);}
function V(a){return new THREE.Vector3(a[0],a[1],a[2]);}
function phong(cor,extra){var m=new THREE.MeshPhongMaterial(Object.assign({color:cor,shininess:50,specular:0x333333},extra||{}));m.userData.noPulse=true;return m;}

/* bolas e bastões com as coordenadas reais; corC = cor dos carbonos; destaque = índices pintados com corD */
function bolasBastoes(m,esc,corC,rBola,destaque,corD){
  var g=new THREE.Group(), P=m.atomos.map(function(a){return new THREE.Vector3(a[1],a[2],a[3]).multiplyScalar(esc);});
  var D={}; (destaque||[]).forEach(function(i){D[i]=1;});
  var bolas=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,9),phong('#ffffff'),P.length), d=new THREE.Object3D();
  P.forEach(function(p,i){d.position.copy(p);d.scale.setScalar(rBola*esc);d.quaternion.identity();d.updateMatrix();bolas.setMatrixAt(i,d.matrix);
    var el=m.atomos[i][0]; bolas.setColorAt(i,new THREE.Color(el==='C'?(D[i]?corD:corC):(COR[el]||'#999999')));});
  var bast=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,8,1,true),phong(corC),m.ligacoes.length), up=new THREE.Vector3(0,1,0);
  m.ligacoes.forEach(function(l,k){var a=P[l[0]],b=P[l[1]],v=b.clone().sub(a),len=v.length();
    d.position.copy(a).add(b).multiplyScalar(0.5); d.quaternion.setFromUnitVectors(up,v.normalize()); d.scale.set(0.16*esc,len,0.16*esc); d.updateMatrix(); bast.setMatrixAt(k,d.matrix);});
  g.add(bolas,bast); return g;
}
function bastao(a,b,r,cor){var v=b.clone().sub(a),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,v.length(),8),phong(cor));
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()); return m;}
function bola(p,r,cor){var m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),phong(cor));m.position.copy(p);return m;}

function build(api){
  var B=api.newB(), o={scene:'parede',focus:[0,0,0],dist:6.6};
  api.mk(B,'pbp',o); api.mk(B,'alvo',o); api.mk(B,'malha',o);
  B.status='Carregando estrutura molecular…';
  Promise.all([window.Modelos3D.carregarGLB(THREE,GLB), fetch(JSN).then(function(r){if(!r.ok) throw new Error('HTTP '+r.status);return r.json();})]).then(function(res){
    dados=res[1]; montarPBP(api,B,res[0].geos.pbp); montarGlico(api,B);
    fetch(PGJ).then(function(r){if(!r.ok) throw new Error('HTTP '+r.status);return r.json();}).then(function(pg){
      montarMalha(api,B,pg); document.documentElement.setAttribute('data-malha','ok');
      if(M.state().scene==='parede'&&M.state().sel==='malha') mostrar('malha');
    }).catch(function(e){console.warn('Modelo do peptidoglicano indisponível',e);});
    B.status=''; document.documentElement.setAttribute('data-parede','ok');
    if(M.state().scene==='parede'){ $('note').textContent=M.nota(); M.select(M.state().sel||'pbp'); }
  }).catch(function(e){console.warn('Modelos da parede indisponíveis',e);
    $('note').textContent='Não foi possível carregar as estruturas. Volte à célula.'; M.remover('parede',B);});
  return B;
}
function rotulo(api,B,grupo,texto,cor,p){var s=api.labelSprite(texto,cor);s.position.copy(p);grupo.add(s);B.labels.push(s);s.visible=M.state().labels;return s;}

function montarPBP(api,B,geo){
  var E=0.052, g=new THREE.Group(), d=dados.pbp;
  var prot=new THREE.Mesh(geo,phong('#d9d9d9',{vertexColors:true,transparent:true,opacity:0.34,depthWrite:false})); prot.scale.setScalar(E); prot.renderOrder=5;
  var ser=bolasBastoes(d.serina,E,'#FACC15',0.7), mer=bolasBastoes(d.meropenem,E,'#E11D48',0.7);
  var sitio=V(d.sitio).multiplyScalar(E);
  g.add(prot,ser,mer);
  // peptidoglicano esquemático: duas fitas com suas cadeias peptídicas, à frente do sítio ativo
  var fitas=new THREE.Group(), pontas=[];
  [0.62,-0.62].forEach(function(dy){
    var y=sitio.y+dy, z=sitio.z+0.55;
    for(var i=0;i<9;i++) fitas.add(bola(new THREE.Vector3(sitio.x+(i-4)*0.2,y,z),0.1,i%2?'#0369A1':'#7DD3FC'));
    [-0.45,0.45].forEach(function(dx){var a=new THREE.Vector3(sitio.x+dx,y,z), b=new THREE.Vector3(sitio.x+dx,y-Math.sign(dy)*0.4,z);
      fitas.add(bastao(a,b,0.035,'#38BDF8'),bola(b,0.075,'#F97316')); pontas.push(b);});
  });
  var cruz=[bastao(pontas[0],pontas[2],0.04,'#22C55E'),bastao(pontas[1],pontas[3],0.04,'#22C55E')];
  cruz.forEach(function(c){fitas.add(c);}); g.add(fitas);
  var halo=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.014,8,48),phong('#E11D48',{transparent:true,opacity:0.85,depthTest:false}));
  halo.position.copy(sitio); halo.renderOrder=12; halo.visible=false; g.add(halo);
  rotulo(api,B,g,'PBP','#2563EB',new THREE.Vector3(-1.3,1.55,0));
  var lm=rotulo(api,B,g,'beta-lactâmico','#E11D48',sitio.clone().add(new THREE.Vector3(0.15,-0.62,0.2)));
  var ls=rotulo(api,B,g,'serina do sítio ativo','#A16207',sitio.clone().add(new THREE.Vector3(-0.1,0.62,0.2)));
  B.pbp={g:g,prot:prot,mer:mer,ser:ser,sitio:sitio,fitas:fitas,cruz:cruz,halo:halo,lm:lm,ls:ls};
  api.add(B,'pbp',g,3,false);
}
function montarMalha(api,B,d){
  var E=0.092, g=new THREE.Group();
  var base=bolasBastoes(d,E,'#94A3B8',0.42,d.acucar,'#38BDF8'); g.add(base);
  var cx=new THREE.Group(), dd=new THREE.Group();
  d.cruzada.forEach(function(i){cx.add(bola(V(d.atomos[i].slice(1)).multiplyScalar(E),0.14,'#22C55E'));});
  d.dala.forEach(function(i){if(d.atomos[i][0]!=='H') dd.add(bola(V(d.atomos[i].slice(1)).multiplyScalar(E),0.07,'#F97316'));});
  [cx,dd].forEach(function(gr){gr.traverse(function(m){if(m.material){m.material.transparent=true;m.material.opacity=0.8;m.material.depthTest=false;m.renderOrder=11;}});g.add(gr);});
  var c1=V(d.atomos[d.cruzada[0]].slice(1)).multiplyScalar(E), c2=V(d.atomos[d.cruzada[1]].slice(1)).multiplyScalar(E);
  var lx=rotulo(api,B,g,'ligação cruzada','#15803D',c1.clone().add(c2).multiplyScalar(0.5).add(new THREE.Vector3(0,0.6,0.3)));
  var m=new THREE.Vector3(); d.dala.forEach(function(i){m.add(V(d.atomos[i].slice(1)));}); m.multiplyScalar(E/d.dala.length);
  var ld=rotulo(api,B,g,'D-Ala-D-Ala livre','#EA580C',m.clone().add(new THREE.Vector3(0,0.6,0.3)));
  rotulo(api,B,g,'açúcares (GlcNAc–MurNAc)','#0369A1',new THREE.Vector3(0,-1.35,0.2));
  g.visible=false; B.malha={g:g,cx:cx,dd:dd,lx:lx,ld:ld}; api.add(B,'malha',g,3,false);
}
function montarGlico(api,B){
  var E=0.17, g=new THREE.Group(), d=dados.glico;
  var van=bolasBastoes(d.vancomicina,E,'#0F766E',0.42), pep=bolasBastoes(d.peptideo,E,'#94A3B8',0.42,d.dala,'#F97316');
  var pontes=new THREE.Group();
  d.pontesH.forEach(function(l){var a=V(d.vancomicina.atomos[l[0]].slice(1)).multiplyScalar(E), b=V(d.peptideo.atomos[l[1]].slice(1)).multiplyScalar(E);
    for(var i=1;i<6;i++) pontes.add(bola(a.clone().lerp(b,i/6),0.03,'#111827'));});
  g.add(van,pep,pontes);
  var topo=0, meio=new THREE.Vector3(); d.dala.forEach(function(i){var a=d.peptideo.atomos[i];meio.add(new THREE.Vector3(a[1],a[2],a[3]));topo=Math.max(topo,a[2]);});
  meio.multiplyScalar(E/d.dala.length);
  rotulo(api,B,g,'D-Ala-D-Ala','#EA580C',new THREE.Vector3(meio.x,topo*E+0.55,meio.z));
  B.glico={g:g,van:van,pontes:pontes};
  api.add(B,'alvo',g,3,false);
}

/* chamado ao selecionar um chip na cena da parede: mostra o alvo e inicia a animação */
function mostrar(sel){
  var B=M.cur(); if(!B.pbp) return;
  var te=$('t-esq'); if(te) te.hidden=(sel==='malha');
  B.pbp.g.visible=sel==='pbp'||!sel; B.glico.g.visible=sel==='alvo'; if(B.malha) B.malha.g.visible=sel==='malha';
  if(sel==='malha'&&!B.malha){ $('note').textContent='Carregando estrutura molecular…'; $('note').hidden=false; return; }
  if(!sel){ atual=null; B.pbp.mer.position.set(0,0,0); B.pbp.cruz.forEach(function(c){c.visible=true;}); $('mec-cap').hidden=true; $('note').hidden=false; return; }
  atual=sel; ultimo=-1; t0=performance.now(); $('note').hidden=true; $('hint').classList.add('off');
  M.orbit.theta=sel==='pbp'?0.35:0.2; M.orbit.phi=sel==='pbp'?1.45:1.35;
  M.orbit.tTarget.set(0,sel==='alvo'?0.15:0,0); M.orbit.tDist=sel==='pbp'?6.4:sel==='malha'?5.4:6.2;
}
function parar(){ if(!atual) return; atual=null; $('mec-cap').hidden=true; $('note').hidden=false; }

/* na célula: botões dentro da ficha "Parede" */
function painel(sel){
  var corpo=$('sheet-body'); if(!corpo||M.state().scene!=='bact'||sel!=='wall') return;
  var box=document.createElement('div'); box.className='mec-btns';
  ['pbp','alvo','malha'].forEach(function(k){var b=document.createElement('button'); b.className='mec-b'; b.dataset.mec=k; b.textContent='▶ '+CLASSES[k].nome;
    b.addEventListener('click',function(){ if(k!=='malha'&&window.Esquemas) window.Esquemas.abrir(k,function(){M.abrir(k);}); else M.abrir(k); }); box.appendChild(b);});
  var h=corpo.querySelector('h2'); h.parentNode.insertBefore(box,h.nextSibling);
}

function quadro(now){
  if(!atual||M.state().scene!=='parede') return;
  var B=M.cur(), t=parado?8.5:((now-t0)/1000)%DUR;
  var passo=t<2.5?0:t<4.5?1:t<7?2:3;
  if(passo!==ultimo){ultimo=passo; var cap=$('mec-cap'); cap.hidden=false; cap.textContent=(passo+1)+'/4 · '+CLASSES[atual].passos[passo];
    if(atual==='pbp'){ var perto=passo===1||passo===2; // aproxima a câmera no sítio ativo
      M.orbit.tTarget.copy(perto?B.pbp.sitio:new THREE.Vector3()); M.orbit.tDist=perto?3.3:6.4; } }
  if(atual==='malha'){
    var Q=B.malha; if(!Q){M.redraw();return;}
    Q.cx.visible=passo===1||passo===2; Q.dd.visible=passo===3; Q.lx.visible=M.state().labels&&(passo===1||passo===2); Q.ld.visible=M.state().labels&&passo===3;
    Q.g.rotation.y=parado?0:now*0.00022;
  } else if(atual==='pbp'){
    var P=B.pbp, chega=suave((t-2.5)/2);
    P.mer.position.set(1.5*(1-chega),-0.5*(1-chega),2.0*(1-chega));
    var perto=passo===1||passo===2;
    P.prot.material.opacity=perto?0.16:0.34; P.halo.visible=passo>=2; P.halo.lookAt(M.camera().position); P.halo.scale.setScalar(1+0.12*Math.sin(now*0.007));
    P.lm.visible=M.state().labels&&perto; P.ls.visible=M.state().labels&&perto;
    P.cruz.forEach(function(c,i){c.visible=passo===0?t>0.8+i*0.7:false;}); // forma as ligações; depois elas deixam de se formar
    P.fitas.visible=passo===0||passo===3;
    P.fitas.position.y=passo===3?0.07*Math.sin(now*0.012):0;
  } else {
    var G=B.glico, c=suave((t-2.5)/2.2);
    G.van.position.set(-0.9*(1-c),-2.2*(1-c),0.6*(1-c));
    G.pontes.visible=passo>=2;
  }
  M.redraw();
}
window.MecParede={bolas:bolasBastoes,ligar:function(a){M=a;},build:build,mostrar:mostrar,parar:parar,painel:painel,quadro:quadro,classes:CLASSES};
})();
