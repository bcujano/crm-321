-- 033 · AdsBoom con IA: segmentación en las fichas y planes de anuncios con aprobación previa
-- Aplicar en Supabase → SQL Editor. Idempotente. No borra ni cambia datos existentes.

-- Segmentación para AdsBoom, llenada desde el formulario de cada propiedad, Airbnb, producto o servicio.
-- Forma: {"objetivo": "mensajes_whatsapp", "ubicaciones": ["Quito"], "radio_km": 25, "edad_min": 28, "edad_max": 60,
--         "genero": "todos", "perfil": "texto libre", "intereses": ["Bienes raíces"], "presupuesto_diario": 5}
ALTER TABLE properties        ADD COLUMN IF NOT EXISTS segmentacion_ads JSONB;
ALTER TABLE propiedades_admin ADD COLUMN IF NOT EXISTS segmentacion_ads JSONB;
ALTER TABLE catalogo_321      ADD COLUMN IF NOT EXISTS segmentacion_ads JSONB;

-- Plan de anuncios: la IA lo propone (0 créditos) → Byron lo aprueba → recién ahí se generan los creativos
-- con Higgsfield / Nano Banana Pro / OpenAI → Byron revisa la vista previa → se crea en Meta (en pausa).
CREATE TABLE IF NOT EXISTS adsboom_planes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  fuente_tipo TEXT NOT NULL,                 -- properties | admin_airbnb | catalogo_321
  fuente_id TEXT NOT NULL,
  fuente_nombre TEXT,
  objetivo TEXT NOT NULL DEFAULT 'mensajes_whatsapp',
  estado TEXT NOT NULL DEFAULT 'generando_plan',
    -- generando_plan | borrador | aprobado | generando | listo | publicando | publicado | descartado | error
  plan JSONB,                                -- estrategia, conjuntos y anuncios (con motor elegido y costo de cada uno)
  creditos_estimados NUMERIC,                -- créditos de Higgsfield que gastará la generación
  costo_usd_estimado NUMERIC,                -- dólares de APIs de pago (solo si Higgsfield no alcanza)
  creditos_usados NUMERIC,
  comentarios TEXT,                          -- ajustes pedidos por Byron para regenerar el plan
  meta_campaign_id TEXT,
  campana_id UUID,                           -- campanas_meta.id cuando se crea en Meta
  created_by UUID REFERENCES agents(id),
  aprobado_por UUID REFERENCES agents(id),
  aprobado_at TIMESTAMPTZ,
  error_mensaje TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_adsboom_planes_estado ON adsboom_planes(estado, created_at DESC);

ALTER TABLE adsboom_planes ENABLE ROW LEVEL SECURITY;  -- solo el servidor (service role) la lee y escribe
