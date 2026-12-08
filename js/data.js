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
/* Concorrência entre abas (controle otimista): cada gravação aumenta DB.rev e publica o número
   em REV_KEY. Antes de cada ação a aba confere se outra aba gravou depois dela (sincronizar);
   na gravação, se ainda assim houver uma revisão mais nova, não sobrescreve: recarrega e avisa. */
const REV_KEY = 'solicitaif:rev';
let revBase = 0;

function novoBanco() {
  return {
    v: 3, seq: 0, criadoEm: Date.now(),
    usuarios: [],
    tipos: TIPOS_PADRAO.map(([nome, depto, slaH, docs]) => ({ id: uid('t'), nome, depto, slaH, docs, ativo: true })),
    chamados: [],
    logs: [],
    semExpediente: [],   // dias sem expediente cadastrados pelo administrador (recesso, feriado transferido)
    calendario: 2        // prazos em dias úteis
  };
}
/** Carrega o banco do navegador, descarta formatos antigos e aplica rotinas automáticas. */
function carregar() {
  const rev = +(store.get(REV_KEY) || 0);                // lida antes do banco: numa corrida, o erro é acusar conflito, nunca sobrescrever
  const d = store.get(DB_KEY);
  const valido = d && d.v === 3 && ['usuarios', 'tipos', 'chamados', 'logs'].every(k => Array.isArray(d[k]));
  DB = valido ? d : novoBanco();
  revBase = Math.max(DB.rev || 0, rev);                 // esta aba tem tudo o que estava gravado até aqui
  ['solicitaif:v1', 'solicitaif:v2', 'solicitaif:rascunho'].forEach(k => store.del(k));   // versões antigas do protótipo
  let ajustou = false;
  if (!Array.isArray(DB.semExpediente)) { DB.semExpediente = []; ajustou = true; }
  if (DB.calendario !== 2) {                       // prazos antigos eram em horas corridas: recalcula em dias úteis
    DB.chamados.filter(c => !c.resolvidoEm && c.status !== 'Cancelado').forEach(c => { c.prazo = calcPrazo(c); });
    DB.calendario = 2; ajustou = true;
  }
  const fechou = fecharVencidos(), migrou = garantirAdmin();
  if (!valido || fechou || migrou || ajustou) salvar();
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
  const guardada = +(store.get(REV_KEY) || 0);
  if (guardada > revBase) {                               // outra aba gravou no mesmo instante: não apaga a mudança dela
    carregar();
    toast('Outra aba alterou os dados no mesmo instante. Confira a tela e refaça a última ação.', true);
    return false;
  }
  DB.rev = Math.max(guardada, revBase) + 1;
  if (!store.set(DB_KEY, DB)) {
    toast(store.erro?.name === 'QuotaExceededError'
      ? 'O espaço do navegador para o SolicitaIF acabou. O administrador pode exportar um backup e excluir chamados antigos.'
      : 'Não foi possível salvar no navegador (modo privado?). Os dados valem só até fechar a aba.', true);
    return false;
  }
  store.set(REV_KEY, DB.rev); revBase = DB.rev;
  return true;
}
/** Chamado no início de cada ação do usuário: traz a versão mais nova se outra aba gravou e o aviso ainda não chegou. */
function sincronizar() {
  if (+(store.get(REV_KEY) || 0) > revBase) { carregar(); return true; }
  return false;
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

/* ---------- calendário de expediente (RN22) ----------
   O prazo só corre em dias úteis. Fonte: Portaria MGI nº 11.460/2025 (feriados nacionais
   e pontos facultativos federais), que manda os órgãos federais observarem também os
   feriados estaduais e municipais do local; Lei Orgânica e decretos do Município de Manaus. */
const FERIADOS_FIXOS = {
  '01-01': 'Confraternização Universal', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho',
  '09-05': 'Elevação do Amazonas à categoria de Província', '09-07': 'Independência do Brasil',
  '10-12': 'Nossa Senhora Aparecida', '10-24': 'Aniversário de Manaus', '11-02': 'Finados',
  '11-15': 'Proclamação da República', '11-20': 'Dia Nacional de Zumbi e da Consciência Negra',
  '12-08': 'Nossa Senhora da Conceição (Manaus)', '12-25': 'Natal'
};
/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher) — base dos feriados móveis. */
function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}
const chaveDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const _feriados = {};
function feriadosDoAno(ano) {
  if (_feriados[ano]) return _feriados[ano];
  const m = {};
  for (const [md, nome] of Object.entries(FERIADOS_FIXOS)) m[`${ano}-${md}`] = nome;
  const p = pascoa(ano), movel = (n, nome) => { m[chaveDia(new Date(ano, p.getMonth(), p.getDate() + n))] = nome; };
  movel(-48, 'Carnaval'); movel(-47, 'Carnaval'); movel(-2, 'Paixão de Cristo'); movel(60, 'Corpus Christi');
  return (_feriados[ano] = m);
}
/** Motivo de não haver expediente no dia (fim de semana, feriado ou dia cadastrado pelo administrador); '' se é dia útil. */
function semExpediente(d) {
  const dt = d instanceof Date ? d : new Date(d), k = chaveDia(dt), w = dt.getDay();
  const extra = (DB?.semExpediente || []).find(x => x.data === k);
  if (extra) return extra.motivo;
  const feriado = feriadosDoAno(dt.getFullYear())[k];
  if (feriado) return feriado;
  return w === 0 ? 'Domingo' : w === 6 ? 'Sábado' : '';
}
/** "Nossa Senhora da Conceição (Manaus)" → "Nossa Senhora da Conceição"; "Sábado" → "sábado". */
const motivoCurto = m => { const s = String(m || '').replace(/\s*\(.*\)$/, ''); return /^(Sábado|Domingo)$/.test(s) ? s.toLowerCase() : s; };
const fimDoDia = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); };
/** Tempo útil (ms) entre dois instantes: dias sem expediente não contam. */
function utilEntre(a, b) {
  let t = a, total = 0;
  for (let i = 0; t < b && i < 20000; i++) { const ate = Math.min(fimDoDia(t), b); if (!semExpediente(t)) total += ate - t; t = ate; }
  return total;
}
/** Instante em que se completam `ms` de tempo útil a partir de `a`. */
function somarUteis(a, ms) {
  let t = a, resto = ms;
  for (let i = 0; i < 20000; i++) {
    const fim = fimDoDia(t);
    // um prazo que fecha exatamente na virada do dia termina no fim do dia útil (sexta 23:59), não no sábado 00:00
    if (!semExpediente(t)) { if (t + resto <= fim) return t + resto === fim ? fim - 1 : t + resto; resto -= fim - t; }
    t = fim;
  }
  return t;
}

/* ---------- prazos (SLA) ---------- */
const slaMs = c => tipo(c.tipoId).slaH * PFAT[c.prioridade] * H;
const calcPrazo = c => somarUteis(c.criadoEm, slaMs(c) + (c.pausado || 0));
/** Prazo efetivo: enquanto aguarda o aluno, o relógio do SLA fica parado (o tempo útil restante é preservado). */
const prazoEf = c => c.pausaDesde ? somarUteis(Math.max(Date.now(), c.pausaDesde), utilEntre(c.pausaDesde, c.prazo)) : c.prazo;

function sla(c) {
  if (c.status === 'Cancelado') return { k: 'na', txt: 'Cancelado' };
  if (c.resolvidoEm) return c.resolvidoEm <= c.prazo ? { k: 'ok', txt: 'No prazo', fim: 1 } : { k: 'bad', txt: 'Fora do prazo', fim: 1 };
  if (c.pausaDesde) return { k: 'pause', txt: 'Prazo pausado', pausa: 1 };
  const agora = Date.now(), left = c.prazo - agora;
  if (left < 0) return { k: 'bad', txt: 'Vencido há ' + dur(left), venc: 1 };
  const util = utilEntre(agora, c.prazo);                 // risco medido em tempo útil: sexta à noite com prazo na segunda não é "folga"
  if (util < slaMs(c) * REGRAS.RISCO_FRACAO || util < REGRAS.RISCO_MIN_H * H) return { k: 'warn', txt: 'Vence em ' + dur(left), risco: 1 };
  return { k: 'ok', txt: 'Faltam ' + dur(left) };
}
/** Fração do prazo já consumida (0–1), para a barra de progresso. */
function consumo(c) {
  if (c.resolvidoEm || c.status === 'Cancelado') return 1;
  const gasto = utilEntre(c.criadoEm, c.pausaDesde || Date.now()) - (c.pausado || 0);
  return Math.max(0, Math.min(1, gasto / slaMs(c)));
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
/* ---------- novidades (RF28): o que mudou desde a última vez que a pessoa abriu o chamado ----------
   Guardado por pessoa, fora do banco: abrir um chamado não é uma alteração do sistema. */
const VISTO_KEY = id => 'solicitaif:visto:' + id;
function vistos(u) {
  let m = store.get(VISTO_KEY(u.id));
  if (!m || typeof m !== 'object') { m = { _desde: Date.now() }; store.set(VISTO_KEY(u.id), m); }   // só conta o que acontecer daqui em diante
  return m;
}
/** Há registro de outra pessoa (ou do sistema) depois da última visita? Notas internas não contam para o aluno. */
function naoLido(c, u, m = vistos(u)) {
  if (!u) return false;
  const desde = m[c.id] ?? (u.papel === 'aluno' ? Math.max(m._desde, c.criadoEm) : m._desde);
  return c.eventos.some(e => e.em > desde && e.autorId !== u.id && !(u.papel === 'aluno' && e.interno));
}
function marcarVisto(c, u) {
  if (!c || !u) return;
  const m = vistos(u);
  if (naoLido(c, u, m) || !(c.id in m)) { m[c.id] = Date.now(); store.set(VISTO_KEY(u.id), m); }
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
  // sempre altera o chamado do banco atual: uma referência guardada antes de recarregar (outra aba) não perde a mudança
  c = DB.chamados.find(x => x.id === c.id) || c;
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
      if (de === 'Aguardando aluno' && c.pausaDesde) { c.pausado += utilEntre(c.pausaDesde, at); c.prazo = calcPrazo(c); c.pausaDesde = null; }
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
    tempoMedio: fin.length ? fin.reduce((s, c) => s + Math.max(0, utilEntre(c.criadoEm, c.resolvidoEm) - (c.pausado || 0)), 0) / fin.length : null,
    media: notas.length ? notas.reduce((s, c) => s + c.avaliacao, 0) / notas.length : null,
    nAval: notas.length
  };
}
