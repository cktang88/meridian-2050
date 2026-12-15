"""Produce the thirteen story captions, linked transcript, and optional FFmpeg burn.

Run from any directory. All cue times are absolute seconds in the 288-second cut.
The local Libre Baskerville Italic font and its OFL license are in baskerville/.
"""
from argparse import ArgumentParser
from html import escape
from pathlib import Path
from subprocess import run

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT.parent / "public/sun-gate"
FILTER = "ass=type/story.ass:fontsdir=type/baskerville"
CUES = [
    (11.4, 15.7, "Mother’s name was the first word I wrote."),
    (18, 23, "She was three when the English ships left her here."),
    (32, 36, "Mother always saved the heaviest for me."),
    (48.1, 51.85, "The ships were due back at dawn."),
    (59.5, 63.8, "On board, it was the next morning."),
    (74, 77.5, "Forty-six years had passed in Asteria."),
    (88, 92, "They thought we’d hidden their children."),
    (112.7, 117, "We thought they’d come for ours."),
    (122.5, 127, "Mother had given me her half of the tally."),
    (216, 220, "He called me Anne."),
    (263.2, 267.3, "Behind me, Mother answered."),
    (269.5, 274.5, "My grandfather was younger than Mother."),
    (280.08, 283.91, "All we could bring James Reed was his father’s half."),
]

HEADER = """[Script Info]
Title: The Sun Gate
ScriptType: v4.00+
PlayResX: 1600
PlayResY: 800
ScaledBorderAndShadow: yes
WrapStyle: 2
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Memory,Libre Baskerville,68,&H00E4F6FF,&H00E4F6FF,&H3D181213,&H48191615,0,-1,0,0,100,100,0.4,0,1,1.55,1.1,2,48,48,54,1
Style: Shade,Libre Baskerville,68,&H70181314,&H70181314,&H72181314,&HFF000000,0,-1,0,0,100,100,0.4,0,1,7,0,2,48,48,54,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def ass_time(t):
    return f"0:{int(t)//60:02d}:{t%60:05.2f}"


def write_captions():
    lines = [HEADER]
    # Feather the foot of the frame to keep the white ink visible against marble.
    fade = r"\fad(185,220)"
    ground = r"\an7\pos(0,0)\bord0\shad0\1c&H140E0B&\1a&H64&\blur62\p1"
    quad = "m -240 680 l 1840 680 1840 1050 -240 1050"
    for a, b, text in CUES:
        assert len(text)/(b-a-.4) < 16
        layers = [
            ("Memory", ground, quad),
            ("Shade", r"\blur9", text),
            ("Memory", r"\blur0.63", text),
        ]
        for n, (style, settings, data) in enumerate(layers):
            lines.append(f"Dialogue: {n},{ass_time(a)},{ass_time(b)},{style},,0,0,0,,"
                         f"{{{fade}{settings}}}{data}\n")
    (ROOT / "type/story.ass").write_text("".join(lines), encoding="utf-8")


def write_transcript():
    page = ['''<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Sun Gate — Story transcript</title>
<link rel="icon" type="image/svg+xml" href="sun.svg">
<style>
@font-face{font-family:Cinzel;src:url(Cinzel.ttf);font-display:swap}
body{margin:3rem auto;width:88%;max-width:50rem;background:#f2e8cd;color:#271e1a;font:clamp(18px,2.35vw,26px)/1.5 Georgia,serif}
h1{font:500 clamp(2.5rem,8vw,5.25rem)/1.1 Cinzel,Georgia,serif;margin:.4em 0 .12em}
a,span{color:#862b15;font:600 12px/1.5 Arial,sans-serif;letter-spacing:.15em;text-transform:uppercase;text-decoration:none}
a:focus-visible,a:hover{text-decoration:underline;text-underline-offset:.23em}
p{margin:0;padding:.5em 0;display:grid;grid-template-columns:4.7rem 1fr}
p a{padding-top:.74em;font-variant-numeric:tabular-nums;letter-spacing:.1em}
header{border-bottom:1px solid #b4a17b;margin-bottom:1.4em;padding-bottom:1em}
footer{margin-top:1.3em;border-top:1px solid #b4a17b;padding-top:1em}
@media(max-width:580px){body{margin:1.5rem auto}p{grid-template-columns:3.9rem 1fr}p a{padding-top:.4em}}
</style>
<header><a href="./">← Return to the film</a>
<h1>The Sun Gate</h1>
<span>Story transcript</span></header>
<main>''']
    for a, _, text in CUES:
        mark = f"{int(a)//60:02}:{int(a)%60:02}"
        page.append(f'<p><a href="./?at={a:g}" aria-label="Play from {mark}">{mark}</a>{escape(text)}</p>')
    page.append('</main><footer><a href="./">← Return to the film</a></footer></html>')
    (SITE / "story.html").write_text("\n".join(page)+"\n", encoding="utf-8")


def ffmpeg(source, options, seek=0):
    command = ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-threads", "2"]
    if seek:
        command += ["-ss", str(seek)]
    run(command + ["-i", source.resolve(), "-filter_threads", "1", *options], cwd=ROOT, check=True)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--burn", nargs=2, type=Path, metavar=("MASTER", "OUTPUT"))
    parser.add_argument("--proof", type=Path, help="Sample each caption over an unlettered 288 s edit")
    args = parser.parse_args()
    write_captions()
    write_transcript()
    if args.proof:
        directory = ROOT / "build/story"
        directory.mkdir(parents=True, exist_ok=True)
        for i, (a, b, _) in enumerate(CUES, 1):
            t = (a+b)/2
            ffmpeg(args.proof, ["-y", "-vf", f"setpts=PTS+{t}/TB,{FILTER}",
                               "-frames:v", "1", "-threads", "1", "-q:v", "1",
                               directory / f"proof-{i:02d}.jpg"], seek=t)
    if args.burn:
        source, output = args.burn
        ffmpeg(source, ["-n", "-map", "0:v:0", "-map", "0:a?", "-vf", FILTER,
                        "-c:v", "libx264", "-preset", "fast", "-crf", "16",
                        "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_trc", "bt709",
                        "-color_primaries", "bt709", "-c:a", "copy", "-movflags", "+faststart",
                        output.resolve()])


if __name__ == "__main__":
    main()
