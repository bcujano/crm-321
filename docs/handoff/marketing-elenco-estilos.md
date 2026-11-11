# Elenco de estilos de reel por marca (estrategia de contenido)

> Byron (2026-11-11): «Necesitamos definir bien los estilos de reels para cada marca… qué comunica, qué tipo de contenido entrega, a quién
> le habla… no quiero coartar creatividad, solo estructurar bien cómo los uso». Y: «no quiero límites ni prohibiciones absurdas: orden,
> coherencia, estrategia y cumplimiento; indicadores para gerenciar marketing y contenido. Todo con mi aprobación».
> Página de decisión (privada de Byron): https://claude.ai/artifact/DRxhkVyT6NKx1oqe3p9seT (decisiones en su base: `decisiones/<estilo>`,
> `indicadores/propuesta`).

## 1. Lo aplicado (2026-11-11, con su «sí»)
| Marca | Núcleo (5, rotan en su turno) | En prueba (1 de cada 3 turnos, 4 piezas por estilo) |
|---|---|---|
| 321 (12:00 y 20:00) | Maestro José, Por dentro en 3D, Dúo de pizarra · 20:00: Plantas animadas y Planta con personitas | Gemelo digital, Infografía de papel, Diorama nocturno, Cartoon en penumbra, Noche en palitos, Titular de noticiero*, Datos en penumbra*, Objeto protagonista*, Mundo de bloques*, Cómic del magnate* |
| Byron (19:00) | Gemelo digital, Por dentro en 3D, Crónica vectorial, Interfaz nocturna, Editorial con interfaces | Diorama nocturno, Mármol y oro*, Datos en penumbra*, Objeto protagonista* |
| AiUDA (18:00) | Interfaz nocturna, Por dentro en 3D, Dúo de pizarra, Editorial con interfaces, Crónica vectorial | Maestro José, POV cuarto cálido |
\* por aprobar en Estilos: entran a prueba cuando Byron los apruebe (la rotación solo usa estilos aprobados).
- Reactivados: **Plantas animadas** (v1, el reel con más alcance de 321: 8 767) y **Maestro José** (7 reels, 2,15× la mediana de 321).
- **Ficha de uso** en cada estilo (`contenido.uso`: qué es, qué entrega, para qué en cada marca por id, duración, mejoras de su v2). La
  producción continua la pone en el encargo («FICHA DE USO DEL ESTILO…») y marca `parametros.prueba_estilo` en las piezas de prueba.
- Los de bajo rendimiento (Infografía, Editorial, Diorama) no se sacan: se optimizan con la guía de ganchos (en su `uso.v2`) y se prueban.
- Fichas de marca: 321 suma los pilares **servicios inmobiliarios** y **desarrollo inmobiliario desde cero**; AiUDA **sí hace explicadores**
  (no solo explicadores; variedad); Byron: foco en servicio, no en «hablar con el CEO».
- Pedidos a la PC 4 estilos desde guardados, con regla de fidelidad en sus indicaciones: @monolithstudios (desarrollo desde cero),
  @nativis_atelier_arquitectura (terrenos y regularizar), @mateo.habitta (Airbnb), @theainmobiliaria (avalúo).

## 2. Protocolo de prueba
4 piezas por estilo y marca → medir con `scripts/copiloto-estilos.mjs` (alcance × mediana de la cuenta, guardados y compartidos por 1000,
segundos vistos) → Byron decide: núcleo, optimizar (con indicaciones en `uso.v2` o «Rehacer el estilo») o **archivar** (estado `retirado`,
nunca se borra).

## 3. Indicadores propuestos (por aprobar en la página)
Cumplimiento (publicadas ÷ planificadas, a tiempo, fallos) · Descubrimiento (alcance ÷ seguidores, % > 2× mediana, seguidores nuevos) ·
Interés (guardados y compartidos por 1000, segundos vistos) · Conversación (comentarios, con palabra clave, mensajes) · Negocio
(WhatsApp → leads → citas → ventas por pieza; depende de la atribución de la sesión «atribucion-piezas») · Estilos · Costo por pieza y lead.

## 4. @ramiro.cubria (datos públicos, 2026-11-11)
530 995 seguidores; 200 publicaciones en 47 días (mediana 4/día). 164 de 200 piden comentar una palabra y el texto es solo eso. Mejor:
«EDITAR» 28 978 me gusta y 50 833 comentarios. Embudo TOFU/MOFU/BOFU. Aplicable: palabra + regalo real en cada pieza, plan por etapa del
embudo con su indicador, probar texto corto contra largo.

## 6. Propuesta por aprobar: director de marketing automático y orden con el Radar (2026-11-11)
Byron: «que no se cruce con el radar de referentes… mis guardados siguen siendo fuente de referentes, contenido, ideas… todo automático,
como si fuera mi gerente director de marketing».

**Cruces encontrados (datos reales, 2026-11-11):**
- Dos listas de pilares por marca: `contenido.radar.pilares` (Radar) y `contenido.produccion.pilares` (producción). No dicen lo mismo
  (321 en el Radar no tiene «servicios inmobiliarios» ni el humor de Plantas).
- Dos listas de referentes que no se hablan: 77 cuentas en el Radar y 67 cuentas en 80 guardados; solo 3 en ambas (theainmobiliaria,
  viajatech, annderrey). El Radar no alimenta la producción; los guardados no se miden en el Radar. 22 de 80 guardados ya se usaron.
- Leer los guardados exige la sesión de Byron en el navegador (Instagram no tiene vía oficial): hoy es un paso manual.

**Orden propuesto (un dueño por función):** Radar = descubrir y medir afuera · Guardados = curaduría de Byron · Director = decide qué se usa ·
Producción = ejecuta. El Radar y los guardados nunca crean estilos ni piezas directo: pasan por el director.
1. Una lista de pilares por marca (la del Radar, con id), y la producción la lee de ahí.
2. Un registro de referentes: cada cuenta de guardado entra al Radar (origen `guardado`) para medirla; los virales comprobados del Radar
   entran a la producción como ideas de tema, igual que los guardados. Un estilo por cuenta referente (`referencia_cuenta`), nunca dos.
3. Guardados con tres usos: idea de tema, referente de estilo (catálogo, sin pedir estilo solo) y anuncio a replicar (→ sesiones de anuncios).

**Director (modelo: `/api/cron/aprendizaje` del agente, que mide, propone y aplica solo lo permitido):**
- Mandato aprobado una vez por Byron en la ficha de marca (metas, núcleo/prueba, límites de decisión). Toda decisión es una regla sobre
  números del sistema con su origen (regla C); el modelo solo escribe indicaciones creativas, nunca números. Todo queda en bitácora y se
  puede deshacer. Resumen semanal a Byron por WhatsApp.
- Diario: medir, cumplimiento, cola y fallos. Semanal: estilos tras 4 pruebas (núcleo / v2 / archivar), pesos de ganchos, horarios, temas.
  Mensual: mezcla del embudo (descubrimiento / confianza / venta) según metas y leads.
- Decide solo: rotación, ganchos, temas, horarios dentro de sus turnos, pasar a v2, núcleo o archivo por la regla aprobada.
  Con «dale»: pilares, metas, marcas, gasto en Meta, mensajes a clientes, retirar un núcleo, estilos nuevos fuera del cupo.

## 5. Solicitudes a otras áreas
| Para | Qué |
|---|---|
| Sesión de reels / motor (`postpro-321`) | La regla de la Mona Lisa ya está en `motor/estilos.py`, pero Byron ve estilos «totalmente diferentes» al referente (ej.: prefirió Plantas animadas a su v2). Propuesta: que la creación del estilo no termine sin `salida/lado_a_lado.jpg` y que la ficha del estilo muestre referencia y ejemplo lado a lado para que Byron apruebe la fidelidad. |
| Sesión de producción / panel de marca | Byron pidió un **panel de control** al configurar la creación de reels y carruseles: turnos, núcleo/prueba, ficha de uso del estilo y dirección creativa editables con su `<Ayuda>` (hoy viven solo en datos). |
