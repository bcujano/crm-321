# Encargo para la otra sesión · generar las animaciones de los anuncios (2026-10-30)

> Pega esto a la sesión que tiene el CRM abierto con sesión y navegador. Esta nota vive en la rama `claude/zealous-heisenberg-5v4ohk` (no está en `main`): `git fetch origin claude/zealous-heisenberg-5v4ohk` y leer `docs/28-anuncios-textos-y-estructura.md` §L antes de empezar.

**Tarea:** con la herramienta Marketing → Animaciones del CRM, generar 3 animaciones para los anuncios de Meta a WhatsApp de 321 y exportarlas a MP4. Mostrar a Byron la vista previa y el costo de IA de cada una **antes** de guardarla (regla: nada sale a clientes ni a Meta sin su «dale»; tope de IA $50/mes).

**Ajustes comunes:** formato Vertical 9:16 (después repetir en Cuadrado 1:1 para el feed) · marca «321 Soluciones Inmobiliarias» · fondo `#0f172a` · texto `#ffffff` · acento `#e8501c` · tipografía moderna · 6–8 s · un solo momento héroe · terminar en estado final legible con el botón «Escríbenos por WhatsApp». Sin cifras, precios ni testimonios.

| # | Oferta | Qué animar | Textos exactos |
|---|---|---|---|
| 1 | Split | Plano de departamento grande en vista superior que se divide en suites con una línea que corta el espacio; luego entra el titular. Sin fotos. | «¿Departamento grande que no rinde?» · «Lo dividimos en suites.» · «Escríbenos por WhatsApp» |
| 2 | Administración Airbnb | Calendario de mes cuyos días se llenan de bloques de reserva uno tras otro; el titular entra al final. Sin cifras. | «Tu departamento, siempre atendido.» · «Administramos tu Airbnb en Quito.» · «Escríbenos por WhatsApp» |
| 3 | Cabinas container | Cabina container en silueta que se arma por módulos sobre un terreno verde simple y luego enciende su luz; titular al final. | «Una cabina container para tu terreno» · «Mándaselo a quien tenga un lote.» · «Escríbenos por WhatsApp» |

**Límites de la herramienta (`src/lib/animacion/generar.ts`):** HTML+CSS+SVG sin fotos ni scripts; usa exactamente los textos dados; el MP4 se exporta en el navegador (Chrome o Edge, `exportar-mp4.ts`, 10 s por defecto).

**Entrega:** guardar las 3 animaciones (nombres «Anuncio · Split», «Anuncio · Airbnb», «Anuncio · Cabinas»), exportar los MP4 y dejar a Byron los archivos. **No** subirlos a Meta ni publicar nada: esa subida y la activación son de Byron (la campaña `120253022267560220` en Le Paysage está en borrador). Al terminar, anotar en `docs/12-pendientes.md` (sección «Anuncios Meta a WhatsApp») qué quedó hecho.
