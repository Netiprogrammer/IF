/* =====================================================================
   SolicitaIF · testes de unidade das regras de negócio
   Uso: node --test tests/        (Node 18+, sem dependências)
   Carrega core.js, data.js e auth.js num contexto isolado, com
   armazenamento e relógio simulados.
   ===================================================================== */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');

const H = 3600e3;
const ARQS = ['core.js', 'data.js', 'auth.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'));

/** Cria um "navegador" novo: armazenamento vazio e relógio controlável. */
function ambiente() {
  const relogio = { t: Date.UTC(2026, 11, 1, 12) };
  class FakeDate extends Date {
    constructor(...a) { super(...(a.length ? a : [relogio.t])); }
    static now() { return relogio.t; }
  }
  const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
  const ctx = vm.createContext({ Date: FakeDate, Intl, TextEncoder, crypto: globalThis.crypto, localStorage: mem(), sessionStorage: mem(), Math, JSON, String, Number, Object, Array, Set, Map, Uint8Array, Uint32Array, DataView, parseInt, toast() {} });
  for (const src of ARQS) vm.runInContext(src, ctx);
  const ev = code => vm.runInContext(code, ctx);
  ev('carregar()');
  const avancar = horas => { relogio.t += horas * H; };
  return { ev, avancar, relogio };
}
/** Cria um aluno e um servidor e devolve os ids. */
function comUsuarios(e) {
  const a = e.ev(`cadastrar({ papel: 'aluno', nome: 'Ana Lima', email: 'ana@x.com', matricula: '2024004101', curso: 'Engenharia de Software', senha: 'abc12345', senha2: 'abc12345', termos: true }).u.id`);
  const s = e.ev(`cadastrar({ papel: 'servidor', nome: 'Márcia Oliveira', email: 'marcia@ifam.edu.br', siape: '1234567', setor: 'Registro Acadêmico', codigo: 'SECRETARIA2026', senha: 'abc12345', senha2: 'abc12345', termos: true }).u.id`);
  return { a, s };
}
const abrir = (e, a, tipoNome = 'Histórico escolar', prioridade = 'Normal') =>
  e.ev(`(() => { const t = DB.tipos.find(t => t.nome === ${JSON.stringify(tipoNome)}); return novoChamado({ alunoId: '${a}', tipoId: t.id, assunto: 'Pedido de teste', descricao: 'Descrição com mais de quinze caracteres.', prioridade: '${prioridade}' }, '${a}').id; })()`);

test('SHA-256 confere com os vetores oficiais do NIST', () => {
  const { ev } = ambiente();
  assert.equal(ev(`sha256('abc')`), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(ev(`sha256('')`), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(ev(`sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')`), '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
});

test('cadastro valida campos, exige código institucional e impede duplicidade (RF01, RF02, RN11)', () => {
  const e = ambiente();
  const erros = e.ev(`cadastrar({ papel: 'aluno', nome: 'Ana', email: 'x', matricula: '12', curso: '', senha: '123', senha2: '321', termos: false }).erros`);
  assert.deepEqual(Object.keys(erros).sort(), ['curso', 'email', 'matricula', 'nome', 'senha', 'senha2', 'termos']);
  assert.ok(e.ev(`cadastrar({ papel: 'servidor', nome: 'Rui Costa', email: 'r@x.com', siape: '1234567', setor: 'Registro Acadêmico', codigo: 'errado', senha: 'abc12345', senha2: 'abc12345', termos: true }).erros.codigo`));
  comUsuarios(e);
  assert.match(e.ev(`cadastrar({ papel: 'aluno', nome: 'Outra Pessoa', email: 'ANA@x.com', matricula: '2024004101', curso: 'Engenharia de Software', senha: 'abc12345', senha2: 'abc12345', termos: true }).erros.email`), /já tem conta/);
});

test('senha nunca é guardada em texto e cada conta tem sal próprio (RNF03)', () => {
  const e = ambiente(); comUsuarios(e);
  const [u1, u2] = e.ev('DB.usuarios.map(u => ({ senha: u.senha, sal: u.sal }))');
  assert.notEqual(u1.senha, 'abc12345');
  assert.match(u1.senha, /^[0-9a-f]{64}$/);
  assert.notEqual(u1.sal, u2.sal);
  assert.notEqual(u1.senha, u2.senha, 'mesma senha, hashes diferentes por causa do sal');
});

test('login por e-mail, matrícula e SIAPE; bloqueio após 5 erros (RF03, RNF03)', () => {
  const e = ambiente(); comUsuarios(e);
  assert.ok(e.ev(`entrar('ana@x.com', 'abc12345').u`));
  assert.ok(e.ev(`entrar('2024004101', 'abc12345').u`));
  assert.ok(e.ev(`entrar('1234567', 'abc12345').u`));
  for (let i = 0; i < 5; i++) assert.match(e.ev(`entrar('ana@x.com', 'errada99').erro`), /incorretos/);
  assert.match(e.ev(`entrar('ana@x.com', 'abc12345').erro`), /Aguarde/);
  e.avancar(1);
  assert.ok(e.ev(`entrar('ana@x.com', 'abc12345').u`), 'libera depois do bloqueio');
});

test('conta desativada não entra (RN13) e senha temporária exige troca (RN14)', () => {
  const e = ambiente(); const { a } = comUsuarios(e);
  e.ev(`usuario('${a}').ativo = false`);
  assert.match(e.ev(`entrar('ana@x.com', 'abc12345').erro`), /desativada/);
  e.ev(`usuario('${a}').ativo = true`);
  const tmp = e.ev(`senhaTemporaria(usuario('${a}'))`);
  assert.ok(e.ev(`entrar('ana@x.com', ${JSON.stringify(tmp)}).u.senhaTemp`));
  assert.ok(e.ev(`trocarSenha(usuario('${a}'), ${JSON.stringify(tmp)}, 'novaSenha99', 'novaSenha99').ok`));
  assert.equal(e.ev(`usuario('${a}').senhaTemp`), undefined);
});

test('protocolo sequencial e prazo calculado pela prioridade (RF06, RN02)', () => {
  const e = ambiente(); const { a } = comUsuarios(e);
  const c1 = abrir(e, a, 'Histórico escolar', 'Normal');      // SLA 72 h
  const c2 = abrir(e, a, 'Histórico escolar', 'Urgente');     // 72 × 0,5 = 36 h
  const c3 = abrir(e, a, 'Histórico escolar', 'Baixa');       // 72 × 1,5 = 108 h
  const [p1, p2, p3] = [c1, c2, c3].map(id => e.ev(`chamado('${id}')`));
  assert.equal(p1.protocolo, '2026.00001');
  assert.equal(p2.protocolo, '2026.00002');
  assert.equal(p1.prazo - p1.criadoEm, 72 * H);
  assert.equal(p2.prazo - p2.criadoEm, 36 * H);
  assert.equal(p3.prazo - p3.criadoEm, 108 * H);
});

test('máquina de estados recusa transições inválidas (RN03)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const id = abrir(e, a);
  const st = v => e.ev(`act(chamado('${id}'), '${s}', 'st', '${v}')`);
  assert.equal(st('Fechado'), false, 'Aberto não vai direto para Fechado');
  assert.equal(st('Em análise'), true);
  assert.equal(st('Aberto'), false, 'não volta para Aberto');
  assert.equal(st('Resolvido'), true);
  assert.equal(st('Fechado'), true);
  for (const v of ['Em análise', 'Aguardando aluno', 'Resolvido', 'Cancelado']) assert.equal(st(v), false, 'Fechado é estado final');
});

test('aluno só cancela chamado Aberto, confirma ou reabre resolvido (RF09, RF10, RN09)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const id = abrir(e, a);
  e.ev(`act(chamado('${id}'), '${s}', 'st', 'Em análise')`);
  assert.equal(e.ev(`act(chamado('${id}'), '${a}', 'st', 'Cancelado')`), false, 'depois da triagem o aluno não cancela');
  assert.equal(e.ev(`act(chamado('${id}'), '${a}', 'st', 'Resolvido')`), false, 'aluno não resolve o próprio chamado');
  e.ev(`act(chamado('${id}'), '${s}', 'st', 'Resolvido')`);
  assert.equal(e.ev(`act(chamado('${id}'), '${a}', 'st', 'Em análise')`), true, 'aluno pode reabrir');
  const id2 = abrir(e, a);
  assert.equal(e.ev(`act(chamado('${id2}'), '${a}', 'st', 'Cancelado')`), true);
});

test('prazo pausa enquanto aguarda o aluno e o tempo pausado é somado (RN04)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const id = abrir(e, a);                                   // prazo 72 h
  const prazo0 = e.ev(`chamado('${id}').prazo`);
  e.avancar(10); e.ev(`act(chamado('${id}'), '${s}', 'st', 'Aguardando aluno')`);
  assert.equal(e.ev(`sla(chamado('${id}')).pausa`), 1);
  e.avancar(30);                                            // 30 h parado
  assert.equal(e.ev(`prazoEf(chamado('${id}'))`), prazo0 + 30 * H, 'prazo efetivo anda junto durante a pausa');
  e.ev(`act(chamado('${id}'), null, 'st', 'Em análise')`);
  assert.equal(e.ev(`chamado('${id}').prazo`), prazo0 + 30 * H);
  assert.equal(e.ev(`chamado('${id}').pausado`), 30 * H);
  assert.equal(e.ev(`chamado('${id}').prazo - Date.now()`), 62 * H, 'restam 72 − 10 = 62 h de prazo útil');
});

test('situação do prazo: no prazo, em risco, vencido e cumprido (RN05)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const id = abrir(e, a);                                   // 72 h; risco quando faltam < 18 h
  const k = () => e.ev(`sla(chamado('${id}')).k`);
  assert.equal(k(), 'ok');
  e.avancar(55); assert.equal(k(), 'warn');
  e.avancar(20); assert.equal(k(), 'bad');
  e.ev(`act(chamado('${id}'), '${s}', 'st', 'Resolvido')`);
  assert.equal(e.ev(`sla(chamado('${id}')).txt`), 'Fora do prazo');
});

test('resolvido sem confirmação fecha sozinho depois de 7 dias (RN08)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const id = abrir(e, a);
  e.ev(`act(chamado('${id}'), '${s}', 'st', 'Resolvido')`);
  e.avancar(6 * 24); e.ev('fecharVencidos()');
  assert.equal(e.ev(`chamado('${id}').status`), 'Resolvido');
  e.avancar(2 * 24); assert.equal(e.ev('fecharVencidos()'), 1);
  assert.equal(e.ev(`chamado('${id}').status`), 'Fechado');
});

test('toda alteração gera registro de auditoria (RF20)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const id = abrir(e, a);
  e.ev(`act(chamado('${id}'), '${s}', 'atr', '${s}')`);
  e.ev(`act(chamado('${id}'), '${s}', 'nota', 'Conferir pauta.')`);
  const ev = JSON.parse(e.ev(`JSON.stringify(chamado('${id}').eventos.map(x => [x.k, x.autor, x.interno]))`));
  assert.deepEqual(ev.map(x => x[0]), ['criado', 'atribuicao', 'nota']);
  assert.equal(ev[1][1], 'Márcia Oliveira');
  assert.equal(ev[2][2], true, 'nota interna marcada como interna');
  assert.ok(e.ev('DB.logs.length') >= 2, 'cadastros registrados no log do sistema');
});

test('indicadores de SLA, tempo médio e satisfação (RF18)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const ok = abrir(e, a), late = abrir(e, a, 'Declaração de matrícula');   // 72 h e 24 h
  e.avancar(30);
  e.ev(`act(chamado('${ok}'), '${s}', 'st', 'Resolvido'); act(chamado('${late}'), '${s}', 'st', 'Resolvido'); act(chamado('${ok}'), '${a}', 'rate', 4)`);
  const k = e.ev('indicadores()');
  assert.equal(k.resolvidos, 2);
  assert.equal(k.noPrazo, 1);
  assert.equal(k.pctSla, 50);
  assert.equal(k.tempoMedio, 30 * H);
  assert.equal(k.media, 4);
});

test('dados persistem entre recarregamentos e formato inválido é descartado', () => {
  const e = ambiente(); const { a } = comUsuarios(e); abrir(e, a);
  e.ev('salvar(); carregar()');
  assert.equal(e.ev('DB.chamados.length'), 1);
  e.ev(`localStorage.setItem(DB_KEY, JSON.stringify({ v: 3, usuarios: 'quebrado' })); carregar()`);
  assert.equal(e.ev('DB.chamados.length'), 0);
  assert.equal(e.ev('DB.tipos.length'), 10, 'volta ao catálogo padrão');
});

/* ---------------- permissões por setor e perfil (RN15 a RN21) ---------------- */
/** Cria um servidor aprovado pelo administrador `adm`. */
function servidorAprovado(e, adm, nome, email, siape, setor) {
  const id = e.ev(`cadastrar({ papel: 'servidor', nome: ${JSON.stringify(nome)}, email: '${email}', siape: '${siape}', setor: ${JSON.stringify(setor)}, codigo: 'SECRETARIA2026', senha: 'abc12345', senha2: 'abc12345', termos: true }).u.id`);
  assert.ok(e.ev(`gerirConta(usuario('${adm}'), usuario('${id}'), 'aprovar').ok`));
  return id;
}

test('primeiro servidor vira administrador; os seguintes aguardam aprovação (RN16)', () => {
  const e = ambiente(); const { s } = comUsuarios(e);
  assert.equal(e.ev(`usuario('${s}').admin`), true);
  const r = e.ev(`cadastrar({ papel: 'servidor', nome: 'Lucas Martins', email: 'lucas@ifam.edu.br', siape: '7654321', setor: 'Tecnologia da Informação', codigo: 'SECRETARIA2026', senha: 'abc12345', senha2: 'abc12345', termos: true })`);
  assert.equal(r.pendente, true);
  assert.equal(r.u.admin, false);
  assert.match(e.ev(`entrar('lucas@ifam.edu.br', 'abc12345').erro`), /aguarda a aprovação/);
  assert.ok(e.ev(`gerirConta(usuario('${s}'), usuario('${r.u.id}'), 'aprovar').ok`));
  assert.ok(e.ev(`entrar('lucas@ifam.edu.br', 'abc12345').u`));
});

test('servidor só vê e atende chamados do próprio setor; administrador atende todos (RN15)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);                       // s: administrador, Registro Acadêmico
  const ti = servidorAprovado(e, s, 'Lucas Martins', 'lucas@ifam.edu.br', '7654321', 'Tecnologia da Informação');
  const historico = abrir(e, a, 'Histórico escolar');                            // Registro Acadêmico
  const acesso = abrir(e, a, 'Acesso a sistemas e e-mail institucional');        // Tecnologia da Informação
  assert.equal(e.ev(`PODE.verChamado(usuario('${ti}'), chamado('${historico}'))`), false);
  assert.equal(e.ev(`act(chamado('${historico}'), '${ti}', 'msg', 'Posso ajudar?')`), false, 'TI não responde chamado do Registro');
  assert.equal(e.ev(`act(chamado('${historico}'), '${ti}', 'st', 'Em análise')`), false, 'TI não muda status de chamado do Registro');
  assert.equal(e.ev(`visiveis(usuario('${ti}')).length`), 1);
  assert.equal(e.ev(`act(chamado('${acesso}'), '${ti}', 'st', 'Em análise')`), true);
  assert.equal(e.ev(`visiveis(usuario('${s}')).length`), 2, 'administrador supervisiona todos os setores');
  assert.equal(e.ev(`act(chamado('${historico}'), '${s}', 'atr', '${ti}')`), false, 'responsável precisa ser do setor do chamado');
  assert.equal(e.ev(`act(chamado('${acesso}'), '${s}', 'atr', '${ti}')`), true);
});

test('encaminhar para outro setor tira o chamado da fila de origem (RN20)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const ti = servidorAprovado(e, s, 'Lucas Martins', 'lucas@ifam.edu.br', '7654321', 'Tecnologia da Informação');
  const id = abrir(e, a, 'Acesso a sistemas e e-mail institucional');
  e.ev(`act(chamado('${id}'), '${ti}', 'atr', '${ti}')`);
  const tipoRA = e.ev(`DB.tipos.find(t => t.nome === 'Declaração de matrícula').id`);
  assert.equal(e.ev(`act(chamado('${id}'), '${ti}', 'edit', { tipoId: '${tipoRA}' })`), true);
  assert.equal(e.ev(`setorDe(chamado('${id}'))`), 'Registro Acadêmico');
  assert.equal(e.ev(`chamado('${id}').responsavelId`), null, 'responsável de outro setor é removido');
  assert.equal(e.ev(`PODE.verChamado(usuario('${ti}'), chamado('${id}'))`), false);
  assert.ok(e.ev(`chamado('${id}').eventos.some(x => x.k === 'encaminhado')`));
});

test('ninguém troca o próprio curso ou setor pela conta (RN17)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  e.ev(`atualizarConta(usuario('${a}'), { nome: 'Ana Lima', email: 'ana@x.com', curso: 'Técnico em Logística' })`);
  e.ev(`atualizarConta(usuario('${s}'), { nome: 'Márcia Oliveira', email: 'marcia@ifam.edu.br', setor: 'Tecnologia da Informação' })`);
  assert.equal(e.ev(`usuario('${a}').curso`), 'Engenharia de Software');
  assert.equal(e.ev(`usuario('${s}').setor`), 'Registro Acadêmico');
  assert.match(e.ev(`gerirConta(usuario('${s}'), usuario('${s}'), 'setor', 'Tecnologia da Informação').erro`), /própria conta/);
});

test('gestão de contas respeita o perfil (RN18)', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const ra = servidorAprovado(e, s, 'Rita Souza', 'rita@ifam.edu.br', '1111111', 'Registro Acadêmico');
  const ti = servidorAprovado(e, s, 'Lucas Martins', 'lucas@ifam.edu.br', '7654321', 'Tecnologia da Informação');
  assert.ok(e.ev(`gerirConta(usuario('${ra}'), usuario('${a}'), 'curso', 'Técnico em Informática').ok`), 'Registro Acadêmico muda curso de aluno');
  assert.match(e.ev(`gerirConta(usuario('${ti}'), usuario('${a}'), 'ativo', false).erro`), /não permite/, 'TI não desativa aluno');
  assert.match(e.ev(`gerirConta(usuario('${ra}'), usuario('${ti}'), 'setor', 'Registro Acadêmico').erro`), /não permite/, 'só administrador mexe em servidor');
  assert.ok(e.ev(`gerirConta(usuario('${s}'), usuario('${ti}'), 'setor', 'Coordenação de Curso').ok`));
  assert.equal(e.ev(`usuario('${ti}').setor`), 'Coordenação de Curso');
  assert.equal(e.ev(`PODE.verUsuarios(usuario('${ti}'))`), false);
  assert.equal(e.ev(`PODE.gerirTipos(usuario('${ra}'))`), false, 'catálogo é só do administrador (RN19)');
});

test('balcão só registra tipos do próprio setor e aluno só mexe no que é seu', () => {
  const e = ambiente(); const { a, s } = comUsuarios(e);
  const ti = servidorAprovado(e, s, 'Lucas Martins', 'lucas@ifam.edu.br', '7654321', 'Tecnologia da Informação');
  const tipoRA = e.ev(`DB.tipos.find(t => t.nome === 'Histórico escolar').id`);
  assert.equal(e.ev(`novoChamado({ alunoId: '${a}', tipoId: '${tipoRA}', assunto: 'Pedido de balcão', descricao: 'Descrição com mais de quinze caracteres.' }, '${ti}')`), null);
  const outro = e.ev(`cadastrar({ papel: 'aluno', nome: 'Caio Reis', email: 'caio@x.com', matricula: '2024009999', curso: 'Técnico em Informática', senha: 'abc12345', senha2: 'abc12345', termos: true }).u.id`);
  const id = abrir(e, a);
  assert.equal(e.ev(`act(chamado('${id}'), '${outro}', 'msg', 'Intrometido')`), false);
  assert.equal(e.ev(`act(chamado('${id}'), '${a}', 'prio', 'Urgente')`), false, 'aluno não muda a prioridade');
});

test('banco antigo sem administrador: o servidor mais antigo assume (RN21)', () => {
  const e = ambiente(); const { s } = comUsuarios(e);
  e.ev(`usuario('${s}').admin = false; salvar(); carregar()`);
  assert.equal(e.ev(`usuario('${s}').admin`), true);
});
