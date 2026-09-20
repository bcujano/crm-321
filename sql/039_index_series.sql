-- 039 · Series del Index 321 (macro, tasas, costos y coyuntura).
CREATE TABLE IF NOT EXISTS index_series (
  clave TEXT NOT NULL,                -- remesas | pib | inflacion | ied | tasa_biess | ipco_variacion_anual…
  periodo TEXT NOT NULL,              -- 'YYYY' o 'YYYY-MM'
  nombre TEXT NOT NULL,
  unidad TEXT,
  valor NUMERIC(18,4) NOT NULL DEFAULT 0,
  nota TEXT,
  fuente TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (clave, periodo)
);
CREATE INDEX IF NOT EXISTS idx_index_series_clave ON index_series(clave, periodo);
ALTER TABLE index_series ENABLE ROW LEVEL SECURITY;
