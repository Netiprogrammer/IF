/* =====================================================================
   SolicitaIF · views-aluno.js
   Portal do aluno (lista, nova solicitação, detalhe) e "Minha conta".
   ===================================================================== */
'use strict';

const DRAFT = () => 'solicitaif:rascunho:' + eu().id;
let fAluno = 'todos', qAluno = '', nota = 0;

/* ---------------- meus chamados ---------------- */
V.aluno = () => {
  const u = eu();
  const meus = DB.chamados.filter(c => c.alunoId === u.id);
  const aguard = meus.filter(c => c.status === 'Aguardando aluno');
  const resolv = meus.filter(c => c.status === 'Resolvido');
  const lista = links => links.length === 1 ? `<a href="#chamado-${links[0].id}">${esc(links[0].assunto)}</a>`
    : `<ul class="note-lista">${links.map(c => `<li><a href="#chamado-${c.id}">${esc(c.assunto)}</a></li>`).join('')}</ul>`;
  const conta = { todos: meus.length, andamento: meus.filter(c => !FINAL.has(c.status)).length, concluidos: meus.filter(c => FINAL.has(c.status)).length };
  return appShell('aluno', `
    ${pageHead(`Olá, ${esc(first(u.nome))}`, `${esc(u.curso)} · matrícula ${esc(u.matricula)}`, `<a class="btn" href="#aluno-nova">${ICON.plus}Nova solicitação</a>`)}
    ${aguard.length ? `<div class="note warn">${ICON.alert}<p><b>A secretaria está aguardando você.</b> Responda para o atendimento continuar: ${lista(aguard)}</p></div>` : ''}
    ${resolv.length ? `<div class="note ok">${ICON.check}<p><b>${resolv.length > 1 ? 'Pedidos resolvidos' : 'Pedido resolvido'}!</b> Confirme e avalie o atendimento: ${lista(resolv)}</p></div>` : ''}
    ${meus.length ? `<div class="toolbar">
      <div class="seg" role="group" aria-label="Filtrar">${[['todos', 'Todos'], ['andamento', 'Em andamento'], ['concluidos', 'Encerrados']].map(([k, l]) => `<button type="button" data-act="faluno" data-v="${k}" aria-pressed="${fAluno === k}">${l}<span class="n">${conta[k]}</span></button>`).join('')}</div>
      <label class="search"><span class="sr">Buscar</span>${ICON.search}<input class="input" type="search" id="qa" placeholder="Buscar por protocolo ou assunto" value="${esc(qAluno)}"></label>
    </div><div class="tlist" id="alist">${alunoLista(meus)}</div>`
    : `<div class="card">${emptyBox(ICON.inbox, 'Você ainda não tem solicitações', 'Abra o seu primeiro pedido à secretaria. Você recebe um protocolo e o prazo previsto na hora.', `<a class="btn" href="#aluno-nova">${ICON.plus}Abrir solicitação</a>`)}</div>`}`);
};
function alunoLista(meus) {
  const q = norm(qAluno.trim());
  const l = meus.filter(c => fAluno === 'todos' || (fAluno === 'andamento' ? !FINAL.has(c.status) : FINAL.has(c.status)))
    .filter(c => !q || norm(c.protocolo + ' ' + c.assunto + ' ' + tipo(c.tipoId).nome).includes(q))
    .sort((a, b) => b.atualizadoEm - a.atualizadoEm);
  if (!l.length) return `<div class="card">${emptyBox(ICON.search, 'Nada encontrado', 'Nenhum chamado corresponde a este filtro.')}</div>`;
  const u = eu(), m = vistos(u);
  return l.map(c => `<a class="tcard${naoLido(c, u, m) ? ' tem-novo' : ''}" href="#chamado-${c.id}">
    <div><div class="tt"><span class="proto">${esc(c.protocolo)}</span><span>${esc(tipo(c.tipoId).nome)}</span>${naoLido(c, u, m) ? '<span class="novo">Novidade</span>' : ''}</div>
      <h2>${esc(c.assunto)}</h2>
      <div class="meta">Aberto em ${dia(c.criadoEm)}, atualizado ${rel(c.atualizadoEm)}</div></div>
    <div class="side-r">${stBadge(c.status)}${FINAL.has(c.status) ? '' : pbar(c)}<span class="meta">${c.status === 'Cancelado' ? '' : c.resolvidoEm ? 'Concluído em ' + dia(c.resolvidoEm) : c.pausaDesde ? 'Prazo pausado' : 'Resposta até ' + dt(prazoEf(c))}</span></div></a>`).join('');
}
ACT.faluno = b => { fAluno = b.dataset.v; render(); };
INPUT.push(el => { if (el.id === 'qa') { qAluno = el.value; $('#alist').innerHTML = alunoLista(DB.chamados.filter(c => c.alunoId === eu().id)); } });

/* ---------------- nova solicitação ---------------- */
let rasc = null;
V['aluno-nova'] = () => {
  rasc = store.get(DRAFT()) || { tipoId: '', assunto: '', descricao: '', anexos: [] };
  const grupos = DEPTOS.map(d => [d, DB.tipos.filter(t => t.ativo && t.depto === d)]).filter(([, l]) => l.length);
  return appShell('aluno-nova', `
    ${pageHead('Nova solicitação', 'Preencha os campos abaixo. Seu rascunho é salvo automaticamente.', '', `<a class="crumb" href="#aluno">${ICON.back}Meus chamados</a>`)}
    <div class="form-grid">
      <form class="card card-b" data-form="nova" novalidate>
        <div class="field"><label for="n-tipo">O que você precisa?</label>
          <select class="input" id="n-tipo" name="tipoId"><option value="">Selecione o tipo de solicitação</option>
          ${grupos.map(([d, l]) => `<optgroup label="${esc(d)}">${l.map(t => `<option value="${t.id}" ${rasc.tipoId === t.id ? 'selected' : ''}>${esc(t.nome)}</option>`).join('')}</optgroup>`).join('')}</select>${fieldErr('tipoId')}</div>
        <div class="field"><label for="n-assunto">Assunto</label>
          <input class="input" id="n-assunto" name="assunto" maxlength="90" placeholder="Ex.: Declaração para o estágio" value="${esc(rasc.assunto)}">${fieldErr('assunto')}</div>
        <div class="field"><label for="n-desc">Descreva o pedido</label>
          <textarea class="input" id="n-desc" name="descricao" maxlength="1500" placeholder="Conte o que você precisa e para quê. Quanto mais claro, mais rápida a resposta.">${esc(rasc.descricao)}</textarea>
          <span class="hint"><span id="n-count">${rasc.descricao.length}</span>/1500 caracteres</span>${fieldErr('descricao')}</div>
        <div class="field"><label for="n-file">Anexos <span class="mut" style="font-weight:500">(opcional)</span></label>
          ${campoArquivo({ id: 'n-file', multiple: true, rotulo: 'Escolher arquivos', semNome: true })}
          <span class="hint">PDF, JPG, PNG ou Word, até ${REGRAS.MAX_ANEXO_MB} MB cada e no máximo ${REGRAS.MAX_ANEXOS} arquivos.</span>
          <ul class="files" id="n-files">${filesHtml(rasc.anexos, true)}</ul></div>
        <label class="check"><input type="checkbox" name="decl"> Declaro que as informações e os documentos enviados são verdadeiros.</label>
        <div class="mt-1 mb-0 mx-0 field">${fieldErr('decl')}</div>
        <div class="mt-5 jc-between row"><button class="btn ghost" type="button" data-act="limpar-rasc">Limpar formulário</button><button class="btn lg" type="submit">${ICON.send}Enviar solicitação</button></div>
      </form>
      <aside class="form-aside"><div id="n-aside">${tipoAside(rasc.tipoId)}</div>
        <div class="card card-b"><h2>Depois de enviar</h2><ul class="small mut" style="margin:0;padding-left:18px;display:grid;gap:6px">
          <li>Você recebe um número de protocolo.</li><li>A secretaria responde por aqui, dentro do prazo.</li><li>Se pedirem um documento, você é avisado no topo da página.</li></ul></div></aside>
    </div>`);
};
function tipoAside(id) {
  const t = DB.tipos.find(x => x.id === id);
  if (!t) return `<div class="card card-b"><h2>Prazo e documentos</h2><p class="m-0 mut small">Escolha o tipo de solicitação para ver o setor responsável, o que anexar e em quanto tempo a secretaria responde.</p></div>`;
  return `<div class="card card-b tipo-card"><span class="small mut" style="font-weight:600">Prazo de resposta</span><div class="big">até ${slaTxt(t.slaH)}</div>
    <dl class="facts"><div><dt>Setor responsável</dt><dd>${esc(t.depto)}</dd></div><div><dt>O que anexar</dt><dd>${esc(t.docs)}</dd></div></dl></div>`;
}
const salvarRasc = () => store.set(DRAFT(), rasc);
CHANGE.push(el => {
  if (el.id === 'n-tipo') { rasc.tipoId = el.value; salvarRasc(); $('#n-aside').innerHTML = tipoAside(el.value); }
  if (el.id === 'n-file') {
    const arqs = [...el.files]; el.value = '';
    enviandoArq++;
    (async () => {
      for (const f of arqs) {
        if (rasc.anexos.length >= REGRAS.MAX_ANEXOS) { toast(`Máximo de ${REGRAS.MAX_ANEXOS} anexos por solicitação.`, true); break; }
        const a = await guardarAnexo(f, eu().id);
        if (a) rasc.anexos.push(a);
      }
      salvarRasc(); const ul = $('#n-files'); if (ul) ul.innerHTML = filesHtml(rasc.anexos, true);
    })().finally(() => { enviandoArq--; });
  }
});
INPUT.push(el => {
  if (el.form?.dataset.form === 'nova' && (el.name === 'assunto' || el.name === 'descricao')) {
    rasc[el.name] = el.value; salvarRasc();
    if (el.name === 'descricao') $('#n-count').textContent = el.value.length;
  }
});
let enviandoArq = 0;   // anexos ainda sendo gravados no IndexedDB
ACT['rm-file'] = b => { apagarAnexos(rasc.anexos.splice(+b.dataset.i, 1)); salvarRasc(); $('#n-files').innerHTML = filesHtml(rasc.anexos, true); };
ACT['limpar-rasc'] = () => { apagarAnexos(store.get(DRAFT())?.anexos); store.del(DRAFT()); render({ limpar: true }); };
FORMS.nova = f => {
  const d = { tipoId: f.tipoId.value, assunto: f.assunto.value.trim(), descricao: f.descricao.value.trim() };
  const erros = {};
  if (!DB.tipos.some(t => t.id === d.tipoId && t.ativo)) erros.tipoId = 'Escolha um tipo de solicitação.';
  if (d.assunto.length < 5) erros.assunto = 'Escreva um assunto com pelo menos 5 caracteres.';
  if (d.descricao.length < 15) erros.descricao = 'Descreva o pedido com pelo menos 15 caracteres.';
  if (!f.decl.checked) erros.decl = 'Confirme a declaração para enviar.';
  if (Object.keys(erros).length) { showErrors(f, erros); return; }
  if (enviandoArq) { toast('Aguarde: os anexos ainda estão sendo guardados.', true); return; }
  const c = novoChamado({ ...d, alunoId: eu().id, anexos: rasc.anexos.map(a => ({ ...a, por: eu().id })) }, eu().id);
  salvar(); store.del(DRAFT());
  toast(`Solicitação enviada. Protocolo ${c.protocolo}.`);
  go('chamado-' + c.id);
};

/* ---------------- detalhe do chamado ---------------- */
function viewChamado(id) {
  const u = eu(), c = chamado(id);
  if (!c || c.alunoId !== u.id) return appShell('aluno', `<div class="card">${emptyBox(ICON.inbox, 'Chamado não encontrado', 'Ele pode ter sido removido pela secretaria.', `<a class="btn" href="#aluno">Voltar aos meus chamados</a>`)}</div>`);
  marcarVisto(c, u);
  const t = tipo(c.tipoId), r = c.responsavelId && usuario(c.responsavelId);
  const etapas = ['Aberto', 'Em análise', 'Resolvido', 'Fechado'];
  const pos = c.status === 'Aguardando aluno' ? 1 : etapas.indexOf(c.status);
  // o aluno vê a conversa e o que muda para ele; atribuição, prioridade e edição são processo interno (ficam no painel)
  const evs = c.eventos.filter(e => !e.interno && !['atribuicao', 'prioridade', 'edicao'].includes(e.k));
  return appShell('aluno', `
    <div class="so-impressao"><b>SolicitaIF · Comprovante de solicitação</b><span>IFAM · Campus Manaus Zona Leste · emitido em ${dt(Date.now())}</span><span>Aluno: ${esc(u.nome)} · matrícula ${esc(u.matricula)}</span></div>
    ${pageHead(esc(c.assunto), `<span class="ph-meta"><span class="nowrap"><span class="proto">Protocolo ${esc(c.protocolo)}</span>${btnCopiar(c.protocolo)}</span><span>${esc(t.nome)}</span></span>`, `${stBadge(c.status)}<button class="btn sec sm nao-imprimir" type="button" data-act="imprimir">${ICON.file}Imprimir comprovante</button>`, `<a class="crumb" href="#aluno">${ICON.back}Meus chamados</a>`)}
    ${c.status === 'Cancelado' ? '' : `<div class="track">${etapas.map((s, i) => `<div class="${i < pos || (i === pos && i === 3) ? 'on' : ''} ${i === pos && i < 3 ? 'cur on' : ''}"><i>${i === pos && i < 3 ? ICON.dot : ICON.check}</i>${i === 1 && c.status === 'Aguardando aluno' ? 'Aguardando você' : s}</div>`).join('')}</div>`}
    ${c.status === 'Aguardando aluno' ? `<div class="note warn">${ICON.alert}<p><b>A secretaria precisa de uma resposta sua.</b> Leia a última mensagem e responda abaixo. O prazo da secretaria fica pausado até você responder.</p></div>` : ''}
    <div class="dgrid">
      <div style="display:grid;gap:16px">
        ${c.status === 'Resolvido' ? `<div class="card card-b" style="border-color:color-mix(in srgb,var(--brand) 40%,var(--line))"><h2>Seu pedido foi resolvido</h2><p class="mut">Como foi o atendimento? Avalie e confirme para encerrar. Se algo ficou pendente, reabra o chamado.</p>
          <div class="stars" role="radiogroup" aria-label="Nota do atendimento">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="${nota === n}" aria-label="${n} de 5" class="${n <= nota ? 'on' : ''}" data-act="nota" data-v="${n}">${ICON.star}</button>`).join('')}</div>
          <div class="mt-4 row"><button class="btn" type="button" data-act="confirmar" data-id="${c.id}">${ICON.check}Confirmar e encerrar</button><button class="btn sec" type="button" data-act="reabrir" data-id="${c.id}">Reabrir chamado</button></div></div>` : ''}
        <section class="card"><div class="card-h"><h2>Conversa e andamento</h2><span class="small mut">${evs.length} registro${evs.length === 1 ? '' : 's'}</span></div>
          <div class="card-b">
            <div class="ev ev-pedido"><div class="h"><span><b>Seu pedido</b></span><time>${dt(c.criadoEm)}</time></div><div class="bubble">${esc(c.descricao)}</div></div>
            <ol class="tl">${evs.map(e => evHtml(e, true)).join('')}</ol>
          </div>
          ${FINAL.has(c.status) ? '' : `<form class="card-b" style="border-top:1px solid var(--line)" data-form="resp-aluno" data-id="${c.id}">
            <div class="field"><label for="ra">Enviar mensagem</label><textarea class="input" id="ra" name="txt" maxlength="1500" placeholder="Escreva sua resposta para a secretaria…" style="min-height:96px"></textarea></div>
            <div class="resp-acoes">${campoArquivo({ name: 'arq', rotulo: 'Anexar arquivo', aria: 'Anexar arquivo à mensagem' })}<button class="btn" type="submit">${ICON.send}Enviar</button></div></form>`}
        </section>
      </div>
      <aside class="card card-b"><dl class="facts">
        <div><dt>Setor</dt><dd>${esc(t.depto)}</dd></div>
        <div><dt>Responsável</dt><dd>${r ? esc(r.nome) : '<span class="mut">Aguardando triagem</span>'}</dd></div>
        <div><dt>Aberto em</dt><dd>${dt(c.criadoEm)}</dd></div>
        ${c.status === 'Cancelado' ? '' : `<div><dt>${c.resolvidoEm ? 'Concluído em' : 'Prazo de resposta'}</dt><dd>${c.resolvidoEm ? dt(c.resolvidoEm) : c.pausaDesde ? 'Pausado enquanto aguarda você' : dt(prazoEf(c))}</dd></div>
        <div><dt>Situação do prazo</dt><dd style="display:grid;gap:8px">${slaChip(c)}${pbar(c)}</dd></div>`}
        ${c.avaliacao ? `<div><dt>Sua avaliação</dt><dd style="color:#f5a400;letter-spacing:2px">${'★'.repeat(c.avaliacao)}<span style="color:var(--line-2)">${'★'.repeat(5 - c.avaliacao)}</span></dd></div>` : ''}
        <div><dt>Anexos</dt><dd>${c.anexos.length ? `<ul class="files">${filesHtml(c.anexos)}</ul>` : '<span class="mut">Nenhum</span>'}</dd></div>
      </dl>
      ${c.status === 'Aberto' ? `<button class="mt-5 btn danger sec block" type="button" data-act="cancelar" data-id="${c.id}">Cancelar solicitação</button>` : ''}
      </aside>
    </div>`);
}
/** Item da linha do tempo, usado pelo aluno e pela secretaria. */
function evHtml(e, paraAluno = false) {
  const fala = e.k === 'msg' || e.k === 'nota';
  if (paraAluno && e.k === 'status') {                      // "Status alterado de "A" para "B"." → "Status mudou para B"
    const novo = (e.txt.match(/para "([^"]+)"/) || [])[1];
    if (novo) return `<li class="ev"><span class="dot">${ICON.dot}</span><div class="h"><span>Status mudou para <b>${esc(novo)}</b></span><time>${dt(e.em)}</time></div></li>`;
  }
  const cls = e.k === 'msg' ? 'msg from-' + e.papel : e.k === 'nota' ? 'nota' : '';
  const tag = e.papel === 'servidor' ? '<span class="rtag">Secretaria</span>' : e.papel === 'aluno' ? '<span class="rtag">Aluno</span>' : '';
  return `<li class="ev ${cls}"><span class="dot">${e.k === 'nota' ? ICON.note : fala ? ICON.msg : ICON.dot}</span>${fala
    ? `<div class="h"><span><b>${esc(e.autor)}</b>${tag}${e.k === 'nota' ? '<span class="rtag">Nota interna</span>' : ''}</span><time>${dt(e.em)}</time></div><div class="bubble">${esc(e.txt)}</div>`
    : `<div class="h"><span><b>${esc(e.autor)}</b> — ${esc(e.txt)}</span><time>${dt(e.em)}</time></div>`}</li>`;
}
ACT.nota = b => { nota = +b.dataset.v; render(); };
ACT.confirmar = b => {
  const c = chamado(b.dataset.id);
  if (!nota) { toast('Escolha uma nota de 1 a 5 antes de encerrar.', true); return; }
  act(c, eu().id, 'rate', nota); act(c, eu().id, 'st', 'Fechado'); salvar(); nota = 0; render();
  toast('Obrigado pela avaliação! Chamado encerrado.');
};
ACT.reabrir = b => {
  const c = chamado(b.dataset.id);
  act(c, eu().id, 'st', 'Em análise'); salvar(); render();
  toast('Chamado reaberto. Conte o que ficou pendente.'); $('#ra')?.focus();
};
ACT.cancelar = async b => {
  const c = chamado(b.dataset.id);
  if (await confirmar('Cancelar solicitação?', `O chamado ${c.protocolo} será cancelado e não poderá ser reaberto.`, 'Cancelar solicitação', true)) {
    act(c, eu().id, 'st', 'Cancelado'); salvar(); render(); toast('Solicitação cancelada.');
  }
};
FORMS['resp-aluno'] = async f => {
  const c = chamado(f.dataset.id), txt = f.txt.value.trim(), arq = f.arq.files[0];
  if (!txt && !arq) { toast('Escreva uma mensagem ou anexe um arquivo.', true); f.txt.focus(); return; }
  if (arq) { const a = await guardarAnexo(arq, eu().id); if (!a) return; act(c, eu().id, 'anexo', a); }
  if (txt) act(c, eu().id, 'msg', txt);
  if (c.status === 'Aguardando aluno') act(c, null, 'st', 'Em análise');
  salvar(); render({ limpar: true }); toast('Mensagem enviada à secretaria.');
};

/* ---------------- minha conta (aluno e servidor) ---------------- */
V.conta = () => {
  const u = eu(), aluno = u.papel === 'aluno';
  if (ehAdmin(u)) queueMicrotask(mostrarUso);              // espaço usado: calculado depois que a tela aparece
  return appShell('conta', `
    ${pageHead('Minha conta', 'Seus dados de acesso e preferências.')}
    ${u.senhaTemp ? `<div class="note warn">${ICON.key}<p><b>Você está usando uma senha temporária.</b> Defina uma nova senha agora, no quadro "Alterar senha".</p></div>` : ''}
    <div class="acc">
      <form class="card card-b" data-form="conta" novalidate>
        <div class="head">${avatar(u, 60)}<div><h2 class="m-0">${esc(u.nome)}</h2><span class="mut small">${esc(papelTxt(u))} · conta criada em ${dia(u.criadoEm)}</span></div></div>
        <div class="field"><label for="a-nome">Nome completo</label><input class="input" id="a-nome" name="nome" value="${esc(u.nome)}" maxlength="80" autocomplete="name">${fieldErr('nome')}</div>
        <div class="field"><label for="a-email">E-mail</label><input class="input" id="a-email" name="email" type="email" value="${esc(u.email)}" maxlength="100" autocomplete="email">${fieldErr('email')}</div>
        <div class="grid2">
          <div class="field"><label for="a-id">${aluno ? 'Matrícula' : 'SIAPE'}</label><input class="input" id="a-id" value="${esc(aluno ? u.matricula : u.siape)}" disabled><span class="hint">Não pode ser alterado.</span></div>
          ${aluno ? `<div class="field"><label for="a-curso">Curso</label><input class="input" id="a-curso" value="${esc(u.curso)}" disabled><span class="hint">Alterado somente pelo Registro Acadêmico.</span></div>`
            : `<div class="field"><label for="a-setor">Setor</label><input class="input" id="a-setor" value="${esc(u.setor)}" disabled><span class="hint">Definido por um administrador.</span></div>`}
        </div>
        <button class="btn" type="submit">Salvar alterações</button>
      </form>
      <div style="display:grid;gap:16px">
        <form class="card card-b" data-form="senha" novalidate><h2>${ICON.key.replace('<svg', '<svg style="width:18px;height:18px;vertical-align:-3px;margin-right:6px"')}Alterar senha</h2>
          ${pwField('s-a', 'atual', 'Senha atual', 'current-password')}
          ${pwField('s-n', 'nova', 'Nova senha', 'new-password')}
          ${pwField('s-n2', 'nova2', 'Confirmar nova senha', 'new-password')}
          <button class="btn sec" type="submit">Alterar senha</button></form>
        <div class="card card-b"><h2>Seus dados (LGPD)</h2><p class="mut small">Baixe uma cópia de tudo o que o sistema guarda sobre você${aluno ? ': perfil, solicitações, histórico e nomes dos anexos' : ': perfil e registros dos seus atendimentos'}.</p><button class="btn sec" type="button" data-act="meus-dados">${ICON.download}Baixar meus dados</button></div>
        ${aluno ? `<div class="card card-b danger-zone"><h2>Excluir minha conta</h2><p class="mut small">Seu acesso é removido. Os chamados ficam no histórico da secretaria sem os seus dados pessoais (como prevê a LGPD).</p><button class="btn danger sec" type="button" data-act="excluir-conta">Excluir minha conta</button></div>`
          : ehAdmin(u) ? `<div class="card card-b"><h2>Backup do sistema</h2><p class="mut small">Exclusivo do administrador. Leva contas, chamados, histórico e arquivos anexados para outro navegador ou computador num único arquivo <b>.json</b>. Ele contém dados pessoais: guarde com cuidado.</p>
            <p class="small" id="uso" aria-live="polite" style="margin:0 0 14px;color:var(--mut)">Calculando espaço usado…</p>
            <div class="g-2 row"><button class="btn sec" type="button" data-act="backup-exportar">${ICON.download}Exportar backup</button><button class="btn sec" type="button" data-act="backup-importar">${ICON.clip}Restaurar backup</button></div>
            <input type="file" id="bk-arq" accept=".json,application/json" hidden aria-label="Arquivo de backup"></div>
            <div class="card card-b danger-zone"><h2>Apagar dados</h2><p class="mut small">Apaga todas as contas, chamados, registros e arquivos guardados neste navegador e volta o sistema ao estado inicial.</p><button class="btn danger sec" type="button" data-act="reset">Apagar todos os dados</button></div>`
          : `<div class="card card-b"><h2>Seu perfil</h2><p class="m-0 mut small">Você atende os chamados do setor <b>${esc(u.setor)}</b>. Para mudar de setor ou desligar sua conta, fale com um administrador do sistema.</p></div>`}

      </div>
    </div>`);
};
FORMS.conta = f => {
  const r = atualizarConta(eu(), Object.fromEntries(new FormData(f)));
  if (r.erros) { showErrors(f, r.erros); return; }
  render(); toast('Dados atualizados.');
};
FORMS.senha = f => {
  const r = trocarSenha(eu(), f.atual.value, f.nova.value, f.nova2.value);
  if (r.erros) { showErrors(f, r.erros); return; }
  f.reset(); showErrors(f, {}); toast('Senha alterada.'); render();
};
ACT['excluir-conta'] = () => {
  const u = eu();
  const m = modal('Excluir conta', `<p>Para confirmar, digite a sua senha.</p>${pwField('x-pw', 'senha', 'Senha', 'current-password')}`,
    `<button class="btn sec" type="button" data-act="modal-close">Voltar</button><button class="btn danger" type="button" id="x-ok">Excluir definitivamente</button>`);
  $('#x-ok', m).onclick = () => {
    const pw = $('#x-pw', m);
    if (u.senha !== hashSenha(pw.value, u.sal)) { showErrors(m, { senha: 'Senha incorreta.' }); return; }
    registrar(u.id, 'Excluiu a própria conta.');
    DB.usuarios = DB.usuarios.filter(x => x.id !== u.id);
    store.set(RECENT_KEY, (store.get(RECENT_KEY) || []).filter(r => r.id !== u.id));
    salvar(); encerrarSessao(); closeModal(); toast('Conta excluída.'); go('inicio');
  };
};
