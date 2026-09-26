# 01 · Arquitectura

## Vista general

```
                        ┌──────────────────────────── Meta ────────────────────────────┐
  Cliente comenta o     │  Página FB "321 Negocios Inmobiliario"  +  IG @tresdosuno.inmo │
  escribe un DM   ───►  │  App "321 inmo bot redes sociales" (webhooks page + instagram) │
                        └───────────────────────────────┬──────────────────────────────┘
                                                        │ POST (al instante)
                                                        ▼
┌─────────────────────────────── Railway · proyecto "321" ────────────────────────────────┐
│                                                                                          │
│  n8n (Primary + Worker + Postgres + Redis)                                               │
│  ├── 321 INMO - Webhooks Redes     ◄── /webhook/meta-social                              │
│  │     Normalizar → Contexto del post → IA (OpenAI) → Responder en Meta                  │
│  │     + Chequeo diario 9:00 (token vivo + eventos en últimas 72 h)                      │
│  ├── 321 INMO - Alertas de Error   ──► correo a brncjn@gmail.com                         │
│  ├── 321 Post Pro - Publicar Programadas                                                 │
│  └── iAgente 321 INMO V2 (WhatsApp) ◄── /webhook/chatwoot-inmobiliaria ◄── Chatwoot      │
│                                                                                          │
│  Chatwoot (Chatwoot + Postgres-Kb8O + Valkey)   — bandeja de WhatsApp                    │
│  postpro-321                                    — generador de contenido (este repo)     │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

## Flujo de un evento (comentario o DM)

1. **Meta envía el evento** a `https://primary-production-ed243.up.railway.app/webhook/meta-social`. n8n responde 200 de inmediato, que es lo que Meta exige.
2. **Normalizar Eventos** convierte los cuatro formatos de Meta en uno solo: `FB_CMT`, `IG_CMT`, `FB_DM`, `IG_DM`. Descarta:
   - comentarios y mensajes de la propia página o cuenta,
   - respuestas dentro de hilos (solo se responden comentarios de primer nivel),
   - eventos repetidos (Meta a veces reintenta; se guardan los últimos 3.000 ids),
   - DMs de personas a las que Byron les escribió a mano en las últimas 12 horas.
3. **Contexto Publicación**: si es un comentario, lee el texto del post o el caption, para que la IA use datos reales (precio, zona).
4. **Armar Prompt IA** + **Generar Respuesta OpenAI** (`gpt-4o-mini`): máximo 280 caracteres en comentarios y 500 en DMs. Si la IA considera el mensaje spam, responde `IGNORAR` y no se envía nada.
5. **Enviar Respuesta a Meta**: responde el comentario o el DM.
6. Si OpenAI o Meta fallan, se reintenta 3 veces. Si sigue fallando, la ejecución termina en error y se dispara **321 INMO - Alertas de Error**.

## Pausa por intervención humana

Cuando Byron responde un DM a mano (desde Instagram, Messenger o Business Suite), Meta envía un "eco" del mensaje. El workflow distingue los ecos del bot de los humanos con tres señales: el `app_id` del mensaje, un envío del bot en los últimos 90 segundos, y un texto idéntico al último enviado por el bot. Si el eco es humano, el bot deja de responder a esa persona durante 12 horas.

## Decisiones de diseño

### D1 · Webhooks en vez de polling (2026-09-19)
**Antes:** un workflow consultaba a Meta cada minuto, revisando unas 90 publicaciones y sus comentarios: más de 130.000 llamadas al día, casi siempre sin nada nuevo. Tardaba entre 30 y 300 segundos, las ejecuciones se solapaban (riesgo de responder dos veces) y 1 de cada 6 terminaba en timeout.
**Ahora:** Meta avisa solo cuando hay actividad. Respuesta instantánea, cero solapamiento, cero timeouts, y permite atender DMs de Instagram, que el polling no cubría.
**Costo:** $0 adicional. Baja el consumo de CPU del Worker de n8n en Railway.

### D2 · n8n como orquestador, no código propio (2026-09-19)
En abril de 2026 se escribió un bot equivalente en Python para Railway, pero nunca llegó a desplegarse. n8n ya estaba pagado y funcionando, se puede modificar sin desplegar código y tiene historial de ejecuciones. El código Python quedó en `legacy/bot-python-polling/` como referencia.

### D3 · Token de página que no caduca (2026-09-19)
El bot anterior renovaba un token de usuario en cada ejecución. Ahora se usa directamente un **token de página**, derivado de un token de usuario de larga duración, que según Meta no caduca. Vive en la credencial de n8n `Meta Graph 321 INMO`. Sigue pudiendo invalidarse si Byron cambia su contraseña de Facebook, quita permisos a la app o deja de ser admin de la página. El chequeo diario lo detecta.

### D4 · Alertas por Gmail (2026-09-19)
Se eligió el correo porque es gratis y la credencial de Gmail ya existía. Tiene un freno de máximo 1 correo cada 30 minutos por workflow, para no saturar la bandeja si hay una falla repetida.

## Límites conocidos

- **Ventana de 24 h de Meta:** solo se puede responder un DM dentro de las 24 horas siguientes al último mensaje del cliente. El bot responde al instante, así que no le afecta, pero una respuesta manual tardía sí puede quedar bloqueada.
- **Estado compartido:** la deduplicación y la pausa humana usan el *static data* de n8n. Si llegan dos eventos exactamente al mismo tiempo, el último en terminar puede sobrescribir al otro. Es poco probable con el volumen actual.
- **Sin validar la firma de Meta** (`X-Hub-Signature-256`). Ver [05-riesgos-y-pendientes.md](05-riesgos-y-pendientes.md).

## Marketing iA (Fases 1 a 3)

```
CRM · /marketing-ia
 ├─ Estrategia ──── Plan del mes · Competencia · Informe      (Fase 3, director.py)
 ├─ Contenido IA ── Calendario · Por aprobar · Programaciones (Fases 1-2, motor.py)
 ├─ Estudio manual  Crear · Historial · Alertas               (antes "321 Post Pro")
 └─ Publicidad ──── Campañas Meta Ads                         (antes "321 AdsBoom")
         │ Supabase: publicaciones_programadas (cola única), contenido_reglas, marketing_*
         ▼
Motor en Railway (postpro-321, /api/motor/*)  ◄── n8n: Motor cada 10 min · Director lunes 8:00 y día 24 9:00
 ├─ produce: fotos reales del CRM → Pillow · renders nano_banana_pro · Soul Byron 2.0 · video Kling→Veo→Seedance · UGC Marketing Studio (avatar Byron 2.0)
 └─ director: Business Discovery (métricas propias y de competencia) · búsqueda web (tendencias) · gpt-4.1 (Plan del Mes)
         ▼
Publicador (ya existía): n8n cada 2 min → CRM /api/post-pro/schedule → Graph API (post, carrusel, reel, historia)
```

### D5 · Una sola cola de publicación (2026-09-19)
El contenido manual, el de IA y el del Plan del Mes van a `publicaciones_programadas`. Estados: `por_generar → generando → por_aprobar → pendiente → publicando → publicado`, además de `error_generacion`, `error` y `cancelado`. El publicador solo toma los `pendiente`.

### D6 · Motor asíncrono (2026-09-19)
Un UGC tarda de 4 a 5 minutos. `/api/motor/procesar` arranca la corrida en segundo plano y responde al instante; los errores definitivos de la corrida anterior viajan en `anterior` y n8n los convierte en alerta.

### D7 · Personaje fijo (2026-09-19)
Por orden de Byron, el motor nunca elige ni crea personajes. Usa IDs fijos: Soul `Byron 2.0` y avatar `Byron 2.0`. Si no existen, lanza `ErrorConfiguracion`, que es definitivo y dispara una alerta.

### D8 · Competencia por API oficial (2026-09-19)
Las métricas de la competencia se leen con Business Discovery de Meta (datos públicos de cuentas de empresa o creador), no con scraping, para no arriesgar la cuenta de Instagram.
