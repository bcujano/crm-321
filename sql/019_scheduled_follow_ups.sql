-- Migration 019: Create scheduled_follow_ups table + add sequence columns to leads
-- This is the CORE table for automated follow-up sequences (Opcion A: CERRAR MAS)
-- Without this table, sequences cannot execute.

-- =============================================================================
-- 1. Add missing columns to leads table (if they don't exist)
-- =============================================================================

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='leads' AND column_name='secuencia_activa') THEN
    ALTER TABLE public.leads ADD COLUMN secuencia_activa text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='leads' AND column_name='proximo_seguimiento') THEN
    ALTER TABLE public.leads ADD COLUMN proximo_seguimiento timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='leads' AND column_name='seguimientos_enviados') THEN
    ALTER TABLE public.leads ADD COLUMN seguimientos_enviados integer DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='leads' AND column_name='ultimo_contacto') THEN
    ALTER TABLE public.leads ADD COLUMN ultimo_contacto timestamptz;
  END IF;
END $$;

COMMENT ON COLUMN public.leads.secuencia_activa IS 'Active sequence ID: post_contacto, post_cotizacion, post_videollamada';
COMMENT ON COLUMN public.leads.proximo_seguimiento IS 'Next scheduled follow-up date';
COMMENT ON COLUMN public.leads.seguimientos_enviados IS 'Count of auto follow-ups sent';
COMMENT ON COLUMN public.leads.ultimo_contacto IS 'Last contact timestamp (manual or auto)';

-- =============================================================================
-- 2. Create scheduled_follow_ups table
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.scheduled_follow_ups (
  id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id           uuid        NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  sequence_id       text,
  scheduled_at      timestamptz NOT NULL,
  message_template  text        NOT NULL,
  message_type      text        DEFAULT 'whatsapp',
  status            text        DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  sent_at           timestamptz,
  completed_at      timestamptz,
  step_number       integer     DEFAULT 1,
  created_at        timestamptz DEFAULT now()
);

COMMENT ON TABLE  public.scheduled_follow_ups IS 'Automated follow-up messages scheduled by sequence activation';
COMMENT ON COLUMN public.scheduled_follow_ups.sequence_id IS 'Sequence: post_contacto, post_cotizacion, post_videollamada';
COMMENT ON COLUMN public.scheduled_follow_ups.message_template IS 'Theme/guide for AI-generated message';
COMMENT ON COLUMN public.scheduled_follow_ups.status IS 'pending → sent/failed/cancelled';
COMMENT ON COLUMN public.scheduled_follow_ups.step_number IS 'Step position within the sequence (1-based)';

-- =============================================================================
-- 3. Indexes for performance
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_follow_ups_status_scheduled
  ON public.scheduled_follow_ups (status, scheduled_at)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_follow_ups_lead_id
  ON public.scheduled_follow_ups (lead_id);

-- =============================================================================
-- 4. Row Level Security
-- =============================================================================

ALTER TABLE public.scheduled_follow_ups ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read all follow-ups
CREATE POLICY "follow_ups_select_authenticated"
  ON public.scheduled_follow_ups
  FOR SELECT
  TO authenticated
  USING (true);

-- Authenticated users can insert
CREATE POLICY "follow_ups_insert_authenticated"
  ON public.scheduled_follow_ups
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Authenticated users can update
CREATE POLICY "follow_ups_update_authenticated"
  ON public.scheduled_follow_ups
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Authenticated users can delete
CREATE POLICY "follow_ups_delete_authenticated"
  ON public.scheduled_follow_ups
  FOR DELETE
  TO authenticated
  USING (true);

-- Service role bypass (for n8n webhook calls via service key)
CREATE POLICY "follow_ups_service_role"
  ON public.scheduled_follow_ups
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
