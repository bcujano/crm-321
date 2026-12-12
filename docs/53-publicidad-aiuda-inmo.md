# 53 · Publicidad de aiuda. INMO en Meta Ads (2026-12-11)

Byron: «empecemos con la publicidad para este sistema en Meta Ads y ya empezar a generar dólares». **Nada se enciende ni gasta sin su «dale».** Todo se arma EN PAUSA.

## 1 · Embudo y qué se mide
Anuncio → `/sistema?utm_…` (landing) → **demo en vivo** (`/demo`, sin registro) o **demo gratis** (`/registro?plan=FREE`) → mejora a Básico/Pro (pago) → renovaciones.

| Paso | Evento Meta | Dónde se manda |
|---|---|---|
| Entra a la landing | `PageView` + `ViewContent` («Landing aiuda INMO») | Pixel del navegador (`components/sistema/PixelInmo.tsx`, vía `layout.tsx` de `/sistema`, `/registro`, `/demo`) |
| Abre el demo | `Lead` («Demo aiuda INMO») | Pixel |
| Se registra (gratis o de pago) | `CompleteRegistration` (con `value` del plan) | Pixel **y** API de Conversiones con el mismo `event_id` (`lib/suscripciones/medicion.ts`) |
| Elige un plan de pago | `InitiateCheckout` | Pixel |
| **Paga** (PayPal, PayPhone o transferencia confirmada) | **`Purchase`** con el monto real | API de Conversiones, al confirmarse el pago (`registrarPagoSuscripcion`) |

- El origen de cada visita se guarda con la primera visita que trae `utm_*` o `fbclid` y se pega a la empresa al registrarse (`empresas.atribucion`, **`sql/127`**). Dirección → Planes → Resumen → **«De dónde llegan tus empresas»** suma por campaña: registros, quiénes pagaron y cuánto dinero trajo cada una. Eso dice qué anuncio apagar y cuál escalar.
- **Pixel:** `INMO_PIXEL_ID` en Vercel; si falta, usa el de AiUDA (`ACADEMY_PIXEL_ID`). El token de Conversiones es `META_PAGE_ACCESS_TOKEN` (el mismo de Academy). Para probar los eventos: poner `META_TEST_EVENT_CODE` (Meta → Probar eventos) y quitarla al terminar.
- Los pagos con PayPhone/transferencia entran como `Purchase` cuando se confirman (puede tardar horas): Meta acepta eventos con retraso si llevan `event_id`.

## 2 · Estructura propuesta de la campaña (EN PAUSA)
- **Campaña:** objetivo *Clientes potenciales / Ventas del sitio web* → conversión a optimizar **`CompleteRegistration`** (barato y frecuente). Cuando haya unos 50 `Purchase` por semana, pasar a optimizar por `Purchase`.
- **Ubicación:** Ecuador (Quito primero: Municipio solo cubre Quito; pagos con PayPhone y transferencia son locales). Edad 25–60. Idioma español. Ubicaciones automáticas.
- **Conjunto A · Corredores e inmobiliarias:** intereses de bienes raíces y cargos de corredor/agente inmobiliario/gerente de ventas.
- **Conjunto B · Constructoras y desarrolladores:** intereses de construcción, arquitectura y desarrollo inmobiliario.
- **Conjunto C (después):** retargeting de quienes abrieron el demo (`Lead`) y no se registraron; y semejantes de quienes pagaron.
- **Destino:** `https://crm.321archlab.com/sistema?utm_source=meta&utm_medium=paid&utm_campaign=inmo-registro-dic&utm_content=<angulo>` (un `utm_content` por anuncio).
- **Categoría especial de Meta:** no aplica (es software para profesionales, no una oferta de vivienda ni crédito). Revisar si Meta la pide al crear.
- Marca: **aiuda. INMO** (hecho por inmobiliarios, para inmobiliarios; lo desarrolla 321 Soluciones Inmobiliarias S.A.S.). Página de Facebook e Instagram de AiUDA (decisión de Byron; ver «cuentas elegibles»).

## 3 · Ángulos y textos (sin cifras ni testimonios inventados)
Todos con CTA **«Probar gratis»** (o «Más información» si Meta lo prefiere). Evitar superlativos comparativos en los anuncios («el único…»): Meta los revisa; en la landing sí van.

**A · Super Agente (el diferenciador)**
- Texto: «¿Y si tu CRM tuviera un gerente de IA que te dice a quién llamar primero? aiuda. INMO califica tus leads, mueve tu embudo y programa tus seguimientos. Pruébalo gratis, sin tarjeta.»
- Titular: «Un gerente de IA para tu inmobiliaria» · Descripción: «Demo gratis, sin tarjeta».
- Pieza: video 20–30 s grabando `/demo` (pipeline lleno, el gerente moviendo un lead).

**B · Municipio de Quito dentro del CRM**
- Texto: «Antes de ofertar, sabe qué se puede construir. Consulta de predio, valor del suelo y factibilidad con datos oficiales del Municipio de Quito, dentro del mismo sistema donde llevas tus clientes.»
- Titular: «Qué se puede construir en tu lote, en 1 clic» · Pieza: video corto de `/municipio/predio` con una consulta real (el demo trae 5 gratis).

**C · «Pruébalo en 2 minutos»**
- Texto: «Sin registrarte: entra al demo de aiuda. INMO y mira cómo se ordena una inmobiliaria con IA. Si te gusta, empiezas gratis.»
- Titular: «Mira el sistema funcionando» · Destino directo `/demo` (medir aparte con otro `utm_content`).

**D · Precio**
- Texto: «CRM con inteligencia artificial para inmobiliarias desde $19,90 al mes. Embudo, agenda, calificación de leads y tu gerente de IA. La IA corre con tus propias llaves: sin recargo nuestro.»
- Titular: «CRM con IA desde $19,90/mes».

Formatos: 1 video vertical 9:16 por ángulo A/B (grabación de pantalla del demo, sin datos reales) + 1 carrusel estático (C y D). Las capturas se sacan del demo: todo es ficticio.

## 4 · Presupuesto y reglas de decisión (propuesta; el monto lo decide Byron)
- Prueba de 7 días, 2 conjuntos × 2 anuncios, presupuesto a nivel de campaña. Recomendación de partida: **$10 al día ($70 en la semana)**.
- No se escala ni se apaga nada antes de las 72 h ni sin ~1.000 impresiones por anuncio.
- Fórmula de equilibrio (sin supuestos escondidos): el costo por **empresa que paga** debe ser menor que `precio mensual × meses que se queda`. Con el Básico a $19,90 se necesita retención para que el pago directo salga; por eso se mide también el costo por registro y el % que pasa a pago antes de subir presupuesto.
- Criterio de apagado: anuncio con costo por registro claramente peor que el mejor del conjunto tras 72 h y 1.000 impresiones.

## 5 · Qué falta y quién decide
1. **Pegar `sql/127`** (guarda el origen de cada empresa).
2. **Pixel y cuenta publicitaria** (decisión de Byron; recomendación: la cuenta, página, Instagram y Pixel de AiUDA) y **`INMO_PIXEL_ID`** en Vercel si es otro Pixel.
3. **Presupuesto y duración** de la prueba.
4. **Aprobar los textos** de la sección 3 y grabar los videos del demo.
5. La subsesión de **Anuncios AiUDA** arma la campaña en pausa en Meta (ver `docs/handoff/anuncios-aiuda.md`); Byron da el «dale» para encenderla.
6. Pendiente legal/privacidad: aviso de medición (Pixel) en `/privacidad` y revisión del abogado.
