# data/atlas — Atlas 3D (pacote consolidado)

Extraia o zip na raiz do projeto (estrutura `data/atlas/...`). Nenhum arquivo fora de `data/atlas/` é alterado.

## Conteúdo
- `estruturas.json`, `resistencia.json`, `referencias.json`, `alvos.json`: arquivos compartilhados JÁ MESCLADOS (base + Gram-positivas + atípicas + micobactérias).
- `bacterias/` — 12 fichas de espécie:
  - Gram-negativa: *E. coli*.
  - Gram-positivas: *S. aureus*, *S. epidermidis*, *S. pneumoniae*, *S. pyogenes*, *E. faecalis*, *E. faecium*, *C. difficile*.
  - Atípicas: *M. pneumoniae*, *C. trachomatis*, *L. pneumophila*.
  - Micobactérias: *M. tuberculosis* (`categoria: "micobacteria"`).
- `grupos/micobacterias.json` — ficha GERAL do grupo Micobactérias (complexo *M. tuberculosis*, não tuberculosas de crescimento lento e rápido, *M. leprae*), com características comuns, resistência intrínseca, mecanismos comuns e tabela de mecanismos por antimicrobiano.
- `animacoes/ceftriaxona-escherichia-coli.json`.
- `adicoes_gram_positivas/`, `adicoes_atipicas/`, `adicoes_micobacterias/`: os mesmos acréscimos em separado, para mesclar por id se os arquivos compartilhados do projeto já tiverem sido alterados.

## Se o projeto já tem versões dos arquivos compartilhados
NÃO sobrescrever. Mesclar por id (estruturas e mecanismos novos; espécies novas em mecanismos existentes; referências). Comparar com a versão do projeto antes de substituir a ficha de E. coli. Os textos de `detalhe` de resistência das fichas de espécie são a fonte de verdade: `resistencia.json` foi sincronizado com eles.

## Categorias
`categoria`: gram_positiva · gram_negativa · atipica · micobacteria. Atípicas = Mycoplasma, Chlamydia, Legionella. Micobactérias são categoria própria (ficha de grupo + ficha de espécie quando existir).

## Convenções
- `gram`: "positiva", "negativa" ou "indeterminada" (com `gram_nota`).
- `estruturas_ausentes_relevantes`: `{id, motivo}` para o visualizador explicar por que uma estrutura esperada não é desenhada (ex.: Mycoplasma sem parede).
- Chaves de presença `atipicas` e `micobacterias` aparecem só em estruturas específicas; nesses grupos a lista `estruturas` da espécie é a referência.
- `alvo_afetado: "nao_catalogado"` (mutacao_rpob, ativacao_profarmaco, alteracao_alvo_micobacteriana): mostrar o texto sem destacar alvo; os fármacos antituberculose não estão em alvos.json.
- Ficha de grupo (`grupos/micobacterias.json`): `grupos_documentados` limita cada mecanismo aos grupos em que está descrito; `mecanismos_por_antimicrobiano` traz `ficha` (classe:droga) quando o fármaco já existe no PharmaCalc.
- Grupos sem ficha de espécie podem usar o modelo 3D esquemático de M. tuberculosis, rotulado como genérico.
- `nota_resistencia` (opcional) e `resistencia_intrinseca` (lista de texto) por espécie.

## Pendências conhecidas
- Gram-negativas citadas em resistencia.json (Klebsiella, Pseudomonas, Acinetobacter, Enterobacter, Neisseria) sem ficha aqui; ficam por conta de quem as gerar. Proteus mirabilis também pendente.
- Fidaxomicina e fármacos antituberculose não estão catalogados em alvos.json.
- Fichas de fármacos (bulas) pendentes em data/.
- Todo texto é rascunho para revisão do farmacêutico; referências citadas de memória.

## Gram-negativas adicionadas no repositório (2026-12-02)
Klebsiella pneumoniae, Pseudomonas aeruginosa, Acinetobacter baumannii, Enterobacter cloacae, Proteus mirabilis e Neisseria meningitidis estão em `bacterias/`. Proteus mirabilis foi acrescentado a `betalactamases` e `alteracao_lps` em resistencia.json (conferir).

## Etapa 3 — camada de fármacos (2026-12-04)
Botão "Fármacos" no card 3D (`js/atlas-bact.js`; lê `data/atlas/alvos.json`):
- Lista os antimicrobianos agrupados por alvo; ao tocar, destaca no modelo as estruturas-alvo na espécie, mostra mecanismo/efeito do alvo, mecanismos de resistência da espécie ligados àquele alvo (`alvo_afetado` em resistencia.json) e atalho para a ficha do fármaco.
- Um alvo só é listado se todas as suas estruturas existem na espécie e o Gram é compatível (`gram_aplicavel`). Em Gram indeterminado entram só alvos de uso amplo (neg+pos). Alvos com observação "restrita a anaeróbios" só aparecem para anaeróbios estritos.
- "Resistência intrínseca" é sinalizada por comparação de texto com `resistencia_intrinseca` da ficha da espécie (termos de classe em `DRUG_TERMS`). Só aparece o que já está escrito na ficha; a ausência do alerta NÃO significa atividade clínica.
- A lista mostra onde o fármaco atua, NÃO é lista de espectro. Cruzamento com o espectro das fichas (bulas) fica para etapa posterior.
- A disponibilidade da ficha é checada em tempo real (existência de `data/<classe>.json`); `json_disponivel` em alvos.json é só valor inicial e pode estar defasado.

## Etapa 4 — animações didáticas (2026-12-04)
- Botão "▶ Animação do mecanismo" na ficha do fármaco, só para pares listados em `animacoes/index.json` (nome do arquivo = `<farmaco>-<especie>`, com hífens).
- Formato (`animacoes/*.json`): `passos[{n,titulo,acao,texto,estruturas:[ids de estruturas.json]}]`, `refs`, `_aviso`. O campo `estruturas` por passo é opcional: define o que pulsa, o foco da câmera e para onde as "moléculas" do fármaco se deslocam (a 1ª estrutura da lista).
- Controles: anterior, pausar/continuar (avanço automático a cada ~6,5 s), próximo, voltar ao fármaco. Tocar numa estrutura ou fechar a ficha encerra a animação.
- Animações existentes (todas *E. coli*): ceftriaxona (PBPs), gentamicina (30S), ciprofloxacino (girase). Gentamicina e ciprofloxacino são rascunhos do assistente para revisão do farmacêutico; referências só entre as chaves já existentes em referencias.json.
- Para criar novas: copiar um JSON, ajustar passos/estruturas e acrescentar o nome em `index.json` e em `sw.js`. Posições das partículas são esquemáticas (raio das camadas do envelope; centro da estrutura para as internas).

## Etapa 5 — camada de resistência (2026-12-05)
- Botão "Resistência" no card 3D: lista os `mecanismos_resistencia` da ficha da espécie (nome, detalhe e confiança quando existir). Ao tocar: a(s) estrutura(s) de `estrutura_destaque` pulsam em vermelho (para Gram-positivas sem a estrutura, usa `estrutura_alternativa_gram_pos`); camadas finas ganham opacidade temporária enquanto em destaque.
- A ficha mostra como o mecanismo interfere, o detalhe da espécie, as observações e as referências, e botões para os fármacos cujo alvo é afetado (vindos de `alvo_afetado` → `alvos.json`, só os aplicáveis à espécie). Mecanismos "varia" ou "nao_catalogado" não listam fármacos.
- Na ficha do fármaco (etapa 3), cada mecanismo relacionado tem o botão "Ver no modelo", que abre a camada de resistência.
- A lista de fármacos é a do alvo, não a de cada variante: ex.: ESBL não hidrolisa carbapenêmicos. Isso está avisado na tela; refinar por variante (ex.: classe de beta-lactamase x fármaco) fica para depois.
- Chlamydia trachomatis não tem mecanismos catalogados (painel vazio, por ora).

## Etapa 6 — medição, robustez e economia de bateria (2026-12-06)
Medição (Chrome headless, renderização por software, tela de celular, 18 espécies): 16 a 46 chamadas de desenho, 26 mil a 83 mil triângulos por quadro, 520 a 830 ms até o card ficar pronto (rede local) e cerca de 10 MB de memória JS. A cena só é redesenhada quando muda (render sob demanda) e há uma espécie por carga da página; portanto NÃO havia gargalo de renderização e nenhum modelo foi simplificado. Não foi possível medir fps em GPU de aparelho real.
Mudanças:
- Destaques pulsantes (fármaco, resistência) e animação limitados a ~30 quadros/s (antes, um redesenho por quadro do navegador).
- `prefers-reduced-motion`: destaques ficam fixos (sem pulsar; o consumo cai a 0 renderizações/s depois que a câmera assenta) e a animação começa pausada, avançando só pelos botões.
- Ao voltar de outra aba, a animação não pula passo.
- `sw.js`: v25 e `grupos/micobacterias.json` incluído no cache. Auditoria: nenhum arquivo listado no cache é inexistente; HTML/JSON são rede-primeiro e `.js`/`lib` são cache-primeiro, então toda mudança em `js/atlas-bact.js` exige subir a versão do cache.
- Observação fora do Atlas: as fichas `data/<classe>.json` não são pré-cacheadas; entram no cache ao serem abertas online.

## Pendências pós-etapa 6

### Fichas em cache offline
`sw.js` (cache `pharmacalc-v26`) passou a pré-cachear as 18 fichas existentes em `data/*.json`, além dos arquivos do Atlas.

### Animações para outras espécies (rascunhos para revisão)
Novas animações em `data/atlas/animacoes/`, listadas em `animacoes/index.json`: oxacilina, vancomicina e daptomicina × *S. aureus*; polimixina B × *P. aeruginosa* e *A. baumannii*; meropenem × *K. pneumoniae* e *P. aeruginosa*; vancomicina × *E. faecium*; ceftriaxona × *S. pneumoniae*; azitromicina × *M. pneumoniae*; metronidazol × *C. difficile*.
Todas validadas por script: estruturas presentes na espécie, fármaco pertencente ao alvo e compatível com o Gram, referências existentes em `referencias.json`. O texto foi rascunhado pelo assistente e **precisa de revisão pelo farmacêutico** (arquivos trazem `_aviso`).

### Variantes de resistência (`data/atlas/variantes.json`)
29 variantes (ESBL, AmpC, KPC, MBL, OXA-48, oxacilinases de *Acinetobacter*, blaZ, PBP2a, PBPs em mosaico, PBP5, penA, AAC(6')-Ib, AAC(6')-APH(2''), 16S metilases, erm/MLSB, tet(M)/tet(O), linezolida, A2063G/A2064G, gyrA/parC, Qnr, sul, dfr, mcr, mgrB/PmrAB/PhoPQ, perda de LPS, VanA, VanB, porinas gerais, OprD).
Cada variante só aparece na ficha do mecanismo quando a descrição do mecanismo na espécie (`detalhe`) cita uma das suas `chaves` (comparação sem acentos). Campos: `afeta`, `preserva` ("em princípio não afetados", sem excluir outros mecanismos), `nota`, `refs`. O arquivo é opcional: se faltar, o Atlas funciona sem as variantes. Conteúdo rascunhado pelo assistente, **a revisar**.
