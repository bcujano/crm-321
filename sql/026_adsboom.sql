-- 321 AdsBoom - Full Ads Manager
-- Extends campanas_meta with ad sets and individual ads

-- Ad Sets (Conjuntos de Anuncios)
CREATE TABLE IF NOT EXISTS ad_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES campanas_meta(id) ON DELETE CASCADE,
  meta_adset_id TEXT,
  nombre TEXT NOT NULL,
  presupuesto_diario NUMERIC DEFAULT 5,
  targeting JSONB DEFAULT '{}',
  optimization_goal TEXT DEFAULT 'REACH',
  bid_strategy TEXT DEFAULT 'LOWEST_COST_WITHOUT_CAP',
  estado TEXT DEFAULT 'pausada',
  metricas JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Individual Ads (Anuncios)
CREATE TABLE IF NOT EXISTS ads_meta (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  adset_id UUID NOT NULL REFERENCES ad_sets(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES campanas_meta(id) ON DELETE CASCADE,
  meta_ad_id TEXT,
  nombre TEXT NOT NULL,
  copy_text TEXT,
  headline TEXT,
  description TEXT,
  image_url TEXT,
  video_url TEXT,
  image_hash TEXT,
  link_destino TEXT,
  cta_type TEXT DEFAULT 'LEARN_MORE',
  fuente_tipo TEXT,
  fuente_id TEXT,
  fuente_nombre TEXT,
  estado TEXT DEFAULT 'pausada',
  metricas JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Update campanas_meta to support indefinite end dates
ALTER TABLE campanas_meta ALTER COLUMN fecha_fin DROP NOT NULL;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_adsets_campaign ON ad_sets(campaign_id);
CREATE INDEX IF NOT EXISTS idx_ads_adset ON ads_meta(adset_id);
CREATE INDEX IF NOT EXISTS idx_ads_campaign ON ads_meta(campaign_id);
CREATE INDEX IF NOT EXISTS idx_ads_fuente ON ads_meta(fuente_tipo, fuente_id);
