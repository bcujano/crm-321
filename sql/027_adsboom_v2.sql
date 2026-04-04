-- 321 AdsBoom v2 — Schema updates
-- Adds media_type, pixel_id, instagram_user_id and metrics timestamps

-- Track media type per ad (image, carousel, reel, video)
ALTER TABLE ads_meta ADD COLUMN IF NOT EXISTS media_type TEXT DEFAULT 'image';

-- Track pixel per campaign (for OUTCOME_SALES tracking)
ALTER TABLE campanas_meta ADD COLUMN IF NOT EXISTS pixel_id TEXT;

-- Track Instagram user ID per ad set (for creative association)
ALTER TABLE ad_sets ADD COLUMN IF NOT EXISTS instagram_user_id TEXT;

-- Metrics timestamps for freshness display
ALTER TABLE ad_sets ADD COLUMN IF NOT EXISTS metricas_updated_at TIMESTAMPTZ;
ALTER TABLE campanas_meta ADD COLUMN IF NOT EXISTS metricas_updated_at TIMESTAMPTZ;

-- Supabase Storage bucket for AI-generated images (run manually or via Supabase dashboard):
-- INSERT INTO storage.buckets (id, name, public) VALUES ('ai-generated-ads', 'ai-generated-ads', true)
-- ON CONFLICT (id) DO NOTHING;
