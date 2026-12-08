#!/usr/bin/env node
/* Gera docs/*.md a partir de js/docs.js (fonte única da documentação).
   Uso: node tools/gerar-docs.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.join(__dirname, '..');
const ctx = { V: {}, ACT: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(raiz, 'js/docs.js'), 'utf8') + '\nglobalThis.__DOC = DOC;', ctx);
const D = ctx.__DOC;
const cel = v => String(v).replace(/\|/g, '\\|');
const tabela = (cab, linhas) => `| ${cab.join(' | ')} |\n| ${cab.map(() => '---').join(' | ')} |\n` + linhas.map(l => `| ${l.map(cel).join(' | ')} |`).join('\n') + '\n';
const aviso = '<!-- Arquivo gerado por tools/gerar-docs.js a partir de js/docs.js. Edite a fonte, não este arquivo. -->\n\n';
const escrever = (nome, txt) => { fs.writeFileSync(path.join(raiz, 'docs', nome), aviso + txt.trim() + '\n'); console.log('docs/' + nome); };

escrever('1-visao.md', `# Fase 1 · Ideação e validação (viabilidade)

## Problema
${D.problema}

## Proposta de valor
${D.proposta}

## Stakeholders
${tabela(['Stakeholder', 'Interesse'], D.stakeholders)}
## Personas
${D.personas.map(([a, b]) => `- **${a}:** ${b}`).join('\n')}

## Hipóteses a validar
${D.hipoteses.map(x => `- ${x}`).join('\n')}

## Como validar
${D.validacao.map(x => `- ${x}`).join('\n')}

## Roteiro de entrevista
${D.roteiroEntrevista.map((x, i) => `${i + 1}. ${x}`).join('\n')}

## Riscos e mitigação
${tabela(['Risco', 'Mitigação'], D.riscos)}
## Equipe
${D.equipe.map(n => `- ${n}`).join('\n')}`);

escrever('2-requisitos.md', `# Fase 2 · Requisitos

Prioridade no método MoSCoW (Must, Should, Could). As colunas "Onde está" e "Teste" formam a matriz de rastreabilidade: cada requisito aponta para o código que o implementa e para o teste que o verifica.

## Requisitos funcionais
${tabela(['ID', 'Requisito', 'Prioridade', 'Onde está', 'Teste'], D.rf)}
## Requisitos não funcionais
${tabela(['ID', 'Categoria', 'Descrição'], D.rnf)}
## Regras de negócio
${tabela(['ID', 'Regra'], D.rn)}
## Matriz de permissões
Quem pode fazer o quê. Aplicada em \`data.js\` (PODE) e \`auth.js\` (gerirConta).

${tabela(['Ação', 'Aluno', 'Servidor do setor', 'Registro Acadêmico', 'Administrador'], D.permissoes)}`);

escrever('3-uml.md', `# Fase 2 · Diagramas UML

Os diagramas estão em Mermaid: o GitHub os desenha direto nesta página, e o site os mostra na aba "Fase 2 · UML" da documentação.

${D.uml.map(([t, d, code]) => `## ${t}\n\n${d}\n\n\`\`\`mermaid\n${code}\n\`\`\`\n`).join('\n')}`);

escrever('4-arquitetura.md', `# Fase 3 · Arquitetura e decisões

## Decisões de arquitetura (ADR)
${D.adr.map(([t, d], i) => `### ADR ${String(i + 1).padStart(2, '0')} · ${t}\n\n${d}\n`).join('\n')}`);

escrever('5-pitch.md', `# Fase 4 · Go-to-market (pitch)

## Roteiro de 5 minutos
${tabela(['Tempo', 'Parte', 'O que dizer ou mostrar'], D.pitch)}
## Perguntas prováveis da banca
${D.perguntas.map(([q, r]) => `**${q}**  \n${r}\n`).join('\n')}`);
