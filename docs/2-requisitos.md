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
| RF05 | Abrir solicitação escolhendo tipo, assunto, descrição e anexos. | Must | views-aluno.js · FORMS.nova | E2E: chamado criado |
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
| RF17 | Gerenciar usuários: desativar, reativar e redefinir senha. | Should | views-secretaria.js · V.usuarios | E2E: conta desativada derruba sessão |
| RF18 | Exibir indicadores e relatórios de SLA, tempo médio, satisfação e volume por setor. | Must | data.js · indicadores() | Unidade: indicadores · E2E: relatório de SLA |
| RF19 | Exportar a fila em CSV. | Could | views-secretaria.js · ACT.csv | E2E: CSV neutraliza fórmula |
| RF20 | Registrar trilha de auditoria de todas as ações. | Must | data.js · log() / registrar() | Unidade: auditoria · E2E: trilha de auditoria |
| RF21 | Editar os próprios dados, trocar a senha e excluir a conta. | Should | auth.js · atualizarConta() | E2E: troca de senha |
| RF22 | Salvar automaticamente o rascunho da solicitação. | Could | views-aluno.js · salvarRasc() | E2E: rascunho salvo |

## Requisitos não funcionais
| ID | Categoria | Descrição |
| --- | --- | --- |
| RNF01 | Usabilidade | Interface responsiva de 360 px ao desktop, pensada primeiro para o celular. |
| RNF02 | Acessibilidade | WCAG 2.1 AA: contraste mínimo de 4,5:1, navegação por teclado, foco visível, rótulos e erros associados aos campos. |
| RNF03 | Segurança | Senhas com hash SHA-256 e sal aleatório, escape de toda saída (XSS), proteção contra injeção de fórmula no CSV e bloqueio após 5 tentativas de login. |
| RNF04 | Portabilidade | Roda em qualquer navegador moderno, sem instalação nem servidor. |
| RNF05 | Persistência | Dados no localStorage do navegador; sessão separada por aba. |
| RNF06 | Desempenho | Sem dependências externas em tempo de execução: fontes e bibliotecas hospedadas no próprio site. |
| RNF07 | Disponibilidade | Aplicativo instalável (PWA) que funciona sem internet depois do primeiro acesso. |
| RNF08 | Manutenibilidade | Código em módulos, regras de negócio centralizadas e testes automatizados. |
| RNF09 | Privacidade (LGPD) | O aluno pode excluir a própria conta; os chamados ficam no histórico sem os dados pessoais. |

## Regras de negócio
| ID | Regra |
| --- | --- |
| RN01 | Cada tipo de solicitação define o setor responsável, os documentos pedidos e o prazo (SLA) em horas. |
| RN02 | Prazo = abertura + SLA do tipo × fator da prioridade (Baixa 1,5 · Normal 1 · Alta 0,75 · Urgente 0,5). |
| RN03 | O status segue a máquina de estados; Fechado e Cancelado são estados finais. |
| RN04 | Em "Aguardando aluno" o prazo fica pausado, e o tempo pausado é somado ao prazo. |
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
