// Ready themes, part WEST: the Maghrib, Andalus, Egypt, the Levant, Arabia, Africa (11 themes, group 'tiles'). themes.js calls add() once, when the site starts.
// The rules (tools/themes-test.js checks them; app/lab/themes.html shows the themes):
//   1. Everything goes inside add(). Imported functions are called only inside a make (when a theme is worn), never while add() itself runs.
//   2. A line of READY is [key, name, group, tone, bg1, bg2, ink, accent, brand, pattern, its strength, scene]. Keys: a-z only, unique on the site.
//   3. Never people, animals or any living figure, never writing. The middle of a scene (x 280..1320, y 150..720) stays faint or empty.
//   4. Plain SVG: no filter, mask, text, image, style or animation. A pattern up to 3,000 characters, a scene up to 14,000 and 350 elements.
//   5. Safari 16: no ?? and no ?. in the code. No Math.random (random(seed) gives the same picture every time).
import { mix, ngon, starPts, tile } from './themes.js';
import { W, H, n1, star, glow, stars, crescent, sun, dunes, peaks, palm, branch, branches, blossom, tulip, shamsa, corners, border, lantern, random } from './scenes.js';

// The small pieces at the top of add():
//   N(n or list, f): f for each, joined. at: the point at a distance and an angle. p: a path (fill, line, its width); ln: only its line; o: a circle; e: a star; dia: a diamond.
//   dot: round dots along a line, a gap apart. put: moved and scaled. lin: a gradient of three colours (v: from top to bottom). rep: a small repeating tile inside a scene.
//   turn: a piece and its copies; both: the left side and its mirror image; four: a quarter of a tile, mirrored. band: a strip from edge to edge. dk, lt: darker, lighter.
//   bloom: n petals. net: the n lines of the star polygon {n/k}. ring: a circle as a path. teeth: battlements. lobes: an arch of n round lobes from x = a to b.
export function add({ PATTERNS, SCENES, READY }) {
  const N=(n,f)=>(n.map?n:Array.from({ length:n },(_,i)=>i)).map(f).join(''),f1=(...a)=>a.map(n1).join(' '),
    at=(x,y,r,d)=>f1(x+r*Math.cos(d*Math.PI/180),y+r*Math.sin(d*Math.PI/180)),
    ink=(f,s,w)=>`fill="${f||'none'}"${s?` stroke="${s}" stroke-width="${w}"`:''}`,
    p=(d,f,s,w=3,a='')=>`<path d="${d}" ${ink(f,s,w)} ${a}/>`,ln=(d,s,w,a)=>p(d,'',s,w,a),
    o=(x,y,r,f,s,w=3)=>`<circle cx="${x}" cy="${y}" r="${r}" ${ink(f,s,w)}/>`,
    e=(x,y,n,r,k,f)=>star(x,y,n,r,k,`fill="${f}"`),dia=(x,y,r,f)=>e(x,y,2,r,1,f),
    dot=(d,c,w,gap)=>ln(d,c,w,`stroke-linecap="round" stroke-dasharray="0 ${gap}"`),
    put=(x,y,k,s)=>`<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`,
    lin=(id,a,b,c,v)=>`<linearGradient id="${id}"${v?' x2="0" y2="1"':''}><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`,
    rep=(id,w,h,s)=>`<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${s}</pattern>`,
    turn=(s,id,list)=>`<g id="${id}">${s}</g>`+N(list,m=>`<use href="#${id}" transform="matrix(${m})"/>`),
    both=s=>turn(s,'u',['-1 0 0 1 1600 0']),
    four=(w,h,s,id='u')=>turn(s,id,[`-1 0 0 1 ${w} 0`,`1 0 0 -1 0 ${h}`,`-1 0 0 -1 ${w} ${h}`]),
    band=(y,h,f,s)=>p(`M0 ${y}h1600v${h}H0z`,f,s),eo='fill-rule="evenodd"',
    dk=(c,k)=>mix(c,'#000000',k),lt=(c,k)=>mix(c,'#ffffff',k),
    bloom=(x,y,r,n,w,a=-90,r0=0)=>N(n,i=>{ const d=a+i*360/n; return `M${at(x,y,r0,d)}Q${at(x,y,r*.62,d-w)} ${at(x,y,r,d)}Q${at(x,y,r*.62,d+w)} ${at(x,y,r0,d)}`; }),
    net=(x,y,r,n,k)=>N(n,i=>`M${at(x,y,r,i*360/n)}L${at(x,y,r,(i+k)*360/n)}`),
    ring=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 1 0 .1`,
    teeth=(x,y,n,w,h)=>`M${x} ${y}`+N(n,()=>`v${-h}q${n1(w*.3)} ${-h} ${n1(w*.6)} 0v${h}h${n1(w*.4)}`),
    lobes=(a,b,y,h,n)=>{ const f=j=>[(a+b-(b-a)*Math.cos(Math.PI*j/n))/2,y-h*Math.sin(Math.PI*j/n)]; return N(n,i=>{ const [x,z]=f(i),[u,v]=f(i+1),r=n1(Math.hypot(u-x,v-z)*.54); return `A${r} ${r} 0 0 ${a<b?1:0} ${f1(u,v)}`; }); },
    pat=(k,name,w,h,f)=>{ PATTERNS[k]={ name, make: t=>tile(w,h,f(t.accent,t.brand,t)) }; },
    scene=(k,name,f)=>{ SCENES[k]={ name, make: t=>f(t.accent,t.brand,t.bg2,t) }; };

  const sebka=(c,w)=>turn(ln('M0 58'+lobes(0,84,58,58,7),c,w)+ln('M9 58'+lobes(9,75,58,44,7),c,w/2)+p(bloom(42,44,17,3,34),c),'n',['0 116','42 58','-42 58','42 -58','-42 -58'].map(m=>'1 0 0 1 '+m));
  pat('lobenet','Net of lobed arches',84,116,c=>sebka(c,1.5));
  scene('lobearcade','Lobed arches at dusk',(c,b,g)=>{
    const m=k=>mix(g,b,k),d=dk(g,.25),big=lobes(1700,290,330,280,15),low=lobes(170,-330,330,220,11),top='M-340 0H1700V330'+big+'H170'+low+'V0z',
      col=x=>p(`M${x-26} 346h52l-9 44h-34zM${x-10} 390h20v396h-20zM${x-20} 786h40v22h-40z`,'url(#o)');
    return `<defs>${rep('s',84,116,sebka(m(.55),2))}${glow('a','#f4a071',.75)}${lin('o',d,d,m(.5))}${lin('f',m(.42),m(.2),d,1)}</defs>`+o(1010,660,860,'url(#a)')
     +p('M0 640C240 560 420 600 640 640S1040 560 1240 590 1480 640 1600 600V900H0z',m(.78))+p(N([[1230,480,30],[1300,545,22],[1450,500,27]],([x,y,k])=>`M${x} ${y}C${x+k} ${y+90} ${x+k} 660 ${x+k*.6} 720H${x-k*.6}C${x-k} 660 ${x-k} ${y+90} ${x} ${y}z`),m(.34))+p('M0 700C300 660 560 720 860 690S1360 650 1600 690V900H0z',m(.5))
     +band(770,130,'url(#f)')+p('M190 808H270L70 900H-60z',d)+p(top,d)+p(top,'url(#s)',0,0,'opacity=".45"')+ln('M1700 330'+big,mix(b,c,.4),4)+ln('M170 330'+low,mix(b,c,.25),4)+p('M158 326H302V346H158z',m(.4))+col(199)+col(261);
  });

  pat('sixteen','Sixteen-point stars',168,168,c=>four(168,168,ln(net(0,0,84,16,6)+'M77.6 32.1H84M77.6 32.1L84 38.5M32.1 77.6V84M32.1 77.6L38.5 84M84 69.6L59.4 59.4L69.6 84',c,1.2)));
  scene('wallfountain','Courtyard at dusk',(c,b,g)=>{
    const m=k=>mix(g,b,k),out='M0 0H1600V900H0ZM150 900V690H112Q70 560 92 440C128 250 440 84 800 34C1160 84 1472 250 1508 440Q1530 560 1488 690H1450V900',
      el=(x,y,r,q,f)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${q}" fill="${f}"/>`;
    return `<defs>${glow('a',c,.4)}${glow('w',b,.5)}${lin('d',mix(b,c,.62),mix(b,c,.4),m(.45),1)}${lin('f',m(.36),m(.24),g,1)}${lin('t',m(.34),m(.26),m(.12),1)}${lin('j',m(.12),g,dk(g,.3),1)}</defs>`+o(1270,560,800,'url(#w)')+p('M330 290q110 220 0 400q-110 -180 0 -400zM436 390q72 220 0 400q-72 -180 0 -400z',m(.3))
     +p('M0 584Q800 560 1600 584V750H0z',m(.42))+band(750,150,'url(#f)')+o(1270,660,330,'url(#a)')+p('M1216 750V616Q1186 526 1270 484 1354 526 1324 616V750z','url(#d)')
     +el(760,846,570,80,m(.52))+el(760,852,540,66,m(.4))+N([44,66,54,78],(r,i)=>el(1170-i*14,812+i*20,r,4,mix(b,c,.7-i*.13)))
     +p('M600 806Q700 830 800 806Q776 846 718 854V888H682V854Q624 846 600 806z',m(.1))+ln('M650 810Q692 758 700 806 708 758 750 810',m(.95),3)
     +put(40,0,1,p(out,'url(#t)',0,0,eo))+p(out,'url(#j)',0,0,eo);
  });

  pat('lustre','Tiles on their corners',88,88,(c,b)=>four(88,88,ln('M0 44L44 0M0 39L39 0M5 44L44 5'+bloom(44,44,23,8,20,-90,5),c,1.3)+star(0,0,4,25,.42,`fill="none" stroke="${c}"`)+p(bloom(0,0,21,4,30,45,4),b)+o(44,44,3,b)));
  scene('courtarcade','Courtyard and minaret',(c,b,g,t)=>{
    const m=k=>mix(t.bg1,c,k),q=(u,v)=>{ const s=1/(.86+u*.42); return n1(400+1200*s)+' '+n1(690-s*v); },
      side=(u,w)=>`M${q(u,-250)}L`+N(17,i=>{ const a=3.52-i*.243; return q(u+w/2+Math.cos(a)*w*.54,150+Math.sin(a)*170)+'L'; })+q(u+w,-250)+'z',
      wall=(a,z,f)=>p(`M${q(-.4,a)}L${q(-.4,z)}L${q(6,z)}L${q(6,a)}z`,f);
    return `<defs>${glow('s','#fff6e0',.95)}${lin('a',m(.18),m(.36),m(.6))}${lin('o',m(.28),m(.58),m(.95))}${lin('f',m(.2),m(.28),m(.42),1)}${lin('h',m(.3),m(.24),m(.1),1)}</defs>`+o(330,640,640,'url(#s)')
     +p('M176 700V470H190V360H214V292Q214 262 240 246 266 262 266 292V360H290V470H304V700z','url(#h)')+p('M0 700V652H520L760 668V700z',m(.17))+band(698,202,'url(#f)')
     +wall(-250,430,'url(#a)')+wall(396,430,m(.2))+p(N(6,i=>side(i-.36,.74)),'url(#o)');
  });

  pat('twelvenet','Net of twelve-point stars',148,256.3,c=>{ const s=(x,y)=>ln(net(x,y,74,12,5),c,1.2)+e(x,y,12,19,.55,c),tri=(x,y,a)=>N(3,i=>`${i?'L':'M'}${at(x,y,11.45,a+i*120)}L${at(x,y,3.1,a+60+i*120)}`)+'Z'; return four(148,256.3,s(0,0)+s(74,128.16)+ln(tri(74,42.7,-90)+tri(0,85.4,90),c,1.2)); });
  scene('trefoil','Lamp in a niche',(c,b,g,t)=>{
    const m=k=>mix(g,t.bg1,k),v='M300 900V452C300 372 400 340 470 334C480 180 640 84 800 24C960 84 1120 180 1130 334C1200 340 1300 372 1300 452V900z';
    return `<defs>${glow('s',mix(c,t.bg1,.35),.75)}${glow('a',c,.55)}${lin('n',m(.95),m(.7),m(.25),1)}${lin('l',mix(c,g,.25),c,mix(c,g,.4),1)}${glow('q','#fff3d6',.95)}</defs>`+p(N(13,i=>`M0 ${-620+i*120}H1600v60H0z`)+'M0 880v1','url(#s)')
     +p(v,'url(#n)',mix(c,g,.55),5)+o(800,160,620,'url(#a)')+band(836,64,m(.42))+`<ellipse cx="800" cy="850" rx="430" ry="34" fill="url(#a)"/>`
     +ln('M800 24L738 146M800 24L862 146M800 24V90',mix(c,g,.35),2.5)+put(800,84,1,p('M-60 0Q-42 26 -36 44C-84 58 -82 108 -28 124L-40 142H40L28 124C82 108 84 58 36 44Q42 26 60 0z','url(#l)')+p('M-47 20H47L41 32H-41z',mix(b,c,.3))+o(0,82,70,'url(#q)'));
  });

  pat('inlay','Interlaced squares and knots',96,96,(c,b)=>four(96,96,ln('M14 48V14H48M21 48V21H48M34 0V34H0M27 0V27H0',c,1.4)+star(0,0,4,19,.45,`fill="${b}" transform="rotate(45)"`)+e(48,48,8,18,.62,c)+dia(48,0,7,b)+dia(0,48,7,b)));
  scene('inlaycourt','Shady courtyard',(c,b,g,t)=>{
    const h=mix(t.bg1,g,.5),q=k=>mix(h,b,k),sh=mix(g,b,.3),leaf=(x,y,a,f,n)=>branch(x,y,a,f,sh,sh,()=>'',n);
    return `<defs>${lin('w','#fff3d8',h,g,1)}${lin('i',q(.62),q(.5),q(.34),1)}${lin('f',mix(h,'#ffffff',.35),h,mix(g,b,.2),1)}</defs>`+band(0,770,'url(#w)')+leaf(1640,120,172,-1,760)+leaf(1650,300,196,1,560)
     +p('M0 0H760L520 770H0z',b,0,0,'opacity=".13"')+band(762,138,'url(#f)')+p('M0 762H520L380 900H0z',b,0,0,'opacity=".16"')
     +p('M30 770V130H450V770z',q(.16))+p(N(5,i=>`M30 ${194+i*128}H450v64H30z`),q(.25))+p('M76 770V400C76 280 150 230 240 176C330 230 404 280 404 400V770z','url(#i)')+p('M404 770V400C404 280 330 230 240 176L226 186C300 236 356 290 356 404V770H356z',q(.44))
     +p('M10 762H470V786H10z',mix(h,'#ffffff',.3))+p('M1050 830L1000 868 1080 896H1370V860z',b,0,0,'opacity=".16"')+p('M1050 806L1110 780H1370L1430 806V856L1370 884H1110L1050 856z',mix(g,c,.16))+p('M1050 806L1110 780H1370L1430 806L1370 834H1110z',mix(h,'#ffffff',.4))+p('M1082 807L1126 790H1354L1398 807L1354 824H1126z','#a9c0ae');
  });

  pat('relief','Triangles and niches',96,112,(c,b)=>ln('M0 0H96M0 56H96M0 112H96'+N(3,i=>`M${i*32+6} 106V80q0 -16 10 -18q10 2 10 18V106z`),b,1.4)+p(N(4,i=>`M${i*24+2} 6h20l-10 17zM${i*24+2} 50h20l-10 -17z`)+N(3,i=>`M${i*32+13} 104V84l3 -7l3 7V104z`),b));
  scene('mudtowers','Lane between earth walls',(c,b,g,t)=>{
    const m=k=>mix(g,b,k),bar=(x,y,s,f)=>`M${x} ${y}l${n1(f*46*s)} ${n1(9*s)}v${n1(11*s)}l${n1(-f*46*s)} ${n1(-9*s)}z`;
    return `<defs>${lin('k','#d9cbdc','#f6dccb','#fbd9a0',1)}${glow('s','#fff1cf',.95)}${lin('l',m(.95),m(.72),m(.4))}${lin('r',m(.36),m(.62),m(.85))}${lin('f',mix(g,'#ffffff',.45),m(.2),m(.5),1)}</defs>`+band(0,900,'url(#k)')+o(850,650,560,'url(#s)')
     +p('M960 720L978 470Q982 440 992 420Q1004 446 1010 446Q1018 408 1030 386Q1042 408 1050 446Q1058 446 1068 420Q1080 440 1084 470L1104 720z',m(.3))+p('M560 720V640Q700 620 860 646T1240 630V720z',m(.22))
     +band(712,190,'url(#f)')+p('M0 196Q40 150 78 238L232 396Q260 362 288 446L398 535Q418 500 438 567L600 660V716L470 742 0 900z','url(#l)')+p('M1600 60Q1552 40 1518 164L1404 322Q1374 288 1346 398L1262 492Q1240 464 1222 537L1130 640V712L1240 736 1600 900z','url(#r)')
     +p('M1262 730V622Q1290 566 1322 590V746z',m(.98))+p(bar(60,380,1.3,1)+bar(196,476,1,1)+bar(330,560,.7,1)+bar(60,560,1.3,1)+bar(200,606,1,1)+bar(1540,330,1.3,-1)+bar(1400,460,1,-1)+bar(1540,540,1.3,-1)+bar(1400,600,1,-1),mix(b,c,.55));
  });

  pat('bosses','Brass studs on lozenges',80,80,c=>{ const s=(x,y)=>ln(bloom(x,y,25,4,26,0,9),c,1.3)+o(x,y,7,c); return four(80,80,ln('M0 40L40 0M0 33L33 0M7 40L40 7',c,1.3)+s(0,0)+s(40,40)); });
  scene('carveddoor','Door left ajar',(c,b,g,t)=>{
    const m=k=>mix(g,t.bg1,k),d=dk(g,.25),stud=mix(t.bg1,c,.4);
    return `<defs>${lin('w',m(.5),m(.85),m(1.15))}${lin('s','#f7d9b0','#f2b98a',b,1)}${lin('q',m(.75),m(.3),d)}${lin('f',m(.62),m(.34),m(.16),1)}${lin('y',c+'06',c+'38',c+'c0')}${glow('h',c,.5)}</defs>`+band(0,810,'url(#w)')
     +ln('M330 128V806M660 128V806M990 128V806',m(.35),5)+dot('M56 196H1240M56 726H1240',dk(stud,.35),20,118.4)+dot('M54 193H1238M54 723H1238',stud,12,118.4)
     +p('M1452 128H1538V806H1452z','url(#s)')+p('M1452 560H1538V806H1452z',mix(b,c,.35))+p('M1538 128L1600 84V850L1538 806z','url(#q)')
     +p('M1350 128H1452V806H1350z',m(1.1))+ln(N(3,k=>`M1401 ${128+k*226}`+N(2,()=>'q58 56 0 113q-58 56 0 113')),m(1.5),4)+ln('M1401 128'+N(6,i=>`q${i%2?58:-58} 56 0 113`),m(1.5),4)+ln('M1450 128V806',mix(t.bg1,c,.7),5)
     +o(1470,560,420,'url(#h)')+band(0,128,m(.42))+band(118,10,d)+o(800,58,48,m(.2),stud,3)+p(bloom(800,58,43,12,14,-90,12),stud)
     +band(806,94,'url(#f)')+p('M1452 806H1538L1400 900H620z','url(#y)');
  });

  pat('beams','Painted ceiling beams',96,108,(c,b)=>ln('M0 1H96M0 53H96M0 61H96M0 107H96'+N(3,i=>`M${48*i} 27q-8 -16 0 -22q8 6 0 22q-8 16 0 22q8 -6 0 -22`),c,1.4)+p(bloom(24,27,17,8,20),b)+p(bloom(72,27,17,8,20)+N(4,i=>`M${i*24+7} 101l5 -13l5 13z`),c)+ln('M0 100'+N(4,()=>'l12 -32l12 32'),b,1.6));
  scene('fort','Fort and palms',(c,b,g)=>{
    const m=k=>mix(g,b,k),far=mix(m(.72),c,.1);
    return `<defs>${glow('s','#f4a26c',.62)}${lin('t',m(.14),m(.4),mix(b,c,.12))}${lin('h',m(.72),m(.5),m(.4),1)}</defs>`+o(860,640,640,'url(#s)')
     +p('M0 590L170 520L330 560L520 470L640 540L760 520L900 600L1040 560L1180 480L1270 510L1390 410L1500 470L1600 440V900H0z',far)
     +p('M0 660C200 600 360 610 560 660S860 700 1040 640S1400 540 1600 610V900H0z','url(#h)')
     +p('M300 574L610 596Q612 556 680 552Q748 556 750 596V780H300z',m(.46))+p('M60 404Q190 368 320 404L352 780H28z','url(#t)')+p('M44 392Q190 350 336 392V424Q190 384 44 424z',m(.34))
     +p('M0 690C180 640 380 690 620 752S1200 800 1600 724V900H0z',m(.26))+palm(1262,830,.5,m(.16))+palm(1400,880,1.05,dk(g,.2))+palm(1524,890,.72,dk(g,.2),-1)+p('M0 812C300 780 620 850 940 842S1400 800 1600 822V900H0z',dk(g,.25));
  });

  pat('turned','Turned wood beads',60,60,(c,b)=>four(60,60,ln('M0 15H30M15 0V30',c,2)+o(15,15,6.5,c)+ln('M3 11q3 4 0 8M27 11q-3 4 0 8M11 3q4 3 8 0M11 27q4 -3 8 0',c,1.6)+dia(0,0,4,b)+dia(30,0,4,b)+dia(0,30,4,b)+dia(30,30,4,b)));
  scene('rawashin','Carved balcony',(c,b,g)=>{
    const m=k=>mix(g,b,k),d=m(.08);
    return `<defs>${glow('s','#ef9468',.7)}${lin('w',mix(b,c,.3),b,m(.7),1)}${rep('l',24,24,ln('M0 12L12 0L24 12L12 24z',m(.36),2.4))}${lin('e',m(.34),m(.16),d)}</defs>`+o(1010,620,760,'url(#s)')+o(1010,622,50,lt(c,.25))
     +band(634,200,'url(#w)')+N(5,i=>ln(`M${960-i%2*22-i*7} ${650+i*15}h${96+i*18}`,mix(b,c,.9-i*.15),5,'stroke-linecap="round"'))
     +p('M0 900V724H96V752H210V700H262V736H330V604Q340 582 350 604V736H430V766H700V742H770V772H930V728H1010V694H1060V744H1240V716H1600V900',m(.74))+p('M0 900V806H60V772H236V822H470V846H800V834H1080V804H1180V780H1600V900',m(.42))
     +p('M1424 0H1600V900H1424z','url(#e)')+p('M1262 176L1284 128H1600V176zM1276 176H1600V204H1276zM1276 560H1600V590H1276zM1300 590H1600V706L1420 700Q1330 660 1300 590z',d)+p('M1296 204H1600V560H1296z',m(.24))+p('M1318 226H1412V420H1318zM1432 226H1526V420H1432zM1546 226H1600V420H1546z','url(#l)')+p('M1318 446H1412V536H1318zM1432 446H1526V536H1432zM1546 446H1600V536H1546z',m(.28));
  });

  pat('studs','Studs in circles',120,120,(c,b)=>four(120,120,dot(ring(60,60,34)+ring(0,0,34),c,4.5,10.68)+dot(ring(60,60,22),c,3.5,11.52)+e(60,60,8,12,.5,b)+e(0,0,8,17,.5,c)+o(60,0,4,b)+o(0,60,4,b)));
  scene('studdoor','Blue doorway',(c,b,g,t)=>{
    const m=k=>mix(t.bg1,b,k),v='M1268 824V314C1240 236 1330 214 1410 160C1490 214 1580 236 1552 314V824z';
    return `<defs>${lin('w',m(0),m(.13),m(.42),1)}${lin('d',m(.6),m(.52),m(.7),1)}</defs>`+band(0,830,'url(#w)')+band(828,72,m(.28))+p('M1196 828L820 900H1600V828z',m(.4))
     +p(v,'',m(.14),96)+p(v,'url(#d)',m(.38),36)+p('M1410 160C1490 214 1580 236 1552 314V806H1410z',m(.68))+p('M1294 372H1384V760H1294zM1436 372H1526V760H1436z',m(.56))+p('M1268 318H1552V332H1268z',m(.42))+o(1396,590,7,m(.95))
     +p('M1190 806H1630V836H1190z',m(.2))+p('M1150 836H1640V872H1150z',m(.28))+p('M0 330L420 0H900L300 828H0z','#fff4e0',0,0,'opacity=".75"')+branch(-20,122,2,1,m(.8),m(.9),()=>put(0,0,1.5,blossom('#fff',c)()),1060);
  });

  const G='#17a673',J='#2f6fe0';
  pat('glasses','Coloured glass tracery',120,120,(c,b,t)=>{ const s=(x,y,f)=>p(bloom(x,y,40,6,25,-90,13),f)+o(x,y,9,c)+o(x,y,44,'',mix(t.ink,t.bg1,.35),2); return four(120,120,s(0,0,J)+s(60,60,b)+e(60,0,4,15,.5,G)+e(0,60,4,15,.5,G)); });
  scene('glasswindows','Light through a window',(c,b,g,t)=>{
    const m=k=>mix(g,t.bg1,k),v='M-130 330V110C-150 40 -70 -10 0 -60C70 -10 150 40 130 110V330z';
    return `<defs>${rep('s',87,87,p('M0 0H87V87H0z',mix(g,b,.45))+N([0,87],x=>dia(x,0,17,mix(b,c,.4))+dia(x,87,17,mix(b,c,.4)))+star(43.5,43.5,8,41,.72,`fill="${mix(b,c,.12)}" stroke="${m(.4)}" stroke-width="7"`))}${lin('w',m(.5),m(.9),m(1.2))}${lin('f',m(.75),m(.45),m(.2),1)}${lin('a',c+'0c',b+'40',c+'50')}${glow('h',c,.3)}${glow('k',b,.45)}</defs>`
     +band(0,740,'url(#w)')+band(740,160,'url(#f)')+o(1400,300,460,'url(#h)')+o(600,830,440,'url(#k)')
     +p('M1400 100L1270 250L230 868L330 912L950 772L1530 490V260z','url(#a)')+p('M1400 160L1300 300L420 850L800 790L1460 470z','url(#a)')
     +put(1400,160,1.13,p(v,m(.35)))+put(1400,160,1,`<g id="v">${p(v,'url(#s)')}</g>`)+ln('M1253 500H1547',m(1.3),14)
     +'<use href="#v" transform="matrix(1.15 0 1.2 -.36 404 889)" opacity=".42"/>';
  });

  READY.push(
    ['alhambra','Alhambra','tiles','dark','#6b2a4a','#260c22','#fff4ea','#f0b98a','#a14d62','plain',0,'lobearcade'],
    ['fez','Fez Fountain','tiles','dark','#1d5a4c','#08211d','#fbfdf9','#e9c77e','#3d8a74','plain',0,'wallfountain'],
    ['kairouan','Kairouan','tiles','light','#fbf0d9','#e6c591','#3b2412','#9a5a26','#8a6a3a','plain',0,'courtarcade'],
    ['cairo','Mamluk Cairo','tiles','dark','#4a3126','#150c09','#fdf1e2','#eda55e','#5f8296','plain',0,'trefoil'],
    ['damascus','Damascus House','tiles','light','#fdf1e4','#eccaa8','#33211f','#4c6b58','#8f6478','plain',0,'inlaycourt'],
    ['timbuktu','Timbuktu','tiles','light','#e9deea','#f1c596','#38180d','#96451f','#b87447','plain',0,'mudtowers'],
    ['zanzibar','Zanzibar Door','tiles','dark','#643820','#22110a','#fdf3e2','#f2cb8c','#4c918e','plain',0,'carveddoor'],
    ['oman','Oman Fort','tiles','dark','#544361','#271c33','#fffdfa','#efc08c','#946284','plain',0,'fort'],
    ['jeddah','Jeddah Balconies','tiles','dark','#7a4537','#2a1716','#fffefc','#f6bd86','#a4603f','plain',0,'rawashin'],
    ['bluedoor','Blue Door','tiles','light','#f7fafd','#d3dfec','#16294a','#2d5f98','#6b8fb8','plain',0,'studdoor'],
    ['windows','Coloured Windows','tiles','dark','#2f2858','#0c0a1e','#f8f3ff','#e9b56c','#a8566e','plain',0,'glasswindows'],
  );
}
