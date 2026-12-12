'use strict';
// Ejecutar con: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const P = require('../js/pedido.js');
const { TIENDA, UNIDADES, CATEGORIAS, PRODUCTOS } = require('../js/config.js');

const porId = new Map(PRODUCTOS.map((p) => [p.id, p]));
const papa = porId.get('papa'); // kg, paso 0,5
const platano = porId.get('platano'); // unidad, con madurez
const limon = porId.get('limon'); // kg, paso 0,25
const OPCIONES_VALIDACION = { formasDePago: TIENDA.formasDePago, deliveryActivo: true };
// Horario fijo para probar la lógica sin depender del horario real de la tienda.
const HORARIO_EJEMPLO = [
  { abre: '07:00', cierra: '14:00' }, // domingo
  ...Array(6).fill({ abre: '07:00', cierra: '20:00' }), // lunes a sábado
];

test('catálogo: ids únicos y seguros, unidades y categorías conocidas, foto existente', () => {
  const fotos = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'herramientas', 'fotos.json'), 'utf8')).productos;
  const ids = new Set();
  const categorias = new Set(CATEGORIAS.map((c) => c.id));
  for (const p of PRODUCTOS) {
    assert.match(p.id, /^[a-z0-9-]+$/, `id inválido: ${p.id}`);
    assert.ok(!ids.has(p.id), `id repetido: ${p.id}`);
    ids.add(p.id);
    assert.ok(UNIDADES[p.unidad], `unidad desconocida en ${p.id}`);
    assert.ok(categorias.has(p.categoria), `categoría desconocida en ${p.id}`);
    // Cada producto tiene su foto (y su origen anotado en herramientas/fotos.json para los créditos).
    assert.ok(fotos[p.id], `falta ${p.id} en herramientas/fotos.json`);
    for (const ancho of [240, 480]) {
      const foto = path.join(__dirname, '..', 'assets', 'fotos', 'productos', `${p.id}-${ancho}.webp`);
      assert.ok(fs.existsSync(foto), `falta la foto ${ancho} de ${p.id}`);
    }
    if (p.opciones) assert.equal(new Set(p.opciones).size, p.opciones.length, `opciones repetidas en ${p.id}`);
    assert.ok(p.precio === null || (typeof p.precio === 'number' && p.precio > 0), `precio inválido en ${p.id}`);
  }
});

test('configuración: WhatsApp y horario válidos', () => {
  assert.doesNotThrow(() => P.enlaceWhatsApp(TIENDA.whatsapp, 'hola'));
  assert.equal(TIENDA.horario.length, 7);
  assert.ok(TIENDA.formasDePago.length > 0);
});

test('configuración: datos reales de la ficha de Google', () => {
  assert.equal(TIENDA.modoDemo, false);
  assert.equal(TIENDA.whatsapp, '584140459516');
  assert.equal(P.soloDigitos(TIENDA.telefono), '04140459516');
  assert.deepEqual(P.resumirHorario(TIENDA.horario).map((g) => `${g.etiqueta}: ${g.horas}`), [
    'Todos los días: 7:00 a. m. – 10:00 p. m.',
  ]);
  assert.ok(Math.abs(TIENDA.coordenadas.lat - 10.17) < 0.05 && Math.abs(TIENDA.coordenadas.lng + 67.91) < 0.05, 'coordenadas en Los Guayos');
  assert.match(TIENDA.mapa, /^https:\/\/maps\.google\.com\/\?cid=\d+$/);
});

test('normalizarCantidad: redondea al paso, corta al máximo y saca lo que no llega al mínimo', () => {
  const r = P.reglasDe(papa, UNIDADES);
  assert.equal(P.normalizarCantidad(1.3, r), 1.5);
  assert.equal(P.normalizarCantidad(0.2, r), 0);
  assert.equal(P.normalizarCantidad(-3, r), 0);
  assert.equal(P.normalizarCantidad('abc', r), 0);
  assert.equal(P.normalizarCantidad(Infinity, r), 0);
  assert.equal(P.normalizarCantidad(999, r), P.MAXIMO_POR_LINEA);
  const rl = P.reglasDe(limon, UNIDADES);
  assert.equal(P.normalizarCantidad(0.25, rl), 0.25);
  assert.equal(P.normalizarCantidad(0.3, rl), 0.25);
});

test('ajustarCantidad: sube desde el mínimo y baja hasta salir del pedido', () => {
  let c = [];
  c = P.ajustarCantidad(c, papa, '', +1, UNIDADES);
  assert.equal(P.cantidadEn(c, 'papa', ''), 0.5);
  c = P.ajustarCantidad(c, papa, '', +1, UNIDADES);
  assert.equal(P.cantidadEn(c, 'papa', ''), 1);
  c = P.ajustarCantidad(c, papa, '', -1, UNIDADES);
  c = P.ajustarCantidad(c, papa, '', -1, UNIDADES);
  assert.equal(c.length, 0);
  // bajar desde 0 no rompe nada
  assert.deepEqual(P.ajustarCantidad([], papa, '', -1, UNIDADES), []);
});

test('el carrito es inmutable y respeta el orden en que se agregó', () => {
  const vacio = [];
  const uno = P.ajustarCantidad(vacio, papa, '', +1, UNIDADES);
  const dos = P.ajustarCantidad(uno, platano, 'Maduro', +1, UNIDADES);
  const tres = P.ajustarCantidad(dos, papa, '', +1, UNIDADES);
  assert.equal(vacio.length, 0);
  assert.equal(uno.length, 1);
  assert.deepEqual(tres.map((l) => l.id), ['papa', 'platano']);
  assert.equal(P.cantidadEn(dos, 'papa', ''), 0.5);
});

test('misma fruta con distinta madurez son líneas distintas; opción inválida se rechaza', () => {
  let c = P.ajustarCantidad([], platano, 'Verde', +1, UNIDADES);
  c = P.ajustarCantidad(c, platano, 'Maduro', +1, UNIDADES);
  assert.equal(c.length, 2);
  assert.throws(() => P.ajustarCantidad(c, platano, 'Podrido', +1, UNIDADES));
  assert.throws(() => P.ajustarCantidad(c, papa, 'Verde', +1, UNIDADES));
});

test('restaurarCarrito: tolera JSON dañado, productos retirados, opciones viejas y cantidades absurdas', () => {
  assert.deepEqual(P.restaurarCarrito('{no es json', porId, UNIDADES), []);
  assert.deepEqual(P.restaurarCarrito(null, porId, UNIDADES), []);
  assert.deepEqual(P.restaurarCarrito('{"a":1}', porId, UNIDADES), []);
  const guardado = JSON.stringify([
    { id: 'papa', opcion: '', cantidad: 2 },
    { id: 'mango', opcion: '', cantidad: 1 },
    { id: 'platano', opcion: 'Morado', cantidad: 1 },
    { id: 'platano', opcion: 'Maduro', cantidad: 500 },
    { id: 'papa', opcion: '', cantidad: 9 },
    null,
    'texto',
  ]);
  const c = P.restaurarCarrito(guardado, porId, UNIDADES);
  assert.deepEqual(c.map((l) => [l.id, l.opcion, l.cantidad]), [['papa', '', 2], ['platano', 'Maduro', P.MAXIMO_POR_LINEA]]);
  assert.deepEqual(P.restaurarCarrito(P.serializarCarrito(c), porId, UNIDADES), c);
});

test('formatos en español de Venezuela', () => {
  assert.equal(P.formatearCantidad(1.5, UNIDADES.kg), '1,5 kg');
  assert.equal(P.formatearCantidad(1, UNIDADES.unidad), '1 unidad');
  assert.equal(P.formatearCantidad(3, UNIDADES.unidad), '3 unidades');
  assert.equal(P.formatearCantidad(2, UNIDADES.manojo), '2 manojos');
  assert.equal(P.formatearPrecio(1250.5, 'Bs.'), 'Bs. 1.250,50');
  assert.equal(P.formatearHora('20:00'), '8:00 p. m.');
  assert.equal(P.formatearHora('12:00'), '12:00 p. m.');
  assert.equal(P.formatearHora('00:30'), '12:30 a. m.');
  assert.equal(P.formatearHora('07:05'), '7:05 a. m.');
});

test('limpiarTexto: quita saltos y controles, no parte emojis ni acentos', () => {
  assert.equal(P.limpiarTexto('  Ana\n\tPérez  ', 60), 'Ana Pérez');
  assert.equal(P.limpiarTexto(undefined, 10), '');
  assert.equal(P.limpiarTexto('ñandú🍊🍊🍊', 7), 'ñandú🍊🍊');
});

test('validarDatos: pide nombre, forma de entrega, dirección en delivery y forma de pago', () => {
  const r = P.validarDatos({}, OPCIONES_VALIDACION);
  assert.equal(r.valido, false);
  assert.deepEqual(Object.keys(r.errores).sort(), ['entrega', 'nombre', 'pago']);

  const delivery = P.validarDatos({ nombre: 'Ana', entrega: 'delivery', direccion: 'casa', pago: 'Pago móvil' }, OPCIONES_VALIDACION);
  assert.ok(delivery.errores.direccion);

  const ok = P.validarDatos({ nombre: ' José ', entrega: 'retiro', pago: 'Pago móvil', direccion: 'no aplica', telefono: '0414-123 4567' }, OPCIONES_VALIDACION);
  assert.equal(ok.valido, true);
  assert.equal(ok.datos.nombre, 'José');
  assert.equal(ok.datos.direccion, '', 'la dirección no viaja si retira en el local');
});

test('validarDatos: rechaza teléfono raro, pago inventado y delivery desactivado', () => {
  const base = { nombre: 'Ana', entrega: 'retiro', pago: 'Pago móvil' };
  assert.ok(P.validarDatos({ ...base, telefono: '123' }, OPCIONES_VALIDACION).errores.telefono);
  assert.ok(P.validarDatos({ ...base, telefono: '0414<script>' }, OPCIONES_VALIDACION).errores.telefono);
  assert.ok(P.validarDatos({ ...base, pago: 'Bitcoin' }, OPCIONES_VALIDACION).errores.pago);
  const sinDelivery = P.validarDatos({ ...base, entrega: 'delivery', direccion: 'Calle 1, casa 2' }, { ...OPCIONES_VALIDACION, deliveryActivo: false });
  assert.ok(sinDelivery.errores.entrega);
});

test('construirMensaje: arma el pedido legible con madurez, entrega y total por confirmar', () => {
  let c = P.fijarCantidad([], papa, '', 2, UNIDADES);
  c = P.fijarCantidad(c, platano, 'Maduro', 3, UNIDADES);
  const lineas = P.detallarLineas(c, porId);
  const { datos } = P.validarDatos({
    nombre: 'Ana', entrega: 'delivery', direccion: 'Calle 5, casa 12', referencia: 'portón verde', pago: 'Pago móvil', notas: 'Gracias',
  }, OPCIONES_VALIDACION);
  const msg = P.construirMensaje({ tienda: TIENDA, lineas, datos, codigo: 'MM-0101-0001', unidades: UNIDADES });
  assert.match(msg, /\*Pedido MM-0101-0001\*/);
  assert.match(msg, /• 2 kg de papa\n• 3 unidades de plátano \(maduro\)/);
  assert.match(msg, /por confirmar \(precio del día\)/);
  assert.match(msg, /Delivery a Calle 5, casa 12 \(referencia: portón verde\)/);
  assert.match(msg, /\*Notas:\* Gracias/);
  assert.doesNotMatch(msg, /Teléfono/);
  assert.throws(() => P.construirMensaje({ tienda: TIENDA, lineas: [], datos, codigo: 'x', unidades: UNIDADES }));
});

test('construirMensaje: con precios calcula el total estimado', () => {
  const conPrecio = new Map([...porId].map(([id, p]) => [id, { ...p, precio: id === 'papa' ? 30 : 10 }]));
  let c = P.fijarCantidad([], conPrecio.get('papa'), '', 1.5, UNIDADES);
  c = P.fijarCantidad(c, conPrecio.get('pina'), '', 2, UNIDADES);
  const lineas = P.detallarLineas(c, conPrecio);
  assert.deepEqual(P.totalEstimado(lineas), { total: 65, completo: true, conPrecio: 2 });
  const { datos } = P.validarDatos({ nombre: 'Ana', entrega: 'retiro', pago: 'Pago móvil' }, OPCIONES_VALIDACION);
  const msg = P.construirMensaje({ tienda: TIENDA, lineas, datos, codigo: 'X', unidades: UNIDADES });
  assert.match(msg, /1,5 kg de papa — Bs\. 45,00/);
  assert.match(msg, /\*Total estimado:\* Bs\. 65,00/);
});

test('enlaceWhatsApp: codifica el texto (acentos, &, saltos) y valida el número', () => {
  const url = P.enlaceWhatsApp('+58 (412) 000-0000', 'Piña & ají\n¿listo?');
  assert.equal(url, 'https://wa.me/584120000000?text=Pi%C3%B1a%20%26%20aj%C3%AD%0A%C2%BFlisto%3F');
  assert.equal(P.enlaceWhatsApp('584120000000'), 'https://wa.me/584120000000');
  assert.throws(() => P.enlaceWhatsApp('123', 'x'));
});

test('generarCodigo: usa la fecha de la tienda (Caracas), no la del visitante', () => {
  // 1 de enero 03:00 UTC = 31 de diciembre 23:00 en Caracas (UTC-4)
  const fecha = new Date(Date.UTC(2026, 0, 1, 3, 0));
  assert.equal(P.generarCodigo(fecha, 'America/Caracas', () => 0.0421), 'MM-3112-0421');
});

test('estadoHorario: abierto, antes de abrir, después de cerrar y días cerrados', () => {
  const zona = 'America/Caracas';
  const enCaracas = (iso) => new Date(`${iso}-04:00`);
  // 10 de diciembre de 2026 es jueves
  assert.equal(P.estadoHorario(HORARIO_EJEMPLO, enCaracas('2026-12-10T10:00:00'), zona).abierto, true);
  assert.match(P.estadoHorario(HORARIO_EJEMPLO, enCaracas('2026-12-10T10:00:00'), zona).texto, /cierra a las 8:00 p\. m\./);
  assert.match(P.estadoHorario(HORARIO_EJEMPLO, enCaracas('2026-12-10T06:30:00'), zona).texto, /abre hoy a las 7:00 a\. m\./);
  assert.match(P.estadoHorario(HORARIO_EJEMPLO, enCaracas('2026-12-10T20:00:00'), zona).texto, /abre mañana/);
  const soloLunes = [null, { abre: '08:00', cierra: '12:00' }, null, null, null, null, null];
  assert.match(P.estadoHorario(soloLunes, enCaracas('2026-12-10T10:00:00'), zona).texto, /abre el lunes a las 8:00 a\. m\./);
  assert.equal(P.estadoHorario(Array(7).fill(null), new Date(), zona).texto, 'Horario por confirmar');
  const roto = Array(7).fill({ abre: '20:00', cierra: '07:00' });
  assert.equal(P.estadoHorario(roto, new Date(), zona).abierto, false);
});

test('resumirHorario: agrupa días iguales empezando el lunes', () => {
  const r = P.resumirHorario(HORARIO_EJEMPLO);
  assert.deepEqual(r.map((g) => `${g.etiqueta}: ${g.horas}`), [
    'Lunes a sábado: 7:00 a. m. – 8:00 p. m.',
    'Domingo: 7:00 a. m. – 2:00 p. m.',
  ]);
  const alterno = [null, { abre: '08:00', cierra: '12:00' }, { abre: '08:00', cierra: '12:00' }, null, null, null, null];
  assert.deepEqual(P.resumirHorario(alterno).map((g) => g.etiqueta), ['Lunes y martes', 'Miércoles a domingo']);
});

test('coincide: busca sin acentos ni mayúsculas y por alias', () => {
  assert.ok(P.coincide(porId.get('pina'), 'PINA'));
  assert.ok(P.coincide(porId.get('aji-dulce'), 'aji'));
  assert.ok(P.coincide(porId.get('cambur'), 'banana'));
  assert.ok(P.coincide(papa, '   '));
  assert.ok(!P.coincide(papa, 'mango'));
  assert.ok(P.coincide(porId.get('name'), 'ñame'));
  assert.ok(P.coincide(porId.get('name'), 'name'));
});
