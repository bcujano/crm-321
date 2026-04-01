-- Migration 020: Add galeria (multi-image/video) column to properties
-- Replaces single fotos_url + video_url with a JSONB array of media items

ALTER TABLE public.properties
ADD COLUMN IF NOT EXISTS galeria jsonb DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.properties.galeria IS 'Array de fotos y videos: [{"url":"https://...","tipo":"foto|video","descripcion":"..."}]';

-- Migrate existing data if fotos_url or video_url have values
UPDATE public.properties
SET galeria = (
  CASE
    WHEN fotos_url IS NOT NULL AND video_url IS NOT NULL THEN
      jsonb_build_array(
        jsonb_build_object('url', fotos_url, 'tipo', 'foto'),
        jsonb_build_object('url', video_url, 'tipo', 'video')
      )
    WHEN fotos_url IS NOT NULL THEN
      jsonb_build_array(jsonb_build_object('url', fotos_url, 'tipo', 'foto'))
    WHEN video_url IS NOT NULL THEN
      jsonb_build_array(jsonb_build_object('url', video_url, 'tipo', 'video'))
    ELSE '[]'::jsonb
  END
)
WHERE fotos_url IS NOT NULL OR video_url IS NOT NULL;
