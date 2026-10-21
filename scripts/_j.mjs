import fs from 'fs'
const env = Object.fromEntries(fs.readFileSync(process.env.TEMP+'/.env.vercel','utf8').split(/\r?\n/).filter(l=>l.includes('=')&&!l.startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1).replace(/^"|"$/g,'')]}))
const e0=Object.fromEntries(fs.readFileSync('.env.local','utf8').split(/\r?\n/).filter(l=>l.includes('=')&&!l.startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1).replace(/^"|"$/g,'')]}))
const B=env.CHATWOOT_URL.replace(/\/$/,''), T=env.CHATWOOT_API_TOKEN
let todos=[], before=null
for (let k=0;k<8;k++){ const m=await (await fetch(`${B}/api/v1/accounts/1/conversations/213/messages${before?`?before=${before}`:''}`,{headers:{api_access_token:T}})).json(); const p=m.payload||[]; if(!p.length) break; todos=[...p,...todos]; before=p[0].id; if(p.length<20) break }
console.log('mensajes',todos.length)
for (const x of todos) console.log(new Date(x.created_at*1000).toISOString().slice(5,16), x.message_type===0?'LEAD ':x.message_type===1?(x.private?'nota ':'bot  '):'sist ', String(x.content||'').replace(/\n/g,' ').slice(0,170))
const H={apikey:e0.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+e0.SUPABASE_SERVICE_ROLE_KEY}
const a=await (await fetch(e0.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/lead_activities?select=type,description,created_at&lead_id=eq.83fe6834-aa0a-470e-a3d1-47b2e2d6a399&order=created_at.asc&limit=80',{headers:H})).json()
console.log('--- actividades'); for (const x of a) console.log(x.created_at.slice(5,16),x.type,String(x.description).replace(/\n/g,' ').slice(0,140))
