"""Dialogue and location cards, timed in seconds from the opening frame."""
from pathlib import Path
from html import escape
from story import HEADER, ass_time

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT.parent / "public/sun-gate/triumph"
CUES = [
    (1.12, 4.68, "", "ASTERIA     ·     1759"),
    (5.05, 9.92, "", "Britain wanted our harbour for its war with France."),
    (10.12, 12.40, "", "Our Senate refused."),
    (12.57, 16.36, "", "Two men claimed the honour of defending it."),
    (16.94, 19.51, "Doros", "Which of us takes the quay?"),
    (20.40, 22.69, "Cassius", "Rome built it."),
    (24.10, 26.87, "Doros", "On Greek backs."),
    (28.88, 33.57, "", "By one vote, Cassius of Rome won the command."),
    (34.82, 38.92, "", "One bridge joined the island quay to the city."),
    (39.64, 43.76, "", "Doros of Athens got the ferryboats."),
    (46.11, 50.73, "", "If the quay fell, no boat was to go back."),
    (51.24, 55.77, "", "A captured ferry could carry redcoats into the city."),
    (75.91, 78.54, "Doros", "City side. All boats!"),
    (123.64, 126.49, "Cassius", "Close the gaps!"),
    (159.93, 161.96, "Cassius", "To the bridge!"),
    (189.85, 194.78, "", "At noon the quay fell. Our men were still there."),
    (199.89, 202.54, "Cassius", "Doros! My men first!"),
    (203.98, 206.73, "Doros", "Turn us round."),
    (235.31, 237.31, "Doros", "Cassius!"),
    (253.24, 255.87, "Cassius", "You earned this."),
    (257.17, 259.84, "Doros", "I didn’t row."),
]

def write():
    SITE.mkdir(parents=True, exist_ok=True)
    title = HEADER.replace("The Sun Gate", "The Triumph").replace("Baskerville,68","Baskerville,60")
    out = [title]
    rows = []
    for a,b,who,line in CUES:
        assert len(line)/(b-a-.34)<16 and len(line)<57, line
        ground = r"\an7\pos(0,0)\bord0\shad0\1c&H140E0B&\1a&H64&\blur62\p1"
        quad = "m -240 680 l 1840 680 1840 1050 -240 1050"
        settings = r"\fs70" if who else r"\fs59"
        if a==1.12:
            settings = r"\fs66\i0\fsp4"
        for layer,(style,fx,text) in enumerate([("Memory",ground,quad),
            ("Shade",settings+r"\blur9",line),("Memory",settings+r"\blur0.63",line)]):
            out.append(f"Dialogue: {layer},{ass_time(a)},{ass_time(b)},{style},,0,0,0,,"
                       f"{{\\fad(145,195){fx}}}{text}\n")
        label = f"<strong>{escape(who)}</strong> “{escape(line)}”" if who else escape(line)
        mark = f"{int(a)//60:02}:{int(a)%60:02}"
        rows.append(f'<p><a href="./?at={a:g}" aria-label="Play from {mark}">{mark}</a><span>{label}</span></p>')
    (ROOT / "type/triumph.ass").write_text("".join(out))
    page = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Triumph — Story transcript</title>
<link rel="icon" href="laurel.svg">
<style>
@font-face{font-family:Cinzel;src:url(../Cinzel.ttf);font-display:swap}
body{margin:3rem auto;width:88%;max-width:50rem;background:#f2e8cd;color:#271e1a;font:clamp(18px,2.35vw,25px)/1.48 Georgia,serif}
h1{font:500 clamp(2.5rem,9vw,5.25rem)/1.1 Cinzel,Georgia,serif;margin:.4em 0 .12em}
a,strong,small{color:#862b15;font:600 12px/1.5 Arial,sans-serif;letter-spacing:.15em;text-transform:uppercase;text-decoration:none}
a:focus-visible,a:hover{text-decoration:underline;text-underline-offset:.23em}
p{margin:0;padding:.51em 0;display:grid;grid-template-columns:4.4rem 1fr}
p a{padding-top:.71em;font-variant-numeric:tabular-nums;letter-spacing:.1em}
strong{margin-right:.5rem;display:inline-block}
header{border-bottom:1px solid #b4a17b;margin-bottom:1.4em;padding-bottom:1em}
footer{margin-top:1.3em;border-top:1px solid #b4a17b;padding-top:1em}
@media(max-width:580px){body{margin:1.5rem auto}p{grid-template-columns:3.55rem 1fr}p a{padding-top:.4em}}
</style><header><a href="./">← Return to the film</a><h1>The Triumph</h1>
<small>Intertitles and dialogue</small></header><main>"""
    (SITE / "story.html").write_text(page+"\n".join(rows)+
        '</main><footer><a href="./">← Return to the film</a></footer></html>\n')

if __name__=="__main__":
    write()
