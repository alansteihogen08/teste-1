/* PharmaCalc — animações "como o fármaco age" no ribossomo (modo Molécula), separadas por subunidade.
   Sítios vêm das coordenadas da estrutura (meta.sitios do GLB). Fármaco, proteína nascente e movimentos são ESQUEMÁTICOS.
   Depende do motor de mecanismos3d.html (state, orbit, cur, SCENES, FICHAS, ESCALA). */
(function(){
'use strict';

var CLASSES={
  '30s':[
    {id:'amino',nome:'Aminoglicosídeos',sitio:'aminoglicosideo',fichas:['amicacina','gentamicina'],passos:[
      'O aminoglicosídeo chega à subunidade 30S',
      'Liga-se ao sítio A do rRNA 16S (centro de decodificação)',
      'A leitura do mRNA fica errada: tRNAs incorretos são aceitos',
      'Resultado: proteínas defeituosas (efeito bactericida)']},
    {id:'tetra',nome:'Tetraciclinas',sitio:'tetraciclina',fichas:['tetraciclinas','tigeciclina'],passos:[
      'A tetraciclina chega à subunidade 30S',
      'Liga-se ao rRNA 16S junto ao sítio A',
      'O aminoacil-tRNA não consegue se encaixar no sítio A',
      'Resultado: a proteína para de crescer (bacteriostático)']}
  ],
  '50s':[
    {id:'macro',nome:'Macrolídeos',sitio:'macrolideo',fichas:['azitromicina','claritromicina','macrolideos'],passos:[
      'O macrolídeo chega à subunidade 50S',
      'Aloja-se no túnel de saída, sobre o rRNA 23S',
      'A cadeia peptídica cresce poucos aminoácidos e esbarra no fármaco',
      'Resultado: alongamento interrompido (em geral bacteriostático)']},
    {id:'clinda',nome:'Clindamicina',sitio:'ptc',fichas:['clindamicina'],passos:[
      'A clindamicina chega à subunidade 50S',
      'Liga-se ao centro peptidiltransferase (rRNA 23S)',
      'A ponta do tRNA não se posiciona para formar a ligação peptídica',
      'Resultado: síntese proteica bloqueada (em geral bacteriostático)']},
    {id:'linez',nome:'Linezolida',sitio:'linezolida',fichas:[],passos:[
      'A linezolida chega à subunidade 50S',
      'Liga-se ao rRNA 23S no centro peptidiltransferase',
      'Impede a montagem do complexo de iniciação 70S',
      'Resultado: a tradução não começa']}
  ]
};

var M=null; // acesso ao motor, entregue por mecanismos3d.html
var DUR=9, atual=null, obj=null, t0=0, ultimoPasso=-1, salvo=null;
var parado=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function $(id){return document.getElementById(id);}
function v3(a){return new THREE.Vector3(a[0],a[1],a[2]).multiplyScalar(M.escala);}
function lim(x){return x<0?0:x>1?1:x;}
function suave(x){x=lim(x);return x*x*(3-2*x);}

/* botões de classe dentro da ficha; na célula, atalho para o modo Molécula */
function painel(sel){
  var corpo=$('sheet-body'), lista=CLASSES[sel]; if(!corpo||!lista) return;
  var cel=M.state().scene==='bact'; if(!cel&&M.state().scene!=='ribo') return;
  if(cel&&!M.pronto()) return;
  var box=document.createElement('div'); box.className='mec-btns';
  lista.forEach(function(c){
    var b=document.createElement('button'); b.className='mec-b'; b.dataset.mec=c.id; b.textContent='▶ '+c.nome;
    b.addEventListener('click',function(){
      if(cel){ M.abrir(); quandoPronto(function(){tocar(sel,c);}); return; }
      if(atual&&atual.id===c.id){ M.select(sel); } else tocar(sel,c);
    });
    box.appendChild(b);
  });
  var h=corpo.querySelector('h2'); h.parentNode.insertBefore(box,h.nextSibling);
}
function quandoPronto(fn,n){
  if(M.cur()&&M.cur().partes&&M.cur().partes['30s']) return fn();
  if((n||0)<80) setTimeout(function(){quandoPronto(fn,(n||0)+1);},100);
}

function mat(cor,op){return new THREE.MeshPhongMaterial({color:cor,shininess:60,transparent:true,opacity:op==null?1:op,depthTest:false,depthWrite:false});}
function bola(r,cor,ordem){var m=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),mat(cor));m.renderOrder=ordem||12;return m;}
function farmaco(){ // ícone esquemático de molécula pequena
  var g=new THREE.Group();
  [[0,0,0],[0.11,0.05,0],[-0.1,0.06,0.02],[0.02,-0.11,0.03]].forEach(function(p,i){var m=bola(i?0.075:0.095,'#E11D48',14);m.position.set(p[0],p[1],p[2]);g.add(m);});
  return g;
}
function cadeia(n){var a=[];for(var i=0;i<n;i++){var b=bola(0.065,'#FDE68A',13);b.visible=false;a.push(b);}return a;}

function tocar(sub,c){
  if(M.state().sel!==sub) M.select(sub); else parar();
  if(!M.cur().partes||!M.cur().sitios||!M.cur().sitios[c.sitio]) return;
  var S=M.cur().sitios, P=M.cur().partes, g=new THREE.Group();
  atual={id:c.id,sub:sub,c:c}; ultimoPasso=-1; t0=performance.now(); salvo=[];
  Object.keys(P).forEach(function(k){var m=P[k].mesh.material; salvo.push({m:P[k].mesh,pos:P[k].mesh.position.clone(),vis:P[k].mesh.visible,op:m.opacity,tr:m.transparent,dw:m.depthWrite,cor:m.color.getHex()});});
  var site=v3(S[c.sitio]), y=sub==='30s'?0.75:-0.75; // subunidade afastada para expor a interface
  if(c.id==='linez') y=-0.45;
  site.y+=y;
  obj={g:g,site:site,y:y,drug:farmaco(),
       halo:new THREE.Mesh(new THREE.TorusGeometry(0.2,0.018,8,32),mat('#E11D48',0.9)),
       peptideo:cadeia(c.id==='amino'?11:9)};
  obj.halo.renderOrder=13; obj.halo.position.copy(site);
  g.add(obj.drug,obj.halo); obj.peptideo.forEach(function(b){g.add(b);});
  if(c.id==='macro'){ // túnel de saída: do centro peptidiltransferase até a saída, passando pelo sítio do fármaco
    var p0=v3(S.ptc), p2=v3(S.saida_tunel); p0.y+=y; p2.y+=y;
    var dir=p2.clone().sub(p0).normalize(), ini=site.clone().addScaledVector(dir,-0.85);
    var curva=new THREE.CatmullRomCurve3([ini,p0,site.clone(),site.clone().lerp(p2,0.5),p2]);
    var tubo=new THREE.Mesh(new THREE.TubeGeometry(curva,48,0.13,14,false),mat('#FFFFFF',0.38)); tubo.renderOrder=11; g.add(tubo);
    obj.tunelDir=site.clone().sub(ini).normalize(); obj.tunelLado=new THREE.Vector3(0,0,1).cross(obj.tunelDir).normalize();
    obj.tunelTheta=Math.atan2(dir.x,dir.z)+Math.PI/2;
  }
  M.cur().root.add(g);

  function ver(nome,op){var p=P[nome]; if(!p) return; var m=p.mesh.material; p.mesh.visible=op>0; m.opacity=op; m.transparent=op<1; m.depthWrite=op>=1; m.needsUpdate=true;}
  if(sub==='30s'){ ver('30s',0.55); ver('50s',0); ver('lig',0.9); P['30s'].mesh.position.y=y; P.lig.mesh.position.y=y; P.trnaA.mesh.position.y=y; }
  else { ver('50s',c.id==='macro'?0.2:0.32); ver('30s',c.id==='linez'?0.75:0); ver('lig',0); P['50s'].mesh.position.y=y; }
  ver('trnaA',c.id==='linez'||c.id==='macro'?0:1);
  M.cur().labels.forEach(function(s){s.visible=false;});

  M.orbit.theta=0.25; M.orbit.phi=c.id==='linez'?1.45:c.id==='macro'?1.3:sub==='30s'?2.15:0.85;
  M.orbit.tTarget.copy(site).multiplyScalar(0.6); M.orbit.tDist=c.id==='linez'?7.2:c.id==='macro'?4.2:5.4;
  if(c.id==='macro'){ M.orbit.theta=obj.tunelTheta>Math.PI?obj.tunelTheta-2*Math.PI:obj.tunelTheta; M.orbit.phi=1.45; M.orbit.tTarget.copy(site); }
  document.querySelectorAll('.mec-b').forEach(function(b){b.classList.toggle('on',b.dataset.mec===c.id);});
  var fx=$('fx'); if(fx){ fx.querySelectorAll('a.fp').forEach(function(a){
    var id=(a.getAttribute('href').split('ficha=')[1]||'').split(':')[0]; a.style.display=c.fichas.indexOf(id)>-1?'':'none';});
    fx.style.display=c.fichas.length?'':'none'; }
  $('note').hidden=true; $('hint').classList.add('off');
}

function parar(){
  if(!atual) return;
  atual=null;
  if(obj&&obj.g.parent){ obj.g.parent.remove(obj.g); obj.g.traverse(function(m){if(m.geometry)m.geometry.dispose(); if(m.material)m.material.dispose();}); }
  obj=null;
  (salvo||[]).forEach(function(s){var m=s.m.material; s.m.position.copy(s.pos); s.m.visible=s.vis; m.opacity=s.op; m.transparent=s.tr; m.depthWrite=s.dw; m.color.setHex(s.cor); m.needsUpdate=true;});
  var ribo=M.built.ribo; if(ribo) ribo.labels.forEach(function(s){s.visible=M.state().labels;});
  $('mec-cap').hidden=true; $('note').hidden=false;
  M.state().dirty=true;
}

function quadro(now){
  if(!atual||M.state().scene!=='ribo') return;
  var t=parado?7.5:((now-t0)/1000)%DUR, id=atual.id, P=M.cur().partes, S=M.cur().sitios, site=obj.site, y=obj.y;
  var passo=t<2?0:t<3.5?1:t<6.5?2:3;
  if(passo!==ultimoPasso){ultimoPasso=passo; var cap=$('mec-cap'); cap.hidden=false; cap.textContent=(passo+1)+'/4 · '+atual.c.passos[passo];}

  // 1) o fármaco vem de fora até o sítio
  var fora=site.clone().add(new THREE.Vector3(1.5,atual.sub==='30s'?-0.9:0.9,0.7));
  obj.drug.position.lerpVectors(fora,site,suave(t/2.2)); obj.drug.rotation.set(t*1.5*(t<2.2),t*(t<2.2),0);
  obj.halo.visible=t>=2.2; obj.halo.lookAt(M.camera().position);
  obj.halo.scale.setScalar(1+0.25*Math.sin(now*0.007));

  // 2) consequência
  var u=lim((t-3.5)/3), trna=P.trnaA.mesh;
  if(id==='tetra'||id==='clinda'){ // tRNA do sítio A tenta entrar e é repelido
    var k=t<3.5?1.3:u<0.55?1.3-suave(u/0.55)*1.05:0.25+suave((u-0.55)/0.45)*1.05;
    trna.position.set(k*0.9,y+(id==='tetra'?-k*0.4:k*0.5),k*0.6);
  }
  if(id==='amino'){ // tRNA "errado" é aceito; a proteína sai com aminoácidos trocados
    var k2=t<3.5?1.2:1.2*(1-suave(u/0.5));
    trna.position.set(k2*0.9,y-k2*0.4,k2*0.6);
    trna.material.color.set(t<3.5?'#d9d9d9':'#ff6a3d');
    var n=Math.floor(lim((t-4.5)/3)*obj.peptideo.length);
    obj.peptideo.forEach(function(b,i){b.visible=i<n; b.material.color.set(i%3===2?'#E11D48':'#FDE68A');
      b.position.set(site.x-0.2-i*0.13, site.y-0.12-0.09*Math.sin(i*1.3), site.z+0.45+0.08*Math.cos(i));});
  }
  if(id==='macro'){ // a cadeia cresce a partir do centro peptidiltransferase e para no fármaco (comprimento ampliado)
    var n2=Math.floor(lim((t-3.3)/2.4)*6), tras=obj.tunelDir, lado=obj.tunelLado;
    obj.peptideo.forEach(function(b,i){b.visible=i<n2;
      var k=n2-1-i; // o primeiro aminoácido formado vai na frente
      b.position.copy(site).addScaledVector(tras,-0.2-k*0.125).addScaledVector(lado,Math.sin(k*1.2)*0.05);});
  }
  if(id==='linez'){ // a 30S tenta se unir à 50S e volta
    var a=t<3.5?1:u<0.55?1-0.6*suave(u/0.55):0.4+0.6*suave((u-0.55)/0.45);
    P['30s'].mesh.position.y=0.25+a*0.9;
  }
  M.state().dirty=true;
}

window.MecRibo={ligar:function(a){M=a;},painel:painel,parar:parar,quadro:quadro,ativo:function(){return !!atual;}};
})();
