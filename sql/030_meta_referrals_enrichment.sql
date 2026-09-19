-- 030_meta_referrals_enrichment.sql
-- Agrega análisis visual del anuncio y servicio inferido al referral.
-- Ambos se llenan en el workflow "Meta Referral Capture" usando OpenAI Vision.

ALTER TABLE meta_referrals
  ADD COLUMN IF NOT EXISTS ad_image_analysis  jsonb,
  ADD COLUMN IF NOT EXISTS service_type_inferred text;

COMMENT ON COLUMN meta_referrals.ad_image_analysis IS
  'Análisis del creativo del anuncio por GPT-4o Vision: producto, precios, CTA, estilo.';

COMMENT ON COLUMN meta_referrals.service_type_inferred IS
  'service_type del CRM inferido a partir del referral (cargotectura, corretaje_venta, etc.). Usado para pre-llenar el lead.';
