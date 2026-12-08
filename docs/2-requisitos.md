<!-- Arquivo gerado por tools/gerar-docs.js a partir de js/docs.js. Edite a fonte, não este arquivo. -->

# Fase 2 · Requisitos

Prioridade no método MoSCoW (Must, Should, Could). As colunas "Onde está" e "Teste" formam a matriz de rastreabilidade: cada requisito aponta para o código que o implementa e para o teste que o verifica.

## Requisitos funcionais
| ID | Requisito | Prioridade | Onde está | Teste |
| --- | --- | --- | --- | --- |
| RF01 | Cadastrar conta de aluno (nome, e-mail, matrícula, curso e senha). | Must | auth.js · cadastrar() | E2E: cadastro de aluno · Unidade: cadastro valida campos |
| RF02 | Cadastrar conta de servidor com SIAPE, setor e código institucional. | Must | auth.js · cadastrar() | E2E: código institucional errado barrado |
| RF03 | Entrar com e-mail, matrícula ou SIAPE e senha. | Must | auth.js · entrar() | E2E: login por matrícula e senha temporária · Unidade: login |
| RF04 | Sair do sistema e, opcionalmente, manter-se conectado. | Should | auth.js · iniciarSessao() | E2E: sessão mantida ao recarregar |
| RF05 | Abrir solicitação escolhendo tipo, assunto, descrição e anexos (PDF, JPG, PNG, DOC, DOCX), guardados de verdade no navegador. | Must | views-aluno.js · FORMS.nova · arquivos.js · guardarAnexo() | E2E: chamado criado · anexo guardado · .exe renomeado recusado · aluno baixa o próprio anexo |
| RF06 | Gerar protocolo único e prazo previsto no momento do envio. | Must | data.js · novoChamado() | Unidade: protocolo sequencial e prazo |
| RF07 | Acompanhar status, prazo e histórico de cada chamado. | Must | views-aluno.js · viewChamado() | E2E: aviso ao aluno |
| RF08 | Trocar mensagens e anexos entre aluno e secretaria. | Must | data.js · act("msg" \| "anexo") | E2E: aluno responde e volta para análise |
| RF09 | Cancelar solicitação antes da triagem. | Should | views-aluno.js · ACT.cancelar | Unidade: aluno só cancela chamado Aberto |
| RF10 | Confirmar a resolução e avaliar o atendimento de 1 a 5, ou reabrir. | Should | views-aluno.js · ACT.confirmar | E2E: fechado e avaliado |
| RF11 | Listar a fila com busca, filtros (status, prioridade, setor, tipo, responsável) e ordenação. | Must | views-secretaria.js · filtrar() | E2E: filtros e busca · fila atualiza sozinha |
| RF12 | Atribuir responsável e alterar prioridade e status. | Must | data.js · act() | E2E: aguardando aluno · só transições válidas |
| RF13 | Registrar notas internas que o aluno não vê. | Should | data.js · act("nota") | E2E: estado final só aceita nota |
| RF14 | Registrar chamado de balcão em nome de um aluno. | Should | views-secretaria.js · formChamado() | E2E: balcão na fila |
| RF15 | Editar e excluir chamados. | Must | views-secretaria.js · ACT.editar / excluir | E2E: editar chamado · excluir chamado |
| RF16 | Manter tipos de solicitação (criar, editar, desativar, excluir) com setor, documentos e prazo. | Must | views-secretaria.js · formTipo() | E2E: tipo criado |
| RF17 | Gerenciar contas conforme o perfil: desativar, reativar, redefinir senha, mudar curso (aluno) ou setor e perfil (servidor). | Should | auth.js · gerirConta() | E2E: conta desativada derruba sessão · Unidade: gestão de contas respeita o perfil |
| RF18 | Exibir indicadores e relatórios de SLA, tempo médio, satisfação e volume por setor. | Must | data.js · indicadores() | Unidade: indicadores · E2E: relatório de SLA |
| RF19 | Exportar a fila em CSV. | Could | views-secretaria.js · ACT.csv | E2E: CSV neutraliza fórmula |
| RF20 | Registrar trilha de auditoria de todas as ações. | Must | data.js · log() / registrar() | Unidade: auditoria · E2E: trilha de auditoria |
| RF21 | Editar o próprio nome e e-mail, trocar a senha e excluir a conta. | Should | auth.js · atualizarConta() | E2E: troca de senha · aluno não troca o próprio curso |
| RF22 | Salvar automaticamente o rascunho da solicitação. | Could | views-aluno.js · salvarRasc() | E2E: rascunho salvo |
| RF23 | Aprovar ou recusar pedidos de conta de servidor. | Must | auth.js · gerirConta("aprovar") | E2E: administrador aprova servidor · Unidade: primeiro servidor vira administrador |
| RF24 | Restringir a fila, as ações e os relatórios ao setor do servidor. | Must | data.js · PODE / visiveis() | E2E: servidor de outro setor não vê o chamado · Unidade: servidor só atende o próprio setor |
| RF25 | Encaminhar um chamado para outro setor trocando o tipo. | Should | data.js · act("edit") | Unidade: encaminhar para outro setor |
| RF26 | Exportar e restaurar o sistema inteiro (contas, chamados e arquivos) num arquivo de backup. | Should | backup.js · gerarBackup() / validarBackup() | E2E: backup leva banco e arquivos · restaurado em navegador vazio com o anexo íntegro |
| RF27 | Baixar uma cópia dos próprios dados (LGPD). | Should | backup.js · meusDados() | E2E: aluno baixa os próprios dados, sem senha e sem notas internas |
| RF28 | Destacar chamados com atualização ainda não vista. | Should | data.js · naoLido() / marcarVisto() | Unidade: novidades · E2E: marcador aparece e some ao abrir |
| RF29 | Secretaria anexar o documento emitido (declaração, histórico) na resposta ao aluno. | Must | views-secretaria.js · FORMS["resp-sec"] | E2E: aluno recebe o documento anexado pela secretaria |
| RF30 | Cadastrar dias sem expediente (recesso, feriado transferido). | Should | views-secretaria.js · FORMS["dia-off"] | Unidade: dia cadastrado empurra o prazo |

## Requisitos não funcionais
| ID | Categoria | Descrição |
| --- | --- | --- |
| RNF01 | Usabilidade | Interface responsiva de 360 px ao desktop, pensada primeiro para o celular. |
| RNF02 | Acessibilidade | WCAG 2.1 AA: contraste mínimo de 4,5:1, navegação por teclado, foco visível, rótulos e erros associados aos campos. |
| RNF03 | Segurança | Senhas com hash SHA-256 e sal aleatório, escape de toda saída (XSS), proteção contra injeção de fórmula no CSV e bloqueio após 5 tentativas de login. |
| RNF04 | Portabilidade | Roda em qualquer navegador moderno, sem instalação nem servidor. |
| RNF05 | Persistência | Dados no localStorage, arquivos anexados no IndexedDB, sessão separada por aba; backup completo em .json para levar a outro computador. |
| RNF06 | Desempenho | Sem dependências externas em tempo de execução: fontes e bibliotecas hospedadas no próprio site. |
| RNF07 | Disponibilidade | Aplicativo instalável (PWA) que funciona sem internet depois do primeiro acesso. |
| RNF08 | Manutenibilidade | Código em módulos, regras de negócio centralizadas e testes automatizados. |
| RNF09 | Privacidade (LGPD) | O aluno pode excluir a própria conta e baixar os próprios dados; notas internas nunca saem para o aluno. |
| RNF10 | Integridade | Várias abas abertas ao mesmo tempo não perdem mudanças umas das outras (revisão do banco + ressincronização antes de cada ação). |

## Regras de negócio
| ID | Regra |
| --- | --- |
| RN01 | Cada tipo de solicitação define o setor responsável, os documentos pedidos e o prazo (SLA) em horas úteis. |
| RN02 | Prazo = abertura + SLA do tipo × fator da prioridade (Baixa 1,5 · Normal 1 · Alta 0,75 · Urgente 0,5), contado só em dias úteis (RN22). |
| RN03 | O status segue a máquina de estados; Fechado e Cancelado são estados finais. |
| RN04 | Em "Aguardando aluno" o prazo fica pausado, e o tempo útil pausado é somado ao prazo. |
| RN05 | O prazo está "em risco" quando resta menos de 25% dele ou menos de 8 horas. |
| RN06 | Ao responder um chamado sem responsável, o servidor passa a ser o responsável, e um chamado Aberto vai para Em análise. |
| RN07 | Quando o aluno responde um chamado em "Aguardando aluno", ele volta para Em análise. |
| RN08 | Chamado resolvido sem confirmação do aluno em 7 dias é fechado automaticamente. |
| RN09 | O aluno só pode cancelar chamados com status Aberto. |
| RN10 | Até 5 anexos por solicitação, de até 10 MB cada. |
| RN11 | Criar conta de servidor exige o código institucional. |
| RN12 | Tipos com chamados não podem ser excluídos, apenas desativados. |
| RN13 | Conta desativada perde o acesso imediatamente. |
| RN14 | Senha temporária obriga a troca no próximo acesso. |
| RN15 | O servidor só vê e atende chamados de tipos do seu setor; administradores supervisionam todos os setores. A regra é aplicada no act(), e não só na tela. |
| RN16 | A primeira conta de servidor é a do administrador; as seguintes ficam pendentes até um administrador aprovar. |
| RN17 | Ninguém altera o próprio curso, setor, matrícula ou SIAPE: o curso muda pelo Registro Acadêmico, o setor pelo administrador. |
| RN18 | Contas de alunos são geridas pelo Registro Acadêmico e por administradores; contas de servidores, só por administradores. |
| RN19 | Manter o catálogo de tipos e excluir chamados são ações exclusivas de administradores. |
| RN20 | Trocar o tipo de um chamado para outro setor o encaminha; o responsável sai se não for desse setor. |
| RN21 | O sistema sempre tem um administrador; ninguém gerencia a própria conta pela área de usuários. |
| RN22 | O prazo não corre em sábados, domingos, feriados nacionais (Portaria MGI nº 11.460/2025), do Amazonas (5/9) e de Manaus (24/10, 8/12, Sexta-feira Santa, Corpus Christi), Carnaval e dias sem expediente cadastrados pelo administrador. |
| RN23 | Anexo só é aceito se a extensão for permitida e o conteúdo corresponder a ela (assinatura do arquivo): um executável renomeado para .pdf é recusado. |
| RN24 | Ninguém sobrescreve a mudança de outra aba: cada ação busca a versão mais nova, e uma gravação simultânea é recusada com aviso (controle otimista por revisão). |

## Matriz de permissões
Quem pode fazer o quê. Aplicada em `data.js` (PODE) e `auth.js` (gerirConta).

| Ação | Aluno | Servidor do setor | Registro Acadêmico | Administrador |
| --- | --- | --- | --- | --- |
| Abrir, acompanhar, responder e avaliar os próprios pedidos | Sim | — | — | — |
| Ver e atender a fila de chamados | — | Só do seu setor | Só do seu setor | Todos os setores |
| Registrar chamado de balcão | — | Tipos do seu setor | Tipos do seu setor | Qualquer tipo |
| Encaminhar chamado para outro setor | — | Sim | Sim | Sim |
| Excluir chamado | — | Não | Não | Sim |
| Manter tipos de solicitação e prazos | — | Só consulta | Só consulta | Sim |
| Gerir contas de alunos (curso, acesso, senha) | — | Não | Sim | Sim |
| Aprovar servidores e definir setor e perfil | — | Não | Não | Sim |
| Relatórios e auditoria | — | Do seu setor | Do seu setor | Completos |
| Alterar o próprio curso ou setor | Não | Não | Não | Não |
| Abrir e baixar anexos | Dos próprios pedidos | Do seu setor | Do seu setor | Todos |
| Cadastrar dias sem expediente | — | Só consulta | Só consulta | Sim |
| Exportar e restaurar o backup do sistema | — | Não | Não | Sim |
| Baixar os próprios dados (LGPD) | Sim | Sim | Sim | Sim |
