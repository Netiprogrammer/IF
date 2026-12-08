# DESIGN.md — SolicitaIF

Sistema de design do SolicitaIF, no formato DESIGN.md (o mesmo da coleção getdesign.md).
Serve para pessoas e para assistentes de IA (Claude, Cursor, Copilot): antes de criar ou mudar
uma tela, leia este arquivo e use os tokens de `css/style.css`. Não invente cores, fontes ou
componentes novos sem atualizar este documento.

## 1. Tema e atmosfera

Serviço público, não startup. O SolicitaIF é a secretaria acadêmica de um instituto federal
no celular do aluno: precisa parecer **oficial, calmo e confiável**, com a identidade verde do
Instituto Federal. A metáfora é o **comprovante de protocolo** (o tíquete que o aluno leva do
balcão), que aparece na marca e no destaque da página inicial. Nada de efeito decorativo: a
informação (protocolo, prazo, etapa) é o visual.

## 2. Cores

Todas as cores têm versão clara e escura (`light-dark()`); use sempre os tokens, nunca hex solto.

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--bg` | `#f6f8f7` | `#0a0f0c` | fundo da página |
| `--surface` | `#ffffff` | `#111814` | painéis, tabelas, comprovante |
| `--ink` | `#0f1c15` | `#e9efeb` | texto principal |
| `--ink-2` | `#35443b` | `#c2cdc6` | texto de apoio |
| `--mut` | `#5d6d64` | `#8d9c93` | rótulos, metadados |
| `--line` / `--line-2` | `#e3e9e5` / `#d2dad5` | `#1f2a23` / `#2b3931` | filetes e bordas |
| `--brand-600` | `#238438` | `#4cc35d` | botão principal, marcadores |
| `--brand-700` | `#1a6b2d` | `#6fd47e` | links, prazo, texto verde |
| `--brand-900` | `#0c3518` | `#0c3518` | faixas escuras (roteiro, convite final) |
| `--red` | `#cd191e` | `#ff6b66` | erro, prazo vencido, o ponto vermelho da marca |

Cores de status (badges): azul = Aberto, verde-azulado = Em análise, âmbar = Aguardando aluno,
verde = Resolvido, cinza = Fechado/Cancelado. Contraste mínimo de 4,5:1 (WCAG 2.1 AA),
verificado pelo `tests/acessibilidade.py` nos dois temas.

**Nunca:** violeta ou lilás; gradientes decorativos; brilhos radiais ("glow") atrás de cards.

## 3. Tipografia

- **Plus Jakarta Sans** (400 a 800), hospedada em `fonts/`: interface e títulos.
- **Monoespaçada do sistema** (`--mono`): só para dados que são códigos (protocolo, código de
  servidor). Nunca para rótulos.
- Títulos: peso 800, espaçamento negativo (`-0.035em` no h1). Corpo: 15–16 px, altura de linha
  1,5–1,6, linhas com menos de 80 caracteres.
- Texto em **sentence case**. Nada de CAIXA-ALTA em rótulos, nem de uma palavra do título
  destacada em outra cor.

## 4. Componentes

- **Botões:** um par só. Principal (`.btn`, verde) e secundário (`.btn.sec`, contorno). Texto é
  verbo + objeto ("Criar conta de aluno", "Exportar backup"); sem seta "→" no texto.
- **Tabelas** para dado tabular (catálogo de tipos, comparação, relatórios); no celular, cada
  linha vira um bloco com o rótulo da coluna.
- **Cards** só dentro do sistema (fila, KPIs, painéis), onde agrupam coisas que se clicam.
  Na página inicial, prefira texto, filetes e tabelas.
- **Badges de status** (`stBadge`) e **chips de prazo** (`slaChip`): a mesma forma no sistema todo.
- **Comprovante** (`.bilhete`): a peça de destaque. Recortes laterais na linha do picote,
  protocolo em monoespaçada grande, prazo em verde. Usado uma vez por página.
- **Formulários:** rótulo visível, erro embaixo do campo (`aria-invalid` + `aria-describedby`).

## 5. Layout

- **Espaçamento em escala** (4 · 8 · 12 · 16 · 24 px): use as classes `mt-*`, `mb-*`, `g-*`
  (`mt-3` = 12 px) em vez de `style="margin:…"` no HTML. Margem avulsa é a principal fonte de
  desalinhamento entre telas.
- **Telas de trabalho** (fila, lista do aluno): o conteúdo aparece na primeira tela. Contagens
  ficam nas abas/visões que filtram, não em cartões grandes repetindo a mesma informação.

- Conteúdo alinhado à esquerda, largura máxima de 1200 px, margens laterais iguais.
- Uma ideia por seção; o título (h2) nomeia a coisa, sem rótulo pequeno em cima ("eyebrow").
- Seções alternam `--bg` e `--surface`; separação por filete, não por sombra.
- Raio: 20 px no comprovante, 14 px em painéis, 10 px em botões e campos.
- Mobile primeiro: tudo funciona em 360 px; alvos de toque com 44 px (40 px em controles densos).

## 6. Movimento

Base: *design-motion-principles* (Emil Kowalski, Jakub Krehel, Jhey Tompkins).

- Curvas: `--ease-out: cubic-bezier(.23,1,.32,1)` para quase tudo; nada de `ease` padrão.
- Durações: `--t-fast` 140 ms (hover), `--t` 220 ms (abrir/fechar); saída mais curta que a entrada.
- Botão pressionado: `scale(.97)`.
- Movimento só responde à pessoa (abrir, fechar, confirmar). A única animação automática é a
  entrada do comprovante na página inicial, uma vez por carregamento.
- **Nunca:** fade-in ao rolar a página, loops infinitos decorativos, parallax, inclinação (tilt).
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
4. Algum rótulo em CAIXA-ALTA, seta no botão, glow, loop ou fade ao rolar? Remova.
5. Algum `style="…"` novo no HTML? Use os componentes e a escala de espaçamento.
6. Os testes passam? (`npm test` e `python3 tests/e2e.py`)
