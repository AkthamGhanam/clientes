'use strict';
// Comprueba que lo que ve Google (HTML sin JavaScript) coincide con js/config.js
// y que existen todos los archivos que la página pide.
// Ejecutar con: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const C = require('../js/cita.js');
const { TIENDA, PRODUCTOS, CATEGORIAS, EQUIPOS, MOTIVOS } = require('../js/config.js');

const RAIZ = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
const DIAS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function fichaGoogle() {
  const bloque = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(bloque, 'falta el JSON-LD en index.html');
  const datos = JSON.parse(bloque[1]);
  const tienda = datos['@graph'].find((n) => n['@type'] === 'Store');
  assert.ok(tienda, 'falta el nodo Store');
  return tienda;
}

test('JSON-LD: teléfono, dirección, coordenadas, mapa, horario y servicios iguales a config.js', () => {
  const t = fichaGoogle();
  assert.equal(t.name, TIENDA.nombre);
  assert.equal(C.soloDigitos(t.telephone), TIENDA.whatsapp);
  assert.equal(t.address.streetAddress, TIENDA.direccion.calle);
  assert.equal(t.address.addressLocality, TIENDA.direccion.sector);
  assert.equal(t.address.postalCode, TIENDA.direccion.codigoPostal);
  assert.equal(t.geo.latitude, TIENDA.coordenadas.lat);
  assert.equal(t.geo.longitude, TIENDA.coordenadas.lng);
  assert.equal(t.hasMap, TIENDA.mapa);
  assert.equal(t.url, TIENDA.web);
  assert.equal(t.containedInPlace.name, TIENDA.vecino.nombre, 'el local está dentro de Mini Market J&A');
  assert.equal(t.containedInPlace.url, TIENDA.vecino.web);
  assert.ok(!('aggregateRating' in t), 'Google no acepta reseñas propias del negocio en su web');
  assert.equal(t.makesOffer.length, CATEGORIAS.length, 'un servicio por cada tipo de equipo');
  assert.doesNotMatch(JSON.stringify(t), /domicilio|delivery|pedido/i, 'la ficha no ofrece domicilio, envíos ni pedidos');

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
  assert.ok(html.includes(`href="${TIENDA.vecino.web}"`), 'enlace a Mini Market J&A, en el mismo local');
  const [grupo] = C.resumirHorario(TIENDA.horario);
  assert.ok(html.includes(`<span>${grupo.etiqueta}</span><span>${grupo.horas}</span>`), 'horario visible');
});

test('mapa de Google visible: apunta al local y tiene título', () => {
  const marco = html.match(/<iframe [^>]*src="(https:\/\/www\.google\.com\/maps\/embed\?pb=[^"]+)"[^>]*>/);
  assert.ok(marco, 'falta el iframe del mapa');
  const [, src] = marco;
  assert.ok(src.includes(`!2d${TIENDA.coordenadas.lng}!3d${TIENDA.coordenadas.lat}`), 'el mapa no está centrado en las coordenadas de config.js');
  assert.ok(src.includes('0x8e8069953f7b0167%3A0xb4c5f3d6ccd727ee'), 'el mapa no muestra el local');
  assert.match(marco[0], /\stitle="[^"]+"/, 'el mapa necesita title para lectores de pantalla');
  assert.match(marco[0], /\sloading="lazy"/, 'el mapa debe cargar al acercarse');
  assert.match(html, /frame-src https:\/\/www\.google\.com/, 'la política de seguridad debe permitir el mapa');
});

test('reparación en el local y cita: tarjetas por equipo y formulario completo', () => {
  for (const c of CATEGORIAS) {
    assert.ok(html.includes(`class="servicio-tarjeta cat-${c.id}"`), `falta la tarjeta de reparación de ${c.id}`);
  }
  for (const id of ['cita', 'form-cita', 't-motivos', 't-dias', 't-hora', 't-equipo', 't-marca', 't-detalle', 't-nombre', 't-telefono',
    'cita-codigo', 'ticket-dia', 'ticket-hora', 'ticket-motivo', 'ticket-equipo', 'ticket-sello']) {
    assert.ok(html.includes(`id="${id}"`), `falta #${id}`);
  }
  for (const campo of ['motivo', 'fecha', 'hora', 'equipo', 'detalle', 'nombre', 'telefono']) {
    assert.ok(html.includes(`id="et-${campo}"`), `falta el mensaje de error de ${campo}`);
  }
  // Los botones «Agendar…» llevan a la cita con un equipo y un motivo que existen en config.js.
  const equipos = [...html.matchAll(/data-equipo="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(equipos.length, CATEGORIAS.length, 'cada tarjeta lleva su botón «Agendar reparación»');
  for (const e of equipos) assert.ok(EQUIPOS.includes(e), `equipo desconocido: ${e}`);
  for (const m of html.matchAll(/data-motivo="([^"]+)"/g)) assert.ok(MOTIVOS.some((x) => x.id === m[1]), `motivo desconocido: ${m[1]}`);
  assert.ok((html.match(/href="#cita"/g) || []).length >= 6, 'la cita se puede abrir desde la cabecera, la portada, el catálogo y la reparación');
});

test('sin compras ni domicilio: no hay lista, carrito, envíos ni barra de progreso', () => {
  for (const resto of ['id="carrito"', 'barra-pedido', 'class="agregar"', 'id="buscar"', 'class="progreso"', 'id="f-pago"', 'servicio a domicilio', 'Envío a domicilio', 'pedido.js']) {
    assert.ok(!html.includes(resto), `quedó «${resto}» en index.html`);
  }
  const respuesta = html.match(/<summary>¿Reparan a domicilio\?<\/summary>\s*<div class="preguntas__respuesta">\s*<p>([^<]*)/);
  assert.ok(respuesta && respuesta[1].startsWith('No.'), 'la pregunta frecuente aclara que no reparan a domicilio');
  const css = fs.readFileSync(path.join(RAIZ, 'css', 'estilos.css'), 'utf8');
  assert.ok(!css.includes('.progreso'), 'sin barra de progreso');
});

test('contacto: formulario, canales y preguntas frecuentes', () => {
  for (const id of ['form-contacto', 'c-nombre', 'c-motivo', 'c-mensaje']) {
    assert.ok(html.includes(`id="${id}"`), `falta #${id}`);
  }
  assert.ok((html.match(/class="canal[ "]/g) || []).length >= 4, 'faltan canales de contacto');
  assert.ok((html.match(/<details name="preguntas"/g) || []).length >= 5, 'faltan preguntas frecuentes');
  const lista = TIENDA.formasDePago.map((f) => f.charAt(0).toLowerCase() + f.slice(1));
  const pagos = `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`;
  assert.ok(html.includes(`<span data-pagos>${pagos}</span>`), 'las formas de pago escritas en el HTML no coinciden con config.js');
  assert.ok(html.includes(`<dd data-contar="${PRODUCTOS.length}" id="cifra-productos">${PRODUCTOS.length}</dd>`), 'la cifra de repuestos no coincide con config.js');
});

test('fotos: créditos para cada foto y portada con las ilustraciones de la marca', () => {
  const fotos = JSON.parse(fs.readFileSync(path.join(RAIZ, 'herramientas', 'fotos.json'), 'utf8'));
  const todas = [...Object.values(fotos.productos), ...Object.values(fotos.servicios), ...Object.values(fotos.ambiente)];
  for (const f of todas) {
    const pagina = f.fuente === 'pexels' ? `https://www.pexels.com/photo/${f.id}/` : f.pagina;
    assert.ok(html.includes(`<a href="${pagina}" target="_blank" rel="noopener">${f.titulo}</a>`), `faltan los créditos de «${f.titulo}»`);
    if (f.licencia && f.licencia.startsWith('CC BY')) {
      assert.ok(f.autor && html.includes(f.autor), `«${f.titulo}» es ${f.licencia}: hay que nombrar al autor`);
      assert.ok(html.includes(`href="${f.licencia_url}"`), `«${f.titulo}» es ${f.licencia}: hay que enlazar la licencia`);
    }
  }
  for (const p of PRODUCTOS) assert.ok(fotos.productos[p.id], `falta la foto de ${p.id}`);
  for (const s of Object.keys(fotos.servicios)) {
    assert.ok(html.includes(`assets/fotos/servicios/${s}-480.webp`), `la foto de servicio ${s} no se usa`);
  }
  const portada = html.slice(html.indexOf('class="portada__arte"'), html.indexOf('class="fachada"'));
  for (const pieza of ['class="estante"', 'class="letrero"', 'class="orden"']) {
    assert.ok(portada.includes(pieza), `la portada lleva ${pieza}`);
  }
  assert.equal((portada.match(/class="caja k\d/g) || []).length, 6, 'la portada lleva seis cajas de repuestos');
  assert.ok(!/assets\/fotos\//.test(portada), 'la portada usa ilustraciones, no fotos');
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
  assert.doesNotMatch(html, /\sstyle="/, 'sin estilos en línea (la política de seguridad los bloquea)');
  assert.doesNotMatch(html, /<script>(?!\s*<\/script>)/, 'sin scripts en línea');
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
  const css = fs.readFileSync(path.join(RAIZ, 'css', 'estilos.css'), 'utf8');
  for (const m of css.matchAll(/url\('\.\.\/([^']+)'\)/g)) {
    assert.ok(fs.existsSync(path.join(RAIZ, m[1])), `la hoja de estilos pide ${m[1]}, que no existe`);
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
