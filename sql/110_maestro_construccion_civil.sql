-- 110 · maestro en construcción civil
-- Qué hace y por qué: Byron, 2026-11-12: «en Trayectoria de mi web cambia Máster en Construcción Civil por Maestro en Construcción
-- Civil». Cambia el texto en lo que ya está guardado de la página personal (el hito de la trayectoria y la credencial de «Construcción
-- y desarrollo»). El texto de partida del código ya dice «Maestro». Es idempotente: si ya está cambiado, no hace nada.

update public.pagina_personal
   set contenido = replace(contenido::text, 'Máster en Construcción Civil', 'Maestro en Construcción Civil')::jsonb
 where slug = 'byroncujano' and contenido::text like '%Máster en Construcción Civil%';

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
