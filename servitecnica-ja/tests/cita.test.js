'use strict';
// Ejecutar con: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const C = require('../js/cita.js');
const { TIENDA, CITAS, MOTIVOS, EQUIPOS, CATEGORIAS, PRODUCTOS } = require('../js/config.js');

const ZONA = 'America/Caracas';
const enCaracas = (iso) => new Date(`${iso}-04:00`);
// Horario fijo para probar la lógica sin depender del horario real del local.
const HORARIO_EJEMPLO = [
  { abre: '07:00', cierra: '14:00' }, // domingo
  ...Array(6).fill({ abre: '07:00', cierra: '20:00' }), // lunes a sábado
];
const REGLAS = { dias: 7, intervalo: 30, anticipacion: 60, antesDeCerrar: 30 };
const OPCIONES = (dias) => ({ equipos: EQUIPOS, motivos: MOTIVOS, dias });

test('catálogo: ids únicos y seguros, categorías conocidas, foto existente y nada que comprar', () => {
  const fotos = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'herramientas', 'fotos.json'), 'utf8')).productos;
  const ids = new Set();
  const categorias = new Set(CATEGORIAS.map((c) => c.id));
  for (const p of PRODUCTOS) {
    assert.match(p.id, /^[a-z0-9-]+$/, `id inválido: ${p.id}`);
    assert.ok(!ids.has(p.id), `id repetido: ${p.id}`);
    ids.add(p.id);
    assert.ok(categorias.has(p.categoria), `categoría desconocida en ${p.id}`);
    // Cada repuesto tiene su foto (y su origen anotado en herramientas/fotos.json para los créditos).
    assert.ok(fotos[p.id], `falta ${p.id} en herramientas/fotos.json`);
    for (const ancho of [240, 480]) {
      const foto = path.join(__dirname, '..', 'assets', 'fotos', 'productos', `${p.id}-${ancho}.webp`);
      assert.ok(fs.existsSync(foto), `falta la foto ${ancho} de ${p.id}`);
    }
    if (p.opciones) assert.equal(new Set(p.opciones).size, p.opciones.length, `opciones repetidas en ${p.id}`);
    // El catálogo es solo para ver: sin precios, unidades ni cantidades.
    for (const campo of ['precio', 'unidad']) assert.ok(!(campo in p), `${p.id} no debe tener ${campo}`);
  }
  for (const c of CATEGORIAS) assert.ok(PRODUCTOS.some((p) => p.categoria === c.id), `sin repuestos en ${c.id}`);
});

test('configuración: mismo local, horario y teléfono que Mini Market J&A; citas y motivos válidos', () => {
  assert.equal(TIENDA.modoDemo, false);
  assert.equal(TIENDA.nombre, 'Servitécnica J&A');
  assert.equal(TIENDA.whatsapp, '584140459516');
  assert.equal(C.soloDigitos(TIENDA.telefono), '04140459516');
  assert.doesNotThrow(() => C.enlaceWhatsApp(TIENDA.whatsapp, 'hola'));
  assert.equal(TIENDA.horario.length, 7);
  assert.deepEqual(C.resumirHorario(TIENDA.horario).map((g) => `${g.etiqueta}: ${g.horas}`), [
    'Todos los días: 7:00 a. m. – 10:00 p. m.',
  ]);
  assert.ok(Math.abs(TIENDA.coordenadas.lat - 10.17) < 0.05 && Math.abs(TIENDA.coordenadas.lng + 67.91) < 0.05, 'coordenadas en Los Guayos');
  assert.match(TIENDA.mapa, /^https:\/\/maps\.google\.com\/\?cid=\d+$/);
  assert.equal(TIENDA.vecino.nombre, 'Mini Market J&A');
  assert.ok(TIENDA.formasDePago.length > 0);
  // Solo se repara en el local: no hay envíos ni visitas a domicilio.
  for (const campo of ['delivery', 'domicilio']) assert.ok(!(campo in TIENDA), `TIENDA no debe tener ${campo}`);
  assert.deepEqual(MOTIVOS.map((m) => m.id), ['repuesto', 'reparacion']);
  assert.ok(EQUIPOS.length >= 4);
  for (const clave of ['dias', 'intervalo', 'anticipacion', 'antesDeCerrar']) {
    assert.ok(Number.isInteger(CITAS[clave]) && CITAS[clave] >= 0, `CITAS.${clave}`);
  }
  // Con el horario real: 7 días, de 7:00 a. m. a 9:30 p. m. cada media hora.
  const dias = C.diasDeCita(TIENDA.horario, enCaracas('2026-12-10T05:00:00'), TIENDA.zonaHoraria, CITAS);
  assert.equal(dias.length, 7);
  assert.equal(dias[0].horas[0], '07:00');
  assert.equal(dias[0].horas[dias[0].horas.length - 1], '21:30');
  assert.equal(dias[0].horas.length, 30);
});

test('diasDeCita: hoy solo con horas que faltan, siete días abiertos y etiquetas legibles', () => {
  // 10 de diciembre de 2026 es jueves; son las 10:10 a. m. en Caracas.
  const dias = C.diasDeCita(HORARIO_EJEMPLO, enCaracas('2026-12-10T10:10:00'), ZONA, REGLAS);
  assert.deepEqual(dias.map((d) => d.fecha), ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16']);
  assert.deepEqual(dias.map((d) => d.corta), ['Hoy', 'Mañana', 'Sáb', 'Dom', 'Lun', 'Mar', 'Mié']);
  assert.equal(dias[0].larga, 'jueves 10 de diciembre');
  assert.equal(dias[0].relativa, 'hoy');
  assert.equal(dias[0].mes, 'dic');
  assert.equal(dias[2].relativa, '');
  // Hoy: al menos una hora de anticipación, en la cuadrícula de media hora, hasta media hora antes de cerrar.
  assert.equal(dias[0].horas[0], '11:30');
  assert.equal(dias[0].horas[dias[0].horas.length - 1], '19:30');
  assert.equal(dias[0].horas.length, 17);
  // Mañana: el día completo. Domingo: cierra a las 2:00 p. m.
  assert.equal(dias[1].horas[0], '07:00');
  assert.equal(dias[3].horas[dias[3].horas.length - 1], '13:30');
  // Antes de abrir, hoy empieza a la hora de apertura.
  assert.equal(C.diasDeCita(HORARIO_EJEMPLO, enCaracas('2026-12-10T05:30:00'), ZONA, REGLAS)[0].horas[0], '07:00');
});

test('diasDeCita: si ya no quedan horas hoy empieza mañana; salta días cerrados; cruza el año', () => {
  const tarde = C.diasDeCita(HORARIO_EJEMPLO, enCaracas('2026-12-10T19:00:00'), ZONA, REGLAS);
  assert.equal(tarde[0].fecha, '2026-12-11');
  assert.equal(tarde[0].corta, 'Mañana');
  assert.equal(tarde.length, 7);

  const sinDomingos = [null, ...HORARIO_EJEMPLO.slice(1)];
  const semana = C.diasDeCita(sinDomingos, enCaracas('2026-12-12T08:00:00'), ZONA, REGLAS); // sábado
  assert.ok(!semana.some((d) => d.dia === 0), 'el domingo cerrado no se ofrece');
  assert.equal(semana[1].fecha, '2026-12-14');
  assert.equal(semana[1].corta, 'Lun', 'el día siguiente cerrado no cuenta como «mañana»');

  const finDeAnio = C.diasDeCita(TIENDA.horario, enCaracas('2026-12-31T21:00:00'), ZONA, REGLAS);
  assert.equal(finDeAnio[0].fecha, '2027-01-01');
  assert.equal(finDeAnio[0].larga, 'viernes 1 de enero');
  assert.equal(finDeAnio[0].mes, 'ene');

  // A las 10:30 p. m. en Caracas ya es otro día en UTC: manda la fecha del local.
  const noche = C.diasDeCita(HORARIO_EJEMPLO, new Date(Date.UTC(2026, 11, 11, 2, 30)), ZONA, REGLAS);
  assert.equal(noche[0].fecha, '2026-12-11');
  assert.equal(noche[0].corta, 'Mañana');

  assert.deepEqual(C.diasDeCita(Array(7).fill(null), new Date(), ZONA, REGLAS), []);
  assert.deepEqual(C.diasDeCita(Array(7).fill({ abre: '20:00', cierra: '07:00' }), new Date(), ZONA, REGLAS), []);
});

test('franjaDe: mañana, tarde y noche', () => {
  assert.equal(C.franjaDe('07:00'), 'mañana');
  assert.equal(C.franjaDe('11:30'), 'mañana');
  assert.equal(C.franjaDe('12:00'), 'tarde');
  assert.equal(C.franjaDe('17:30'), 'tarde');
  assert.equal(C.franjaDe('18:00'), 'noche');
});

test('validarCita: pide motivo, día, equipo, detalle y nombre; la hora solo cuando ya hay día', () => {
  const dias = C.diasDeCita(HORARIO_EJEMPLO, enCaracas('2026-12-10T10:10:00'), ZONA, REGLAS);
  const vacia = C.validarCita({}, OPCIONES(dias));
  assert.equal(vacia.valido, false);
  assert.deepEqual(Object.keys(vacia.errores).sort(), ['detalle', 'equipo', 'fecha', 'motivo', 'nombre']);
  assert.equal(vacia.errores.detalle, 'Cuéntanos qué le pasa al equipo.');

  const sinHora = C.validarCita({ motivo: 'repuesto', fecha: '2026-12-11' }, OPCIONES(dias));
  assert.equal(sinHora.errores.hora, 'Elige la hora en que vienes.');
  assert.equal(sinHora.errores.detalle, 'Escribe qué repuesto buscas.');

  const pasada = C.validarCita({ fecha: '2026-12-10', hora: '08:00' }, OPCIONES(dias));
  assert.equal(pasada.errores.hora, 'Esa hora ya pasó. Elige otra.');
  const diaViejo = C.validarCita({ fecha: '2026-12-09', hora: '10:00' }, OPCIONES(dias));
  assert.equal(diaViejo.errores.fecha, 'Ese día ya no está disponible. Elige otro.');
  assert.ok(!('hora' in diaViejo.errores));
});

test('validarCita: rechaza motivo y equipo inventados y teléfono raro; limpia los textos', () => {
  const dias = C.diasDeCita(HORARIO_EJEMPLO, enCaracas('2026-12-10T10:10:00'), ZONA, REGLAS);
  const mala = C.validarCita({
    motivo: 'domicilio', fecha: '2026-12-11', hora: '10:00', equipo: 'Televisor', detalle: 'no prende', nombre: 'Ana', telefono: 'llámame',
  }, OPCIONES(dias));
  assert.deepEqual(Object.keys(mala.errores).sort(), ['equipo', 'motivo', 'telefono']);

  const buena = C.validarCita({
    motivo: 'reparacion', fecha: '2026-12-11', hora: '10:00', equipo: 'Lavadora',
    marca: '  Samsung\nWA13 ', detalle: ' no\tdesagua ', nombre: ' Ana  María ', telefono: '0414-123-4567',
  }, OPCIONES(dias));
  assert.equal(buena.valido, true, JSON.stringify(buena.errores));
  assert.deepEqual(buena.datos, {
    motivo: 'reparacion', fecha: '2026-12-11', hora: '10:00', equipo: 'Lavadora',
    marca: 'Samsung WA13', detalle: 'no desagua', nombre: 'Ana María', telefono: '0414-123-4567',
  });
  assert.equal(buena.dia.larga, 'viernes 11 de diciembre');
});

test('construirMensajeCita: cita legible con día, hora, motivo, equipo y datos', () => {
  const dias = C.diasDeCita(HORARIO_EJEMPLO, enCaracas('2026-12-10T10:10:00'), ZONA, REGLAS);
  const { datos, dia } = C.validarCita({
    motivo: 'reparacion', fecha: '2026-12-11', hora: '13:30', equipo: 'Lavadora',
    marca: 'Samsung WA13', detalle: 'no desagua', nombre: 'Ana', telefono: '0414-123-4567',
  }, OPCIONES(dias));
  assert.equal(C.construirMensajeCita({ tienda: TIENDA, datos, dia, codigo: 'CT-1012-0042', motivos: MOTIVOS }), [
    'Hola, Servitécnica J&A. Quiero agendar una cita en el local:',
    '',
    '*Cita CT-1012-0042*',
    '*Día:* viernes 11 de diciembre (mañana)',
    '*Hora:* 1:30 p. m.',
    '*Para:* reparar un equipo',
    '*Equipo:* Lavadora',
    '*Marca y modelo:* Samsung WA13',
    '*Qué le pasa:* no desagua',
    '*Nombre:* Ana',
    '*Teléfono:* 0414-123-4567',
    '',
    '¿Me confirman la cita, por favor? Gracias.',
  ].join('\n'));

  const repuesto = C.validarCita({
    motivo: 'repuesto', fecha: '2026-12-14', hora: '09:00', equipo: 'Aire acondicionado', detalle: 'capacitor doble', nombre: 'Luis',
  }, OPCIONES(dias));
  const mensaje = C.construirMensajeCita({ tienda: TIENDA, datos: repuesto.datos, dia: repuesto.dia, codigo: 'CT-1012-0001', motivos: MOTIVOS });
  assert.match(mensaje, /\*Día:\* lunes 14 de diciembre\n/);
  assert.match(mensaje, /\*Para:\* comprar un repuesto\n/);
  assert.match(mensaje, /\*Repuesto:\* capacitor doble\n/);
  assert.doesNotMatch(mensaje, /Marca y modelo|Teléfono/);
});

test('limpiarTexto: sin saltos ni controles y corta sin partir emojis', () => {
  assert.equal(C.limpiarTexto('  Hola\n\tmundo\u0007 ', 60), 'Hola mundo');
  assert.equal(C.limpiarTexto('🔧🔧🔧', 2), '🔧🔧');
  assert.equal(C.limpiarTexto(null, 10), '');
});

test('enlaceWhatsApp: codifica el texto (acentos, &, saltos) y valida el número', () => {
  const url = C.enlaceWhatsApp('+58 (412) 000-0000', 'Válvula & relé\n¿listo?');
  assert.equal(url, 'https://wa.me/584120000000?text=V%C3%A1lvula%20%26%20rel%C3%A9%0A%C2%BFlisto%3F');
  assert.equal(C.enlaceWhatsApp('584120000000'), 'https://wa.me/584120000000');
  assert.throws(() => C.enlaceWhatsApp('123', 'x'));
});

test('generarCodigo: usa la fecha del local (Caracas) y el prefijo de cita', () => {
  // 1 de enero 03:00 UTC = 31 de diciembre 23:00 en Caracas (UTC-4)
  const fecha = new Date(Date.UTC(2026, 0, 1, 3, 0));
  assert.equal(C.generarCodigo(fecha, ZONA, () => 0.0421), 'CT-3112-0421');
});

test('estadoHorario: abierto, antes de abrir, después de cerrar y días cerrados', () => {
  assert.equal(C.estadoHorario(HORARIO_EJEMPLO, enCaracas('2026-12-10T10:00:00'), ZONA).abierto, true);
  assert.match(C.estadoHorario(HORARIO_EJEMPLO, enCaracas('2026-12-10T10:00:00'), ZONA).texto, /cierra a las 8:00 p\. m\./);
  assert.match(C.estadoHorario(HORARIO_EJEMPLO, enCaracas('2026-12-10T06:30:00'), ZONA).texto, /abre hoy a las 7:00 a\. m\./);
  assert.match(C.estadoHorario(HORARIO_EJEMPLO, enCaracas('2026-12-10T20:00:00'), ZONA).texto, /abre mañana/);
  const soloLunes = [null, { abre: '08:00', cierra: '12:00' }, null, null, null, null, null];
  assert.match(C.estadoHorario(soloLunes, enCaracas('2026-12-10T10:00:00'), ZONA).texto, /abre el lunes a las 8:00 a\. m\./);
  assert.equal(C.estadoHorario(Array(7).fill(null), new Date(), ZONA).texto, 'Horario por confirmar');
});

test('resumirHorario y formatearHora: en español de Venezuela', () => {
  assert.deepEqual(C.resumirHorario(HORARIO_EJEMPLO).map((g) => `${g.etiqueta}: ${g.horas}`), [
    'Lunes a sábado: 7:00 a. m. – 8:00 p. m.',
    'Domingo: 7:00 a. m. – 2:00 p. m.',
  ]);
  assert.equal(C.formatearHora('00:30'), '12:30 a. m.');
  assert.equal(C.formatearHora('12:00'), '12:00 p. m.');
  assert.equal(C.formatearHora('21:30'), '9:30 p. m.');
});
