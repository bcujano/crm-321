-- 127 · de qué anuncio llegó cada empresa (medición de la publicidad de aiuda. INMO)
-- Byron, 2026-12-11: «empecemos con la publicidad para este sistema en Meta Ads y ya empezar a generar dólares».
-- Guarda, al registrarse, de dónde vino cada empresa (utm_source, utm_campaign, utm_content, fbclid y las cookies del Pixel) para
-- mandar el evento de compra a Meta y para ver en Dirección → Planes cuánto dinero trae cada campaña. Se puede correr más de una vez.
alter table public.empresas add column if not exists atribucion jsonb;
