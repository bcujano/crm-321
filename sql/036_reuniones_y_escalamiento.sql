-- 036 · CRM agéntico, entrega 2: registro de reuniones con dirección y escalamiento de notificaciones
-- (primero llamada del gerente IA, luego WhatsApp). Idempotente. Solo agrega.

-- Toda interacción de los gerentes IA con Byron o los admins: llamadas (con transcripción, resumen y decisiones),
-- WhatsApp y conversaciones del Super Agente que terminen en decisiones.
CREATE TABLE IF NOT EXISTS reuniones_direccion (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  canal TEXT NOT NULL DEFAULT 'llamada',       -- llamada | whatsapp | chat
  departamento TEXT,
  cargo TEXT,                                  -- gerente IA que llamó
  asunto TEXT NOT NULL,
  detalle TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente',    -- pendiente | llamando | realizada | no_contesto | whatsapp_enviado | error
  para_telefono TEXT,
  retell_call_id TEXT,
  duracion_seg INTEGER,
  grabacion_url TEXT,
  transcripcion TEXT,
  resumen TEXT,
  decisiones JSONB,                            -- [{decision, responsable, fecha}]
  tareas JSONB,                                -- [{tarea, responsable, fecha_limite, hecha}]
  notificacion_id UUID REFERENCES notificaciones(id) ON DELETE SET NULL,
  error_mensaje TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reuniones_fecha ON reuniones_direccion(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reuniones_call ON reuniones_direccion(retell_call_id);

-- Notificaciones: canal usado, estado de entrega y clave para no repetir el mismo aviso el mismo día.
ALTER TABLE notificaciones ADD COLUMN IF NOT EXISTS clave TEXT;
ALTER TABLE notificaciones ADD COLUMN IF NOT EXISTS canal TEXT;            -- campana | whatsapp | llamada
ALTER TABLE notificaciones ADD COLUMN IF NOT EXISTS entrega TEXT;          -- pendiente | enviada | fallida
ALTER TABLE notificaciones ADD COLUMN IF NOT EXISTS reunion_id UUID;
CREATE UNIQUE INDEX IF NOT EXISTS idx_notif_clave ON notificaciones(clave) WHERE clave IS NOT NULL;

ALTER TABLE reuniones_direccion ENABLE ROW LEVEL SECURITY;
