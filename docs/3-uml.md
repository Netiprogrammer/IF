<!-- Arquivo gerado por tools/gerar-docs.js a partir de js/docs.js. Edite a fonte, não este arquivo. -->

# Fase 2 · Diagramas UML

Os diagramas estão em Mermaid: o GitHub os desenha direto nesta página, e o site os mostra na aba "Fase 2 · UML" da documentação.

## Casos de uso

Quem faz o quê no sistema.

```mermaid
flowchart LR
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
  T --- U12
```

## Diagrama de classes

Entidades guardadas no navegador e seus relacionamentos.

```mermaid
classDiagram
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
  Chamado ..> Calendario : prazo em dias úteis
```

## Máquina de estados do chamado

Implementada em data.js (TRANSICOES): o sistema recusa qualquer mudança fora deste fluxo.

```mermaid
stateDiagram-v2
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
  Cancelado --> [*]
```

## Sequência: abrir e atender uma solicitação

Duas abas do navegador conversando pelo localStorage.

```mermaid
sequenceDiagram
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
  P-->>Aluno: aviso "a secretaria aguarda você"
```

## Arquitetura em camadas

Scripts carregados em ordem; cada camada só usa as anteriores.

```mermaid
flowchart TB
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
  A <-.-> SS[(sessionStorage)]
```
