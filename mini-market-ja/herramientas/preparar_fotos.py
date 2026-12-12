"""Prepara las fotos reales del local para la web.

Las fotos originales son las que subió la cuenta de Mini Market J&A a su
perfil de Google (abril a agosto de 2024). No se guardan en el repositorio:
descárgalas en una carpeta y pásala como argumento.

    python3 herramientas/preparar_fotos.py RUTA_A_LAS_ORIGINALES

Nombres esperados en esa carpeta (orden de la galería de Google):
    f00.jpg  exhibidor de madera (cebolla morada, vainita, ají, aliños)
    f01.jpg  ñame
    f02.jpg  plátano verde y auyama
    f03.jpg  lechuga crespa (vertical)
    f04.jpg  tomate y pimentón rojo
    f05.jpg  lechosa, coco y naranjas
    f06.jpg  patilla picada y lechosa
    f08.jpg  cebolla blanca y ajíes
    f09.jpg  yuca y plátano maduro
(f07.jpg no se usa: salen personas al fondo.)

Genera en assets/fotos/:
    portada-*.avif/.webp      foto grande de la portada y la secundaria
    galeria-*.avif/.webp      fotos de la sección "Así es el mercado"
    local-*.avif/.webp        exhibidor (con los carteles de precio de 2024 difuminados)
    productos/<id>-240.webp y <id>-480.webp   recortes 4:3 para las tarjetas
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'assets', 'fotos')

# id del producto: (foto, (x0, y0, x1, y1)) en píxeles de la original. Todos 4:3.
PRODUCTOS = {
    'platano': ('f02', (0, 150, 560, 570)),
    'auyama': ('f02', (560, 40, 1080, 430)),
    'tomate': ('f04', (430, 0, 830, 300)),
    'pimenton': ('f04', (40, 330, 640, 780)),
    'lechosa': ('f05', (40, 30, 480, 360)),
    'coco': ('f05', (470, 165, 890, 480)),
    'naranja': ('f05', (0, 320, 560, 740)),
    'patilla': ('f06', (60, 380, 633, 810)),
    'yuca': ('f09', (0, 230, 600, 680)),
    'cebolla': ('f08', (480, 0, 933, 340)),
    'lechuga': ('f03', (0, 500, 700, 1025)),
    'name': ('f01', (100, 100, 900, 700)),
}

# nombre de salida: (foto, recorte o None, anchos)
GRANDES = {
    'portada': ('f02', None, (560, 840, 1080)),
    'portada-2': ('f04', (150, 0, 960, 810), (320, 560)),
    'galeria-patilla': ('f06', None, (480, 720, 960)),
    'galeria-lechuga': ('f03', None, (400, 600, 810)),
    'galeria-lechosa': ('f05', None, (480, 720, 960)),
    'galeria-yuca': ('f09', None, (480, 720, 960)),
    'galeria-cebolla': ('f08', None, (480, 720, 960)),
    'galeria-name': ('f01', None, (480, 720, 960)),
    'local': ('f00', None, (760, 1080)),
}

# Carteles de precio escritos a mano en f00 (precios de 2024 que hoy confundirían).
CARTELES_F00 = [
    (205, 78, 330, 158),
    (238, 252, 322, 316),
    (246, 410, 332, 470),
    (208, 545, 318, 610),
    (736, 126, 840, 204),
    (36, 205, 102, 266),
    (352, 108, 432, 188),  # persona al fondo, detrás de los mangos
]


def abrir(carpeta, nombre):
    imagen = Image.open(os.path.join(carpeta, nombre + '.jpg'))
    imagen.load()
    return imagen.convert('RGB')


def difuminar(imagen, cajas):
    """Desenfoca cada zona con el borde suavizado, como si estuviera fuera de foco."""
    borrosa = imagen.filter(ImageFilter.GaussianBlur(16))
    mascara = Image.new('L', imagen.size, 0)
    dibujo = ImageDraw.Draw(mascara)
    for x0, y0, x1, y1 in cajas:
        dibujo.rounded_rectangle((x0 - 6, y0 - 6, x1 + 6, y1 + 6), radius=14, fill=255)
    mascara = mascara.filter(ImageFilter.GaussianBlur(7))
    return Image.composite(borrosa, imagen, mascara)


def guardar(imagen, ruta_base, ancho, formatos=('avif', 'webp')):
    alto = round(imagen.height * ancho / imagen.width)
    copia = imagen if imagen.width == ancho else imagen.resize((ancho, alto), Image.LANCZOS)
    for formato in formatos:
        ruta = f'{ruta_base}-{ancho}.{formato}'
        if formato == 'avif':
            copia.save(ruta, 'AVIF', quality=58, speed=4)
        else:
            copia.save(ruta, 'WEBP', quality=78, method=6)
        print(os.path.relpath(ruta, RAIZ), copia.size, os.path.getsize(ruta) // 1024, 'KB')


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    carpeta = sys.argv[1]
    os.makedirs(os.path.join(SALIDA, 'productos'), exist_ok=True)

    for nombre, (foto, recorte, anchos) in GRANDES.items():
        imagen = abrir(carpeta, foto)
        if foto == 'f00':
            imagen = difuminar(imagen, CARTELES_F00)
        if recorte:
            imagen = imagen.crop(recorte)
        for ancho in anchos:
            guardar(imagen, os.path.join(SALIDA, nombre), min(ancho, imagen.width))

    for producto, (foto, caja) in PRODUCTOS.items():
        imagen = abrir(carpeta, foto).crop(caja).resize((480, 360), Image.LANCZOS)
        for ancho in (240, 480):
            guardar(imagen, os.path.join(SALIDA, 'productos', producto), ancho, formatos=('webp',))


if __name__ == '__main__':
    main()
