#!/usr/bin/env python3
"""PharmaCalc — modelos do FOLATO (3TZF: DHPS + sulfametoxazol; 6XG5: DHFR + trimetoprima) e das POLIMIXINAS
(1QFG: LPS experimental; polimixina B1 = conformero CALCULADO pelo RDKit a partir da formula, encaixe ILUSTRATIVO).
Uso: python3 tools/pdb_outros.py 3TZF.pdb 6XG5.pdb 1QFG.pdb data/atlas/modelos/"""
import json, os, sys
import numpy as np, gemmi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pdb_para_glb import superficie, gravar_glb, rot_alinhar, hex2rgb
import pdb_parede as PP
from rdkit import Chem
from rdkit.Chem import AllChem
PP.RAIO.update({'P': 1.07, 'F': .57})
atomos, mol, r3 = PP.atomos, PP.mol, lambda p: [round(float(x), 3) for x in p]

# polimixina B1: 6-metiloctanoil-Dab-Thr-Dab-ciclo[Dab-Dab-DPhe-Leu-Dab-Dab-Thr]
DAB, THR = 'N[C@@H](CCN)C(=O)', 'N[C@@H]([C@@H](C)O)C(=O)'
SMILES = ('CC[C@H](C)CCCCC(=O)' + DAB + THR + DAB + 'N[C@@H](CCN1)C(=O)' + DAB +
          'N[C@H](Cc2ccccc2)C(=O)N[C@@H](CC(C)C)C(=O)' + DAB + DAB + 'N[C@@H]([C@@H](C)O)C1=O')

def enzima(arq, cadeia, ligs, nome, cor, saida_partes):
    ch = gemmi.read_structure(arq)[0][cadeia]
    prot = atomos([r for r in ch if gemmi.find_tabulated_residue(r.name).is_amino_acid()])
    L = {k: atomos([r for r in ch if r.name == v]) for k, v in ligs.items()}
    xyz = np.array([a[1] for a in prot]); cen = xyz.mean(0)
    alvo = np.mean([a[1] for a in L['farmaco']], 0)
    R = rot_alinhar(alvo - cen, np.array([0, 0, 1.0]))
    v, f, n, _, s = superficie(xyz, np.ones(len(xyz), bool), 2.0, 9000, vox=1.3, ao=0.55)
    saida_partes.append({'nome': nome, 'v': (v - cen) @ R.T, 'f': f, 'n': n @ R.T, 'c': np.tile(hex2rgb(cor), (len(v), 1)) * s[:, None]})
    d = {k: mol(a, cen, R) for k, a in L.items()}; d['sitio'] = r3((alvo - cen) @ R.T)
    print(nome, {k: len(a) for k, a in L.items()}, 'sitio', d['sitio'])
    return d

def polimixina():
    m = Chem.AddHs(Chem.MolFromSmiles(SMILES))
    print('polimixina B1:', Chem.rdMolDescriptors.CalcMolFormula(m))
    p = AllChem.ETKDGv3(); p.randomSeed = 7; p.useMacrocycleTorsions = True
    ids = AllChem.EmbedMultipleConfs(m, 30, p)
    res = AllChem.MMFFOptimizeMoleculeConfs(m, maxIters=1500)
    best = min(range(len(ids)), key=lambda i: res[i][1])
    xyz = m.GetConformer(ids[best]).GetPositions()
    heavy = [a.GetIdx() for a in m.GetAtoms() if a.GetSymbol() != 'H']
    ats = [(m.GetAtomWithIdx(i).GetSymbol().upper(), xyz[i], '', '', 0) for i in heavy]
    cauda = list(range(9))  # os 9 primeiros atomos do SMILES sao o acil graxo
    aminas = [k for k, i in enumerate(heavy) if m.GetAtomWithIdx(i).GetSymbol() == 'N' and sum(x.GetSymbol() != 'H' for x in m.GetAtomWithIdx(i).GetNeighbors()) == 1]
    print('aminas livres (Dab):', len(aminas))
    return ats, cauda, aminas

def main(f_dhps, f_dhfr, f_lps, saida):
    partes = []
    d = {'dhps': enzima(f_dhps, 'B', {'farmaco': '08D', 'cofator': 'HH2'}, 'dhps', '#60A5FA', partes),
         'dhfr': enzima(f_dhfr, 'A', {'farmaco': 'TOP', 'cofator': 'NDP'}, 'dhfr', '#34D399', partes)}
    gravar_glb(partes, os.path.join(saida, 'folato.glb'), {'fonte': 'PDB 3TZF (DHPS) e 6XG5 (DHFR)'})
    json.dump(d, open(os.path.join(saida, 'folato.json'), 'w'), separators=(',', ':'))

    st = gemmi.read_structure(f_lps)
    acil = atomos([r for r in st[0]['A'] if r.name in ('FTT', 'DAO', 'MYR')])
    dpo = atomos([r for r in st[0]['A'] if r.name == 'DPO'])
    acu = atomos(list(st[0]['B']))
    lps = acil + dpo + acu
    cab = np.mean([a[1] for a in acu if a[3] in ('PA1', 'GCN')], 0)
    R = rot_alinhar(np.mean([a[1] for a in acu], 0) - np.mean([a[1] for a in acil], 0), np.array([0, 1.0, 0]))
    L = np.array([a[1] - cab for a in lps]) @ R.T
    fosf = [i for i, a in enumerate(lps) if a[0] == 'P']
    ats, cauda, aminas = polimixina()
    Q = np.array([a[1] for a in ats]); Q = Q - Q.mean(0)
    Q = Q @ rot_alinhar(Q[cauda].mean(0), np.array([0, -1.0, 0])).T   # cauda para baixo
    # encaixe ilustrativo: busca rigida — aminas perto dos fosfatos, cauda entre os acilos, sem sobreposicao
    rng = np.random.default_rng(3); melhor = None; O = L[[i for i, a in enumerate(lps) if a[3] == 'DPO' and a[0] == 'O']]
    for _ in range(9000):
        t = rng.uniform(-np.pi, np.pi); a, b = rng.uniform(-.5, .5, 2)
        Ry = np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]])
        Rx = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
        Rz = np.array([[np.cos(b), -np.sin(b), 0], [np.sin(b), np.cos(b), 0], [0, 0, 1]])
        P = Q @ (Rz @ Rx @ Ry).T + rng.uniform([-14, -8, 0], [14, 8, 18])
        dist = np.linalg.norm(P[:, None] - L[None], axis=2).min(1)
        perto = np.linalg.norm(P[aminas][:, None] - O[None], axis=2).min(1)
        nota = np.exp(-((perto - 3) / 4) ** 2).sum() + .5 * np.exp(-((dist[cauda] - 4) / 2) ** 2).mean() * 4 - .25 * np.clip(3 - dist, 0, None).sum()
        if melhor is None or nota > melhor[0]: melhor = (nota, P, perto, dist)
    _, P, perto, dist = melhor
    print('LPS', len(lps), 'fosfatos', len(fosf), '| aminas a <5A de fosfato:', int((perto < 5).sum()), '| sobreposicoes', int((dist < 2).sum()))
    lm = {'atomos': [[a[0]] + r3(p) for a, p in zip(lps, L)], 'ligacoes': PP.ligacoes(lps)}
    pm = {'atomos': [[a[0]] + r3(p) for a, p in zip(ats, P)], 'ligacoes': PP.ligacoes(ats)}
    json.dump({'lps': lm, 'nAcil': len(acil), 'fosfatos': [r3(L[i]) for i in fosf], 'polimixina': pm, 'cauda': cauda},
              open(os.path.join(saida, 'polimix.json'), 'w'), separators=(',', ':'))

if __name__ == '__main__': main(*sys.argv[1:5])
