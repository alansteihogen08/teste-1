/* PharmaCalc — modelos 3D reutilizáveis (procedurais, ESQUEMÁTICOS)
   Peptidoglicano de bacilo (eixo X): fitas de glicano (NAG–NAM) em arcos ao redor do eixo, pontes peptídicas
   entre fitas vizinhas, cadeias laterais livres com D-Ala–D-Ala terminal (alvo dos glicopeptídeos) e PBPs
   (âncora de membrana + domínio transpeptidase + domínio glicosiltransferase).
   Esquemático: espaçamentos, tamanhos e números NÃO são proporcionais à realidade.
   Uso: window.Modelos3D.peptidoglicano(THREE, {r, L, rng, sitios}) → {glicano, pontes, pontas, ancoras, lobosA, lobosB, sitiosAtivos, tris} */
(function(){
'use strict';

function hash(x,y,z){var s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return s-Math.floor(s);}

/* esfera "proteica": SphereGeometry deslocada por ruído determinístico (vértices coincidentes deslocam igual) */
function proteina(THREE,seg,rings,amp){
  var g=new THREE.SphereGeometry(1,seg,rings), p=g.attributes.position, i, x, y, z, k;
  for(i=0;i<p.count;i++){
    x=p.getX(i); y=p.getY(i); z=p.getZ(i);
    k=1+amp*(hash(Math.round(x*4),Math.round(y*4),Math.round(z*4))-0.5)*2;
    p.setXYZ(i,x*k,y*k,z*k);
  }
  g.computeVertexNormals();
  return g;
}

function peptidoglicano(THREE,o){
  var r=o.r, L=o.L, R=o.rng, ds=o.espacamento||0.145;
  var V=function(x,y,z){return new THREE.Vector3(x,y,z);};
  var UP=V(0,1,0);

  /* anéis (arcos de fita): cilindro + duas calotas; ρ = raio do anel, (nx,ny) = normal da superfície no plano x–ρ */
  var rings=[], i, k, nCyl=Math.max(2,Math.round(L/ds));
  for(i=0;i<=nCyl;i++) rings.push({x:-L/2+L*i/nCyl,rho:r,nx:0,ny:1});
  var K=Math.floor(Math.PI/2*r/ds);
  for(k=1;k<=K;k++){
    var ph=k*ds/r, rho=r*Math.cos(ph); if(rho<0.12) break;
    rings.push({x: L/2+r*Math.sin(ph),rho:rho,nx: Math.sin(ph),ny:Math.cos(ph)});
    rings.push({x:-L/2-r*Math.sin(ph),rho:rho,nx:-Math.sin(ph),ny:Math.cos(ph)});
  }
  rings.sort(function(a,b){return a.x-b.x;});
  rings.forEach(function(g){g.ph=R()*6.2832;});
  function pos(g,th){return V(g.x,g.rho*Math.cos(th),g.rho*Math.sin(th));}
  function nrm(g,th){return V(g.nx,g.ny*Math.cos(th),g.ny*Math.sin(th)).normalize();}

  /* ── fitas de glicano: prismas curtos alternando largura/cor (NAG claro · NAM escuro) ── */
  var P=[], C=[], cA=new THREE.Color('#7DD3FC'), cB=new THREE.Color('#0369A1'), WA=0.0105, WB=0.0145;
  function quad(a,b,c,d,col){P.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z, a.x,a.y,a.z,c.x,c.y,c.z,d.x,d.y,d.z); for(var q=0;q<6;q++) C.push(col.r,col.g,col.b);}
  function frame(g,th){var n=nrm(g,th), t=V(0,-Math.sin(th),Math.cos(th)); return {p:pos(g,th),n:n,b:new THREE.Vector3().crossVectors(t,n).normalize()};}
  function corners(f,w){return [
    f.p.clone().addScaledVector(f.n, w).addScaledVector(f.b, w), f.p.clone().addScaledVector(f.n, w).addScaledVector(f.b,-w),
    f.p.clone().addScaledVector(f.n,-w).addScaledVector(f.b,-w), f.p.clone().addScaledVector(f.n,-w).addScaledVector(f.b, w)];}
  rings.forEach(function(g){
    var N=Math.max(8,Math.round(2*Math.PI*g.rho/0.095)), step=6.2832/N;
    for(var j=0;j<N;j++){
      var w=(j%2)?WB:WA, col=(j%2)?cB:cA, a=corners(frame(g,g.ph+j*step),w), b=corners(frame(g,g.ph+(j+1)*step),w), s;
      for(s=0;s<4;s++) quad(a[s],a[(s+1)%4],b[(s+1)%4],b[s],col);
    }
  });
  var gg=new THREE.BufferGeometry();
  gg.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); gg.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  gg.computeVertexNormals();
  var glicano=new THREE.Mesh(gg,new THREE.MeshPhongMaterial({vertexColors:true,shininess:35,specular:0x333333,side:THREE.DoubleSide}));

  /* ── pontes peptídicas (entre fitas vizinhas) e cadeias livres com D-Ala–D-Ala ── */
  var links=[], stubs=[];
  for(k=0;k<rings.length-1;k++){
    var g0=rings[k], g1=rings[k+1], nc=Math.max(3,Math.round(2*Math.PI*Math.min(g0.rho,g1.rho)/0.2)), ph0=R()*6.2832;
    for(i=0;i<nc;i++){
      var th=ph0+i*6.2832/nc, a=pos(g0,th), b=pos(g1,th);
      if(R()<0.7) links.push([a,b]);
      else { var m=a.clone().lerp(b,0.55); stubs.push([a,m]); }
    }
  }
  var geoL=new THREE.CylinderGeometry(0.0065,0.0065,1,5,1,true), d=new THREE.Object3D();
  function seg(im,idx,a,b){var dir=b.clone().sub(a), len=dir.length(); d.position.copy(a).add(b).multiplyScalar(0.5); d.quaternion.setFromUnitVectors(UP,dir.normalize()); d.scale.set(1,len,1); d.updateMatrix(); im.setMatrixAt(idx,d.matrix);}
  var pontes=new THREE.InstancedMesh(geoL,new THREE.MeshPhongMaterial({color:'#38BDF8',shininess:30}),links.length+stubs.length);
  links.forEach(function(l,ix){seg(pontes,ix,l[0],l[1]);});
  stubs.forEach(function(l,ix){seg(pontes,links.length+ix,l[0],l[1]);});
  pontes.instanceMatrix.needsUpdate=true;
  var pontas=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshPhongMaterial({color:'#F97316',shininess:40}),Math.max(1,stubs.length));
  stubs.forEach(function(l,ix){d.position.copy(l[1]); d.quaternion.identity(); d.scale.set(0.024,0.024,0.024); d.updateMatrix(); pontas.setMatrixAt(ix,d.matrix);});
  pontas.instanceMatrix.needsUpdate=true;

  /* ── PBPs: âncora (membrana interna → parede) + domínio transpeptidase (A) + domínio glicosiltransferase (B) + sítio ativo ── */
  var S=o.sitios||[], n=S.length, X=V(1,0,0);
  var ancoras=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02,0.02,0.1,8),new THREE.MeshPhongMaterial({color:'#1E40AF',shininess:40}),Math.max(1,n));
  var lobosA=new THREE.InstancedMesh(proteina(THREE,10,7,0.16),new THREE.MeshPhongMaterial({color:'#2563EB',shininess:50,specular:0x444444}),Math.max(1,n));
  var lobosB=new THREE.InstancedMesh(proteina(THREE,9,6,0.16),new THREE.MeshPhongMaterial({color:'#60A5FA',shininess:50,specular:0x444444}),Math.max(1,n));
  var ativos=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshPhongMaterial({color:'#FACC15',shininess:80}),Math.max(1,n));
  S.forEach(function(s,ix){
    var nn=s.n.clone().normalize(), t=new THREE.Vector3().crossVectors(nn,Math.abs(nn.x)>0.9?UP:X).normalize(), q=new THREE.Quaternion().setFromUnitVectors(UP,nn);
    d.quaternion.copy(q); d.scale.set(1,1,1); d.position.copy(s.p).addScaledVector(nn,-0.045); d.updateMatrix(); ancoras.setMatrixAt(ix,d.matrix);
    var ca=s.p.clone().addScaledVector(nn,0.05), cb=ca.clone().addScaledVector(t,0.095).addScaledVector(nn,0.015);
    d.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(UP,ix*1.7)); d.position.copy(ca); d.scale.set(0.072,0.058,0.058); d.updateMatrix(); lobosA.setMatrixAt(ix,d.matrix);
    d.position.copy(cb); d.scale.set(0.052,0.044,0.044); d.updateMatrix(); lobosB.setMatrixAt(ix,d.matrix);
    d.quaternion.identity(); d.position.copy(s.p).addScaledVector(nn,0.012); d.scale.set(0.017,0.017,0.017); d.updateMatrix(); ativos.setMatrixAt(ix,d.matrix);
  });
  [ancoras,lobosA,lobosB,ativos].forEach(function(m){m.instanceMatrix.needsUpdate=true;});

  function tris(m){var g=m.geometry, t=(g.index?g.index.count:g.attributes.position.count)/3; return m.isInstancedMesh?t*m.count:t;}
  var total=[glicano,pontes,pontas,ancoras,lobosA,lobosB,ativos].reduce(function(a,m){return a+tris(m);},0);
  return {glicano:glicano,pontes:pontes,pontas:pontas,ancoras:ancoras,lobosA:lobosA,lobosB:lobosB,sitiosAtivos:ativos,tris:Math.round(total),aneis:rings.length,pontesN:links.length,cadeiasLivres:stubs.length};
}

/* ───────── modelos moleculares reais (GLB gerado por tools/pdb_para_glb.py) ─────────
   Leitor mínimo de GLB (um buffer; POSITION, NORMAL, COLOR_0, índices). Carrega sob demanda e guarda a Promise em cache.
   Retorna {geos:{nome:BufferGeometry}, meta:{fonte,organismo,...}} */
var _cacheGLB={};
function lerGLB(THREE,buf){
  var dv=new DataView(buf);
  if(dv.getUint32(0,true)!==0x46546C67) throw new Error('GLB inválido');
  var jl=dv.getUint32(12,true), js=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jl)));
  var bo=20+jl+8, bin=buf.slice(bo,bo+dv.getUint32(20+jl,true));
  var NC={SCALAR:1,VEC3:3,VEC4:4}, TA={5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array};
  function acc(i){
    var a=js.accessors[i], v=js.bufferViews[a.bufferView], n=NC[a.type];
    return {arr:new TA[a.componentType](bin,(v.byteOffset||0)+(a.byteOffset||0),a.count*n),n:n,norm:!!a.normalized,count:a.count};
  }
  var geos={};
  js.nodes.forEach(function(nd){
    if(nd.mesh==null) return;
    var pr=js.meshes[nd.mesh].primitives[0], g=new THREE.BufferGeometry(), P=acc(pr.attributes.POSITION), N=acc(pr.attributes.NORMAL), I=acc(pr.indices);
    g.setAttribute('position',new THREE.BufferAttribute(P.arr,3));
    g.setAttribute('normal',new THREE.BufferAttribute(N.arr,3));
    if(pr.attributes.COLOR_0!=null){
      var C=acc(pr.attributes.COLOR_0), f=new Float32Array(C.count*3), k=C.norm?1/255:1;
      for(var i=0;i<C.count;i++){f[i*3]=C.arr[i*C.n]*k; f[i*3+1]=C.arr[i*C.n+1]*k; f[i*3+2]=C.arr[i*C.n+2]*k;}
      g.setAttribute('color',new THREE.BufferAttribute(f,3));
    }
    g.setIndex(new THREE.BufferAttribute(I.arr,1));
    g.computeBoundingSphere();
    geos[nd.name]=g;
  });
  return {geos:geos,meta:(js.asset&&js.asset.extras)||{}};
}
function carregarGLB(THREE,url){
  if(!_cacheGLB[url]) _cacheGLB[url]=fetch(url).then(function(r){
    if(!r.ok) throw new Error('HTTP '+r.status+' '+url); return r.arrayBuffer();
  }).then(function(b){return lerGLB(THREE,b);}).catch(function(e){delete _cacheGLB[url]; throw e;});
  return _cacheGLB[url];
}

window.Modelos3D={peptidoglicano:peptidoglicano,carregarGLB:carregarGLB};
})();
