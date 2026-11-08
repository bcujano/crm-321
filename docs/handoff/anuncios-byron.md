# HANDOFF · Anuncios de Byron Cujano (@soybyroncujano)

> Área: pauta de la marca personal de Byron. Solo Byron: nunca 321 ni AiUDA (cada una tiene su subsesión de anuncios).
> El sistema inmobiliario para colegas lo vende Byron **a través de AiUDA**: lo pauta la subsesión de AiUDA, no esta.
> Nada se activa, gasta, publica ni se envía a clientes sin el «dale» de Byron.

## 2026-11-08 · Arranque: activos, píxel propio, 7 creativos regalones y plan (LEER si vas a tocar pauta de Byron)

### Activos verificados en Meta
| Activo | ID | Estado |
|---|---|---|
| Cuenta publicitaria | «Publicidad Byron Cujano» `act_439553886834260` | Activa, con medio de pago, nunca gastó |
| Página de Facebook | «Byron Cujano Consultor y Mentor en IA» `310473578814746` | Es la dueña de @soybyroncujano. No aparece en la lista de páginas «promocionadas» de la cuenta porque nunca pautó; sirve igual (Byron tiene permiso de anuncios sobre ella) |
| Instagram | @soybyroncujano `17841401168631269` | 2.696 seguidores, 240 publicaciones. Ya disponible en la cuenta de Byron |
| Píxel | **«Byron Cujano» `690860821360424`** | Era «VACIO 3» (nunca usado). Renombrado, compartido con la cuenta de Byron y con **coincidencia avanzada automática encendida**. No se pudo crear uno nuevo por API: el negocio no ha aceptado los términos de píxel (error 1784018) |

### Separación del píxel (hecho, commit `fbed7f1`)
- Antes: la página `/byroncujano` disparaba el píxel de 321 (`LANDINGS_PIXEL_ID || META_PIXEL_ID`) en el navegador, en el Lead/LeadCalificado por CAPI y en el Purchase. Las audiencias y la optimización de Byron se mezclaban con las de 321.
- Ahora: `ajustes.pixel_id` por página (dato, no código: sirve para cualquier empresa). `pixelDePagina()` en `lib/pagina/base.ts` es el único lugar; lo usan `servidor.ts` (navegador), `api/publico/pagina/registro` (Lead/LeadCalificado) y `lib/pagina/compras.ts` (Purchase). Vacío = el de las landings, como antes.
- Panel: Mi página → «Píxel de Meta de tu página» con su ayuda (`glosario.ts` → `pixel_pagina`).
- Dato puesto: `pagina_personal.ajustes.pixel_id = 690860821360424` para `byroncujano`.
- **En producción (verificado 2026-11-08):** `/byroncujano` ya carga `690860821360424` y no el de 321. Falta comprobar con un registro de prueba que el Lead llegue al píxel de Byron (Administrador de eventos → Probar eventos) y borrar ese registro después.

### WhatsApp: diagnóstico (sin tocar nada; el agente es de otra sesión)
- Byron y AiUDA comparten **593 98 566 3057** a propósito (doc 43: «AiUDA es la marca con la que Byron presta sus servicios»).
- **El choque real:** la regla de AiUDA dice «nunca ofrecer nada inmobiliario», y Byron vende consultoría de desarrollo inmobiliario, mentoría, visita e informes de predio. Un lead de Byron que pregunta por su terreno llega a un agente que no puede atenderlo.
- **Propuesta (decide Byron):**
  1. **Ya, sin cambiar números:** los anuncios de Byron no mandan a WhatsApp sino a su página (regalo → registro), que ya registra el lead con origen «Página personal de Byron». El WhatsApp solo aparece después del registro, con la referencia `(Ref: P-byroncujano-…)`. Así esta campaña no depende del agente.
  2. **Siguiente:** que el agente de AiUDA lea esa referencia y atienda en «modo Byron» (la persona, ambas líneas), o un número propio para Byron. Lo decide Byron y lo hace la sesión del agente de AiUDA.

### Productos de Byron que se pueden pautar (precios solo de `catalogo_aiuda`, marca «Byron Cujano»)
Diagnóstico de tu negocio con IA (gratis) · Visita presencial con Byron 90 min ($250) · Mentoría 1 a 1, 90 días ($1.500) · Informe del predio ($65) · Factibilidad ($59) · Estimación de valor ($20) · Valor del suelo ($15) · Lista de lotes ($25) · Estudio de mercado + Index ($2.500 + $120/mes).
**No están en el catálogo y no se pautan con precio hasta que Byron los cargue:** consultoría de IA inmobiliaria, capacitaciones de IA aplicada y gestión, desarrollo de sistemas IA y «súper inteligencias» como servicio de Byron. (La capacitación de $400 es de AiUDA.)

### Estructura propuesta (escalera de valor)
1. **Regalos → registro (frío, Ecuador amplio, Advantage+).** Objetivo Clientes potenciales, optimiza el evento `Lead` del píxel de Byron. Un conjunto, 7 anuncios distintos; excluye a los ya registrados (180 días). El registro dispara Lead y, si califica, `LeadCalificado`; el lead entra al CRM con su anuncio (`utm_content={{ad.id}}` → `anuncio_id`).
2. **Calentamiento → oferta (tibio).** Público: interactuaron con @soybyroncujano en 365 días + visitantes de su página en 180 días, menos los registrados. Lleva al diagnóstico gratis y, después, a la visita ($250) y la mentoría ($1.500). Se crea cuando el conjunto 1 tenga datos.
3. Cuando haya ≥ 50 `LeadCalificado` por semana, se pasa la optimización del 1 a `LeadCalificado` (conversión personalizada).

### Públicos creados (cuenta de Byron)
| Público | ID |
|---|---|
| IG @soybyroncujano · interactuaron 365 d | `120254827889230528` |
| Visitantes de su página · 180 d (píxel de Byron) | `120254827889820528` |
| Ya registrados (Lead) · 180 d · para excluir | `120254827890200528` |

### Creativos (7, cada uno de «otro diseñador»; solo se repite la firma BYRON/CUJANO, lima y lava)
Fuente en `scripts/anuncios/byron/creativos/*.html` (HTML → PNG 1080×1350), PNG en `png/`. Botón «Descargar» al regalo de su página.

| | Estilo | Regalo (URL) | Creativo Meta |
|---|---|---|---|
| A | Cartel suizo editorial (papel caqui, número gigante) | `/byroncujano/regalo-inversionistas` | `2267625703820002` |
| B | Terminal de código (noche, monoespaciada) | `/regalo-mercado` (20 prompts) | `1493755499626549` |
| C | Expediente de banco (hoja mecanografiada, sello) | `/regalo-credito-puente` | `1586994736514312` |
| D | Producto limpio (teléfono con chat) | `/regalo-whatsapp` (12 mensajes) | `1105461432116230` |
| E | Lámina técnica azul (plano con cotas, lote ilustrativo) | `/regalo-kit` (Kit de IA inmobiliaria) | `1136021292457630` |
| F | Retrato de cine (foto real de Byron, letra a mano) | `/regalo-llamada` (guion de preventa) | `1113241795103238` |
| G | Calendario pop (lima, bloques de color) | `/regalo-lanzamiento` (plan 30 días) | `4476037655984418` |

| H | Croquis en papel de calco (lápiz, notas a mano) | `/regalo-anteproyecto` (lista de control) | `2632724923819349` |
| I | Portada de revista (foto real de Byron en obra, serif clásica) | `/regalo-entrega` (entrega y cierre) | `2055084822418135` |

**Reparto acordado con Anuncios AiUDA (2026-11-08):** AiUDA usa `/regalo-whatsapp`, `/regalo-kit`, `/regalo-diagnostico`, `/diagnostico-online` y los cursos gratis de Academy. Por eso **D y E no se usan en la cuenta de Byron** (sus creativos siguen en la biblioteca, sin anuncio). Byron usa A, B, C, F, G, H e I: mentoría, desarrollo inmobiliario y los regalos del método. AiUDA también informó que el nombre visible del WhatsApp 593 98 566 3057 («Aiuda Academia de inteligencia artificial») está **rechazado por Meta**: pendiente común.

Las 11 páginas de regalo responden 200 (comprobado hoy).

### Presupuesto y regla de corte (propuesta, decide Byron)
- **Sin crear todavía:** la campaña y el conjunto esperan el presupuesto de Byron (Meta no deja suponerlo). Propuesta: **$10/día** en el conjunto 1 y **$3/día** en el 2 cuando se abra.
- Corte por anuncio: con **$15 gastados y 0 registros**, se pausa. Por conjunto, a los 7 días: si el costo por registro pasa de **$8**, se cambian creativos (no el público). Escala: **+20 % cada 3–5 días** si el costo por registro está en $5 o menos y al menos 30 % califica. Estos umbrales son de partida: se recalibran con los datos reales de las primeras 72 h.
