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
    modoDemo: false,

    nombre: 'Mini Market J&A',
    descriptor: 'Frutería y víveres',
    // Dirección pública de la web (para Google y para compartir el enlace).
    web: 'https://akthamghanam.github.io/clientes/mini-market-ja/',

    // WhatsApp que recibe los pedidos: 58 + el número sin el 0 inicial, solo dígitos.
    // Ejemplo: 0414-123-4567  →  '584141234567'
    whatsapp: '584140459516',
    // Cómo se ve el número en la web.
    telefono: '0414-045-9516',
    // Número para el botón "Llamar", solo si es distinto al de WhatsApp (ej. un fijo).
    // Mismo formato: '582410000000'. Vacío = se llama al número de WhatsApp.
    llamadas: '',

    // Datos de la ficha de Google del negocio (diciembre 2026).
    direccion: {
      calle: 'Sector Paraparal',
      sector: 'Los Guayos',
      ciudad: 'Valencia, Carabobo',
      codigoPostal: '2011',
      referencia: '',
      // Código plus de Google: sirve para encontrar el local aunque la calle no tenga nombre.
      plusCode: '53CR+RW Los Guayos',
    },
    coordenadas: { lat: 10.1720634, lng: -67.9076892 },
    // Enlace de la ficha en Google Maps (abre el local, sus fotos y reseñas).
    mapa: 'https://maps.google.com/?cid=13026085601124231150',

    // Reseñas de Google. Actualízalo de vez en cuando; vacío ({}) = no se muestra.
    resenas: { nota: 5, total: 3 },

    zonaHoraria: 'America/Caracas',
    // Formato 24 horas. null = cerrado ese día.
    horario: [
      { abre: '07:00', cierra: '22:00' }, // domingo
      { abre: '07:00', cierra: '22:00' }, // lunes
      { abre: '07:00', cierra: '22:00' }, // martes
      { abre: '07:00', cierra: '22:00' }, // miércoles
      { abre: '07:00', cierra: '22:00' }, // jueves
      { abre: '07:00', cierra: '22:00' }, // viernes
      { abre: '07:00', cierra: '22:00' }, // sábado
    ],

    delivery: {
      activo: true,
      nota: 'Llevamos pedidos a zonas cercanas de Los Guayos. El costo depende de la zona y te lo decimos por WhatsApp.',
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
   * - foto: true si hay foto real del local en assets/fotos/productos/<id>-480.webp
   *   (la prepara herramientas/preparar_fotos.py). Sin foto se usa la ilustración.
   */
  const PRODUCTOS = [
    // Frutas
    { id: 'cambur', nombre: 'Cambur', categoria: 'frutas', unidad: 'kg', opciones: MADUREZ, alias: ['banano', 'banana'], precio: null },
    { id: 'platano', nombre: 'Plátano', categoria: 'frutas', unidad: 'unidad', opciones: MADUREZ, foto: true, precio: null },
    { id: 'pina', nombre: 'Piña', categoria: 'frutas', unidad: 'unidad', precio: null },
    { id: 'coco', nombre: 'Coco', categoria: 'frutas', unidad: 'unidad', foto: true, precio: null },
    { id: 'naranja', nombre: 'Naranja', categoria: 'frutas', unidad: 'kg', alias: ['jugo'], foto: true, precio: null },
    { id: 'limon', nombre: 'Limón', categoria: 'frutas', unidad: 'kg', paso: 0.25, minimo: 0.25, precio: null },
    { id: 'lechosa', nombre: 'Lechosa', categoria: 'frutas', unidad: 'unidad', opciones: ['Pintona', 'Madura'], alias: ['papaya'], foto: true, precio: null },
    { id: 'patilla', nombre: 'Patilla', categoria: 'frutas', unidad: 'unidad', opciones: ['Entera', 'Media'], alias: ['sandia'], foto: true, precio: null },
    { id: 'aguacate', nombre: 'Aguacate', categoria: 'frutas', unidad: 'unidad', opciones: ['Para hoy', 'Para mañana'], alias: ['palta'], precio: null },

    // Hortalizas
    { id: 'tomate', nombre: 'Tomate', categoria: 'hortalizas', unidad: 'kg', opciones: ['Maduro', 'Pintón'], foto: true, precio: null },
    { id: 'cebolla', nombre: 'Cebolla', categoria: 'hortalizas', unidad: 'kg', foto: true, precio: null },
    { id: 'pimenton', nombre: 'Pimentón', categoria: 'hortalizas', unidad: 'kg', alias: ['pimiento'], foto: true, precio: null },
    { id: 'zanahoria', nombre: 'Zanahoria', categoria: 'hortalizas', unidad: 'kg', precio: null },
    { id: 'pepino', nombre: 'Pepino', categoria: 'hortalizas', unidad: 'unidad', precio: null },
    { id: 'repollo', nombre: 'Repollo', categoria: 'hortalizas', unidad: 'unidad', opciones: ['Entero', 'Medio'], alias: ['col'], precio: null },
    { id: 'lechuga', nombre: 'Lechuga', categoria: 'hortalizas', unidad: 'unidad', alias: ['ensalada'], foto: true, precio: null },
    { id: 'remolacha', nombre: 'Remolacha', categoria: 'hortalizas', unidad: 'kg', precio: null },

    // Tubérculos
    { id: 'papa', nombre: 'Papa', categoria: 'tuberculos', unidad: 'kg', alias: ['patata'], precio: null },
    { id: 'yuca', nombre: 'Yuca', categoria: 'tuberculos', unidad: 'kg', alias: ['mandioca'], foto: true, precio: null },
    { id: 'name', nombre: 'Ñame', categoria: 'tuberculos', unidad: 'kg', foto: true, precio: null },
    { id: 'ocumo', nombre: 'Ocumo', categoria: 'tuberculos', unidad: 'kg', precio: null },
    { id: 'auyama', nombre: 'Auyama', categoria: 'tuberculos', unidad: 'kg', alias: ['calabaza', 'ahuyama'], foto: true, precio: null },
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
