"""SolicitaIF · teste de ponta a ponta (Playwright).

Simula o professor: uma aba como secretaria e outra como aluno, do cadastro
à avaliação, em computador, celular e modo escuro.

Uso:
    pip install playwright && python -m playwright install chromium
    python tests/e2e.py            # sobe um servidor local sozinho
"""
import asyncio, functools, http.server, json, os, socketserver, sys, threading
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
checks, erros = [], []


def servidor():
    class Silencioso(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Silencioso, directory=RAIZ)
    s = socketserver.TCPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{s.server_address[1]}/index.html'


async def rodar(b, URL, tag, vw, vh, esquema='light'):
    ok = lambda nome, cond: checks.append((f'[{tag}] {nome}', bool(cond)))
    ctx = await b.new_context(viewport={'width': vw, 'height': vh}, color_scheme=esquema)
    A, B = await ctx.new_page(), await ctx.new_page()          # A = secretaria, B = aluno
    for p, n in ((A, 'A'), (B, 'B')):
        p.on('pageerror', lambda e, n=n: erros.append(f'{tag}{n}: {e}'))
        p.on('console', lambda m, n=n: erros.append(f'{tag}{n}: {m.text}') if m.type == 'error' and 'logo-ifam' not in m.text else None)
    movel = vw < 1100

    async def abrir_filtros(p):                                # prioridade, setor, tipo e responsável ficam atrás do botão "Filtros"
        if not await p.locator('.filtros-mais.aberto').count():
            await p.click('.f-toggle'); await p.wait_for_timeout(100)

    async def fechar_folha(p):
        if movel and await p.locator('#dpanel.open').count():
            await p.click('text=Voltar à fila'); await p.wait_for_timeout(250)

    # ---------- página inicial ----------
    await A.goto(URL + '#inicio'); await A.wait_for_timeout(400)
    ok('home: catálogo mostra todos os tipos ativos', await A.locator('.tbl-cat tbody tr').count() == await A.evaluate('DB.tipos.filter(t => t.ativo).length'))
    ok('home: título fala com quem decide a adoção', 'protocolo, setor responsável e prazo' in await A.inner_text('.hero h1'))
    ok('home: adoção diz o que o protótipo ainda não faz', await A.locator('#adocao .road li').count() == 4 and 'ainda não faz' in await A.inner_text('#adocao .note'))
    await A.click('.hero >> text=Ver funcionando em 5 minutos'); await A.wait_for_timeout(900)
    ok('home: botão principal leva à demonstração', await A.evaluate("(() => { const r = document.getElementById('demonstracao').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; })()"))
    await A.locator('#duvidas summary').first.click(); await A.wait_for_timeout(100)
    ok('home: dúvidas abrem e fecham', await A.locator('#duvidas details[open]').count() == 1)
    og = await A.get_attribute('meta[property="og:image"]', 'content')
    ok('home: prévia de link com imagem 1200×630', og.endswith('/assets/og.jpg') and os.path.exists(os.path.join(RAIZ, 'assets', 'og.jpg')))
    ok('home: título com menos de 60 caracteres', len(await A.title()) < 60)
    ok('home: descrição para buscadores e dados estruturados válidos', 120 <= len(await A.get_attribute('meta[name="description"]', 'content')) <= 160
       and await A.evaluate("JSON.parse(document.querySelector('script[type=\"application/ld+json\"]').textContent)['@type']") == 'WebApplication')
    ok('home: seção Sobre com a equipe', await A.locator('#sobre .equipe li').count() == 6 and 'João Araújo Mendonça Neto' in await A.inner_text('#sobre'))

    # ---------- cadastro de servidor ----------
    await A.goto(URL + '#cadastro-servidor'); await A.wait_for_timeout(400)
    await A.click('form button[type=submit]'); await A.wait_for_timeout(150)
    ok('cadastro com erros de validação', await A.locator('.err:not(:empty)').count() >= 5)
    ok('erros acessíveis (aria-invalid)', await A.locator('[aria-invalid=true]').count() >= 5)
    await A.fill('#c-nome', 'Márcia Oliveira'); await A.fill('#c-email', 'marcia@ifam.edu.br'); await A.fill('#c-siape', '1234567')
    await A.select_option('#c-setor', 'Registro Acadêmico'); await A.fill('#c-cod', 'errado')
    await A.fill('#c-pw', 'senha1234'); await A.fill('#c-pw2', 'senha1234'); await A.check('input[name=termos]')
    await A.click('form button[type=submit]'); await A.wait_for_timeout(150)
    ok('código institucional errado barrado', 'incorreto' in await A.inner_text('[data-err=codigo]'))
    await A.fill('#c-cod', 'secretaria2026'); await A.click('form button[type=submit]'); await A.wait_for_timeout(400)
    ok('cadastro de servidor', A.url.endswith('#secretaria'))

    # ---------- cadastro de aluno em outra aba ----------
    await B.goto(URL + '#aluno'); await B.wait_for_timeout(400)
    ok('aba nova sem sessão (login por aba)', B.url.endswith('#entrar'))
    await B.goto(URL + '#cadastro'); await B.wait_for_timeout(250)
    await B.fill('#c-nome', 'Ana Beatriz Lima'); await B.fill('#c-email', 'marcia@ifam.edu.br'); await B.fill('#c-mat', '2024004101')
    await B.select_option('#c-curso', 'Engenharia de Software'); await B.fill('#c-pw', 'abc12345'); await B.fill('#c-pw2', 'abc12345'); await B.check('input[name=termos]')
    await B.click('form button[type=submit]'); await B.wait_for_timeout(150)
    ok('e-mail duplicado barrado', 'já tem conta' in await B.inner_text('[data-err=email]'))
    await B.fill('#c-email', 'ana.lima@gmail.com'); await B.click('form button[type=submit]'); await B.wait_for_timeout(400)
    ok('cadastro de aluno', B.url.endswith('#aluno'))

    # ---------- nova solicitação ----------
    await B.click('.main >> text=Abrir solicitação'); await B.wait_for_timeout(300)
    await B.select_option('#n-tipo', label='Histórico escolar'); await B.fill('#n-assunto', 'Histórico para estágio <b>x</b>')
    await B.fill('#n-desc', 'Preciso do histórico atualizado para entregar na empresa do estágio.')
    await B.reload(); await B.wait_for_timeout(400)
    ok('rascunho salvo', await B.input_value('#n-assunto') == 'Histórico para estágio <b>x</b>')
    await B.set_input_files('#n-file', files=[{'name': 'virus.pdf', 'mimeType': 'application/pdf', 'buffer': b'MZ\x90\x00 executavel'}])
    await B.wait_for_timeout(300)
    ok('arquivo falso (.exe renomeado) recusado', await B.locator('#n-files li').count() == 0 and 'não corresponde' in await B.inner_text('#toasts'))
    await B.set_input_files('#n-file', files=[{'name': 'rg.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 teste'}])
    await B.wait_for_timeout(300)
    ok('anexo guardado no navegador', await B.locator('#n-files li').count() == 1 and await B.evaluate("ARQ.chaves().then(k => k.length)") == 1)
    await B.check('input[name=decl]'); await B.click('form[data-form=nova] button[type=submit]'); await B.wait_for_timeout(400)
    ok('chamado criado', '#chamado-' in B.url)
    async with B.expect_download() as dl:
        await B.click('.files >> text=Baixar')
    d = await dl.value
    ok('aluno baixa o próprio anexo com o conteúdo original', d.suggested_filename == 'rg.pdf' and open(await d.path(), 'rb').read() == b'%PDF-1.4 teste')
    ok('XSS escapado', await B.locator('h1 b').count() == 0)

    # ---------- secretaria atende ----------
    await A.bring_to_front(); await A.wait_for_timeout(600)
    ok('fila atualiza sozinha em outra aba', await A.locator('.trow').count() == 1)
    ok('fila com visões e contagens', await A.locator('.visao').count() == 7 and '1' in await A.inner_text('.visao[aria-pressed=true]'))
    await A.locator('.trow').first.click(); await A.wait_for_timeout(250)
    ok('painel: contato alinhado com o aluno (lado a lado)', await A.evaluate('''(() => { const [x, y] = [...document.querySelectorAll('#dpanel .facts dd')].slice(0, 2).map(d => d.getBoundingClientRect()); return x.left === y.left || Math.abs(x.top - y.top) < 2; })()'''))
    await A.click('#dpanel .copiar'); await A.wait_for_timeout(150)
    ok('copiar protocolo confirma no próprio botão', await A.locator('#dpanel .copiar.ok').count() == 1)
    await A.click('#dpanel >> text=Assumir chamado'); await A.wait_for_timeout(200)
    await A.fill('#d-txt', 'Olá, Ana. Envie uma foto do documento com foto, por favor.')
    await A.click('#dpanel >> text=Enviar e aguardar aluno'); await A.wait_for_timeout(250)
    ok('aguardando aluno', 'Aguardando aluno' in await A.inner_text('#dpanel'))
    ok('SLA pausado', 'pausado' in (await A.inner_text('#dpanel')).lower())

    # ---------- aluno responde ----------
    await B.bring_to_front(); await B.wait_for_timeout(500)
    ok('aviso ao aluno', await B.locator('.note.warn').count() >= 1)
    ok('etapas do aluno vão até a borda do quadro', await B.evaluate('''(() => { const t = document.querySelector('.track'); if (!t) return false; const u = t.lastElementChild.getBoundingClientRect().right, b = t.getBoundingClientRect().right; return b - u < 30; })()'''))
    await B.fill('#ra', 'Segue o documento em anexo.')
    await B.set_input_files('form[data-form=resp-aluno] input[type=file]', files=[{'name': 'foto.jpg', 'mimeType': 'image/jpeg', 'buffer': b'\xff\xd8\xff\xe0 jpeg'}])
    ok('seletor de arquivo mostra o nome escolhido', 'foto.jpg' in await B.inner_text('form[data-form=resp-aluno] .arq-nome'))
    await B.click('form[data-form=resp-aluno] button[type=submit]'); await B.wait_for_timeout(300)
    ok('aluno responde e volta para análise', 'Em análise' in await B.inner_text('.ph'))
    tl = await B.inner_text('.tl')
    ok('conversa do aluno sem eventos internos', 'Atribuído' not in tl and 'Status mudou para' in tl)

    # ---------- resolve e avalia ----------
    await A.bring_to_front(); await A.wait_for_timeout(600)
    if await A.locator('#dpanel .sb').count() == 0: await A.locator('.trow').first.click()
    ok('secretaria vê os anexos do aluno', await A.locator('#dpanel .files li').count() == 2)
    await A.fill('#d-txt', 'Segue o seu histórico assinado.')
    await A.set_input_files('#d-arq', files=[{'name': 'historico.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.7 historico'}])
    await A.click('#dpanel >> text=Enviar e resolver'); await A.wait_for_timeout(400)
    await B.bring_to_front(); await B.reload(); await B.wait_for_timeout(500)
    ok('aluno recebe o documento anexado pela secretaria', await B.locator('.files li:has-text("historico.pdf")').count() == 1)
    await B.click('[data-act=nota][data-v="5"]'); await B.click('text=Confirmar e encerrar'); await B.wait_for_timeout(300)
    ok('fechado e avaliado', 'Fechado' in await B.inner_text('.ph'))

    # ---------- relatórios, tipos, usuários ----------
    await A.bring_to_front(); await A.goto(URL + '#relatorios'); await A.wait_for_timeout(400)
    ok('relatório de SLA', '100%' in await A.inner_text('.kpis'))
    ok('gráficos de barras desenham', await A.evaluate("[...document.querySelectorAll('.bar .fl')].some(e => e.getBoundingClientRect().width > 4)"))
    ok('trilha de auditoria', 'Criou conta de aluno' in await A.inner_text('.audit'))
    await A.goto(URL + '#tipos'); await A.wait_for_timeout(300)
    await A.click('text=Novo tipo'); await A.fill('#ft-n', 'Atestado de vínculo'); await A.fill('#ft-s', '48'); await A.click('.mf >> text=Criar tipo'); await A.wait_for_timeout(250)
    ok('tipo criado', 'Atestado de vínculo' in await A.inner_text('tbody'))
    await A.goto(URL + '#usuarios'); await A.wait_for_timeout(300)
    ok('aluno listado em Usuários', 'Ana Beatriz Lima' in await A.inner_text('#ulist'))
    await A.click('[data-act=u-ativo]'); await A.wait_for_timeout(150); await A.click('#m-ok'); await A.wait_for_timeout(250)
    await B.bring_to_front(); await B.goto(URL + '#aluno'); await B.wait_for_timeout(400)
    ok('conta desativada derruba sessão', B.url.endswith('#entrar'))
    await A.bring_to_front(); await A.click('[data-act=u-ativo]'); await A.wait_for_timeout(250)
    await A.click('[data-act=u-senha]'); await A.wait_for_timeout(150); await A.click('#m-ok'); await A.wait_for_timeout(250)
    tmp = (await A.inner_text('.modal .proto')).strip(); await A.click('.mf >> text=Pronto')

    # ---------- login, senha temporária e conta ----------
    await B.bring_to_front(); await B.goto(URL + '#entrar'); await B.wait_for_timeout(300)
    ok('contas recentes', await B.locator('.recent button').count() >= 1)
    await B.fill('#l-id', '2024004101'); await B.fill('#l-pw', 'errada123'); await B.click('form button[type=submit]'); await B.wait_for_timeout(200)
    ok('senha errada recusada', 'incorretos' in await B.inner_text('#login-err'))
    await B.fill('#l-pw', tmp); await B.click('form button[type=submit]'); await B.wait_for_timeout(400)
    ok('login por matrícula e senha temporária', B.url.endswith('#conta') and await B.locator('.note.warn').count() == 1)
    await B.fill('#s-a', tmp); await B.fill('#s-n', 'novaSenha99'); await B.fill('#s-n2', 'novaSenha99')
    await B.click('form[data-form=senha] button[type=submit]'); await B.wait_for_timeout(250)
    ok('troca de senha', await B.locator('.toast:has-text("Senha alterada")').count() == 1 and await B.locator('.note.warn').count() == 0)
    await B.goto(URL + '#secretaria'); await B.wait_for_timeout(300)
    ok('aluno barrado na secretaria', B.url.endswith('#aluno'))

    # ---------- balcão, filtros, edição, exclusão ----------
    await A.goto(URL + '#secretaria'); await A.wait_for_timeout(300)
    await A.click('text=Chamado de balcão'); await A.fill('#fc-s', 'Declaração de vínculo'); await A.fill('#fc-d', 'Aluna pediu no balcão uma declaração de vínculo.')
    await A.click('.mf >> text=Registrar chamado'); await A.wait_for_timeout(300)
    await fechar_folha(A)
    await A.click('[data-act=visao][data-v=""]'); await A.wait_for_timeout(200)
    ok('balcão na fila', await A.locator('.trow').count() == 2)
    await A.fill('#f-q', 'vínculo'); await A.wait_for_timeout(400)
    n1 = await A.locator('.trow').count()
    await abrir_filtros(A); await A.select_option('#f-prio', 'Urgente'); await A.wait_for_timeout(200)
    n2 = await A.locator('.trow').count()
    ok('filtros e busca', n1 == 1 and n2 == 0)
    ok('contador de filtros ativos', '1' in await A.inner_text('#f-ativos'))
    await A.click('#filtros-mais >> text=Limpar filtros'); await A.wait_for_timeout(200)
    await A.click('[data-act=visao][data-v=""]'); await A.wait_for_timeout(200)
    await A.locator('.trow:has-text("Declaração de vínculo")').click(); await A.wait_for_timeout(250)
    opts = await A.locator('#d-st option').all_inner_texts()
    ok('só transições válidas no status', 'Aberto' not in opts and 'Fechado' not in opts and 'Resolvido' in opts)
    await A.click('#dpanel >> text=Editar'); await A.fill('#fc-s', 'Declaração de vínculo (editado)'); await A.click('.mf >> text=Salvar alterações'); await A.wait_for_timeout(300)
    ok('editar chamado', 'editado' in await A.inner_text('#rows'))
    await fechar_folha(A)
    await A.locator('.trow:has-text("Histórico para estágio")').click(); await A.wait_for_timeout(250)
    ok('estado final bloqueado', await A.locator('#d-st[disabled]').count() == 1)
    ok('estado final só aceita nota', await A.locator('#dpanel [data-v=msg]').count() == 0)
    await fechar_folha(A)
    await A.click('text=Chamado de balcão'); await A.fill('#fc-s', '=HYPERLINK("http://x")'); await A.fill('#fc-d', 'Teste de injeção de fórmula no CSV exportado.')
    await A.click('.mf >> text=Registrar chamado'); await A.wait_for_timeout(300)
    await fechar_folha(A)
    await A.click('text=Exportar CSV'); await A.wait_for_timeout(200)
    csv = await A.input_value('.modal textarea')
    ok('CSV neutraliza fórmula', "\"'=HYPERLINK" in csv and 'Assunto' in csv)
    await A.keyboard.press('Escape'); await A.wait_for_timeout(150)
    ok('Esc fecha janela', await A.locator('.modal').count() == 0)
    await A.locator('.trow:has-text("HYPERLINK")').click(); await A.wait_for_timeout(250)
    await A.click('#dpanel >> text=Excluir'); await A.wait_for_timeout(150); await A.click('#m-ok'); await A.wait_for_timeout(300)
    ok('excluir chamado', 'HYPERLINK' not in await A.inner_text('#rows'))
    ok('rótulo de busca acessível e invisível', await A.evaluate("getComputedStyle(document.querySelector('.search .sr')).position") == 'absolute')

    # ---------- permissões por setor (relato do teste em grupo) ----------
    C = await ctx.new_page()                                    # servidor de outro setor
    C.on('pageerror', lambda e: erros.append(f'{tag}C: {e}'))
    await C.goto(URL + '#cadastro-servidor'); await C.wait_for_timeout(300)
    await C.fill('#c-nome', 'Lucas Martins'); await C.fill('#c-email', 'lucas@ifam.edu.br'); await C.fill('#c-siape', '7654321')
    await C.select_option('#c-setor', 'Tecnologia da Informação'); await C.fill('#c-cod', 'SECRETARIA2026')
    await C.fill('#c-pw', 'abc12345'); await C.fill('#c-pw2', 'abc12345'); await C.check('input[name=termos]')
    await C.click('form button[type=submit]'); await C.wait_for_timeout(400)
    ok('servidor novo fica pendente', C.url.endswith('#entrar') and await C.locator('.modal:has-text("aguarda a aprovação")').count() == 1)
    await C.click('.mf >> text=Entendi')
    await C.fill('#l-id', 'lucas@ifam.edu.br'); await C.fill('#l-pw', 'abc12345'); await C.click('form button[type=submit]'); await C.wait_for_timeout(250)
    ok('pendente não entra', 'aguarda a aprovação' in await C.inner_text('#login-err'))
    await A.bring_to_front(); await A.goto(URL + '#usuarios'); await A.wait_for_timeout(300)
    await A.click('[data-act=aba-u][data-v=servidor]'); await A.wait_for_timeout(200)
    await A.click('[data-act=u-aprovar]'); await A.wait_for_timeout(250)
    ok('administrador aprova servidor', 'Ativa' in await A.inner_text('tr:has-text("Lucas Martins")'))
    await C.bring_to_front(); await C.fill('#l-pw', 'abc12345'); await C.click('form button[type=submit]'); await C.wait_for_timeout(400)
    ok('servidor aprovado entra', C.url.endswith('#secretaria'))
    ok('servidor de outro setor não vê o chamado', await C.locator('.trow').count() == 0 and 'Nenhum chamado do seu setor' in await C.inner_text('.main'))
    ok('servidor comum não vê Usuários', await C.locator('a[href="#usuarios"]').count() == 0)
    await C.goto(URL + '#usuarios'); await C.wait_for_timeout(300)
    ok('rota de Usuários bloqueada', C.url.endswith('#secretaria'))
    await C.goto(URL + '#tipos'); await C.wait_for_timeout(300)
    ok('catálogo de tipos só leitura', await C.locator('[data-act=tipo-novo]').count() == 0 and await C.locator('[data-act=tipo-edit]').count() == 0)
    await C.goto(URL + '#conta'); await C.wait_for_timeout(300)
    ok('servidor não troca o próprio setor', await C.locator('#a-setor[disabled]').count() == 1)
    ok('só o administrador apaga os dados', await C.locator('[data-act=reset]').count() == 0)
    await B.bring_to_front(); await B.goto(URL + '#conta'); await B.wait_for_timeout(300)
    ok('aluno não troca o próprio curso', await B.locator('#a-curso[disabled]').count() == 1)
    # administrador muda o setor do Lucas para o Registro Acadêmico: a fila dele passa a mostrar os chamados
    await A.bring_to_front(); await A.click('tr:has-text("Lucas Martins") [data-act=u-editar]'); await A.wait_for_timeout(200)
    await A.select_option('#fu-s', 'Registro Acadêmico'); await A.click('.mf >> text=Salvar'); await A.wait_for_timeout(300)
    await C.bring_to_front(); await C.goto(URL + '#secretaria'); await C.wait_for_timeout(400)
    ok('setor definido pelo administrador vale na hora', await C.locator('.trow').count() >= 1)

    # ---------- robustez da interface (auditoria de front-end) ----------
    await B.bring_to_front(); await B.goto(URL + '#aluno-nova'); await B.wait_for_timeout(300)
    await B.select_option('#n-tipo', label='Histórico escolar'); await B.fill('#n-assunto', 'Teste de clique duplo')
    await B.fill('#n-desc', 'Descrição suficiente para enviar este pedido de teste.'); await B.check('input[name=decl]')
    antes = await B.evaluate('DB.chamados.length')
    await B.evaluate("() => { const f = document.querySelector('form[data-form=nova]'); f.requestSubmit(); f.requestSubmit(); }")
    await B.wait_for_timeout(400)
    ok('clique duplo cria um chamado só', await B.evaluate('DB.chamados.length') - antes == 1)
    id_novo = B.url.split('#chamado-')[-1]
    await B.fill('#ra', 'Texto que o aluno ainda está escrevendo'); await B.click('h1')
    await A.bring_to_front(); await A.goto(URL + '#secretaria'); await A.wait_for_timeout(400)
    await A.click('[data-act=visao][data-v=""]'); await A.wait_for_timeout(200)
    await A.locator('.trow:has-text("clique duplo")').click(); await A.wait_for_timeout(250)
    await A.fill('#d-txt', 'Rascunho da secretaria'); await A.click('#dpanel h2')
    await A.evaluate("id => { act(DB.chamados.find(c => c.id === id), eu().id, 'nota', 'nota interna de teste'); salvar(); }", id_novo)
    await B.wait_for_timeout(500)
    ok('texto do aluno sobrevive a mudança feita em outra aba', await B.input_value('#ra') == 'Texto que o aluno ainda está escrevendo')
    await B.evaluate("id => { act(DB.chamados.find(c => c.id === id), eu().id, 'msg', 'Mensagem enviada pelo aluno.'); salvar(); }", id_novo)
    await A.wait_for_timeout(500)
    ok('rascunho da secretaria sobrevive a mudança feita em outra aba', await A.input_value('#d-txt') == 'Rascunho da secretaria')
    await fechar_folha(A); await A.locator('.trow:not(:has-text("clique duplo"))').first.click(); await A.wait_for_timeout(250)
    await fechar_folha(A); await A.locator('.trow:has-text("clique duplo")').click(); await A.wait_for_timeout(250)
    ok('rascunho da secretaria sobrevive à troca de chamado', await A.input_value('#d-txt') == 'Rascunho da secretaria')
    if movel:
        await A.go_back(); await A.wait_for_timeout(400)
        ok('botão Voltar do celular fecha o detalhe e fica na fila', A.url.endswith('#secretaria') and await A.locator('#dpanel.open').count() == 0)
    await fechar_folha(A)
    await A.evaluate("""() => { const al = DB.usuarios.find(u => u.papel === 'aluno'), t = DB.tipos[0];
        for (let i = 0; i < 130; i++) novoChamado({ alunoId: al.id, tipoId: t.id, assunto: 'Carga ' + i, descricao: 'Chamado de carga para testar a fila.' }, eu().id);
        novoChamado({ alunoId: al.id, tipoId: t.id, assunto: 'Carga Declaraçãoparaentregarnaempresadoestágiocomurgênciamáximaporfavor', descricao: 'Assunto sem espaços para testar a quebra de linha.' }, eu().id);
        salvar(); render(); }""")
    await A.wait_for_timeout(300)
    ok('fila mostra 100 por vez', await A.locator('.trow').count() == 100 and 'de' in await A.inner_text('#lcount'))
    await A.click('[data-act=mais-fila]'); await A.wait_for_timeout(200)
    ok('"Mostrar mais" carrega o restante', await A.locator('.trow').count() > 100 and await A.locator('[data-act=mais-fila]').count() == 0)
    await A.fill('#f-q', 'Carga 12'); await A.wait_for_timeout(400)
    ok('busca encontra chamado fora da primeira página', await A.locator('.trow:has-text("Carga 12")').count() >= 1)
    await A.fill('#f-q', 'Declaraçãopara'); await A.wait_for_timeout(400)
    ok('assunto sem espaços não estica a fila', await A.locator('.trow').count() == 1 and await A.evaluate('document.documentElement.scrollWidth') <= vw)
    await A.fill('#f-q', ''); await A.wait_for_timeout(400)
    ok('novo filtro volta para a primeira página', await A.locator('.trow').count() == 100)
    await A.evaluate("() => { DB.chamados = DB.chamados.filter(c => !c.assunto.startsWith('Carga ')); salvar(); render(); }")
    await A.goto(URL + '#chamado-' + id_novo); await A.wait_for_timeout(500)
    ok('servidor abre link de chamado direto no painel', A.url.endswith('#secretaria') and 'clique duplo' in await A.inner_text('#dpanel'))
    await fechar_folha(A)
    await B.bring_to_front(); await B.goto(URL + '#aluno'); await B.wait_for_timeout(300)
    await A.evaluate("id => { act(DB.chamados.find(c => c.id === id), eu().id, 'msg', 'Novidade para o aluno'); salvar(); }", id_novo)
    await B.wait_for_timeout(500)
    card = f'a.tcard[href="#chamado-{id_novo}"]'
    ok('aluno vê "Novidade" no chamado que a secretaria atualizou', await B.locator(card + ' .novo').count() == 1)
    await B.click(card); await B.wait_for_timeout(300); await B.goto(URL + '#aluno'); await B.wait_for_timeout(300)
    ok('novidade some depois que o aluno abre o chamado', await B.locator(card + ' .novo').count() == 0)
    await A.bring_to_front(); await A.evaluate("() => { sel = null; refreshSec(); }")
    await B.evaluate("id => { act(DB.chamados.find(c => c.id === id), eu().id, 'msg', 'Resposta nova do aluno'); salvar(); }", id_novo)
    await A.wait_for_timeout(500)
    linha = f'.trow[data-id="{id_novo}"]'
    ok('secretaria vê marcador de novidade na fila', await A.locator(linha + ' .dot-novo').count() == 1)
    await A.click(linha); await A.wait_for_timeout(250)
    ok('marcador some ao abrir o chamado', await A.locator(linha + ' .dot-novo').count() == 0)
    await fechar_folha(A)

    # ---------- LGPD, backup e restauração em "outro computador" ----------
    await B.bring_to_front(); await B.goto(URL + '#conta'); await B.wait_for_timeout(300)
    async with B.expect_download() as dl:
        await B.click('[data-act=meus-dados]')
    meus = json.loads(open(await (await dl.value).path(), encoding='utf-8').read())
    texto = json.dumps(meus)
    ok('LGPD: aluno baixa os próprios dados, sem senha', meus['titular']['matricula'] == '2024004101' and len(meus['solicitacoes']) >= 1 and '"senha"' not in texto and '"sal"' not in texto)
    ok('LGPD: notas internas da secretaria não vão para o aluno', 'nota interna de teste' not in texto)
    await A.bring_to_front(); await A.goto(URL + '#conta'); await A.wait_for_timeout(600)
    ok('administrador vê o espaço usado', 'arquivo' in await A.inner_text('#uso'))
    async with A.expect_download() as dl:
        await A.click('[data-act=backup-exportar]')
    arq_backup = await (await dl.value).path()
    bk = json.loads(open(arq_backup, encoding='utf-8').read())
    n_chamados = len(bk['banco']['chamados'])
    ok('backup leva banco e arquivos anexados', bk['formato'] == 'solicitaif-backup' and len(bk['arquivos']) >= 3)
    if not movel and esquema == 'light':                        # uma vez basta: restaura num navegador vazio
        ctx2 = await b.new_context(viewport={'width': vw, 'height': vh}, accept_downloads=True)
        D = await ctx2.new_page()
        D.on('pageerror', lambda e: erros.append(f'{tag}D: {e}'))
        await D.goto(URL + '#cadastro-servidor'); await D.wait_for_timeout(300)
        await D.fill('#c-nome', 'Professor Avaliador'); await D.fill('#c-email', 'prof@ifam.edu.br'); await D.fill('#c-siape', '1112223')
        await D.select_option('#c-setor', 'Registro Acadêmico'); await D.fill('#c-cod', 'SECRETARIA2026')
        await D.fill('#c-pw', 'abc12345'); await D.fill('#c-pw2', 'abc12345'); await D.check('input[name=termos]')
        await D.click('form button[type=submit]'); await D.wait_for_timeout(400)
        await D.goto(URL + '#conta'); await D.wait_for_timeout(300)
        await D.set_input_files('#bk-arq', files=[{'name': 'x.json', 'mimeType': 'application/json', 'buffer': b'{"formato": "outro"}'}]); await D.wait_for_timeout(300)
        ok('restaurar recusa arquivo que não é backup', 'não é um backup' in await D.inner_text('#toasts'))
        await D.set_input_files('#bk-arq', arq_backup); await D.wait_for_timeout(400)
        await D.click('#m-ok'); await D.wait_for_timeout(1200)
        ok('após restaurar, pede login com conta do backup', D.url.endswith('#entrar'))
        await D.fill('#l-id', 'marcia@ifam.edu.br'); await D.fill('#l-pw', 'senha1234'); await D.click('form button[type=submit]'); await D.wait_for_timeout(500)
        await D.click('[data-act=visao][data-v=""]'); await D.wait_for_timeout(200)
        ok('chamados restaurados no outro navegador', await D.evaluate('DB.chamados.length') == n_chamados and await D.locator('.trow').count() >= 1)
        await D.fill('#f-q', 'estágio'); await D.wait_for_timeout(300); await D.locator('.trow').first.click(); await D.wait_for_timeout(300)
        async with D.expect_download() as dl:
            await D.click('#dpanel .files li:has-text("historico.pdf") >> text=Baixar')
        ok('anexo restaurado com o conteúdo original', open(await (await dl.value).path(), 'rb').read() == b'%PDF-1.7 historico')
        await ctx2.close()

    # ---------- documentação e persistência ----------
    await A.goto(URL + '#projeto'); await A.wait_for_timeout(300)
    await A.click('[data-act=aba-doc][data-v=uml]'); await A.wait_for_timeout(3500)
    ok('documentação: 5 diagramas UML', await A.locator('.mermaid-box svg').count() == 5)
    await A.goto(URL + '#secretaria'); await A.reload(); await A.wait_for_timeout(500)
    ok('sessão mantida ao recarregar', A.url.endswith('#secretaria'))
    for p, n in ((A, 'A'), (B, 'B')):
        sw = await p.evaluate('document.documentElement.scrollWidth')
        ok(f'sem rolagem lateral na aba {n} ({sw}px)', sw <= vw)
    await ctx.close()


async def main():
    URL = sys.argv[1] if len(sys.argv) > 1 else servidor()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await rodar(b, URL, 'computador', 1440, 900)
        await rodar(b, URL, 'celular', 390, 844)
        await rodar(b, URL, 'escuro', 1440, 900, 'dark')
        await b.close()
    falhas = [c for c in checks if not c[1]]
    for nome, c in checks:
        print(('ok   ' if c else 'FALHA'), nome)
    print(f'\n{len(checks) - len(falhas)} de {len(checks)} verificações passaram.')
    if erros: print('Erros no console:', *erros, sep='\n  ')
    sys.exit(1 if falhas or erros else 0)

asyncio.run(main())
