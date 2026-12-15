"""Check every frame, manifest, shot, chapter, timestamp and site link."""
from pathlib import Path
import html
import re
import check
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
    check.check_master()

if __name__=='__main__':
    main()
