// Reinicia el seguimiento de TODOS los leads: contador a 0, sin secuencia activa, sin próximo seguimiento y cancela lo pendiente.
// Por defecto solo cuenta (simulacro). Con --aplicar escribe, en lotes de 40 con pausa (regla H: disco limitado).
import fs from 'fs'
const aplicar = process.argv.includes('--aplicar')
const env = Object.fromEntries(fs.readFileSync('.env.local','utf8').split(/\r?\n/).filter(l=>l.includes('=')&&!l.startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1).replace(/^"|"$/g,'')]}))
const U=env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/', H={apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'}
const get=async(p)=>(await fetch(U+p,{headers:H})).json()
const leads=await get('leads?select=id,seguimientos_enviados,secuencia_activa,proximo_seguimiento&limit=5000')
const tocar=leads.filter(l=>l.seguimientos_enviados||l.secuencia_activa||l.proximo_seguimiento)
const pend=await get('scheduled_follow_ups?select=id&status=eq.pending')
console.log(`${aplicar?'APLICANDO':'SIMULACRO'}: ${tocar.length} leads por reiniciar de ${leads.length}; ${pend.length} seguimientos pendientes por cancelar`)
if(!aplicar) process.exit(0)
if(pend.length){const r=await fetch(U+'scheduled_follow_ups?status=eq.pending',{method:'PATCH',headers:H,body:JSON.stringify({status:'cancelled'})});console.log('cancelados',r.status)}
for(let i=0;i<tocar.length;i+=40){
  const ids=tocar.slice(i,i+40).map(l=>l.id).join(',')
  const r=await fetch(U+`leads?id=in.(${ids})`,{method:'PATCH',headers:H,body:JSON.stringify({seguimientos_enviados:0,secuencia_activa:null,proximo_seguimiento:null})})
  console.log('lote',i/40+1,r.status); await new Promise(r=>setTimeout(r,1500))
}
console.log('listo')
