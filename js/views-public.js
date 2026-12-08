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
let heroAnimado = false;   // a entrada do comprovante acontece uma vez por carregamento, não a cada atualização da tela
const fmtPrazoLongo = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
function bilheteHtml() {
  const t = DB.tipos.find(x => x.ativo && x.nome === 'Histórico escolar') || DB.tipos.find(x => x.ativo);
  if (!t) return '';
  const agora = Date.now(), prazo = somarUteis(agora, t.slaH * H), hoje = semExpediente(new Date(agora));
  const proto = new Date(agora).getFullYear() + '.' + String(DB.seq + 1).padStart(5, '0');
  const motivo = hoje.replace(/\s*\(.*\)$/, '');                     // "Nossa Senhora da Conceição (Manaus)" → sem o parêntese
  const nota = hoje ? `Hoje não há expediente (${/^(Sábado|Domingo)$/.test(motivo) ? motivo.toLowerCase() : motivo}), então os ${slaTxt(t.slaH)} começam a contar no próximo dia útil.`
    : `São ${slaTxt(t.slaH)}, contados a partir de agora.`;
  const anima = !heroAnimado; heroAnimado = true;
  return `<aside class="bilhete${anima ? ' entra' : ''}" aria-label="Exemplo de comprovante, calculado agora">
    <div class="b-topo">${MARCA}<span>Comprovante de solicitação</span></div>
    <div class="b-proto"><span>Protocolo</span><b>${proto}</b></div>
    <dl class="b-dados"><div><dt>Pedido</dt><dd>${esc(t.nome)}</dd></div><div><dt>Setor</dt><dd>${esc(t.depto)}</dd></div></dl>
    <div class="b-corte" aria-hidden="true"></div>
    <div class="b-prazo"><span>Resposta até</span><b>${fmtPrazoLongo.format(prazo)}</b><p>${esc(nota)}</p></div>
    <ol class="b-etapas" aria-label="Etapas"><li class="on" aria-current="step">Aberto</li><li>Em análise</li><li>Resolvido</li></ol>
  </aside>`;
}
V.inicio = () => {
  const u = eu();
  const irPara = u ? `<a class="btn lg" href="#${casa(u)}">Ir para o ${u.papel === 'aluno' ? 'portal do aluno' : 'painel da secretaria'}</a>` : '';
  const ctas = u ? irPara : `<button class="btn lg" type="button" data-act="scroll" data-to="professor">Testar em 5 minutos</button><a class="btn sec lg" href="#entrar">Entrar</a>`;
  const tipos = DB.tipos.filter(t => t.ativo);
  const ctaPedido = !u ? `<a class="btn" href="#cadastro">Criar conta de aluno</a><span class="mut small">Leva 1 minuto. Depois é só escolher o tipo e enviar.</span>`
    : u.papel === 'aluno' ? `<a class="btn" href="#aluno-nova">${ICON.plus}Abrir solicitação</a>` : `<a class="btn sec" href="#tipos">Ver prazos e setores no painel</a>`;
  const Q = DOC.qualidade;
  const lista = l => `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
  return publicShell(`
  <section class="hero"><div class="in">
    <div>
      <p class="kicker">Desafio 4 do IFAM Campus Manaus Zona Leste</p>
      <h1>Solicitações acadêmicas com protocolo, prazo e zero fila.</h1>
      <p class="lead">Peça declarações e documentos pelo celular, receba um protocolo na hora e saiba até quando será respondido, em dias úteis. A secretaria atende tudo em um só painel.</p>
      <div class="ctas">${ctas}</div>
    </div>
    ${bilheteHtml()}
  </div></section>

  <section class="band" id="problema"><div class="wrap">
    <div class="sec-head"><h2>O balcão não dá conta de tantos pedidos</h2>
      <p>Hoje cada pedido depende de fila, papel e da memória de quem atende.</p></div>
    <table class="antes"><caption class="sr">Como é hoje e como fica com o SolicitaIF</caption>
      <thead><tr><th scope="col"><span class="sr">Problema</span></th><th scope="col">No balcão, hoje</th><th scope="col">Com o SolicitaIF</th></tr></thead>
      <tbody>${[['Burocracia', 'Cada setor tem um formulário, e ninguém sabe as regras de cor.', 'Cada tipo de pedido já diz o setor, o que anexar e o prazo.'],
         ['Fila', 'O aluno perde aula no balcão, às vezes só para perguntar o andamento.', 'Pedido e acompanhamento pelo celular, a qualquer hora.'],
         ['Documentos', 'Papéis passam de mão em mão entre setores e somem no caminho.', 'Anexos e conversa ficam presos ao número de protocolo.'],
         ['Retorno', 'Sem prazo nem resposta, o aluno não sabe se o pedido foi visto.', 'O aluno vê a etapa, o prazo e cada novidade, e avalia o atendimento.']]
        .map(([t, a, b]) => `<tr><th scope="row">${t}</th><td data-l="No balcão, hoje">${a}</td><td data-l="Com o SolicitaIF">${b}</td></tr>`).join('')}</tbody>
    </table>
  </div></section>

  <section class="band alt" id="pedidos"><div class="wrap">
    <div class="sec-head"><h2>${tipos.length} tipos de solicitação, cada um com setor e prazo</h2>
      <p>Antes de enviar, você já sabe para onde o pedido vai, o que anexar e em quantos dias úteis terá resposta. Fins de semana e feriados de Manaus não contam.</p></div>
    <table class="tbl-cat"><caption class="sr">Tipos de solicitação</caption>
      <thead><tr><th scope="col">Pedido</th><th scope="col">Setor</th><th scope="col">Resposta em até</th><th scope="col">O que anexar</th></tr></thead>
      <tbody>${tipos.map(t => `<tr><th scope="row">${esc(t.nome)}</th><td data-l="Setor">${esc(t.depto)}</td><td data-l="Resposta em até" class="c-prazo">${slaTxt(t.slaH)}</td><td data-l="O que anexar">${esc(t.docs)}</td></tr>`).join('')}</tbody>
    </table>
    <div class="cat-foot">${ctaPedido}</div>
  </div></section>

  <section class="band" id="como"><div class="wrap">
    <div class="sec-head"><h2>Do pedido à resposta em quatro etapas</h2>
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
    <div class="sec-head"><h2>Tudo o que o desafio pede, funcionando e testado</h2></div>
    <div class="req">
      <div><h3>Portal de autoatendimento</h3>${lista(['O aluno sabe o prazo e os documentos antes de enviar', 'Anexos de verdade: a secretaria abre o PDF ou a foto', 'O rascunho não se perde se a aba fechar', 'Pensado primeiro para o celular'])}</div>
      <div><h3>CRUD completo e seguro</h3>${lista(['Chamados, tipos de solicitação e usuários', 'Senhas com hash e sal, nunca em texto', 'Cada setor só vê os próprios chamados', 'Cada ação fica registrada na auditoria'])}</div>
      <div><h3>Painel institucional</h3>${lista(['Prazos vencidos e em risco aparecem primeiro', 'Prazo em dias úteis, com feriados de Manaus', 'Relatórios de prazo e satisfação, com CSV', 'Backup completo para levar a outro computador'])}</div>
    </div>
    <p class="prova">Verificado por ${Q.unidade} testes das regras de negócio, ${Q.e2e} verificações de ponta a ponta (computador, celular e modo escuro) e ${Q.axe ? Q.axe + ' violações' : 'nenhuma violação'} de acessibilidade WCAG 2.1 AA. <a href="https://github.com/Netiprogrammer/IF" target="_blank" rel="noopener">Ver o código e os testes no GitHub</a></p>
  </div></section>

  <section class="band" id="professor"><div class="wrap">
    <div class="guide">
      <div class="gl"><h2>Teste o sistema do zero em 5 minutos</h2>
        <p>Nada vem preenchido: você cria as contas e os pedidos. Tudo fica salvo neste navegador, mesmo se fechar e abrir de novo.</p>
        <div class="row" style="margin-top:24px">${u ? irPara.replace(' lg', '') : `<a class="btn" href="#cadastro-servidor">Criar conta de servidor</a><a class="btn sec" href="#cadastro">Criar conta de aluno</a>`}</div></div>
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
    <div class="sec-head"><h2>Roadmap de 40 horas, em quatro fases</h2><p>Cada fase tem uma entrega obrigatória, e todas estão na documentação do projeto.</p></div>
    <ol class="road">
      ${[['Fase 1', 'Ideação e validação', ['Problema e proposta de valor', 'Stakeholders e personas', 'Hipóteses e roteiro de entrevista'], 'visao', 'Ver visão do produto'],
         ['Fase 2', 'Arquitetura e requisitos', [`${DOC.rf.length} requisitos funcionais rastreados`, 'Regras de negócio e não funcionais', 'Casos de uso, classes, estados e sequência'], 'requisitos', 'Ver requisitos e UML'],
         ['Fase 3', 'Construção do MVP', ['Portal do aluno e painel da secretaria', 'CRUD, prazos em dias úteis e auditoria', 'Testes automatizados'], '', ''],
         ['Fase 4', 'Pitch', ['Roteiro de 5 minutos', 'Demonstração em duas abas', 'Perguntas prováveis da banca'], 'pitch', 'Ver roteiro do pitch']]
        .map(([f, t, l, aba, cta], i) => `<li class="phase${i === 2 ? ' now' : ''}"><span class="ph-t">${f}${i === 2 ? '<span class="aqui">este site</span>' : ''}</span><h3>${t}</h3>${lista(l)}${aba ? `<button class="link" type="button" data-act="ir-doc" data-v="${aba}">${cta}</button>` : ''}</li>`).join('')}
    </ol>
  </div></section>

  <section class="band" id="sobre"><div class="wrap">
    <div class="sobre">
      <div>
        <div class="sec-head" style="margin-bottom:22px"><h2>Um projeto de alunos do IFAM para o IFAM</h2></div>
        <p class="sobre-txt">${esc(DOC.sobre.origem)}</p>
        <p class="sobre-missao"><b>Nossa missão:</b> ${esc(DOC.sobre.missao)}</p>
        <p class="sobre-txt">${esc(DOC.sobre.diferencial)}</p>
      </div>
      <dl class="valores">${DOC.sobre.valores.map(([t, p]) => `<div><dt>${esc(t)}</dt><dd>${esc(p)}</dd></div>`).join('')}</dl>
    </div>
    <div class="equipe-box"><h3>Equipe</h3><ul class="equipe">${DOC.equipe.map(n => `<li>${avatar({ nome: n }, 44)}<span>${esc(n)}</span></li>`).join('')}</ul></div>
  </div></section>

  <section class="band alt" id="duvidas"><div class="wrap faq-wrap">
    <div class="sec-head"><h2>Perguntas frequentes</h2><p>O que costumam perguntar antes de testar.</p></div>
    <div class="faq">
      ${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('')}
    </div>
  </div></section>

  <section class="band alt" id="comecar" style="padding-top:0"><div class="wrap">
    <div class="fim">
      <h2>Pronto para ver funcionando?</h2>
      <p>Crie a conta de servidor, abra outra aba como aluno e siga o roteiro. Leva 5 minutos, e nada vem preenchido.</p>
      <div class="row">${u ? irPara : `<a class="btn lg" href="#cadastro-servidor">Começar pela secretaria</a><a class="btn sec lg" href="#cadastro">Criar conta de aluno</a>`}</div>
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
