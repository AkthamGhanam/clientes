# Mini Market J&A · Web de la frutería

Web de una sola página para **Mini Market J&A**, frutería en Paraparal, Los Guayos (Valencia, Carabobo). Usa la identidad del manual v2: verde mercado, naranja fruta, crema, Fraunces + DM Sans, el toldo de rayas y el sticker J&A. Tiene:

- **Portada** con fotos reales del local, el estado en vivo ("Abierto ahora · cierra a las 10:00 p. m.") y la nota de Google.
- **Cómo pedir** en tres pasos.
- **Tienda sin inventario**: 27 productos fijos (cambur, plátano, piña, coco, papa, cebolla, zanahoria, tomate, pimentón…), con cantidades por kilo, unidad o manojo y opciones como *verde / pintón / maduro*. Los que aparecen en las fotos del local muestran su foto real; el resto, su ilustración.
- **Pedido por WhatsApp**: el cliente llena nombre, entrega (retiro o delivery) y forma de pago; la web abre WhatsApp con el pedido ya escrito. No hay pagos en línea ni base de datos.
- **Así se ve el mercado**: galería con seis fotos del local.
- **Visítanos**: dirección, código plus, horario y teléfono; botones de *Cómo llegar*, *Llamar* y *WhatsApp*, y el mapa de Google, que solo se carga si el cliente lo abre.

## Cómo verla

- **En línea (GitHub Pages):** https://akthamghanam.github.io/clientes/mini-market-ja/
- **En tu computadora:** desde esta carpeta ejecuta `python3 -m http.server 8000` y abre `http://localhost:8000`.

`docs/` contiene capturas: `recorrido-escritorio.jpg`, `recorrido-movil.jpg` y `pedido-movil.jpg`.

## De dónde salen los datos

Los datos y las fotos vienen de la **ficha de Google del negocio** (Google Maps, diciembre de 2026):

| Dato | Valor |
|---|---|
| Dirección | Sector Paraparal, Los Guayos, Valencia, Carabobo 2011 · código plus 53CR+RW |
| Teléfono / WhatsApp | 0414-045-9516 |
| Horario | Todos los días, 7:00 a. m. a 10:00 p. m. |
| Reseñas | 5,0 (3 reseñas) |
| Fotos | Las 10 que subió la cuenta de Mini Market J&A (abril a agosto de 2024) |

**Por confirmar con el dueño** (no aparecen en la ficha): que el 0414-045-9516 tenga WhatsApp, si hacen delivery y a qué zonas, las formas de pago y el Instagram. Están en `js/config.js` con valores razonables.

El sitio web que figura en la ficha de Google (aaaaaaaaaaabel.github.io) da error 404. Conviene cambiarlo en la ficha por la dirección de esta página.

## 1. Cambiar datos

Todo se edita en **`js/config.js`**:

| Qué | Dónde en `config.js` |
|---|---|
| Número que recibe los pedidos | `whatsapp: '584140459516'` → 58 + el número sin el 0, solo dígitos |
| Número que se ve en la web | `telefono: '0414-045-9516'` |
| Teléfono fijo para "Llamar" (opcional) | `llamadas: ''` |
| Dirección | `direccion: { calle, sector, ciudad, codigoPostal, referencia, plusCode }` |
| Punto en el mapa | `coordenadas: { lat, lng }` |
| Enlace de la ficha de Google Maps | `mapa: 'https://maps.google.com/?cid=…'` |
| Nota de Google | `resenas: { nota: 5, total: 3 }` (vacío `{}` = no se muestra) |
| Horario | `horario: [...]` (domingo primero, formato 24 h, `null` = cerrado) |
| Delivery | `delivery: { activo: true, nota: '...' }` |
| Formas de pago | `formasDePago: [...]` |
| Instagram | `instagram: ''` → usuario sin @ |

> **Si cambias el teléfono, la dirección o el horario**, cámbialos también en `index.html`. Están escritos en el HTML, y en la ficha para Google (`<script type="application/ld+json">`), para que Google los lea sin ejecutar JavaScript. `node --test tests/*.test.js` avisa si `index.html` y `config.js` no coinciden.

## 2. Productos y precios

Cada producto es una línea en `PRODUCTOS` dentro de `js/config.js`:

```js
{ id: 'platano', nombre: 'Plátano', categoria: 'frutas', unidad: 'unidad', opciones: MADUREZ, foto: true, precio: null },
```

- **Precio del día** (`precio: null`): la tarjeta dice "por kilo / por unidad" y el total se confirma por WhatsApp. Es lo recomendado si los precios cambian seguido.
- **Precio fijo** (`precio: 25.5`): la tarjeta muestra `Bs. 25,50 el kilo` y el pedido calcula un total estimado.
- **Imagen**: con `foto: true` usa `assets/fotos/productos/<id>-240.webp` y `-480.webp` (recortes 4:3 de las fotos del local). Sin `foto`, usa la ilustración `assets/productos/<id>.svg` (120 × 120).
- **Quitar un producto**: borra su línea. **Agregar uno**: copia una línea, cambia `id` y `nombre`, y pon su foto o su dibujo.
- No cambies el `id` de un producto ya publicado: los pedidos guardados en el teléfono del cliente lo usan.

## 3. Fotos

`herramientas/preparar_fotos.py` genera todas las fotos de la web (AVIF y WebP en varios tamaños) a partir de las originales de la ficha de Google, que no se guardan en el repositorio. El script tiene la tabla de recortes de cada producto. Además:
- desenfoca los carteles de precio escritos a mano en 2024, para que nadie los tome por precios de hoy;
- desenfoca a una persona que sale al fondo del exhibidor.

Una foto donde salen clientes (la del aguacate) no se usa.

```bash
python3 herramientas/preparar_fotos.py RUTA_A_LAS_FOTOS_ORIGINALES
```

Para fotos nuevas, lo mejor es pedirle al dueño fotos propias del local (de día, sin personas) y agregarlas a la tabla del script.

## 4. Publicarla y SEO

Ya se publica con GitHub Pages en la dirección de arriba. Lo que tiene para buscadores:

- Título y descripción con la zona ("Frutería en Los Guayos, Valencia"), un solo `h1`, dirección canónica y vista previa para WhatsApp y Facebook (`og:image` de 1200 × 630 con foto real).
- Ficha `GroceryStore` en JSON-LD con dirección, coordenadas, mapa, teléfono y horario (sin la nota de Google: Google no acepta reseñas propias en la web del negocio).
- `sitemap.xml` con la página y sus fotos, y `manifest.webmanifest` para instalarla en el teléfono.

Pendiente fuera del código:
1. En **Google Search Console**, agregar la propiedad `https://akthamghanam.github.io/clientes/mini-market-ja/` y enviar el `sitemap.xml`. En GitHub Pages de proyecto no se puede poner `robots.txt` en la raíz del dominio; el sitemap se envía a mano.
2. En la **ficha de Google del negocio**, poner como sitio web la dirección de esta página.

Para un dominio propio, la opción más simple es **Netlify Drop**: entra a app.netlify.com/drop y arrastra la carpeta `mini-market-ja`. Cloudflare Pages también sirve. Si cambias de dominio, actualiza en `index.html` las direcciones completas (`canonical`, `og:url`, `og:image`, `twitter:image` y el JSON-LD), `web` en `config.js` y `sitemap.xml`.

El archivo `_headers` aplica cabeceras de seguridad en Netlify y Cloudflare Pages. En GitHub Pages la misma política va en la etiqueta `Content-Security-Policy` de `index.html`: solo deja cargar archivos de la propia web y, para el mapa, un marco de `www.google.com`.

## 5. Animaciones

Usan solo `transform` y `opacity`, así que no mueven el resto de la página:
- **Portada:** la foto se destapa, cae la foto pequeña, el sticker se estampa, el cartel de precio queda colgando y meciéndose, y el toldo se despliega.
- **Al bajar por la página:** las secciones y tarjetas aparecen en cascada.
- **Al agregar un producto:** su foto vuela hasta la bolsa del pedido, el contador salta y la tarjeta recibe el sticker J&A.
- **Pedido, avisos y barra del pedido:** el pedido entra y sale deslizándose (también con Escape); los avisos y la barra entran y salen con su propia animación.

Si el teléfono o la computadora tienen activado **reducir movimiento**, todo esto se apaga y la página se muestra quieta.

## 6. Pruebas

```bash
node --test tests/*.test.js
```

- `tests/pedido.test.js`: lógica del pedido (cantidades, validación, mensaje, horario, búsqueda) y datos de la tienda.
- `tests/sitio.test.js`: que la ficha para Google y el HTML coincidan con `config.js`, que existan todas las imágenes y archivos que pide la página, y que el manifiesto y el sitemap sean válidos.

Medido con Lighthouse 12, con compresión como en GitHub Pages:
- **Móvil:** rendimiento 98, accesibilidad 100, buenas prácticas 100, SEO 100.
- **Escritorio:** 100 en las cuatro.

axe (WCAG 2.2 AA) no encuentra errores.

## Estructura

```
index.html              Página (con dirección, horario y ficha para Google escritos)
css/estilos.css         Estilos y animaciones
js/config.js            ← DATOS DE LA TIENDA Y PRODUCTOS
js/pedido.js            Lógica del pedido (cantidades, validación, mensaje, horario)
js/app.js               Interacción de la página
assets/fotos/           Fotos reales del local (AVIF y WebP) y recortes de productos
assets/logos/           Logos del manual (SVG)
assets/productos/       Ilustraciones de productos sin foto (SVG)
assets/img/             Bolsa y stickers del manual (WebP)
assets/fuentes/         Fraunces (Soft) y DM Sans, alojadas en la propia web
manifest.webmanifest    Datos para instalarla en el teléfono
sitemap.xml             Mapa del sitio para Google
herramientas/           Scripts de las fotos y de las ilustraciones
tests/                  Pruebas automáticas
docs/                   Capturas de escritorio, móvil y del pedido
```

## Cómo funciona por dentro

- **Sin servidor ni base de datos**: el pedido se guarda solo en el navegador del cliente (por si cierra la pestaña) y viaja por WhatsApp.
- **Validación**: nombre obligatorio, dirección obligatoria si pide delivery, forma de pago de la lista, teléfono opcional con formato válido.
- **Cada pedido lleva un código** (p. ej. `MM-1112-4821`, día y mes + número) para ubicarlo en el chat.
- **Horario en hora de Venezuela** (`America/Caracas`), aunque el cliente esté en otro país.
- **Accesible**: navegable con teclado, textos para lectores de pantalla y contraste revisado.
