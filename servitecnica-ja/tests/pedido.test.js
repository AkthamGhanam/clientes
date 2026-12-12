'use strict';
// Ejecutar con: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const P = require('../js/pedido.js');
const { TIENDA, UNIDADES, CATEGORIAS, PRODUCTOS, EQUIPOS, MOMENTOS } = require('../js/config.js');

const porId = new Map(PRODUCTOS.map((p) => [p.id, p]));
const capacitor = porId.get('capacitor'); // unidad, sencillo o doble
const gas = porId.get('gas-refrigerante'); // unidad, con tipo de gas
const cobre = porId.get('tuberia-cobre'); // por metro
const quemador = porId.get('quemador'); // unidad, sin opciones
const OPCIONES_LISTA = { formasDePago: TIENDA.formasDePago, deliveryActivo: true };
const OPCIONES_SERVICIO = { equipos: EQUIPOS, momentos: MOMENTOS, domicilioActivo: true };
// Horario fijo para probar la lógica sin depender del horario real del local.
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
    // Cada repuesto tiene su foto (y su origen anotado en herramientas/fotos.json para los créditos).
    assert.ok(fotos[p.id], `falta ${p.id} en herramientas/fotos.json`);
    for (const ancho of [240, 480]) {
      const foto = path.join(__dirname, '..', 'assets', 'fotos', 'productos', `${p.id}-${ancho}.webp`);
      assert.ok(fs.existsSync(foto), `falta la foto ${ancho} de ${p.id}`);
    }
    if (p.opciones) assert.equal(new Set(p.opciones).size, p.opciones.length, `opciones repetidas en ${p.id}`);
    assert.equal(p.precio, null, `${p.id}: la web no publica precios (se confirman por WhatsApp)`);
  }
  // Las cuatro líneas de equipos tienen repuestos.
  for (const c of CATEGORIAS) assert.ok(PRODUCTOS.some((p) => p.categoria === c.id), `sin repuestos en ${c.id}`);
});

test('configuración: mismo local, horario y teléfono que Mini Market J&A', () => {
  assert.equal(TIENDA.modoDemo, false);
  assert.equal(TIENDA.nombre, 'Servitécnica J&A');
  assert.equal(TIENDA.whatsapp, '584140459516');
  assert.equal(P.soloDigitos(TIENDA.telefono), '04140459516');
  assert.doesNotThrow(() => P.enlaceWhatsApp(TIENDA.whatsapp, 'hola'));
  assert.equal(TIENDA.horario.length, 7);
  assert.deepEqual(P.resumirHorario(TIENDA.horario).map((g) => `${g.etiqueta}: ${g.horas}`), [
    'Todos los días: 7:00 a. m. – 10:00 p. m.',
  ]);
  assert.ok(Math.abs(TIENDA.coordenadas.lat - 10.17) < 0.05 && Math.abs(TIENDA.coordenadas.lng + 67.91) < 0.05, 'coordenadas en Los Guayos');
  assert.match(TIENDA.mapa, /^https:\/\/maps\.google\.com\/\?cid=\d+$/);
  assert.equal(TIENDA.vecino.nombre, 'Mini Market J&A');
  assert.ok(TIENDA.formasDePago.length > 0);
  assert.ok(EQUIPOS.length >= 4 && MOMENTOS.length >= 2);
});

test('normalizarCantidad: enteros, corta al máximo y saca lo que no llega al mínimo', () => {
  const r = P.reglasDe(cobre, UNIDADES);
  assert.equal(P.normalizarCantidad(2.4, r), 2);
  assert.equal(P.normalizarCantidad(0.2, r), 0);
  assert.equal(P.normalizarCantidad(-3, r), 0);
  assert.equal(P.normalizarCantidad('abc', r), 0);
  assert.equal(P.normalizarCantidad(Infinity, r), 0);
  assert.equal(P.normalizarCantidad(999, r), P.MAXIMO_POR_LINEA);
});

test('ajustarCantidad: sube desde el mínimo y baja hasta salir de la lista', () => {
  let c = [];
  c = P.ajustarCantidad(c, quemador, '', +1, UNIDADES);
  assert.equal(P.cantidadEn(c, 'quemador', ''), 1);
  c = P.ajustarCantidad(c, quemador, '', +1, UNIDADES);
  assert.equal(P.cantidadEn(c, 'quemador', ''), 2);
  c = P.ajustarCantidad(c, quemador, '', -1, UNIDADES);
  c = P.ajustarCantidad(c, quemador, '', -1, UNIDADES);
  assert.equal(c.length, 0);
  assert.deepEqual(P.ajustarCantidad([], quemador, '', -1, UNIDADES), []);
});

test('la lista es inmutable y respeta el orden en que se agregó', () => {
  const vacio = [];
  const uno = P.ajustarCantidad(vacio, quemador, '', +1, UNIDADES);
  const dos = P.ajustarCantidad(uno, capacitor, 'Doble', +1, UNIDADES);
  const tres = P.ajustarCantidad(dos, quemador, '', +1, UNIDADES);
  assert.equal(vacio.length, 0);
  assert.equal(uno.length, 1);
  assert.deepEqual(tres.map((l) => l.id), ['quemador', 'capacitor']);
  assert.equal(P.cantidadEn(dos, 'quemador', ''), 1);
});

test('mismo repuesto con distinta opción son líneas distintas; opción inválida se rechaza', () => {
  let c = P.ajustarCantidad([], gas, 'R-134a', +1, UNIDADES);
  c = P.ajustarCantidad(c, gas, 'R-410A', +1, UNIDADES);
  assert.equal(c.length, 2);
  assert.throws(() => P.ajustarCantidad(c, gas, 'R-12', +1, UNIDADES));
  assert.throws(() => P.ajustarCantidad(c, quemador, 'Doble', +1, UNIDADES));
});

test('restaurarCarrito: tolera JSON dañado, repuestos retirados, opciones viejas y cantidades absurdas', () => {
  assert.deepEqual(P.restaurarCarrito('{no es json', porId, UNIDADES), []);
  assert.deepEqual(P.restaurarCarrito(null, porId, UNIDADES), []);
  assert.deepEqual(P.restaurarCarrito('{"a":1}', porId, UNIDADES), []);
  const guardado = JSON.stringify([
    { id: 'quemador', opcion: '', cantidad: 2 },
    { id: 'platano', opcion: '', cantidad: 1 },
    { id: 'capacitor', opcion: 'Triple', cantidad: 1 },
    { id: 'capacitor', opcion: 'Doble', cantidad: 500 },
    { id: 'quemador', opcion: '', cantidad: 9 },
    null,
    'texto',
  ]);
  const c = P.restaurarCarrito(guardado, porId, UNIDADES);
  assert.deepEqual(c.map((l) => [l.id, l.opcion, l.cantidad]), [['quemador', '', 2], ['capacitor', 'Doble', P.MAXIMO_POR_LINEA]]);
  assert.deepEqual(P.restaurarCarrito(P.serializarCarrito(c), porId, UNIDADES), c);
});

test('formatos en español de Venezuela', () => {
  assert.equal(P.formatearCantidad(1, UNIDADES.unidad), '1 unidad');
  assert.equal(P.formatearCantidad(3, UNIDADES.unidad), '3 unidades');
  assert.equal(P.formatearCantidad(2, UNIDADES.metro), '2 metros');
  assert.equal(P.formatearCantidad(1, UNIDADES.juego), '1 juego');
  assert.equal(P.formatearPrecio(1250.5, 'Bs.'), 'Bs. 1.250,50');
  assert.equal(P.formatearHora('20:00'), '8:00 p. m.');
  assert.equal(P.formatearHora('12:00'), '12:00 p. m.');
  assert.equal(P.formatearHora('00:30'), '12:30 a. m.');
  assert.equal(P.formatearHora('07:05'), '7:05 a. m.');
});

test('limpiarTexto y enMinusculas: sin saltos ni controles, y sin dañar códigos como R-134a', () => {
  assert.equal(P.limpiarTexto('  Ana\n\tPérez  ', 60), 'Ana Pérez');
  assert.equal(P.limpiarTexto(undefined, 10), '');
  assert.equal(P.limpiarTexto('ñandú🔧🔧🔧', 7), 'ñandú🔧🔧');
  assert.equal(P.enMinusculas('Gas refrigerante R-134a'), 'gas refrigerante R-134a');
  assert.equal(P.enMinusculas('Aire de 12000 BTU'), 'aire de 12000 BTU');
  assert.equal(P.enMinusculas('De desagüe'), 'de desagüe');
});

test('validarDatos: pide nombre, forma de entrega, dirección en envío y forma de pago', () => {
  const r = P.validarDatos({}, OPCIONES_LISTA);
  assert.equal(r.valido, false);
  assert.deepEqual(Object.keys(r.errores).sort(), ['entrega', 'nombre', 'pago']);

  const envio = P.validarDatos({ nombre: 'Ana', entrega: 'delivery', direccion: 'casa', pago: 'Pago móvil' }, OPCIONES_LISTA);
  assert.ok(envio.errores.direccion);

  const ok = P.validarDatos({
    nombre: ' José ', entrega: 'retiro', pago: 'Pago móvil', direccion: 'no aplica', telefono: '0414-123 4567',
    equipo: '  Nevera Mabe  ', instalacion: 'si',
  }, OPCIONES_LISTA);
  assert.equal(ok.valido, true);
  assert.equal(ok.datos.nombre, 'José');
  assert.equal(ok.datos.equipo, 'Nevera Mabe');
  assert.equal(ok.datos.instalacion, true);
  assert.equal(ok.datos.direccion, '', 'la dirección no viaja si retira en el local');
  assert.equal(P.validarDatos({ ...ok.datos, instalacion: 'no' }, OPCIONES_LISTA).datos.instalacion, false);
});

test('validarDatos: rechaza teléfono raro, pago inventado y envío desactivado', () => {
  const base = { nombre: 'Ana', entrega: 'retiro', pago: 'Pago móvil' };
  assert.ok(P.validarDatos({ ...base, telefono: '123' }, OPCIONES_LISTA).errores.telefono);
  assert.ok(P.validarDatos({ ...base, telefono: '0414<script>' }, OPCIONES_LISTA).errores.telefono);
  assert.ok(P.validarDatos({ ...base, pago: 'Bitcoin' }, OPCIONES_LISTA).errores.pago);
  const sinEnvio = P.validarDatos({ ...base, entrega: 'delivery', direccion: 'Calle 1, casa 2' }, { ...OPCIONES_LISTA, deliveryActivo: false });
  assert.ok(sinEnvio.errores.entrega);
});

test('construirMensaje: lista legible con códigos de gas, equipo, instalación y precio por confirmar', () => {
  let c = P.fijarCantidad([], gas, 'R-134a', 1, UNIDADES);
  c = P.fijarCantidad(c, cobre, '', 3, UNIDADES);
  c = P.fijarCantidad(c, capacitor, 'Doble', 1, UNIDADES);
  const lineas = P.detallarLineas(c, porId);
  const { datos } = P.validarDatos({
    nombre: 'Ana', entrega: 'delivery', direccion: 'Calle 5, casa 12', referencia: 'portón verde', pago: 'Pago móvil',
    notas: 'Gracias', equipo: 'Aire Split 12000 BTU', instalacion: true,
  }, OPCIONES_LISTA);
  const msg = P.construirMensaje({ tienda: TIENDA, lineas, datos, codigo: 'ST-0101-0001', unidades: UNIDADES });
  assert.match(msg, /^Hola, Servitécnica J&A\. Quiero consultar estos repuestos:/);
  assert.match(msg, /\*Pedido ST-0101-0001\*/);
  assert.match(msg, /• 1 unidad de gas refrigerante \(R-134a\)\n• 3 metros de tubería de cobre\n• 1 unidad de capacitor \(doble\)/);
  assert.match(msg, /\*Equipo:\* Aire Split 12000 BTU/);
  assert.match(msg, /\*Instalación:\* quiero que un técnico lo instale/);
  assert.match(msg, /\*Precio:\* por confirmar según la marca y el modelo/);
  assert.match(msg, /Envío a Calle 5, casa 12 \(referencia: portón verde\)/);
  assert.match(msg, /\*Notas:\* Gracias/);
  assert.doesNotMatch(msg, /Teléfono/);
  assert.throws(() => P.construirMensaje({ tienda: TIENDA, lineas: [], datos, codigo: 'x', unidades: UNIDADES }));
});

test('construirMensaje: sin equipo ni instalación no agrega esas líneas; las piezas sueltas se leen bien', () => {
  let c = P.fijarCantidad([], quemador, '', 1, UNIDADES);
  c = P.fijarCantidad(c, porId.get('repuestos-lavadora'), 'Correa', 1, UNIDADES);
  c = P.fijarCantidad(c, porId.get('repuestos-nevera'), 'Relé', 2, UNIDADES);
  const lineas = P.detallarLineas(c, porId);
  const { datos } = P.validarDatos({ nombre: 'Ana', entrega: 'retiro', pago: 'Efectivo en divisas' }, OPCIONES_LISTA);
  const msg = P.construirMensaje({ tienda: TIENDA, lineas, datos, codigo: 'ST-0101-0002', unidades: UNIDADES });
  assert.doesNotMatch(msg, /Equipo|Instalación/);
  assert.match(msg, /• 1 unidad de quemador\n• 1 unidad de correa de lavadora\n• 2 unidades de relé de nevera/);
  // Toda tarjeta «Repuestos de …» dice de qué equipo es y ofrece las piezas como opciones.
  for (const p of PRODUCTOS.filter((x) => x.pieza)) assert.ok(p.opciones && p.opciones.length > 1, p.id);
  assert.match(msg, /\*Entrega:\* Lo retiro en el local/);
});

test('validarServicio: pide nombre, equipo de la lista, falla, lugar y dirección para la visita', () => {
  const r = P.validarServicio({}, OPCIONES_SERVICIO);
  assert.equal(r.valido, false);
  assert.deepEqual(Object.keys(r.errores).sort(), ['equipo', 'falla', 'lugar', 'nombre']);

  const inventado = P.validarServicio({ nombre: 'Ana', equipo: 'Televisor', falla: 'No prende', lugar: 'local' }, OPCIONES_SERVICIO);
  assert.ok(inventado.errores.equipo);

  const sinDireccion = P.validarServicio({ nombre: 'Ana', equipo: EQUIPOS[0], falla: 'No enfría', lugar: 'domicilio', direccion: 'casa' }, OPCIONES_SERVICIO);
  assert.ok(sinDireccion.errores.direccion);

  const corta = P.validarServicio({ nombre: 'Ana', equipo: EQUIPOS[0], falla: 'mal', lugar: 'local' }, OPCIONES_SERVICIO);
  assert.ok(corta.errores.falla);

  const sinDomicilio = P.validarServicio(
    { nombre: 'Ana', equipo: EQUIPOS[0], falla: 'No enfría', lugar: 'domicilio', direccion: 'Calle 1, casa 2' },
    { ...OPCIONES_SERVICIO, domicilioActivo: false },
  );
  assert.ok(sinDomicilio.errores.lugar);

  const ok = P.validarServicio({
    nombre: ' Luis ', equipo: 'Lavadora', falla: 'No centrifuga\ny suena', lugar: 'local', direccion: 'no aplica',
    momento: 'Hoy mismo', telefono: '',
  }, OPCIONES_SERVICIO);
  assert.equal(ok.valido, true);
  assert.equal(ok.datos.nombre, 'Luis');
  assert.equal(ok.datos.falla, 'No centrifuga y suena');
  assert.equal(ok.datos.direccion, '', 'la dirección no viaja si lo lleva al local');
  assert.equal(ok.datos.momento, '', 'un momento que no está en la lista se descarta');
  assert.ok(P.validarServicio({ ...ok.datos, telefono: '12' }, OPCIONES_SERVICIO).errores.telefono);
});

test('construirMensajeServicio: orden legible para visita a domicilio y para llevarlo al local', () => {
  const casa = P.validarServicio({
    nombre: 'Ana', telefono: '0412-555 1234', equipo: 'Aire acondicionado', marca: 'LG 12000 BTU',
    falla: 'Enciende pero no enfría', lugar: 'domicilio', direccion: 'Calle 5, casa 12', referencia: 'portón verde',
    momento: MOMENTOS[1],
  }, OPCIONES_SERVICIO).datos;
  const msg = P.construirMensajeServicio({ tienda: TIENDA, datos: casa, codigo: 'OS-0101-0001' });
  assert.match(msg, /^Hola, Servitécnica J&A\. Quiero solicitar un técnico:/);
  assert.match(msg, /\*Orden de servicio OS-0101-0001\*/);
  assert.match(msg, /\*Equipo:\* Aire acondicionado\n\*Marca y modelo:\* LG 12000 BTU\n\*Falla:\* Enciende pero no enfría/);
  assert.match(msg, /\*Dónde:\* A domicilio: Calle 5, casa 12 \(referencia: portón verde\)/);
  assert.match(msg, new RegExp(`\\*Cuándo:\\* ${MOMENTOS[1].toLowerCase()}`));
  assert.match(msg, /\*Teléfono:\* 0412-555 1234/);
  assert.match(msg, /cuánto cuesta la visita/);

  const local = P.validarServicio({ nombre: 'Luis', equipo: 'Cocina u horno', falla: 'El horno no calienta', lugar: 'local' }, OPCIONES_SERVICIO).datos;
  const msg2 = P.construirMensajeServicio({ tienda: TIENDA, datos: local, codigo: 'OS-0101-0002' });
  assert.match(msg2, /\*Dónde:\* Lo llevo al local/);
  assert.doesNotMatch(msg2, /Marca|Cuándo|Teléfono/);
  assert.match(msg2, /cuándo puedo llevarlo/);
});

test('enlaceWhatsApp: codifica el texto (acentos, &, saltos) y valida el número', () => {
  const url = P.enlaceWhatsApp('+58 (412) 000-0000', 'Válvula & relé\n¿listo?');
  assert.equal(url, 'https://wa.me/584120000000?text=V%C3%A1lvula%20%26%20rel%C3%A9%0A%C2%BFlisto%3F');
  assert.equal(P.enlaceWhatsApp('584120000000'), 'https://wa.me/584120000000');
  assert.throws(() => P.enlaceWhatsApp('123', 'x'));
});

test('generarCodigo: usa la fecha del local (Caracas) y el prefijo de lista u orden', () => {
  // 1 de enero 03:00 UTC = 31 de diciembre 23:00 en Caracas (UTC-4)
  const fecha = new Date(Date.UTC(2026, 0, 1, 3, 0));
  assert.equal(P.generarCodigo(fecha, 'America/Caracas', () => 0.0421), 'ST-3112-0421');
  assert.equal(P.generarCodigo(fecha, 'America/Caracas', () => 0.0421, 'OS'), 'OS-3112-0421');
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
});

test('coincide: busca sin acentos ni mayúsculas y por los nombres de la calle', () => {
  assert.ok(P.coincide(porId.get('tuberia-cobre'), 'TUBERIA'));
  assert.ok(P.coincide(gas, 'freon'));
  assert.ok(P.coincide(quemador, 'hornilla'));
  assert.ok(P.coincide(porId.get('repuestos-lavadora'), 'banda'));
  assert.ok(P.coincide(capacitor, '   '));
  assert.ok(!P.coincide(capacitor, 'compresor'));
  assert.ok(P.coincide(porId.get('repuestos-lavadora'), 'válvula'));
  assert.ok(P.coincide(porId.get('repuestos-nevera'), 'TERMOSTATO'));
});
