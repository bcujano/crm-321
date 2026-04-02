-- Meta Ad Campaigns for Post Pro
CREATE TABLE IF NOT EXISTS campanas_meta (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  publicacion_id UUID REFERENCES publicaciones_postpro(id),
  meta_campaign_id TEXT,
  meta_adset_id TEXT,
  meta_ad_id TEXT,
  nombre TEXT NOT NULL,
  objetivo TEXT DEFAULT 'OUTCOME_AWARENESS',
  presupuesto_diario NUMERIC NOT NULL DEFAULT 5,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  audiencia jsonb DEFAULT '{}'::jsonb,
  -- { locations: ["Quito"], age_min: 25, age_max: 55, interests: ["bienes raíces"] }
  estado TEXT DEFAULT 'borrador',
  -- borrador, activa, pausada, completada, error
  metricas jsonb DEFAULT '{}'::jsonb,
  -- { reach, impressions, clicks, spend, cpc, cpm, ctr }
  error_mensaje TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES agents(id)
);

ALTER TABLE campanas_meta ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth_manage_campaigns" ON campanas_meta FOR ALL USING (true);
CREATE INDEX idx_camp_estado ON campanas_meta(estado);
CREATE INDEX idx_camp_created ON campanas_meta(created_at DESC);
