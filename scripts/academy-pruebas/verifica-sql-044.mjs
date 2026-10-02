const U = process.env.NEXT_PUBLIC_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, A = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const H = { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const rest = async (p, o = {}) => { const r = await fetch(`${U}/rest/v1/${p}`, { headers: H, ...o }); const j = await r.json().catch(() => null); return { s: r.status, j } }
const ok = (c, m, x = '') => console.log(c ? 'OK  ' : 'FALLA', m, x)

for (const t of ['academy_organizaciones', 'academy_facilitadores', 'academy_materiales', 'academy_medios']) { const r = await rest(`${t}?select=id&limit=1`); ok(r.s === 200, `tabla ${t}`, r.s === 200 ? '' : JSON.stringify(r.j).slice(0, 120)) }
const cols = await rest('academy_cursos?select=objetivo_negocio,meta_negocio,recargo_tarjeta_pct,organizacion_id&limit=1'); ok(cols.s === 200, 'columnas nuevas de cursos', cols.s === 200 ? JSON.stringify(cols.j[0]) : JSON.stringify(cols.j).slice(0, 150))
const iu = await rest('ia_uso?select=curso_id,accion&limit=1'); ok(iu.s === 200, 'ia_uso con curso y acción')
const bk = await (await fetch(`${U}/storage/v1/bucket/academy-medios`, { headers: H })).json(); ok(bk.public === true, 'bucket academy-medios público', JSON.stringify({ id: bk.id, public: bk.public }))
const orgs = await rest('academy_organizaciones?select=id,nombre,es_propia'); console.log('   organizaciones:', JSON.stringify(orgs.j))
const facs = await rest('academy_facilitadores?select=id,nombre,agent_id,foto_url,credenciales,stats'); console.log('   facilitadores:', JSON.stringify(facs.j).slice(0, 400))
const cur = await rest('academy_cursos?slug=eq.taller-prompting&select=id,facilitador_ids,organizacion_id,objetivo_negocio,cupo,recargo_tarjeta_pct,estado'); console.log('   curso:', JSON.stringify(cur.j))
const seq = await rest('academy_secuencias?tipo=eq.post_curso&select=mensaje'); console.log('   post_curso:', seq.j?.[0]?.mensaje)
