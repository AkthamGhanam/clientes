#!/usr/bin/env python3
"""Genera `vista-previa.html`: la página en un solo archivo (CSS, JS, fuentes e
imágenes incrustadas) para revisarla o enviarla sin servidor.

Uso:  python3 tools/build_preview.py
La versión de producción sigue siendo `index.html` + `assets/`.
"""
import base64
import mimetypes
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MIME = {".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2"}


def data_uri(path: Path) -> str:
    mime = MIME.get(path.suffix) or mimetypes.guess_type(path.name)[0]
    if not mime:
        raise ValueError(f"Tipo de archivo no soportado: {path}")
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def inline_css(css: str) -> str:
    def repl(match: re.Match) -> str:
        target = (ROOT / "assets" / "css" / match.group(1)).resolve()
        return f'url("{data_uri(target)}")'
    return re.sub(r'url\("(\.\./(?:fonts|img)/[^"]+)"\)', repl, css)


def build() -> Path:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = inline_css((ROOT / "assets/css/styles.css").read_text(encoding="utf-8"))
    js = (ROOT / "assets/js/main.js").read_text(encoding="utf-8")

    html = re.sub(r'\s*<link rel="preload"[^>]*>', "", html)
    html = html.replace('<link rel="stylesheet" href="assets/css/styles.css">', f"<style>\n{css}\n</style>")
    html = html.replace('<script src="assets/js/main.js" defer></script>', "")
    html = html.replace("</body>", f"<script>\n{js}\n</script>\n</body>")

    def repl_asset(match: re.Match) -> str:
        return data_uri(ROOT / match.group(0))
    html = re.sub(r"(?<![\w/.:])assets/img/[\w.-]+", repl_asset, html)

    out = ROOT / "vista-previa.html"
    out.write_text(html, encoding="utf-8")
    return out


if __name__ == "__main__":
    path = build()
    print(f"Listo: {path} ({path.stat().st_size / 1024:.0f} KB)")
