import fs from 'fs'
const env = Object.fromEntries(fs.readFileSync('.env.local','utf8').split(/\r?\n/).filter(l=>l.includes('=')&&!l.startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1).replace(/^"|"$/g,'')]}))
const H={apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY}
const q=async(p)=>(await fetch(env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/'+p,{headers:H})).json()
console.log(JSON.stringify(await q('automatizaciones?select=clave,activa,config,ultima_ejecucion,ultimo_resultado')))
console.log(JSON.stringify(await q('seguimiento_envios?select=estado,modo,plantilla,enviado_at&order=enviado_at.desc&limit=8')))
const cols=await q('leads?select=*&limit=1'); console.log(Object.keys(cols[0]).join(','))
