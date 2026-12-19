# Rediseño de la página de inicio · Bohorques & Asociados

Página de inicio nueva para **asesoriajuridicabohorques.com**. Usa todos los datos del sitio actual (servicios, abogado, credenciales, testimonios, ubicaciones, contacto) y la reorganiza como un recorrido de venta: el visitante llega con un problema, la página le muestra que lo entiende, le da razones para confiar y lo lleva a escribir por WhatsApp.

HTML, CSS y JavaScript sin dependencias. Si el JavaScript falla o está desactivado, la página sigue funcionando: todo el contenido es visible y los enlaces de WhatsApp y teléfono sirven.

---

## Cómo verla

- **En línea (GitHub Pages):** https://akthamghanam.github.io/clientes/bohorques-asociados/
- **Archivo único para enviar:** ejecuta `python3 tools/build_preview.py` y se genera `vista-previa.html`, con todo incluido (estilos, fuentes, imágenes y scripts). No se guarda en el repositorio porque se regenera.
- **En tu computadora:** desde esta carpeta ejecuta

```bash
python3 -m http.server 8080
```

  y abre `http://localhost:8080`.

`docs/` contiene capturas: `antes-despues.jpg`, `recorrido-escritorio.jpg` y `recorrido-movil.jpg`.

## Estructura

```
index.html                 Página de inicio (contenido, SEO y datos estructurados)
assets/css/styles.css      Diseño, animaciones y versión móvil
assets/js/main.js          Interacciones, embudo, formulario y analítica
assets/fonts/              Playfair Display y Manrope (woff2, alojadas en el propio sitio)
assets/img/                Imágenes optimizadas en WebP con nombres descriptivos, favicons e imagen para redes
tools/build_preview.py     Regenera vista-previa.html después de cualquier cambio
docs/                      Capturas antes/después y recorridos completos
```

---

## El recorrido de venta, sección por sección

| # | Sección | Qué logra |
|---|---------|-----------|
| 1 | **Portada** | Promesa clara en 3 segundos: "Abogados en Valencia que te defienden desde el primer minuto". Foto del abogado, INPREABOGADO visible, +15 años. Indicador en vivo de abierto o cerrado según la hora de Caracas. Dos acciones: WhatsApp y llamada. |
| 2 | **"¿Qué estás enfrentando hoy?"** | El visitante elige su situación (detención, citación, estafa, riesgo empresarial, constituir empresa, contrato) y recibe qué hacer ahora mismo, con un botón de WhatsApp que **ya trae el mensaje escrito para su caso**. Es el centro del embudo. |
| 3 | **"En derecho penal, el tiempo no es neutral"** | Reloj de 48 horas que avanza al bajar (art. 44 de la Constitución). Crea urgencia con información real, no con presión. |
| 4 | **Servicios** | Penal, mercantil y corporativo con enlaces a cada subservicio del sitio actual. |
| 5 | **Por qué elegirnos** | Seis objeciones respondidas: trato directo, rapidez, estrategia a medida, confidencialidad, experiencia, cobertura nacional. |
| 6 | **Cifras** | +15 años, 85 % de casos resueltos, 6 regiones, 3 posgrados. Contadores animados y aviso legal de que los resultados pasados no garantizan los futuros. |
| 7 | **Cómo trabajamos** | Cuatro pasos claros para quitarle miedo a dar el primer paso. |
| 8 | **El abogado** | Dr. Daniel Bohorques: formación con fechas, misión, video y redes. Autoridad y cercanía. |
| 9 | **Testimonios** | Carrusel con las 4 reseñas del sitio, con iniciales en lugar de fotos de banco, y enlace a Google Maps. |
| 10 | **Cobertura** | Mapa de Venezuela animado con rutas desde Valencia y enlaces a las páginas de cada ciudad (bueno para el SEO local). |
| 11 | **Preguntas frecuentes** | Siete dudas resueltas: costo de la primera consulta, confidencialidad, horario, etc. |
| 12 | **Guías legales** | Las tres guías más consultadas del blog. Captan visitas desde Google y demuestran conocimiento. |
| 13 | **Formulario en 3 pasos** | Área, qué pasó y urgencia, y por último nombre y teléfono. Un paso a la vez cuesta menos que un formulario largo. Al terminar ofrece seguir por WhatsApp con el resumen escrito. |

**Siempre a mano:** botón flotante de WhatsApp en escritorio, barra inferior con WhatsApp y llamada en móvil (aparece después de la portada y se oculta al llegar al formulario) y una invitación discreta que aparece una sola vez por visita, a los 25 segundos o al pasar la mitad de la página.

**Textos:** todo en "tú", frases cortas, sin tecnicismos innecesarios, enfocados en lo que le preocupa al cliente (libertad, patrimonio, empresa) y no en el despacho.

---

## SEO implementado

- **Título** (55 caracteres) y **descripción** (155) con las búsquedas principales: *abogados en Valencia*, *defensa penal*, *derecho mercantil y corporativo*, *Venezuela*.
- **URL canónica**, idioma `es-VE`, Open Graph y Twitter Card con imagen propia de 1200×630.
- **Datos estructurados JSON-LD:** `LegalService` (dirección, coordenadas, horario, teléfono, zonas atendidas y catálogo de servicios), `Person` (abogado con INPREABOGADO y títulos), `WebSite`, `WebPage`, `BreadcrumbList` y `FAQPage`. El texto de las preguntas frecuentes es **idéntico** al visible, como exige Google.
- **Un solo H1**, títulos en orden sin saltos y textos alternativos descriptivos en todas las imágenes.
- **Enlaces internos** a todas las páginas de servicios, ubicaciones, guías y perfil del abogado que ya existen en el sitio.
- **Velocidad:** fuentes e imágenes del propio sitio, carga previa de la foto principal, imágenes con ancho y alto declarados (no saltan al cargar) e imágenes de fondo diferidas.
- **Accesibilidad** (WCAG 2.2 AA): navegación por teclado, enlace para saltar al contenido, contraste verificado y animaciones reducidas si el usuario lo pide en su sistema.

### Antes y después (medido en local)

| | Sitio actual | Rediseño |
|---|---|---|
| Peticiones | 119 | 16–17 |
| Peso | ~2,3 MB (estimación baja) | ~0,5 MB con todas las imágenes |
| Saltos de diseño (CLS) | — | 0,005 |
| Errores de accesibilidad (axe-core) | — | 0 en escritorio y móvil |
| Pruebas automáticas | — | 26 de 26 superadas |

---

## Auditoría del sitio actual (lo que se corrigió)

1. **Dos meta descripciones** y un `meta title` que dice "Home".
2. El zoom está bloqueado en móvil (`user-scalable=no`): es un problema de accesibilidad.
3. **Teléfono mal escrito** (`+5804123622495`) y los enlaces de teléfono del pie apuntan a `#`: no se puede llamar con un toque.
4. Muchos títulos H3, H4 y H5 vacíos, y el nombre del sitio marcado como H3.
5. **Ninguna imagen tiene texto alternativo.**
6. Enlace roto: `http://Abogado%20Penalista%20en%20Maracay`.
7. Las imágenes de las tarjetas de servicios llevan a la portada y hay cajas que apuntan a `#`.
8. Color del navegador cian (`#1bb0ce`), ajeno a la marca.
9. Restos de WooCommerce ("Shopping Basket") sin tienda.
10. Fotos de testimonios tomadas de bancos de imágenes o del tema.
11. Idioma de redes `es_ES` (España) en lugar de Venezuela, y formulario en inglés (`en_US`).
12. Mezcla de "tú" y "usted", y errores de escritura ("Esta dirigida", "traves", "Guias").
13. **Dos correos distintos** (hola@ y Gmail), lo que confunde a Google sobre los datos del negocio.

---

## Instalación en WordPress

El sitio actual usa WordPress con Elementor y el tema Phlox. Hay tres opciones, de la más limpia a la más rápida:

1. **Plantilla de página en un tema hijo (recomendada).** Copia `index.html` como `page-inicio.php` (o como plantilla con nombre), sube `assets/` al tema hijo y ajusta las rutas con `get_stylesheet_directory_uri()`. Luego asígnala a la página de inicio.
2. **Elementor Canvas + widget HTML.** Crea la página con la plantilla "Elementor Canvas", pega el `<body>` en un widget HTML y carga el CSS y el JS desde el tema hijo o con un plugin de código.
3. **Estático.** Sube `index.html` y `assets/` a la raíz del servidor y deja WordPress para el resto de las páginas (requiere ajustar las reglas del servidor para la portada).

**Puntos a cuidar al instalar:**

- **Copia en GitHub Pages:** es una vista previa. La URL canónica apunta al dominio real, así Google le atribuye el contenido a asesoriajuridicabohorques.com y no a la copia. Desde github.io el formulario no se envía al Contact Form 7, solo ofrece WhatsApp.

- **Rutas:** la imagen para redes usa la URL absoluta `https://asesoriajuridicabohorques.com/assets/img/og-bohorques-asociados.jpg`. Si `assets/` queda en otra ruta, actualízala en el `<head>`.
- **Yoast SEO:** desactiva sus datos estructurados en la portada o intégralos con los de esta página, para no publicar dos `LegalService` distintos.
- **Formulario:** el envío usa Contact Form 7 (formulario 402) y **solo se activa en el dominio real**. Campos: `Howtoassitsyou`, `Yourname` y `Phonenumber`, con un máximo de 400 caracteres. Si hay reCAPTCHA o Akismet activos, puede hacer falta un token adicional. Si el envío falla, la página le dice al cliente con honestidad que no se envió y le ofrece WhatsApp con el resumen ya escrito.
- **Seguridad:** configura las cabeceras CSP y HSTS en el servidor, no con etiquetas meta, para no romper Google Analytics.

### Analítica (Google Analytics 4)

Si existe `gtag`, los eventos van ahí; si no, se envían a `dataLayer` (Google Tag Manager):

`whatsapp_click`, `call_click`, `cta_click`, `email_click`, `video_click` (todos con `placement`, para saber qué botón convierte), `triage_select`, `faq_open`, `form_step_complete`, `generate_lead`, `nudge_shown`, `nudge_dismissed`.

Marca `generate_lead` y `whatsapp_click` como conversiones.

---

## Pendiente de confirmar con el despacho

- [ ] **Número de WhatsApp.** Se usó `wa.me/584123622495`. Los enlaces cortos del sitio actual (dub.sh) no se pudieron abrir para comprobarlo. Se cambia en una sola línea: `whatsappNumber` en `assets/js/main.js`, más los `href` de respaldo en `index.html`.
- [ ] **"85 % de casos resueltos":** confirmar que se puede respaldar. Se quitó el "96 % de tareas exitosas" por ser poco claro.
- [ ] **Testimonio de "Educación Cannábica":** está en el carrusel (cuarta tarjeta), tal como en el sitio actual. Confirmar que conviene mostrar ese nombre en un despacho penal.
- [ ] **Testimonios:** se cambiaron las fotos de banco por iniciales. Si los clientes autorizan una foto real o el enlace a su reseña, la confianza sube.
- [ ] **Correo único:** se usó hola@asesoriajuridicabohorques.com. Conviene usar el mismo en todo el sitio y en Google Business.
- [ ] **Feriados:** el indicador de abierto o cerrado no considera feriados nacionales.
- [ ] **Revisión legal de los textos**, sobre todo las referencias a los artículos 44 y 49 de la Constitución.
- [ ] **Política de privacidad:** el formulario debería enlazarla. Hoy no existe en el sitio.
- [ ] El bloque del boletín se eliminó porque no tenía uso claro. Confirmar.
- [ ] **Fotos:** se reutilizaron las del sitio actual. Una sesión profesional del despacho mejoraría aún más la confianza.

## Mantenimiento

Después de editar `index.html`, `styles.css` o `main.js`, regenera la vista previa:

```bash
python3 tools/build_preview.py
```
