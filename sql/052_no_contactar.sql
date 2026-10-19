-- 052 · Baja explícita del seguimiento (2026-10-19). Pegar en el SQL Editor de Supabase (proyecto crm-321). Seguro de correr más de una vez.
-- Regla del seguimiento: a un lead no se le suelta nunca, SALVO que pida expresamente que no lo contactemos. Ese pedido se guarda aquí y apaga todo envío automático.
alter table leads add column if not exists no_contactar boolean not null default false;
alter table leads add column if not exists no_contactar_at timestamptz;
alter table leads add column if not exists no_contactar_motivo text;       -- lo que escribió o el botón que tocó
alter table leads add column if not exists pausa_hasta timestamptz;        -- «más adelante»: no se le escribe antes de esta fecha
create index if not exists leads_no_contactar_idx on leads(no_contactar) where no_contactar;
