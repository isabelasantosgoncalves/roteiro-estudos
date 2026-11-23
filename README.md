# Roteiro de Inglês

Roteiro de 8 semanas para sair do A2 e chegar ao B1 em inglês, com foco em fala, chunks e conectivos para SAT e DET. Cada dia tem três tarefas (cerca de 30 minutos), cada semana tem gramática, conectivos, recursos e um vocabulário com busca. A visão geral mostra as 8 semanas lado a lado.

## Instalar no computador (app com atalho)

O app é instalável, como o Dossiê e o Revisa. Para o navegador permitir a instalação, a página precisa estar em um endereço `https`, por isso o repositório usa o GitHub Pages.

1. Publicar (uma vez): no GitHub, abra o repositório, vá em **Settings → Pages**, em *Build and deployment* escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve. Em um ou dois minutos o endereço aparece no topo da página (`https://<usuário>.github.io/<repositório>/`). O Pages gratuito exige repositório público.
2. Instalar: abra esse endereço no Chrome ou no Edge e clique no ícone de instalar na barra de endereço (ou no botão **Instalar app** do menu lateral). O app abre em janela própria, sem barra do navegador, e ganha entrada no menu Iniciar. Para colocar na área de trabalho, use a opção de criar atalho na tela de instalação, ou fixe o app pelo menu Iniciar.
3. Depois de instalado ele funciona sem internet.

Para atualizar o app depois de mudar algo: suba as alterações e, no `sw.js`, troque o nome em `CACHE` (por exemplo `roteiro-v2`) para o navegador buscar a versão nova.

## Usar sem instalar

Também dá para baixar a pasta (**Code → Download ZIP**) e abrir o `index.html` com dois cliques. Funciona sem servidor e sem internet, só não vira app instalável.

## Progresso

O progresso (tarefas e dias concluídos) fica salvo no navegador em que você usa o roteiro. O app instalado e a página aberta no navegador guardam cada um o seu. Para guardar uma cópia ou levar para outro computador, use **Exportar** (baixa um `.json`) e **Importar** no outro lado. Limpar os dados do navegador apaga o progresso.

## Fontes

Instrument Serif, Instrument Sans e IBM Plex Mono vêm do Google Fonts. O navegador guarda uma cópia na primeira vez com internet. Sem internet e sem essa cópia, a página usa fontes do sistema e continua funcionando.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | Estrutura da página |
| `styles.css` | Visual |
| `app.js` | Lógica (semanas, tarefas, progresso, instalação) |
| `dados.js` | Conteúdo das 8 semanas |
| `sw.js` | Service worker (funcionar offline) |
| `manifest.webmanifest` | Dados do app instalável |
| `icons/` | Ícones do app |

## Para editar o conteúdo

Tudo fica em `dados.js`. Cada semana é um objeto com `t` (tema), `g` e `gd` (gramática), `c` (conectivos), os recursos (`shadow`, `react`, `read`, `write`, `chorus`, `role`, `sat`) e `v` (vocabulário no formato `inglês|português;inglês|português`). A estrutura dos dias (as três tarefas de cada dia) está em `app.js`, na função `plan`.
