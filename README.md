# SolicitaIF — Automação do Fluxo de Solicitações Discentes

Protótipo navegável (MVP, Fase 3 do roadmap) do **Desafio 4** — IFAM, Campus Manaus Zona Leste.
Portal de autoatendimento para alunos e painel de controle para a Secretaria Acadêmica, com contas de usuário, ticketing, CRUD completo e controle de prazos (SLA).

**Acesse:** https://netiprogrammer.github.io/IF/

> Aplicação 100% client-side (HTML, CSS e JavaScript puro, sem dependências). Nada vem preenchido: o usuário cria as contas e os pedidos, e tudo fica salvo no `localStorage` do navegador.

## Roteiro de teste (5 minutos)

1. Abra o site e clique em **Criar conta → Sou servidor**. Use o código institucional **`SECRETARIA2026`**.
2. Abra **outra aba** do site e crie uma **conta de aluno**. Cada aba guarda o seu próprio login, então dá para usar as duas ao mesmo tempo.
3. Como aluno, abra uma **Nova solicitação** e anexe um arquivo. O protocolo e o prazo aparecem na hora.
4. Na aba da secretaria, o chamado aparece na fila **sozinho**, sem recarregar. Clique nele, **assuma** e use **Enviar e aguardar aluno**: o prazo fica pausado.
5. Volte ao aluno: aparece o aviso de que a secretaria está aguardando. Responda.
6. Na secretaria, **Enviar e resolver**. No aluno, **avalie** de 1 a 5 e encerre.
7. Confira **Relatórios** (SLA, satisfação e trilha de auditoria), **Tipos e SLA** (CRUD) e **Usuários** (desativar conta, redefinir senha).

Para recomeçar do zero: **Minha conta → Apagar todos os dados** (conta de servidor).

## Funcionalidades

| Requisito | Como foi atendido |
|---|---|
| Portal de autoatendimento intuitivo (DCU) | Cadastro e login, formulário em uma coluna, prazo e documentos exibidos antes do envio, rascunho automático, anexos, acompanhamento por etapas, avisos e avaliação 1–5 |
| CRUD completo e seguro com rastreabilidade (SLA) | Chamados (criar pelo portal ou balcão, consultar, editar, excluir), tipos de solicitação e usuários. Senhas com hash + sal (SHA-256), rotas protegidas por perfil, bloqueio após 5 tentativas, escape de todo texto exibido e trilha de auditoria |
| Painel de controle institucional | Fila com filtros (status, prioridade, setor, tipo, responsável), KPIs clicáveis, atribuição, respostas prontas, notas internas, relatórios e exportação CSV |

### Contas e acesso

- **Aluno:** nome, e-mail, matrícula, curso e senha. Entra com e-mail ou matrícula.
- **Servidor:** nome, e-mail, SIAPE, setor, senha e código institucional. Entra com e-mail ou SIAPE.
- A sessão vale **por aba** (`sessionStorage`). "Manter conectado" grava também no `localStorage`.
- Contas desativadas pela secretaria perdem o acesso na hora.

### Regras de SLA

- Cada tipo de solicitação tem um prazo em horas, editável em **Tipos e SLA**.
- A prioridade ajusta o prazo: Baixa ×1,5 · Normal ×1 · Alta ×0,75 · Urgente ×0,5.
- Em **Aguardando aluno**, o relógio do SLA fica **pausado**: a secretaria não é penalizada pela demora do aluno.
- Situações: No prazo, Em risco (menos de 25% do prazo ou menos de 8 h), Vencido, Pausado, Cumprido, Fora do prazo.

### Ciclo de vida do chamado

`Aberto → Em análise ⇄ Aguardando aluno → Resolvido → Fechado` (ou `Cancelado` antes da resolução).

## Arquitetura

```
index.html                 casca da aplicação (SPA)
css/style.css              design system: tokens, componentes, layouts, tema claro/escuro
js/core.js                 utilitários: DOM, armazenamento, datas, SHA-256, ícones
js/data.js                 modelo de dados, regras de SLA e trilha de auditoria (act)
js/auth.js                 cadastro, login, sessão e conta
js/ui.js                   componentes, avisos, janelas, layout público e da área logada
js/views-public.js         página inicial, login e cadastro
js/views-aluno.js          portal do aluno e "Minha conta"
js/views-secretaria.js     fila, tipos, usuários, relatórios e CSV
js/main.js                 roteador por hash, controle de acesso e eventos
assets/                    logo do IFAM e ícone do site
fonts/                     Plus Jakarta Sans, hospedada no próprio site (licença SIL OFL)
```

- **Roteamento:** por hash (`#entrar`, `#aluno`, `#secretaria`, `#chamado-<id>`…), funciona no GitHub Pages e abrindo o arquivo direto.
- **Eventos:** delegação única por tipo de evento; cada tela registra suas ações em `ACT`, `FORMS`, `CHANGE` e `INPUT`.
- **Auditoria:** toda alteração de chamado passa por `act()`, que grava quem fez, o quê e quando.
- **Tempo real entre abas:** o evento `storage` do navegador atualiza a fila quando outra aba grava dados.

### Limitações do protótipo

Por ser client-side, a autenticação é simulada e os dados ficam só neste navegador. Em produção: API REST com banco de dados, hash de senha forte (bcrypt/argon2) no servidor, login institucional (SSO), armazenamento real de anexos e notificações por e-mail.
