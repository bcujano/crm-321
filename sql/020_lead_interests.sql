-- ============================================
-- Lead Interests: propiedades y productos del catálogo 321 en los que el lead está interesado
-- Run in Supabase SQL Editor (proyecto crm-321)
-- ============================================

DROP TABLE IF EXISTS lead_interests;

CREATE TABLE lead_interests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  catalogo_id UUID REFERENCES catalogo_321(id) ON DELETE CASCADE,
  interest_type TEXT CHECK (interest_type IN ('comprar', 'rentar')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  -- Exactamente uno de los dos debe estar seteado
  CHECK (
    (property_id IS NOT NULL AND catalogo_id IS NULL) OR
    (property_id IS NULL AND catalogo_id IS NOT NULL)
  )
);

CREATE INDEX idx_lead_interests_lead ON lead_interests(lead_id);
CREATE UNIQUE INDEX uniq_lead_property ON lead_interests(lead_id, property_id) WHERE property_id IS NOT NULL;
CREATE UNIQUE INDEX uniq_lead_catalogo ON lead_interests(lead_id, catalogo_id) WHERE catalogo_id IS NOT NULL;

ALTER TABLE lead_interests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access" ON lead_interests FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated read" ON lead_interests FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated insert" ON lead_interests FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated update" ON lead_interests FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated delete" ON lead_interests FOR DELETE TO authenticated USING (true);
