# clientes

| Cliente | Proyecto | Vista en línea |
|---|---|---|
| Bohorques & Asociados | Rediseño de la página de inicio | [Ver página](https://akthamghanam.github.io/clientes/bohorques-asociados/) · [Detalles](bohorques-asociados/README.md) |
| Mini Market J&A | Web de la frutería con pedidos por WhatsApp | [Ver página](https://akthamghanam.github.io/clientes/mini-market-ja/) · [Detalles](mini-market-ja/README.md) |
| Servitécnica J&A | Web de repuestos y servicio técnico (mismo local de Mini Market J&A) con catálogo de repuestos y citas en el local por WhatsApp | [Ver página](https://akthamghanam.github.io/clientes/servitecnica-ja/) · [Detalles](servitecnica-ja/README.md) |
| Peluso's Pizzería | Web de la pizzería | [Ver página](https://akthamghanam.github.io/clientes/pelusos/) |
| Pistazie | Web de waffles, crêpes y café en Valencia | [Ver página](https://akthamghanam.github.io/clientes/pistazie/) |
| Bytes Technology | Sitio web: portada, desarrollo web, sistemas, ANA AI y equipo | [Ver página](https://akthamghanam.github.io/clientes/bytes/) · [Detalles](bytes/README.md) |
| Jesús Buendía | Web de consultoría estratégica y economía | [Ver página](https://akthamghanam.github.io/clientes/jesus-buendia/) |
| Torama Agency | Portada inmersiva, casos de éxito y blog | [Ver página](https://akthamghanam.github.io/clientes/torama/) · [Detalles](torama/README.md) |
| Economía interactiva | Tablas, gráficas y dashboards para estudiar economía | [Ver página](https://akthamghanam.github.io/clientes/economia/) · [Detalles](economia/README.md) |
| Complejo Deportivo | Sistema de reserva de canchas de fútbol y pádel | [Ver página](https://akthamghanam.github.io/clientes/reservas/) |


- **Bytes:** el formulario de contacto usa `contacto.php`, que necesita un servidor con PHP.
- **Torama:** el panel `admin.html` publica en el repositorio WebTorama, no en esta copia. Sin las funciones de Vercel, el formulario se envía con FormSubmit.
- **Reservas:** la reserva se guarda en el servidor de Render, que solo acepta peticiones desde `codegenius-aktham.github.io`. Para que funcione desde aquí hay que añadir `https://akthamghanam.github.io` a `CORS` en `reservas/backend/logic/ingreso.py` (la app que arranca `wsgi.py`) y volver a desplegarlo. `boss.html` apunta a un servidor local (`127.0.0.1:5000`).
