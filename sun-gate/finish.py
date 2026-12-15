"""Assemble absolute, frame-locked reels and the memory scenes. Encode each only when it changes."""
from pathlib import Path
import argparse
import os
import subprocess
import json
import hashlib

here = Path(__file__).resolve().parent
os.chdir(here)
site = here.parent / 'public' / 'sun-gate'
work = Path(os.environ.get("BUILD", here / "build")).resolve()
base = (0,5,10,16,20,23,26,29,32,36,40,44,48,50,54,58,62,66,70,74,78,82,85,89,93,96,99,104,
        108,112,116,119,123,126,130,134,137,141,145,149,152,155,158,161,164,166,169,172,
        175,177,180,183,186,189,192,195,198,201,205,210,215,218,222,225,229,232,236,240)
inserts = {16:[(316,8)],50:[(350,6)],108:[(408,6)],195:[(495,4),(499,4)],
           225:[(525,4),(529,4),(533,4),(537,4)],232:[(552,4)]}
def timeline():
    start=0
    for a,b in zip(base,base[1:]):
        for number,duration in inserts.get(a,[])+[(a,b-a)]:
            yield start,number,duration
            start+=duration
    assert start==288

def run(args):
    subprocess.run(["ffmpeg","-nostdin","-y","-loglevel","error","-xerror",*map(str,args)],check=True)

def verify(file,seconds):
    meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v',
        '-show_entries','stream=nb_frames,width,height,r_frame_rate','-of','json',file]))['streams'][0]
    assert int(meta["nb_frames"])==24*seconds and meta["r_frame_rate"]=="24/1" and meta["width"]==1600 and meta["height"]==800, (file,meta)

def caption_key(start, duration, script):
    """Hash the styles and only dialogue events that intersect this reel."""
    def seconds(stamp):
        h, m, s = stamp.split(':')
        return int(h)*3600 + int(m)*60 + float(s)

    selected = []
    for line in script.splitlines(keepends=True):
        if line.startswith("Dialogue:"):
            a, b = line.split(",", 3)[1:3]
            if seconds(b) <= start or seconds(a) >= start + duration:
                continue
        selected.append(line)
    return "".join(selected).encode()

def tag_for(file, start, duration, script):
    return hashlib.sha256(caption_key(start, duration, script) +
        f'{file.stat().st_mtime_ns}:{start}:edition4'.encode()).hexdigest()

def encode(start,number,duration):
    file=work/f'r{number}.mp4'
    verify(file,duration)
    tag=tag_for(file, start, duration, Path("type/story.ass").read_text())
    label=work/f'label{number}'
    high=work/f'hq{number}.mp4'
    small=work/f'web{number}.mp4'
    if label.exists() and label.read_text()==tag and high.is_file() and small.is_file():
        return
    # Stamp the translated scene at its time on the edited film, then reset both local clocks.
    vf=(f'[0:v]setpts=PTS+{start}/TB,ass=type/story.ass:fontsdir=type/baskerville,'
        'setpts=PTS-STARTPTS,split=2[h][s]')
    def track(name,dest,crf,maximum,buf):
        return ["-map",f"[{name}]","-c:v","libx264","-preset","veryfast","-threads","1",
                "-pix_fmt","yuv420p","-crf",crf,"-maxrate",maximum,"-bufsize",buf,
                "-g",48,"-keyint_min",48,"-sc_threshold",0,"-bf",2,"-x264-params","b-adapt=0",
                "-color_primaries","bt709","-color_trc","bt709","-colorspace","bt709",dest]
    run(["-threads",1,"-i",file,"-filter_complex_threads",1,"-filter_complex",vf,
         *track("h",high,15,"10600k","8200k"),*track("s",small,18,"2500k","1350k")])
    for path in (high,small):
        verify(path,duration)
    label.write_text(tag)
    print(f'{start:03}   reel {number}   {duration}s',flush=True)

def join(high,stop=288):
    key="hq" if high else "web"
    sections=[(n,d) for a,n,d in timeline() if a<stop]
    assert sum(d for n,d in sections)==stop
    playlist=work/f'{key}.txt'
    playlist.write_text("".join(f"file '{key}{n}.mp4'\nduration {d}\n" for n,d in sections))
    dest=work/"The-Sun-Gate.mp4" if high else site/"the-sun-gate.mp4"
    if stop<288: dest=work/f"screen{stop}.mp4"
    run(["-f","concat","-safe",0,"-i",playlist,"-i",work/"passengers.wav","-t",stop,
         "-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","192k" if high else "150k",
         "-movflags","+faststart",dest])
    verify(dest,stop)
    if high and stop==288:
        out=site/"cinema"
        out.mkdir(exist_ok=True)
        run(["-i",dest,"-map","0:v","-map","0:a","-c","copy","-f","hls","-hls_time",6,
             "-hls_playlist_type","vod","-hls_flags","independent_segments","-hls_segment_type","fmp4",
             "-hls_fmp4_init_filename","init.mp4","-hls_segment_filename",out/"part%03d.m4s",out/"index.m3u8"])
    print(dest,dest.stat().st_size,flush=True)
if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("mode",choices=["all","encode","join","screen","plan"],default="all",nargs="?")
    cli.add_argument("--start",type=int,default=0)
    cli.add_argument("--stop",type=int,default=288)
    args=cli.parse_args()
    for start,number,length in timeline():
        if args.mode=="plan": print(number,number+length)
        if args.mode in {"encode","all","screen"} and args.start<=start<args.stop:
            encode(start,number,length)
    if args.mode=="screen": join(True,args.stop)
    if args.mode in {"join","all"}:
        join(True)
        join(False)
