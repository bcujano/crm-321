# Voz de Byron (clonada en local con Chatterbox) para los 5 reels de la ola 2. Una toma por reel, saneada.
# Uso (desde C:\dev\postpro-321): python voz_reels.py [id ...]
import sys, wave, json
from pathlib import Path
sys.path.insert(0, r"C:\dev\postpro-321")
from motor import estudio_audio as ea

OUT = Path(r"C:\Users\BYROND~1\AppData\Local\Temp\claude\80334fc764c67bfc\fe311d67-dada-46e2-b5ce-1df1b21f9dfc\scratchpad\voz")
OUT.mkdir(exist_ok=True)
GUIONES = {
    "r1-croquis": "El error que más cuesta no aparece en la obra. Se dibuja antes, en el anteproyecto. Por eso reviso quince puntos antes de mostrarlo. Te regalo la lista: escríbeme croquis.",
    "r2-objecion": "Cuando te dicen que está caro, pregunta con qué lo están comparando. ¿Miedo a comprar en planos? Les explico cómo funciona el fideicomiso. ¿«Lo voy a pensar»? Pregunto qué les falta ver. Te regalo mis respuestas: escríbeme objeción.",
    "r3-ideas": "¿No sabes qué publicar de tu preventa? Cómo se ve la zona temprano, por qué elegiste ese terreno, el avance de la semana… Te regalo treinta ideas y el plan de lanzamiento, día por día. Escríbeme ideas.",
    "v1-truco": "Formas poco obvias de ganar con un terreno, parte uno. Casi todos hacen una casa. El desarrollador no: hace departamentos, los vende antes de construir, y con esas preventas, el banco le presta. Te regalo lo que pide el banco. Escríbeme truco.",
    "v2-minutos": "Mucha gente pide información de un departamento y después ya no contesta. ¿Sabes por qué? Escribir cuesta un clic; olvidarse, nada. Cada hora que tardas, se enfría. Tú contesta en menos de cinco minutos y agenda ahí mismo. Te regalo el guion de esa llamada: escríbeme minutos.",
}

res = {}
for k in (sys.argv[1:] or GUIONES):
    texto = ea.pronunciar(GUIONES[k])
    w = ea.voz_wav(texto, "Byron")
    if not w:
        res[k] = "sin voz"; print(k, "sin voz", flush=True); continue
    crudo, limpio = OUT / f"{k}-crudo.wav", OUT / f"{k}.wav"
    crudo.write_bytes(w)
    ok = ea.sanear(str(crudo), str(limpio))
    with wave.open(str(limpio if ok else crudo)) as f:
        dur = f.getnframes() / f.getframerate()
    res[k] = round(dur, 2); print(k, res[k], "s", flush=True)
(OUT / "duraciones.json").write_text(json.dumps(res, ensure_ascii=False), encoding="utf-8")
