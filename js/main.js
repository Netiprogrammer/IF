/* =====================================================================
   SolicitaIF · main.js
   Roteador por hash, controle de acesso por perfil, delegação de eventos
   e sincronização entre abas. Último script carregado.
   ===================================================================== */
'use strict';

const ROTAS_ALUNO = ['aluno', 'aluno-nova'];
const ROTAS_SERVIDOR = ['secretaria', 'relatorios', 'tipos', 'usuarios'];
const TITULOS = {
  inicio: 'SolicitaIF — Solicitações Discentes', entrar: 'Entrar', cadastro: 'Criar conta', 'cadastro-servidor': 'Criar conta de servidor',
  aluno: 'Meus chamados', 'aluno-nova': 'Nova solicitação', conta: 'Minha conta',
  secretaria: 'Fila de chamados', relatorios: 'Relatórios', tipos: 'Tipos e SLA', usuarios: 'Usuários', projeto: 'Documentação do projeto'
};
let voltarPara = null, rolarPara = null;
let aposRota = null;   // ação a executar depois da próxima troca de página (ex.: abrir um aviso)

/** Navega para uma rota (ou só redesenha, se já estiver nela). */
function go(r) { if (location.hash === '#' + r) render(); else location.hash = r; }
const rotaAtual = () => (location.hash || '#inicio').slice(1) || 'inicio';

function render() {
  let r = rotaAtual();
  if (!V[r] && !r.startsWith('chamado-')) r = 'inicio';
  const u = eu();
  const need = r.startsWith('chamado-') || ROTAS_ALUNO.includes(r) ? 'aluno' : ROTAS_SERVIDOR.includes(r) ? 'servidor' : r === 'conta' ? 'qualquer' : null;
  if (need && !u) { voltarPara = r; toast('Entre na sua conta para continuar.', 'info'); go('entrar'); return; }
  if (need && need !== 'qualquer' && u.papel !== need) { toast(need === 'aluno' ? 'Essa página é do portal do aluno.' : 'Essa página é da secretaria.', true); go(casa(u)); return; }
  if (r === 'usuarios' && !PODE.verUsuarios(u)) { toast('Seu perfil não gerencia contas de usuários.', true); go(casa(u)); return; }
  $('.sheet-menu')?.remove();
  $('#root').innerHTML = r.startsWith('chamado-') ? viewChamado(r.slice(8)) : V[r]();
  if (r === 'secretaria') refreshSec();
  if (r === 'projeto') desenharUML();
  syncLock();
  document.title = r === 'inicio' ? TITULOS.inicio : (TITULOS[r] || 'Chamado') + ' · SolicitaIF';
}

/* ---------- ações globais ---------- */
ACT['modal-close'] = () => closeModal();
ACT['modal-bg'] = (b, e) => { if (e.target === b) closeModal(); };
ACT.sair = () => { encerrarSessao(); sel = null; toast('Você saiu da sua conta.'); go('inicio'); };
ACT.reset = async () => {
  if (!ehAdmin(eu())) { toast('Somente o administrador apaga os dados do sistema.', true); return; }
  if (!await confirmar('Apagar todos os dados?', 'Todas as contas, chamados e registros deste navegador serão apagados. O catálogo de tipos volta ao padrão. Não dá para desfazer.', 'Apagar tudo', true)) return;
  DB = novoBanco(); salvar();
  store.del(RECENT_KEY); store.del(FKEY); F = { ...F0 }; sel = null;
  Object.keys(localStorage).filter(k => k.startsWith('solicitaif:rascunho:')).forEach(k => store.del(k));
  sessao = null; store.del(SESS_KEY, 'session'); store.del(SESS_KEY);
  toast('Dados apagados. O sistema voltou ao estado inicial.'); go('inicio');
};

/* ---------- delegação de eventos ---------- */
document.addEventListener('click', e => {
  const skip = e.target.closest('.skip');
  if (skip) { e.preventDefault(); $('#conteudo')?.focus(); return; }
  const g = e.target.closest('[data-go]');
  if (g) { go(g.dataset.go); return; }
  const b = e.target.closest('[data-act]');
  if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b, e);
});
document.addEventListener('submit', e => {
  const f = e.target, k = f.dataset.form;
  if (!k || !FORMS[k]) return;
  e.preventDefault();
  FORMS[k](f, e);
});
document.addEventListener('change', e => CHANGE.forEach(fn => fn(e.target)));
document.addEventListener('input', e => INPUT.forEach(fn => fn(e.target)));
document.addEventListener('keydown', e => {
  const m = $('#modal-root .modal');
  if (e.key === 'Tab' && m) {
    const f = $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea', m).filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (!m.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
    else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  if (e.key === 'Escape') {
    if (m) closeModal();
    else if ($('.sheet-menu')) { $('.sheet-menu').remove(); syncLock(); }
    else if ($('#dpanel.open') && innerWidth <= 1100) ACT.unsel();
  }
});
addEventListener('hashchange', () => {
  closeModal();
  if (innerWidth <= 1100) sel = null;   // no celular, a fila abre sempre na lista
  render();
  scrollTo(0, 0);
  if (aposRota) { const f = aposRota; aposRota = null; f(); return; }
  if (rolarPara) { document.getElementById(rolarPara)?.scrollIntoView(); rolarPara = null; return; }
  if (rotaAtual() !== 'inicio') $('#conteudo')?.focus({ preventScroll: true });
});
addEventListener('resize', () => syncLock());

/* ---------- sincronização entre abas ----------
   Um aluno abre um pedido numa aba e a fila da secretaria, na outra,
   atualiza sozinha. Não redesenha enquanto o usuário digita. */
const digitando = () => { const a = document.activeElement; return a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'checkbox'; };
function atualizarTela() {
  if (overlayOpen()) return;
  const r = rotaAtual();
  if (r === 'secretaria' && $('#rows')) {
    if (digitando() && $('#dpanel')?.contains(document.activeElement)) { $('#kpis').innerHTML = kpisSec(); return; }
    if (!digitando()) { refreshSec(); atualizarContadores(); }
    return;
  }
  if (!digitando()) render();
}
addEventListener('storage', e => {
  if (e.key === DB_KEY) { carregar(); if (!eu() && rotaAtual() !== 'inicio' && !['entrar', 'cadastro', 'cadastro-servidor'].includes(rotaAtual())) { go('entrar'); return; } atualizarTela(); }
});
setInterval(() => { if (fecharVencidos()) salvar(); atualizarTela(); }, 60e3);

/* ---------- app instalável (PWA) ----------
   Só registra em HTTPS ou localhost; em ambientes que bloqueiam, segue sem. */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* sem modo offline */ }));
}

/* ---------- início ---------- */
carregar();
Promise.race([logoProbe, new Promise(r => setTimeout(r, 400))]).then(() => {
  render();
  logoProbe.then(() => { if (LOGO && !$('.logo-ifam') && !overlayOpen() && !digitando()) render(); });
});
