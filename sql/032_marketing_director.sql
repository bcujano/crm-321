-- 032 · Marketing iA — Fase 3: Director de marketing (estrategia mensual)
-- Aplicar en Supabase → SQL Editor. Idempotente.

-- Cuentas de Instagram que se vigilan (competencia y referentes).
CREATE TABLE IF NOT EXISTS marketing_competidores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT NOT NULL,
  instagram TEXT NOT NULL UNIQUE,            -- usuario sin @
  categoria TEXT NOT NULL,                   -- inmobiliario | cargotectura | marca_personal | referente
  sitio_web TEXT,
  notas TEXT,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Fotografía periódica de cada cuenta (incluida la propia, tresdosuno.inmo).
CREATE TABLE IF NOT EXISTS marketing_metricas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cuenta TEXT NOT NULL,                      -- usuario de Instagram sin @
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  seguidores INTEGER,
  publicaciones INTEGER,
  engagement_promedio NUMERIC,               -- (likes + comentarios) promedio de los últimos posts
  engagement_rate NUMERIC,                   -- engagement_promedio / seguidores
  posts_por_semana NUMERIC,
  formatos JSONB,                            -- {"IMAGE": n, "CAROUSEL_ALBUM": n, "REELS": n}
  top_posts JSONB,                           -- mejores posts recientes: caption, tipo, likes, comentarios, permalink
  error TEXT,                                -- si la cuenta no se pudo leer (privada, no es de empresa, no existe)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (cuenta, fecha)
);

-- Plan del Mes: lo propone el Director, Byron lo aprueba una vez al mes.
CREATE TABLE IF NOT EXISTS marketing_planes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  mes DATE NOT NULL UNIQUE,                  -- primer día del mes planificado
  estado TEXT NOT NULL DEFAULT 'borrador',   -- generando | borrador | aprobado | descartado | error
  resumen TEXT,                              -- estrategia en texto para el usuario
  objetivos JSONB,
  investigacion JSONB,                       -- tendencias, competencia y resultados propios usados
  informe_mes_anterior JSONB,
  piezas JSONB,                              -- piezas propuestas (se convierten en publicaciones_programadas al aprobar)
  creditos_estimados NUMERIC,
  comentarios TEXT,                          -- ajustes pedidos por Byron para regenerar
  requiere_aprobacion_piezas BOOLEAN NOT NULL DEFAULT true,
  aprobado_por UUID REFERENCES agents(id),
  aprobado_at TIMESTAMPTZ,
  error_mensaje TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE publicaciones_programadas ADD COLUMN IF NOT EXISTS plan_id UUID REFERENCES marketing_planes(id) ON DELETE SET NULL;

ALTER TABLE marketing_competidores ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_metricas ENABLE ROW LEVEL SECURITY;
ALTER TABLE marketing_planes ENABLE ROW LEVEL SECURITY;
-- Sin políticas: solo el service role (API del CRM y motor).

-- Competencia inicial (investigada y verificada con la API Business Discovery el 2026-09-19).
INSERT INTO marketing_competidores (nombre, instagram, categoria, sitio_web, notas) VALUES
  ('RE/MAX Asesoría Inmobiliaria Quito', 'remaxasesoriainmobiliaria', 'inmobiliario', 'linktr.ee/RemaxAsesoriaInmobiliariaQuito', 'Oficina RE/MAX de Quito, ~800 agentes'),
  ('RE/MAX Ecuador', 'remax_ecuador', 'inmobiliario', 'linktr.ee/remaxecuador', 'Franquicia nacional; contenido de reclutamiento'),
  ('Century 21 Ecuador', 'century21ec', 'inmobiliario', 'century21.com.ec', 'Franquicia; podcasts y capacitación'),
  ('eXp Realty Ecuador', 'expecuador', 'inmobiliario', 'expecuador.com', 'Franquicia nueva, discurso de tecnología e IA'),
  ('Inmobiliaria La Viña', 'inmobiliarialavina', 'inmobiliario', 'lavinainmobiliaria.com', 'Cumbayá, 30 años; competencia directa en el valle'),
  ('DINMO', 'dinmo.ec', 'inmobiliario', 'dinmoecuador.com', 'Boutique de Cumbayá; reels y testimonios'),
  ('Savana Bienes Raíces', 'savana_bienes_raices', 'inmobiliario', 'savana.com.ec', 'Cumbayá, Tumbaco, Puembo, Nayón; terrenos y proyectos'),
  ('Haus EC', 'haus_ec', 'inmobiliario', NULL, 'Posicionamiento en inversión inmobiliaria'),
  ('Plusvalía', 'plusvaliaecuador', 'inmobiliario', 'plusvalia.com', 'Portal de avisos; referencia para datos de mercado'),
  ('Dynhause', 'dynhausee', 'cargotectura', 'dynhause.com', 'Rival más directo: suites modulares en Quito–Los Chillos'),
  ('Roman''s Container', 'romanscontainer.ec', 'cargotectura', 'romanscontainer.com', 'Líder nacional (Guayaquil), 2.500+ proyectos'),
  ('New Home Container', 'newhomecontainer', 'cargotectura', 'newhomecontainer.com', 'Mismo mensaje: contenedores reales, no prefabricados'),
  ('Jorge Bienes Raíces', 'jorge.bienes.raicess', 'marca_personal', 'jorgebienesraices.net', 'Conocoto; modelo de marca personal para Byron'),
  ('Häuser Ecuador', 'hauserecuador', 'marca_personal', NULL, 'Marca personal: formación de agentes e inversión'),
  ('Importainer', 'importainer_sa', 'referente', NULL, 'Argentina; referente en español de casas contenedor'),
  ('Container House México', 'containerhouse.mx', 'referente', NULL, 'México; arquitectura contenedor premium')
ON CONFLICT (instagram) DO NOTHING;
