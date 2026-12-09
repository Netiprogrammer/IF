# SolicitaIF — Automação do Fluxo de Solicitações Discentes

[![Testes](https://github.com/Netiprogrammer/IF/actions/workflows/testes.yml/badge.svg)](https://github.com/Netiprogrammer/IF/actions/workflows/testes.yml)

**Desafio 4 · IFAM, Campus Manaus Zona Leste**

Portal de autoatendimento para alunos e painel de controle para a Secretaria Acadêmica. Cada pedido vira um chamado com **protocolo, responsável e prazo (SLA)**, com CRUD completo e trilha de auditoria.

**Acesse:** https://netiprogrammer.github.io/IF/ (funciona no computador e no celular, pode ser instalado como app e abre sem internet depois do primeiro acesso)

> Aplicação 100% client-side (HTML, CSS e JavaScript puro). Nada vem preenchido: quem testa cria as contas e os pedidos, e tudo fica salvo no navegador.

## Equipe

Allan Asafe · Fernanda Bruce · Jairo Lima · João Araújo Mendonça Neto · João Lucas · Matheus Souza

## Entregáveis do roadmap (40 h)

| Fase | Entrega | Onde está |
|---|---|---|
| 1 · Ideação e validação | Problema, proposta de valor, stakeholders, personas, hipóteses, roteiro de entrevista e riscos | [docs/1-visao.md](docs/1-visao.md) |
| 2 · Arquitetura e blueprint | 25 requisitos funcionais com matriz de rastreabilidade, 9 não funcionais, 21 regras de negócio e matriz de permissões | [docs/2-requisitos.md](docs/2-requisitos.md) |
| 2 · Arquitetura e blueprint | UML: casos de uso, classes, máquina de estados, sequência e arquitetura | [docs/3-uml.md](docs/3-uml.md) |
| 3 · Construção e execução | MVP (este site), decisões de arquitetura e testes automatizados | [docs/4-arquitetura.md](docs/4-arquitetura.md) |
| 4 · Go-to-market | Roteiro do pitch de 5 minutos e perguntas prováveis da banca | [docs/5-pitch.md](docs/5-pitch.md) |

Os mesmos conteúdos aparecem no site, em **Documentação**, com os diagramas desenhados.

## Roteiro de teste (5 minutos)

1. **Criar conta → Sou servidor.** Use o código institucional **`SECRETARIA2026`**. A primeira conta de servidor é a do **administrador**.
2. Abra **outra aba** e crie uma **conta de aluno**. Cada aba guarda o seu próprio login.
3. Como aluno, abra uma **Nova solicitação** com um PDF ou foto. O protocolo e o prazo (em dias úteis) aparecem na hora.
4. Na aba da secretaria, o chamado chega **sozinho**, sem recarregar. **Assuma** e use **Enviar e aguardar aluno**: o prazo pausa.
5. No aluno, aparece o aviso e o selo **Novidade**. Responda. Na secretaria, anexe o documento pedido e use **Enviar e resolver**. No aluno, **abra o documento**, **avalie** e encerre.
6. Veja **Relatórios** (SLA, satisfação, auditoria), **Tipos e SLA** (com os dias sem expediente) e **Usuários** (desativar conta, senha temporária).
7. **Permissões:** peça uma conta de servidor de **outro setor** (por exemplo, TI). Ela só entra depois de aprovada em **Usuários → Servidores** e só vê os chamados do próprio setor. Ninguém troca o próprio setor ou curso.

Para levar os dados a outro computador: **Minha conta → Exportar backup** e, no outro navegador, **Restaurar backup** (só o administrador). Para recomeçar: **Minha conta → Apagar todos os dados**.

## Regras de negócio principais

- **Prazo** = abertura + SLA do tipo × fator da prioridade (Baixa 1,5 · Normal 1 · Alta 0,75 · Urgente 0,5), **contado só em dias úteis**: fins de semana, feriados nacionais (Portaria MGI nº 11.460/2025), do Amazonas e de Manaus, Carnaval e recessos cadastrados não contam.
- **Máquina de estados validada no código:** `Aberto → Em análise ⇄ Aguardando aluno → Resolvido → Fechado`, ou `Cancelado`. Fechado e Cancelado são finais; o sistema recusa qualquer outra mudança.
- **SLA pausado** enquanto o chamado aguarda o aluno.
- **Fechamento automático** de chamados resolvidos sem confirmação em 7 dias.
- **Anexos de verdade:** o arquivo fica guardado no navegador (IndexedDB) e a secretaria abre e baixa; o conteúdo é conferido, então um executável renomeado para `.pdf` é recusado.
- **Várias abas sem perda de dados:** cada ação busca a versão mais nova, e uma gravação simultânea é recusada com aviso em vez de apagar a outra.
- **Permissões por setor e perfil:** cada servidor só vê e atende os chamados do seu setor; o administrador supervisiona todos, aprova novos servidores e define setores; o Registro Acadêmico gere as contas de alunos. As regras valem no ponto único de alteração (`act()`), não só na tela. Matriz completa em [docs/2-requisitos.md](docs/2-requisitos.md#matriz-de-permissões).
- Lista completa em [docs/2-requisitos.md](docs/2-requisitos.md).

## Qualidade

| Verificação | Ferramenta | Resultado |
|---|---|---|
| Testes de unidade das regras (SHA-256, prazos em dias úteis e feriados, pausa, estados, login, permissões por setor, concorrência entre abas, novidades, auditoria, indicadores) | `node:test` | 27 testes |
| Teste de ponta a ponta: aluno e dois servidores de setores diferentes em abas separadas, no computador, no celular e no modo escuro, incluindo a página inicial, anexos (upload, arquivo falso recusado, download), backup restaurado num navegador vazio, dados LGPD, novidades, clique duplo, textos preservados entre abas, botão Voltar do celular e fila com mais de 100 chamados | Playwright | 281 verificações |
| Acessibilidade WCAG 2.1 AA em todas as telas, temas claro e escuro | axe-core | 0 violações |

```bash
npm install                                   # só para o axe-core
npm test                                      # testes de unidade (Node 18+)
pip install playwright && python -m playwright install chromium
npm run test:e2e                              # ponta a ponta
npm run test:a11y                             # acessibilidade
```

### Segurança (no limite de um protótipo client-side)

- Senhas com **hash SHA-256 e sal aleatório** (gerador criptográfico do navegador); nunca em texto.
- **Escape de toda saída** (sem XSS) e **CSV protegido contra injeção de fórmula** (OWASP).
- **Bloqueio de 30 s** após 5 tentativas de login; contas desativadas perdem o acesso na hora.
- **Senha temporária** obriga a troca no próximo acesso.

Limitação conhecida: por rodar só no navegador, quem tem acesso ao computador pode alterar os dados pelo console, e cada navegador tem a sua cópia dos dados (o backup leva tudo para outro computador). Em produção, as mesmas regras de `data.js` rodam num servidor com HTTPS, bcrypt e login institucional. Por que não há servidor nesta fase: [docs/4-arquitetura.md](docs/4-arquitetura.md).

## Arquitetura

```
index.html                 casca da aplicação (SPA) e manifesto do app
DESIGN.md                  sistema de design (cores, tipografia, componentes, movimento): leia antes de criar telas, inclusive com IA
css/style.css              design system: tokens, componentes, layouts, temas claro e escuro
js/core.js                 utilitários: DOM, armazenamento, datas, SHA-256, aleatórios, ícones
js/data.js                 modelo, regras (REGRAS), máquina de estados, calendário de dias úteis, SLA, revisão do banco e auditoria
js/auth.js                 cadastro, login, sessão, senha temporária
js/ui.js                   componentes, avisos, janelas, layouts público e logado
js/arquivos.js             anexos: validação do conteúdo e armazenamento no IndexedDB
js/backup.js               backup completo, restauração e "baixar meus dados" (LGPD)
js/views-public.js         página inicial, login e cadastro
js/views-aluno.js          portal do aluno e "Minha conta"
js/views-secretaria.js     fila, tipos, usuários, relatórios e CSV
js/docs.js                 documentação (fonte única do site e de docs/*.md)
js/main.js                 roteador, controle de acesso, eventos, sincronização entre abas
sw.js                      service worker (funciona sem internet)
docs/                      entregáveis das fases (gerados por tools/gerar-docs.js)
tests/                     unidade, ponta a ponta e acessibilidade
vendor/                    Mermaid (diagramas UML), carregado só na aba de UML
fonts/ · assets/           fonte Open Sans (SIL OFL, a da marca IF), logo e ícones
```

Decisões explicadas em [docs/4-arquitetura.md](docs/4-arquitetura.md): SPA sem framework, scripts clássicos (funciona até abrindo o arquivo direto), rotas por hash, sessão por aba e um único ponto de alteração dos chamados (`act()`), que valida as regras e grava a auditoria.

Para editar a documentação, altere `js/docs.js` e rode `npm run docs`.
