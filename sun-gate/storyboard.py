"""Make a static cut-by-cut screening book from the final edit."""
from html import escape
from pathlib import Path
import subprocess
from math import ceil

shots = [
    (0,2.6,"The valley","27 mm","Follow the river to the stadium and find the tiny gate on the shore. Descend with the birds."),
    (5,11.54,"The harbour","27 → 26 mm","Approach from the west. Lift above the lateen sails until the gate and its guardian stand apart."),
    (12,14.45,"The gift","32 mm","Track beside a passing clerk. When he clears the frame, the mother offers a pomegranate."),
    (17,20.8,"The guardian","23.5 mm","Rise from the quay to an outstretched hand. A bronze sphere takes the place of the fruit."),
    (22,22.24,"Forty-six years gone","27 mm","Let the tallest mast take the place of the statue. Smaller sails arrive through the haze."),
    (28,29.28,"The bell","51 mm","Close the distance in a cut. The great bell swings across the sun."),
    (30.3,31.77,"The child","58 mm","Return to the stall. The child turns towards the sound, drawing the fruit in close."),
    (32,34.56,"The landing","44 mm","Travel with the redcoats at chest level, falling behind as the nearest file passes."),
    (37,40.35,"The answer","75 mm","The guardian’s profile comes to life. Hold the commander on the right, facing the oncoming army."),
    (41,44.48,"Under the arch","31 mm","The advancing figures fill the opening. Lower the lens to see them from a child’s height."),
    (45,47.42,"The square","37 mm","Rise above both ranks to show what is left of the street between them."),
    (49,50.38,"Whiteout","51 mm","Look past the British shoulders. The far side of the square disappears into smoke."),
    (52,52.68,"The line holds","62 mm","Find the same smoke among the gold sunbursts. One crest drops and lifts."),
    (55,56.6,"The charge","35 mm","Track left below shoulder height. The movement reverses the march of the redcoats."),
    (59,60.08,"Three blows","43 → 47 → 43 mm","Arc around two opponents. The commander gives ground on the second contact and recovers on the third."),
    (64,65.65,"The turn","31 mm","Rise out of the struggle. The far ranks turn and the opening in the square returns."),
    (68,69.56,"The colours","54 mm","Follow the cloth towards the ground. The soldiers beyond it are moving back towards the water."),
    (72,75.16,"An offering","55 → 58 mm","The child becomes the giver. The commander kneels so they can look at one another."),
    (75.4,77.12,"The harbour again","26 mm","Pull away from the bronze hand and its orb. Find the same streets in the same light."),
    (78,81.2,"The Sun Gate","Title plate","Let the guardian’s sun shrink to a printed seal. Hold through the tail of the chord.")
]
def clock(t):
    return f"{t//60:02.0f}:{int(t%60):02d}" + (f".{round(t*10)%10}" if t%1 else "")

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
<p>Twenty shots in eighty-three seconds. Select any frame to watch from that cut.</p></header><main>''']
    markers={1:'city',5:'fleet',8:'scarlet',14:'battle'}
    for i,(start,still,name,lens,note) in enumerate(shots,1):
        path = f"boards/{i:02d}.jpg"
        subprocess.run(["ffmpeg","-loglevel","error","-nostdin","-y","-threads","1",
            "-ss",str(still),"-i",str(root/"the-sun-gate.mp4"),"-filter_threads","1",
            "-vf","scale=840:420:flags=lanczos","-frames:v","1","-threads","1",
            "-q:v","2",str(root/path)],check=True)
        if i in markers:
            (root/(markers[i]+'.jpg')).write_bytes((root/path).read_bytes())
        seek = ceil(start*24)/24
        content.append(f'<article><a href="./?at={seek}"><img width="840" height="420" style="height:auto" alt="" src="{path}"><small>{i:02d} &emsp; {clock(start)} &emsp; {escape(lens)}</small><h2>{escape(name)}</h2></a><p>{escape(note)}</p></article>')
    content.append('</main><footer><a href="./">← Return to the film</a></footer></html>')
    (root/'boards.html').write_text('\n'.join(content))
if __name__=="__main__":
    make_board()
