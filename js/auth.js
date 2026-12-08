/* =====================================================================
   SolicitaIF · auth.js
   Cadastro, login, sessão e conta do usuário.
   Simulação client-side: em produção isso fica num servidor com HTTPS,
   hash forte (bcrypt/argon2) e login institucional (SSO).
   ===================================================================== */
'use strict';

const SESS_KEY = 'solicitaif:sessao';
const RECENT_KEY = 'solicitaif:recentes';
/** Código que a instituição daria aos servidores para criarem conta. */
const CODIGO_SERVIDOR = 'SECRETARIA2026';

/* ---------- validação ---------- */
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const valida = {
  nome: v => v.trim().split(/\s+/).length >= 2 && v.trim().length >= 5 ? '' : 'Informe nome e sobrenome.',
  email: v => RE_EMAIL.test(v.trim()) ? '' : 'Informe um e-mail válido.',
  matricula: v => /^\d{6,14}$/.test(v.trim()) ? '' : 'A matrícula deve ter de 6 a 14 números.',
  siape: v => /^\d{5,8}$/.test(v.trim()) ? '' : 'O SIAPE deve ter de 5 a 8 números.',
  senha: v => v.length >= 8 && /[a-zA-Z]/.test(v) && /\d/.test(v) ? '' : 'Use 8 caracteres ou mais, com letras e números.'
};
/** Força da senha de 0 a 4, para o medidor do formulário. */
function forca(s) {
  let p = 0;
  if (s.length >= 8) p++;
  if (s.length >= 12) p++;
  if (/[a-z]/.test(s) && /[A-Z]/.test(s)) p++;
  if (/\d/.test(s) && /[^a-zA-Z0-9]/.test(s)) p++;
  return Math.min(4, p);
}
const hashSenha = (senha, sal) => sha256(sal + ':' + senha);

/* ---------- sessão ----------
   Por padrão a sessão vive só nesta aba (sessionStorage): dá para entrar
   como aluno numa aba e como secretaria em outra. "Manter conectado"
   grava também no localStorage. */
let sessao = store.get(SESS_KEY, 'session') || store.get(SESS_KEY);
function eu() {
  const u = sessao && usuario(sessao.id);
  const ok = u && u.ativo && !u.pendente;
  if (sessao && !ok) { sessao = null; store.del(SESS_KEY, 'session'); }
  return ok ? u : null;
}
function iniciarSessao(u, lembrar) {
  sessao = { id: u.id, em: Date.now() };
  store.set(SESS_KEY, sessao, 'session');
  if (lembrar) store.set(SESS_KEY, sessao); else store.del(SESS_KEY);
  const rec = (store.get(RECENT_KEY) || []).filter(r => r.id !== u.id);
  rec.unshift({ id: u.id, nome: u.nome, ident: u.email, papel: u.papel });
  store.set(RECENT_KEY, rec.slice(0, 5));
}
function encerrarSessao() {
  const u = eu();
  if (u) { registrar(u.id, 'Saiu do sistema.'); salvar(); }
  sessao = null; store.del(SESS_KEY, 'session'); store.del(SESS_KEY);
}
const recentes = () => (store.get(RECENT_KEY) || []).filter(r => usuario(r.id));

/* ---------- cadastro ---------- */
function cadastrar(d) {
  const erros = {};
  erros.nome = valida.nome(d.nome);
  erros.email = valida.email(d.email);
  if (!erros.email && DB.usuarios.some(u => u.email === d.email.trim().toLowerCase())) erros.email = 'Este e-mail já tem conta. Use "Entrar".';
  if (d.papel === 'aluno') {
    erros.matricula = valida.matricula(d.matricula);
    if (!erros.matricula && alunos().some(u => u.matricula === d.matricula.trim())) erros.matricula = 'Esta matrícula já está cadastrada.';
    erros.curso = d.curso ? '' : 'Escolha o seu curso.';
  } else {
    erros.siape = valida.siape(d.siape);
    if (!erros.siape && servidores().some(u => u.siape === d.siape.trim())) erros.siape = 'Este SIAPE já está cadastrado.';
    erros.setor = DEPTOS.includes(d.setor) ? '' : 'Escolha o setor.';
    erros.codigo = d.codigo.trim().toUpperCase() === CODIGO_SERVIDOR ? '' : 'Código institucional incorreto.';
  }
  erros.senha = valida.senha(d.senha);
  erros.senha2 = d.senha === d.senha2 ? '' : 'As senhas não conferem.';
  erros.termos = d.termos ? '' : 'É preciso aceitar para continuar.';
  for (const k in erros) if (!erros[k]) delete erros[k];
  if (Object.keys(erros).length) return { erros };

  const sal = aleatorio(16);
  const u = {
    id: uid('u'), papel: d.papel, nome: d.nome.trim().replace(/\s+/g, ' '), email: d.email.trim().toLowerCase(),
    sal, senha: hashSenha(d.senha, sal), criadoEm: Date.now(), ativo: true
  };
  if (d.papel === 'aluno') Object.assign(u, { matricula: d.matricula.trim(), curso: d.curso });
  else {
    /* RN16: a primeira conta de servidor é a do administrador; as demais aguardam aprovação. */
    const primeiro = !servidores().some(s => s.ativo && !s.pendente);
    Object.assign(u, { siape: d.siape.trim(), setor: d.setor, admin: primeiro, pendente: !primeiro });
  }
  DB.usuarios.push(u);
  registrar(u.id, u.papel === 'aluno' ? 'Criou conta de aluno.' : u.admin ? 'Criou a conta de administrador do sistema.' : `Pediu conta de servidor (${u.setor}); aguarda aprovação.`);
  salvar();
  return { u, pendente: !!u.pendente };
}

/* ---------- login ---------- */
let falhas = 0, bloqueioAte = 0;   // por aba; ver REGRAS.MAX_TENTATIVAS
function entrar(ident, senha, lembrar) {
  if (Date.now() < bloqueioAte) return { erro: `Muitas tentativas. Aguarde ${Math.ceil((bloqueioAte - Date.now()) / 1000)} s.` };
  const id = ident.trim().toLowerCase();
  const u = DB.usuarios.find(x => x.email === id || (x.papel === 'aluno' && x.matricula === id) || (x.papel === 'servidor' && x.siape === id));
  if (!u || u.senha !== hashSenha(senha, u.sal)) {
    if (++falhas >= REGRAS.MAX_TENTATIVAS) { bloqueioAte = Date.now() + REGRAS.BLOQUEIO_S * 1e3; falhas = 0; }
    return { erro: 'E-mail, matrícula ou senha incorretos.' };
  }
  if (u.pendente) return { erro: 'Sua conta de servidor aguarda a aprovação de um administrador.' };
  if (!u.ativo) return { erro: 'Esta conta foi desativada pela secretaria.' };
  falhas = 0;
  iniciarSessao(u, lembrar);
  registrar(u.id, 'Entrou no sistema.');
  salvar();
  return { u };
}

/** Gera uma senha temporária (o usuário é obrigado a trocá-la no próximo acesso). */
function senhaTemporaria(u) {
  const tmp = 'IF-' + aleatorio(3).toUpperCase() + '-' + (1000 + parseInt(aleatorio(2), 16) % 9000);
  u.sal = aleatorio(16); u.senha = hashSenha(tmp, u.sal); u.senhaTemp = true;
  return tmp;
}

/* ---------- conta ---------- */
function atualizarConta(u, d) {
  const erros = {};
  erros.nome = valida.nome(d.nome);
  erros.email = valida.email(d.email);
  const email = d.email.trim().toLowerCase();
  if (!erros.email && DB.usuarios.some(x => x.id !== u.id && x.email === email)) erros.email = 'Este e-mail já é usado por outra conta.';
  for (const k in erros) if (!erros[k]) delete erros[k];
  if (Object.keys(erros).length) return { erros };
  /* RN17: curso, setor, matrícula e SIAPE não são alterados pelo próprio usuário. */
  u.nome = d.nome.trim().replace(/\s+/g, ' '); u.email = email;
  registrar(u.id, 'Atualizou nome ou e-mail da conta.');
  salvar();
  return { ok: 1 };
}
/* ---------- gestão de contas (RN16 a RN21) ----------
   Cada função confere a permissão de quem executa e devolve { ok } ou { erro }. */
const adminsAtivos = () => servidores().filter(ehAdmin);
function gerirConta(gestor, alvo, acao, valor) {
  gestor = gestor && usuario(gestor.id); alvo = alvo && usuario(alvo.id);     // dados atuais, não a cópia de antes da confirmação
  if (!gestor || !alvo || gestor.id === alvo.id) return { erro: 'Você não pode alterar a própria conta por aqui.' };
  const podeAlvo = alvo.papel === 'aluno' ? PODE.gerirAlunos(gestor) : PODE.gerirServidores(gestor);
  if (!podeAlvo) return { erro: 'Seu perfil não permite gerenciar esta conta.' };
  const ultimoAdmin = ehAdmin(alvo) && adminsAtivos().length === 1;
  switch (acao) {
    case 'aprovar':
      if (!alvo.pendente) return { erro: 'Esta conta já está aprovada.' };
      delete alvo.pendente; registrar(gestor.id, `Aprovou a conta de servidor de ${alvo.nome} (${alvo.setor}).`); break;
    case 'recusar':
      if (!alvo.pendente) return { erro: 'Só é possível recusar contas pendentes.' };
      DB.usuarios = DB.usuarios.filter(x => x !== alvo); registrar(gestor.id, `Recusou o pedido de conta de ${alvo.nome}.`); break;
    case 'ativo':
      if (alvo.pendente) return { erro: 'Aprove ou recuse a conta primeiro.' };
      if (!valor && ultimoAdmin) return { erro: 'Não é possível desativar o único administrador.' };
      alvo.ativo = !!valor; registrar(gestor.id, `${valor ? 'Reativou' : 'Desativou'} a conta de ${alvo.nome}.`); break;
    case 'setor':
      if (alvo.papel !== 'servidor' || !DEPTOS.includes(valor)) return { erro: 'Setor inválido.' };
      if (alvo.setor === valor) return { ok: 1 };
      registrar(gestor.id, `Mudou o setor de ${alvo.nome}: ${alvo.setor} → ${valor}.`); alvo.setor = valor;
      DB.chamados.filter(c => c.responsavelId === alvo.id && !FINAL.has(c.status) && !PODE.atender(alvo, c)).forEach(c => { c.responsavelId = null; log(c, gestor.id, 'atribuicao', `Responsável removido: ${alvo.nome} mudou de setor.`); });
      break;
    case 'admin':
      if (alvo.papel !== 'servidor' || alvo.pendente) return { erro: 'Só servidores aprovados podem ser administradores.' };
      if (!valor && ultimoAdmin) return { erro: 'É preciso manter ao menos um administrador.' };
      if (!!alvo.admin === !!valor) return { ok: 1 };
      alvo.admin = !!valor; registrar(gestor.id, `${valor ? 'Tornou' : 'Removeu'} ${alvo.nome} ${valor ? 'administrador' : 'da administração'}.`); break;
    case 'curso':
      if (alvo.papel !== 'aluno' || !CURSOS.includes(valor)) return { erro: 'Curso inválido.' };
      if (alvo.curso === valor) return { ok: 1 };
      registrar(gestor.id, `Mudou o curso de ${alvo.nome}: ${alvo.curso} → ${valor}.`); alvo.curso = valor; break;
    case 'senha': {
      if (alvo.pendente) return { erro: 'Aprove a conta primeiro.' };
      const tmp = senhaTemporaria(alvo); registrar(gestor.id, `Redefiniu a senha de ${alvo.nome}.`); salvar(); return { ok: 1, tmp };
    }
    default: return { erro: 'Ação desconhecida.' };
  }
  salvar();
  return { ok: 1 };
}

function trocarSenha(u, atual, nova, nova2) {
  const erros = {};
  if (u.senha !== hashSenha(atual, u.sal)) erros.atual = 'Senha atual incorreta.';
  erros.nova = valida.senha(nova);
  if (!erros.nova && nova === atual) erros.nova = 'A nova senha deve ser diferente da atual.';
  erros.nova2 = nova === nova2 ? '' : 'As senhas não conferem.';
  for (const k in erros) if (!erros[k]) delete erros[k];
  if (Object.keys(erros).length) return { erros };
  u.sal = aleatorio(16); u.senha = hashSenha(nova, u.sal); delete u.senhaTemp;
  registrar(u.id, 'Alterou a senha.');
  salvar();
  return { ok: 1 };
}
