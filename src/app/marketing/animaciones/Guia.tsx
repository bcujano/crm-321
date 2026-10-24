'use client'

// Guía de uso de Animaciones y Reels: escrita solo con lo que el sistema hace hoy. Si cambia algo del flujo, se actualiza aquí.
import type { ReactNode } from 'react'

function Paso({ n, titulo, children }: { n: number; titulo: string; children: ReactNode }) {
  return (
    <li className="flex gap-3 rounded-xl border border-border bg-white p-3">
      <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">{n}</span>
      <div className="grid gap-1 text-sm"><p className="font-medium">{titulo}</p><div className="text-[13px] leading-relaxed text-text-muted">{children}</div></div>
    </li>
  )
}

export function Guia() {
  return (
    <div className="grid max-w-3xl gap-6">
      <section className="grid gap-2">
        <h2 className="text-base font-semibold">Producir un reel, paso a paso</h2>
        <ol className="grid gap-2">
          <Paso n={1} titulo="Escribe el tema">En «¿Sobre qué quieres el contenido?». Mientras más concreto, mejor guion: «cómo freír un huevo sin que salpique» rinde más que «cocina». Los chips de ideas lo rellenan por ti.</Paso>
          <Paso n={2} titulo="Elige duración y nivel">La duración manda: el guion se escribe a esa medida (la voz puede alargarla unos segundos). Nivel 2 «Estándar» = un personaje visible que habla y planos de detalle. Nivel 3 «Avanzado» y 4 «Cortometraje» suman ambientes, diálogo entre personajes y estructura de historia, y cuestan más.</Paso>
          <Paso n={3} titulo="Elige el motor de imagen">
            <b>HyperFrames (recomendado):</b> Claude arma el video con la skill oficial y revisa los fotogramas. <b>Remotion:</b> otra forma de armar el mismo guion, con transiciones y subtítulos propios (solo uso personal). <b>Clásico:</b> el motor anterior, siempre disponible como respaldo.
            <br />Cada motor muestra <b>solo sus controles</b> y no comparten nada: lo que eliges en uno no afecta al otro.
          </Paso>
          <Paso n={4} titulo="Ajusta los controles del motor (opcional)">
            <b>HyperFrames</b> tiene tres ajustes: 1) <b>Ejemplo base</b> = el estilo de TODO el video (tipografía, textura, ritmo); 2) <b>Subtítulos</b>; 3) <b>Efectos y recursos extra</b> = piezas sueltas (transiciones, cámaras, texturas, títulos) que se suman encima, hasta 12. Si no eliges nada, la IA decide con las reglas de la skill: es una buena opción para empezar.
            <br /><b>Remotion:</b> transiciones (se alternan), fuente, subtítulos y efectos. Las «transiciones de cine» y el destello de luz son experimentales: si el render no las soporta, el reel se repite sin ellas y queda anotado.
          </Paso>
          <Paso n={5} titulo="Elige el modelo de IA">
            Es la inteligencia que escribe el guion y, en HyperFrames, arma el video. <b>Equilibrado (Claude Sonnet 5.5)</b> es el punto de partida: costo medido ≈ US$ 0,34 por un reel de 40 s con HyperFrames. <b>Máxima calidad (Claude Opus 5.5)</b> cuesta cerca del doble (estimado por precio, aún sin medir). <b>Económico (Claude Haiku 5.5)</b> cuesta una fracción, con menos calidad. Si el modelo elegido falla, el sistema usa Equilibrado y lo anota. En Remotion y Clásico el modelo solo escribe el guion.
          </Paso>
          <Paso n={6} titulo="Elige la voz">Con «Escuchar» la oyes antes. La casilla de voz única fuerza la misma voz en todos los personajes.</Paso>
          <Paso n={7} titulo="Crea el reel y espera">La pantalla muestra el costo estimado y los topes antes de crear. El reel aparece abajo, en «En cola» y luego «Generando». Con la conexión a GitHub activa empieza al instante; sin ella, en la siguiente revisión (cada hora). Dibujarlo toma de 5 a 15 minutos.</Paso>
          <Paso n={8} titulo="Revísalo antes de publicar">Cuando diga «Por aprobar»: míralo con sonido, abre «Ver guion» (quién dice qué y qué sonido lleva cada escena) y los fotogramas. Si algo no te convence, «Regenerar» lo vuelve a hacer.</Paso>
          <Paso n={9} titulo="Publica con tu clic">Elige la cuenta de Instagram, «Publicar ahora» o «Programar», y si va también a Facebook. Nada se publica solo.</Paso>
        </ol>
      </section>

      <section className="grid gap-2">
        <h2 className="text-base font-semibold">Cuánto cuesta y cómo se controla</h2>
        <ul className="list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-text-muted">
          <li>Cada reel guarda su <b>costo real</b> (IA de texto + voz + render estimado); lo ves en su tarjeta.</li>
          <li>Hay un <b>tope por reel</b>: el motor lleva la cuenta mientras trabaja y, si se acerca al tope, se ahorra (por ejemplo, omite la revisión de fotogramas o usa el compositor de plantillas). Se cambia en Panel de Control → Automatizaciones → «Estudio de reels».</li>
          <li>También hay un <b>tope mensual</b>: al llegar, no se crean más reels hasta subirlo.</li>
          <li>El modo <b>Comparar</b> dibuja el mismo guion con los dos motores; sirve para decidir, no para producir a diario.</li>
        </ul>
      </section>

      <section className="grid gap-2">
        <h2 className="text-base font-semibold">Dónde elijo qué motor genera</h2>
        <p className="text-[13px] leading-relaxed text-text-muted">Justo antes de «Crear reel», en la fila de opciones: <b>Motor de imagen</b> (HyperFrames, Remotion, Comparar o Clásico) y <b>Modelo de IA</b> (Económico, Equilibrado o Máxima calidad). Debajo, una línea resume con qué se va a crear. El <b>Laboratorio de imágenes</b> (pestaña) es otra cosa: manda un mismo pedido a varios generadores de imágenes (OpenAI, Google y gratuitos) y los compara con su tiempo y costo; sirve para elegir qué generador de imágenes usar cuando los reels incluyan arte, no para elegir el motor del video.</p>
      </section>

      <section className="grid gap-2">
        <h2 className="text-base font-semibold">Quién manda: tu panel</h2>
        <p className="text-[13px] leading-relaxed text-text-muted">Lo que eliges en el panel se respeta siempre. El sistema solo te avisa (cuadro amarillo antes de crear) cuando una combinación suele dar mal resultado, y no cambia tus elecciones en silencio. Cada motor lee solo sus propios ajustes, y cada reel guarda los suyos: crear uno nuevo nunca cambia ni pisa a los anteriores. Lo único que puede cambiar solo es un efecto experimental de Remotion que no se pueda dibujar, y queda anotado en la tarjeta.</p>
      </section>

      <section className="grid gap-2">
        <h2 className="text-base font-semibold">Qué se puede romper y cómo resolverlo</h2>
        <div className="overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-surface-alt text-text-muted"><tr><th className="p-2">Qué ves</th><th className="p-2">Causa probable</th><th className="p-2">Qué hacer</th></tr></thead>
            <tbody className="[&_td]:border-t [&_td]:border-border [&_td]:p-2 align-top">
              <tr><td>Voz con avisos «voz de respaldo»</td><td>Google limitó la cuenta (error 429)</td><td>El sistema ya espera y reintenta; si aun así cae, «Regenerar» unos minutos después</td></tr>
              <tr><td>Mucho tiempo en «En cola»</td><td>GitHub revisa la cola cada hora y falta la conexión directa</td><td>Pide al administrador cargar GITHUB_ACTIONS_TOKEN en Vercel (ver abajo) o espera la siguiente hora</td></tr>
              <tr><td>Aviso amarillo «versión con la skill falló»</td><td>La IA no entregó un video válido, o se llegó al tope por reel</td><td>El reel salió en modo plantillas (más simple). Sube el tope en Panel de Control, usa el modelo Equilibrado o «Regenerar»</td></tr>
              <tr><td>Reel «Dibujado con el motor clásico»</td><td>El motor elegido no estaba disponible o falló</td><td>Mira el aviso; «Regenerar». Si se repite, avisa al administrador con el texto del aviso</td></tr>
              <tr><td>Remotion tarda más de 8 minutos extra</td><td>Transición de cine o destello de luz colgaron el render</td><td>Se repite solo sin ellos; la próxima vez no los marques</td></tr>
              <tr><td>Error «Tope mensual alcanzado»</td><td>Gasto del mes en reels al límite</td><td>Panel de Control → Automatizaciones → «Estudio de reels»</td></tr>
              <tr><td>El video se ve recargado</td><td>Ejemplo base + muchas piezas extra</td><td>Quita las piezas extra y deja solo el ejemplo base</td></tr>
              <tr><td>Texto tapado o cortado en una escena</td><td>La IA lo compuso mal (el aviso del chequeo lo anota)</td><td>«Regenerar»; si es recurrente, prueba el modelo de Máxima calidad</td></tr>
            </tbody>
          </table>
        </div>
        <p className="text-[12px] text-text-muted"><b>Conexión directa con GitHub (una sola vez, administrador):</b> crear en GitHub una llave «fine-grained» solo para el repositorio postpro-321 con permiso Actions: lectura y escritura, guardarla en Vercel como GITHUB_ACTIONS_TOKEN y volver a desplegar.</p>
      </section>

      <section className="grid gap-2">
        <h2 className="text-base font-semibold">Si algo sale mal</h2>
        <ul className="list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-text-muted">
          <li><b>Se queda mucho en «En cola»:</b> falta la conexión directa con GitHub o está esperando la revisión horaria. El aviso al crear lo dice.</li>
          <li><b>El reel salió simple o con plantillas:</b> mira el aviso amarillo en su tarjeta; el motivo queda anotado en la tarjeta (aviso amarillo) y el reel sale con el motor de respaldo.</li>
          <li><b>Error de generación:</b> el mensaje dice el motivo; «Regenerar» lo vuelve a intentar desde cero (cuenta como un reel nuevo en el gasto).</li>
          <li><b>Lo que ves no te gusta:</b> cambia el tema, el nivel o los controles del motor y vuelve a crear; cada reel es independiente y no pisa a los anteriores.</li>
        </ul>
      </section>
    </div>
  )
}
