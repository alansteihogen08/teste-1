const CACHE = 'pharmacalc-v39';
 
const ASSETS = [
  './',
  'index.html',
  'guia.html',
  'mecanismos3d.html',
  'lib/three.min.js',
  'manifest.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'calculadoras/meropenem.html',
  'calculadoras/amicacina.html',
  'calculadoras/vancomicina.html',
  'calculadoras/peso.html',
  'js/atlas-bact.js',
  'js/modelos-3d.js',
  'js/mecanismos-ribo.js',
  'js/mecanismos-parede.js',
  'js/mecanismos-dna.js', 'js/mecanismos-outros.js', 'js/esquemas.js', 'js/esquemas-extra.js', 'js/esquemas-resist.js',
  'data/atlas/modelos/ribossomo-70s.glb',
  'data/amicacina.json',
  'data/amoxicilina-clavulanato-iv.json',
  'data/ampicilina-sulbactam.json',
  'data/ampicilina.json',
  'data/azitromicina.json',
  'data/cefepima.json',
  'data/ceftazidima-avibactam.json',
  'data/ceftriaxona.json',
  'data/ciprofloxacino.json',
  'data/claritromicina.json',
  'data/gentamicina.json',
  'data/levofloxacino.json',
  'data/meropenem.json',
  'data/oxacilina.json',
  'data/penicilinas.json',
  'data/piperacilina-tazobactam.json',
  'data/polimixina-b.json',
  'data/sulfametoxazol-trimetoprima.json',
  'data/atlas/estruturas.json',
  'data/atlas/resistencia.json',
  'data/atlas/referencias.json',
  'data/atlas/alvos.json',
  'data/atlas/variantes.json',
  'data/atlas/animacoes/index.json',
  'data/atlas/animacoes/ceftriaxona-escherichia-coli.json',
  'data/atlas/animacoes/gentamicina-escherichia-coli.json',
  'data/atlas/animacoes/ciprofloxacino-escherichia-coli.json',
  'data/atlas/animacoes/oxacilina-staphylococcus-aureus.json',
  'data/atlas/animacoes/vancomicina-staphylococcus-aureus.json',
  'data/atlas/animacoes/daptomicina-staphylococcus-aureus.json',
  'data/atlas/animacoes/polimixina-b-pseudomonas-aeruginosa.json',
  'data/atlas/animacoes/polimixina-b-acinetobacter-baumannii.json',
  'data/atlas/animacoes/meropenem-klebsiella-pneumoniae.json',
  'data/atlas/animacoes/meropenem-pseudomonas-aeruginosa.json',
  'data/atlas/animacoes/vancomicina-enterococcus-faecium.json',
  'data/atlas/animacoes/ceftriaxona-streptococcus-pneumoniae.json',
  'data/atlas/animacoes/azitromicina-mycoplasma-pneumoniae.json',
  'data/atlas/animacoes/metronidazol-clostridioides-difficile.json',
  'data/atlas/grupos/micobacterias.json',
  'data/atlas/bacterias/escherichia-coli.json',
  'data/atlas/bacterias/klebsiella-pneumoniae.json',
  'data/atlas/bacterias/pseudomonas-aeruginosa.json',
  'data/atlas/bacterias/acinetobacter-baumannii.json',
  'data/atlas/bacterias/enterobacter-cloacae.json',
  'data/atlas/bacterias/proteus-mirabilis.json',
  'data/atlas/bacterias/neisseria-meningitidis.json',
  'data/atlas/bacterias/staphylococcus-aureus.json',
  'data/atlas/bacterias/staphylococcus-epidermidis.json',
  'data/atlas/bacterias/streptococcus-pneumoniae.json',
  'data/atlas/bacterias/streptococcus-pyogenes.json',
  'data/atlas/bacterias/enterococcus-faecalis.json',
  'data/atlas/bacterias/enterococcus-faecium.json',
  'data/atlas/bacterias/clostridioides-difficile.json',
  'data/atlas/bacterias/mycoplasma-pneumoniae.json',
  'data/atlas/bacterias/chlamydia-trachomatis.json',
  'data/atlas/bacterias/legionella-pneumophila.json',
  'data/atlas/bacterias/mycobacterium-tuberculosis.json'
];
 
// Instalação: cacheia todos os assets
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(
        ASSETS.map(u => c.add(u).catch(() => {}))
      ))
      .then(() => self.skipWaiting())
  );
});
 
// Ativação: remove caches antigos
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(k => k !== CACHE)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});
 
// Interceptação de requisições
// - Páginas (HTML), navegação e JSON de fichas: rede primeiro (atualizações chegam na 1ª abertura);
//   se estiver offline ou a rede demorar mais de 4 s, usa o cache.
// - Demais arquivos (three.min.js, ícones, fontes): cache primeiro, rede como reserva.
function isFresh(req){
  const u = new URL(req.url);
  return req.mode === 'navigate' || (u.origin === location.origin && /(\.html|\.json|\/)$/.test(u.pathname));
}
function fromCache(req){
  return caches.match(req, {ignoreSearch:true}).then(c => c || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (isFresh(e.request)) {
    e.respondWith(
      Promise.race([
        fetch(e.request),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
      ]).then(res => {
        if (res && res.status === 200 && res.type !== 'opaque') {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => fromCache(e.request))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, {ignoreSearch:true}).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (res && res.status === 200 && res.type !== 'opaque') {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => fromCache(e.request));
    })
  );
});
