# HANDOFF · Mercado / Avalúos (motor de avalúos y opinión de valor)

> Lo vigente de esta área, lo más nuevo arriba. **Una sesión que trabaja en esta área escribe aquí** (sección nueva arriba,
> con fecha y «LEER si…»), no en `docs/HANDOFF.md`. Reglas entre sesiones: `CLAUDE.md` → «Trabajo entre sesiones».
> Encargo: dejar el motor «preciso y sin errores» para que Byron lo firme y pueda venderlo a otros corredores. Marco legal: `../09-marco-legal-avaluos.md`.

## 2026-11-03 (madrugada) — Tramo 3 hecho: modo corredor/perito, aviso legal, bloqueos, datos mínimos y firma con rastro (LEER antes de tocar `/api/avaluo`, el informe o la firma)

**Aprobado por Byron:** el método de cálculo del castigo y seguir con el resto del tramo 3.

- **Modo de firma** (`lib/avaluo-legal.ts`, `b.modo_firma`): **corredor** (por defecto) emite una *Opinión de Valor Referencial de Mercado (OVR)* con el aviso legal del doc 09 §6.2 (texto literal, no removible), «Rango de valor referencial» antes que el punto medio, vigencia de 90 días impresa y guardada (`datos.vigencia_hasta`), y **nunca la llama avalúo** (título, pie y prompt de la memoria). **Perito** emite un *Avalúo* con el firmante impreso (entidad SB/SCVS/Judicatura, registro, vigencia; `validarFirmante`: la calificación no puede estar vencida). El sistema **no verifica** el registro. Cabe en `avaluos.datos` (`modo_firma`, `firmante`, `vigencia_hasta`, `codigo_catastral`): **no hubo migración**. Si se quiere un perfil de firmante por defecto por empresa, sí hará falta una.
- **Se corta y deriva (422, `requiere_perito`) en modo corredor** si: el propósito es crédito/banco/BIESS, judicial/remate/divorcio, partición/herencia, aporte a compañía/NIIF, expropiación/reclamo, seguro/garantía/dación (doc 09 §6.4 puntos 1-5, y también si el propósito se escribe a mano con esas palabras); tipología atípica (galpón/industrial/hotelero/agrícola/patrimonial) o en construcción (avance < 100 %); **menos de 3 comparables** con el comparativo activo; o el propietario declara gravámenes/litigios (cualquier texto que no sea «Ninguno»/«Libre de gravámenes»). En modo perito se permite.
- **Datos mínimos (400):** dirección, código catastral (o el del asistente municipal), declaración de gravámenes, alícuota si el catastro dice propiedad horizontal; y por **cada comparable**: enlace http(s) *o* una fuente concreta (≥ 8 caracteres, no «Portal» a secas) **y** fecha de observación (no futura). Los comparables automáticos traen la fecha de la búsqueda; el informe imprime la fecha en el anexo.
- **Firma (PATCH):** una sola vez (409 si ya está firmado o anulado); guarda **huella SHA-256** del contenido (`lib/avaluo-firma.ts`, solo servidor: usa `crypto`), quién y cuándo, y todo en `datos.historial`. **Anular exige motivo (≥ 10 caracteres)** y queda en el historial con la huella; un informe de otra empresa responde 404. `GET ?id=` devuelve `integridad.hash_coincide` (detecta cambios posteriores a la firma). No hay botón de anular en la pantalla (solo API).
- **Castigo calculado:** `config.realizacion.calculo = { meses_acortados, tasa_anual_pct, costos_venta_pct, fuente_meses, fuente_tasa, fuente_costos }` → `calcularCastigo` = 1 − (1 − costos)/(1 + i)^(meses/12) y arma la fuente con los tres insumos. **Solo API por ahora: falta su formulario en la pantalla** y leer la tasa de vivienda del BCE (`lib/bce.ts`) y el plazo de venta de 321 (no hay datos suficientes todavía).
- **Pantalla:** selector «¿Quién firma?», datos del perito, lista de propósitos con «(requiere perito)», aviso en rojo si el corredor no puede emitir, código catastral, gravámenes, y por comparable enlace/fuente/fecha. Los títulos de PDF y Word cambian según el modo. **No se verificó visualmente** (la sesión no tiene acceso a la app con login); probar en pantalla antes de usarlo.
- Pruebas: `avaluo-legal.test.ts`, `avaluo-tramo3.test.ts`, `app/api/avaluo/route.test.ts` (la ruta de punta a punta con base e IA simuladas: 15 casos). Total 334.
- **Pendiente del tramo 3:** botón de anular y de ver el rastro en la pantalla; formulario del cálculo del castigo; foto real obligatoria del inmueble (doc 09 §6.5 punto 8); registro de la base legal y la fecha de aviso al propietario (§6.5 puntos 12-13, es de LOPDP del prospecto, no del informe); `pdfEstimacion` (`lib/pagina/pedidos-servidor.ts`) sigue usando edad 0 y estado «bueno» por defecto y comparables sin revisión humana: debe pasar por el mismo marco (OVR + aviso) o desactivarse.

## 2026-11-03 (noche) — Decisiones de Byron cerradas; castigo con fuente, titular reservado y primer caso real (LEER antes de tocar la conciliación o la ficha catastral)

**Decisiones de Byron:** (1) el nombre del titular de una persona natural **no lo ven las empresas que compran el sistema; Byron sí**. (2) El castigo del valor de realización es **un número con fuente, nada al azar; inicial 5 %**, y quiere saber cómo se establece. (3) **No tiene avalúos reales firmados propios**: el único caso real es el del perito (Le Paysage).

**Titular (hecho):** `fichaCatastral(pre, { verTitularNatural })` oculta por defecto el nombre de una persona natural (`propietario.oculto = true`); la cédula de una persona natural nunca sale; empresas sí (RUC público).
`lib/titular-catastro.ts`: `puedeVerTitularNatural(auth)` = superadmin de la empresa `EMPRESA_321`; `ocultarTitularNatural` limpia una normativa que llegue del cliente. Aplicado en `/api/avaluo`, `/api/avaluo/normativa` y `/api/municipio/predio` (esta última no lo ocultaba antes). Las rutas públicas (`/api/publico/pagina/predio`) no pasan el permiso: siempre ocultan.
Antes el nombre viajaba a la API del avalúo y **se guardaba dentro de `avaluos.datos.normativa`**; los avalúos ya guardados pueden tenerlo (revisar con una consulta, no se limpió nada).

**Castigo de realización (hecho):** `CONFIG_POR_DEFECTO.realizacion = { castigo_pct: 5, fuente }`; `valorRealizacion` lanza error si el castigo > 0 y no hay fuente; el validador exige la fuente y rechaza cambiar el porcentaje conservando la fuente inicial.
El informe imprime «Valor de realización (venta rápida…)», la fuente del porcentaje y una sección «Definiciones de valor» (pedida por la norma de la SB). Se quitó la frase «el número que mira un banco» (glosario y pantalla). Campo «Fuente del porcentaje» en la pantalla.

**Cómo se establece el porcentaje (investigado, 2026-11-03):**
- La norma ecuatoriana (SB, Libro I, Tít. XVII, Cap. IV, Anexo 1, num. 2.1.7 a 2.1.9) lista «valor justo de mercado, valor de venta rápida, valor de liquidación, valor de rescate y valor de desecho» como tipos de valor y obliga a definir el tipo concluido «acogiéndose a los principios internacionales de valuación». **No fija ningún porcentaje.**
- Las IVS (fuentes secundarias que citan el IVS 104/102) distinguen dos premisas del valor de liquidación: venta ordenada con plazo típico de exposición, o venta forzada con plazo acortado; y piden descontar los costos de la venta. Tampoco fijan un porcentaje.
- El 5 % del perito es **criterio profesional** («por efectos de conservación y mantenimiento»), no una fórmula. Es válido como inicial declarado, no como cálculo.
- **Método propuesto (pendiente de «dale»):** castigo = 1 − (1 − costos de venta %) / (1 + i)^(Δt/12), con: **Δt** = meses que se acorta la venta (plazo normal de venta menos el de venta rápida; **dato 321** si hay suficientes ventas cerradas, si no dato público con enlace), **i** = tasa anual del costo del dinero (**tasa de vivienda del BCE**, ya se lee sin IA en `lib/bce.ts`), **costos de venta** = comisión pactada (Código de Comercio Art. 501: lo convenido o la tabla del sector, doc 09 §2.3) + gastos legales e impuesto de alcabala (verificar tarifa vigente del COOTAD/ordenanza antes de usarla). Cada insumo con su fuente impresa; el resultado reemplaza al 5 % inicial.

**Primer caso real (`avaluo-caso-real.test.ts`):** con las cifras del avalúo del perito (sin nombres) el motor reproduce: promedio de 3 ofertas de terreno 85,56 $/m²; terreno del lote $55.999,20; terreno de una vivienda por alícuota 17,2797 % → $9.676,49; vivienda 119,083 m² × $947,10 = $112.783,14; balcón $2.136,65; realización 5 % de $124.596,28 = $118.366,47.
**Esto prueba la aritmética del método de costo, NO el valor de mercado.** Falta el método comparativo con casos reales (Byron no tiene propios): pedir al mentor 2 o 3 avalúos más (solo cifras) o usar ventas cerradas de 321.

**Siguiente:** tramo 3 resto — modo corredor/perito (cabe en `avaluos.datos` sin migración; si se quiere guardar el perfil del firmante por defecto sí hace falta una), aviso legal y vigencia de 90 días, bloqueo de propósitos (herencia, aporte, juicio) y tipologías atípicas, fecha y enlace obligatorios por comparable, hash y rastro al firmar/anular (PATCH).

## 2026-11-03 (tarde) — Tramo 2 hecho: método y consistencia (LEER antes de tocar homologación, comparables o GeoQuito)

- **A4 · factor de ubicación y «otros»: UNA convención** = cuánto MEJOR es el comparable que el inmueble (1,10 → el comparable es 10 % mejor y su precio se divide entre 1,10; 0,90 → es peor y su precio sube). Antes el código multiplicaba (un comparable «mejor» subía de 1.000 a 1.100 $/m²), al revés del glosario. Glosario y tooltip de la pantalla alineados. Los factores se imprimen con 4 decimales y su producto reproduce el $/m² homologado (C6).
- **A10:** menos de 3 comparables → aviso de «se requiere perito calificado» (doc 09 §6.4) y la confianza no pasa de 40. En el tramo 3 el modo corredor lo bloquea.
- **A6:** cada comparable puede declarar si sus m² son de construcción o de terreno (columna «Mide» en la pantalla); el control de calidad avisa si no coincide con la unidad del inmueble o si no se indicó cuando el inmueble tiene ambas.
- **C6:** `homologar` usa la vida útil y el residual configurados para el costo. **C7:** el valor residual es piso del factor edad-mantenimiento; aviso de que obras exteriores e instalaciones entran sin depreciar; cada factor de terreno debe estar entre 0,5 y 1,5.
- **C8:** `pesosEfectivos` (en `avaluo.ts`): el residual (solo suelo) no se pondera con métodos del inmueble completo, salvo en lotes sin construcción; un residual ≤ 0 se avisa en vez de descartarse en silencio.
- **C9:** gastos mensuales declarados (aunque sean 0) mandan sobre el %; vacíos usan el %. **C10 (GeoQuito):** `n()` ya no convierte vacío en 0; `regimen_propiedad_horizontal` es `null` si el catastro no trae el dato (3 pantallas muestran «No consta»); el asistente ya no copia el área del edificio entero como m² de la unidad en propiedad horizontal; el encabezado de `geoquito.ts` ya no miente sobre el nombre del titular (**decisión pendiente de Byron:** si el producto se vende a terceros, ¿se muestra el nombre de personas naturales?).
- **C5 (parcial):** el mismo aviso en dos portales cuenta una vez (clave = m² + precio, no URL); no se mezclan ventas con arriendos; si quitar atípicos dejaría menos de 3 se conservan y se dice «NO se apartaron» (antes decía que se descartaron). Los comparables manuales y automáticos ya no traen estado 3 por defecto: «—» = sin dato.
- **No hecho aún del tramo 2:** filtro por dormitorios y zona (C5), fecha de observación y enlace obligatorios de cada comparable (B4, va en el tramo 3), decodificación de retiros de GeoQuito sin verificar (C10), ubicación por dirección que puede caer en el lote vecino (C10), normativa que llega del cliente sin validar que sea del mismo predio (C10), corte del informe por «## 4.» (C11, tramo 4).
- Pruebas: `avaluo-tramo2.test.ts` (21) y `avaluo-comparables.test.ts` (4); en total 264 pasan. Una orden de shell con `$${…}` dentro de un heredoc es rechazada por el chequeo de seguridad: usar la herramienta de edición.

## 2026-11-03 — Tramo 1 hecho; decisiones de Byron; tabla de depreciación investigada (LEER antes de tocar `lib/avaluo*.ts`)

**Decisiones de Byron (2026-11-03):**
1. **Firma:** es corredor (CBR), **pero el sistema debe dejar elegir entre «corredor» y «perito»** por informe. Corredor → «Opinión de Valor Referencial de Mercado (OVR)»,
   aviso legal del doc 09 §6.2, vigencia 90 días, propósitos bloqueados (doc 09 §6.4). Perito → «Avalúo», con campos del firmante (registro, entidad, vigencia).
   El sistema no verifica el registro: lo declara el firmante. Los datos del firmante van en la base (empresa/agente), no en el código.
2. **Tabla de depreciación:** la correcta. Byron cree que son 9 niveles: **sí, la clásica de Heidecke tiene 9 estados** (ver abajo). Tiene una tabla de su mentor, que no es suya.
3. **Caso real de contraste:** avalúo particular de un perito calificado (Arq. Coronel Miño, ene-2019), edificio de 4 viviendas en Conocoto, $576.981. Es de un tercero y de la familia
   de Byron: **no se copian nombres ni cédulas al repo**, solo cifras. Aún no se usa como test.

**Hecho (tramo 1, commit «Avalúos, tramo 1»):** `src/lib/avaluo-validar.ts` (nuevo) valida y convierte todo lo que llega a `/api/avaluo`; `conciliar`, `homologar` y `r2` lanzan `ErrorAvaluo`
si reciben texto o NaN (A1, A2); un comparable sin edad/estado queda neutro y marcado «sin dato» y el control de calidad lo avisa (A3); el costo exige reposición y terreno según las
superficies (A5); la tasa de capitalización debe estar entre 1 y 30 % (A11); desviación muestral (C4); propiedad horizontal sin alícuota ya no da el falso «POR DEBAJO» (C10);
fecha de emisión en hora de Quito y error del insert de comparables (C11); el extractor de comparables ya no inventa estado 3 ni edad 0. Pruebas: `src/lib/__tests__/avaluo.test.ts` y `avaluo-validar.test.ts` (37).
La config parcial conserva los valores por defecto por campo (antes `{peso:50}` borraba el resto).
**Efecto visible:** edad y estado vacíos ahora son un error (antes edad 0 y estado «bueno»). La pantalla muestra el mensaje del servidor.

**Tabla de Heidecke (hallazgo importante, C1):** dos fuentes independientes coinciden — anexo del tribunal de Paraná (Brasil, Tabla 1) e IGAC (Colombia, Tablas 4-6, «nueve estados»):

| Estado | Nombre | Depreciación c |
|---|---|---|
| 1,0 | Nuevo / óptimo | 0,00 % |
| 1,5 | Entre nuevo y regular (muy bueno) | 0,032 % (IGAC y ordenanza de Daule; el tribunal de Paraná imprime 0,32 %: diferencia inmaterial, menos de 0,3 % del valor de reposición) |
| 2,0 | Regular (bueno) | 2,52 % |
| 2,5 | Entre regular y reparaciones simples (intermedio) | 8,09 % |
| 3,0 | Reparaciones simples | 18,10 % |
| 3,5 | Entre reparaciones simples e importantes (deficiente) | 33,20 % |
| 4,0 | Reparaciones importantes (malo) | 52,60 % |
| 4,5 | Entre importantes y sin valor (muy malo) | 75,20 % |
| 5,0 | Sin valor / demolición | 100 % |

**El código actual está mal, no solo incompleto:** tiene 5 niveles con 0,0032 · 0,1834 · 0,5238 · 0,7520, o sea coeficientes que no coinciden con la tabla (0,1810 y 0,5260) y **etiquetas corridas**
(el «Bueno» del código vale 18 %, que en la tabla es «reparaciones simples»). Fórmula Ross-Heidecke del código (`α + (1−α)c`, α = ½(x + x²)) sí coincide con las fuentes.
**Ecuador (verificado 2026-11-03):** no hay una tabla única obligatoria publicada por la SB, la SCVS ni la Judicatura (no la hallé). Sí hay uso oficial por municipios: la **Ordenanza del bienio 2026-2027 del cantón Daule**
(https://www.daule.gob.ec/wp-content/uploads/2025/12/ORDENANZA-DEL-BIENIO-2026-2027_16-12-2025.docx.pdf, tablas 16-17, fórmula `ROSS = (1 − (½·X/VU + (X/VU)²)) × E`, `E = (100 − FD)/100`) usa los mismos 9 estados.
Comparación de E (factor remanente) IGAC vs Daule: 1,0000 = · 0,99968 vs 0,9997 = · 0,9748 = · 0,9191 = · 0,8190 = · 0,4740 = **y tres diferencias**: Deficiente 0,6680 (IGAC y Paraná, c = 33,20 %) vs 0,6780 (Daule);
Muy malo 0,2480 (IGAC y Paraná, c = 75,20 %) vs 0,2780 (Daule); Ruina/demolición 0,0000 (clásica) vs 0,2000 (Daule: deja un residual del 20 %). Las dos primeras parecen erratas de Daule (no cuadran con 100 − c); la tercera es una decisión municipal.
La fórmula del código (`α + (1−α)c`) equivale a `(1−α)(1−c)`: es la misma. Daule también publica la **vida útil por sistema constructivo** (Anexo G: hormigón armado vivienda 60, oficinas en condominio 80, metálicos vivienda 50, oficinas metálicas 60, madera 50, guadúa 30) y el perito usó 65: sirve para el tramo 5 (C3, hoy 60 para todo).
El avalúo del perito dice «Tablas FC · Estado Columna 1»: es una tabla Ross-Heidecke por columnas, pero **no trae la tabla impresa**; que Byron confirme con su mentor. Implementar en el tramo 5: los 9 estados con la columna de la clásica (IGAC/Paraná), cita de fuentes impresa en el informe, selector con las descripciones.

**Lo que enseña el avalúo del perito (formato y método a imitar):** hoja de resumen con foto; datos de escritura, linderos, entorno, servicios, características singulares, especificaciones técnicas por rubro; valoración del terreno por 3 ofertas
(promedio simple $/m²); edificaciones por unidad con alícuota, VRN, % avance y % edad-mantenimiento; VRN = costo directo de la Cámara de Construcción de Quito × indirectos 15 % × factor de comercialización 25 %; vida útil 65 años;
**valor de realización = −5 %** «por efectos de conservación y mantenimiento» (nuestro castigo por defecto es 15 % sin fuente: debe ser un dato que el firmante elige y el informe imprime); «valor de oportunidad»; contraste con el avalúo catastral; firma con registro profesional, SB, SCVS y AEPA.
Sirve de caso de contraste: reproducir sus totales (terreno $55.999,20; edificaciones; obras adicionales; total $576.981) con el motor.

**Siguiente (en este orden):** tramo 2 (A4 factor de ubicación con una sola convención, A6, A7, A10, C5–C10), tramo 3 (modo corredor/perito, aviso legal, bloqueos, B1–B7; necesita una migración que pega Byron),
tramo 4 (IA solo sugiere, no se emite sin memoria), tramo 5 (tabla de 9 estados y fuentes de los valores por defecto), tramo 6 (versión del motor en cada informe).
**Pendiente de decisión de Byron:** qué castigo de realización usar por defecto (5 % del perito vs 15 %) y datos de 3 predios reales con sus cifras para contrastar.
**Sin acceso aquí:** producción ni Supabase; las pruebas corren con datos de entrada. `pdfEstimacion` (`lib/pagina/pedidos-servidor.ts`) aún usa edad 0 y estado 3 por defecto: se corrige en el tramo de comparables/OVR.
**Build en la sesión:** necesita `NEXT_PUBLIC_SUPABASE_URL=https://prueba.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=prueba NODE_OPTIONS=--max-old-space-size=6144`.
