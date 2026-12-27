#!/usr/bin/env python3
"""PharmaCalc — trecho de PEPTIDOGLICANO com ligação cruzada. MODELO CALCULADO (RDKit), não vem do PDB.
Duas unidades GlcNAc-β(1→4)-MurNAc-pentapeptídeo (L-Ala-γ-D-iGln-L-Lys-D-Ala-D-Ala) ligadas por D-Ala4 → Lys (ε-NH2):
a reação da transpeptidase (a D-Ala5 da unidade doadora é liberada). Ponte de glicina das Gram-positivas omitida.
Uso: python3 tools/pdb_pg.py data/atlas/modelos/"""
import json, os, sys
import numpy as np
from rdkit import Chem
from rdkit.Chem import AllChem, rdCIPLabeler

GLC = 'OC[C@H]1O[C@@H](O[*:1])[C@H](NC(C)=O)[C@@H](O)[C@@H]1O'
MUR = 'OC[C@H]1O[C@@H](O)[C@H](NC(C)=O)[C@@H](O[C@H](C)C(=O)[*:3])[C@@H]1[*:1]'
STEM_ACIL = '[*:3]N[C@@H](C)C(=O)N[C@H](CCC(=O)N[C@@H](CCCCN)C(=O)N[C@H](C)C(=O)[*:4])C(N)=O'   # sem D-Ala5
STEM_ACEP = '[*:3]N[C@@H](C)C(=O)N[C@H](CCC(=O)N[C@@H](CCCCN[*:4])C(=O)N[C@H](C)C(=O)N[C@H](C)C(=O)O)C(N)=O'
def mk(s): return Chem.MolFromSmiles(s)
def unidade(stem):
    m = Chem.molzip(mk(GLC), mk(MUR))   # GlcNAc(O1) — C4 do MurNAc
    return Chem.molzip(m, mk(stem))
def cip(m):
    rdCIPLabeler.AssignCIPLabels(m)
    return [a.GetProp('_CIPCode') for a in m.GetAtoms() if a.HasProp('_CIPCode')]

def main(saida):
    # confere o enantiômero da lactila: éter de ácido D-láctico = (R)
    A, B = unidade(STEM_ACIL), unidade(STEM_ACEP)
    for n, m in (('A', A), ('B', B)): print(n, Chem.rdMolDescriptors.CalcMolFormula(m), ''.join(cip(m)))
    # a ligação cruzada: A (C=O de D-Ala4) com B (ε-N da Lys): zip pelos mapas [*:4]
    m = Chem.molzip(A, B); Chem.SanitizeMol(m)
    rdCIPLabeler.AssignCIPLabels(m)
    lact = m.GetSubstructMatches(Chem.MolFromSmarts('[CH3][CH](O[C;R])C(=O)N'))
    print('lactila (esperado R):', [m.GetAtomWithIdx(x[1]).GetProp('_CIPCode') for x in lact])
    ald = [m.GetAtomWithIdx(x[1]).GetProp('_CIPCode') for x in m.GetSubstructMatches(Chem.MolFromSmarts('[CH3][CH](N)C(=O)'))]; print('Ala (L=S, D=R):', ald)
    print('dímero', Chem.rdMolDescriptors.CalcMolFormula(m), 'átomos pesados', m.GetNumHeavyAtoms())
    # sanity: nenhum dummy restante, ligação cruzada presente, D-Ala-D-Ala livre só em B
    assert not any(a.GetAtomicNum() == 0 for a in m.GetAtoms())
    xl = m.GetSubstructMatches(Chem.MolFromSmarts('[CH3][CH](N)C(=O)[NH][CH2][CH2][CH2][CH2][CH](N)C(=O)'))
    dd = m.GetSubstructMatches(Chem.MolFromSmarts('[NX3][CH]([CH3])C(=O)[NH][CH]([CH3])C(=O)[OX2H1]'))
    print('ligações cruzadas', len(xl), '| D-Ala-D-Ala terminais', len(dd))
    assert len(xl) == 1 and len(dd) == 1
    mh = Chem.AddHs(m)
    p = AllChem.ETKDGv3(); p.randomSeed = 11; p.useRandomCoords = True; p.maxIterations = 2000; p.numThreads = 0
    ids = list(AllChem.EmbedMultipleConfs(mh, 160, p)); print('conformeros', len(ids))
    res = AllChem.MMFFOptimizeMoleculeConfs(mh, maxIters=2500, numThreads=0)
    e0 = min(r[1] for r in res)
    heavy = [a.GetIdx() for a in mh.GetAtoms() if a.GetAtomicNum() > 1]
    def alcance(c):
        x = mh.GetConformer(c).GetPositions()[heavy]; x = x - x.mean(0)
        return np.sqrt(np.linalg.svd(x, compute_uv=False)[0] ** 2 / len(x))   # raio de giro do eixo maior
    # entre os de energia próxima ao mínimo, o mais estendido (mais fácil de ler na tela)
    cand = [i for i, r in zip(ids, res) if r[1] < e0 + 70]
    melhor = max(cand, key=alcance); print('escolhido', melhor, 'de', len(cand), 'candidatos; alcance', round(float(alcance(melhor)), 2))
    X = mh.GetConformer(melhor).GetPositions()[heavy]; X -= X.mean(0)
    U, S, Vt = np.linalg.svd(X, full_matrices=False); X = X @ Vt.T
    idx = {h: k for k, h in enumerate(heavy)}
    ring = {a for r in m.GetRingInfo().AtomRings() for a in r}
    # grupos (índices no mol sem H, mesma ordem de 'heavy')
    g_dala = sorted(idx[i] for i in dd[0][:]); g_xl = sorted(idx[i] for i in xl[0][2:6])  # C=O(Ala4), N, e CH2 vizinho
    # acil e N da ligação cruzada: C(=O) = posição 3, N = posição 5? usa posições do SMARTS: [CH3],[CH],N,C,O?,... confere pelo elemento
    c_xl = [i for i in xl[0] if m.GetAtomWithIdx(i).GetSymbol() == 'C' and any(n.GetSymbol() == 'O' and m.GetBondBetweenAtoms(i, n.GetIdx()).GetBondTypeAsDouble() == 2 for n in m.GetAtomWithIdx(i).GetNeighbors())][0]
    n_xl = [n.GetIdx() for n in m.GetAtomWithIdx(c_xl).GetNeighbors() if n.GetSymbol() == 'N' and n.GetIdx() in xl[0]][0]
    out = {'atomos': [[m.GetAtomWithIdx(i).GetSymbol().upper()] + [round(float(v), 3) for v in X[idx[i]]] for i in range(m.GetNumAtoms())],
           'ligacoes': [[b.GetBeginAtomIdx(), b.GetEndAtomIdx()] for b in m.GetBonds()],
           'acucar': sorted(a for a in ring), 'dala': sorted(dd[0]), 'cruzada': [c_xl, n_xl],
           'formula': Chem.rdMolDescriptors.CalcMolFormula(m)}
    # checagem de consistência: a ordem de 'heavy' deve ser a de m (átomos pesados primeiro no AddHs)
    assert heavy == list(range(m.GetNumAtoms()))
    json.dump(out, open(os.path.join(saida, 'pg.json'), 'w'), separators=(',', ':'))
    d = np.linalg.norm(X[c_xl] - X[n_xl]); print('ligação C–N cruzada (Å)', round(float(d), 2), '| extensão (Å)', np.ptp(X, 0).round(1))

if __name__ == '__main__': main(sys.argv[1])
