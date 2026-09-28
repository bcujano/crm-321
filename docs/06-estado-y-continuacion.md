# 06 · Estado actual y punto de continuación

> **Para la próxima sesión de Claude:** lee este documento completo antes de hacer nada. Aquí está exactamente dónde quedó el trabajo, qué falta y en qué orden. No le preguntes a Byron nada que ya esté respondido aquí.

**Última actualización:** 2026-09-26 (hora de Ecuador).

---

## 1. Dónde estamos

El proyecto es el **Departamento de Marketing IA** de 321 INMO: una pestaña **Marketing iA** dentro del CRM (`crm.321archlab.com/marketing-ia`) que investiga, planifica, produce, publica y hace publicidad. Byron solo gerencia 1–2 veces al mes.

| Fase | Qué incluye | Estado |
|---|---|---|
| 0 | Bot de comentarios y DMs de FB/IG por webhooks + alertas | ✅ En producción |
| 1 | Motor de contenido + calendario en el CRM | ✅ En producción |
| 2 | Fusión Post Pro + Contenido IA, UGC con avatar, historias, motor asíncrono | ✅ En producción |
| 2b | AdsBoom dentro de Marketing iA, jerarquía de 4 secciones, color de acento único, personaje fijo Byron 2.0 | ✅ Desplegado |
| 3 | **Director de marketing**: competencia, métricas, tendencias, Plan del Mes, informe | ✅ **Activo.** Solo falta que Byron apruebe el Plan de octubre |

## 2. Fase 3: estado (cerrada salvo la aprobación de Byron)

Hecho el 2026-09-19: SQL 032 aplicado (16 competidores) · primera medición (17 cuentas, 0 errores) · corrección del motor (commit `0f31313`: no regenera planes aprobados, `solo_nuevo`, prompt sin testimonios inventados y con cantidades exactas) · workflow Director **activo** (lunes 8:00 métricas; día 24 9:00 plan del mes siguiente solo si no existe, y correo solo si se inició) · re-exportado a `n8n/workflows/`.

**Plan de octubre 2026 en `borrador`:** 27 piezas (9 reels, 18 estáticas), 146,8 de 537 créditos, 0 UGC, fichas reales (Le Paysage, Suite Cabina 1, LP 103).

**Único pendiente:** Byron lo revisa en **Marketing iA → Estrategia → Plan del mes** y lo aprueba o pide ajustes (el botón de ajustes regenera con sus comentarios). Si el día 24 el plan de noviembre sale corto de reels, ver T15 en `05`.

## 2-0. PUNTO EXACTO DE CONTINUACIÓN (fin de sesión 2026-09-19 noche)

**Lee primero `docs/08-mapa-del-sistema/00-LEEME.md` (cómo funciona todo) y `docs/07-plan-crm-agentico.md` (plan). No preguntes a Byron qué existe.**

### Hecho y desplegado en esta sesión (detalle en `docs/04`)
1. Fase 3 (Director) activa; AdsBoom IA ("Publicidad iA" en la UI), skills de marketing, lanzamientos automáticos, rediseño.
2. Auditoría completa → mapa del sistema (`docs/08`).
3. **Fase S (saneamiento) cerrada:** RLS públicas cerradas (SQL 034), rutas protegidas, firmas Retell/Twilio, secretos del CRM
   rotados (credencial n8n `CRM 321 n8n`), Twilio → `crm.321archlab.com` (entrantes funcionan, también por WhatsApp: 9/10),
   11 pestañas de Obras/Airbnb reparadas, publicador sin duplicados, citas sin desfase, briefing diario 8:00 corregido.
4. **CRM agéntico, entrega 1** (SQL 035): barra "Pregúntale al gerente" arriba de cada pantalla + panel acoplado (sin burbujas),
   9 gerentes por departamento, sección Super Agente, 14 herramientas por rol, tope IA $50/mes (`ia_uso`).
5. **CRM agéntico, entrega 2** (SQL 036, CRM `31457e3`, desplegado): `lib/notificar.ts` (info→campana, importante→WhatsApp,
   critica→llamada), agente Retell **GERENTE 321** `agent_968a56f596a1614ff225a3d83b` (LLM `llm_4b3a57640c5958a697a1594d8374`),
   Vercel `RETELL_GERENTE_AGENT_ID` y `DIRECCION_TELEFONO=+593963987124`, `lib/reuniones.ts` (webhook: resumen, decisiones,
   tareas, WhatsApp de confirmación; si no contesta → WhatsApp), `/api/notificaciones`, `/api/reuniones`, `/api/cron/vigia`
   (cron Vercel 14:00 UTC, máx. 1 llamada/día), campana junto a la barra, página `/registro-reuniones`.

### Siguiente paso EXACTO (actualizado 2026-09-27, noche · cierre de sesión)

> **⚡ Todo el estado y el orden de ataque están en `12-pendientes.md`, bloque «ARRANQUE DE SESIÓN».**
> Lo de la tarde y la noche del 27-sep está en `04`, entradas (9) a (14). La (11) cambió cómo se
> clasifican los leads, de dónde salen los precios y cómo trabaja el agente de WhatsApp.
> Etiqueta de cierre: `cierre-sesion-2026-09-27`. No hay SQL pendiente ni procesos a medias.

### Siguiente paso EXACTO (2026-09-27, mañana · histórico)

> **⚡ LEE `12-pendientes.md` desde arriba: tiene un bloque «ARRANQUE DE SESIÓN» que resume el estado
> en media página.** Este documento (`06`) es el porqué; el `12` es qué hacer ahora.

#### Estado del código
- CRM: `C:\dev\crm-321`, rama `main`, commit **`45fc98d`**, subido a `bcujano/crm-321`.
  Desplegado con `npx vercel --prod --yes` y verificado en producción. **Árbol limpio.**
- Motor: `bcujano/postpro-321`, vivo en Railway (`postpro.321archlab.com` responde 401 sin secreto).
- **No hay SQL pendiente.** Nada de lo construido necesitó migración.
- Etiquetas de esta jornada, de la más nueva a la más vieja:
  `datos-verificables-2026-09-27` · `cruce-datos-2026-09-27` · `lecturas-v2-2026-09-27` ·
  `R1-R7-lecturas-y-mapa-2026-09-27` · `antes-R1-lecturas-2026-09-27` ·
  `bloqueA-seguridad-2026-09-27` · `antes-bloqueA-seguridad-2026-09-27`.
  Revertir: `git checkout <etiqueta>` + `npx vercel --prod --yes`.

#### Lo que cambió de fondo en esta jornada (y hay que respetar)

**1. Todas las pantallas interpretan lo que muestran (R1, cerrada).** El bloque `<Lecturas>` está en
Hoy, Pipeline, Leads, Seguimientos, Agenda, Reportes, Admin Airbnb, Catálogo, Consulta de predio,
Oportunidades, Valor del suelo, Estudio ACM, Avalúos, Index y Panel. Es **plegable y cerrado por
defecto**, no repite lo que ya está en pantalla, dice qué decisión sale y **con qué cruzarlo**.
Las lecturas viven en `lib/lecturas.ts`, `lib/lecturas-municipio.ts` y `lib/lecturas-mercado.ts`.
Solo falta Resultados de marketing, que la recibe cuando se construya (C1).

**2. Nació el Cruce de datos 321** (`/cruce`, en Mercado bajo el Index). Seis cruces, cada uno con su
fórmula escrita y el criterio de la industria con su fuente. Se entra desde cualquier lectura con
`?c=<id>` y el cruce llega calculado; además acepta el **caso concreto** que le manda otra herramienta
(`?origen=&etiqueta=&suelo=&cos=&presupuesto=&venta=&arriendo=`) y lo compara contra el mercado.

**3. Los datos se depuran antes de concluir.** Dos criterios nuevos que no se negocian:
- **`lib/demanda.ts`**: la cartera de leads viene de una campaña de suites container de $23.000
  (34 de 78 leads traen ese valor exacto). Nunca se promedia toda la cartera: se separa por familia de
  producto y se pondera por calidad del dato (cotización emitida > lead que avanzó > declarado).
  Resultado real: cargotectura $50.000, vivienda $21.000, arriendo sin datos suficientes.
- **Un precio de zona con menos de 30 anuncios es un indicio, no una medición**: sale en gris, se
  muestra marcado y no encabeza rankings ni sostiene conclusiones.

**4. Cuatro reglas de producto quedaron escritas en el `CLAUDE.md` del CRM**, a pedido de Byron:
icono de ayuda en todo término · bloque de lecturas en toda pantalla con datos · ningún número escrito
por un modelo de lenguaje · lenguaje de usuario, no de desarrollador.

#### Bugs que se encontraron probando con datos reales (no leyendo código)
| Bug | Estado |
|---|---|
| Admin Airbnb reportaba **200 % de ocupación** (sumaba noches por reserva en vez de días ocupados) | ✅ corregido; el solape se cuenta aparte y se avisa |
| **El cotizador por WhatsApp devolvía 500 en toda llamada** (`responseMode` mal): no funcionaba | ✅ corregido; **falta probarlo con una cotización real de punta a punta** |
| El Index guardaba los precios **sin la cita**, con la fuente en «investigación web» a secas | ✅ corregido y re-medido con enlace |
| El Pipeline tenía **16 px de separación horizontal contra 6 verticales** | ✅ 6 y 6, medido en producción |

---

### Siguiente paso EXACTO (actualizado 2026-09-27, cierre de sesión)

> **⚡ LEE PRIMERO [`12-pendientes.md`](12-pendientes.md).** Ahí está **la lista única** de todo lo que
> queda abierto en el sistema, desde el inicio del proyecto: seguridad, operación en riesgo, los 25
> encargos del recorrido de Byron, los 9 pendientes numerados, los datos que faltan y el orden de
> ataque. Este documento (`06`) queda como **el porqué y el contexto**; el `12` es **qué hacer ahora**.
>
> Lo de abajo se conserva porque explica cómo se llegó aquí y qué decisiones ya están cerradas.

### Siguiente paso EXACTO (actualizado 2026-09-26, cierre de sesión)

**Lee primero `docs/11-sesion-2026-09-26.md`: explica el POR QUÉ de todo lo que sigue, los bugs encontrados y
las decisiones que Byron ya cerró.** Después `docs/10-sesion-2026-09-20.md` para el contexto de voz y mercado.

#### Estado del código (todo desplegado y verificado en producción)
- CRM: `C:\dev\crm-321`, rama `main`, último commit **`e44617c`**, subido a `bcujano/crm-321`.
  Desplegado con `npx vercel --prod --yes`.
- Motor: `bcujano/postpro-321`, commit **`80b61ef`**, vivo en Railway.
- **No hay SQL pendiente.** Nada de lo construido necesitó migración: las simulaciones y los estudios
  de factibilidad se guardan en `avaluos` con su `tipo`, y las series nuevas en `index_series`.
- **La documentación vive en `bcujano/crm-321`, carpeta `docs/`.**
- Etiquetas de restauración del 2026-09-27, de la más nueva a la más vieja:
  `factibilidad-2026-09-27` · `simulador-honesto-2026-09-27` · `recorrido-bloque3-2026-09-27` ·
  `recorrido-bloque2-2026-09-27` · `recorrido-bloque1-2026-09-27` · `municipio-datos-tal-cual-2026-09-27` ·
  `antes-fix-municipio-2026-09-27` · `antes-bloqueA-nav-2026-09-27`.
  Y del 26: `arriendos-index-listo-2026-09-26` · `docs-en-crm-2026-09-26` · `antes-mudanza-docs`.
  Revertir: `git checkout <etiqueta>` + `npx vercel --prod --yes`.

#### RIESGO ABIERTO · saldo de Twilio
El saldo bajó a **$25,51** (estaba en $34,60 el 19-sep). Fue una **suspensión por saldo** la que borró la
troncal SIP y dejó las llamadas rotas durante semanas (`docs/10` §1). Recargar antes de que se repita.
Verificado el 2026-09-26: la troncal `TKd688831f…` existe, el **+1 858 298 3992** está importado en Retell y su
`voice_url` apunta a `crm.321archlab.com/api/retell/inbound`.

#### Terminado en estas sesiones (no rehacer)
1. **Avalúos v2** — normativa del Municipio, comparables automáticos con citas, fotos con visión, alÍcuotas,
   valor de realización, informe profesional en PDF/Word/Excel.
2. **Navegación nueva** — 6 categorías, Super Agente fijo arriba, plegado automático (solo se abre la categoría
   donde estás), etiqueta `321` para lo exclusivo, Citas renombrada a **Agenda**.
3. **Mercado en pantallas propias** — `/mercado/acm`, `/mercado/avaluo`, `/mercado/index`, `/mercado/simulador`.
4. **Marketing en páginas propias** — `/marketing/[seccion]`: estrategia, contenido, estudio, publicidad.
5. **Categoría MUNICIPIO** — `/municipio/predio`, `/municipio/lotes`, `/municipio/suelo`.
6. **Index 321 reconstruido** — 5 pestañas, conclusiones de negocio calculadas, semáforo de frescura, Excel de 8 hojas.
7. **IRM oficial** — enlace directo con identificadores copiables (el PDF no se puede bajar: hay captcha).

#### PENDIENTE 0 · MUDANZA DE LA DOCUMENTACIÓN — ✅ HECHA EL 2026-09-26

**Ya no hay nada que hacer aquí.** La documentación (`docs/` 01 al 11 + `08-mapa-del-sistema/`) vive desde el
2026-09-26 en el repositorio **`bcujano/crm-321`, carpeta `docs/`**. Es la brújula del sistema y está donde
está el 90 % de lo documentado.

- **Por qué se movió:** nació en `listapro/`, o sea en `bcujano/postpro-321` (el repo del motor), cuando el
  proyecto era solo el motor de contenido. Quien clonaba `crm-321` no encontraba ninguna documentación.
- **Qué quedó en el repo del motor:** dentro de `listapro/`, la carpeta de documentación conserva solo un
  `README.md` de reenvío con la fecha.
  La historia de git de los 22 commits sigue ahí y se puede consultar; no se arrastra entre repos.
- **Rutas actualizadas:** el `CLAUDE.md` del proyecto (`REDES SOCIALES AUTOMATICAS\CLAUDE.md`), el
  `CLAUDE.md` del CRM, los 5 archivos de la memoria del proyecto y los enlaces cruzados internos.
  Verificado con un grep de la ruta vieja sobre los dos repos, el `CLAUDE.md` y la memoria: **cero coincidencias**.
- **El archivo puente** `crm-321/docs/00-DONDE-ESTA-LA-DOCUMENTACION.md` se borró: ya no hace falta.
- **No se renombró `bcujano/postpro-321`:** Railway despliega el motor desde ese repo.
- Puntos de restauración: `antes-mudanza-docs` y `docs-en-crm-2026-09-26`, en los **dos** repos.

**Regla de comunicación que salió de aquí:** al decir «commiteado» o «subido», nombrar siempre **qué
repositorio y qué carpeta**.

#### Lo que sigue, EN ESTE ORDEN

**1. Precios de arriendo de las 8 zonas del Index — ✅ HECHO el 2026-09-26.**
   Las **8 zonas** tienen venta y arriendo, y la rentabilidad sale para las 8 (Quito centro 10,44 % · Valle de
   los Chillos 9,77 % · Puembo 7,39 % · Cumbayá 6,96 % · Tumbaco 6,87 % · Quito norte 6,84 % · Conocoto
   6,33 % · Calderón 5,81 %). Se hace con el botón **«Arriendos»** de `/mercado/index` o con
   `POST /api/index-mercado {"parte":"arriendos"}`, que es una parte **aparte** de `sectores` a propósito.
   Costo real medido: **~$0,048 por zona** (~$0,39 las 8), no los $0,03 que decía este documento.
   El detalle, la causa raíz y la trampa de los acentos en `curl`, en `docs/04`.

**2. PDF del Estudio de mercado (ACM) + gráficos** *(bug que entrega datos equivocados a un cliente)*
   - Archivo: `src/components/mercado/EstudioPanel.tsx`, función `exportarPDF`.
   - **Causa confirmada:** jsPDF con Helvetica estándar solo entiende WinAnsi. Todo carácter tipográfico se rompe.
     El guion largo desaparece y pega los números: *"casas de 3–5 dormitorios"* salió como **"casas de 35
     dormitorios"**; *"US$ 6.000–30.000"* salió como **"US$/6/000 30/000"**; *"Ambato–Riobamba"* como
     **"AmbatoRiobamba"**. Está en el PDF `estudio-mercado-riobamba.pdf` que envió Byron.
   - Arreglar: incrustar una fuente con soporte Unicode (o normalizar el texto antes de escribirlo), renderizar el
     markdown de verdad (títulos, viñetas y **tablas con `jspdf-autotable`**; hoy los `---` y los `|` se imprimen
     literales), y poner cabecera, pie y número de página en **todas** las páginas (hoy solo la 1 tiene la franja).
   - Gráficos que pidió Byron, en orden de utilidad: **brecha oferta–demanda** (presupuesto de sus leads contra el
     ticket publicado), precio por m² por zona, tendencia, mezcla de la oferta y tabla de anuncios con enlace.

**3. Prospector nuevo, construido desde cero DENTRO del CRM**
   - Byron fue explícito: *"no quiero HTML, te di HTML solo para que veas el sistema"*. Se construye en Next.js.
   - Tres motores en una sola pantalla:
     a) **Catastro** `321` — ya funciona en `lib/municipio.ts` (`buscarPredios`, `consultarSRI`). Solo hay que
        conectarlo a Prospección para que caiga como prospecto con origen y base legal.
     b) **Empresas** — Google Places. Byron confirmó que **tiene $300 de crédito, así que es costo cero**.
     c) **Perfil** — «¿a quién le vendo esto?», ya existe en `/prospeccion`.
   - Sumar del HTML de Byron: registro en vivo, barra de progreso, filtro, orden y exportar CSV.
   - **ATENCION - ANTES DE CONECTAR NADA, arreglar esto (sigue abierto):**
     - La **API key de Google Places está en texto plano** dentro del nodo «Preparar Grid» del workflow n8n
       `AXvBxp20t3RoaW4o` («Prospector Masivo v2 · Google Places API»), y queda copiada en cada ejecución guardada.
     - Los webhooks `/webhook/prospector-masivo` y `/webhook/prospector-ai` de
       `primary-production-ed243.up.railway.app` **no piden autenticación** y aceptan cualquier origen.
       Se comprobó llamando al primero desde la terminal sin credenciales: respondió 200 y se ejecutó.
     - La página `emprendimientum.com/prospector/` está publicada y en su código fuente se leen las dos URLs.
     - **Solución acordada:** que el CRM llame a Google directo con la key en Vercel, y **archivar los dos
       workflows de n8n**. Así no queda puerta abierta. Rotar la key en la consola de Google.

**4. Simulador de inversión (nuevo, dentro de Mercado)**
   - El de ROI (`/calculadora-roi`) **es solo para proyectos con contenedores y no se toca**.
   - El nuevo: se mete un monto y una parroquia y dice qué comprar, a qué precio, qué renta esperar, el retorno
     bruto y en cuántos años se repaga. Lee del Index (`rentabilidadPorSector`) y del suelo del Municipio.

**5. Desarrollo inmobiliario — ✅ HECHO el 2026-09-27: `/municipio/factibilidad`**
   Tres escenarios, flujo de caja mes a mes, VAN, TIR y **exposición máxima de caja**, que es el número
   que de verdad decide si se puede tomar un proyecto. `lib/factibilidad.ts` son fórmulas: ninguna IA
   toca los números. Trae el lote del Municipio por número o clave, pega el precio de venta del Index
   de cada zona con un clic y dibuja el contorno del lote. Se guarda en `avaluos` con
   `tipo = 'factibilidad'`, sin tablas nuevas. Vive en **Municipio**, no en Mercado, porque empieza
   donde empieza un proyecto — y Mercado ya tenía sus 5 ítems.
   **Supuesto conservador que conviene conocer:** el costo se aplica al área **bruta** y el precio de
   venta solo al área **vendible**. Si el proyecto vende parqueaderos y bodegas aparte, hay que subir
   el precio por m² o la eficiencia vendible para que el modelo refleje eso.
   *Queda abierto:* conectar el resultado con el método residual del avalúo.

**5-bis. (original) Desarrollo inmobiliario** *(el enfoque nuevo que pidió Byron)*
   - Factibilidad de proyectos, mezcla de unidades, velocidad de absorción y flujo de caja del promotor (VAN, TIR,
     utilidad, exposición máxima de caja), con tres escenarios y conexión al método residual del avalúo.
   - **La base ya está lista:** `edificabilidad()` de `lib/geoquito.ts` da el área máxima construible, y el costo
     del m² construible ya se calcula en `/municipio/predio`.
   - Se guarda en `avaluos` con `tipo = 'factibilidad'`. Sin tablas nuevas.

**6. Remates judiciales**
   - `remates.funcionjudicial.gob.ec` responde 200 y es sitio oficial del Estado (no es un portal privado, no
     aplica la prohibición de raspar). **Falta encontrar su API**: es una SPA, hay que abrirla con el navegador
     integrado y leer `read_network_requests`.
   - Sirve para el buscador de oportunidades: predios en remate que 321 pueda tomar.

**7. Más capas del Municipio que ya están identificadas y sin usar** (ver `docs/11` §1)
   - **5.827 puntos de precio real investigado por el Municipio** y la **serie histórica 2017-2025**: es la mejor
     materia prima para que el Index tenga histórico propio sin depender de portales.
   - Inversión pública por parroquia, equipamientos, mancha urbana por año, banco de suelos.

**8. WhatsApp Business Calling de Meta** (número 593963970078) — pendiente desde el 20-sep, sin avance.

**9. Airbnb IA y carga de datos reales en Obras** (tareas, hitos de cobro, asistencia) — pendiente desde el 20-sep.

### RECORRIDO DE BYRON DEL 2026-09-26 (noche) · 25 encargos

> Byron recorrió el CRM entero y dictó todo esto de una vez. Está aquí completo para que ninguna
> sesión pierda un pedido. **Lo marcado ✅ ya se hizo; lo demás está abierto.**
> La regla que ordena todo el recorrido es la R1: no es cosmética, cambia qué construimos.

#### R1. REGLA TRANSVERSAL · todo resultado se interpreta solo — ✅ lecturas calculadas en Hoy; falta el resto de pantallas
En **cada** dashboard, tabla, gráfico y resultado del CRM tiene que decir **cómo se interpreta** y **qué
significa para la empresa y la operación**. Palabras de Byron: *"que esos resultados, data, dashboards
sean una herramienta para tomar decisiones y saber lo que está pasando y prever lo que va a pasar"*.
No es un tooltip: es una lectura escrita al lado del número, del estilo de las conclusiones del Index
(`lib/index-lectura.ts`), que ya cumple la regla y sirve de modelo: **cada lectura es una cuenta sobre
datos que el sistema ya tiene, lleva su fuente y dice para quién sirve; ninguna la escribe un modelo
de lenguaje**. Aplicar ese patrón en Hoy, Pipeline, Reportes, Resultados de marketing, Obras, Airbnb,
Simulador y Panel.

#### R2. El Dashboard pasa a llamarse **HOY** y encabeza la barra — ✅ Dashboard → Hoy, suelto y primero de la barra
- Sale de la categoría Ventas y ocupa el primer lugar de la barra, donde hoy está Super Agente.
- Es lo primero que se abre al entrar.
- Tiene que traer **todo lo necesario para saber cómo está la empresa** y estar al nivel del CRM de hoy.
- Incluye **Noticias** (ver R18).

#### R3. El botón Super Agente baja — ✅ Super Agente al pie, encima del nombre de usuario
Va **al final de la barra lateral, justo encima del nombre de usuario**. Deja de ser el primer botón.

#### R4. Pipeline · la etapa "perdido" está desubicada — ✅ las 8 etapas en un solo tablero; antes había que bajar media pantalla para ver Perdido
No entra en la pantalla. Arreglar el ancho o el desplazamiento del tablero.

#### R5. Secuencias de seguimiento (pendiente nuevo)
Byron quiere desarrollarlas. Hoy existen `post_contacto`, `post_cotizacion` y `post_videollamada`.

#### R6. Prospección · que sea funcional y entendible, sin degradarla — ✅ motor de catastro + SRI a costo 0, y la pantalla explica los motores y las pestañas
Byron: *"me gusta la lógica y la potencia… ahorita la veo y no la entiendo"*.
- Explicar en pantalla, en simple, qué hace la herramienta y qué son los estados
  (`todos · nuevo · contactado · respondió · convertido · descartado`), que hoy no se explican en ninguna parte.
- **Más fuentes, sin violar la ley y siempre citando:** hoy todo sale de una sola búsqueda web. Sumar
  fuentes oficiales (**SRI**, catastro del Municipio, compras públicas) y empresa privada con dato público.
  **El catastro + SRI ya está construido** en `lib/municipio.ts` (`buscarPredios`, `consultarSRI`) y solo
  falta conectarlo a Prospección: da razón social, RUC, representante legal y dirección.
- Antes de tocar nada: **rotar la API key de Google Places** y **archivar los dos webhooks abiertos de n8n**.

#### R7. Mapa en avalúo y en toda herramienta donde sirva — ✅ mapa de Google con el contorno del lote en Consulta de predio y en Avalúos. Falta en Oportunidades, Propiedades y ACM
Poder **ubicar el predio en un mapa**. Aplica a Avalúos, Consulta de predio, Lotes, Propiedades y ACM.

#### R8. Avalúos · los formularios no se entienden — ✅ guía desplegable de métodos y pesos
Byron hizo un avalúo y **no supo qué hacer con Métodos y pesos ni con los comparables**. Hay que guiarlo:
qué es cada peso, cuándo se pone en 0, qué cambia si se mueve, y valores por defecto sensatos por tipología.

#### R9. Avalúos · faltan los datos del informe en el formulario inicial — ✅ bloque Datos del informe, determinístico, en la primera página
Nombre del solicitante, del propietario, etc. Hoy no hay dónde ponerlos y el informe sale sin ellos.

#### R10. Avalúos · falta la tipología **edificio** — ✅ tipologías edificio y bodega

#### R11. Avalúos · falta el campo número de predio / clave catastral — ✅ campo de número de predio o clave catastral, con prioridad
Con ese dato el CRM ya puede traer solo superficies, avalúo municipal, normativa y AIVA. Es el mismo
buscador de `/municipio/predio`, que ya funciona.

#### R12. Avalúos tiene que ser la herramienta estrella — ⚠️ en curso: arregladas dos fallas de exactitud (relectura del predio exacto y área de escritura ×100)
*"súper pro y precisa… no me sirve si el informe arrojado lleva datos incorrectos"*. Byron está conforme
con la forma; el trabajo es de exactitud. Ver R19: dos bugs del Municipio ya ensuciaron un informe.

#### R13. Diferencia entre Estudio ACM y Avalúo — ponerla EN PANTALLA — ✅ componente AcmOAvaluo en las dos pantallas de Mercado
Están en `/mercado/acm` y `/mercado/avaluo` y hoy nada dice en qué se diferencian.
El ACM responde *«¿a qué precio sale esto al mercado?»* (una zona y un segmento, oferta y demanda,
informe comercial). El avalúo responde *«¿cuánto vale este inmueble concreto?»* (un bien, métodos
ponderados, valor y valor de realización, informe técnico que Byron firma).

#### R14. Index · dashboard con gráficos, métricas, barras y velas — ✅ tarjetas que llevan a su pestaña y gráfico de velas del suelo
Se mantienen las pestañas, y además **tarjetas en el dashboard que lleven a cada pestaña**.

#### R15. Index · data nacional, no solo Quito — ✅ 6 ciudades cargadas; Manta y Galápagos quedaron incompletos
Guayaquil, Cuenca, Ambato, Manta y **Galápagos**. *"Los inversores piensan también fuera de Quito."*
No hace falta que sea tan robusto como Quito, pero tiene que existir.
**Ojo:** GeoQuito es solo de Quito. Fuera de Quito hay que buscar el equivalente de cada municipio o
quedarse con búsqueda citada, y **decirlo en pantalla**.

#### R16. Simulador · registro de los cálculos hechos — ✅ registro de cálculos en avaluos, tipo simulacion_roi
Como superadmin/admin, poder ver dentro del simulador **las cotizaciones y cálculos que se han hecho**.

#### R17. Simulador · números sostenibles en una reunión — ✅ ocupación y tarifa investigadas con AirDNA/AirROI; el simulador prometía 2-3x de más
*"no quiero cosas sujetas a revisión humana porque el sistema se supone que debe cubrir funciones
humanas"*. Fuentes buenas para renta corta (tipo Airbnb) y lo que haga falta. **Sin sobrevender y con
honestidad**: dar el rango y la fuente, no una promesa.

#### R18. Noticias en Hoy y dentro del Index — ✅ noticias en Hoy y ya estaban en el Index
La sección `/noticias` se queda tal como está, además.

#### R19. Consulta de predio · falta exprimir el Municipio — ✅ los bugs, abierto lo demás
Byron probó con las coordenadas del **Parque La Carolina** y salieron números absurdos.
**Arreglado el 2026-09-26:** el COS llegaba **×100**. El PUOS dice "V" (variable) y el respaldo del
PUGS 2024, que ya viene en porcentaje, se multiplicaba por 100: La Carolina salía con COS PB 1000 % y el
predio del avalúo de Byron imprimía **5000 %** donde el Municipio dice **50 %**. Ojo: el **COS total
(CUS)** del PUOS, 400 % en ese predio, **siempre estuvo bien**; la capa PUGS no publica COS total.
Además, `arterrpredio` llega en algunos predios sin el punto decimal (58.816.412 por 588.164,12):
**no se corrige, se avisa**, y los cálculos usan el área de lote. Regla de Byron al revisar el arreglo:
**los datos del Municipio llegan al CRM tal cual, sin topes ni conversiones.** Detalle en `docs/04`.
**Sigue abierto:** sumar las capas del Municipio ya identificadas y sin usar (5.827 puntos de precio
investigado, serie histórica 2017-2025, inversión pública por parroquia, equipamientos, mancha urbana,
banco de suelos).

#### R20. "Lotes y oportunidades" necesita un nombre corto que venda — ✅ ahora se llama Oportunidades

#### R21. Categoría Operación · ponerla al nivel del CRM — ✅ Obras dice por qué está en ceros y Propiedades enlaza con Municipio, Avalúos y ACM
Propiedades, Catálogo 321, Admin Airbnb y Obras: revisar, modernizar, **corregir los errores que haya**,
repotenciar y **conectarlas con el resto del CRM** de todas las formas que aporten.
*El mapa (`docs/08`) ya registra que Obras y Admin Airbnb quedaron a medias.*

#### R22. Marketing · Publicidad con entorno propio — ✅ Publicidad iA con pantalla propia
Hoy `/marketing/estrategia`, `/contenido`, `/estudio` y `/publicidad` **montan el mismo componente**
(`src/app/marketing/[seccion]/page.tsx` renderiza `MarketingIAPage`), por eso Publicidad no se siente
independiente. Contenido debe abrir lo que abre hoy **sin AdsBoom**, y Publicidad su propio entorno.

#### R23. Marketing · Resultados al nivel del CRM
*"métele todos los juguetes, quiero poder gerenciar el marketing desde aquí."*

#### R24. Dirección · Reportes y Registro de reuniones vuelven a la barra — ✅ Reportes y Reuniones en la barra, dentro de Dirección
Con su sección propia, en vez de estar enlazados dentro del Panel.

#### R25. Panel · los "mensajes bloqueados" tienen que ser una alerta que se entienda — ✅ cada incidencia con su solución, marcada Falla o Decisión
Hoy aparecen como avisos sueltos. Byron quiere **ver qué del sistema no está funcionando** y que
**cada problema venga con su solución propuesta**, no solo con el aviso.

#### Cosas que NO hay que volver a preguntar ni investigar
- Byron **sí** emite avalúos. El foco es la precisión, no los descargos.
- **Nada de scraping de portales inmobiliarios.** Plusvalía, Properati, Mitula, Remax, eXp/Tokko y OMNI MLS están
  descartados de forma definitiva.
- **API de Wasi / ACBIR Guayas: NO aprobada.** No se vuelve a mencionar.
- Solo **fuentes oficiales + búsqueda con citas + datos propios**. Todo número con fuente verificable.
- El IRM **no se puede descargar**: tiene captcha. Ya se entrega el enlace con los identificadores copiables.
- Cargotectura = **contenedores habitables y construcción modular**.
- Costo cero al máximo; decir siempre el costo mensual antes de proponer.

### Decisiones vigentes de Byron (no volver a preguntar)
Voz: salientes por Twilio +1 858 298 3992 (PSTN a Ecuador), entrantes por WhatsApp a ese número; sin chip nuevo. Tope IA ~$50.
Agentes mueven pipeline y envían con supervisor. Avisos: llamada y luego WhatsApp a +593963987124. Nómina mixta. Documentos
exportables en varios formatos y con firma electrónica. Competencia Airbnb a costo cero cada ~2 días. No tocar prospectores
de Emprendimientum ni el token de Meta por ahora. UI sin burbujas: integrado y sobrio, misma paleta.

## 2a. (anterior) mapa del sistema hecho → plan del CRM agéntico
- **Mapa completo del sistema:** `docs/08-mapa-del-sistema/00-LEEME.md` (auditoría de solo lectura de todo: CRM, voz
  Retell+Twilio, n8n, Supabase, Railway, Vercel, repos hermanos). Incluye la lista P0/P1/P2 de correcciones (ninguna aplicada).
- **Plan:** `docs/07-plan-crm-agentico.md`. Orden: **S (saneamiento)** → F0 legal → F1 cimientos (+ portar lo de laundry-vip) → F2…
- Esperando que Byron autorice empezar por la fase S.

## 2b. DESPLEGADO (2026-09-19 madrugada): AdsBoom IA + skills + lanzamientos + rediseño

> SQL 033 aplicado, motor en `main` (`a35ece7`) y CRM en Vercel prod (`603f2b6`). Plan de prueba de AdsBoom para Le Paysage en borrador. Falta: revisión visual con Byron y el primer lanzamiento real.

Todo en ramas locales `adsboom-y-rediseno` (motor: commit `8f80731`; CRM `C:\dev\crm-321`: commit `603f2b6`). Puntos de restauración: etiqueta `restauracion-2026-09-19` en ambos repos.
- **Motor:** `motor/skills/` (playbook de hooks, carrusel, reel, caption, historia, anuncios Meta, segmentación; basado en coreyhaines31/marketingskills MIT), revisor de frases prohibidas, láminas de carrusel con texto, `lanzamientos.py` (ficha nueva con ≥3 fotos → carrusel + historia a 0 créditos + reel como "propuesta"), `adsboom.py` (plan → aprobación → creativos en serie, Higgsfield primero, respaldo de pago visible), endpoints `/api/motor/adsboom/{plan|generar}`.
- **CRM:** tarjetas "Planificación estratégica" y "AdsBoom"; AdsBoom con pestañas Administrador de anuncios (Meta en vivo) · Crear con IA · Campañas y modo manual; segmentación en formularios de Propiedades, Airbnb y Catálogo; estado `propuesta` en Contenido IA; `create_adset` con optimización CONVERSATIONS opcional; rediseño (Inter + Newsreader, KPIs, píldoras, saludo) sin cambiar la paleta.
- **Orden de despliegue (no alterar):** 1) Byron aplica `sql/033_adsboom_ia.sql` → 2) merge a `main` y push del motor → 3) `npx vercel --prod` del CRM → 4) verificar con Byron logueado → 5) docs 04/05 y memoria.
- **Revertir:** motor `git reset --hard restauracion-2026-09-19` + push; CRM `git checkout restauracion-2026-09-19` + `npx vercel --prod`. El SQL 033 solo agrega columnas/tabla (no hace falta revertirlo).

## 3. Piezas de prueba pendientes de la decisión de Byron

Están en **Marketing iA → Contenido IA → Por aprobar**. Byron decide si las aprueba o las cancela; el sistema no las toca.

| Pieza | Fecha programada | Nota |
|---|---|---|
| Carrusel Le Paysage | lun 21-sep 19:00 | La instrucción decía "PRUEBA DEL SISTEMA": revisar que no aparezca en el caption |
| Reel Le Paysage (Kling) | mar 22-sep 19:00 | — |
| Historia Le Paysage | mié 23-sep 19:00 | Solo Instagram |
| UGC "letrero Se Vende" | jue 24-sep 19:00 | Guion más suave de lo pedido; se puede regenerar. Se generó con el avatar anterior (antes de fijar Byron 2.0) |

## 4. Reglas de Byron (no negociables)

- **Costo mínimo:** evaluar primero el costo mensual. Higgsfield se usa **solo por el CLI** (créditos del plan). Nunca la API de pago.
- **Personaje único:** el sistema **nunca elige ni crea** personajes o avatares. Siempre el Soul **Byron 2.0** (`a9238991-3620-4d2c-8263-7fe6ccdf045c`) y el avatar parlante **Byron 2.0** (`4830213f-c56a-4770-9137-ca68110178e6`). Si faltan, la pieza falla con alerta.
- **No inventar propiedades:** las piezas del CRM usan fotos reales y solo los datos de la ficha (listas blancas de campos).
- **Textos para copiar, siempre en el chat.** Nunca abrir Bloc de notas.
- **Una misma línea gráfica en todo el CRM:** color `accent`, tarjetas `bg-white rounded-xl border border-border` y pestañas con subrayado. Nada de colores de marca sueltos (el fucsia de Post Pro/AdsBoom ya se reemplazó).
- **Líneas de negocio del contenido:** inmobiliario, cargotectura, marca personal. Muebles y decoración quedan fuera por ahora.
- **Ritmo acordado:** 5 posts + 2 reels por semana; como máximo 1 UGC por semana (es caro).
- **Proceso profesional:** probar con datos simulados → activar → verificar con un evento real → documentar → re-exportar el workflow.

## 5. Mapa rápido del sistema

- **CRM** (`C:\dev\crm-321`, Next.js en Vercel; desplegar con `npx vercel --prod --yes`). Código de Marketing iA en `src/app/marketing-ia/`:
  - `page.tsx`: secciones y sub-pestañas.
  - `EstrategiaPanel.tsx`: Fase 3.
  - `CalendarioMes.tsx`, `DetallePieza.tsx`, `FormContenido.tsx`: Contenido IA.
  - `PostProPanel.tsx`: Estudio manual, el antiguo Post Pro.
  - `AdsBoomPanel.tsx`: Publicidad, el antiguo AdsBoom.
  - APIs: `src/app/api/contenido-ia/route.ts` y `src/app/api/marketing-ia/estrategia/route.ts`.
  - Las rutas `/post-pro`, `/contenido-ia` y `/ads-manager` redirigen.
- **Motor** (`listapro/motor/`, servicio Railway `postpro-321`; se despliega solo al hacer push a `main` de `bcujano/postpro-321`):
  - `motor.py`: produce las piezas.
  - `director.py`: Fase 3.
  - `higgsfield.py`: CLI, Soul y avatar fijos, cadena de modelos de video.
  - `redaccion.py`: textos con OpenAI.
  - `piezas.py`: diseño con Pillow y fuente Montserrat.
  - `api.py`: endpoints `/api/motor/procesar`, `/estado`, `/director/metricas` y `/director/plan`.
- **n8n** (`primary-production-ed243.up.railway.app`):
  - bot `EchRf4POS9wM5jXn`;
  - alertas `8L1IHgJRh8LU7Mfj`;
  - motor `Kl0fYMqT2vCYB8Kv` (cada 10 min);
  - director `VSiINByXjgCDpyca` (activo);
  - publicador `EUOjH9vDVTkvaGnl` (cada 2 min, llama a `/api/post-pro/schedule` del CRM).
- **Supabase** `ouvbfijqyzhqnbsddbxr`: `publicaciones_programadas` (cola única), `contenido_reglas` y, al aplicar el 032, las tablas `marketing_*`.
- **Secretos** (nunca en el repo):
  - Railway `postpro-321`: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `MOTOR_SECRET`, `HIGGSFIELD_SESSION_B64`, `HIGGSFIELD_SOUL_ID`, `HIGGSFIELD_AVATAR_ID`, `META_INSIGHTS_TOKEN`, `OPENAI_API_KEY`.
  - Vercel: `MOTOR_SECRET`.
  - n8n: credenciales `Motor Contenido 321`, `Meta Graph 321 INMO`, `OpenAi account` y `Gmail account`.
  - Los valores locales para pruebas están en `C:\dev\crm-321\.env.local`.

## 6. Después de la Fase 3 (backlog priorizado)

1. **Registro de interacciones del bot** (leads por canal) en Supabase, para medir y alimentar el informe mensual. Hoy solo queda en el historial de n8n.
2. **Informe mensual con métricas propias por publicación** (alcance y guardados vía `instagram_manage_insights`, que el token del CRM ya tiene).
3. **Validar la firma de Meta** (`X-Hub-Signature-256`) en el webhook del bot.
4. **Respaldo semanal automático de todos los workflows de n8n** (requiere crear una API key de n8n).
5. **Limpieza:**
   - eliminar el servicio Railway `webhook-321inmo`;
   - apagar el workflow muerto `jFCAj3fL3hYvblC7`;
   - borrar el avatar viejo "Byron" (`c642740d-…`) desde la web de Higgsfield, porque el CLI no tiene comando para borrarlo.
6. **Subir el repo del CRM a GitHub:** hoy está desplegado en Vercel, pero los commits solo están en local. Preguntarle a Byron antes de hacer push.
7. **Precio de la Suite Cabina:** el CRM dice $10.000 y un post dice $16.000. Confirmar con Byron y corregir la ficha.
