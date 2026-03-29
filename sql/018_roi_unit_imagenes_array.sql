-- Migration 018: Replace image_url (single) with imagenes (array of URLs)
-- Supports multiple images per unit for gallery preview in ROI calculator

-- Drop the old single-image column
ALTER TABLE public.roi_unit_types DROP COLUMN IF EXISTS image_url;

-- Add new column: JSONB array of image URLs
ALTER TABLE public.roi_unit_types
ADD COLUMN IF NOT EXISTS imagenes jsonb DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.roi_unit_types.imagenes IS 'JSON array of image URLs for unit gallery. Example: ["https://...img1.jpg", "https://...img2.jpg"]';
