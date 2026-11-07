Reel principal del 3-nov (HyperFrames 0.8.188). Para volver a renderizarlo: copiar esta carpeta a una ruta larga (sin `BYROND~1`),
crear `medios/` con los videos reales de `public/proyectos` (chim1 = cabina-chimborazo/01.mp4, chim2 = cabina-chimborazo/02.mp4,
ayangue10 = cabina-ayangue/10.mp4, ayangue11 = cabina-ayangue/11.mp4) y `fuentes/` con Instrument Serif
e Inter de `postpro-321/estudio_base/carrusel/fuentes`, luego `npx hyperframes@0.8.188 check` y `render --quality delivery`.
La marca de agua móvil se estampa después con `python -m motor.marca_agua` (postpro-321).

OJO (2026-11-07): el reel ya renderizado el 3-nov llevaba videos de Hawkay Glamping (Yambo), que reclamó el uso de sus fotos. No se
reutiliza: si se vuelve a necesitar, se renderiza de nuevo con esta versión (solo obras de 321).
