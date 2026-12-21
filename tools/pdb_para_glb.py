#!/usr/bin/env python3
"""PharmaCalc — converte uma estrutura molecular (mmCIF/PDB) em GLB leve para o visualizador 3D.

Para cada "parte" (ex.: subunidade 30S, subunidade 50S, tRNA/mRNA) calcula uma superfície gaussiana
a partir dos átomos pesados, extrai a malha (marching cubes), simplifica, colore por tipo de
polímero (RNA x proteína) e grava um nó glTF com o nome da parte.

Uso (ribossomo 70S de 1VY4, Thermus thermophilus):
    python3 tools/pdb_para_glb.py 1vy4.cif data/atlas/modelos/ribossomo-70s.glb --perfil 1vy4

Para trocar por E. coli (ex.: 4YBB, 7K00): baixe o .cif do RCSB, crie um perfil novo em PERFIS
(listas de cadeias de cada parte) e rode o mesmo comando.

Dependências: gemmi numpy scipy scikit-image fast-simplification trimesh
"""
import argparse, json, struct, sys
import numpy as np
import gemmi
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage import measure
import fast_simplification
import trimesh

# Perfis: como separar as partes. 'cadeias' pode usar prefixos (termina com *) ou nomes exatos.
PERFIS = {
    '1vy4': {
        'fonte': 'PDB 1VY4 — Thermus thermophilus 70S, 2,6 Å (raios X), 1º ribossomo da unidade assimétrica',
        'organismo': 'Thermus thermophilus',
        'partes': [
            # nome do nó, cadeias, sigma(Å), triângulos-alvo, cores (rna, proteína)
            {'nome': 'ribossomo_30s', 'cadeias': ['AA'] + ['A%s' % c for c in 'BCDEFGHIJKLMNOPQRSTU'],
             'sigma': 4.0, 'tris': 2600, 'cor_rna': '#4ADE80', 'cor_prot': '#0F766E'},
            {'nome': 'ribossomo_50s', 'cadeias': ['BA', 'BB'] + ['B%s' % c for c in 'DEFGHIJKLMNOPQRSTUVWXYZ0123456789'],
             'sigma': 4.0, 'tris': 4200, 'cor_rna': '#FBBF24', 'cor_prot': '#C2410C'},
            {'nome': 'ribossomo_trna_a', 'cadeias': ['AW'],  # tRNA do sítio A
             'sigma': 3.0, 'tris': 500, 'cor_rna': '#C026D3', 'cor_prot': '#7C3AED'},
            {'nome': 'ribossomo_ligantes', 'cadeias': ['AV', 'AX', 'AY'],  # mRNA e tRNAs P/E
             'sigma': 3.0, 'tris': 1400, 'cor_rna': '#C026D3', 'cor_prot': '#7C3AED'},
        ],
        # sítios de ligação: centróide dos resíduos (numeração de rRNA coincide com a usada na literatura)
        'sitios': {
            'aminoglicosideo': [('AA', [1408, 1492, 1493])],
            'tetraciclina': [('AA', [966, 1054])],
            'macrolideo': [('BA', [2058, 2059])],
            'ptc': [('BA', [2451, 2452])],
            'linezolida': [('BA', [2505, 2585])],
            'saida_tunel': [('BX', None), ('BY', None)],
        },
        'eixo_30s_50s': ('ribossomo_30s', 'ribossomo_50s'),  # 30S fica acima (+Y) da 50S
        'ligantes_para_z': 'ribossomo_ligantes',             # tRNA/mRNA voltados para +Z (câmera)
    },
}


def hex2rgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float) / 255.0


def atomos(st, cadeias):
    """Retorna (xyz Nx3, é_proteína N) dos átomos pesados das cadeias pedidas (1º modelo)."""
    xs, prot = [], []
    nomes = set(cadeias)
    for ch in st[0]:
        if ch.name not in nomes: continue
        pol = ch.get_polymer()
        if not len(pol): continue
        et = st.get_entity(pol[0].entity_id).polymer_type
        eh_prot = (et == gemmi.PolymerType.PeptideL)
        for r in pol:
            for a in r:
                if a.element.name == 'H': continue
                xs.append([a.pos.x, a.pos.y, a.pos.z]); prot.append(eh_prot)
    return np.array(xs, float), np.array(prot, bool)


def campo(xyz, w, orig, vox, dims, sigma):
    g = np.zeros(dims, np.float32)
    idx = np.rint((xyz - orig) / vox).astype(int)
    ok = np.all((idx >= 0) & (idx < dims), axis=1)
    np.add.at(g, tuple(idx[ok].T), w[ok].astype(np.float32))
    return gaussian_filter(g, sigma / vox)


def superficie(xyz, prot, sigma, tris, vox=2.0, ao=0.0):
    pad = 4 * sigma
    orig = xyz.min(0) - pad
    dims = np.ceil((xyz.max(0) + pad - orig) / vox).astype(int) + 1
    f_rna = campo(xyz, ~prot, orig, vox, dims, sigma)
    f_prot = campo(xyz, prot, orig, vox, dims, sigma)
    tot = f_rna + f_prot
    iso = (0.18 if sigma >= 3.5 else 0.22) * np.percentile(tot[tot > 0], 98)
    v, f, _, _ = measure.marching_cubes(tot, iso, spacing=(1, 1, 1), allow_degenerate=False)
    # maior componente conexa (descarta ilhas pequenas)
    m = trimesh.Trimesh(v, f, process=True)
    comps = m.split(only_watertight=False)
    m = max(comps, key=lambda c: len(c.faces))
    v, f = np.asarray(m.vertices), np.asarray(m.faces)
    red = 1.0 - min(0.98, tris / max(1, len(f)))
    v, f = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int32), target_reduction=red)
    m = trimesh.Trimesh(v, f, process=True)
    v, f = np.asarray(m.vertices), np.asarray(m.faces)
    n = np.asarray(m.vertex_normals)
    cp = map_coordinates(f_prot, v.T, order=1); cr = map_coordinates(f_rna, v.T, order=1)
    frac = cp / np.maximum(cp + cr, 1e-6)
    t = np.clip((frac - 0.25) / 0.5, 0, 1)
    # oclusão ambiente: densidade ao longo da normal (reentrâncias ficam mais escuras)
    nn = n.copy()
    if np.mean(np.sum((v - v.mean(0)) * nn, axis=1)) < 0: nn = -nn
    occ = np.zeros(len(v))
    for d in (4.0, 8.0, 14.0):
        occ += np.clip(map_coordinates(tot, (v + nn * d / vox).T, order=1) / (2.5 * iso), 0, 1)
    sombra = 1.0 - ao * np.clip(occ / 3 * 1.6, 0, 1)
    return v * vox + orig, f, n, t, sombra


def rot_alinhar(a, b):
    """Matriz que leva o vetor a para b."""
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    v = np.cross(a, b); c = float(np.dot(a, b))
    if np.linalg.norm(v) < 1e-8: return np.eye(3) if c > 0 else -np.eye(3)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k * (1 / (1 + c))


def gravar_glb(partes, caminho, meta):
    buf = bytearray(); views = []; accs = []; meshes = []; nodes = []

    def add(data, target=None):
        while len(buf) % 4: buf.append(0)
        off = len(buf); buf.extend(data.tobytes())
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': data.nbytes, **({'target': target} if target else {})})
        return len(views) - 1

    for p in partes:
        v, f, n, c = p['v'].astype(np.float32), p['f'].astype(np.uint16 if len(p['v']) < 65535 else np.uint32), p['n'].astype(np.float32), p['c']
        col = np.concatenate([np.rint(c * 255).astype(np.uint8), np.full((len(c), 1), 255, np.uint8)], axis=1)
        a_pos = len(accs); accs.append({'bufferView': add(v, 34962), 'componentType': 5126, 'count': len(v), 'type': 'VEC3',
                                        'min': v.min(0).tolist(), 'max': v.max(0).tolist()})
        a_nor = len(accs); accs.append({'bufferView': add(n, 34962), 'componentType': 5126, 'count': len(n), 'type': 'VEC3'})
        a_col = len(accs); accs.append({'bufferView': add(col, 34962), 'componentType': 5121, 'normalized': True, 'count': len(col), 'type': 'VEC4'})
        a_idx = len(accs); accs.append({'bufferView': add(f.reshape(-1), 34963), 'componentType': 5123 if f.dtype == np.uint16 else 5125,
                                        'count': int(f.size), 'type': 'SCALAR'})
        meshes.append({'name': p['nome'], 'primitives': [{'attributes': {'POSITION': a_pos, 'NORMAL': a_nor, 'COLOR_0': a_col}, 'indices': a_idx, 'mode': 4}]})
        nodes.append({'name': p['nome'], 'mesh': len(meshes) - 1, 'extras': {'triangulos': int(len(f))}})
    while len(buf) % 4: buf.append(0)
    js = {'asset': {'version': '2.0', 'generator': 'PharmaCalc tools/pdb_para_glb.py', 'extras': meta},
          'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes,
          'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    j = json.dumps(js, separators=(',', ':')).encode()
    while len(j) % 4: j += b' '
    with open(caminho, 'wb') as fh:
        fh.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(buf)))
        fh.write(struct.pack('<II', len(j), 0x4E4F534A)); fh.write(j)
        fh.write(struct.pack('<II', len(buf), 0x004E4942)); fh.write(bytes(buf))


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('entrada'); ap.add_argument('saida'); ap.add_argument('--perfil', default='1vy4')
    ap.add_argument('--hd', action='store_true', help='malha detalhada (modo Molécula)')
    a = ap.parse_args(); P = PERFIS[a.perfil]
    st = gemmi.read_structure(a.entrada); st.setup_entities()
    partes = []
    for d in P['partes']:
        xyz, prot = atomos(st, d['cadeias'])
        print(d['nome'], 'átomos:', len(xyz), '(proteína %d%%)' % (100 * prot.mean()), file=sys.stderr)
        if a.hd:
            v, f, n, t, sombra = superficie(xyz, prot, 2.0, d['tris'] * 5, vox=1.3, ao=0.55)
        else:
            v, f, n, t, sombra = superficie(xyz, prot, d['sigma'], d['tris'], ao=0.45)
        c = ((1 - t)[:, None] * hex2rgb(d['cor_rna']) + t[:, None] * hex2rgb(d['cor_prot'])) * sombra[:, None]
        partes.append({'nome': d['nome'], 'v': v, 'f': f, 'n': n, 'c': c, 'xyz': xyz})
    # orientação: eixo 30S→50S = -Y ; ligantes voltados para +Z
    by = {p['nome']: p for p in partes}
    cen = np.mean(np.concatenate([p['v'] for p in partes if p['nome'] != P['ligantes_para_z']]), 0)
    c30 = by[P['eixo_30s_50s'][0]]['v'].mean(0); c50 = by[P['eixo_30s_50s'][1]]['v'].mean(0)
    R1 = rot_alinhar(c30 - c50, np.array([0, 1.0, 0]))
    lig = (by[P['ligantes_para_z']]['v'].mean(0) - cen) @ R1.T
    ang = np.arctan2(lig[0], lig[2])  # gira em torno de Y para o ligante ficar em +Z
    cy, sy = np.cos(ang), np.sin(ang)
    R2 = np.array([[cy, 0, -sy], [0, 1, 0], [sy, 0, cy]])
    R = R2 @ R1
    raio = max(np.linalg.norm((p['v'] - cen) @ R.T, axis=1).max() for p in partes)
    for p in partes:
        p['v'] = ((p['v'] - cen) @ R.T) / (2 * raio)          # diâmetro do conjunto = 1
        p['n'] = p['n'] @ R.T
        p['n'] /= np.maximum(np.linalg.norm(p['n'], axis=1, keepdims=True), 1e-9)
    sitios = {}
    for nome, sel in P.get('sitios', {}).items():
        pts = []
        for cad, nums in sel:
            pts += [[at.pos.x, at.pos.y, at.pos.z] for r in st[0][cad] if nums is None or r.seqid.num in nums for at in r]
        sitios[nome] = [round(float(x), 4) for x in ((np.mean(pts, 0) - cen) @ R.T) / (2 * raio)]
    meta = {'sitios': sitios, 'fonte': P['fonte'], 'organismo': P['organismo'], 'unidade': 'diâmetro do ribossomo = 1',
            'representacao': 'superfície gaussiana (σ≈%s Å) calculada dos átomos; cor = RNA x proteína, com oclusão ambiente' % ('2' if a.hd else '3–4')}
    gravar_glb(partes, a.saida, meta)
    tot = sum(len(p['f']) for p in partes)
    print('triângulos:', {p['nome']: len(p['f']) for p in partes}, 'total', tot, file=sys.stderr)


if __name__ == '__main__':
    main()
