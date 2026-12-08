"""Gera assets/og.jpg (1200×630), a imagem que aparece ao compartilhar o link
(WhatsApp, Teams, redes sociais), a partir de tools/og.html.

Uso: python3 tools/gerar-og.py   (requer: pip install playwright && python -m playwright install chromium)
"""
import asyncio, os
from playwright.async_api import async_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1200, 'height': 630})
        await pg.goto('file://' + os.path.join(RAIZ, 'tools', 'og.html'))
        await pg.evaluate('document.fonts.ready')
        await pg.screenshot(path=os.path.join(RAIZ, 'assets', 'og.jpg'), type='jpeg', quality=88)
        await b.close()
    print('assets/og.jpg gerado')

asyncio.run(main())
