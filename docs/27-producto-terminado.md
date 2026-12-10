# ¿Cuándo está terminado el producto? (2026-10-22)

«Terminado» no es una sola línea: es una escalera de cuatro niveles. Cada nivel tiene criterios que se pueden comprobar. Se sube de nivel cuando **todos** sus criterios se cumplen. Para medir lo que se puede medir con números: `node scripts/estado-producto.mjs`.

## Nivel 1 · Operativo para 321 — ✅ CUMPLIDO
Funciona en producción con datos reales, protegido y con despliegue ordenado.
- [x] En producción con leads, seguimiento, cotizaciones, Academy, agentes IA.
- [x] Producción sale solo de GitHub `main`; revisión automática (tsc, pruebas, build, detector de claves).
- [x] Tablas cerradas a la llave pública (062), verificado contra producción.
- [x] Avisos de errores a la campana y WhatsApp de dirección.

## Nivel 2 · Vendible como licencia (instalación propia, con ayuda tuya) — ≈ 70 %
Una inmobiliaria puede tener su sistema propio, instalado por ti en 1–2 días.
- [x] Identidad (nombre, dominios, teléfono) por variables de entorno.
- [x] Privacidad y términos publicados.
- [ ] **Foto del esquema** de la base (`instalacion/esquema-base.sql`) → instalación limpia probada de cero a cero. *(pendiente: pg_dump)*
- [ ] **Contrato de licencia + soporte** hechos por un abogado.
- [ ] **Una instalación de prueba completa** en un Supabase vacío: login, lead, cotización, WhatsApp.
- [ ] Datos de 321 fuera del código de instalación (catálogo y plantillas se cargan por cliente).
- [ ] Supabase Pro + respaldos probados (restaurar una copia al menos una vez).

## Nivel 3 · Suscripción (SaaS) autoservicio — ≈ 35 %
Una empresa nueva se registra, paga y usa el sistema sin que tú intervengas.
- [x] `empresa_id` en todas las tablas, cliente por empresa en las rutas con sesión, clave única por empresa.
- [x] Las rutas pendientes aisladas (`scripts/revisar-clientes.mjs` en 0, 2026-11-01).
- [ ] Clave de empresa conectada en todos los webhooks, rutas públicas y tareas programadas.
- [ ] RLS por empresa dentro de la base (defensa en profundidad), probado con dos empresas de prueba.
- [ ] Claves únicas por empresa (el mismo teléfono puede ser lead de dos empresas). *(en sql/120; falta pegarla)*
- [ ] Registro, planes, cobro automático, baja y exportación de datos. *(construido 2026-12-10, docs/48; falta probarlo con PayPal sandbox y un pago real)*
- [ ] SLA, acuerdo de tratamiento de datos, términos comerciales. *(borrador en docs/legal/; falta el abogado)*
- [ ] Prueba con **dos empresas reales de prueba** sin cruces de datos (informe firmado). *(script listo: `scripts/prueba-aislamiento.mts`; falta correrlo tras pegar el SQL)*

## Nivel 4 · Listo para inversión y visa de startup — ≈ 15 %
- [ ] Clientes de pago medidos: ingresos mensuales, bajas, costo de captación.
- [ ] Prueba de penetración externa; registro de accesos; plan de incidentes (base de SOC 2).
- [ ] Código mantenible: sin archivos de más de 1000 líneas, `any` bajo 100, cobertura de pruebas en lo crítico.
- [ ] Panel de salud (uptime, errores, costos de IA).
- [ ] Empresa constituida, equipo y documentos para la incubadora o programa (docs/25 §4).

## Cómo se decide «ya está»
1. Cada sesión se corre `node scripts/estado-producto.mjs` y se anota el resultado en `docs/25-auditoria-foda.md`.
2. Se marca un criterio solo con evidencia (una prueba, una captura, un informe), nunca por opinión.
3. El producto se declara «terminado» para un modelo de venta cuando **su nivel completo** está marcado: licencia = Nivel 2; suscripción = Nivel 3.
4. «Terminado» no significa «sin cambios»: después del Nivel 3 sigue el ciclo mensual de mejora continua.
