-- 085 · Precio de promoción en el catálogo + retratos y propiedades del borrador (doc 35 §35). Pegar en el SQL Editor de Supabase.
-- Byron, 2026-10-30: «precios de ebooks actuales, solo de promoción, es decir tachar el actual y cambiar: estándar 2.99, pro 5.99,
-- premium 8.99, reels 9.99». La promoción vale para todos y es lo que se cobra; se quita dejando el campo vacío (Mi página → Precios).
alter table public.catalogo_aiuda add column if not exists precio_promo numeric(10,2);
update public.catalogo_aiuda set precio_promo = 2.99 where codigo = 'EBOOK_N2';
update public.catalogo_aiuda set precio_promo = 5.99 where codigo = 'EBOOK_N3';
update public.catalogo_aiuda set precio_promo = 8.99 where codigo = 'EBOOK_N4';
update public.catalogo_aiuda set precio_promo = 9.99 where codigo = 'PACK_REELS_5';

-- Borrador (?borrador=1): otros retratos (collage y final) y propiedades del corredor, para que ninguna foto se repita.
update public.pagina_personal set contenido = jsonb_set(contenido, '{borrador,retratos}', $json$[
  { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-silla.webp", "pie": "Byron Cujano" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-oficina.webp", "pie": "En la oficina" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/retrato-calle.webp", "pie": "Quito" }
]$json$::jsonb)
where slug = 'byroncujano' and contenido ? 'borrador';
update public.pagina_personal set contenido = jsonb_set(contenido, '{borrador,propiedades}', $json$[
  { "url": "https://crm.321archlab.com/pagina/byroncujano/propiedad-edificio.webp", "pie": "Corretaje" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/propiedad-paysage.webp", "pie": "Corretaje" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/propiedad-esquina.webp", "pie": "Corretaje" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/propiedad-escalera.webp", "pie": "Corretaje" },
  { "url": "https://crm.321archlab.com/pagina/byroncujano/propiedad-torres.webp", "pie": "Corretaje" }
]$json$::jsonb)
where slug = 'byroncujano' and contenido ? 'borrador';
