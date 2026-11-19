# 43 · Marcas y líneas de negocio (2026-10-31)

> Byron: «dejemos todo bien establecido para no tener problemas más adelante… mejora el sistema, no quiero más errores».
> Esto manda sobre cualquier pieza, herramienta o agente. Los datos viven en la **ficha de cada marca** (Marketing → Biblioteca, tipo
> «marca», `contenido.identidad`); el código solo los aplica (`src/lib/marketing/marcas.ts` en el CRM y `motor/marcas.py` en el motor).

## Quién es quién

**Byron Cujano es el creador y la mente maestra.** Es el dueño de las dos empresas:

| | **321** @tresdosuno.inmo | **Byron** @soybyroncujano | **AiUDA** @aiuda.ia |
|---|---|---|---|
| Qué es | 321 Soluciones Inmobiliarias SAS: la empresa que ejecuta. Constructora y desarrolladora inmobiliaria | La persona: fundador y CEO de 321 y de AiUDA. Habla en primera persona | Toda la línea de IA de Byron: sistemas a la medida para empresas e **iAcademy** (formación) |
| Su núcleo | Desarrollo de punta a punta (predio, diseño, obra, venta: «primero vendemos, después construimos»), construcción, **cargotectura de lujo**, compra, venta, arriendo, administración de Airbnb, Split | **Desarrollo inmobiliario** (núcleo) y **consultoría empresarial para desarrollar e implementar sistemas de IA** | CRM con IA, agentes de WhatsApp, automatizaciones, marketing con IA, avalúos, prospección; cursos de iAcademy |
| Líneas que puede ofrecer | Inmobiliaria | Inmobiliaria e IA (cada pieza declara cuál) | IA |
| WhatsApp | 593 96 397 0078 | **593 98 566 3057**, el mismo de AiUDA, porque AiUDA es la marca con la que Byron presta sus servicios | 593 98 566 3057 |
| Nunca | Cursos, iAcademy, AiUDA ni nada de IA como producto | Ofrecer cursos (los vende AiUDA) | Nombrar 321 ni ofrecer nada inmobiliario |

**Solo AiUDA vende cursos.**

## Cómo se cumple (controles fijos, no solo reglas escritas)

1. **Una pieza = una marca.** Su cuenta, su página, su marca de agua, sus reglas y sus entregables salen de la misma ficha (`aplicarMarca`). Sin
   cuenta o marca elegida, la pieza no se crea. Si la cuenta y la marca de agua son de marcas distintas, tampoco.
2. **Entregables por línea.**
   - Los cursos son de la línea IA. Un ebook o archivo dice la suya en sus datos (`extras.linea`; el de contenedores es inmobiliario).
   - El WhatsApp es siempre el de la marca.
   - 321 ni siquiera ve los cursos.
3. **El encargo de la PC** lleva la sección «Marca de este reel/carrusel» (quién habla, qué no puede nombrar ni ofrecer).
4. **La revisión de la PC** (`motor/marcas.py: revisar_carpeta`, en reels y carruseles) rechaza la pieza si la voz, la pantalla, las láminas o
   el caption nombran algo prohibido para esa cuenta, o si promete algo que esa marca no ofrece.
5. **Cambiar de cuenta una pieza ya hecha** (acción `etiquetar`) solo pasa si su marca de agua y lo que dice son de la marca nueva
   (`puedeSalirPor`). Si no, se rehace en esa cuenta. Nunca se mueve un reel que dice «321» a AiUDA ni al revés.
6. **El publicador** repite el control antes de Meta. Si no cuadra, no publica: la deja en error con el motivo y lo anota en el historial.
7. **Producción continua:** cada marca tiene sus turnos y sus pilares en su ficha. Byron alterna sus líneas por día (dos de cada tres,
   desarrollo inmobiliario).
8. **Pruebas:** `src/lib/__tests__/marcas.test.ts`.

## Corrección del 2026-10-31

- Se auditaron las 71 piezas sin publicar. Diez tenían problemas:
  - **4 carruseles de ejemplo de AiUDA** estaban en la cuenta de 321 (hablan de AiUDA y del Taller de Prompting; no nombran 321) → se pasaron a @aiuda.ia.
  - **6 piezas de Byron** prometían un curso → se mandaron a rehacer, con cierre a una conversación con Byron.
- CLIENTES y PROMPT (AiUDA) ya habían pasado a @aiuda.ia; se comprobó después que no nombran 321.
- AGENTE, COTIZA y FALSO (AiUDA) salieron antes por la cuenta de 321; quedan como están.

## Para cambiar algo

Qué vende una marca, qué no puede decir, su WhatsApp o sus pilares se cambian en su ficha, no en el código. Una marca nueva (otra empresa
que use el CRM) = una ficha nueva con su `identidad`.

**Desde el 2026-11-19 sin Claude:** Marketing → Biblioteca → Marca → «Nueva marca» (o el lápiz de una existente). La pantalla pide lo de
arriba, conecta su Instagram y su página de Facebook desde la lista en vivo de Meta (y explica los pasos en Meta si no aparece), guarda
TikTok y YouTube como enlaces, la marca de agua y los turnos. La **línea de negocio es libre** (por ejemplo «trading», con una frase de qué
abarca en `identidad.lineas_desc`): el CRM y el motor la aceptan sin cambiar código. Una línea nueva no recibe cursos ni ebooks (son de IA).
Cada referencia y cada estilo pueden quedar decididos para unas cuentas (`contenido.destino` y `contenido.cuentas`): la fábrica no los usa en
otras. Detalle: `docs/handoff/marketing.md` §0.54.
