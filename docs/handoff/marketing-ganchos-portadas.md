# Ganchos y portadas que generan interés (guía de trabajo)

> Pedido de Byron (2026-11-08): «aprende a hacer portadas virales que generen interés, hooks».
> Dueña: sesión de estrategia de contenido. Reglas de trabajo medibles, no promesas de viralidad. Quien hace las portadas
> (`postpro-321/motor/portadas.py`, estilos de reels, fábrica de carruseles) es otra área: aquí se dejan las reglas y la medición.

## 1. Lo que dicen nuestros datos (2026-11-08, Instagram, últimas 60 publicaciones por cuenta)
Se mide **alcance ÷ mediana de la propia cuenta** («×»). Script de solo lectura: `node --env-file=C:/dev/crm-321/.env.local scripts/copiloto-ganchos.mjs`.
Confianza **media**: datos propios, pero cuentas chicas (mediana de 531 en 321, 293 en Byron, 3 en AiUDA) y alcance que depende también de la hora y del tema.

| Lectura | Dato | Confianza |
|---|---|---|
| **El formato pesa más que la redacción** | Reels 1,9× (99 piezas) · carruseles 0,3× (36) · publicaciones 0,7× (10) | Media |
| **Con el formato fijo (solo reels 321 y Byron, 91), ningún rasgo del gancho separa** | pregunta 1,7× vs 1,8× · negación 1,8× vs 1,7× · corto 1,9× vs 1,7× · «tú» 1,8× vs 1,5× | Media: no se puede decir que la pregunta o el número ganen |
| **Los números en el gancho no ayudaron** | con número 0,5× (solo 5 reels) | Baja: muestra de 5 |
| **Lo que sí se repite en los que más alcanzan** | situación concreta y con conflicto de la vida diaria («Departamento heredado: dividirlo en suites en vez de pelear» 4,3×; «lo que te salva de la suegra»; «Cuarto del bebé: no es el que sobra»); en Byron, dinero o identidad («¿Cobras lo justo por tu obra?» 11,5×; «El miedo al cambio no te protege» 7,5× con **52 compartidos** sobre 2 207 de alcance) | Media |
| **El piso son títulos de explicador** | «cómo…», «por qué se humedece…», «cuánto debe medir…» en minúscula y sin tensión: 0,1× | Media |
| Noticias del día | 0 piezas publicadas con «según…»: **sin dato** para decir si funcionan | Sin dato |
| AiUDA | mediana de alcance 3: no se rankea | Sin dato |

**Lectura:** el gancho que rinde no es una fórmula de redacción, es **una situación que la persona reconoce como suya, con algo en juego** (plata, familia, un error que ya cometió). Un título que solo anuncia el tema no frena el dedo.

## 2. Lo que dice lo externo (confianza baja, fuente = blogs de herramientas; ninguna medición verificable)
Coinciden en: los primeros 3 s deciden la distribución; pesan más guardados, compartidos y mensajes que los «me gusta»; el texto de portada va corto (≤8 palabras), alto contraste y se entiende sin sonido; en carruseles la portada deja una pregunta abierta que solo se cierra pasando a la lámina 2.
Sus cifras («3:1», «5 a 10 veces», «50 % se va en 3 s») no tienen metodología: **no se usan como meta**. Se usan solo como hipótesis a probar con lo nuestro.
Fuentes consultadas: [Metricool, guía de Reels](https://metricool.com/instagram-reels-guide/), [BlitzCut, hooks de Reels](https://blitzcutai.com/blog/best-instagram-reels-hooks-2026), [True Future Media, prueba de dos pasos](https://www.truefuturemedia.com/articles/instagram-reels-hooks-two-step-test), [CreatorFlow, estructura de carruseles](https://creatorflow.so/blog/instagram-carousel-structure/).

## 3. Reglas de portada y gancho (reglas de trabajo, se prueban)
1. **Una situación, no un tema.** «Faltan tres metros y no voy a llegar» sí; «Distribución de baños» no. Pregunta: ¿alguien dice «eso me pasó» al leerla?
2. **Algo en juego en la primera línea:** plata, tiempo, familia, una obra que se arruina. Sin conflicto, se reescribe.
3. **Cuenta lo que ya sabe el público, no lo que sabe la marca.** Primero su problema, después nuestra respuesta.
4. **Portada ≤ 8 palabras**, una sola idea, legible en el celular chico y en mudo. Lo que dice la portada debe ser **lo mismo que cumple el primer segundo del video**; si no, se pierde la persona y se cae la retención.
5. **Primera línea del texto = el gancho de la portada, con otra palabra** (Instagram corta a los ~125 caracteres): no repetir, completar.
6. **Carrusel:** portada con tensión + lámina 2 que ya entrega algo (no repite la portada). Hoy los carruseles están en 0,3×: se rehacen con esta regla antes de hacer más.
7. **Nada de títulos de explicador** («cómo…», «qué es…», «por qué se humedece…») como portada. Se pueden usar adentro, no afuera.
8. **Noticias:** el gancho es lo que le cambia **al público** (su plata, su obra), no la noticia. Si el tema es una desgracia (emergencia, víctimas), no se usa de gancho de venta.
9. **Honestidad:** el gancho promete solo lo que el contenido cumple y no inventa cifras (regla C). Una portada engañosa baja la retención y quema la cuenta.
10. **Una palabra clave por pieza**, la misma que dice y muestra el video (atribución).

## 4. Banco de formas de gancho (para probar, no para copiar)
| Forma | Ejemplo de 321 / Byron |
|---|---|
| El error que ya cometiste | «Medí el baño después de firmar. Mala idea.» |
| La escena de la vida diaria | «Faltan tres metros y no voy a llegar» |
| Plata en juego | «¿Cobras lo justo por tu obra?» · «$600 que te protegen el precio» (solo con la oferta vigente) |
| Identidad / creencia incómoda | «El miedo al cambio no te protege.» |
| Lo que nadie te dice del proceso | «Lo que el maestro no te cuenta del cemento mojado» |
| Antes/después con número real | solo con dato 321 comprobado |
| Contradicción | «La ayuda llegó en avión, no en barco. ¿Por qué?» |

## 5. Cómo se mide (nada se declara ganador sin datos)
- **Experimento:** de cada 10 piezas, 3 llevan una variante de gancho distinta sobre el mismo tema (A: situación/conflicto, B: pregunta de plata, C: estilo actual). Se anota en `parametros` o en la bitácora la forma usada.
- **Métricas por pieza:** alcance ÷ mediana de la cuenta (×), compartidos ÷ alcance, guardados ÷ alcance, comentarios con la palabra clave, **leads con `pieza_codigo`** (lo que de verdad importa).
- **Cuándo concluir:** una forma de gancho necesita **≥10 piezas** en el mismo formato; antes es lectura baja, no regla. Con menos, se sigue probando.
- **Revisión:** a los 14 días, con `copiloto-ganchos.mjs` y Marketing → Resultados «Qué piezas traen clientes».

## 6. Solicitudes a otras áreas (no se tocan sus archivos)
| Para | Qué se necesita |
|---|---|
| Sesión de reels / portadas (`portadas.py`, estilos) | Que el título de portada cumpla las reglas 1–4 y 7; que avise si un título sale como «cómo…» o pasa de 8 palabras. |
| Fábrica de carruseles | Portadas de carrusel con tensión y lámina 2 con entrega (regla 6). |
| Noticias del día (`noticias-contenido.ts`) | El filtro de desgracias mira solo el título: una emergencia por lluvias pasó (Galápagos, 4-nov). Revisar también el resumen. |
