"""Arma un reel motion graphics vertical (1080x1920) con HyperFrames: voz + tiempos + composición + render + audio.

Uso:
    python armar_motion.py guion.json salida.mp4 [--fotos carpeta] [--voz es-EC-AndreaNeural] [--audios carpeta] [--musica pista.mp3]
                           [--acento "#B5543B"] [--calidad draft|looks|delivery] [--proyecto carpeta_de_trabajo]

guion.json: {"estilo": "plano|recorrido|cifras|comparativa", "gancho": "...", "escenas": ["..."], "cierre": "...",
             "precio": "$168.000", "lugar": "...", "contacto": "...",
             "ambientes": [{"nombre": "Sala", "m2": 34}], "datos": [{"etq": "dormitorios", "valor": 3, "unidad": ""}],
             "compara": {"etqA": "Cuota mensual", "a": 620, "etqB": "Arriendo similar", "b": 750, "unidad": "dólares al mes", "prefijo": "$"}}
Necesita: Python 3.10+, Node 22+, Google Chrome, ffmpeg y ffprobe en el PATH, y para la voz gratis `pip install edge-tts`.
HyperFrames (Apache-2.0) se descarga solo con npx la primera vez. Licencia del kit: uso personal (Licencia.txt).
"""
from __future__ import annotations

import argparse
import asyncio
import json
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from armar_reel import EXT_FOTO, duracion, ffmpeg, repartir, voz_edge  # noqa: E402

HYPERFRAMES = "hyperframes@0.8.188"
RAIZ = Path(__file__).resolve().parent.parent
ESTILOS = ("plano", "recorrido", "cifras", "comparativa")


def npx(*args: str, cwd: Path) -> subprocess.CompletedProcess:
    exe = shutil.which("npx") or shutil.which("npx.cmd")
    if not exe:
        raise SystemExit("Falta Node.js (npx). Instálalo desde nodejs.org (versión 22 o más nueva).")
    return subprocess.run([exe, "-y", HYPERFRAMES, *args], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Reel motion graphics inmobiliario con HyperFrames.")
    ap.add_argument("guion")
    ap.add_argument("salida")
    ap.add_argument("--fotos")
    ap.add_argument("--voz", default="es-MX-DaliaNeural")
    ap.add_argument("--audios", help="tu voz: 01.mp3, 02.mp3… una por bloque (gancho, escenas, cierre)")
    ap.add_argument("--musica")
    ap.add_argument("--volumen-musica", type=float, default=0.12)
    ap.add_argument("--acento", default="#B5543B")
    ap.add_argument("--calidad", default="looks", choices=["draft", "looks", "delivery"])
    ap.add_argument("--proyecto", help="carpeta de trabajo (por defecto, junto a la salida)")
    a = ap.parse_args()
    for b in ("ffmpeg", "ffprobe"):
        if not shutil.which(b):
            raise SystemExit(f"Falta {b}. En Windows: winget install Gyan.FFmpeg · en Mac: brew install ffmpeg")

    g = json.loads(Path(a.guion).read_text(encoding="utf-8"))
    estilo = str(g.get("estilo", "recorrido")).lower()
    if estilo not in ESTILOS:
        raise SystemExit(f"Estilo «{estilo}» no existe. Usa uno de: {', '.join(ESTILOS)} (o armar_reel.py para el estilo de fotos).")
    bloques = ([{"tipo": "gancho", "texto": g["gancho"]}] if g.get("gancho") else []) + \
              [{"tipo": "escena", "texto": t} for t in g.get("escenas", [])] + \
              ([{"tipo": "cierre", "texto": g["cierre"]}] if g.get("cierre") else [])
    if not 2 <= len(bloques) <= 12:
        raise SystemExit("El guion debe tener entre 2 y 12 bloques (gancho, escenas y cierre).")
    propios = sorted(p for p in Path(a.audios).iterdir() if p.is_file()) if a.audios else []
    if a.audios and len(propios) < len(bloques):
        raise SystemExit(f"Hay {len(bloques)} bloques y solo {len(propios)} audios en {a.audios}.")

    salida = Path(a.salida).resolve()
    proy = Path(a.proyecto).resolve() if a.proyecto else salida.with_suffix("")
    if proy.exists():
        shutil.rmtree(proy / "assets", ignore_errors=True)
    (proy / "assets" / "voz").mkdir(parents=True, exist_ok=True)

    # 1. Voz de cada bloque, su duración y cuándo suena cada palabra
    t = 0.0
    for i, e in enumerate(bloques):
        mp3 = proy / "assets" / "voz" / f"{i:02d}.mp3"
        if propios:
            shutil.copy(propios[i], mp3)
            marcas = repartir(e["texto"], duracion(mp3))
        else:
            marcas = asyncio.run(voz_edge(e["texto"], a.voz, mp3)) or repartir(e["texto"], duracion(mp3))
        d = duracion(mp3)
        e["dur"] = d + (0.3 if i < len(bloques) - 1 else 1.8)
        e["ini"], e["fin"] = round(t, 3), round(t + e["dur"], 3)
        e["marcas"] = [{"p": p, "ini": round(t + x, 3), "fin": round(t + y, 3)} for p, x, y in marcas]
        e["voz"] = mp3
        t += e["dur"]
    total = round(t, 3)
    print(f"Voz lista: {len(bloques)} bloques, {total:.1f} s")

    # 2. Proyecto de HyperFrames: plantilla + motor + datos + fotos
    for f in ("index.html", "motor.js"):
        shutil.copy(RAIZ / "plantilla" / f, proy / f)
    fotos = []
    if a.fotos:
        for k, p in enumerate(sorted(x for x in Path(a.fotos).iterdir() if x.suffix.lower() in EXT_FOTO)[:12]):
            destino = proy / "assets" / f"foto{k:02d}{p.suffix.lower()}"
            shutil.copy(p, destino)
            fotos.append(f"assets/{destino.name}")
    if estilo == "recorrido" and not fotos:
        raise SystemExit("El estilo «recorrido» necesita fotos (--fotos carpeta).")
    datos = {
        "estilo": estilo, "acento": a.acento, "precio": g.get("precio", ""), "lugar": g.get("lugar", ""), "contacto": g.get("contacto", ""),
        "ambientes": g.get("ambientes", []), "datos": g.get("datos", []), "compara": g.get("compara"),
        "escenas": [{k: e[k] for k in ("tipo", "texto", "ini", "fin", "marcas")} for e in bloques], "fotos": fotos,
    }
    (proy / "datos.js").write_text("window.DATOS = " + json.dumps(datos, ensure_ascii=False) + ";\n", encoding="utf-8")
    html = (proy / "index.html").read_text(encoding="utf-8")
    html = html.replace("__DURACION__", f"{total:.3f}").replace("__FOTOS__", "".join(f'<img src="{f}" alt="">' for f in fotos))
    (proy / "index.html").write_text(html, encoding="utf-8")
    if not (proy / "hyperframes.json").exists():
        (proy / "hyperframes.json").write_text(json.dumps({"name": "reel-inmo"}), encoding="utf-8")

    # 3. Revisión y render (cuadro por cuadro en Chrome, sin grabar la pantalla)
    r = npx("check", "--json", cwd=proy)
    if r.returncode:
        raise SystemExit(f"HyperFrames encontró errores en la composición:\n{(r.stdout + r.stderr)[-1500:]}")
    mudo = proy / "mudo.mp4"
    r = npx("render", "--quality", a.calidad, "--output", str(mudo), cwd=proy)
    if r.returncode or not mudo.exists():
        raise SystemExit(f"HyperFrames no pudo renderizar:\n{(r.stdout + r.stderr)[-1500:]}")
    print(f"Video listo ({a.calidad}); mezclando el audio…")

    # 4. Audio: cada voz en su momento + música baja
    ent, mezcla, n = [], [], len(bloques)
    for i, e in enumerate(bloques):
        ent += ["-i", str(e["voz"])]
        ms = int(e["ini"] * 1000)
        mezcla.append(f"[{i + 1}:a]aresample=48000,adelay={ms}|{ms}[a{i}]")
    voces = "".join(f"[a{i}]" for i in range(n))
    if a.musica:
        ent += ["-stream_loop", "-1", "-i", a.musica]
        mezcla.append(f"[{n + 1}:a]aresample=48000,volume={a.volumen_musica},atrim=0:{total:.3f}[m]")
        mezcla.append(f"{voces}[m]amix=inputs={n + 1}:normalize=0:duration=longest,loudnorm=I=-15:TP=-1.5[au]")
    else:
        mezcla.append(f"{voces}amix=inputs={n}:normalize=0:duration=longest,loudnorm=I=-15:TP=-1.5[au]")
    ffmpeg("-i", str(mudo), *ent, "-filter_complex", ";".join(mezcla), "-map", "0:v", "-map", "[au]",
           "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", f"{total:.3f}", "-movflags", "+faststart", str(salida))
    print(f"Listo: {salida} ({total:.1f} s, 1080x1920, estilo {estilo}). Proyecto editable en {proy}")


if __name__ == "__main__":
    main()
