-- 067 · Estudio de reels: biblioteca y estado del estudio local (Byron, 2026-10-24).
-- estudio_biblioteca: todo lo que se puede sumar a un reel desde el panel (prompts, estilos, plantillas, elementos, sonido, personajes, marca, archivos propios).
--   Nada de esto es obligatorio: el agente solo usa lo que se adjunta al pedir el reel.
-- estudio_estado: señal de vida del estudio local (Claude Code en la PC de Byron) y del resto de la cadena, para saber por dónde saldrá cada reel.

create table if not exists public.estudio_biblioteca (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('prompt', 'estilo', 'plantilla', 'elemento', 'sonido', 'personaje', 'marca', 'archivo')),
  motor text not null default 'ambos' check (motor in ('hyperframes', 'remotion', 'ambos')),
  nombre text not null,
  descripcion text,
  contenido jsonb not null default '{}'::jsonb,     -- el texto del prompt, los colores de la marca, la ficha del personaje, la ruta del archivo…
  preview_url text,
  tags text[] not null default '{}',
  favorito boolean not null default false,
  origen text not null default 'propio',           -- propio | sistema (las semillas que trae el sistema)
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists estudio_biblioteca_tipo on public.estudio_biblioteca (tipo, favorito desc, created_at desc);

create table if not exists public.estudio_estado (
  clave text primary key,                          -- 'estudio_local'
  valor jsonb not null default '{}'::jsonb,        -- {equipo, version, claude_ok, motivo, …}
  updated_at timestamptz not null default now()
);

select public.asegurar_empresa_id();
select public.cerrar_rls();
