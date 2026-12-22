#!/usr/bin/env python3
"""PharmaCalc — gera os modelos das QUINOLONAS a partir de 2XCT (DNA girase + DNA clivado + ciprofloxacino).
Uso: python3 tools/pdb_dna.py 2XCT.pdb data/atlas/modelos/
Saídas: dna-girase.glb (superfícies da enzima e de cada trecho de fita) e dna.json (átomos dos 2 ciprofloxacinos e pontas do corte)."""
import json, os, sys
import numpy as np, gemmi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pdb_para_glb import superficie, gravar_glb, hex2rgb
from pdb_parede import atomos, mol

PROT = ('B', 'D'); FITAS = ('E', 'F', 'G', 'H')

def main(arq, saida):
    st = gemmi.read_structure(arq); m = st[0]
    nuc = lambda c: [r for r in m[c] if gemmi.find_tabulated_residue(r.name).is_nucleic_acid()]
    aa = lambda c: [r for r in m[c] if gemmi.find_tabulated_residue(r.name).is_amino_acid()]
    dna = {c: atomos(nuc(c)) for c in FITAS}
    cip = [atomos([r for r in m[c] if r.name == 'CPF']) for c in FITAS]; cip = [c for c in cip if c]
    xyz = np.array([a[1] for c in FITAS for a in dna[c]]); cen = np.mean([a[1] for c in cip for a in c], 0)
    # eixo do DNA -> x; par de ciprofloxacinos no plano da tela (x/y); câmera olha por z
    ex = np.linalg.svd(xyz - xyz.mean(0))[2][0]
    d = np.mean([a[1] for a in cip[1]], 0) - np.mean([a[1] for a in cip[0]], 0)
    if np.dot(d, ex) < 0: ex = -ex
    ey = d - ex * np.dot(d, ex); ey /= np.linalg.norm(ey); ez = np.cross(ex, ey)
    R = np.array([ex, ey, ez])
    giro = lambda p: (p - cen) @ R.T
    partes = []
    def parte(nome, pts, sigma, tris, vox, cor, ao):
        v, f, n, _, sombra = superficie(pts, np.ones(len(pts), bool), sigma, tris, vox=vox, ao=ao)
        partes.append({'nome': nome, 'v': giro(v), 'f': f, 'n': n @ R.T, 'c': np.tile(hex2rgb(cor), (len(v), 1)) * sombra[:, None]})
    for c, cor in zip(PROT, ('#60A5FA', '#93C5FD')):
        parte('girase_' + c, np.array([a[1] for a in atomos(aa(c))]), 2.2, 9000, 1.6, cor, 0.5)
    for c, cor in zip(FITAS, ('#7C3AED', '#C084FC', '#7C3AED', '#C084FC')):
        parte('fita_' + c, np.array([a[1] for a in dna[c]]), 0.9, 2600, 0.6, cor, 0.35)
    gravar_glb(partes, os.path.join(saida, 'dna-girase.glb'), {'fonte': 'PDB 2XCT — DNA girase, DNA clivado e ciprofloxacino'})
    # cortes (conferidos nas coordenadas): o DNA é clivado entre E|G numa fita e entre F|H na outra
    cortes = []
    for f3, f5 in (('E', 'G'), ('F', 'H')):
        q = []
        for r, nome in ((nuc(f3)[-1], "O3'"), (nuc(f5)[0], "O5'")):
            a = r.find_atom(nome, '*'); q.append(giro(np.array([a.pos.x, a.pos.y, a.pos.z])))
        cortes.append([[round(float(x), 2) for x in p] for p in q])
        print('corte', f3, f5, round(float(np.linalg.norm(q[0] - q[1])), 1))
    out = {'cipro': [mol(c, cen, R) for c in cip], 'cortes': cortes,
           'ladoFita': {f: (1 if giro(np.mean([a[1] for a in dna[f]], 0))[0] > 0 else -1) for f in FITAS}}
    json.dump(out, open(os.path.join(saida, 'dna.json'), 'w'), separators=(',', ':'))
    print('lados', out['ladoFita'], 'cipro', [len(c) for c in cip], 'tris', sum(len(p['f']) for p in partes))

if __name__ == '__main__': main(*sys.argv[1:3])
