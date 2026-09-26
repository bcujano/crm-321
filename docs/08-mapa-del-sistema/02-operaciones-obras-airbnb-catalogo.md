# Auditoría B — CRM 321: Operaciones (Obras, Base de precios, Catálogo 321, Propiedades, Admin Airbnb)

**Repositorio:** `C:\dev\crm-321` (Next.js 16.2 App Router + React 19, Supabase, Vercel — `package.json`; el `CLAUDE.md` del repo todavía dice "Next.js 15").
**Fecha de la auditoría:** 2026-09-19. **Modo:** solo lectura. No se modificó código, no se desplegó nada, no se llamó ninguna API de escritura.
**Método:** lectura completa del código de las páginas, rutas API, `src/lib` y migraciones `sql/*.sql` + `supabase/*.sql`. Además se hicieron **consultas de solo lectura** a la base de producción (esquema OpenAPI de PostgREST y conteos `HEAD count=exact`) para confirmar qué columnas y tablas existen de verdad. Aquí no se escribe ningún valor secreto: solo nombres de variables.

> **Conclusión general.** Obras y Admin Airbnb se ven completos en pantalla (9 y 9 pestañas), pero **la mitad de esas pestañas no guardan nada en producción**. Las rutas API usan columnas y tablas que no existen en la base. Hoy lo único que funciona de punta a punta en Obras es: crear la obra, las 14 fases con su avance, la bitácora y los planos/documentos (con restricciones). En Admin Airbnb funciona: propiedades, reservas, gastos, tareas, inventario y pagos de servicios. **No existen** cronograma real (Gantt/dependencias), cronograma de desembolsos, APU ni presupuesto por rubros, órdenes de compra, cálculo de materiales, nómina, liquidaciones al propietario, doble verificación ni sincronización automática de iCal.

---

## 0. Mapa rápido y hallazgos críticos

### 0.1 Rutas en alcance

| Módulo | Páginas (UI) | API | Tablas |
|---|---|---|---|
| Obras | `/obras`, `/obras/[id]`, `/obra-publica/[token]` (pública) | `/api/obras`, `/api/obras/[id]` + 8 subrutas, `/api/obra-publica/[token]` | `obras`, `obra_fases`, `obra_registros`, `obra_documentos`, `obra_proveedores`, `obra_entregas`, `obra_pagos`, `obra_personal`, `obra_asistencia`, `obra_checklists` |
| Base de precios | `/catalogo`, `/cotizacion/[id]` | `/api/catalogo` (+ RPC `search_catalogo`) | `catalogo_rubros`; la cotización se guarda en `leads.cotizacion_*` |
| Calculadora ROI | `/calculadora-roi` (pública), `/admin/roi-units` (admin) | `/api/roi-units`, `/api/roi-units/[id]` | `roi_unit_types` |
| Catálogo 321 | `/catalogo-321`, `/catalogo-publico` | `/api/catalogo-321`, `/api/catalogo-publico` | `catalogo_321` |
| Propiedades | `/properties`, `/properties/[id]` (proyectos se ven en `/properties`) | `/api/properties` (`?type=projects`) | `properties`, `projects` |
| Admin Airbnb | `/admin-airbnb`, `/admin-airbnb/[id]`, `/admin-publica/[token]` (pública) | `/api/admin-airbnb` + 9 subrutas, `/api/admin-publica` | `propiedades_admin`, `reservas`, `gastos_propiedad`, `tareas_propiedad`, `inventario_propiedad`, `unidades_vivienda`, `documentos_admin`, `pagos_servicios`, `mantenimientos`, `personal_admin`, `novedades_admin` |

No existe `src/app/projects`. Los "proyectos" (portafolio) se manejan como una segunda tabla dentro de `/properties`.

### 0.2 Datos reales en producción (conteos de solo lectura, 2026-09-19)

| Tabla | Filas | Comentario |
|---|---|---|
| `obras` | 3 | 2 completadas y 1 en curso (88,5 %). Ninguna tiene `lead_id` ni `cotizacion_id` |
| `obra_fases` | 42 | 3 obras × 14 fases por defecto |
| `obra_registros` (bitácora) | 0 | Nadie ha usado la bitácora; por eso tampoco hay gastos ni fotos |
| `obra_documentos`, `obra_proveedores`, `obra_entregas`, `obra_pagos`, `obra_personal`, `obra_asistencia`, `obra_checklists` | 0 | Coincide con que las API están rotas (ver 1.7) |
| `catalogo_rubros` | 540 | 502 CAMICON (OCT-DIC 2025) + 20 "321 Servicios" + 18 "321 Containers" (2025-2026) |
| `catalogo_321` | 2 | 1 cabina container y 1 servicio |
| `roi_unit_types` | 5 | Precios reales (USD 10.000–27.000), distintos a la semilla de la migración |
| `properties` | 1 | — |
| `projects` | 0 | — |
| `propiedades_admin` | 1 | Airbnb, comisión 25 %, `ical_url` cargado, `token_publico_activo=false` |
| `reservas` | 3 | **Las 3 vienen de iCal con monto $0**, de 11, 276 y 368 noches: son bloqueos del calendario de Airbnb, no huéspedes |
| `tareas_propiedad` | 1 | Limpieza pendiente |
| `gastos_propiedad`, `inventario_propiedad`, `unidades_vivienda`, `documentos_admin`, `pagos_servicios`, `mantenimientos`, `personal_admin`, `novedades_admin` | 0 | — |
| `liquidaciones`, `cotizaciones`, `presupuestos` | **no existen** | — |

### 0.3 Hallazgos críticos (prioridad)

| # | Severidad | Hallazgo | Evidencia |
|---|---|---|---|
| C1 | **Crítica (seguridad)** | Las políticas RLS `FOR ALL USING (true)` sin `TO role` dejan que **cualquiera con la llave anónima pública** lea (y según la política, también escriba) `obras`, `obra_fases`, `propiedades_admin`, `reservas`, `catalogo_rubros`, `catalogo_321`, `roi_unit_types`, `obra_pagos`, `inventario_propiedad`, etc. Se comprobó la lectura con la llave anónima (HTTP 200 con conteos). `propiedades_admin` incluye datos del propietario, `instrucciones_acceso` (códigos de acceso) y `token_publico`. `reservas` incluye teléfono y email de huéspedes. `properties` sí está bien protegida (anónimo ve 0 de 1) | `sql/005_admin_airbnb.sql:159-162`, `sql/006_seguimiento_obra.sql:219-221`, `sql/003_catalogo_rubros.sql:38-39`, `sql/015_admin_airbnb_pro.sql:867-891`, `sql/025_catalogo_321.sql:32` |
| C2 | **Crítica (seguridad)** | El portal del propietario `/admin-publica/[token]` **no revisa `token_publico_activo`**. El token se genera solo al crear la propiedad (`DEFAULT gen_random_uuid()`), así que cualquier link funciona aunque "esté desactivado". Además no hay forma de rotar el token | `src/app/api/admin-publica/route.ts:17-21`; `sql/015_admin_airbnb_pro.sql:646-650`; `src/app/api/admin-airbnb/token/route.ts:21-58` |
| C3 | **Crítica (seguridad)** | El **secreto del webhook** de creación de leads está escrito en claro en código que corre en el navegador (página pública). Cualquiera puede crear leads falsos | `src/app/calculadora-roi/page.tsx:287` y `:593` (encabezado `x-webhook-secret`) |
| C4 | **Crítica (funcional)** | 6 de las 8 subrutas de Obras escriben en **columnas que no existen**. En producción fallan: Proveedores, Entregas, Pagos, Personal, Asistencia y Checklists | Ver tabla en 1.7 |
| C5 | **Crítica (funcional)** | 5 de las 7 subrutas PRO de Admin Airbnb apuntan a **tablas que no existen** (`documentos_propiedad`, `mantenimiento_propiedad`, `novedades_propiedad`, `personal_propiedad`, `unidades_propiedad`). Las tablas reales se llaman `documentos_admin`, `mantenimientos`, `novedades_admin`, `personal_admin` y `unidades_vivienda`. En consecuencia, las pestañas Unidades, Documentos, Mantenimiento, Personal y Novedades no funcionan, y en el portal del propietario mantenimientos, documentos y novedades siempre salen vacíos | `src/app/api/admin-airbnb/{documentos,mantenimiento,novedades,personal,unidades}/route.ts:5`; `src/app/api/admin-publica/route.ts:75,83,91` |
| C6 | Alta | `/catalogo-publico` **no está en la lista de páginas públicas** del `AppShell`, así que un visitante sin sesión termina en `/login`. **Es el destino por defecto de los anuncios de AdsBoom** | `src/components/AppShell.tsx:16`; `src/app/marketing-ia/AdsBoomPanel.tsx:782`; `src/app/api/ads-manager/route.ts:609` |
| C7 | Alta | Las reservas que importa iCal son **bloqueos de Airbnb con $0**. Inflan la ocupación hasta ~100 % y no aportan ingresos. Además iCal **no tiene botón ni cron**: la función `syncIcal` no se llama desde ninguna pantalla | `src/app/api/admin-airbnb/ical/route.ts:121-134,240-249`; `src/lib/api.ts:598`; `vercel.json` |
| C8 | Alta | Las subrutas de Obras **no revisan que la obra sea del agente**: cualquier agente con sesión lee y edita documentos, pagos, personal, etc. de cualquier obra si conoce el ID. Admin Airbnb no filtra por agente en ninguna parte | `src/app/api/obras/[id]/*/route.ts`; `src/app/api/admin-airbnb/route.ts:5-149` |

---

## 1. OBRAS (Seguimiento de obra)

### 1.1 Propósito
Dar seguimiento a obras de construcción (vivienda, cargotectura): fases, avance, bitácora, presupuesto y gasto, fotos, planos, proveedores, entregas de material, pagos y personal. Incluye un **enlace público para el cliente** con el avance y las fotos.

### 1.2 Pantallas

**`/obras` — Lista** (`src/app/obras/page.tsx`, 466 líneas)
- 4 KPIs calculados en el navegador (`:127-136`):
  - Obras activas = número de obras con `estado='en_curso'`
  - Avance promedio = promedio de `avance_global` de todas las obras
  - Presupuesto total = Σ (`presupuesto_definitivo` o, si falta, `presupuesto_preliminar`)
  - Próximas entregas = obras no completadas ni canceladas con `fecha_fin_estimada` en los próximos 30 días
- Filtros: texto (nombre o ubicación) y estado. Tarjetas con barra de avance y presupuesto.
- Modal **Nueva obra** con nombre, descripción, ubicación, m², presupuesto preliminar y definitivo, fechas, agente (solo admin) y lead (lista completa de leads). Llama `createObra` → `POST /api/obras`.

**`/obras/[id]` — Detalle** (`src/app/obras/[id]/page.tsx`, 2.732 líneas, una sola página cliente)
- Encabezado: editar, eliminar, selector de estado de la obra, **Compartir** (copia `/obra-publica/{public_token}` al portapapeles, `:511-517`) y barra de avance global.
- 9 pestañas (`:308`): **Fases · Bitácora · Presupuesto · Fotos · Planos y Docs · Proveedores · Entregas · Pagos · Personal**.

| Pestaña | Qué hace | Estado real en producción |
|---|---|---|
| Fases (`:1247-1374`) | 14 fases con deslizador de avance 0-100 (se guarda al soltar), estado (pendiente/en_curso/completada/bloqueada), fecha de inicio, fin estimado, fin real y notas | ✅ Funciona |
| Bitácora (`:1379-1669`) | Registros de tipo nota/foto/avance/problema/material/gasto, con fase opcional, descripción, URL de foto, monto (solo gasto o material) y fecha. Filtros por tipo y fase. Editar y eliminar | ✅ Funciona (0 registros en producción) |
| Presupuesto (`:1674-1749`) | 3 tarjetas (preliminar, definitivo, gasto registrado), barra de ejecución, alerta de exceso y lista de registros tipo `gasto` | ✅ Funciona, pero es muy básico (ver 1.5) |
| Fotos (`:1754-1780`) | Galería con los registros que tienen `foto_url` | ✅ Solo acepta URLs, no se pueden subir archivos |
| Planos y Docs (`:1785-1935`) | Documentos por URL y **boceto digital** (`SketchCanvas`, guardado como PNG dataURL en `canvas_data`; cada edición crea una versión nueva) | ⚠️ Parcial: 10 de los 19 tipos de la interfaz (`:232-237`) no pasan el CHECK de la base (`plano_sanitario`, `plano_hidraulico`, `cotizacion`, `factura`, `informe_tecnico`, `acta_entrega`, `garantia`, `poliza`, `foto_aerea`, `reglamento`) y fallan al insertar |
| Proveedores (`:1940-2066`) | CRUD: nombre, RUC, teléfono, email, rubro, dirección y notas | ❌ Falla. La API escribe `tipo` y la columna real es `rubro` |
| Entregas (`:2071-2223`) | Material, cantidad, proveedor, fase, fecha programada, fecha de entrega y estado | ❌ Falla. La API usa `descripcion`, `unidad`, `fecha_esperada`, `fecha_real`, `recibido_por` y además ordena por `fecha_esperada` (también falla el GET) |
| Pagos (`:2228-2407`) | 3 tarjetas (pagado, pendiente, vencido), tabla y CRUD | ❌ Falla. La API escribe `fecha_pago` y `registrado_por`, que no existen |
| Personal (`:2412-2610`) | Trabajadores (nombre, rol, teléfono, cédula, costo diario) y **asistencia del día** con checkbox y horas | ❌ Falla. La API escribe `cargo`, `salario_diario`, `fecha_ingreso`, `notas`, no escribe `rol` (NOT NULL) y en el GET embebe `obra_asistencia(estado)` |

**`/obra-publica/[token]` — Vista pública del cliente** (`src/app/obra-publica/[token]/page.tsx`, 302 líneas). Queda fuera del login (`AppShell.tsx:16`). Muestra el nombre, datos generales, avance global, las 14 fases con sus barras, una galería de fotos y **los últimos 20 registros de la bitácora de cualquier tipo** (`:249`), incluidos "problema" y "gasto" (se ve la descripción, no el monto). No tiene PDF, no permite comentar, no tiene firma.

### 1.3 Flujo de datos

```
UI (cliente) → src/lib/api.ts (fetchJSON + Bearer de Supabase Auth)
  → /api/obras/... (verifyAuth: valida el JWT, busca la fila en agents y exige active)
  → getServiceClient() (SUPABASE_SERVICE_ROLE_KEY, se salta RLS)
  → tablas obra_*
```
- `verifyAuth` (`src/lib/auth-helpers.ts:21-43`) marca `isAdmin` cuando `role ∈ {superadmin, admin}`.
- La vista pública consulta `/api/obra-publica/[token]` (sin autenticación, con service role).

### 1.4 Rutas API

| Ruta | Métodos | Detalle |
|---|---|---|
| `/api/obras` (`route.ts`) | GET, POST, DELETE | GET trae obras + fases + registros (los no admin solo ven `agent_id = propio`, `:33-36`). POST crea la obra y **las 14 fases por defecto** (`FASES_DEFAULT :5-20`, inserción `:84-94`): Preliminares, Movimiento de Tierras, Cimentación, Estructura, Mampostería, Inst. Eléctricas, Inst. Hidrosanitarias, Cubierta/Techo, Revestimientos, Acabados, Carpintería, Pintura, Limpieza Final, Entrega. DELETE solo admin |
| `/api/obras/[id]` | GET, PATCH, POST, DELETE | GET: obra + fases + registros y `stats` (`total_gastos` = Σ `monto` de los registros tipo gasto; `total_fotos`; `total_registros`, `:32-46`). PATCH con `fase_id` actualiza la fase y **recalcula `avance_global` = promedio simple de las fases** (`:90-102`); sin `fase_id` actualiza los campos de una lista blanca. POST crea un registro de bitácora (`autor` = nombre del agente). Los no admin solo sobre obras propias |
| `/api/obras/[id]/registros` | PATCH, DELETE | Editar o borrar un registro. **No revisa que la obra sea del agente** |
| `/api/obras/[id]/documentos` | GET, POST, DELETE | ✅ Columnas correctas. No revisa propietario |
| `/api/obras/[id]/proveedores` | GET, POST, PATCH, DELETE | ❌ `tipo` en lugar de `rubro` (`:52`, `:81`) |
| `/api/obras/[id]/entregas` | GET, POST, PATCH, DELETE | ❌ Ver 1.7 |
| `/api/obras/[id]/pagos` | GET, POST, PATCH, DELETE | GET calcula `total_pagado`, `total_pendiente` y `total_vencido` (pendiente con vencimiento ya pasado) (`:31-43`). ❌ POST y PATCH usan `fecha_pago` y `registrado_por` |
| `/api/obras/[id]/personal` | GET, POST, PATCH, DELETE | GET calcula `resumen.total_dias` y `total_horas` por trabajador a partir de `asistencia.estado='presente'` (`:24-34`). ❌ Columnas incorrectas |
| `/api/obras/[id]/asistencia` | GET, POST (upsert por `personal_id,fecha`), DELETE | ❌ Usa `estado`, `hora_entrada`, `hora_salida`, `registrado_por` y en el GET `obra_personal(cargo)` |
| `/api/obras/[id]/checklists` | GET, POST, PATCH, DELETE | ❌ Usa `descripcion` y `orden` (la columna real es `item` y `orden` no existe). **Ninguna pantalla lo usa** (solo `lib/api.ts:537-568`) |
| `/api/obra-publica/[token]` | GET (público) | Devuelve la obra por `public_token`, con fases y **todos** los registros |

### 1.5 Modelo de datos (confirmado en producción)

```mermaid
erDiagram
    leads ||--o{ obras : "lead_id (opcional, sin uso)"
    agents ||--o{ obras : "agent_id (sin FK)"
    obras ||--|{ obra_fases : "14 fases por defecto"
    obras ||--o{ obra_registros : "bitacora"
    obra_fases ||--o{ obra_registros : "fase_id opcional"
    obras ||--o{ obra_documentos : ""
    obra_fases ||--o{ obra_documentos : "fase_id"
    obras ||--o{ obra_proveedores : "proveedor POR obra"
    obras ||--o{ obra_entregas : ""
    obra_proveedores ||--o{ obra_entregas : "proveedor_id"
    obra_fases ||--o{ obra_entregas : "fase_id"
    obras ||--o{ obra_pagos : ""
    obra_proveedores ||--o{ obra_pagos : "proveedor_id"
    obras ||--o{ obra_personal : ""
    obra_personal ||--o{ obra_asistencia : "UNIQUE(personal_id,fecha)"
    obra_fases ||--o{ obra_asistencia : "fase_id"
    obra_fases ||--o{ obra_checklists : "fase_id NOT NULL"

    obras {
      uuid id PK
      uuid lead_id FK
      uuid agent_id
      text nombre
      numeric metros_cuadrados
      numeric presupuesto_preliminar
      numeric presupuesto_definitivo
      text cotizacion_id "texto libre"
      date fecha_inicio
      date fecha_fin_estimada
      date fecha_fin_real
      text estado "planificacion|en_curso|pausada|completada|cancelada"
      numeric avance_global "promedio de fases"
      text public_token "hex 16 bytes"
    }
    obra_fases {
      uuid id PK
      text nombre
      int orden
      numeric avance "0-100 manual"
      date fecha_inicio
      date fecha_fin_estimada
      date fecha_fin_real
      text estado "pendiente|en_curso|completada|bloqueada"
    }
    obra_registros {
      uuid id PK
      text tipo "nota|foto|avance|problema|material|gasto"
      text descripcion
      text foto_url
      numeric monto
      date fecha
      text autor
    }
    obra_documentos {
      text tipo "12 valores CHECK"
      text url
      text canvas_data "PNG dataURL"
      int version
    }
    obra_proveedores {
      text nombre
      text ruc
      text rubro
      text estado
    }
    obra_entregas {
      text material
      text cantidad "TEXTO"
      date fecha_programada
      date fecha_entrega
      text estado "pendiente|parcial|entregado|cancelado"
    }
    obra_pagos {
      text concepto
      numeric monto
      date fecha
      date fecha_vencimiento
      text metodo_pago
      text nro_factura
      text estado "pendiente|pagado|vencido|anulado"
      text comprobante_url
    }
    obra_personal {
      text nombre
      text rol "maestro_obra|albanil|...|otro"
      text cedula
      numeric costo_diario
      text estado
    }
    obra_asistencia {
      date fecha
      numeric horas "default 8"
    }
    obra_checklists {
      text item
      bool completado
      date fecha_completado
      text verificado_por
    }
```

Migraciones: `sql/006_seguimiento_obra.sql` (obras, fases, registros) y `sql/013_obras_pro.sql` (las 7 tablas PRO). Las columnas en producción coinciden exactamente con estas migraciones. **El error está en las rutas API, no en la base.**

### 1.6 Cálculos y fórmulas vigentes

| Cálculo | Fórmula | Archivo |
|---|---|---|
| Avance global | `AVG(obra_fases.avance)`, redondeado a 2 decimales. **Sin ponderar** por costo ni duración | `api/obras/[id]/route.ts:90-102` |
| Gasto total | `Σ obra_registros.monto WHERE tipo='gasto'`. **No suma `obra_pagos`** ni los registros tipo "material" que tienen monto | `api/obras/[id]/route.ts:32-36` |
| Presupuesto activo | `presupuesto_definitivo` si existe; si no, `presupuesto_preliminar` | `obras/[id]/page.tsx:1144` |
| % de ejecución | `round(gasto_total / presupuesto_activo × 100)`: verde < 80 %, ámbar 80-100 %, rojo > 100 % | `:1145-1146`, `:1695` |
| Pagos | pagado, pendiente y vencido (pendiente con `fecha_vencimiento < hoy`) | `api/obras/[id]/pagos/route.ts:31-43` |
| Días y horas por trabajador | cuenta y suma de `asistencia` con estado "presente" (columna inexistente) | `api/obras/[id]/personal/route.ts:24-34` |

### 1.7 Detalle del descalce entre API y base de datos

| Subruta | Lo que envía la interfaz (correcto) | Lo que escribe la API (incorrecto) | Resultado |
|---|---|---|---|
| proveedores | `rubro` | `tipo` (`:52`, `:81`) | Error de PostgREST por columna desconocida |
| entregas | `material, cantidad, fecha_programada, fecha_entrega, fase_id` | `descripcion, unidad, fecha_esperada, fecha_real, recibido_por`; `order('fecha_esperada')` (`:23`, `:52-63`, `:90-93`) | GET y POST fallan (`material` es NOT NULL) |
| pagos | `fecha, nro_factura` | `fecha_pago, registrado_por`; se descarta `nro_factura` y `fecha` (`:69-81`, `:108-111`) | POST falla |
| personal | `rol, costo_diario` | `cargo, salario_diario, fecha_ingreso, notas`; falta `rol` NOT NULL; GET embebe `estado` (`:18`, `:57-67`) | GET y POST fallan |
| asistencia | `presente, horas` | `estado, hora_entrada, hora_salida, registrado_por`; GET embebe `cargo` (`:21`, `:52-66`) | GET y POST fallan. La interfaz lee `a.presente`, que no existe (`page.tsx:1079`) |
| checklists | (sin pantalla) | `descripcion, orden`; GET ordena por `orden` (`:22`, `:50-58`) | Falla |

**Por qué no se detectó:** la interfaz atrapa el error con `console.error` y no muestra aviso en las pestañas PRO (salvo la asistencia, que muestra "guardada correctamente" solo si no hubo excepción). Los datos lo confirman: 0 filas en todas estas tablas.

### 1.8 Matriz: qué existe y qué falta (lo que pidió Byron)

| Capacidad | Hoy | Qué falta |
|---|---|---|
| **Cronograma** | Por fase: fecha de inicio, fin estimado y fin real, más una lista ordenada. No hay Gantt, dependencias, ruta crítica, duración ni alertas de atraso. El avance es manual con deslizador | Diagrama de Gantt, dependencias entre fases, línea base contra real, % planificado contra % real (curva S), alerta de atraso, plantillas por tipo de obra (contenedor, vivienda, remodelación) |
| **Cronograma de desembolsos** | **No existe.** La forma de pago 60/30/10 solo aparece como texto en las observaciones de la cotización (`cotizacion/[id]/page.tsx:67-69`) | Tabla de hitos de cobro al cliente (porcentaje, monto, fecha, hito o fase que lo dispara, estado, comprobante) y proyección del flujo de caja |
| **Presupuestos / APU** | Solo dos números: `presupuesto_preliminar` y `presupuesto_definitivo`. La base CAMICON tiene costo de materiales, mano de obra y equipo por rubro, **pero no hay APU detallado** (insumos, rendimientos) ni presupuesto por rubros guardado en la obra. `cotizacion_id` es texto libre sin uso | Tablas `obra_presupuesto_items` (rubro de `catalogo_rubros`, cantidad, P.U., total, fase) y `apu_insumos`; importar la cotización del lead a la obra; versiones del presupuesto |
| **Control de gastos** | Registros de bitácora tipo gasto con monto (0 en producción) y `obra_pagos` (roto). Los dos no se cruzan | Un solo libro de gastos por obra, clasificado por rubro y fase; presupuesto contra real por rubro; factura adjunta; aprobación |
| **Avance** | Deslizador manual por fase y promedio simple | Avance ponderado por el peso del presupuesto del rubro, avance físico contra financiero, evidencia fotográfica obligatoria para subir el %, histórico del avance |
| **Compras** | `obra_entregas` (roto) registra la llegada de material. No hay órdenes de compra, cotizaciones de proveedores ni comparativos. Los proveedores se repiten en cada obra | Catálogo global de proveedores, órdenes de compra (solicitud, aprobación, orden, recepción, factura), comparativo de 3 cotizaciones |
| **Informes al cliente** | Link público con avance, fases, fotos y últimos 20 registros. **Sin PDF**, sin informe periódico, sin envío | Informe semanal o mensual en PDF (avance, fotos, próximos hitos, estado de pagos), envío por WhatsApp o email, registros marcados como `visible_cliente` |
| **Cálculo de materiales** | **No existe.** No hay cantidades de obra ni despiece | Calculadora por rubro (m² → cemento, arena, bloques, varilla) a partir de rendimientos APU; lista de compras por fase |
| **Nómina** | `obra_personal.costo_diario` y `obra_asistencia.horas` existen en la base, pero la API está rota y **no hay cálculo de pago** (días × costo). No hay IESS, anticipos ni roles de pago | Cálculo semanal o quincenal, rol de pagos, anticipos y descuentos, relación con `obra_pagos`, exportar a Excel |
| **Doble verificación** | Solo el campo `verificado_por` en `obra_checklists` (sin pantalla, API rota). Nada exige dos aprobaciones | Flujo de aprobación de dos pasos (quien registra ≠ quien aprueba) para pagos, cambios de presupuesto y avance mayor a X %; bitácora de auditoría |
| **Checklists** | La tabla `obra_checklists` y su API (rotas) existen, sin pantalla | Plantillas de checklist de calidad por fase (por ejemplo: armado verificado antes de fundir) con foto y firma |
| **Fotos** | Solo URL pegada a mano (Drive, etc.). No se pueden subir archivos | Subida a Supabase Storage desde el celular, con GPS y fecha |

### 1.9 Roles
- Lista y detalle: los agentes solo ven las obras asignadas a ellos. El admin ve todas y es el único que puede reasignar o borrar.
- **Subrutas PRO y `registros`: sin control de propietario**. Cualquier agente activo con sesión opera sobre cualquier `obra_id`.
- Vista pública: cualquiera que tenga el token.

### 1.10 Automático vs. manual
- **Automático:** creación de las 14 fases, recálculo de `avance_global`, estado "vencido" de pagos (calculado al leer), `autor` y `verificado_por` tomados de la sesión.
- **Manual:** todo lo demás, incluido el avance de cada fase, cada gasto, cada foto (URL) y las fechas. No hay cron, n8n ni notificaciones relacionadas con obras (en `vercel.json` solo existe `/api/post-pro/schedule`; los flujos de `n8n/` son de seguimiento de leads).

### 1.11 Riesgos y bugs adicionales
1. La vista pública expone registros tipo "problema" y "gasto" al cliente (`obra-publica/[token]/route.ts:15`; `page.tsx:249`). No existe una marca de "visible para el cliente".
2. `canvas_data` guarda PNG en base64 dentro de un TEXT. Cada edición crea una versión nueva completa, lo que hace crecer la tabla sin límite.
3. `obras.agent_id` no tiene FK a `agents`.
4. `obra_entregas.cantidad` es TEXT: no se puede sumar.
5. Los proveedores son por obra, así que se duplican entre obras.
6. Borrar una obra borra en cascada fases, bitácora, pagos, etc. (solo admin, con modal de confirmación).
7. En la bitácora, el monto solo se pide para gasto o material, pero `total_gastos` solo suma `gasto`.

### 1.12 Oportunidades con IA (concretas)
1. **Bitácora por voz o WhatsApp**: el maestro de obra manda audio y foto por WhatsApp (Chatwoot ya existe); la IA transcribe, clasifica (avance, problema, material o gasto), propone la fase y el % de avance y lo deja en la bitácora **pendiente de aprobación** (sirve de doble verificación).
2. **Informe semanal al cliente**: redactado a partir de la bitácora y las fotos de la semana (solo registros aprobados), en PDF con `jspdf`, que ya está instalado, y enviado por WhatsApp. Cero invención: solo datos registrados.
3. **Presupuesto asistido**: a partir de la descripción de la obra o de los planos, la IA propone la lista de rubros de `catalogo_rubros` (búsqueda de texto completo ya disponible con `search_catalogo`) con cantidades estimadas para que el arquitecto las revise.
4. **Lectura de facturas (OCR)**: una foto de la factura se convierte en proveedor (RUC), monto, fecha y rubro dentro de `obra_pagos`.
5. **Cálculo de materiales** a partir de las cantidades y los rendimientos APU (determinístico; la IA solo interpreta la consulta).
6. **Alertas**: fase atrasada frente a `fecha_fin_estimada`, gasto por encima del 80 % o 100 %, pagos por vencer.
7. **Análisis de fotos**: comparar fotos sucesivas para sugerir el avance (solo como sugerencia; siempre la valida una persona).

---

## 2. BASE DE PRECIOS (catálogo de rubros CAMICON), COTIZACIÓN y CALCULADORA ROI

### 2.1 `/catalogo` — Base de Precios
- **Archivo:** `src/app/catalogo/page.tsx` (260 líneas). En el menú: "Base de Precios".
- **Función:** buscar rubros de construcción de referencia (costo directo), más los servicios y contenedores 321 con rango de precio.
- **Pantalla:** buscador con espera de 300 ms, píldoras de categoría (8 visibles y "+N más"), tabla en escritorio y tarjetas en móvil con: código, descripción, subcategoría, categoría, **Desde**, **Hasta** y **Costo directo** (este último solo si no hay rango). Botón **Calculadora CAE**. Carga hasta 600 filas.
- **API** `src/app/api/catalogo/route.ts`:
  - GET `?q=&categoria=&limit=`: con `q` llama la RPC `search_catalogo` (texto completo en español con `ts_rank` + ILIKE + prefijo de código, `sql/003_catalogo_rubros.sql:42-79`); sin `q`, lista ordenada por `ref`. Máximo 1.000 filas.
  - POST `{action:'categories'}`: categorías y conteos (se agrupan en JS después de traer toda la columna).
- **Tabla `catalogo_rubros`** (`sql/003`, `008`): `id serial, codigo, ref, categoria, subcategoria, descripcion, unidad, costo_materiales, costo_mano_obra, costo_equipo, costo_directo, precio_desde, precio_hasta, fuente, periodo`.
- **Datos:** 502 rubros CAMICON del período OCT-DIC 2025 (22 grupos: auxiliares de hormigones y morteros, obras preliminares, derrocamientos, excavaciones, hormigón, acero, encofrados, mampostería, enlucidos, recubrimientos de pisos y paredes, carpintería de madera y metálica, instalaciones por punto, etc.) cargados con `scripts/seed-camicon.py`. A eso se suman 20 "SERVICIOS 321" y 18 "CONTAINERS" (`sql/007`, `008`, `009`).
- **Solo lectura desde la interfaz:** no hay pantalla para crear o editar rubros, ni para actualizar el período. La actualización trimestral de CAMICON es un proceso manual con script y SQL.
- **Riesgo:** con RLS `FOR ALL USING (true)` (`sql/003:38-39`), la llave anónima puede escribir en la tabla.

#### Calculadora CAE (`src/components/CAECalculator.tsx` + `src/lib/cae-aranceles.ts`)
- Aranceles del Colegio de Arquitectos del Ecuador (R.O. 446, 2011).
- Entradas: m² × costo de referencia por categoría (A 180, B 250, C 350, D 350 USD/m²) o costo personalizado, y la categoría A/B/C/D.
- `calculateDesignFee` (`cae-aranceles.ts:106-127`): la categoría A aplica un porcentaje plano por tramo; B, C y D aplican `base + (costo − desde + 1) × pct`. En el primer tramo (`desde=0`) hay un error de +1 USD × pct (despreciable).
- Desglose por fases (5, 30, 35, 20 y 10 %) y honorarios de construcción (dirección técnica 5 %, administración 5 %, fiscalización 4 %, avalúo 0,4 %, presupuesto 0,3 %, APU 0,5 %, etc.).
- `DIR_ARQ_TABLE`, `EXISTING_WORK_SURCHARGES` y `REPEATED_DESIGN_DISCOUNTS` están definidos pero **no se usan**.
- Desde la cotización: botón "Agregar a cotización" que inserta los honorarios como líneas.

### 2.2 `/cotizacion/[id]` — Cotización para un lead
- **Archivo:** `src/app/cotizacion/[id]/page.tsx` (736 líneas). `[id]` es el **ID del lead**.
- **Pantalla:** número automático `COT-yyyyMMdd-NNN` (aleatorio, **sin garantía de unicidad**, `:41-46`), fecha, validez en días, líneas (concepto, descripción, cantidad, P.U.), observaciones con texto por defecto (incluye "60 % anticipo, 30 % avance, 10 % entrega"), buscador de catálogo (`CatalogSearch`) y calculadora CAE.
- **Cálculos:** `subtotal = Σ cantidad × P.U.`, `IVA = 15 %` fijo (`:39`), `total = subtotal + IVA`. Al agregar desde el catálogo, el P.U. es `precio_desde` si es mayor que 0; si no, `costo_directo` (`:115-128`). **No se aplica margen, indirectos ni utilidad** sobre el costo directo CAMICON: se cotiza a costo directo salvo que el usuario lo edite a mano.
- **Persistencia:** `handleSave` (`:143-158`) solo guarda en el lead `cotizacion_numero`, `cotizacion_monto` y `cotizacion_fecha`, y mueve `stage='cotizado'`. **Las líneas no se guardan en ningún lado**: al recargar la página, la cotización se pierde. No hay tabla de cotizaciones, versiones, aceptación del cliente ni conversión a obra.
- **Exportación:** **PDF con jsPDF** dibujado a mano (`:166-314`, encabezado "321 Soluciones Inmobiliarias", cliente, proyecto, tabla, totales y observaciones), impresión con `window.print()` y un bloque `print:block`, y **WhatsApp** por `wa.me` con un texto que resume número y total (`:317-323`); **no adjunta el PDF**.

### 2.3 `/calculadora-roi` (pública) y `/admin/roi-units` (admin)
- **Página pública** `src/app/calculadora-roi/page.tsx` (1.395 líneas), sin login (`AppShell.tsx:16`). Es un simulador de inversión en cabinas container para Airbnb.
- **Unidades:** vienen de `GET /api/roi-units` (público, solo `activo=true`), con `FALLBACK_UNITS` escritas en el código si la API falla.
- **Ubicaciones** fijas en el código: Playa 65 %, Sierra 55 %, Oriente 50 % de ocupación.
- **Planes de administración:** Ninguno 0 %, Básico 15 %, Estándar 25 %, Premium 30 %.
- **Fórmulas** (`:518-582`):
  - `bruto_mensual = tarifa_noche × ocupación% × 30`
  - `admin = bruto × plan%`
  - `neto_mensual = bruto − opex − admin`
  - `ROI anual = neto × 12 / inversión × 100`
  - `payback = inversión / neto` (en meses)
  - Crédito: `cuota = P × r(1+r)^n / ((1+r)^n − 1)`, con tasa por defecto 10,5 %, entrada 30 % y 48 meses; `flujo = neto − cuota`
  - Plusvalía: 3 % anual a 5 años
  - Comparación con el banco: 5,5 % compuesto a 5 años contra `flujo × 60`
  - Tabla comparativa de todas las unidades
- **Salidas:** gráficos con Recharts, **PDF de la simulación con jsPDF** (`:614-676`) y captura de lead (nombre y teléfono) enviada a `/api/webhook` con **el secreto escrito en el código del cliente** (C3).
- **Modal "Agendar llamada"** (`:262-310`): intenta crear la cita en `POST /api/citas`, que **exige autenticación** y devuelve 401 al visitante, así que la cita nunca se crea. Aun así la pantalla muestra éxito (`:307`). Solo se crea el lead por el webhook.
- **Admin** `src/app/admin/roi-units/page.tsx` (820 líneas; en la interfaz solo `isAdmin`): CRUD de `roi_unit_types` (nombre, precio, m², tarifa sugerida, orden, activo e imágenes por URL convertidas desde Drive). API: `api/roi-units/route.ts` (GET público y POST admin) y `api/roi-units/[id]/route.ts` (GET, PUT y DELETE admin).
- **Tabla `roi_unit_types`** (`sql/016`-`018`): `id, nombre, precio, metros_cuadrados, tarifa_noche_sugerida, orden, activo, imagenes jsonb, created_at, updated_at` (con trigger de `updated_at`). RLS correcta: lectura pública y escritura solo para `authenticated`.

### 2.4 Oportunidades con IA
- **Cotizador IA**: el lead describe lo que quiere (por WhatsApp o formulario) y la IA arma el borrador con rubros reales de `catalogo_rubros` y `catalogo_321` y cantidades estimadas, siempre marcado como borrador para revisión humana. Primero hay que **persistir la cotización**: tablas `cotizaciones` y `cotizacion_items`.
- **Margen e indirectos configurables** (por ejemplo 20-25 % sobre el costo directo CAMICON) para no cotizar a costo.
- **Actualización del período CAMICON**: la IA lee el PDF o Excel trimestral de CAMICON y genera la carga (hoy se hace con `scripts/seed-camicon.py`), con comparativo de variación de precios.
- **Calculadora ROI conectada a datos reales**: sacar la ocupación y la tarifa real de `reservas` (cuando estén limpias) en lugar de 65/55/50 fijos.

---

## 3. CATÁLOGO 321 (productos y servicios propios)

- **Interno:** `/catalogo-321` → `src/app/catalogo-321/page.tsx` (340 líneas). CRUD de productos con categoría (`muebles`, `cabinas_container`, `servicios`), subcategoría, descripción corta y larga, precio fijo o rango, galería (URLs con conversión desde Drive), video, ficha técnica, especificaciones, tiempo de entrega y destacado/activo. KPIs: conteo por categoría. Incluye el **editor de segmentación AdsBoom** (`SegmentacionAdsEditor`, `src/components/SegmentacionAds.tsx`), que se muestra en todo excepto muebles, y un botón "Ver catálogo público".
- **API interna** `src/app/api/catalogo-321/route.ts`: GET (lista o `?id=`), **POST que inserta el `body` crudo** (asignación masiva: cualquier agente puede escribir cualquier columna), PATCH y DELETE (el DELETE no revisa errores). No hay control por rol.
- **Público:** `/catalogo-publico` → `src/app/catalogo-publico/page.tsx` (136 líneas), con filtro, búsqueda, modal de detalle y botón de **WhatsApp a un número fijo** (`:120`). La API pública `api/catalogo-publico/route.ts` devuelve campos de una lista blanca (sin `descripcion` larga, sin `token_publico`) con `activo=true`, primero los destacados.
  - ❌ **Bug C6:** la página no es pública (`AppShell.tsx:16` no la incluye), así que los visitantes terminan en `/login`. Es la URL por defecto de los anuncios de AdsBoom.
- **Tabla `catalogo_321`** (`sql/025`): `id, nombre, categoria, subcategoria, descripcion, descripcion_corta, precio, precio_desde, precio_hasta, moneda, galeria jsonb, video_url, ficha_tecnica_url, dimensiones jsonb, materiales text[], tiempo_entrega, stock, variantes jsonb, especificaciones jsonb, destacado, activo, orden, token_publico, created_at, updated_at, segmentacion_ads` (esta última se agregó para AdsBoom y no aparece en `sql/025`). `token_publico` no se usa en ningún lado. RLS `FOR ALL USING(true)` (lectura anónima confirmada).
- **Integraciones:** la leen `api/ads-manager` (`:905`, `:1116`) y `api/post-pro` (`:29`) como fuente de anuncios y contenido.
- **Oportunidades con IA:** descripciones y fichas técnicas generadas a partir de las especificaciones (solo con datos cargados), traducción EN, sugerencia de segmentación y **cotización automática desde el catálogo público** (el producto elegido pasa a un borrador de cotización en el CRM).

---

## 4. PROPIEDADES (inventario comercial) y PROYECTOS

- **Lista** `src/app/properties/page.tsx` (412 líneas): tabla de propiedades y tabla de **proyectos** (portafolio), con modales rápidos de alta. Propiedad: ref, tipo (Casa/Departamento/Terreno/Local/Oficina/Bodega), ubicación, dirección, m², dormitorios, baños, parqueaderos, precio de venta y de alquiler, propietario. Proyecto: nombre, tipo, ubicación, m², $/m², duración, descripción. **Los proyectos solo se crean y se listan**: no tienen detalle, edición ni borrado.
- **Detalle** `src/app/properties/[id]/page.tsx` (639 líneas): ficha completa editable (ubicación con provincia, parroquia, sector, lat/long y predio; propietario con cédula, teléfono, email y tipo; características; espacios, servicios y amenidades como checkboxes; alícuota, comisión, disponibilidad, amoblado, mascotas; links de tour, drone y planos; **galería** de fotos y videos por URL; notas internas, tags, destacada, agente), el **editor de segmentación AdsBoom** (`:491`) y links de WhatsApp al propietario (`:294-296`). Al guardar filtra contra una **lista blanca de columnas** (`:205-221`), que es una buena práctica.
- **API** `src/app/api/properties/route.ts` → `src/lib/leads-service.ts:421-460`. GET (lista, `?id=` o `?type=projects`), POST (`type: 'project'|'property'`), PATCH y DELETE. **No hay control por rol ni por agente**: cualquier agente edita o borra cualquier propiedad.
- **Tablas:** `properties` (base en `supabase/schema.sql:148-166`, ampliada por `sql/014_properties_pro.sql`, `020_properties_galeria.sql` y `segmentacion_ads`) y `projects` (`schema.sql:171-183`). RLS correcta (`TO authenticated`).
- **Datos:** 1 propiedad y 0 proyectos.
- **Integraciones:** la leen AdsBoom (`ads-manager`), Post Pro / Marketing iA (`api/post-pro:16`) y los reportes de Post Pro. Es la **fuente de fotos y datos reales** para la regla "no inventar propiedades".
- **Faltantes:** no se suben fotos (solo URLs), no hay ficha PDF ni brochure de la propiedad, no hay relación propiedad-lead (interesados), no hay historial de precio, no hay publicación a portales, y el mapa no se usa aunque existan `latitud` y `longitud`.
- **Oportunidades con IA:** ficha o brochure PDF generado solo con datos de la ficha y lista blanca (base del motor de contenido), descripción comercial a partir de los campos, emparejamiento de leads con propiedades según presupuesto, zona y dormitorios, y avalúo referencial.

---

## 5. ADMIN AIRBNB (administración de propiedades de terceros y renta corta)

### 5.1 Propósito
Administrar propiedades de propietarios (Airbnb, arriendo de largo plazo o mixto): reservas, ocupación, ingresos, comisión de 321, gastos, tareas de limpieza y check-in, inventario, unidades, documentos, pagos de servicios, mantenimiento, personal, novedades y un **portal del propietario**.

### 5.2 Pantallas

**`/admin-airbnb` — Panel general** (`src/app/admin-airbnb/page.tsx`, 1.259 líneas)
- **6 KPIs del mes actual** (el mes no se puede cambiar desde la interfaz, aunque la API acepta `?mes=`): propiedades activas, % de ocupación, ingresos, comisión 321, gastos y ganancia neta (`:348-403`).
- **4 pestañas** (`:118-123`):
  - **Dashboard:** tarjetas por propiedad con propietario, habitaciones, baños, capacidad y links.
  - **Reservas:** tabla filtrable por propiedad y estado, con CRUD.
  - **Calendario:** vista mensual de ocupación por propiedad, calculada en el navegador con `check_in ≤ día < check_out` (`:279-311`) y **limitada a las últimas 100 reservas** que envía la API.
  - **Tareas:** limpieza, check-in, check-out, mantenimiento, inspección; se marcan completadas con un clic.
- **Modales:** propiedad (incluye comisión %, renta mensual y URL de iCal), reserva (montos total, limpieza y comisión de plataforma) y tarea. **Los gastos no se cargan aquí** (solo desde el detalle).

**`/admin-airbnb/[id]` — Detalle de propiedad** (`src/app/admin-airbnb/[id]/page.tsx`, 3.013 líneas)
- Para cargar los datos llama al **panel completo** (`fetchAdminAirbnb`) y filtra la propiedad y sus gastos (`:527-545`). Los gastos quedan limitados a los **últimos 200 del sistema entero**.
- Botón **Compartir** que copia `/admin-publica/{token_publico}` (`:837-841`). No llama a `/api/admin-airbnb/token`, así que el link se comparte aunque `token_publico_activo=false`.
- **9 pestañas** (`:125-134`):

| Pestaña | API | Estado real |
|---|---|---|
| Info (ficha, acceso, instrucciones de check-in y check-out, reglas, contacto de emergencia, galería, iCal, segmentación) | `PATCH /api/admin-airbnb` type=propiedad | ✅ |
| Inventario (categoría, ítem, cantidad, estado, valor, ubicación, foto, última revisión) | `/api/admin-airbnb/inventario` → `inventario_propiedad` | ✅ |
| Unidades (código, tipo, m², ocupante, contrato, renta, alícuota, estado; resumen de ocupadas, disponibles e ingreso mensual) | `/unidades` → `unidades_propiedad` | ❌ La tabla no existe (la real es `unidades_vivienda`) |
| Documentos (tipo, vencimiento, estado calculado vigente/por vencer a 30 días/vencido, visible para el propietario) | `/documentos` → `documentos_propiedad` | ❌ La tabla no existe (la real es `documentos_admin`) |
| Gastos (tipo, descripción, monto, fecha, pagado por) | `/api/admin-airbnb` type=gasto → `gastos_propiedad` | ✅ |
| Pagos de servicios (agua, luz, internet, alícuota…; resumen pagado, pendiente y vencido) | `/pagos-servicios` → `pagos_servicios` | ✅ |
| Mantenimiento (preventivo, correctivo o emergencia; recurrente con `proxima_fecha` automática; próximos 30 días) | `/mantenimiento` → `mantenimiento_propiedad` | ❌ La tabla no existe (la real es `mantenimientos`) |
| Personal (conserje, limpieza…, propiedades asignadas, sueldo, calificación) | `/personal` → `personal_propiedad` | ❌ La tabla no existe (la real es `personal_admin`) |
| Novedades (novedad, reporte mensual, alerta; visible para el propietario) | `/novedades` → `novedades_propiedad` | ❌ La tabla no existe (la real es `novedades_admin`) |

**`/admin-publica/[token]` — Portal del propietario** (`src/app/admin-publica/[token]/page.tsx`, 555 líneas; público). Muestra el resumen financiero de los últimos 3 meses (ingresos, gastos, comisión 321 y utilidad neta), la ocupación del mes, reservas, gastos, pagos de servicios, mantenimientos, documentos y novedades. No tiene PDF ni opción de descarga.

### 5.3 Rutas API

| Ruta | Métodos | Detalle |
|---|---|---|
| `/api/admin-airbnb` (`route.ts`) | GET `?mes=`, POST, PATCH, DELETE con `type ∈ {propiedad, reserva, gasto, tarea}` | GET: todas las propiedades, reservas del mes, últimas 100 reservas, gastos del mes, últimos 200 gastos, tareas pendientes y últimas 200 tareas, más los KPIs. POST inserta el `data` crudo (asignación masiva). En una reserva, si no viene `monto_comision_321`, se calcula (`:171-182`). PATCH y DELETE genéricos por `tableMap` |
| `/api/admin-airbnb/ical` | POST `{propiedad_id, ical_url}` | Descarga el .ics, lo interpreta y crea reservas con `monto_total=0`, estado "confirmada" y nota "Importado via iCal sync". Descarta duplicados por `check_in|check_out` exacto. **Ninguna pantalla lo llama** |
| `/api/admin-airbnb/token` | POST `{propiedad_id, action: generate|deactivate}` | Cambia `token_publico_activo`. No rota el token. **Ninguna pantalla lo llama**, y el portal ignora ese campo |
| `/api/admin-airbnb/{inventario, unidades, documentos, pagos-servicios, mantenimiento, personal, novedades}` | GET, POST (con `body` crudo), PATCH, DELETE | Ver la tabla de 5.2. `pagos-servicios` calcula `estado_calculado`; `documentos` calcula vigente/por vencer/vencido; `mantenimiento` calcula `proxima_fecha` y `proximos`; `unidades` devuelve un resumen |
| `/api/admin-publica?token=` | GET (público) | Ver 5.6 |

### 5.4 Modelo de datos (confirmado en producción)

```mermaid
erDiagram
    agents ||--o{ propiedades_admin : "agent_id"
    propiedades_admin ||--o{ reservas : "CASCADE"
    propiedades_admin ||--o{ gastos_propiedad : "CASCADE"
    propiedades_admin ||--o{ tareas_propiedad : "CASCADE"
    reservas ||--o{ tareas_propiedad : "reserva_id (SET NULL)"
    propiedades_admin ||--o{ inventario_propiedad : ""
    propiedades_admin ||--o{ unidades_vivienda : ""
    propiedades_admin ||--o{ documentos_admin : ""
    unidades_vivienda ||--o{ documentos_admin : "unidad_id"
    propiedades_admin ||--o{ pagos_servicios : ""
    propiedades_admin ||--o{ mantenimientos : ""
    unidades_vivienda ||--o{ mantenimientos : "unidad_id"
    propiedades_admin ||--o{ novedades_admin : ""
    personal_admin }o--o{ propiedades_admin : "propiedades_asignadas uuid[] (sin FK)"

    propiedades_admin {
      uuid id PK
      text nombre
      text tipo_admin "airbnb|arriendo_largo_plazo|mixto"
      text tipo_inmueble
      text tipo_estructura
      text propietario_nombre
      text propietario_telefono
      text propietario_email
      numeric comision_porcentaje "default 25"
      numeric renta_mensual
      text ical_url
      text tipo_acceso
      text instrucciones_acceso "SENSIBLE"
      uuid token_publico "default gen_random_uuid"
      bool token_publico_activo "no se valida"
      jsonb galeria
      jsonb segmentacion_ads
      text estado "activo|inactivo|mantenimiento"
    }
    reservas {
      uuid id PK
      text huesped_nombre
      text huesped_telefono
      text plataforma "airbnb|booking|directo|otro"
      date check_in
      date check_out
      int noches "GENERATED check_out-check_in"
      numeric monto_total
      numeric monto_limpieza
      numeric monto_comision_plataforma
      numeric monto_comision_321
      text estado "pendiente|confirmada|en_curso|completada|cancelada"
    }
    gastos_propiedad {
      text tipo "limpieza|mantenimiento|servicios_basicos|suministros|reparacion|otro"
      text descripcion
      numeric monto
      date fecha
      text pagado_por "321|propietario|huesped"
    }
    tareas_propiedad {
      text tipo "limpieza|check_in|check_out|mantenimiento|inspeccion|otro"
      text asignado_a "texto libre"
      timestamptz fecha_programada
      bool completada
    }
    inventario_propiedad {
      text categoria
      text item
      int cantidad
      text estado "nuevo|bueno|regular|danado|reemplazar"
      numeric valor_estimado
      date fecha_ultima_revision
    }
    unidades_vivienda {
      text codigo
      text tipo_contrato "arriendo_largo|airbnb|vacio|comodato"
      numeric renta_mensual
      numeric alicuota_mensual
      text estado "ocupada|disponible|mantenimiento|reservada"
    }
    documentos_admin {
      text tipo
      date fecha_vencimiento
      text estado
      bool visible_propietario
    }
    pagos_servicios {
      text servicio
      text periodo
      numeric monto
      date fecha_vencimiento
      text estado
      text pagado_por
    }
    mantenimientos {
      text tipo "preventivo|correctivo|emergencia"
      text categoria
      numeric costo
      bool recurrente
      text frecuencia "semanal..anual (sin bimestral)"
      date proxima_fecha
    }
    personal_admin {
      text rol
      uuid_array propiedades_asignadas
      numeric sueldo_mensual
      int calificacion "1-5"
    }
    novedades_admin {
      text tipo
      text titulo
      text contenido
      bool visible_propietario
    }
```
Migraciones: `sql/005_admin_airbnb.sql`, `010_ical_url.sql`, `015_admin_airbnb_pro.sql` y `021_admin_airbnb_galeria.sql`, más `segmentacion_ads` (AdsBoom). **No existe una tabla de liquidaciones.**

### 5.5 Cálculos del panel (`api/admin-airbnb/route.ts:82-133`)

| Métrica | Fórmula | Problema |
|---|---|---|
| Ocupación del mes | Σ noches dentro del mes de las reservas no canceladas de propiedades airbnb o mixtas ÷ (número de propiedades × días del mes) | Cuenta los **bloqueos de iCal** como ocupación. La consulta usa `lte('check_in', nextMonth)` (debería ser `lt`) |
| Ingresos del mes | Σ `monto_total` de las reservas que **tocan** el mes (sin prorrateo) + Σ `renta_mensual` de las propiedades de arriendo o mixtas activas | Una reserva que cruza dos meses se cuenta completa en **ambos** meses. El arriendo se asume cobrado aunque no exista registro de cobro |
| Comisión 321 | Σ `monto_comision_321` + Σ (`renta × comision%`) | — |
| Comisión de una reserva (automática al crear) | `(monto_total − limpieza − comisión_plataforma) × comision_porcentaje/100` (`:171-182`) | **No se recalcula al editar** la reserva (el PATCH es genérico). Las reservas importadas por iCal quedan con `NULL` |
| Gastos del mes | Σ `gastos_propiedad.monto` del mes | Ignora `pagado_por`: suma también lo que pagó el propietario o el huésped |
| Ganancia neta | comisión 321 − gastos | Mezcla la ganancia de 321 con gastos del propietario |

**Portal del propietario** (`api/admin-publica/route.ts:123-147`):
- Utilidad neta = Σ `monto_total` (3 meses) − Σ gastos − Σ comisión 321. **No descuenta la limpieza ni la comisión de plataforma.**
- La consulta de gastos pide `concepto` y `categoria` (`:68`), que **no existen** (las columnas reales son `descripcion` y `tipo`), así que la consulta falla en silencio y **los gastos salen siempre vacíos**.
- Mantenimientos, documentos y novedades usan tablas inexistentes, así que también salen vacíos.
- `agente_nombre` no existe en `propiedades_admin`, por lo que siempre llega `undefined`.
- Los errores de `Promise.all` se ignoran (`data || []`).

### 5.6 Integraciones
- **iCal de Airbnb:** solo la ruta (sin botón ni cron). El parser es propio (DTSTART, DTEND, SUMMARY). No detecta cancelaciones (no borra ni actualiza), no distingue bloqueos de reservas reales y la URL no se valida contra una lista de dominios permitidos (**riesgo de SSRF**: el servidor descarga cualquier URL que envíe un agente con sesión).
- **AdsBoom / Post Pro / Reportes** leen `propiedades_admin` como fuente de contenido y anuncios (`ads-manager:902`, `:1113`; `post-pro:22`; `reports/post-pro:54`).
- **No hay** integración con la API de Airbnb o Booking, pasarela de pagos, facturación electrónica SRI, WhatsApp automático a huéspedes ni envío del reporte al propietario.

### 5.7 Roles
- Todas las rutas exigen sesión (`verifyAuth`), **pero nunca filtran por agente ni por rol**: cualquier agente ve y edita todas las propiedades y sus finanzas. `agent_id` existe pero no se usa para filtrar.
- El portal es público por token, que **nunca expira**.

### 5.8 Automático vs. manual
- **Automático (al leer o guardar):** comisión 321 al crear la reserva, noches (columna generada), estados vencidos (pagos) o por vencer (documentos), `proxima_fecha` del mantenimiento recurrente y los KPIs.
- **Manual:** carga de reservas y montos (iCal no está conectado a la interfaz y, aunque se usara, trae montos en $0), gastos, tareas (no se generan a partir de las reservas), inventario, pagos de servicios, marcar tareas y compartir el link.
- **No existe ningún cron** para iCal, recordatorios de check-in o check-out, vencimientos ni reportes mensuales (`vercel.json` solo tiene Post Pro).

### 5.9 Gaps, bugs y riesgos (además de C1, C2, C5 y C7)
1. **No hay liquidación mensual al propietario**, que es el documento central del negocio de administración: ingresos − comisión plataforma − limpieza − comisión 321 − gastos del propietario = transferencia al propietario, con estado de pagado y comprobante.
2. Las tareas de limpieza y check-in no se crean solas al entrar una reserva.
3. `tareas_propiedad.asignado_a` es texto libre, no está enlazado a `personal_admin`.
4. En mantenimiento la interfaz ofrece `bimestral` (`mantenimiento/route.ts:13`), pero el CHECK de la base no lo acepta.
5. El detalle de la propiedad descarga el panel completo de todas las propiedades (costo y fuga de datos entre propiedades).
6. `instrucciones_acceso` (códigos de cerradura) es legible con la llave anónima (C1).
7. El calendario y la lista trabajan con un tope de 100 reservas.
8. Aunque `pagos_servicios` funciona, el portal del propietario solo lo muestra; no hay alertas.

### 5.10 Oportunidades con IA
1. **Sincronización iCal diaria (cron)** con reglas: los bloqueos "Not available" se guardan como bloqueo y no como reserva; se detectan cancelaciones. La IA lee el correo de confirmación de Airbnb para completar montos y huésped.
2. **Liquidación mensual automática en PDF** por propietario (determinística) con un resumen redactado por IA sobre la ocupación, eventos, mantenimientos y recomendaciones. Se publica como novedad y se envía por WhatsApp.
3. **Tareas automáticas** a partir de cada reserva (limpieza el día del check-out, check-in) y asignación a `personal_admin`.
4. **Precio dinámico sugerido** (temporada y ocupación), como sugerencia que alguien aprueba.
5. **Inventario por fotos:** la IA compara fotos del check-in y del check-out para detectar daños y actualizar el estado del ítem.
6. **Asistente del huésped** (WhatsApp/Chatwoot) que responde con `instrucciones_checkin` y `reglas_casa`. Requiere antes cerrar C1.

---

## 6. EXPORTACIÓN DE ARCHIVOS Y GENERACIÓN DE DOCUMENTOS

Librerías instaladas (`package.json`): `jspdf ^4.2.1`, `jspdf-autotable ^5.0.7` (**no se usa en ningún archivo**), `html2canvas ^1.4.1`, `docx ^9.6.1` (solo en `docs/generate-manual.js`, para el manual de usuario), `recharts` (gráficos).

| Dónde | Formato | Cómo | Archivo:línea |
|---|---|---|---|
| Cotización | PDF | jsPDF dibujado a mano, A4, `COT-….pdf` | `cotizacion/[id]/page.tsx:166-314` |
| Cotización | Impresión | `window.print()` + CSS `print:` | `:161-164`, `:597-600` |
| Cotización | WhatsApp | `wa.me` con texto (sin adjunto) | `:317-323` |
| Calculadora ROI | PDF | jsPDF, texto plano | `calculadora-roi/page.tsx:614-676` |
| Reportes de ventas (fuera de alcance) | CSV | Blob con BOM | `reportes/page.tsx:374-379` |
| Reportes Post Pro (fuera de alcance) | PDF | html2canvas + jsPDF | `reportes/post-pro/page.tsx:50-54` |
| Obras, Propiedades, Admin Airbnb, Catálogos | — | **No exportan nada** (ni PDF, ni Excel, ni CSV) | — |

**No se puede exportar a Excel en ninguna parte del sistema.** Tampoco hay plantillas de documentos (contratos, actas de entrega, liquidaciones, informes de obra). La subida de archivos no existe en estos módulos: todo funciona con URLs pegadas a mano (con `driveToDirectUrl`, `lib/api.ts:961`).

---

## 7. CHECKLISTS

| Dónde | Qué hay | Estado |
|---|---|---|
| `obra_checklists` + `/api/obras/[id]/checklists` + `lib/api.ts:537-568` | Checklist de calidad por fase con `completado`, `fecha_completado` y `verificado_por` | **Sin pantalla** y la API usa columnas equivocadas (`descripcion` y `orden` en lugar de `item`). No funciona |
| `tareas_propiedad` (Admin Airbnb) | Lista de tareas con casilla (limpieza, check-in, check-out, inspección) | ✅ Es la única "checklist" que funciona. Sin subtareas ni plantillas |
| `inventario_propiedad.fecha_ultima_revision` | Revisión de inventario | Campo manual, sin flujo de revisión |
| `documentos_admin` (tipo `acta_entrega`, `inventario`) | Tipos de documento | Tabla inaccesible por el bug C5 |

No existen checklists de check-in o check-out del huésped, de entrega de obra, de recepción de materiales ni de verificación por pares.

---

## 8. Variables de entorno relevantes (solo nombres)
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (pública por diseño; con la RLS actual da acceso a datos operativos), `SUPABASE_SERVICE_ROLE_KEY` (la usan todas las rutas API), `NEXT_PUBLIC_APP_URL` (token de admin-publica, con valor de respaldo fijo), `CRON_SECRET`. El secreto del webhook de leads **no está en una variable de entorno en el cliente**: está escrito directamente en el código (C3).

---

## 9. Recomendaciones ordenadas (sin ejecutar; requieren autorización de Byron)

1. **Seguridad inmediata:**
   - Reescribir las políticas RLS de las tablas de 005, 006, 013, 015, 003, 025 y 016 a `TO authenticated` / `TO service_role` (como ya está `properties`).
   - Validar `token_publico_activo` en `api/admin-publica` y permitir rotar el token.
   - Mover la captura de leads de la calculadora ROI a una ruta del servidor sin secreto en el cliente y rotar ese secreto.
   - Crear una ruta pública para agendar citas desde la calculadora, o quitar la llamada.
2. **Arreglar el descalce de columnas y tablas:** 6 subrutas de Obras y 5 de Admin Airbnb, más el portal del propietario (`concepto`/`categoria` → `descripcion`/`tipo`). Es un cambio chico con mucho impacto: reactiva 11 pestañas que hoy no hacen nada.
3. Agregar `/catalogo-publico` a `isPublicPage` en `AppShell.tsx:16` (afecta directamente la conversión de AdsBoom).
4. Controlar la propiedad del recurso en las subrutas de Obras y filtrar por agente en Admin Airbnb (o decidir explícitamente que todos ven todo).
5. Limpiar las 3 reservas de iCal ($0, 276 y 368 noches), agregar el botón "Sincronizar iCal" y un cron diario que distinga bloqueos.
6. Persistir las cotizaciones (tablas `cotizaciones` y `cotizacion_items`) y crear la conversión **cotización → obra** con el presupuesto por rubros.
7. Construir los módulos que faltan, en este orden de valor: liquidación al propietario (PDF), presupuesto por rubros con control presupuesto contra real, cronograma de desembolsos, informe al cliente en PDF, nómina de obra, órdenes de compra, doble verificación y checklists con pantalla.
8. Agregar subida de archivos a Supabase Storage (fotos de obra, facturas, documentos) y exportación a Excel (por ejemplo con SheetJS, sin costo) de pagos, gastos, reservas y nómina.

**Costo mensual de estas mejoras:** $0 adicional en infraestructura. Todo cabe en el Supabase y Vercel actuales, y `jspdf` ya está instalado. Las funciones de IA propuestas cuestan según el uso del modelo (OpenAI `gpt-4.1-mini`, ya configurado); hay que estimarlo caso por caso antes de activar cada una.
