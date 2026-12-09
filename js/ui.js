/* =====================================================================
   SolicitaIF · ui.js
   Componentes visuais reutilizáveis, avisos, janelas e os dois layouts:
   site público e área logada (menu lateral / barra inferior no celular).
   ===================================================================== */
'use strict';

/* Registro de ações: cada tela registra seus handlers aqui e o main.js
   faz a delegação de eventos (um único listener por tipo de evento). */
const ACT = {};      // data-act="nome"          → ACT.nome(el, evento)
const FORMS = {};    // <form data-form="nome">  → FORMS.nome(form, evento)
const CHANGE = [];   // funções chamadas em todo evento "change"
const INPUT = [];    // funções chamadas em todo evento "input"

/* ---------- logo institucional ----------
   Usa assets/logo-ifam.png quando o arquivo existe; senão, a marca própria. */
let LOGO = null;
const logoProbe = new Promise(res => {
  const im = new Image();
  im.onload = () => { LOGO = 'assets/logo-ifam.png'; res(); };
  im.onerror = () => res();
  im.src = 'assets/logo-ifam.png';
});
/* Marca do SolicitaIF: um tíquete (o chamado) com ✓ e um ponto vermelho de aviso.
   As cores ficam no CSS (.marca), para se adaptarem a fundos claros e escuros. */
const MARCA = `<svg class="marca" viewBox="0 0 48 48" aria-hidden="true"><path class="mc" d="M12 11h24a8 8 0 0 1 8 8v3.4a3.6 3.6 0 0 0 0 7.2V33a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8v-3.4a3.6 3.6 0 0 0 0-7.2V19a8 8 0 0 1 8-8z"/><path class="mk" d="m15.5 26.5 5.5 5.5 11.5-12" fill="none" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/><circle class="md" cx="39.5" cy="11.5" r="5.2" stroke-width="2.4"/></svg>`;
const NOME = '<b>Solicita<i>IF</i></b>';
const logoImg = () => LOGO ? `<img class="logo-ifam" src="${LOGO}" alt="Instituto Federal do Amazonas"><span class="sep"></span>` : '';
const brand = (href = '#inicio') => `<a class="brand" href="${href}">${logoImg()}<span class="lockup">${MARCA}<span class="name">${NOME}<small>Campus Manaus Zona Leste</small></span></span></a>`;

/* ---------- pequenos componentes ---------- */
const stBadge = st => `<span class="badge ${STCLS[st] || ''}">${esc(st)}</span>`;
function slaChip(c) {
  const s = sla(c);
  const ic = s.k === 'pause' ? ICON.pause : s.fim ? ICON.check : s.k === 'bad' ? ICON.alert : ICON.clock;
  return `<span class="sla sla-${s.k}">${ic}${esc(s.txt)}</span>`;
}
const prioTxt = p => `<span class="prio prio-${esc(p)}"><i><b></b><b></b><b></b></i>${esc(p)}</span>`;
function pbar(c) {
  const s = sla(c);
  const cls = s.k === 'bad' ? 'bad' : s.k === 'warn' ? 'warn' : s.k === 'pause' ? 'pause' : s.k === 'na' ? 'na' : '';
  return `<div class="pbar ${cls}" title="Prazo consumido"><i style="width:${Math.round(consumo(c) * 100)}%"></i></div>`;
}
const avatar = (u, s) => `<span class="avatar ${u?.papel || ''}" ${s ? `style="--s:${s}px"` : ''} aria-hidden="true">${esc(initials(u?.nome))}</span>`;
const papelTxt = u => u.papel === 'aluno' ? `Aluno · ${u.matricula}` : `${u.admin ? 'Administrador' : 'Servidor'} · ${u.setor}`;
/** Botão pequeno para copiar um texto (ex.: o protocolo). */
const btnCopiar = txt => `<button class="copiar nao-imprimir" type="button" data-act="copiar" data-v="${esc(txt)}" aria-label="Copiar ${esc(txt)}" title="Copiar">${ICON.copy}</button>`;
ACT.copiar = async b => {
  const v = b.dataset.v;
  try { await navigator.clipboard.writeText(v); }
  catch {                                                       // navegadores sem permissão de área de transferência
    const t = document.createElement('textarea'); t.value = v; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.append(t); t.select();
    try { document.execCommand('copy'); } catch { t.remove(); toast('Não foi possível copiar. Selecione o número e use Ctrl+C.', true); return; }
    t.remove();
  }
  toast(`Copiado: ${v}`);
  // o próprio botão confirma: o ícone vira um visto por 1,5 s e volta
  b.classList.add('ok'); b.innerHTML = ICON.check;
  clearTimeout(b._volta); b._volta = setTimeout(() => { b.classList.remove('ok'); b.innerHTML = ICON.copy; }, 1500);
};
ACT.imprimir = () => { try { window.print(); } catch { toast('A impressão está bloqueada aqui. Abra o site em uma aba do navegador.', true); } };
const emptyBox = (icon, titulo, texto, cta = '') => `<div class="empty"><div class="ill">${icon}</div><h2>${titulo}</h2><p>${texto}</p>${cta}</div>`;
const fieldErr = name => `<span class="err" data-err="${name}" aria-live="polite"></span>`;
function pwField(id, name, label, auto, extra = '') {
  return `<div class="field"><label for="${id}">${label}</label><div class="pw"><input class="input" id="${id}" name="${name}" type="password" autocomplete="${auto}" ${extra}><button type="button" data-act="pw-toggle" aria-label="Mostrar senha">${ICON.eye}</button></div>${fieldErr(name)}</div>`;
}
/** Mostra os erros de validação embaixo de cada campo do formulário. */
function showErrors(form, erros = {}) {
  $$('[data-err]', form).forEach(el => { el.textContent = erros[el.dataset.err] || ''; });
  $$('.input, input[type=checkbox]', form).forEach(el => {
    const bad = !!erros[el.name];
    el.classList.toggle('bad', bad);
    bad ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    const msg = $(`[data-err="${el.name}"]`, form);
    if (msg) { msg.id = msg.id || 'err-' + el.name + '-' + aleatorio(2); el.setAttribute('aria-describedby', msg.id); }
  });
  const firstBad = $$('.input', form).find(el => erros[el.name]);
  firstBad && firstBad.focus();
}

/** Linha que rola na horizontal: esmaece a borda direita enquanto houver conteúdo escondido. */
function marcarRolagem(el) {
  if (!el) return;
  const atualizar = () => { el.classList.toggle('rola', el.scrollWidth > el.clientWidth + 1); el.classList.toggle('rolagem-fim', el.scrollLeft + el.clientWidth >= el.scrollWidth - 2); };
  atualizar();
  if (!el.dataset.rola) { el.dataset.rola = '1'; el.addEventListener('scroll', atualizar, { passive: true }); addEventListener('resize', atualizar); }
}

/* ---------- avisos ---------- */
function toast(msg, bad) {
  const box = $('#toasts');
  const t = document.createElement('div');
  const kind = bad === 'info' ? 'info' : bad ? 'bad' : '';
  t.className = 'toast ' + kind;
  t.innerHTML = (kind === 'info' ? ICON.info : kind ? ICON.alert : ICON.check) + `<span>${esc(msg)}</span>`;
  box.append(t);
  while (box.children.length > 2) box.firstChild.remove();
  setTimeout(() => { t.classList.add('saindo'); setTimeout(() => t.remove(), 160); }, 3000);
}

/* ---------- janelas ---------- */
let lastFocus = null;
function modal(title, body, foot, onMount) {
  lastFocus = document.activeElement;
  $('#modal-root').innerHTML = `<div class="modal-bg" data-act="modal-bg"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">
    <div class="mh"><h2 id="mt">${esc(title)}</h2><button class="icon-btn" type="button" data-act="modal-close" aria-label="Fechar">${ICON.close}</button></div>
    <div class="mb">${body}</div><div class="mf">${foot}</div></div></div>`;
  const m = $('#modal-root .modal');
  syncLock();
  onMount && onMount(m);
  (m.querySelector('[autofocus]') || m.querySelector('.mb input, .mb select, .mb textarea') || m.querySelector('.mf .btn:last-child')).focus();
  return m;
}
function closeModal(teclado = false) {
  // a saída é animada numa cópia fora de #modal-root: a lógica que confere se há janela aberta não espera a animação.
  // Fechar pelo teclado (Esc) não anima: ação de teclado responde na hora.
  const atual = $('#modal-root').firstElementChild;
  if (atual && !teclado && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    atual.inert = true; atual.setAttribute('aria-hidden', 'true'); atual.classList.add('saindo');
    atual.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    document.body.appendChild(atual);
    setTimeout(() => atual.remove(), 160);
  }
  $('#modal-root').innerHTML = '';
  syncLock();
  lastFocus && lastFocus.isConnected && lastFocus.focus();
}
function confirmar(title, text, ok = 'Confirmar', danger = false) {
  return new Promise(res => {
    let done = false;
    const m = modal(title, `<p class="m-0">${esc(text)}</p>`, `<button class="btn sec" type="button" data-act="modal-close">Voltar</button><button class="btn ${danger ? 'danger' : ''}" type="button" id="m-ok">${esc(ok)}</button>`);
    $('#m-ok', m).onclick = () => { done = true; closeModal(); sincronizar(); res(true); };   // o usuário pode ter demorado: traz o que outra aba gravou
    const obs = new MutationObserver(() => { if (!$('#modal-root').children.length) { obs.disconnect(); if (!done) res(false); } });
    obs.observe($('#modal-root'), { childList: true });
  });
}
const overlayOpen = () => !!$('#modal-root').children.length || !!$('.sheet-menu');
function syncLock() {
  document.body.classList.toggle('lock', overlayOpen() || (!!$('#dpanel.open') && innerWidth <= 1100));
}

/* ---------- layout público ---------- */
function publicShell(content) {
  const u = eu();
  return `<header class="site-head"><div class="in">${brand()}
    <nav class="site-nav" aria-label="Seções">
      <button type="button" data-act="scroll" data-to="muda">O que muda</button>
      <button type="button" data-act="scroll" data-to="adocao">Adoção</button>
      <button type="button" data-act="scroll" data-to="demonstracao">Demonstração</button>
      <button type="button" data-act="scroll" data-to="duvidas">Dúvidas</button>
      <button type="button" data-go="projeto">Documentação</button>
    </nav>
    <div class="act">${u ? `<a class="btn" href="#${casa(u)}">Ir para o ${u.papel === 'aluno' ? 'portal' : 'painel'}</a>`
      : `<a class="btn ghost" href="#entrar">Entrar</a><a class="btn" href="#cadastro">Criar conta</a>`}</div>
  </div></header>
  <main id="conteudo" tabindex="-1">${content}</main>
  <footer class="site-foot"><div class="in">
    <div><div class="brand"><span class="lockup">${MARCA}<span class="name">${NOME}<small>Solicitações discentes</small></span></span></div>
      <p style="margin:0;max-width:44ch">Protótipo acadêmico do Desafio 4 — Automação do Fluxo de Solicitações Discentes. IFAM, Campus Manaus Zona Leste.</p></div>
    <div><h2 class="fh">Sistema</h2><button class="link" type="button" data-go="entrar">Entrar</button><button class="link" type="button" data-go="cadastro">Criar conta de aluno</button><button class="link" type="button" data-go="cadastro-servidor">Criar conta de servidor</button></div>
    <div><h2 class="fh">Projeto</h2><button class="link" type="button" data-act="scroll" data-to="sobre">Sobre e equipe</button><button class="link" type="button" data-act="ir-doc" data-v="visao">Visão e personas</button><button class="link" type="button" data-act="ir-doc" data-v="requisitos">Requisitos</button><button class="link" type="button" data-act="ir-doc" data-v="uml">Diagramas UML</button><button class="link" type="button" data-act="ir-doc" data-v="pitch">Roteiro do pitch</button><a class="link" href="https://github.com/Netiprogrammer/IF">Código no GitHub</a></div>
  </div><div class="base"><span>Os dados ficam salvos somente neste navegador. Não é um sistema oficial da instituição.</span><a href="https://github.com/Netiprogrammer/IF" target="_blank" rel="noopener">Código aberto no GitHub</a></div></footer>`;
}

/* ---------- layout da área logada ---------- */
function navItems(u) {
  if (u.papel === 'aluno') {
    const meus = DB.chamados.filter(c => c.alunoId === u.id), m = vistos(u);
    const pend = meus.filter(c => naoLido(c, u, m) || c.status === 'Aguardando aluno' || c.status === 'Resolvido').length;   // novidades ou algo a fazer
    return [['aluno', 'Meus chamados', ICON.inbox, pend, 'Chamados'], ['aluno-nova', 'Nova solicitação', ICON.plus, 0, 'Nova'], ['conta', 'Minha conta', ICON.user, 0, 'Conta']];
  }
  const triagem = visiveis(u).filter(c => c.status === 'Aberto' && !c.responsavelId).length;
  const pendentes = PODE.gerirServidores(u) ? servidores().filter(s => s.pendente).length : 0;
  return [['secretaria', 'Fila de chamados', ICON.inbox, triagem, 'Fila'], ['relatorios', 'Relatórios', ICON.chart, 0, 'Relatórios'], ['tipos', 'Tipos e prazos', ICON.tag, 0, 'Tipos'],
    ...(PODE.verUsuarios(u) ? [['usuarios', 'Usuários', ICON.users, pendentes, 'Usuários']] : []), ['conta', 'Minha conta', ICON.user, 0, 'Conta']];
}
function appShell(route, content) {
  const u = eu();
  const base = route.startsWith('chamado-') ? 'aluno' : route;
  const items = navItems(u), corte = items.length - 1;   // o último item (Minha conta) vai para o grupo "Conta"
  const link = ([h, l, ic, n]) => `<a class="nav-a" href="#${h}" ${h === base ? 'aria-current="page"' : ''}>${ic}<span>${l}</span>${n ? `<span class="cnt" aria-label="${n} pendentes">${n}</span>` : ''}</a>`;
  return `<div class="shell">
    <aside class="side" aria-label="Menu">
      ${brand('#' + casa(u))}
      <div class="grp">${u.papel === 'aluno' ? 'Portal do aluno' : 'Secretaria acadêmica'}</div>
      <nav aria-label="${u.papel === 'aluno' ? 'Portal do aluno' : 'Secretaria'}">${items.slice(0, corte).map(link).join('')}</nav>
      <div class="grp">Conta</div>
      <nav aria-label="Conta">${items.slice(corte).map(link).join('')}<a class="nav-a" href="#inicio">${ICON.home}<span>Página inicial</span></a></nav>
      <div class="me">${avatar(u)}<span><b title="${esc(u.nome)}">${esc(u.nome)}</b>${papelTxt(u).split(' · ').map(x => `<small>${esc(x)}</small>`).join('')}</span><button class="icon-btn" type="button" data-act="sair" aria-label="Sair" title="Sair">${ICON.logout}</button></div>
    </aside>
    <div>
      <header class="mtop">${brand('#' + casa(u))}<button class="avatar ${u.papel}" type="button" data-act="me-menu" aria-label="Menu da conta">${esc(initials(u.nome))}</button></header>
      <main class="main" id="conteudo" tabindex="-1">${content}</main>
    </div>
    <nav class="tabbar" aria-label="Navegação">${items.map(([h, , ic, n, curto]) => `<a href="#${h}" ${h === base ? 'aria-current="page"' : ''}>${ic}<span>${curto}</span>${n ? `<span class="cnt">${n}</span>` : ''}</a>`).join('')}</nav>
  </div>`;
}
ACT['me-menu'] = () => {
  const u = eu();
  const el = document.createElement('div');
  el.className = 'sheet-menu';
  el.innerHTML = `<div class="in" role="dialog" aria-label="Conta"><div class="grab"></div>
    <div class="who">${avatar(u, 44)}<span><b>${esc(u.nome)}</b><br><small class="mut">${esc(u.email)}</small></span></div>
    <a class="nav-a" href="#conta">${ICON.user}<span>Minha conta</span></a>
    <a class="nav-a" href="#inicio">${ICON.home}<span>Página inicial</span></a>
    <button class="nav-a" type="button" data-act="sair" style="width:100%;border:0;background:none;color:var(--red)">${ICON.logout}<span>Sair</span></button></div>`;
  el.addEventListener('click', e => {
    if (e.target === el) fecharMenuConta();
    else if (e.target.closest('a')) { el.remove(); syncLock(); }
  });
  history.pushState({ overlay: 'menu' }, '');
  document.body.append(el);
  syncLock();
  $('a', el).focus();
};
/** Atualiza só os contadores do menu (sem redesenhar a página). */
function atualizarContadores() {
  const u = eu(); if (!u) return;
  for (const [h, , , n] of navItems(u)) {
    $$(`.nav-a[href="#${h}"], .tabbar a[href="#${h}"]`).forEach(a => {
      let c = $('.cnt', a);
      if (!n) { c && c.remove(); return; }
      if (!c) { c = document.createElement('span'); c.className = 'cnt'; a.append(c); }
      c.textContent = n;
    });
  }
  if (typeof tituloAba === 'function') tituloAba(rotaAtual());
}
function fecharMenuConta() {
  if (history.state?.overlay === 'menu') history.back();          // o popstate remove o menu
  else { $('.sheet-menu')?.remove(); syncLock(); }
}
/** Página inicial de cada perfil. */
const casa = u => u.papel === 'aluno' ? 'aluno' : 'secretaria';
const pageHead = (titulo, sub = '', acoes = '', crumb = '') => `<div class="ph"><div>${crumb}<h1>${titulo}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${acoes ? `<div class="row">${acoes}</div>` : ''}</div>`;
