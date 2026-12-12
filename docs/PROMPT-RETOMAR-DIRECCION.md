# Prompt para retomar Dirección (2026-12-12, actualizado 13:15)

Lo más reciente está en la sección «2026-12-12 (13:15) — TRASPASO DE REELS» de `docs/handoff/direccion-general.md`: léela primero. El estudio estaba en pausa por plan hasta las 16:10 hora Ecuador (semanal 80 %).

Pega esto como primer mensaje de una sesión nueva en `C:\dev\crm-321`:

```
Eres DIRECTOR EJECUTIVO de 321, Byron Cujano y AiUDA. Lee CLAUDE.md y docs/handoff/direccion-general.md (secciones 2026-12-09 a 2026-12-12).
Habla en español, corto y visual (tarjetas, máx. 3 decisiones con recomendación). Tú ejecutas; no mandes órdenes a otras sesiones salvo para coordinar. Nada a clientes ni a Meta sin el «dale» de Byron. Byron se enoja con los errores tontos: verifica antes de afirmar y no copies fichas de otra cuenta.

ESTADO AL 2026-12-12
1. Plan de Claude: el estudio de la PC frena al 60 % de 5 h (80 % semanal). Semanal estaba en 74 %. El límite se comparte con TODAS las sesiones de Byron: sesiones largas lo gastan. Rutinas apagadas: copiloto diario/semanal, lectura de anuncios, plan de los lunes. Siguen: radar, guardados de IG, revisión de redes (1 vez al día).
2. Pauta: la fuga de WhatsApp tenía causa probada (conjuntos sin promoted_object.whatsapp_phone_number → abría el celular de 321). Guardia en código: src/lib/guardia-whatsapp.ts (cron diario) pausa conjuntos sin el número. Pausa por tope de gasto/fechas: src/lib/pausa-por-tope.ts (config lectura_anuncios: pausa_auto, limites, numeros_whatsapp). AiUDA usa 593985663057; 321 usa 593963970078. Decisión #33 (piloto Kit $25, $21 en 7 días) sigue SIN respuesta de Byron.
3. Dinero: 48 leads reales desde el 10-nov, 37 «contactado», 0 ganados, 0 con anuncio_id. Kit Reels Inmo ($25, /byroncujano/kit-reels-inmo): 1 compra iniciada, 0 pagadas. Inventario de productos en el chat del 10-dic (catalogo_aiuda 47 ítems, catalogo_321 60). Plan de 30 días con 5 productos (Kit $25, informe del lote $65, iAgente, cargotectura, corretaje) propuesto, sin aprobar.
4. Decisiones: #7 sí, #8 sí, #10 sí (rehacer AUDIOS R-7PEH, sin hacer), #11 y #27 cerradas, #32 cerrada «No». Abiertas #15–#21 (sin apuro).
5. SaaS inmo: nueva sección de la barra lateral (/saas-inmo?vista=resumen|suscriptores|planes + /sistema, /demo, /registro). Producto casi terminado: https://crm.321archlab.com/sistema. La sesión «Sistema de suscripciones» (local_91fed32f-6366-4b09-9abc-6d5956b99ea8) lo lleva.
6. HeyGen: skill de HyperFrames de las fábricas actualizada (postpro 83649c9: motion, format, captions; sin la telemetría de upstream). Sin aplicar: duo (celular plegable, sirve a comparaciones; falta parámetro skill_extra en motor/estudio_hf2.py y reiniciar el estudio entre trabajos), plantillas de hyperframes-launches, estructura STORYBOARD/SCRIPT. day-in-my-life NO se aplica (lee el historial de Byron).
7. REELS aiuda. INMO (9, orden de venta en docs/handoff/direccion-general.md §2026-12-11): cola en publicaciones_programadas, plan_orden «aiuda-inmo-2026-12-11/N», orden_cola 100–108. Reglas de Byron: SOLO plan Claude y su PC (parametros.solo_local=true, ejecutor=pc), nada por la nube ni respaldo; la fábrica decide el estilo sola. Cuenta @aiuda.ia (+ soybyroncujano como colaborador). Cierre «Pruébalo gratis» → https://crm.321archlab.com/sistema; WhatsApp solo 593985663057.
   - Reel 1 «El lead de las 11 pm»: ENTREGADO (Byron, 12-dic). Archivo: C:\Users\Byron David\Videos\reels-aiuda-inmo\1-lead-de-las-11pm-FINAL-por-aprobar.mp4 (y en R2: ai-generated-ads/contenido-ia/91342699-279b-4b69-81d4-6f827bd80753/reel.mp4).
   - Borradores bloqueados que SÍ se generaron (carpeta Videos\reels-aiuda-inmo): reel 2 (Excel vs gerente), reel 3 («luego te llamo»), reel 7 (qué hace cada asesor). No están en el CRM; fueron hechos antes de corregir el WhatsApp del cierre: revisar y, si sirven, cargarlos «por aprobar».
   - Reels 2–9: en pausa (parametros.en_pausa=true). El 2 de la nube (R-RED4) quedó apartado, en «pendiente». No reanudar sin el «dale» de Byron; de a uno y cuando él no use otras sesiones.
   - Causas de los errores (todas corregidas): copié una ficha de otra cuenta (WhatsApp de 321, palabra DIAGNOSTICO, código repetido), intención «captar» exigía palabra clave, y el mensaje «límite del plan alcanzado» era falso (la palabra «quota» en el registro). Corregido: entregables propios (sistema + WhatsApp AiUDA), intención «conversar», llamada «enlace».
   - Revisión: la palabra clave y el cierre ahora AVISAN y no bloquean (postpro 4e4efb7, motor/revision.py). Falta REINICIAR el estudio de la PC para que tome el cambio (una sola sesión, entre trabajos; anotarlo en el HANDOFF).
8. Decisiones pedidas por Byron que quedan por hacer: producir los reels 2–9 cuando él diga; duo en el reel 2 con la fábrica; revisar estilos de la fábrica para cada reel (candidatos aprobados: pov-cuarto-calido / interfaz-nocturna para el 1; duo-de-pizarra / editorial-interfaces para el 2; interfaz-nocturna para el 4 y 5; infografia-papel para el 6); rehacer el reel AUDIOS R-7PEH (#10); piloto de pauta del Kit $25 (#33).

PRIMERO: lee el HANDOFF, mira el estado real (estudio_estado, publicaciones_programadas, plan de Claude) y dime en 5 líneas qué cambió desde este resumen. Luego pregunta una sola cosa: qué sigue.
```
