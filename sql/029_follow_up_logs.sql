-- 029_follow_up_logs.sql
-- Tabla de logging de TODOS los seguimientos enviados (manual + secuencia, exitosos + fallidos).
-- Cada vez que el workflow V6.0 (n8n) marca un follow_up como sent o failed, el endpoint
-- /api/webhook (action mark_follow_up_done) hace INSERT aquí + append a Google Sheets.

CREATE TABLE IF NOT EXISTS follow_up_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follow_up_id    uuid REFERENCES scheduled_follow_ups(id) ON DELETE SET NULL,
  lead_id         uuid REFERENCES leads(id) ON DELETE SET NULL,
  lead_name       text,
  lead_phone      text,
  tipo            text NOT NULL CHECK (tipo IN ('manual', 'secuencia')),
  sequence_id     text,
  step_number     integer,
  message_text    text,
  estado          text NOT NULL CHECK (estado IN ('enviado', 'fallido')),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_follow_up_logs_lead    ON follow_up_logs (lead_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_follow_up_logs_created ON follow_up_logs (created_at DESC);

COMMENT ON TABLE follow_up_logs IS
  'Historial completo de seguimientos enviados (V6.0 n8n). Persistente, querable, espejado a Google Sheets DATA 321 INMO pestaña "Seguimientos Enviados".';
