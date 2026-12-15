import {mapped,finishMap,unpackNormal} from './finishes.js'
import * as T from 'three/webgpu'
import {texture,uv,vec2,vec3,positionLocal,positionWorld,sin,smoothstep,mix} from 'three/tsl'
import {clock,stream,grain} from './optics.js'
import {batch} from './details.js'
import {mesh,glow,canvasMap,material} from './build.js'
import {foundry} from './patina.js'

const iron=0x303333,dark=0x151613,ivory=0xffe4b7,red=0xb62d13

// Cotton panels threaded over one rail. The lower edges catch the breeze.
function awning(shop,b){
  b(0,2.59,.234,3.76,.037,.048,iron)
  const geometry=new T.PlaneGeometry(3.37,.438,146,14)
  const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const p=positionLocal,u=uv()
  const wave=sin(p.x.mul(57).add(sin(p.x.mul(18)))).mul(.019)
  const sweep=sin(p.x.mul(8).add(clock.mul(2))).mul(.041).add(sin(p.x.mul(12).sub(clock)).mul(.025))
  const bend=u.y.oneMinus().pow(2)
  m.positionNode=p.add(vec3(0,wave.mul(.55).add(sweep.mul(bend,.35)),wave.add(sweep.mul(bend))))
  const fabric=canvasMap(2048,268,(ctx,w,h)=>{
    for(let i=0;i<7;i++){
      ctx.save();ctx.translate(i*w/7,0)
      ctx.fillStyle='#473c33';ctx.fillRect(0,0,w/7-7,h)
      ctx.lineWidth=2;ctx.strokeStyle='#9b7864'
      ctx.strokeRect(8,6,w/7-24,h-11)
      ctx.strokeStyle='#d4b685';ctx.lineWidth=4
      for(let j=0;j<6;j++)for(let k=0;k<4;k++){
        ctx.beginPath();ctx.arc(k*90+11+(j%2)*45,238+j*16,42,Math.PI,2*Math.PI);ctx.stroke()
      }
      if(i===3||i===0||i===6){
        ctx.fillStyle='#e0bb8b';ctx.beginPath();ctx.arc(143,95,68,0,Math.PI);ctx.fill()
        for(let k=0;k<3;k++){
          ctx.beginPath();ctx.moveTo(120+k*22,83);ctx.bezierCurveTo(142+k*22,56,98+k*22,60,125+k*22,27);ctx.stroke()
        }
      }else{
        ctx.font='bold 70px serif';ctx.fillStyle='#e9bc88';ctx.textAlign='center'
        ctx.fillText(['','NIGHT','SOUP','','HOT','TEA'][i],140,133,239)
      }
      ctx.restore()
    }
  })
  const threads=texture(finishMap('weave'),u.mul(vec2(13,1.69)))
  const fold=unpackNormal(threads,.42).y.mul(.31).add(1)
  m.map=fabric;m.alphaTest=.42
  m.colorNode=vec3(.94,.66,.41).mul(wave.mul(22).add(1),grain(u.mul(vec2(1.5,.3))).r.add(.51))
  // Use the printed alpha for slits between separate lengths of cloth.
  m.colorNode=m.colorNode.mul(texture(fabric).rgb,fold,threads.a.mul(.63).add(.55))
  m.opacityNode=texture(fabric).a
  mesh(shop,geometry,m,0,2.353,.237)
  for(let k=0;k<21;k++)b(-1.614+.162*k,2.582,.23,.049,.109,.06,0x422720)
}

function lantern(shop,b){
  b(-1.64,2.72,.48,.06,.071,.94,iron)
  b(-1.64,2.56,.86,.021,.37,.021,dark)
  const outline=[]
  for(let i=0;i<=120;i++){
    const a=i/120
    outline.push(new T.Vector2(.115+.122*Math.sin(a*Math.PI)**.61+.004*Math.sin(i*Math.PI*.5),a*.79))
  }
  const paper=new T.MeshBasicNodeMaterial({side:T.DoubleSide})
  const q=uv(),pit=sin(q.y.mul(188.5)).mul(.2).add(.81)
  const inner=sin(q.y.mul(Math.PI)).mul(.88).add(.12)
  const fibre=grain(q.mul(vec2(.54,.39)))
  paper.colorNode=vec3(3.7,.073,.012).mul(inner,pit,fibre.r.mul(.22).add(.85))
    .add(vec3(.75,.24,.032).mul(inner.pow(7),pit))
  mesh(shop,new T.LatheGeometry(outline,48),paper,-1.64,1.65,.86)
  for(const y of [1.651,2.445])mesh(shop,new T.CylinderGeometry(.129,.129,.063,32),material(iron),-1.64,y,.86)
  glow(shop,-1.64,2,1.13,2.07,2.86,0xff3714,.81)
}

// Grease pencil batch records, thermal tickets and enamel crock labels.
function slip(shop,x,y,z,w,h,heading,rows,angle=0,paper='#ead4a8'){
  const mat=mapped('glaze',{roughness:.79},[2,2],.15)
  mat.map=canvasMap(384,Math.round(384*h/w),(g,W,H)=>{
    g.fillStyle=paper;g.fillRect(0,0,W,H)
    g.fillStyle='#98381a';g.font='bold 54px monospace';g.fillText(heading,24,75,336)
    g.fillRect(24,92,336,5)
    const step=(H-142)/rows.length
    for(const [i,row] of rows.entries()){
      g.fillStyle='#2a211d';g.font=(i===0?'bold ':'')+Math.min(55,step*.68)+'px monospace'
      g.fillText(row,24,107+step*(i+.74),336)
      if(i+1<rows.length){g.fillStyle='#90534066';g.fillRect(24,112+step*(i+1),336,2)}
    }
    const rng=stream(Math.round(182+x*731))
    for(let i=0;i<160;i++){
      g.fillStyle='#79230819';g.beginPath();g.arc(rng()*W,rng()*H,rng()**4*12,0,Math.PI*2);g.fill()
    }
  })
  mat.emissiveMap=mat.map;mat.emissive.setHex(0x967455)
  const slip=mesh(shop,new T.PlaneGeometry(w,h),mat,x,y,z)
  slip.rotation.z=angle
}

export function kitchen(shop,b,steel){
  const r=stream(919),hardware=foundry(shop),{pipe,rim}=hardware
  const ceramic=mapped('glaze',{roughness:.39})
  const cylinder=batch(shop,new T.CylinderGeometry(.5,.5,1,16),ceramic)
  const food=batch(shop,new T.SphereGeometry(.5,10,7),ceramic)
  const jar=batch(shop,new T.LatheGeometry([[0,0],[.44,0],[.5,.04],[.5,.64],[.488,.71],[.21,.79],[.21,1],[0,1]].map(v=>new T.Vector2(...v)),16),ceramic)
  const bowl=batch(shop,new T.LatheGeometry([[.21,0],[.23,.07],[.39,.43],[.481,.83],[.5,1],[.48,1],[.39,.54],[.19,.11],[0,.11]].map(v=>new T.Vector2(...v)),32),ceramic)
  function bottle(x,y,z,h,d,k){
    jar(x,y,z,d,h,d,[0x541900,0x9b5122,0x827344,0x304934,0x632112][k%5])
    cylinder(x,y+h,z,d*.51,.028,d*.51,k%3?red:dark)
    cylinder(x,y+h*.368,z,d*1.015,h*.36,d*1.015,k%4?0xe5be87:0xc6421b)
    b(x,y+h*.37,z+d*.511,d*.28,h*.244,.002,k%4?dark:ivory)
    for(let i=-1;i<2;i++)b(x,y+h*.37+i*.013,z+d*.533,d*.194,.003,.001,k%4?ivory:red)
  }
  for(let j=0;j<2;j++)for(let i=0;i<18;i++){
    const x=-1.59+i*.185,y=1.494+.48*j,z=-1.876+r()*.06
    if(i<3||i>12)bottle(x,y,z,.17+.18*r(),.092+r()*.045,i+j)
    else if(i%3===0)for(let k=0;k<2+Math.floor(r()*4);k++)bowl(x,y+k*.034,z,.178,.085,.178,j?ivory:0x963423)
    else if(i%3===1){
      cylinder(x,y+.086,z,.142,.174,.142,0x713719)
      cylinder(x,y+.185,z,.154,.022,.154,ivory)
    }
  }
  for(let i=0;i<4;i++)bottle(.863+i*.106,1.04,.036+r()*.075,.169+r()*.102,.083,i)
  for(let i=0;i<3;i++)bottle(-1.69+i*.153,1.04,-.54,.244+r()*.13,.098,4-i)
  // Order rail, strainer baskets and perforated skimmers.
  pipe([[-1.7,2.221,-.75],[1.66,2.221,-.75]],.015,0xd4b391)
  for(const x of [-1.53,-1.34,-1.12,-.88,.64,.85,1.06,1.31]){
    const y=1.81+r()*.108
    pipe([[x,y,-.748],[x,2.178,-.749],[x,2.256,-.737],[x,2.257,-.786],[x,2.205,-.794]],.0095,0xe0ac76)
    cylinder(x,y+.112,-.748,.034,.191,.034,0x472518)
    if(x>0){
      rim(x,y-.042,-.75,.089,.007,0xd2af8c)
      for(let i=-3;i<=3;i++){
        const d=Math.sqrt(.084**2-(i*.022)**2)
        b(x+i*.022,y-.042,-.75,.003,d*2,.005,ivory)
        b(x,y-.042+i*.022,-.751,d*2,.003,.004,ivory)
      }
    }else{
      mesh(shop,new T.SphereGeometry(.072,18,12),steel,x,y-.036,-.75).scale.z=.48
      rim(x,y-.036,-.75,.074,.004,0xc6aa8e)
    }
  }
  for(let j=0;j<3;j++){
    const x=1.1+j*.217,z=-.441
    b(x,1.092,z,.214,.109,.342,iron)
    for(let k of [-1,1]){
      b(x+.1*k,1.154,z,.012,.023,.339,0xfed7a3)
      b(x,1.154,z+.166*k,.21,.023,.012,0xcda675)
    }
    for(let i=0;i<29;i++)food(x-.064+r()*.134,1.153+r()*.04,z-.136+r()*.272,.043,.04,.06,[0x81b644,0x9a3214,0xe3b97d][j],0,r()*3)
  }
  const soup=new T.MeshBasicNodeMaterial()
  const a=positionWorld.xz,cloud=grain(a.mul(.42).add(clock.mul(.037)))
  const boiling=grain(a.mul(.87).add(cloud.a.mul(.084),clock.mul(-.065)))
  soup.colorNode=mix(vec3(.239,.042,.008),vec3(.82,.37,.028),cloud.a).add(vec3(1.92,.99,.47).mul(smoothstep(.69,.88,boiling.g)))
  for(const x of [-.97,-.37]){
    mesh(shop,new T.CylinderGeometry(.22,.22,.013,48),soup,x,1.243,-.32)
    for(let j=0;j<28;j++){
      const angle=r()*Math.PI*2,d=r()*.2
      food(x+d*Math.sin(angle),1.249,-.32+d*Math.cos(angle),.02,.011,.019,j%2?ivory:0x498819)
    }
  }
  // A finished order on the lip of the pass.
  const x=.061,z=.027
  bowl(x,1.039,z,.307,.124,.307,0x2c251d)
  cylinder(x,1.148,z,.275,.006,.275,0xa54a19)
  for(let i=0;i<21;i++){
    const pts=[]
    for(let j=0;j<=8;j++){
      const f=i*.336+j*.38
      pts.push([x+(r()*.059+.062)*Math.cos(f),1.156+r()*.011,z+(.048+r()*.061)*Math.sin(f)])
    }
    pipe(pts,.0027,0xf2c97a)
  }
  for(const s of [-1,1]){
    food(x+s*.041,1.176,z+.046,.07,.034,.086,ivory,.4,s*.4)
    food(x+s*.041,1.191,z+.046,.044,.02,.049,0xff8000,.29)
    b(x+s*.035,1.192,z-.097,.064,.135,.003,0x172616,1,s*.31,-s*.37)
  }
  for(let i=0;i<33;i++)food(x+r()*.108-.054,1.18+r()*.011,z-.033+r()*.042,.014,.013,.019,i%2?0x428321:0x9dc241)
  // Worn oak nosing, a brass splash strip and counter screws.
  b(0,1.001,.216,3.76,.094,.054,0x885336)
  b(0,1.021,.244,3.75,.021,.006,0xb89062)
  for(let i=0;i<18;i++)cylinder(-1.78+.21*i,.998,.245,.012,.009,.012,iron,Math.PI/2)
  for(let i=0;i<3;i++){
    const x=-1.238+i*.321
    b(x,1.776,-2.032,.298,.492,.018,0xffd997)
    slip(shop,x,1.776,-2.021,.298,.492,['KELP  3A','STOCK  5B','NIGHT PREP'][i],[
      ['South Pier','6 L cold','85 g kelp','16:20 in','20:30 out','Strain x2','J. Ho'],
      ['Beef shin','14 bowls','19:15 skim','21:45 skim','23:30 salt','Hold 74 C','Mei'],
      ['Cut chives','Fill oil','18 eggs','4 rice pots','Soak kelp','01:15 bins','02:00 close']
    ][i])
    b(x,2.003,-2.012,.052,.029,.021,iron)
  }
  // Pickling crock, brass taps, exposed hoses and grease traps between
  // the two stock lines. Different diameters catch separate strip highlights.
  const steelJug=batch(shop,new T.CylinderGeometry(.5,.5,1,32),steel)
  for(const [x,y,z,d,h] of [[-1.376,1.035,-.38,.313,.46],[1.581,1.037,-.537,.246,.392],[-.978,.912,-1.66,.526,.424],[.775,.917,-1.63,.402,.497]]){
    steelJug(x,y+h*.5,z,d,h,d)
    steelJug(x,y+h,z,d+.021,.025,d+.021)
    steelJug(x,y+h+.029,z,.075,.05,.075)
    slip(shop,x,y+h*.77,z+d*.508,.091,.077,x<0?'GINGER':'CHILLI',[h>.44?'07 DEC':'11 DEC','Mei'])
    for(const side of [-1,1]){
      const a=x+side*.45*d
      pipe([[a,y+h-.112,z],[a+side*.063,y+h-.071,z],[a+side*.061,y+h-.043,z],[a,y+h-.06,z]],.008,0xc99864)
    }
  }
  steelJug.finish()
  b(0,.81,-1.766,3.64,.23,.725,iron)
  for(let k=0;k<3;k++){
    const x=-1.771+k*.049
    pipe([[x,2.5,-.6],[x,1.7,-.594],[x,1.42,-.581],[x+.072,1.373,-.582],[x+.25,1.398,-.622]],.014,k===0?0x87652a:0x47453c)
  }
  for(let k=0;k<13;k++){
    const x=.551+.069*k
    pipe([[x,2.134,-.126],[x,2.227,-.123],[x+.017,2.242,-.163],[x+.023,2.172,-.175]],.004,0xb1a886)
  }
  for(let i=0;i<4;i++){
    const x=-1.01+.146*i,z=.081+(r()-.5)*.082
    cylinder(x,1.086,z,.091,.093,.091,i%2?0x6c351b:0x8a571e)
    cylinder(x,1.135,z,.097,.015,.097,i%2?red:ivory)
    cylinder(x,1.166,z,.023,.058,.023,red)
    cylinder(x,1.083,z,.092,.046,.092,ivory)
  }
  for(let i=0;i<2;i++){
    const x=-.388+.114*i
    cylinder(x,1.104,.048,.084,.134,.084,0xb68c57)
    cylinder(x,1.117,.048,.086,.08,.086,0x7b9996)
    cylinder(x,1.172,.048,.072,.002,.072,0x4a2914)
  }
  for(let i=0;i<65;i++){
    const x=(r()-.5)*3.49,y=.15+r()*.709
    const w=.013+r()**3*.116
    b(x,y,.082,w,w*r(),.002,i%3?0x593722:0xcf9d76,.62,0,r()-.5)
  }
  for(let i=0;i<4;i++){
    const x=1.158+.164*i,y=1.986+r()*.097
    const a=r()*.16-.08
    slip(shop,x,y,-.535,.149,.227,'TICKET '+(186+i),[
      ['1 MISO','1 EGG','NO CHILLI','EAT IN','23:43  LOK'],
      ['2 SHOYU','1 KELP','LESS SALT','TO GO','23:44  LIN'],
      ['1 BEEF','1 RICE','2 TEA','SEAT 3','23:46  YIU'],
      ['1 PORK','2 EGG','CHILLI x2','TO GO','23:47  KAI']
    ][i],a,i===2?'#ffe0b3':'#e2dfcf')
    b(x,y+.111,-.534,.026,.038,.015,iron,1,0,a)
  }
  awning(shop,b);lantern(shop,b)
  hardware.build();food.finish();cylinder.finish();jar.finish();bowl.finish()
}
