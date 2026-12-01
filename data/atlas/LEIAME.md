# data/atlas — dados do Atlas 3D (Etapa 1)

Extraia o zip na raiz do projeto (a estrutura já vem como `data/atlas/...`). Nenhum arquivo existente é alterado.

| Arquivo | Conteúdo |
|---|---|
| `estruturas.json` | Catálogo de estruturas bacterianas (composição, função, presença em Gram-neg/pos, relevância para antimicrobianos) |
| `alvos.json` | Alvo farmacológico → estruturas do modelo → classes e fármacos (`classe:droga`, com `json_disponivel`) |
| `resistencia.json` | Mecanismos de resistência → estrutura em destaque → espécies com descrição na literatura |
| `bacterias/escherichia-coli.json` | Ficha da E. coli: estruturas (sempre/variável), virulência, resistência, infecções |
| `animacoes/ceftriaxona-escherichia-coli.json` | Passos didáticos da animação ceftriaxona × E. coli |
| `referencias.json` | Referências citadas pelos demais arquivos (conferir antes de publicar) |

Convenções: ids em ASCII com `_`; `presente`: sempre / variavel / ausente; `confianca`: alta / media. Todo texto é rascunho para revisão do farmacêutico.
Adicionar nova bactéria = novo arquivo em `bacterias/` (mesmo formato do de E. coli).
