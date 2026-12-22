/* PharmaCalc — QUINOLONAS no modo Molécula: DNA girase + DNA clivado + ciprofloxacino (PDB 2XCT, ver tools/pdb_dna.py).
   Átomos reais; o movimento (entrada do fármaco, tentativa de religar, afastamento das pontas) é esquemático. */
(function(){
'use strict';
var M=null, obj=null, atual=false, t0=0, ultimo=-1;
var DUR=11, E=0.05, GLB='data/atlas/modelos/dna-girase.glb', JSN='data/atlas/modelos/dna.json';
var parado=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var PASSOS=[
  'A DNA girase envolve o DNA, corta as duas fitas e depois as religa',
  'A quinolona se encaixa nos dois pontos de corte',
  'Com o fármaco no lugar, a enzima não consegue religar o DNA',
  'As quebras de fita dupla se acumulam e a bactéria morre'];
function $(id){return document.getElementById(id);}
function lim(x){return x<0?0:x>1?1:x;}
function suave(x){x=lim(x);return x*x*(3-2*x);}
function V(a){return new THREE.Vector3(a[0],a[1],a[2]).multiplyScalar(E);}
function phong(cor,extra){var m=new THREE.MeshPhongMaterial(Object.assign({color:cor,shininess:40,specular:0x222222},extra||{}));m.userData.noPulse=true;return m;}

function build(api){
  var B=api.newB(); api.mk(B,'quino',{scene:'gira',focus:[0,0,0],dist:7.4});
  B.status='Carregando estrutura molecular…';
  Promise.all([window.Modelos3D.carregarGLB(THREE,GLB), fetch(JSN).then(function(r){if(!r.ok) throw new Error('HTTP '+r.status);return r.json();})]).then(function(res){
    montar(api,B,res[0].geos,res[1]);
    B.status=''; document.documentElement.setAttribute('data-dna','ok');
    if(M.state().scene==='gira'){ $('note').textContent=M.nota(); M.select('quino'); }
  }).catch(function(e){console.warn('Modelo da girase indisponível',e);
    $('note').textContent='Não foi possível carregar a estrutura. Volte à célula.'; M.remover('gira',B);});
  return B;
}

function montar(api,B,geos,d){
  var g=new THREE.Group(), prot=[], fitas=[];
  ['B','D'].forEach(function(c){
    var m=new THREE.Mesh(geos['girase_'+c],phong('#d9d9d9',{vertexColors:true,transparent:true,opacity:0.3,depthWrite:false}));
    m.scale.setScalar(E); m.renderOrder=6; g.add(m); prot.push(m);
  });
  ['E','F','G','H'].forEach(function(c){
    var m=new THREE.Mesh(geos['fita_'+c],phong('#e6e6e6',{vertexColors:true,side:THREE.DoubleSide})); m.scale.setScalar(E); g.add(m);
    fitas.push({mesh:m,lado:d.ladoFita[c]});
  });
  // ciprofloxacino (bolas com coordenadas reais), desenhado por cima para não sumir dentro do DNA
  var drogas=d.cipro.map(function(mol){
    var gr=new THREE.Group();
    mol.atomos.forEach(function(a){
      var cor={C:'#FBBF24',N:'#2563EB',O:'#EF4444',F:'#22C55E'}[a[0]]||'#999999';
      var s=new THREE.Mesh(new THREE.SphereGeometry(0.62*E,10,8),phong(cor,{depthTest:false,transparent:true})); s.position.copy(V(a.slice(1))); s.renderOrder=12; gr.add(s);
    });
    g.add(gr); return gr;
  });
  // cortes: ligação que se refaz (verde) e anel vermelho no ponto travado
  var pontes=[], halos=[];
  d.cortes.forEach(function(c){
    var a=V(c[0]), b=V(c[1]), v=b.clone().sub(a);
    var m=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,v.length(),8),phong('#22C55E',{depthTest:false,transparent:true}));
    m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()); m.renderOrder=11; g.add(m); pontes.push(m);
    var h=new THREE.Mesh(new THREE.TorusGeometry(0.34,0.02,8,40),phong('#E11D48',{depthTest:false,transparent:true}));
    h.position.copy(a).add(b).multiplyScalar(0.5); h.renderOrder=13; h.visible=false; g.add(h); halos.push(h);
  });
  function rotulo(texto,cor,p){var s=api.labelSprite(texto,cor);s.position.copy(p);g.add(s);B.labels.push(s);s.visible=M.state().labels;return s;}
  rotulo('DNA girase','#1D4ED8',new THREE.Vector3(-1.2,1.9,0));
  rotulo('DNA','#6D28D9',new THREE.Vector3(1.9,-0.75,0.3));
  var lq=rotulo('quinolona','#B45309',new THREE.Vector3(0,-0.75,1.2));
  obj={g:g,prot:prot,fitas:fitas,drogas:drogas,pontes:pontes,halos:halos,lq:lq};
  api.add(B,'quino',g,3,false);
}

function mostrar(sel){
  if(!obj) return;
  if(!sel){ atual=false; repouso(); $('mec-cap').hidden=true; $('note').hidden=false; return; }
  atual=true; ultimo=-1; t0=performance.now(); $('note').hidden=true; $('hint').classList.add('off');
  M.orbit.theta=0.15; M.orbit.phi=1.3; M.orbit.tTarget.set(0,0,0); M.orbit.tDist=7.4;
}
function repouso(){
  obj.drogas.forEach(function(g){g.position.set(0,0,0);g.visible=true;});
  obj.fitas.forEach(function(f){f.mesh.position.set(0,0,0);});
  obj.pontes.forEach(function(p){p.visible=false;}); obj.halos.forEach(function(h){h.visible=false;});
}
function parar(){ if(!atual) return; atual=false; if(obj) repouso(); $('mec-cap').hidden=true; $('note').hidden=false; }

function quadro(now){
  if(!atual||M.state().scene!=='gira') return;
  var t=parado?6:((now-t0)/1000)%DUR, passo=t<3?0:t<5.2?1:t<8?2:3;
  if(passo!==ultimo){ultimo=passo; var cap=$('mec-cap'); cap.hidden=false; cap.textContent=(passo+1)+'/4 · '+PASSOS[passo];
    var perto=passo===1||passo===2; M.orbit.tDist=perto?4.4:7.4;}
  // 1) corta e religa (ligação verde pisca); 2) fármaco entra; 3) religação falha; 4) as pontas se afastam
  obj.pontes.forEach(function(p){p.visible=passo===0?(t<0.9||t>2.1):passo===2?(Math.floor(t*3)%2===0):false; p.scale.set(1,passo===2?0.45:1,1);});
  var chega=suave((t-3)/1.8);
  obj.drogas.forEach(function(g,i){g.visible=passo>0; g.position.set((i?1:-1)*1.2*(1-chega),(i?1:-1)*0.6*(1-chega),2.2*(1-chega));});
  obj.halos.forEach(function(h){h.visible=passo===2; h.lookAt(M.camera().position); h.scale.setScalar(1+0.15*Math.sin(now*0.007));});
  var abre=passo===3?suave((t-8)/2)*0.85:0;
  obj.fitas.forEach(function(f){f.mesh.position.x=f.lado*abre;});
  obj.drogas.forEach(function(g,i){if(passo===3) g.position.x=(i?1:-1)*abre*0.3;});
  obj.prot.forEach(function(m){m.material.opacity=passo===1||passo===2?0.14:0.3;});
  obj.lq.visible=M.state().labels&&passo>0;
  M.redraw();
}

/* na célula: botão de animação dentro da ficha "Quinolonas" */
function painel(sel){
  var corpo=$('sheet-body'); if(!corpo||M.state().scene!=='bact'||sel!=='dna') return;
  var box=document.createElement('div'); box.className='mec-btns';
  var b=document.createElement('button'); b.className='mec-b'; b.dataset.mec='quino'; b.textContent='▶ Ver em 3D';
  b.addEventListener('click',function(){M.abrir();}); box.appendChild(b);
  var h=corpo.querySelector('h2'); h.parentNode.insertBefore(box,h.nextSibling);
}
window.MecDNA={ligar:function(a){M=a;},build:build,mostrar:mostrar,parar:parar,painel:painel,quadro:quadro};
})();
