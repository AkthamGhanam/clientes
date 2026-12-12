"""Descarga y prepara las fotos de productos desde bancos libres (Pexels y StockSnap).

Lee herramientas/fotos.json, baja cada original a una carpeta de caché (fuera del repo),
recorta en 4:3 alrededor del foco y escribe WebP de 240 y 480 px en assets/fotos/productos.
La foto de ambiente se guarda en assets/fotos/ en AVIF y WebP.

Uso:
  python3 -I herramientas/preparar_fotos.py <carpeta_cache>

Necesita Pillow 11+ (AVIF incluido) y curl.
"""
import json
import os
import subprocess
import sys
import time

from PIL import Image, ImageOps

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = 'mini-market-sitio/1.0 (static site build)'


def url_original(foto, ancho):
    if foto['fuente'] == 'pexels':
        i = foto['id']
        return f'https://images.pexels.com/photos/{i}/pexels-photo-{i}.jpeg?auto=compress&cs=tinysrgb&w={ancho}'
    if foto['fuente'] == 'stocksnap':
        return f"https://cdn.stocksnap.io/img-thumbs/960w/{foto['id']}.jpg"
    raise ValueError('fuente desconocida: ' + foto['fuente'])


def bajar(foto, cache, ancho):
    ruta = os.path.join(cache, f"{foto['fuente']}-{foto['id']}-{ancho}.jpg")
    if not os.path.exists(ruta):
        subprocess.run(['curl', '-sfL', '-m', '60', '-A', UA, '-o', ruta, url_original(foto, ancho)], check=True)
        time.sleep(0.3)
    im = Image.open(ruta)
    im = ImageOps.exif_transpose(im).convert('RGB')
    return im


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


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    cache = sys.argv[1]
    os.makedirs(cache, exist_ok=True)
    datos = json.load(open(os.path.join(RAIZ, 'herramientas', 'fotos.json'), encoding='utf-8'))

    destino = os.path.join(RAIZ, 'assets', 'fotos', 'productos')
    os.makedirs(destino, exist_ok=True)
    for pid, foto in datos['productos'].items():
        im = recortar(bajar(foto, cache, 1200), foto.get('foco', [0.5, 0.5]), foto.get('zoom', 1.0))
        for ancho in (240, 480):
            alto = round(ancho * 3 / 4)
            ImageOps.fit(im, (ancho, alto), Image.LANCZOS).save(
                os.path.join(destino, f'{pid}-{ancho}.webp'), 'WEBP', quality=80, method=6)
        print('producto', pid, im.size)

    for nombre, foto in datos['ambiente'].items():
        anchos = foto['anchos']
        im = bajar(foto, cache, max(anchos))
        for ancho in anchos:
            alto = round(im.height * ancho / im.width)
            red = im.resize((ancho, alto), Image.LANCZOS)
            base = os.path.join(RAIZ, 'assets', 'fotos', f'{nombre}-{ancho}')
            red.save(base + '.webp', 'WEBP', quality=74, method=6)
            red.save(base + '.avif', 'AVIF', quality=52)
        print('ambiente', nombre, im.size)


if __name__ == '__main__':
    main()
