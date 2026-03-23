-- Publications tracking for 321 Post Pro
CREATE TABLE IF NOT EXISTS publicaciones_postpro (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  propiedad_source TEXT NOT NULL DEFAULT 'properties',
  propiedad_id TEXT NOT NULL,
  propiedad_nombre TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'post',
  listing_id_postpro TEXT,
  caption TEXT,
  publicado_instagram BOOLEAN DEFAULT FALSE,
  fecha_publicacion TIMESTAMPTZ,
  postpro_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES agents(id)
);

ALTER TABLE publicaciones_postpro ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage publications" ON publicaciones_postpro FOR ALL USING (true);
CREATE INDEX idx_pub_propiedad ON publicaciones_postpro(propiedad_id, propiedad_source);
CREATE INDEX idx_pub_created ON publicaciones_postpro(created_at DESC);
