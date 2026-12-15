"""Check every frame, manifest, shot, chapter, timestamp and site link."""
from pathlib import Path
import html
import re
import check
import numpy as np
from triumph_boards import shots
from triumph import site, timeline

def check_captions():
    def seconds(stamp):
        h,m,s=stamp.split(":")
        return int(h)*3600+int(m)*60+float(s)
    script=(Path(__file__).parent/"type/triumph.ass").read_text()
    transcript=(site/"story.html").read_text()
    lines=re.findall(r"^Dialogue: 2,([^,]+),([^,]+),Memory,.*?\}(.+)$",script,re.M)
    links=re.findall(r'<a href="\./\?at=([\d.]+)"[^>]*>[^<]+</a><span>(.*?)</span>', transcript)
    assert len(lines)==len(links) and len(lines)>=20
    last=0
    for (a,b,words),(link,line) in zip(lines,links):
        assert last<=seconds(a)<seconds(b)<=280
        assert float(link)==seconds(a)
        assert html.unescape(re.sub(r"<strong>.*?</strong> ","",line)).strip('“”')==words
        last=seconds(b)
    vtt=(site/"sound.vtt").read_text()
    cues=re.findall(r"^([\d:.]+) --> ([\d:.]+) line:12%$",vtt,re.M)
    assert len(cues)==vtt.count('-->')>60
    last=0
    for a,b in cues:
        assert last<=seconds(a)<seconds(b)<=284
        last=seconds(b)
    assert last>280
    print("Verified",len(lines),"story captions and",len(cues),"sound cues")

def check_replays(luma):
    """Look for copies of a whole second of action anywhere else in the film.

    This catches reused footage after compression and minor colour changes.
    Human review is still needed for a repeated pose or a different angle.
    """
    rate = 8
    images = luma[:280 * 24:24 // rate].reshape(-1, 16, 6, 32, 6)
    light = images.mean(axis=(2,4), dtype=np.float32).reshape(len(images), -1)
    light -= light.mean(axis=1, keepdims=True)
    light /= np.maximum(1, np.linalg.norm(light, axis=1, keepdims=True))
    similarity = light @ light.T
    count = len(light) - rate + 1
    score = np.zeros((count, count), np.float32)
    for offset in range(rate):
        score += similarity[offset:offset+count,offset:offset+count] / rate
    score = np.triu(score, k=rate)
    a,b = np.unravel_index(score.argmax(), score.shape)
    print(f"Closest one-second match {score[a,b]:.5f} at {a/rate:.3f}s and {b/rate:.3f}s")
    assert score[a,b] < .997, "Review the two sequences for repeated footage"

def main():
    reels=list(timeline())
    assert len(set(n for a,n,d in reels))==len(reels)
    assert sum(d for a,n,d in reels)==284
    # Reuse the same media tests for both editions.
    check.site=site
    check.clip=site/'the-triumph.mp4'
    check.SECONDS,check.TITLE_AT,check.FRAME_COUNT=284,280,284*24
    check.shots=shots
    for name in ('index.html','boards.html','story.html'):
        check.LocalMedia().feed((site/name).read_text())
    assert (site/'boards.html').read_text().count('<article>')==len(shots)
    assert 'cinema/index.m3u8?v=284' in (site/'player.js').read_text()
    assert list(map(int,re.findall('data-seek="(\\d+)"',(site/'index.html').read_text())))==[0,56,111,195]
    check_captions()
    check.check_stream(site/'cinema')
    frames = check.check_master()
    # This edition has dark lettering on a light plate. Check the name and
    # sunburst separately so a blank sheet cannot pass the title check.
    assert (frames[-1,54:74,34:158] < 120).mean() > .10
    assert (frames[-1,8:35,72:122] < 120).mean() > .15
    check_replays(frames)

if __name__=='__main__':
    main()
