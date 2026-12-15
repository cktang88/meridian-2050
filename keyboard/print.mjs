// Rebuild the print atlas with Node and Playwright. Font faces are only needed
// here so the printed legends stay identical on phones and desktop browsers.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { keys } from './layout.js'

const browser = await chromium.launch({ executablePath:process.env.CHROMIUM })
const page = await browser.newPage()
const png = await page.evaluate(keys => {
  const paper = document.createElement('canvas')
  paper.width = 4096
  paper.height = 1280
  const g = paper.getContext('2d')
  const ink='#211f1c', rust='#d4682c', orange='#eb6b22', bone='#fafaf6'
  const weight=600
  // Optical bounds, in reference units, independent of typeface bearings.
  function text(s,x,y,w,h,color=ink,bold=weight,font='Liberation Sans') {
    g.save()
    g.font = bold+' 100px "'+font+'", sans-serif'
    const m = g.measureText(s)
    g.translate(x-w/2, y-h/2)
    g.scale(w/(m.actualBoundingBoxRight+m.actualBoundingBoxLeft),
      h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
    g.fillStyle=color
    g.fillText(s,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent)
    g.restore()
  }
  function box(x,y,w,h,r,c) {
    g.beginPath()
    g.roundRect(x-w/2,y-h/2,w,h,r)
    g.fillStyle=c
    g.fill()
  }
  const dot=(x,y,r,c=ink)=>box(x,y,2*r,2*r,r,c)
  function stroke(path,w,c) {
    g.lineWidth=w
    g.strokeStyle=c
    g.stroke(new Path2D(path))
  }
  function nav({label,row,code}) {
    g.save()
    g.translate(0, row===0 ? 2 : 0)
    const black='#33231c'
    dot(-15.4,-16.7,8,black)
    if(code==='Delete') {
      stroke('M-19 -20.3h7.2v7.2H-19Z M-20 -12L-11 -21',1.1,orange)
    } else if(code==='Escape') {
      stroke('M-19 -20L-12 -13M-19 -14v-6h6',1.5,orange)
    } else {
      g.save()
      g.translate(-15.4,-16.7)
      if(code==='PageDown')g.rotate(Math.PI)
      stroke('M-5 0l5 -5 5 5 M-5 5l5 -5 5 5',1.65,orange)
      g.restore()
    }
    g.save()
    g.beginPath()
    g.rect(-6,-24,31,16)
    g.clip()
    for(let x=-16;x<26;x+=6.1) stroke('M'+x+' -8l10 -16',2.6,'#924213')
    g.restore()
    text(label,-2.4,2.3,43,13,black,500,'Noto Sans CJK SC')
    text('Row.'+(row+1),-12,15.4,22.7,6.1,black,700)
    text('1.Unit',-12,22.7,21.9,5.8,black,700)
    g.restore()
  }
  function arrow(code) {
    const up = code==='ArrowUp'
    g.translate(0,1.8)
    if(up) dot(0,0,22.1,'#373835')
    else {
      if(code!=='ArrowRight')dot(21.2,0,1.98)
      if(code!=='ArrowLeft')dot(-21.2,0,1.98)
    }
    g.rotate(({ArrowUp:0,ArrowLeft:-1,ArrowDown:2,ArrowRight:1})[code]*Math.PI/2)
    stroke('M0 12V-10 M-11.4 1L0 -10.5 11.4 1',4.1,up ? bone:orange)
  }
  function slashedO(x,y,r) {
    g.save()
    g.translate(x,y)
    g.scale(r/10,r/10)
    g.beginPath()
    g.ellipse(0,0,8.1,8.6,0,0,2*Math.PI)
    g.lineWidth=3.25
    g.strokeStyle=ink
    g.stroke()
    stroke('M-6.5 6L6.5 -6',3.1,ink)
    g.restore()
  }
  function label(k) {
    const {row,code,units,label:l,color}=k
    if (color==='orange') return nav(k)
    if (code.startsWith('Arrow')) return arrow(code)
    if (code==='Backspace') {
      text('"N',-28.6,-9,32.5,24.1)
      slashedO(1.2,-9,11.9)
      text('T"',30.4,-9,30.9,24.1)
      text('FOR RESALE',.7,16.7,123,14.4)
      return
    }
    if (code==='MetaLeft') {
      text('"N',-11,-7,25,17.5)
      slashedO(11,-7,8.5)
      text('"',23,-12.5,5,6.5)
      text('PHOTO',0,12,48,11)
      return
    }
    if (code==='Space') return text('"THIS IS PLASTIC"',0,.5,314,23)
    if (code==='Enter') {
      box(.35,1.1,126,26.8,5,'#30322d')
      text('"REPEATER"',.35,1.5,113,14.4,bone)
      return
    }
    if (l.length===1) return text(l,0,.5, l==='I' ? 4.7 : 'MW'.includes(l)?28:20.5,24)
    if (l.length===2 && !['BT','FN'].includes(l)) {
      if (code==='Semicolon') {
        text(';',-13,-4,4.2,15)
        text(':',13,-5,4.2,12.5)
      } else if(code==='Period'||code==='Comma') {
        text(l[0],-13,.5,4.2,code==='Comma'?7:4.2)
        text(l[1],13,-3.9,13,13)
      } else if(code==='Backslash') {
        stroke('M-18 -12L-11 4M14 -12V4',2.46,ink)
      } else if(code==='Quote') {
        stroke('M-11 -10l-3 9 M12 -10l-3 9 M19 -10l-3 9',2.6,ink)
      } else {
        for (let i=0;i<2;i++) {
          const c=l[i], w='|!'.includes(c)?2.5:'[]{}()1\\/'.includes(c)?8.3:'=+*'.includes(c)?16:14
          text(c,(i-.5)*30-(code==='Equal'?1.65:0),-4.4+(c==='_'?6:0),w,c==='='?7.65:c==='-'||c==='_'?2.4:c==='.'?3:16.2,c==='|'?'#161715':ink)
        }
      }
    } else {
      const w=({CTRL:47,HOME:49,SHIFT:49,TAB:36,FN:29,BT:30,ALT:38,'CAPS LOCK':83})[l]
      text('"'+l+'"',0,-5.1,w,10.2)
    }
    const unit=units===1 ? '1.Unit':units+'.Unit'
    const n=Math.min(4,row+1)
    text('Row.'+n,units===1?-12.7:-18.3,18.65,21.4,6.35,rust)
    text(unit,units===1?12.4:13.55,18.65,units===1?21.1:unit.length*3.84,6.35,rust)
  }
  g.scale(256/82.05,256/82.05)
  for(const k of keys) {
    g.save()
    g.translate(k.uv[0]*16*82.05,(1-k.uv[1])*5*82.05)
    label(k)
    g.restore()
  }
  return paper.toDataURL('image/png').split(',')[1]
}, keys)
await writeFile(new URL('./legends.png',import.meta.url),Buffer.from(png,'base64'))
await browser.close()
