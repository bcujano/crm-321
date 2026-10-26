# Estilos de reel: varios formatos sin perder calidad (2026-10-26)

Pedido de Byron: «hoy quiero un reel del estilo del último, mañana uno estilo Metro de México, el lunes uno tipo
speedy… sin mezclarlos y sin romper la calidad de ahora».

## Cómo funciona
Un **estilo** es una carpeta cerrada en `postpro-321/estudio_base/estilos/<id>/` con dos cosas:
1. **`ESTILO.md`**, el manual: la idea, la composición en píxeles, la paleta y la letra, el vocabulario de
   movimiento, el sonido y el método paso a paso.
2. **`ejemplo/`**, un reel completo **hecho a mano y aprobado por Byron**: el código fuente, el guion, el SPEC
   segundo por segundo y el generador.

En el panel (Marketing → Animaciones y Reels → **Estilo del reel**) Byron elige el estilo de cada reel. El agente
recibe **solo esa carpeta**: no ve los demás estilos, por eso no se mezclan. Copia el ejemplo como base y cambia
el tema, el objeto y el guion.

**La calidad no depende del agente, depende de las puertas.** Todo estilo pasa las mismas:
| Puerta | Cómo se mide | Exigencia |
|---|---|---|
| Un fotograma por segundo | `python -m motor.herramientas quietos --video …` | 0 segundos quietos (el sistema rechaza más de 1) |
| Código sano | `npx hyperframes check` | sin errores |
| Nada encimado ni cortado | hoja de fotogramas (`snapshot`) revisada | a ojo, cada segundo |
| Voz y sonido | voz con tiempos por palabra; mezcla | −14 LUFS; 321 dicho «tres dos uno» |

## Por qué así
- La prueba del 25-oct lo demostró: un agente con reglas generales («encargo completo» o «dirección libre») sale
  flojo (36–75 % de segundos quietos). Con un reel aprobado como molde y la medida de quietos, la calidad se
  repite.
- Es lo mismo que hacen las cuentas de referencia: Daniel Brown repite su formato con otro color; speedy vende sus
  formatos como «packs» para Claude Code.

## Estilos
| id | Nombre | Referencia | Arte | Estado |
|---|---|---|---|---|
| `infografia-papel` | Infografía de papel | el reel del crédito (casa de bloques) | código | **Aprobado 26-oct** |
| `diorama-nocturno` | Diorama nocturno | Metro de la CDMX: un mundo plano visto de lado; la cámara viaja por él y baja bajo tierra | código | por aprobar (hecho 26-oct) |
| `presentador` | Presentador + pizarra | Homero / Finn y Jake: personaje abajo con poses, pizarra al centro, metáfora que vuelve | código + hoja de poses de una **mascota propia de 321** | por hacer |
| `interfaces` | Interfaces | Daniel Brown: lienzo fijo, terminal, tarjetas, sellos, CTA actuado | código | por hacer |
| `por-dentro` | Por dentro | speedy: un objeto se abre por dentro con acento dorado, mascota con poses | código + arte generado | por hacer |

## Cómo se suma un estilo (siempre igual)
1. Claude hace **a mano** un reel de ejemplo del estilo, con un tema real de 321, hasta pasar las cuatro puertas.
2. Byron lo ve y da su «dale».
3. Se escribe su `ESTILO.md` y su `portada.html` desde ese reel y se registra en la tabla única de estilos
   (`herramientas/sembrar_estilos.py` para los hechos a mano; los creados desde el panel se registran solos).
4. Prueba: el agente hace un tema nuevo en ese estilo y tiene que pasar las mismas puertas.

## Reglas de contenido que valen para todos
- 321 se escribe «321» y se dice «tres dos uno».
- Cifras: solo las del encargo o un único ejemplo marcado «EJEMPLO ILUSTRATIVO». Nunca tasas ni cuotas inventadas.
- Personajes con derechos de autor (Simpson, Hora de Aventura, Disney…): nunca. Mascota propia sí.
- Nada sale a Meta ni a clientes sin el «dale» de Byron: el reel queda «por aprobar».

## Actualización 2026-10-26 (tarde) — decisiones de Byron
- **Nombres por estilo visual**, nunca por la marca: «Infografía de papel», «Diorama nocturno»…
- **La ley: 0 segundos quietos.** El sistema rechaza el reel con un solo segundo quieto.
- **Tabla única de estilos:** `estudio_biblioteca` (tipo «estilo», `contenido.kit = "reel"`), con el kit en Storage
  (`estudio/estilos/<id>/kit.zip`), su reel de ejemplo y su portada. El panel solo ofrece los «aprobado».
- **Crear un estilo desde un reel** (panel → Estilo del reel → «Crear un estilo nuevo desde un reel»): se sube el reel, la PC de
  Byron (Claude Code, plan Max, `motor/estilos.py`) lo analiza cuadro a cuadro, escribe `ESTILO.md` + `portada.html` + un reel de
  ejemplo de 321 con 0 segundos quietos, y lo deja «por aprobar». Byron aprueba o pide «Rehacer».
- **Portadas desde cero:** cada estilo trae `portada.html` (su propio dibujo). Cada reel sale con dos portadas: la del estilo y la
  de una foto de Byron (Biblioteca, etiqueta `foto-byron`, traídas de su Drive). Byron elige en la lista de reels y la elegida se
  publica como `cover_url` del reel (`/api/post-pro/schedule`).