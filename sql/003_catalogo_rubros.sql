-- ============================================
-- CATÁLOGO DE RUBROS (CAMICON)
-- Run in Supabase SQL Editor
-- ============================================

CREATE TABLE IF NOT EXISTS catalogo_rubros (
  id SERIAL PRIMARY KEY,
  codigo TEXT,
  ref INTEGER,
  categoria TEXT NOT NULL,
  subcategoria TEXT,
  descripcion TEXT NOT NULL,
  unidad TEXT,
  costo_materiales NUMERIC(12,2) DEFAULT 0,
  costo_mano_obra NUMERIC(12,2) DEFAULT 0,
  costo_equipo NUMERIC(12,2) DEFAULT 0,
  costo_directo NUMERIC(12,2) DEFAULT 0,
  precio_desde NUMERIC(12,2) DEFAULT 0,
  precio_hasta NUMERIC(12,2) DEFAULT 0,
  fuente TEXT DEFAULT 'CAMICON',
  periodo TEXT DEFAULT 'OCT-DIC 2025',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Full-text search index (Spanish)
CREATE INDEX IF NOT EXISTS idx_catalogo_rubros_texto
  ON catalogo_rubros USING GIN(to_tsvector('spanish', coalesce(descripcion,'') || ' ' || coalesce(categoria,'') || ' ' || coalesce(subcategoria,'')));

CREATE INDEX IF NOT EXISTS idx_catalogo_rubros_cat ON catalogo_rubros(categoria);
CREATE INDEX IF NOT EXISTS idx_catalogo_rubros_codigo ON catalogo_rubros(codigo);

-- RLS: everyone can read, only service_role can write
ALTER TABLE catalogo_rubros ENABLE ROW LEVEL SECURITY;

CREATE POLICY "catalogo_rubros_read" ON catalogo_rubros
  FOR SELECT USING (true);

CREATE POLICY "catalogo_rubros_service_write" ON catalogo_rubros
  FOR ALL USING (true);

-- Function for full-text search with ranking
CREATE OR REPLACE FUNCTION search_catalogo(search_query TEXT, cat_filter TEXT DEFAULT NULL, lim INTEGER DEFAULT 30)
RETURNS TABLE (
  id INTEGER,
  codigo TEXT,
  categoria TEXT,
  subcategoria TEXT,
  descripcion TEXT,
  unidad TEXT,
  costo_materiales NUMERIC,
  costo_mano_obra NUMERIC,
  costo_equipo NUMERIC,
  costo_directo NUMERIC,
  precio_desde NUMERIC,
  precio_hasta NUMERIC,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    r.id, r.codigo, r.categoria, r.subcategoria, r.descripcion,
    r.unidad, r.costo_materiales, r.costo_mano_obra, r.costo_equipo,
    r.costo_directo, r.precio_desde, r.precio_hasta,
    ts_rank(
      to_tsvector('spanish', coalesce(r.descripcion,'') || ' ' || coalesce(r.categoria,'') || ' ' || coalesce(r.subcategoria,'')),
      plainto_tsquery('spanish', search_query)
    ) AS rank
  FROM catalogo_rubros r
  WHERE
    (search_query = '' OR
     to_tsvector('spanish', coalesce(r.descripcion,'') || ' ' || coalesce(r.categoria,'') || ' ' || coalesce(r.subcategoria,''))
     @@ plainto_tsquery('spanish', search_query)
     OR r.descripcion ILIKE '%' || search_query || '%'
     OR r.codigo ILIKE search_query || '%')
    AND (cat_filter IS NULL OR r.categoria = cat_filter)
  ORDER BY rank DESC, r.ref ASC
  LIMIT lim;
END;
$$ LANGUAGE plpgsql;
