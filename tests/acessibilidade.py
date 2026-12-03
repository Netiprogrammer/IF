"""SolicitaIF · auditoria de acessibilidade (axe-core, regras WCAG 2.1 A/AA).

Percorre todas as telas, nos temas claro e escuro, e falha se houver violação.
Uso:  npm install && python tests/acessibilidade.py
"""
import asyncio, functools, http.server, os, socketserver, sys, threading
from playwright.async_api import async_playwright
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AXE = open(os.path.join(RAIZ, 'node_modules', 'axe-core', 'axe.min.js')).read()
total = 0

def servidor():
    class Silencioso(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Silencioso, directory=RAIZ))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{s.server_address[1]}/index.html'
URL = servidor()
async def scan(pg,nome):
    await pg.add_script_tag(content=AXE)
    r=await pg.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,alvo:v.nodes.slice(0,3).map(x=>x.target.join(' '))})))")
    global total
    total += len(r)
    print(f'{"ok   " if not r else "FALHA"} {nome}: {len(r)} violação(ões)')
    for v in r: print(f"  [{v['impact']}] {v['id']} ×{v['n']}: {v['help']} → {v['alvo']}")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for scheme in ['light','dark']:
            print(f'\n--- tema {"claro" if scheme == "light" else "escuro"}')
            ctx=await b.new_context(viewport={'width':1366,'height':900},color_scheme=scheme); pg=await ctx.new_page()
            await pg.goto(URL); await pg.wait_for_timeout(600); await scan(pg,'início')
            await pg.goto(URL+'#cadastro-servidor'); await pg.wait_for_timeout(300); await scan(pg,'cadastro')
            await pg.fill('#c-nome','Márcia Oliveira'); await pg.fill('#c-email','m@ifam.edu.br'); await pg.fill('#c-siape','1234567'); await pg.select_option('#c-setor','Registro Acadêmico'); await pg.fill('#c-cod','SECRETARIA2026'); await pg.fill('#c-pw','abc12345'); await pg.fill('#c-pw2','abc12345'); await pg.check('input[name=termos]'); await pg.click('form button[type=submit]'); await pg.wait_for_timeout(400)
            pa=await ctx.new_page(); await pa.goto(URL+'#cadastro'); await pa.wait_for_timeout(300)
            await pa.fill('#c-nome','Ana Lima'); await pa.fill('#c-email','a@x.com'); await pa.fill('#c-mat','2024004101'); await pa.select_option('#c-curso','Engenharia de Software'); await pa.fill('#c-pw','abc12345'); await pa.fill('#c-pw2','abc12345'); await pa.check('input[name=termos]'); await pa.click('form button[type=submit]'); await pa.wait_for_timeout(400)
            await scan(pa,'aluno vazio')
            await pa.goto(URL+'#aluno-nova'); await pa.wait_for_timeout(300); await scan(pa,'nova solicitação')
            await pa.select_option('#n-tipo',label='Histórico escolar'); await pa.fill('#n-assunto','Histórico para estágio'); await pa.fill('#n-desc','Preciso do histórico para a empresa do estágio.'); await pa.check('input[name=decl]'); await pa.click('form[data-form=nova] button[type=submit]'); await pa.wait_for_timeout(400)
            await scan(pa,'detalhe do chamado'); await pa.goto(URL+'#aluno'); await pa.wait_for_timeout(300); await scan(pa,'meus chamados')
            await pg.bring_to_front(); await pg.goto(URL+'#secretaria'); await pg.wait_for_timeout(400); await pg.locator('.trow').first.click(); await pg.wait_for_timeout(300); await scan(pg,'fila + detalhe')
            for r in ['relatorios','tipos','usuarios','conta','entrar','projeto']:
                await pg.goto(URL+'#'+r); await pg.wait_for_timeout(400); await scan(pg,r)
            await ctx.close()
        await b.close()
    print(f'\nTotal de violações: {total}')
    sys.exit(1 if total else 0)
asyncio.run(main())
