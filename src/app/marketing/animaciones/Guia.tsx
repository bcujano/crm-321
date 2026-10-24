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
            <b>HyperFrames:</b> ejemplo base (el estilo de partida), subtítulos y hasta 12 piezas del catálogo. Si no eliges nada, la IA decide con las reglas de la skill: es una buena opción para empezar.
            <br /><b>Remotion:</b> transiciones (se alternan), fuente, subtítulos y efectos. Las «transiciones de cine» y el destello de luz son experimentales: si el render no las soporta, el reel se repite sin ellas y queda anotado.
          </Paso>
          <Paso n={5} titulo="Elige la voz">Con «Escuchar» la oyes antes. La casilla de voz única fuerza la misma voz en todos los personajes.</Paso>
          <Paso n={6} titulo="Crea el reel y espera">La pantalla muestra el costo estimado y los topes antes de crear. El reel aparece abajo, en «En cola» y luego «Generando». Con la conexión a GitHub activa empieza al instante; sin ella, en la siguiente revisión (cada hora). Dibujarlo toma de 5 a 15 minutos.</Paso>
          <Paso n={7} titulo="Revísalo antes de publicar">Cuando diga «Por aprobar»: míralo con sonido, abre «Ver guion» (quién dice qué y qué sonido lleva cada escena) y los fotogramas. Si algo no te convence, «Regenerar» lo vuelve a hacer.</Paso>
          <Paso n={8} titulo="Publica con tu clic">Elige la cuenta de Instagram, «Publicar ahora» o «Programar», y si va también a Facebook. Nada se publica solo.</Paso>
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
