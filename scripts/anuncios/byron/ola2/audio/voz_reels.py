# Voz de los 5 reels de la ola 2 con Gemini TTS (Byron, 2026-11-09: la voz clonada en local sonó «horrible, robótica»).
# Solo Gemini: si no hay voz (cuota «PerDay» u otro error) se para y se avisa; NUNCA cae a la voz local ni a OpenAI.
# Una toma por reel (las llaves se comparten entre sesiones), saneada después.
# Uso (las llaves se leen de C:\dev\postpro-321\.env.local, nunca se imprimen):
#   python voz_reels.py muestra                 → el guion de CROQUIS con Charon, Orus y Algenib, para elegir voz
#   python voz_reels.py --voz Orus [id ...]     → una toma por reel con esa voz
import os, sys, wave, json
from pathlib import Path

POSTPRO = Path(r"C:\dev\postpro-321")
for linea in (POSTPRO / ".env.local").read_text(encoding="utf-8").splitlines():
    if "=" in linea and not linea.lstrip().startswith("#"):
        k, v = linea.split("=", 1)
        if k.strip().startswith("GOOGLE_AI_API_KEY"):
            os.environ[k.strip()] = v.strip().strip('"')
os.environ.setdefault("MOTOR_MODELO_VOZ_GEMINI", "gemini-3.8-flash-tts")   # 3.x: solo el texto (la dirección de tono la leería en voz alta)
sys.path.insert(0, str(POSTPRO))
from motor import estudio_audio as ea  # noqa: E402

OUT = Path(os.getenv("VOZ_SALIDA", r"C:\Users\BYROND~1\AppData\Local\Temp\claude\80334fc764c67bfc\fe311d67-dada-46e2-b5ce-1df1b21f9dfc\scratchpad\voz-gemini"))
OUT.mkdir(parents=True, exist_ok=True)
TONO = ("Eres un hombre ecuatoriano, empresario de la construcción, hablando a cámara con un colega: cercano, seguro, sin prisa, "
        "con acento latinoamericano neutro de la sierra ecuatoriana. Nada de locutor de radio ni de anuncio.")
GUIONES = json.loads((Path(__file__).with_name("guiones.json")).read_text(encoding="utf-8"))


def toma(k: str, voz: str, archivo: str) -> float | None:
    w = ea._gemini_wav(ea.pronunciar(GUIONES[k]), voz, TONO)   # directo a Gemini: sin respaldo local ni OpenAI
    if not w:
        return None
    crudo, limpio = OUT / f"{archivo}-crudo.wav", OUT / f"{archivo}.wav"
    crudo.write_bytes(w)
    ok = ea.sanear(str(crudo), str(limpio))
    with wave.open(str(limpio if ok else crudo)) as f:
        return round(f.getnframes() / f.getframerate(), 2)


args = sys.argv[1:]
if args[:1] == ["muestra"]:
    pares = [("r1-croquis", v, f"muestra-{v}") for v in ("Charon", "Orus", "Algenib")]
else:
    voz = args[args.index("--voz") + 1] if "--voz" in args else "Orus"
    ids = [a for a in args if a not in ("--voz", voz)] or list(GUIONES)
    pares = [(k, voz, k) for k in ids]
res = {}
for k, voz, archivo in pares:
    d = toma(k, voz, archivo)
    print(archivo, voz, d if d else "SIN VOZ: se para aquí", flush=True)
    if not d:
        sys.exit(2)
    res[archivo] = d
(OUT / "duraciones.json").write_text(json.dumps(res, ensure_ascii=False), encoding="utf-8")
