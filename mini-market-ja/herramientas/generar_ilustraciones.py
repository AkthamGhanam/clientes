"""Genera las ilustraciones SVG de productos (120x120) en el estilo plano de la marca.

Uso: python3 herramientas/generar_ilustraciones.py assets/productos

La web solo usa las de la portada (cajón de fruta): piña, cambur, lechosa, coco, plátano,
pimentón, tomate y naranja. El catálogo usa fotos (ver herramientas/fotos.json).
"""
import math
import os
import random
import sys

SOMBRA = '<ellipse cx="60" cy="107" rx="{rx}" ry="4.5" fill="#1C1F1A" opacity=".12"/>'
BRILLO = '<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" transform="rotate({r} {x} {y})" fill="#fff" opacity=".38"/>'
HOJA = '#2E7D3A'
HOJA_OSC = '#1F5130'
HOJA_CLARA = '#5FA04A'


def f(v):
    s = ('%.1f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def suave(pts, cerrado=True):
    """Curva Catmull-Rom -> Bezier cúbica que pasa por todos los puntos."""
    n = len(pts)
    d = 'M%s %s' % (f(pts[0][0]), f(pts[0][1]))
    rango = range(n) if cerrado else range(n - 1)
    for i in rango:
        p0 = pts[(i - 1) % n] if cerrado or i > 0 else pts[i]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if cerrado or i + 2 < n else pts[(i + 1) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += 'C%s %s %s %s %s %s' % tuple(f(v) for v in (*c1, *c2, *p2))
    return d + ('Z' if cerrado else '')


def ovalo(cx, cy, rx, ry, rot=0, n=10, wob=0.0, semilla=1, mult=None):
    rnd = random.Random(semilla)
    pts = []
    a0 = math.radians(rot)
    for i in range(n):
        t = 2 * math.pi * i / n
        k = 1 + rnd.uniform(-wob, wob)
        if mult:
            k *= mult(i, t)
        x, y = rx * k * math.cos(t), ry * k * math.sin(t)
        pts.append((cx + x * math.cos(a0) - y * math.sin(a0), cy + x * math.sin(a0) + y * math.cos(a0)))
    return pts


def sombreado(d, principal, sombra, uid, dx=-5, dy=-5, extra=''):
    """Cuerpo con media luna de sombra abajo a la derecha (recorte del mismo cuerpo desplazado)."""
    return (
        f'<clipPath id="{uid}"><path d="{d}"/></clipPath>'
        f'<g clip-path="url(#{uid})"><path d="{d}" fill="{sombra}"/>'
        f'<path d="{d}" transform="translate({dx} {dy})" fill="{principal}"/>{extra}</g>'
    )


def svg(nombre, cuerpo, sombra_rx=34):
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-hidden="true">'
        + SOMBRA.format(rx=sombra_rx) + cuerpo + '</svg>'
    )


def trazo(d, color, ancho, op=1, extra=''):
    o = '' if op == 1 else f' opacity="{op}"'
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{ancho}" stroke-linecap="round" stroke-linejoin="round"{o}{extra}/>'


# ---------- Productos ----------

def naranja():
    d = suave(ovalo(60, 69, 33, 32, n=10, wob=.025, semilla=3))
    poros = ''.join(f'<circle cx="{x}" cy="{y}" r="1" fill="#D5631A" opacity=".55"/>' for x, y in
                    [(70, 60), (78, 72), (64, 84), (50, 78), (74, 88), (82, 58), (56, 66)])
    return svg('naranja', sombreado(d, '#EE7B22', '#D5631A', 'n', extra=poros)
               + BRILLO.format(x=47, y=55, rx=9, ry=5, r=-35)
               + trazo('M60 38c0-4 1-7 3-10', '#6B4A2E', 3)
               + f'<path d="M63 31c6-8 16-9 22-6-4 7-13 10-22 6z" fill="{HOJA}"/>', 32)


def limon():
    def m(i, t):
        return 1.13 if i in (0, 6) else 1
    d = suave(ovalo(60, 70, 34, 25, rot=-14, n=12, wob=.02, semilla=4, mult=m))
    return svg('limon', sombreado(d, '#86BF3E', '#5F9A2C', 'l')
               + BRILLO.format(x=48, y=60, rx=10, ry=4.5, r=-20)
               + '<circle cx="99" cy="60" r="2" fill="#4F7F25"/>', 34)


def tomate():
    def m(i, t):
        return .965 if i % 2 else 1
    d = suave(ovalo(60, 72, 35, 29, n=14, wob=.01, semilla=5, mult=m))
    caliz = ''.join(
        f'<path d="M60 46 Q{f(60 + 9 * math.cos(a - .5))} {f(45 + 6 * math.sin(a - .5))} {f(60 + 17 * math.cos(a))} {f(46 + 9 * math.sin(a))} Q{f(60 + 8 * math.cos(a + .5))} {f(47 + 6 * math.sin(a + .5))} 60 46Z" fill="{HOJA}"/>'
        for a in [math.radians(v) for v in (-170, -120, -60, -10, 90)])
    return svg('tomate', sombreado(d, '#E0412E', '#B9301F', 't')
               + BRILLO.format(x=44, y=60, rx=9, ry=5, r=-30)
               + caliz + trazo('M60 46c0-5 2-8 5-10', HOJA_OSC, 3.2), 34)


def pimenton():
    pts = [(38, 50), (50, 44), (60, 48), (70, 44), (82, 50), (89, 66), (87, 86), (79, 101), (68, 97), (60, 102),
           (52, 97), (41, 101), (33, 86), (31, 66)]
    d = suave(pts)
    lobulos = trazo('M47 58c-3 12-3 24 0 36', '#fff', 5, .22) + trazo('M73 58c3 12 3 24 0 36', '#9E2618', 3, .35)
    return svg('pimenton', sombreado(d, '#D7392A', '#AD2B1E', 'p', extra=lobulos)
               + BRILLO.format(x=46, y=62, rx=4, ry=10, r=8)
               + f'<ellipse cx="60" cy="47" rx="13" ry="5" fill="{HOJA}"/>'
               + trazo('M60 46c0-7 3-12 8-14', HOJA, 6), 32)


def cebolla():
    pts = [(60, 29), (65, 40), (79, 53), (90, 69), (88, 88), (75, 100), (60, 103), (45, 100), (32, 88), (30, 69),
           (41, 53), (55, 40)]
    d = suave(pts)
    capas = trazo('M60 36C46 56 41 80 50 100', '#F3CF95', 2, .8) + trazo('M60 36C74 56 79 80 70 100', '#F3CF95', 2, .8) \
        + trazo('M60 34V102', '#F3CF95', 1.6, .55)
    raices = ''.join(trazo(f'M{x} 103l{dx} 5', '#8A6A44', 1.6) for x, dx in [(55, -3), (58, -1), (61, 1), (64, 3)])
    return svg('cebolla', sombreado(d, '#D9A35C', '#B07A3A', 'c', extra=capas)
               + BRILLO.format(x=44, y=70, rx=4, ry=11, r=12)
               + trazo('M60 30c0-5 1-8 3-11', '#8A6A44', 2.4) + raices, 30)


def zanahoria():
    pts = [(45, 35), (60, 30), (75, 35), (73, 60), (67, 86), (61, 105), (58, 105), (53, 86), (47, 60)]
    d = suave(pts)
    surcos = ''.join(trazo(f'M{a} {y}h{w}', '#C9611A', 2, .8) for a, y, w in [(48, 48, 9), (63, 58, 9), (50, 72, 8), (62, 86, 5)])
    hojas = (f'<path d="M60 32C52 20 44 12 34 10c6 8 14 16 24 24z" fill="{HOJA}"/>'
             f'<path d="M60 32C60 18 62 8 70 2c1 10-2 20-8 30z" fill="{HOJA_CLARA}"/>'
             f'<path d="M61 33C70 22 80 18 90 18c-6 8-16 14-28 16z" fill="{HOJA_OSC}"/>')
    cuerpo = sombreado(d, '#F28A2E', '#D2691C', 'z', dx=-4, dy=0, extra=surcos)
    return svg('zanahoria', f'<g transform="translate(6 10) scale(.88) rotate(-36 60 66)">{hojas}{cuerpo}'
               + BRILLO.format(x=52, y=50, rx=3, ry=10, r=3) + '</g>', 30)


def papa():
    d = suave(ovalo(60, 72, 37, 26, rot=-8, n=9, wob=.07, semilla=11))
    ojos = ''.join(trazo(f'M{x} {y}q2 2 4 0', '#8E6A3C', 1.8) for x, y in [(44, 66), (70, 62), (78, 82), (54, 86)])
    puntos = ''.join(f'<circle cx="{x}" cy="{y}" r="1.1" fill="#9C7444" opacity=".6"/>' for x, y in
                     [(60, 74), (38, 78), (86, 70), (66, 92), (48, 58)])
    return svg('papa', sombreado(d, '#CFA46A', '#A87D45', 'pa', extra=ojos + puntos)
               + BRILLO.format(x=46, y=60, rx=10, ry=4.5, r=-18), 38)


def ocumo():
    d = suave(ovalo(60, 69, 26, 34, rot=16, n=10, wob=.05, semilla=7))
    anillos = ''.join(trazo(f'M{x1} {y1}q{qx} {qy} {ex} {ey}', '#A07A52', 2.2, .9) for x1, y1, qx, qy, ex, ey in
                      [(36, 52, 22, 6, 46, -6), (32, 66, 26, 7, 54, -8), (32, 82, 26, 7, 52, -8), (40, 96, 18, 5, 38, -6)])
    pelos = ''.join(trazo(f'M{x} {y}l{dx} {dy}', '#4A3220', 1.2, .7) for x, y, dx, dy in
                    [(40, 58, -3, 2), (82, 70, 3, 1), (38, 88, -3, 2), (80, 90, 3, 2), (70, 44, 2, -2)])
    return svg('ocumo', sombreado(d, '#7E5A3B', '#5A3D26', 'o', extra=anillos)
               + pelos + '<ellipse cx="67" cy="37" rx="6" ry="4" transform="rotate(16 67 37)" fill="#E3C9C9"/>', 28)


def yuca():
    pts = [(45, 28), (60, 24), (75, 28), (77, 50), (72, 76), (65, 98), (60, 112), (55, 98), (48, 76), (43, 50)]
    d = suave(pts)
    corteza = ''.join(trazo(f'M{x} {y}l{w} {-2}', '#5E3E24', 2, .8) for x, y, w in
                      [(48, 44, 10), (64, 52, 9), (50, 64, 9), (62, 76, 8), (54, 90, 7), (58, 100, 4)])
    corte = ('<ellipse cx="60" cy="27" rx="15.5" ry="6" fill="#F3E9D2"/>'
             '<ellipse cx="60" cy="27" rx="11" ry="4" fill="none" stroke="#E2CFA6" stroke-width="1.6"/>'
             '<circle cx="60" cy="27" r="1.6" fill="#D2BB8C"/>')
    cuerpo = sombreado(d, '#8B5E3A', '#6B4529', 'y', dx=-4, dy=0, extra=corteza)
    return svg('yuca', f'<g transform="rotate(-52 60 68)">{cuerpo}{corte}</g>', 36)


def auyama():
    lobs = [((30, 74, 14, 25), '#C9651F'), ((90, 74, 14, 25), '#C9651F'), ((43, 72, 20, 29), '#DE7A2A'),
            ((77, 72, 20, 29), '#DE7A2A'), ((60, 71, 19, 31), '#EE8F35')]
    cuerpo = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{c}"/>' for (x, y, rx, ry), c in lobs)
    return svg('auyama', cuerpo + BRILLO.format(x=55, y=56, rx=4, ry=10, r=0)
               + '<path d="M56 44c0-8 2-14 8-18l5 3c-4 4-6 9-6 15z" fill="#4A6B2E"/>'
               + trazo('M66 29c6-4 12-3 16 1', HOJA, 2.4), 40)


def batata():
    pts = [(14, 72), (30, 60), (52, 53), (76, 55), (96, 62), (108, 70), (96, 80), (74, 88), (50, 88), (30, 82)]
    d = suave(pts)
    marcas = ''.join(trazo(f'M{x} {y}q3 -2 6 0', '#7E3A35', 1.6, .8) for x, y in [(40, 70), (62, 64), (78, 76), (54, 80)])
    raices = trazo('M14 72l-6 2', '#7E3A35', 1.6) + trazo('M108 70l7-3', '#7E3A35', 1.6)
    return svg('batata', f'<g transform="rotate(-10 60 70)">' + sombreado(d, '#A9564D', '#7E3A35', 'b', extra=marcas)
               + BRILLO.format(x=56, y=62, rx=14, ry=3.5, r=-4) + raices + '</g>', 42)


def banana(color, sombra, uid, grosor=1.0):
    g = grosor
    d = (f'M22 44C30 {f(78 + 6 * (g - 1))} 62 {f(96 + 8 * (g - 1))} 100 80L103 75'
         f'C70 {f(80 - 8 * (g - 1))} 42 66 33 38Z')
    return (sombreado(d, color, sombra, uid, dx=0, dy=-4)
            + trazo(f'M34 46C44 68 66 {f(82 - 2 * (g - 1))} 96 77', '#fff', 2.2, .3))


def cambur():
    capas = [
        ('translate(4 -14) rotate(-6 60 60)', '#E9B92E', '#C99A22'),
        ('translate(2 -6) rotate(-2 60 60)', '#F2C53A', '#D2A42A'),
        ('translate(0 4)', '#F7D04A', '#D9AE2E'),
    ]
    cuerpo = ''.join(f'<g transform="{t}">{banana(c, s, f"cb{i}")}<path d="M100 80l3-5 3 2-3 5z" fill="#3A2A1A"/></g>'
                     for i, (t, c, s) in enumerate(capas))
    tallo = '<path d="M16 32l12-6 9 14-10 6z" fill="#7A7A2E"/><path d="M16 32l4-2 9 14-4 2z" fill="#5E5E22"/>'
    return svg('cambur', cuerpo + tallo, 38)


def platano():
    atras = f'<g transform="translate(2 -16) rotate(-8 60 60)">{banana("#8DB43C", "#6E9530", "pl0", 1.35)}</g>'
    manchas = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="2.2" ry="1.4" fill="#3A2A1A" opacity=".75"/>' for x, y in
                      [(48, 78), (64, 86), (78, 86), (58, 80), (86, 82)])
    frente = f'<g transform="translate(0 2)">{banana("#E8C53A", "#C9A52A", "pl1", 1.35)}{manchas}</g>'
    puntas = ('<path d="M17 36l9-3 8 12-8 4z" fill="#3A2A1A"/>'
              '<path d="M100 82l4-6 3 2-4 6z" fill="#3A2A1A"/><path d="M102 64l4-6 3 2-4 6z" fill="#3A2A1A"/>')
    return svg('platano', atras + frente + puntas, 40)


def pina():
    d = suave(ovalo(60, 78, 25, 30, n=10, wob=.02, semilla=9))
    rejilla = ''.join(trazo(f'M{x} 40L{x + 60} 110', '#B07418', 1.6, .8) for x in range(-10, 90, 11)) + \
        ''.join(trazo(f'M{x} 40L{x - 60} 110', '#B07418', 1.6, .8) for x in range(40, 140, 11))
    hojas = ''.join(f'<path d="{p}" fill="{c}"/>' for p, c in [
        ('M60 52C50 40 42 32 30 30c8 8 16 16 26 26z', HOJA_OSC),
        ('M60 52C72 40 80 32 92 30c-8 8-16 16-26 26z', HOJA_OSC),
        ('M58 52C50 36 46 22 40 12c10 10 18 24 22 38z', HOJA),
        ('M62 52C70 36 74 22 80 12c-10 10-18 24-22 38z', HOJA),
        ('M60 50C56 34 58 18 60 6c4 12 6 28 2 44z', HOJA_CLARA),
    ])
    return svg('pina', hojas + sombreado(d, '#E6AD36', '#BF8424', 'pi', extra=rejilla)
               + BRILLO.format(x=48, y=68, rx=4, ry=11, r=8), 30)


def coco():
    entero = suave(ovalo(48, 60, 28, 27, n=10, wob=.03, semilla=2))
    fibras = ''.join(trazo(f'M{x} {y}l{dx} {dy}', '#A27044', 1.6, .8) for x, y, dx, dy in
                     [(34, 48, 6, -3), (42, 62, 7, -2), (56, 44, 6, 2), (30, 70, 6, -2), (58, 58, 5, 3)])
    ojos = ''.join(f'<circle cx="{x}" cy="{y}" r="2.4" fill="#3E2614"/>' for x, y in [(44, 40), (52, 38), (48, 46)])
    mitad = ('<path d="M44 82C44 103 100 103 100 82Z" fill="#6B4226"/>'
             '<path d="M44 82C46 95 98 95 100 82Z" fill="#5A361E"/>'
             '<ellipse cx="72" cy="82" rx="28" ry="9.5" fill="#5A361E"/>'
             '<ellipse cx="72" cy="82" rx="24.5" ry="7.5" fill="#FBF6EA"/>'
             '<ellipse cx="72" cy="83" rx="17" ry="4.5" fill="#EFE5CF"/>')
    return svg('coco', sombreado(entero, '#7E5130', '#5A361E', 'co', extra=fibras) + ojos + mitad, 40)


def lechosa():
    pts = [(60, 22), (72, 30), (82, 52), (86, 76), (80, 98), (60, 108), (40, 98), (34, 76), (38, 52), (48, 30)]
    externo = suave(pts)
    interno = suave([(60 + (x - 60) * .84, 70 + (y - 70) * .86) for x, y in pts])
    semillas = ''.join(f'<circle cx="{x}" cy="{y}" r="2.3" fill="#1C1F1A"/>' for x, y in
                       [(56, 68), (63, 70), (59, 75), (54, 80), (64, 79), (58, 85), (63, 89), (55, 92), (60, 96), (66, 85)])
    return svg('lechosa', '<g transform="rotate(28 60 66)">'
               f'<path d="{externo}" fill="#A9BF3A"/><path d="{interno}" fill="#F27D35"/>'
               '<ellipse cx="60" cy="81" rx="12" ry="19" fill="#DE5E28"/>' + semillas + '</g>', 32)


def patilla():
    semillas = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="1.6" ry="2.6" transform="rotate({r} {x} {y})" fill="#1C1F1A"/>'
                       for x, y, r in [(40, 62, -30), (52, 70, -15), (66, 70, 10), (80, 62, 30), (46, 80, -20), (60, 84, 0),
                                       (74, 80, 20), (60, 64, 0)])
    return svg('patilla', '<g transform="rotate(-8 60 60) translate(0 6)">'
               '<path d="M12 50A48 48 0 0 0 108 50Z" fill="#2E7D3A"/>'
               '<path d="M17 50A43 43 0 0 0 103 50Z" fill="#E8F0C4"/>'
               '<path d="M21 50A39 39 0 0 0 99 50Z" fill="#E8463B"/>'
               '<path d="M21 50h78" stroke="#F0675C" stroke-width="3"/>' + semillas + '</g>', 44)


def aguacate():
    pts = [(60, 22), (70, 28), (77, 44), (87, 66), (88, 86), (77, 102), (60, 106), (43, 102), (32, 86), (33, 66), (43, 44),
           (50, 28)]
    capas = [(1, '#2F5226'), (.9, '#A6C65C'), (.84, '#E4E49A')]
    cuerpo = ''.join(f'<path d="{suave([(60 + (x - 60) * k, 72 + (y - 72) * k) for x, y in pts])}" fill="{c}"/>' for k, c in capas)
    return svg('aguacate', '<g transform="rotate(16 60 66)">' + cuerpo
               + '<circle cx="60" cy="80" r="14" fill="#8A5A34"/><circle cx="62" cy="83" r="14" fill="#6E4527" opacity=".5"/>'
               + '<circle cx="60" cy="80" r="13" fill="#8A5A34"/>'
               + BRILLO.format(x=55, y=74, rx=4, ry=3, r=-30) + '</g>', 30)


def pepino():
    pts = [(18, 64), (24, 56), (50, 52), (80, 54), (100, 58), (106, 66), (100, 74), (78, 78), (48, 78), (24, 74)]
    d = suave(pts)
    rayas = trazo('M26 60C50 57 80 58 100 62', '#6FA052', 2.4, .8) + trazo('M24 69C50 71 80 70 101 69', '#6FA052', 2, .55)
    bultos = ''.join(f'<circle cx="{x}" cy="{y}" r="1.3" fill="#A8CC7E"/>' for x, y in [(36, 64), (56, 66), (72, 62), (88, 68), (46, 58)])
    return svg('pepino', '<g transform="rotate(-24 60 66) translate(0 2)">'
               + sombreado(d, '#3E7B36', '#2C5E27', 'pe', dx=0, dy=-4, extra=rayas + bultos)
               + '<path d="M104 64l6-2 1 5-6 2z" fill="#6B5A2A"/></g>', 40)


def repollo():
    d = suave(ovalo(60, 70, 34, 32, n=10, wob=.02, semilla=8))
    venas = ''.join(trazo(p, '#7FA352', 2, .9) for p in
                    ['M60 102C58 84 50 68 36 56', 'M60 102C62 84 70 68 84 56', 'M60 102V60', 'M50 50c6 4 14 4 20 0'])
    hojas = (f'<path d="M26 72C22 52 36 38 52 38c-14 8-20 22-18 40z" fill="#C3DD94"/>'
             f'<path d="M94 72C98 52 84 38 68 38c14 8 20 22 18 40z" fill="#C3DD94"/>')
    return svg('repollo', sombreado(d, '#ADCD7C', '#86AE58', 'r', extra=venas) + hojas
               + trazo('M52 46c4-4 12-4 16 0', '#86AE58', 2), 34)


def remolacha():
    pts = [(60, 48), (77, 53), (86, 70), (81, 88), (68, 98), (61, 112), (57, 98), (43, 90), (34, 72), (42, 54)]
    d = suave(pts)
    tallos = trazo('M56 50C52 38 46 28 38 20', '#B3284F', 3) + trazo('M62 50C64 36 70 26 78 18', '#B3284F', 3)
    hojas = (f'<path d="M38 22C28 20 22 10 24 2c10 2 18 10 18 20z" fill="{HOJA}"/>'
             f'<path d="M78 18C86 12 98 12 104 18c-6 6-16 8-26 2z" fill="{HOJA}"/>'
             + trazo('M28 6C32 12 36 17 40 20', '#B3284F', 1.4) + trazo('M100 17C94 16 86 16 80 18', '#B3284F', 1.4))
    return svg('remolacha', '<g transform="translate(0 -3)">' + tallos + hojas + sombreado(d, '#8C2145', '#6A1532', 're')
               + BRILLO.format(x=48, y=66, rx=4, ry=9, r=14) + '</g>', 28)


def ajo():
    pts = [(60, 28), (64, 40), (80, 54), (88, 72), (82, 92), (60, 100), (38, 92), (32, 72), (40, 54), (56, 40)]
    d = suave(pts)
    dientes = trazo('M60 40C48 56 44 78 50 98', '#C9B596', 1.8) + trazo('M60 40C72 56 76 78 70 98', '#C9B596', 1.8) \
        + trazo('M60 40C56 60 56 80 60 100', '#C9B596', 1.4, .7) + trazo('M44 60C40 72 40 84 44 94', '#B9A0B5', 2.4, .45) \
        + trazo('M76 60C80 72 80 84 76 94', '#B9A0B5', 2.4, .45)
    raices = ''.join(trazo(f'M{x} 100l{dx} 6', '#B9A27E', 1.4) for x, dx in [(54, -3), (58, -1), (62, 1), (66, 3)])
    return svg('ajo', sombreado(d, '#F3E9DA', '#D9C8B0', 'a', extra=dientes) + raices
               + trazo('M60 30c0-5 1-9 3-12', '#CDB99A', 3), 30)


def manojo(tallos, cabezas, uid):
    lazo = ('<path d="M47 82l26 0 2 8-30 0z" fill="#C9A574"/><path d="M47 82l26 0 .7 2.6H46.3z" fill="#B48F5E"/>')
    return tallos + cabezas + lazo


def cilantro():
    tallos = ''.join(trazo(f'M{60 + b} 104C{60 + b} 90 {60 + a * .6} 64 {60 + a} 40', '#3F8A3A', 2) for a, b in
                     [(-30, -4), (-16, -2), (0, 0), (16, 2), (30, 4), (-6, -1), (8, 1)])
    rnd = random.Random(21)
    hojas = ''
    for cx, cy in [(30, 40), (44, 32), (60, 38), (76, 32), (90, 40), (52, 24), (68, 22), (38, 50), (82, 50), (60, 52)]:
        for k in range(3):
            x = cx + rnd.uniform(-6, 6)
            y = cy + rnd.uniform(-5, 5)
            c = rnd.choice([HOJA, '#4F9A45', HOJA_CLARA])
            hojas += f'<path d="{suave(ovalo(x, y, 6.5, 5.5, n=7, wob=.18, semilla=rnd.randint(1, 999)))}" fill="{c}"/>'
    raices = ''.join(trazo(f'M{x} 104l{dx} 5', '#B9A27E', 1.2) for x, dx in [(56, -2), (60, 0), (64, 2)])
    return svg('cilantro', manojo(tallos, hojas, 'ci') + raices, 26)


def cebollin():
    tubos = ''
    for i, (top_x, top_y, c) in enumerate([(30, 14, '#5FA04A'), (42, 8, '#3F8A3A'), (54, 4, '#5FA04A'), (66, 6, HOJA),
                                           (78, 10, '#5FA04A'), (90, 16, '#3F8A3A')]):
        bx = 50 + i * 4
        tubos += trazo(f'M{bx} 84C{bx} 64 {(bx + top_x) / 2} 40 {top_x} {top_y}', c, 5)
    blancos = ''.join(trazo(f'M{50 + i * 4} 104V84', '#F3EEDC', 5.5) for i in range(6))
    raices = ''.join(trazo(f'M{x} 106l{dx} 5', '#B9A27E', 1.2) for x, dx in [(54, -2), (60, 0), (66, 2), (70, 3)])
    return svg('cebollin', manojo(tubos + blancos, '', 'cb') + raices, 26)


def aji_dulce():
    def aji(cx, cy, color, sombra, uid, rot):
        def m(i, t):
            return .88 if i % 2 else 1
        d = suave(ovalo(cx, cy, 20, 15.5, rot=rot, n=12, wob=.03, semilla=sum(map(ord, uid)), mult=m))
        return (sombreado(d, color, sombra, uid, dx=-3, dy=-3)
                + BRILLO.format(x=cx - 6, y=cy - 4, rx=4, ry=2.4, r=rot - 20)
                + trazo(f'M{cx} {cy - 12}c0-4 2-7 5-9', HOJA, 3))
    return svg('aji_dulce',
               aji(38, 68, '#B9C23A', '#93A02A', 'a1', -10)
               + aji(82, 70, '#F0892E', '#C9681C', 'a2', 12)
               + aji(60, 88, '#D63A2A', '#AA2A1E', 'a3', 4), 42)


PRODUCTOS = {
    'naranja': naranja, 'limon': limon, 'tomate': tomate, 'pimenton': pimenton, 'cebolla': cebolla,
    'zanahoria': zanahoria, 'papa': papa, 'ocumo': ocumo, 'yuca': yuca, 'auyama': auyama, 'batata': batata,
    'cambur': cambur, 'platano': platano, 'pina': pina, 'coco': coco, 'lechosa': lechosa, 'patilla': patilla,
    'aguacate': aguacate, 'pepino': pepino, 'repollo': repollo, 'remolacha': remolacha, 'ajo': ajo,
    'cilantro': cilantro, 'cebollin': cebollin, 'aji-dulce': aji_dulce,
}

if __name__ == '__main__':
    destino = sys.argv[1]
    os.makedirs(destino, exist_ok=True)
    for nombre, fn in PRODUCTOS.items():
        with open(os.path.join(destino, nombre + '.svg'), 'w') as fh:
            fh.write(fn())
    print(len(PRODUCTOS), 'ilustraciones')
