import fs from 'fs'
const env = Object.fromEntries(fs.readFileSync('.env.local','utf8').split(/\r?\n/).filter(l=>l.includes('=')&&!l.startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1).replace(/^"|"$/g,'')]}))
const U=env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/', H={apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY,'Content-Type':'application/json',Prefer:'return=representation'}
const ex=await (await fetch(U+'follow_up_sequences?select=*&limit=1',{headers:H})).json(); console.log(Object.keys(ex[0]||{}))
const filas=[
 {codigo:'post_nuevo',name:'Lead nuevo sin conversar',descripcion:'Para quien dejó sus datos y aún no conversó: primer paso, valor, pregunta al «no» y un audio. Luego nutrición perpetua.',color:'#0ea5e9',trigger_stage:'nuevo',is_active:true,messages:[{day:1,message:'Preguntar en qué punto está (terreno, busca terreno o cotiza)'},{day:3,message:'Ofrecer una guía corta y útil'},{day:7,message:'Pregunta orientada al no: ¿sería mala idea contarte cómo lo haríamos?'},{day:14,message:'Audio corto de Byron (se envía al tocar el botón)'}]},
 {codigo:'post_calificado',name:'Lead calificado',descripcion:'Ya sabemos qué necesita: llevarlo a una llamada, mostrar el costo de esperar, adelantar su duda y dar la voz de Byron. Luego nutrición perpetua.',color:'#8b5cf6',trigger_stage:'calificado',is_active:true,messages:[{day:2,message:'Proponer llamada de 15 min con dos opciones'},{day:6,message:'Costo real de esperar, sin presión'},{day:12,message:'Responder la duda más común antes de que la diga'},{day:20,message:'Mensaje de voz de Byron (se envía al tocar el botón)'}]},
 {codigo:'post_negociacion',name:'En negociación',descripcion:'Cercano al cierre: descubrir la objeción real, resumir lo acordado, pedir la decisión con un paso concreto y ofrecer salida digna. Luego nutrición perpetua.',color:'#f59e0b',trigger_stage:'negociacion',is_active:true,messages:[{day:1,message:'¿Qué es lo que más pesa en tu decisión?'},{day:4,message:'Resumen de lo acordado y confirmación'},{day:9,message:'Pedir el siguiente paso concreto (fecha de arranque)'},{day:16,message:'Salida digna: revisar juntos o retomar más adelante'}]},
 {codigo:'perdido_nutricion',name:'Perdido: nutrición de largo plazo',descripcion:'Un lead cerrado como perdido no se abandona: vuelve a escuchar de nosotros cada 30 a 45 días con valor, hasta que pida que no lo contactemos.',color:'#64748b',trigger_stage:'cerrado_perdido',is_active:true,messages:[{day:30,message:'Retomar con calidez, sin presión'}]},
]
for(const f of filas){
  const ya=await (await fetch(U+`follow_up_sequences?codigo=eq.${f.codigo}&select=id`,{headers:H})).json()
  if(ya.length){console.log('ya existe',f.codigo);continue}
  const r=await fetch(U+'follow_up_sequences',{method:'POST',headers:H,body:JSON.stringify(f)}); console.log(f.codigo,r.status,(await r.text()).slice(0,200))
}
// la reactivación antigua (finita) queda apagada hasta que Byron encienda la cadencia desde el Panel de Control
const r=await fetch(U+'automatizaciones?clave=eq.reactivacion',{method:'PATCH',headers:H,body:JSON.stringify({activa:false,config:{max_por_dia:10}})}); console.log('auto',r.status)
