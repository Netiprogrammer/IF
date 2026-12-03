# SolicitaIF — Automação do Fluxo de Solicitações Discentes

Protótipo navegável (MVP, Fase 3 do roadmap) do **Desafio 4**: um portal de autoatendimento para alunos e um painel de controle para a Secretaria Acadêmica, com ticketing, CRUD e controle de prazos (SLA).

> Aplicação 100% client-side (HTML, CSS e JavaScript puro). Os dados são fictícios e ficam salvos no `localStorage` do navegador.

## Como rodar

- **Direto:** abra o `index.html` no navegador.
- **GitHub Pages:** Settings → Pages → Branch `main` / pasta `/ (root)` → Save. O site fica em `https://<usuario>.github.io/IF/`.
- **Servidor local (opcional):** `python -m http.server` na pasta e acesse `http://localhost:8000`.

## Roteiro rápido para a apresentação

1. **Início:** a dor, os requisitos essenciais, o ciclo de vida do chamado e o roadmap de 40h.
2. Clique em **Abrir uma solicitação** (entra como aluno): escolha um tipo e veja o setor, os documentos e o prazo previsto antes de enviar. O protocolo é gerado na hora.
3. No topo, troque para **Secretaria**: KPIs de SLA vencido/em risco, filtros por data, status, prioridade, departamento, tipo e responsável.
4. Abra um chamado: mude status, prioridade e responsável, use uma resposta pronta e clique em **Enviar e aguardar aluno**.
5. Volte para **Aluno**: o aviso "a secretaria está aguardando você" aparece; responda e o chamado volta para análise.
6. Em **Tipos e SLA**, crie/edite um tipo (CRUD). Em **Relatórios**, veja o cumprimento de SLA por departamento e a trilha de auditoria.
7. Rodapé → **Restaurar dados de demonstração** para recomeçar.

## Funcionalidades

| Requisito | Onde está |
|---|---|
| Portal de autoatendimento intuitivo (DCU) | Nova solicitação em uma coluna, prazo exibido antes do envio, rascunho automático, anexos, acompanhamento com etapas, avaliação 1–5 |
| CRUD completo e seguro com rastreabilidade (SLA) | Chamados: criar (portal e balcão), consultar, editar, excluir. Tipos de solicitação: criar, editar, desativar, excluir. Toda ação gera evento de auditoria |
| Painel de controle institucional | KPIs clicáveis, filtros, ordenação, atribuição, respostas prontas, notas internas, fechamento, exportação CSV |

### Regras de SLA

- Cada tipo de solicitação tem um prazo em horas.
- A prioridade ajusta o prazo: Baixa ×1,5 · Normal ×1 · Alta ×0,75 · Urgente ×0,5.
- Enquanto o chamado está em **Aguardando aluno**, o relógio do SLA fica **pausado**: a secretaria não é penalizada pela demora do aluno.
- Situação: **No prazo**, **Em risco** (menos de 25% do prazo ou menos de 8h restantes), **Vencido**, **Pausado**, **Cumprido** ou **Fora do prazo**.

### Ciclo de vida do chamado

`Aberto → Em análise ⇄ Aguardando aluno → Resolvido → Fechado` (ou `Cancelado` antes da resolução).

### Segurança no protótipo

- Perfis separados (aluno × servidor) com proteção de rotas.
- Validação de campos e escape de todo texto exibido (evita XSS).
- Trilha de auditoria: quem fez o quê e quando, inclusive notas internas.
- Exclusão de tipos em uso é bloqueada (oferece desativar) para não perder rastreabilidade.

> Por ser client-side, a autenticação é simulada. Em produção: back-end com API REST, banco de dados, login institucional (SSO), armazenamento real de anexos e notificações por e-mail.

## Estrutura

```
index.html      # casca da SPA
assets/         # logo do IFAM e ícone do site
fonts/          # fontes hospedadas no próprio site (licença SIL OFL)
css/style.css   # estilos, responsivo (mobile first) e tema claro/escuro
js/app.js       # dados, regras de SLA, rotas por hash e telas
```

Rotas: `#inicio`, `#entrar`, `#aluno`, `#aluno-nova`, `#chamado-<id>`, `#secretaria`, `#tipos`, `#relatorios`.
