# 35 · Página personal de Byron Cujano + Sistema Operativo 321 en demo (plan aprobado, 2026-10-26)

> **Estado:** construida y en `main` (fases 1–2a y tema «Del lote al sistema», §10–§12). Sin publicar: solo vista previa.
> **Perfil de Byron para escribir la página y el copy:** [`38-perfil-byron-cujano.md`](38-perfil-byron-cujano.md).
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

## 10 · Construcción, fase 1 (2026-10-26) — qué quedó hecho
**Regla de esta fase:** nada de lo existente cambia de comportamiento. Todo es nuevo y aparte.

| Pieza | Dónde | Estado |
|---|---|---|
| SQL | `sql/069_pagina_personal.sql` (tablas nuevas `pagina_personal`, `pagina_visitantes`, `pagina_metricas`, `catalogo_aiuda` + historial; los 21 sistemas de CREATOR y las 11 compras sueltas) | **Falta pegarlo en Supabase** (Byron). Validado con el analizador de PostgreSQL |
| Página pública | `src/app/p/[slug]` (se sirve en `/byroncujano` por `next.config.ts`), `src/components/pagina/{PaginaPublica,Superhuman,Registro}.tsx` | Hecha. Arranca **sin publicar**: solo se ve con la vista previa |
| Registro y calificación | `POST /api/publico/pagina/registro`, `/verificar`, `/evento`; `src/lib/pagina/*` | Hecho. Cortes del panel, RUC en el SRI (8 s máx.), lead con etiqueta `aiuda` (la cadencia de 321 no le escribe), aviso a Byron si califica, Pixel + CAPI |
| Panel | Marketing → **Mi página** (`src/app/marketing/mi-pagina`, `GET/POST /api/pagina`), solo superadmin | Hecho: estado, vista previa, tema, textos es/en, fotos, regalos, testimonios (solo autorizados), cifras (solo con respaldo), cortes, secciones y orden, WhatsApp, precios del catálogo y descuentos, registros, resultados por red con lecturas |
| Glosario | 10 términos nuevos `pagina_*` en `lib/glosario.ts` | Hecho |
| Pruebas | `src/lib/__tests__/pagina.test.ts` (11) | Pasan; tsc y build limpios |

**Decisión técnica:** el catálogo de AiUDA va en `catalogo_aiuda`, **no** en `catalogo_321`: este último lo leen el catálogo público,
los anuncios, Post-Pro y las herramientas del agente de WhatsApp de 321; meter allí los sistemas IA haría que el agente de 321 los ofrezca.

**Lo que NO se construyó en esta fase y por qué**
1. **Demos del Sistema Operativo 321.** El aislamiento entre empresas no está terminado: la cadencia, los recordatorios de citas, la
   vigilancia, los crons y casi todos los webhooks leen todos los leads sin filtrar por empresa (informe del 2026-10-26). Una empresa demo
   con leads ficticios hoy podría recibir WhatsApps reales del sistema. Queda bloqueado en código (`demos_abiertas` siempre false).
   Siguiente paso: aislar esas rutas (lista en el informe; empezar por `cadencia.ts`, `vigilancia.ts`, `/api/webhook` due_follow_ups, `cron/*`).
2. **Cobro en línea** (PayPhone, PayPal, transferencia) y los entregables pagados (informe del lote en PDF, factibilidad, lista de lotes,
   valor del suelo, estimación, ebooks, reels). Los productos están en el catálogo como «Muy pronto»; hoy el botón registra al interesado.
   PayPhone necesita enrutar por prefijo dentro de su webhook único (`/api/academy/payphone`); PayPal no existe aún.
3. **Correo de verificación:** el sistema no tiene proveedor de correo. Verificación por WhatsApp lista, espera la plantilla aprobada.
4. **CREATOR leyendo precios del CRM:** el CRM ya tiene el catálogo; falta el cambio en `bcujano/creator` y una ruta con clave propia.
5. **Otros 5 temas.**

**Para que Byron la vea:** pegar el SQL 069 → Marketing → Mi página → subir retrato (Drive) → «Vista previa» → «Publicar».
Variables nuevas (opcionales): `NEXT_PUBLIC_PAGINA_PERSONAL`, `PAGINA_PLANTILLA_CODIGO`, `PAGINA_PLANTILLA_IDIOMA` (`.env.local.example`).

## 11 · Fase 2a (2026-10-26) — consulta de lote y compras sueltas
**SQL 070** (`sql/070_pagina_compras.sql`): `pagina_compras` y `pagina_uso` (tablas nuevas) y el informe del lote pasa a disponible.

- **Pase del visitante** (`lib/pagina/acceso.ts`): al registrarse recibe un pase firmado (HMAC, 30 días) que se guarda en su navegador. Abre las herramientas y sus compras. Sin sesión del CRM: el visitante **no entra al sistema**.
- **Consulta tu lote** (sección «lote» de la página, `POST /api/publico/pagina/predio`): solo calificados, **5 consultas por semana**. Muestra la normativa normal. Propietario, avalúo, valor del suelo, capacidad, costo del m² construible, riesgos y SRI **no salen del servidor**: viajan como «bloqueado» y se ven borrosos con «Descubrir». Verificado con un predio real: el nombre del dueño no aparece en la respuesta.
- La lógica de consulta de predio se movió a `lib/predio-consulta.ts`; `/api/municipio/predio` (el del CRM) la usa igual que antes.
- **Informe del lote en PDF** (`lib/pagina/informe-lote.ts`, pdfkit con Inter): propietario (sin cédula de persona natural), catastro, normativa, capacidad, valor, riesgos, fuentes y alcance. Probado con un predio real: 2 hojas.
- **Compra** (`lib/pagina/compras.ts`, `POST /api/publico/pagina/comprar`):
  - **PayPhone:** mismo token de Academy, referencia «PG…» enrutada dentro de `/api/academy/payphone`, verificada con PayPhone y el monto.
  - **PayPal:** órdenes v2; aparece solo con `PAYPAL_CLIENT_ID` y `PAYPAL_CLIENT_SECRET`; se cobra y verifica al volver (`/api/publico/pagina/paypal`).
  - **Transferencia:** datos de Academy; Byron confirma en Mi página → Compras («Marcar pagada»).
  - Al confirmar se genera el informe, se guarda en Storage (`academy-medios/pagina/compras/`, enlace firmado de 7 días) y se avisa a Byron.
  - Precio: registrado y calificado = `precio_registrado`; si no, `precio_unitario`. IVA y recargo de tarjeta se editan en Mi página → Precios (por defecto IVA 15 % incluido y recargo 0 %).
- **Mis compras** (`POST /api/publico/pagina/compras`): el visitante ve el estado y descarga. Al volver de pagar (`?compra=`) se abre sola.
- **Se compra hoy:** informe del lote y visita presencial. Lo demás sigue «Muy pronto» hasta que su entregable exista.

**Pendiente de Byron:** pegar el SQL 070 · si quiere PayPal: crear la app en developer.paypal.com y poner las dos variables en Vercel · revisar en PayPhone que la URL de notificación sea la de Academy (es la misma).

## 12 · Tema «Del lote al sistema» (2026-10-27)

Byron: la página Superhuman era «tan común»; pidió scroll journey con magia y eligió mezclar **landonorris.com** (la historia
de la persona, elementos que cambian) con **igloo.inc** (los pulsos y la luz que sale de adentro). Luego: «nada de edificio,
algo como el iglú mismo, con volumen, textura y juntas».

- Se elige en el panel (Página → Tema). Superhuman sigue disponible. Sin SQL nuevo: el tema es un valor de `pagina_personal.tema`.
- Capítulos: 1–3 viaje en 3D (el lote se dibuja con luz → el iglú se levanta en alambre hilada por hilada → los bloques se
  vuelven hielo → se enciende por dentro y la luz sale por las juntas y la puerta, latiendo) · 4 la persona (fondo claro con
  curvas de nivel, nombre gigante, palabras a mano que cambian, tu historia, collage de fotos flotando, pilares, cifras) ·
  5 cada capa del iglú es un sistema (se enciende en lima con su ficha y precio) · 6 consulta tu lote: el lote del visitante
  se levanta en 3D con su forma real · 7 herramientas, regalos, Academy, testimonios, preguntas · cierre lima con la consultoría.
- Contenido nuevo en el panel: **palabras a mano** y **tu historia** (Textos, por idioma) y **collage de tu historia** (Fotos y contenido, hasta 8).
- La forma del lote viaja sin coordenadas reales (metros locales centrados, `formaLocal` en `lib/pagina/predio-demo.ts`).
- Código: `src/components/pagina/cine/` (`escena.ts` = Three.js, `Cinematico.tsx` = capítulos con Lenis + GSAP ScrollTrigger).
  Se carga aparte: los otros temas no bajan three/gsap. Celular: sin bloom y menos partículas. «Reducir movimiento»: escena quieta,
  sin scroll suavizado, todo el texto a la vista. Sin WebGL: fondo dibujado.
- El CRM tiene `overflow-x: hidden` en html/body, que rompe las vistas pegadas; el tema lo cambia a `clip` solo mientras está abierto.
- 2026-10-27 (ajuste de Byron: «muy recto, muy cuadrado; faltan los pulsos»): bloques orgánicos (cada uno con su ancho, su junta
  y su bulto; cara de afuera en almohada con bordes redondeados; cáscara abollada con ruido) y **latido doble** cada 1,7 s:
  el iglú respira, la luz de adentro sube, una onda sube por las juntas, sale un aura de luz por el aire y un anillo por el suelo.
- 2026-10-27 (Byron: «me gusta pero no me mata»): recorrido más largo y marcado al estilo Lando — marquesina gigante con las marcas
  (salen del cargo: «321 Soluciones Inmobiliarias SAS · AiUDA»), «Lo que hago» en paneles que pasan de lado con el scroll (los pilares,
  con su palabra a mano y una foto del collage), y «Del lote al edificio»: plano isométrico que se arma con el scroll (lote → retiros →
  árboles → pisos → ventanas encendidas). Árboles en 3D alrededor del lote. Brillo del iglú bajado (en tarjetas gráficas reales se
  quemaba), textos más grandes y con velo para leerse sobre la escena, «Construyo» ya no se corta. Textos base sin «hecho en casa».
- 2026-10-27 (Byron: «coherencia, que cuente desde mi inicio; el iglú apagado, otro objeto arquitectónico; al final la ciudad viva»):
  - **Orden por su historia, con la oferta en cada capítulo** (perfil `docs/38`): portada con credenciales → su historia → «Lo que hago»
    (4 capítulos: Arquitecto y corredor → Consulta tu lote · Constructor y desarrollador → Invierte o aporta tu terreno ·
    Sistemas de IA → los sistemas · Academy → cursos) → «Del lote al edificio», que termina abriéndose a la **ciudad viva**
    (calles, cuadras, parque, río con puente, autos, bicis, personas y semáforos) con «Quiero invertir / Tengo un terreno» →
    Consulta tu lote + herramientas del terreno → **el giro** («ninguna herramienta estaba a la altura…») → cada piso un sistema →
    módulos → Academy + ebooks y reels → testimonios → preguntas → cierre «¿Qué te trae por aquí?» (5 caminos a WhatsApp).
  - Los pilares ahora tienen credencial, botón y destino (editables en el panel); texto nuevo «el giro».
  - **Objeto 3D:** edificio que se comporta como el iglú (alambre → paneles con textura y juntas → luz desde adentro por juntas y
    ventanas → latido). El iglú queda guardado (`objeto: 'iglu'`). Fuera los árboles en cono; red y suelo más tenues.
- 2026-10-27 (Byron: «falta realismo y textura como el iglú; jardines verticales, vacíos, jardineras que cuelgan; que el cursor lo mueva
  como imán»): el edificio tiene **jardines verticales** (franjas que se repiten piso a piso), **un vacío de doble altura** que lo
  atraviesa con un árbol adentro, **jardineras con enredaderas colgantes** cada tres pisos y arbustos en la azotea; ventanas oscuras con
  reflejo que al encenderse tienen cada una su intensidad. **Imán:** la cámara y el edificio siguen al cursor; donde apunta nace un halo
  con ondas por juntas y vidrios; un clic lo hace latir. Brillo y bloom bajados (en tarjetas gráficas reales se quemaba en blanco).
  Textos base con registro más elevado (Byron: «no tan formal, pero no básico; que cualquiera lo entienda»), frases del viaje
  concretas y editables (terreno · obra · venta), «Máster en Construcción Civil», «licencia profesional de corredor de bienes raíces»,
  «Sistemas IA · AiUDA — IA a la medida», desarrollo residencial y comercial y proyectos turísticos con contenedores habitables
  (no marítimos). Sin las píldoras de credenciales en la portada.
- 2026-10-27 (más ajustes de Byron): **el giro** queda fijo en pantalla: la frase se enciende palabra por palabra y el edificio se abre
  piso por piso (despiece) con haces de luz que unen las capas; llega abierto a «cada piso, un sistema». **Rueda:** cada clic avanza
  casi el doble (los capítulos conservan su largo). **Rendimiento** en sistemas y precios: React ya no redibuja en cada movimiento,
  sin desenfoque sobre el 3D, el cursor busca el edificio solo cuando se mueve, la ciudad animada se pausa fuera de pantalla.
  **Módulos:** los 16 siempre a la vista, en tarjetas con número, categoría, precio y botón. **Cursos** con franja lima al pasar.
  **Cierre doble:** «Empecemos un proyecto inmobiliario» (invertir · tengo un terreno · comprar, vender o arrendar; textos en el panel)
  y después el de IA (IA para mi empresa · quiero aprender).
- 2026-10-27 (Byron: «el mouse scroll está horrible, ponlo normal»): fuera el scroll suavizado (Lenis, y la dependencia); la página usa
  el scroll nativo del navegador. Las animaciones siguen atadas al avance con GSAP ScrollTrigger.
- 2026-10-27 (Byron: «empezar con el iglú, pasar a la choza, de ahí a la casa y de ahí al edificio»; «aparecer en fotos a medida que
  pasa el scroll»; la lista de sistemas «se ve de novato»): el objeto principal **evoluciona** durante el viaje — iglú (nieve) →
  choza (muro de adobe y techo de paja) → casa (dos pisos con jardín y techo de teja) → edificio (se queda para sistemas y despiece).
  Cada etapa crece en alambre, se vuelve sólida, se enciende y se disuelve de arriba abajo con un destello al llegar la siguiente.
  Sus **fotos** (retrato + collage) aparecen como polaroids en el viaje, en «Del lote al edificio», en el giro y en el cierre
  inmobiliario. La **lista de sistemas** es una grilla de dos columnas con filetes y una barra lima en el activo.
- **2026-10-27 · Trayectoria, capítulo 9 vivo, clientes, footer y scroll fluido** (Byron: «la sección 9 se vuelve plana», «sección 7
  timeline horizontal wooow», «uno para la animación otro para deslizar», «un buen footer pro», «dónde pongo a mis clientes»).
  El giro tiene dos fases: la frase se enciende y luego una **línea de tiempo horizontal** corre de lado con una línea lima de
  progreso; los hitos salen de `textos.trayectoria` (panel → «Tu trayectoria»; 8 hitos base). El capítulo 9 es translúcido sobre
  la escena 3D, con retícula de plano, títulos que suben, tarjetas que entran en 3D por tandas, se inclinan con el cursor y
  llevan marcas de esquina. **Clientes**: dos cintas de logos en sentidos opuestos y reseñas en fila deslizable (panel → Fotos y
  contenido → Logos / Testimonios con autorización). **Scroll**: `scrub: true` en todo (antes 0.5–0.6 s de retraso, que daba la
  sensación de «un giro para la animación y otro para avanzar») y tramos fijos más cortos (viaje 380vh, obra 560vh).
  **Footer**: firma, mapa del recorrido, contacto, redes (`contenido.redes`, panel → «Redes y enlaces del pie de página») y la
  marca gigante en contorno.
- **2026-10-27 · Scroll fluido, segunda vuelta** (Byron: «el scroll sigue sin sentirse fluido»). Causa: unas 20 pantallas de tramos
  fijos (la rueda mueve la animación pero la página no avanza) y la rueda del mouse salta de a 100 px, así que con `scrub: true`
  la animación iba a saltos. Arreglo: tramos fijos ~35 % más cortos (viaje 300vh, pilares n·60+20, obra 400vh, giro 100+n·30,
  sistemas n·42+30), `scrub: 0.2` (suaviza el salto sin retraso perceptible), el objeto 3D sigue al scroll cuadro a cuadro
  (`seguirAvance`) y la resolución del 3D se limita a 1,5× (1× en equipos livianos). iAcademy: credencial «Formación continua».
- **2026-10-27 · Scroll, tercera vuelta** (Byron: «el scroll es brusco, un tic pasa mucha animación… en móvil está brutal»).
  Acortar los tramos hizo que cada clic de rueda empujara demasiada animación. Ahora: **computadora** con Lenis en configuración
  estándar (`lerp 0.1`, rueda a velocidad normal, sin multiplicador; medido: 1 clic = 100 px deslizados en ~8 cuadros) y tramos
  de la primera vuelta (viaje 420vh, pilares n·85+20, obra 580vh, giro 130+n·45, sistemas n·60+30); **celular** sin cambios
  (scroll táctil nativo y tramos cortos: 300vh, n·60+20, 400vh, 100+n·30, n·42+30). Las alturas van en variables CSS por tamaño
  de pantalla (`--alto-m` / `--alto-d`). `scrub: true` porque Lenis ya suaviza.
- **2026-10-27 · Fuera el «Muy pronto»: los 8 productos sueltos se piden y se entregan** (Byron: «quita el muy pronto, ya debe
  estar funcionando todo»). Definición única en `lib/pagina/pedidos.ts` (qué datos pide cada uno y cómo se entrega) y servidor en
  `lib/pagina/pedidos-servidor.ts` (limpia, revisa ANTES de cobrar y genera). El botón «Lo quiero» abre el formulario
  (`Pedido` en `components/pagina/Compras.tsx`), que revisa contra los datos oficiales y muestra el precio final antes de pagar.
  · **Automáticos** (sin IA en ningún número): Valor del suelo por zona (PDF, AIVA vigente vs. anterior, `mapaSuelo`);
    Lista de lotes (Excel del catastro con filtros, LOPDP: sin nombres de personas naturales; precio = publicado × lotes/50,
    mínimo 50, máximo 1000); Factibilidad (PDF con 3 escenarios: lote del catastro, costo de CAMICON, el resto lo pone quien compra).
  · **Con revisión de Byron**: Estimación de valor (comparables publicados con su enlace vía `lib/avaluo-comparables.ts`, método
    comparativo de `lib/avaluo.ts`): se genera el borrador al pagar y se entrega con «Aprobar y entregar» en Mi página → Compras.
  · **Encargos** (nada sale sin su «dale»): Ebooks Estándar/Pro/Premium (al pagar se abre el libro en el Estudio de ebooks con el
    brief del cliente) y Pack de 5 reels (aviso con el brief); se entregan con «Entregar con enlace».
  La etiqueta «Muy pronto» ya no se muestra en ningún tema. Sin SQL.
- **2026-10-27 · El objeto muta hasta ser Byron; iAcademy y módulos con la fuerza de arriba** (Byron: «iAcademy debe ser un
  elemento tan bien hecho que me den ganas de entrar a aprender, no una lista de cursos… el edificio debe convertirse en una
  universidad y así ir mutando según la sección, hasta terminar siendo yo al estilo Lando Norris… sección 9 módulos también»).
  · `escena.ts` tiene un segundo eje, `mutar(0→2)`: 0 edificio · 1 **universidad** (escalinata, pórtico de 8 columnas, frontón,
    alas con ventanas en arco, tambor y cúpula de cobre; crece fila por fila como las otras etapas) · 2 **retrato de partículas**
    hecho con la foto de Byron (`cargarRetrato`): los puntos salen de la universidad como chispas lima, llegan y toman el color
    de la foto; el fondo se recorta por el color del borde, laten y se apartan del cursor (imán).
  · **Módulos** salen del capítulo 9 y van justo después de «Cada capa, un sistema», como el directorio del edificio: el edificio
    a la izquierda, una fila por módulo (los 16 a la vista); la fila que pasa por el centro (o bajo el cursor) enciende su piso en lima.
  · **iAcademy** es su propia sección fija: el edificio se va, sube la universidad, «iAcademy» se llena letra por letra y las
    aulas (cursos con la imagen de su landing) pasan de lado. Ebooks y reels quedan debajo como «Biblioteca y estudio».
  · **Final** `#yo` (antes del pie): la universidad se deshace en luz y la luz forma a Byron, con su nombre gigante detrás,
    las palabras a mano y «Hablemos».
- **2026-10-27 · Link tree para la bio de las redes** (Byron: «quiero este como mi link tree», referencia refero · Regisgrumberg).
  `crm.321archlab.com/<slug>/links` (reescritura en `next.config.ts`, ruta pública en `AppShell`). Póster tipográfico en blanco y
  negro: tres anillos de Anton que giran (palabras · marcas · nombre) alrededor del punto «ENTRAR», que lleva a la página; lista
  con filetes de 1 px; redes como botones de contorno; radios de 2 px, sin acento ni sombras (`components/pagina/LinkTree.tsx`).
  Los botones salen del panel (Mi página → Fotos y contenido → «Link tree», `contenido.enlaces`); si está vacío, muestra la
  página, WhatsApp, Consulta tu lote y los cursos publicados. Cuenta `vista_links` y `clic_link` por red de origen.
  · Corrección de Byron («cada palabra o línea de ese círculo es un enlace… una sola pantalla… los colores de mi landing al pasar
    el cursor… no quiero esa lista»): sin lista. Los anillos que giran SON los enlaces (los del panel + las redes, repetidos hasta
    cerrar cada círculo); al pasar el cursor el anillo se detiene, la palabra se enciende en lima y el centro (punto lima ↗) dice a
    dónde lleva. Una sola pantalla de alto fijo.

## 13. Elevar con Lando Norris (revisión del 2026-10-28)

Byron: «toma nuevamente landonorris.com para ver cómo elevamos; anota pendientes y los vamos resolviendo». Se recorrió
landonorris.com y la página publicada, captura por captura. Lo que Lando tiene y la página no tenía, y su estado:

| # | Pendiente | Estado |
|---|---|---|
| 1 | Firma a mano que se dibuja al abrir, sobre el nombre | Quitada por Byron (2026-10-28: «ese byron cujano verde quítalo»); la firma queda solo en el pie |
| 2 | Manifiesto grande con palabras clave en lima que se encienden con el scroll | Hecho (`textos.manifiesto`, *asteriscos* = lima; panel → Textos) |
| 3 | Salón de obras (su «Helmets hall of fame») | Hecho (`textos.obras`: Tumbaco, Ilinizas, talleres; panel → Textos → «Salón de obras»; foto opcional) |
| 4 | «Lo que pasa en mis redes»: abanico de fotos y redes | Hecho (aparece con 3 fotos y al menos una red) |
| 5 | Palabra a mano sobre los clientes («Collabs») | Hecho («Clientes» en lima sobre los logos) |
| 6 | Pie como el de Lando: panel oscuro redondeado sobre lima, firma + frase, foto al centro, recorrido y redes a los lados, logos abajo | Hecho (`textos.pie_frase`) |
| 7 | Menú a pantalla completa | Hecho (botón junto a «Regístrate») |
| 8 | Que Byron aparezca: Lando está en cada pantalla | **Falta: Byron sube su retrato y sus fotos** (panel → Fotos y contenido → Subir foto) |
| 9 | Rendimiento: en el navegador de prueba (sin GPU) la ciudad y el final tardan en dibujar | Medido el 2026-10-28 (ver abajo): sin 3D la página va a 60 cuadros/s; el 3D se frena solo en equipos lentos. Falta confirmarlo en el equipo de Byron |
| 10 | Obras con foto real de cada proyecto | Falta que Byron cargue las fotos de cada obra |
- **2026-10-28 · Tipografías guardadas, «Escalo con IA» y anillos del link tree.**
  · Las 16 tipografías (página personal, landings, Academy y CRM) ya no se bajan de Google en cada build: viven en `src/fuentes/`
    (woff2 latinos de Fontsource, licencia SIL OFL 1.1) y se cargan con `next/font/local` (`src/fuentes/index.ts`). La verificación
    fallaba cuando Google no respondía (IBM Plex el 27, Montserrat el 28).
  · Palabras a mano: «Vendo con IA» → **«Gobierno con IA»** (EN «I govern with AI»). Byron: «debe dar poder» (se probaron «Escalo» y «Gerencio»; eligió «Gobierno»).
  · Link tree: cada enlace elige su anillo (afuera, medio, adentro o automático) en el panel; los que no eligen se reparten solos.
- **2026-10-28 · Landings por producto, Servicios, niveles en tarjetas, scroll de escritorio y fuga de costos.**
  Byron: «una sección de mis servicios… cada servicio, cada módulo y nivel del CRM con su landing… efecto wow… el precio alto debe
  parecer una ganga… todo lo que diga lo quiero debe tener su landing propia… una sola página, máximo un scroll… las tarjetas de cada
  nivel enfiladas horizontalmente que van pasando con el scroll… el scroll del mouse se siente lento en escritorio».
  · **Landing de cada producto:** `crm.321archlab.com/<slug>/<producto>` (`src/app/p/[slug]/[producto]`, `components/pagina/LandingProducto.tsx`;
    la dirección es el código en minúsculas con guiones: `crm-operativo`, `citas`, `levantamiento`, `ebook-n3`). Una por cada producto
    visible del catálogo (5 niveles, 13 módulos, 3 servicios, 11 sueltos). Liviana: sin 3D ni GSAP; mide 1,2–1,9 pantallas en
    escritorio. Precio como monumento: el número cuenta desde cero, lo que costarían por separado los módulos del nivel aparece tachado
    con el ahorro en un sello, «Son $13 al día» a mano y la instalación según contrato (1, 2 o 3 años) en barras. Todas las cuentas
    salen de `lib/pagina/producto.ts` sobre el catálogo y los descuentos del panel (regla C); si una cuenta no favorece, no aparece
    (el CRM Básico por separado cuesta menos, así que no muestra «por separado»). El botón «Lo quiero»: WhatsApp con el producto
    escrito (niveles, módulos, servicios), pedido directo (sueltos con formulario) o «Consulta tu lote» (informe del lote).
  · Todos los «Lo quiero» de la página (niveles, módulos, servicios y sueltos) llevan a su landing. Panel → Página → «Landings de tus
    productos» lista cada enlace para copiar (también sirven para anuncios). Evento nuevo: `vista_producto`.
  · **Servicios:** sección propia en fondo claro después de los módulos (Levantamiento, Sitio para inversionistas, Capacitación);
    antes salían mezclados con los módulos.
  · **Niveles del CRM:** el capítulo 8 ya no es lista + tarjeta; las capas pasan de lado como tarjetas (como las aulas de iAcademy)
    mientras el edificio enciende su piso; la tarjeta activa se ilumina en lima.
  · **Scroll de escritorio (medido):** la página medía 40 pantallas, unos 355 clics de rueda de punta a punta (solo «Del lote al
    edificio» pedía 52). En celular un gesto recorre varias pantallas, por eso allá se sentía bien. Sin 3D la página va a 60 cuadros/s:
    el problema no era el código de las animaciones. Cambios: capítulos fijados más cortos en escritorio (viaje 420→260 vh, obra
    580→340, giro, lo que hago, academy y el final), cada clic de rueda de ratón avanza 1,6 veces (el panel táctil queda igual) y la
    escena 3D se frena sola (sin resplandor y a resolución 1) si el equipo no sostiene ~40 cuadros/s. Ahora: ~194 clics de rueda.
  · **Fuga corregida:** la página pública mandaba al navegador el catálogo completo, con `costo_setup`, `costo_mensual`,
    `costo_unitario` y `resuelve` (cualquiera los veía en el código fuente). `leerCatalogo(true)` ahora entrega solo los campos públicos.
- **2026-10-28 · Menú sobre lo claro, rueda normal y precios grandes.**
  · La barra de arriba se volvía invisible sobre las secciones claras (el `mix-blend-difference` no mezcla dentro de una barra fija).
    Ahora cada sección clara lleva `data-claro` y la barra cambia a tinta al pasar sobre ella.
  · Rueda del ratón: se quitó el ×1,6 (Byron: «muy rápido en las partes sin 3D… vuelve al scroll mouse normal»). Quedan los
    capítulos más cortos y el freno de calidad del 3D.
  · Precios (Byron: «deben ser relevantes, están muy tímidos»): número en Anton de 40–48 px, mensualidad en lima y «Son $13 al día» a
    mano en niveles y módulos; servicios a 44–56 px; sueltos a 34 px.


## 14. Medición completa (2026-10-28)

Byron: «quiero medir todo… quién ve, de dónde, cuándo, cómo se llama… de mi página no se va sin dejarme dinero».

- **SQL 072 (`sql/072_pagina_medicion.sql`) — lo pega Byron.** Tabla `pagina_sesiones`: **una fila por visita** (regla H), con
  red, campaña (utm), página o landing, ciudad/región/país (los da Vercel; la IP no se guarda, solo una huella), dispositivo,
  navegador, sistema, idioma, tiempo a la vista, % que bajó, secciones que vio (en orden), cada clic con su texto y destino, y las
  conversiones (registro, WhatsApp, pedido, compra). `pagina_latido()` suma todo en una sola escritura cada ~20 s (solo si cambió) y
  al cerrar. Sin el SQL, la página sigue igual y el panel muestra los contadores de antes.
- **Quién es:** el navegador guarda un identificador al azar. Al registrarse (o volver con su pase), `pagina_identificar()` pone su
  nombre en **todas** sus visitas, también las anteriores. Antes de eso es «Anónimo» con ciudad, red y equipo. Un anónimo no tiene
  nombre: no se inventa ni se cruza con nada externo.
- **Panel → Mi página → Medición** (`Medicion.tsx`, `/api/pagina/medicion`, cuentas en `lib/pagina/resumen-medicion.ts`):
  visitas, personas, con nombre, volvieron, dinero, rebote, tiempo típico y cuánto bajan; embudo «visita → vio precios → abrió un
  producto → pidió → se registró → pagó»; redes, ciudades, equipos, landings, alcance por sección, campañas, horas; la lista de
  personas con su recorrido completo (cada visita con lo que vio y tocó, minuto a minuto); lecturas plegadas (regla B) y ayuda en
  cada término (regla A).
- **Pixel de Meta:** ViewContent de cada landing ahora lleva el producto y su precio; WhatsApp manda Contact con el producto; el
  pedido manda InitiateCheckout; la compra pagada manda **Purchase desde el servidor** (API de conversiones, `confirmarCompra`).
  Ya existían PageView, Lead y LeadCalificado.
- Pendiente legal (LOPDP): la página mide sin cookies de terceros propias, pero el Pixel sí usa cookies; conviene un aviso breve de
  privacidad en el pie con enlace a /privacidad (Byron decide el texto).

## 15. Regalos propios (2026-10-28)

Byron: «regalos en cada sección, con QR y botones… regalar mucho valor… con eso tener clientes a consultoría o mentoría 1-1» y,
sobre el plan, «hazlo tú».

- **Mini apps en `crm.321archlab.com/<slug>/regalo-<id>`** (`lib/pagina/regalos-propios.ts`, `components/pagina/RegaloPagina.tsx`):
  · **Diagnóstico de tu área comercial** (sección Niveles del CRM): 12 preguntas (sí / a medias / no) en atención, seguimiento,
    datos y dirección; puntaje por área y total (cuenta fija, sin IA), lo más débil y el nivel que lo resuelve (enlace a su landing).
    Cierra con «Revisar mi resultado con Byron», que abre WhatsApp con el puntaje escrito.
  · **12 mensajes de seguimiento por WhatsApp** (sección Módulos): por etapa y momento, con botón de copiar y versión para imprimir;
    cierra con el módulo Seguimientos y WhatsApp.
- **Para abrirlos hay que registrarse** (nombre y WhatsApp): el lead queda en el CRM con «Llegó por: regalo-<id>» en sus notas y la
  medición guarda qué regalo abrió, su puntaje y qué copió.
- **Valor de referencia:** el precio de instalación del producto del catálogo del que sale el regalo (Levantamiento $2.800,
  Seguimientos $1.800), tachado y «hoy: gratis». Si ese producto no está en el catálogo, no se muestra (regla C).
- **Banda en cada sección** (`components/pagina/TarjetaRegalo.tsx`): título, botón y QR (con `utm_source=qr` para medir cuántos
  llegan escaneando).
- Aviso en el pie y nueva sección en /privacidad sobre cómo se miden las visitas (incluye el Pixel de Meta).
- Pendiente de Byron: precio y formato de la **mentoría 1 a 1** (no está en el catálogo; sin eso no se publica precio) y los
  siguientes regalos (calculadora de cuánto construir y ganar, guía antes de comprar un terreno, ebook propio).

## 16. Regalo de bienvenida, mentoría 1 a 1 y estudio que vende (2026-10-28)

- **Regalo de bienvenida frente al nombre** (Byron: «junto a byroncujano ya debe haber un regalazo por visitarme… una sola vez»):
  sello lima que gira junto al nombre («Regalo por visitarme · informe de tu lote», $65 tachado, GRATIS). Abre `Bienvenida.tsx`:
  registro → clave catastral, número de predio o coordenadas → el **informe completo del lote** se genera y queda en «Mis compras».
  **Uno por persona:** el servidor revisa todas las compras de ese WhatsApp (aunque se registre de nuevo) con
  `detalle.bienvenida = true` (`bienvenidaUsada`, `reclamarBienvenida` en `lib/pagina/compras.ts`; ruta `/api/publico/pagina/bienvenida`).
  No pasa por la consulta de predios (abierta solo a quien califica), así llega a todos. El valor que muestra es el precio normal
  del informe en el catálogo.
- **Mentoría 1 a 1 · 90 días: $1.500** (SQL 073; Byron: «determina tú y argumenta tú»). 6 sesiones de 90 min cada dos semanas,
  plan de 90 días sobre su diagnóstico, revisión de su operación, anuncios y proyectos, WhatsApp directo y grabaciones.
  Argumento con el mismo catálogo: la Capacitación es $400 por 6 h en grupo (≈ $67/h para varios); el Levantamiento es $2.800;
  la mentoría son 9 h a solas con Byron más 90 días de WhatsApp por poco más de la mitad del levantamiento (≈ $167 por hora de
  sesión, $16,48 al día). Se edita en Precios. Su landing: `/byroncujano/mentoria-1a1`.
- **Biblioteca y estudio** (Byron: «eleva el nivel, explica de qué se trata, debe vender, parecer una ganga»): ahora son tarjetas
  de oferta «Tu libro y tus reels, hechos por nuestro estudio» con qué es, lista de lo que trae, en cuánto llega y el precio en
  grande. Los textos están en el catálogo (SQL 073 los carga; se editan en Precios), tomados de lo que el estudio ya entrega.
- **Landings:** los servicios muestran lo que cuestan al día durante lo que duran; «N usuarios incluidos» solo si es más de uno;
  la animación del título ya no corta las tildes de las mayúsculas.
- **«Del lote al edificio»** vuelve a 560 vh en escritorio (Byron: «se arma muy rápido, quiero que se vea la animación completa»).

## 17. Kit de IA inmobiliaria: el regalo por visitar (2026-10-28)

Byron: el sello «se ve pequeño, irrelevante; hazlo importante, que se vea valioso»; eligió «un kit, mucha IA inmobiliaria… súper útil
para el visitante… htmls deben ser mini apps… y una sesión conmigo solo si hace alguna compra (eso no se le dice)».

- **Tarjeta grande frente al nombre** (ancho ≥ 1280 px al lado; si no, debajo de la frase): «Tu regalo por visitarme · Kit de IA
  inmobiliaria», las siete herramientas, «Solo el informe de tu lote cuesta $65 · hoy, todo gratis» y «Lo quiero gratis».
- **`/byroncujano/regalo-kit`** (registro primero). Siete herramientas en una página (`RegaloPagina.tsx` → `Kit`):
  simulador de crédito (cuota fija, intereses e ingreso para que la cuota no pase del 30 %), rentabilidad de arriendo (bruta, neta,
  años para recuperar), cuánto pagar por un terreno (método residual, enlaza a la Factibilidad pagada), 15 prompts de IA
  inmobiliaria para copiar, los 12 mensajes de WhatsApp, el diagnóstico comercial y el informe del lote (uno por persona, §16).
  Las cuentas están en `lib/pagina/kit.ts` (con pruebas) y usan solo lo que escribe la persona.
- **Con Byron se habla solo después de comprar.** Ningún regalo ofrece conversar con él: el diagnóstico ya no dice «Revisar con
  Byron» (lleva al sistema que resuelve lo más débil y a WhatsApp con el equipo). La mentoría incluye WhatsApp directo porque se paga.
- Pendiente de Byron: el «Diagnóstico online» del catálogo es una videollamada a $0; choca con esa regla (quitarlo o ponerle precio).

## 18. El diagnóstico se paga (2026-10-28)

Byron: con él se habla solo si compra; sobre el «Diagnóstico online» a $0: «ponle precio».
- **SQL 074** (lo pega Byron): «Diagnóstico 1 a 1 con Byron · 60 min», **$150**, se descuenta completo si en 30 días contrata la
  mentoría o un sistema. Argumento: la hora de la mentoría sale ≈ $167 (SQL 073); el diagnóstico queda por debajo y es la puerta.
- **Se paga en línea** (PayPhone, PayPal o transferencia): el diagnóstico y la visita presencial ya no van a WhatsApp ni al registro;
  van a su landing y de ahí directo al pago (`SIN_FORMULARIO` en `lib/pagina/pedidos.ts`). Byron recibe el aviso para coordinar la
  fecha y la persona un WhatsApp de confirmación.
- Textos que decían «diagnóstico gratis» (base es/en, preguntas, cierre, registro, consulta de predios) ya no lo prometen.
  Si Byron guardó esos textos en el panel, mandan los del panel: hay que revisarlos en Mi página → Textos.

## 19. Agenda automática (2026-10-28)

Byron: «lo quiero todo automático. Desde mi página agendas todo automático, no quiero cobrar ni nada, solo asistir a las reuniones».

- **Qué se agenda solo** (`AGENDABLES` en `lib/pagina/agenda.ts`): Diagnóstico 1 a 1 (videollamada, 60 min) y Visita presencial (90 min).
- **Flujo:** «Lo quiero» → registro → pago con tarjeta (PayPhone o PayPal; la transferencia no se ofrece aquí porque hay que
  confirmarla a mano) → «Mis compras» se abre con **«Elegir mi horario»**: días y horas libres → confirmar. Si el precio está en $0
  en el catálogo, no hay pago: se abre la agenda directo (una sesión por persona, por su WhatsApp).
- **Al confirmar** (`lib/pagina/agenda-servidor.ts`, ruta `/api/publico/pagina/agenda`): evento en Google Calendar (el de
  `GOOGLE_CALENDAR_ID`), cita en el CRM (el recordatorio de 24 h lo manda n8n «Recordatorio de Citas 24H»), nota en el lead, aviso
  a Byron y WhatsApp a la persona con fecha, hora y el enlace de la videollamada. El hueco se vuelve a revisar contra el calendario
  justo antes de reservar.
- **Huecos:** días y horas del panel (Mi página → Calificación y secciones → «Tu agenda automática»), menos lo ocupado en el
  calendario, con anticipación mínima y días hacia adelante. Hora de Ecuador. Cálculo con pruebas (`agenda.test.ts`).
- **Videollamada:** la cuenta de servicio de Google no puede crear salas de Meet ni invitar; se usa la **sala fija** de Byron (Meet o
  Zoom) que se pega en el panel. Sin ese enlace, la confirmación no dice dónde conectarse.
- Pendiente de Byron: pegar su sala fija en el panel y confirmar que `GOOGLE_CALENDAR_ID` es su calendario (si fuera el de la
  cuenta de servicio, los eventos no los vería él ni se descontaría lo que ya tiene ocupado).
- **Calendario confirmado (2026-10-28):** los eventos del CRM los crea la cuenta de servicio `crm-321-calendar@…` en el calendario
  `brncjn@gmail.com` («Citas 321 Arquitectura»), el de Byron. Lo ocupado ahí se descuenta de los huecos.

## 20. Transferencias que se confirman solas, mentoría agendada y visita a $250 (2026-10-28)

Byron: «la transferencia puede confirmarse automáticamente con mi correo, el banco siempre notifica, el usuario debe enviar captura y
siempre llenar el espacio con mi correo» · «todo debe ser automático, mentoría también» · «visita presencial ponle 250 abonables».

- **Transferencia automática** (`lib/pagina/aviso-banco.ts` con pruebas, `aviso-servidor.ts`, ruta `/api/webhook/banco`):
  - La compra da un código corto (`PG` + 6 letras o números, sin 0/O/1/I/L). La pantalla de pago dice: transfiere el monto exacto,
    escribe el código en la descripción y el correo de aviso en «correo del beneficiario». Botón para subir la foto del comprobante
    (`/api/publico/pagina/comprobante`, Storage con URL firmada); la compra pasa a «Verificando el pago».
  - El banco de quien paga le manda el aviso a Byron → **n8n** (Gmail, filtrado por remitentes de bancos) → `/api/webhook/banco`
    con la clave de n8n. Se confirma solo si: (1) el remitente es un banco de la lista **y** Gmail validó su firma DKIM con ese mismo
    dominio; (2) trae el código; (3) aparecen los 4 últimos dígitos de la cuenta o el nombre completo del titular; (4) trae el monto
    exacto. Si trae el código pero algo no cuadra: «Por verificar» + aviso a Byron con la razón. Un correo sin firma de banco se ignora.
  - Panel: Mi página → Calificación y secciones → «Transferencias que se confirman solas» (correo y bancos). Sin correo, se confirman
    a mano como antes. En Compras: «Ver comprobante» y la razón del aviso del banco.
  - Lo agendable ya se puede pagar por transferencia.
- **Mentoría agendada sola:** `MENTORIA_1A1` está en `AGENDABLES` (6 sesiones de 90 min, cada 14 días). Se paga en línea desde su
  landing; la persona elige la 1.ª y las 5 siguientes se reservan solas a la misma hora (o al hueco libre más cercano, ±4 días, y al
  menos 7 días después de la anterior: `serie()` con pruebas). Si alguna no encuentra hueco, la persona la elige después en sus compras.
  Las sesiones quedan en `detalle.citas` (antes `detalle.cita`, que se sigue leyendo).
- **SQL 075** (lo pega Byron): Visita presencial con Byron · 90 min a **$250**, abonable si contrata en 30 días, con los casos en
  que sirve (antes de comprar un lote, en una obra, en una propiedad para invertir o remodelar, en su empresa); mentoría visible y
  activa; correo de avisos `brncjn@gmail.com` en los ajustes de la página.

## 21. Diagnóstico gratis con IA (CREATOR) y lo que se paga después (2026-10-28)

Byron: «el diagnóstico es gratis y debería ser automático en línea usando creator… se entrega todo lo que entrega creator. Ahí paga
lo que lanza el creator o agenda una cita conmigo para conversar al respecto, pero le cuesta… depende del perfil, desde 60 hasta 450 ·
mentoría ya como tal, son pagadas todas».

- **Flujo:** «Hacer mi diagnóstico gratis» → registro → `/api/publico/pagina/diagnostico` (`iniciar`) crea la compra
  `DIAGNOSTICO_ONLINE` en $0 (una por WhatsApp) y le pide a CREATOR el levantamiento (`POST {creator}/api/publico/autoservicio`, clave
  `CREATOR_WEBHOOK_SECRET`) → la persona llena el formulario de CREATOR → el análisis corre solo → CREATOR avisa a
  `/api/webhook/creator` → la compra pasa a «Entregado» con el enlace de la propuesta, le llega por WhatsApp y queda en sus compras.
- **Siguiente paso** («Tu diagnóstico», `?diagnostico=…`, desde la propuesta, el WhatsApp o sus compras):
  - **Revisión con Byron** (`REVISION_DIAGNOSTICO`, 60 min, agendable): el precio sale de su perfil, el mayor entre la tabla por
    tamaño de equipo ($60 · $120 · $200 · $300 · $450) y por lo que piensa invertir ($60 · $120 · $200 · $300). Pruebas en
    `diagnostico.test.ts`. Se edita en Mi página → Calificación y secciones → «Diagnóstico gratis con IA».
  - **Anticipo del paquete** (`PAQUETE_AIUDA`): el % de anticipo de CREATOR sobre la implementación con IVA del paquete elegido
    (los montos los calculó el motor de precios de CREATOR). Al pagar, agenda la reunión de arranque.
  - Las dos se cobran con PayPhone, PayPal o transferencia (confirmación automática, §20). Los precios se recalculan en el servidor
    desde la compra del diagnóstico; el navegador solo dice qué paquete.
- **SQL 076** (lo pega Byron): diagnóstico gratis con IA (textos nuevos), y los dos productos ocultos de la página.
- El diagnóstico ya no se agenda con Byron: con él se habla solo pagando (revisión, mentoría, visita o arranque del paquete).
- Textos base de la página (cierre, preguntas, botón) hablan del diagnóstico gratis. Si Byron guardó esos textos en el panel,
  mandan los del panel: revisarlos en Mi página → Textos.

## 22. «Informe del lote» → «Informe del predio» (2026-10-28)

Byron: «"informe de lote" ahora es informe del predio porque puede ser lote o ya construido». Cambian todos los textos que ve la
gente (página, regalo de bienvenida, kit, compras, PDF: «INFORME DEL PREDIO · QUITO»); el código interno sigue siendo
`INFORME_LOTE`. **SQL 077** (lo pega Byron) cambia el nombre en el catálogo. Los términos técnicos de zonificación («lote mínimo»,
«área del lote») se quedan como los usa el Municipio.

## 23. El viaje 3D, a nivel de entrega (2026-10-28)

Byron, sobre el capítulo «01 · El terreno»: «muy tímido; prácticamente esto pasa en el hero, debe ser fuerte, con personalidad». Se
evaluó cambiar el 3D por un video que avanza con el scroll (técnica de midudev/mcp-higgsfield-landing y oso95/scroll-world: `currentTime`
fijado por el scroll, clips con GOP corto); Byron decidió **seguir con el 3D, todo con código, sin Higgsfield**, y dejarlo de entrega.

- **Texto de los capítulos:** el «golpe» en letra de cartel (Anton), una barra lima, el resto en serif cursiva con lo importante en
  lima, y el número del capítulo gigante y calado detrás. En los textos del panel, «|» separa el golpe y `*palabras*` van en lima
  (sin «|», el golpe es hasta la primera coma).
- **Encuadre por pantalla** (`correr(x, y)` en `escena.ts`, `encuadre()` en el viaje): escritorio, texto a la izquierda y objeto a la
  derecha y más cerca; celular (composición vertical propia), texto arriba y objeto grande en la mitad de abajo; al final la cámara
  se abre para que el edificio entre entero sobre los botones. Las fotos del viaje van debajo del texto en pantallas anchas.
- **Trayectoria en el celular:** el edificio baja para que el texto se lea limpio.
- **Cierre:** la universidad se va al llegar a «Byron Cujano» aunque no haya retrato (antes tapaba el nombre y los botones). Con el
  retrato subido, el final vuelve a ser Byron hecho de luz.

## 24. Un solo viaje: numeración, índice y portada en el celular (2026-10-28)

Byron: «me parece desordenado; no quiero quitar nada; quiero que el viaje sea coherente, fluido y conecte todo con todo» · «al inicio
se desvanece muy rápido, no deja ver la tarjeta de regalo».

- **Una sola numeración** (`capitulos` en `Cinematico.tsx`): 01 El terreno · 02 La obra · 03 La venta · 04 La persona · 05 Lo que hago
  · 06 Del lote al edificio (con el salón de obras) · 07 Tu lote · 08 Trayectoria · 09 Cada capa, un sistema (niveles, módulos y
  servicios) · 10 Más para tu negocio · 11 iAcademy · 12 Redes · 13 Hablemos. Los capítulos que no se muestran no cuentan. Rótulos,
  menú, pie e índice usan la misma lista. «Lo que hago» numera sus paneles 01/04…
- **Índice fijo** (escritorio): píldora abajo a la derecha con «05 / 13 · capítulo», barra de avance y «↓ siguiente»; al pasar el
  mouse se abre la lista completa. Cambia de colores sobre las secciones claras. Celular: una línea bajo la barra con el capítulo,
  que aparece al cambiar y se recoge sola.
- **Portada en el celular:** si es más alta que la pantalla (el Kit de regalo debajo del nombre), primero sube con el dedo hasta
  mostrar la tarjeta entera y recién después se desvanece; el resto del viaje corre en lo que queda (`I`, `q()`, `P()`).

## 25. «Quién soy» y los pilares como hilo de todo el sitio (2026-10-28)

Byron: «necesito algo donde diga quién soy y qué hago, en la transición entre el arranque y 01 el terreno; siento que no hay
sinergia entre todo el sitio».

- **«Quién soy»** (texto `quien_soy`, editable en Mi página → Textos; «golpe|resto» con *lima*): su propio tramo del viaje entre la
  portada y el capítulo 01. Debajo, los **cuatro pilares** (las palabras de la portada: Diseño · Construyo · Gobierno con IA · Enseño
  a hacerlo), cada uno con el capítulo donde se demuestra (01, 06, 09, 11) y enlace.
- **El hilo:** cada rótulo de capítulo lleva, escrita a mano en lima, la marca del pilar que demuestra (01 El terreno · Diseño, 02 La
  obra · Construyo, 06 Del lote al edificio · Construyo, 09 Cada capa · Gobierno con IA, 11 iAcademy · Enseño a hacerlo…). La
  tesis se presenta al inicio y todo vuelve a ella.
- Tiempos del viaje: la escena arranca cuando «Quién soy» se va; cada capítulo entra cuando su objeto empieza a crecer (iglú, choza,
  casa). Viaje más alto (escritorio 310vh, celular 430vh) para que nada se apure.

## 26. Versión nueva del recorrido, en borrador (2026-10-29)

Byron: «nada de capítulos, no es un libro… quiero que mi página sea entendible hasta para el más tonto… mucha animación, transición,
pero no comunica nada». Pidió verla en borrador para compararla con la actual, **sin quitar la actual** y conservando la pastilla
del índice, las marcas a mano, las animaciones, las transiciones y el final con el nombre gigante.

- **Cómo se ve:** `crm.321archlab.com/byroncujano?borrador=1` (no se indexa). Sin el parámetro sigue la versión actual. El tema es
  el mismo componente (`Cinematico.tsx`): cada parte es un bloque con nombre (`bloques`) y dos órdenes, `ORDEN_ACTUAL` y
  `ORDEN_NUEVO`; los títulos de la nueva están en `L2`.
- **Orden nuevo** (¿quién es? → ¿le creo? → ¿cómo trabaja? → ¿qué me ofrece? → ¿cómo empiezo?): Quién soy (el viaje 3D) ·
  manifiesto · Mi historia (la persona, la marquesina, Lo que hago y la Trayectoria, seguidas) · Cómo trabajo (el plano isométrico,
  con los pasos 1 a 5) · Obras · Consulta tu predio · IA para tu empresa (sistemas, por módulos, servicios) · Cursos (iAcademy y
  libros/reels) · Preguntas · Redes · Hablemos · el final con el nombre.
- **Sin números de capítulo:** los rótulos, el menú, el pie y la pastilla dicen el nombre de la parte; la pastilla sigue con su
  barra de avance y «↓ siguiente». Las cuatro tarjetas de «Quién soy» dicen a dónde llevan (Consulta tu predio, Obras, IA para tu
  empresa, Cursos).
- **Manifiesto propio** (`promesa`, en Mi página → Textos): lo que gana quien llega, no un resumen de lo de arriba.
- **Predio** en vez de terreno o lote en los textos de la página y del catálogo (SQL 080); los términos técnicos de los informes
  (área del terreno, lote mínimo) se quedan. «Quién soy»: «Empresario, constructor y corredor de bienes raíces… *de la idea a la
  venta*».
- Cuando Byron apruebe, la nueva pasa a ser la de siempre (cambiar el orden por defecto) y la actual queda en el historial de git.
- **Los cuatro pilares con sentido** (SQL 081; Byron: «Diseño, Construyo, Gobierno con IA, Enseño… no tiene sentido»): Analizo tu
  predio · Construyo tu obra · Vendo con IA · Te enseño a hacerlo, en el orden de un proyecto. En «Quién soy» (borrador) cada
  tarjeta dice qué puedes hacer tú con eso y lleva justo ahí: Consulta tu predio, Obras, IA para tu empresa, Cursos.

## 27. El método como columna de la página (2026-10-29, borrador)

Byron: «desarrollo de proyectos inmobiliarios, de la idea a la venta: desde el fondeo, adquisición del terreno, diseño del concepto,
estudios técnicos y proyecto definitivo, aprobación, marketing, ventas en planos, fondeo banca, construcción, venta y entrega. Ese es
mi proceso y método; ahí entra todo lo que hago y ofrezco». Y: «Consulta tu predio, IA para tu empresa y por módulos son listas
sueltas sin objetivo… no se entiende si se vende, se regala, para qué sirve».

- **Fase por fase** (`metodo` en Textos, editable en Mi página → «Tu método, fase por fase»): cada fase dice lo que hace Byron y
  ofrece los productos del catálogo que sirven en ella (por código). Cada producto lleva qué es (Gratis · Informe · Sistema de IA ·
  Servicio), para qué sirve y su precio (pago único, o instalación + mensualidad y lo que es al día). La consulta gratis del predio
  va dentro de «Adquisición del predio» (con el ancla `#lote`); lo que no cae en ninguna fase va a «Y en toda tu empresa».
- En el borrador ya no hay secciones sueltas de «Consulta tu predio», «Por módulos» ni «Servicios»: todo vive en su fase. Los
  sistemas completos quedan en **«Mi ventaja»** con lo que hacen; el estudio pasa a **«Tu libro y tus reels, hechos en nuestro
  estudio IA»** y las preguntas a **FAQs**. El plano isométrico es la entrada del método («Mi método»).
- Portada: «Desarrollo de proyectos inmobiliarios, de la idea a la venta» (SQL 082). Manifiesto del borrador sobre las fases.

## 28. «Desarrollo inmobiliario inteligente»: el método en 10 fases y el scroll de escritorio (2026-10-29, borrador)

- **El método** (Byron): 1. Ronda de fondeo · 2. Terreno · 3. Concepto y mercado · 4. Anteproyectos · 5. Marketing y testeo ·
  6. Preventa en planos (30 %, validación) · 7. Arranque de obra · 8. Ronda de fondeo · banca (crédito puente) · 9. Construcción y
  ventas · 10. Entrega y cierre. Su nombre, escrito a mano junto a «Mi método»: **Desarrollo inmobiliario inteligente**.
- **Dónde aparece:** «Quién soy» (los diez pasos, cada uno lleva a su fase) · «Mi método» (el plano isométrico) · «Las 10 fases»
  (la sección horizontal que antes eran los pilares de «Lo que hago») · «Lo que te doy en cada fase» (los productos por fase).
- **iAcademy** con la i minúscula aunque el texto vaya en mayúsculas (`iA()` en `Cinematico.tsx`).
- **Scroll de escritorio** (mouse): las animaciones siguen al scroll con un segundo de suavizado (`scrub: 1`), la escena 3D se
  acerca a su punto sin saltar (`seguirAvance`), los fundidos del viaje son 1,6 veces más largos y el viaje mide 520vh. La portada se
  queda quieta un tramo antes de irse y «Quién soy» dura más. Con el dedo (celular, tablet) todo queda igual.

## 29. Página regalona: un regalo por fase del método (2026-10-29, borrador)

Byron: «esta página debe ser súper regalona: todo IA inmobiliaria, mini apps, ebooks, prompts… muchos regalos, al menos 3K en
regalos».

- Ocho guías nuevas (contenido en `lib/pagina/regalos-guias.ts`, ficha en `regalos-propios.ts`): guion para inversionistas (fase 1)
  · 20 prompts de estudio de mercado (3) · lista del anteproyecto (4) · plan de lanzamiento en 30 días + 30 ideas de contenido (5)
  · guion de llamada de preventa (6) · lista de arranque de obra (7) · lo que pide el banco para el crédito puente (8) · lista de
  entrega y cierre + mensajes para compradores (10). Junto a las de antes: Kit de IA inmobiliaria (2), 12 mensajes de WhatsApp (6) y
  diagnóstico comercial (en toda la empresa). Cada guía se abre en `/<slug>/regalo-<id>` después del registro: líneas para copiar o
  para marcar, imprimible, y termina en el producto que lo hace por ti y WhatsApp.
- En «Lo que te doy en cada fase» cada fase muestra su regalo, y arriba va el total: «11 regalos gratis · $X en valor de
  referencia». El valor de cada regalo es el precio del producto del catálogo del que sale (regla C); sin producto no muestra valor.
- El contenido de las guías está en español; en inglés se muestra el mismo contenido hasta traducirlo.

## 30. Las 10 fases dentro del edificio de «Mi método» (2026-10-29, borrador)

Byron: «devuélveme la sección 5 Lo que hago. Las 10 fases debemos desarrollarlas en la animación del edificio "Mi método" con el
mismo contenido de las 10 fases y sin quitar los textos que pasan en Mi método». Y: «manifiesto muy largo», «quita letra a mano de
Trayectoria».

- «Lo que hago» vuelve con sus pilares (Arquitectura y corretaje, Construcción…), en su lugar de antes.
- «Mi método» (plano isométrico, más largo en la nueva: 960vh escritorio, 760vh celular): las cinco frases se quedan y, bajo cada
  una, pasan una a una sus fases (`GRUPOS_ISO`): fondeo y terreno → concepto y mercado → anteproyecto y marketing → preventa,
  arranque, crédito puente y construcción (los pisos suben mientras pasan) → entrega y cierre (se enciende). Cada fase dura lo mismo,
  con su número, título, texto y «Lo que te doy en esta fase ↓».
- Manifiesto de la nueva, corto: «Diez fases, del fondeo a la entrega. Yo las recorro todas, con inteligencia artificial en cada
  paso». Trayectoria sin marca a mano.

## 31. Nombre vivo, regalos en violeta y la escena como lámina de arquitectura (2026-10-30, borrador)

Byron: «mi nombre que resalte más… que se descomponga y forme otras palabras o que interactúe con el mouse… lo más chévere»;
«las tarjetas de regalos deben ser de otro color, el complementario al lima»; «la animación del 3D desde el iglú hasta el edificio
que se vea más arquitectónica, técnica… toma los diagramas, las líneas… mientras avanza también avanzan las instalaciones, personas,
autos… que no parezca videojuego». Referencias: láminas de contenedores con llamadas y un video de un contenedor que se abre.

- **Nombre vivo** (`cine/NombreVivo.tsx`): el nombre en partículas que se arma, se queda, estalla y se rearma en «DE LA IDEA / A LA
  VENTA» y «DESARROLLO / INTELIGENTE» (`L2.frasesNombre`), y vuelve. El cursor o el dedo empuja las partículas y las enciende en
  lima; un clic sobre el nombre salta a la siguiente frase. Física por tiempo (igual de rápida en equipos lentos). El h1 real queda
  debajo, transparente, para lectores de pantalla; con «reducir movimiento» se ve el h1.
- **Regalos en violeta** (`CINE.regalo` #7b5cff, complementario del lima): tarjeta del kit en la portada, regalos de cada fase, el
  total y las bandas de regalo con su QR.
- **Capa técnica** (`cine/tecnico.ts`, solo en la versión nueva y solo durante el viaje): llamadas con línea guía y rótulo por etapa
  (iglú, choza, casa, edificio), cotas del lote con el largo real de cada lado, líneas de construcción punteadas con sus ejes A, B,
  C…, calle con autos en alambre, gente a escala que aparece de a poco, instalaciones (agua, electricidad, datos) que suben piso a
  piso en el edificio, y un cajetín de lámina con la etapa. Menos resplandor, aristas dibujadas sobre lo sólido y materiales casi
  sin color (maqueta blanca).

## §32 · Fotos y logos solo en el borrador (2026-10-30)

- `contenido.borrador = { fotos, galeria, logos }`: `datosPublicos(slug, vp, borrador)` lo usa solo con `?borrador=1`; la página
  publicada sigue con lo suyo. El panel no lo edita todavía, pero al guardar lo conserva (`limpiarContenido`).
- Imágenes optimizadas en `public/pagina/byroncujano/` (webp ≤1200 px; logos PNG sin fondo para el filtro blanco). SQL 084.
- Fuera hasta tener lo que falta: logos TIEME y SIP Medical (autorización del cliente), fotos de escenario (generadas con IA,
  regla C) y propiedades del corredor (tipo, sector, vendida/arrendada, año). Las fotos de propiedades ya están optimizadas.
- Regalos en lava (2026-10-30, Byron: «no quiero morado… naranja rojo fuego lava en todos los regalos»): `CINE.regalo #d92d0a`
  (botón con letra blanca, 4,8:1), `regaloClaro #ff7a33` (acento sobre oscuro), brillos `rgba(255,74,20)`. La página de cada
  regalo (`RegaloPagina`) cambia su acento del lima a `#ff5a1f`.

## §33 · Fondo de la portada: guilloché + ciudad de noche (2026-10-30)

Byron: «algo al fondo que inyecte al subconsciente opulencia, dinero, negocios, sin mostrar dinero ni opulencia» → «combina 1 y 3».
`cine/FondoOpulento.tsx` (solo `?borrador=1`, detrás del nombre): banda de guilloché en champán (las líneas de billetes y esferas de
reloj) que gira lento y se ondula con el cursor, sobre una ciudad vista desde arriba (retícula girada, ventanas ámbar que se
encienden y apagan, luces de autos). ~30 cuadros/s, se detiene fuera de pantalla, quieta con «reducir movimiento». Se desvanece
con la portada (`[data-c="fondo"]`). Logos de TIEME y SIP Medical agregados a la SQL 084 (autorizados por sus representados).
- Nombre en reposo con su letra de siempre (2026-10-30, Byron: «no me gusta la nueva letra de mi nombre… solo los efectos siguen»):
  `NombreVivo.onReposo` cruza el h1 (Anton, segunda línea calada) y las partículas; estas solo se ven con el cursor encima, al
  estallar y en las otras frases.

## §34 · Lava radiactiva, fotos con personalidad y las reglas del método (2026-10-30)

- Lava viva: `.pp-lava` (degradado que corre, letra oscura, brillo) en todos los botones de regalo; `.pp-texto-lava` /
  `.pp-texto-lima` para texto. El nombre en reposo: «BYRON» en lava, «CUJANO» calado en lima; partículas lava/lima.
- Puente portada → Quién soy: el fondo (guilloché + ciudad) queda a media luz detrás de «Quién soy»; su titular brilla en lava.
- `FotoViva` (reemplaza la polaroid en la nueva): entra como escaneo de IA (se abre, barre una línea lima→lava, gris→color,
  esquinas de visor) y se inclina con el cursor. Retrato en modo héroe en «Quién soy» (escritorio) y primero del collage.
- Línea del tiempo: cada hito lleva una foto de obra (galería en orden) del otro lado de la línea.
- `Textos.principios` (panel → Textos): «Primero vendemos, después construimos · Mitigamos el riesgo · Tu dinero, en fideicomiso ·
  Alto ticket, altísima absorción: nichos». Encabezan Mi método y corren en dos cintas (lava y lima). Las fases 3, 6 y 7 los
  repiten en su texto.
- Drive: carpeta «07 En la página (fotos en uso)» con los originales de las fotos que usa la página.

## §35 · Fotos sin repetir, cinta fluida, QR con margen, promoción y el final piso por piso (2026-10-30)

- Reparto sin repetir (nueva): retrato → «Quién soy»; `borrador.retratos` (silla, oficina, calle) → collage y final;
  `borrador.propiedades` → collage y paneles de «Lo que hago»; obra → línea del tiempo. Sin polaroids sueltas; el pie no lleva foto.
- Cinta: `Cinta` vive fuera del componente; adentro se volvía a montar en cada render y la animación se reiniciaba a la vista.
- QR de la tarjeta de regalo con marco del mismo color (p-4) y margen 2 del código.
- `catalogo_aiuda.precio_promo` (SQL 085): tacha el normal, vale para todos y es lo que se cobra (`precioPara`, `ganga`). Panel →
  Precios → «Promoción» (con su ayuda). Ebooks 2,99 / 5,99 / 8,99 y pack de reels 9,99.
- Final (nueva): ya no es el retrato de partículas; la foto (`retratos[2]`) sube en 14 pisos de abajo arriba con su borde de
  lava, sobre el marco de la lámina, y la recorre un escaneo. Sección `#yo` de 260vh en la nueva.

## §36 · Todas las fotos contigo y acordes a su lugar (2026-10-30)

Byron: «todas deberían ser conmigo en la foto», «coherencia con el contexto», «iAcademy yo como speaker», «todas con foto».
Reparto (SQL 086): `borrador.hago` = un panel de «Lo que hago» cada una (predio → con el maestro señalando el terreno; obra →
caminando la losa; vender con IA → en la oficina con la laptop; enseñar → en escenario). `borrador.galeria` = un hito cada una, en
orden (arquitectura → planos en mano; máster → estructura; corredor → leyendo el predio; 321 → la obra al amanecer; residencial →
entre muros; sistemas de IA, AiUDA e iAcademy → como speaker). `retratos` = collage (silla, con el equipo) y final (calle). Sin
repetir; los hitos sin foto propia no toman otra.

## §37 · Las fotos dejan de flotar: cada una se ajusta a su lugar (2026-10-30)

Byron: «la foto del final está muy sola puesta ahí, no se ajusta a nada, es un objeto fuera del diseño; cuida eso en todas».
- `FotoViva sangrado` + `mascara`: sin marco, los bordes se funden con el color de la sección.
- «Lo que hago»: la foto ocupa el lado derecho del panel a sangre y se disuelve en su color; en el celular, de fondo tenue.
- Línea del tiempo: cada foto cuelga de su nodo con un tirante, como su tarjeta; `FotoGaleria.posicion` encuadra a la persona.
- Final: de cuerpo entero, saliendo de la noche detrás del nombre, con luz de lava detrás y la regla de niveles; sin marco.
  Foto nueva (escenario bajo las luces) en SQL 087.
- `iAcademy` con i minúscula también en los títulos de los paneles.

## §38 · Copy de alto nivel y SEO (2026-10-30)

Byron: «muy tibio y debe decir que domino la IA, no textual; todo el sitio debe tener copy ganador de alto nivel, SEO, etc., a
estándares mundiales».
- Copy (SQL 088 + base.ts): titular «Desarrollo inmobiliario con inteligencia artificial propia. Vendo antes de construir.»;
  subtítulo, «Quién soy» (se queda el golpe que Byron eligió), promesa, giro, proyecto y cierre reescritos. La fuerza sale de lo
  cierto (IA propia, vender antes de construir, de la idea a la entrega); nada de cifras ni superlativos sin respaldo (regla C).
- SEO de `/<slug>`: título con nombre + promesa, descripción de 158, canónica, hreflang es/en/x-default, Open Graph (locale,
  1200×630) y Twitter `summary_large_image`, `max-image-preview: large`. Datos estructurados schema.org (`Person` + `ProfilePage`:
  cargo, empresas, temas, redes, ciudad), todo leído de los datos de la página. Borrador y vista previa: noindex y sin JSON-LD.
- `app/sitemap.ts` (página es/en + landing de cada producto visible; solo si la página está publicada) y `app/robots.ts`.

## §39 · La versión nueva pasa a producción (2026-10-30)

Byron: «listo, ponlo en producción, ya no borrador». `/<slug>` muestra la versión nueva con sus fotos y logos
(`datosPublicos(..., borrador = true)` por defecto). La anterior queda en `?anterior=1`, sin indexar; `?borrador=1` y
`/<slug>/borrador` siguen abriendo la nueva (enlaces viejos). El JSON-LD y la indexación quedan en `/<slug>`.

## §40 · Collage de «Mi historia»: el principal y tres detrás (2026-10-30)

`retratos`: el primero es el principal, el último es el del final, los del medio (hasta tres) van detrás del principal, uno por
esquina libre, apenas montados para que se vean enteros (contenedor `aspect-[1/1.1]`). `FotoViva claro`: pie en tinta y esquinas
oliva sobre el caqui (el lima no se leía). SQL 089.

## §41 · Le Paysage, proyecto entregado (2026-10-30)

Byron: «usa fotos de Le Paysage para mostrar proyecto terminado y entregado; ya no agregues nada, solo optimicemos fotos».
Le Paysage va primero en el salón de obras con su foto (acceso y fachada). En la nueva, las fotos de las obras van a color (antes
grises y al 60 %). SQL 090.

## §42 · Link tree vivo (2026-10-30)

Byron: «se desborda; quiero pulsos como el iglú y destellos con rayos; que se note que los textos son enlaces sin flechas ni
"toca aquí"; lima y lava; que el sitio se vea vivo, que respire». `LinkTree`: viewBox con margen (el anillo de afuera ya no se
corta en el celular); pulsos lima/lava que salen del centro; rayos que corren del centro a los anillos; cada palabra late a su
turno (onda alrededor del anillo, lima y lava alternadas); los anillos respiran; el botón del centro late. Sin la flecha del
centro. Todo se apaga con «reducir movimiento».

## §43 · Fotos de IA, AiUDA e iAcademy (2026-10-30)

Byron subió las fotos pedidas a «07 En la página». Trayectoria: 6 Mis sistemas de IA → frente a las pantallas; 7 AiUDA → en
reunión con el equipo de un cliente; 8 iAcademy → en la pizarra. «Lo que hago» · Sistemas IA → vista cenital del escritorio con los
tableros. SQL 091. Falta solo una foto propia para el hito del corredor (entregando llaves o mostrando una propiedad).

## §44 · Link tree: luz orgánica, no neón (2026-10-30)

Byron: «parece videojuego; usa el estilo de Igloo, esa iluminación orgánica, ese ritmo, pulso, textura; el entorno debe ser luz y
oro opulento sin ser oro ni dinero». Fuera los rayos y los anillos de neón. Ahora: fondo casi negro con calidez ámbar; una luz
champán que respira desde el centro (dos ondas desfasadas, difusas); dos reflejos que derivan lentos; brillo especular que recorre
las letras (degradado animado, como luz sobre metal); cada palabra respira a su turno con un halo cálido; grano de película encima.
Lima solo al pasar el cursor. Todo se apaga con «reducir movimiento».
- Corrección para el iPhone (Byron: «veo letras cortadas en móvil, no veo pulso ni respiración, debe pasar algo cuando toco»):
  la luz que respira y los reflejos pasan a capas HTML (Safari no animaba filtros ni escalas dentro del SVG); sin `filter` en las
  palabras (Safari recortaba los glifos); el cuadrado mide `min(100%, alto disponible)` para no salirse por los costados; al tocar,
  nace una onda de luz cálida donde cae el dedo; las palabras respiran con más contraste (0,5 → 1).

## §45 · Link tree: rayos, profundidad y destellos en lienzo (2026-10-31)

Byron: «siguen letras cortadas, cero efectos; quiero destellos con rayos, profundidad, tipo Igloo». Dos causas en su iPhone:
(1) el texto sobre el inicio del trazo circular se cortaba en Safari → el trazo da dos vueltas y las palabras van en la del medio;
(2) los efectos eran CSS y con «reducir movimiento» se apagaban todos → ahora la luz va en `LuzLinks.tsx` (lienzo 2D): rayos
volumétricos que giran y respiran, polvo dorado en 3D que viene hacia ti (profundidad), núcleo que late, destellos de cuatro puntas
sobre los anillos y, al tocar, una onda de luz con ráfaga de destellos. Con «reducir movimiento» solo se detiene el giro.

## §46 · Link tree vuelve al original (2026-10-31)

Byron: «no me gusta, déjalo como al inicio, plano, solo blanco y negro». `LinkTree.tsx` vuelve a la versión de §17/§21 (blanco y
negro, anillos que giran, lima solo al pasar el cursor) y se borra `LuzLinks.tsx`. Se quedan solo las dos correcciones invisibles
para que no se corten las letras en el iPhone: el trazo de dos vueltas y el cuadrado `min(100%, alto)` con margen en el viewBox.
