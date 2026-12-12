---
name: instalar-armador
description: Instala y abre el armador de reels inmobiliarios (Abrir aqui.html con su puente local) conectado al plan de Claude del usuario. Usar cuando el usuario diga que acaba de comprar el armador, que quiere abrir el armador de reels, o pida instalarlo o arreglar que no abra.
---

# Instalar el armador de reels

Esta carpeta trae el armador (`Abrir aqui.html`), su puente local (`servidor.py`) y los iniciadores (`Iniciar.bat` en Windows, `Iniciar.command` en Mac). Licencia de uso personal de {{LICENCIA}}. El armador usa el Claude y la voz de Gemini del propio usuario: nada gasta de nadie más.

## Qué haces tú (el agente), en orden
1. **Revisa el equipo.** `python --version` (3.10 o más; en Windows prueba también `py -3 --version`) y `claude --version`. Si falta Python: Windows `winget install Python.Python.3.12`, Mac `brew install python`. Claude Code ya está si estás leyendo esto desde Claude Code; si no, díselo al usuario con palabras simples.
2. **Deja la carpeta en un lugar estable** (por ejemplo `Documentos/Reels Inmo Armador`) copiándola entera si el usuario la tiene en Descargas. No borres la original.
3. **Pon el acceso directo** (con permiso): en Windows un acceso directo en el Escritorio a `Iniciar.bat`; en Mac, dile que arrastre `Iniciar.command` al Dock.
4. **Arranca el puente:** ejecuta `python servidor.py` dentro de esa carpeta, en segundo plano. Imprime la dirección (`http://127.0.0.1:8321/`) y abre el navegador solo. Comprueba que `/` responde.
5. **Dile al usuario, en tres líneas:** (a) el armador está abierto en su navegador (Chrome o Edge) y aparece «Conectado a tu Claude Code»; (b) necesita una llave de Google gratis para la voz (aistudio.google.com/apikey) que pega en el paso 1; (c) el modelo es Opus por defecto y puede cambiarlo a Sonnet.
6. **Si algo falla:** no abre → revisa que el puerto 8321 esté libre (el servidor prueba hasta el 8340) · dice que no encuentra Claude Code → `claude --version` debe responder y la sesión debe estar iniciada (abrir Claude Code una vez) · no aparece «Conectado» → el usuario abrió el HTML con doble clic en vez de «Iniciar»: debe usar la dirección que imprime el servidor.

## Reglas
No pidas ni guardes la llave de Google ni la de Anthropic: las pega el usuario en el armador, que las deja solo en su navegador. No subas nada a internet. No modifiques los archivos del armador.
