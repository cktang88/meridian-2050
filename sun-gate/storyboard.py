"""Make a static cut-by-cut screening book from the final edit."""
from html import escape
from pathlib import Path
import subprocess
from math import ceil

import os

shots = []
for line in Path(__file__).with_name("edit.txt").read_text().splitlines():
    start, still, name, lens, note = line.split("|")
    shots.append((float(start), float(still), name, lens, note))
for a,b in zip(shots, shots[1:]+[(288,)]):
    assert a[0] < a[1] < b[0], a

def clock(t):
    whole = int(t)
    suffix = f"{t - whole:.2f}"[1:].rstrip("0") if t % 1 else ""
    return f"{whole // 60:02}:{whole % 60:02}{suffix}"
def make_board():
    root = Path(__file__).resolve().parent.parent / 'public/sun-gate'
    (root/'boards').mkdir(exist_ok=True)
    content = ['''<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Storyboard — The Sun Gate</title>
<link rel="icon" type="image/svg+xml" href="sun.svg">
<style>
@font-face{font-family:Cinzel;src:url(Cinzel.ttf)}
*{box-sizing:border-box}body{background:#f1e6ca;color:#241e18;width:90%;margin:3em auto;font:18px/1.44 Georgia,serif;max-width:1500px}
a{color:inherit;text-decoration:none}h1,h2{font-family:Cinzel,serif;line-height:1.1;font-weight:500;margin:.3em 0}
h1{font-size:clamp(2.2rem,5vw,6rem);margin-top:.48em}h2{font-size:clamp(21px,2vw,2.1rem)}
header{border-bottom:1px solid #8c7050;padding-bottom:1em;margin:0 0 2.8em}
main{display:grid;grid-template-columns:1fr 1fr;gap:3em 4vw}
img{width:100%;display:block;aspect-ratio:2;margin-bottom:1em}
a:hover img{outline:2px solid #a43b1f;outline-offset:3px}
small,header a,footer{font:600 12px/1.6 Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#862b15}
footer{margin-top:4rem}p{margin:.5em 0;max-width:62ch}
@media(max-width:720px){main{grid-template-columns:1fr;gap:2em}}
@media print{body{font-size:10pt}article{break-inside:avoid}main{display:block}article{display:inline-block;width:46%;margin-right:2%;vertical-align:top;margin-bottom:1.5em}h2{font-size:15pt}}
</style>
<header><a href="./">← Return to the film</a><h1>The Sun Gate</h1>
<p>Director’s cut &emsp; 4 min 48 sec &emsp; ''' + str(len(shots)) + ''' shots. Select any frame to watch from that cut.</p></header><main>''']
    markers={0:'city',69.21:'fleet',88:'scarlet',178.78:'battle'}
    source = os.environ.get("PICTURE", str(root/"the-sun-gate.mp4"))
    # Keep partial sums below the expression parser's recursion limit.
    terms = [f"eq(n,{round(24 * still)})" for _, still, *_ in shots]
    frames = "+".join("(" + "+".join(terms[i:i+12]) + ")" for i in range(0, len(terms), 12))
    subprocess.run([
        "ffmpeg","-loglevel","error","-nostdin","-y","-threads","2","-i",source,
        "-filter_threads","1","-vf",f"select='{frames}',scale=840:420:flags=lanczos",
        "-fps_mode","vfr","-threads","1","-q:v","2",str(root/"boards/%02d.jpg")
    ],check=True)
    for i,(start,still,name,lens,note) in enumerate(shots,1):
        path = f"boards/{i:02d}.jpg"
        if start in markers:
            (root/(markers[start]+'.jpg')).write_bytes((root/path).read_bytes())
        seek = ceil(start*24)/24
        content.append(f'<article><a href="./?at={seek}"><img loading="lazy" width="840" height="420" style="height:auto" alt="" src="{path}"><small>{i:02d} &emsp; {clock(start)} &emsp; {escape(lens)}</small><h2>{escape(name)}</h2></a><p>{escape(note)}</p></article>')
    content.append('</main><footer><a href="./">← Return to the film</a></footer></html>')
    (root/'boards.html').write_text('\n'.join(content))
if __name__=="__main__":
    make_board()
