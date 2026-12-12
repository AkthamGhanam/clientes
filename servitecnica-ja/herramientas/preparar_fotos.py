"""Descarga y prepara las fotos de la web desde bancos libres (Pexels, StockSnap y Wikimedia Commons).

Lee herramientas/fotos.json, baja cada original a una carpeta de caché (fuera del repo),
recorta en 4:3 alrededor del foco y escribe:
  - repuestos: assets/fotos/productos/<id>-240.webp y <id>-480.webp
  - servicios: assets/fotos/servicios/<id>-480.webp y <id>-960.webp
  - franja con foto: assets/fotos/<nombre>-<ancho>.avif y .webp
Al final escribe los créditos de las fotos en el pie de index.html
(entre <!-- creditos:inicio --> y <!-- creditos:fin -->).

Uso:
  python3 -I herramientas/preparar_fotos.py <carpeta_cache>

Para usar una foto propia del local (lo ideal para los repuestos), copia el JPG en la carpeta
de caché con el nombre que el script le daría (por ejemplo «propia-compresor.jpg») y pon en
fotos.json: { "titulo": "Compresor", "fuente": "propia", "id": "compresor" }.

Necesita Pillow 11+ (AVIF incluido) y curl.
"""
import html
import json
import os
import subprocess
import sys
import time

from PIL import Image, ImageOps

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = 'servitecnica-sitio/1.0 (static site build)'
NOMBRES_FUENTE = {'pexels': 'Pexels', 'stocksnap': 'StockSnap', 'wikimedia': 'Wikimedia Commons'}


def url_original(foto, ancho):
    if foto['fuente'] == 'pexels':
        i = foto['id']
        return f'https://images.pexels.com/photos/{i}/pexels-photo-{i}.jpeg?auto=compress&cs=tinysrgb&w={ancho}'
    if foto['fuente'] == 'stocksnap':
        return f"https://cdn.stocksnap.io/img-thumbs/960w/{foto['id']}.jpg"
    if foto['fuente'] == 'wikimedia':
        return foto['url']
    raise ValueError('fuente desconocida: ' + foto['fuente'])


def pagina(foto):
    if foto['fuente'] == 'pexels':
        return f"https://www.pexels.com/photo/{foto['id']}/"
    return foto['pagina']


def bajar(foto, cache, ancho):
    if foto['fuente'] == 'propia':
        ruta = os.path.join(cache, f"propia-{foto['id']}.jpg")
    else:
        clave = foto.get('id') or os.path.basename(foto['url']).split('.')[0]
        ruta = os.path.join(cache, f"{foto['fuente']}-{clave}-{ancho}.jpg")
        if not os.path.exists(ruta):
            subprocess.run(['curl', '-sfL', '-m', '90', '-A', UA, '-o', ruta, url_original(foto, ancho)], check=True)
            time.sleep(0.4)
    im = Image.open(ruta)
    return ImageOps.exif_transpose(im).convert('RGB')


def recortar(im, foco, zoom, proporcion=4 / 3):
    w, h = im.size
    if w / h > proporcion:
        ch, cw = h, h * proporcion
    else:
        cw, ch = w, w / proporcion
    cw, ch = cw / zoom, ch / zoom
    cx, cy = foco[0] * w, foco[1] * h
    x0 = min(max(cx - cw / 2, 0), w - cw)
    y0 = min(max(cy - ch / 2, 0), h - ch)
    return im.crop((round(x0), round(y0), round(x0 + cw), round(y0 + ch)))


def guardar_4x3(im, carpeta, nombre, anchos, calidad):
    os.makedirs(carpeta, exist_ok=True)
    for ancho in anchos:
        alto = round(ancho * 3 / 4)
        ImageOps.fit(im, (ancho, alto), Image.LANCZOS).save(
            os.path.join(carpeta, f'{nombre}-{ancho}.webp'), 'WEBP', quality=calidad, method=6)


def linea_credito(foto):
    titulo = html.escape(foto['titulo'])
    fuente = NOMBRES_FUENTE.get(foto['fuente'], 'foto propia')
    partes = [html.escape(foto['autor'])] if foto.get('autor') else []
    partes.append(fuente)
    if foto.get('licencia_url'):
        partes.append(f'<a href="{html.escape(foto["licencia_url"])}" target="_blank" rel="noopener">{html.escape(foto["licencia"])}</a>')
    elif foto.get('licencia'):
        partes.append(html.escape(foto['licencia']))
    if foto['fuente'] == 'propia':
        return f'          <li>{titulo} <span>({fuente})</span></li>'
    return (f'          <li><a href="{html.escape(pagina(foto))}" target="_blank" rel="noopener">{titulo}</a> '
            f'<span>({", ".join(partes)})</span></li>')


def escribir_creditos(datos):
    ruta = os.path.join(RAIZ, 'index.html')
    texto = open(ruta, encoding='utf-8').read()
    inicio, fin = '<!-- creditos:inicio -->', '<!-- creditos:fin -->'
    a, b = texto.index(inicio) + len(inicio), texto.index(fin)
    fotos = list(datos['productos'].values()) + list(datos['servicios'].values()) + list(datos['ambiente'].values())
    bloque = '\n' + '\n'.join(linea_credito(f) for f in fotos) + '\n'
    open(ruta, 'w', encoding='utf-8').write(texto[:a] + bloque + texto[b:])
    print('créditos:', len(fotos))


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    cache = sys.argv[1]
    os.makedirs(cache, exist_ok=True)
    datos = json.load(open(os.path.join(RAIZ, 'herramientas', 'fotos.json'), encoding='utf-8'))
    fotos = os.path.join(RAIZ, 'assets', 'fotos')

    for pid, foto in datos['productos'].items():
        im = recortar(bajar(foto, cache, 1600), foto.get('foco', [0.5, 0.5]), foto.get('zoom', 1.0))
        guardar_4x3(im, os.path.join(fotos, 'productos'), pid, (240, 480), 80)
        print('repuesto', pid, im.size)

    for sid, foto in datos['servicios'].items():
        im = recortar(bajar(foto, cache, 1600), foto.get('foco', [0.5, 0.5]), foto.get('zoom', 1.0))
        guardar_4x3(im, os.path.join(fotos, 'servicios'), sid, (480, 960), 78)
        print('servicio', sid, im.size)

    for nombre, foto in datos['ambiente'].items():
        anchos = foto['anchos']
        im = bajar(foto, cache, max(anchos))
        im = recortar(im, foto.get('foco', [0.5, 0.5]), 1.0, proporcion=3 / 2)
        for ancho in anchos:
            red = im.resize((ancho, round(ancho * 2 / 3)), Image.LANCZOS)
            base = os.path.join(fotos, f'{nombre}-{ancho}')
            red.save(base + '.webp', 'WEBP', quality=74, method=6)
            red.save(base + '.avif', 'AVIF', quality=52)
        print('ambiente', nombre, im.size)

    escribir_creditos(datos)


if __name__ == '__main__':
    main()
