/* =====================================================================
   SolicitaIF · main.js
   Roteador por hash, controle de acesso por perfil, delegação de eventos
   e sincronização entre abas. Último script carregado.
   ===================================================================== */
'use strict';

const ROTAS_ALUNO = ['aluno', 'aluno-nova'];
const ROTAS_SERVIDOR = ['secretaria', 'relatorios', 'tipos', 'usuarios'];
const TITULOS = {
  inicio: 'SolicitaIF — solicitações acadêmicas com protocolo e prazo', entrar: 'Entrar', cadastro: 'Criar conta', 'cadastro-servidor': 'Criar conta de servidor',
  aluno: 'Meus chamados', 'aluno-nova': 'Nova solicitação', conta: 'Minha conta',
  secretaria: 'Fila de chamados', relatorios: 'Relatórios', tipos: 'Tipos e SLA', usuarios: 'Usuários', projeto: 'Documentação do projeto'
};
let voltarPara = null, rolarPara = null;
let aposRota = null;
let abrirNaFila = null;   // id do chamado que um servidor abriu por link: selecionado quando a fila aparecer   // ação a executar depois da próxima troca de página (ex.: abrir um aviso)

/** Navega para uma rota (ou só redesenha, se já estiver nela). */
function go(r) { if (location.hash === '#' + r) render(); else location.hash = r; }
const rotaAtual = () => (location.hash || '#inicio').slice(1) || 'inicio';

/* Texto digitado sobrevive aos redesenhos (ex.: outra aba salvou algo enquanto o
   usuário escrevia). Senhas e arquivos nunca são copiados. */
let ultimaRota = null;
function capturarCampos() {
  const v = {};
  for (const el of $$('#root input[id]:not([type=password]):not([type=file]):not([type=hidden]), #root textarea[id], #root select[id]')) {
    v[el.id] = el.type === 'checkbox' || el.type === 'radio' ? { c: el.checked } : { v: el.value };
  }
  return v;
}
function restaurarCampos(v) {
  for (const id in v) {
    const el = document.getElementById(id);
    if (!el || el.disabled) continue;
    if ('c' in v[id]) el.checked = v[id].c; else if (el.value !== v[id].v) el.value = v[id].v;
  }
}
/** Título da aba com o número de pendências, como os apps de e-mail: "(2) Fila de chamados". */
function tituloAba(r) {
  const u = eu(), base = r === 'inicio' ? TITULOS.inicio : (TITULOS[r] || 'Chamado') + ' · SolicitaIF';
  const n = u ? navItems(u).reduce((s, it) => s + (it[3] || 0), 0) : 0;
  document.title = (n ? `(${n}) ` : '') + base;
}

/** Desenha a rota atual. { limpar: true } descarta o que estava digitado (ex.: depois de enviar). */
function render(opts = {}) {
  let r = rotaAtual();
  if (!V[r] && !r.startsWith('chamado-')) {
    if (r && r !== 'inicio' && r !== 'conteudo') toast('Página não encontrada. Você voltou para o início.', 'info');
    r = 'inicio';
  }
  const u = eu();
  // servidor que abre o link de um chamado (#chamado-…) vê esse chamado no painel da secretaria
  if (r.startsWith('chamado-') && u?.papel === 'servidor') {
    const c = chamado(r.slice(8));
    if (c && PODE.verChamado(u, c)) abrirNaFila = c.id;
    else toast('Esse chamado não existe ou é de outro setor.', true);
    go('secretaria'); return;
  }
  const need = r.startsWith('chamado-') || ROTAS_ALUNO.includes(r) ? 'aluno' : ROTAS_SERVIDOR.includes(r) ? 'servidor' : r === 'conta' ? 'qualquer' : null;
  if (need && !u) { voltarPara = r; toast('Entre na sua conta para continuar.', 'info'); go('entrar'); return; }
  if (need && need !== 'qualquer' && u.papel !== need) { toast(need === 'aluno' ? 'Essa página é do portal do aluno.' : 'Essa página é da secretaria.', true); go(casa(u)); return; }
  if (r === 'usuarios' && !PODE.verUsuarios(u)) { toast('Seu perfil não gerencia contas de usuários.', true); go(casa(u)); return; }
  $('.sheet-menu')?.remove();
  const campos = r === ultimaRota && !opts.limpar ? capturarCampos() : null;
  $('#root').innerHTML = r.startsWith('chamado-') ? viewChamado(r.slice(8)) : V[r]();
  if (campos) restaurarCampos(campos);
  ultimaRota = r;
  if (r === 'secretaria') refreshSec();
  if (r === 'secretaria' && abrirNaFila) {
    const id = abrirNaFila; abrirNaFila = null;
    if (!filtrar().some(x => x.id === id)) { F = { ...F0, status: '' }; salvarF(); refreshSec(); }   // filtro escondia o chamado
    ACT.sel({ dataset: { id } });
    $(`.trow[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  }
  if (r === 'projeto') desenharUML();
  syncLock();
  tituloAba(r);
}

/* ---------- ações globais ---------- */
ACT['modal-close'] = () => closeModal();
ACT['modal-bg'] = (b, e) => { if (e.target === b) closeModal(); };
ACT.sair = () => { encerrarSessao(); sel = null; toast('Você saiu da sua conta.'); go('inicio'); };
ACT.reset = async () => {
  if (!ehAdmin(eu())) { toast('Somente o administrador apaga os dados do sistema.', true); return; }
  if (!await confirmar('Apagar todos os dados?', 'Todas as contas, chamados e registros deste navegador serão apagados. O catálogo de tipos volta ao padrão. Não dá para desfazer.', 'Apagar tudo', true)) return;
  DB = novoBanco(); salvar(); ARQ.limpar().catch(() => {});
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
  if (b && ACT[b.dataset.act]) { sincronizar(); ACT[b.dataset.act](b, e); }
});
document.addEventListener('submit', e => {
  const f = e.target, k = f.dataset.form;
  if (!k || !FORMS[k]) return;
  e.preventDefault();
  if (f.dataset.enviando) return;                 // duplo clique ou Enter duplo não envia duas vezes
  f.dataset.enviando = '1';
  setTimeout(() => { delete f.dataset.enviando; }, 700);
  sincronizar();
  FORMS[k](f, e);
  // erro de validação: o usuário precisa poder corrigir e reenviar na hora
  if (f.isConnected && f.querySelector('[aria-invalid="true"], .form-err:not(.hide)')) delete f.dataset.enviando;
});
document.addEventListener('change', e => { sincronizar(); CHANGE.forEach(fn => fn(e.target)); });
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
    if (m) closeModal(true);
    else if ($('.sheet-menu')) fecharMenuConta();
    else if ($('#dpanel.open') && innerWidth <= 1100) ACT.unsel();
  }
  /* Atalho "/": vai para a busca da tela (como no GitHub e no Gmail). */
  if (e.key === '/' && !m && !digitando()) {
    const busca = $('#f-q') || $('#qa') || $('#qu');
    if (busca) { e.preventDefault(); busca.focus(); busca.select(); }
  }
});
/* Aviso de Caps Lock nos campos de senha. */
for (const tipo of ['keydown', 'keyup']) document.addEventListener(tipo, e => {
  const el = e.target;
  if (el.type !== 'password' && !(el.closest && el.closest('.pw')) || !e.getModifierState) return;
  const caixa = el.closest('.pw'); if (!caixa) return;
  let aviso = caixa.nextElementSibling?.classList.contains('caps') ? caixa.nextElementSibling : null;
  const ligado = e.getModifierState('CapsLock');
  if (ligado && !aviso) caixa.insertAdjacentHTML('afterend', '<span class="caps" role="status">Caps Lock está ativado</span>');
  if (!ligado && aviso) aviso.remove();
});
addEventListener('hashchange', () => {
  closeModal(true);
  if (innerWidth <= 1100) sel = null;   // no celular, a fila abre sempre na lista
  render();
  scrollTo(0, 0);
  if (aposRota) { const f = aposRota; aposRota = null; f(); return; }
  if (rolarPara) { document.getElementById(rolarPara)?.scrollIntoView(); rolarPara = null; return; }
  if (rotaAtual() !== 'inicio') $('#conteudo')?.focus({ preventScroll: true });
});
addEventListener('resize', () => syncLock());
/* No celular, o botão "voltar" fecha o chamado aberto ou o menu da conta, em vez de sair da página.
   Abrir um deles empilha uma entrada no histórico (mesmo endereço); voltar a remove. */
addEventListener('popstate', () => {
  if ($('.sheet-menu')) { $('.sheet-menu').remove(); syncLock(); return; }
  if ($('#dpanel.open') && innerWidth <= 1100) { const id = sel; sel = null; refreshDetail(); $$('.trow').forEach(r => r.setAttribute('aria-current', 'false')); $(`.trow[data-id="${id}"]`)?.focus(); }
});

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
  else tituloAba(r);
}
addEventListener('storage', e => {
  if (e.key === DB_KEY) { carregar(); if (!eu() && rotaAtual() !== 'inicio' && !['entrar', 'cadastro', 'cadastro-servidor'].includes(rotaAtual())) { go('entrar'); return; } atualizarTela(); }
});
setInterval(() => { sincronizar(); if (fecharVencidos()) salvar(); atualizarTela(); }, 60e3);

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
