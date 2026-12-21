#!/usr/bin/env python3
"""PharmaCalc — gera os modelos da PAREDE a partir de 3PBR (PBP3 + meropenem) e 1FVM (vancomicina + Lys-D-Ala-D-Ala).
Uso: python3 tools/pdb_parede.py 3PBR.pdb 1FVM.pdb data/atlas/modelos/
Saídas: parede-pbp3.glb (superfície da PBP) e parede.json (átomos reais dos fármacos, em Å, já orientados)."""
import json, os, sys
import numpy as np, gemmi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pdb_para_glb import superficie, gravar_glb, rot_alinhar, hex2rgb

RAIO = {'C': .76, 'N': .71, 'O': .66, 'S': 1.05, 'CL': 1.02}

def atomos(res_list):
    out = []
    for r in res_list:
        for a in r:
            if a.element.name == 'H' or (a.altloc not in ('\0', 'A')): continue
            out.append((a.element.name.upper(), np.array([a.pos.x, a.pos.y, a.pos.z]), a.name, r.name, r.seqid.num))
    return out

def ligacoes(ats):
    b = []
    for i in range(len(ats)):
        for j in range(i + 1, len(ats)):
            if np.linalg.norm(ats[i][1] - ats[j][1]) < RAIO.get(ats[i][0], .8) + RAIO.get(ats[j][0], .8) + .45: b.append([i, j])
    return b

def mol(ats, cen, R):
    return {'atomos': [[a[0]] + [round(float(x), 3) for x in (a[1] - cen) @ R.T] for a in ats], 'ligacoes': ligacoes(ats)}

def main(f_pbp, f_van, saida):
    # ── PBP3 + meropenem ──
    st = gemmi.read_structure(f_pbp); ch = st[0]['A']
    prot = atomos([r for r in ch if r.name not in ('MER', 'HOH') and gemmi.find_tabulated_residue(r.name).is_amino_acid()])
    mer = atomos([r for r in ch if r.name == 'MER'])
    ser = atomos([r for r in ch if r.seqid.num == 294 and r.name == 'SER'])
    xyz = np.array([a[1] for a in prot]); cen = xyz.mean(0)
    R = rot_alinhar(np.mean([a[1] for a in mer], 0) - cen, np.array([0, 0, 1.0]))  # sítio ativo voltado para a câmera
    v, f, n, _, sombra = superficie(xyz, np.ones(len(xyz), bool), 2.0, 14000, vox=1.2, ao=0.55)
    v = (v - cen) @ R.T; n = n @ R.T
    cor = np.tile(hex2rgb('#60A5FA'), (len(v), 1)) * sombra[:, None]
    gravar_glb([{'nome': 'pbp', 'v': v, 'f': f, 'n': n, 'c': cor}], os.path.join(saida, 'parede-pbp3.glb'),
               {'fonte': 'PDB 3PBR — PBP3 com meropenem'})
    og = [a for a in ser if a[2] == 'OG'][0][1]
    d = {'pbp': {'meropenem': mol(mer, cen, R), 'serina': mol(ser, cen, R), 'sitio': [round(float(x), 3) for x in (og - cen) @ R.T]}}

    # ── vancomicina + Ac2-Lys-D-Ala-D-Ala ──
    st = gemmi.read_structure(f_van)
    van = atomos([r for c in ('A', 'M') for r in st[0][c] if r.name != 'HOH'])
    pep = atomos([r for r in st[0]['G'] if r.name in ('DLS', 'DAL')])
    cv = np.mean([a[1] for a in van], 0); cp = np.mean([a[1] for a in pep], 0); c = (cv + cp) / 2
    R1 = rot_alinhar(cp - cv, np.array([0, 1.0, 0]))                 # peptídeo acima, vancomicina abaixo
    q = np.array([a[1] - c for a in pep]) @ R1.T; _, _, vt = np.linalg.svd(q - q.mean(0))
    ang = np.arctan2(vt[0][2], vt[0][0]); R2 = np.array([[np.cos(ang), 0, np.sin(ang)], [0, 1, 0], [-np.sin(ang), 0, np.cos(ang)]])
    R = R2 @ R1
    # pontes de hidrogênio: N/O da vancomicina (cadeia peptídica) a até 3,2 Å de N/O do D-Ala-D-Ala
    lig = []
    for i, a in enumerate(van):
        for j, b in enumerate(pep):
            if a[0] in 'NO' and b[0] in 'NO' and a[0] != b[0] and a[3] not in ('BGC', 'RER') and np.linalg.norm(a[1] - b[1]) < 3.25:
                lig.append([i, j])
    dala = [i for i, a in enumerate(pep) if a[3] == 'DAL']
    d['glico'] = {'vancomicina': mol(van, c, R), 'peptideo': mol(pep, c, R), 'dala': dala, 'pontesH': lig}
    json.dump(d, open(os.path.join(saida, 'parede.json'), 'w'), separators=(',', ':'))
    print('meropenem', len(mer), 'serina', len(ser), '| vancomicina', len(van), 'peptídeo', len(pep), 'pontes H', len(lig),
          [(van[i][3], van[i][4], van[i][2], pep[j][4], pep[j][2]) for i, j in lig], '| tris PBP', len(f))

if __name__ == '__main__': main(*sys.argv[1:4])
