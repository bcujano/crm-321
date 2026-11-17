# Ola 3 · cómo va en Meta (propuesta, nada activado)

Byron (2026-11-10): «usa el algoritmo de Meta, Andromeda, ads, CAPI, todo a nuestro favor». Esto se prepara y no se activa: Byron ve las piezas
primero y da el «dale».

## Estructura

- **La misma campaña de Black Friday:** `120253315270090220`, con objetivo de mensajes por WhatsApp. Termina el 27-nov a las 23:59 (Ecuador).
- **Un solo conjunto amplio:** `120253317532430220`.
  - Gasta $3 al día.
  - Público y ubicaciones con Advantage+, sin segmentar a mano. Los 4 públicos de gente que ya conoce 321 quedan solo como
    sugerencia.
  - Optimiza a conversaciones.
- **Por qué un solo conjunto:**
  - Con $3 al día, dividir deja cada parte sin datos.
  - Andromeda decide a quién mostrar cada anuncio según lo distinto que es el anuncio, no según el público que se elige a mano.
- **CAPI:** ya devuelve LeadSubmitted, QualifiedLead y Purchase por `ctwa_clid`. Con $3 al día no hay volumen para optimizar a
  QualifiedLead, porque Meta pide unas 50 por semana. Por eso se optimiza a conversaciones y CAPI sirve para medir qué anuncio trae leads
  calificados (corte a las 72 h).

## Qué queda activo (6 anuncios en el conjunto)

Andromeda junta los anuncios que se parecen y entrega como si fueran uno. Por eso los activos son **conceptos distintos**, y en formatos
distintos:

| # | Pieza | Concepto | Formato |
|---|---|---|---|
| 1 | o3-reloj | b · cuenta regresiva al 27-nov | reel |
| 2 | o3-esperar | c · lo que cuesta esperar a 2027 | reel |
| 3 | o3-obra | f · obra real con el precio Black Friday | reel |
| 4 | o3-tachado | a · precio tachado | foto 4:5 |
| 5 | o3-byron | e · Byron de frente | foto 4:5 |
| 6 | o3-modelos | d · el ahorro, modelo por modelo | carrusel |

De reserva, para meter en el corte de las 72 h en lugar del que peor rinda:

- o3-tradicional (g · contra construir tradicional, carrusel)
- o3-600 (h · $600 congelan tu precio, foto).

Los reels están en 9:16 y lo importante queda dentro de la zona segura de Historias: un mismo archivo sirve para Reels y para Historias.
Las fotos y los carruseles van en 4:5 para el feed.

## Qué se apaga de la ola 1 (los 9 borradores del conjunto)

Se apagan los 9 (no se borran). Cada uno lo reemplaza un concepto de la ola 3 que dice lo mismo con el ahorro adelante, o no habla de
ahorro:

| Ola 1 | Lo reemplaza |
|---|---|
| bf-ticket `120253317533690220` | o3-tachado (el mismo precio, con el ahorro en dólares primero) |
| bf-plano `120253317534350220` | o3-tachado / o3-obra (misma casa 60 m² Sierra) |
| bf-ceo `120253317534760220` | o3-byron (misma palabra CEO, ahora con la oferta) |
| bf-fecha `120253317535360220` | o3-esperar y o3-reloj (2027 sube, ahora con la cifra del ahorro) |
| bf-perfil `120253317535890220` | — (público de fuera del país; no habla de ahorro) |
| bf-costos `120253317536240220` | o3-tradicional (en reserva) |
| bf-calculadora `120253317536610220` | — (no habla de ahorro) |
| bf-glamping `120253317536770220` | — (otro producto) |
| bf-cronograma `120253317537140220` | — (no habla de ahorro) |

Si Byron prefiere quedarse con uno de la ola 1, el candidato es **bf-fecha**, porque ya dice «el precio 2027 sube». En ese caso entra en
lugar de o3-modelos, para seguir en 6.

## Palabras de WhatsApp

Solo palabras que el agente ya conoce (`src/data/black-friday-palabras.json`): PRECIO, TERRENO y CEO. Cada anuncio se distingue por su
código de pieza (lo pone la madre ADS en la galería), no por la palabra.
