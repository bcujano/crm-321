#!/bin/bash
# Paso «Ignored Build Step» de Vercel (vercel.json → ignoreCommand). Byron, 2026-11-19: «estás mandando muchos despliegues a Vercel».
# Salida 0 = NO desplegar (el cambio no toca la app). Salida 1 = desplegar. Nunca otro código: Vercel marca Error con cualquier otro
# y deja producción trabada (pasó el 19-nov: «fatal: bad object» cuando el último despliegue quedó fuera del clon superficial).
#
# Compara contra el último despliegue bueno de la rama (VERCEL_GIT_PREVIOUS_SHA), no contra el commit anterior: si se suben varios
# commits juntos, cuenta el código de todos. Si ese commit no está en el clon, lo intenta traer; si no puede, despliega.
#
# No afectan a la app en producción: documentos, migraciones SQL (las pega Byron), scripts sueltos, respaldos de n8n y de Supabase,
# la revisión automática de GitHub y las notas de sesiones. Revisado: la app solo lee en ejecución src/ y public/.

prev="$VERCEL_GIT_PREVIOUS_SHA"
if [ -z "$prev" ]; then echo "Sin despliegue anterior: se despliega."; exit 1; fi

if ! git cat-file -e "${prev}^{commit}" 2>/dev/null; then
  git fetch -q --deepen=500 origin 2>/dev/null || git fetch -q --unshallow origin 2>/dev/null || true
fi
if ! git cat-file -e "${prev}^{commit}" 2>/dev/null; then
  echo "El último despliegue (${prev:0:8}) no está en el clon: se despliega por si acaso."; exit 1
fi

if git diff --quiet "$prev" HEAD -- . \
  ':(exclude)docs' ':(exclude)sql' ':(exclude)scripts' ':(exclude)n8n' ':(exclude)supabase' \
  ':(exclude).github' ':(exclude).claude' ':(exclude)orquesta' ':(exclude)*.md'; then
  echo "Desde ${prev:0:8} solo cambiaron documentos, SQL o scripts: no se despliega."; exit 0
fi
echo "Hay cambios de la app desde ${prev:0:8}: se despliega."; exit 1
