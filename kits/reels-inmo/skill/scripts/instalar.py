"""Instalador y prueba de humo: deja la máquina lista y comprueba que un reel de 3 segundos se renderiza de punta a punta.

Uso:  python instalar.py
Revisa Node, Python, numpy, ffmpeg, ffprobe y Chrome; instala numpy, edge-tts y pillow si faltan; mira si hay llave de Google (Gemini)
y si Claude Code está disponible; y renderiza un clip de prueba con HyperFrames. Al final dice qué falta, en palabras.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HYPERFRAMES = "hyperframes@0.10.39"
ok_ = lambda s: print("  ✓", s)  # noqa: E731
mal = lambda s: print("  ✗", s)  # noqa: E731


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    faltan: list[str] = []
    print("Comprobando tu equipo…")
    if sys.version_info >= (3, 10):
        ok_(f"Python {sys.version.split()[0]}")
    else:
        mal("Necesitas Python 3.10 o más nuevo"); faltan.append("Python 3.10+")
    node = shutil.which("node")
    if node:
        v = subprocess.run([node, "--version"], capture_output=True, text=True).stdout.strip()
        (ok_ if int(v.lstrip("v").split(".")[0]) >= 22 else mal)(f"Node {v} (se necesita 22 o más)")
        if int(v.lstrip("v").split(".")[0]) < 22:
            faltan.append("Node 22+")
    else:
        mal("Falta Node.js (Windows: winget install OpenJS.NodeJS.LTS · Mac: brew install node)"); faltan.append("Node.js")
    for b in ("ffmpeg", "ffprobe"):
        if shutil.which(b):
            ok_(b)
        else:
            mal(f"Falta {b} (Windows: winget install Gyan.FFmpeg · Mac: brew install ffmpeg)"); faltan.append(b)
    chrome = any(Path(p).exists() for p in (os.environ.get("PROGRAMFILES", "") + r"\Google\Chrome\Application\chrome.exe", os.environ.get("PROGRAMFILES(X86)", "") + r"\Google\Chrome\Application\chrome.exe", "/Applications/Google Chrome.app")) or shutil.which("google-chrome") or shutil.which("chromium")
    (ok_ if chrome else mal)("Google Chrome" if chrome else "No encuentro Chrome (HyperFrames baja el suyo la primera vez; si falla, instala Chrome)")
    for mod, pip in (("numpy", "numpy"), ("edge_tts", "edge-tts"), ("PIL", "pillow")):
        try:
            __import__(mod); ok_(pip)
        except ImportError:
            print(f"  … instalando {pip}")
            r = subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", pip], capture_output=True, text=True)
            (ok_ if r.returncode == 0 else mal)(pip)
            if r.returncode:
                faltan.append(pip)
    if os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"):
        ok_("Llave de Google (Gemini) lista: la voz será la natural")
    else:
        mal("No hay GEMINI_API_KEY: la voz sería la gratis de Edge (más robótica). Saca una llave gratis en aistudio.google.com/apikey y ponla en la variable GEMINI_API_KEY")
    (ok_ if shutil.which("claude") else mal)("Claude Code disponible (opcional para el armador local)" if shutil.which("claude") else "Claude Code no está en el PATH (necesario solo para el armador local con tu plan)")
    if faltan or not node:
        print("\nFalta instalar:", ", ".join(faltan), "· corrige y vuelve a correr este instalador.")
        sys.exit(1)
    print("\nPrueba de humo: un reel de 3 segundos…")
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as td:
        p = Path(td)
        (p / "index.html").write_text('<!doctype html><html><head><meta charset="utf-8"><script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>'
            '<style>html,body{margin:0;width:1080px;height:1920px;background:#F5B800}#t{position:absolute;left:80px;top:700px;font:700 220px Oswald;color:#111}</style></head><body>'
            '<div id="root" data-composition-id="main" data-start="0" data-duration="3" data-width="1080" data-height="1920"><div id="e" class="clip" data-start="0" data-duration="3">'
            '<div id="t">LISTO</div></div></div><script>window.__timelines=window.__timelines||{};const tl=gsap.timeline({paused:true});'
            'tl.fromTo("#t",{opacity:0,filter:"blur(10px)"},{opacity:1,filter:"blur(0px)",duration:0.3,ease:"power4.out"},0.05);window.__timelines["main"]=tl;tl.seek(0);</script></body></html>', encoding="utf-8")
        (p / "hyperframes.json").write_text(json.dumps({"paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}, "media": {"autoProxy": True}}), encoding="utf-8")
        (p / "meta.json").write_text(json.dumps({"id": "humo", "name": "humo"}), encoding="utf-8")
        npx = shutil.which("npx") or shutil.which("npx.cmd")
        r = subprocess.run([npx, "-y", HYPERFRAMES, "render", "--quality", "draft", "--output", str(p / "humo.mp4")], cwd=p, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode == 0 and (p / "humo.mp4").exists() and (p / "humo.mp4").stat().st_size > 5000:
            ok_("HyperFrames renderiza en tu equipo")
        else:
            mal("HyperFrames no pudo renderizar:\n" + (r.stdout + r.stderr)[-800:]); sys.exit(1)
    print("\nTodo listo. Pide tu primer reel: «Hazme un reel de esta propiedad» con tus datos y tus fotos.")


if __name__ == "__main__":
    main()
