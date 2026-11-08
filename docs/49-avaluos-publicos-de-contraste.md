# 49 · Avalúos públicos de Ecuador usados como casos de contraste del motor

> 2026-11-08. Byron: «busca avalúos públicos en Ecuador y úsalos». Solo fuentes **oficiales o de entidades públicas** (no portales inmobiliarios: están descartados). Aquí van **solo cifras** de informes publicados; no se copian nombres de personas.
> Prueban la **aritmética y la convención** de cada método. **No certifican el valor de mercado** del motor: eso exige más casos con comparables y valor final firmado.
> Pruebas: `src/lib/__tests__/avaluo-casos-publicos.test.ts` y `avaluo-caso-real.test.ts` (el caso del perito de Quito, que aportó Byron).

## Los casos

| # | Informe | Entidad pública | Quién valuó | Fecha | Qué se reproduce |
|---|---|---|---|---|---|
| 1 | Edificio de 4 viviendas, propiedad horizontal, Conocoto (Quito) — **aportado por Byron**, no público | — | perito calificado (SB, SCVS) | ene-2019 | Costo por unidad con alícuota, terreno por 3 ofertas (promedio), realización 5 %: `avaluo-caso-real.test.ts` |
| 2 | [Terreno de 278 m² en el centro de Portoviejo](https://www.cfn.fin.ec/wp-content/uploads/2019/04/AVALUOS-BIENES-SUBASTARSE-MAYO-2019/35-INFORME-TE016386-TERRENO-PORTOVIEJO.pdf) | Corporación Financiera Nacional (bienes a subastar) | Tinsa Ecuador | 10-jul-2018 | **Método comparativo** con 3 ofertas y sus factores: 338,07→273,83 · 200,09→180,08 · 400,00→306,00; promedio 253,30 → redondeo 250 $/m² → $69.500; **realización 5 %** = $66.025 |
| 3 | [Terreno y casas en Mayancela, Cuenca](https://www.finanzaspopulares.gob.ec/remates/docs/remate20234/avaluo.pdf) | CONAFIPS (remate) | Avaluac Cía. Ltda. (Registro Nacional de Peritos SC) | 15-jul-2022 | **Costo**: terreno útil 2.333,98 m² × $59,26 y no urbanizable 1.909,03 × $22; casa de adobe 289 m² × $290 × 0,28 = $23.466,80 (**exacto**); casa mixta 214,60 m² × $372 × 0,735 = $58.675,93 (Ross-Heidecke da hasta 3 % menos); total comercial $262.453,05; **realización 15 %** = $223.085,09 |
| 4 | [Galpones industriales, Pascuales (Guayaquil)](https://www.cfn.fin.ec/wp-content/uploads/2019/04/AVALUOS-BIENES-SUBASTARSE-MAYO-2019/08-INFORME-TE016374-CONSECUSA.pdf) | CFN (bienes a subastar) | Tinsa Ecuador | 12-jun-2018 | Terreno 21.085,30 m² × $56 = $1.180.776,80; valor comercial $1.250.510 → realización $1.062.934 (15 %). Inmueble atípico: solo sirve para la aritmética |

No leído: el avalúo de un local en Píllaro del ISSPOL (el sitio respondió 503). La carpeta de la CFN trae decenas de informes más con el mismo formato; se pueden sumar.

## Qué enseñaron (y qué cambió en el motor)

1. **Heidecke de 9 estados es la práctica ecuatoriana.** Avaluac escribe «se ha empleado la calificación entre 2 y 3,5» (estados con medio punto); Tinsa y el perito de Quito igual. Confirma la tabla del tramo 5.
2. **Valor central = promedio aritmético, no mediana.** Los tres (Tinsa, Avaluac, el perito de Quito) promedian. El motor traía la mediana por defecto sin fuente: **cambió a promedio** (`usar_mediana: false`) con esta fuente; se puede volver a la mediana y el informe lo declara «Fijado por quien emite».
3. **El factor de negociación se fija por comparable** (Tinsa usa 90 % y 85 % según el aviso). Ahora cada comparable puede traer el suyo (`factor_negociacion`, entre 0,5 y 1); si falta usa el general.
4. **El valor de realización no es una fórmula: es un grado.** Tinsa lo explica: «grado de realización buena, calidad de la garantía buena, nivel de comercialización alto → 5 %». Avaluac, con ubicación regular y demanda moderada: «hasta el 15 %». Hay dos anclas verificadas y el motor las ofrece como atajos con su fuente (`ESCALA_CASTIGO_PRACTICA`); no hay una escala intermedia publicada, así que no se inventa. El 5 % inicial ahora cita a Tinsa/CFN y al perito de Quito.
5. **Depreciación: Ecuador usa también las tablas de Fitto y Corvini** (Avaluac; una tesis de la UPS de Quito lo menciona). Para la casa mixta (23 de 60 años, Heidecke 2) da factor 0,735 y Ross-Heidecke 0,716: el motor valúa 2,5 % menos. **No está implementado** porque requiere la tabla de Fitto y Corvini (no se halló una fuente que se pueda verificar). Queda como método alternativo pendiente.
6. **Valor de reposición con fuente:** Avaluac publica una tabla de prototipos (de «Popular 1» $290 a «Lujo 3» $1.247 por m², costos directos + indirectos, fuente: arquitecto Luis Oñate 2016 actualizada con IPCO) y el perito de Quito usa los costos directos de la Cámara de la Construcción de Quito × indirectos 15 % × comercialización 25 %. Hoy el valor de reposición lo escribe quien emite; una tabla de prototipos con fuente sería el siguiente paso.
7. **Los informes públicos traen el valor catastral y a veces un «valor de adjudicación»** al lado del comercial; el motor ya contrasta con el catastro como dato informativo.

## Límites
- Son 3 informes públicos (+ el del perito) y casi todos de terreno o inmueble atípico. **Falta un caso público de vivienda o departamento con comparables de construcción** para contrastar el comparativo de inmuebles construidos.
- Los factores de homologación del comparativo se reprodujeron con los **mismos factores del tasador**; que el motor escoja bien esos factores por su cuenta no está probado.
