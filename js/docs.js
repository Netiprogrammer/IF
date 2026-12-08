/* =====================================================================
   SolicitaIF · docs.js
   Fonte única da documentação do projeto (Fases 1, 2 e 4).
   A página #projeto lê daqui, e tools/gerar-docs.js gera os arquivos
   docs/*.md a partir dos mesmos dados — assim os dois nunca divergem.
   ===================================================================== */
'use strict';

const DOC = {
  /* Resultado dos testes (README e página inicial). Atualize ao mudar a suíte: npm test · tests/e2e.py · tests/acessibilidade.py */
  qualidade: { unidade: 27, e2e: 248, axe: 0 },
  /* Equipe do Desafio 4 (ordem alfabética) e texto da seção "Sobre o projeto" da página inicial. */
  equipe: ['Allan Asafe', 'Fernanda Bruce', 'Jairo Lima', 'João Araújo Mendonça Neto', 'Matheus Souza'],
  sobre: {
    origem: 'O SolicitaIF nasceu do Desafio 4, Automação do Fluxo de Solicitações Discentes, no IFAM Campus Manaus Zona Leste. O ponto de partida foi o atendimento presencial da secretaria: pedidos em papel, fila no balcão e nenhum prazo que o aluno pudesse acompanhar.',
    missao: 'Fazer cada pedido acadêmico ter um responsável, um prazo e uma resposta, para que o aluno não precise ir ao balcão só para perguntar como está.',
    valores: [
      ['Transparência', 'O aluno vê a etapa, o setor e o prazo de cada pedido, sem precisar perguntar a ninguém.'],
      ['Prazo de verdade', 'O prazo conta só dias úteis e fica registrado: a secretaria sabe o que vence primeiro, e o relatório mostra se foi cumprido.'],
      ['Acesso para todos', 'Funciona no celular, com leitor de tela e só pelo teclado, sem instalar nada.']
    ],
    diferencial: 'Diferente de um formulário on-line ou de um e-mail, cada pedido tem protocolo, setor responsável, prazo e histórico completo, e o aluno acompanha tudo sozinho. A secretaria, por sua vez, trabalha numa fila única, com prioridade e controle de prazo.'
  },
  /* ---------- Fase 1 · Ideação e validação ---------- */
  problema: 'Na secretaria acadêmica do campus, pedidos como declarações, históricos, revisões de nota e trancamentos dependem de atendimento presencial, formulários em papel e controle manual. Isso gera filas, perda de documentos entre setores, falta de prazo conhecido e insatisfação dos alunos.',
  proposta: 'Um sistema web de autoatendimento em que cada pedido vira um chamado com protocolo, responsável e prazo (SLA), acompanhado pelo aluno em tempo real e gerido pela secretaria em um painel com indicadores.',
  stakeholders: [
    ['Alunos', 'Abrem e acompanham pedidos; querem rapidez, transparência e não perder aula na fila.'],
    ['Secretaria Acadêmica', 'Atende e resolve; precisa organizar a fila, priorizar e cumprir prazos.'],
    ['Coordenações e setores', 'Recebem pedidos da sua área (curso, estágio, assistência, TI).'],
    ['Direção do campus', 'Acompanha indicadores de atendimento e satisfação.']
  ],
  personas: [
    ['Aluna trabalhadora', 'Cursa Engenharia de Software à noite e trabalha de dia. Não consegue ir ao balcão no horário de atendimento e precisa de uma declaração para o estágio até sexta.'],
    ['Servidora do Registro Acadêmico', 'Atende dezenas de pedidos por dia por balcão, e-mail e telefone. Controla tudo em planilha e não sabe quais pedidos estão atrasados.'],
    ['Coordenador de curso', 'Recebe pedidos de revisão e aproveitamento repassados em papel e perde o histórico do que já foi decidido.']
  ],
  hipoteses: [
    'Os alunos preferem abrir pedidos pelo celular a ir ao balcão.',
    'Mostrar o prazo no momento do envio reduz as perguntas "e o meu pedido?".',
    'Um painel com prazos vencidos e em risco ajuda a secretaria a priorizar.',
    'Pausar o prazo enquanto se espera o aluno torna o indicador de SLA justo para a equipe.'
  ],
  validacao: [
    'Entrevistar alunos e servidores com o roteiro abaixo e registrar as respostas.',
    'Testar o protótipo com usuários reais (teste de usabilidade com 5 tarefas).',
    'Medir: tempo para abrir um pedido, taxa de erros no formulário e nota de satisfação.'
  ],
  roteiroEntrevista: [
    'Que tipo de pedido você mais faz (ou mais atende) na secretaria?',
    'Como você faz esse pedido hoje e quanto tempo leva?',
    'O que mais incomoda no processo atual?',
    'Você já perdeu um documento ou um prazo por causa do processo? Conte como foi.',
    'O que faria você confiar em um sistema on-line para esse pedido?'
  ],
  riscos: [
    ['Dados ficam só no navegador', 'Protótipo assumidamente client-side. Mitigação: backup completo em .json (leva tudo para outro computador) e regras isoladas em data.js, prontas para rodar num servidor.'],
    ['Autorização no navegador pode ser burlada', 'Quem abre o DevTools consegue editar os próprios dados. Aceitável num MVP de demonstração; em produção, as mesmas regras (PODE, act) rodam no servidor.'],
    ['Resistência da equipe a mudar de processo', 'Chamado de balcão no mesmo sistema: o atendimento presencial continua, mas registrado.'],
    ['Integração com o sistema acadêmico oficial', 'Fora do escopo do MVP; prevista como próxima etapa via API.']
  ],

  /* ---------- Fase 2 · Requisitos ---------- */
  // [id, descrição, prioridade MoSCoW, onde está no código, como é testado]
  rf: [
    ['RF01', 'Cadastrar conta de aluno (nome, e-mail, matrícula, curso e senha).', 'Must', 'auth.js · cadastrar()', 'E2E: cadastro de aluno · Unidade: cadastro valida campos'],
    ['RF02', 'Cadastrar conta de servidor com SIAPE, setor e código institucional.', 'Must', 'auth.js · cadastrar()', 'E2E: código institucional errado barrado'],
    ['RF03', 'Entrar com e-mail, matrícula ou SIAPE e senha.', 'Must', 'auth.js · entrar()', 'E2E: login por matrícula e senha temporária · Unidade: login'],
    ['RF04', 'Sair do sistema e, opcionalmente, manter-se conectado.', 'Should', 'auth.js · iniciarSessao()', 'E2E: sessão mantida ao recarregar'],
    ['RF05', 'Abrir solicitação escolhendo tipo, assunto, descrição e anexos (PDF, JPG, PNG, DOC, DOCX), guardados de verdade no navegador.', 'Must', 'views-aluno.js · FORMS.nova · arquivos.js · guardarAnexo()', 'E2E: chamado criado · anexo guardado · .exe renomeado recusado · aluno baixa o próprio anexo'],
    ['RF06', 'Gerar protocolo único e prazo previsto no momento do envio.', 'Must', 'data.js · novoChamado()', 'Unidade: protocolo sequencial e prazo'],
    ['RF07', 'Acompanhar status, prazo e histórico de cada chamado.', 'Must', 'views-aluno.js · viewChamado()', 'E2E: aviso ao aluno'],
    ['RF08', 'Trocar mensagens e anexos entre aluno e secretaria.', 'Must', 'data.js · act("msg" | "anexo")', 'E2E: aluno responde e volta para análise'],
    ['RF09', 'Cancelar solicitação antes da triagem.', 'Should', 'views-aluno.js · ACT.cancelar', 'Unidade: aluno só cancela chamado Aberto'],
    ['RF10', 'Confirmar a resolução e avaliar o atendimento de 1 a 5, ou reabrir.', 'Should', 'views-aluno.js · ACT.confirmar', 'E2E: fechado e avaliado'],
    ['RF11', 'Listar a fila com busca, filtros (status, prioridade, setor, tipo, responsável) e ordenação.', 'Must', 'views-secretaria.js · filtrar()', 'E2E: filtros e busca · fila atualiza sozinha'],
    ['RF12', 'Atribuir responsável e alterar prioridade e status.', 'Must', 'data.js · act()', 'E2E: aguardando aluno · só transições válidas'],
    ['RF13', 'Registrar notas internas que o aluno não vê.', 'Should', 'data.js · act("nota")', 'E2E: estado final só aceita nota'],
    ['RF14', 'Registrar chamado de balcão em nome de um aluno.', 'Should', 'views-secretaria.js · formChamado()', 'E2E: balcão na fila'],
    ['RF15', 'Editar e excluir chamados.', 'Must', 'views-secretaria.js · ACT.editar / excluir', 'E2E: editar chamado · excluir chamado'],
    ['RF16', 'Manter tipos de solicitação (criar, editar, desativar, excluir) com setor, documentos e prazo.', 'Must', 'views-secretaria.js · formTipo()', 'E2E: tipo criado'],
    ['RF17', 'Gerenciar contas conforme o perfil: desativar, reativar, redefinir senha, mudar curso (aluno) ou setor e perfil (servidor).', 'Should', 'auth.js · gerirConta()', 'E2E: conta desativada derruba sessão · Unidade: gestão de contas respeita o perfil'],
    ['RF18', 'Exibir indicadores e relatórios de SLA, tempo médio, satisfação e volume por setor.', 'Must', 'data.js · indicadores()', 'Unidade: indicadores · E2E: relatório de SLA'],
    ['RF19', 'Exportar a fila em CSV.', 'Could', 'views-secretaria.js · ACT.csv', 'E2E: CSV neutraliza fórmula'],
    ['RF20', 'Registrar trilha de auditoria de todas as ações.', 'Must', 'data.js · log() / registrar()', 'Unidade: auditoria · E2E: trilha de auditoria'],
    ['RF21', 'Editar o próprio nome e e-mail, trocar a senha e excluir a conta.', 'Should', 'auth.js · atualizarConta()', 'E2E: troca de senha · aluno não troca o próprio curso'],
    ['RF22', 'Salvar automaticamente o rascunho da solicitação.', 'Could', 'views-aluno.js · salvarRasc()', 'E2E: rascunho salvo'],
    ['RF23', 'Aprovar ou recusar pedidos de conta de servidor.', 'Must', 'auth.js · gerirConta("aprovar")', 'E2E: administrador aprova servidor · Unidade: primeiro servidor vira administrador'],
    ['RF24', 'Restringir a fila, as ações e os relatórios ao setor do servidor.', 'Must', 'data.js · PODE / visiveis()', 'E2E: servidor de outro setor não vê o chamado · Unidade: servidor só atende o próprio setor'],
    ['RF25', 'Encaminhar um chamado para outro setor trocando o tipo.', 'Should', 'data.js · act("edit")', 'Unidade: encaminhar para outro setor'],
    ['RF26', 'Exportar e restaurar o sistema inteiro (contas, chamados e arquivos) num arquivo de backup.', 'Should', 'backup.js · gerarBackup() / validarBackup()', 'E2E: backup leva banco e arquivos · restaurado em navegador vazio com o anexo íntegro'],
    ['RF27', 'Baixar uma cópia dos próprios dados (LGPD).', 'Should', 'backup.js · meusDados()', 'E2E: aluno baixa os próprios dados, sem senha e sem notas internas'],
    ['RF28', 'Destacar chamados com atualização ainda não vista.', 'Should', 'data.js · naoLido() / marcarVisto()', 'Unidade: novidades · E2E: marcador aparece e some ao abrir'],
    ['RF29', 'Secretaria anexar o documento emitido (declaração, histórico) na resposta ao aluno.', 'Must', 'views-secretaria.js · FORMS["resp-sec"]', 'E2E: aluno recebe o documento anexado pela secretaria'],
    ['RF30', 'Cadastrar dias sem expediente (recesso, feriado transferido).', 'Should', 'views-secretaria.js · FORMS["dia-off"]', 'Unidade: dia cadastrado empurra o prazo']
  ],
  rnf: [
    ['RNF01', 'Usabilidade', 'Interface responsiva de 360 px ao desktop, pensada primeiro para o celular.'],
    ['RNF02', 'Acessibilidade', 'WCAG 2.1 AA: contraste mínimo de 4,5:1, navegação por teclado, foco visível, rótulos e erros associados aos campos.'],
    ['RNF03', 'Segurança', 'Senhas com hash SHA-256 e sal aleatório, escape de toda saída (XSS), proteção contra injeção de fórmula no CSV e bloqueio após 5 tentativas de login.'],
    ['RNF04', 'Portabilidade', 'Roda em qualquer navegador moderno, sem instalação nem servidor.'],
    ['RNF05', 'Persistência', 'Dados no localStorage, arquivos anexados no IndexedDB, sessão separada por aba; backup completo em .json para levar a outro computador.'],
    ['RNF06', 'Desempenho', 'Sem dependências externas em tempo de execução: fontes e bibliotecas hospedadas no próprio site.'],
    ['RNF07', 'Disponibilidade', 'Aplicativo instalável (PWA) que funciona sem internet depois do primeiro acesso.'],
    ['RNF08', 'Manutenibilidade', 'Código em módulos, regras de negócio centralizadas e testes automatizados.'],
    ['RNF09', 'Privacidade (LGPD)', 'O aluno pode excluir a própria conta e baixar os próprios dados; notas internas nunca saem para o aluno.'],
    ['RNF10', 'Integridade', 'Várias abas abertas ao mesmo tempo não perdem mudanças umas das outras (revisão do banco + ressincronização antes de cada ação).']
  ],
  rn: [
    ['RN01', 'Cada tipo de solicitação define o setor responsável, os documentos pedidos e o prazo (SLA) em horas úteis.'],
    ['RN02', 'Prazo = abertura + SLA do tipo × fator da prioridade (Baixa 1,5 · Normal 1 · Alta 0,75 · Urgente 0,5), contado só em dias úteis (RN22).'],
    ['RN03', 'O status segue a máquina de estados; Fechado e Cancelado são estados finais.'],
    ['RN04', 'Em "Aguardando aluno" o prazo fica pausado, e o tempo útil pausado é somado ao prazo.'],
    ['RN05', 'O prazo está "em risco" quando resta menos de 25% dele ou menos de 8 horas.'],
    ['RN06', 'Ao responder um chamado sem responsável, o servidor passa a ser o responsável, e um chamado Aberto vai para Em análise.'],
    ['RN07', 'Quando o aluno responde um chamado em "Aguardando aluno", ele volta para Em análise.'],
    ['RN08', 'Chamado resolvido sem confirmação do aluno em 7 dias é fechado automaticamente.'],
    ['RN09', 'O aluno só pode cancelar chamados com status Aberto.'],
    ['RN10', 'Até 5 anexos por solicitação, de até 10 MB cada.'],
    ['RN11', 'Criar conta de servidor exige o código institucional.'],
    ['RN12', 'Tipos com chamados não podem ser excluídos, apenas desativados.'],
    ['RN13', 'Conta desativada perde o acesso imediatamente.'],
    ['RN14', 'Senha temporária obriga a troca no próximo acesso.'],
    ['RN15', 'O servidor só vê e atende chamados de tipos do seu setor; administradores supervisionam todos os setores. A regra é aplicada no act(), e não só na tela.'],
    ['RN16', 'A primeira conta de servidor é a do administrador; as seguintes ficam pendentes até um administrador aprovar.'],
    ['RN17', 'Ninguém altera o próprio curso, setor, matrícula ou SIAPE: o curso muda pelo Registro Acadêmico, o setor pelo administrador.'],
    ['RN18', 'Contas de alunos são geridas pelo Registro Acadêmico e por administradores; contas de servidores, só por administradores.'],
    ['RN19', 'Manter o catálogo de tipos e excluir chamados são ações exclusivas de administradores.'],
    ['RN20', 'Trocar o tipo de um chamado para outro setor o encaminha; o responsável sai se não for desse setor.'],
    ['RN21', 'O sistema sempre tem um administrador; ninguém gerencia a própria conta pela área de usuários.'],
    ['RN22', 'O prazo não corre em sábados, domingos, feriados nacionais (Portaria MGI nº 11.460/2025), do Amazonas (5/9) e de Manaus (24/10, 8/12, Sexta-feira Santa, Corpus Christi), Carnaval e dias sem expediente cadastrados pelo administrador.'],
    ['RN23', 'Anexo só é aceito se a extensão for permitida e o conteúdo corresponder a ela (assinatura do arquivo): um executável renomeado para .pdf é recusado.'],
    ['RN24', 'Ninguém sobrescreve a mudança de outra aba: cada ação busca a versão mais nova, e uma gravação simultânea é recusada com aviso (controle otimista por revisão).']
  ],
  // [ação, aluno, servidor do setor, Registro Acadêmico, administrador]
  permissoes: [
    ['Abrir, acompanhar, responder e avaliar os próprios pedidos', 'Sim', '—', '—', '—'],
    ['Ver e atender a fila de chamados', '—', 'Só do seu setor', 'Só do seu setor', 'Todos os setores'],
    ['Registrar chamado de balcão', '—', 'Tipos do seu setor', 'Tipos do seu setor', 'Qualquer tipo'],
    ['Encaminhar chamado para outro setor', '—', 'Sim', 'Sim', 'Sim'],
    ['Excluir chamado', '—', 'Não', 'Não', 'Sim'],
    ['Manter tipos de solicitação e prazos', '—', 'Só consulta', 'Só consulta', 'Sim'],
    ['Gerir contas de alunos (curso, acesso, senha)', '—', 'Não', 'Sim', 'Sim'],
    ['Aprovar servidores e definir setor e perfil', '—', 'Não', 'Não', 'Sim'],
    ['Relatórios e auditoria', '—', 'Do seu setor', 'Do seu setor', 'Completos'],
    ['Alterar o próprio curso ou setor', 'Não', 'Não', 'Não', 'Não'],
    ['Abrir e baixar anexos', 'Dos próprios pedidos', 'Do seu setor', 'Do seu setor', 'Todos'],
    ['Cadastrar dias sem expediente', '—', 'Só consulta', 'Só consulta', 'Sim'],
    ['Exportar e restaurar o backup do sistema', '—', 'Não', 'Não', 'Sim'],
    ['Baixar os próprios dados (LGPD)', 'Sim', 'Sim', 'Sim', 'Sim']
  ],

  /* ---------- Fase 2 · UML (Mermaid) ---------- */
  uml: [
    ['Casos de uso', 'Quem faz o quê no sistema.', `flowchart LR
  A(["Aluno"])
  S(["Servidor do setor"])
  R(["Registro Acadêmico"])
  D(["Administrador"])
  T(["Sistema (rotina automática)"])
  subgraph SolicitaIF
    U1([Criar conta e entrar])
    U2([Abrir solicitação])
    U3([Acompanhar chamado])
    U4([Responder e anexar])
    U5([Cancelar solicitação])
    U6([Avaliar ou reabrir])
    U7([Atender a fila])
    U8([Registrar chamado de balcão])
    U9([Manter tipos e SLA])
    U10([Gerenciar usuários])
    U11([Ver relatórios e exportar CSV])
    U12([Fechar resolvidos após 7 dias])
    U13([Aprovar contas de servidor])
    U14([Encaminhar a outro setor])
  end
  A --- U1 & U2 & U3 & U4 & U5 & U6
  S --- U1 & U7 & U8 & U11 & U14
  R --- U10
  D --- U9 & U10 & U13
  R -. é um .-> S
  D -. é um .-> S
  T --- U12`],
    ['Diagrama de classes', 'Entidades guardadas no navegador e seus relacionamentos.', `classDiagram
  direction LR
  class Usuario {
    +id: string
    +papel: aluno ou servidor
    +nome: string
    +email: string
    -sal: string
    -senha: hash SHA-256
    +ativo: boolean
  }
  class Aluno {
    +matricula: string
    +curso: string
  }
  class Servidor {
    +siape: string
    +setor: string
    +admin: boolean
    +pendente: boolean
  }
  class TipoSolicitacao {
    +nome: string
    +depto: string
    +slaH: number
    +docs: string
    +ativo: boolean
  }
  class Chamado {
    +protocolo: string
    +assunto: string
    +prioridade: Prioridade
    +status: Status
    +criadoEm: data
    +prazo: data
    +pausado: ms
    +avaliacao: 1..5
    +act(acao, valor) bool
    +sla() SituacaoPrazo
  }
  class Evento {
    +em: data
    +autor: string
    +tipo: string
    +texto: string
    +interno: boolean
  }
  class Anexo {
    +id: string
    +nome: string
    +tamanho: bytes
    +por: Usuario
    +conteudo: Blob no IndexedDB
  }
  class Calendario {
    +semExpediente(dia) motivo
    +somarUteis(inicio, ms) data
  }
  Usuario <|-- Aluno
  Usuario <|-- Servidor
  Aluno "1" --> "*" Chamado : abre
  Servidor "0..1" --> "*" Chamado : responsável
  TipoSolicitacao "1" --> "*" Chamado : classifica
  Chamado "1" *-- "*" Evento : histórico
  Chamado "1" *-- "*" Anexo
  Chamado ..> Calendario : prazo em dias úteis`],
    ['Máquina de estados do chamado', 'Implementada em data.js (TRANSICOES): o sistema recusa qualquer mudança fora deste fluxo.', `stateDiagram-v2
  direction LR
  state "Em análise" as Analise
  state "Aguardando aluno" as Aguardando
  [*] --> Aberto : aluno envia / balcão
  Aberto --> Analise : triagem
  Aberto --> Aguardando : pede documento
  Analise --> Aguardando : pede documento (SLA pausa)
  Aguardando --> Analise : aluno responde (SLA retoma)
  Aberto --> Resolvido
  Analise --> Resolvido
  Aguardando --> Resolvido
  Resolvido --> Analise : aluno reabre
  Resolvido --> Fechado : aluno confirma / 7 dias
  Aberto --> Cancelado : aluno cancela
  Analise --> Cancelado
  Aguardando --> Cancelado
  Fechado --> [*]
  Cancelado --> [*]`],
    ['Sequência: abrir e atender uma solicitação', 'Duas abas do navegador conversando pelo localStorage.', `sequenceDiagram
  autonumber
  actor Aluno
  participant P as Portal do aluno
  participant D as data.js
  participant L as localStorage
  participant F as Fila da secretaria (outra aba)
  actor Servidor
  Aluno->>P: preenche tipo, assunto e anexos
  P->>D: novoChamado()
  D->>D: gera protocolo e calcula prazo (RN02)
  D->>L: salvar()
  L-->>F: evento "storage"
  F->>F: atualiza a fila sem recarregar
  Servidor->>F: assume e pede documento
  F->>D: act("st", "Aguardando aluno")
  D->>D: pausa o SLA (RN04)
  D->>L: salvar()
  L-->>P: evento "storage"
  P-->>Aluno: aviso "a secretaria aguarda você"`],
    ['Arquitetura em camadas', 'Scripts carregados em ordem; cada camada só usa as anteriores.', `flowchart TB
  H[index.html] --> C[core.js<br/>DOM, storage, SHA-256]
  C --> D[data.js<br/>modelo, SLA, estados, auditoria]
  D --> A[auth.js<br/>cadastro, login, sessão]
  A --> U[ui.js<br/>componentes e layouts]
  U --> V1[views-public.js]
  U --> V2[views-aluno.js]
  U --> V3[views-secretaria.js]
  U --> V4[docs.js]
  V1 & V2 & V3 & V4 --> M[main.js<br/>roteador e eventos]
  D <-.-> LS[(localStorage)]
  A <-.-> SS[(sessionStorage)]`]
  ],

  /* ---------- decisões de arquitetura (ADR) ---------- */
  adr: [
    ['SPA em JavaScript puro, sem framework', 'O desafio pede um MVP em 40 horas e a banca precisa abrir sem instalar nada. Sem build, o código roda direto no GitHub Pages e é fácil de ler na avaliação.'],
    ['Scripts clássicos em vez de ES modules', 'ES modules não funcionam ao abrir o index.html direto do disco (file://). Com scripts em ordem fixa, o site roda de qualquer jeito.'],
    ['Rotas por hash (#aluno, #secretaria…)', 'Funcionam em hospedagem estática sem configurar o servidor e permitem voltar e avançar no navegador.'],
    ['localStorage para dados e sessionStorage para a sessão', 'Os dados persistem entre visitas, e cada aba tem o seu login: o professor testa aluno e secretaria ao mesmo tempo.'],
    ['SHA-256 implementado em JS', 'crypto.subtle não existe em file:// e é assíncrono. A versão própria é síncrona e é verificada nos testes de unidade com os vetores oficiais.'],
    ['Um único ponto de alteração (act)', 'Toda mudança de chamado passa por act(), que valida a máquina de estados e grava a auditoria. Não há como mudar status "por fora".'],
    ['Arquivos no IndexedDB, dados no localStorage', 'O localStorage tem cerca de 5 MB e só guarda texto: um PDF de 3 MB acabaria com o espaço. O IndexedDB é o banco transacional embutido no navegador, guarda arquivos binários e é compartilhado entre as abas. O banco principal continua no localStorage porque é síncrono e avisa as outras abas a cada mudança.'],
    ['Sem servidor próprio nesta fase', 'Um back-end de verdade exige hospedagem com disco persistente. No plano gratuito do Render, por exemplo, o servidor dorme após 15 minutos sem acesso e os arquivos gravados nele se perdem; disco persistente só existe nos planos pagos. Para a banca, abrir um link e testar sem instalar nada vale mais. A migração está preparada: as regras (data.js) não dependem da tela, já rodam fora do navegador nos testes de unidade e podem rodar num servidor Node com SQLite embutido, sem Postgres nem Supabase.'],
    ['Controle otimista de concorrência', 'Cada gravação aumenta um número de revisão. Antes de agir, a aba confere se outra gravou depois dela e recarrega; se duas gravam no mesmo instante, a segunda é recusada com aviso em vez de apagar a primeira (last-write-wins silencioso).']
  ],

  /* ---------- Fase 4 · Pitch ---------- */
  pitch: [
    ['0:00', 'Gancho', 'Quantas aulas você já perdeu na fila da secretaria para pedir uma simples declaração?'],
    ['0:30', 'Problema', 'Burocracia, filas físicas, documentos perdidos e nenhum prazo conhecido. O aluno não sabe se o pedido foi visto; a secretaria não sabe o que está atrasado.'],
    ['1:15', 'Solução', 'SolicitaIF: cada pedido vira um chamado com protocolo, responsável e prazo. Portal para o aluno, painel para a secretaria.'],
    ['1:45', 'Demonstração ao vivo', 'Duas abas: o aluno abre um pedido, a fila da secretaria atualiza sozinha, a secretaria pede um documento (o prazo pausa), o aluno responde, o pedido é resolvido e avaliado.'],
    ['3:45', 'Engenharia', 'Requisitos rastreados até o código e aos testes, máquina de estados validada, auditoria completa, acessibilidade WCAG AA, testes automatizados e app que funciona offline.'],
    ['4:30', 'Próximos passos', 'API e banco de dados, login institucional, notificações por e-mail e integração com o sistema acadêmico.'],
    ['4:50', 'Fechamento', 'Menos fila, mais transparência e prazos cumpridos. Obrigado!']
  ],
  perguntas: [
    ['Os dados são seguros?', 'No protótipo, as senhas não ficam em texto (hash com sal) e toda saída é escapada. Por ser client-side, a sessão pode ser manipulada por quem tem acesso ao navegador; em produção a autenticação vai para o servidor com HTTPS e bcrypt.'],
    ['Por que não usar um framework?', 'Para entregar em 40 horas um MVP que roda sem instalação e cujo código a banca consegue ler. A arquitetura em camadas permite migrar depois.'],
    ['E se o aluno não responder?', 'O prazo da secretaria fica pausado (RN04). Se o pedido estiver resolvido e o aluno não confirmar, ele fecha sozinho em 7 dias (RN08).'],
    ['Como isso escala para o campus todo?', 'O modelo de dados e as regras já estão separados da interface; trocar o localStorage por uma API é a próxima etapa.'],
    ['Um servidor pode mexer em chamado de outro setor?', 'Não. Cada servidor só vê e atende os chamados do próprio setor, e a regra é aplicada no ponto único de alteração (act), não só escondendo botões. Setor e curso não podem ser trocados pelo próprio usuário: o administrador define o setor e o Registro Acadêmico, o curso. Novos servidores só entram depois de aprovados.'],
    ['Como vocês sabem que funciona?', 'Testes de unidade das regras de negócio e um teste de ponta a ponta que simula aluno e secretaria em duas abas, em computador, celular e modo escuro.']
  ]
};

/* ---------------- página #projeto ---------------- */
let abaDoc = 'visao';
V.projeto = () => {
  const tab = (k, l) => `<button type="button" data-act="aba-doc" data-v="${k}" aria-pressed="${abaDoc === k}">${l}</button>`;
  const tbl = (cab, linhas) => `<div class="card" style="overflow:hidden"><table class="tbl stack"><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map((v, i) => `<td data-l="${esc(cab[i])}" ${i === 0 ? 'class="first nowrap"' : ''}>${i === 0 ? `<b>${esc(v)}</b>` : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const lista = l => `<ul class="doc-list">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const painel = {
    visao: `<div class="doc-grid">
      <section class="card card-b"><h2>Problema</h2><p>${esc(DOC.problema)}</p><h2>Proposta de valor</h2><p style="margin:0">${esc(DOC.proposta)}</p></section>
      <section class="card card-b"><h2>Stakeholders</h2><dl class="facts">${DOC.stakeholders.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>
      <section class="card card-b"><h2>Personas</h2><dl class="facts">${DOC.personas.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>
      <section class="card card-b"><h2>Hipóteses a validar</h2>${lista(DOC.hipoteses)}<h2 style="margin-top:18px">Como validar</h2>${lista(DOC.validacao)}</section>
      <section class="card card-b"><h2>Roteiro de entrevista</h2><ol class="doc-list">${DOC.roteiroEntrevista.map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>
      <section class="card card-b"><h2>Riscos e mitigação</h2><dl class="facts">${DOC.riscos.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>
      <section class="card card-b"><h2>Equipe</h2><ul class="equipe">${DOC.equipe.map(n => `<li>${avatar({ nome: n }, 40)}<span>${esc(n)}</span></li>`).join('')}</ul></section></div>`,
    requisitos: `<h2 class="doc-h">Requisitos funcionais <span class="tagx">${DOC.rf.length}</span></h2>
      <p class="mut small">Prioridade MoSCoW. A coluna "Teste" mostra como cada requisito é verificado (matriz de rastreabilidade).</p>
      ${tbl(['ID', 'Requisito', 'Prioridade', 'Onde está', 'Teste'], DOC.rf)}
      <h2 class="doc-h">Requisitos não funcionais</h2>${tbl(['ID', 'Categoria', 'Descrição'], DOC.rnf)}
      <h2 class="doc-h">Regras de negócio</h2>${tbl(['ID', 'Regra'], DOC.rn)}
      <h2 class="doc-h">Matriz de permissões</h2><p class="mut small">Quem pode fazer o quê. Aplicada em data.js (PODE) e auth.js (gerirConta).</p>${tbl(['Ação', 'Aluno', 'Servidor do setor', 'Registro Acadêmico', 'Administrador'], DOC.permissoes)}`,
    uml: `<div class="doc-uml">${DOC.uml.map(([t, d, code], i) => `<section class="card card-b"><h2>${esc(t)}</h2><p class="mut small">${esc(d)}</p>
      <div class="mermaid-box" id="uml-${i}"><pre class="mermaid">${esc(code)}</pre></div></section>`).join('')}</div>`,
    arquitetura: `<h2 class="doc-h">Decisões de arquitetura</h2><div class="doc-grid">${DOC.adr.map(([t, d], i) => `<section class="card card-b"><span class="tagx">ADR ${String(i + 1).padStart(2, '0')}</span><h2 style="margin-top:10px">${esc(t)}</h2><p class="mut" style="margin:0">${esc(d)}</p></section>`).join('')}</div>
      <h2 class="doc-h">Qualidade</h2><div class="doc-grid">
      <section class="card card-b"><h2>Testes automatizados</h2><ul class="doc-list"><li><b>Unidade</b> (node:test): SHA-256 com vetores oficiais, prazos, pausa do SLA, máquina de estados, cadastro e login.</li><li><b>Ponta a ponta</b> (Playwright): aluno e secretaria em duas abas, em computador, celular e modo escuro.</li></ul><p class="small mut" style="margin:0">Como rodar: veja o README do repositório.</p></section>
      <section class="card card-b"><h2>Acessibilidade</h2><ul class="doc-list"><li>Contraste verificado de 4,5:1 ou mais (WCAG AA).</li><li>Tudo funciona pelo teclado; janelas prendem o foco e fecham com Esc.</li><li>Erros ligados aos campos (aria-invalid e aria-describedby).</li><li>Respeita "reduzir movimento" do sistema.</li></ul></section>
      <section class="card card-b"><h2>Segurança</h2><ul class="doc-list"><li>Senhas com hash SHA-256 e sal criptográfico.</li><li>Escape de todo texto exibido (sem XSS).</li><li>CSV protegido contra injeção de fórmula.</li><li>Bloqueio de 30 s após 5 tentativas de login.</li></ul></section></div>`,
    pitch: `<div class="doc-grid two">
      <section class="card card-b"><h2>Roteiro do pitch (5 minutos)</h2><ol class="pitch">${DOC.pitch.map(([t, a, b]) => `<li><span class="proto">${t}</span><div><b>${esc(a)}</b><p class="mut" style="margin:2px 0 0">${esc(b)}</p></div></li>`).join('')}</ol></section>
      <section class="card card-b"><h2>Perguntas prováveis da banca</h2><dl class="facts">${DOC.perguntas.map(([q, r]) => `<div><dt style="font-size:14px;color:var(--ink)">${esc(q)}</dt><dd class="mut">${esc(r)}</dd></div>`).join('')}</dl></section></div>`
  };
  return publicShell(`<section class="band"><div class="wrap">
    <div class="sec-head"><span class="eyebrow">Documentação do projeto</span><h1 class="h2">Do problema ao pitch</h1>
      <p>Os entregáveis das quatro fases do roadmap. Tudo também está na pasta <b>docs/</b> do repositório.</p></div>
    <div class="seg doc-tabs" role="group" aria-label="Seções da documentação">${tab('visao', 'Fase 1 · Visão')}${tab('requisitos', 'Fase 2 · Requisitos')}${tab('uml', 'Fase 2 · UML')}${tab('arquitetura', 'Fase 3 · Arquitetura')}${tab('pitch', 'Fase 4 · Pitch')}</div>
    <div id="doc-painel">${painel[abaDoc]}</div>
  </div></section>`);
};
ACT['aba-doc'] = b => { abaDoc = b.dataset.v; render(); };
ACT['ir-doc'] = b => { abaDoc = b.dataset.v; go('projeto'); };

/* Mermaid (vendor/mermaid.min.js, ~3,5 MB) só é carregado quando a aba de UML abre. */
let mermaidPronto = null;
function desenharUML() {
  if (!$('.mermaid')) return;
  mermaidPronto = mermaidPronto || new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'vendor/mermaid.min.js'; s.onload = res; s.onerror = rej;
    document.head.append(s);
  });
  $$('.mermaid-box').forEach(b => b.classList.add('carregando'));
  mermaidPronto.then(() => {
    const escuro = matchMedia('(prefers-color-scheme: dark)').matches && document.documentElement.dataset.theme !== 'light' || document.documentElement.dataset.theme === 'dark';
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: escuro ? 'dark' : 'base', fontFamily: 'Jakarta, system-ui, sans-serif',
      themeVariables: escuro ? {} : { primaryColor: '#edf7ef', primaryBorderColor: '#2f9e41', primaryTextColor: '#0f1c15', lineColor: '#5d6d64', secondaryColor: '#f2f5f3', tertiaryColor: '#ffffff' } });
    return mermaid.run({ querySelector: '.mermaid' });
  }).catch(() => {
    $$('.mermaid-box').forEach(b => { b.insertAdjacentHTML('afterbegin', '<p class="small mut">Não foi possível desenhar o diagrama; abaixo está o código-fonte em Mermaid.</p>'); });
  }).finally(() => $$('.mermaid-box').forEach(b => b.classList.remove('carregando')));
}
