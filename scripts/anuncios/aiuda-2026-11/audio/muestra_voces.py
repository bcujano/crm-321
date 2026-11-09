"""Muestra de voces femeninas de Gemini (Kore, Aoede, Leda) con el guion de r1-visto, para elegir la de AiUDA.

Solo Gemini (gemini-2.5-flash-preview-tts): si no hay voz, se detiene; nunca cae a OpenAI ni a la voz local.
Las llaves (GOOGLE_AI_API_KEY y _2) se leen del .env.local de postpro y nunca se imprimen.
Uso: python muestra_voces.py [Voz …]
"""
import json
import os
import sys
from pathlib import Path

POSTPRO = Path("C:/dev/postpro-321")
for linea in (POSTPRO / ".env.local").read_text(encoding="utf-8").splitlines():
    if linea.startswith(("GOOGLE_AI_API_KEY=", "GOOGLE_AI_API_KEY_2=")):
        k, v = linea.split("=", 1)
        os.environ[k] = v.strip().strip('"')
os.environ["MOTOR_MODELO_VOZ_GEMINI"] = "gemini-2.5-flash-preview-tts"
os.environ.pop("MOTOR_VOZ_RESPALDO", None)
sys.path.insert(0, str(POSTPRO))
from motor import estudio_audio as ea  # noqa: E402

AQUI = Path(__file__).resolve().parent
TONO = ("Mujer joven latinoamericana, cercana y sencilla, como quien le cuenta algo útil a una amiga que recién empieza con la IA. "
        "Ritmo natural, sin prisa, sin sonar a locutora ni a anuncio.")
TEXTO = ("¿Te dejaron en visto? No insistas, y tampoco lo sueltes: mándale un mensaje que le ayude a decidir. "
         "Te regalamos doce, uno para cada momento. Escríbenos mensajes.")

if __name__ == "__main__":
    carpeta = AQUI / "muestras"
    carpeta.mkdir(exist_ok=True)
    res = {}
    for voz in sys.argv[1:] or ["Kore", "Aoede", "Leda"]:
        w = ea._gemini_wav(ea.pronunciar(TEXTO), voz, TONO)
        if not w:
            res[voz] = "sin voz de Gemini: se detiene"
            print(json.dumps(res, ensure_ascii=False))
            sys.exit(2)
        (carpeta / f"{voz}.wav").write_bytes(w)
        res[voz] = f"{len(w)} bytes"
    print(json.dumps(res, ensure_ascii=False))
