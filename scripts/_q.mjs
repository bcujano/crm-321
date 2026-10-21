import fs from 'fs'
const e0=Object.fromEntries(fs.readFileSync('.env.local','utf8').split(/\r?\n/).filter(l=>l.includes('=')&&!l.startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1).replace(/^"|"$/g,'')]}))
const H={apikey:e0.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+e0.SUPABASE_SERVICE_ROLE_KEY}
const q=async(p)=>(await fetch(e0.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/'+p,{headers:H})).json()
const c=await q('citas?select=*&limit=3'); console.log(Object.keys(c[0]||{}).join(','))
const citas=await q('citas?select=lead_id,estado,fecha_hora&limit=200')
const leads=await q('leads?select=id,nombre,telefono,stage,temperature,tags,es_prueba&limit=500')
const act=await q('lead_activities?select=lead_id,type,description&or=(type.eq.cita,type.eq.cambio_etapa,type.eq.nota)&limit=5000')
const L=Object.fromEntries(leads.map(l=>[l.id,l]))
const vip=new Map()
const marca=(id,why)=>{ if(!L[id]) return; if(!vip.has(id)) vip.set(id,new Set()); vip.get(id).add(why) }
for(const c of citas) if(c.estado!=='cancelada') marca(c.lead_id,'cita')
for(const a of act){ if(a.type==='cambio_etapa'&&/a (videollamada|cotizado|negociacion|cerrado_ganado)/i.test(a.description)) marca(a.lead_id,'avanzó a '+a.description.split(' a ').pop()); if(a.type==='nota'&&/Calificación IA: caliente/i.test(a.description)) marca(a.lead_id,'caliente (IA)') }
const lista=[...vip.entries()].filter(([id])=>!L[id].es_prueba && !(L[id].tags||[]).some(t=>/creator|aiuda/i.test(t)))
console.log('VIP',lista.length)
for(const [id,w] of lista) console.log(L[id].nombre.padEnd(30), L[id].telefono, [...w].join(' | '))
