Reel principal del 3-nov (HyperFrames 0.8.188). Para volver a renderizarlo: copiar esta carpeta a una ruta larga (sin `BYROND~1`),
crear `medios/` con los videos reales de `public/proyectos` (chim1 = cabina-chimborazo/01.mp4, chim2 = cabina-chimborazo/02.mp4,
yambo6 = glamping-yambo/06.mp4, yambo7 = glamping-yambo/07.mp4, ayangue11 = cabina-ayangue/11.mp4) y `fuentes/` con Instrument Serif
e Inter de `postpro-321/estudio_base/carrusel/fuentes`, luego `npx hyperframes@0.8.188 check` y `render --quality delivery`.
La marca de agua móvil se estampa después con `python -m motor.marca_agua` (postpro-321).
