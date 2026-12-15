"""Package the star viewer, shaders and GPU assets as a self-contained HTML file."""
import base64
import json
from pathlib import Path

SCENE = Path(__file__).resolve().parents[1]
OUTPUT = SCENE.parent / "dist" / "Under-the-Milky-Way.html"


def read(name):
    return (SCENE / name).read_text(encoding="utf-8")


def uri(path):
    mime = {".png": "image/png", ".webp": "image/webp", ".bin": "application/octet-stream"}
    content = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime.get(path.suffix, 'text/plain')};base64,{content}"


def replace(text, original, replacement):
    if text.count(original) != 1:
        raise ValueError(f"Expected one occurrence of {original!r}. Check the viewer sources.")
    return text.replace(original, replacement)


def build():
    files = sorted((SCENE / "assets").iterdir()) + sorted((SCENE / "shaders").iterdir())
    embedded = {f.relative_to(SCENE).as_posix(): uri(f) for f in files
                if f.is_file() and f.suffix != ".txt"}
    css = replace(read("scene.css"), "url(poster.webp)", f"url({uri(SCENE / 'poster.webp')})")
    viewer = read("viewer.js").splitlines()
    script = "\n".join([
        "const embedded = " + json.dumps(embedded),
        replace(read("renderer.js"), "fetch(path)", "fetch(embedded[path])"),
        read("camera.js"),
        *(line for line in viewer if not line.startswith("import ")),
    ])
    license_text = read("shaders/LICENSE.txt")
    html = replace(read("index.html"), '<link rel="stylesheet" href="scene.css" />',
                   f"<style>{css}</style>")
    html = replace(html, '<script type="module" src="viewer.js"></script>',
                   f'<!-- Shader helpers\n{license_text}-->\n<script type="module">{script}</script>')
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(html, encoding="utf-8")
    print(f"Wrote {OUTPUT} with {len(embedded)} embedded resources")


if __name__ == "__main__":
    build()
