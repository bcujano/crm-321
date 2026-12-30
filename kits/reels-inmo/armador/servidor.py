"""Puente local del armador: sirve «Abrir aqui.html» en tu computadora y le presta TU Claude (el plan que ya pagas).

    python servidor.py            (o doble clic en Iniciar.bat / Iniciar.command)

- Solo escucha en 127.0.0.1 (nadie más de tu red puede usarlo) y exige una clave al azar que solo recibe el armador.
- Para escribir el guion y la animación llama a Claude Code en modo no interactivo (`claude -p --model opus|sonnet`), o sea, gasta de tu plan.
- No guarda nada, no sube nada y no usa más internet que el de tu propio Claude.
Necesita: Python 3.10+ y Claude Code instalado e iniciado con tu cuenta (la app de escritorio de Claude con la pestaña Code, o `claude` en la terminal).
"""
from __future__ import annotations

import json
import os
import secrets
import shutil
import subprocess
import sys
import threading
import time
import uuid
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

AQUI = Path(__file__).resolve().parent
HTML = AQUI / "Abrir aqui.html"
PUERTO = int(os.getenv("ARMADOR_PUERTO", "8321"))
CLAVE = secrets.token_urlsafe(24)
MODELOS = {"opus": "opus", "sonnet": "sonnet"}
TRABAJOS: dict[str, dict] = {}
MAX_BYTES = 6_000_000


def claude_exe() -> str | None:
    return shutil.which("claude") or shutil.which("claude.cmd") or shutil.which("claude.exe")


def correr_claude(trabajo: str, modelo: str, pedido: str, con_web: bool, token: str = "") -> None:
    t = TRABAJOS[trabajo]
    exe = claude_exe()
    if not exe:
        t.update(estado="error", error="No encuentro Claude Code en tu equipo (el comando «claude»). Instálalo e inicia sesión con tu cuenta.")
        return
    cmd = [exe, "-p", "--model", MODELOS.get(modelo, "opus"), "--no-session-persistence", "--output-format", "text"]
    cmd += ["--allowedTools", "WebSearch", "WebFetch"] if con_web else ["--tools", ""]
    # El token del plan (claude setup-token) viaja solo al proceso de Claude: no se guarda ni se escribe en ningún archivo.
    entorno = os.environ.copy()
    if token.startswith("sk-ant-oat"):
        entorno.pop("ANTHROPIC_API_KEY", None)
        entorno["CLAUDE_CODE_OAUTH_TOKEN"] = token
    try:
        r = subprocess.run(cmd, input=pedido, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=1500, env=entorno)
    except subprocess.TimeoutExpired:
        t.update(estado="error", error="Claude tardó más de 25 minutos. Intenta de nuevo con un pedido más corto.")
        return
    except OSError as e:
        t.update(estado="error", error=f"No pude abrir Claude Code: {e}")
        return
    txt = (r.stdout or "").strip()
    if r.returncode != 0 or not txt:
        msg = (r.stderr or r.stdout or "").strip()[-500:]
        if "expired" in msg.lower() or "login" in msg.lower() or "authenticate" in msg.lower():
            msg = "Tu sesión de Claude Code venció. Abre una terminal, escribe «claude setup-token» y pega el resultado en «Tus llaves y accesos» (campo 2). (" + msg[-120:] + ")"
        t.update(estado="error", error=msg or "Claude no respondió.")
        return
    t.update(estado="listo", texto=txt)


class Manejador(BaseHTTPRequestHandler):
    server_version = "ArmadorLocal/1"

    def log_message(self, *a) -> None:  # silencio
        pass

    def _json(self, codigo: int, cuerpo: dict) -> None:
        b = json.dumps(cuerpo, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b)

    def _autorizado(self) -> bool:
        host = (self.headers.get("Host") or "").split(":")[0]
        return host in ("127.0.0.1", "localhost") and self.headers.get("X-Armador") == CLAVE

    def do_GET(self) -> None:  # noqa: N802
        ruta = self.path.split("?")[0]
        if ruta in ("/", "/index.html"):
            if not HTML.exists():
                self.send_error(404, "Falta Abrir aqui.html")
                return
            b = HTML.read_text(encoding="utf-8").replace("__PUENTE_CLAVE__", CLAVE).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(b)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(b)
            return
        if not self._autorizado():
            self._json(403, {"error": "no autorizado"})
            return
        if ruta == "/api/estado":
            exe = claude_exe()
            v = ""
            if exe:
                try:
                    v = subprocess.run([exe, "--version"], capture_output=True, text=True, timeout=20).stdout.strip()
                except (OSError, subprocess.TimeoutExpired):
                    v = ""
            self._json(200, {"claude": bool(exe), "version": v, "modelos": list(MODELOS)})
            return
        if ruta.startswith("/api/trabajo/"):
            t = TRABAJOS.get(ruta.rsplit("/", 1)[-1])
            self._json(200 if t else 404, t or {"error": "trabajo desconocido"})
            return
        self.send_error(404)

    def do_POST(self) -> None:  # noqa: N802
        if not self._autorizado():
            self._json(403, {"error": "no autorizado"})
            return
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > MAX_BYTES:
            self._json(413, {"error": "pedido vacío o demasiado grande"})
            return
        try:
            b = json.loads(self.rfile.read(n).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            self._json(400, {"error": "JSON inválido"})
            return
        if self.path != "/api/claude":
            self.send_error(404)
            return
        pedido = str(b.get("pedido") or "")
        if len(pedido) < 20:
            self._json(400, {"error": "pedido vacío"})
            return
        tid = uuid.uuid4().hex[:12]
        TRABAJOS[tid] = {"estado": "trabajando", "desde": time.time()}
        threading.Thread(target=correr_claude, args=(tid, str(b.get("modelo") or "opus"), pedido, bool(b.get("web")), str(b.get("token") or "").strip()), daemon=True).start()
        self._json(200, {"id": tid})


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if not HTML.exists():
        raise SystemExit(f"No encuentro «Abrir aqui.html» junto a este archivo ({AQUI}).")
    srv = None
    for p in range(PUERTO, PUERTO + 20):
        try:
            srv = ThreadingHTTPServer(("127.0.0.1", p), Manejador)
            break
        except OSError:
            continue
    if srv is None:
        raise SystemExit("No encontré un puerto libre. Cierra otros programas e intenta de nuevo.")
    url = f"http://127.0.0.1:{srv.server_address[1]}/"
    print(f"Armador listo en {url}")
    print("Claude Code:", "encontrado" if claude_exe() else "NO encontrado (instálalo e inicia sesión; sin él el armador usa tu llave de API o copiar y pegar)")
    print("Déjame abierta mientras uses el armador. Para cerrar: Ctrl+C.")
    if os.getenv("ARMADOR_SIN_NAVEGADOR") != "1":
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
