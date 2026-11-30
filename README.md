# Roteiro de Inglês · Ciclo 1

Roteiro de 8 semanas (30/11/2026 a 24/01/2027) para sair do A2 final e chegar ao B1, com foco em vocabulário e ligação de ideias, depois fala e escrita. Todos os dias têm três blocos, com tempo só estimado:

1. **Leitura (~15 min):** 1 artigo do dia, com fonte, tema e link.
2. **Palavras (~15–20 min):** 9 palavras novas e 1 conectivo. Para cada item: estudar, ver a frase de exemplo, criar o card no Revisa. Depois revisar os cards do dia.
3. **Bloco do dia:** segunda gramática (explicação e quiz de 10 questões), terça fala, quarta escrita (80–120 palavras), quinta fala no formato DET, sexta gramática (quiz de revisão e refazer as erradas), sábado escrita longa (resenha de 150–200 palavras), domingo escuta (transcrição estilo Listen and Type).

Por semana são 63 palavras e 7 conectivos (504 e 56 no ciclo). A gramática tem uma reserva de 16 tópicos, e o botão **Adiantar gramática** puxa o próximo.

## Instalar no computador (app com atalho)

O app é instalável, como o Dossiê e o Revisa. Para o navegador permitir a instalação, a página precisa estar em um endereço `https`, por isso o repositório usa o GitHub Pages (Settings → Pages → Deploy from a branch → `main` → `/ (root)`).

1. Abra o endereço publicado no Chrome ou no Edge.
2. Clique no ícone de instalar na barra de endereço, ou no botão **Instalar app** do menu lateral.
3. O app abre em janela própria e entra no menu Iniciar. Para o atalho na área de trabalho, marque a opção de criar atalho na tela de instalação ou fixe o app pelo menu Iniciar.
4. Depois de instalado ele funciona sem internet.

O conteúdo está em arquivos `.json`, e o navegador não deixa uma página aberta direto do disco (duplo clique no `index.html`) ler esses arquivos. Por isso, use o app instalado ou o endereço publicado.

Ao mudar qualquer arquivo, troque o nome em `CACHE` no `sw.js` (por exemplo `roteiro-v3`) e os números `?v=` no `index.html`, para o app instalado buscar a versão nova.

## Progresso e backup

O progresso (blocos feitos, notas dos quizzes, questões erradas, tópico de gramática e avaliação final) fica salvo no navegador em que você usa o app. O app instalado e a página aberta numa aba guardam cada um o seu. Use **Backup** (baixa um `.json`) e **Restaurar** para guardar uma cópia ou levar para outro computador. Limpar os dados do navegador apaga o progresso.

- Um dia fica **concluído** quando os três blocos estão marcados. Dia com bloco não feito fica **pendente**, sem bloquear os seguintes.
- A visão geral mostra dias feitos, semanas completas, palavras estudadas, sequência, pendentes, contagem regressiva das metas e as notas dos quizzes ao longo do tempo.

## Exportar para o Revisa

O Revisa tem, em cada baralho, o campo **Adicionar vários de uma vez**: uma linha por card, com frente e verso separados por TAB. O Roteiro exporta exatamente nesse formato.

1. No Revisa, crie um baralho com o nome da tag (por exemplo `ingles-vocab-sem1`).
2. No Roteiro, clique em **Copiar** ao lado do baralho (bloco Palavras para o dia, Vocabulário da semana para a semana). Também dá para baixar o `.txt`.
3. Cole em **Adicionar vários de uma vez**. Não marque **Também perguntar ao contrário** (veja o formato abaixo).

- Cada tag é um baralho: `ingles-vocab-semX` (9 palavras por dia, 63 por semana), `ingles-conectivo-semX` (1 por dia, 7 por semana) e `ingles-gramatica-<topico>` (questões erradas).
- **Vocabulário (e conectivos):** a **frente** é a frase de exemplo toda em inglês, com só a palavra estudada em português; o **verso** é a palavra em inglês, a pronúncia (IPA, inglês americano) e a classe, seguidos da frase original. Exemplo: frente `We cook dinner together in the cozinha.` · verso `kitchen /ˈkɪtʃɪn/ (substantivo) — We cook dinner together in the kitchen.` Você tenta adivinhar a palavra pelo contexto. Quando a palavra é igual em português e em inglês (casual, campus, online...), a frente traz uma lacuna `____`.
- A palavra é achada na frase automaticamente, inclusive flexionada (wakes, won, grew). Os poucos casos especiais, as traduções ajustadas e a pronúncia de todos os itens ficam em `dados/cartoes.json`.
- Questões erradas: frente com a questão e verso com a resposta e a regra. Aparecem em Sexta (revisão), na tela de resultado do quiz e na visão geral.
- Também há **CSV** (`frente;verso;exemplo;tag`, separador `;`, UTF-8) e **JSON** com todos os cards, para consulta ou para uma importação por arquivo no Revisa.

## Fim do ciclo

A tela **Avaliação final** (menu lateral) reúne o checklist (Duolingo English Test com a nota, comparar o primeiro e o último vídeo, autoavaliação de 1 a 5 em seis áreas) e mostra a decisão. Regra usada: **evoluiu bem** quando a média é de 3,5 ou mais e nenhuma área fica abaixo de 3 (próximo ciclo); caso contrário, **ficaram lacunas** e o app lista as áreas para reforço (estender o ciclo).

## Datas

Início em 30/11/2026 e fim em 24/01/2027. Metas: vídeos do intercâmbio (jan/2027), B1 sólido (mai/2027), SAT (mai/2027) e intercâmbio (ago/2027). Para as metas só se conhece o mês, então a contagem regressiva vai até o dia 1º do mês.

## Links

Os links levam a seções, canais, podcasts ou páginas de busca (todos conferidos). O artigo ou o trecho específico é escolhido por você, com o tema indicado em "Procure". As páginas de busca do TED só abrem em navegador de verdade.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | Interface e lógica |
| `dados/roteiro.json` | Estrutura do ciclo: datas, metas, blocos de cada dia, temas, perguntas de fala e escrita, fim do ciclo |
| `dados/vocab-1.json` a `vocab-8.json` | Vocabulário de cada semana (9 palavras + 1 conectivo por dia, com classe e frase de exemplo) |
| `dados/gramatica-01.json` a `gramatica-16.json` | Tópicos de gramática: resumo, exemplos e 10 questões com explicação de cada alternativa |
| `dados/cartoes.json` | Formato dos cards de vocabulário: pronúncia (IPA) de cada item e ajustes de forma e tradução |
| `dados/leitura.json` | Fontes e o artigo/tema de cada dia |
| `dados/materiais.json` | Material de shadowing (terça e quinta) e de escuta (domingo) de cada semana |
| `sw.js`, `manifest.webmanifest`, `icons/` | App instalável e offline |

## Para editar o conteúdo

Tudo fica em `dados/`. Vocabulário: cada dia tem `p` (9 itens `[inglês, português, classe, frase]`) e `c` (o conectivo). Classes: `n`, `v`, `adj`, `adv`, `prep`, `conj`, `exp`, `pv`. Questões de gramática: `t` é `l` (lacuna), `m` (escolha) ou `c` (corrigir); `o` são as alternativas, `c` o índice da certa e `x` a explicação de cada uma (começando por "Certo:" ou "Errado:").
