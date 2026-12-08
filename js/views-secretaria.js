/* =====================================================================
   SolicitaIF · views-secretaria.js
   Fila de chamados, detalhe com ações, tipos de solicitação (CRUD),
   usuários (CRUD), relatórios e exportação CSV.
   ===================================================================== */
'use strict';

const FKEY = 'solicitaif:filtros';
const F0 = { q: '', status: 'ativos', prio: '', depto: '', tipo: '', resp: '', ord: 'prazo' };
let F = { ...F0, ...(store.get(FKEY) || {}) };
let sel = null, aba = 'msg';
let filtrosAbertos = false;           // celular: filtros recolhidos atrás do botão "Filtros"
ACT.filtros = b => { filtrosAbertos = !filtrosAbertos; $('#filtros-mais').classList.toggle('aberto', filtrosAbertos); b.setAttribute('aria-expanded', filtrosAbertos); if (filtrosAbertos) $('#f-prio')?.focus(); };
const PAGINA_FILA = 100;                 // linhas por vez: mantém a fila rápida mesmo com milhares de chamados
let limiteFila = PAGINA_FILA, filtroAnterior = '';
ACT['mais-fila'] = () => { limiteFila += PAGINA_FILA; refreshSec(); };
const rascResp = {};   // rascunho da resposta por chamado e aba (não se perde ao trocar de chamado)
const chaveResp = () => sel + ':' + aba;
const salvarF = () => store.set(FKEY, F);

/* ---------------- interface da fila para o roteador (main.js) ----------------
   O estado da fila (seleção, filtros, rascunhos) fica neste arquivo; o roteador só chama estas funções. */
let abrirNaFila = null;   // id do chamado aberto por link: selecionado quando a fila aparecer
const Fila = {
  abrirDepois(id) { abrirNaFila = id; },
  /** depois de desenhar a rota #secretaria */
  aoEntrar() {
    refreshSec();
    if (!abrirNaFila) return;
    const id = abrirNaFila; abrirNaFila = null;
    if (!filtrar().some(x => x.id === id)) { F = { ...F0, status: '' }; salvarF(); refreshSec(); }   // o filtro escondia o chamado
    ACT.sel({ dataset: { id } });
    $(`.trow[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  },
  /** outra aba gravou: atualiza a lista sem atrapalhar quem está digitando no painel */
  atualizar(digitandoNoPainel) {
    if (digitandoNoPainel) { $('#visoes').innerHTML = visoesSec(); return; }
    refreshSec(); atualizarContadores();
  },
  esquecerSelecao() { sel = null; },
  reiniciar() { F = { ...F0 }; sel = null; },
  /** botão "voltar" do celular com o detalhe aberto */
  fecharDetalheMovel() {
    const id = sel; sel = null; refreshDetail();
    $$('.trow').forEach(r => r.setAttribute('aria-current', 'false'));
    $(`.trow[data-id="${id}"]`)?.focus();
  }
};

/* ---------------- fila de chamados ---------------- */
V.secretaria = () => {
  const u = eu(), adm = ehAdmin(u);
  const vazio = !visiveis(u).length;
  const tiposVis = DB.tipos.filter(t => adm || t.depto === u.setor);
  const resps = servidores().filter(s => s.ativo && !s.pendente && (adm || s.admin || s.setor === u.setor));
  return appShell('secretaria', `
    ${pageHead('Fila de chamados', (adm ? 'Todos os setores' : `Setor <b>${esc(u.setor)}</b>`) + (semExpediente(new Date()) ? `<br><span class="hoje-off">${ICON.info}Hoje não há expediente (${esc(motivoCurto(semExpediente(new Date())))}): os prazos não correm.</span>` : ''), `<button class="btn sec" type="button" data-act="csv">${ICON.download}Exportar CSV</button><button class="btn" type="button" data-act="balcao">${ICON.plus}Chamado de balcão</button>`)}
    ${vazio ? `<div class="card">${emptyBox(ICON.inbox, adm ? 'Nenhum chamado ainda' : 'Nenhum chamado do seu setor', adm ? 'Quando um aluno abrir uma solicitação, ela aparece aqui em tempo real. Você também pode registrar um atendimento feito no balcão.' : `Aqui aparecem só os pedidos de tipos do setor ${esc(u.setor)}, em tempo real. Você também pode registrar um atendimento feito no balcão.`, `<button class="btn" type="button" data-act="balcao">${ICON.plus}Registrar chamado de balcão</button>`)}</div>` : `
    <nav class="visoes" id="visoes" aria-label="Visões da fila"></nav>
    <div class="busca-linha" role="search">
      <label class="search"><span class="sr">Buscar</span>${ICON.search}<input class="input" type="search" id="f-q" placeholder="Protocolo, aluno ou assunto" value="${esc(F.q)}"></label>
      <button class="btn sec f-toggle" type="button" data-act="filtros" aria-expanded="${filtrosAbertos}" aria-controls="filtros-mais" aria-label="Filtros">${ICON.filtro}<span class="f-lbl">Filtros</span><span id="f-ativos"></span></button>
    </div>
    <div class="filtros-mais${filtrosAbertos ? ' aberto' : ''}" id="filtros-mais">
      <select class="input" id="f-prio" aria-label="Prioridade"><option value="">Todas as prioridades</option>${PRIOS.map(p => `<option>${p}</option>`).join('')}</select>
      ${adm ? `<select class="input" id="f-depto" aria-label="Setor"><option value="">Todos os setores</option><option value="meu">Meu setor (${esc(u.setor)})</option>${DEPTOS.map(d => `<option>${d}</option>`).join('')}</select>` : ''}
      <select class="input" id="f-tipo" aria-label="Tipo de solicitação"><option value="">Todos os tipos</option>${tiposVis.map(t => `<option value="${t.id}">${esc(t.nome)}</option>`).join('')}</select>
      <select class="input" id="f-resp" aria-label="Responsável"><option value="">Qualquer responsável</option><option value="eu">Atribuídos a mim</option><option value="sem">Sem responsável</option>${resps.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('')}</select>
      <button class="btn ghost" type="button" data-act="limpar-f">Limpar filtros</button>
    </div>
    <div class="split">
      <section class="card fila" aria-label="Lista de chamados">
        <div class="qhead"><span id="lcount"></span><span class="row"><label for="f-ord">Ordenar por</label><select class="input" id="f-ord"><option value="prazo">Prazo mais próximo</option><option value="recentes">Mais recentes</option><option value="prio">Prioridade</option><option value="atualizado">Última atualização</option></select></span></div>
        <div id="rows"></div>
      </section>
      <aside class="card dpanel" id="dpanel" aria-label="Detalhes do chamado"></aside>
    </div>`}`);
};
function filtrar() {
  const q = norm(F.q.trim()), me = eu().id;
  const l = visiveis(eu()).filter(c => {
    const s = sla(c), a = pessoa(c.alunoId), t = tipo(c.tipoId);
    if (F.status === 'ativos' && FINAL.has(c.status)) return false;
    if (F.status === 'encerrados' && !FINAL.has(c.status)) return false;
    if (F.status === 'vencidos' && !s.venc) return false;
    if (F.status === 'risco' && !s.risco) return false;
    if (F.status === 'pausados' && !s.pausa) return false;
    if (F.status === 'triagem' && (c.status !== 'Aberto' || c.responsavelId)) return false;
    if (STATUS.includes(F.status) && c.status !== F.status) return false;
    if (F.prio && c.prioridade !== F.prio) return false;
    if (F.depto && t.depto !== (F.depto === 'meu' ? eu().setor : F.depto)) return false;
    if (F.tipo && c.tipoId !== F.tipo) return false;
    if (F.resp === 'eu' && c.responsavelId !== me) return false;
    if (F.resp === 'sem' && c.responsavelId) return false;
    if (F.resp && !['eu', 'sem'].includes(F.resp) && c.responsavelId !== F.resp) return false;
    if (q && !norm(c.protocolo + ' ' + c.assunto + ' ' + a.nome + ' ' + (a.matricula || '') + ' ' + t.nome).includes(q)) return false;
    return true;
  });
  const pr = c => FINAL.has(c.status) ? Infinity : c.pausaDesde ? 9e15 : prazoEf(c);
  const ord = {
    prazo: (a, b) => (pr(a) - pr(b)) || b.criadoEm - a.criadoEm,
    recentes: (a, b) => b.criadoEm - a.criadoEm,
    prio: (a, b) => PRIOS.indexOf(b.prioridade) - PRIOS.indexOf(a.prioridade) || (pr(a) - pr(b)) || 0,
    atualizado: (a, b) => b.atualizadoEm - a.atualizadoEm
  };
  return l.sort(ord[F.ord] || ord.prazo);
}
/** Visões da fila: cada uma é um filtro de status com a sua contagem (substitui cartões + seletor de status). */
function visoesSec() {
  const todos = visiveis(eu()), k = indicadores(todos);
  return [
    ['ativos', 'Em andamento', k.ativos.length, ''],
    ['triagem', 'Sem responsável', k.abertos.filter(c => !c.responsavelId).length, ''],
    ['vencidos', 'Prazo vencido', k.vencidos.length, 'bad'],
    ['risco', 'Em risco', k.risco.length, 'warn'],
    ['pausados', 'Aguardando aluno', k.aguardando.length, ''],
    ['encerrados', 'Encerrados', todos.filter(c => FINAL.has(c.status)).length, ''],
    ['', 'Todos', todos.length, '']
  ].map(([v, l, n, tom]) => `<button type="button" class="visao" data-act="visao" data-v="${v}" aria-pressed="${F.status === v}">${l}<span class="n ${n ? tom : ''}">${n}</span></button>`).join('');
}
function refreshSec() {
  if (!$('#rows')) return;
  const eu_ = eu(), vistosEu = vistos(eu_);
  if (sel && chamado(sel) && PODE.verChamado(eu_, chamado(sel))) marcarVisto(chamado(sel), eu_);
  $('#visoes').innerHTML = visoesSec();
  marcarRolagem($('#visoes'));
  for (const k of ['prio', 'depto', 'tipo', 'resp', 'ord']) {
    const el = $('#f-' + k);
    if (!el) { F[k] = ''; continue; }                       // filtro que o perfil não usa (ex.: setor)
    el.value = F[k]; if (el.value !== F[k]) { el.value = ''; F[k] = ''; }   // valor salvo que não vale mais
  }
  const ativos = ['prio', 'depto', 'tipo', 'resp'].filter(k => F[k] !== F0[k]).length;
  const fa = $('#f-ativos'); if (fa) fa.textContent = ativos ? ` · ${ativos}` : '';
  const l = filtrar();
  const chave = JSON.stringify(F);                       // filtro mudou → volta às primeiras 100 linhas
  if (chave !== filtroAnterior) { limiteFila = PAGINA_FILA; filtroAnterior = chave; }
  const mostrar = l.slice(0, limiteFila);
  $('#lcount').textContent = l.length > mostrar.length ? `${mostrar.length} de ${l.length} chamados` : `${l.length} chamado${l.length === 1 ? '' : 's'}`;
  $('#rows').innerHTML = l.length ? mostrar.map(c => {
    const a = pessoa(c.alunoId), t = tipo(c.tipoId), r = c.responsavelId && usuario(c.responsavelId);
    const alta = c.prioridade === 'Alta' || c.prioridade === 'Urgente';   // Normal e Baixa não precisam chamar atenção
    return `<button type="button" class="trow" data-act="sel" data-id="${c.id}" aria-current="${sel === c.id}">
      <span class="t-tit"><span class="proto">${naoLido(c, eu_, vistosEu) ? '<span class="dot-novo" title="Atualização ainda não vista"></span><span class="sr">Novidade. </span>' : ''}${esc(c.protocolo)}</span><strong>${esc(c.assunto)}</strong></span>
      <span class="t-st">${stBadge(c.status)}</span>
      <span class="t-sub">${esc(a.nome)} · ${esc(t.nome)} · ${r ? 'resp. ' + esc(first(r.nome)) : '<span class="sem-resp">sem responsável</span>'}</span>
      <span class="t-meta">${alta ? prioTxt(c.prioridade) : ''}${slaChip(c)}</span></button>`;
  }).join('') + (l.length > mostrar.length ? `<div class="mais"><button class="btn sec" type="button" data-act="mais-fila">Mostrar mais ${Math.min(PAGINA_FILA, l.length - mostrar.length)} de ${l.length - mostrar.length} restantes</button></div>` : '')
    : emptyBox(ICON.search, 'Nenhum chamado com esses filtros', 'Ajuste os filtros ou limpe todos para ver a fila completa.', `<button class="btn sec" type="button" data-act="limpar-f">Limpar filtros</button>`);
  refreshDetail();
}
function refreshDetail() {
  const p = $('#dpanel'); if (!p) return;
  let c = sel && chamado(sel);
  if (c && !PODE.verChamado(eu(), c)) { c = null; sel = null; }   // ex.: chamado encaminhado para outro setor
  const keep = p.dataset.sel === (sel || '') ? p.scrollTop : 0;
  p.dataset.sel = sel || '';
  if (!c) {
    p.classList.remove('open'); syncLock();
    p.innerHTML = `<div class="placeholder">${emptyBox(ICON.list, 'Selecione um chamado', 'Clique em um chamado da lista para ver os detalhes, responder e mudar o status.')}</div>`;
    return;
  }
  const a = pessoa(c.alunoId), t = tipo(c.tipoId), me = eu();
  const encerrado = c.status === 'Fechado' || c.status === 'Cancelado';
  if (encerrado) aba = 'nota';
  p.innerHTML = `<div class="back-row"><button class="btn ghost sm" type="button" data-act="unsel">${ICON.back}Voltar à fila</button></div>
  <div class="sb"><div class="jc-between row"><span class="g-1 row"><span class="proto">${esc(c.protocolo)}</span>${btnCopiar(c.protocolo)}</span>${slaChip(c)}</div>
    <h2>${esc(c.assunto)}</h2>
    <div class="g-2 row">${stBadge(c.status)}${prioTxt(c.prioridade)}<span class="tagx">${esc(t.nome)}</span></div></div>
  <div class="sb"><dl class="facts grid2" style="gap:14px 16px">
    <div><dt>Aluno</dt><dd>${esc(a.nome)}<br><span class="small mut">${esc(a.matricula || '—')} · ${esc(a.curso || '—')}</span></dd></div>
    <div><dt>Contato</dt><dd class="small">${a.email ? esc(a.email) : '<span class="mut">—</span>'}</dd></div>
    <div><dt>Aberto em</dt><dd>${dt(c.criadoEm)}</dd></div>
    <div><dt>Prazo (${slaTxt(t.slaH * PFAT[c.prioridade])})</dt><dd>${c.pausaDesde ? 'Pausado desde ' + dt(c.pausaDesde) : dt(prazoEf(c))}</dd></div>
  </dl>
  <div class="mt-4">${pbar(c)}</div>
  <p style="margin:16px 0 0;white-space:pre-wrap;overflow-wrap:anywhere">${esc(c.descricao)}</p>
  ${c.anexos.length ? `<ul class="mt-3 files">${filesHtml(c.anexos)}</ul>` : ''}</div>
  <div class="sb"><div class="ctrls">
    <div class="field"><label for="d-st">Status</label><select class="input" id="d-st" data-ch="st" ${TRANSICOES[c.status].length ? '' : 'disabled'}>${[c.status, ...TRANSICOES[c.status]].map(s => `<option ${s === c.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="field"><label for="d-p">Prioridade</label><select class="input" id="d-p" data-ch="prio">${PRIOS.map(s => `<option ${s === c.prioridade ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="field"><label for="d-r">Responsável</label><select class="input" id="d-r" data-ch="atr"><option value="">Ninguém</option>${atendentes(c).map(s => `<option value="${s.id}" ${s.id === c.responsavelId ? 'selected' : ''}>${esc(s.nome)}${s.setor !== setorDe(c) ? ' (administrador)' : ''}</option>`).join('')}</select></div>
  </div>
  <div class="mt-3 g-2 row">
    ${c.responsavelId !== me.id ? `<button class="btn soft sm" type="button" data-act="assumir">Assumir chamado</button>` : ''}
    ${c.status === 'Resolvido' ? `<button class="btn sec sm" type="button" data-act="fechar">Fechar chamado</button>` : ''}
    <button class="btn sec sm" type="button" data-act="editar">${ICON.edit}Editar</button>
    ${PODE.excluirChamado(me) ? `<button class="btn danger sec sm" type="button" data-act="excluir">${ICON.trash}Excluir</button>` : ''}</div>
    <p class="mt-3 mb-0 mx-0 small mut">Setor: <b>${esc(setorDe(c))}</b>. Para encaminhar a outro setor, use <b>Editar</b> e troque o tipo.</p></div>
  ${encerrado ? `<div class="sb"><div class="m-0 note info">${ICON.info}<p>Chamado <b>${esc(c.status.toLowerCase())}</b>: é um estado final. Só é possível registrar notas internas.</p></div></div>` : ''}
  <div class="sb"><div class="tabs" role="tablist">
      ${encerrado ? '' : `<button type="button" role="tab" aria-selected="${aba === 'msg'}" data-act="aba" data-v="msg">Responder ao aluno</button>`}
      <button type="button" role="tab" class="nota" aria-selected="${aba === 'nota'}" data-act="aba" data-v="nota">Nota interna</button></div>
    <form data-form="resp-sec">
      ${aba === 'msg' ? `<select class="input" id="d-tpl" aria-label="Respostas prontas" style="margin-bottom:8px;min-height:38px;font-size:13.5px"><option value="">Inserir resposta pronta…</option>${RESPOSTAS.map((r, i) => `<option value="${i}">${esc(r)}</option>`).join('')}</select>` : ''}
      <textarea class="input" name="txt" id="d-txt" maxlength="2000" style="min-height:100px" placeholder="${aba === 'msg' ? 'Mensagem que o aluno vai ver' : 'Visível apenas para a equipe da secretaria'}" aria-label="Texto"></textarea>
      ${aba === 'msg' ? `<div class="anexar">${campoArquivo({ id: 'd-arq', name: 'arq', rotulo: 'Anexar documento', aria: 'Anexar documento para o aluno (opcional)' })}</div>` : ''}
      <div class="mt-3 g-2 row">
        <button class="btn sm" type="submit" data-then="">${aba === 'msg' ? ICON.send + 'Enviar' : 'Salvar nota'}</button>
        ${aba === 'msg' ? ['Aguardando aluno', 'Resolvido'].filter(s => podeTransitar(c.status, s)).map(s => `<button class="btn sec sm" type="submit" data-then="${s}">${s === 'Resolvido' ? 'Enviar e resolver' : 'Enviar e aguardar aluno'}</button>`).join('') : ''}
      </div></form></div>
  <div class="sb"><h3 class="mb-4">Histórico e auditoria</h3><ol class="tl">${[...c.eventos].reverse().map(evHtml).join('')}</ol></div>`;
  p.classList.add('open');
  p.scrollTop = keep;
  const txt = $('#d-txt'); if (txt && rascResp[chaveResp()]) txt.value = rascResp[chaveResp()];
  syncLock();
}
ACT.sel = b => {
  if (innerWidth <= 1100 && history.state?.overlay !== 'painel') history.pushState({ overlay: 'painel' }, '');
  sel = b.dataset.id;
  marcarVisto(chamado(sel), eu());
  $$('.trow').forEach(r => { r.setAttribute('aria-current', r.dataset.id === sel); if (r.dataset.id === sel) { r.querySelector('.dot-novo')?.remove(); r.querySelector('.proto .sr')?.remove(); } });
  refreshDetail();
  if (innerWidth <= 1100) $('.back-row button')?.focus();
};
ACT.unsel = () => {
  if (history.state?.overlay === 'painel') { history.back(); return; }   // o popstate fecha o painel
  const id = sel; sel = null; refreshDetail(); $$('.trow').forEach(r => r.setAttribute('aria-current', 'false')); $(`.trow[data-id="${id}"]`)?.focus(); };
ACT.visao = b => { F.status = b.dataset.v; salvarF(); refreshSec(); };
ACT['limpar-f'] = () => { F = { ...F0 }; salvarF(); const q = $('#f-q'); if (q) q.value = ''; refreshSec(); };
ACT.aba = b => { aba = b.dataset.v; refreshDetail(); $('#d-txt')?.focus(); };
ACT.assumir = () => { const c = chamado(sel), me = eu().id; act(c, me, 'atr', me); if (c.status === 'Aberto') act(c, me, 'st', 'Em análise'); salvar(); refreshSec(); toast('Chamado atribuído a você.'); };
ACT.fechar = async () => {
  const c = chamado(sel);
  if (await confirmar('Fechar chamado?', `O chamado ${c.protocolo} será encerrado e o aluno verá o status "Fechado".`, 'Fechar chamado')) { act(c, eu().id, 'st', 'Fechado'); salvar(); refreshSec(); toast('Chamado fechado.'); }
};
ACT.editar = () => formChamado(chamado(sel));
ACT.balcao = () => formChamado(null);
ACT.excluir = async () => {
  const c = chamado(sel);
  if (!PODE.excluirChamado(eu())) { toast('Somente administradores excluem chamados.', true); return; }
  if (await confirmar('Excluir chamado?', `O chamado ${c.protocolo} e todo o histórico dele serão apagados. Para manter a rastreabilidade, prefira "Fechado" ou "Cancelado".`, 'Excluir definitivamente', true)) {
    registrar(eu().id, `Excluiu o chamado ${c.protocolo}.`);
    DB.chamados = DB.chamados.filter(x => x.id !== c.id); apagarAnexos(c.anexos); sel = null; salvar(); render(); toast('Chamado excluído.');
  }
};
CHANGE.push(el => {
  const k = el.id && el.id.startsWith('f-') && el.id !== 'f-q' ? el.id.slice(2) : null;
  if (k && k in F) { F[k] = el.value; salvarF(); refreshSec(); return; }
  if (el.dataset.ch && sel) {
    const c = chamado(sel);
    if (act(c, eu().id, el.dataset.ch, el.value || null)) { salvar(); refreshSec(); toast('Chamado atualizado.'); }
    else { refreshDetail(); toast('Essa mudança não é permitida pelo fluxo do chamado.', true); }
    return;
  }
  if (el.id === 'd-tpl' && el.value !== '') { const t = $('#d-txt'); t.value = (t.value ? t.value + '\n' : '') + RESPOSTAS[+el.value]; el.value = ''; t.focus(); }
});
let tq;
INPUT.push(el => { if (el.id === 'd-txt' && sel) rascResp[chaveResp()] = el.value; });
INPUT.push(el => { if (el.id === 'f-q') { clearTimeout(tq); tq = setTimeout(() => { F.q = el.value; salvarF(); refreshSec(); }, 150); } });
FORMS['resp-sec'] = async (f, e) => {
  const c = chamado(sel), me = eu().id, txt = f.txt.value.trim(), then = e.submitter?.dataset.then, arq = f.arq?.files[0];
  if (!txt && !arq) { toast(aba === 'msg' ? 'Escreva a resposta ou anexe um documento.' : 'Escreva o texto antes de enviar.', true); f.txt.focus(); return; }
  if (aba === 'nota') act(c, me, 'nota', txt);
  else {
    const anexo = arq ? await guardarAnexo(arq, me) : null;
    if (arq && !anexo) return;
    if (!c.responsavelId) act(c, me, 'atr', me);
    if (anexo) act(c, me, 'anexo', anexo);
    if (txt) act(c, me, 'msg', txt);
    if (then) act(c, me, 'st', then);
    else if (c.status === 'Aberto') act(c, me, 'st', 'Em análise');
  }
  delete rascResp[chaveResp()];
  salvar(); refreshSec(); toast(aba === 'nota' ? 'Nota interna salva.' : 'Resposta enviada ao aluno.');
};

/* ---------------- chamado de balcão e edição ---------------- */
function formChamado(c) {
  const ed = !!c, me = eu(), adm = ehAdmin(me);
  const lista = alunos().filter(a => a.ativo);
  if (!ed && !lista.length) {
    modal('Nenhum aluno cadastrado', `<p class="m-0">Para registrar um chamado de balcão, o aluno precisa ter uma conta. Peça para ele se cadastrar ou crie a conta em outra aba, pela página <b>Criar conta</b>.</p>`, `<button class="btn" type="button" data-act="modal-close">Entendi</button>`);
    return;
  }
  const m = modal(ed ? 'Editar chamado ' + c.protocolo : 'Registrar chamado de balcão', `
    <form id="fc" novalidate>
      ${ed ? '' : `<div class="field"><label for="fc-a">Aluno</label><select class="input" id="fc-a" name="alunoId">${lista.map(a => `<option value="${a.id}">${esc(a.nome)} — ${esc(a.matricula)}</option>`).join('')}</select></div>`}
      <div class="field"><label for="fc-t">Tipo de solicitação</label><select class="input" id="fc-t" name="tipoId">${DEPTOS.filter(d => ed || adm || d === me.setor).map(d => {
        const l = DB.tipos.filter(t => t.depto === d && (t.ativo || (ed && t.id === c.tipoId)));
        return l.length ? `<optgroup label="${esc(d)}">${l.map(t => `<option value="${t.id}" ${ed && t.id === c.tipoId ? 'selected' : ''}>${esc(t.nome)}</option>`).join('')}</optgroup>` : '';
      }).join('')}</select>${ed ? '<span class="hint">Escolher um tipo de outro setor encaminha o chamado para ele.</span>' : adm ? '' : `<span class="hint">Você registra chamados do seu setor (${esc(me.setor)}).</span>`}</div>
      ${ed ? '' : `<div class="field"><label for="fc-p">Prioridade</label><select class="input" id="fc-p" name="prioridade">${PRIOS.map(p => `<option ${p === 'Normal' ? 'selected' : ''}>${p}</option>`).join('')}</select></div>`}
      <div class="field"><label for="fc-s">Assunto</label><input class="input" id="fc-s" name="assunto" maxlength="90" value="${ed ? esc(c.assunto) : ''}">${fieldErr('assunto')}</div>
      <div class="field"><label for="fc-d">Descrição</label><textarea class="input" id="fc-d" name="descricao" maxlength="1500">${ed ? esc(c.descricao) : ''}</textarea>${fieldErr('descricao')}</div>
    </form>`,
    `<button class="btn sec" type="button" data-act="modal-close">Cancelar</button><button class="btn" type="submit" form="fc">${ed ? 'Salvar alterações' : 'Registrar chamado'}</button>`);
  $('#fc', m).onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const erros = {};
    if ((d.assunto || '').trim().length < 5) erros.assunto = 'Mínimo de 5 caracteres.';
    if ((d.descricao || '').trim().length < 15) erros.descricao = 'Mínimo de 15 caracteres.';
    if (Object.keys(erros).length) { showErrors(e.target, erros); return; }
    if (ed) {
      const antes = setorDe(c);
      if (!act(c, me.id, 'edit', { tipoId: d.tipoId, assunto: d.assunto.trim(), descricao: d.descricao.trim() })) { toast('Você não pode editar este chamado.', true); return; }
      toast(setorDe(c) !== antes ? `Chamado encaminhado para ${setorDe(c)}.` : 'Chamado atualizado.');
    } else {
      const n = novoChamado(d, me.id);
      if (!n) { toast('Escolha um tipo do seu setor.', true); return; }
      act(n, me.id, 'atr', me.id); act(n, me.id, 'st', 'Em análise');
      sel = n.id; F = { ...F0 }; salvarF(); toast(`Chamado ${n.protocolo} registrado.`);
    }
    salvar(); closeModal(); render();
  };
}

/* ---------------- tipos de solicitação ---------------- */
V.tipos = () => { const adm = PODE.gerirTipos(eu()); return appShell('tipos', `
  ${pageHead('Tipos de solicitação e prazos', 'Cada tipo define o setor, os documentos pedidos e o prazo de resposta. A prioridade ajusta o prazo: Baixa ×1,5 · Normal ×1 · Alta ×0,75 · Urgente ×0,5.', adm ? `<button class="btn" type="button" data-act="tipo-novo">${ICON.plus}Novo tipo</button>` : '')}
  ${adm ? '' : `<div class="note info">${ICON.info}<p>Somente consulta. O catálogo de tipos e prazos é mantido pelos administradores do sistema.</p></div>`}
  <div class="card"><table class="tbl stack"><thead><tr><th>Tipo</th><th>Setor</th><th class="num">Prazo</th><th class="num">Chamados</th><th>Situação</th>${adm ? '<th><span class="sr">Ações</span></th>' : ''}</tr></thead><tbody>
  ${DB.tipos.map(t => {
    const n = DB.chamados.filter(c => c.tipoId === t.id).length;
    return `<tr><td class="first"><b>${esc(t.nome)}</b><br><span class="small mut">${esc(t.docs)}</span></td><td data-l="Setor">${esc(t.depto)}</td><td data-l="Prazo" class="num nowrap">${slaTxt(t.slaH)}</td><td data-l="Chamados" class="num">${n}</td>
      <td data-l="Situação">${t.ativo ? '<span class="tagx on">Ativo</span>' : '<span class="tagx off">Inativo</span>'}</td>
      ${adm ? `<td data-l="Ações"><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sec sm" type="button" data-act="tipo-edit" data-id="${t.id}">Editar</button><button class="btn danger sec sm" type="button" data-act="tipo-del" data-id="${t.id}" aria-label="Excluir ${esc(t.nome)}">${ICON.trash}</button></div></td>` : ''}</tr>`;
  }).join('')}</tbody></table></div>
  ${calendarioHtml(adm)}`); };

/* ---------- RN22: dias sem expediente (o prazo não corre) ---------- */
const fmtSemana = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' });
function proximosSemExpediente(dias = 120) {
  const h = new Date(), out = [];
  for (let i = 0; i < dias; i++) {
    const d = new Date(h.getFullYear(), h.getMonth(), h.getDate() + i), w = d.getDay(), m = semExpediente(d);
    if (m && w !== 0 && w !== 6) out.push({ t: d.getTime(), k: chaveDia(d), motivo: m, extra: (DB.semExpediente || []).some(x => x.data === chaveDia(d)) });
  }
  return out;
}
function calendarioHtml(adm) {
  const l = proximosSemExpediente();
  return `<section class="mt-5 card" aria-labelledby="cal-h">
    <div class="card-h"><h2 id="cal-h">Dias sem expediente</h2><span class="small mut">Próximos 120 dias</span></div>
    <div class="card-b">
      <p class="small mut" style="margin-top:0">O prazo só corre em dias úteis. Sábados, domingos e feriados nacionais, do Amazonas e de Manaus já são descontados automaticamente.${adm ? ' Cadastre aqui recessos e feriados transferidos.' : ''}</p>
      ${l.length ? `<ul class="dias">${l.map(x => `<li><span class="dsem">${fmtSemana.format(new Date(x.t)).replace('.', '')}</span><span class="nowrap">${x.k.split('-').reverse().join('/')}</span><span class="dmot">${esc(x.motivo)}${x.extra ? ' <span class="tagx">cadastrado</span>' : ''}</span>${x.extra && adm ? `<button class="icon-btn" type="button" data-act="dia-off-del" data-k="${x.k}" aria-label="Remover ${esc(x.motivo)} de ${dia(x.t)}">${ICON.close}</button>` : ''}</li>`).join('')}</ul>` : '<p class="mut">Nenhum feriado em dia de semana nos próximos 120 dias.</p>'}
      ${adm ? `<form data-form="dia-off" class="dia-off" novalidate>
        <div class="field"><label for="do-d">Data</label><input class="input" id="do-d" name="data" type="date">${fieldErr('data')}</div>
        <div class="field"><label for="do-m">Motivo</label><input class="input" id="do-m" name="motivo" maxlength="60" placeholder="Ex.: Recesso escolar">${fieldErr('motivo')}</div>
        <button class="btn" type="submit">${ICON.plus}Adicionar</button></form>` : ''}
    </div></section>`;
}
/** Recalcula o prazo dos chamados em andamento depois de mudar o calendário. */
const recalcularPrazos = () => DB.chamados.filter(c => !c.resolvidoEm && c.status !== 'Cancelado').forEach(c => { c.prazo = calcPrazo(c); });
FORMS['dia-off'] = f => {
  if (!PODE.gerirTipos(eu())) return toast('Somente administradores alteram o calendário.', true);
  const d = Object.fromEntries(new FormData(f)), erros = {};
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(d.data || '');
  if (!ok) erros.data = 'Escolha a data.';
  else if ((DB.semExpediente || []).some(x => x.data === d.data)) erros.data = 'Essa data já está cadastrada.';
  else if (semExpediente(new Date(d.data + 'T12:00'))) erros.data = `Já não há expediente: ${semExpediente(new Date(d.data + 'T12:00'))}.`;
  if (!(d.motivo || '').trim()) erros.motivo = 'Informe o motivo.';
  showErrors(f, erros);
  if (Object.keys(erros).length) return;
  DB.semExpediente.push({ data: d.data, motivo: d.motivo.trim() });
  DB.semExpediente.sort((a, b) => a.data.localeCompare(b.data));
  recalcularPrazos(); registrar(eu().id, `Cadastrou ${d.data} sem expediente (${d.motivo.trim()}).`); salvar();
  toast('Dia sem expediente cadastrado. Os prazos foram recalculados.'); render({ limpar: true });
};
ACT['dia-off-del'] = b => {
  if (!PODE.gerirTipos(eu())) return;
  const x = DB.semExpediente.find(y => y.data === b.dataset.k); if (!x) return;
  confirmar('Remover este dia?', `${x.motivo} (${x.data.split('-').reverse().join('/')}) volta a ser dia útil e os prazos são recalculados.`, 'Remover', true).then(sim => {
    if (!sim) return;
    DB.semExpediente = DB.semExpediente.filter(y => y.data !== x.data);
    recalcularPrazos(); registrar(eu().id, `Removeu ${x.data} dos dias sem expediente.`); salvar(); render();
  });
};
function formTipo(t) {
  if (!PODE.gerirTipos(eu())) { toast('Somente administradores alteram o catálogo.', true); return; }
  const ed = !!t;
  const m = modal(ed ? 'Editar tipo' : 'Novo tipo de solicitação', `<form id="ft" novalidate>
    <div class="field"><label for="ft-n">Nome</label><input class="input" id="ft-n" name="nome" maxlength="70" value="${ed ? esc(t.nome) : ''}">${fieldErr('nome')}</div>
    <div class="grid2">
      <div class="field"><label for="ft-d">Setor responsável</label><select class="input" id="ft-d" name="depto">${DEPTOS.map(d => `<option ${ed && d === t.depto ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
      <div class="field"><label for="ft-s">Prazo (horas úteis)</label><input class="input" id="ft-s" name="slaH" type="number" min="1" max="2160" inputmode="numeric" value="${ed ? t.slaH : 72}">${fieldErr('slaH')}</div>
    </div>
    <p class="small mut" style="margin:-6px 0 12px">24 horas úteis = 1 dia útil. Fins de semana, feriados e dias sem expediente não contam.</p>
    <div class="field"><label for="ft-o">Documentos e orientações ao aluno</label><textarea class="input" id="ft-o" name="docs" maxlength="300" style="min-height:84px">${ed ? esc(t.docs) : ''}</textarea></div>
    <label class="check"><input type="checkbox" name="ativo" ${!ed || t.ativo ? 'checked' : ''}> Disponível no portal do aluno</label></form>`,
    `<button class="btn sec" type="button" data-act="modal-close">Cancelar</button><button class="btn" type="submit" form="ft">${ed ? 'Salvar' : 'Criar tipo'}</button>`);
  $('#ft', m).onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target)), sl = Math.round(+d.slaH), erros = {};
    if ((d.nome || '').trim().length < 3) erros.nome = 'Mínimo de 3 caracteres.';
    else if (DB.tipos.some(x => x !== t && norm(x.nome) === norm(d.nome.trim()))) erros.nome = 'Já existe um tipo com esse nome.';
    if (!(sl >= 1 && sl <= 2160)) erros.slaH = 'Entre 1 e 2160 horas.';
    if (Object.keys(erros).length) { showErrors(e.target, erros); return; }
    const v = { nome: d.nome.trim(), depto: d.depto, slaH: sl, docs: (d.docs || '').trim() || 'Sem documentos obrigatórios.', ativo: !!d.ativo };
    if (ed) { Object.assign(t, v); DB.chamados.filter(c => c.tipoId === t.id && !FINAL.has(c.status)).forEach(c => { c.prazo = calcPrazo(c); }); }
    else DB.tipos.push({ id: uid('t'), ...v });
    registrar(eu().id, `${ed ? 'Editou' : 'Criou'} o tipo "${v.nome}".`);
    salvar(); closeModal(); render(); toast(ed ? 'Tipo atualizado. Prazos em andamento recalculados.' : 'Tipo criado.');
  };
}
ACT['tipo-novo'] = () => formTipo(null);
ACT['tipo-edit'] = b => formTipo(DB.tipos.find(t => t.id === b.dataset.id));
ACT['tipo-del'] = async b => {
  if (!PODE.gerirTipos(eu())) { toast('Somente administradores alteram o catálogo.', true); return; }
  const t = DB.tipos.find(x => x.id === b.dataset.id), n = DB.chamados.filter(x => x.tipoId === t.id).length;
  if (n) {
    if (await confirmar('Tipo em uso', `"${t.nome}" está em ${n} chamado(s) e não pode ser excluído sem perder o histórico. Deseja desativá-lo? Ele deixa de aparecer para os alunos.`, 'Desativar tipo')) {
      const atual = tipo(t.id); if (atual.id) atual.ativo = false;
      registrar(eu().id, `Desativou o tipo "${t.nome}".`); salvar(); render(); toast('Tipo desativado.');
    }
  } else if (await confirmar('Excluir tipo?', `"${t.nome}" será removido do catálogo.`, 'Excluir', true)) {
    DB.tipos = DB.tipos.filter(x => x.id !== t.id); registrar(eu().id, `Excluiu o tipo "${t.nome}".`); salvar(); render(); toast('Tipo excluído.');
  }
};

/* ---------------- usuários ---------------- */
let abaU = 'aluno', qU = '';
/* Quem gerencia o quê (RN18): contas de alunos → Registro Acadêmico e administradores;
   contas de servidores → só administradores. */
V.usuarios = () => {
  const u = eu(), abas = [];
  if (PODE.gerirAlunos(u)) abas.push('aluno');
  if (PODE.gerirServidores(u)) abas.push('servidor');
  if (!abas.includes(abaU)) abaU = abas[0];
  const n = p => DB.usuarios.filter(x => x.papel === p).length;
  const pend = servidores().filter(x => x.pendente).length;
  const sub = PODE.gerirServidores(u) ? 'Como administrador, você aprova contas de servidor, define setores e gerencia todos os acessos.' : 'O Registro Acadêmico gerencia as contas dos alunos: curso, acesso e senha.';
  return appShell('usuarios', `
    ${pageHead('Usuários', sub)}
    ${pend && PODE.gerirServidores(u) ? `<div class="note warn">${ICON.alert}<p><b>${pend} ${pend > 1 ? 'contas de servidor aguardam' : 'conta de servidor aguarda'} aprovação.</b> Confira o setor antes de aprovar.</p></div>` : ''}
    <div class="toolbar">${abas.length > 1 ? `<div class="seg" role="group" aria-label="Perfil">
      <button type="button" data-act="aba-u" data-v="aluno" aria-pressed="${abaU === 'aluno'}">${ICON.student}Alunos <span class="tagx">${n('aluno')}</span></button>
      <button type="button" data-act="aba-u" data-v="servidor" aria-pressed="${abaU === 'servidor'}">${ICON.desk}Servidores <span class="tagx">${n('servidor')}</span>${pend ? `<span class="cnt-inline">${pend}</span>` : ''}</button></div>` : `<h2 class="m-0">Alunos <span class="tagx">${n('aluno')}</span></h2>`}
      <label class="search"><span class="sr">Buscar</span>${ICON.search}<input class="input" type="search" id="qu" placeholder="Nome, e-mail, matrícula ou SIAPE" value="${esc(qU)}"></label></div>
    <div class="card" id="ulist">${listaUsuarios()}</div>`);
};
function situacao(x) {
  if (x.pendente) return '<span class="tagx warn">Aguardando aprovação</span>';
  return x.ativo ? '<span class="tagx on">Ativa</span>' : '<span class="tagx off">Desativada</span>';
}
function listaUsuarios() {
  const q = norm(qU.trim()), me = eu().id, al = abaU === 'aluno';
  const l = DB.usuarios.filter(x => x.papel === abaU && (!q || norm(x.nome + ' ' + x.email + ' ' + (x.matricula || x.siape)).includes(q)))
    .sort((a, b) => (b.pendente ? 1 : 0) - (a.pendente ? 1 : 0) || a.nome.localeCompare(b.nome));
  if (!l.length) return emptyBox(al ? ICON.student : ICON.desk, q ? 'Ninguém encontrado' : `Nenhum ${al ? 'aluno' : 'servidor'} cadastrado`, q ? 'Tente outro termo de busca.' : `As contas aparecem aqui assim que forem criadas na página ${al ? 'de cadastro de aluno' : 'de cadastro de servidor'}.`);
  return `<table class="tbl stack"><thead><tr><th>Nome</th><th>${al ? 'Matrícula' : 'SIAPE'}</th><th>${al ? 'Curso' : 'Setor e perfil'}</th><th class="num">Chamados</th><th>Situação</th><th><span class="sr">Ações</span></th></tr></thead><tbody>
  ${l.map(x => {
    const nc = DB.chamados.filter(c => al ? c.alunoId === x.id : c.responsavelId === x.id).length;
    const acoes = x.id === me ? '<span class="small mut">Sua conta</span>'
      : x.pendente ? `<button class="btn sm" type="button" data-act="u-aprovar" data-id="${x.id}">${ICON.check}Aprovar</button><button class="btn danger sec sm" type="button" data-act="u-recusar" data-id="${x.id}">Recusar</button>`
      : `<button class="btn sec sm" type="button" data-act="u-editar" data-id="${x.id}">${ICON.edit}${al ? 'Curso' : 'Setor'}</button><button class="btn sec sm" type="button" data-act="u-ativo" data-id="${x.id}">${x.ativo ? 'Desativar' : 'Reativar'}</button><button class="btn sec sm" type="button" data-act="u-senha" data-id="${x.id}" aria-label="Redefinir senha de ${esc(x.nome)}" title="Redefinir senha">${ICON.key}</button>`;
    return `<tr><td class="first"><div class="person">${avatar(x, 34)}<span><b>${esc(x.nome)}${x.id === me ? ' <span class="tagx">você</span>' : ''}</b><small>${esc(x.email)}</small></span></div></td>
      <td data-l="${al ? 'Matrícula' : 'SIAPE'}"><span class="proto" style="color:var(--ink-2)">${esc(al ? x.matricula : x.siape)}</span></td>
      <td data-l="${al ? 'Curso' : 'Setor'}">${esc(al ? x.curso : x.setor)}${!al && x.admin ? ' <span class="tagx on">Administrador</span>' : ''}</td>
      <td data-l="Chamados" class="num">${nc}</td><td data-l="Situação">${situacao(x)}</td>
      <td data-l="Ações"><div class="g-2 row">${acoes}</div></td></tr>`;
  }).join('')}</tbody></table>`;
}
/** Executa uma ação de gestão de conta e atualiza a tela (as regras ficam em gerirConta). */
function executar(alvo, acao, valor, msg) {
  const r = gerirConta(eu(), alvo, acao, valor);
  if (r.erro) { toast(r.erro, true); return null; }
  if (msg) toast(msg);
  render();
  return r;
}
ACT['aba-u'] = b => { abaU = b.dataset.v; render(); };
INPUT.push(el => { if (el.id === 'qu') { qU = el.value; $('#ulist').innerHTML = listaUsuarios(); } });
ACT['u-aprovar'] = b => { const x = usuario(b.dataset.id); executar(x, 'aprovar', null, `Conta de ${first(x.nome)} aprovada (${x.setor}).`); };
ACT['u-recusar'] = async b => {
  const x = usuario(b.dataset.id);
  if (await confirmar('Recusar pedido de conta?', `O pedido de ${x.nome} (${x.setor}) será apagado.`, 'Recusar', true)) executar(x, 'recusar', null, 'Pedido recusado.');
};
ACT['u-ativo'] = async b => {
  const x = usuario(b.dataset.id);
  if (x.ativo && !await confirmar('Desativar conta?', `${x.nome} não conseguirá mais entrar no sistema. O histórico é mantido e a conta pode ser reativada depois.`, 'Desativar', true)) return;
  executar(x, 'ativo', !x.ativo, x.ativo ? 'Conta desativada.' : 'Conta reativada.');
};
ACT['u-editar'] = b => {
  const x = usuario(b.dataset.id), al = x.papel === 'aluno';
  const m = modal(al ? 'Alterar curso do aluno' : 'Setor e perfil do servidor', `<form id="fu" novalidate>
    <p class="small mut" style="margin-top:0">${esc(x.nome)} · ${esc(al ? 'matrícula ' + x.matricula : 'SIAPE ' + x.siape)}</p>
    ${al ? `<div class="field"><label for="fu-c">Curso</label><select class="input" id="fu-c" name="curso">${CURSOS.map(c => `<option ${c === x.curso ? 'selected' : ''}>${c}</option>`).join('')}</select><span class="hint">Use para transferência interna de curso. A mudança fica registrada na auditoria.</span></div>`
      : `<div class="field"><label for="fu-s">Setor</label><select class="input" id="fu-s" name="setor">${DEPTOS.map(d => `<option ${d === x.setor ? 'selected' : ''}>${d}</option>`).join('')}</select><span class="hint">O servidor passa a ver e atender só os chamados deste setor.</span></div>
         <label class="check"><input type="checkbox" name="admin" ${x.admin ? 'checked' : ''}> Administrador: supervisiona todos os setores, aprova contas e mantém o catálogo de tipos</label>`}
  </form>`, `<button class="btn sec" type="button" data-act="modal-close">Cancelar</button><button class="btn" type="submit" form="fu">Salvar</button>`);
  $('#fu', m).onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const passos = al ? [['curso', d.curso]] : [['setor', d.setor], ['admin', !!d.admin]];
    for (const [acao, valor] of passos) { const r = gerirConta(eu(), x, acao, valor); if (r.erro) { toast(r.erro, true); return; } }
    closeModal(); render(); toast('Alterações salvas.');
  };
};
ACT['u-senha'] = async b => {
  const x = usuario(b.dataset.id);
  if (!await confirmar('Redefinir senha?', `Uma senha temporária será gerada para ${x.nome}. A senha atual deixa de funcionar.`, 'Gerar senha temporária')) return;
  const r = executar(x, 'senha');
  if (r) modal('Senha temporária', `<p>Entregue esta senha para <b>${esc(x.nome)}</b>. Ela é exibida só agora. No próximo acesso, o sistema exige a troca.</p><p class="proto" style="font-size:22px;color:var(--ink);padding:14px;border:1px dashed var(--line-2);border-radius:10px;text-align:center;user-select:all">${r.tmp}</p>`, `<button class="btn" type="button" data-act="modal-close">Pronto</button>`);
};

/* ---------------- relatórios ---------------- */
V.relatorios = () => {
  const u = eu(), adm = ehAdmin(u), all = visiveis(u), k = indicadores(all);
  const bars = (rows, max) => `<div class="bars">${rows.map(([l, v, c]) => `<div class="bar"><span>${esc(l)}</span><span class="tr"><span class="fl ${c || ''}" style="width:${max ? v / max * 100 : 0}%"></span></span><span class="v">${v}${c === 'pct' ? '%' : ''}</span></div>`).join('')}</div>`;
  const stCor = { 'Aberto': 'info', 'Em análise': 'teal', 'Aguardando aluno': 'warn', 'Resolvido': '', 'Fechado': 'gray', 'Cancelado': 'gray' };
  const porSt = STATUS.map(s => [s, all.filter(c => c.status === s).length, stCor[s]]);
  const deps = adm ? DEPTOS : [u.setor];
  const porDep = deps.map(d => [d, all.filter(c => tipo(c.tipoId).depto === d).length]);
  const fin = all.filter(c => c.resolvidoEm);
  const slaDep = deps.map(d => { const f = fin.filter(c => tipo(c.tipoId).depto === d); return f.length ? [d, Math.round(f.filter(c => c.resolvidoEm <= c.prazo).length / f.length * 100)] : null; }).filter(Boolean);
  const notas = [5, 4, 3, 2, 1].map(n => [`${n} ${n === 1 ? 'estrela' : 'estrelas'}`, all.filter(c => c.avaliacao === n).length]);
  const trilha = [...all.flatMap(c => c.eventos.map(e => ({ em: e.em, quem: e.autor, txt: e.k === 'msg' ? 'Enviou mensagem.' : e.k === 'nota' ? 'Registrou nota interna.' : e.txt, proto: c.protocolo }))),
    ...(adm ? DB.logs.map(l => ({ em: l.em, quem: l.autor, txt: l.acao })) : [])].sort((a, b) => b.em - a.em).slice(0, 40);
  const sem = '<p class="m-0 mut small">Sem dados ainda.</p>';
  return appShell('relatorios', `
    ${pageHead('Relatórios', `${adm ? 'Todos os setores' : 'Setor ' + esc(u.setor)}: ${all.length} chamado${all.length === 1 ? '' : 's'} registrado${all.length === 1 ? '' : 's'} neste navegador.`, `<button class="btn sec" type="button" data-act="csv">${ICON.download}Exportar CSV</button>`)}
    <div class="kpis">
      <div class="kpi info"><span class="k-l"><i></i>Chamados</span><b>${k.total}</b><small>${k.ativos.length} em andamento</small></div>
      <div class="kpi ok"><span class="k-l"><i></i>Resolvidos no prazo</span><b>${k.pctSla === null ? '—' : k.pctSla + '%'}</b><small>${k.noPrazo} de ${k.resolvidos}</small></div>
      <div class="kpi"><span class="k-l"><i></i>Tempo médio de resolução</span><b>${k.tempoMedio === null ? '—' : dur(k.tempoMedio)}</b><small>sem contar pausas</small></div>
      <div class="kpi warn"><span class="k-l"><i></i>Satisfação média</span><b>${k.media === null ? '—' : k.media.toFixed(1).replace('.', ',')}</b><small>${k.nAval} avaliaç${k.nAval === 1 ? 'ão' : 'ões'}</small></div>
      <div class="kpi bad"><span class="k-l"><i></i>Prazo vencido agora</span><b>${k.vencidos.length}</b><small>${k.risco.length} em risco</small></div>
    </div>
    <div class="rep">
      <section class="card card-b"><h2>Chamados por status</h2>${all.length ? bars(porSt, Math.max(...porSt.map(r => r[1]))) : sem}</section>
      <section class="card card-b"><h2>Chamados por setor</h2>${all.length ? bars(porDep, Math.max(...porDep.map(r => r[1]))) : sem}</section>
      <section class="card card-b"><h2>Pedidos resolvidos no prazo, por setor</h2>${slaDep.length ? bars(slaDep.map(([d, v]) => [d, v, v < 70 ? 'bad' : v < 90 ? 'warn' : '']), 100).replace(/<span class="v">(\d+)<\/span>/g, '<span class="v">$1%</span>') : sem}</section>
      <section class="card card-b"><h2>Avaliações dos alunos</h2>${k.nAval ? bars(notas, Math.max(...notas.map(r => r[1]))) : sem}</section>
      <section class="card card-b wide"><h2>Trilha de auditoria</h2><p class="mut small">${adm ? 'Últimas 40 ações no sistema, incluindo acessos, notas internas e alterações de cadastro.' : 'Últimas 40 ações nos chamados do seu setor. Acessos e cadastros são vistos pelos administradores.'} Os registros não podem ser editados.</p>
        ${trilha.length ? `<ul class="audit">${trilha.map(t => `<li><span class="mut nowrap">${dt(t.em)}</span><span><b>${esc(t.quem)}</b> — ${esc(t.txt)}${t.proto ? ` <span class="proto">${esc(t.proto)}</span>` : ''}</span></li>`).join('')}</ul>` : sem}</section>
    </div>`);
};

/* ---------------- exportação CSV ---------------- */
ACT.csv = () => {
  const lista = $('#rows') ? filtrar() : visiveis(eu());
  /* Células que começam com = + - @ viram fórmula no Excel (CSV injection, OWASP): prefixamos com apóstrofo. */
  const cel = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const linhas = [['Protocolo', 'Assunto', 'Aluno', 'Matrícula', 'Tipo', 'Setor', 'Prioridade', 'Status', 'Responsável', 'Aberto em', 'Prazo', 'Concluído em', 'Situação do prazo', 'Avaliação'].map(cel).join(';')]
    .concat(lista.map(c => { const a = pessoa(c.alunoId), t = tipo(c.tipoId); return [c.protocolo, c.assunto, a.nome, a.matricula, t.nome, t.depto, c.prioridade, c.status, c.responsavelId ? pessoa(c.responsavelId).nome : '', dt(c.criadoEm), dt(prazoEf(c)), c.resolvidoEm ? dt(c.resolvidoEm) : '', sla(c).txt, c.avaliacao || ''].map(cel).join(';'); }));
  const txt = linhas.join('\n');
  const m = modal('Exportar chamados (CSV)', `<p>${lista.length} chamado${lista.length === 1 ? '' : 's'}${$('#rows') ? ' com os filtros atuais' : ''}. Separado por ponto e vírgula, abre direto no Excel.</p><textarea class="input" readonly style="min-height:160px;font-family:var(--mono);font-size:12.5px">${esc(txt)}</textarea>`,
    `<button class="btn sec" type="button" id="csv-copy">Copiar</button><button class="btn" type="button" id="csv-dl">${ICON.download}Baixar arquivo</button>`);
  $('#csv-copy', m).onclick = async () => { try { await navigator.clipboard.writeText(txt); toast('CSV copiado.'); } catch { $('textarea', m).select(); toast('Texto selecionado: use Ctrl+C.', true); } };
  $('#csv-dl', m).onclick = () => {
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + txt], { type: 'text/csv;charset=utf-8' })); a.download = 'chamados-solicitaif.csv'; document.body.append(a); a.click(); a.remove(); toast('Download iniciado.'); }
    catch { toast('Este ambiente bloqueia downloads: use Copiar.', true); }
  };
};
