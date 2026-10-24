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
          <Paso n={1} titulo="Mira la franja «Estudio»">Arriba del formulario dice por dónde saldrá el reel: <b>tu PC</b> (Claude Code con tu plan Max, sin costo de Claude), la nube con Claude por API, la nube con OpenAI o el motor clásico. Para usar tu PC, enciende <code>estudio-local.cmd</code> en la carpeta postpro-321.</Paso>
          <Paso n={2} titulo="Escribe tu prompt como en Claude Code">Con tus palabras y con detalle: la historia, para quién es, el estilo (por ejemplo «animación 3D cálida», «cine documental», «tipografía en movimiento»), el tono, la música, cómo debe cerrar. Hasta 4.000 caracteres. La pestaña <b>Biblioteca → Prompts</b> trae recetas listas («Usar como prompt»).</Paso>
          <Paso n={3} titulo="Elige el motor">
            <b>HyperFrames</b> o <b>Remotion</b>: un agente arma el reel con la skill oficial completa (la misma que usas en Claude Code), con voz de Google, arte generado, música y efectos. El <b>Clásico</b> son las plantillas viejas del sistema: solo como respaldo.
          </Paso>
          <Paso n={4} titulo="Adjunta lo que quieras (opcional)">Desde <b>Biblioteca</b>: un estilo o plantilla, elementos del catálogo, un personaje con su hoja de referencia, tu marca (colores, fuentes, logo) o tus archivos (fotos, videos, música). Nada es obligatorio: el agente solo usa lo adjuntado y, si no adjuntas nada, decide él.</Paso>
          <Paso n={5} titulo="Duración y voz">La duración es un objetivo, no un relleno. La voz es la del narrador (con «Escuchar» la oyes antes).</Paso>
          <Paso n={6} titulo="Ajustes del motor (opcional)">En «Ajustes opcionales» puedes sugerir piezas del catálogo de HyperFrames o transiciones y fuentes de Remotion. Son pistas para el agente, no órdenes rígidas.</Paso>
          <Paso n={7} titulo="Crea y sigue el avance">El reel aparece en la lista de Reels con el paso en que va. Con tu PC encendida empieza en segundos; un reel con agente toma unos minutos más que el clásico porque revisa y corrige su trabajo.</Paso>
          <Paso n={8} titulo="Revisa">Cuando diga «Por aprobar»: mira el video, las <b>Notas del agente</b> (qué hizo y qué piezas usó), los fotogramas y por dónde salió (tu PC o la nube) y cuánto costó.</Paso>
          <Paso n={9} titulo="Publica con tu clic">Elige la cuenta de Instagram, «Publicar ahora» o «Programar». Nada se publica solo.</Paso>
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
        <p className="text-[13px] leading-relaxed text-text-muted">Justo antes de «Crear reel», en la fila de opciones: <b>Motor de imagen</b> (HyperFrames, Remotion o Clásico) y <b>Modelo si tu PC no está</b> (el que usa la nube por API). Debajo, una línea resume con qué se va a crear. El <b>Laboratorio de imágenes</b> (pestaña) es otra cosa: manda un mismo pedido a varios generadores de imágenes (OpenAI, Google y gratuitos) y los compara con su tiempo y costo; sirve para elegir qué generador de imágenes usar cuando los reels incluyan arte, no para elegir el motor del video.</p>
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
              <tr><td>La franja dice «Tu PC apagada»</td><td>El estudio local no está encendido</td><td>Doble clic en estudio-local.cmd (postpro-321). Sin él, el reel sale por la nube y cobra por API</td></tr>
              <tr><td>«Antes falló: tu PC (límite del plan alcanzado)»</td><td>Se acabó el cupo de tu plan Max por ahora</td><td>El reel salió por la nube; Max se renueva solo en unas horas</td></tr>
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
