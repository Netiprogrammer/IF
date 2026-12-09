# DESIGN.md — SolicitaIF

Sistema de design do SolicitaIF, no formato DESIGN.md (o mesmo da coleção getdesign.md).
Serve para pessoas e para assistentes de IA (Claude, Cursor, Copilot): antes de criar ou mudar
uma tela, leia este arquivo e use os tokens de `css/style.css`. Não invente cores, fontes ou
componentes novos sem atualizar este documento.

## 1. Tema e atmosfera

Sistema do campus, não aplicativo de startup. O SolicitaIF é a secretaria acadêmica de um
instituto federal no celular do aluno: precisa parecer **oficial, calmo e confiável**. A base é o
**Manual de Aplicação da Marca Instituto Federal** (Setec/MEC, 3ª edição, 2015): verde
`#2f9e41`, vermelho `#cd191e`, preto e a família **Open Sans**. A metáfora é o **comprovante de
protocolo** (o tíquete que o aluno leva do balcão), que aparece na marca e no destaque da página
inicial. Nada de efeito decorativo: a informação (protocolo, prazo, etapa) é o visual.

O que deixava o site com "cara de IA" e não deve voltar: fundo quase preto com um verde neon,
cartões todos iguais com sombra suave, etiquetas em pílula com bolinha, número em fonte de
código, vidro fosco no cabeçalho, botão que encolhe ao clicar e janelas que "pulam".

## 2. Cores

Todas as cores têm versão clara e escura (`light-dark()`); use sempre os tokens, nunca hex solto.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--bg` | `#f1f3f1` | `#181b19` | fundo da página (cinza neutro; escuro é grafite, não preto) |
| `--surface` | `#ffffff` | `#202421` | painéis, tabelas, comprovante |
| `--ink` | `#1d211f` | `#e6e9e7` | texto principal |
| `--ink-2` | `#3b423e` | `#c3c9c5` | texto de apoio |
| `--mut` | `#5c635f` | `#9aa39e` | rótulos, metadados |
| `--line` / `--line-2` | `#dde1de` / `#c5ccc7` | `#323834` / `#414843` | filetes e bordas |
| `--brand` | `#2f9e41` | `#5cae68` | verde IF: barras, marcadores, ícone ativo |
| `--brand-600` | `#238438` | `#6cbb77` | botão principal, item ativo do menu, foco |
| `--brand-700` | `#1a6b2d` | `#8fcf98` | links, prazo, texto verde |
| `--brand-900` | `#14451f` | `#14451f` | faixas escuras (roteiro, rodapé) |
| `--red` | `#cd191e` | `#f0716c` | erro, prazo vencido, o ponto vermelho da marca |

O verde da marca (`#2f9e41`) com texto branco tem contraste de 3,5:1, abaixo do mínimo para texto
pequeno; por isso o botão usa `--brand-600`. O tema segue o modo do sistema (claro ou escuro).

Cores de status (badges): azul = Aberto, verde-azulado = Em análise, âmbar = Aguardando aluno,
verde = Resolvido, cinza = Fechado/Cancelado. Contraste mínimo de 4,5:1 (WCAG 2.1 AA),
verificado pelo `tests/acessibilidade.py` nos dois temas.

**Nunca:** violeta ou lilás; gradientes (nem no avatar); brilhos ("glow") atrás de cards ou em
volta de campo com foco; vidro fosco (`backdrop-filter`).

## 3. Tipografia

- **Open Sans** (400, 500, 600 e 700), hospedada em `fonts/` (SIL OFL): a família do nome
  "Instituto Federal" na marca, liberada pelo manual para todos os textos complementares.
- Números de protocolo na própria Open Sans, peso 600, com algarismos de largura fixa
  (`tabular-nums`). **Monoespaçada** (`--mono`) só para código de verdade (código de servidor,
  diagramas).
- Títulos: peso 700, quase sem aperto entre letras (`-0.01em` a `-0.02em`). Corpo: 15 px, altura
  de linha 1,6, linhas com menos de 80 caracteres.
- Texto em **sentence case**. Nada de CAIXA-ALTA em rótulos, nem de uma palavra do título
  destacada em outra cor.

## 4. Componentes

- **Botões:** um par só. Principal (`.btn`, verde) e secundário (`.btn.sec`, contorno). Texto é
  verbo + objeto ("Criar conta de aluno", "Exportar backup"); sem seta "→" no texto.
- **Tabelas** para dado tabular (catálogo de tipos, comparação, relatórios); no celular, cada
  linha vira um bloco com o rótulo da coluna.
- **Cards** só dentro do sistema (fila, KPIs, painéis), onde agrupam coisas que se clicam.
  Na página inicial, prefira texto, filetes e tabelas.
- **Badges de status** (`stBadge`): retangulares (raio 4 px), fundo claro da cor do status, sem
  bolinha. **Chips de prazo** (`slaChip`): ícone + texto. A mesma forma no sistema todo.
- **Comprovante** (`.bilhete`): a peça de destaque. Recortes laterais na linha do picote,
  protocolo grande em Open Sans, prazo em verde. Usado uma vez por página.
- **Formulários:** rótulo visível, erro embaixo do campo (`aria-invalid` + `aria-describedby`).
  Foco é contorno sólido de 2 px (`--brand-600`), sem halo.
- **Listas de seleção** (`select.input`): no Chrome e no Edge a lista aberta é desenhada pelo site
  (`appearance: base-select`), com as cores do tema. Os outros navegadores usam a lista nativa.
- **Metadados:** separe itens com espaço ou vírgula. O "·" só entre dados curtos de uma linha
  (aluno · tipo · responsável), nunca começando nem terminando linha. No histórico do chamado, a
  data e hora ficam à direita (`<time>`), não emendadas no texto.
- **Datas:** um formato só nas telas de trabalho, `04/12/2026` e `04/12/2026 às 08:20`. A data por
  extenso ("segunda-feira, 14 de dezembro") só no comprovante da página inicial.
- **Indicadores:** rótulo, número e uma linha de apoio. Sem bolinha colorida no rótulo; a cor só
  aparece no número quando ele é um alerta (vencidos).

## 5. Layout

- **Espaçamento em escala** (4 · 8 · 12 · 16 · 24 px): use as classes `mt-*`, `mb-*`, `g-*`
  (`mt-3` = 12 px) em vez de `style="margin:…"` no HTML. Margem avulsa é a principal fonte de
  desalinhamento entre telas.
- **Telas de trabalho** (fila, lista do aluno): o conteúdo aparece na primeira tela. Contagens
  ficam nas abas/visões que filtram, não em cartões grandes repetindo a mesma informação.

- Conteúdo alinhado à esquerda, largura máxima de 1200 px, margens laterais iguais.
- Uma ideia por seção; o título (h2) nomeia a coisa, sem rótulo pequeno em cima ("eyebrow").
- Seções alternam `--bg` e `--surface`; separação por filete, não por sombra.
- Raio: 8 px em painéis, janelas e comprovante (`--r`), 6 px em botões e campos (`--r-sm`),
  4 px em etiquetas (`--r-xs`). Pílula (999 px) só nos contadores vermelhos.
- Sombra só no que flutua sobre a página (janela, lista aberta, aviso). Painéis têm só borda.
- Mobile primeiro: tudo funciona em 360 px; alvos de toque com 44 px (40 px em controles densos).

## 6. Movimento

Sistema de trabalho responde na hora. Só se move o que mostra para onde algo foi:

- Painel do chamado deslizando no celular, menu inferior subindo, pergunta frequente abrindo
  (`--t` 220 ms, `--ease-out`).
- Janela e aviso aparecem e somem só com opacidade (120 ms / 100 ms), sem escala nem salto.
- Micro-interações só de cor: hover e clique trocam fundo, borda ou texto em 120 ms; o clique
  escurece o botão (`:active`). Nada encolhe, sobe ou pula. Copiar o protocolo troca o ícone
  por um visto por 1,5 s.
- Nenhuma animação automática ao carregar a página.
- **Nunca:** fade-in ao rolar a página, loops decorativos, parallax, inclinação (tilt).
- Tudo para com `prefers-reduced-motion: reduce`.

## 7. Texto

- Português do Brasil, frases curtas, voz ativa, do ponto de vista de quem usa
  ("Você recebe um protocolo"), não de como o sistema é feito.
- Erros dizem o que aconteceu e como resolver, sem pedir desculpas.
- Nada inventado: sem depoimentos, números ou clientes fictícios. Prova é verificável
  (testes, código no GitHub).

## 8. Checklist antes de publicar uma tela

1. Usa só tokens de cor, fonte e raio deste arquivo?
2. Funciona em 360 px, 768 px e 1440 px, claro e escuro, sem rolagem lateral?
3. Navega só pelo teclado, com foco visível? `npm run test:a11y` sem violações?
4. Algum rótulo em CAIXA-ALTA, seta no botão, glow, gradiente, sombra em painel, loop ou fade
   ao rolar? Remova.
5. Algum `style="…"` novo no HTML? Use os componentes e a escala de espaçamento.
6. Os testes passam? (`npm test` e `python3 tests/e2e.py`)
