# Videos explicativos de /aportantes (HyperFrames)

Cada video es una composición HTML + GSAP (1920×1080, 30 fps) con la misma paleta y letra que la landing (noche, lava, lima, Anton).
Reglas del oficio: `docs/32-hyperframes-remotion.md`. Motor elegido: HyperFrames (Apache-2.0, vendible); Remotion queda de referencia.

- `fideicomiso/` — «Qué es el fideicomiso y cómo protege tu aporte», 42 s, 6 pasos (igual que la animación del popup `fideicomiso`).
- Render: `bash scripts/videos-aportantes/fideicomiso/render.sh [carpeta]` → `fideicomiso.mp4` (≈2,6 MB en calidad `draft`; `CALIDAD=delivery` para el final).
  Necesita Node 22+, Chrome y FFmpeg; copia GSAP y las fuentes a una carpeta temporal. `check` debe dar 0 errores antes de renderizar.
- **Los MP4 no se suben a git** (regla de #106). Se suben a Storage y la URL se pone en `video` de la explicación (`src/data/aportantes-explicaciones.ts`);
  mientras no haya `video`, el popup muestra la animación propia, que cuenta lo mismo.
- Siguientes (misma plantilla, otros textos): `reparto`, `quien`, `normativa`, `papeles`, `camino`, `predio`, `construccion` (los textos están en el archivo de explicaciones).
