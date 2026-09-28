-- 041 · Historial diario de Meta (2026-09-27)
-- Meta no guarda para siempre las métricas de la cuenta, y los seguidores no tienen historial: el CRM
-- toma una foto por día (una sola fila, poco disco) para poder ver tendencias meses después.
CREATE TABLE IF NOT EXISTS meta_diario (
  fecha date PRIMARY KEY,
  ig_seguidores integer,
  fb_seguidores integer,
  gasto numeric,             -- gasto de pauta del día anterior (USD)
  alcance_pauta integer,
  conversaciones integer,    -- conversaciones iniciadas por anuncios, día anterior
  ig_alcance integer,        -- alcance orgánico de Instagram, día anterior
  creado_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE meta_diario ENABLE ROW LEVEL SECURITY;
