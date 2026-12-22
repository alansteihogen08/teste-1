/* PharmaCalc — FOLATO (SMX-TMP) e POLIMIXINAS no modo Molécula. Modelos: tools/pdb_outros.py.
   Estruturas reais: 3TZF, 6XG5 e o LPS de 1QFG. A polimixina B é um conformero calculado e o encaixe é ilustrativo. */
(function(){
'use strict';
var M=null, objs={}, atual=null, t0=0, ultimo=-1, E=0.06, DUR=12;
var BASE='data/atlas/modelos/';
var parado=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var CENAS={
  folato:{alvo:'folate',dist:8.8,passos:[
    'A bactéria produz folato em etapas: primeiro a DHPS, depois a DHFR',
    'O sulfametoxazol ocupa o lugar do PABA na DHPS',
    'A trimetoprima ocupa o sítio da DHFR',
    'Com as duas etapas bloqueadas, falta folato para fazer DNA']},
  polim:{alvo:'mem',dist:8.4,passos:[
    'A membrana externa dos Gram-negativos é coberta por LPS, unido por Mg²⁺ e Ca²⁺',
    'A polimixina, positiva, é atraída pelos fosfatos negativos do LPS',
    'Desloca os íons e insere a cauda entre os lipídios',
    'A membrana se desorganiza, o conteúdo vaza e a bactéria morre']}};
function $(id){return document.getElementById(id);}
function lim(x){return x<0?0:x>1?1:x;}
function suave(x){x=lim(x);return x*x*(3-2*x);}
function V(a){return new THREE.Vector3(a[0],a[1],a[2]).multiplyScalar(E);}
function phong(cor,extra){var m=new THREE.MeshPhongMaterial(Object.assign({color:cor,shininess:45,specular:0x222222},extra||{}));m.userData.noPulse=true;return m;}
function json(u){return fetch(u).then(function(r){if(!r.ok) throw new Error('HTTP '+r.status);return r.json();});}
function rotulo(api,B,g,texto,cor,p){var s=api.labelSprite(texto,cor);s.position.copy(p);g.add(s);B.labels.push(s);s.visible=M.state().labels;return s;}
function anel(r){var h=new THREE.Mesh(new THREE.TorusGeometry(r,0.025,8,44),phong('#E11D48',{depthTest:false,transparent:true}));h.renderOrder=13;h.visible=false;return h;}

function build(cena,api){
  var B=api.newB(); api.mk(B,cena,{scene:cena,focus:[0,0,0],dist:CENAS[cena].dist});
  B.status='Carregando estrutura molecular…';
  var p=cena==='folato'?Promise.all([window.Modelos3D.carregarGLB(THREE,BASE+'folato.glb'),json(BASE+'folato.json')]).then(function(r){folato(api,B,r[0].geos,r[1]);})
    :json(BASE+'polimix.json').then(function(d){polim(api,B,d);});
  p.then(function(){ B.status=''; document.documentElement.setAttribute('data-'+cena,'ok');
    if(M.state().scene===cena){ $('note').textContent=M.nota(cena); M.select(cena); }
  }).catch(function(e){console.warn('Modelo indisponível',e); $('note').textContent='Não foi possível carregar a estrutura. Volte à célula.'; M.remover(cena,B);});
  return B;
}

function folato(api,B,geos,d){
  var g=new THREE.Group(), o={g:g,enz:{}};
  [['dhps',1.75,'DHPS','#1D4ED8','#F59E0B','sulfametoxazol'],['dhfr',-1.75,'DHFR','#047857','#EC4899','trimetoprima']].forEach(function(c){
    var sub=new THREE.Group(); sub.position.y=c[1]; g.add(sub); var dd=d[c[0]];
    var m=new THREE.Mesh(geos[c[0]],phong('#e6e6e6',{vertexColors:true,transparent:true,opacity:0.34,depthWrite:false})); m.scale.setScalar(E); m.renderOrder=8; sub.add(m);
    sub.add(window.MecParede.bolas(dd.cofator,E,'#94A3B8',0.5));
    var droga=window.MecParede.bolas(dd.farmaco,E,c[4],0.7); sub.add(droga);
    var h=anel(0.42); h.position.copy(V(dd.sitio)); sub.add(h);
    rotulo(api,B,sub,c[2],c[3],new THREE.Vector3(-1.35,0.85,0.4));
    var lf=rotulo(api,B,sub,c[5],'#B45309',V(dd.sitio).add(new THREE.Vector3(0,-0.62,0.5)));
    o.enz[c[0]]={mesh:m,droga:droga,anel:h,rot:lf,sitio:V(dd.sitio).add(new THREE.Vector3(0,c[1]-0.35,0))};
  });
  g.position.y=-0.35; objs.folato=o; api.add(B,'folato',g,3,false);
}

function polim(api,B,d){
  var g=new THREE.Group(), lps=[], PASSO=1.45;
  [-1,0,1].forEach(function(i){
    var gr=window.MecParede.bolas(d.lps,E,i?'#FDBA74':'#FB7185',0.75);
    var piv=new THREE.Group(); piv.position.x=i*PASSO; piv.add(gr); g.add(piv); lps.push({g:piv,i:i});
  });
  var px=window.MecParede.bolas(d.polimixina,E,'#FACC15',0.8); g.add(px);
  var ions=[-1.5,-0.5,0.5,1.5].map(function(k){
    var s=new THREE.Mesh(new THREE.SphereGeometry(0.13,14,10),phong('#22C55E')); s.position.set(k*PASSO*0.72,0.12,0.45); g.add(s); return {m:s,p:s.position.clone(),k:k};
  });
  var vaza=[]; for(var n=0;n<26;n++){var s=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),phong('#38BDF8')); s.visible=false; g.add(s); vaza.push(s);}
  var alvo=new THREE.Vector3(); d.polimixina.atomos.forEach(function(a){alvo.add(V(a.slice(1)));}); alvo.divideScalar(d.polimixina.atomos.length);
  rotulo(api,B,g,'LPS','#BE123C',new THREE.Vector3(-1.45,1.45,0.3));
  rotulo(api,B,g,'Mg²⁺','#15803D',new THREE.Vector3(1.55,0.45,0.9));
  rotulo(api,B,g,'lipídio A','#9A3412',new THREE.Vector3(-1.45,-1.75,0.4));
  var lq=rotulo(api,B,g,'polimixina B (modelo)','#B45309',alvo.clone().add(new THREE.Vector3(0,0.85,0.6)));
  g.position.y=0.1;
  objs.polim={g:g,lps:lps,px:px,ions:ions,vaza:vaza,lq:lq,alvo:alvo};
  api.add(B,'polim',g,3,false);
}

function repouso(c){
  var o=objs[c]; if(!o) return;
  if(c==='folato') Object.keys(o.enz).forEach(function(k){var e=o.enz[k];e.droga.visible=true;e.droga.position.set(0,0,0);e.anel.visible=false;e.rot.visible=M.state().labels;e.mesh.material.opacity=0.34;});
  else{ o.px.position.set(0,0,0);o.px.visible=true;o.lq.visible=M.state().labels;
    o.lps.forEach(function(l){l.g.rotation.z=0;l.g.position.set(l.i*1.45,0,0);}); o.ions.forEach(function(i){i.m.visible=true;i.m.position.copy(i.p);}); o.vaza.forEach(function(v){v.visible=false;}); }
}
function mostrar(cena,sel){
  if(!objs[cena]) return;
  if(!sel){ atual=null; repouso(cena); $('mec-cap').hidden=true; $('note').hidden=false; return; }
  atual=cena; ultimo=-1; t0=performance.now(); repouso(cena); $('note').hidden=true; $('hint').classList.add('off');
  M.orbit.theta=0.2; M.orbit.phi=1.35; M.orbit.tTarget.set(0,0,0); M.orbit.tDist=CENAS[cena].dist;
}
function parar(){ if(!atual) return; var c=atual; atual=null; repouso(c); $('mec-cap').hidden=true; $('note').hidden=false; }

function quadro(now){
  if(!atual||M.state().scene!==atual) return;
  var o=objs[atual], t=parado?7:((now-t0)/1000)%DUR, passo=t<3?0:t<5.8?1:t<8.6?2:3, rot=M.state().labels;
  var novo=passo!==ultimo;
  if(novo){ultimo=passo; var cap=$('mec-cap'); cap.hidden=false; cap.textContent=(passo+1)+'/4 · '+CENAS[atual].passos[passo];}
  if(atual==='folato'){
    var A=o.enz.dhps, C=o.enz.dhfr;
    if(novo){var z=passo===1?A:passo===2?C:null; M.orbit.tTarget.copy(z?z.sitio:new THREE.Vector3()); M.orbit.tDist=z?3.6:CENAS.folato.dist;}
    [[A,1,3],[C,2,5.8]].forEach(function(q){var e=q[0], c=suave((t-q[2])/1.7);
      e.droga.visible=passo>=q[1]; e.droga.position.set(1.4*(1-c),0.5*(1-c),2.2*(1-c)); e.rot.visible=rot&&passo>=q[1];
      e.mesh.material.opacity=passo===q[1]?0.18:0.34;
      e.anel.visible=passo===3; if(passo===3){e.anel.lookAt(M.camera().position); e.anel.scale.setScalar(1+0.15*Math.sin(now*0.007));}});
  } else {
    if(novo){var perto=passo===2; M.orbit.tTarget.copy(perto?o.alvo:new THREE.Vector3()); M.orbit.tDist=perto?5.6:CENAS.polim.dist;}
    var chega=suave((t-3)/2.4);
    o.px.visible=passo>0; o.px.position.set(0.8*(1-chega),2.3*(1-chega),1.2*(1-chega)); o.lq.visible=rot&&passo>0&&passo<3;
    var sai=suave((t-6)/2);
    o.ions.forEach(function(i){i.m.position.set(i.p.x+i.k*0.35*sai,i.p.y+1.5*sai,i.p.z+0.4*sai); i.m.visible=passo<3;});
    var abre=passo===3?suave((t-8.6)/1.8):0;
    o.lps.forEach(function(l){var lado=l.i||0.35; l.g.position.set(l.i*1.45+lado*0.55*abre,l.i?0:-0.35*abre,0); l.g.rotation.z=-lado*0.55*abre;});
    o.vaza.forEach(function(v,n){v.visible=passo===3; if(passo===3){var f=((t-8.6)*0.45+n*0.137)%1; v.position.set(Math.sin(n*2.4)*0.5*(1+f),-2.4+4.6*f,Math.cos(n*1.7)*0.5);}});
  }
  M.redraw();
}

/* na célula: botão dentro das fichas "Folato" e "Membrana" */
function painel(sel){
  var corpo=$('sheet-body'), c=sel==='folate'?'folato':sel==='mem'?'polim':null; if(!corpo||!c||M.state().scene!=='bact') return;
  var box=document.createElement('div'); box.className='mec-btns';
  var b=document.createElement('button'); b.className='mec-b'; b.dataset.mec=c==='folato'?'folato':'polimix'; b.textContent='▶ Ver em 3D';
  b.addEventListener('click',function(){M.abrir(c);}); box.appendChild(b);
  var h=corpo.querySelector('h2'); h.parentNode.insertBefore(box,h.nextSibling);
}
window.MecOutros={ligar:function(a){M=a;},build:build,mostrar:mostrar,parar:parar,painel:painel,quadro:quadro};
})();
