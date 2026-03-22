-- ============================================================
-- Agents table & auth support for multi-user CRM
-- Run this migration in the Supabase SQL Editor
-- ============================================================

-- Agents table
CREATE TABLE agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  nombre TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'agent' CHECK (role IN ('superadmin', 'admin', 'agent')),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Add agent_id to leads (nullable - unassigned leads)
ALTER TABLE leads ADD COLUMN IF NOT EXISTS agent_id UUID REFERENCES agents(id);

-- RLS for agents table
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role full access on agents" ON agents FOR ALL USING (true) WITH CHECK (true);

-- Indexes for fast lookups
CREATE INDEX idx_leads_agent_id ON leads(agent_id);
CREATE INDEX idx_agents_auth_user_id ON agents(auth_user_id);
CREATE INDEX idx_agents_email ON agents(email);
