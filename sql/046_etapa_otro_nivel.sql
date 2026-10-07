-- 046 · Etapa «Otro nivel» en el pipeline de Academy (2026-10-06).
-- Quien completa el diagnóstico pero no encaja en el nivel del curso (intermedio o avanzado) ya no queda como «Perdido»:
-- pasa a «Otro nivel» (candidato a otros cursos del banco y a la consultoría). Pegar en el SQL Editor de Supabase `crm-321`.
-- El código funciona antes y después de aplicarlo: sin esta migración usa «Perdido» con el mismo motivo.
alter table academy_leads drop constraint if exists academy_leads_etapa_check;
alter table academy_leads add constraint academy_leads_etapa_check
  check (etapa in ('inscrito','contactado','pagado','asistio','consultoria','sistema_ia','otro_nivel','perdido'));
-- Los que ya estaban «Perdido · fuera de perfil» pasan a la etapa nueva.
update academy_leads set etapa = 'otro_nivel' where etapa = 'perdido' and motivo_perdida like 'Fuera de perfil%';
