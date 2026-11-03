# 47 · Plan comercial: 321 · Byron Cujano · AiUDA (2026-11-02)

> Byron: «exprimimos y explotamos el facto: nadie en Quito hace lo que yo hago». Dirección comercial, marketing y ventas.
> Regla que no cambia: nada sale a clientes ni a Meta sin el «dale» de Byron. Los precios de este documento marcados
> «propuesta» los decide Byron; los demás salen de la base (fecha de lectura: 2026-11-02).

## 1. Diagnóstico con datos reales (Supabase, 2026-11-02)

| Dato | Valor |
|---|---|
| Leads reales | 201 (194 de abril–mayo 2026; 6 de junio a hoy) |
| Por servicio | cargotectura 174 · construcción 6 · corretaje 4 · otro 15 · agente IA 1 |
| Temperatura / etapa | 33 calientes · 44 calificados · 3 en negociación · 4 videollamadas |
| Ventas con monto en el CRM | 0 (`leads.monto_cerrado` vacío en todos) |
| Academy | 10 inscripciones, 0 pagos · 27 cursos, 22 en borrador |
| Ebooks / página personal | 0 ventas · 0 registros |
| Cuenta de anuncios 321 | saldo pendiente $18,03, sin entregar desde el 14-oct |

Lectura: el sistema está sobreconstruido y la venta, subejecutada. El activo es la combinación que nadie más tiene en Quito:
constructor desde 2015 + corredor con licencia ACBR-B 280 + BIM/APU + sistemas de IA a la medida, todo probado en su propia empresa.

## 2. Inventario de lo vendible (repos de `bcujano`, revisados 2026-11-02)

| Repo | Qué es | Estado | Vendible hoy | Qué falta |
|---|---|---|---|---|
| `crm-321` | Sistema Operativo 321 (CRM, agente, voz, marketing, municipio, obras) | Producción | Sí, como demostración y licencia | Prueba con dos empresas (docs/27 nivel 3) |
| `creator` | Reunión con el cliente: diagnóstico IA, 3 paquetes, acuerdo firmable en cuotas | Producción (creator.emprendimientum.com), 63 pruebas | **Sí**: es la herramienta de cierre | Un solo catálogo con el CRM; revisión legal del acuerdo |
| `aiuda-empresas` | Equipo comercial con IA para B2B (anuncios, agente, agenda, CRM) | En vivo, cliente Fagal Abogados ($200 + IVA/mes) | Sí, plan Básico | Caso medido de Fagal; no vender planes altos (sin código) |
| `laundry-vip` | CRM + agente WhatsApp para servicios con recolección | Producción, 363 pruebas, cliente VIP Laundry | Sí, como plantilla vertical | Medir pedidos reales antes de usarlo como caso |
| `iACADEMY` | Plataforma de cursos separada | Código listo, sin desplegar | Cursos sí (desde el CRM) | Corte de `docs/CORTE.md` |
| `SISTEMA-CANADA` | SaaS de migración a Canadá (Express Entry, 9 programas, datos oficiales) | A medias | Casi | Supabase, dominio, SMTP, revisión legal |
| `aiuda-community-manager` | SaaS de community manager | Fase A | No | Fase A con 321, app de Meta, cobro |
| `cotizador-321` | Cotizador público con PDF (cotiza.321archlab.com) | Producción, sin cambios desde abril | Retirar o conectar | Precios escritos en código (cargotectura $350–550/m²) |
| `ia-321`, `_realtor_pkg` (local) | Página y propuesta Word de 4 paquetes IA ($490–2.490) | Borrador de junio | No: precios viejos | Reemplazados por el catálogo de AiUDA |
| `cargotectura` (local) | Presentación para inversionistas | Publicada, mayo | No (interna) | Superada por /cargotectura |
| `adsboom` | SaaS de anuncios | Maqueta con pagos de ejemplo | **No** | Superado por el CRM |
| `aiuda-conocimiento` | Skills internos | Interno | No | — |
| `AUDITOR`, `ganimedes.ia` | Vacíos | — | No | — |

Clientes con evidencia: TIEME, SIP Consultoría, VIP Laundry, DKB Courier ($4.200 en 7 cuotas + $380/mes, en creator), Fagal Abogados.
Ningún repo tiene LICENSE: agregar antes de vender código.

## 2b. Decisiones de Byron (2026-11-02, segunda ronda)

- **Prioridad urgente:** alinear precios y que nunca se desfasen. Lista completa, de lo más barato a lo más caro, de todo lo que se vende.
- **Cargotectura solo hace lujo.** Los precios reales son los de /cargotectura (cálculo de la sesión de cargotectura: `docs/44`–`46`,
  `docs/handoff/cargotectura.md`). **Todo precio anterior al 1–2 de noviembre de 2026 queda inválido.**
- **Excel génesis** `DATA 321 INMO` (archivo de Byron; **no se sube al repo**: tiene teléfonos y conversaciones): fuente de rubros, ítems, modalidades de cobro y datos de 321. Sus
  **precios no valen**; sus rubros se analizan para decidir la lista final. Hojas: catálogo de 50 servicios y productos (con modalidades:
  % del costo de obra, % de venta, por m², por proyecto, mensual), portafolio de 10 obras (gasolineras, Gas Plaza 1.230 m², Le Paysage
  709 m², bodegas TIEME…), 3 inmuebles en administración (15 % y 25 %), 304 leads antiguos, 170 prospectos de compra (KAIYOWAI,
  terreno de 57 ha), 78 propiedades por captar y 2.340 mensajes de conversación.
- **Servicios de IA salen de 321.** Toda la IA inmobiliaria es de **Byron Cujano** (se cobra por AiUDA, `catalogo_aiuda`).
- **Creator no se vende:** es la herramienta exclusiva de Byron para la primera reunión (hoy solo servicios AiUDA). Más adelante, un
  Creator para 321, para salir de la primera reunión con acuerdo firmado.
- **cotiza.321archlab.com se actualiza** (útil para quien busca construir o comprar) y **todo URL de 321 de inmobiliaria, construcción o
  desarrollo tiene enlace desde el sitio principal de 321.**
- **Reserva de cargotectura: $600.** Diseñar para que alguien pueda reservar solo con el sitio, sin botones que nadie usa (ver §4).
- **Cobro internacional:** PayPal más adelante; explorar **Stripe** con la cuenta bancaria personal de Byron en EE. UU.
- **Meta:** la cuenta de 321 debe $18,03 (se paga la próxima semana) y tiene historial mezclado (inmo, deco, comida). Las campañas nuevas
  van por **Le Paysage Properties** u otra cuenta limpia y sin deuda, elegida en pantalla (la predeterminada no se cambia).
- **Cargotectura de lujo (tercera ronda):**
  - El comparable de la Sierra es $1.000/m²; Costa y Oriente ≈ $1.062, en proporción al catastro.
  - El precio es el comparable − 25 %, con tope de $795/m²: Sierra $750, Costa y Oriente $795.
  - Promesa: «lujo por menos de $800/m²».
  - La construcción convencional sigue a precio de mercado ($1.100/m² de lujo) y no se mezcla con la cargotectura.
- **Velocidad = la oferta:** «nuestro sistema propio, súper inteligente», sin decir «IA». Garantía: «Presupuesto con APU en 72 h; si
  no llega, no lo pagas». Desarrollo integral queda activo.
- **Clientes:** todos autorizaron usarlos como caso. Igual se guardan acta, autorización escrita y métricas (§5).

## 3. Precio único (encargado: sesión «Precio único»)

> **Estado 2026-11-02:** hecho en el código (Lista de precios `/precios`, cargotectura de lujo publicada en `catalogo_321`, reserva $600,
> IA fuera de 321, Creator (solo AiUDA, nada de 321) lee `catalogo_aiuda`, ruta pública `/api/publico/precios`, vigía diario). Falta el «dale» de Byron a la lista
> de servicios de 321: ver `docs/handoff/comercial.md` → «Precio único».

### Problema (medido)
| Dónde se muestra | De dónde lee | Cargotectura 30 m² |
|---|---|---|
| /cargotectura, calculadora y PDF | `src/data/cargotectura-productos.json` (de `scripts/presupuesto/cargotectura.py`) | **$20.628,74** (Alto, Sierra) — **el real** (Byron, 2026-11-02) |
| Agente de WhatsApp, catálogo público, anuncios, simulador | `catalogo_321` | $10.000–27.000 «pendiente de validar» |
| cotiza.321archlab.com | escrito en código | $350–550/m² |
| Presentación para inversionistas | escrito en código | $100–300/m² |
| AiUDA: página personal / creator / ia-321 | `catalogo_aiuda` / tabla `catalogo` de creator / HTML | dos copias que se editan aparte + una vieja |

Además `catalogo_321` ofrece servicios de IA (CRM, agente, automatización), contra docs/43 (321 no vende IA).

### Regla
**Un precio se edita en un solo lugar y todo lo demás lo lee de ahí, en vivo.** No se permite editar el mismo precio en dos lugares:
eso es lo que creó la incoherencia.
- Inmobiliario (321): `catalogo_321`. La cargotectura se calcula con el script de presupuesto y se **publica** en `catalogo_321`
  (precio por acabado y región); la página la lee de la base y se refresca al guardar.
- IA (AiUDA): `catalogo_aiuda`. Creator lee de ahí (o se sincroniza en un sentido); su tabla propia deja de editarse.
- Cursos: `academy_precios` (ya es único).
- Un vigía diario compara todo precio visible (landings, captions sin publicar, instrucciones del agente, PDFs, sitio) contra la fuente y
  avisa en la campana si algo no cuadra.

## 4. Botones de pago (encargado: sesión «Cobros y clientes»)

Un solo motor de cobro (PayPhone ya configurado en producción; transferencia; PayPal cuando Byron entregue credenciales) y cada pago
confirmado registra la venta sola: `monto_cerrado`, `fecha_cierre`, actividad y aviso.

| # | Dónde | Qué cobra | Por qué | Estado |
|---|---|---|---|---|
| 1 | /cargotectura (tras cotizar) y PDF de cotización | Reserva de cargotectura: **$600** (en el catálogo), reembolsable según contrato | 174 leads: el producto con demanda | Falta |
| 2 | Lead y cotización en el CRM: botón «Cobrar» | Cualquier monto del catálogo o de la cotización: servicios técnicos, corretaje, charlas, webs | Cobrar en la misma conversación | Falta |
| 3 | Acuerdo de creator / propuesta AiUDA | Anticipo del paquete (fila «Anticipo de tu paquete AiUDA» del catálogo) y cuotas | Cerrar en la reunión | Falta |
| 4 | Página personal (/byroncujano) | Sueltos: informe del lote, ebooks, reels, revisión $60, visita $250 | Ya existe | PayPhone + transferencia listos; PayPal sin credenciales |
| 5 | Academy | Cursos y taller | Ya existe | Pago real sin probar |
| 6 | Clientes fuera de Ecuador (migrantes en EE. UU.) | Reservas y servicios en USD con tarjeta extranjera | Remesas 2025: $7.729 M, 76,8 % desde EE. UU. (BCE) | Stripe por explorar (cuenta de Byron en EE. UU.); PayPal más adelante |

### Que la reserva se use de verdad (y no haya botones muertos)
Una reserva de $600 en frío, sin ver nada más, es rara: la gente separa después de confiar. El sitio tiene que dar esa confianza solo:
1. **Antes del botón:** precio cerrado de su configuración (calculadora + PDF), planos, fotos y video de obras reales, quién es Byron
   (licencia, obras), garantía y forma de pago por escrito, y FAQ.
2. **Qué compra la reserva**, dicho claro: congela el precio de su cotización 30 días, separa su turno de fabricación y descuenta de la
   firma. **Reembolsable** si no firma en ese plazo (Byron fija la regla).
3. **Dos caminos al lado:** «Reservar $600» y «Ver una obra / videollamada con Byron». Quien no reserva en frío reserva después de la
   llamada, con el mismo link por WhatsApp.
4. **Medido:** clics, reservas pagadas y reembolsos por fuente. Un botón con 0 uso en 60 días con tráfico real se quita o se cambia.

## 5. Clientes, actas y casos (encargado: sesión «Cobros y clientes»)

Dónde: en el CRM, ficha del cliente → Documentos (Storage privado con URL firmada, nunca público). Mientras no exista:
Google Drive «AiUDA / Clientes / <cliente>» y «321 / Clientes / <cliente>».

Qué se guarda de cada cliente:
1. Razón social, RUC, contacto que decide y contacto de referencia.
2. Propuesta aceptada / acuerdo firmado (creator lo genera) y montos: instalación, cuotas, mensualidad.
3. Facturas y comprobantes de pago.
4. **Acta de entrega-recepción firmada.**
5. **Autorización escrita de uso público**: qué se puede mostrar (nombre, logo, cifras, capturas, testimonio).
6. Métricas antes y después, con su fuente (tiempo de respuesta, leads atendidos, ventas).
7. Testimonio (video de 30–60 s o texto firmado) y capturas del sistema.

Un caso solo se publica con 4, 5 y 6 completos.

## 6. Ofertas, canales, proceso y metas
Ver el plan del 2026-11-02 en `docs/handoff/comercial.md` (ofertas por marca, canales por costo, embudo único, metas 30/60/90).
