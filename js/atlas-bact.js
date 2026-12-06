/* PharmaCalc — Atlas 3D de bactérias (Etapa 1)
   Carregado por mecanismos3d.html apenas quando existe ?bug=<especie>.
   Lê data/atlas/*.json (estruturas, resistência, referências, bacterias/<id>.json).
   Representação ESQUEMÁTICA: estruturas reais desenhadas de forma simplificada; tamanhos, números e posições não são proporcionais. */
(function(){
'use strict';

/* ───────── apresentação por estrutura (ordem = ordem dos chips) ───────── */
var META = {
  compartimento_intracelular:{c:'#64748B', chip:'Compart. intracelular', g:'env'},
  capsula:                 {c:'#D97706', chip:'Cápsula',        g:'env'},
  glicocalice:             {c:'#B45309', chip:'Glicocálice',    g:'env'},
  camada_s:                {c:'#CA8A04', chip:'Camada S',       g:'env'},
  proteina_m:              {c:'#B45309', chip:'Proteína M',     g:'env'},
  micomembrana:            {c:'#C2410C', chip:'Micomembrana',   g:'env'},
  parede_micobacteriana:   {c:'#0A7EA4', chip:'Parede micobact.',g:'env'},
  membrana_externa:        {c:'#DC2626', chip:'Memb. externa',  g:'env'},
  porinas:                 {c:'#2563EB', chip:'Porinas',        g:'env'},
  bomba_efluxo:            {c:'#C2410C', chip:'Bomba de efluxo',g:'env'},
  espaco_periplasmatico:   {c:'#CA8A04', chip:'Periplasma',     g:'env'},
  parede_peptidoglicano:   {c:'#0A7EA4', chip:'Peptidoglicano', g:'env'},
  acidos_teicoicos:        {c:'#9333EA', chip:'Ác. teicoicos',  g:'env'},
  pbps:                    {c:'#0284C7', chip:'PBPs',           g:'env'},
  sistema_secrecao:        {c:'#0F766E', chip:'Sist. de secreção',g:'env'},
  membrana_citoplasmatica: {c:'#4D7C0F', chip:'Memb. interna',  g:'env'},
  citoplasma:              {c:'#A16207', chip:'Citoplasma',     g:'int'},
  esporo:                  {c:'#92400E', chip:'Endósporo',      g:'int'},
  corpo_reticulado:        {c:'#0369A1', chip:'Corpo reticulado',g:'int'},
  corpo_elementar:         {c:'#9A3412', chip:'Corpo elementar', g:'int'},
  nucleoide:               {c:'#7C3AED', chip:'Nucleoide',      g:'int'},
  plasmideo:               {c:'#E11D48', chip:'Plasmídeos',     g:'int'},
  ribossomo_30s:           {c:'#10B981', chip:'30S',            g:'int'},
  ribossomo_50s:           {c:'#D97706', chip:'50S',            g:'int'},
  dhps_dhfr:               {c:'#0891B2', chip:'DHPS · DHFR',    g:'int'},
  flagelo:                 {c:'#0D9488', chip:'Flagelos',       g:'ape'},
  organela_adesao:         {c:'#BE185D', chip:'Organela de adesão',g:'ape'},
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
    jget('data/atlas/referencias.json'),
    jget('data/atlas/alvos.json').catch(function(){return {alvos:{}};}), // camada de fármacos (etapa 3): se falhar, o resto do Atlas segue
    jget('data/atlas/animacoes/index.json').catch(function(){return {animacoes:[]};}), // etapa 4: pares fármaco x espécie com animação
    jget('data/atlas/variantes.json').catch(function(){return {variantes:[]};}) // variantes de mecanismos (opcional)
  ]).then(function(r){
    D.bug=r[0]; D.est=r[1].estruturas; D.res=r[2].mecanismos; D.refs=r[3].referencias||{}; D.alvos=r[4].alvos||{}; D.anims=r[5].animacoes||[]; D.vars=r[6].variantes||[];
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
      sLabel:'Antimicrobianos', home:{dist:Math.max(4.6,geom().out*3.3),half:geom().out+0.1}, tips:tips};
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

/* geometria geral da célula, a partir de modelo_3d da espécie: bacilo · cocobacilo · coco · diplococo */
function geom(){
  var m=D.bug.modelo_3d||{}, forma=m.forma||'bacilo', arr=m.arranjo_3d||'';
  var L;
  if(m.comprimento_esquematico!=null) L=m.comprimento_esquematico;
  else if(forma==='bacilo') L=m.proporcao_comprimento_largura?Math.max(1.8,Math.min(3.4,2.2+(m.proporcao_comprimento_largura-3)*0.5)):2.2;
  else L=({cocobacilo:0.7,coco:0,diplococo:0,coco_ovoide:0.5,coco_lanceolado:0.3,pleomorfico_alongado:1.6,coco_pequeno_forma_alternada:0}[forma]);
  if(L==null) L=2.2;
  var c=[[0,0,0]];
  if(arr==='cachos') c=[[-0.88,-0.51,0],[0.88,-0.51,0],[0,1.01,0]];
  else if(arr==='cadeias') c=[[-1.85,0,0],[0,0,0],[1.85,0,0]];
  else if(arr==='pares_cadeias_curtas') c=[[-1.2,0,0],[1.2,0,0]];
  else if(arr==='diplococo') c=[[-1.0,0,0],[1.0,0,0]];
  else if(forma==='diplococo') c=[[-0.88,0,0],[0.88,0,0]];
  var incl=(arr==='inclusao_intracelular'); if(incl) c=[[-0.5,0,0]]; // Chlamydia: corpo reticulado dentro de inclusão
  var segs=c.map(function(a){return {x:a[0],y:a[1],z:a[2]};});
  var out=0, outx=0, outy=0, tip=Math.max.apply(null,segs.map(function(q){return q.x;}))+L/2+0.94;
  segs.forEach(function(q){ out=Math.max(out,Math.hypot(q.x,q.y)+L/2+0.94); outx=Math.max(outx,Math.abs(q.x)+L/2+0.94); outy=Math.max(outy,Math.abs(q.y)+0.94); });
  if(incl){ out=3.1; outx=3.1; outy=2.4; }
  if(D.spec&&D.spec.organela_adesao){ out+=0.6; outx+=0.6; }
  if(D.spec&&D.spec.flagelo&&m.flagelos==='polar'){ out+=0.9; outx+=0.9; }
  return {m:m,forma:forma,L:L,tip:tip,segs:segs,out:out,outx:outx,outy:outy,gpos:(m.camadas_parede==='espessa'),incl:incl,myco:(m.camadas_parede==='micobacteriana'),semParede:(m.camadas_parede==='ausente')};
}

function build(A){
  var THREE=A.THREE,V=A.V,UP=A.UP,TAU=A.TAU,add=A.add,mk=A.mk,phong=A.phong,shellMat=A.shellMat,wireMat=A.wireMat,proxy=A.proxy,instanced=A.instanced;
  var B=A.newB(), R=A.rng(7), RR=A.rng(13), S='atlas', C=geom(), L=C.L, segs=C.segs, m3=C.m;
  grp={}; vis={};
  function has(id){return !!D.spec[id];}
  function G(id){ if(!grp[id]){grp[id]=new THREE.Group(); B.root.add(grp[id]);} return grp[id]; }
  function put(id,obj,prio,clip){ add(B,id,obj,prio,clip===undefined?true:clip); B.root.remove(obj); G(id).add(obj); }
  function target(id,focus,dist,lp,label){
    mk(B,id,{scene:S,focus:focus,dist:dist,label:label,lp:lp});
    var sp=B.labels[B.labels.length-1]; B.root.remove(sp); G(id).add(sp);
  }
  /* casca (uma cápsula por segmento: 1 em bacilos/cocos, 2 em diplococos) com material compartilhado */
  function shell(r,s,rs,mat){
    var g=new THREE.Group();
    segs.forEach(function(c){var geo=new THREE.CapsuleGeometry(r,L,s,rs);geo.rotateZ(Math.PI/2);var me=new THREE.Mesh(geo,mat);me.position.set(c.x,c.y,c.z);g.add(me);});
    return g;
  }
  function distAxis(p,c){var hx=L/2, x=Math.max(c.x-hx,Math.min(c.x+hx,p.x)); return Math.hypot(p.x-x,p.y-c.y,p.z-c.z);}
  function surf(r,n){ // pontos na superfície da(s) cápsula(s) (eixo X)
    var aC=TAU*r*L, aE=4*Math.PI*r*r, out=[], guard=0;
    while(out.length<n&&guard++<n*20){
      var cx=segs.length>1?segs[Math.floor(R()*segs.length)]:segs[0], p, nr;
      if(R()<aC/(aC+aE)){var x=(R()-0.5)*L,a=R()*TAU;nr=V(0,Math.cos(a),Math.sin(a));p=V(cx.x+x,cx.y+nr.y*r,cx.z+nr.z*r);}
      else{var u=V(R()*2-1,R()*2-1,R()*2-1).normalize(),sg=u.x>=0?1:-1;u.x=Math.abs(u.x)*sg;nr=u;p=V(cx.x+sg*L/2+u.x*r,cx.y+u.y*r,cx.z+u.z*r);}
      var inside=false; segs.forEach(function(o){ if(o!==cx&&distAxis(p,o)<r*0.97) inside=true; });
      if(!inside) out.push({p:p,n:nr});
    }
    return out;
  }
  /* pontos fixos: bacilos usam (x, ângulo) na lateral; demais formas sorteiam pontos da superfície no lado desejado */
  function onSide(x,ang,r){var n=V(0,Math.cos(ang),Math.sin(ang));return {p:V(x*L/2.2,n.y*r,n.z*r),n:n};}
  function sites(n,zsign,r){
    var all=surf(r,160).filter(function(s){return zsign===0||s.p.z*zsign>0.15;}); return all.slice(0,n);
  }
  function placeSites(spec,r){ // spec: lista [x,ang] para bacilo; senão sorteio alternando os lados
    if(C.forma==='bacilo') return spec.map(function(xa){return onSide(xa[0],xa[1],r);});
    var a=sites(Math.ceil(spec.length/2),-1,r), b=sites(Math.floor(spec.length/2),1,r); return a.concat(b);
  }

  /* alvos (foco da câmera, distância, posição do rótulo); x escalado pela extensão da célula */
  var fx=Math.max(0.7,C.outx/2.04), fy=Math.max(1,C.outy/1.6);
  var T={
    capsula:               [[0,1.0,0],4.6,[-1.5,1.3,0.2],'Cápsula'],
    glicocalice:           [[0,0.95,0],4.6,[-0.7,1.3,0.2],'Glicocálice'],
    membrana_externa:      [[1.5,0.5,0],4.0,[1.65,1.25,0.3],'Membrana externa'],
    porinas:               [[0.4,0.95,0.3],3.4,[0.1,1.3,0.4],'Porinas'],
    bomba_efluxo:          [[0.4,-0.8,-0.5],3.2,[-0.8,-1.25,0.3],'Bomba de efluxo'],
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
    fimbrias_pili:         [[0.5,1.1,0.2],4.4,[0.9,1.3,0.3],'Fímbrias'],
    camada_s:              [[0,1.0,0],4.6,[-0.7,1.3,0.3],'Camada S'],
    proteina_m:            [[0.4,1.0,0.2],4.0,[0.4,1.3,0.3],'Proteína M'],
    acidos_teicoicos:      [[1.0,0.7,0.3],3.4,[1.55,-1.25,0.3],'Ác. teicoicos'],
    esporo:                [[1.2,0,0],3.4,[1.3,-0.9,0.4],'Endósporo'],
    compartimento_intracelular:[[0,1.2,0],5.0,[-1.2,1.6,0.3],'Compartimento'],
    micomembrana:          [[1.5,0.5,0],4.0,[1.65,1.25,0.3],'Micomembrana'],
    parede_micobacteriana: [[1.5,-0.2,0],3.8,[1.6,-1.25,0.3],'Parede micobact.'],
    sistema_secrecao:      [[0.4,0.95,0.3],3.4,[0.5,1.3,0.4],'Sist. de secreção'],
    corpo_reticulado:      [[-0.5,0,0],3.6,[-0.5,1.35,0.3],'Corpo reticulado'],
    corpo_elementar:       [[1.5,0,0],3.2,[1.6,-0.85,0.3],'Corpo elementar'],
    organela_adesao:       [[1.6,0,0],3.0,[1.6,0.9,0.3],'Organela de adesão']
  };
  if(C.gpos) T.parede_peptidoglicano[3]='Parede espessa';
  if(C.incl) T.parede_peptidoglicano[3]='Anel de PG (septo)';
  if(C.incl){ T.corpo_reticulado[2]=[-0.5,1.3,0.3]; T.membrana_externa[2]=[0.0,-1.25,0.3]; }
  D.ids.forEach(function(id){
    var t=T[id], sx=function(a){return [a[0]*fx,(Math.abs(a[1])>=1.2?a[1]*fy:a[1]),a[2]];};
    var lbl=(id==='fimbrias_pili'&&D.spec[id])?(m3.fimbrias==='polar'?'Pili tipo IV':'Fímbrias · pili'):t[3];
    target(id,sx(t[0]),t[1],sx(t[2]),(id==='flagelo'&&m3.flagelos==='polar')?'Flagelo':lbl);
  });

  /* camadas externas */
  var rc=m3.capsula_espessura||1.14;
  if(has('capsula')){ put('capsula',shell(rc,8,24,shellMat('#F59E0B',0.10,0.30)),1); }
  if(has('glicocalice')){
    put('glicocalice',shell(Math.max(1.07,rc>1.2?rc+0.08:1.07),8,20,wireMat('#B45309',0.22,0.7)),-1);
    put('glicocalice',shell(Math.max(1.07,rc>1.2?rc+0.08:1.07),8,20,shellMat('#B45309',0.05,0.22)),1);
  }
  if(has('compartimento_intracelular')){ // vacúolo/inclusão/fagossomo que envolve o microrganismo (esquemático)
    if(C.incl){ var inc=new THREE.Mesh(new THREE.SphereGeometry(2.6,32,24),shellMat('#64748B',0.07,0.24)); inc.position.set(0.6,0,0); put('compartimento_intracelular',inc,1); }
    else put('compartimento_intracelular',shell(1.4,8,20,shellMat('#64748B',0.07,0.24)),1);
  }
  if(has('micomembrana')){ // membrana externa micobacteriana: ácidos micólicos (não é a membrana externa com LPS)
    put('micomembrana',shell(0.94,10,24,shellMat('#EA580C',0.12,0.34)),1);
    var my=surf(0.94,90);
    put('micomembrana',instanced(new THREE.CylinderGeometry(0.02,0.02,0.15,5),phong('#C2410C'),my.length,function(i,d){
      d.position.copy(my[i].p).addScaledVector(my[i].n,0.06); d.quaternion.setFromUnitVectors(UP,my[i].n); d.scale.set(1,1,1);
    }),2);
  }
  if(has('parede_micobacteriana')){ // peptidoglicano–arabinogalactano–ácidos micólicos
    [0.87,0.90].forEach(function(r){ put('parede_micobacteriana',shell(r,6,14,wireMat('#0A7EA4',0.32,0.8)),-1); });
    put('parede_micobacteriana',shell(0.885,8,20,shellMat('#0A7EA4',0.10,0.32)),1);
  }
  if(has('membrana_externa')){
    put('membrana_externa',shell(0.94,10,24,shellMat('#EF4444',0.12,0.34)),1);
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
    put('espaco_periplasmatico',shell(0.91,8,20,shellMat('#EAB308',0.10,0.30)),1);
  }
  if(has('parede_peptidoglicano')&&C.incl){ // Chlamydia: peptidoglicano detectado como anel no septo de divisão
    var ring=new THREE.Mesh(new THREE.TorusGeometry(0.82,0.028,8,40),phong('#0A7EA4')); ring.rotation.y=Math.PI/2; ring.position.set(segs[0].x,0,0);
    put('parede_peptidoglicano',ring,2);
  } else if(has('parede_peptidoglicano')&&C.myco){
    put('parede_peptidoglicano',shell(0.83,6,14,wireMat('#0A7EA4',0.34,0.8)),-1);
    put('parede_peptidoglicano',shell(0.83,8,20,shellMat('#0A7EA4',0.08,0.30)),1);
  } else if(has('parede_peptidoglicano')){
    if(C.gpos){ // parede espessa de Gram-positivas: várias camadas de peptidoglicano
      [0.79,0.84,0.89].forEach(function(r){ put('parede_peptidoglicano',shell(r,6,14,wireMat('#0A7EA4',0.30,0.8)),-1); });
      put('parede_peptidoglicano',shell(0.86,8,20,shellMat('#0A7EA4',0.10,0.32)),1);
    } else {
      put('parede_peptidoglicano',shell(0.85,6,14,wireMat('#0A7EA4',0.34,0.8)),-1);
      put('parede_peptidoglicano',shell(0.85,8,20,shellMat('#0A7EA4',0.08,0.30)),1);
    }
  }
  if(has('acidos_teicoicos')){ // ácidos teicoicos de parede e lipoteicoicos atravessando a parede
    var te=surf(0.87,64);
    put('acidos_teicoicos',instanced(new THREE.CylinderGeometry(0.014,0.014,0.24,5),phong('#9333EA'),te.length,function(i,d){
      d.position.copy(te[i].p).addScaledVector(te[i].n,0.02); d.quaternion.setFromUnitVectors(UP,te[i].n); d.scale.set(1,1,1);
    }),2);
  }
  if(has('proteina_m')){ // fibrilas de proteína M projetadas da parede
    var pm=surf(0.94,70);
    put('proteina_m',instanced(new THREE.CylinderGeometry(0.013,0.013,0.38,5),phong('#B45309'),pm.length,function(i,d){
      d.position.copy(pm[i].p).addScaledVector(pm[i].n,0.19); d.quaternion.setFromUnitVectors(UP,pm[i].n); d.scale.set(1,1,1);
    }),2);
  }
  if(has('camada_s')){ // camada S: rede proteica cristalina externa
    put('camada_s',shell(1.0,6,14,wireMat('#CA8A04',0.42,0.9)),-1);
    put('camada_s',shell(1.0,8,20,shellMat('#CA8A04',0.06,0.22)),1);
  }
  if(has('pbps')){
    var pb=surf(0.80,34);
    put('pbps',instanced(new THREE.BoxGeometry(0.11,0.11,0.075),phong('#0284C7'),pb.length,function(i,d){
      d.position.copy(pb[i].p); d.quaternion.setFromUnitVectors(V(0,0,1),pb[i].n); d.scale.set(1,1,1);
    }),2);
  }
  if(has('membrana_citoplasmatica')){
    put('membrana_citoplasmatica',shell(0.77,8,20,shellMat('#65A30D',0.14,0.34)),1);
  }
  if(has('citoplasma')){
    put('citoplasma',shell(0.74,8,20,shellMat('#FDE047',0.07,0.26)),1);
  }

  /* bomba de efluxo: tripartida em Gram-negativas (membrana interna · periplasma · membrana externa);
     em Gram-positivas (sem membrana externa) representa-se um transportador de componente único na membrana citoplasmática */
  if(has('bomba_efluxo')){
    var tri=has('membrana_externa');
    placeSites([[-0.9,-1.2],[-0.3,-0.6],[0.4,-1.9],[1.0,-2.5],[-0.2,1.3],[0.7,0.7]],tri?0.87:0.79).forEach(function(s){
      var g=new THREE.Group();
      if(tri){
        var a=new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.065,0.12,6),phong('#9A3412')); a.position.y=-0.115;
        var b=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.12,8),phong('#EA580C')); b.position.y=-0.01;
        var c=new THREE.Mesh(new THREE.CylinderGeometry(0.048,0.048,0.24,8),phong('#FB923C')); c.position.y=0.02;
        g.add(a,b,c);
      } else {
        var t=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.2,8),phong('#9A3412')); g.add(t);
      }
      g.position.copy(s.p); g.quaternion.setFromUnitVectors(UP,s.n);
      put('bomba_efluxo',g,2);
    });
  }

  /* sistema de secreção (tipos III, IV, VII): complexo que atravessa o envelope; com 'agulha' quando há membrana externa */
  if(has('sistema_secrecao')){
    var ndl=has('membrana_externa');
    placeSites([[-0.5,-0.9],[0.3,-1.5],[0.9,-2.3],[-0.1,1.1],[0.6,0.5]],0.86).forEach(function(s){
      var g=new THREE.Group();
      var base=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.075,0.22,10),phong('#0F766E')); g.add(base);
      var disc=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,0.03,12),phong('#115E59')); disc.position.y=-0.08; g.add(disc);
      if(ndl){var nd=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.34,6),phong('#14B8A6')); nd.position.y=0.27; g.add(nd);}
      g.position.copy(s.p); g.quaternion.setFromUnitVectors(UP,s.n); put('sistema_secrecao',g,2);
    });
  }
  /* organela de adesão (Mycoplasma): projeção polar com núcleo denso e adesinas na ponta */
  if(has('organela_adesao')){
    var s1=segs[segs.length-1], endx=s1.x+L/2+0.77;
    var nk=new THREE.CapsuleGeometry(0.2,0.25,6,14); nk.rotateZ(Math.PI/2);
    var neck=new THREE.Mesh(nk,shellMat('#BE185D',0.35,0.6)); neck.position.set(endx+0.1,s1.y,s1.z); put('organela_adesao',neck,2);
    var rod=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.7,8),phong('#9D174D')); rod.rotation.z=Math.PI/2; rod.position.set(endx-0.15,s1.y,s1.z); put('organela_adesao',rod,3);
    var ad=[]; for(var i=0;i<14;i++){var a=i/14*TAU, q=(i%2?0.9:0.55); ad.push(V(1,Math.cos(a)*q*0.5,Math.sin(a)*q*0.5).normalize());}
    put('organela_adesao',instanced(new THREE.ConeGeometry(0.025,0.16,5),phong('#EC4899'),ad.length,function(i,d){
      d.position.set(endx+0.42,s1.y,s1.z).addScaledVector(ad[i],0.04); d.quaternion.setFromUnitVectors(UP,ad[i]); d.scale.set(1,1,1);
    }),2);
  }
  /* Chlamydia: corpos reticulado (célula principal) e elementar (formas menores e densas) */
  if(has('corpo_reticulado')&&C.incl){
    put('corpo_reticulado',shell(1.0,8,20,wireMat('#0369A1',0.16,0.5)),-1);
    var pr=proxy(new THREE.SphereGeometry(0.55,10,8)); pr.position.set(segs[0].x,0,0); put('corpo_reticulado',pr,3);
  }
  if(has('corpo_elementar')&&C.incl){
    [[1.65,-0.25,0.3],[1.25,1.0,-0.3]].forEach(function(c){
      var e=new THREE.Mesh(new THREE.SphereGeometry(0.36,18,14),shellMat('#9A3412',0.22,0.5)); e.position.set(c[0],c[1],c[2]);
      var k=new THREE.Mesh(new THREE.SphereGeometry(0.2,14,10),phong('#7C2D12')); k.position.copy(e.position);
      put('corpo_elementar',e,1); put('corpo_elementar',k,3);
    });
  }

  /* nucleoide: cromossomo circular único por célula, enovelado (esquemático) */
  var nuc=[]; // elipsoides do nucleoide, para evitar sobreposição dos ribossomos
  if(has('nucleoide')){
    var fac=L>1?1:0.35, ext=L/2+0.77, sxn=Math.min(0.62,Math.max(0.25,ext*0.33));
    segs.forEach(function(sc){
      var cx=sc.x-0.43*ext*fac, cy=sc.y, cz=sc.z, k0=sxn/0.62; nuc.push({cx:cx,cy:cy,cz:cz,rx:sxn*1.15});
      [0,1.9].forEach(function(ph,k){
        var pts=[]; for(var i=0;i<160;i++){var u=i/160*TAU;
          pts.push(V(cx+k0*0.62*Math.sin(3*u+0.4+ph)*(0.75+0.25*Math.cos(7*u+ph)), cy+0.32*Math.sin(5*u+ph)+0.1*Math.cos(9*u), cz+0.32*Math.cos(4*u+1+ph)+0.08*Math.sin(8*u)));}
        var tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),420,0.026,6,true),phong(k?'#8B5CF6':'#6D28D9'));
        put('nucleoide',tube,3,true);
      });
      var pn=proxy(new THREE.SphereGeometry(1,12,10)); pn.scale.set(sxn*1.4,0.5,0.5); pn.position.set(cx,cy,cz); put('nucleoide',pn,3);
    });
  }
  /* endósporo subterminal (variável): córtex/capa e núcleo desidratado */
  var spo=null;
  if(has('esporo')){
    var s0=segs[0]; spo=V(s0.x+L/2-0.05,s0.y,s0.z);
    var coat=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),shellMat('#92400E',0.30,0.5)); coat.scale.set(0.56,0.40,0.40); coat.position.copy(spo);
    var core=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),phong('#D97706')); core.scale.set(0.34,0.22,0.22); core.position.copy(spo);
    put('esporo',coat,3); put('esporo',core,3);
  }
  /* plasmídeos (variável por cepa) */
  if(has('plasmideo')){
    var p0=segs[segs.length-1];
    [[-0.1,-0.38,0.22],[0.2,0.42,-0.2],[0.55,-0.45,-0.12]].forEach(function(p,i){
      var t=new THREE.Mesh(new THREE.TorusGeometry(0.09,0.017,8,20),phong('#E11D48')); t.position.set(p[0]*Math.min(1,fx+0.3)+p0.x,p[1]+p0.y,p[2]+p0.z); t.rotation.set(0.6+i,0.4*i,0.2);
      put('plasmideo',t,3);
      var px=proxy(new THREE.SphereGeometry(0.17,8,6)); px.position.copy(t.position); put('plasmideo',px,3);
    });
  }
  /* ribossomos 30S e 50S (sorteio dentro do citoplasma, fora do nucleoide e do esporo) */
  if(has('ribossomo_30s')||has('ribossomo_50s')){
    var rp=[], tries=0, want=12*segs.length;
    var xmin=Math.min.apply(null,segs.map(function(q){return q.x;}))-L/2-0.5, xmax=Math.max.apply(null,segs.map(function(q){return q.x;}))+L/2+0.5;
    var ymin=Math.min.apply(null,segs.map(function(q){return q.y;}))-0.5, ymax=Math.max.apply(null,segs.map(function(q){return q.y;}))+0.5;
    while(rp.length<want&&tries++<4000){
      var x=xmin+RR()*(xmax-xmin), y=ymin+RR()*(ymax-ymin), z=(RR()-0.5)*1.0, p=V(x,y,z), ok=false;
      segs.forEach(function(sc){ if(distAxis(p,sc)<0.5) ok=true; });
      nuc.forEach(function(n){ if(Math.pow((x-n.cx)/n.rx,2)+Math.pow((y-n.cy)/0.45,2)+Math.pow((z-n.cz)/0.45,2)<1) ok=false; });
      if(spo&&Math.pow((x-spo.x)/0.7,2)+Math.pow((y-spo.y)/0.5,2)+Math.pow((z-spo.z)/0.5,2)<1) ok=false;
      if(ok) rp.push([x,y,z]);
    }
    if(has('ribossomo_50s')) put('ribossomo_50s',instanced(new THREE.SphereGeometry(1,16,12),phong('#F59E0B'),rp.length,function(i,d){
      d.position.set(rp[i][0],rp[i][1]+0.1,rp[i][2]); d.scale.set(0.15,0.115,0.12); d.quaternion.identity();
    }),3,true);
    if(has('ribossomo_30s')) put('ribossomo_30s',instanced(new THREE.SphereGeometry(1,16,12),phong('#10B981'),rp.length,function(i,d){
      d.position.set(rp[i][0]+0.02,rp[i][1]-0.075,rp[i][2]); d.scale.set(0.11,0.075,0.095); d.quaternion.identity();
    }),3,true);
  }
  /* enzimas do folato */
  if(has('dhps_dhfr')){
    var f0=segs[0];
    var e1=new THREE.Mesh(new THREE.CapsuleGeometry(0.075,0.12,4,10),phong('#0891B2')); e1.rotation.z=Math.PI/2; e1.position.set(f0.x-0.05,f0.y-0.42,f0.z+0.15);
    var e2=new THREE.Mesh(new THREE.IcosahedronGeometry(0.13,1),phong('#0A7EA4')); e2.position.set(f0.x+0.38,f0.y-0.45,f0.z+0.02);
    put('dhps_dhfr',e1,3); put('dhps_dhfr',e2,3);
  }
  /* flagelos: peritríquios (vários pontos) ou polar (um só, no polo +X) */
  if(has('flagelo')){
    var fl=[];
    if(m3.flagelos==='polar') fl.push({p:V(C.tip,0,0),n:V(1,0,0),side:0,pole:true});
    else {
      var nf=m3.n_flagelos||4, base=[[-0.8,0.6],[-0.2,-2.2],[0.5,2.4],[1.0,-0.5],[-1.0,-1.2],[0.0,1.6],[0.8,-1.8],[-0.5,3.0]];
      placeSites(base.slice(0,nf),0.94).forEach(function(s,k){fl.push({p:s.p,n:s.n,side:(k%2?1:-1)});});
    }
    fl.forEach(function(f){
      var n=f.n, b1=Math.abs(n.x)>0.9?V(0,1,0):V(1,0,0), b2=n.clone().cross(b1).normalize(), pts=[], len=f.pole?1.5:1.0;
      for(var i=0;i<=40;i++){var u=i/40, am=0.075*Math.min(1,u*3);
        var q=f.p.clone().addScaledVector(n,0.12+u*len);
        if(!f.pole) q.addScaledVector(b1,f.side*u*0.7);
        q.addScaledVector(b1,am*Math.sin(u*TAU*3.2)).addScaledVector(b2,am*Math.cos(u*TAU*3.2)); pts.push(q);}
      var fil=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),90,0.017,5,false),phong('#0D9488'));
      var body=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.13,8),phong('#115E59')); body.position.copy(f.p).addScaledVector(n,0.02); body.quaternion.setFromUnitVectors(UP,n);
      put('flagelo',fil,2); put('flagelo',body,2);
    });
  }
  /* fímbrias e pili: difusos na superfície ou agrupados no polo (pili tipo IV polares) */
  if(has('fimbrias_pili')){
    if(m3.fimbrias==='polar'){
      var rods=[]; for(var i=0;i<16;i++){var a=i/16*TAU, sp=0.28+0.12*(i%3), n=V(1,Math.cos(a)*sp,Math.sin(a)*sp).normalize(); rods.push({p:V(C.tip-0.02,0,0).addScaledVector(n,0.02),n:n});}
      put('fimbrias_pili',instanced(new THREE.CylinderGeometry(0.012,0.012,0.5,5),phong('#DB2777'),rods.length,function(i,d){
        d.position.copy(rods[i].p).addScaledVector(rods[i].n,0.25); d.quaternion.setFromUnitVectors(UP,rods[i].n); d.scale.set(1,1,1);
      }),2);
    } else {
      var fp=surf(0.94,100);
      put('fimbrias_pili',instanced(new THREE.CylinderGeometry(0.012,0.012,0.36,5),phong('#DB2777'),fp.length,function(i,d){
        d.position.copy(fp[i].p).addScaledVector(fp[i].n,0.18); d.quaternion.setFromUnitVectors(UP,fp[i].n); d.scale.set(1,1,1);
      }),2);
      if(D.bug.id==='escherichia_coli'){ // pilus conjugativo (cepas com plasmídeo conjugativo)
        var sx=onSide(0.3,1.0,0.94);
        var pil=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.95,6),phong('#9D174D')); pil.position.copy(sx.p).addScaledVector(sx.n,0.47); pil.quaternion.setFromUnitVectors(UP,sx.n);
        put('fimbrias_pili',pil,2);
      }
    }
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
.fc .dr{font-size:10px;color:var(--mu);background:var(--s2);border-radius:8px;padding:6px 8px;margin-top:.7rem}\
.dg{margin:.8rem 0 .15rem}.dg b{display:block;font-size:11px;font-weight:800;color:var(--navy);line-height:1.3}.dg span{font-size:9.5px;color:var(--mu);line-height:1.4}\
.bdg{font-size:8.5px;font-weight:800;border-radius:6px;padding:2px 6px;flex-shrink:0;background:var(--s2);color:var(--mu);white-space:nowrap}\
.bdg.ok{background:#DCFCE7;color:#166534}.bdg.wn{background:#FEF3C7;color:#92400E}\
.nd{font-size:10px;line-height:1.5;color:var(--mu);background:var(--s2);border-radius:8px;padding:6px 8px;margin:.1rem 0 .2rem}\
.sheet .wr{margin-top:.45rem;font-size:10.5px;line-height:1.5;background:rgba(251,191,36,.14);color:#FDE68A;border-radius:8px;padding:6px 8px}\
.sheet ul.dl{padding-left:1rem;margin-top:.25rem}.sheet ul.dl li{font-size:10.5px;line-height:1.5;color:rgba(255,255,255,.85)}\
.sheet .fx2{display:flex;gap:6px;flex-wrap:wrap;margin-top:.5rem}\
.sheet button.fp{font-family:var(--font);cursor:pointer}\
.sheet .rs{border-color:rgba(248,113,113,.55)}.bdg.rd{background:#FEE2E2;color:#991B1B}';

/* ───────── Etapa 3: camada de fármacos (antimicrobiano → alvo → estruturas desta espécie) ───────── */
/* termos de classe usados só para sinalizar resistência intrínseca JÁ descrita na ficha da espécie (comparação por texto, sem acentos) */
var BL=['beta-lact'];
var DRUG_TERMS={
  ampicilina:BL.concat('penicilina'), oxacilina:BL.concat('penicilina'), piperacilina_tazobactam:BL.concat('penicilina'),
  ceftriaxona:BL.concat('cefalosporina'), cefepima:BL.concat('cefalosporina'), cefazolina:BL.concat('cefalosporina'), ceftazidima_avibactam:BL.concat('cefalosporina'),
  meropenem:BL.concat('carbapen'), ertapenem:BL.concat('carbapen'), aztreonam:BL.concat('monobactam'),
  amicacina:['aminoglicos'], gentamicina:['aminoglicos'],
  azitromicina:['macrolide'], claritromicina:['macrolide'], eritromicina:['macrolide'],
  ciprofloxacino:['quinolona'], levofloxacino:['quinolona'], moxifloxacino:['quinolona'],
  vancomicina:['glicopeptideo'], teicoplanina:['glicopeptideo'],
  polimixina_b:['polimixina'], colistina:['polimixina'],
  doxiciclina:['tetraciclina'], minociclina:['tetraciclina'], tigeciclina:['tetraciclina','glicilciclina'],
  sulfametoxazol_trimetoprima:['sulfonamida','trimetoprima','smx-tmp'],
  clindamicina:['lincosamida'], linezolida:['oxazolidinona']
};
function norm(s){return String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();}
function drugName(d){return d==='polimixina_b'?'Polimixina B':d.charAt(0).toUpperCase()+d.slice(1).replace(/_/g,'-');}
function riText(x){return typeof x==='string'?x:(x&&(x.texto||x.detalhe))||'';}

/* o alvo se aplica à espécie se todas as suas estruturas existem nela e (quando o Gram é conhecido) o Gram é compatível */
function gramCode(){var g=D.bug.gram; return g==='positiva'?'pos':g==='negativa'?'neg':null;}
function anaerobioEstrito(){return /anaerobio[ _]estrito/.test(norm(JSON.stringify(D.bug)));}
function soAnaerobios(a){return (a.observacoes||[]).some(function(o){return norm(o).indexOf('restrita a anaerobios')>=0;});}
function alvoAplica(a){
  if(!a.estruturas||!a.estruturas.every(function(e){return D.spec[e];})) return false;
  if(soAnaerobios(a)&&!anaerobioEstrito()) return false;   // ex.: nitroimidazólicos só em anaeróbios estritos
  var gc=gramCode(), g=a.gram_aplicavel||[];
  if(gc) return g.indexOf(gc)>=0;
  return g.indexOf('neg')>=0&&g.indexOf('pos')>=0;          // Gram indeterminado: só alvos de uso amplo (exclui os restritos a um Gram)
}
function intrinsecas(drug){
  var terms=(DRUG_TERMS[drug]||[]).concat(drug.split('_').filter(function(t){return t.length>=5;}));
  return (D.bug.resistencia_intrinseca||[]).map(riText).filter(function(t){var n=norm(t);return t&&terms.some(function(k){return n.indexOf(k)>=0;});});
}
function drugGroups(){
  var out=[];
  Object.keys(D.alvos||{}).forEach(function(id){
    var a=D.alvos[id]; if(!alvoAplica(a)) return;
    out.push({id:id,a:a,drugs:a.farmacos.map(function(f){return {classe:f.classe,droga:f.droga,flag:f.json_disponivel,ri:intrinsecas(f.droga)};})});
  });
  return out;
}
var FILE_OK={}; // classe -> existe data/<classe>.json? (o json_disponivel de alvos.json pode estar defasado)
function checkClass(c){
  if(c in FILE_OK) return Promise.resolve(FILE_OK[c]);
  return fetch('data/'+c.replace(/_/g,'-')+'.json').then(function(r){return r.ok;}).catch(function(){return false;}).then(function(ok){FILE_OK[c]=ok;return ok;});
}
function fichaOk(f){return (f.classe in FILE_OK)?FILE_OK[f.classe]:!!f.flag;}

function animName(dr){var n=dr.droga.replace(/_/g,'-')+'-'+D.bug.id.replace(/_/g,'-'); return (D.anims||[]).indexOf(n)>=0?n:null;}

/* ───────── Etapa 5: camada de resistência (mecanismo → estruturas afetadas → fármacos do alvo) ───────── */
function resIds(r){
  var f=function(a){return (a||[]).filter(function(e){return D.spec[e];});};
  var ids=f(r.estrutura_destaque);
  return ids.length?ids:f(r.estrutura_alternativa_gram_pos);
}
function variantesDe(m){
  var t=norm(m.detalhe);
  return (D.vars||[]).filter(function(v){return v.mecanismo===m.id&&v.chaves.some(function(c){return t.indexOf(norm(c))>=0;});});
}
function resSheet(m,groups){
  var r=D.res[m.id], b=D.bug, ids=resIds(r);
  var h='<span class="vp">Camada de resistência × '+esc(b.nome_cientifico)+'</span><h2>'+esc(r.nome)+'</h2><p>'+esc(r.como_interfere)+'</p>';
  h+='<div class="sl"><b>Nesta espécie'+(m.confianca?' (confiança '+esc(m.confianca)+')':'')+':</b> '+esc(m.detalhe)+'</div>';
  var vs=variantesDe(m);
  if(vs.length){
    h+='<div class="sl"><b>Variantes citadas nesta espécie:</b></div><ul class="dl">'+vs.map(function(v){
      var li='<li><b>'+esc(v.nome)+'.</b> '+esc(v.nota);
      if(v.afeta&&v.afeta.length) li+='<br><b>Afeta:</b> '+v.afeta.map(drugName).map(esc).join(', ');
      if(v.preserva&&v.preserva.length) li+='<br><b>Em princípio não afetados por esta variante:</b> '+v.preserva.map(drugName).map(esc).join(', ');
      if(v.refs&&v.refs.length) li+='<br>Refs.: '+v.refs.map(refShort).join(' · ');
      return li+'</li>';}).join('')+'</ul>';
  }
  h+='<div class="sl"><b>Estrutura(s) envolvida(s):</b> '+(ids.length?ids.map(function(e){return esc(D.est[e].nome);}).join(' · ')+' (em destaque, em vermelho, no modelo)':'sem estrutura correspondente representada no modelo')+'</div>';
  var alvos=String(r.alvo_afetado||'').split('/'), btn='';
  groups.forEach(function(g,gi){ if(alvos.indexOf(g.id)<0) return;
    g.drugs.forEach(function(f,fi){ btn+='<button class="fp" type="button" data-rd="'+gi+'|'+fi+'">'+esc(drugName(f.droga))+'</button>'; }); });
  if(btn) h+='<div class="sl"><b>Fármacos cujo alvo é afetado (nesta espécie):</b></div><div class="fx2">'+btn+'</div><div class="sl">Cada variante do mecanismo afeta só parte destes fármacos (ex.: ESBL não hidrolisa carbapenêmicos). '+(vs.length?'Ver as variantes acima, as observações e o antibiograma.':'Ver observações e o antibiograma.')+'</div>';
  else if(r.alvo_afetado==='varia') h+='<div class="sl">Mecanismo de alcance amplo: pode afetar fármacos de várias classes, conforme o sistema ou a variante.</div>';
  else h+='<div class="sl">Fármacos deste alvo ainda não catalogados no Atlas.</div>';
  if(r.observacoes&&r.observacoes.length) h+='<ul class="dl">'+[].concat(r.observacoes).map(function(o){return '<li>'+esc(o)+'</li>';}).join('')+'</ul>';
  if(r.refs&&r.refs.length) h+='<div class="sl">Refs.: '+r.refs.map(refShort).join(' · ')+'</div>';
  h+='<div class="sl">Espécies listadas = mecanismo descrito na literatura; a ausência de um mecanismo não significa que nunca ocorra. Conteúdo em revisão pelo farmacêutico.</div>';
  return h;
}

function drugSheet(alvoId,dr){
  var a=D.alvos[alvoId], b=D.bug, nm=drugName(dr.droga);
  var h='<span class="vp">Fármaco × alvo × '+esc(b.nome_cientifico)+'</span><h2>'+esc(nm)+' — '+esc(a.nome)+'</h2><p>'+esc(a.mecanismo)+'</p>';
  if(a.efeito) h+='<div class="sl"><b>Efeito:</b> '+esc(a.efeito)+'</div>';
  h+='<div class="sl"><b>Estruturas-alvo nesta espécie:</b> '+a.estruturas.map(function(e){return esc(D.est[e].nome);}).join(' · ')+' (em destaque no modelo)</div>';
  var ri=intrinsecas(dr.droga);
  if(ri.length) h+='<div class="wr"><b>Resistência intrínseca descrita para a espécie:</b><br>'+ri.map(esc).join('<br>')+'</div>';
  var mec=(b.mecanismos_resistencia||[]).filter(function(m){var r=D.res[m.id];return r&&String(r.alvo_afetado||'').split('/').indexOf(alvoId)>=0;});
  if(mec.length) h+='<div class="sl"><b>Mecanismos de resistência relacionados a este alvo:</b></div><ul class="dl">'+mec.map(function(m){var r=D.res[m.id];return '<li><b>'+esc(r.nome)+'.</b> '+esc(m.detalhe)+' <button class="fp rs" type="button" data-rs="'+esc(m.id)+'">Ver no modelo</button></li>';}).join('')+'</ul>';
  var amplos=(b.mecanismos_resistencia||[]).filter(function(m){var r=D.res[m.id];return r&&r.alvo_afetado==='varia';});
  if(amplos.length) h+='<div class="sl">Mecanismos de alcance amplo descritos na espécie (podem afetar vários fármacos): '+amplos.map(function(m){return esc(D.res[m.id].nome);}).join(' · ')+'.</div>';
  if(a.observacoes&&a.observacoes.length) h+='<ul class="dl">'+a.observacoes.map(function(o){return '<li>'+esc(o)+'</li>';}).join('')+'</ul>';
  if(!gramCode()) h+='<div class="sl">Gram indeterminado: a aplicação do alvo foi deduzida apenas pelas estruturas presentes nesta espécie.</div>';
  var ok=fichaOk(dr), an=animName(dr);
  h+='<div class="fx2">'+(an?'<button class="fp" type="button" data-an="start" data-name="'+esc(an)+'">▶ Animação do mecanismo</button>':'')+'<a class="fp'+(ok?'':' off')+'" data-c="'+esc(dr.classe)+'" data-d="'+esc(dr.droga)+'" href="index.html?ficha='+esc(dr.classe)+':'+esc(dr.droga)+'">'+(ok?'Abrir ficha de '+esc(nm):'Ficha de '+esc(nm)+' ainda não disponível')+'</a></div>';
  if(a.refs&&a.refs.length) h+='<div class="sl">Refs.: '+a.refs.map(refShort).join(' · ')+'</div>';
  h+='<div class="sl">Alvo presente na espécie não equivale a atividade clínica: conferir espectro, CIM/BrCAST e antibiograma. Conteúdo em revisão pelo farmacêutico.</div>';
  return h;
}

function ui(A){
  var st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
  var stage=A.stageEl;
  var top=document.createElement('div'); top.className='atlas-top';
  top.innerHTML='<button class="tool" id="a-est">Estruturas</button><button class="tool" id="a-drg">Fármacos</button><button class="tool" id="a-res">Resistência</button><button class="tool" id="a-fic">Ficha</button>';
  stage.appendChild(top);
  var ovE=document.createElement('div'); ovE.className='atlas-ov'; ovE.id='a-ovE';
  var ovF=document.createElement('div'); ovF.className='atlas-ov'; ovF.id='a-ovF';
  var ovD=document.createElement('div'); ovD.className='atlas-ov'; ovD.id='a-ovD';
  var ovR=document.createElement('div'); ovR.className='atlas-ov'; ovR.id='a-ovR';
  stage.appendChild(ovE); stage.appendChild(ovF); stage.appendChild(ovD); stage.appendChild(ovR);

  ovE.innerHTML='<header><h3>Estruturas</h3><button id="a-all">Todas</button><button id="a-def">Padrão</button><button id="a-x1">✕</button></header><div class="bd" id="a-listE"></div>';
  ovF.innerHTML='<header><h3>Ficha microbiológica</h3><button id="a-x2">✕</button></header><div class="bd fc" id="a-listF"></div>';
  ovD.innerHTML='<header><h3>Antimicrobianos × alvos</h3><button id="a-x3">✕</button></header><div class="bd" id="a-listD"></div>';
  ovR.innerHTML='<header><h3>Mecanismos de resistência</h3><button id="a-x4">✕</button></header><div class="bd" id="a-listR"></div>';

  function show(ov){ovE.classList.toggle('show',ov===ovE);ovF.classList.toggle('show',ov===ovF);ovD.classList.toggle('show',ov===ovD);ovR.classList.toggle('show',ov===ovR);}
  function hide(){ovE.classList.remove('show');ovF.classList.remove('show');ovD.classList.remove('show');ovR.classList.remove('show');}
  document.getElementById('a-est').addEventListener('click',function(){ovE.classList.contains('show')?hide():(refresh(),show(ovE));});
  document.getElementById('a-fic').addEventListener('click',function(){ovF.classList.contains('show')?hide():show(ovF);});
  document.getElementById('a-drg').addEventListener('click',function(){ovD.classList.contains('show')?hide():(renderDrugs(),show(ovD));});
  document.getElementById('a-x1').addEventListener('click',hide);
  document.getElementById('a-x2').addEventListener('click',hide);
  document.getElementById('a-x3').addEventListener('click',hide);
  document.getElementById('a-x4').addEventListener('click',hide);
  document.getElementById('a-res').addEventListener('click',function(){ovR.classList.contains('show')?hide():(renderRes(),show(ovR));});

  /* painel de fármacos: agrupado por alvo; destaca no modelo as estruturas-alvo na espécie */
  var groups=drugGroups(), drugState=null, animState=null, lastDrug=null, resState=null;
  /* economia de bateria/acessibilidade: destaques pulsantes limitados a ~30 quadros/s; com "reduzir movimento" o destaque é fixo */
  var RM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches), lastTick=0;
  function pulseK(now){return RM?0.4:0.3+0.2*Math.sin(now*0.005);}
  function tick(now,st){ if(RM&&st&&st.applied) return false; if(now-lastTick<30) return false; lastTick=now; if(st) st.applied=true; return true; }
  document.addEventListener('visibilitychange',function(){ if(!document.hidden&&animState) animState.tStep=performance.now(); }); // não pular passo ao voltar à aba
  var sheetEl=document.getElementById('sheet'), gapEl=document.getElementById('gap'), bodyEl=document.getElementById('sheet-body');
  function renderDrugs(){
    var h='<div class="nd">Toque num fármaco para destacar, no modelo, a(s) estrutura(s)-alvo nesta espécie. Esta lista mostra onde cada fármaco atua e se o alvo existe na espécie; não é lista de espectro (fármacos sem atividade clínica, por exemplo por barreira de membrana, também aparecem). Conferir a ficha e o antibiograma.</div>';
    if(!groups.length) h+='<p style="font-size:11.5px;color:var(--mu)">Sem alvos catalogados aplicáveis a esta espécie.</p>';
    groups.forEach(function(g,gi){
      h+='<div class="dg"><b>'+esc(g.a.nome)+'</b><span>'+g.a.estruturas.map(function(e){return esc(D.est[e].nome);}).join(' · ')+'</span></div>';
      g.drugs.forEach(function(f,fi){
        var ok=fichaOk(f);
        h+='<div class="sr"><button class="nm" data-g="'+gi+'" data-f="'+fi+'">'+esc(drugName(f.droga))+(f.ri.length?'<small>⚠ resistência intrínseca descrita na ficha da espécie</small>':'')+'</button>'+(f.ri.length?'<span class="bdg wn">intrínseca</span>':'')+'<span class="bdg'+(ok?' ok':'')+'">'+(ok?'ficha':'sem ficha')+'</span></div>';
      });
    });
    document.getElementById('a-listD').innerHTML=h;
    var pend={}; groups.forEach(function(g){g.drugs.forEach(function(f){if(!(f.classe in FILE_OK)) pend[f.classe]=1;});});
    var ks=Object.keys(pend);
    if(ks.length) Promise.all(ks.map(checkClass)).then(function(){ if(ovD.classList.contains('show')) renderDrugs(); });
  }
  document.getElementById('a-listD').addEventListener('click',function(e){
    var b=e.target.closest('[data-g]'); if(!b) return;
    var g=groups[+b.getAttribute('data-g')]; activate(g.id,g.drugs[+b.getAttribute('data-f')]);
  });
  function activate(alvoId,dr){
    var B=A.getBuilt(); if(!B) return;
    if(animState) stopAnim(B);
    if(resState) clearRes(B);
    lastDrug={alvoId:alvoId,dr:dr};
    hide(); A.select(null);                       // limpa seleção anterior e fecha a ficha de estrutura
    var a=D.alvos[alvoId], ids=a.estruturas.filter(function(e){return vis[e];});
    ids.forEach(function(e){ if(vis[e].t===0) vis[e].t=1; }); // revela as estruturas-alvo se estavam ocultas
    drugState={ids:ids};
    var t=B.targets[ids[0]]; if(t){ A.orbit.tTarget.copy(t.focus); A.orbit.tDist=t.dist; }
    bodyEl.innerHTML=drugSheet(alvoId,dr);
    var lk=bodyEl.querySelector('a.fp');
    if(lk) lk.addEventListener('click',function(ev){
      if(window.parent&&window.parent!==window&&typeof window.parent.openDrug==='function'){ev.preventDefault();window.parent.openDrug(null,lk.getAttribute('data-c'),lk.getAttribute('data-d'));}
    });
    sheetEl.classList.add('show'); gapEl.classList.add('hide'); sheetEl.scrollTop=0;
    A.redraw();
  }
  function clearDrug(B){
    if(drugState&&B) drugState.ids.forEach(function(id){ if(B.targets[id]) B.targets[id].mats.forEach(function(m){ if(m.emissive) m.emissive.setHex(0x000000); }); });
    drugState=null; A.redraw();
  }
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
  if(b.resistencia_intrinseca&&b.resistencia_intrinseca.length) f+='<h4>Resistência intrínseca</h4><ul>'+b.resistencia_intrinseca.map(function(x){return '<li>'+esc(typeof x==='string'?x:(x.texto||x.detalhe||JSON.stringify(x)))+'</li>';}).join('')+'</ul>';
  if(b.estruturas_ausentes_relevantes&&b.estruturas_ausentes_relevantes.length) f+='<h4>Estruturas que esta espécie não possui</h4><ul>'+b.estruturas_ausentes_relevantes.map(function(x){var e=D.est[x.id];return '<li><b>'+esc(e?e.nome:x.id)+'.</b> '+esc(x.motivo)+'</li>';}).join('')+'</ul>';
  if(b.mecanismos_resistencia) f+='<h4>Principais mecanismos de resistência</h4><ul>'+b.mecanismos_resistencia.map(function(m){var r=D.res[m.id];return '<li><b>'+esc(r?r.nome:m.id)+'.</b> '+esc(m.detalhe)+'</li>';}).join('')+'</ul>';
  if(b.infeccoes_associadas) f+='<h4>Infecções associadas</h4><ul>'+b.infeccoes_associadas.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';
  if(b.refs&&b.refs.length) f+='<h4>Referências</h4>'+b.refs.map(function(k){return '<p class="rf">'+esc(D.refs[k]||k)+'</p>';}).join('');
  f+='<div class="dr">'+esc((b.modelo_3d&&b.modelo_3d.notas)||'Modelo esquemático.')+' Conteúdo em revisão pelo farmacêutico; conferir referências antes de uso clínico.</div>';
  document.getElementById('a-listF').innerHTML=f;


  /* ───────── Etapa 4: animação didática passo a passo ─────────
     Formato: data/atlas/animacoes/<farmaco>-<especie>.json com passos[{titulo,texto,estruturas:[ids]}].
     Em cada passo: câmera foca a 1ª estrutura, as estruturas do passo pulsam e as "moléculas" do fármaco se deslocam até ela. */
  function stopAnim(B){
    var S=animState; if(!S) return; animState=null;
    if(S.grp){ if(B) B.root.remove(S.grp); S.meshes.forEach(function(m){m.geometry.dispose();}); S.mat.dispose(); }
    if(B) Object.keys(B.targets).forEach(function(id){ B.targets[id].mats.forEach(function(m){ if(m.emissive) m.emissive.setHex(0x000000); }); });
    A.redraw();
  }
  function renderAnim(){
    var S=animState, st=S.steps[S.i], n=S.steps.length, nm=drugName(lastDrug.dr.droga);
    var refs=(S.an.refs&&S.an.refs.length)?' Refs.: '+S.an.refs.map(refShort).join(' · ')+'.':'';
    bodyEl.innerHTML='<span class="vp">Animação didática · passo '+(S.i+1)+' de '+n+'</span><h2>'+esc(nm)+' em '+esc(D.bug.nome_cientifico)+'</h2><p><b>'+esc(st.titulo)+'.</b> '+esc(st.texto)+'</p>'
      +'<div class="fx2"><button class="fp" type="button" data-an="prev">◀ Anterior</button><button class="fp" type="button" data-an="play">'+(S.playing?'❚❚ Pausar':(S.i===n-1?'↺ Reiniciar':'▶ Continuar'))+'</button><button class="fp" type="button" data-an="next">Próximo ▶</button><button class="fp" type="button" data-an="exit">Voltar ao fármaco</button></div>'
      +'<div class="sl">Representação didática: não é simulação molecular nem escala real. Conteúdo em revisão pelo farmacêutico.'+refs+'</div>';
    sheetEl.scrollTop=0;
  }
  /* ponto onde o fármaco "está" em cada estrutura: camadas do envelope = raio da casca no topo do corte (z=0); interior = centro da estrutura */
  var SHELL_R={capsula:1.05,glicocalice:1.07,camada_s:1.0,membrana_externa:0.94,porinas:0.94,micomembrana:0.94,espaco_periplasmatico:0.91,parede_micobacteriana:0.88,acidos_teicoicos:0.88,parede_peptidoglicano:0.84,pbps:0.82,membrana_citoplasmatica:0.77};
  function waypoint(id){
    var s0=geom().segs[0], r=SHELL_R[id];
    if(r!==undefined) return A.V(s0.x,s0.y+r,0);
    var box=new A.THREE.Box3(), any=false, g=grp[id], c=A.V(s0.x,s0.y,0);
    if(g){ g.traverse(function(o){ if(o.isMesh){ box.expandByObject(o); any=true; } }); }
    if(any){ box.getCenter(c); c.z=0; }
    return c;
  }
  function goStep(i){
    var S=animState, B=A.getBuilt(); if(!S||!B) return;
    i=Math.max(0,Math.min(S.steps.length-1,i)); var st=S.steps[i];
    Object.keys(B.targets).forEach(function(id){ B.targets[id].mats.forEach(function(m){ if(m.emissive) m.emissive.setHex(0x000000); }); });
    S.i=i; S.ids=(st.estruturas||[]).filter(function(id){return B.targets[id]&&vis[id];});
    S.ids.forEach(function(id){ if(vis[id].t===0) vis[id].t=1; });
    var f=S.ids.length?waypoint(S.ids[0]):null;
    if(!S.pos) S.pos=(f||A.V(0,0,0)).clone().add(A.V(0,1.6,0)); // começa fora da célula (lado do corte), de onde o fármaco chega
    S.from=S.pos.clone(); S.to=f||S.from.clone(); S.t0=S.tStep=performance.now();
    if(S.ids.length){ var t=B.targets[S.ids[0]]; A.orbit.tTarget.copy(t.focus); A.orbit.tDist=t.dist; }
    renderAnim(); A.redraw();
  }
  function startAnim(name){
    var B=A.getBuilt(); if(!B||!lastDrug) return;
    jget('data/atlas/animacoes/'+name+'.json').then(function(an){
      if(!an.passos||!an.passos.length||animState) return;
      if(drugState) clearDrug(B);
      var THREE=A.THREE, grp3=new THREE.Group(); B.root.add(grp3);
      var mat=new THREE.MeshPhongMaterial({color:0xF59E0B,emissive:0x8A4B00,shininess:60,transparent:true,opacity:0.95,depthTest:false});
      var offs=[[0,0,0],[.12,.08,0],[-.1,.1,.06],[.05,-.12,.05],[-.08,-.07,-.08]];
      var meshes=offs.map(function(){var m=new THREE.Mesh(new THREE.SphereGeometry(.07,12,12),mat); m.renderOrder=30; grp3.add(m); return m;});
      animState={an:an,steps:an.passos,i:0,playing:!RM,grp:grp3,mat:mat,meshes:meshes,offs:offs,pos:null,from:null,to:null,t0:0,tStep:0,ids:[]};
      goStep(0);
    }).catch(function(e){console.error(e);});
  }
  bodyEl.addEventListener('click',function(e){
    var b=e.target.closest('[data-an]'); if(!b) return;
    var k=b.getAttribute('data-an'), S=animState;
    if(k==='start'){ startAnim(b.getAttribute('data-name')); return; }
    if(!S) return;
    if(k==='next') goStep(S.i+1);
    else if(k==='prev') goStep(S.i-1);
    else if(k==='play'){ if(!S.playing&&S.i===S.steps.length-1){ S.playing=true; goStep(0); } else { S.playing=!S.playing; S.tStep=performance.now(); renderAnim(); } }
    else if(k==='exit'){ stopAnim(A.getBuilt()); if(lastDrug) activate(lastDrug.alvoId,lastDrug.dr); }
  });
  A.frameHooks.push(function(dt,now){
    var S=animState; if(!S) return;
    var B=A.getBuilt(); if(!B||A.state.scene!=='atlas') return;
    if(A.state.sel!==null||!sheetEl.classList.contains('show')){ stopAnim(B); return; }
    if(!tick(now,null)) return;
    var k=pulseK(now), pn=performance.now();
    S.ids.forEach(function(id){ B.targets[id].mats.forEach(function(m){ if(m.emissive) m.emissive.copy(m.color).multiplyScalar(k); }); });
    var u=Math.min(1,(pn-S.t0)/1400), e=u*u*(3-2*u);
    S.pos.copy(S.from).lerp(S.to,e);
    S.meshes.forEach(function(m,j){ var o=S.offs[j], w=now*0.003+j; m.position.set(S.pos.x+o[0]+0.03*Math.sin(w),S.pos.y+o[1]+0.03*Math.cos(w*1.3),S.pos.z+o[2]); });
    if(S.playing&&pn-S.tStep>6500){ if(S.i<S.steps.length-1) goStep(S.i+1); else { S.playing=false; renderAnim(); } }
    A.redraw();
  });

  /* painel + destaque da camada de resistência */
  var mecs=(D.bug.mecanismos_resistencia||[]).filter(function(m){return D.res[m.id];});
  function renderRes(){
    var h='<div class="nd">Toque num mecanismo para destacar em vermelho, no modelo, a(s) estrutura(s) envolvida(s) e ver os fármacos cujo alvo é afetado. Lista conforme a ficha da espécie; não substitui o antibiograma.</div>';
    if(!mecs.length) h+='<p style="font-size:11.5px;color:var(--mu)">Sem mecanismos catalogados para esta espécie.</p>';
    mecs.forEach(function(m,i){
      var r=D.res[m.id];
      h+='<div class="sr"><button class="nm" data-r="'+i+'">'+esc(r.nome)+'<small>'+esc(m.detalhe)+'</small></button>'+(m.confianca?'<span class="bdg rd">'+esc(m.confianca)+'</span>':'')+'</div>';
    });
    document.getElementById('a-listR').innerHTML=h;
  }
  document.getElementById('a-listR').addEventListener('click',function(e){
    var b=e.target.closest('[data-r]'); if(b) activateRes(mecs[+b.getAttribute('data-r')]);
  });
  function clearRes(B){
    if(resState&&B) resState.ids.forEach(function(id){ if(!B.targets[id]) return;
      B.targets[id].mats.forEach(function(m){ if(m.emissive) m.emissive.setHex(0x000000); if(m.userData._ob!==undefined){ m.userData.baseOpacity=m.userData._ob; delete m.userData._ob; } });
      applyVis(A,B,id); });
    resState=null; A.redraw();
  }
  function activateRes(m){
    var B=A.getBuilt(); if(!B||!m) return;
    if(animState) stopAnim(B);
    if(drugState) clearDrug(B);
    if(resState) clearRes(B);
    hide(); A.select(null);
    var ids=resIds(D.res[m.id]).filter(function(e){return vis[e];});
    ids.forEach(function(e){ if(vis[e].t===0) vis[e].t=1; });
    resState={ids:ids};
    ids.forEach(function(id){ B.targets[id].mats.forEach(function(m){   // camadas finas e translúcidas ficam mais visíveis enquanto em destaque
      if(m.userData.baseOpacity<0.5&&m.userData._ob===undefined){ m.userData._ob=m.userData.baseOpacity; m.userData.baseOpacity=0.5; } }); applyVis(A,B,id); });
    var t=ids.length&&B.targets[ids[0]]; if(t){ A.orbit.tTarget.copy(t.focus); A.orbit.tDist=t.dist; }
    bodyEl.innerHTML=resSheet(m,groups);
    sheetEl.classList.add('show'); gapEl.classList.add('hide'); sheetEl.scrollTop=0;
    A.redraw();
  }
  bodyEl.addEventListener('click',function(e){
    var rs=e.target.closest('[data-rs]'); if(rs){ var m=mecs.filter(function(x){return x.id===rs.getAttribute('data-rs');})[0]; if(m) activateRes(m); return; }
    var rd=e.target.closest('[data-rd]'); if(rd){ var p=rd.getAttribute('data-rd').split('|'), g=groups[+p[0]]; if(g) activate(g.id,g.drugs[+p[1]]); }
  });
  A.frameHooks.push(function(dt,now){
    if(!resState) return;
    var B=A.getBuilt(); if(!B||A.state.scene!=='atlas') return;
    if(A.state.sel!==null||!sheetEl.classList.contains('show')){ clearRes(B); return; }
    if(!tick(now,resState)) return;
    var k=pulseK(now);
    resState.ids.forEach(function(id){ if(B.targets[id]) B.targets[id].mats.forEach(function(m){ if(m.emissive) m.emissive.setRGB(k*1.8,k*0.2,k*0.2); }); });
    A.redraw();
  });

  /* pulsa as estruturas-alvo do fármaco ativo (mesmo efeito da seleção); encerra se a ficha do fármaco for fechada ou outra estrutura for selecionada */
  A.frameHooks.push(function(dt,now){
    if(!drugState) return;
    var B=A.getBuilt(); if(!B||A.state.scene!=='atlas') return;
    if(A.state.sel!==null||!sheetEl.classList.contains('show')){ clearDrug(B); return; }
    if(!tick(now,drugState)) return;
    var k=pulseK(now);
    drugState.ids.forEach(function(id){ if(B.targets[id]) B.targets[id].mats.forEach(function(m){ if(m.emissive) m.emissive.copy(m.color).multiplyScalar(k); }); });
    A.redraw();
  });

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
