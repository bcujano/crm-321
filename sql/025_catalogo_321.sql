-- Catálogo 321: Productos (muebles, cabinas container) y Servicios
CREATE TABLE IF NOT EXISTS catalogo_321 (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT NOT NULL,
  categoria TEXT NOT NULL DEFAULT 'muebles',
  -- 'muebles' | 'cabinas_container' | 'servicios'
  subcategoria TEXT,
  descripcion TEXT,
  descripcion_corta TEXT,
  precio NUMERIC,
  precio_desde NUMERIC,
  precio_hasta NUMERIC,
  moneda TEXT DEFAULT 'USD',
  galeria jsonb DEFAULT '[]'::jsonb,
  video_url TEXT,
  ficha_tecnica_url TEXT,
  dimensiones jsonb,
  materiales TEXT[],
  tiempo_entrega TEXT,
  stock INTEGER,
  variantes jsonb DEFAULT '[]'::jsonb,
  especificaciones jsonb DEFAULT '{}'::jsonb,
  destacado BOOLEAN DEFAULT false,
  activo BOOLEAN DEFAULT true,
  orden INTEGER DEFAULT 0,
  token_publico UUID DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE catalogo_321 ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_manage_catalogo321" ON catalogo_321 FOR ALL USING (true);
CREATE INDEX idx_cat321_categoria ON catalogo_321(categoria);
CREATE INDEX idx_cat321_activo ON catalogo_321(activo, orden);
