# 24 · Qué poner como recurso en cada botón (2026-10-20)

Cada botón de una plantilla tiene sus recursos (uno o varios, en orden). Se cargan en **Seguimientos → Recursos de los botones**.

## Cuándo actúa el recurso y cuándo el agente
- **Toca un botón** → el sistema envía solo, al instante y en nativo (nota de voz real, foto con vista previa, video, PDF), los recursos de ESE botón, en orden.
- **Escribe o habla él** (cualquier mensaje que no sea un botón) → atiende el agente o una persona; los seguimientos automáticos se pausan 3 días.
- **Después de los recursos continúa el agente.** Ve la plantilla recibida, el botón tocado y qué dice cada recurso: queda una nota privada en Chatwoot, una actividad en el lead y, si n8n manda el teléfono a `/api/agente/contexto`, el `historial_seguimiento` en texto.
- «Ahora no / Más adelante / Aún no» pausan 45 días; «Ya no lo haré», 90 días; «Ya no me interesa / No más mensajes» dan de baja. Esos botones solo llevan un texto amable.
- Un botón sin recursos no envía nada: la conversación sigue con el agente.

## Por plantilla

### ¿Lo dejamos en pausa? · `crm321_reactiva_proyecto_pendiente`
Objetivo: Reabrir la conversación con quien se enfrió, sin presión.

- **Sigue en pie** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Lo pausé** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._
- **Ya no lo haré** (texto): Un texto empático, sin insistir: «Gracias por contármelo, a veces los planes cambian. Si algún día lo retomas, aquí estoy.» _El sistema lo deja descansar 90 días y luego sigue la nutrición (no se le suelta)._

### Lo que cuesta esperar · `crm321_reactiva_costo_de_esperar`
Objetivo: Reactivar mostrando que esperar también tiene costo.

- **Sí, quiero verlo** (mixto): Dos o tres fotos reales del caso o proyecto (las mejores primero) y, si tienes, un video de 15 a 30 s del recorrido. Cierra con un texto: «Este es el más parecido a lo tuyo. ¿Qué te gustaría que se parezca?».
- **Más adelante** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### ¿Cierro tu caso? · `crm321_reactiva_ultimo_aviso`
Objetivo: Cerrar el ciclo con una salida digna que suele provocar respuesta.

- **Retomemos** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### Un proyecto parecido al tuyo · `crm321_contacto_d1_proyecto_similar`
Objetivo: Pasar de la charla a algo visual y concreto.

- **Sí, muéstramelo** (mixto): Dos o tres fotos reales del caso o proyecto (las mejores primero) y, si tienes, un video de 15 a 30 s del recorrido. Cierra con un texto: «Este es el más parecido a lo tuyo. ¿Qué te gustaría que se parezca?».
- **Prefiero una llamada** (texto): Un texto con tu disponibilidad real y cómo reservar (enlace de agenda o dos horarios concretos). Opcional: un audio de 15 s confirmando que tú mismo la tendrás.

### Los errores que más cuestan · `crm321_contacto_d3_errores_comunes`
Objetivo: Posicionar a Byron como quien sabe y regalar valor.

- **Envíamela** (documento): El documento que prometió la plantilla (PDF de una o dos páginas) y un texto de una línea: «Aquí lo tienes. Cuando lo leas, ¿qué fue lo que más te llamó la atención?».
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### Una pregunta rápida · `crm321_contacto_d7_pregunta_abierta`
Objetivo: Descubrir la duda que frena (y segmentar con un toque).

- **Presupuesto** (audio): Un audio de 20 a 40 s que responda justo esa duda («Presupuesto») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **Terreno o permisos** (audio): Un audio de 20 a 40 s que responda justo esa duda («Terreno o permisos») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **Tiempos o diseño** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### Un caso real, con fotos · `crm321_contacto_d14_caso_real`
Objetivo: Bajar el riesgo percibido con un caso real.

- **Sí, quiero verlo** (mixto): Dos o tres fotos reales del caso o proyecto (las mejores primero) y, si tienes, un video de 15 a 30 s del recorrido. Cierra con un texto: «Este es el más parecido a lo tuyo. ¿Qué te gustaría que se parezca?».
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### Antes de cerrar tu caso · `crm321_contacto_d30_oferta_de_valor`
Objetivo: Último intento del mes con una oferta concreta de ayuda.

- **Reservar videollamada** (texto): Un texto con tu disponibilidad real y cómo reservar (enlace de agenda o dos horarios concretos). Opcional: un audio de 15 s confirmando que tú mismo la tendrás.
- **Más adelante** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### Tu propuesta de 321 · `crm321_cotiza_d1_revisaste`
Objetivo: Confirmar que la propuesta llegó y se entendió.

- **Ya la revisé** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Tengo dudas** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)
- **Aún no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### ¿Qué pesa más en tu decisión? · `crm321_cotiza_d3_duda_principal`
Objetivo: Descubrir la objeción principal (precio, tiempos o alcance).

- **El precio** (audio): Un audio de 20 a 40 s que responda justo esa duda («El precio») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **Los tiempos** (audio): Un audio de 20 a 40 s que responda justo esa duda («Los tiempos») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **El diseño o alcance** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### Compara qué incluye, no solo el precio · `crm321_cotiza_d5_valor_no_precio`
Objetivo: Mover la comparación del precio al valor, sin atacar a nadie.

- **Te la envío** (documento): El documento que prometió la plantilla (PDF de una o dos páginas) y un texto de una línea: «Aquí lo tienes. Cuando lo leas, ¿qué fue lo que más te llamó la atención?».
- **Sigo con ustedes** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.

### 20 minutos para decidir con claridad · `crm321_cotiza_d10_videollamada`
Objetivo: Llevar la decisión a una conversación en vivo.

- **Hoy o mañana** (texto): Un texto con tu disponibilidad real y cómo reservar (enlace de agenda o dos horarios concretos). Opcional: un audio de 15 s confirmando que tú mismo la tendrás.
- **Esta semana** (texto): Un texto con tu disponibilidad real y cómo reservar (enlace de agenda o dos horarios concretos). Opcional: un audio de 15 s confirmando que tú mismo la tendrás.
- **Prefiero chat** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### Un proyecto como el tuyo, terminado · `crm321_cotiza_d15_obra_terminada`
Objetivo: Cerrar el seguimiento con una imagen del resultado.

- **Quiero verlas** (mixto): Dos o tres fotos reales del caso o proyecto (las mejores primero) y, si tienes, un video de 15 a 30 s del recorrido. Cierra con un texto: «Este es el más parecido a lo tuyo. ¿Qué te gustaría que se parezca?».
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### Una idea para tu proyecto · `crm321_video_d2_idea_para_ti`
Objetivo: Mantener vivo el proyecto con una aportación personalizada.

- **Cuéntame** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Mantener vivo el proyecto con una aportación personalizada. Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **Más tarde** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### Lo que no se dice en la llamada · `crm321_video_d5_que_te_frena`
Objetivo: Sacar a la luz la objeción que quedó sin decir.

- **El presupuesto** (audio): Un audio de 20 a 40 s que responda justo esa duda («El presupuesto») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **El plazo** (audio): Un audio de 20 a 40 s que responda justo esa duda («El plazo») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **Otra cosa** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### Así avanza una obra real · `crm321_video_d8_avance_de_obra`
Objetivo: Dar confianza mostrando el proceso real.

- **Sí, envíalas** (documento): El documento que prometió la plantilla (PDF de una o dos páginas) y un texto de una línea: «Aquí lo tienes. Cuando lo leas, ¿qué fue lo que más te llamó la atención?».
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### ¿En qué punto estás? · `crm321_video_d12_en_que_punto`
Objetivo: Medir la temperatura de la decisión y actuar según el botón.

- **Listo para avanzar** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Tengo una duda** (audio): Un audio corto (20 a 40 s) que responda a lo que este botón promete y cierre con una pregunta fácil.
- **Necesito más tiempo** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### No eres la primera persona con esta duda · `crm321_video_d18_misma_duda`
Objetivo: Desactivar la duda con un caso donde otra persona la tuvo.

- **Cuéntamelo** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Desactivar la duda con un caso donde otra persona la tuvo. Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### Hablemos tú y yo · `crm321_video_d25_byron_directo`
Objetivo: Pasar de lo automático a lo humano en el momento clave.

- **Llámame** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Pasar de lo automático a lo humano en el momento clave. Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **Mejor un audio** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Pasar de lo automático a lo humano en el momento clave. Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **Por chat** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### Tu caso sigue guardado · `crm321_video_d50_caso_guardado`
Objetivo: Reactivar sin empezar de cero.

- **Reactivemos** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Ya no por ahora** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### Para orientarte bien · `crm321_nuevo_d1_primer_paso`
Objetivo: Entender en qué punto está quien aún no ha conversado.

- **Ya tengo terreno** (audio): Un audio de 20 a 40 s que responda justo esa duda («Ya tengo terreno») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **Busco terreno** (audio): Un audio de 20 a 40 s que responda justo esa duda («Busco terreno») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **Solo estoy cotizando** (audio): Un audio de 20 a 40 s que responda justo esa duda («Solo estoy cotizando») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.

### Antes de decidir, mira esto · `crm321_nuevo_d3_guia_util`
Objetivo: Dar valor antes de pedir nada.

- **Sí, envíamela** (documento): El documento que prometió la plantilla (PDF de una o dos páginas) y un texto de una línea: «Aquí lo tienes. Cuando lo leas, ¿qué fue lo que más te llamó la atención?».
- **Más adelante** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### ¿Sería una mala idea? · `crm321_nuevo_d7_pregunta_no`
Objetivo: Bajar la defensa con una pregunta que se contesta con «no».

- **Cuéntame** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Bajar la defensa con una pregunta que se contesta con «no». Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### Un audio de menos de un minuto · `crm321_nuevo_d14_audio_corto`
Objetivo: Abrir la ventana de 24 h con una puerta de voz.

- **Escuchar audio** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Abrir la ventana de 24 h con una puerta de voz. Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **Prefiero texto** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### El siguiente paso · `crm321_calificado_d2_siguiente_paso`
Objetivo: Llevar a una llamada corta.

- **Esta semana** (texto): Un texto con tu disponibilidad real y cómo reservar (enlace de agenda o dos horarios concretos). Opcional: un audio de 15 s confirmando que tú mismo la tendrás.
- **La próxima semana** (texto): Un texto con tu disponibilidad real y cómo reservar (enlace de agenda o dos horarios concretos). Opcional: un audio de 15 s confirmando que tú mismo la tendrás.
- **Prefiero escribir** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### Esperar también cuesta · `crm321_calificado_d6_costo_de_esperar`
Objetivo: Mostrar que esperar no es neutro, sin presionar.

- **Muéstrame** (mixto): Dos o tres fotos reales del caso o proyecto (las mejores primero) y, si tienes, un video de 15 a 30 s del recorrido. Cierra con un texto: «Este es el más parecido a lo tuyo. ¿Qué te gustaría que se parezca?».
- **Aún no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._

### La duda que más escuchamos · `crm321_calificado_d12_duda_comun`
Objetivo: Responder la objeción antes de que se diga.

- **Cuéntame** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Responder la objeción antes de que se diga. Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **Tengo otra duda** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### Un mensaje de voz para ti · `crm321_calificado_d20_mensaje_de_voz`
Objetivo: Generar confianza con la voz.

- **Mándalo** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Generar confianza con la voz. Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **Prefiero escribir** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### ¿Qué te falta para decidir? · `crm321_negociacion_d1_que_falta`
Objetivo: Descubrir la objeción real.

- **El precio** (audio): Un audio de 20 a 40 s que responda justo esa duda («El precio») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **Los tiempos** (audio): Un audio de 20 a 40 s que responda justo esa duda («Los tiempos») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **La confianza** (audio): Un audio de 20 a 40 s que responda justo esa duda («La confianza») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.

### Resumen de lo acordado · `crm321_negociacion_d4_resumen_valor`
Objetivo: Resumir lo acordado y provocar un «eso es».

- **Todo bien** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Quiero ajustar algo** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)

### Dejémoslo listo · `crm321_negociacion_d9_cerrar_paso`
Objetivo: Pedir la decisión con un paso concreto.

- **Sí, avancemos** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Tengo una duda** (audio): Un audio corto (20 a 40 s) que responda a lo que este botón promete y cierre con una pregunta fácil.

### Sin presión, con claridad · `crm321_negociacion_d16_sin_presion`
Objetivo: Resolver el estancamiento con claridad.

- **Lo revisamos hoy** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Más adelante** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._
- **Ya no me interesa** (texto): Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta. _El sistema lo da de baja solo: no vuelve a recibir seguimientos._

### ¿Cómo va todo? · `crm321_nutre_pulso_del_proyecto`
Objetivo: Mantener el vínculo sin vender.

- **Sigue en pie** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Cambió algo** (ninguno): No pongas recurso: esta persona quiere conversar. Deja el botón vacío y lo atiende el agente con todo el contexto. (Si quieres, un texto corto: «Claro, cuéntame por aquí».)
- **No más mensajes** (texto): Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta. _El sistema lo da de baja solo: no vuelve a recibir seguimientos._

### El mercado se movió · `crm321_nutre_mercado_al_dia`
Objetivo: Aportar datos reales del mercado.

- **Sí, la quiero** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._
- **No más mensajes** (texto): Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta. _El sistema lo da de baja solo: no vuelve a recibir seguimientos._

### Una pregunta rápida · `crm321_nutre_pregunta_abierta`
Objetivo: Descubrir el bloqueo actual.

- **El presupuesto** (audio): Un audio de 20 a 40 s que responda justo esa duda («El presupuesto») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **El terreno** (audio): Un audio de 20 a 40 s que responda justo esa duda («El terreno») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.
- **Los trámites** (audio): Un audio de 20 a 40 s que responda justo esa duda («Los trámites») con un hecho concreto y honesto, sin exagerar. Puedes sumar una foto o un PDF de respaldo. Cierra preguntando cómo lo ve para que el agente siga.

### Una idea para tu proyecto · `crm321_nutre_idea_para_ti`
Objetivo: Despertar curiosidad con una idea útil.

- **Cuéntame** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Despertar curiosidad con una idea útil. Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._
- **No más mensajes** (texto): Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta. _El sistema lo da de baja solo: no vuelve a recibir seguimientos._

### El audio de este mes · `crm321_nutre_audio_del_mes`
Objetivo: Mantener presencia con voz.

- **Envíalo** (audio): Un audio tuyo de 30 a 60 s, natural y sin guion leído. Objetivo de esta plantilla: Mantener presencia con voz. Estructura: saludo con su nombre → la idea que prometió la plantilla → un dato útil → cierra con UNA pregunta fácil para que responda. Agrega una foto o un PDF de apoyo si ayuda.
- **No más mensajes** (texto): Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta. _El sistema lo da de baja solo: no vuelve a recibir seguimientos._

### Un caso real · `crm321_nutre_caso_real`
Objetivo: Mostrar prueba real.

- **Quiero verlo** (mixto): Dos o tres fotos reales del caso o proyecto (las mejores primero) y, si tienes, un video de 15 a 30 s del recorrido. Cierra con un texto: «Este es el más parecido a lo tuyo. ¿Qué te gustaría que se parezca?».
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._
- **No más mensajes** (texto): Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta. _El sistema lo da de baja solo: no vuelve a recibir seguimientos._

### Cómo financiarlo · `crm321_nutre_financiamiento`
Objetivo: Atacar la barrera del dinero.

- **Sí, veamos** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Ahora no** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._
- **No más mensajes** (texto): Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta. _El sistema lo da de baja solo: no vuelve a recibir seguimientos._

### Aquí sigo · `crm321_nutre_aqui_sigo`
Objetivo: Recordar que la puerta sigue abierta.

- **Retomemos** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **No más mensajes** (texto): Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta. _El sistema lo da de baja solo: no vuelve a recibir seguimientos._

### Seguimos contigo · `crm321_general_retomar`
Objetivo: Plantilla de respaldo para cualquier paso o secuencia nueva.

- **Retomemos** (audio): Un audio personal corto (15 a 25 s): agradeces que haya respondido, dices el siguiente paso en una frase y haces UNA pregunta para continuar. Sin vender de más.
- **Más adelante** (texto): Un texto breve que respete su ritmo: «Perfecto, sin presión. Te escribo más adelante con algo útil. Si antes quieres retomar, escríbeme por aquí.» _El sistema pausa los seguimientos 45 días._
- **Ya no me interesa** (texto): Solo un texto breve y cálido: «Entendido, no te escribiré más. Gracias por tu tiempo; si algún día lo retomas, aquí estoy.» Sin audio ni oferta. _El sistema lo da de baja solo: no vuelve a recibir seguimientos._
