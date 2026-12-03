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
