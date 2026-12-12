"""Control de calidad: lo que se mide antes y después de renderizar. Un reel con errores no se entrega.

Uso:  python revisar.py [proyecto]                 (antes del render: contrato de HyperFrames, voz y sonido)
      python revisar.py [proyecto] --video reel.mp4 (después: sonido medido, tramos quietos y hoja de planos)
Escribe REVISION-AUTO.md. Tú lo lees y escribes la revisión de director (P0/P1/P2) en REVIEW.md (ver referencias/metodo.md §7).
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

HYPERFRAMES = "hyperframes@0.10.39"
IGNORAR = {"nested_structure_needs_subcomposition", "composition_file_too_large", "timeline_track_too_dense", "film_silent"}   # film_silent: el sonido se mezcla en el render


def npx(*args: str, cwd: Path) -> subprocess.CompletedProcess:
    exe = shutil.which("npx") or shutil.which("npx.cmd")
    if not exe:
        raise SystemExit("Falta Node.js (npx).")
    return subprocess.run([exe, "-y", HYPERFRAMES, *args], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")


def hallazgos(salida: str) -> tuple[bool, list[tuple[str, str, str, str]]]:
    try:
        d = json.loads(salida[salida.index("{"): salida.rindex("}") + 1])
    except (ValueError, json.JSONDecodeError):
        return False, [("error", "salida", salida[-300:], "")]
    out: list[tuple[str, str, str, str]] = []

    def rec(x):
        if isinstance(x, dict):
            if x.get("severity") in ("error", "warning") and x.get("code") not in IGNORAR:
                out.append((x["severity"], str(x.get("code")), str(x.get("message"))[:140], str(x.get("selector", ""))))
            for v in x.values():
                rec(v)
        elif isinstance(x, list):
            for v in x:
                rec(v)
    rec(d)
    return bool(d.get("ok")), out


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("proyecto", nargs="?", default=".")
    ap.add_argument("--video")
    a = ap.parse_args()
    proy = Path(a.proyecto).resolve()
    lineas = ["# Revisión automática", ""]
    fallos = 0
    # 1 · contrato y legibilidad (HyperFrames check)
    if (proy / "index.html").exists():
        ok, h = hallazgos((lambda r: r.stdout + r.stderr)(npx("check", "--json", cwd=proy)))
        errores = [x for x in h if x[0] == "error"]
        fallos += len(errores)
        zona = [x for x in h if x[1] == "outside_safe_zone" and not x[3].startswith(("#c", "#caps", ".cw", ".cg"))]
        otros = [x for x in h if x[0] != "error" and x[1] != "outside_safe_zone"]
        lineas += [f"## Contrato de HyperFrames: {'OK' if ok and not errores else 'CON ERRORES'}"]
        lineas += [f"- **ERROR** `{c}` {m} {sel}" for s, c, m, sel in errores]
        lineas += [f"- aviso `{c}` {m} {sel}" for s, c, m, sel in otros[:15]]
        if zona:
            lineas.append(f"- aviso `outside_safe_zone`: {len(zona)} elementos fuera de la zona segura de alguna app (borde derecho de TikTok, inferior de Reels). Los subtítulos del kit ya se excluyen. Mira cuáles: " + ", ".join(sorted({x[3] for x in zona})[:8]))
        lineas.append("")
    # 2 · voz y tiempos
    vj = proy / "voz.json"
    if vj.exists():
        v = json.loads(vj.read_text(encoding="utf-8"))
        con_voz = [e for e in v["escenas"] if e.get("texto")]
        lineas += [f"## Voz: {len(con_voz)} planos con voz ({v.get('motor')}), {v['total_voz']:.1f} s"]
        if v.get("motor") != "gemini":
            lineas.append("- AVISO: no es la voz de Gemini; con tu llave de Google suena más natural.")
        if not con_voz:
            fallos += 1; lineas.append("- **ERROR** no hay voz: un reel mudo no se entrega.")
        lineas.append("")
    else:
        fallos += 1; lineas += ["## Voz", "- **ERROR** falta voz.json (corre voz.py).", ""]
    if not (proy / "assets" / "audio.wav").exists():
        fallos += 1; lineas += ["## Sonido", "- **ERROR** falta assets/audio.wav (corre sonido.py).", ""]
    # 3 · el video renderizado
    if a.video:
        vid = (proy / a.video).resolve()
        ff = shutil.which("ffmpeg") or "ffmpeg"
        r = subprocess.run([ff, "-hide_banner", "-i", str(vid), "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace")
        lufs = re.findall(r"I:\s+(-?\d+\.\d+) LUFS", r.stderr)
        pico = re.findall(r"Peak:\s+(-?\d+\.\d+) dBFS", r.stderr)
        lineas += ["## Sonido medido (no escuchado)"]
        if lufs:
            li = float(lufs[-1])
            lineas.append(f"- Volumen integrado: {li:.1f} LUFS (objetivo −14 a −16) {'OK' if -17 <= li <= -12 else '**FUERA DE RANGO**'}")
            if not -17 <= li <= -12:
                fallos += 1
        if pico:
            lineas.append(f"- Pico real: {float(pico[-1]):.1f} dBFS {'OK' if float(pico[-1]) <= -0.5 else '**RECORTA**'}")
        else:
            lineas.append("- No pude medir el pico.")
        z = subprocess.run([ff, "-hide_banner", "-i", str(vid), "-vf", "freezedetect=n=0.003:d=1", "-an", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace")
        inicios = [float(x) for x in re.findall(r"freeze_start: ([\d.]+)", z.stderr)]
        durs = [float(x) for x in re.findall(r"freeze_duration: ([\d.]+)", z.stderr)]
        total_v = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(vid)], capture_output=True, text=True).stdout.strip() or 0)
        lineas += ["", "## Tramos quietos (≥ 1 s sin cambio visible)"]
        hubo = False
        for k, ini in enumerate(inicios):
            dur = durs[k] if k < len(durs) else total_v - ini
            if ini + dur >= total_v - 0.3 and dur <= 3.2:
                lineas.append(f"- cierre sostenido desde {ini:.1f} s ({dur:.1f} s): correcto si es el cierre con el contacto")
            else:
                hubo = True
                lineas.append(f"- **desde {ini:.1f} s durante {dur:.1f} s** → agrega ahí una acción grande (un sello, un corte, la cámara que acerca)")
        if not inicios:
            lineas.append("- ninguno")
        if hubo:
            fallos += 1
        if vj.exists():
            sheet = vid.with_name("planos.jpg")
            tiempos = []
            for e in v["escenas"]:
                tiempos += [e["ini"] + 0.15, (e["ini"] + e["fin"]) / 2]
            try:
                from PIL import Image  # noqa: PLC0415
                ims = []
                for k, t in enumerate(tiempos):
                    p = vid.with_name(f"_q{k}.jpg")
                    subprocess.run([ff, "-y", "-loglevel", "error", "-ss", f"{t:.2f}", "-i", str(vid), "-frames:v", "1", "-vf", "scale=216:-2", str(p)], check=False)
                    if p.exists():
                        ims.append(Image.open(p)); 
                if ims:
                    w, h = ims[0].size
                    cols = min(10, len(ims)); filas = (len(ims) + cols - 1) // cols
                    sh = Image.new("RGB", (w * cols, h * filas), "white")
                    for k, im in enumerate(ims):
                        sh.paste(im, ((k % cols) * w, (k // cols) * h))
                    sh.save(sheet)
                    for k in range(len(tiempos)):
                        vid.with_name(f"_q{k}.jpg").unlink(missing_ok=True)
                    lineas += ["", f"## Hoja de planos: {sheet.name} (cada plano al empezar y a la mitad). Ábrela y descríbela como un desconocido."]
            except ImportError:
                lineas += ["", "(Instala Pillow para la hoja de planos: pip install pillow)"]
    lineas += ["", f"**Errores que impiden entregar: {fallos}**"]
    (proy / "REVISION-AUTO.md").write_text("\n".join(lineas), encoding="utf-8")
    print("\n".join(lineas))
    sys.exit(1 if fallos else 0)


if __name__ == "__main__":
    main()
