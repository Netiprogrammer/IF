/* =====================================================================
   SolicitaIF · data.js
   Modelo de dados, regras de negócio (SLA, ciclo de vida do chamado)
   e trilha de auditoria. Toda alteração de chamado passa por act().
   ===================================================================== */
'use strict';

const DB_KEY = 'solicitaif:db:v3';

const STATUS = ['Aberto', 'Em análise', 'Aguardando aluno', 'Resolvido', 'Fechado', 'Cancelado'];
const FINAL = new Set(['Resolvido', 'Fechado', 'Cancelado']);
const STCLS = { 'Aberto': 'st-aberto', 'Em análise': 'st-analise', 'Aguardando aluno': 'st-aguardando', 'Resolvido': 'st-resolvido', 'Fechado': 'st-fechado', 'Cancelado': 'st-cancelado' };
const PRIOS = ['Baixa', 'Normal', 'Alta', 'Urgente'];
const PFAT = { Baixa: 1.5, Normal: 1, Alta: .75, Urgente: .5 };
const DEPTOS = ['Registro Acadêmico', 'Coordenação de Curso', 'Assistência Estudantil', 'Coordenação de Estágio', 'Tecnologia da Informação'];
const CURSOS = ['Engenharia de Software', 'Técnico em Informática', 'Técnico em Logística', 'Técnico em Administração', 'Técnico em Agropecuária', 'Tecnologia em Agroecologia'];
const RESPOSTAS = [
  'Documento emitido e enviado para o seu e-mail.',
  'Precisamos de um documento complementar. Por favor, anexe-o respondendo a este chamado.',
  'Seu pedido foi encaminhado à coordenação do curso para análise.',
  'Pedido deferido. A alteração já consta no sistema acadêmico.',
  'Pedido indeferido. O motivo está descrito abaixo; você pode responder caso discorde.'
];

/* Catálogo inicial de tipos de solicitação. É configuração institucional
   (não são dados fictícios) e pode ser editado pela secretaria. */
const TIPOS_PADRAO = [
  ['Declaração de matrícula', 'Registro Acadêmico', 24, 'Nenhum documento necessário.'],
  ['Histórico escolar', 'Registro Acadêmico', 72, 'Informe a finalidade (estágio, seleção, transferência).'],
  ['Segunda via da carteira estudantil', 'Registro Acadêmico', 120, 'Foto 3x4 digital e comprovante da taxa, se houver.'],
  ['Trancamento de matrícula', 'Coordenação de Curso', 120, 'Justificativa e documento comprobatório.'],
  ['Aproveitamento de estudos', 'Coordenação de Curso', 240, 'Histórico e ementa da disciplina cursada.'],
  ['Revisão de nota ou frequência', 'Coordenação de Curso', 120, 'Disciplina, avaliação e o que está divergente.'],
  ['Justificativa de faltas', 'Coordenação de Curso', 48, 'Atestado ou declaração com as datas.'],
  ['Auxílio estudantil', 'Assistência Estudantil', 168, 'Comprovantes exigidos pelo edital vigente.'],
  ['Termo de compromisso de estágio', 'Coordenação de Estágio', 120, 'Termo preenchido e assinado pela empresa.'],
  ['Acesso a sistemas e e-mail institucional', 'Tecnologia da Informação', 24, 'Descreva a mensagem de erro que aparece.']
];

/* Parâmetros das regras de negócio, num só lugar (documentados em docs/requisitos.md). */
const REGRAS = Object.freeze({
  RISCO_FRACAO: 0.25,      // RN05: "em risco" quando resta menos de 25% do prazo…
  RISCO_MIN_H: 8,          // …ou menos de 8 horas
  AUTO_FECHAR_DIAS: 7,     // RN08: resolvido sem confirmação do aluno fecha sozinho em 7 dias
  MAX_ANEXOS: 5,           // RN10: até 5 anexos por envio…
  MAX_ANEXO_MB: 10,        // …de até 10 MB cada
  MAX_TENTATIVAS: 5,       // RNF: bloqueio de login após 5 erros…
  BLOQUEIO_S: 30           // …por 30 segundos
});

/* Máquina de estados do chamado (RN03). Fechado e Cancelado são estados finais.
   O aluno só cancela antes da triagem, confirma ou reabre um chamado resolvido. */
const TRANSICOES = Object.freeze({
  'Aberto': ['Em análise', 'Aguardando aluno', 'Resolvido', 'Cancelado'],
  'Em análise': ['Aguardando aluno', 'Resolvido', 'Cancelado'],
  'Aguardando aluno': ['Em análise', 'Resolvido', 'Cancelado'],
  'Resolvido': ['Fechado', 'Em análise'],
  'Fechado': [],
  'Cancelado': []
});
const TRANSICOES_ALUNO = Object.freeze({ 'Aberto': ['Cancelado'], 'Aguardando aluno': ['Em análise'], 'Resolvido': ['Fechado', 'Em análise'] });
/** Diz se o status pode mudar de `de` para `para` (papel: 'servidor' | 'aluno' | 'sistema'). */
function podeTransitar(de, para, papel = 'servidor') {
  const mapa = papel === 'aluno' ? TRANSICOES_ALUNO : TRANSICOES;
  return (mapa[de] || []).includes(para);
}

let DB;

function novoBanco() {
  return {
    v: 3, seq: 0, criadoEm: Date.now(),
    usuarios: [],
    tipos: TIPOS_PADRAO.map(([nome, depto, slaH, docs]) => ({ id: uid('t'), nome, depto, slaH, docs, ativo: true })),
    chamados: [],
    logs: []
  };
}
/** Carrega o banco do navegador, descarta formatos antigos e aplica rotinas automáticas. */
function carregar() {
  const d = store.get(DB_KEY);
  const valido = d && d.v === 3 && ['usuarios', 'tipos', 'chamados', 'logs'].every(k => Array.isArray(d[k]));
  DB = valido ? d : novoBanco();
  ['solicitaif:v1', 'solicitaif:v2', 'solicitaif:rascunho'].forEach(k => store.del(k));   // versões antigas do protótipo
  const fechou = fecharVencidos(), migrou = garantirAdmin();
  if (!valido || fechou || migrou) salvar();
}
/** RN08: chamados resolvidos há mais de 7 dias sem resposta do aluno são fechados pelo sistema. */
function fecharVencidos() {
  const limite = Date.now() - REGRAS.AUTO_FECHAR_DIAS * 24 * H;
  let n = 0;
  for (const c of DB.chamados) {
    if (c.status === 'Resolvido' && c.resolvidoEm && c.resolvidoEm < limite) {
      act(c, null, 'st', 'Fechado');
      log(c, null, 'auto', `Fechado automaticamente após ${REGRAS.AUTO_FECHAR_DIAS} dias sem confirmação do aluno.`);
      n++;
    }
  }
  return n;
}
function salvar() {
  if (!store.set(DB_KEY, DB)) toast('Não foi possível salvar no navegador (modo privado?). Os dados valem só até fechar a aba.', true);
}

/* ---------- consultas ---------- */
const usuario = id => DB.usuarios.find(u => u.id === id);
const pessoa = id => usuario(id) || { nome: 'Conta removida', email: '', matricula: '—', curso: '—', setor: '—' };
const tipo = id => DB.tipos.find(t => t.id === id) || { nome: 'Tipo removido', depto: '—', slaH: 72, docs: '' };
const chamado = id => DB.chamados.find(c => c.id === id);
const alunos = () => DB.usuarios.filter(u => u.papel === 'aluno');
const servidores = () => DB.usuarios.filter(u => u.papel === 'servidor');

/* ---------- permissões (RN15 a RN21) ----------
   Quem pode o quê. As telas usam estas funções para mostrar ou esconder
   ações, e o act() as aplica de novo: a regra não depende só da interface. */
const SETOR_REGISTRO = 'Registro Acadêmico';
const ehAdmin = u => !!u && u.papel === 'servidor' && !!u.admin && u.ativo && !u.pendente;
const setorDe = c => tipo(c.tipoId).depto;
const PODE = {
  /** Aluno vê os próprios chamados; servidor, os do seu setor; administrador, todos. */
  verChamado: (u, c) => !!u && (u.papel === 'aluno' ? c.alunoId === u.id : ehAdmin(u) || setorDe(c) === u.setor),
  /** Atender (responder, mudar status, assumir) exige conta de servidor ativa e aprovada. */
  atender: (u, c) => !!u && u.papel === 'servidor' && u.ativo && !u.pendente && (ehAdmin(u) || setorDe(c) === u.setor),
  excluirChamado: u => ehAdmin(u),
  gerirTipos: u => ehAdmin(u),
  gerirAlunos: u => ehAdmin(u) || (!!u && u.papel === 'servidor' && u.setor === SETOR_REGISTRO && u.ativo && !u.pendente),
  gerirServidores: u => ehAdmin(u),
  verUsuarios: u => PODE.gerirAlunos(u) || PODE.gerirServidores(u)
};
/** Chamados que o usuário pode ver. */
const visiveis = u => DB.chamados.filter(c => PODE.verChamado(u, c));
/** Servidores que podem ser responsáveis por um chamado (mesmo setor ou administradores). */
const atendentes = c => servidores().filter(s => PODE.atender(s, c));
/** RN21: sempre há um administrador. Em bancos antigos, o servidor mais antigo assume o papel. */
function garantirAdmin() {
  const ativos = servidores().filter(u => u.ativo && !u.pendente);
  if (!ativos.length || ativos.some(u => u.admin)) return false;
  ativos.sort((a, b) => a.criadoEm - b.criadoEm)[0].admin = true;
  return true;
}

/* ---------- auditoria do sistema (contas, tipos, acessos) ---------- */
function registrar(autorId, acao) {
  DB.logs.unshift({ em: Date.now(), autor: autorId ? pessoa(autorId).nome : 'Visitante', acao });
  if (DB.logs.length > 300) DB.logs.length = 300;
}

/* ---------- prazos (SLA) ---------- */
const calcPrazo = c => c.criadoEm + tipo(c.tipoId).slaH * PFAT[c.prioridade] * H + (c.pausado || 0);
/** Prazo efetivo: enquanto aguarda o aluno, o relógio do SLA fica parado. */
const prazoEf = c => c.prazo + (c.pausaDesde ? Date.now() - c.pausaDesde : 0);

function sla(c) {
  if (c.status === 'Cancelado') return { k: 'na', txt: 'Cancelado' };
  if (c.resolvidoEm) return c.resolvidoEm <= c.prazo ? { k: 'ok', txt: 'No prazo', fim: 1 } : { k: 'bad', txt: 'Fora do prazo', fim: 1 };
  if (c.pausaDesde) return { k: 'pause', txt: 'SLA pausado', pausa: 1 };
  const left = c.prazo - Date.now(), total = c.prazo - c.criadoEm - (c.pausado || 0);
  if (left < 0) return { k: 'bad', txt: 'Vencido há ' + dur(left), venc: 1 };
  if (left < total * REGRAS.RISCO_FRACAO || left < REGRAS.RISCO_MIN_H * H) return { k: 'warn', txt: 'Vence em ' + dur(left), risco: 1 };
  return { k: 'ok', txt: 'Faltam ' + dur(left) };
}
/** Fração do prazo já consumida (0–1), para a barra de progresso. */
function consumo(c) {
  if (c.resolvidoEm || c.status === 'Cancelado') return 1;
  const total = c.prazo - c.criadoEm - (c.pausado || 0);
  const gasto = (c.pausaDesde || Date.now()) - c.criadoEm - (c.pausado || 0);
  return Math.max(0, Math.min(1, gasto / total));
}

/* ---------- chamados ---------- */
function novoChamado(d, autorId) {
  const at = Date.now();
  const autor = autorId && usuario(autorId);
  if (autor?.papel === 'aluno' && autor.id !== d.alunoId) return null;
  if (autor?.papel === 'servidor' && !ehAdmin(autor) && tipo(d.tipoId).depto !== autor.setor) return null;   // balcão só do próprio setor
  const c = {
    id: uid('c'), protocolo: new Date(at).getFullYear() + '.' + String(++DB.seq).padStart(5, '0'),
    alunoId: d.alunoId, tipoId: d.tipoId, assunto: d.assunto.trim(), descricao: d.descricao.trim(),
    prioridade: d.prioridade || 'Normal', status: 'Aberto', responsavelId: null,
    criadoEm: at, atualizadoEm: at, resolvidoEm: null, avaliacao: null, pausado: 0, pausaDesde: null,
    anexos: d.anexos || [], eventos: []
  };
  c.prazo = calcPrazo(c);
  DB.chamados.unshift(c);
  log(c, autorId, 'criado', autorId === c.alunoId ? 'Solicitação aberta pelo portal do aluno.' : 'Chamado registrado no balcão de atendimento.');
  return c;
}
function log(c, autorId, k, txt, interno = false) {
  const u = autorId && usuario(autorId);
  c.eventos.push({ id: uid('e'), em: Date.now(), autorId: autorId || null, autor: u ? u.nome : 'Sistema', papel: u ? u.papel : 'sistema', k, txt, interno });
  c.atualizadoEm = Date.now();
}
/** Único ponto de alteração de um chamado: valida a regra e grava a auditoria.
 *  Devolve true se algo mudou. */
function act(c, autorId, k, v) {
  const at = Date.now();
  /* Autorização (RN15): servidor só mexe em chamados que pode atender;
     aluno só nos próprios, e apenas respondendo, anexando, avaliando ou mudando status. */
  const autor = autorId ? usuario(autorId) : null;
  if (autorId && !autor) return false;
  if (autor?.papel === 'servidor' && !PODE.atender(autor, c)) return false;
  if (autor?.papel === 'aluno' && (c.alunoId !== autor.id || !['st', 'msg', 'anexo', 'rate'].includes(k))) return false;
  switch (k) {
    case 'st': {
      const papel = autorId ? (usuario(autorId)?.papel || 'servidor') : 'sistema';
      if (c.status === v || !podeTransitar(c.status, v, papel === 'sistema' ? 'servidor' : papel)) return false;
      const de = c.status; c.status = v;
      if (de === 'Aguardando aluno' && c.pausaDesde) { const d = at - c.pausaDesde; c.pausado += d; c.prazo += d; c.pausaDesde = null; }
      if (v === 'Aguardando aluno') c.pausaDesde = at;
      if ((v === 'Resolvido' || v === 'Fechado') && !c.resolvidoEm) c.resolvidoEm = at;
      if (!FINAL.has(v)) c.resolvidoEm = null;
      log(c, autorId, 'status', `Status alterado de "${de}" para "${v}".`); return true;
    }
    case 'atr':
      if (c.responsavelId === (v || null)) return false;
      if (v && !PODE.atender(usuario(v), c)) return false;      // responsável precisa ser do setor
      c.responsavelId = v || null;
      log(c, autorId, 'atribuicao', v ? `Atribuído a ${pessoa(v).nome}.` : 'Responsável removido.'); return true;
    case 'prio': {
      if (c.prioridade === v) return false;
      const de = c.prioridade; c.prioridade = v; c.prazo = calcPrazo(c);
      log(c, autorId, 'prioridade', `Prioridade alterada de ${de} para ${v}.`); return true;
    }
    case 'msg': log(c, autorId, 'msg', v); return true;
    case 'nota': log(c, autorId, 'nota', v, true); return true;
    case 'anexo': c.anexos.push(v); log(c, autorId, 'anexo', `Anexou o arquivo ${v.nome}.`); return true;
    case 'rate': c.avaliacao = v; log(c, autorId, 'avaliacao', `Avaliou o atendimento com ${v} de 5.`); return true;
    case 'edit': {
      const de = setorDe(c);
      Object.assign(c, v); c.prazo = calcPrazo(c);
      log(c, autorId, 'edicao', 'Dados do chamado editados (tipo, assunto ou descrição).');
      if (setorDe(c) !== de) {                                     // RN20: mudar o tipo encaminha
        log(c, autorId, 'encaminhado', `Encaminhado de ${de} para ${setorDe(c)}.`);
        if (c.responsavelId && !PODE.atender(usuario(c.responsavelId), c)) { c.responsavelId = null; log(c, null, 'atribuicao', 'Responsável removido: o chamado mudou de setor.'); }
      }
      return true;
    }
  }
  return false;
}

/* ---------- indicadores ---------- */
function indicadores(lista = DB.chamados) {
  const ativos = lista.filter(c => !FINAL.has(c.status));
  const fin = lista.filter(c => c.resolvidoEm);
  const noPrazo = fin.filter(c => c.resolvidoEm <= c.prazo).length;
  const notas = lista.filter(c => c.avaliacao);
  return {
    total: lista.length, ativos,
    abertos: ativos.filter(c => c.status === 'Aberto'),
    vencidos: ativos.filter(c => sla(c).venc),
    risco: ativos.filter(c => sla(c).risco),
    aguardando: ativos.filter(c => c.status === 'Aguardando aluno'),
    resolvidos: fin.length, noPrazo,
    pctSla: fin.length ? Math.round(noPrazo / fin.length * 100) : null,
    tempoMedio: fin.length ? fin.reduce((s, c) => s + (c.resolvidoEm - c.criadoEm - (c.pausado || 0)), 0) / fin.length : null,
    media: notas.length ? notas.reduce((s, c) => s + c.avaliacao, 0) / notas.length : null,
    nAval: notas.length
  };
}
