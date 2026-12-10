# HANDOFF · índice (desde 2026-10-30 dividido por área)

> **Lee esto primero y continúa sin preguntar qué hay.** Manda sobre cualquier otro resumen. Desde el 2026-10-30 el HANDOFF está
> **dividido por área** para que varias sesiones no escriban en el mismo lugar: cada sesión lee y escribe **solo el archivo de su área**
> (sección nueva arriba, con fecha y «LEER si…»). Este índice casi no se toca: solo cambia si se crea un área nueva.
> Reglas entre sesiones (carpeta propia, subir seguido, dueño por área): `CLAUDE.md` → «Trabajo entre sesiones».

## Órdenes vigentes de dirección general (Byron, 2026-11-19) · valen para TODAS las sesiones
1. **D4 · Solo lo que vende, y ya.** No se construye nada que no ayude a cerrar, cobrar o traer conversaciones de venta. **Lo que está
   aprobado se hace ahora, sin dejarlo para otra fecha** (Byron, 19-nov: «todo se debe dejar hecho, nada para el 3 de diciembre ni
   ninguna otra fecha; vamos haciendo mientras vamos decidiendo»). Si dudas si algo vende, pregunta a dirección general
   (`handoff/direccion-general.md`).
2. **Todo lo automático corre en el sistema, no en Claude.** Byron: «no quiero nada que corra aquí en Claude excepto fábrica de reels,
   estudio local y eso». Rutinas, revisiones e informes van como cron del CRM o workflow de n8n, y se ven en los dashboards del CRM.
   Nada de tareas programadas de Claude nuevas.
3. **Nada de avisos en la campana para el trabajo diario:** todo se ve en el dashboard que corresponde.
5. **Pocos despliegues** (Byron, 19-nov: «estás mandando muchos despliegues a Vercel. Consolida y manda de tanto en tanto»). Cada
   sesión junta sus cambios de código y sube a `main` pocas veces al día (un tramo terminado, probado, con tsc y build), no un commit
   por arreglo. Los commits que solo tocan `docs/`, `*.md`, `sql/`, `scripts/`, `n8n/`, `supabase/` o `.github/` **no despliegan**
   (`scripts/vercel-ignorar.sh`): los documentos se suben cuando quieras. Si tu cambio de app necesita algo de esas carpetas en
   producción, no va ahí: va en `src/` o `public/`.
4. **El plan es de dinero:** meta de Byron, $20.000 para él en 90 días (al 19-feb-2027). Cada área reporta su aporte en dólares.

## Áreas

| Área | Archivo | Qué cubre |
|---|---|---|
| Marketing | [`handoff/marketing.md`](handoff/marketing.md) | Reels y estudio local, carruseles, estilos, fábricas, ficha e historial de cada pieza, agenda, «Qué está funcionando», anuncios y respuestas en redes |
| Sitio web | [`handoff/sitio.md`](handoff/sitio.md) | Sitio de 321, maquetas y panel «Sitio web» del CRM |
| Cargotectura | [`handoff/cargotectura.md`](handoff/cargotectura.md) | Landing /cargotectura, calculadora, cotización en PDF, embudo y medición |
| Webs y landings | [`handoff/webs-landings.md`](handoff/webs-landings.md) | Landings y páginas de venta (primera: `/aportantes`, dueños de terreno). Dueña de ellas; las de cargotectura y sitio solo cuando esas áreas se lo piden |
| Obra y presupuestos | [`handoff/obra-y-presupuestos.md`](handoff/obra-y-presupuestos.md) | APU, presupuestos por cantidades, cotizaciones y propuestas |
| Agente de WhatsApp | [`handoff/agente-whatsapp.md`](handoff/agente-whatsapp.md) | Agente, supervisor, seguimiento perpetuo y citas |
| Mercado / Avalúos | [`handoff/mercado-avaluos.md`](handoff/mercado-avaluos.md) | Motor de avalúos y opinión de valor: cálculo, tabla de depreciación, informe, aviso legal y casos de contraste |
| Seguimiento AiUDA | [`handoff/aiuda-seguimiento.md`](handoff/aiuda-seguimiento.md) | Seguimiento, agente de WhatsApp y citas de los clientes de IA de AiUDA por el número de AiUDA |
| Anuncios Byron | [`handoff/anuncios-byron.md`](handoff/anuncios-byron.md) | Pauta de la marca personal @soybyroncujano: cuenta, píxel propio, públicos, creativos regalones, presupuesto y corte |
| Página personal | [`handoff/pagina-personal.md`](handoff/pagina-personal.md) | crm.321archlab.com/byroncujano, su link tree, fotos, copy, SEO y precios de promoción de la página |
| Comercial | [`handoff/comercial.md`](handoff/comercial.md) | Plan comercial, ofertas, precio único, botones de pago, clientes y actas, metas (docs/47) |
| Suscripciones (SaaS) | [`handoff/suscripciones.md`](handoff/suscripciones.md) | Venta del sistema como suscripción: planes, registro `/registro`, cobro PayPal recurrente y PayPhone por enlace, bloqueo por impago, aislamiento entre empresas, borradores legales (docs/48) |
| Anuncios | [`handoff/anuncios.md`](handoff/anuncios.md) | Pauta en Meta de 321, Byron Cujano y AiUDA (una subsesión por marca: `anuncios-321.md`, `anuncios-byron.md`, `anuncios-aiuda.md`), medición de anuncios a WhatsApp (ctwa_clid, CAPI), cuentas y píxeles |
| Anuncios AiUDA | [`handoff/anuncios-aiuda.md`](handoff/anuncios-aiuda.md) | Pauta de Meta de AiUDA: cuenta, página, creativos, regalos, presupuesto y corte |
| Material propio | [`handoff/marketing-material-propio.md`](handoff/marketing-material-propio.md) | Banco de fotos y videos reales de Byron (carpeta «Material 321» de Drive → PC → Biblioteca): clasificación, puntaje viral, privacidad, uso en las fábricas y «qué grabar» (doc 49) |
| Anuncios 321 · aportantes | [`handoff/anuncios-aportantes.md`](handoff/anuncios-aportantes.md) | Pauta de Meta de 321 para dueños de terreno que lo aportan a un proyecto: oferta, referencias, creativos AP-01 a AP-08 y campaña en borrador |
| Anuncios 321 | [`handoff/anuncios-321.md`](handoff/anuncios-321.md) | Pauta pagada de 321 en Meta: públicos, creativos, campañas por línea, Black Friday en equipo con el orgánico |
| Plan estratégico | [`handoff/plan-estrategico.md`](handoff/plan-estrategico.md) | Plan de orgánico + anuncios de las tres marcas: objetivos, mezcla, calendario, puente orgánico → pauta y órdenes semanales a estrategia-contenido y ADS (no ejecuta) |
| Infraestructura | [`handoff/infraestructura.md`](handoff/infraestructura.md) | Supabase, n8n, Railway, Vercel, Git y dominios: estado, fallos, cuotas, limpieza. **Nadie edita workflows de n8n sin avisar a esta área** |
| Dirección general | [`handoff/direccion-general.md`](handoff/direccion-general.md) | Gerente general IA: diagnóstico del negocio, caja, prioridades y órdenes a todas las áreas con el «dale» de Byron (no ejecuta) |
| Higgsfield | [`handoff/higgsfield.md`](handoff/higgsfield.md) | Higgsfield (Soul «Byron 3.01», avatar «Byron 2.0», créditos): diagnóstico, plan de pago, tope diario y configuración lista para encender |
| Histórico | [`handoff/historico.md`](handoff/historico.md) | Todo lo anterior al 2026-10-21 (§0.12 y antes: seguimiento real, Academy, pendientes numerados de entonces). Se consulta, no se edita |

Un área nueva (Academy, Página personal, Cargotectura…) = archivo nuevo en `docs/handoff/` y una fila aquí.

## Mapa de documentos
[`13-academy.md`](13-academy.md) (Academy) · [`14-diseno-landings.md`](14-diseno-landings.md) (**obligatoria antes de tocar diseño**) · [`15-whatsapp-academy.md`](15-whatsapp-academy.md) · [`16-diseno-vectorial.md`](16-diseno-vectorial.md) · [`17-banco-cursos-gratis.md`](17-banco-cursos-gratis.md) · [`18-ebooks.md`](18-ebooks.md) · [`12-pendientes.md`](12-pendientes.md) (INMO y sistema) · [`08-mapa-del-sistema/00-LEEME.md`](08-mapa-del-sistema/00-LEEME.md). Prompt de arranque: [`PROMPT-INICIO.md`](PROMPT-INICIO.md).
