-- 035 · CRM agéntico, entrega 1: conversaciones con los gerentes IA / Super Agente, uso y costo de IA, notificaciones.
-- Aplicar en Supabase → SQL Editor. Idempotente. Solo crea tablas nuevas (no toca datos existentes).

-- Conversaciones con los agentes (barra flotante por departamento y sección Super Agente).
CREATE TABLE IF NOT EXISTS agente_conversaciones (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  agent_id UUID REFERENCES agents(id) ON DELETE CASCADE,   -- usuario del CRM dueño de la conversación
  departamento TEXT NOT NULL DEFAULT 'general',            -- general (Super Agente) | ventas | seguimientos | marketing | publicidad | obras | airbnb | inventario | reportes
  titulo TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_agente_conv_agent ON agente_conversaciones(agent_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS agente_mensajes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversacion_id UUID NOT NULL REFERENCES agente_conversaciones(id) ON DELETE CASCADE,
  rol TEXT NOT NULL,                  -- user | assistant
  contenido TEXT NOT NULL,
  herramientas JSONB,                 -- herramientas que usó el agente (nombre, argumentos resumidos) para auditoría
  acciones JSONB,                     -- acciones que ejecutó (mover etapa, nota, seguimiento) para auditoría y deshacer
  pantalla TEXT,                      -- ruta del CRM desde donde se preguntó
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_agente_msg_conv ON agente_mensajes(conversacion_id, created_at);

-- Uso y costo de IA por llamada (control del tope mensual y panel de costos).
CREATE TABLE IF NOT EXISTS ia_uso (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  modulo TEXT NOT NULL,               -- agente | super_agente | motor | director | adsboom | ...
  modelo TEXT NOT NULL,
  tokens_entrada INTEGER NOT NULL DEFAULT 0,
  tokens_salida INTEGER NOT NULL DEFAULT 0,
  costo_usd NUMERIC(10,5) NOT NULL DEFAULT 0,
  agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ia_uso_fecha ON ia_uso(created_at DESC);

-- Notificaciones del sistema (campana del CRM; en la entrega 2 se escalan por llamada y WhatsApp).
CREATE TABLE IF NOT EXISTS notificaciones (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  para_agent_id UUID REFERENCES agents(id) ON DELETE CASCADE,  -- NULL = para todos los admins
  nivel TEXT NOT NULL DEFAULT 'info', -- info | importante | critica
  departamento TEXT,
  titulo TEXT NOT NULL,
  detalle TEXT,
  enlace TEXT,
  leida BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_para ON notificaciones(para_agent_id, leida, created_at DESC);

ALTER TABLE agente_conversaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE agente_mensajes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ia_uso ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;
