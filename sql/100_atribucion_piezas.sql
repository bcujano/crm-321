-- 100 · atribucion piezas
-- Qué hace y por qué: Byron, 2026-11-02: «las redes tienen que ser una fuente de dólares medible». Cada pieza de contenido lleva un código
-- corto (R-4F7K, en publicaciones_programadas.parametros->>'codigo_pieza') y el lead guarda la PRIMERA pieza que lo trajo, aparte de
-- anuncio_id (que es solo de anuncios de Meta). Plan: docs/handoff/marketing-atribucion-plan.md.
-- Se puede repetir. El código ya funciona sin esta migración (las columnas se escriben aparte y sin romper la entrada de leads).

alter table public.leads add column if not exists pieza_codigo text;        -- código de la pieza que lo trajo (R-4F7K)
alter table public.leads add column if not exists pieza_via text;           -- codigo_whatsapp | enlace | palabra_clave
alter table public.leads add column if not exists pieza_at timestamptz;     -- cuándo quedó ligado a la pieza
create index if not exists idx_leads_pieza_codigo on public.leads (pieza_codigo) where pieza_codigo is not null;

-- Buscar la pieza por su código (reels y carruseles ya publicados y por publicar)
create index if not exists idx_publicaciones_codigo_pieza on public.publicaciones_programadas ((parametros->>'codigo_pieza'));

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
