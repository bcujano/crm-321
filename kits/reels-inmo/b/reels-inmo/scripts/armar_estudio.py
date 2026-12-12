"""Estudio de reels inmobiliarios (versión para Claude Code): de la ficha de una propiedad a un reel de nivel fábrica.

  ficha.json ──► director (tu Claude, Opus o Sonnet) ──► storyboard ──► voz de Gemini (tu llave) ──► música + efectos ──► HyperFrames ──► reel.mp4

Uso:
    python armar_estudio.py ficha.json reel.mp4 --modelo opus|sonnet [--fotos carpeta] [--duracion 35] [--voz Kore]
                            [--guion storyboard.json] [--calidad draft|looks|delivery] [--proyecto carpeta]

El director usa TU plan de Claude (Claude Code en modo no interactivo, con el modelo que elijas). La voz usa TU llave de Google
(variable GEMINI_API_KEY, gratis en aistudio.google.com/apikey); sin llave, cae a la voz gratis de Microsoft Edge (suena menos natural).
Necesita: Claude Code, Python 3.10+, numpy, Node 22+, Google Chrome, ffmpeg y ffprobe. HyperFrames (Apache-2.0) se descarga solo con npx.
Licencia del kit: uso personal (Licencia.txt).
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import estudio_audio as A  # noqa: E402

HYPERFRAMES = "hyperframes@0.8.188"
RAIZ = Path(__file__).resolve().parent.parent
PLANTILLAS = {"pregunta", "texto_grande", "emoji_texto", "persona", "dialogo", "paso", "dato", "comparar", "cta", "foto", "plano", "barras"}
SFX_BASE = {"pregunta": "pop", "texto_grande": "pop", "emoji_texto": "pop", "paso": "tick", "dato": "pop", "comparar": "pop", "cta": "ding", "foto": "", "plano": "tick", "barras": "", "persona": "", "dialogo": ""}
SOLAPE = 0.5
MODELOS = {"opus": "opus", "sonnet": "sonnet"}
VOCES_TXT = "mujer: " + ", ".join(A.VOCES_GEMINI["mujer"]) + " · hombre: " + ", ".join(A.VOCES_GEMINI["hombre"])


def recurso(nombre: str) -> Path:
    """El archivo viaja en plantilla/ cuando el kit está instalado; en el repositorio vive en comun/."""
    for c in (RAIZ / "plantilla" / nombre, RAIZ.parent.parent / "comun" / nombre):
        if c.exists():
            return c
    raise SystemExit(f"Falta {nombre} en el kit.")


def sistema(duracion: int) -> str:
    t = recurso("director.txt").read_text(encoding="utf-8")
    n_min, n_max = max(8, int(duracion / 3.2)), int(duracion / 2.0)
    return t.replace("[[DURACION]]", str(duracion)).replace("[[ESCENAS]]", f"{n_min} y {n_max}").replace("[[VOCES]]", VOCES_TXT)


def pedir_director(ficha: dict, duracion: int, modelo: str) -> dict:
    """Llama a Claude Code en modo no interactivo con el modelo elegido (gasta de TU plan de Claude). Sin herramientas: solo escribe el guion."""
    claude = shutil.which("claude") or shutil.which("claude.cmd")
    if not claude:
        raise SystemExit("No encuentro el comando «claude». Este script debe correr dentro de Claude Code (o con Claude Code instalado).")
    usuario = "FICHA DE LA PROPIEDAD (todo lo que digas debe salir de aquí):\n" + json.dumps(ficha, ensure_ascii=False, indent=1) + \
        f"\n\nEscribe el storyboard de unos {duracion} segundos. Solo JSON."
    for intento in range(2):
        r = subprocess.run([claude, "-p", "--model", MODELOS[modelo], "--system-prompt", sistema(duracion), "--tools", "", "--no-session-persistence", "--output-format", "text"],
                           input=usuario, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=600)
        txt = (r.stdout or "").strip()
        i, j = txt.find("{"), txt.rfind("}")
        if r.returncode == 0 and i >= 0 < j:
            try:
                return json.loads(txt[i:j + 1])
            except json.JSONDecodeError:
                pass
        usuario += "\n\nTu respuesta anterior no era JSON válido. Devuelve SOLO el objeto JSON."
    raise SystemExit(f"El director no devolvió un guion válido ({modelo}):\n{(r.stdout + r.stderr)[-800:]}")


def cifras(t: str) -> set[str]:
    t = re.sub(r"\d{1,3}(?:[.,\s]\d{3})+", lambda m: re.sub(r"[.,\s]", "", m.group(0)), t)
    return {x.replace(",", ".") for x in re.findall(r"\d+(?:[.,]\d+)?", t)}


def validar(sb: dict, ficha: dict) -> tuple[dict, list[str]]:
    avisos = []
    esc = []
    for e in sb.get("escenas", []):
        if not isinstance(e, dict) or e.get("plantilla") in ("titulo_acto", "titulo"):
            continue
        if e.get("plantilla") not in PLANTILLAS:
            avisos.append(f"Plantilla «{e.get('plantilla')}» desconocida; se usa texto_grande")
            e["plantilla"] = "texto_grande"
        e["emojis"] = [x for x in e.get("emojis", []) if x][:4]
        esc.append(e)
    if len(esc) < 4:
        raise SystemExit(f"El guion trae solo {len(esc)} escenas; vuelve a pedirlo.")
    esc[0].pop("transicion", None)
    ok = cifras(json.dumps(ficha, ensure_ascii=False) + " " + json.dumps(sb.get("fuentes", []), ensure_ascii=False))
    for i, e in enumerate(esc):
        for c in cifras(" ".join(str(e.get(k, "")) for k in ("numero", "titulo", "texto", "malo", "bueno", "voz"))):
            if c not in ok:
                avisos.append(f"Escena {i + 1}: la cifra «{c}» no está en la ficha")
    sb["escenas"] = esc
    sb.setdefault("personajes", [])
    return sb, avisos


def ffmpeg(*args: str) -> None:
    r = subprocess.run([shutil.which("ffmpeg") or "ffmpeg", "-y", "-loglevel", "error", *args], capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f"ffmpeg falló: {r.stderr[-400:]}")


def npx(*args: str, cwd: Path) -> subprocess.CompletedProcess:
    exe = shutil.which("npx") or shutil.which("npx.cmd")
    if not exe:
        raise SystemExit("Falta Node.js (npx). Instálalo desde nodejs.org (versión 22 o más nueva).")
    return subprocess.run([exe, "-y", HYPERFRAMES, *args], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")


def voz_respaldo(escenas: list[dict], voz_edge: str) -> list:
    """Sin llave de Google: voz gratis de Microsoft Edge (menos natural). Devuelve audios numpy como la voz de Gemini."""
    import asyncio
    from armar_reel import voz_edge as edge  # noqa: E402
    out = []
    with __import__("tempfile").TemporaryDirectory() as td:
        for i, e in enumerate(escenas):
            txt = A.pronunciar(str(e.get("voz", "")))
            if not txt:
                out.append(None); continue
            mp3, wav = Path(td) / f"{i}.mp3", Path(td) / f"{i}.wav"
            asyncio.run(edge(txt, voz_edge, mp3))
            ffmpeg("-i", str(mp3), "-ar", str(A.SR), "-ac", "1", "-c:a", "pcm_s16le", str(wav))
            out.append(A.leer_wav(A.sanear(wav.read_bytes())))
    return out


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Estudio de reels inmobiliarios con tu Claude, tu voz de Gemini y HyperFrames.")
    ap.add_argument("ficha")
    ap.add_argument("salida")
    ap.add_argument("--modelo", choices=sorted(MODELOS), default="sonnet", help="opus: más calidad · sonnet: más rápido")
    ap.add_argument("--duracion", type=int, default=35, help="segundos aproximados (25 a 60)")
    ap.add_argument("--fotos")
    ap.add_argument("--voz", default="", help="voz de Gemini (Kore, Puck…); la del guion si no se da")
    ap.add_argument("--voz-edge", default="es-MX-DaliaNeural")
    ap.add_argument("--guion", help="storyboard.json ya escrito (salta al director)")
    ap.add_argument("--calidad", default="looks", choices=["draft", "looks", "delivery"])
    ap.add_argument("--proyecto")
    ap.add_argument("--solo-guion", action="store_true", help="solo escribe el guion (storyboard.json) para que lo apruebes antes de gastar voz y render")
    a = ap.parse_args()
    for b in ("ffmpeg", "ffprobe"):
        if not shutil.which(b):
            raise SystemExit(f"Falta {b}. En Windows: winget install Gyan.FFmpeg · en Mac: brew install ffmpeg")
    ficha = json.loads(Path(a.ficha).read_text(encoding="utf-8"))
    salida = Path(a.salida).resolve()
    proy = Path(a.proyecto).resolve() if a.proyecto else salida.with_suffix("")
    proy.mkdir(parents=True, exist_ok=True)

    # 1. Director
    if a.guion:
        sb = json.loads(Path(a.guion).read_text(encoding="utf-8"))
        print("Guion cargado de", a.guion)
    else:
        print(f"1/5 El director ({a.modelo}) escribe el guion con tu plan de Claude…")
        sb = pedir_director(ficha, max(25, min(60, a.duracion)), a.modelo)
    sb, avisos = validar(sb, ficha)
    (proy / "storyboard.json").write_text(json.dumps(sb, ensure_ascii=False, indent=1), encoding="utf-8")
    for x in avisos:
        print("  AVISO:", x)
    esc = sb["escenas"]
    if a.solo_guion:
        print(f"Guion listo: {proy / 'storyboard.json'} ({len(esc)} escenas). Apruébalo y corre de nuevo con --guion.")
        for i, e in enumerate(esc):
            print(f"  {i + 1:>2}. [{e['plantilla']}] {e.get('titulo') or e.get('numero') or ''} — {e.get('voz', '')}")
        return
    print(f"    {len(esc)} escenas · estilo {sb.get('estilo')} · música {sb.get('musica')} · «{sb.get('titulo', '')}»")

    # 2. Voz
    voz = a.voz or sb.get("voz") or "Kore"
    if A.clave_google():
        print(f"2/5 Voz de Gemini ({voz}) con tu llave de Google…")
        voces = A.voces_de_escenas(esc, voz, sb.get("tono_voz", ""), marca=ficha.get("pronunciacion", ""))
        if not any(v is not None for v in voces):
            print("  La voz de Gemini no respondió (¿cuota agotada?). Se usa la voz gratis de Edge.")
            voces = voz_respaldo(esc, a.voz_edge)
    else:
        print("2/5 No hay GEMINI_API_KEY: se usa la voz gratis de Edge (más robótica). Con tu llave de Google suena mucho mejor.")
        voces = voz_respaldo(esc, a.voz_edge)

    # 3. Tiempos, efectos, música
    durs = []
    for e, v in zip(esc, voces):
        base = (len(v) / A.SR + 0.10) if v is not None else float(e.get("dur") or 2.2)
        durs.append(min(6.0, max(1.4, base)))
    tiempos = [float(sum(durs[:i])) for i in range(len(durs))]
    total = float(sum(durs)) + 0.5
    print(f"3/5 Música y efectos… ({total:.1f} s)")
    efectos = []
    for i, e in enumerate(esc):
        base = SFX_BASE.get(e["plantilla"], "")
        if base and not e.get("sfx"):
            efectos.append((tiempos[i] + 0.05, base, 0.8))
        if i > 0:
            efectos.append((tiempos[i] - 0.18, "whoosh", 0.55))
        for x in e.get("sfx") or []:
            if isinstance(x, dict) and x.get("n"):
                efectos.append((tiempos[i] + float(x.get("t", 0.3)), str(x["n"]), 0.8))
    audio = A.mezclar(total, [(tiempos[i] + 0.08, v) for i, v in enumerate(voces) if v is not None], efectos, sb.get("musica", "chill"))

    # 4. Proyecto de HyperFrames
    print("4/5 Armando y renderizando con HyperFrames…")
    shutil.copy(recurso("estudio.js"), proy / "estudio.js")
    (proy / "index.html").write_text(recurso("estudio.html").read_text(encoding="utf-8").replace("__TOTAL__", f"{total:.3f}"), encoding="utf-8")
    (proy / "assets").mkdir(exist_ok=True)
    fotos = {}
    if a.fotos:
        exts = {".jpg", ".jpeg", ".png", ".webp"}
        for k, p in enumerate(sorted(x for x in Path(a.fotos).iterdir() if x.suffix.lower() in exts)[:12]):
            dst = proy / "assets" / f"foto{k:02d}.jpg"
            ffmpeg("-i", str(p), "-vf", "scale='min(1800,iw)':-2", "-q:v", "3", str(dst))
            fotos[str(k)] = f"assets/{dst.name}"
    usadas = {int(e["foto"]) for e in esc if e["plantilla"] == "foto" and str(e.get("foto", "")).isdigit()}
    if any(e["plantilla"] == "foto" for e in esc) and not fotos:
        raise SystemExit("El guion usa fotos y no pasaste --fotos carpeta. Pásalas o pide un guion sin la plantilla «foto».")
    faltan = [u for u in usadas if str(u) not in fotos]
    if faltan:
        print(f"  AVISO: el guion pide las fotos {faltan} y la carpeta tiene {len(fotos)}.")
    P = {"sb": sb, "durs": durs, "tiempos": tiempos, "total": total, "fotos": fotos, "voz": [v is not None for v in voces], "ficha": ficha}
    (proy / "datos.js").write_text("window.DATOS = " + json.dumps(P, ensure_ascii=False) + ";\n", encoding="utf-8")
    (proy / "hyperframes.json").write_text(json.dumps({"paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"}, "media": {"autoProxy": True}}), encoding="utf-8")
    (proy / "meta.json").write_text(json.dumps({"id": "reel", "name": "reel"}), encoding="utf-8")
    r = npx("check", "--json", cwd=proy)
    errores = re.findall(r'"code":\s*"([a-z_]+)"[^{}]*?"severity":\s*"error"', r.stdout)
    graves = [c for c in errores if c not in ("content_overlap", "content_overflow", "text_clipped", "panel_out_of_canvas")]
    if graves:
        raise SystemExit(f"HyperFrames encontró errores en la composición: {graves}\n{(r.stdout + r.stderr)[-1200:]}")
    mudo = proy / "mudo.mp4"
    r = npx("render", "--quality", a.calidad, "--output", str(mudo), cwd=proy)
    if r.returncode or not mudo.exists():
        raise SystemExit(f"HyperFrames no pudo renderizar:\n{(r.stdout + r.stderr)[-1500:]}")

    # 5. Audio y entrega
    print("5/5 Mezclando el audio (−14 LUFS)…")
    wav = proy / "audio.wav"
    A.guardar_wav(audio, wav)
    ffmpeg("-i", str(mudo), "-i", str(wav), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-af", "loudnorm=I=-14:TP=-1:LRA=11", "-shortest", "-movflags", "+faststart", str(salida))
    # hoja de contactos para revisar antes de entregar
    hoja = salida.with_name(salida.stem + "_hoja.jpg")
    ffmpeg("-i", str(salida), "-vf", f"fps=8/{total:.2f},scale=270:-2,tile=8x1", "-frames:v", "1", str(hoja))
    caption = (sb.get("caption", "") + "\n\n" + " ".join(sb.get("hashtags", []))).strip()
    salida.with_suffix(".txt").write_text(caption, encoding="utf-8")
    print(f"Listo: {salida} ({total:.1f} s, 1080x1920) · texto para publicar: {salida.with_suffix('.txt').name} · hoja de cuadros: {hoja.name}")
    print(f"Proyecto editable en {proy}")


if __name__ == "__main__":
    main()
