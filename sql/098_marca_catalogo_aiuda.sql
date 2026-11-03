-- 098 · marca catalogo aiuda
-- Qué hace y por qué: Byron, 2026-11-02: «aiuda no vende avalúo ni estimación de valor… no vende nada de 321… aiuda y 321 no tienen
-- nada que ver excepto el dueño». El catálogo de AiUDA guarda dos marcas: AiUDA (sistemas genéricos, ebooks, reels, para empresas que
-- no son inmobiliarias) y Byron Cujano (IA inmobiliaria y consultoría con Byron). La columna dice de cuál es cada fila; la Lista de
-- precios, /api/publico/precios?marca= y Creator (?marca=AiUDA) la leen. Mientras no se pegue, el código aplica la misma regla.
-- Un producto que Byron vende a una inmobiliaria es la misma fila y el mismo precio: no se duplica.

alter table public.catalogo_aiuda add column if not exists marca text not null default 'AiUDA'
  check (marca in ('AiUDA', 'Byron Cujano'));

update public.catalogo_aiuda set marca = 'Byron Cujano'
where categoria in ('inmobiliario', 'municipio')
   or codigo in ('DIAGNOSTICO_ONLINE', 'REVISION_DIAGNOSTICO', 'VISITA_PRESENCIAL', 'MENTORIA_1A1');

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
