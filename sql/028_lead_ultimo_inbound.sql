-- 028_lead_ultimo_inbound.sql
-- Fix bug ventana 24h Meta WhatsApp:
-- Trackea el timestamp del último mensaje INBOUND del cliente (cuando ESCRIBIÓ).
-- Distinto a `ultimo_contacto`, que se actualiza con cualquier interacción incluyendo OUTBOUND.
-- Solo cuando hay un inbound dentro de 24h se permite enviar mensaje libre (regla Meta).
-- Si es null o > 24h, los workflows deben usar template aprobado.

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS ultimo_inbound_at timestamptz;

COMMENT ON COLUMN leads.ultimo_inbound_at IS
  'Timestamp del último mensaje recibido del cliente (inbound). Determina si la ventana de 24h de Meta está abierta para enviar mensajes libres.';

-- Índice opcional para queries que filtren por ventana
CREATE INDEX IF NOT EXISTS idx_leads_ultimo_inbound
  ON leads (ultimo_inbound_at DESC NULLS LAST)
  WHERE ultimo_inbound_at IS NOT NULL;
