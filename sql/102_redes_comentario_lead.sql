-- 102 · redes comentario lead
-- Qué hace y por qué: interruptor «Redes: comentario con palabra clave → lead» del Panel de Control (Byron, 2026-11-03: «llevar a esa
-- persona hasta convertirla en lead en el CRM sin perderla»). Queda APAGADO; Byron lo enciende.
-- Encendido, cada comentario con la palabra clave de una pieza (Instagram y también Facebook) termina con respuesta pública, mensaje
-- privado con lo prometido y un enlace personal a WhatsApp, y un lead creado o actualizado con su origen (pieza y palabra). Si algo
-- falla, avisa a Byron. Cuando esa persona escribe por WhatsApp, el lead de la red se completa con su teléfono (no se duplica).

insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('redes_lead', 'Redes: comentario con palabra clave → lead', 'Cada comentario con la palabra clave de una pieza (Instagram y Facebook) recibe respuesta pública y mensaje privado con lo prometido, y queda como lead en el CRM con su pieza y su palabra. Cuando esa persona escribe por WhatsApp, su lead se completa con el teléfono. Si algo falla, avisa a Byron.', false, '{}')
on conflict (clave) do nothing;

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
