/* =====================================================================
   SolicitaIF · views-public.js
   Página inicial, login e cadastro.
   ===================================================================== */
'use strict';

const V = {};   // rotas → função que devolve o HTML da página

/* ---------------- página inicial ---------------- */
/* Página inicial. A peça de destaque é o comprovante de protocolo (o que o aluno leva do balcão, e a forma
   da marca), calculado ao vivo: próximo protocolo real e data de resposta pelo calendário de dias úteis.
   O resto é quieto: tabela onde o conteúdo é tabela, lista onde é lista, sem rótulos acima dos títulos. */
const fmtPrazoLongo = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
function bilheteHtml() {
  const t = DB.tipos.find(x => x.ativo && x.nome === 'Histórico escolar') || DB.tipos.find(x => x.ativo);
  if (!t) return '';
  const agora = Date.now(), prazo = somarUteis(agora, t.slaH * H), hoje = semExpediente(new Date(agora));
  const proto = new Date(agora).getFullYear() + '.' + String(DB.seq + 1).padStart(5, '0');
  const nota = hoje ? `Hoje não há expediente (${motivoCurto(hoje)}), então os ${slaTxt(t.slaH)} começam a contar no próximo dia útil.`
    : `São ${slaTxt(t.slaH)}, contados a partir de agora.`;
  return `<aside class="bilhete" aria-label="Exemplo de comprovante, calculado agora">
    <div class="b-topo">${MARCA}<span>Comprovante de solicitação</span></div>
    <div class="b-proto"><span>Protocolo</span><b>${proto}</b></div>
    <dl class="b-dados"><div><dt>Pedido</dt><dd>${esc(t.nome)}</dd></div><div><dt>Setor</dt><dd>${esc(t.depto)}</dd></div></dl>
    <div class="b-corte" aria-hidden="true"></div>
    <div class="b-prazo"><span>Resposta até</span><b>${fmtPrazoLongo.format(prazo)}</b><p>${esc(nota)}</p></div>
    <ol class="b-etapas" aria-label="Etapas"><li class="on" aria-current="step">Aberto</li><li>Em análise</li><li>Resolvido</li></ol>
  </aside>`;
}
/* Público: direção, registro acadêmico, coordenações e TI do campus. Objetivo: levar a um piloto.
   Ordem do argumento: o que muda no atendimento → o que já vem pronto → como funciona → o que a gestão
   passa a ver → como adotar (e o que ainda falta, dito com clareza) → demonstração → quem propõe → dúvidas. */
V.inicio = () => {
  const u = eu();
  const irPara = u ? `<a class="btn lg" href="#${casa(u)}">Ir para o ${u.papel === 'aluno' ? 'portal do aluno' : 'painel da secretaria'}</a>` : '';
  const ctas = u ? irPara : `<button class="btn lg" type="button" data-act="scroll" data-to="demonstracao">Ver funcionando em 5 minutos</button><button class="btn sec lg" type="button" data-go="projeto">Ler a documentação técnica</button>`;
  const tipos = DB.tipos.filter(t => t.ativo);
  const setores = new Set(tipos.map(t => t.depto)).size;
  const Q = DOC.qualidade;
  return publicShell(`
  <section class="hero"><div class="in">
    <div>
      <h1>Cada pedido de aluno com protocolo, setor responsável e prazo.</h1>
      <p class="lead">O SolicitaIF organiza as solicitações discentes do campus: o aluno pede pelo celular, cada setor atende na própria fila e a gestão vê quais prazos foram cumpridos. O balcão continua aberto, só que nenhum pedido se perde.</p>
      <div class="ctas">${ctas}</div>
      <p class="mt-5 mut small">Proposta do Desafio 4, feita por alunos do Campus Manaus Zona Leste.</p>
    </div>
    ${bilheteHtml()}
  </div></section>

  <section class="band" id="muda"><div class="wrap">
    <div class="sec-head"><h2>O que muda para quem atende</h2>
      <p>Hoje o pedido depende de fila, papel e da memória de quem está no balcão. Com o SolicitaIF, cada um vira um registro com dono e data.</p></div>
    <table class="antes"><caption class="sr">Como é hoje e como fica com o SolicitaIF</caption>
      <thead><tr><th scope="col"><span class="sr">Etapa</span></th><th scope="col">No balcão, hoje</th><th scope="col">Com o SolicitaIF</th></tr></thead>
      <tbody>${[['Entrada', 'Pedidos chegam pelo balcão, por e-mail e por recado, e cada setor tem um formulário.', 'Um canal só. O aluno escolhe o tipo, e o pedido cai no setor certo com os anexos exigidos.'],
         ['Fila', 'Ninguém sabe ao certo o que está parado, nem há quanto tempo.', 'Cada setor tem a sua fila, com os vencidos e os que estão perto de vencer no topo.'],
         ['Documentos', 'Papéis passam de mão em mão entre setores e se perdem no caminho.', 'Anexos e conversa ficam presos ao número de protocolo, com o histórico de quem fez o quê.'],
         ['Retorno', 'O aluno volta ao balcão só para perguntar o andamento.', 'O aluno vê a etapa e o prazo pelo celular e é avisado quando o setor precisa de algo.'],
         ['Gestão', 'Não há como saber quantos pedidos chegam nem se os prazos são cumpridos.', 'Relatórios por setor com prazo cumprido, tempo médio e satisfação, exportáveis em CSV.']]
        .map(([t, a, b]) => `<tr><th scope="row">${t}</th><td data-l="No balcão, hoje">${a}</td><td data-l="Com o SolicitaIF">${b}</td></tr>`).join('')}</tbody>
    </table>
  </div></section>

  <section class="band alt" id="pedidos"><div class="wrap">
    <div class="sec-head"><h2>${tipos.length} tipos de pedido prontos para usar, em ${setores} setores</h2>
      <p>Cada tipo já diz o setor, o prazo e o que o aluno precisa anexar. O administrador muda qualquer um deles na tela Tipos e prazos, sem programar.</p></div>
    <table class="tbl-cat"><caption class="sr">Tipos de solicitação</caption>
      <thead><tr><th scope="col">Pedido</th><th scope="col">Setor</th><th scope="col">Resposta em até</th><th scope="col">O que anexar</th></tr></thead>
      <tbody>${tipos.map(t => `<tr><th scope="row">${esc(t.nome)}</th><td data-l="Setor">${esc(t.depto)}</td><td data-l="Resposta em até" class="c-prazo">${slaTxt(t.slaH)}</td><td data-l="O que anexar">${esc(t.docs)}</td></tr>`).join('')}</tbody>
    </table>
    <p class="cat-foot mut">Fins de semana e feriados nacionais, do Amazonas e de Manaus não contam no prazo. Recessos do campus são cadastrados pelo administrador.</p>
  </div></section>

  <section class="band" id="como"><div class="wrap">
    <div class="sec-head"><h2>Do pedido à resposta em quatro etapas</h2>
      <p>O fluxo é o mesmo em todos os setores.</p></div>
    <div class="steps">
      ${[['O aluno abre o pedido', 'Escolhe o tipo, descreve e anexa PDF ou foto. Recebe o protocolo e a data de resposta na hora.'],
         ['O setor faz a triagem', 'Define a prioridade e quem vai atender. Pedido urgente tem metade do prazo.'],
         ['Conversa no chamado', 'Respostas, pedidos de documento e notas internas ficam no mesmo lugar. Enquanto o setor espera o aluno, o prazo fica pausado.'],
         ['Resolução e avaliação', 'O setor anexa o documento pronto, e o aluno confirma e avalia de 1 a 5. Sem confirmação, o pedido fecha sozinho em 7 dias.']]
        .map(([t, p], i) => `<div class="step"><div class="n">${i + 1}</div><h3>${t}</h3><p>${p}</p></div>`).join('')}
    </div>
    <div class="flow"><span class="lbl">Ciclo de vida:</span>${['Aberto', 'Em análise', 'Aguardando aluno', 'Resolvido', 'Fechado'].map(stBadge).join(`<span class="arr">${ICON.arrow}</span>`)}<span class="mut small">ou ${stBadge('Cancelado')} antes da resolução</span></div>
  </div></section>

  <section class="band alt" id="gestao"><div class="wrap">
    <div class="sec-head"><h2>O que a direção passa a enxergar</h2>
      <p>Tudo sai dos próprios pedidos, sem planilha à parte.</p></div>
    <div class="pontos">
      ${[['Prazo cumprido por setor', 'Quantos pedidos cada setor resolveu dentro do prazo, e o tempo médio de resposta.'],
         ['O que está vencendo', 'Pedidos vencidos e em risco aparecem no topo da fila de cada setor.'],
         ['Satisfação dos alunos', 'A nota de 1 a 5 que o aluno dá ao confirmar cada atendimento.'],
         ['Trilha de auditoria', 'Cada mudança de status, responsável, prioridade ou prazo fica registrada com autor e horário.'],
         ['Acesso por setor', 'Cada servidor vê só os pedidos do próprio setor. Conta nova de servidor só entra depois de aprovada por um administrador.'],
         ['Dados em planilha', 'A fila e os relatórios saem em CSV, e o aluno baixa uma cópia dos próprios dados (LGPD).']]
        .map(([t, p]) => `<div><h3>${t}</h3><p>${p}</p></div>`).join('')}
    </div>
  </div></section>

  <section class="band" id="adocao"><div class="wrap">
    <div class="sec-head"><h2>Como adotar sem parar o atendimento</h2>
      <p>A proposta é começar pequeno, medir e só então ampliar.</p></div>
    <ol class="road">
      ${[['Piloto no Registro Acadêmico', 'Começar com declaração de matrícula e histórico escolar, pedidos simples e de baixo risco.'],
         ['Balcão registrado', 'Quem prefere ir ao balcão continua sendo atendido. O servidor abre um chamado de balcão, e o pedido entra na mesma fila, com o mesmo prazo.'],
         ['Medir e ampliar', 'Com os relatórios do piloto em mãos, incluir as coordenações de curso e de estágio, a assistência estudantil e a TI.'],
         ['Virar serviço do campus', 'Servidor com banco de dados, login institucional, avisos por e-mail e integração com o sistema acadêmico.']]
        .map(([t, p], i) => `<li class="phase"><span class="ph-t">Etapa ${i + 1}</span><h3>${t}</h3><p>${p}</p></li>`).join('')}
    </ol>
    <div class="mt-5 note info">${ICON.info}<div><b>O que o protótipo ainda não faz.</b> Hoje os dados ficam guardados no navegador de quem usa, sem servidor. Isso basta para demonstrar e testar o fluxo completo, mas não para o campus inteiro: para isso existe a etapa 4. As regras de negócio já estão separadas da interface, prontas para essa migração.</div></div>
    <p class="prova">Verificado por ${Q.unidade} testes das regras de negócio, ${Q.e2e} verificações de ponta a ponta (computador, celular e modo escuro) e ${Q.axe ? Q.axe + ' violações' : 'nenhuma violação'} de acessibilidade WCAG 2.1 AA. <a href="https://github.com/Netiprogrammer/IF" target="_blank" rel="noopener">Ver o código e os testes no GitHub</a></p>
  </div></section>

  <section class="band alt" id="demonstracao"><div class="wrap">
    <div class="guide">
      <div class="gl"><h2>Veja o fluxo completo em 5 minutos</h2>
        <p>Nada vem preenchido: você faz o papel da secretaria e o do aluno, em duas abas do navegador. Os dados ficam só neste navegador.</p>
        <div class="mt-5 row">${u ? irPara.replace(' lg', '') : `<a class="btn" href="#cadastro-servidor">Criar conta de servidor</a><a class="btn sec" href="#cadastro">Criar conta de aluno</a>`}</div></div>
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

  <section class="band" id="sobre"><div class="wrap">
    <div class="sobre">
      <div>
        <div class="mb-5 sec-head"><h2>Quem está propondo</h2></div>
        <p class="sobre-txt">${esc(DOC.sobre.origem)}</p>
        <p class="sobre-missao"><b>Nossa missão:</b> ${esc(DOC.sobre.missao)}</p>
      </div>
      <div class="equipe-box"><h3>Equipe</h3><ul class="equipe">${DOC.equipe.map(n => `<li>${avatar({ nome: n }, 44)}<span>${esc(n)}</span></li>`).join('')}</ul></div>
    </div>
  </div></section>

  <section class="band alt" id="duvidas"><div class="wrap faq-wrap">
    <div class="sec-head"><h2>Perguntas frequentes</h2><p>Custo, implantação e segurança.</p></div>
    <div class="faq">
      ${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('')}
    </div>
  </div></section>`);
};
/** Dúvidas de quem decide a adoção: respostas curtas e honestas, inclusive sobre os limites do protótipo. */
const FAQ = [
  ['Quanto custa?', 'Para testar, nada: o protótipo é um site publicado no GitHub Pages, sem licença nem instalação, e abre em qualquer navegador atual, no computador ou no celular. Para uso oficial, o campus precisaria hospedar o sistema com um banco de dados, por exemplo num servidor da própria TI.'],
  ['Isso substitui o sistema acadêmico?', 'Não. O SolicitaIF cuida do pedido: quem pediu, quem atende, o prazo e a resposta. Matrícula, notas e diários continuam no sistema acadêmico do instituto. A integração entre os dois está prevista na etapa 4 da adoção.'],
  ['E o aluno sem celular, ou que prefere o balcão?', 'Continua sendo atendido. O servidor registra o pedido como chamado de balcão, que ganha protocolo e segue a mesma fila e o mesmo prazo.'],
  ['Os prazos podem ser mudados?', 'Sim. O administrador define o prazo de cada tipo de pedido e cadastra recessos e dias sem expediente. Fins de semana e feriados nacionais, do Amazonas e de Manaus já são descontados, e pedidos urgentes têm metade do prazo.'],
  ['Os dados estão seguros?', 'As senhas são guardadas com hash e sal, nunca em texto. Tudo o que é digitado é tratado contra injeção de código, e o conteúdo dos anexos é conferido. Por ser um protótipo sem servidor, quem tem acesso ao computador consegue alterar os dados pelo console do navegador; em produção, as mesmas regras rodariam num servidor.'],
  ['E se o aluno não responder?', 'Enquanto o setor espera o aluno, o prazo do setor fica pausado. Se o pedido já foi resolvido e o aluno não confirma, ele fecha sozinho em 7 dias.'],
  ['Como testo aluno e secretaria ao mesmo tempo?', 'Use duas abas. Cada aba guarda o próprio login, e o que você faz em uma aparece sozinho na outra, sem recarregar.'],
  ['É o sistema oficial do IFAM?', 'Não. É um protótipo acadêmico do Desafio 4, feito por alunos do Campus Manaus Zona Leste para o campus avaliar.']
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
      <div class="mt-1 mb-4 mx-0 field">${fieldErr('termos')}</div>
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
    aposRota = () => modal('Pedido de conta enviado', `<p>A conta de <b>${esc(r.u.nome)}</b> (${esc(r.u.setor)}) foi criada e <b>aguarda a aprovação de um administrador</b>.</p><p class="m-0">Peça para um administrador abrir <b>Usuários → Servidores</b> e aprovar. Depois disso, é só entrar.</p>`,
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
