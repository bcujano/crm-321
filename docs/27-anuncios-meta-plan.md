# Anuncios de Meta a WhatsApp · plan y conocimiento (2026-10-22)

> Estado: **PLAN APROBADO POR BYRON, NADA CREADO EN META.** Regla vigente: nada sale a Meta sin que Byron vea los textos y diga «dale» (HANDOFF §0.12).
> Cada dato dice su origen: **[Meta]** = documentación o ingeniería de Meta · **[3ros]** = blogs y guías, no verificado por Meta · **[razonamiento]** = conclusión nuestra · **[medido]** = dato real de 321.

## 1. Objetivo
Mensajes a WhatsApp (Click-to-WhatsApp). Volumen alto de entrada al embudo, filtrado desde el creativo y el copy; el agente califica; a Byron solo llegan reuniones **para cerrar un acuerdo**, no para explicar.

## 2. Las 5 ofertas (en orden de dinero más rápido) [razonamiento, Byron lo valida con sus márgenes]
1. **Split** (nombre del servicio, decidido por Byron): convertir departamentos grandes en suites más pequeñas. Quito.
2. **Administración de unidades Airbnb** en Quito.
3. **Cabinas container.** Quito.
4. **Aporte de terreno** para desarrollo inmobiliario. Quito.
5. **Proyectos turísticos con containers** (paraderos, mini hoteles, Airbnb, glampings) en zonas turísticas. Única oferta fuera de Quito.
Las dos últimas tienen ciclo largo y ticket alto: corren con lo mínimo desde el inicio.

## 3. Cómo funciona el algoritmo
- **[Meta] Andromeda** es la etapa de recuperación: reduce decenas de millones de anuncios a unos miles por persona; después ranking y subasta. Meta enfatiza la diversidad de anuncios. Fuente: https://engineering.fb.com/2024/12/02/production-engineering/meta-andromeda-advantage-automation-next-gen-personalized-ads-retrieval-engine/
- **[Meta] GEM** es el modelo base de ranking: aprende de secuencias largas de conducta entre Facebook, Instagram y mensajería, y se entrena de forma continua. Fuente: https://engineering.fb.com/2025/11/10/ml-applications/metas-generative-ads-model-gem-the-central-brain-accelerating-ads-recommendation-ai-innovation/
- **[3ros]** Meta agruparía anuncios muy parecidos bajo un mismo «Entity ID» (compiten como uno). No está documentado. Los umbrales de similitud que circulan (40 % / 60 %) se contradicen. Revisar la columna «Creative Similarity» en Ads Manager.
- **[razonamiento]** Si el creativo y el copy deciden a quién llega, el filtro debe vivir ahí. Conceptos distintos, no variaciones de la misma foto.

## 4. Presupuesto y aprendizaje
- Byron: $2 al día por conjunto, $5–6 en total → 2 o 3 conjuntos activos a la vez.
- **[3ros]** ~50 eventos por conjunto en 7 días para salir del aprendizaje; fragmentar ralentiza. Con $2/día (= $14 en 7 días) solo se llega si la conversación cuesta < $0,28. **No sabemos el costo real: se mide.**
- **Decisión [razonamiento]:** optimizar por conversaciones iniciadas (evento frecuente); la calidad la pone el creativo y el agente. No editar conjuntos en aprendizaje; cambios = anuncio nuevo.
- Rotar creativos cada 2–3 semanas [3ros].

## 5. Segmentación y categoría de vivienda
- **[Meta]** Las restricciones de vivienda aplican a empresas de EE. UU. o anuncios que alcancen EE. UU., Canadá o Europa. **Ecuador no aparece**; fuera de esas zonas se puede optar. Fuente: https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/special-ad-category
- **[CLAUDE.md]** Con `advantage_audience=1` la edad mínima máxima es 25. Para dueños de terreno o de departamentos (40+) usar segmentación original con edad, y que el creativo filtre.
- Por confirmar en pantalla: que la cuenta no imponga la categoría sola.

## 6. Viralidad [3ros, sin pesos oficiales]
- Señales más citadas en Reels: tiempo de visualización y que llegue al final, envíos por mensaje directo, luego guardados y repeticiones; «me gusta» pesa poco. Pasar el segundo 3 es el primer umbral.
- Marco de Jonah Berger (STEPPS): moneda social, disparadores, emoción, público, valor práctico, historias.
- **[razonamiento]** Viral aquí = que el dueño se lo **mande a otra persona** (hermano, socio, el que heredó contigo): «mándaselo a quien tiene ese departamento vacío / ese lote». No es llegar a todo Ecuador.
- **Prueba orgánica antes de pagar:** el motor de contenido prueba ganchos gratis; los que ganan pasan a anuncio. Revisar primero Marketing → Resultados (Instagram pieza por pieza) para ver qué se guardó o compartió.
- Formato con respaldo anecdótico: Byron hablando a cámara en el sitio, con prueba visual, gancho visual en 3 s.

## 7. Competencia en Ecuador [medido, Biblioteca de Anuncios, 2026-10-22, anuncios activos]
- «aporte de terreno…», «casa container / cabaña», «glamping contenedor…»: **0 anuncios**.
- «Airbnb administración departamento Quito»: 2 (Gomproc Inmobiliaria, InmoSmart).
- «vende tu terreno»: 118, casi todos agentes vendiendo propiedades concretas.
Lectura: poca competencia, y el mercado hay que educarlo en el propio creativo.

## 8. Medición desde WhatsApp [Meta]
- Conversions API para mensajería: `POST /{DATASET_ID}/events` con `action_source=business_messaging`, `messaging_channel=whatsapp`, `user_data.whatsapp_business_account_id` y `user_data.ctwa_clid` (viene en el `referral` del webhook del mensaje). Eventos: `QualifiedLead`, `LeadSubmitted`, `Purchase`, otros (no existe `Lead`). Meta **no deduplica**. Fuente: https://developers.facebook.com/docs/marketing-api/conversions-api/business-messaging
- **Límite:** la página solo confirma optimización por **compra**; no confirma que `QualifiedLead` sirva de objetivo. Hasta verificarlo, la calificación se mide en el CRM y se envía a Meta como señal.
- **Pendiente técnico:** guardar `ctwa_clid` por conversación (revisar Chatwoot/n8n/CRM) y mapear etapas → eventos.

## 9. Métricas (por oferta)
Costo por conversación · % que contesta la pregunta de filtro · % que califica · reuniones agendadas · **costo por reunión** · costo por acuerdo · frecuencia, CTR, hook rate, CPM · Creative Similarity.
Fórmula: costo por reunión = costo por conversación ÷ (% califica × % reunión). Se calcula con datos reales; ninguna cifra la inventa un modelo.

## 10. Simulación de presupuesto (hipótesis, NO predicción)
3 conjuntos × $2 = $6/día = $42/semana ≈ $180/mes. Conversaciones por semana = $42 ÷ costo por conversación:
| Costo por conversación | Conversaciones/semana |
|---|---|
| $0,50 | 84 |
| $1,00 | 42 |
| $2,00 | 21 |
Con calificación y reunión supuestas (p. ej. 15 % × 25 %) saldrían ~3 / 1,6 / 0,8 reuniones por semana; esos porcentajes son **supuestos** hasta tener datos. Regla de decisión: esperar el gasto de al menos 2–3 veces el costo de un acuerdo objetivo antes de pausar una oferta; escalar gradualmente (10–20 % cada 3–4 días) [3ros].

## 11. Cuentas verificadas (2026-10-22, solo lectura)
- Cuenta publicitaria elegida por Byron: **Le Paysage Properties `459024445362530`** (sin campañas en 90 días). Sin píxel propio (los de Meta CTWA no lo necesitan).
- Páginas de Facebook de esa cuenta: Le Paysage Properties `2165355790151010`, Tu Mapa Viajero `110952627435842`, **321 Negocios Inmobiliario `108060001396487`** (la correcta).
- **⚠️ BLOQUEO:** el Instagram **@tresdosuno.inmo `17841445688986577` NO está vinculado a esa cuenta publicitaria.** Solo aparecen @tumapaviajero y @soybyroncujano. Hay que asignarlo en el Business Manager (Configuración → Cuentas → Cuentas de Instagram → asignar a la cuenta publicitaria) antes de crear anuncios, para no publicar con la identidad equivocada.
- También por verificar: que el número de WhatsApp de ventas (+593 96 397 0078) esté vinculado a la página 321 Negocios Inmobiliario.
- Otras cuentas de la empresa figuran «UNSETTLED» (pago pendiente); Le Paysage está ACTIVE.

## 11b. Actualización 2026-10-22 (tarde)
- **Verificado:** @tresdosuno.inmo `17841445688986577` ya figura vinculado a Le Paysage (también lepaysage.properties, tumapaviajero y soybyroncujano). El bloqueo de §11 queda resuelto. WhatsApp: Byron confirma que está conectado a 321 (no verificable por API).
- **Objetivo de campaña decidido [razonamiento]:** **Interacción / mensajes** (`OUTCOME_ENGAGEMENT`, destino WhatsApp, optimización **conversaciones**), no Tráfico ni Clientes potenciales. Motivo: Tráfico optimiza clics al enlace, que no son conversaciones; Clientes potenciales con mensajes optimiza por un evento más raro y a $2/día no sale del aprendizaje. Interacción por conversaciones es el evento más frecuente = más volumen. El filtro lo hace el agente. Las guías de terceros se contradicen entre Interacción y Clientes potenciales: verificar en Ads Manager antes de crear.
- **Dispersión del presupuesto:** concentrar. Arranque con **3 conjuntos** (Split, administración Airbnb, cabinas container) a $2 al día; terreno y turismo entran después, o sustituyen al que peor costo por reunión tenga. Un solo conjunto por oferta, varios anuncios con conceptos distintos.
- **Pedido de Byron:** selector de cuenta publicitaria en todo el CRM → pendiente 1 en `12-pendientes.md` (no ejecutado).

## 12. Orden de ejecución
1. Byron vincula @tresdosuno.inmo y el WhatsApp a la cuenta/página (o confirma que ya está) → Claude re-verifica.
2. Claude presenta los textos y la estructura (campaña, conjuntos, públicos, preguntas de calificación) → Byron dice «dale».
3. Claude crea todo **en pausa** en Le Paysage; Byron sube los creativos que se le indiquen y activa.
4. Se mide semanalmente y se rota por la regla de §10.
Automatización con IA: OpenAI / Gemini / Claude con respaldo, a definir en el diseño (variaciones de copy y lectura de resultados), siempre con la regla C (ningún número lo escribe un modelo).
