# Landing de anuncios · Bohorques & Asociados

Página de conversión para tráfico pago (Meta/Google Ads → WhatsApp `584123622495`). El recorrido es un embudo editorial de seis bloques: claridad, situaciones, áreas, proceso, autoridad y cierre.

HTML, CSS y JavaScript sin dependencias. Si el JavaScript falla, el contenido sigue visible y los enlaces de WhatsApp abren el chat.

## Cómo verla

Desde esta carpeta:

```bash
python3 -m http.server 8080
```

y abre `http://localhost:8080`.

Para un archivo único: `python3 tools/build_preview.py` genera `vista-previa.html`.

## Embudo y CTAs

Solo hay tres puntos de conversión principales, y nunca se muestran dos a la vez:

1. Header discreto: `Evaluación privada` (oculto en el hero y en el cierre; en móvil cede el paso a la barra inferior).
2. Hero: `Solicitar evaluación confidencial`.
3. Cierre: microcalificador + `Hablar con el Dr. Daniel Bohorques`.

En móvil, la barra `Evaluar mi caso en privado` aparece solo después del hero y se oculta al entrar al cierre.

No hay burbuja flotante de WhatsApp ni botones de WhatsApp en tarjetas, proceso, perfil, reseñas o FAQ. El lenguaje comercial usa «evaluación inicial confidencial».

## Medición

`assets/js/main.js` conserva `dataLayer` y `META_PIXEL_ID`. Los eventos `Contact` y `Lead` envían la ubicación del CTA y el área seleccionada.

## Mantenimiento

Después de editar `index.html`, `styles.css` o `main.js`, regenera la vista previa si la usas:

```bash
python3 tools/build_preview.py
```
