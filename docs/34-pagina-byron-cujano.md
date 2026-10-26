# 34 · Página personal de Byron Cujano + Sistema Operativo 321 en demo (plan aprobado, 2026-10-26)

> **Estado:** plan cerrado con Byron en la sesión del 2026-10-26. **No hay código todavía.** Se construye en un solo envío
> cuando Byron dé el «dale»; al terminar se entrega un resumen de lo hecho para ajustar sobre la marcha.
> Todo lo de aquí son decisiones de Byron salvo donde dice «propuesta» (aprobada) o «pendiente».

## 1 · Qué es
Página personal de **Byron Cujano, fundador y CEO**, que se abre desde el enlace de la bio de todas sus redes y desde anuncios.
No es tipo Linktree ni una landing de curso. Lo posiciona como **autoridad en IA inmobiliaria y sistemas IA** (sin dejar fuera
constructor, corredor y speaker) y es la puerta de entrada para que el visitante **vea y pruebe lo máximo posible del Sistema
Operativo 321**. Página estándar en extensión; lo demás se abre en ventanas emergentes o pestañas.

- **Dirección:** `crm.321archlab.com/byroncujano` (bajo el CRM, pero fuera de sus módulos: no pide sesión). Una sola página para todas las redes.
- **Idiomas:** español e inglés.
- **Acción grande:** consultoría IA para desarrollar sus sistemas. Si no, que quede en una suscripción. Si cae en un curso, también vale.
- **Regla «oportunista»:** nadie sale sin dejar dólares; se regala lo que sirve de verdad para que vuelva a comprar lo grande.
- **Regla de Byron (no se negocia):** nada sale a clientes ni a Meta sin su «dale».

## 2 · Diseño
- **Tema inicial: Superhuman** (Refero Styles `418b374a-be64-44f0-b17e-1d45308c7e62`). Foto cinematográfica a sangre de Byron,
  tarjetas translúcidas del sistema flotando sobre la foto (agente, pipeline, Municipio), lienzo crema, un solo color de botón.
  - Colores: lienzo `#f2f0eb`, tarjetas `#ffffff`, texto `#292827`, secundario `#666666`, filetes `#e3e3e2`, **botón único `#421d24`**,
    enlaces `#714cb6` (nunca en botones), relleno secundario `#d4c7ff`, banda oscura `#0c4243`.
  - Tipografía: una sola familia variable (Inter como equivalente abierto), titulares en peso ~460 con interletrado cerrado
    (64/48 px), cuerpo 16–20 px. Radios 16 px (tarjetas y botones), 8 px (pestañas). Sin sombras: la profundidad la da la foto.
    Cabecera con desenfoque al hacer scroll. Ancho máximo 1200 px, separación entre secciones 64–96 px, base 4 px.
- **Panel con 6 temas a elegir** (se irán sumando). Criterios para aceptar un tema (Byron los vio el 26-oct):
  A persona real protagonista · B puede mostrar el sistema · C un solo color fuerte · D nada de texto sobre la cara ·
  E bien en celular · F premium/autoridad · G distinto de los demás. Byron sigue explorando en Refero y pasa enlaces; se califican con A–G.
  Refero prohíbe en `robots.txt` el rastreo automático de agentes de Anthropic: solo se leen fichas que Byron pasa.
- Reglas de `14-diseno-landings.md` y las del `CLAUDE.md` (A–J) aplican completas.

## 3 · Secciones (cortas)
Portada (foto + titular de autoridad + un botón «Entra al Sistema Operativo 321») · tres pilares (321 inmobiliaria y construcción ·
Sistemas IA · AiUDA Academy) · adelanto del sistema · regalos (ebooks) · Academy (cursos publicados, leídos de `academy_cursos`) ·
prueba social **real** (carpeta de Drive) · consultoría · iAgente AiUDA flotante para agendar diagnóstico online, videollamada o visita.

Material de Byron: carpeta de Drive «Landing Byron Cujano» (`1DasMETJm5d4b6CmskqL0Cu3kIbibTjEQ`) con 01 Retratos · 02 Constructor ·
03 Corredor · 04 Speaker · 05 Testimonios (con autorización) · 06 Logos · 07 Prensa. Sin respaldo, una cifra o sección no aparece (regla C).

## 4 · Registro, verificación y calificación (antes de cualquier demo)
- Datos, qué quiere solucionar y perfil. **Verificación:** código por correo + código por WhatsApp + RUC en el SRI.
- **Cortes** (editables en el panel):
  | Perfil | Pasa si |
  |---|---|
  | Constructor | ≥ 3 obras al año |
  | Agente inmobiliario | ≥ 6 ventas al año **o** > $24.000 al año |
  | Dueño de negocio / empresario | ≥ 3 empleados |
  | Inversionista | ≥ $10.000 para invertir |
- **No pasa:** sesión gratis de diagnóstico (ver si se le puede ayudar) + ebook y/o curso. No entra a las demos.
- Todo registro es lead en el CRM (`upsertLeadByPhone`, origen y UTM en Notas «Campo: valor»; regla G).

## 5 · El Sistema Operativo 321 en demo
**Decisión:** la demo vive **dentro de la base del CRM** (Supabase gratis, sin proyectos nuevos posibles). Cada visitante calificado es
**una empresa** (`empresa_id`) con su empresa demo, **prellenada por la IA del sistema** según su rubro y lo que quiere solucionar
(datos ficticios). **La cuenta demo es la misma que se convierte en suscripción al pagar** (esto avanza el Nivel 3 de `27-producto-terminado.md`).

### Condiciones previas (no se abre al público sin esto)
1. Aislamiento del Nivel 3: las 14 rutas pendientes (`scripts/revisar-clientes.mjs` en 0), clave de empresa en webhooks/rutas
   públicas/crons, protección por empresa dentro de la base, prueba con dos empresas sin cruces.
2. **Las automatizaciones reales excluyen a las empresas demo** (cadencias, seguimientos, agente de WhatsApp, n8n): una demo nunca envía nada real.
3. **Disco (regla H) — riesgo aceptado por Byron:** empresa demo pequeña escrita en lote, tope de demos activas a la vez, borrado
   automático a los 14 días (salvo pago), archivos de demo con caducidad, límites por visitante. Si crece → Supabase Pro.

### Modos
| Modo | Qué | Ejemplos |
|---|---|---|
| Libre ($0) | Ve y usa el sistema normal con sus datos ficticios | Panel, pipeline, leads, seguimientos, citas, propiedades, catálogo, obras + portal, Airbnb + portal, cotización (marca DEMO), calculadora, simulador, Index, noticias |
| Con fichas | Uso real con tope (como los ebooks) y candado de compra al agotarlo | Ebooks, landings, contenido IA, estimación de valor, agente WhatsApp, diseño vectorial |
| Vitrina | Lo ve funcionar; el resultado sale de un banco ya hecho | Reels (temas predefinidos → reel listo), llamada IA (grabación; en vivo solo con sus llaves), AdsBoom (campaña armada, no se publica), prospectores |

### Reglas de la demo
- **La pantalla muestra el sistema normal; el entregable se paga.** Datos valiosos limitados, sin quitar todo.
- **Municipio:** 5 consultas por semana. **El nombre del propietario va borroso solo en demos**, con botón «Descubrir» que lleva al
  pago. **En el sistema real se mantiene como está** (se muestra; la cédula de persona natural nunca sale — `lib/geoquito.ts`).
  Nota: el comentario de cabecera de `lib/geoquito.ts` está desactualizado (dice que no se devuelve el propietario; el código sí lo devuelve).
- Factibilidad: solo veredicto en pantalla. Buscador de lotes: 10 resultados, sin exportar. Valor del suelo: mapa sin la variación en números.
- La landing que cree el visitante **no es accesible al público ni con enlace de vista previa**: solo dentro de su sesión.
- El agente de WhatsApp se ajusta al negocio del visitante y conversa en pantalla (no con un número real).
- **Llaves propias:** cada empresa puede poner las suyas (IA, Higgsfield, Retell/Twilio, Meta, WhatsApp) y alcanza más, pero el
  límite del sistema sigue mandando. Municipio no tiene llave del cliente: siempre limitado por plan.
- **Costo de IA de las demos:** $0 ideal, máximo **$5 al mes**, con tope en el proveedor (clave propia de la demo).

## 6 · Cobro
- **PayPhone** (ya existe en Academy) · **PayPal** (integración nueva; Byron crea la cuenta Business y pone las credenciales en Vercel) ·
  **transferencia** (flujo de Academy: comprobante y confirmación humana; no es compra autónoma).
- **Precios en un solo lugar:** el **Catálogo 321 del CRM** se amplía con instalación, mensualidad, costo, usuarios incluidos, volumen
  incluido y excedente; se cargan los 20 productos de AiUDA desde `bcujano/creator` (`supabase/migrations/0002_semilla.sql`).
  `creator` lee el catálogo del CRM (guardando la última copia) y la landing también. Byron cambia precios en el CRM y se actualiza todo.
  Las reglas de lo hecho a medida (valor × 6, margen mínimo, IVA) siguen en `creator`.

### Precios aprobados
| Producto | Precio |
|---|---|
| Diagnóstico online | Gratis |
| Visita presencial | $50 |
| Informe del lote | $65 normal · **$25 para registrado y calificado** (descuento real, no tachado permanente) |
| Factibilidad del proyecto | $59 |
| Lista de lotes | $25 mínimo (50 lotes) + $0,50 por lote adicional (el sistema calcula según la cantidad) |
| Valor del suelo por zona | $15 |
| Estimación de valor (nunca «avalúo»: lo firma un perito, `09-marco-legal-avaluos.md`) | $20 |
| Ebooks | Nivel 1 gratis (5, una sola vez) · nivel 2 $9 · nivel 3 $19 · nivel 4 $39 |
| Reels | Pack de 5 de la temática que elija: $50, con descuento $45 |
| Sistemas, CRM por niveles, módulos sueltos, automatizaciones | Catálogo (`creator`): **instalación en pago único** + mensualidad; CRM = módulos habilitados (cada uno con su precio) + usuarios ($15 extra) + nivel de alcance. Sin competir por precio |

**Descuentos (solo sobre la instalación, nunca sobre la mensualidad):** autoservicio 15 % · contrato anual 10 % · bienal 20 % ·
trienal 30 %. Se suman; máximo posible 45 % (tope de Byron: 50 %).

Referencias de mercado consultadas el 2026-10-26 (para la conversación, no se publican): Wasi $27–48/mes, EasyBroker 490–1.990 MXN/mes,
Leadsales $97–247/mes, Wati $59–119/mes, HighLevel $97–497/mes, Follow Up Boss $69/usuario; consultoría IA pyme $3.000–10.000 primer
proyecto; automatizaciones $1.500–5.000 + $300–1.500/mes; IRM de Quito gratis (con trámite); Zoneomics $55–65 por informe; PropertyRadar
$0,08 por registro.

## 7 · Panel de control (en el CRM)
**Marketing → «Mi página»**, solo superadmin, separado de las landings de cursos y productos. Tema (6), textos es/en, fotos (Drive),
orden y visibilidad de secciones, regalos, cursos visibles, demos encendidas/apagadas y sus límites, cortes de calificación, precios
(solo lectura, enlace al Catálogo) y resultados por red (visitas, registros, calificados, compras, consultorías) con su `<Lecturas>`.

## 8 · Medición
Pixel de Meta con `event_id` compartido (PageView, ViewContent, Lead, LeadCalificado, InitiateCheckout, Purchase), UTM por red,
clics por sección y por demo.

## 9 · Pendiente antes o durante la construcción
- Fotos y material en la carpeta de Drive (Byron).
- Cuenta PayPal Business y sus credenciales en Vercel (Byron).
- Los otros 5 temas (Byron explora en Refero; se califican con A–G).
- Medir el costo real del prellenado con IA por visitante antes de fijar topes.
- Verificar si PayPhone permite cobro recurrente; si no, la mensualidad se cobra con otro medio.
