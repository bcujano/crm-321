-- 066 · Topes de gasto del Estudio de reels (Byron, 2026-10-23). Se ven y se cambian en Panel de Control → Automatizaciones.
-- tope_reel_usd: lo máximo que puede costar UN reel (estimado antes de crearlo). tope_mes_usd: gasto de IA (texto + voz) del mes en reels.
insert into automatizaciones (clave, nombre, descripcion, activa, config) values
  ('estudio_reels', 'Estudio de reels: topes de gasto', 'Antes de crear un reel se estima su costo; si pasa el tope por reel o el del mes, no se crea. Cambia los topes en «límites».', true, '{"tope_reel_usd": 2, "tope_mes_usd": 50}')
on conflict (clave) do nothing;
