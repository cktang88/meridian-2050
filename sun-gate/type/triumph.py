"""Bake the lettering and ornaments for The Triumph. Requires fonttools."""
from math import cos, pi, sin, hypot
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory
import sys
from shutil import copyfile

here = Path(__file__).resolve().parent
font = here.parents[1] / 'public/sun-gate/Cinzel.ttf'
# The earlier engraver writes a file alongside itself. Run a private copy to
# borrow its kerning and Bezier flattener without rebuilding the other film.
with TemporaryDirectory() as scratch:
    wrapper = Path(scratch) / 'engrave.py'
    copyfile(here/'engrave.py', wrapper)
    argv = sys.argv
    try:
        sys.argv = [str(wrapper), str(font)]
        line = runpy.run_path(str(wrapper))['line']
    finally:
        sys.argv = argv


def paths(name, curves):
    yield 'static constexpr short '+name+'[] = {\n'
    for curve in curves:
        points = [len(curve)] + [round(16*x) for p in curve for x in p]
        for i in range(0,len(points),16):
            yield '    '+','.join(map(str,points[i:i+16]))+',\n'
    yield '    0\n};\n'


def stroke(points, width):
    left, right = [], []
    for i, (x,y) in enumerate(points):
        a,b = points[max(0,i-1)]
        c,d = points[min(len(points)-1,i+1)]
        s = width/(2*hypot(c-a,d-b))
        left.append((x+(d-b)*s,y-(c-a)*s))
        right.append((x-(d-b)*s,y+(c-a)*s))
    return left + right[::-1]


def laurel():
    for sign in (-1,1):
        def pos(t,r=0):
            return 800+sign*(173+r)*sin(t), 133+(173+r)*cos(t)
        yield stroke([pos(.44+.011*i) for i in range(122)], 2.7)
        for k in range(9):
            t=.47+.145*k
            for side in ((-1,1) if k<8 else (0,)):
                def leaf(u,edge):
                    length = 1.45 if not side else 1
                    return pos(t+length*.163*u, side*(17*u+2) + edge*6.2*sin(pi*u))
                yield [leaf(i/16,1) for i in range(17)]+[leaf(i/16,-1) for i in range(15,0,-1)]


with (here/'triumph.inc').open('w') as f:
    f.write('// Generated with triumph.py using Cinzel by Natanael Gama.\n')
    f.writelines(line('article','THE',600,47,17,800,382,True))
    f.writelines(line('title','TRIUMPH',540,169,28,800,557,True))
    f.writelines(paths('branches',laurel()))
