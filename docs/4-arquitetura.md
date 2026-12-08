<!-- Arquivo gerado por tools/gerar-docs.js a partir de js/docs.js. Edite a fonte, não este arquivo. -->

# Fase 3 · Arquitetura e decisões

## Decisões de arquitetura (ADR)
### ADR 01 · SPA em JavaScript puro, sem framework

O desafio pede um MVP em 40 horas e a banca precisa abrir sem instalar nada. Sem build, o código roda direto no GitHub Pages e é fácil de ler na avaliação.

### ADR 02 · Scripts clássicos em vez de ES modules

ES modules não funcionam ao abrir o index.html direto do disco (file://). Com scripts em ordem fixa, o site roda de qualquer jeito.

### ADR 03 · Rotas por hash (#aluno, #secretaria…)

Funcionam em hospedagem estática sem configurar o servidor e permitem voltar e avançar no navegador.

### ADR 04 · localStorage para dados e sessionStorage para a sessão

Os dados persistem entre visitas, e cada aba tem o seu login: o professor testa aluno e secretaria ao mesmo tempo.

### ADR 05 · SHA-256 implementado em JS

crypto.subtle não existe em file:// e é assíncrono. A versão própria é síncrona e é verificada nos testes de unidade com os vetores oficiais.

### ADR 06 · Um único ponto de alteração (act)

Toda mudança de chamado passa por act(), que valida a máquina de estados e grava a auditoria. Não há como mudar status "por fora".

### ADR 07 · Arquivos no IndexedDB, dados no localStorage

O localStorage tem cerca de 5 MB e só guarda texto: um PDF de 3 MB acabaria com o espaço. O IndexedDB é o banco transacional embutido no navegador, guarda arquivos binários e é compartilhado entre as abas. O banco principal continua no localStorage porque é síncrono e avisa as outras abas a cada mudança.

### ADR 08 · Sem servidor próprio nesta fase

Um back-end de verdade exige hospedagem com disco persistente. No plano gratuito do Render, por exemplo, o servidor dorme após 15 minutos sem acesso e os arquivos gravados nele se perdem; disco persistente só existe nos planos pagos. Para a banca, abrir um link e testar sem instalar nada vale mais. A migração está preparada: as regras (data.js) não dependem da tela, já rodam fora do navegador nos testes de unidade e podem rodar num servidor Node com SQLite embutido, sem Postgres nem Supabase.

### ADR 09 · Controle otimista de concorrência

Cada gravação aumenta um número de revisão. Antes de agir, a aba confere se outra gravou depois dela e recarrega; se duas gravam no mesmo instante, a segunda é recusada com aviso em vez de apagar a primeira (last-write-wins silencioso).
