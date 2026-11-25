#!/usr/bin/env bash
# Renderiza el video «fideicomiso» de /aportantes con HyperFrames (HTML + GSAP → MP4). Uso: bash scripts/videos-aportantes/fideicomiso/render.sh
# Requiere Node 22+, Chrome y FFmpeg. Copia GSAP y la fuente Anton a una carpeta temporal (no se guardan en git) y deja el MP4 en
# la carpeta de trabajo indicada (por defecto ./salida-videos). Subirlo a Storage lo hace una persona con las llaves (ver docs/handoff/webs-landings.md).
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$(cd "$AQUI/../../.." && pwd)"
SALIDA="${1:-$RAIZ/salida-videos}"; TMP="$(mktemp -d)"
cp "$AQUI/index.html" "$TMP/index.html"; cp "$RAIZ/node_modules/gsap/dist/gsap.min.js" "$TMP/gsap.min.js"; cp "$RAIZ/src/fuentes/anton-latin-400-normal.woff2" "$TMP/anton.woff2"; cp "$RAIZ/src/fuentes/inter-latin-wght-normal.woff2" "$TMP/inter.woff2"
cd "$TMP"; echo '{"name":"fideicomiso","private":true,"type":"module"}' > package.json
npx --yes hyperframes@0.8.188 init . --non-interactive >/dev/null 2>&1 || true
cp "$AQUI/index.html" "$TMP/index.html"
npx --yes hyperframes@0.8.188 check
mkdir -p "$SALIDA"; npx --yes hyperframes@0.8.188 render --quality "${CALIDAD:-draft}" --output "$SALIDA/fideicomiso.mp4"
echo "Listo: $SALIDA/fideicomiso.mp4"
