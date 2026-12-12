/* =====================================================================
   MINI MARKET J&A — DATOS DE LA TIENDA
   ---------------------------------------------------------------------
   Este es el único archivo que hace falta editar para cambiar el
   teléfono, la dirección, el horario, las formas de pago y la lista
   de productos. Guarda el archivo y recarga la página.
   ===================================================================== */
(function (raiz) {
  'use strict';

  const TIENDA = {
    // Mientras sea true, la web muestra un aviso de "datos de ejemplo".
    // Cuando pongas tus datos reales, cámbialo a false.
    modoDemo: true,

    nombre: 'Mini Market J&A',
    descriptor: 'Frutería y víveres',

    // WhatsApp que recibe los pedidos: 58 + el número sin el 0 inicial, solo dígitos.
    // Ejemplo: 0412-123-4567  →  '584121234567'
    whatsapp: '584120000000',
    // Cómo se ve el número en la web.
    telefono: '0412-000-0000',
    // Número para el botón "Llamar", solo si es distinto al de WhatsApp (ej. un fijo).
    // Mismo formato: '582410000000'. Vacío = se llama al número de WhatsApp.
    llamadas: '',

    direccion: {
      calle: 'Av. Principal, local 3',
      sector: 'Sector Centro',
      ciudad: 'Tu ciudad, estado',
      referencia: 'Frente a la plaza, al lado de la panadería',
    },
    // Pega aquí el enlace de Google Maps de la tienda (Compartir → Copiar enlace).
    // Si lo dejas vacío, el botón "Cómo llegar" busca la dirección de arriba.
    mapa: '',

    zonaHoraria: 'America/Caracas',
    // Formato 24 horas. null = cerrado ese día.
    horario: [
      { abre: '07:00', cierra: '14:00' }, // domingo
      { abre: '07:00', cierra: '20:00' }, // lunes
      { abre: '07:00', cierra: '20:00' }, // martes
      { abre: '07:00', cierra: '20:00' }, // miércoles
      { abre: '07:00', cierra: '20:00' }, // jueves
      { abre: '07:00', cierra: '20:00' }, // viernes
      { abre: '07:00', cierra: '20:00' }, // sábado
    ],

    delivery: {
      activo: true,
      nota: 'Llevamos pedidos a zonas cercanas. El costo depende de la zona y te lo decimos por WhatsApp.',
    },

    formasDePago: ['Pago móvil', 'Efectivo en bolívares', 'Efectivo en divisas', 'Punto de venta', 'Transferencia'],

    // Moneda de los precios (solo se usa si pones precios a los productos).
    moneda: 'Bs.',

    // Usuario de Instagram sin @ (ej. 'minimarketja'). Vacío = no se muestra.
    instagram: '',
  };

  // Cómo se vende cada producto. "paso" es cuánto sube o baja cada toque de + / −.
  const UNIDADES = {
    kg: { singular: 'kg', plural: 'kg', por: 'por kilo', etiqueta: 'el kilo', paso: 0.5, minimo: 0.5 },
    unidad: { singular: 'unidad', plural: 'unidades', por: 'por unidad', etiqueta: 'la unidad', paso: 1, minimo: 1 },
    cabeza: { singular: 'cabeza', plural: 'cabezas', por: 'por cabeza', etiqueta: 'la cabeza', paso: 1, minimo: 1 },
    manojo: { singular: 'manojo', plural: 'manojos', por: 'por manojo', etiqueta: 'el manojo', paso: 1, minimo: 1 },
  };

  const CATEGORIAS = [
    { id: 'frutas', nombre: 'Frutas' },
    { id: 'hortalizas', nombre: 'Hortalizas' },
    { id: 'tuberculos', nombre: 'Tubérculos', nota: 'Lo de siempre para el sancocho.' },
    { id: 'alinos', nombre: 'Aliños' },
  ];

  const MADUREZ = ['Verde', 'Pintón', 'Maduro'];

  /*
   * PRODUCTOS
   * - id: sin espacios ni acentos. No lo cambies después de publicar
   *   (los pedidos guardados en el teléfono del cliente lo usan).
   * - precio: déjalo en null para mostrar "precio del día" y confirmar el total por WhatsApp.
   *   Si pones un número (ej. 25.5), se muestra el precio y se calcula un total estimado.
   * - opciones: variantes que el cliente puede elegir (madurez, tamaño…).
   * - alias: otras palabras con las que alguien podría buscarlo.
   */
  const PRODUCTOS = [
    // Frutas
    { id: 'cambur', nombre: 'Cambur', categoria: 'frutas', unidad: 'kg', opciones: MADUREZ, alias: ['banano', 'banana'], precio: null },
    { id: 'platano', nombre: 'Plátano', categoria: 'frutas', unidad: 'unidad', opciones: MADUREZ, precio: null },
    { id: 'pina', nombre: 'Piña', categoria: 'frutas', unidad: 'unidad', precio: null },
    { id: 'coco', nombre: 'Coco', categoria: 'frutas', unidad: 'unidad', precio: null },
    { id: 'naranja', nombre: 'Naranja', categoria: 'frutas', unidad: 'kg', alias: ['jugo'], precio: null },
    { id: 'limon', nombre: 'Limón', categoria: 'frutas', unidad: 'kg', paso: 0.25, minimo: 0.25, precio: null },
    { id: 'lechosa', nombre: 'Lechosa', categoria: 'frutas', unidad: 'unidad', opciones: ['Pintona', 'Madura'], alias: ['papaya'], precio: null },
    { id: 'patilla', nombre: 'Patilla', categoria: 'frutas', unidad: 'unidad', opciones: ['Entera', 'Media'], alias: ['sandia'], precio: null },
    { id: 'aguacate', nombre: 'Aguacate', categoria: 'frutas', unidad: 'unidad', opciones: ['Para hoy', 'Para mañana'], alias: ['palta'], precio: null },

    // Hortalizas
    { id: 'tomate', nombre: 'Tomate', categoria: 'hortalizas', unidad: 'kg', opciones: ['Maduro', 'Pintón'], precio: null },
    { id: 'cebolla', nombre: 'Cebolla', categoria: 'hortalizas', unidad: 'kg', precio: null },
    { id: 'pimenton', nombre: 'Pimentón', categoria: 'hortalizas', unidad: 'kg', alias: ['pimiento'], precio: null },
    { id: 'zanahoria', nombre: 'Zanahoria', categoria: 'hortalizas', unidad: 'kg', precio: null },
    { id: 'pepino', nombre: 'Pepino', categoria: 'hortalizas', unidad: 'unidad', precio: null },
    { id: 'repollo', nombre: 'Repollo', categoria: 'hortalizas', unidad: 'unidad', opciones: ['Entero', 'Medio'], alias: ['col'], precio: null },
    { id: 'remolacha', nombre: 'Remolacha', categoria: 'hortalizas', unidad: 'kg', precio: null },

    // Tubérculos
    { id: 'papa', nombre: 'Papa', categoria: 'tuberculos', unidad: 'kg', alias: ['patata'], precio: null },
    { id: 'yuca', nombre: 'Yuca', categoria: 'tuberculos', unidad: 'kg', precio: null },
    { id: 'ocumo', nombre: 'Ocumo', categoria: 'tuberculos', unidad: 'kg', precio: null },
    { id: 'auyama', nombre: 'Auyama', categoria: 'tuberculos', unidad: 'kg', alias: ['calabaza', 'ahuyama'], precio: null },
    { id: 'batata', nombre: 'Batata', categoria: 'tuberculos', unidad: 'kg', alias: ['camote'], precio: null },

    // Aliños
    { id: 'ajo', nombre: 'Ajo', categoria: 'alinos', unidad: 'cabeza', precio: null },
    { id: 'cilantro', nombre: 'Cilantro', categoria: 'alinos', unidad: 'manojo', precio: null },
    { id: 'cebollin', nombre: 'Cebollín', categoria: 'alinos', unidad: 'manojo', alias: ['cebollino'], precio: null },
    { id: 'aji-dulce', nombre: 'Ají dulce', categoria: 'alinos', unidad: 'kg', paso: 0.25, minimo: 0.25, precio: null },
  ];

  const datos = Object.freeze({ TIENDA, UNIDADES, CATEGORIAS, PRODUCTOS });
  if (typeof module === 'object' && module.exports) module.exports = datos;
  else raiz.MiniMarket = datos;
})(typeof self !== 'undefined' ? self : this);
