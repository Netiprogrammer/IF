/* =====================================================================
   SolicitaIF · views-public.js
   Página inicial, login e cadastro.
   ===================================================================== */
'use strict';

const V = {};   // rotas → função que devolve o HTML da página

/* ---------------- página inicial ---------------- */
/* Página inicial. Ordem pensada para quem chega pelo link (professor, aluno ou servidor):
   1. hero: o que é e o próximo passo · 2. problema: por que existe · 3. o que dá para pedir
   4. como funciona · 5. requisitos com prova verificável · 6. roteiro de teste · 7. roadmap
   8. dúvidas (objeções respondidas) · 9. convite final. */
V.inicio = () => {
  const u = eu();
  const ctas = u
    ? `<a class="btn lg" href="#${casa(u)}">Ir para o ${u.papel === 'aluno' ? 'portal do aluno' : 'painel da secretaria'} ${ICON.arrow}</a>`
    : `<button class="btn lg" type="button" data-act="scroll" data-to="professor">Testar em 5 minutos ${ICON.arrow}</button><a class="btn sec lg" href="#entrar">Entrar</a>`;
  const tipos = DB.tipos.filter(t => t.ativo);
  const ctaPedido = !u ? `<a class="btn" href="#cadastro">Criar conta de aluno</a><span class="mut small">Leva 1 minuto. Depois é só escolher o tipo e enviar.</span>`
    : u.papel === 'aluno' ? `<a class="btn" href="#aluno-nova">${ICON.plus}Abrir solicitação</a>` : `<a class="btn sec" href="#tipos">Ver prazos e setores no painel</a>`;
  const Q = DOC.qualidade;
  return publicShell(`
  <section class="hero"><div class="in">
    <div>
      <span class="pill"><b>Desafio 4</b>IFAM · Campus Manaus Zona Leste</span>
      <h1>Solicitações acadêmicas com protocolo, prazo e zero fila.</h1>
      <p class="lead">Peça declarações e documentos pelo celular, receba um protocolo na hora e saiba até quando será respondido, em dias úteis. A secretaria atende tudo em um só painel.</p>
      <div class="ctas">${ctas}</div>
      <div class="fine"><span>${ICON.check}Protocolo e prazo no envio</span><span>${ICON.check}Nada para instalar</span><span>${ICON.check}Dados guardados no seu navegador</span></div>
    </div>
    <div class="shot" aria-hidden="true">
      <div class="frame">
        <div class="f-side"><div class="f-brand">${MARCA}<b>Solicita<i>IF</i></b></div>
          <span class="on">${ICON.inbox}Fila</span><span>${ICON.chart}Relatórios</span><span>${ICON.tag}Tipos e SLA</span><span>${ICON.users}Usuários</span></div>
        <div class="f-main">
          <h4>Fila de chamados</h4>
          <div class="f-kpis"><div><b>12</b>em andamento</div><div class="bad"><b>1</b>SLA vencido</div><div><b>94%</b>no prazo</div></div>
          ${[['Declaração de matrícula', '2026.00041', 'Em análise', 'ok', 'Faltam 18 h'], ['Revisão de nota', '2026.00039', 'Aguardando aluno', 'pause', 'SLA pausado'], ['Trancamento de matrícula', '2026.00037', 'Aberto', 'warn', 'Vence em 6 h'], ['Histórico escolar', '2026.00035', 'Resolvido', 'ok', 'No prazo']]
            .map(([a, p, s, k, t]) => `<div class="f-row"><span><strong>${a}</strong><span class="proto">${p}</span></span>${stBadge(s)}<span class="sla sla-${k}">${k === 'pause' ? ICON.pause : ICON.clock}${t}</span></div>`).join('')}
        </div>
      </div>
      <div class="float a"><span class="fi">${ICON.check}</span><span><b>Solicitação enviada</b><span>Protocolo 2026.00042 · 3 dias úteis</span></span></div>
      <div class="float b"><span class="fi">${ICON.msg}</span><span><b>A secretaria respondeu</b><span>Histórico escolar · agora mesmo</span></span></div>
      <p class="shot-cap">Ilustração da fila da secretaria</p>
    </div>
  </div></section>

  <section class="band" id="problema"><div class="wrap">
    <div class="sec-head"><span class="eyebrow">O problema</span><h2>O balcão não dá conta de tantos pedidos</h2>
      <p>Hoje cada pedido depende de fila, papel e da memória de quem atende. O SolicitaIF resolve cada uma dessas dores.</p></div>
    <div class="pains">
      ${[[ICON.file, 'Burocracia', 'Cada setor tem um formulário, e ninguém sabe as regras de cor.', 'Cada tipo de pedido já diz o setor, o que anexar e o prazo.'],
         [ICON.users, 'Filas físicas', 'O aluno perde aula no balcão, às vezes só para perguntar o andamento.', 'Pedido e acompanhamento pelo celular, a qualquer hora.'],
         [ICON.clip, 'Documentos perdidos', 'Papéis passam de mão em mão entre setores e somem no caminho.', 'Anexos e conversa ficam presos ao número de protocolo.'],
         [ICON.alert, 'Sem retorno', 'Sem prazo nem resposta, o aluno não sabe se o pedido foi visto.', 'O aluno vê a etapa, o prazo e cada novidade, e avalia o atendimento.']]
        .map(([ic, t, p, f]) => `<article class="pain"><div class="ic">${ic}</div><h3>${t}</h3><p>${p}</p><div class="fix">${ICON.check}<span>${f}</span></div></article>`).join('')}
    </div>
  </div></section>

  <section class="band alt" id="pedidos"><div class="wrap">
    <div class="sec-head"><span class="eyebrow">O que dá para pedir</span><h2>${tipos.length} tipos de solicitação, cada um com setor e prazo</h2>
      <p>Antes de enviar, você já sabe para onde o pedido vai, o que anexar e em quantos dias úteis terá resposta. Fins de semana e feriados de Manaus não contam.</p></div>
    <div class="cat">
      ${tipos.map(t => `<article class="cat-i"><h3>${esc(t.nome)}</h3>
        <div class="cat-m"><span class="prazo">${ICON.clock}até ${slaTxt(t.slaH)}</span><span class="setor">${esc(t.depto)}</span></div>
        <p><b>Anexar:</b> ${esc(t.docs)}</p></article>`).join('')}
    </div>
    <div class="cat-foot">${ctaPedido}</div>
  </div></section>

  <section class="band" id="como"><div class="wrap">
    <div class="sec-head"><span class="eyebrow">Como funciona</span><h2>Do pedido à resposta em quatro etapas</h2>
      <p>Cada solicitação vira um chamado com protocolo, responsável e prazo calculado sozinho.</p></div>
    <div class="steps">
      ${[['O aluno abre o pedido', 'Escolhe o tipo, descreve e anexa PDF ou foto. Recebe protocolo e prazo na hora.'],
         ['A secretaria faz a triagem', 'Define a prioridade e o responsável. O prazo se ajusta à prioridade.'],
         ['Conversa no chamado', 'Respostas, pedidos de documento e notas internas. Enquanto espera o aluno, o prazo fica pausado.'],
         ['Resolução e avaliação', 'A secretaria anexa o documento pronto, o aluno confirma e avalia de 1 a 5.']]
        .map(([t, p], i) => `<div class="step"><div class="n">${i + 1}</div><h3>${t}</h3><p>${p}</p></div>`).join('')}
    </div>
    <div class="flow"><span class="lbl">Ciclo de vida:</span>${['Aberto', 'Em análise', 'Aguardando aluno', 'Resolvido', 'Fechado'].map(stBadge).join(`<span class="arr">${ICON.arrow}</span>`)}<span class="mut small" style="margin-left:6px">ou ${stBadge('Cancelado')} antes da resolução</span></div>
  </div></section>

  <section class="band alt" id="requisitos"><div class="wrap">
    <div class="sec-head"><span class="eyebrow">Requisitos essenciais</span><h2>Tudo o que o desafio pede, funcionando e testado</h2></div>
    <div class="feats">
      <article class="feat"><div class="ic">${ICON.student}</div><h3>Portal de autoatendimento</h3><ul>
        ${['O aluno sabe o prazo e os documentos antes de enviar', 'Anexos de verdade: a secretaria abre o PDF ou a foto', 'O rascunho não se perde se a aba fechar', 'Pensado primeiro para o celular'].map(x => `<li>${ICON.check}<span>${x}</span></li>`).join('')}</ul></article>
      <article class="feat"><div class="ic">${ICON.shield}</div><h3>CRUD completo e seguro</h3><ul>
        ${['Chamados, tipos de solicitação e usuários', 'Senhas com hash e sal, nunca em texto', 'Cada setor só vê os próprios chamados', 'Cada ação fica registrada na auditoria'].map(x => `<li>${ICON.check}<span>${x}</span></li>`).join('')}</ul></article>
      <article class="feat"><div class="ic">${ICON.chart}</div><h3>Painel institucional</h3><ul>
        ${['Prazos vencidos e em risco aparecem primeiro', 'Prazo em dias úteis, com feriados de Manaus', 'Relatórios de prazo e satisfação, com CSV', 'Backup completo para levar a outro computador'].map(x => `<li>${ICON.check}<span>${x}</span></li>`).join('')}</ul></article>
    </div>
    <div class="prova" aria-label="Qualidade verificável">
      <div><b>${Q.unidade}</b><span>testes automáticos das regras de negócio</span></div>
      <div><b>${Q.e2e}</b><span>verificações de ponta a ponta no computador, no celular e no modo escuro</span></div>
      <div><b>${Q.axe}</b><span>violações de acessibilidade (WCAG 2.1 AA) em todas as telas</span></div>
      <a class="prova-link" href="https://github.com/Netiprogrammer/IF" target="_blank" rel="noopener">Ver o código e os testes no GitHub ${ICON.arrow}</a>
    </div>
  </div></section>

  <section class="band" id="professor"><div class="wrap">
    <div class="guide">
      <div class="gl"><span class="eyebrow">Roteiro de teste</span><h2>Teste o sistema do zero em 5 minutos</h2>
        <p>Nada vem preenchido: você cria as contas e os pedidos. Tudo fica salvo neste navegador, mesmo se fechar e abrir de novo.</p>
        <div class="row" style="margin-top:24px">${u ? `<a class="btn" href="#${casa(u)}">Ir para o ${u.papel === 'aluno' ? 'portal' : 'painel'}</a>` : `<a class="btn" href="#cadastro-servidor">1. Criar conta de servidor</a><a class="btn sec" href="#cadastro">Criar conta de aluno</a>`}</div></div>
      <ol>
        <li><span>Crie uma <b>conta de servidor</b> com o código <code>${CODIGO_SERVIDOR}</code>. A primeira é a do <b>administrador</b>.</span></li>
        <li><span>Abra <b>outra aba</b> do site e crie uma <b>conta de aluno</b>. Cada aba guarda o seu próprio login.</span></li>
        <li><span>Como aluno, <b>abra uma solicitação</b> e anexe um PDF ou uma foto.</span></li>
        <li><span>Na aba do administrador, <b>assuma o chamado</b> e peça um documento: o prazo fica pausado.</span></li>
        <li><span>Responda como aluno. Depois <b>anexe o documento e resolva</b>, <b>avalie</b> e confira os <b>Relatórios</b>.</span></li>
        <li><span>Extra: peça uma conta de servidor de <b>outro setor</b>. Ela só entra depois de <b>aprovada em Usuários</b> e só vê os chamados do próprio setor.</span></li>
      </ol>
    </div>
  </div></section>

  <section class="band alt" id="roadmap"><div class="wrap">
    <div class="sec-head"><span class="eyebrow">Roadmap de 40 horas</span><h2>Ciclo de vida do produto</h2><p>Cada etapa tem uma entrega obrigatória, e todas estão na documentação do projeto.</p></div>
    <div class="road">
      ${[['Fase 1', 'Ideação e validação', 'Viabilidade', ['Problema e proposta de valor', 'Stakeholders e personas', 'Hipóteses e roteiro de entrevista'], 'visao', 'Ver visão do produto'],
         ['Fase 2', 'Arquitetura e blueprint', 'Requisitos e UML', [`${DOC.rf.length} requisitos funcionais rastreados`, 'Regras de negócio e não funcionais', 'Casos de uso, classes, estados e sequência'], 'requisitos', 'Ver requisitos e UML'],
         ['Fase 3', 'Construção e execução', 'Desenvolvimento do MVP', ['Portal do aluno e painel da secretaria', 'CRUD, prazos em dias úteis e auditoria', 'Testes automatizados'], '', 'Você está nele'],
         ['Fase 4', 'Go-to-market', 'O pitch', ['Roteiro de 5 minutos', 'Demonstração em duas abas', 'Perguntas prováveis da banca'], 'pitch', 'Ver roteiro do pitch']]
        .map(([f, t, s, l, aba, cta], i) => `<article class="phase ${i === 2 ? 'now' : ''}"><div class="ph-t"><span>${f}</span><span class="here">${i === 2 ? 'Este site' : 'Entregue'}</span></div><h3>${t}</h3><div class="sub">${s}</div><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>${aba ? `<button class="btn sec sm" type="button" data-act="ir-doc" data-v="${aba}" style="margin-top:16px">${cta}</button>` : ''}</article>`).join('')}
    </div>
  </div></section>

  <section class="band" id="sobre"><div class="wrap">
    <div class="sobre">
      <div>
        <div class="sec-head" style="margin-bottom:22px"><span class="eyebrow">Sobre o projeto</span><h2>Um projeto de alunos do IFAM para o IFAM</h2></div>
        <p class="sobre-txt">${esc(DOC.sobre.origem)}</p>
        <p class="sobre-missao"><b>Nossa missão:</b> ${esc(DOC.sobre.missao)}</p>
        <p class="sobre-txt">${esc(DOC.sobre.diferencial)}</p>
      </div>
      <div class="valores">${DOC.sobre.valores.map(([t, p]) => `<div><h3>${esc(t)}</h3><p>${esc(p)}</p></div>`).join('')}</div>
    </div>
    <div class="equipe-box"><h3>Equipe</h3><ul class="equipe">${DOC.equipe.map(n => `<li>${avatar({ nome: n }, 44)}<span>${esc(n)}</span></li>`).join('')}</ul></div>
  </div></section>

  <section class="band alt" id="duvidas"><div class="wrap faq-wrap">
    <div class="sec-head"><span class="eyebrow">Dúvidas</span><h2>Perguntas frequentes</h2><p>O que costumam perguntar antes de testar.</p></div>
    <div class="faq">
      ${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('')}
    </div>
  </div></section>

  <section class="band alt" id="comecar" style="padding-top:0"><div class="wrap">
    <div class="fim">
      <h2>Pronto para ver funcionando?</h2>
      <p>Crie a conta de servidor, abra outra aba como aluno e siga o roteiro. Leva 5 minutos, e nada vem preenchido.</p>
      <div class="row">${u ? `<a class="btn lg" href="#${casa(u)}">Ir para o ${u.papel === 'aluno' ? 'portal do aluno' : 'painel da secretaria'} ${ICON.arrow}</a>`
        : `<a class="btn lg" href="#cadastro-servidor">Começar pela secretaria ${ICON.arrow}</a><a class="btn sec lg" href="#cadastro">Sou aluno</a>`}</div>
    </div>
  </div></section>`);
};
/** Dúvidas frequentes: respostas curtas e honestas, inclusive sobre os limites do protótipo. */
const FAQ = [
  ['Preciso instalar alguma coisa?', 'Não. Abre em qualquer navegador atual, no computador ou no celular. Se quiser, dá para instalar como aplicativo pelo menu do navegador, e ele funciona até sem internet.'],
  ['Onde ficam os dados?', 'No seu próprio navegador: os dados no armazenamento local e os anexos no IndexedDB. Nada é enviado para um servidor. Para levar tudo a outro computador, o administrador exporta um backup em Minha conta e restaura no outro navegador.'],
  ['Como testo aluno e secretaria ao mesmo tempo?', 'Use duas abas. Cada aba guarda o próprio login, e o que você faz em uma aparece sozinho na outra, sem recarregar.'],
  ['O prazo conta fim de semana e feriado?', 'Não. O prazo só corre em dias úteis: sábados, domingos e feriados nacionais, do Amazonas e de Manaus ficam de fora. O administrador ainda pode cadastrar recessos.'],
  ['Os dados estão seguros?', 'As senhas são guardadas com hash e sal, nunca em texto. Tudo o que é digitado é tratado contra injeção de código, e o conteúdo dos anexos é conferido. Por ser um protótipo sem servidor, quem tem acesso ao computador consegue alterar os dados pelo console do navegador; em produção, as mesmas regras rodariam num servidor.'],
  ['Esqueci a senha. E agora?', 'O Registro Acadêmico (para alunos) ou um administrador (para servidores) gera uma senha temporária, que você troca no primeiro acesso.'],
  ['É o sistema oficial do IFAM?', 'Não. É um protótipo acadêmico do Desafio 4, feito por alunos do Campus Manaus Zona Leste.']
];

/* ---------------- layout das telas de acesso ---------------- */
function authShell(content) {
  return `<div class="auth">
    <aside class="auth-art">
      ${brand()}
      <div class="q"><h2>Seu pedido, do protocolo à resposta, em um só lugar.</h2>
        <p>Acompanhe prazos, converse com a secretaria e receba seus documentos sem enfrentar fila.</p>
        <ul><li>${ICON.check}Protocolo e prazo na hora do envio</li><li>${ICON.check}Aviso quando a secretaria precisar de você</li><li>${ICON.check}Histórico completo de cada atendimento</li></ul></div>
    </aside>
    <main class="auth-main" id="conteudo" tabindex="-1">
      <div class="auth-top">${brand()}<a class="btn ghost sm" href="#inicio">${ICON.back}Voltar ao site</a></div>
      <div class="auth-box">${eu() ? `<div class="note info">${ICON.info}<p>Você está conectado como <b>${esc(eu().nome)}</b>. <a href="#${casa(eu())}">Voltar ao sistema</a> — ao entrar com outra conta, esta sessão é encerrada.</p></div>` : ''}${content}</div>
    </main>
  </div>`;
}

/* ---------------- entrar ---------------- */
V.entrar = () => {
  const rec = recentes();
  return authShell(`
    <h1>Entrar</h1><p class="sub">Use o e-mail, a matrícula (aluno) ou o SIAPE (servidor).</p>
    ${rec.length ? `<div class="recent" aria-label="Contas usadas neste navegador">${rec.map(r => `<div class="rec-item"><button type="button" data-act="recente" data-ident="${esc(r.ident)}">${avatar(r, 36)}<span><b>${esc(r.nome)}</b><small>${esc(r.ident)} · ${r.papel === 'aluno' ? 'Aluno' : 'Servidor'}</small></span></button><button class="icon-btn esquecer" type="button" data-act="esquecer" data-id="${r.id}" aria-label="Esquecer ${esc(r.nome)} neste navegador" title="Esquecer neste navegador">${ICON.close}</button></div>`).join('')}</div><div class="divider">ou entre com outra conta</div>` : ''}
    <form data-form="login" novalidate>
      <div class="form-err hide" id="login-err">${ICON.alert}<span></span></div>
      <div class="field"><label for="l-id">E-mail, matrícula ou SIAPE</label><input class="input" id="l-id" name="ident" autocomplete="username" required></div>
      ${pwField('l-pw', 'senha', 'Senha', 'current-password', 'required')}
      <label class="check" style="margin:-4px 0 20px"><input type="checkbox" name="lembrar"> Manter conectado neste navegador</label>
      <button class="btn lg block" type="submit">Entrar</button>
    </form>
    <p class="auth-alt">Ainda não tem conta? <a href="#cadastro">Criar conta</a></p>`);
};
ACT.esquecer = b => {         // privacidade em computador compartilhado (laboratório, biblioteca)
  store.set(RECENT_KEY, (store.get(RECENT_KEY) || []).filter(r => r.id !== b.dataset.id));
  render(); toast('Conta removida da lista deste navegador.');
};
ACT.recente = b => { $('#l-id').value = b.dataset.ident; $('#l-pw').focus(); };
FORMS.login = f => {
  const r = entrar(f.ident.value, f.senha.value, f.lembrar.checked);
  if (r.erro) {
    const box = $('#login-err'); box.classList.remove('hide'); $('span', box).textContent = r.erro;
    f.senha.value = ''; f.senha.focus(); return;
  }
  const destino = voltarPara; voltarPara = null;
  if (r.u.senhaTemp) { toast('Você entrou com uma senha temporária. Defina uma nova senha.', 'info'); go('conta'); return; }
  toast(`Olá, ${first(r.u.nome)}!`);
  go(destino || casa(r.u));
};

/* ---------------- cadastro ---------------- */
function cadastroView(papel) {
  const aluno = papel === 'aluno';
  return authShell(`
    <h1>Criar conta</h1><p class="sub">${aluno ? 'Abra e acompanhe suas solicitações à secretaria.' : 'Atenda a fila de chamados do seu setor.'}</p>
    <div class="seg" role="group" aria-label="Tipo de conta">
      <a href="#cadastro" ${aluno ? 'aria-current="page"' : ''}>${ICON.student}Sou aluno</a>
      <a href="#cadastro-servidor" ${aluno ? '' : 'aria-current="page"'}>${ICON.desk}Sou servidor</a>
    </div>
    <form data-form="cadastro" data-papel="${papel}" novalidate>
      <div class="field"><label for="c-nome">Nome completo</label><input class="input" id="c-nome" name="nome" autocomplete="name" maxlength="80">${fieldErr('nome')}</div>
      <div class="field"><label for="c-email">E-mail</label><input class="input" id="c-email" name="email" type="email" autocomplete="email" maxlength="100" placeholder="${aluno ? 'voce@email.com' : 'voce@instituicao.edu.br'}">${fieldErr('email')}</div>
      <div class="grid2">
        ${aluno
          ? `<div class="field"><label for="c-mat">Matrícula</label><input class="input" id="c-mat" name="matricula" inputmode="numeric" maxlength="14" placeholder="Ex.: 2024004054">${fieldErr('matricula')}</div>
             <div class="field"><label for="c-curso">Curso</label><select class="input" id="c-curso" name="curso"><option value="">Selecione</option>${CURSOS.map(c => `<option>${c}</option>`).join('')}</select>${fieldErr('curso')}</div>`
          : `<div class="field"><label for="c-siape">SIAPE</label><input class="input" id="c-siape" name="siape" inputmode="numeric" maxlength="8" placeholder="Ex.: 1234567">${fieldErr('siape')}</div>
             <div class="field"><label for="c-setor">Setor</label><select class="input" id="c-setor" name="setor"><option value="">Selecione</option>${DEPTOS.map(d => `<option>${d}</option>`).join('')}</select>${fieldErr('setor')}</div>`}
      </div>
      ${aluno ? '' : `<div class="field"><label for="c-cod">Código institucional</label><input class="input" id="c-cod" name="codigo" autocomplete="off" placeholder="Fornecido pela coordenação">
        <span class="hint">Para a demonstração, use <b>${CODIGO_SERVIDOR}</b>.</span>${fieldErr('codigo')}</div>
        <div class="note info">${ICON.shield}<p>${servidores().some(s => s.ativo && !s.pendente) ? 'Seu pedido vai para um <b>administrador</b>, que confere o setor e aprova a conta. Depois disso você entra normalmente.' : 'Esta será a <b>primeira conta de servidor</b>: ela vira a conta de <b>administrador</b>, que aprova os próximos servidores.'}</p></div>`}
      ${pwField('c-pw', 'senha', 'Senha', 'new-password', 'maxlength="64"')}
      <div class="meter" id="c-meter" data-v="0" aria-hidden="true" style="margin:-10px 0 16px"><i></i><i></i><i></i><i></i></div>
      ${pwField('c-pw2', 'senha2', 'Confirmar senha', 'new-password', 'maxlength="64"')}
      <label class="check"><input type="checkbox" name="termos"> Entendo que é uma demonstração e que meus dados ficam salvos apenas neste navegador.</label>
      <div class="field" style="margin:4px 0 18px">${fieldErr('termos')}</div>
      <button class="btn lg block" type="submit">Criar conta</button>
    </form>
    <p class="auth-alt">Já tem conta? <a href="#entrar">Entrar</a></p>`);
}
V.cadastro = () => cadastroView('aluno');
V['cadastro-servidor'] = () => cadastroView('servidor');
INPUT.push(el => { if ((el.id === 'c-mat' || el.id === 'c-siape') && /\D/.test(el.value)) el.value = el.value.replace(/\D/g, ''); });   // só números
INPUT.push(el => { if (el.id === 'c-pw') $('#c-meter').dataset.v = el.value ? Math.max(1, forca(el.value)) : 0; });
FORMS.cadastro = f => {
  const d = Object.fromEntries(new FormData(f));
  d.papel = f.dataset.papel; d.termos = f.termos.checked;
  d.codigo = d.codigo || '';
  const r = cadastrar(d);
  if (r.erros) { showErrors(f, r.erros); return; }
  if (r.pendente) {        // RN16: servidor novo espera a aprovação de um administrador
    aposRota = () => modal('Pedido de conta enviado', `<p>A conta de <b>${esc(r.u.nome)}</b> (${esc(r.u.setor)}) foi criada e <b>aguarda a aprovação de um administrador</b>.</p><p style="margin:0">Peça para um administrador abrir <b>Usuários → Servidores</b> e aprovar. Depois disso, é só entrar.</p>`,
      `<button class="btn" type="button" data-act="modal-close">Entendi</button>`);
    go('entrar'); return;
  }
  iniciarSessao(r.u, false);
  registrar(r.u.id, 'Entrou no sistema.'); salvar();
  toast(r.u.admin ? `Conta criada. ${first(r.u.nome)}, você é o administrador do sistema.` : `Conta criada. Bem-vindo(a), ${first(r.u.nome)}!`, r.u.admin ? 'info' : false);
  go(casa(r.u));
};
ACT['pw-toggle'] = b => {
  const i = b.previousElementSibling, show = i.type === 'password';
  i.type = show ? 'text' : 'password';
  b.innerHTML = show ? ICON.eyeOff : ICON.eye;
  b.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
};
ACT.scroll = b => {
  if (rotaAtual() !== 'inicio') { rolarPara = b.dataset.to; go('inicio'); return; }
  const el = document.getElementById(b.dataset.to);
  el && el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};
