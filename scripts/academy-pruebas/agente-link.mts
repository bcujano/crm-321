import { turnoAcademy } from '@/lib/academy/agente'
const U=process.env.NEXT_PUBLIC_SUPABASE_URL!,K=process.env.SUPABASE_SERVICE_ROLE_KEY!;const H={apikey:K,Authorization:`Bearer ${K}`,'Content-Type':'application/json',Prefer:'return=representation'}
const g=async(p:string)=>(await fetch(`${U}/rest/v1/${p}`,{headers:H})).json()
const ins=async(t:string,b:object)=>(await (await fetch(`${U}/rest/v1/${t}`,{method:'POST',headers:H,body:JSON.stringify(b)})).json())[0]
// limpiar: sin contenido.totales_tarjeta del Taller
const [t]=await g('academy_cursos?slug=eq.taller-prompting&select=*')
const {id,slug,estado,created_at,updated_at,publicado_at,token_vista_previa,...resto}=t
const c=await ins('academy_cursos',{...resto,slug:'prueba-agente-borrar',titulo:'Prueba agente borrar',estado:'publicado',publicado_at:new Date().toISOString(),contenido:{...resto.contenido,totales_tarjeta:undefined}})
const now=Date.now();await ins('academy_precios',{curso_id:c.id,nombre:'Lanzamiento',orden:0,precio:65,precio_lista:120,iva_pct:0,desde:new Date(now-864e5).toISOString(),hasta:new Date(now+5*864e5).toISOString(),activo:true})
const l=await ins('academy_leads',{nombre:'Prueba Agente',telefono:'593990000777',curso_id:c.id,consentimiento:true,fuente:'prueba'})
await ins('academy_inscripciones',{lead_id:l.id,curso_id:c.id,estado:'pendiente'})
await ins('academy_diagnosticos',{lead_id:l.id,respuestas:{},resultado:{madurez:0,apto:true,madurez_nivel:'inicial',ajuste_consultoria:50,temperatura:'tibio',brecha:{clave:'x',titulo:'x',detalle:'x'},ruta:[],respondidas:9,total:9}})
try{
  const r:any=await turnoAcademy({telefono:'593990000777',nombre:'Prueba Agente',texto:`Hola, quiero inscribirme. Quiero pagar con tarjeta. Ref: ACA-prueba-agente-borrar-${l.id.slice(0,8)}`,slug:undefined as any})
  console.log(JSON.stringify(r,null,1).slice(0,900))
}finally{
  await fetch(`${U}/rest/v1/academy_leads?id=eq.${l.id}`,{method:'DELETE',headers:H});await fetch(`${U}/rest/v1/academy_cursos?id=eq.${c.id}`,{method:'DELETE',headers:H});console.log('limpio')
}
