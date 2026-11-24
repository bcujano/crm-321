-- 117 · Etapa «Nuevo» en el pipeline de Academy (2026-11-23).
-- Qué hace y por qué: quien deja sus datos por un regalo de un ebook (QR del ebook GUIA) no se inscribió en ningún curso, así que no
-- debe quedar como «Inscrito». Entra en «Nuevo»; si después se inscribe en un curso, ese curso crea su propia inscripción (Inscrito).
-- Dirección, 2026-11-23: «tiene que quedar en la etapa de entrada que corresponda (la de un lead nuevo)».
-- El código funciona antes y después de pegarla: sin ella, el lead del regalo sigue entrando como «Inscrito».
-- Pegar en el SQL Editor de Supabase `crm-321`.
alter table academy_leads drop constraint if exists academy_leads_etapa_check;
alter table academy_leads add constraint academy_leads_etapa_check
  check (etapa in ('nuevo','inscrito','contactado','pagado','asistio','consultoria','sistema_ia','otro_nivel','perdido'));
-- Los que ya entraron por un regalo de ebook sin curso pasan a la etapa nueva.
update academy_leads set etapa = 'nuevo' where fuente = 'ebook-regalo' and curso_id is null and etapa = 'inscrito';

-- Cierre obligatorio (multiempresa y seguridad):
select public.asegurar_empresa_id();
select public.cerrar_rls();
