/* SolicitaIF — protótipo client-side do Desafio 4 (Automação do Fluxo de Solicitações Discentes)
   SPA em JavaScript puro: rotas por hash, dados no localStorage, sem servidor. */
{
'use strict';

/* ================= utilidades ================= */
const KEY = 'solicitaif:v2', SKEY = 'solicitaif:sessao', FKEY = 'solicitaif:filtros', DKEY = 'solicitaif:rascunho';
const H = 3600e3;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const mem = {};
const store = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return mem[k] ?? null; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento: segue em memória */ } },
  del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch { } }
};
const fDT = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const fD = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' });
const dt = ts => fDT.format(new Date(ts)).replace(',', '');
function dur(ms) {
  ms = Math.abs(ms);
  const m = Math.round(ms / 6e4);
  if (m < 60) return m + ' min';
  const h = Math.round(ms / H);
  if (h < 48) return h + 'h';
  return Math.round(ms / (24 * H)) + ' dias';
}
const rel = ts => (Date.now() - ts < 6e4 ? 'agora' : 'há ' + dur(Date.now() - ts));
const initials = n => n.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const first = n => n.split(' ')[0];

const ICON = {
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="m9 14 2 2 4-4"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M15 18l-6-6 6-6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/></svg>',
  student: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/></svg>',
  desk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h5l2 3h4l2-3h5"/><path d="M5 5h14l2 8v6H3v-6z"/></svg>',
  msg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16v12H8l-4 4z"/></svg>',
  clip: '<svg class="clip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 11-8.6 8.6a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4L15.6 7"/></svg>',
  dot: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6"/></svg>'
};

/* ================= domínio ================= */
const STATUS = ['Aberto', 'Em análise', 'Aguardando aluno', 'Resolvido', 'Fechado', 'Cancelado'];
const FINAL = new Set(['Resolvido', 'Fechado', 'Cancelado']);
const STCLS = { 'Aberto': 'st-aberto', 'Em análise': 'st-analise', 'Aguardando aluno': 'st-aguardando', 'Resolvido': 'st-resolvido', 'Fechado': 'st-fechado', 'Cancelado': 'st-cancelado' };
const PRIOS = ['Baixa', 'Normal', 'Alta', 'Urgente'];
const PFAT = { Baixa: 1.5, Normal: 1, Alta: .75, Urgente: .5 };
const DEPTOS = ['Registro Acadêmico', 'Coordenação de Curso', 'Assistência Estudantil', 'Coordenação de Estágio', 'Tecnologia da Informação'];
const RESPOSTAS = [
  'Documento emitido e enviado para o seu e-mail institucional.',
  'Precisamos de um documento complementar. Por favor, anexe-o respondendo a este chamado.',
  'Seu pedido foi encaminhado à coordenação do curso para análise.',
  'Pedido deferido. A alteração já consta no sistema acadêmico.',
  'Pedido indeferido. O motivo está descrito abaixo; você pode responder caso discorde.'
];

let S; // estado

function seed() {
  const now = Date.now();
  S = {
    v: 2, seq: 120,
    alunos: [
      { id: 'a1', nome: 'Ana Beatriz Lima', matricula: '2024004101', curso: 'Engenharia de Software', email: 'ana.lima@estudante.exemplo.edu.br' },
      { id: 'a2', nome: 'Carlos Eduardo Souza', matricula: '2023002217', curso: 'Técnico em Informática', email: 'carlos.souza@estudante.exemplo.edu.br' },
      { id: 'a3', nome: 'Juliana Ferreira Costa', matricula: '2025001388', curso: 'Engenharia de Software', email: 'juliana.costa@estudante.exemplo.edu.br' },
      { id: 'a4', nome: 'Mateus Henrique Barbosa', matricula: '2024003046', curso: 'Técnico em Logística', email: 'mateus.barbosa@estudante.exemplo.edu.br' },
      { id: 'a5', nome: 'Larissa Moura', matricula: '2022001175', curso: 'Engenharia de Software', email: 'larissa.moura@estudante.exemplo.edu.br' }
    ],
    staff: [
      { id: 's1', nome: 'Márcia Oliveira', cargo: 'Assistente em Administração', depto: 'Registro Acadêmico' },
      { id: 's2', nome: 'Roberto Nascimento', cargo: 'Coordenador de Curso', depto: 'Coordenação de Curso' },
      { id: 's3', nome: 'Patrícia Gomes', cargo: 'Assistente Social', depto: 'Assistência Estudantil' },
      { id: 's4', nome: 'Lucas Martins', cargo: 'Técnico de TI', depto: 'Tecnologia da Informação' },
      { id: 's5', nome: 'Fernanda Rocha', cargo: 'Coordenadora de Estágio', depto: 'Coordenação de Estágio' }
    ],
    tipos: [
      { id: 't1', nome: 'Declaração de matrícula', depto: 'Registro Acadêmico', slaH: 24, docs: 'Nenhum documento necessário.', ativo: true },
      { id: 't2', nome: 'Histórico escolar', depto: 'Registro Acadêmico', slaH: 72, docs: 'Informe a finalidade (estágio, seleção, transferência).', ativo: true },
      { id: 't3', nome: 'Segunda via da carteira estudantil', depto: 'Registro Acadêmico', slaH: 120, docs: 'Foto 3x4 digital e comprovante da taxa, se houver.', ativo: true },
      { id: 't4', nome: 'Trancamento de matrícula', depto: 'Coordenação de Curso', slaH: 120, docs: 'Justificativa e documento comprobatório.', ativo: true },
      { id: 't5', nome: 'Aproveitamento de estudos', depto: 'Coordenação de Curso', slaH: 240, docs: 'Histórico e ementa da disciplina cursada.', ativo: true },
      { id: 't6', nome: 'Revisão de nota ou frequência', depto: 'Coordenação de Curso', slaH: 120, docs: 'Disciplina, avaliação e o que está divergente.', ativo: true },
      { id: 't7', nome: 'Justificativa de faltas', depto: 'Coordenação de Curso', slaH: 48, docs: 'Atestado ou declaração com as datas.', ativo: true },
      { id: 't8', nome: 'Auxílio estudantil', depto: 'Assistência Estudantil', slaH: 168, docs: 'Comprovantes exigidos pelo edital vigente.', ativo: true },
      { id: 't9', nome: 'Termo de compromisso de estágio', depto: 'Coordenação de Estágio', slaH: 120, docs: 'Termo preenchido e assinado pela empresa.', ativo: true },
      { id: 't10', nome: 'Acesso a sistemas e e-mail institucional', depto: 'Tecnologia da Informação', slaH: 24, docs: 'Descreva a mensagem de erro que aparece.', ativo: true }
    ],
    chamados: []
  };
  const at = h => now - h * H;
  const mk = (aluno, tipo, assunto, desc, prio, hAgo, script = [], anexos = []) => {
    const t = novoChamado({ alunoId: aluno, tipoId: tipo, assunto, descricao: desc, prioridade: prio, anexos: anexos.map(n => ({ nome: n, tam: 180000 + Math.round(Math.random() * 600000) })) }, at(hAgo));
    for (const [h, who, k, v] of script) act(t, who === 'a' ? { papel: 'aluno', id: t.alunoId } : { papel: 'servidor', id: who }, k, v, at(h));
  };
  mk('a1', 't1', 'Declaração para o estágio', 'Preciso da declaração de matrícula para entregar na empresa do estágio até sexta-feira.', 'Normal', 20, [[18, 's1', 'atr', 's1'], [18, 's1', 'st', 'Em análise']]);
  mk('a2', 't6', 'Revisão da nota da AV2 de Banco de Dados', 'A nota lançada no sistema (4,0) não confere com a prova corrigida que foi devolvida em sala (7,0).', 'Alta', 110, [[100, 's2', 'atr', 's2'], [96, 's2', 'st', 'Em análise'], [95, 's2', 'nota', 'Solicitar a pauta ao professor da disciplina.']], ['foto_prova_av2.jpg']);
  mk('a3', 't10', 'Não consigo acessar o e-mail institucional', 'Desde a matrícula meu login não funciona. Aparece a mensagem "usuário inexistente".', 'Normal', 3);
  mk('a4', 't4', 'Trancamento por motivo de trabalho', 'Fui transferido para o turno da noite no trabalho e não consigo frequentar as aulas neste semestre.', 'Normal', 50, [[40, 's2', 'atr', 's2'], [40, 's2', 'msg', 'Olá, Mateus. Para seguir com o trancamento, anexe a declaração do empregador com o novo horário de trabalho.'], [40, 's2', 'st', 'Aguardando aluno']]);
  mk('a5', 't2', 'Histórico para seleção de mestrado', 'Preciso do histórico atualizado com o coeficiente de rendimento para a inscrição no processo seletivo.', 'Alta', 60, [[55, 's1', 'atr', 's1'], [52, 's1', 'st', 'Em análise'], [30, 's1', 'msg', 'Histórico emitido e enviado para o seu e-mail institucional.'], [30, 's1', 'st', 'Resolvido'], [26, 'a', 'rate', 5], [26, 'a', 'st', 'Fechado']]);
  mk('a1', 't8', 'Renovação do auxílio transporte', 'Envio os comprovantes para renovar o auxílio transporte deste semestre.', 'Normal', 30, [[28, 's3', 'atr', 's3'], [28, 's3', 'st', 'Em análise']], ['comprovante_residencia.pdf', 'declaracao_renda.pdf']);
  mk('a2', 't7', 'Justificativa de faltas com atestado', 'Estive afastado de 10 a 14/11 por motivo de saúde e anexo o atestado.', 'Normal', 70, [[60, 's2', 'atr', 's2'], [30, 's2', 'msg', 'Faltas abonadas no diário das disciplinas do período.'], [30, 's2', 'st', 'Resolvido']], ['atestado.pdf']);
  mk('a3', 't9', 'Assinatura do termo de estágio', 'Preciso da assinatura da coordenação no termo de compromisso para começar na próxima semana.', 'Normal', 26, [[20, 's5', 'atr', 's5'], [20, 's5', 'st', 'Em análise']], ['termo_compromisso.pdf']);
  mk('a4', 't3', 'Perdi minha carteira estudantil', 'Solicito a segunda via da carteira. A foto está anexada.', 'Baixa', 8, [], ['foto_3x4.jpg']);
  mk('a5', 't5', 'Aproveitamento de Cálculo I', 'Cursei Cálculo I em outra instituição em 2021, com aprovação. Anexo a ementa e o histórico.', 'Normal', 200, [[190, 's2', 'atr', 's2'], [190, 's2', 'st', 'Em análise'], [150, 's2', 'nota', 'Ementa enviada ao professor da disciplina para parecer.']], ['ementa_calculo1.pdf', 'historico_origem.pdf']);
  mk('a1', 't10', 'Usuário não autentica no Wi-Fi do campus', 'Meu usuário não autentica na rede sem fio do campus desde segunda.', 'Normal', 40, [[39, 's4', 'atr', 's4'], [38, 's4', 'msg', 'Cadastro reativado. Pode tentar novamente.'], [38, 's4', 'st', 'Resolvido'], [36, 'a', 'rate', 4], [36, 'a', 'st', 'Fechado']]);
  mk('a2', 't1', 'Declaração para o passe estudantil', 'Preciso da declaração para o cadastro do passe estudantil.', 'Normal', 100, [[90, 's1', 'atr', 's1'], [70, 's1', 'msg', 'Declaração disponível no seu e-mail institucional.'], [70, 's1', 'st', 'Resolvido'], [68, 'a', 'rate', 3], [68, 'a', 'st', 'Fechado']]);
  mk('a3', 't6', 'Frequência incorreta em Algoritmos', 'Constam 6 faltas em dias em que eu estava presente (05/11 e 12/11).', 'Normal', 140, [[130, 's2', 'atr', 's2'], [130, 's2', 'st', 'Em análise']]);
  mk('a4', 't8', 'Inclusão no auxílio alimentação', 'Solicito inclusão no auxílio alimentação.', 'Normal', 12, [[10, 'a', 'msg', 'Abri o pedido pelo edital, podem desconsiderar.'], [10, 'a', 'st', 'Cancelado']]);
  mk('a5', 't1', 'Declaração com horário das aulas', 'Preciso que a declaração informe o horário do curso, para apresentar no trabalho amanhã cedo.', 'Urgente', 5);
  save();
}

const aluno = id => S.alunos.find(a => a.id === id) || { nome: 'Aluno removido', matricula: '—', curso: '—', email: '' };
const servidor = id => S.staff.find(s => s.id === id);
const tipo = id => S.tipos.find(t => t.id === id) || { nome: 'Tipo removido', depto: '—', slaH: 72 };
const chamado = id => S.chamados.find(c => c.id === id);
const calcPrazo = c => c.criadoEm + tipo(c.tipoId).slaH * PFAT[c.prioridade] * H + (c.pausado || 0);
/* Prazo efetivo: enquanto o chamado aguarda o aluno, o relógio do SLA fica parado. */
const prazoEf = c => c.prazo + (c.pausaDesde ? Date.now() - c.pausaDesde : 0);

function novoChamado(d, at = Date.now()) {
  const c = {
    id: 'c' + uid(), protocolo: new Date(at).getFullYear() + '.' + String(++S.seq).padStart(5, '0'),
    alunoId: d.alunoId, tipoId: d.tipoId, assunto: d.assunto.trim(), descricao: d.descricao.trim(),
    prioridade: d.prioridade || 'Normal', status: 'Aberto', responsavelId: null,
    criadoEm: at, atualizadoEm: at, resolvidoEm: null, avaliacao: null, anexos: d.anexos || [], eventos: []
  };
  c.prazo = calcPrazo(c);
  S.chamados.unshift(c);
  const via = d.balcao ? { papel: 'servidor', id: d.balcao } : { papel: 'aluno', id: c.alunoId };
  log(c, via, 'criado', d.balcao ? 'Chamado registrado no balcão de atendimento.' : 'Solicitação aberta pelo portal do aluno.', at);
  return c;
}

function autorNome(c, quem) {
  if (quem.papel === 'aluno') return aluno(c.alunoId).nome;
  if (quem.papel === 'servidor') return servidor(quem.id)?.nome || 'Servidor';
  return 'Sistema';
}
function log(c, quem, k, txt, at = Date.now(), interno = false) {
  c.eventos.push({ id: uid(), em: at, papel: quem.papel, autor: autorNome(c, quem), k, txt, interno });
  c.atualizadoEm = at;
}
/* Toda alteração passa por act(): é o que garante a trilha de auditoria. */
function act(c, quem, k, v, at = Date.now()) {
  switch (k) {
    case 'st': {
      if (c.status === v) return;
      const de = c.status; c.status = v;
      if (de === 'Aguardando aluno' && c.pausaDesde) { const d = at - c.pausaDesde; c.pausado = (c.pausado || 0) + d; c.prazo += d; c.pausaDesde = null; }
      if (v === 'Aguardando aluno') c.pausaDesde = at;
      if ((v === 'Resolvido' || v === 'Fechado') && !c.resolvidoEm) c.resolvidoEm = at;
      if (!FINAL.has(v)) c.resolvidoEm = null;
      log(c, quem, 'status', `Status alterado de "${de}" para "${v}".`, at); break;
    }
    case 'atr': {
      if (c.responsavelId === v) return;
      c.responsavelId = v || null;
      log(c, quem, 'atribuicao', v ? `Atribuído a ${servidor(v)?.nome}.` : 'Responsável removido.', at); break;
    }
    case 'prio': {
      if (c.prioridade === v) return;
      const de = c.prioridade; c.prioridade = v; c.prazo = calcPrazo(c);
      log(c, quem, 'prioridade', `Prioridade alterada de ${de} para ${v}. Novo prazo: ${dt(c.prazo)}.`, at); break;
    }
    case 'msg': log(c, quem, 'msg', v, at); break;
    case 'nota': log(c, quem, 'nota', v, at, true); break;
    case 'anexo': c.anexos.push(v); log(c, quem, 'anexo', `Anexou o arquivo ${v.nome}.`, at); break;
    case 'rate': c.avaliacao = v; log(c, quem, 'avaliacao', `Avaliou o atendimento com ${v} de 5.`, at); break;
    case 'edit': Object.assign(c, v); c.prazo = calcPrazo(c); log(c, quem, 'edicao', 'Dados do chamado editados (tipo, assunto ou descrição).', at); break;
  }
}

function sla(c) {
  if (c.status === 'Cancelado') return { k: 'na', txt: 'Cancelado' };
  if (c.resolvidoEm) return c.resolvidoEm <= c.prazo ? { k: 'ok', txt: 'SLA cumprido', fim: 1 } : { k: 'bad', txt: 'Fora do prazo', fim: 1 };
  if (c.pausaDesde) return { k: 'na', txt: 'SLA pausado', pausa: 1 };
  const left = c.prazo - Date.now(), total = c.prazo - c.criadoEm - (c.pausado || 0);
  if (left < 0) return { k: 'bad', txt: 'Vencido há ' + dur(left), venc: 1 };
  if (left < total * .25 || left < 8 * H) return { k: 'warn', txt: 'Vence em ' + dur(left), risco: 1 };
  return { k: 'ok', txt: 'Faltam ' + dur(left) };
}
const slaChip = c => { const s = sla(c); return `<span class="sla sla-${s.k}">${ICON.clock}${esc(s.txt)}</span>`; };
const stBadge = st => `<span class="badge ${STCLS[st]}">${esc(st)}</span>`;
const prioTxt = p => `<span class="prio prio-${p}">${p === 'Urgente' ? '▲ ' : ''}${esc(p)}</span>`;

function save() { store.set(KEY, S); }
function load() {
  const d = store.get(KEY);
  if (d && d.v === 2 && Array.isArray(d.chamados)) S = d; else seed();
}

/* ================= sessão ================= */
let sess = store.get(SKEY);
const setSess = s => { sess = s; s ? store.set(SKEY, s) : store.del(SKEY); };
const me = () => sess?.papel === 'aluno' ? aluno(sess.id) : sess?.papel === 'servidor' ? servidor(sess.id) : null;
const quem = () => ({ papel: sess.papel, id: sess.id });

/* ================= UI: avisos e janelas ================= */
function toast(msg, bad) {
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.textContent = msg;
  const box = $('#toasts');
  box.append(t);
  while (box.children.length > 2) box.firstChild.remove();
  setTimeout(() => t.remove(), 3000);
}
let lastFocus = null;
function modal(title, body, foot, onMount) {
  lastFocus = document.activeElement;
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-bg" data-act="modal-bg"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">
    <div class="mh"><h2 id="mt">${esc(title)}</h2><button class="icon-btn" type="button" data-act="modal-close" aria-label="Fechar">${ICON.close}</button></div>
    <div class="mb">${body}</div><div class="mf">${foot}</div></div></div>`;
  const m = $('.modal', root);
  document.body.classList.add('lock');
  onMount && onMount(m);
  (m.querySelector('[autofocus]') || m.querySelector('input,select,textarea,button')).focus();
  return m;
}
function closeModal() { $('#modal-root').innerHTML = ''; syncLock(); lastFocus && lastFocus.focus && lastFocus.focus(); }
function syncLock() { document.body.classList.toggle('lock', !!$('#modal-root').children.length || (!!$('#dpanel.open') && innerWidth <= 1000)); }
function confirmar(title, text, ok = 'Confirmar', danger = false) {
  return new Promise(res => {
    const m = modal(title, `<p>${esc(text)}</p>`, `<button class="btn ghost" type="button" data-act="modal-close">Voltar</button><button class="btn ${danger ? 'danger' : ''}" type="button" id="m-ok">${esc(ok)}</button>`);
    $('#m-ok', m).onclick = () => { closeModal(); res(true); };
    const obs = new MutationObserver(() => { if (!$('#modal-root').children.length) { obs.disconnect(); res(false); } });
    obs.observe($('#modal-root'), { childList: true });
  });
}

/* ================= cabeçalho ================= */
/* Logo institucional: coloque o arquivo oficial em assets/logo-ifam.png (ou .svg) que ela aparece no topo.
   Sem o arquivo, o sistema usa a marca própria do SolicitaIF. */
let logoSrc = null, headRoute = 'inicio';
(function probe(list) {
  if (!list.length) return;
  const im = new Image();
  im.onload = () => { logoSrc = list[0]; header(headRoute); };
  im.onerror = () => probe(list.slice(1));
  im.src = list[0];
})(['assets/logo-ifam.png', 'assets/logo-ifam.svg']);
const ROTAS_NAV = {
  none: [['inicio', 'Início'], ['entrar', 'Entrar']],
  aluno: [['inicio', 'Início'], ['aluno', 'Meus chamados'], ['aluno-nova', 'Nova solicitação']],
  servidor: [['inicio', 'Início'], ['secretaria', 'Painel'], ['tipos', 'Tipos e SLA'], ['relatorios', 'Relatórios']]
};
function header(route) {
  headRoute = route;
  const papel = sess?.papel || 'none';
  const base = route.startsWith('chamado-') ? 'aluno' : route;
  const u = me();
  $('#top').innerHTML = `<div class="top-in">
    <a class="brand" href="#inicio">${logoSrc ? `<img class="inst-logo" src="${logoSrc}" alt="IFAM">` : `<span class="brand-mark">${ICON.logo}</span>`}<span class="brand-t"><b>SolicitaIF</b><small>Campus Manaus Zona Leste</small></span></a>
    <nav class="nav" aria-label="Principal">${ROTAS_NAV[papel].map(([h, l]) => `<a href="#${h}" ${h === base ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
    <div class="top-r">
      <div class="seg" role="group" aria-label="Alternar perfil de demonstração">
        <button type="button" data-act="demo-aluno" aria-pressed="${papel === 'aluno'}"><span class="seg-label">Ver como </span>Aluno</button>
        <button type="button" data-act="demo-servidor" aria-pressed="${papel === 'servidor'}">Secretaria</button>
      </div>
      ${u ? `<div class="who"><span class="avatar" title="${esc(u.nome)}">${esc(initials(u.nome))}</span><span class="who-t"><b>${esc(first(u.nome))}</b><br><span class="mut">${esc(sess.papel === 'aluno' ? u.matricula : u.depto)}</span></span></div>
      <button class="btn ghost sm" type="button" data-act="sair">Sair</button>` : ''}
      <button class="icon-btn menu-btn" type="button" data-act="menu" aria-label="Abrir menu" aria-expanded="false">${ICON.menu}</button>
    </div></div>`;
}

/* ================= páginas ================= */
const V = {};

V.inicio = () => {
  const abertos = S.chamados.filter(c => !FINAL.has(c.status));
  const fin = S.chamados.filter(c => c.resolvidoEm);
  const pct = fin.length ? Math.round(fin.filter(c => c.resolvidoEm <= c.prazo).length / fin.length * 100) : 100;
  const notas = S.chamados.filter(c => c.avaliacao);
  const media = notas.length ? (notas.reduce((s, c) => s + c.avaliacao, 0) / notas.length).toFixed(1).replace('.', ',') : '—';
  const foco = abertos.filter(c => !c.pausaDesde).sort((a, b) => a.prazo - b.prazo)[0];
  const hoje = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date());
  const gasto = foco ? Math.min(100, Math.max(4, Math.round((Date.now() - foco.criadoEm) / (foco.prazo - foco.criadoEm) * 100))) : 0;
  return `
  <section class="hero"><div class="wrap hero-in">
    <div class="hero-txt">
      <p class="kicker"><span class="sq"></span>Desafio 4 · Automação do fluxo de solicitações discentes</p>
      <h1>Do balcão para o celular: todo pedido com protocolo, responsável e prazo.</h1>
      <p class="lead">O aluno abre a solicitação de onde estiver e acompanha cada passo. A Secretaria Acadêmica atende em um painel com prioridade, prazo (SLA) e histórico completo, sem fila e sem papel perdido.</p>
      <div class="row">
        <button class="btn light" type="button" data-act="demo-aluno" data-go="aluno-nova">Abrir uma solicitação</button>
        <button class="btn outline-light" type="button" data-act="demo-servidor">Ver o painel da secretaria</button>
      </div>
      <div class="stats">
        <div><b>${abertos.length}</b>chamados em andamento</div>
        <div><b>${pct}%</b>resolvidos no prazo</div>
        <div><b>${media}</b>satisfação média</div>
      </div>
    </div>
    <div class="pic" aria-hidden="true">
      <div class="ficha">
        <div class="ficha-h"><b>Requerimento discente</b></div>
        <div class="ficha-l"><span>Nome do aluno</span><i>Ana Beatriz Lima</i></div>
        <div class="ficha-l"><span>Matrícula</span><i>2024004101</i></div>
        <div class="ficha-l"><span>Solicitação</span><i>Histórico escolar</i></div>
        <div class="ficha-l"><span>Finalidade</span><i>Seleção de estágio</i></div>
        <div class="ficha-l"><span>Assinatura</span><i class="sig">Ana B. Lima</i></div>
        <div class="stamp">Recebido<small>${esc(hoje)}</small></div>
      </div>
      ${foco ? `<div class="ticket">
        <div class="ticket-h"><span>No painel da secretaria</span><span class="proto">${esc(foco.protocolo)}</span></div>
        <strong>${esc(foco.assunto)}</strong>
        <div class="row" style="gap:6px">${stBadge(foco.status)}${prioTxt(foco.prioridade)}</div>
        <div class="meter"><span style="width:${gasto}%"></span></div>
        <div class="ticket-f"><span>${esc(tipo(foco.tipoId).depto)}</span>${slaChip(foco)}</div>
      </div>` : ''}
    </div>
  </div>
  <svg class="aguas" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
    <path class="rio-negro" d="M0 34 C180 70 360 6 560 30 S900 74 1100 38 S1340 10 1440 30 V90 H0Z"/>
    <path class="solimoes" d="M0 58 C220 84 420 36 640 56 S980 86 1180 60 S1380 44 1440 56 V90 H0Z"/>
    <path class="chao" d="M0 76 C260 92 520 66 760 78 S1180 92 1440 76 V90 H0Z"/>
  </svg></section>

  <section class="band" id="dor"><div class="wrap">
    <h2 class="sec-t">A dor e a resposta do sistema</h2>
    <p class="mut" style="max-width:70ch">Stakeholders principais: alunos e Secretaria Acadêmica, com apoio das coordenações, da assistência estudantil e da TI.</p>
    <div class="pains"><div class="pains-h"><span>Hoje, no balcão</span><span></span><span>Com o SolicitaIF</span></div>
      ${[['Burocracia', 'Formulário único com tipos de pedido padronizados. Cada tipo já diz o departamento responsável, os documentos necessários e o prazo.'],
         ['Filas físicas', 'Autoatendimento 24 horas pelo celular ou computador. O balcão continua existindo, mas registra o pedido no mesmo sistema.'],
         ['Perda de documentos', 'Anexos e conversas ficam presos ao número de protocolo. Nada se perde entre setores.'],
         ['Insatisfação discente', 'Status e prazo visíveis o tempo todo, aviso quando a secretaria pede algo e avaliação do atendimento no fim.']]
        .map(([a, b]) => `<div class="pain"><div class="from">${a}</div><div class="arrow">${ICON.arrow}</div><div>${b}</div></div>`).join('')}
    </div>
  </div></section>

  <section class="band alt" id="como"><div class="wrap">
    <h2 class="sec-t">Como um pedido percorre o sistema</h2>
    <div class="steps">
      ${[['Aluno abre o pedido', 'Escolhe o tipo, descreve e anexa. Recebe um protocolo e o prazo previsto na hora.'],
         ['Secretaria faz a triagem', 'Define prioridade e responsável. O prazo (SLA) é recalculado pela prioridade.'],
         ['Conversa no chamado', 'Respostas, pedidos de documento e notas internas. Enquanto aguarda o aluno, o prazo fica pausado.'],
         ['Resolução e avaliação', 'O aluno confirma, avalia de 1 a 5 e o cumprimento do SLA fica registrado.']]
        .map(([a, b], i) => `<div class="step"><div class="n">${i + 1}</div><h3>${a}</h3><p>${b}</p></div>`).join('')}
    </div>
    <h3 style="margin-top:28px">Ciclo de vida do chamado</h3>
    <div class="lifecycle">${stBadge('Aberto')}<span class="arr">→</span>${stBadge('Em análise')}<span class="arr">⇄</span>${stBadge('Aguardando aluno')}<span class="arr">→</span>${stBadge('Resolvido')}<span class="arr">→</span>${stBadge('Fechado')}<span class="mut small">· a qualquer momento antes da resolução:</span>${stBadge('Cancelado')}</div>
  </div></section>

  <section class="band deep" id="requisitos"><div class="wrap">
    <h2 class="sec-t" style="color:#fff">Requisitos essenciais atendidos</h2>
    <div class="reqs">
      <div class="req"><h3>Portal de autoatendimento intuitivo</h3><ul>
        <li>Design centrado no usuário: uma coluna, linguagem simples, prazo exibido antes do envio.</li>
        <li>Mobile first, contraste alto, foco visível e áreas de toque de 44 px.</li>
        <li>Rascunho salvo automaticamente e aviso quando a secretaria precisa de algo.</li></ul>
        <button class="btn light" type="button" data-act="demo-aluno">Abrir o portal do aluno</button></div>
      <div class="req"><h3>CRUD completo e seguro com rastreabilidade</h3><ul>
        <li>Criar, consultar, editar e excluir chamados e tipos de solicitação.</li>
        <li>Toda ação gera um registro na trilha de auditoria (quem, o quê, quando).</li>
        <li>Perfis separados, validação dos campos e escape de todo texto exibido.</li></ul>
        <button class="btn light" type="button" data-act="demo-servidor" data-go="tipos">Ver tipos e SLA</button></div>
      <div class="req"><h3>Painel de controle institucional</h3><ul>
        <li>Filtros por data, status, prioridade, departamento, tipo e responsável.</li>
        <li>Indicadores de SLA vencido e em risco, relatórios e exportação em CSV.</li>
        <li>Atribuir, responder, mudar status e fechar chamados em uma tela.</li></ul>
        <button class="btn light" type="button" data-act="demo-servidor">Abrir o painel</button></div>
    </div>
  </div></section>

  <section class="band" id="roadmap"><div class="wrap">
    <h2 class="sec-t">Ciclo de vida do produto — roadmap de 40 horas</h2>
    <p class="mut">Cada etapa tem uma entrega obrigatória e o progresso é cumulativo.</p>
    <div class="road-bar"><i></i><i></i><i></i><i></i></div>
    <div class="road">
      <div class="phase"><div class="ph">1</div><div class="small mut">Fase 1</div><h3>Ideação e validação</h3><div class="sub">Viabilidade</div><ul><li>Mapa da dor e dos stakeholders</li><li>Entrevistas com alunos e secretaria</li><li>Proposta de valor</li></ul></div>
      <div class="phase"><div class="ph">2</div><div class="small mut">Fase 2</div><h3>Arquitetura e blueprint</h3><div class="sub">Requisitos e UML</div><ul><li>Requisitos funcionais e não funcionais</li><li>Casos de uso e diagrama de classes</li><li>Máquina de estados do chamado</li></ul></div>
      <div class="phase now"><div class="ph">3</div><div class="small mut">Fase 3</div><h3>Construção e execução</h3><div class="sub">Desenvolvimento do MVP</div><ul><li>Portal do aluno</li><li>Painel da secretaria com CRUD e SLA</li><li>Relatórios e auditoria</li></ul><span class="tag">Este protótipo</span></div>
      <div class="phase"><div class="ph">4</div><div class="small mut">Fase 4</div><h3>Go-to-market</h3><div class="sub">O pitch</div><ul><li>Demonstração ao vivo</li><li>Indicadores de impacto</li><li>Próximos passos: back-end, login institucional, notificações</li></ul></div>
    </div>
    <div class="motto">O sucesso exige cadência ágil.</div>
  </div></section>`;
};

V.entrar = () => `
  <div class="wrap"><div class="page-head"><div><h1>Entrar no SolicitaIF</h1><p class="mut" style="margin:6px 0 0">Acesso simulado para a demonstração: escolha um perfil fictício.</p></div></div>
  <div class="login">
    <form class="card" data-form="login-aluno">
      <div class="login-ico">${ICON.student}</div><h2 style="font-size:24px">Sou aluno</h2>
      <p class="mut">Abra pedidos, envie documentos e acompanhe o prazo de cada chamado.</p>
      <div class="field"><label for="la">Aluno</label><select class="input" id="la" name="who">${S.alunos.map(a => `<option value="${a.id}">${esc(a.nome)} — ${esc(a.matricula)}</option>`).join('')}</select></div>
      <button class="btn" type="submit">Entrar como aluno</button>
    </form>
    <form class="card" data-form="login-servidor">
      <div class="login-ico">${ICON.desk}</div><h2 style="font-size:24px">Sou da secretaria</h2>
      <p class="mut">Faça a triagem, responda, acompanhe o SLA e gere relatórios.</p>
      <div class="field"><label for="ls">Servidor</label><select class="input" id="ls" name="who">${S.staff.map(s => `<option value="${s.id}">${esc(s.nome)} — ${esc(s.depto)}</option>`).join('')}</select></div>
      <button class="btn" type="submit">Entrar como servidor</button>
    </form>
  </div></div>`;

/* ---------- aluno: meus chamados ---------- */
let fAluno = 'todos', qAluno = '';
V.aluno = () => {
  const u = me();
  const meus = S.chamados.filter(c => c.alunoId === u.id);
  const aguard = meus.filter(c => c.status === 'Aguardando aluno');
  const resolv = meus.filter(c => c.status === 'Resolvido');
  return `<div class="wrap">
    <div class="page-head"><div><p class="mut" style="margin:0">${esc(u.curso)} · matrícula ${esc(u.matricula)}</p><h1>Olá, ${esc(first(u.nome))}</h1></div>
      <a class="btn" href="#aluno-nova">+ Nova solicitação</a></div>
    ${aguard.length ? `<div class="alert">${ICON.alert}<div><b>A secretaria está aguardando você em ${aguard.length} chamado${aguard.length > 1 ? 's' : ''}.</b><br>${aguard.map(c => `<a href="#chamado-${c.id}">${esc(c.protocolo)} — ${esc(c.assunto)}</a>`).join('<br>')}</div></div>` : ''}
    ${resolv.length ? `<div class="alert" style="background:var(--ok-soft);border-color:color-mix(in srgb,var(--ok) 35%,transparent)">${ICON.alert}<div><b>${resolv.length} pedido${resolv.length > 1 ? 's foram resolvidos' : ' foi resolvido'}.</b> Confirme e avalie o atendimento: ${resolv.map(c => `<a href="#chamado-${c.id}">${esc(c.protocolo)}</a>`).join(', ')}</div></div>` : ''}
    <div class="kpis">
      <div class="kpi"><b>${meus.filter(c => !FINAL.has(c.status)).length}</b><span>em andamento</span></div>
      <div class="kpi warn"><b>${aguard.length}</b><span>aguardando você</span></div>
      <div class="kpi ok"><b>${meus.filter(c => c.status === 'Resolvido' || c.status === 'Fechado').length}</b><span>concluídos</span></div>
      <div class="kpi"><b>${meus.length}</b><span>no total</span></div>
    </div>
    <div class="row" style="justify-content:space-between">
      <div class="chips" role="group" aria-label="Filtrar chamados">${[['todos', 'Todos'], ['andamento', 'Em andamento'], ['concluidos', 'Concluídos']].map(([k, l]) => `<button class="chip" type="button" data-act="faluno" data-v="${k}" aria-pressed="${fAluno === k}">${l}</button>`).join('')}</div>
      <input class="input" style="max-width:320px" type="search" id="qa" placeholder="Buscar por protocolo ou assunto" value="${esc(qAluno)}" aria-label="Buscar">
    </div>
    <div class="tlist" id="alist">${alunoLista(meus)}</div>
  </div>`;
};
function alunoLista(meus) {
  const q = qAluno.trim().toLowerCase();
  const l = meus.filter(c => fAluno === 'todos' || (fAluno === 'andamento' ? !FINAL.has(c.status) : FINAL.has(c.status)))
    .filter(c => !q || (c.protocolo + ' ' + c.assunto + ' ' + tipo(c.tipoId).nome).toLowerCase().includes(q))
    .sort((a, b) => b.atualizadoEm - a.atualizadoEm);
  if (!l.length) return `<div class="empty card">${ICON.inbox}<p>Nenhum chamado por aqui.</p><a class="btn soft" href="#aluno-nova">Abrir uma solicitação</a></div>`;
  return l.map(c => `<a class="tcard" href="#chamado-${c.id}">
    <div><span class="proto">${esc(c.protocolo)}</span> · <span class="meta">${esc(tipo(c.tipoId).nome)}</span><h3>${esc(c.assunto)}</h3>
    <div class="meta">Aberto em ${dt(c.criadoEm)} · atualizado ${rel(c.atualizadoEm)}</div></div>
    <div class="side">${stBadge(c.status)}${c.status !== 'Cancelado' ? `<span class="meta">${c.resolvidoEm ? 'Concluído em ' + dt(c.resolvidoEm) : 'Previsto até ' + dt(prazoEf(c))}</span>` : ''}</div></a>`).join('');
}

/* ---------- aluno: nova solicitação ---------- */
let rasc = null;
V['aluno-nova'] = () => {
  rasc = store.get(DKEY) || { tipoId: '', assunto: '', descricao: '', anexos: [] };
  const grupos = DEPTOS.map(d => [d, S.tipos.filter(t => t.ativo && t.depto === d)]).filter(([, l]) => l.length);
  return `<div class="wrap">
    <div class="page-head"><div><a href="#aluno" class="small">← Meus chamados</a><h1>Nova solicitação</h1></div></div>
    <div class="form-wrap">
      <form class="card" data-form="nova" novalidate>
        <div class="field"><label for="n-tipo">O que você precisa?</label>
          <select class="input" id="n-tipo" name="tipoId" required><option value="">Selecione o tipo de solicitação</option>
          ${grupos.map(([d, l]) => `<optgroup label="${esc(d)}">${l.map(t => `<option value="${t.id}" ${rasc.tipoId === t.id ? 'selected' : ''}>${esc(t.nome)}</option>`).join('')}</optgroup>`).join('')}</select>
          <span class="err hide" data-err="tipoId">Escolha um tipo de solicitação.</span></div>
        <div class="field"><label for="n-assunto">Assunto</label>
          <input class="input" id="n-assunto" name="assunto" maxlength="90" placeholder="Ex.: Declaração para o estágio" value="${esc(rasc.assunto)}" required>
          <span class="err hide" data-err="assunto">Escreva um assunto com pelo menos 5 letras.</span></div>
        <div class="field"><label for="n-desc">Descreva o pedido</label>
          <textarea class="input" id="n-desc" name="descricao" maxlength="1500" placeholder="Conte o que aconteceu e o que você espera que a secretaria faça.">${esc(rasc.descricao)}</textarea>
          <span class="hint"><span id="n-count">${rasc.descricao.length}</span>/1500 caracteres</span>
          <span class="err hide" data-err="descricao">A descrição precisa de pelo menos 15 caracteres.</span></div>
        <div class="field"><label for="n-file">Anexos (opcional)</label>
          <input class="input" id="n-file" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx">
          <span class="hint">PDF, imagem ou Word, até 10 MB cada. No protótipo, só o nome do arquivo é guardado.</span>
          <ul class="files" id="n-files">${filesHtml(rasc.anexos)}</ul></div>
        <label class="check"><input type="checkbox" name="decl" required> Declaro que as informações e documentos enviados são verdadeiros.</label>
        <span class="err hide" data-err="decl">Confirme a declaração para enviar.</span>
        <div class="row" style="margin-top:18px"><button class="btn" type="submit">Enviar solicitação</button><button class="btn ghost" type="button" data-act="limpar-rasc">Limpar</button></div>
      </form>
      <aside class="form-aside" id="n-aside">${tipoAside(rasc.tipoId)}</aside>
    </div></div>`;
};
const filesHtml = l => l.map((f, i) => `<li><span>${ICON.clip} ${esc(f.nome)}</span><small class="mut">${Math.max(1, Math.round(f.tam / 1024))} KB</small><button type="button" data-act="rm-file" data-i="${i}" aria-label="Remover ${esc(f.nome)}">Remover</button></li>`).join('');
function tipoAside(id) {
  const t = S.tipos.find(x => x.id === id);
  if (!t) return `<div class="card"><h3>Antes de enviar</h3><p class="mut">Ao escolher o tipo de solicitação, você vê aqui o setor responsável, os documentos necessários e o prazo previsto de resposta.</p><p class="mut small" style="margin:0">Seu rascunho é salvo automaticamente neste navegador.</p></div>`;
  return `<div class="card"><div class="tipo-info"><span class="small mut">Prazo previsto de resposta</span><b>até ${t.slaH < 48 ? t.slaH + ' horas' : Math.round(t.slaH / 24) + ' dias'}</b></div>
    <dl class="facts"><div><dt>Setor responsável</dt><dd>${esc(t.depto)}</dd></div><div><dt>O que anexar</dt><dd>${esc(t.docs)}</dd></div></dl>
    <p class="mut small" style="margin:14px 0 0">Seu rascunho é salvo automaticamente neste navegador.</p></div>`;
}

/* ---------- aluno: detalhe do chamado ---------- */
let nota = 0;
function V_chamado(id) {
  const c = chamado(id);
  const u = me();
  if (!c || c.alunoId !== u.id) return `<div class="wrap"><div class="empty card" style="margin:40px 0">${ICON.inbox}<p>Chamado não encontrado.</p><a class="btn soft" href="#aluno">Voltar aos meus chamados</a></div></div>`;
  const t = tipo(c.tipoId), r = servidor(c.responsavelId);
  const ordem = ['Aberto', 'Em análise', 'Resolvido', 'Fechado'];
  const pos = c.status === 'Aguardando aluno' ? 1 : ordem.indexOf(c.status);
  const evs = c.eventos.filter(e => !e.interno);
  return `<div class="wrap">
    <div class="page-head"><div><a href="#aluno" class="small">← Meus chamados</a><p class="proto" style="margin:8px 0 0">Protocolo ${esc(c.protocolo)}</p><h1>${esc(c.assunto)}</h1></div>${stBadge(c.status)}</div>
    ${c.status === 'Cancelado' ? '' : `<div class="stepper">${ordem.map((s, i) => `<div class="${i <= pos ? 'on' : ''} ${i === pos ? 'cur' : ''}">${i === 1 && c.status === 'Aguardando aluno' ? 'Aguardando você' : s}</div>`).join('')}</div>`}
    ${c.status === 'Aguardando aluno' ? `<div class="alert">${ICON.alert}<div><b>A secretaria precisa de uma resposta sua.</b> Leia a última mensagem e responda abaixo. O prazo da secretaria fica pausado até você responder, e o chamado volta para análise assim que você enviar.</div></div>` : ''}
    <div class="detail-grid">
      <div>
        ${c.status === 'Resolvido' ? `<div class="card" style="margin-bottom:16px;border-color:var(--ok)"><h3>Seu pedido foi resolvido</h3><p class="mut">Avalie o atendimento e confirme para encerrar. Se algo ficou pendente, reabra.</p>
          <div class="stars" role="radiogroup" aria-label="Nota do atendimento">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="${nota === n}" aria-label="${n} de 5" class="${n <= nota ? 'on' : ''}" data-act="nota" data-v="${n}">${ICON.star}</button>`).join('')}</div>
          <div class="row" style="margin-top:14px"><button class="btn" type="button" data-act="confirmar" data-id="${c.id}">Confirmar e encerrar</button><button class="btn ghost" type="button" data-act="reabrir" data-id="${c.id}">Reabrir chamado</button></div></div>` : ''}
        <div class="card"><h3>Andamento</h3>
          <div class="ev" style="padding-bottom:12px"><div class="h"><b>Seu pedido</b> · ${dt(c.criadoEm)}</div><div class="bubble">${esc(c.descricao)}</div></div>
          <ol class="timeline">${evs.map(evHtml).join('')}</ol>
          ${FINAL.has(c.status) ? '' : `<form data-form="resp-aluno" data-id="${c.id}" style="margin-top:8px">
            <div class="field"><label for="ra">Enviar mensagem ou documento</label><textarea class="input" id="ra" name="txt" maxlength="1500" placeholder="Escreva sua resposta…" style="min-height:90px"></textarea></div>
            <div class="row"><input class="input" type="file" name="arq" style="max-width:320px" aria-label="Anexar arquivo"><button class="btn" type="submit">Enviar</button></div></form>`}
        </div>
      </div>
      <aside class="card"><dl class="facts">
        <div><dt>Tipo</dt><dd>${esc(t.nome)}</dd></div>
        <div><dt>Setor</dt><dd>${esc(t.depto)}</dd></div>
        <div><dt>Responsável</dt><dd>${r ? esc(r.nome) : '<span class="mut">Aguardando triagem</span>'}</dd></div>
        <div><dt>Aberto em</dt><dd>${dt(c.criadoEm)}</dd></div>
        <div><dt>${c.resolvidoEm ? 'Concluído em' : 'Previsão de resposta'}</dt><dd>${dt(c.resolvidoEm || prazoEf(c))} ${c.status !== 'Cancelado' ? slaChip(c) : ''}</dd></div>
        ${c.avaliacao ? `<div><dt>Sua avaliação</dt><dd>${'★'.repeat(c.avaliacao)}${'☆'.repeat(5 - c.avaliacao)}</dd></div>` : ''}
        <div><dt>Anexos</dt><dd>${c.anexos.length ? `<ul class="files">${c.anexos.map(f => `<li><span>${ICON.clip} ${esc(f.nome)}</span></li>`).join('')}</ul>` : '<span class="mut">Nenhum</span>'}</dd></div>
      </dl>
      ${c.status === 'Aberto' ? `<button class="btn danger ghost" style="margin-top:16px;width:100%" type="button" data-act="cancelar" data-id="${c.id}">Cancelar solicitação</button>` : ''}
      </aside>
    </div></div>`;
}
function evHtml(e) {
  const cls = e.k === 'msg' ? 'msg from-' + e.papel : e.k === 'nota' ? 'nota' : '';
  const corpo = e.k === 'msg' || e.k === 'nota' || e.k === 'criado' && e.papel === 'servidor'
    ? `<div class="h"><b>${esc(e.autor)}</b> ${e.k === 'nota' ? '· nota interna' : ''} · ${dt(e.em)}</div><div class="bubble">${esc(e.txt)}</div>`
    : `<div class="h sys"><b>${esc(e.autor)}</b> — ${esc(e.txt)} <span class="nowrap">· ${dt(e.em)}</span></div>`;
  return `<li class="ev ${cls}"><span class="dot">${e.k === 'msg' || e.k === 'nota' ? ICON.msg : ICON.dot}</span>${corpo}</li>`;
}

/* ---------- secretaria: painel ---------- */
const F0 = { q: '', status: 'ativos', prio: '', depto: '', tipo: '', resp: '', periodo: '', ord: 'prazo' };
let F = Object.assign({}, F0, store.get(FKEY) || {});
let sel = null, aba = 'msg';
V.secretaria = () => `<div class="wrap">
  <div class="page-head"><div><p class="mut" style="margin:0">${esc(me().depto)} · ${esc(me().nome)}</p><h1>Painel de controle da secretaria</h1></div>
    <div class="row"><button class="btn ghost" type="button" data-act="csv">Exportar CSV</button><button class="btn" type="button" data-act="balcao">+ Chamado de balcão</button></div></div>
  <div class="kpis" id="kpis"></div>
  <form class="filters" data-form="filtros" onsubmit="return false">
    <div class="field f-q"><label for="f-q">Buscar</label><input class="input" type="search" id="f-q" name="q" placeholder="Protocolo, aluno ou assunto" value="${esc(F.q)}"></div>
    <div class="field"><label for="f-st">Status</label><select class="input" id="f-st" name="status"><option value="ativos">Em andamento</option><option value="">Todos</option>${STATUS.map(s => `<option>${s}</option>`).join('')}<option value="vencidos">SLA vencido</option><option value="risco">SLA em risco</option></select></div>
    <div class="field"><label for="f-p">Prioridade</label><select class="input" id="f-p" name="prio"><option value="">Todas</option>${PRIOS.map(p => `<option>${p}</option>`).join('')}</select></div>
    <div class="field"><label for="f-d">Departamento</label><select class="input" id="f-d" name="depto"><option value="">Todos</option>${DEPTOS.map(d => `<option>${d}</option>`).join('')}</select></div>
    <div class="field"><label for="f-t">Tipo</label><select class="input" id="f-t" name="tipo"><option value="">Todos</option>${S.tipos.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join('')}</select></div>
    <div class="field"><label for="f-r">Responsável</label><select class="input" id="f-r" name="resp"><option value="">Todos</option><option value="eu">Meus chamados</option><option value="sem">Sem responsável</option>${S.staff.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('')}</select></div>
    <div class="field"><label for="f-per">Abertos</label><select class="input" id="f-per" name="periodo"><option value="">Qualquer data</option><option value="1">Últimas 24h</option><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option></select></div>
  </form>
  <div class="split">
    <section aria-label="Lista de chamados"><div class="list-head"><span id="lcount"></span>
      <span class="row"><label for="f-ord" class="small">Ordenar por</label><select class="input" id="f-ord" style="min-height:38px;width:auto;padding:6px 10px;font-size:14px"><option value="prazo">Prazo mais próximo</option><option value="recentes">Mais recentes</option><option value="prio">Prioridade</option><option value="atualizado">Última atualização</option></select>
      <button class="btn ghost sm" type="button" data-act="limpar-f">Limpar filtros</button></span></div>
      <div class="rows" id="rows"></div></section>
    <aside class="dpanel" id="dpanel" aria-label="Detalhes do chamado"></aside>
  </div></div>`;

function filtrar() {
  const q = F.q.trim().toLowerCase(), now = Date.now();
  const l = S.chamados.filter(c => {
    const s = sla(c), a = aluno(c.alunoId), t = tipo(c.tipoId);
    if (F.status === 'ativos' && FINAL.has(c.status)) return false;
    if (F.status === 'vencidos' && !s.venc) return false;
    if (F.status === 'risco' && !s.risco) return false;
    if (STATUS.includes(F.status) && c.status !== F.status) return false;
    if (F.prio && c.prioridade !== F.prio) return false;
    if (F.depto && t.depto !== F.depto) return false;
    if (F.tipo && c.tipoId !== F.tipo) return false;
    if (F.resp === 'eu' && c.responsavelId !== sess.id) return false;
    if (F.resp === 'sem' && c.responsavelId) return false;
    if (F.resp && !['eu', 'sem'].includes(F.resp) && c.responsavelId !== F.resp) return false;
    if (F.periodo && now - c.criadoEm > +F.periodo * 24 * H) return false;
    if (q && !(c.protocolo + ' ' + c.assunto + ' ' + a.nome + ' ' + a.matricula + ' ' + t.nome).toLowerCase().includes(q)) return false;
    return true;
  });
  const pr = c => FINAL.has(c.status) ? Infinity : prazoEf(c);
  const sorters = {
    prazo: (a, b) => pr(a) - pr(b) || b.criadoEm - a.criadoEm,
    recentes: (a, b) => b.criadoEm - a.criadoEm,
    prio: (a, b) => PRIOS.indexOf(b.prioridade) - PRIOS.indexOf(a.prioridade) || pr(a) - pr(b),
    atualizado: (a, b) => b.atualizadoEm - a.atualizadoEm
  };
  return l.sort(sorters[F.ord] || sorters.prazo);
}
function kpisSec() {
  const at = S.chamados.filter(c => !FINAL.has(c.status));
  const fin = S.chamados.filter(c => c.resolvidoEm);
  const pct = fin.length ? Math.round(fin.filter(c => c.resolvidoEm <= c.prazo).length / fin.length * 100) : 100;
  const k = [
    ['ativos', at.length, 'em andamento', ''],
    ['Aberto', at.filter(c => c.status === 'Aberto').length, 'aguardando triagem', ''],
    ['vencidos', at.filter(c => sla(c).venc).length, 'com SLA vencido', 'bad'],
    ['risco', at.filter(c => sla(c).risco).length, 'com SLA em risco', 'warn'],
    ['Aguardando aluno', at.filter(c => c.status === 'Aguardando aluno').length, 'aguardando o aluno (SLA pausado)', ''],
    ['', pct + '%', 'cumprimento do SLA', 'ok']
  ];
  return k.map(([f, v, l, cls]) => `<button class="kpi ${cls}" type="button" data-act="kpi" data-v="${esc(f)}" title="Filtrar"><b>${v}</b><span>${l}</span></button>`).join('');
}
function refreshSec() {
  if (!$('#rows')) return;
  $('#kpis').innerHTML = kpisSec();
  for (const [id, k] of [['f-st', 'status'], ['f-p', 'prio'], ['f-d', 'depto'], ['f-t', 'tipo'], ['f-r', 'resp'], ['f-per', 'periodo'], ['f-ord', 'ord']]) $('#' + id).value = F[k];
  const l = filtrar();
  $('#lcount').textContent = `${l.length} chamado${l.length === 1 ? '' : 's'}`;
  $('#rows').innerHTML = l.length ? l.map(c => {
    const a = aluno(c.alunoId), t = tipo(c.tipoId), r = servidor(c.responsavelId);
    return `<button type="button" class="trow ${c.prioridade === 'Urgente' && !FINAL.has(c.status) ? 'urg' : ''}" data-act="sel" data-id="${c.id}" aria-current="${sel === c.id}">
      <span class="a"><span class="proto">${esc(c.protocolo)}</span><strong>${esc(c.assunto)}</strong><span class="sub">${esc(a.nome)} · ${r ? esc(first(r.nome)) : 'sem responsável'}</span></span>
      <span class="a c-tipo"><span class="sub" style="color:var(--ink)">${esc(t.nome)}</span><span class="sub">${esc(t.depto)}</span></span>
      <span class="c-prio">${prioTxt(c.prioridade)}</span><span class="c-st">${stBadge(c.status)}</span><span class="c-sla">${slaChip(c)}</span></button>`;
  }).join('') : `<div class="empty card">${ICON.inbox}<p>Nenhum chamado com esses filtros.</p><button class="btn soft" type="button" data-act="limpar-f">Limpar filtros</button></div>`;
  refreshDetail();
}
function refreshDetail() {
  const p = $('#dpanel'); if (!p) return;
  const c = sel && chamado(sel);
  const keep = p.dataset.sel === (sel || '') ? p.scrollTop : 0;
  p.dataset.sel = sel || '';
  if (!c) { p.classList.remove('open'); syncLock(); p.innerHTML = `<div class="empty placeholder">${ICON.inbox}<p>Selecione um chamado na lista para ver os detalhes, responder e atualizar o status.</p></div>`; return; }
  const a = aluno(c.alunoId), t = tipo(c.tipoId);
  p.innerHTML = `<div class="back-row"><button class="btn ghost sm" type="button" data-act="unsel">${ICON.back} Voltar à lista</button></div>
  <div class="dh"><div class="row" style="justify-content:space-between"><span class="proto">${esc(c.protocolo)}</span>${slaChip(c)}</div>
    <h2 style="font-size:22px;margin:6px 0">${esc(c.assunto)}</h2>
    <div class="row">${stBadge(c.status)}${prioTxt(c.prioridade)}<span class="small mut">${esc(t.nome)}</span></div></div>
  <div class="ds"><dl class="facts grid2">
    <div><dt>Aluno</dt><dd>${esc(a.nome)}<br><span class="small mut">${esc(a.matricula)} · ${esc(a.curso)}</span></dd></div>
    <div><dt>Contato</dt><dd class="small" style="overflow-wrap:anywhere">${esc(a.email)}</dd></div>
    <div><dt>Aberto em</dt><dd>${dt(c.criadoEm)}</dd></div>
    <div><dt>Prazo (SLA ${Math.round(t.slaH * PFAT[c.prioridade])}h)</dt><dd>${dt(prazoEf(c))}${c.pausaDesde ? '<br><span class="small mut">Pausado desde ' + dt(c.pausaDesde) + '</span>' : ''}</dd></div>
  </dl>
  <p style="margin:14px 0 0;white-space:pre-wrap;overflow-wrap:anywhere">${esc(c.descricao)}</p>
  ${c.anexos.length ? `<ul class="files">${c.anexos.map(f => `<li><span>${ICON.clip} ${esc(f.nome)}</span><small class="mut">${Math.max(1, Math.round(f.tam / 1024))} KB</small></li>`).join('')}</ul>` : ''}</div>
  <div class="ds"><div class="ctrls">
    <div class="field"><label for="d-st">Status</label><select class="input" id="d-st" data-ch="st">${STATUS.map(s => `<option ${s === c.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="field"><label for="d-p">Prioridade</label><select class="input" id="d-p" data-ch="prio">${PRIOS.map(s => `<option ${s === c.prioridade ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="field"><label for="d-r">Responsável</label><select class="input" id="d-r" data-ch="atr"><option value="">Ninguém</option>${S.staff.map(s => `<option value="${s.id}" ${s.id === c.responsavelId ? 'selected' : ''}>${esc(s.nome)}</option>`).join('')}</select></div>
  </div>
  <div class="row" style="margin-top:10px">
    ${c.responsavelId !== sess.id ? `<button class="btn soft sm" type="button" data-act="assumir">Atribuir a mim</button>` : ''}
    ${c.status !== 'Fechado' ? `<button class="btn soft sm" type="button" data-act="fechar">Fechar chamado</button>` : ''}
    <button class="btn ghost sm" type="button" data-act="editar">Editar</button>
    <button class="btn danger ghost sm" type="button" data-act="excluir">Excluir</button></div></div>
  <div class="ds"><div class="tabs" role="tablist">
      <button type="button" role="tab" aria-selected="${aba === 'msg'}" data-act="aba" data-v="msg">Responder ao aluno</button>
      <button type="button" role="tab" class="nota" aria-selected="${aba === 'nota'}" data-act="aba" data-v="nota">Nota interna</button></div>
    <form data-form="resp-sec">
      ${aba === 'msg' ? `<select class="input" id="d-tpl" aria-label="Respostas prontas" style="margin-bottom:8px;min-height:40px;font-size:15px"><option value="">Respostas prontas…</option>${RESPOSTAS.map((r, i) => `<option value="${i}">${esc(r)}</option>`).join('')}</select>` : ''}
      <textarea class="input" name="txt" id="d-txt" maxlength="2000" style="min-height:96px" placeholder="${aba === 'msg' ? 'Mensagem que o aluno verá' : 'Visível só para a equipe'}" aria-label="Texto"></textarea>
      <div class="row" style="margin-top:8px">
        <button class="btn sm" type="submit" data-then="">${aba === 'msg' ? 'Enviar resposta' : 'Salvar nota'}</button>
        ${aba === 'msg' ? `<button class="btn ghost sm" type="submit" data-then="Aguardando aluno">Enviar e aguardar aluno</button><button class="btn ghost sm" type="submit" data-then="Resolvido">Enviar e resolver</button>` : ''}
      </div></form></div>
  <div class="ds"><h3 style="font-size:19px">Histórico e auditoria</h3><ol class="timeline">${[...c.eventos].reverse().map(evHtml).join('')}</ol></div>`;
  p.classList.add('open');
  p.scrollTop = keep;
  syncLock();
}

/* ---------- formulário de chamado (balcão e edição) ---------- */
function formChamado(c) {
  const ed = !!c;
  modal(ed ? 'Editar chamado ' + c.protocolo : 'Registrar chamado de balcão', `
    <form id="fc" novalidate>
      ${ed ? '' : `<div class="field"><label for="fc-a">Aluno</label><select class="input" id="fc-a" name="alunoId">${S.alunos.map(a => `<option value="${a.id}">${esc(a.nome)} — ${esc(a.matricula)}</option>`).join('')}</select></div>`}
      <div class="field"><label for="fc-t">Tipo de solicitação</label><select class="input" id="fc-t" name="tipoId">${S.tipos.filter(t => t.ativo || (ed && t.id === c.tipoId)).map(t => `<option value="${t.id}" ${ed && t.id === c.tipoId ? 'selected' : ''}>${esc(t.nome)} (${esc(t.depto)})</option>`).join('')}</select></div>
      ${ed ? '' : `<div class="field"><label for="fc-p">Prioridade</label><select class="input" id="fc-p" name="prioridade">${PRIOS.map(p => `<option ${p === 'Normal' ? 'selected' : ''}>${p}</option>`).join('')}</select></div>`}
      <div class="field"><label for="fc-s">Assunto</label><input class="input" id="fc-s" name="assunto" maxlength="90" value="${ed ? esc(c.assunto) : ''}" autofocus></div>
      <div class="field"><label for="fc-d">Descrição</label><textarea class="input" id="fc-d" name="descricao" maxlength="1500">${ed ? esc(c.descricao) : ''}</textarea></div>
      <p class="err hide" id="fc-err">Preencha o assunto (mín. 5 caracteres) e a descrição (mín. 15).</p>
    </form>`,
    `<button class="btn ghost" type="button" data-act="modal-close">Cancelar</button><button class="btn" type="submit" form="fc">${ed ? 'Salvar alterações' : 'Registrar chamado'}</button>`,
    m => {
      $('#fc', m).onsubmit = e => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.target));
        if ((d.assunto || '').trim().length < 5 || (d.descricao || '').trim().length < 15) { $('#fc-err', m).classList.remove('hide'); return; }
        if (ed) {
          act(c, quem(), 'edit', { tipoId: d.tipoId, assunto: d.assunto.trim(), descricao: d.descricao.trim() });
          toast('Chamado atualizado.');
        } else {
          const n = novoChamado({ ...d, balcao: sess.id });
          act(n, quem(), 'atr', sess.id);
          sel = n.id; F.status = 'ativos';
          toast(`Chamado ${n.protocolo} registrado.`);
        }
        save(); closeModal(); refreshSec();
      };
    });
}

/* ---------- tipos de solicitação (CRUD) ---------- */
V.tipos = () => `<div class="wrap">
  <div class="page-head"><div><h1>Tipos de solicitação e SLA</h1><p class="mut" style="margin:6px 0 0">Cada tipo define o setor responsável, os documentos pedidos ao aluno e o prazo de resposta. O prazo final do chamado é ajustado pela prioridade (Baixa ×1,5 · Normal ×1 · Alta ×0,75 · Urgente ×0,5) e fica pausado enquanto o chamado aguarda o aluno.</p></div>
    <button class="btn" type="button" data-act="tipo-novo">+ Novo tipo</button></div>
  <div class="tbl-wrap"><table class="stack"><thead><tr><th>Tipo</th><th>Departamento</th><th class="num">SLA</th><th class="num">Chamados</th><th>Situação</th><th>Ações</th></tr></thead><tbody>
  ${S.tipos.map(t => {
    const n = S.chamados.filter(c => c.tipoId === t.id).length;
    return `<tr><td data-l="Tipo"><b>${esc(t.nome)}</b><br><span class="small mut">${esc(t.docs)}</span></td><td data-l="Departamento">${esc(t.depto)}</td><td data-l="SLA" class="num nowrap">${t.slaH < 48 ? t.slaH + ' h' : Math.round(t.slaH / 24) + ' dias'}</td><td data-l="Chamados" class="num">${n}</td>
      <td data-l="Situação">${t.ativo ? '<span class="badge st-resolvido">Ativo</span>' : '<span class="badge st-fechado">Inativo</span>'}</td>
      <td data-l="Ações"><div class="row"><button class="btn ghost sm" type="button" data-act="tipo-edit" data-id="${t.id}">Editar</button><button class="btn danger ghost sm" type="button" data-act="tipo-del" data-id="${t.id}">Excluir</button></div></td></tr>`;
  }).join('')}</tbody></table></div></div>`;

function formTipo(t) {
  const ed = !!t;
  modal(ed ? 'Editar tipo' : 'Novo tipo de solicitação', `<form id="ft" novalidate>
    <div class="field"><label for="ft-n">Nome</label><input class="input" id="ft-n" name="nome" maxlength="70" value="${ed ? esc(t.nome) : ''}" autofocus></div>
    <div class="field"><label for="ft-d">Departamento</label><select class="input" id="ft-d" name="depto">${DEPTOS.map(d => `<option ${ed && d === t.depto ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
    <div class="field"><label for="ft-s">Prazo de resposta (SLA) em horas</label><input class="input" id="ft-s" name="slaH" type="number" min="1" max="2160" inputmode="numeric" value="${ed ? t.slaH : 72}"><span class="hint">Ex.: 24 = 1 dia, 72 = 3 dias, 120 = 5 dias.</span></div>
    <div class="field"><label for="ft-o">Documentos e orientações ao aluno</label><textarea class="input" id="ft-o" name="docs" maxlength="300" style="min-height:80px">${ed ? esc(t.docs) : ''}</textarea></div>
    <label class="check"><input type="checkbox" name="ativo" ${!ed || t.ativo ? 'checked' : ''}> Disponível no portal do aluno</label>
    <p class="err hide" id="ft-err">Informe um nome (mín. 3 caracteres) e um SLA entre 1 e 2160 horas.</p></form>`,
    `<button class="btn ghost" type="button" data-act="modal-close">Cancelar</button><button class="btn" type="submit" form="ft">${ed ? 'Salvar' : 'Criar tipo'}</button>`,
    m => {
      $('#ft', m).onsubmit = e => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.target));
        const sl = Math.round(+d.slaH);
        if ((d.nome || '').trim().length < 3 || !(sl >= 1 && sl <= 2160)) { $('#ft-err', m).classList.remove('hide'); return; }
        const v = { nome: d.nome.trim(), depto: d.depto, slaH: sl, docs: (d.docs || '').trim() || 'Sem documentos obrigatórios.', ativo: !!d.ativo };
        if (ed) {
          Object.assign(t, v);
          S.chamados.filter(c => c.tipoId === t.id && !FINAL.has(c.status)).forEach(c => { c.prazo = calcPrazo(c); });
        } else S.tipos.push({ id: 't' + uid(), ...v });
        save(); closeModal(); render(); toast(ed ? 'Tipo atualizado. Prazos em andamento recalculados.' : 'Tipo criado.');
      };
    });
}

/* ---------- relatórios ---------- */
V.relatorios = () => {
  const all = S.chamados, at = all.filter(c => !FINAL.has(c.status)), fin = all.filter(c => c.resolvidoEm);
  const ok = fin.filter(c => c.resolvidoEm <= c.prazo).length;
  const tm = fin.length ? fin.reduce((s, c) => s + (c.resolvidoEm - c.criadoEm), 0) / fin.length : 0;
  const notas = all.filter(c => c.avaliacao);
  const media = notas.length ? (notas.reduce((s, c) => s + c.avaliacao, 0) / notas.length).toFixed(1).replace('.', ',') : '—';
  const bars = (rows, max, cls = '') => `<div class="bars">${rows.map(([l, v, c2]) => `<div class="bar"><span>${esc(l)}</span><span class="tr"><span class="fl ${c2 || cls}" style="width:${max ? v / max * 100 : 0}%"></span></span><span class="v">${v}</span></div>`).join('')}</div>`;
  const porSt = STATUS.map(s => [s, all.filter(c => c.status === s).length]);
  const porDep = DEPTOS.map(d => [d, all.filter(c => tipo(c.tipoId).depto === d).length]);
  const slaDep = DEPTOS.map(d => { const f = fin.filter(c => tipo(c.tipoId).depto === d); return [d, f.length ? Math.round(f.filter(c => c.resolvidoEm <= c.prazo).length / f.length * 100) : null]; }).filter(r => r[1] !== null);
  const vencDep = DEPTOS.map(d => [d, at.filter(c => tipo(c.tipoId).depto === d && sla(c).venc).length, 'bad']);
  const evs = all.flatMap(c => c.eventos.map(e => ({ ...e, p: c.protocolo }))).sort((a, b) => b.em - a.em).slice(0, 25);
  return `<div class="wrap">
    <div class="page-head"><div><h1>Relatórios e auditoria</h1><p class="mut" style="margin:6px 0 0">Situação atual de todos os ${all.length} chamados registrados.</p></div><button class="btn ghost" type="button" data-act="csv">Exportar CSV</button></div>
    <div class="kpis">
      <div class="kpi"><b>${all.length}</b><span>chamados no total</span></div>
      <div class="kpi"><b>${at.length}</b><span>em andamento</span></div>
      <div class="kpi ok"><b>${fin.length ? Math.round(ok / fin.length * 100) : 100}%</b><span>resolvidos no prazo (${ok} de ${fin.length})</span></div>
      <div class="kpi"><b>${fin.length ? dur(tm) : '—'}</b><span>tempo médio de resolução</span></div>
      <div class="kpi"><b>${media}</b><span>satisfação média (${notas.length} avaliações)</span></div>
    </div>
    <div class="rep">
      <div class="card"><h3>Chamados por status</h3>${bars(porSt, Math.max(...porSt.map(r => r[1])))}</div>
      <div class="card"><h3>Chamados por departamento</h3>${bars(porDep, Math.max(...porDep.map(r => r[1])))}</div>
      <div class="card"><h3>SLA vencido em aberto, por departamento</h3>${bars(vencDep, Math.max(1, ...vencDep.map(r => r[1])))}</div>
      <div class="card"><h3>Cumprimento do SLA por departamento (%)</h3>${slaDep.length ? bars(slaDep.map(([d, v]) => [d, v, v < 70 ? 'bad' : v < 90 ? 'warn' : '']), 100) : '<p class="mut">Ainda não há chamados resolvidos.</p>'}</div>
      <div class="card" style="grid-column:1/-1"><h3>Trilha de auditoria — últimas ações</h3><p class="mut small">Inclui notas internas. Registros não podem ser editados pela interface.</p>
        <ul class="audit">${evs.map(e => `<li><span class="mut nowrap">${dt(e.em)}</span><span><span class="proto">${esc(e.p)}</span> · <b>${esc(e.autor)}</b> (${esc(e.papel)}) — ${esc(e.k === 'msg' ? 'enviou mensagem' : e.k === 'nota' ? 'registrou nota interna' : e.txt)}</span></li>`).join('')}</ul></div>
    </div></div>`;
};

/* ---------- CSV ---------- */
function csv() {
  const lista = $('#rows') ? filtrar() : S.chamados;
  const cel = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const linhas = [['Protocolo', 'Aluno', 'Matrícula', 'Tipo', 'Departamento', 'Prioridade', 'Status', 'Responsável', 'Aberto em', 'Prazo', 'Concluído em', 'SLA', 'Avaliação'].map(cel).join(';')]
    .concat(lista.map(c => [c.protocolo, aluno(c.alunoId).nome, aluno(c.alunoId).matricula, tipo(c.tipoId).nome, tipo(c.tipoId).depto, c.prioridade, c.status, servidor(c.responsavelId)?.nome || '', dt(c.criadoEm), dt(prazoEf(c)), c.resolvidoEm ? dt(c.resolvidoEm) : '', sla(c).txt, c.avaliacao || ''].map(cel).join(';')));
  const txt = '﻿' + linhas.join('\n');
  modal('Exportar chamados (CSV)', `<p class="mut">${lista.length} chamado${lista.length === 1 ? '' : 's'}${$('#rows') ? ' com os filtros atuais' : ''}. Separador ponto e vírgula, pronto para o Excel.</p><textarea class="input" readonly style="min-height:180px;font-size:13px;font-family:ui-monospace,monospace">${esc(txt.slice(1))}</textarea>`,
    `<button class="btn ghost" type="button" id="csv-copy">Copiar</button><button class="btn" type="button" id="csv-dl">Baixar arquivo</button>`,
    m => {
      $('#csv-copy', m).onclick = async () => { try { await navigator.clipboard.writeText(txt.slice(1)); toast('CSV copiado.'); } catch { $('textarea', m).select(); toast('Selecionei o texto: use Ctrl+C.', true); } };
      $('#csv-dl', m).onclick = () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = 'chamados-solicitaif.csv'; document.body.append(a); a.click(); a.remove(); toast('Download iniciado. Se nada acontecer, use Copiar.'); } catch { toast('Este ambiente bloqueia downloads: use Copiar.', true); } };
    });
}

/* ================= roteador ================= */
const PRECISA = { aluno: 'aluno', 'aluno-nova': 'aluno', secretaria: 'servidor', tipos: 'servidor', relatorios: 'servidor' };
function render() {
  let r = (location.hash || '#inicio').slice(1) || 'inicio';
  if (!V[r] && !r.startsWith('chamado-')) r = 'inicio';
  const need = r.startsWith('chamado-') ? 'aluno' : PRECISA[r];
  if (need && sess?.papel !== need) {
    if (location.hash !== '#entrar') { toast(need === 'aluno' ? 'Entre como aluno para continuar.' : 'Entre como servidor da secretaria para continuar.'); location.hash = 'entrar'; }
    return;
  }
  header(r);
  document.body.classList.remove('lock');
  $('#app').innerHTML = r.startsWith('chamado-') ? V_chamado(r.slice(8)) : V[r]();
  if (r === 'secretaria') refreshSec();
  document.title = { inicio: 'SolicitaIF — Solicitações Discentes', entrar: 'Entrar — SolicitaIF', aluno: 'Meus chamados — SolicitaIF', 'aluno-nova': 'Nova solicitação — SolicitaIF', secretaria: 'Painel — SolicitaIF', tipos: 'Tipos e SLA — SolicitaIF', relatorios: 'Relatórios — SolicitaIF' }[r] || 'Chamado — SolicitaIF';
}
let lastRoute = '';
function onRoute() {
  const r = location.hash;
  if (r !== lastRoute) { nota = 0; window.scrollTo(0, 0); }
  lastRoute = r;
  render();
  if (r !== '' && r !== '#inicio') $('#app').focus({ preventScroll: true });
}
function login(papel, id, go) {
  setSess({ papel, id });
  sel = null;
  const alvo = go || (papel === 'aluno' ? 'aluno' : 'secretaria');
  if (location.hash === '#' + alvo) render(); else location.hash = alvo;
  toast(`Entrou como ${papel === 'aluno' ? 'aluno' : 'servidor'}: ${me().nome}.`);
}

/* ================= eventos ================= */
document.addEventListener('click', async e => {
  if (e.target.closest('.nav a, .brand')) $('#top').classList.remove('open');
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, c = sel && chamado(sel);
  switch (a) {
    case 'menu': { const t = $('#top'); t.classList.toggle('open'); b.setAttribute('aria-expanded', t.classList.contains('open')); break; }
    case 'demo-aluno': login('aluno', sess?.papel === 'aluno' ? sess.id : 'a1', b.dataset.go); break;
    case 'demo-servidor': login('servidor', sess?.papel === 'servidor' ? sess.id : 's1', b.dataset.go); break;
    case 'sair': setSess(null); location.hash = 'inicio'; render(); toast('Sessão encerrada.'); break;
    case 'reset':
      if (await confirmar('Restaurar dados de demonstração?', 'Todos os chamados e tipos voltam ao estado inicial. O que você criou será apagado.', 'Restaurar', true)) {
        store.del(DKEY); store.del(FKEY); F = { ...F0 }; sel = null; seed(); render(); toast('Dados de demonstração restaurados.');
      } break;
    case 'modal-close': closeModal(); break;
    case 'modal-bg': if (e.target === b) closeModal(); break;
    case 'faluno': fAluno = b.dataset.v; render(); break;
    case 'rm-file': rasc.anexos.splice(+b.dataset.i, 1); store.set(DKEY, rasc); $('#n-files').innerHTML = filesHtml(rasc.anexos); break;
    case 'limpar-rasc': store.del(DKEY); render(); break;
    case 'nota': nota = +b.dataset.v; render(); break;
    case 'confirmar': { const ch = chamado(b.dataset.id); if (!nota) { toast('Escolha uma nota de 1 a 5 antes de encerrar.', true); break; } act(ch, quem(), 'rate', nota); act(ch, quem(), 'st', 'Fechado'); save(); nota = 0; render(); toast('Obrigado! Chamado encerrado.'); break; }
    case 'reabrir': { const ch = chamado(b.dataset.id); act(ch, quem(), 'st', 'Em análise'); save(); render(); toast('Chamado reaberto. Explique o que ficou pendente.'); $('#ra')?.focus(); break; }
    case 'cancelar': { const ch = chamado(b.dataset.id); if (await confirmar('Cancelar solicitação?', `O chamado ${ch.protocolo} será cancelado e não poderá ser reaberto.`, 'Cancelar solicitação', true)) { act(ch, quem(), 'st', 'Cancelado'); save(); render(); toast('Solicitação cancelada.'); } break; }
    case 'sel': sel = b.dataset.id; $$('.trow').forEach(r => r.setAttribute('aria-current', r.dataset.id === sel)); refreshDetail(); if (innerWidth <= 1000) $('.back-row button')?.focus(); break;
    case 'unsel': { const id = sel; sel = null; refreshDetail(); $$('.trow').forEach(r => r.setAttribute('aria-current', 'false')); $(`.trow[data-id="${id}"]`)?.focus(); break; }
    case 'kpi': F.status = b.dataset.v; store.set(FKEY, F); refreshSec(); break;
    case 'limpar-f': F = { ...F0 }; store.set(FKEY, F); $('#f-q').value = ''; refreshSec(); break;
    case 'aba': aba = b.dataset.v; refreshDetail(); $('#d-txt')?.focus(); break;
    case 'assumir': act(c, quem(), 'atr', sess.id); if (c.status === 'Aberto') act(c, quem(), 'st', 'Em análise'); save(); refreshSec(); toast('Chamado atribuído a você.'); break;
    case 'fechar': if (await confirmar('Fechar chamado?', `O chamado ${c.protocolo} será encerrado. O aluno verá o status "Fechado".`, 'Fechar chamado')) { act(c, quem(), 'st', 'Fechado'); save(); refreshSec(); toast('Chamado fechado.'); } break;
    case 'editar': formChamado(c); break;
    case 'excluir': if (await confirmar('Excluir chamado?', `O chamado ${c.protocolo} e todo o seu histórico serão removidos definitivamente. Prefira "Cancelado" ou "Fechado" para manter a rastreabilidade.`, 'Excluir definitivamente', true)) { S.chamados = S.chamados.filter(x => x.id !== c.id); sel = null; save(); refreshSec(); toast('Chamado excluído.'); } break;
    case 'balcao': formChamado(null); break;
    case 'csv': csv(); break;
    case 'tipo-novo': formTipo(null); break;
    case 'tipo-edit': formTipo(S.tipos.find(t => t.id === b.dataset.id)); break;
    case 'tipo-del': {
      const t = S.tipos.find(x => x.id === b.dataset.id), n = S.chamados.filter(x => x.tipoId === t.id).length;
      if (n) { if (await confirmar('Tipo em uso', `"${t.nome}" está em ${n} chamado(s) e não pode ser excluído sem perder a rastreabilidade. Deseja desativá-lo? Ele deixa de aparecer no portal do aluno.`, 'Desativar tipo')) { t.ativo = false; save(); render(); toast('Tipo desativado.'); } }
      else if (await confirmar('Excluir tipo?', `"${t.nome}" será removido.`, 'Excluir', true)) { S.tipos = S.tipos.filter(x => x !== t); save(); render(); toast('Tipo excluído.'); }
      break;
    }
  }
});

document.addEventListener('change', e => {
  const el = e.target;
  if (el.closest('[data-form="filtros"]') && el.name && el.name !== 'q') { F[el.name] = el.value; store.set(FKEY, F); refreshSec(); return; }
  if (el.id === 'f-ord') { F.ord = el.value; store.set(FKEY, F); refreshSec(); return; }
  if (el.dataset.ch && sel) {
    const c = chamado(sel);
    act(c, quem(), el.dataset.ch, el.value || null);
    save(); refreshSec(); toast('Chamado atualizado.'); return;
  }
  if (el.id === 'd-tpl' && el.value !== '') { const t = $('#d-txt'); t.value = (t.value ? t.value + '\n' : '') + RESPOSTAS[+el.value]; el.value = ''; t.focus(); return; }
  if (el.id === 'n-tipo') { rasc.tipoId = el.value; store.set(DKEY, rasc); $('#n-aside').innerHTML = tipoAside(el.value); el.classList.remove('bad'); $('[data-err="tipoId"]').classList.add('hide'); return; }
  if (el.id === 'n-file') {
    for (const f of el.files) {
      if (f.size > 10 * 1024 * 1024) { toast(`${f.name} passa de 10 MB.`, true); continue; }
      rasc.anexos.push({ nome: f.name, tam: f.size });
    }
    el.value = ''; store.set(DKEY, rasc); $('#n-files').innerHTML = filesHtml(rasc.anexos);
  }
});

let tq;
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'f-q') { clearTimeout(tq); tq = setTimeout(() => { F.q = el.value; store.set(FKEY, F); refreshSec(); }, 150); }
  if (el.id === 'qa') { qAluno = el.value; $('#alist').innerHTML = alunoLista(S.chamados.filter(c => c.alunoId === sess.id)); }
  if (el.form?.dataset.form === 'nova' && (el.name === 'assunto' || el.name === 'descricao')) {
    rasc[el.name] = el.value; store.set(DKEY, rasc);
    if (el.name === 'descricao') $('#n-count').textContent = el.value.length;
  }
});

document.addEventListener('submit', e => {
  const f = e.target, k = f.dataset.form; if (!k) return;
  e.preventDefault();
  if (k === 'login-aluno') login('aluno', f.who.value);
  if (k === 'login-servidor') login('servidor', f.who.value);
  if (k === 'nova') {
    const d = { tipoId: f.tipoId.value, assunto: f.assunto.value.trim(), descricao: f.descricao.value.trim() };
    const erros = { tipoId: !S.tipos.some(t => t.id === d.tipoId && t.ativo), assunto: d.assunto.length < 5, descricao: d.descricao.length < 15, decl: !f.decl.checked };
    let primeiro = null;
    for (const [n, bad] of Object.entries(erros)) {
      $(`[data-err="${n}"]`, f).classList.toggle('hide', !bad);
      f[n].classList?.toggle('bad', bad);
      if (bad && !primeiro) primeiro = f[n];
    }
    if (primeiro) { primeiro.focus(); return; }
    const c = novoChamado({ ...d, alunoId: sess.id, anexos: rasc.anexos });
    save(); store.del(DKEY);
    toast(`Solicitação enviada! Protocolo ${c.protocolo}.`);
    location.hash = 'chamado-' + c.id;
  }
  if (k === 'resp-aluno') {
    const c = chamado(f.dataset.id), txt = f.txt.value.trim(), arq = f.arq.files[0];
    if (!txt && !arq) { toast('Escreva uma mensagem ou anexe um arquivo.', true); return; }
    if (arq) act(c, quem(), 'anexo', { nome: arq.name, tam: arq.size });
    if (txt) act(c, quem(), 'msg', txt);
    if (c.status === 'Aguardando aluno') act(c, { papel: 'sistema' }, 'st', 'Em análise');
    save(); render(); toast('Mensagem enviada à secretaria.');
  }
  if (k === 'resp-sec') {
    const c = chamado(sel), txt = f.txt.value.trim(), then = e.submitter?.dataset.then;
    if (!txt) { toast('Escreva o texto antes de enviar.', true); f.txt.focus(); return; }
    if (aba === 'nota') act(c, quem(), 'nota', txt);
    else {
      if (!c.responsavelId) act(c, quem(), 'atr', sess.id);
      act(c, quem(), 'msg', txt);
      if (then) act(c, quem(), 'st', then);
      else if (c.status === 'Aberto') act(c, quem(), 'st', 'Em análise');
    }
    save(); refreshSec(); toast(aba === 'nota' ? 'Nota interna salva.' : 'Resposta enviada ao aluno.');
  }
});

document.addEventListener('keydown', e => {
  const m = $('#modal-root .modal');
  if (e.key === 'Tab' && m) {
    const f = $$('a[href],button:not([disabled]),input:not([type=hidden]),select,textarea', m).filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    else if (!m.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
  }
  if (e.key === 'Escape') {
    if ($('#modal-root').children.length) closeModal();
    else if ($('#dpanel.open') && innerWidth <= 1000) { sel = null; refreshDetail(); $$('.trow').forEach(r => r.setAttribute('aria-current', 'false')); }
    else $('#top').classList.remove('open');
  }
});
addEventListener('hashchange', () => { $('#top').classList.remove('open'); onRoute(); });

/* sincroniza abas abertas e atualiza contagens de SLA a cada minuto */
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { load(); if (!$('#modal-root').children.length && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) (location.hash === '#secretaria' ? refreshSec() : render()); } });
setInterval(() => {
  const ae = document.activeElement, h = location.hash || '#inicio';
  if ($('#modal-root').children.length || (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) return;
  if (h === '#secretaria') refreshSec(); else if (['#inicio', '#aluno', '#relatorios'].includes(h)) render();
}, 60e3);

load();
onRoute();
}
