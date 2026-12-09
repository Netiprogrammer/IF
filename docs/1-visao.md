<!-- Arquivo gerado por tools/gerar-docs.js a partir de js/docs.js. Edite a fonte, não este arquivo. -->

# Fase 1 · Ideação e validação (viabilidade)

## Problema
Na secretaria acadêmica do campus, pedidos como declarações, históricos, revisões de nota e trancamentos dependem de atendimento presencial, formulários em papel e controle manual. Isso gera filas, perda de documentos entre setores, falta de prazo conhecido e insatisfação dos alunos.

## Proposta de valor
Um sistema web de autoatendimento em que cada pedido vira um chamado com protocolo, responsável e prazo (SLA), acompanhado pelo aluno em tempo real e gerido pela secretaria em um painel com indicadores.

## Stakeholders
| Stakeholder | Interesse |
| --- | --- |
| Alunos | Abrem e acompanham pedidos; querem rapidez, transparência e não perder aula na fila. |
| Secretaria Acadêmica | Atende e resolve; precisa organizar a fila, priorizar e cumprir prazos. |
| Coordenações e setores | Recebem pedidos da sua área (curso, estágio, assistência, TI). |
| Direção do campus | Acompanha indicadores de atendimento e satisfação. |

## Personas
- **Aluna trabalhadora:** Cursa Engenharia de Software à noite e trabalha de dia. Não consegue ir ao balcão no horário de atendimento e precisa de uma declaração para o estágio até sexta.
- **Servidora do Registro Acadêmico:** Atende dezenas de pedidos por dia por balcão, e-mail e telefone. Controla tudo em planilha e não sabe quais pedidos estão atrasados.
- **Coordenador de curso:** Recebe pedidos de revisão e aproveitamento repassados em papel e perde o histórico do que já foi decidido.

## Hipóteses a validar
- Os alunos preferem abrir pedidos pelo celular a ir ao balcão.
- Mostrar o prazo no momento do envio reduz as perguntas "e o meu pedido?".
- Um painel com prazos vencidos e em risco ajuda a secretaria a priorizar.
- Pausar o prazo enquanto se espera o aluno torna o indicador de SLA justo para a equipe.

## Como validar
- Entrevistar alunos e servidores com o roteiro abaixo e registrar as respostas.
- Testar o protótipo com usuários reais (teste de usabilidade com 5 tarefas).
- Medir: tempo para abrir um pedido, taxa de erros no formulário e nota de satisfação.

## Roteiro de entrevista
1. Que tipo de pedido você mais faz (ou mais atende) na secretaria?
2. Como você faz esse pedido hoje e quanto tempo leva?
3. O que mais incomoda no processo atual?
4. Você já perdeu um documento ou um prazo por causa do processo? Conte como foi.
5. O que faria você confiar em um sistema on-line para esse pedido?

## Riscos e mitigação
| Risco | Mitigação |
| --- | --- |
| Dados ficam só no navegador | Protótipo assumidamente client-side. Mitigação: backup completo em .json (leva tudo para outro computador) e regras isoladas em data.js, prontas para rodar num servidor. |
| Autorização no navegador pode ser burlada | Quem abre o DevTools consegue editar os próprios dados. Aceitável num MVP de demonstração; em produção, as mesmas regras (PODE, act) rodam no servidor. |
| Resistência da equipe a mudar de processo | Chamado de balcão no mesmo sistema: o atendimento presencial continua, mas registrado. |
| Integração com o sistema acadêmico oficial | Fora do escopo do MVP; prevista como próxima etapa via API. |

## Equipe
- Allan Asafe
- Fernanda Bruce
- Jairo Lima
- João Araújo Mendonça Neto
- João Lucas
- Matheus Souza
