-- Add ical_url column to propiedades_admin
ALTER TABLE propiedades_admin ADD COLUMN IF NOT EXISTS ical_url TEXT DEFAULT NULL;
