'use strict';
// Comprueba que lo que ve Google (HTML sin JavaScript) coincide con js/config.js
// y que existen todos los archivos que la página pide.
// Ejecutar con: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const P = require('../js/pedido.js');
const { TIENDA } = require('../js/config.js');

const RAIZ = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
const DIAS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function fichaGoogle() {
  const bloque = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(bloque, 'falta el JSON-LD en index.html');
  const datos = JSON.parse(bloque[1]);
  const tienda = datos['@graph'].find((n) => n['@type'] === 'GroceryStore');
  assert.ok(tienda, 'falta el nodo GroceryStore');
  return tienda;
}

test('JSON-LD: teléfono, dirección, coordenadas, mapa y horario iguales a config.js', () => {
  const t = fichaGoogle();
  assert.equal(t.name, TIENDA.nombre);
  assert.equal(P.soloDigitos(t.telephone), TIENDA.whatsapp);
  assert.equal(t.address.streetAddress, TIENDA.direccion.calle);
  assert.equal(t.address.addressLocality, TIENDA.direccion.sector);
  assert.equal(t.address.postalCode, TIENDA.direccion.codigoPostal);
  assert.equal(t.geo.latitude, TIENDA.coordenadas.lat);
  assert.equal(t.geo.longitude, TIENDA.coordenadas.lng);
  assert.equal(t.hasMap, TIENDA.mapa);
  assert.equal(t.url, TIENDA.web);
  assert.ok(!('aggregateRating' in t), 'Google no acepta reseñas propias del negocio en su web');

  // Horario: cada día de config.js aparece una sola vez con las mismas horas.
  const porDia = {};
  for (const h of t.openingHoursSpecification) {
    for (const dia of [].concat(h.dayOfWeek)) {
      assert.ok(!porDia[dia], `día repetido: ${dia}`);
      porDia[dia] = `${h.opens}-${h.closes}`;
    }
  }
  TIENDA.horario.forEach((turno, i) => {
    assert.equal(porDia[DIAS[i]], turno ? `${turno.abre}-${turno.cierra}` : undefined, `horario del ${DIAS[i]}`);
  });
});

test('HTML: dirección, teléfono, horario y enlaces escritos sin depender de JavaScript', () => {
  assert.ok(html.includes(`>${TIENDA.telefono}<`), 'teléfono visible');
  assert.ok(html.includes(`tel:+${TIENDA.whatsapp}`), 'enlace para llamar');
  assert.ok(html.includes(`https://wa.me/${TIENDA.whatsapp}`), 'enlace de WhatsApp');
  assert.ok(html.includes(TIENDA.direccion.calle), 'calle visible');
  assert.ok(html.includes(TIENDA.direccion.plusCode), 'código plus visible');
  assert.ok(html.includes(TIENDA.mapa), 'enlace a la ficha de Google Maps');
  const [grupo] = P.resumirHorario(TIENDA.horario);
  assert.ok(html.includes(`<span>${grupo.etiqueta}</span><span>${grupo.horas}</span>`), 'horario visible');
});

test('SEO: canonical, Open Graph absolutos, título y descripción con la zona', () => {
  const meta = (atributo, valor) => {
    const m = html.match(new RegExp(`<meta ${atributo}="${valor}" content="([^"]*)"`));
    return m && m[1];
  };
  assert.match(html, new RegExp(`<link rel="canonical" href="${TIENDA.web.replace(/[.?]/g, '\\$&')}">`));
  assert.equal(meta('property', 'og:url'), TIENDA.web);
  assert.ok(meta('property', 'og:image').startsWith(TIENDA.web), 'og:image absoluta');
  const titulo = html.match(/<title>([^<]*)<\/title>/)[1];
  assert.match(titulo, /Los Guayos/);
  assert.ok(titulo.length <= 60, `título largo (${titulo.length})`);
  const descripcion = meta('name', 'description');
  assert.match(descripcion, /Los Guayos/);
  assert.ok(descripcion.length <= 170, `descripción larga (${descripcion.length})`);
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, 'un solo h1');
});

test('archivos: toda imagen, script, hoja de estilos y manifiesto que pide index.html existe', () => {
  const rutas = new Set();
  for (const m of html.matchAll(/\s(?:src|href)="([^"#:]+)"/g)) rutas.add(m[1]);
  for (const m of html.matchAll(/\s(?:srcset|imagesrcset)="([^"]+)"/g)) {
    for (const parte of m[1].split(',')) rutas.add(parte.trim().split(/\s+/)[0]);
  }
  assert.ok(rutas.size > 20, 'se encontraron pocas rutas: revisa la expresión');
  for (const ruta of rutas) {
    assert.ok(fs.existsSync(path.join(RAIZ, ruta)), `falta ${ruta}`);
  }
});

test('manifiesto y sitemap válidos', () => {
  const manifiesto = JSON.parse(fs.readFileSync(path.join(RAIZ, 'manifest.webmanifest'), 'utf8'));
  for (const icono of manifiesto.icons) assert.ok(fs.existsSync(path.join(RAIZ, icono.src)), `falta ${icono.src}`);
  const sitemap = fs.readFileSync(path.join(RAIZ, 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes(`<loc>${TIENDA.web}</loc>`));
  for (const m of sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
    const local = m[1].replace(TIENDA.web, '');
    assert.ok(fs.existsSync(path.join(RAIZ, local)), `el sitemap apunta a ${local}, que no existe`);
  }
});
