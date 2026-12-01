/* PharmaCalc — Atlas 3D de bactérias (Etapa 1)
   Carregado por mecanismos3d.html apenas quando existe ?bug=<especie>.
   Lê data/atlas/*.json (estruturas, resistência, referências, bacterias/<id>.json).
   Representação ESQUEMÁTICA: estruturas reais desenhadas de forma simplificada; tamanhos, números e posições não são proporcionais. */
(function(){
'use strict';

/* ───────── apresentação por estrutura (ordem = ordem dos chips) ───────── */
var META = {
  capsula:                 {c:'#D97706', chip:'Cápsula',        g:'env'},
  glicocalice:             {c:'#B45309', chip:'Glicocálice',    g:'env'},
  membrana_externa:        {c:'#DC2626', chip:'Memb. externa',  g:'env'},
  porinas:                 {c:'#2563EB', chip:'Porinas',        g:'env'},
  bomba_efluxo:            {c:'#C2410C', chip:'Bomba de efluxo',g:'env'},
  espaco_periplasmatico:   {c:'#CA8A04', chip:'Periplasma',     g:'env'},
  parede_peptidoglicano:   {c:'#0A7EA4', chip:'Peptidoglicano', g:'env'},
  pbps:                    {c:'#0284C7', chip:'PBPs',           g:'env'},
  membrana_citoplasmatica: {c:'#4D7C0F', chip:'Memb. interna',  g:'env'},
  citoplasma:              {c:'#A16207', chip:'Citoplasma',     g:'int'},
  nucleoide:               {c:'#7C3AED', chip:'Nucleoide',      g:'int'},
  plasmideo:               {c:'#E11D48', chip:'Plasmídeos',     g:'int'},
  ribossomo_30s:           {c:'#10B981', chip:'30S',            g:'int'},
  ribossomo_50s:           {c:'#D97706', chip:'50S',            g:'int'},
  dhps_dhfr:               {c:'#0891B2', chip:'DHPS · DHFR',    g:'int'},
  flagelo:                 {c:'#0D9488', chip:'Flagelos',       g:'ape'},
  fimbrias_pili:           {c:'#DB2777', chip:'Fímbrias · pili',g:'ape'}
};
var ORDER = Object.keys(META);
var GROUP_NAMES = {env:'Envelope', int:'Interior da célula', ape:'Apêndices'};

var D = {}; // dados carregados

function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function jget(u){return fetch(u).then(function(r){if(!r.ok) throw new Error('HTTP '+r.status+' '+u); return r.json();});}
function refShort(k){var m=/^([a-z]+)(\d{4})/.exec(k); return m? m[1].charAt(0).toUpperCase()+m[1].slice(1)+' '+m[2] : k;}

/* ───────── carregamento de dados ───────── */
function load(bug,A){
  var file=bug.replace(/_/g,'-');
  return Promise.all([
    jget('data/atlas/bacterias/'+file+'.json'),
    jget('data/atlas/estruturas.json'),
    jget('data/atlas/resistencia.json'),
    jget('data/atlas/referencias.json')
  ]).then(function(r){
    D.bug=r[0]; D.est=r[1].estruturas; D.res=r[2].mecanismos; D.refs=r[3].referencias||{};
    D.spec={}; D.default={};
    D.bug.estruturas.forEach(function(e){
      if(e.presente==='ausente'||!META[e.id]||!D.est[e.id]) return; // não representar o que não existe na espécie
      D.spec[e.id]=e; D.default[e.id]=!!e.exibir_por_padrao;
    });
    D.ids=ORDER.filter(function(id){return D.spec[id];});
    var tips={};
    D.ids.forEach(function(id){ tips[id]=tip(id); });
    A.SCENES.atlas={bg:'#EBF5FB',
      note:'Modelo esquemático: estruturas reais simplificadas; tamanhos, números e posições não são proporcionais.',
      sLabel:'Antimicrobianos', home:{dist:7.6,half:2.05}, tips:tips};
  });
}

function tip(id){
  var e=D.est[id], sp=D.spec[id], m=META[id];
  var h='<b>Composição:</b> '+esc(e.composicao)+'<br><b>Função:</b> '+esc(e.funcao);
  if(sp.nota) h+='<br><b>Nesta espécie:</b> '+esc(sp.nota);
  if(e.observacao) h+='<br><i>'+esc(e.observacao)+'</i>';
  if(e.refs&&e.refs.length) h+='<br><span style="opacity:.55;font-size:10px">Refs.: '+e.refs.map(refShort).join(' · ')+'</span>';
  var v=(e.tipo_representacao==='conceitual'?'Representação conceitual':'Estrutura real · representação esquemática');
  if(sp.presente==='variavel') v+=' · variável por cepa';
  return {c:m.c,chip:m.chip,t:e.nome,b:h,s:e.relevancia_antimicrobianos||'—',v:v};
}

/* ───────── modelo 3D ───────── */
var grp={}, vis={};

function build(A){
  var THREE=A.THREE,V=A.V,UP=A.UP,TAU=A.TAU,add=A.add,mk=A.mk,phong=A.phong,shellMat=A.shellMat,wireMat=A.wireMat,proxy=A.proxy,instanced=A.instanced;
  var B=A.newB(), R=A.rng(7), L=2.2, S='atlas';
  grp={}; vis={};
  function has(id){return !!D.spec[id];}
  function G(id){ if(!grp[id]){grp[id]=new THREE.Group(); B.root.add(grp[id]);} return grp[id]; }
  function put(id,obj,prio,clip){ add(B,id,obj,prio,clip===undefined?true:clip); B.root.remove(obj); G(id).add(obj); }
  function target(id,focus,dist,lp,label){
    mk(B,id,{scene:S,focus:focus,dist:dist,label:label,lp:lp});
    var sp=B.labels[B.labels.length-1]; B.root.remove(sp); G(id).add(sp);
  }
  function cap(r,s,rs){var g=new THREE.CapsuleGeometry(r,L,s,rs);g.rotateZ(Math.PI/2);return g;}
  function surf(r,n){ // pontos na superfície da cápsula (eixo X)
    var aC=TAU*r*L, aE=4*Math.PI*r*r, out=[];
    for(var i=0;i<n;i++){
      if(R()<aC/(aC+aE)){var x=(R()-0.5)*L,a=R()*TAU,nr=V(0,Math.cos(a),Math.sin(a));out.push({p:V(x,nr.y*r,nr.z*r),n:nr});}
      else{var u=V(R()*2-1,R()*2-1,R()*2-1).normalize(),sg=u.x>=0?1:-1;u.x=Math.abs(u.x)*sg;out.push({p:V(sg*L/2+u.x*r,u.y*r,u.z*r),n:u});}
    }
    return out;
  }
  function onSide(x,ang,r){var n=V(0,Math.cos(ang),Math.sin(ang));return {p:V(x,n.y*r,n.z*r),n:n};}

  /* alvos (foco da câmera, distância, posição do rótulo) */
  var T={
    capsula:               [[0,1.0,0],4.6,[-1.5,1.3,0.2],'Cápsula'],
    glicocalice:           [[0,0.95,0],4.6,[-0.7,1.3,0.2],'Glicocálice'],
    membrana_externa:      [[1.5,0.5,0],4.0,[1.65,1.25,0.3],'Membrana externa'],
    porinas:               [[0.4,0.95,0.3],3.4,[0.1,1.3,0.4],'Porinas'],
    bomba_efluxo:          [[0.4,-0.8,-0.5],3.2,[-0.8,-1.25,0.3],'AcrAB-TolC'],
    espaco_periplasmatico: [[1.5,0.1,0],3.8,[0.0,-1.25,0.3],'Periplasma'],
    parede_peptidoglicano: [[1.5,-0.2,0],3.8,[1.6,-1.25,0.3],'Peptidoglicano'],
    pbps:                  [[0.6,0.7,0.3],3.2,[-0.1,0.98,0.4],'PBPs'],
    membrana_citoplasmatica:[[1.5,-0.5,0],3.8,[0.8,-1.25,0.3],'Membrana interna'],
    citoplasma:            [[0.5,0.2,0],4.0,[1.0,0.6,0.3],'Citoplasma'],
    nucleoide:             [[-0.8,0,0],3.2,[-0.9,0.6,0.4],'Nucleoide'],
    plasmideo:             [[0.15,0.35,0],3.0,[0.2,0.8,0.4],'Plasmídeo'],
    ribossomo_30s:         [[0.7,0,0],3.0,[1.2,-0.5,0.5],'30S'],
    ribossomo_50s:         [[0.7,0.1,0],3.0,[0.6,0.35,0.5],'50S'],
    dhps_dhfr:             [[0.15,-0.4,0.1],3.0,[0.15,-0.75,0.3],'DHPS · DHFR'],
    flagelo:               [[-0.5,-1.0,0.8],5.0,[-1.6,-1.7,0.8],'Flagelos'],
    fimbrias_pili:         [[0.5,1.1,0.2],4.4,[0.9,1.3,0.3],'Fímbrias']
  };
  D.ids.forEach(function(id){ var t=T[id]; target(id,t[0],t[1],t[2],t[3]); });

  /* camadas externas */
  if(has('capsula')){ put('capsula',new THREE.Mesh(cap(1.14,8,24),shellMat('#F59E0B',0.10,0.30)),1); }
  if(has('glicocalice')){
    put('glicocalice',new THREE.Mesh(cap(1.07,8,20),wireMat('#B45309',0.22,0.7)),-1);
    put('glicocalice',new THREE.Mesh(cap(1.07,8,20),shellMat('#B45309',0.05,0.22)),1);
  }
  if(has('membrana_externa')){
    put('membrana_externa',new THREE.Mesh(cap(0.94,10,24),shellMat('#EF4444',0.12,0.34)),1);
    var lps=surf(0.94,80);
    put('membrana_externa',instanced(new THREE.ConeGeometry(0.032,0.17,6),phong('#DC2626'),lps.length,function(i,d){
      d.position.copy(lps[i].p).addScaledVector(lps[i].n,0.08); d.quaternion.setFromUnitVectors(UP,lps[i].n); d.scale.set(1,1,1);
    }),2);
  }
  if(has('porinas')){
    var po=surf(0.94,46);
    put('porinas',instanced(new THREE.CylinderGeometry(0.04,0.04,0.15,8),phong('#2563EB'),po.length,function(i,d){
      d.position.copy(po[i].p); d.quaternion.setFromUnitVectors(UP,po[i].n); d.scale.set(1,1,1);
    }),2);
  }
  if(has('espaco_periplasmatico')){
    put('espaco_periplasmatico',new THREE.Mesh(cap(0.91,8,20),shellMat('#EAB308',0.10,0.30)),1);
  }
  if(has('parede_peptidoglicano')){
    put('parede_peptidoglicano',new THREE.Mesh(cap(0.85,6,14),wireMat('#0A7EA4',0.34,0.8)),-1);
    put('parede_peptidoglicano',new THREE.Mesh(cap(0.85,8,20),shellMat('#0A7EA4',0.08,0.30)),1);
  }
  if(has('pbps')){
    var pb=surf(0.80,34);
    put('pbps',instanced(new THREE.BoxGeometry(0.11,0.11,0.075),phong('#0284C7'),pb.length,function(i,d){
      d.position.copy(pb[i].p); d.quaternion.setFromUnitVectors(V(0,0,1),pb[i].n); d.scale.set(1,1,1);
    }),2);
  }
  if(has('membrana_citoplasmatica')){
    put('membrana_citoplasmatica',new THREE.Mesh(cap(0.77,8,20),shellMat('#65A30D',0.14,0.34)),1);
  }
  if(has('citoplasma')){
    put('citoplasma',new THREE.Mesh(cap(0.74,8,20),shellMat('#FDE047',0.07,0.26)),1);
  }

  /* bomba de efluxo tripartida (AcrB na membrana interna · AcrA no periplasma · TolC na membrana externa) */
  if(has('bomba_efluxo')){
    [[-0.9,-1.2],[-0.3,-0.6],[0.4,-1.9],[1.0,-2.5],[-0.2,1.3],[0.7,0.7]].forEach(function(xa){
      var s=onSide(xa[0],xa[1],0.87), g=new THREE.Group();
      var a=new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.065,0.12,6),phong('#9A3412')); a.position.y=-0.115;
      var b=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.12,8),phong('#EA580C')); b.position.y=-0.01;
      var c=new THREE.Mesh(new THREE.CylinderGeometry(0.048,0.048,0.24,8),phong('#FB923C')); c.position.y=0.02;
      g.add(a,b,c); g.position.copy(s.p); g.quaternion.setFromUnitVectors(UP,s.n);
      put('bomba_efluxo',g,2);
    });
  }

  /* nucleoide: cromossomo circular único, enovelado (representação esquemática) */
  if(has('nucleoide')){
    [0,1.9].forEach(function(ph,k){
      var pts=[]; for(var i=0;i<160;i++){var u=i/160*TAU;
        pts.push(V(-0.8+0.62*Math.sin(3*u+0.4+ph)*(0.75+0.25*Math.cos(7*u+ph)), 0.32*Math.sin(5*u+ph)+0.1*Math.cos(9*u), 0.32*Math.cos(4*u+1+ph)+0.08*Math.sin(8*u)));}
      var tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),420,0.026,6,true),phong(k?'#8B5CF6':'#6D28D9'));
      put('nucleoide',tube,3,true);
    });
    var pn=proxy(new THREE.SphereGeometry(1,12,10)); pn.scale.set(0.85,0.5,0.5); pn.position.set(-0.8,0,0); put('nucleoide',pn,3);
  }
  /* plasmídeos (variável por cepa) */
  if(has('plasmideo')){
    [[-0.1,-0.38,0.22],[0.2,0.42,-0.2],[0.55,-0.45,-0.12]].forEach(function(p,i){
      var t=new THREE.Mesh(new THREE.TorusGeometry(0.09,0.017,8,20),phong('#E11D48')); t.position.set(p[0],p[1],p[2]); t.rotation.set(0.6+i,0.4*i,0.2);
      put('plasmideo',t,3);
      var px=proxy(new THREE.SphereGeometry(0.17,8,6)); px.position.copy(t.position); put('plasmideo',px,3);
    });
  }
  /* ribossomos 30S e 50S */
  if(has('ribossomo_30s')||has('ribossomo_50s')){
    var rp=[]; var tries=0;
    while(rp.length<12&&tries++<400){var x=R()*1.5, y=(R()-0.5)*1.0, z=(R()-0.5)*1.0; if(Math.hypot(y,z)<0.46) rp.push([x,y,z]);}
    if(has('ribossomo_50s')) put('ribossomo_50s',instanced(new THREE.SphereGeometry(1,16,12),phong('#F59E0B'),rp.length,function(i,d){
      d.position.set(rp[i][0],rp[i][1]+0.1,rp[i][2]); d.scale.set(0.15,0.115,0.12); d.quaternion.identity();
    }),3,true);
    if(has('ribossomo_30s')) put('ribossomo_30s',instanced(new THREE.SphereGeometry(1,16,12),phong('#10B981'),rp.length,function(i,d){
      d.position.set(rp[i][0]+0.02,rp[i][1]-0.075,rp[i][2]); d.scale.set(0.11,0.075,0.095); d.quaternion.identity();
    }),3,true);
  }
  /* enzimas do folato */
  if(has('dhps_dhfr')){
    var e1=new THREE.Mesh(new THREE.CapsuleGeometry(0.075,0.12,4,10),phong('#0891B2')); e1.rotation.z=Math.PI/2; e1.position.set(-0.05,-0.42,0.15);
    var e2=new THREE.Mesh(new THREE.IcosahedronGeometry(0.13,1),phong('#0A7EA4')); e2.position.set(0.38,-0.45,0.02);
    put('dhps_dhfr',e1,3); put('dhps_dhfr',e2,3);
  }
  /* flagelos peritríquios (variável por cepa) */
  if(has('flagelo')){
    [[-0.8,0.6],[-0.2,-2.2],[0.5,2.4],[1.0,-0.5]].forEach(function(xa,k){
      var s=onSide(xa[0],xa[1],0.94), n=s.n, b1=V(1,0,0), b2=n.clone().cross(b1).normalize(), pts=[];
      var side=(k%2?1:-1);
      for(var i=0;i<=40;i++){var u=i/40, am=0.075*Math.min(1,u*3);
        pts.push(s.p.clone().addScaledVector(n,0.12+u*1.0).addScaledVector(b1,side*u*0.7)
          .addScaledVector(b1,am*Math.sin(u*TAU*3.2)).addScaledVector(b2,am*Math.cos(u*TAU*3.2)));}
      var fil=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),90,0.017,5,false),phong('#0D9488'));
      var body=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.13,8),phong('#115E59')); body.position.copy(s.p).addScaledVector(n,0.02); body.quaternion.setFromUnitVectors(UP,n);
      put('flagelo',fil,2); put('flagelo',body,2);
    });
  }
  /* fímbrias e pili (variável por cepa) */
  if(has('fimbrias_pili')){
    var fp=surf(0.94,100);
    put('fimbrias_pili',instanced(new THREE.CylinderGeometry(0.012,0.012,0.36,5),phong('#DB2777'),fp.length,function(i,d){
      d.position.copy(fp[i].p).addScaledVector(fp[i].n,0.18); d.quaternion.setFromUnitVectors(UP,fp[i].n); d.scale.set(1,1,1);
    }),2);
    var sx=onSide(0.3,1.0,0.94);
    var pil=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.95,6),phong('#9D174D')); pil.position.copy(sx.p).addScaledVector(sx.n,0.47); pil.quaternion.setFromUnitVectors(UP,sx.n);
    put('fimbrias_pili',pil,2);
  }

  /* visibilidade inicial (exibir_por_padrao) e preparo para esmaecer */
  D.ids.forEach(function(id){
    vis[id]={f:D.default[id]?1:0,t:D.default[id]?1:0};
    B.targets[id].mats.forEach(function(m){ m.userData.t0=m.transparent; });
    applyVis(A,B,id);
  });
  return B;
}

function selOp(A,m,id){return (A.state.sel===id&&m.userData.selOpacity!==undefined)?m.userData.selOpacity:m.userData.baseOpacity;}
function applyVis(A,B,id){
  var v=vis[id], g=grp[id]; if(!g) return;
  g.visible=v.f>0;
  B.targets[id].mats.forEach(function(m){
    m.opacity=selOp(A,m,id)*v.f;
    m.transparent=(v.f<1)||m.userData.t0;
  });
}
function setVisible(A,id,on){
  var B=A.getBuilt(); if(!B||!vis[id]) return;
  vis[id].t=on?1:0;
  if(!on&&A.state.sel===id) A.select(null);
  A.redraw();
}

/* ───────── interface: painéis Estruturas e Ficha ───────── */
var CSS='\
.atlas-top{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px;z-index:3}\
.atlas-ov{position:absolute;inset:8px;z-index:5;background:rgba(255,255,255,.97);border:1px solid var(--bd);border-radius:12px;display:none;flex-direction:column;overflow:hidden}\
.atlas-ov.show{display:flex}\
.atlas-ov header{display:flex;align-items:center;gap:8px;padding:.55rem .7rem;border-bottom:1px solid var(--bd);flex-shrink:0}\
.atlas-ov header h3{font-size:12.5px;font-weight:800;color:var(--navy);flex:1}\
.atlas-ov header button{font-family:var(--font);font-size:10px;font-weight:700;border:1px solid var(--bd);background:var(--s2);color:var(--mu);border-radius:8px;padding:5px 8px;cursor:pointer}\
.atlas-ov .bd{overflow-y:auto;padding:.5rem .7rem .8rem;flex:1;-webkit-overflow-scrolling:touch}\
.atlas-ov h4{font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:var(--mu);margin:.7rem 0 .25rem}\
.sr{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--bd)}\
.sr i{width:9px;height:9px;border-radius:50%;flex-shrink:0}\
.sr .nm{flex:1;font-size:11.5px;font-weight:700;color:var(--tx);cursor:pointer;line-height:1.25;text-align:left;background:none;border:none;font-family:var(--font);padding:0}\
.sr .nm small{display:block;font-size:9px;font-weight:600;color:var(--mu)}\
.sw{width:34px;height:20px;border-radius:10px;background:#BCCCDC;border:none;position:relative;cursor:pointer;flex-shrink:0;transition:background .2s}\
.sw::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .2s}\
.sw.on{background:var(--ac)}.sw.on::after{transform:translateX(14px)}\
.fc h4{margin-top:.8rem}.fc p,.fc li{font-size:11.5px;line-height:1.55;color:var(--tx)}.fc ul{padding-left:1.1rem}\
.fc .sci{font-size:14px;font-weight:800;font-style:italic;color:var(--navy)}\
.fc .gm{display:inline-block;font-size:9px;font-weight:800;background:#E0F2FE;color:var(--ac);border-radius:6px;padding:2px 7px;margin-left:6px;font-style:normal}\
.fc .rf{font-size:10px;color:var(--mu);line-height:1.5}\
.fc .dr{font-size:10px;color:var(--mu);background:var(--s2);border-radius:8px;padding:6px 8px;margin-top:.7rem}';

function ui(A){
  var st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  var stage=A.stageEl;
  var top=document.createElement('div'); top.className='atlas-top';
  top.innerHTML='<button class="tool" id="a-est">Estruturas</button><button class="tool" id="a-fic">Ficha</button>';
  stage.appendChild(top);
  var ovE=document.createElement('div'); ovE.className='atlas-ov'; ovE.id='a-ovE';
  var ovF=document.createElement('div'); ovF.className='atlas-ov'; ovF.id='a-ovF';
  stage.appendChild(ovE); stage.appendChild(ovF);

  ovE.innerHTML='<header><h3>Estruturas</h3><button id="a-all">Todas</button><button id="a-def">Padrão</button><button id="a-x1">✕</button></header><div class="bd" id="a-listE"></div>';
  ovF.innerHTML='<header><h3>Ficha microbiológica</h3><button id="a-x2">✕</button></header><div class="bd fc" id="a-listF"></div>';

  function show(ov){ovE.classList.toggle('show',ov===ovE);ovF.classList.toggle('show',ov===ovF);}
  function hide(){ovE.classList.remove('show');ovF.classList.remove('show');}
  document.getElementById('a-est').addEventListener('click',function(){ovE.classList.contains('show')?hide():(refresh(),show(ovE));});
  document.getElementById('a-fic').addEventListener('click',function(){ovF.classList.contains('show')?hide():show(ovF);});
  document.getElementById('a-x1').addEventListener('click',hide);
  document.getElementById('a-x2').addEventListener('click',hide);
  document.getElementById('a-all').addEventListener('click',function(){D.ids.forEach(function(id){setVisible(A,id,true);});refresh();});
  document.getElementById('a-def').addEventListener('click',function(){D.ids.forEach(function(id){setVisible(A,id,!!D.default[id]);});refresh();});

  function refresh(){
    var html='';
    ['env','int','ape'].forEach(function(g){
      var ids=D.ids.filter(function(id){return META[id].g===g;}); if(!ids.length) return;
      html+='<h4>'+GROUP_NAMES[g]+'</h4>';
      ids.forEach(function(id){
        var on=vis[id]&&vis[id].t===1, v=D.spec[id].presente==='variavel';
        html+='<div class="sr"><i style="background:'+META[id].c+'"></i><button class="nm" data-sel="'+id+'">'+esc(D.est[id].nome)+(v?'<small>variável por cepa</small>':'')+'</button><button class="sw'+(on?' on':'')+'" data-tg="'+id+'" aria-label="Exibir ou ocultar"></button></div>';
      });
    });
    document.getElementById('a-listE').innerHTML=html;
  }
  document.getElementById('a-listE').addEventListener('click',function(e){
    var t=e.target.closest('[data-tg]'), s=e.target.closest('[data-sel]');
    if(t){var id=t.getAttribute('data-tg'); setVisible(A,id,!(vis[id].t===1)); refresh();}
    else if(s){hide(); if(vis[s.getAttribute('data-sel')].t===0) setVisible(A,s.getAttribute('data-sel'),true); A.select(s.getAttribute('data-sel'));}
  });

  /* ficha */
  var b=D.bug, f='<p><span class="sci">'+esc(b.nome_cientifico)+'</span><span class="gm">Gram '+esc(b.gram)+'</span></p>';
  f+='<h4>Morfologia</h4><p>'+esc(b.morfologia)+'</p><h4>Arranjo celular</h4><p>'+esc(b.arranjo)+'</p>';
  if(b.caracteristicas_relevantes) f+='<h4>Características relevantes</h4><ul>'+b.caracteristicas_relevantes.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
  if(b.fatores_virulencia) f+='<h4>Fatores de virulência</h4><ul>'+b.fatores_virulencia.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
  if(b.mecanismos_resistencia) f+='<h4>Principais mecanismos de resistência</h4><ul>'+b.mecanismos_resistencia.map(function(m){var r=D.res[m.id];return '<li><b>'+esc(r?r.nome:m.id)+'.</b> '+esc(m.detalhe)+'</li>';}).join('')+'</ul>';
  if(b.infeccoes_associadas) f+='<h4>Infecções associadas</h4><ul>'+b.infeccoes_associadas.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
  if(b.refs&&b.refs.length) f+='<h4>Referências</h4>'+b.refs.map(function(k){return '<p class="rf">'+esc(D.refs[k]||k)+'</p>';}).join('');
  f+='<div class="dr">'+esc((b.modelo_3d&&b.modelo_3d.notas)||'Modelo esquemático.')+' Conteúdo em revisão pelo farmacêutico; conferir referências antes de uso clínico.</div>';
  document.getElementById('a-listF').innerHTML=f;

  /* esmaece estruturas e revela a que for selecionada */
  var last=null;
  A.frameHooks.push(function(dt){
    var B=A.getBuilt(); if(!B||A.state.scene!=='atlas') return;
    if(A.state.sel!==last){
      last=A.state.sel;
      if(last&&vis[last]&&vis[last].t===0){ vis[last].t=1; }
      if(ovE.classList.contains('show')) refresh();
    }
    var step=dt*5, any=false;
    for(var id in vis){ var v=vis[id]; if(v.f===v.t) continue; any=true;
      v.f=v.t>v.f?Math.min(v.t,v.f+step):Math.max(v.t,v.f-step); applyVis(A,B,id); }
    if(any) A.redraw();
  });
}

window.AtlasBact={load:load,build:build,ui:ui};
})();
