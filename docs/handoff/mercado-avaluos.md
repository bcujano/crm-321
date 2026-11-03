# HANDOFF · Mercado / Avalúos (motor de avalúos y opinión de valor)

> Lo vigente de esta área, lo más nuevo arriba. **Una sesión que trabaja en esta área escribe aquí** (sección nueva arriba,
> con fecha y «LEER si…»), no en `docs/HANDOFF.md`. Reglas entre sesiones: `CLAUDE.md` → «Trabajo entre sesiones».
> Encargo: dejar el motor «preciso y sin errores» para que Byron lo firme y pueda venderlo a otros corredores. Marco legal: `../09-marco-legal-avaluos.md`.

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
| 1,5 | Entre nuevo y regular (muy bueno) | 0,32 % (el IGAC imprime 0,032 %: error de imprenta) |
| 2,0 | Regular (bueno) | 2,52 % |
| 2,5 | Entre regular y reparaciones simples (intermedio) | 8,09 % |
| 3,0 | Reparaciones simples | 18,10 % |
| 3,5 | Entre reparaciones simples e importantes (deficiente) | 33,20 % |
| 4,0 | Reparaciones importantes (malo) | 52,60 % |
| 4,5 | Entre importantes y sin valor (muy malo) | 75,20 % |
| 5,0 | Sin valor / demolición | 100 % |

**El código actual está mal, no solo incompleto:** tiene 5 niveles con 0,0032 · 0,1834 · 0,5238 · 0,7520, o sea coeficientes que no coinciden con la tabla (0,1810 y 0,5260) y **etiquetas corridas**
(el «Bueno» del código vale 18 %, que en la tabla es «reparaciones simples»). Fórmula Ross-Heidecke del código (`α + (1−α)c`, α = ½(x + x²)) sí coincide con las fuentes.
**Ecuador:** no se halló una tabla oficial obligatoria (ni en la SB, SCVS ni Judicatura); el avalúo del perito usa «Tablas FC · Estado Columna 1», que corresponde a una tabla Ross-Heidecke por columnas.
Pendiente: que Byron confirme con su mentor que es esta tabla. Implementar en el tramo 5: 9 estados, cita de fuente impresa en el informe, selector con las descripciones.

**Lo que enseña el avalúo del perito (formato y método a imitar):** hoja de resumen con foto; datos de escritura, linderos, entorno, servicios, características singulares, especificaciones técnicas por rubro; valoración del terreno por 3 ofertas
(promedio simple $/m²); edificaciones por unidad con alícuota, VRN, % avance y % edad-mantenimiento; VRN = costo directo de la Cámara de Construcción de Quito × indirectos 15 % × factor de comercialización 25 %; vida útil 65 años;
**valor de realización = −5 %** «por efectos de conservación y mantenimiento» (nuestro castigo por defecto es 15 % sin fuente: debe ser un dato que el firmante elige y el informe imprime); «valor de oportunidad»; contraste con el avalúo catastral; firma con registro profesional, SB, SCVS y AEPA.
Sirve de caso de contraste: reproducir sus totales (terreno $55.999,20; edificaciones; obras adicionales; total $576.981) con el motor.

**Siguiente (en este orden):** tramo 2 (A4 factor de ubicación con una sola convención, A6, A7, A10, C5–C10), tramo 3 (modo corredor/perito, aviso legal, bloqueos, B1–B7; necesita una migración que pega Byron),
tramo 4 (IA solo sugiere, no se emite sin memoria), tramo 5 (tabla de 9 estados y fuentes de los valores por defecto), tramo 6 (versión del motor en cada informe).
**Pendiente de decisión de Byron:** qué castigo de realización usar por defecto (5 % del perito vs 15 %) y datos de 3 predios reales con sus cifras para contrastar.
**Sin acceso aquí:** producción ni Supabase; las pruebas corren con datos de entrada. `pdfEstimacion` (`lib/pagina/pedidos-servidor.ts`) aún usa edad 0 y estado 3 por defecto: se corrige en el tramo de comparables/OVR.
**Build en la sesión:** necesita `NEXT_PUBLIC_SUPABASE_URL=https://prueba.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=prueba NODE_OPTIONS=--max-old-space-size=6144`.
