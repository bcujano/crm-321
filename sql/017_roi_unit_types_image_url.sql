-- Migration 017: Add image_url column to roi_unit_types
ALTER TABLE public.roi_unit_types ADD COLUMN IF NOT EXISTS image_url text;
COMMENT ON COLUMN public.roi_unit_types.image_url IS 'URL to unit photo/render (external URL or Supabase Storage)';
