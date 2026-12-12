# Mini Market J&A · Web de la frutería

Web de una sola página con la identidad del manual v2 (verde mercado, naranja fruta, crema, Fraunces + DM Sans, toldo de rayas y sticker J&A). Tiene:

- **Portada** con el estado del local en vivo ("Abierto ahora · cierra a las 8:00 p. m.").
- **Cómo pedir** en tres pasos.
- **Tienda sin inventario**: 25 productos fijos (cambur, plátano, piña, coco, papa, cebolla, zanahoria, tomate, pimentón…), con cantidades por kilo, unidad o manojo y opciones como *verde / pintón / maduro*.
- **Pedido por WhatsApp**: el cliente llena nombre, entrega (retiro o delivery) y forma de pago; la web abre WhatsApp con el pedido ya escrito. No hay pagos en línea ni base de datos.
- **Visítanos**: dirección, referencia, horario, teléfono y botones de *Cómo llegar*, *Llamar* y *WhatsApp*.

## Cómo verla

- **En línea (GitHub Pages):** https://akthamghanam.github.io/clientes/mini-market-ja/
- **En tu computadora:** desde esta carpeta ejecuta `python3 -m http.server 8000` y abre `http://localhost:8000`.

`docs/` contiene capturas: `recorrido-escritorio.jpg`, `recorrido-movil.jpg` y `pedido-movil.jpg`.

## 1. Antes de publicar: pon tus datos reales

Todo se edita en **`js/config.js`** (no hace falta tocar nada más):

| Qué | Dónde en `config.js` |
|---|---|
| Número que recibe los pedidos | `whatsapp: '584120000000'` → 58 + el número sin el 0, solo dígitos |
| Número que se ve en la web | `telefono: '0412-000-0000'` |
| Teléfono fijo para "Llamar" (opcional) | `llamadas: ''` |
| Dirección y referencia | `direccion: { calle, sector, ciudad, referencia }` |
| Enlace de Google Maps | `mapa: ''` → en Google Maps: *Compartir → Copiar enlace* |
| Horario | `horario: [...]` (domingo primero, formato 24 h, `null` = cerrado) |
| Delivery | `delivery: { activo: true, nota: '...' }` |
| Formas de pago | `formasDePago: [...]` |
| Instagram | `instagram: ''` → usuario sin @ |
| **Quitar el aviso de "datos de ejemplo"** | `modoDemo: false` |

> Con `modoDemo: true` la web muestra una franja que dice que los datos son de ejemplo y no publica la ficha del negocio para Google. Cámbialo a `false` cuando todo sea real.

## 2. Productos y precios

Cada producto es una línea en `PRODUCTOS` dentro de `js/config.js`:

```js
{ id: 'platano', nombre: 'Plátano', categoria: 'frutas', unidad: 'unidad', opciones: MADUREZ, precio: null },
```

- **Precio del día** (`precio: null`): la tarjeta dice "por kilo / por unidad" y el total se confirma por WhatsApp. Es lo recomendado si los precios cambian seguido.
- **Precio fijo** (`precio: 25.5`): la tarjeta muestra `Bs. 25,50 el kilo` y el pedido calcula un total estimado.
- **Quitar un producto**: borra su línea. **Agregar uno**: copia una línea, cambia `id` y `nombre`, y pon su dibujo en `assets/productos/<id>.svg` (120 × 120).
- No cambies el `id` de un producto ya publicado: los pedidos guardados en el teléfono del cliente lo usan.

## 3. Publicarla

Ya se publica con GitHub Pages en la dirección de arriba. Para un dominio propio de la frutería, la opción más simple es **Netlify Drop**: entra a app.netlify.com/drop y arrastra la carpeta `mini-market-ja`. Cloudflare Pages también sirve (es un sitio estático).

Si cambias de dominio, actualiza en `index.html` la línea `og:image` con la dirección completa nueva (`https://tudominio.com/assets/og-imagen.jpg`) para que la vista previa salga bien al compartir el enlace por WhatsApp.

El archivo `_headers` aplica cabeceras de seguridad en Netlify y Cloudflare Pages. En GitHub Pages la misma política va en la etiqueta `Content-Security-Policy` de `index.html`.

## 4. Pruebas

La página también abre con doble clic en `index.html`, pero así algunas fuentes no se precargan; mejor usar el servidor local de arriba.

Pruebas de la lógica del pedido (Node 18 o superior):

```bash
node --test tests/*.test.js
```

## Estructura

```
index.html              Página
css/estilos.css         Estilos (colores y tipografías del manual)
js/config.js            ← DATOS DE LA TIENDA Y PRODUCTOS
js/pedido.js            Lógica del pedido (cantidades, validación, mensaje, horario)
js/app.js               Interacción de la página
assets/logos/           Logos del manual (SVG)
assets/productos/       Ilustraciones de cada producto (SVG)
assets/img/             Fachada, bolsa y stickers (WebP)
assets/fuentes/         Fraunces (Soft) y DM Sans, alojadas en la propia web
herramientas/           Script que genera las ilustraciones de productos
tests/                  Pruebas automáticas
docs/                   Capturas de escritorio, móvil y del pedido
```

## Cómo funciona por dentro

- **Sin servidor ni base de datos**: el pedido se guarda solo en el navegador del cliente (por si cierra la pestaña) y viaja por WhatsApp.
- **Validación**: nombre obligatorio, dirección obligatoria si pide delivery, forma de pago de la lista, teléfono opcional con formato válido.
- **Cada pedido lleva un código** (p. ej. `MM-1112-4821`, día y mes + número) para ubicarlo en el chat.
- **Horario en hora de Venezuela** (`America/Caracas`), aunque el cliente esté en otro país.
- **Accesible**: navegable con teclado, textos para lectores de pantalla y contraste revisado con axe (WCAG 2.2 AA, 0 errores).
