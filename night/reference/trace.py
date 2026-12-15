"""Show the photo measurements over the matching render. Requires Pillow."""
from pathlib import Path
import json,sys
from PIL import Image,ImageDraw
root=Path(__file__).parent
points=json.loads((root/'landmarks.json').read_text())
for name in sys.argv[1:]:
    file=Path(name)
    frame=Image.open(file).convert('RGB')
    scale=frame.width/points['size'][0]
    draw=ImageDraw.Draw(frame,'RGBA')
    for key,chain in points['wide' if file.stem.endswith('1') else 'tight'].items():
        path=[(x*scale,y*scale) for x,y in chain]
        if key=='lights':
            for x,y in path:draw.ellipse((x-9,y-9,x+9,y+9),outline='#ff853a',width=2)
        else:draw.line(path,(46,252,245,200),max(1,round(scale*1.5)))
    frame.save(file.with_suffix('.trace.png'))
