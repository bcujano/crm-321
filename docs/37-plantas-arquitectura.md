# 37 · Plantas que un arquitecto firmaría

Byron, 2026-10-26, tras ver el primer ejemplo de «Plantas animadas» (una cama cruzaba el muro y la ventana):
«No quiero parecer un embustero. Soluciones reales de casos documentados. Aprende distribución arquitectónica.»

**2026-10-27 — la planta tampoco se inventa.** Byron: «las plantas deben venir de algún lugar real, no puede inventarse arquitectura, debe
traer de algún dibujo real de libro, manuales o fuentes confiables, a eso le hace reel». Banco de plantas reales:
- Cada planta es el redibujo en cm de un dibujo publicado (libro, manual, norma, programa oficial o proyecto publicado), medido sobre la
  lámina con su escala gráfica, con la fuente y el enlace al original. Vive en `estudio_biblioteca` (tipo `planta_real`, SQL 071).
- Byron la ve en Biblioteca → Plantas reales y la verifica contra el original; solo las verificadas llegan a los reels.
- Las láminas con derechos no se suben al sistema: se cita la fuente y se guarda solo nuestra geometría.
- Control fijo (`postpro-321/motor/plantas_reales.py` + `motor/planta.py`): el reel declara `fuente_id`; muros, puertas y ventanas iguales a
  la fuente (±5 cm); si la fuente publica antes y después, el reel termina en esa solución; al menos 3 cambios reales en la planta (lo
  que dice la voz se ve). Banco vacío = no hay reel de plantas.
- Formato actual: solo muros rectos horizontales o verticales. Plantas con muros curvos u oblicuos (Copan, Didomestic) esperan a que el
  formato los acepte: forzarlas a rectas sería inventar.

## Cómo lo aplica el sistema
- **Reglas en el kit:** `postpro-321/estudio_base/arquitectura/ARQUITECTURA.md`. Se copia dentro del kit del estilo al crearlo, si la fila
  del estilo tiene `contenido.arquitectura = true`. Así, todo reel de ese estilo lo recibe.
- **Una sola fuente de la planta:** el agente escribe `salida/planta.json` en centímetros y el código del reel dibuja leyendo ese archivo.
- **Revisión con cuentas, sin modelo:** `motor/planta.py`. La corren `motor/revision.py`, en cada reel cuyo kit tenga `ARQUITECTURA.md`, y
  `estilos.terminar_estilo`, en el ejemplo del estilo. Rechaza:
  - un mueble que cruza un muro;
  - muebles encimados;
  - un mueble dentro del giro de una puerta;
  - un mueble más alto que el antepecho delante de una ventana;
  - una cama sin 75 cm libres (la principal, a los dos lados y al pie);
  - un ambiente bajo el área o el lado mínimo de Quito;
  - una puerta más angosta que el vano mínimo;
  - un personaje encima de un mueble o de un muro.
- Probado con una planta mala, que dio 6 fallos concretos, y una buena, que pasó limpia.

## Normativa usada (Quito)
Reglas Técnicas de Arquitectura y Urbanismo, **Tomo 2: Edificabilidad**, vigente por la Resolución ADMQ 016-2025 del 14-jul-2025:
https://habitat.quito.gob.ec/wp-content/uploads/2025/07/REGLAS-TECNICAS-TOMO-2.pdf

| Ambiente | Área mínima | Lado mínimo |
|---|---|---|
| Dormitorio principal (con guardarropa) | 9,00 m² | 2,50 m |
| Dormitorio secundario | 8,00 m² | 2,20 m |
| Sala / comedor | 8,10 m² | 2,70 m |
| Sala-comedor | 13 m² (16 m² con 3 dormitorios) | 2,70 m |
| Cocina | 4,00 / 5,50 / 6,50 m² (1, 2 o 3 dormitorios) | 1,50 m |
| Baño completo | 2,50 m² | 1,30 m |

Puertas, pasillos y baño:
- Vanos de puerta: 96 cm la principal, 86 cm dormitorios, sala y cocina, 76 cm baños. Las interiores abren hacia dentro y su barrido queda libre.
- Pasillo interior: 90 cm.
- Baño: 10 cm entre piezas, 15 cm de la pieza a la pared lateral y 60 cm libres delante. Ducha de 0,56 m² como mínimo, con lado de 70 cm.

Distribución:
- Ningún dormitorio ni baño es paso obligado a otro ambiente.
- Profundidad del ambiente ≤ 5 veces el lado menor de la ventana.
- Altura útil: 2,40 m.

Muebles y holguras:
- Camas: Approved Document M del Reino Unido, §2.25: 75 cm libres alrededor.
- Closet y comedor: MINVU DS49 de Chile.
- Cocina: guía de la NKBA. Pasillo de trabajo de 107 cm; triángulo con lados de 120 a 270 cm y suma ≤ 790 cm.
- Medidas de camas: Chaide.

**Lo que no se pudo verificar:**
- El texto oficial de la NEC-HS-AU y de las NTE INEN 2309 y 2247.
- Reformas al Tomo 2 posteriores a julio de 2025.
- Las cifras de Neufert y de Panero, porque no hay texto libre.

Antes de usar estas cifras en algo legal hay que confirmarlas con la Secretaría de Hábitat.

## Casos documentados (lo único que un reel enseña como «solución»)
Byron (2026-10-26): en el reel **no se nombra al arquitecto ni la ciudad**; se presenta la solución de distribución por sí misma. Esta tabla es el respaldo interno.
| Solución | Proyecto · arquitecto · ciudad · m² | Enlace |
|---|---|---|
| Muros corredizos colgados del techo | Domestic Transformer · Gary Chang · Hong Kong · 32 | https://www.designboom.com/architecture/gary-chang-domestic-transformer-32-sqm-hong-kong-living-space-24-ways/ |
| Banda de servicio en L | Yojigen Poketto · elii · Madrid · 33 | https://www.archdaily.com/884577/yojigen-poketto-elii |
| Cama plegable en muro-armario | Batipin Flat · studio wok · Milán · 28 | https://www.archdaily.com/774236/batipin-flat-studiowok |
| Cama abatible y tabique móvil | LifeEdited · Graham Hill · Nueva York · 39 | https://www.archdaily.com/en/331512/smart-solution-for-compact-living-tiny-apartments-high-design |
| Nicho de cama con muro calado | Estudio · TRIA Arquitetura · São Paulo · 27 | https://www.dezeen.com/2017/11/24/tria-arquitectura-creates-flexible-living-spaces-within-compact-sao-paolo-apartment-interiors/ |
| Carpintería que esconde cocina y baño | 33 Apartment · Soek · São Paulo · 33 | https://www.archdaily.com/957053/33-apartment-soek-arquitetura |
| Paneles corredizos traslúcidos | Didomestic · elii · Madrid · ≈ 58 | https://www.dezeen.com/2014/01/12/day-in-the-life-movie-madrid-apartment-moving-walls-secret-furniture/ |

Los altillos (Moabit, Berlín; 22m2, Taipéi) necesitan techos de unos 3,3 m. **No son una solución para un departamento típico de Quito**,
donde la altura mínima es 2,40 m. No apareció ningún caso documentado de un departamento pequeño en Quito.

## Lo que un reel nunca dice
- **«Ganas X m²».** Ningún caso lo mide y redistribuir no agranda el área.
- **«Sin permisos».** En Quito, una reforma menor pide la LMU-20 de intervenciones menores, y en propiedad horizontal el consentimiento
  notariado de los copropietarios. Las reformas mayores piden la LMU-20 de intervenciones mayores.
- **«Tira ese muro»** sin advertir que puede ser estructural.
- **Un caso extranjero como si fuera un proyecto de 321.**
- **Publicidad engañosa:** está prohibida por la Ley Orgánica de Defensa del Consumidor, arts. 2 y 6.
