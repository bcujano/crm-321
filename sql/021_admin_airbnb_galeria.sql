-- Add galeria (multi-image/video) to propiedades_admin
-- Same structure as properties.galeria: [{"url":"https://...","tipo":"foto|video"}]
ALTER TABLE propiedades_admin
ADD COLUMN IF NOT EXISTS galeria jsonb DEFAULT '[]'::jsonb;

COMMENT ON COLUMN propiedades_admin.galeria IS 'Array de fotos y videos [{url, tipo, descripcion?}]';
