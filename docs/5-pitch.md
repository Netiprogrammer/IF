<!-- Arquivo gerado por tools/gerar-docs.js a partir de js/docs.js. Edite a fonte, não este arquivo. -->

# Fase 4 · Go-to-market (pitch)

## Roteiro de 5 minutos
| Tempo | Parte | O que dizer ou mostrar |
| --- | --- | --- |
| 0:00 | Gancho | Quantas aulas você já perdeu na fila da secretaria para pedir uma simples declaração? |
| 0:30 | Problema | Burocracia, filas físicas, documentos perdidos e nenhum prazo conhecido. O aluno não sabe se o pedido foi visto; a secretaria não sabe o que está atrasado. |
| 1:15 | Solução | SolicitaIF: cada pedido vira um chamado com protocolo, responsável e prazo. Portal para o aluno, painel para a secretaria. |
| 1:45 | Demonstração ao vivo | Duas abas: o aluno abre um pedido, a fila da secretaria atualiza sozinha, a secretaria pede um documento (o prazo pausa), o aluno responde, o pedido é resolvido e avaliado. |
| 3:45 | Engenharia | Requisitos rastreados até o código e aos testes, máquina de estados validada, auditoria completa, acessibilidade WCAG AA, testes automatizados e app que funciona offline. |
| 4:30 | Próximos passos | API e banco de dados, login institucional, notificações por e-mail e integração com o sistema acadêmico. |
| 4:50 | Fechamento | Menos fila, mais transparência e prazos cumpridos. Obrigado! |

## Perguntas prováveis da banca
**Os dados são seguros?**  
No protótipo, as senhas não ficam em texto (hash com sal) e toda saída é escapada. Por ser client-side, a sessão pode ser manipulada por quem tem acesso ao navegador; em produção a autenticação vai para o servidor com HTTPS e bcrypt.

**Por que não usar um framework?**  
Para entregar em 40 horas um MVP que roda sem instalação e cujo código a banca consegue ler. A arquitetura em camadas permite migrar depois.

**E se o aluno não responder?**  
O prazo da secretaria fica pausado (RN04). Se o pedido estiver resolvido e o aluno não confirmar, ele fecha sozinho em 7 dias (RN08).

**Como isso escala para o campus todo?**  
O modelo de dados e as regras já estão separados da interface; trocar o localStorage por uma API é a próxima etapa.

**Um servidor pode mexer em chamado de outro setor?**  
Não. Cada servidor só vê e atende os chamados do próprio setor, e a regra é aplicada no ponto único de alteração (act), não só escondendo botões. Setor e curso não podem ser trocados pelo próprio usuário: o administrador define o setor e o Registro Acadêmico, o curso. Novos servidores só entram depois de aprovados.

**Como vocês sabem que funciona?**  
Testes de unidade das regras de negócio e um teste de ponta a ponta que simula aluno e secretaria em duas abas, em computador, celular e modo escuro.
