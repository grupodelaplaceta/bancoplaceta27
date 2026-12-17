#!/usr/bin/env python3
"""Genera las capturas señaladas del centro de ayuda (public/ayuda/*.jpg) con el simulador.
Uso: npm run dev:mock (y en otra terminal: npm run mock) y después  python3 scripts/capturas-ayuda.py
Requiere: pip install playwright pillow && playwright install chromium. Los datos son los de demostración."""
import io, os, sys
from playwright.sync_api import sync_playwright
from PIL import Image

BASE = os.environ.get('BASE', 'http://localhost:3000')
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'ayuda')
HIDE = "nextjs-portal,[data-nextjs-toast]{display:none!important}"
os.makedirs(OUT, exist_ok=True)

def mark(pg, locs, n):
    """Dibuja un recuadro ámbar con el número del paso sobre cada elemento."""
    boxes = []
    for l in locs:
        l.first.scroll_into_view_if_needed(); pg.wait_for_timeout(120)
        bb = l.first.bounding_box()
        if bb: boxes.append(bb)
    pg.evaluate("""([boxes,n])=>{document.querySelectorAll('.zz-mark').forEach(e=>e.remove());
      boxes.forEach((b,i)=>{const d=document.createElement('div');d.className='zz-mark';
        d.style.cssText=`position:fixed;z-index:99999;pointer-events:none;left:${b.x-6}px;top:${b.y-6}px;width:${b.width+12}px;height:${b.height+12}px;border:4px solid #FFB400;border-radius:18px;box-shadow:0 0 0 6px rgba(255,180,0,.28),0 0 0 9999px rgba(21,6,64,.12)`;
        if(i==0){const c=document.createElement('div');c.textContent=n;c.style.cssText='position:absolute;left:-14px;top:-18px;width:34px;height:34px;border-radius:50%;background:#FFB400;color:#250E62;font:800 18px/34px system-ui;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.3)';d.appendChild(c)}
        document.body.appendChild(d)})}""", [boxes, n])

def shot(pg, name):
    pg.wait_for_timeout(350)
    im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
    im.save(os.path.join(OUT, name + '.jpg'), quality=80, optimize=True, progressive=True)
    pg.evaluate("document.querySelectorAll('.zz-mark').forEach(e=>e.remove())")
    print('ok', name)

def fresh(ctx):
    pg = ctx.new_page(); pg.goto(BASE + '/api/auth/login', wait_until='networkidle', timeout=90000)
    pg.wait_for_timeout(2200); pg.add_style_tag(content=HIDE)
    pg.evaluate("localStorage.setItem('pz:noinstall','true')"); pg.reload(wait_until='networkidle'); pg.wait_for_timeout(1500); pg.add_style_tag(content=HIDE)
    return pg

def hashgo(pg, h): pg.evaluate(f"location.hash='{h}'"); pg.wait_for_timeout(1100)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 780}, device_scale_factor=2, is_mobile=True, has_touch=True)
    # ── Enviar dinero
    pg = fresh(ctx)
    mark(pg, [pg.locator('.quick .qa', has_text='Transferir')], 1); shot(pg, 'enviar-1')
    pg.locator('.quick .qa', has_text='Transferir').click(); pg.wait_for_timeout(900)
    mark(pg, [pg.locator('input[list=dest-list]'), pg.locator('.tpeople')], 2); shot(pg, 'enviar-2')
    pg.locator('#t-amount').fill('25'); pg.locator('input[list=dest-list]').fill('PZ-0001-0002')
    pg.locator('input[placeholder^="Ej."]').fill('Para la cena')
    mark(pg, [pg.locator('.tamount')], 3); shot(pg, 'enviar-3')
    pg.get_by_role('button', name='Revisar').click(); pg.wait_for_timeout(900)
    mark(pg, [pg.locator('.sign-btn')], 4); shot(pg, 'enviar-4')
    pg.close()
    # ── Contratar una cuenta
    pg = fresh(ctx); hashgo(pg, 'productos')
    mark(pg, [pg.get_by_role('button', name='Contratar un producto')], 1); shot(pg, 'cuenta-1')
    pg.get_by_role('button', name='Contratar un producto').click(); pg.wait_for_timeout(900)
    mark(pg, [pg.locator('.sheet button', has_text='Cuenta personal estándar')], 2); shot(pg, 'cuenta-2')
    pg.locator('.sheet button', has_text='Cuenta personal estándar').click(); pg.wait_for_timeout(900)
    print(pg.locator('.sheet').inner_text()[:500]); shot(pg, 'cuenta-3')
    pg.close()
    # ── Bonos
    pg = fresh(ctx); hashgo(pg, 'bonos')
    mark(pg, [pg.locator('.rows .row').first], 1); shot(pg, 'bonos-1')
    pg.locator('.rows .row').first.click(); pg.wait_for_timeout(900)
    mark(pg, [pg.locator('.sheet select')], 2); shot(pg, 'bonos-2')
    mark(pg, [pg.get_by_role('button', name='Solicitar bono')], 3); shot(pg, 'bonos-3')
    pg.close()
    # ── Tarjetas
    pg = fresh(ctx); hashgo(pg, 'tarjetas')
    mark(pg, [pg.get_by_role('button', name='Contratar una tarjeta')], 1); shot(pg, 'tarjetas-1')
    mark(pg, [pg.get_by_role('button', name='Suspender').first], 1); shot(pg, 'tarjetas-2')
    mark(pg, [pg.get_by_role('button', name='Diseño').first], 1); shot(pg, 'tarjetas-3')
    pg.close()
    # ── Seguridad y avisos
    pg = fresh(ctx); hashgo(pg, 'seguridad')
    mark(pg, [pg.get_by_text('Tu acceso').first], 1); shot(pg, 'seguridad-1')
    mark(pg, [pg.get_by_role('button', name='Descargar mis datos')], 2); shot(pg, 'seguridad-2')
    hashgo(pg, 'avisos')
    mark(pg, [pg.get_by_role('button', name='Marcar leídas (2)')], 1); shot(pg, 'avisos-1')
    pg.close(); b.close()
