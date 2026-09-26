# 02 · Runbook de operación

Guía para operar el bot de redes sin depender de quien lo construyó. Cada procedimiento está escrito para seguirse paso a paso.

**Enlaces rápidos**
- n8n: https://primary-production-ed243.up.railway.app
- Bot: https://primary-production-ed243.up.railway.app/workflow/EchRf4POS9wM5jXn
- Alertas: https://primary-production-ed243.up.railway.app/workflow/8L1IHgJRh8LU7Mfj
- Railway: `railway open` desde la carpeta del repo, o el panel web del proyecto "321"
- App de Meta: https://developers.facebook.com/apps/934427546121953

---

## 1. Revisión rutinaria (semanal, 5 minutos)

1. Abre el bot en n8n → pestaña **Executions**.
2. Confirma que hay ejecuciones recientes y en verde. Las del *Chequeo Diario 9am* deben aparecer una por día.
3. Abre 2 o 3 ejecuciones al azar con respuesta enviada y lee el nodo **Preparar Envio** → campo `respuesta`. Pregúntate si esa respuesta la habría dado un buen asesor. Si no, ajusta el prompt (procedimiento 4.3).
4. Revisa el correo por si llegaron alertas `[ALERTA n8n]`.

---

## 2. Qué hacer cuando llega una alerta

El correo trae el workflow, el nodo que falló, el error y un enlace a la ejecución. Busca el caso en esta tabla:

| Error en el correo | Causa probable | Qué hacer |
|---|---|---|
| `No llegan eventos de Meta hace N horas` | La suscripción del webhook se cayó, la app se desactivó, o simplemente no hubo actividad | Procedimiento **3.1**. Si hubo actividad y no llegó, procedimiento **3.2** |
| `La pagina de Facebook ya no tiene la cuenta de Instagram vinculada` | Alguien desvinculó IG de la página | Revincular en Meta Business Suite → Configuración → Cuentas de Instagram |
| Nodo `Verificar Token Meta` o cualquier nodo Meta con **código 190** / `OAuthException` / `access token` | Token invalidado (cambio de contraseña de Facebook, permisos quitados, Byron dejó de ser admin) | Procedimiento **3.3** |
| Nodo `Enviar Respuesta a Meta` con **(#10)**, **(#551)**, `outside of allowed window` o `user unavailable` | El cliente bloqueó a la página, borró su comentario o pasaron más de 24 h | Si es un caso aislado, no hacer nada. Si se repite con muchos clientes, revisar permisos de la app |
| Nodo `Generar Respuesta OpenAI` con **401** | La clave de OpenAI es inválida o fue revocada | Actualizar la credencial `OpenAi account` en n8n con una clave nueva |
| Nodo `Generar Respuesta OpenAI` con **429** o `insufficient_quota` | Sin saldo en OpenAI o límite de uso alcanzado | Recargar saldo en platform.openai.com → Billing |
| Cualquier error repetido que no entiendas | — | Procedimiento **4.1** (volver al bot anterior) y revisar con calma |

> El correo indica cuántos fallos se silenciaron en los últimos 30 minutos. Un número alto significa que el problema es sistémico, no un caso aislado.

---

## 3. Procedimientos de diagnóstico y reparación

### 3.1 Verificar que el webhook responde
Desde cualquier terminal:
```bash
curl "https://primary-production-ed243.up.railway.app/webhook/meta-social?hub.mode=subscribe&hub.verify_token=inmo321-social-9f4c2a7e&hub.challenge=PRUEBA"
```
- Si responde `PRUEBA` → n8n y el workflow están bien. Pasa al procedimiento 3.2.
- Si responde un error o no responde → el workflow está apagado o n8n está caído. Revisa en n8n que el bot esté **Active** y en Railway que los servicios `Primary` y `Worker` estén en verde.

### 3.2 Verificar y restaurar la suscripción en Meta
1. Entra a https://developers.facebook.com/apps/934427546121953 → **Webhooks**.
2. Revisa que los objetos **Page** e **Instagram** tengan:
   - Callback URL: `https://primary-production-ed243.up.railway.app/webhook/meta-social`
   - Verify token: `inmo321-social-9f4c2a7e`
   - Campos Page: `feed`, `messages`, `messaging_postbacks`, `message_echoes`
   - Campos Instagram: `comments`, `messages`
3. Si falta algo, edítalo y guarda. Meta hará el apretón de manos contra n8n: el bot debe estar activo.
4. Revisa también que la página siga suscrita a la app: Configuración de la página → **Integraciones comerciales** (o Apps conectadas) → "321 inmo bot redes sociales" debe aparecer.

### 3.3 Regenerar el token de Meta
1. Entra al Graph API Explorer: https://developers.facebook.com/tools/explorer/
2. Arriba a la derecha, elige la app **321 inmo bot redes sociales**.
3. En *User or Page*, elige **Get User Access Token** y marca estos permisos: `pages_show_list`, `pages_messaging`, `pages_read_engagement`, `pages_manage_metadata`, `pages_read_user_content`, `pages_manage_posts`, `pages_manage_engagement`, `instagram_basic`, `instagram_manage_comments`, `instagram_manage_messages`.
4. Genera el token y acepta los permisos.
5. Conviértelo en uno de larga duración con el **Access Token Debugger** → botón *Extend Access Token*.
6. Con ese token, en el Explorer consulta `108060001396487?fields=access_token`. El `access_token` que devuelve es el **token de página**, que no caduca.
7. En n8n → Credentials → **Meta Graph 321 INMO** → en Value pon `Bearer ` (con espacio) seguido del token de página. Guarda.
8. Corre manualmente el nodo *Chequeo Diario 9am* del bot: debe terminar en verde.

> Nunca pegues el token en un nodo, en un chat ni en un archivo del repo. Solo en la credencial.

---

## 4. Cambios frecuentes

### 4.1 Volver al bot anterior (rollback de emergencia)
El bot viejo por polling sigue guardado en n8n, apagado. No depende de los webhooks.
1. En n8n, abre **321 INMO - Webhooks Redes** y desactívalo (toggle *Active* en off).
2. Abre **321 INMO - Bot Redes Sociales** (`5CujrBJuBkWOIXzx`) y actívalo.
3. Registra el cambio en [04-registro-cambios.md](04-registro-cambios.md).

⚠️ El bot viejo **no responde DMs de Instagram**, falla por timeout 1 de cada 6 veces y tiene claves pegadas en su código. Úsalo solo como puente mientras se arregla el nuevo.

Alternativa más fina: en el bot nuevo, menú **⋯ → Version history**, elige una versión anterior y publícala.

### 4.2 Pausar el bot por completo
Desactiva **321 INMO - Webhooks Redes**. Mientras esté apagado, Meta reintenta los eventos durante un tiempo y luego los descarta: esos mensajes **no** se responderán después. Avisa al equipo para que los atienda a mano.

### 4.3 Cambiar cómo responde la IA (prompt)
1. En el bot, abre el nodo **Armar Prompt IA**. El texto de `SP` es la personalidad y las reglas; `canalTxt` son las instrucciones por canal.
2. Haz el cambio.
3. **Prueba antes de publicar:** botón *Test workflow* con datos de ejemplo. Nunca pruebes con un comentario real de un cliente.
4. Publica.
5. Re-exporta el workflow a `n8n/workflows/321-inmo-webhooks-redes.json` y registra el cambio.

### 4.4 Cambiar la duración de la pausa humana
Nodo **Normalizar Eventos** → constante `PAUSA_HUMANO_MS` (hoy `12 * 60 * 60 * 1000`, es decir 12 horas).

### 4.5 Respaldar un workflow después de cambiarlo
1. En n8n, abre el workflow → menú **⋯ → Download**.
2. Reemplaza el archivo correspondiente en `n8n/workflows/`.
3. **Antes de hacer commit**, busca claves en el archivo: no debe contener `sk-`, `EAA`, ni ningún secreto. Las credenciales se exportan solo como `id` y `name`, lo cual es seguro.
4. Commit con un mensaje que explique el cambio.

### 4.6 Probar que el correo de alertas llega
En n8n, abre **321 INMO - Alertas de Error** → botón *Test workflow*. n8n usa datos de ejemplo del Error Trigger y envía un correo real a brncjn@gmail.com. Si no llega, revisa la credencial `Gmail account`: puede necesitar reconectarse.
