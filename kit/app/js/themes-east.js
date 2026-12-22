// Ready themes, part EAST: Anatolia, Central Asia, India, China, the Malay world (10 themes, group 'tiles'). themes.js calls add() once, when the site starts.
// The rules (tools/themes-test.js checks them; app/lab/themes.html shows the themes):
//   1. Everything goes inside add(). Imported functions are called only inside a make (when a theme is worn), never while add() itself runs.
//   2. A line of READY is [key, name, group, tone, bg1, bg2, ink, accent, brand, pattern, its strength, scene]. Keys: a-z only, unique on the site.
//   3. Never people, animals or any living figure, never writing. The middle of a scene (x 280..1320, y 150..720) stays faint or empty.
//   4. Plain SVG: no filter, mask, text, image, style or animation. A pattern up to 3,000 characters, a scene up to 14,000 and 350 elements.
//   5. Safari 16: no ?? and no ?. in the code. No Math.random (random(seed) gives the same picture every time).
import { mix, ngon, starPts, tile } from './themes.js';
import { W, H, n1, star, glow, stars, crescent, sun, dunes, peaks, palm, branch, branches, blossom, tulip, shamsa, corners, border, lantern, random } from './scenes.js';
// Written tightly on purpose: every phone that wears a theme downloads this file. The small pieces, in order:
//   R repeat; D darker, L lighter; p a filled path, l a line, r a box, s a star, o a dot, q a diamond, g a regular polygon round 0 0; G a moved group
//   K keeps a piece, u puts it at x y; two: a piece and its mirror; turn: n times round 0 0; pat: a repeating ground; fade: a gradient from top to bottom
//   four, five: a piece on the corners of a tile (and in its middle); pen: the attributes of a line drawing
//   lobes: an arch with n lobes on each side, from the left foot over the point to the right foot
//   T: a theme. First its words: key|name|tone|bg1|bg2|ink|accent|brand|pattern|its name|its strength|scene|its name. Then how the pattern and
//   the scene are drawn from accent, brand, bg1 and bg2. A landscape has the strength 0: it wears no pattern (its own stays for the theme maker).
// Each scene is one place with one light: what stands, hangs or lies in it has a reason to be there. The header of a
// slide stands on the top 80 and its words begin 80 from the side: behind them the tones stay close together, so that the words are easy to read.
// sky: a full-width ground from the top down to h that passes through the colours given.
// Geometry: konya's knot is the star {8/3}, its gaps where one line passes under another. agra: twelve-sided, six-sided and square openings with
// all sides equal. muqarnas: eight rhombs round a point, eight squares between their tips, eight rhombs round those make an octagon; squares fill the
// corners. xian: a net with three lines at each joint, every joint pushed aside by its own amount, the same on opposite edges.
export function add({ PATTERNS, SCENES, READY }) {
const R=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),D=(c,k)=>mix(c,'#000000',k),L=(c,k)=>mix(c,'#ffffff',k),
p=(d,f,a='')=>`<path d="${d}" fill="${f}" ${a}/>`,l=(d,c,w=3,a='')=>p(d,'none',`stroke="${c}" stroke-width="${w}" ${a}`),r=(x,y,w,h,f)=>p(`M${x} ${y}h${w}v${h}h${-w}z`,f),
s=(x,y,n,k,m,f,a='')=>star(x,y,n,k,m,`fill="${f}" ${a}`),o=(x,y,k,f)=>`<circle cx="${x}" cy="${y}" r="${k}" fill="${f}"/>`,q=(x,y,k,f)=>p(`M${x-k} ${y}l${k} ${-k}l${k} ${k}l${-k} ${k}z`,f),
g=(n,k,d,a='')=>`<polygon points="${ngon(0,0,n,k,d)}" ${a}/>`,G=(t,b)=>`<g transform="${t}">${b}</g>`,K=(id,b)=>`<defs><g id="${id}">${b}</g></defs>`,
u=(id,x,y,k=1)=>`<use href="#${id}" transform="translate(${n1(x)} ${n1(y)})scale(${k})"/>`,two=(b,x=1600,id='lt')=>`<g id="${id}">${b}</g><use href="#${id}" transform="translate(${x})scale(-1 1)"/>`,
turn=(n,b)=>R(n,i=>G(`rotate(${i*360/n})`,b)),pat=(id,w,h,f,b)=>`<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${r(0,0,w,h,f)+b}</pattern>`,
fade=(id,x,a,y,b,k=0)=>`<linearGradient id="${id}" x2="0" y2="1"><stop offset="${k}" stop-color="${x}" stop-opacity="${a}"/><stop offset="1" stop-color="${y}" stop-opacity="${b}"/></linearGradient>`,
four=(w,h,b)=>K('m',b)+u('m',0,0)+u('m',w,0)+u('m',0,h)+u('m',w,h),five=(w,h,b)=>four(w,h,b)+u('m',w/2,h/2),pen=(c,w)=>`fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`,
lobes=(x,y,w,h,n,z)=>`M${x-w} ${z}`+R(2*n+1,i=>{const d=i*Math.PI/2/n,k=n1(w*.95/n);return`${i?`A${k} ${k} 0 0 1 `:'L'}${n1(x-w*Math.cos(d))} ${n1(y-h*Math.sin(d)-(i===n?h*.08:0))}`;})+'V'+z,
T=(words,pm,sm)=>{const [k,n,tone,c,d,e,a,b,pk,pn,op,sk,sn]=words.split('|'),of=f=>t=>f(t.accent,t.brand,t.bg1,t.bg2);PATTERNS[pk]={name:pn,make:t=>tile(...of(pm)(t))};SCENES[sk]={name:sn,make:of(sm)};READY.push([k,n,'tiles',tone,...[c,d,e,a,b].map(x=>'#'+x),+op?pk:'plain',+op,sk]);},
sky=(id,h,...z)=>`<linearGradient id="${id}" x2="0" y2="1">${z.map((x,i)=>`<stop offset="${n1(i/(z.length-1)*100)}%" stop-color="${x}"/>`).join('')}</linearGradient>`+r(0,0,1600,h,`url(#${id})`),
gold='#dcab45',bloom=(n,f,w,h)=>turn(n,`<ellipse cy="${-h}" rx="${w}" ry="${h}" fill="${f}"/>`)+o(0,0,5,gold);

T('konya|Konya Portal|dark|4b4468|1b1524|faf6fb|8fd3cc|c98a7c|knotstar|Knotted stars|0|stoneportal|Stone gate at dusk',a=>[96,96,four(96,96,q(0,0,9,a)+q(0,0,15,'none'))
+s(48,48,8,48,.765,a,'fill-opacity=".28"')+s(48,48,8,40,.765,'none')+G('translate(48 48)',turn(8,'<path d="M0 -27L19.1 19.1" stroke-width="3" stroke-dasharray="12.4 4.4 10.2 4.4 18.5 0"/>')),pen(a,1.3)],
(a,b,c,d)=>{const v=(x,z,y,m,f)=>p(`M0 0V900H${x}V${y+300}C${x} ${y+170} ${m-250} ${y+70} ${m} ${y}C${m+250} ${y+70} ${z} ${y+170} ${z} ${y+300}V900H1600V0Z`,f),k=mix(d,c,.1);
return sky('sk',760,'#35345a','#51476f','#7b5774','#a8706c')+sun(1130,640,50,'#efb48e')
+p('M0 690C300 640 560 700 760 676S1180 610 1600 668V900H0Z','#6d4a68')+p('M0 730C400 690 800 742 1100 716S1450 700 1600 712V900H0Z','#4c375a')
+[[420,150],[456,200],[500,120],[1330,170],[1372,110]].map(z=>p(`M${z[0]} 740C${z[0]-20} 700 ${z[0]-16} ${780-z[1]} ${z[0]} ${730-z[1]}C${z[0]+16} ${780-z[1]} ${z[0]+20} 700 ${z[0]} 740Z`,'#3b2c4c')).join('')
+r(0,790,1600,110,'#33284a')+fade('pa','#efb48e',.5,'#efb48e',.05)+p('M1050 790H1230L1010 900H520Z','url(#pa)')
+v(330,1486,36,908,mix(c,b,.22))+pat('ti',44,44,mix(d,c,.5),s(22,22,8,20,.765,mix(c,d,.25))+s(22,22,8,9,.6,mix(d,c,.4)))+v(300,1512,8,906,'url(#ti)')+v(240,1560,-52,900,mix(d,c,.4))+v(226,1572,-66,899,mix(a,d,.3))+v(222,1576,-70,899,k)
+r(0,868,226,32,D(k,.3))+r(1572,868,28,32,D(k,.3));});

T('bursa|Bursa Green|dark|17482e|04160d|f6fbf4|f0c987|5fa386|sixtiles|Six-sided tiles|0|palmettes|Lamp and tiled wall',(a,b,c)=>[72,124.71,`<path d="M-1 -1H74V126H-1Z" fill="${b}" fill-opacity=".5" stroke="none"/>`
+five(72,124.71,g(6,35,0,`fill="${D(c,.1)}" stroke-width="2"`)+g(6,29,0)+turn(6,p('M-4 -3q-2-12 4-21q6 9 4 21',a,'stroke="none"'))),pen(a,1.1)],
(a,b,c,d)=>{const k=D(d,.2),t=mix(c,b,.35),v=mix(c,d,.42);
return pat('hx',96,166.28,mix(c,d,.2),five(96,166.28,g(6,50,0,`fill="${t}" stroke="${mix(c,a,.35)}" stroke-width="3"`)+turn(6,p('M0 -8C-13 -20 -9 -32 0 -42C9 -32 13 -20 0 -8Z',mix(c,b,.8)))+s(0,0,6,9,.6,mix(c,a,.6))))+r(0,0,1600,858,'url(#hx)')
+`<radialGradient id="vi" gradientUnits="userSpaceOnUse" cx="150" cy="730" r="1000"><stop offset="0" stop-color="${v}" stop-opacity="0"/><stop offset=".3" stop-color="${v}" stop-opacity=".25"/><stop offset=".75" stop-color="${v}" stop-opacity=".95"/><stop offset="1" stop-color="${v}"/></radialGradient>`+r(0,0,1600,858,'url(#vi)')
+r(0,846,1600,14,mix(k,b,.35))+r(0,860,1600,40,k)+`<defs>${glow('gg',a,.6)}</defs><ellipse cx="150" cy="770" rx="560" ry="420" fill="url(#gg)"/><ellipse cx="150" cy="880" rx="460" ry="26" fill="url(#gg)"/>`
+l('M150 0V590M150 590L106 694M150 590L194 694',mix(a,k,.2),3)+o(150,590,7,mix(a,k,.2))+fade('la','#fff3d2',1,a,.95)
+G('translate(150 694)scale(.86)',p('M-52 0C-44 30 -34 40 -32 52C-84 72 -84 134 0 158C84 134 84 72 32 52C34 40 44 30 52 0Z','url(#la)')+l('M-52 0H52M-32 52H32M-64 100C-30 114 30 114 64 100',mix(a,'#7a4a1c',.45),3.5)+o(0,166,8,a));});

T('bukhara|Bukhara Brick|light|f8ead2|e6c39a|34180b|0b6a70|a04a2a|bricks|Basket weave bricks|0|brickminaret|Evening lane and minaret',(a,b)=>[88,88,K('b',r(5,4,34,16,b)+r(5,24,34,16,b)+r(48,5,16,34,b)+r(68,5,16,34,b))+u('b',0,0)+u('b',44,44)+u('b',-44,44)
+five(88,88,q(0,0,5.5,a)+q(44,0,5.5,a))+u('m',0,44)],
(a,b,c,d)=>{const e='#e9c193',m='#d6a27a',h='#c48f70';
return sky('sk',900,'#f7ecd9','#f8dfba','#f3c596')+sun(1010,640,40,'#fff2d6')+p('M1040 720V640C1040 590 1072 566 1104 546C1136 566 1168 590 1168 640V720Z',mix(m,'#5aa7a2',.4))
+p('M1204 740L1212 436H1202V424H1206V388C1208 368 1222 360 1232 344C1242 360 1256 368 1258 388V424H1262V436H1252L1260 740Z',mix(m,e,.25))+p('M820 660H900V640H1010V668H1090V650H1190V676H1300V640H1400V900H820Z',mix(m,e,.35))
+p('M0 1060L880 748H1330L1600 860V900H0Z','#eecb9f')
+`<linearGradient id="wa"><stop offset="0" stop-color="#e3b585"/><stop offset="1" stop-color="#f3d5ab"/></linearGradient>`+p('M0 92L330 266V232L590 372V402L880 560V752L0 1066Z','url(#wa)')
+p('M330 266L590 402V850L330 943Z',mix(m,e,.72),'opacity=".55"')+p('M0 560C260 640 560 700 880 716V752L0 1066Z',m,'opacity=".5"')
+p('M452 902V716C458 690 484 682 498 676C512 688 528 700 532 720V873Z',mix(m,h,.8))+p('M462 898V726L522 732V876Z',mix(b,m,.55))
+p('M880 752L0 1066H1600V868L1330 744L1120 748L700 900Z',h,'opacity=".32"')
+p('M1600 150L1470 330V296L1330 470V750L1600 880Z',h)+p('M1470 330L1330 508V750L1470 818Z',mix(h,m,.4));});

T('khiva|Khiva|dark|2a5a75|0a1c30|ffffff|9fe0d8|3f9c9a|scrollnet|Scrolls in a net|0|shorttower|Tower and night town',a=>[120,176,'<path d="M60 0C92 32 120 52 120 88S92 144 60 176C28 144 0 124 0 88S28 32 60 0Z"/><path d="M60 11C88 41 112 58 112 88S88 135 60 165C32 135 8 118 8 88S32 41 60 11Z" stroke-width=".7"/>'
+five(120,176,two('<path d="M0 58V-40M0 50C-2 24 -40 38 -38 14C-36 -2 -16 2 -20 14C-22 20 -29 18 -28 13M0 18C-2 -8 -34 2 -32 -18C-30 -31 -14 -28 -17 -18C-19 -13 -25 -15 -23 -19M0 -12C-2 -30 -20 -26 -18 -38"/>'+p('M0 50C-10 40 -10 30 0 22ZM0 18C-9 10 -9 0 0 -8ZM0 -30C-9 -40 -6 -52 0 -62Z',a),0)),pen(a,1.5)],
(a,b,c,d)=>{const h=mix(c,a,.3),v=mix(d,c,.62),m=mix(d,c,.3),k=D(d,.3),w=mix(d,c,.5),
y=(t,k,f)=>p(`M${1270-t*.16} ${540+t}Q1410 ${506+t} ${1550+t*.16} ${540+t}V${540+t+k}Q1410 ${506+t+k} ${1270-t*.16} ${540+t+k}Z`,f);
return fade('ha',h,0,h,.75)+r(0,330,1600,420,'url(#ha)')+(z=>R(95,i=>{const x=n1(z()*1600),y=n1(z()*520),m=n1(.25+z()*.65),w=1+z()*2;return(i%9?'':o(x,y,11,a).replace('/>',' opacity=".16"/>')+o(x,y,3.6,a))+o(x,y,n1(w),a).replace('/>',` opacity="${m}"/>`);}))(random(57))+crescent(262,158,50,L(a,.35))+`<defs>${glow('gg','#e8a58c',.42)}</defs>`+'<ellipse cx="1130" cy="720" rx="720" ry="290" fill="url(#gg)"/>'
+p('M0 722H96V712H170C170 684 188 668 212 654C236 668 254 684 254 712H330V724H520V714H640V726H820V712H930V698H968C968 648 996 622 1036 596C1076 622 1104 648 1104 698H1140V520L1146 500L1154 480L1162 500L1168 520V698H1260V900H0Z',v)
+p('M0 768H120V750H250V762H372V738H520V758H640V772H760V744H930V760H1060V730H1190V748H1320V900H0Z',mix(v,m,.6))
+`<linearGradient id="to"><stop offset="0" stop-color="${mix(w,a,.16)}"/><stop offset=".45" stop-color="${w}"/><stop offset="1" stop-color="${k}"/></linearGradient>`
+p('M1270 540Q1410 506 1550 540L1608 900H1212Z','url(#to)')+y(30,20,mix(b,m,.35))+[[72,10],[112,30],[170,10],[206,10]].map(z=>y(z[0],z[1],a).replace('/>','fill-opacity=".07"/>')).join('')
+p('M1600 742C1400 748 1180 762 940 792S420 850 0 850V900H1600Z',m)+p('M1600 838C1300 826 1000 852 700 868S200 884 0 880V900H1600Z',k);});

T('agra|Agra Marble|light|f7f4f1|e2dbd6|2e2422|9c4f4a|7f9478|marblescreen|Marble screen|0|inlaidarch|Sunlight on inlaid marble',(a,b)=>[89.91,155.73,five(89.91,155.73,g(12,36.71,15)+turn(6,'<path d="M35.45 9.5h9.5m0 -19h-9.5"/>')+s(0,0,12,15,.55,a,'stroke="none"')),pen(b,2.4)],
(a,b,c,d)=>{const w='#e4ddd8',f=mix(a,'#f3dcd4',.35),g1=mix(b,w,.15);
return r(0,0,1600,900,w)+pat('js',26,45.03,'#fdf3e2',five(26,45.03,g(6,15.01,30,`fill="none" stroke="${mix(w,'#fdf3e2',.35)}" stroke-width="4"`)))
+G('matrix(1 .1 -.34 1 330 -40)',p(lobes(560,390,330,230,4,792)+'Z','#fdf3e2')+p(lobes(560,396,300,206,4,776)+'Z','url(#js)'))
+r(0,790,1600,110,'#d8cfca')+p('M-30 790H700L560 900H-230Z','#f3e8d9')+r(0,778,1600,14,'#f1ece8')+l('M0 792H1600','#c3b8b2',2)
+G('translate(343 165)scale(.8)',l('M1250 742V214C1250 150 1330 132 1390 96C1450 132 1530 150 1530 214V742Z',mix(b,w,.45),4)
+l('M1390 742C1392 620 1384 500 1390 330M1390 640C1340 610 1318 560 1316 470M1390 600C1440 570 1462 520 1466 440M1390 480C1362 456 1352 430 1350 396',g1,6)
+K('le',p('M0 0C-10 -60 14 -120 70 -150C78 -90 56 -30 0 0Z',g1))+u('le',1392,738,1.05)+G('translate(1388 738)scale(-1 1)',u('le',0,0,.9))+G('translate(1392 566)rotate(-60)',u('le',0,0,.45))
+K('li',p('M0 30C-34 16 -46 -20 -40 -52C-24 -44 -16 -34 -12 -22C-12 -44 -6 -58 0 -70C6 -58 12 -44 12 -22C16 -34 24 -44 40 -52C46 -20 34 16 0 30Z',f)+p('M0 26C-10 0 -8 -30 0 -52C8 -30 10 0 0 26Z',mix(f,w,.45)))
+u('li',1390,318,1.25)+G('translate(1314 456)rotate(-16)',u('li',0,0,.85))+G('translate(1468 426)rotate(14)',u('li',0,0,.95))+G('translate(1349 388)rotate(-10)',u('li',0,0,.4)));});

T('lahore|Lahore Tiles|dark|2c4a80|0d1833|ffffff|e2c48c|7d9fd0|starflowers|Star flower trellis|.06|cypresspanels|Cypresses and curling stems',(a,b,c)=>{const f=turn(8,p('M0 -12q-6 -9 0 -19q6 10 0 19',b))+s(0,0,8,13,.62,b);
return[92,92,l('M46 0L92 46L46 92L0 46Z',b,2)+four(92,92,f)+G('translate(46 46)',f)];},
(a,b,c,d)=>{const e=b,h=L(b,.25),le=(x,y,t,k=1)=>G(`translate(${x} ${y})rotate(${t})scale(${k})`,p('M0 0C6 -22 30 -34 58 -26C46 -4 24 8 0 0Z',e)),
v=(y,f)=>[[70,1.15,-1],[300,.68,1]].map(z=>G(`translate(${z[0]} ${y})scale(${z[1]} ${z[1]*z[2]*f})`,u('sp',0,0))).join('')+G(`translate(192 ${y-16*f})`,bloom(6,a,9,16));
return l('M14 14H1586V886H14ZM26 26H1574V874H26Z',mix(c,b,.45),3)+K('sp',l('M0 0A100 100 0 0 1 200 0A76 76 0 0 1 48 0A54 54 0 0 1 156 0A34 34 0 0 1 90 6',h,6,'stroke-linecap="round"')+le(16,-52,-150)+le(66,-94,-95)+le(130,-94,-50,.9)+le(188,-40,-10,.8)+le(150,58,60,.8)+le(82,62,120,.8))
+two('<g opacity=".4">'+v(760,1)+v(140,-1)+l('M70 140V760',h,7)
+p('M70 150C58 236 26 400 26 556C26 660 46 706 70 712C94 706 114 660 114 556C114 400 82 236 70 150Z',e)+l(R(9,i=>{const t=i/8,w=10+30*Math.sin(Math.PI*(.12+t*.62)),y=n1(262+t*400);return`M70 ${y}Q${n1(70-w*.7)} ${y-14} ${n1(70-w)} ${y-52}M70 ${y}Q${n1(70+w*.7)} ${y-14} ${n1(70+w)} ${y-52}`;})+'M70 200V712',mix(b,c,.45),3)+'</g>');});

T('delhi|Delhi Red Stone|dark|7d3029|34100f|fffaf4|f3cb98|c98a5e|redscreen|Pierced stone screen|0|redarches|Red stone hall',a=>[80,138.56,five(80,138.56,g(6,46.19,30,'stroke-width="5"')+s(0,0,6,40,.5,'none')+g(6,11,0,`fill="${a}"`)),pen(a,2.6)],
(a,b,c,d)=>{const z=(k,f,h)=>G(`translate(${n1(1345-1345*k)} ${n1(620-620*k)})scale(${k})`,p('M-4000 -4000H6000V980H-4000Z'+lobes(816,232,722,140,6,980)+'Z',f,'fill-rule="evenodd"')+[46,1586].map(x=>G(`translate(${x} 0)`,
p('M-60 176H60C60 200 40 206 34 226C46 236 40 252 30 256L36 800C64 822 58 862 34 880H60V980H-60V880H-34C-58 862 -64 822 -36 800L-30 256C-40 252 -46 236 -34 226C-40 206 -60 200 -60 176Z',h))).join('')),
f=(y,c)=>r(0,y,1600,900-y,c),t=k=>mix(D(d,.1),mix(c,b,.3),k);
return `<defs>${glow('gg',a,.62)}</defs>`+r(0,0,1600,900,t(.95))+'<ellipse cx="1245" cy="612" rx="260" ry="200" fill="url(#gg)"/>'+pat('ja',14,24.25,'none',five(14,24.25,g(6,8.08,30,`fill="none" stroke="${t(.45)}" stroke-width="2" opacity=".4"`)))+r(1040,440,390,280,'url(#ja)')
+f(695,t(.6))
+z(.22,t(.74),t(.86))+f(699,t(.5))+z(.54,t(.48),t(.62))+f(814,t(.3))
+fade('li',a,.34,a,0)+p('M1110 695H1370L1190 900H500Z','url(#li)')+z(1,t(.06),t(.34));});

T("xian|Xi'an Pavilion|dark|35504a|14201f|fdfbf3|eda483|5f8a78|crackedice|Cracked ice window|0|upturnedroof|Roof over misty hills",(a,b)=>{const f=v=>((Math.sin(v)*43758.5%1+1)%1-.5)*27,at=(i,j)=>{const v=(i+8)%8*12.99+(j+4)%4*78.23;return`${n1(i*24+f(v+2))} ${n1(j*48+((i+j)%2?9:-9)+f(v+5))}`;};
return[192,192,l(R(6,j=>'M'+R(12,i=>(i?'L':'')+at(i-2,j-1))+R(5,i=>`M${at(i*2-j%2,j-1)}L${at(i*2-j%2,j)}`)),L(b,.35),2.2)];},
(a,b,c,d)=>{const k='#101a1a',m='#1b2b29';
return sky('sk',800,'#22332f','#38534c','#66766a','#a08470')+sun(1236,590,54,'#ef9f7c')
+p('M0 640C160 560 300 600 430 540S640 600 780 610S1040 540 1180 600S1420 560 1600 500V900H0Z','#6c786c')
+G('translate(884 604)',[[0,40,0],[-30,31,0],[-57,22,0]].map(z=>p(`M${-z[1]-12} ${z[0]-1}Q${-z[1]+6} ${z[0]-7} ${-z[1]+12} ${z[0]-18}H${z[1]-12}Q${z[1]-6} ${z[0]-7} ${z[1]+12} ${z[0]-1}Z`,'#4d5f56')+r(12-z[1],z[0]-2,2*z[1]-24,16,'#4d5f56')).join('')+p('M-3 -72L0 -96L3 -72Z','#4d5f56'))
+fade('mi','#a99a86',0,'#a99a86',.4)+r(0,560,1600,164,'url(#mi)')+p('M0 720C200 640 420 700 620 680S980 610 1180 690S1480 680 1600 640V900H0Z','#40574f')+r(0,650,1600,156,'url(#mi)')+p('M0 800C260 730 520 800 820 776S1320 740 1600 790V900H0Z','#263a36')+r(0,858,1600,42,k)
+r(10,150,44,720,k)+r(0,846,68,16,k)+p('M0 0H560C640 74 720 104 822 88C800 128 730 164 610 184C420 212 180 214 0 212Z',k)
+l(R(15,i=>{const x=n1(20+i*46);return`M${n1(120+i*26)} 0Q${n1(40+i*44)} ${n1(100-i*1.5)} ${x} ${n1(206-(i/14)**4*30)}`;}),m,9)+l('M560 0C640 74 720 104 822 88',mix(m,b,.3),7)+l('M0 212C180 214 420 212 610 184C730 164 800 128 822 88',mix(m,a,.22),4);});

T('tieredroofs|Tiered Roofs|light|fbf2dc|e9e2bd|33260f|7f4a1e|3f7f58|canework|Woven cane|0|tieredmosque|Mosque by still water',a=>[48,48,'<path d="M0 0L48 48M48 0L0 48"/><path d="M7 0V48M41 0V48" stroke-dasharray="5 4 78 4"/><path d="M0 7H48M0 41H48" stroke-dasharray="39 4 9 0"/>',`fill="none" stroke="${a}" stroke-opacity=".8" stroke-width="4.6"`],
(a,b,c,d)=>{const m='#9da174',e='#8a9064',h='#c9cf9f',v='#a9b683',
t=(y,w,z)=>p(`M${-w} ${y}Q${-w+46} ${y-12} ${-z} ${y-74}H${z}Q${w-46} ${y-12} ${w} ${y}Z`,m)+r(-z*1.05,y,z*2.1,34,e);
return sky('sk',700,'#f8f1de','#fae6c6','#f6d2a8')+sun(980,640,38,'#fff4da')+K('la',p('M0 700C140 650 260 660 420 676S700 640 860 664S1200 630 1600 660V702H0Z',h)+palm(640,700,.62,v)+palm(716,702,.42,v,-1)+palm(60,702,.95,v)
+G('translate(316 118)scale(.83)',t(480,96,14)+t(552,150,62)+t(626,214,112)+r(-170,634,340,68,e)+r(-2,376,4,34,m)+o(0,376,6,m)+r(-34,646,68,56,mix(e,'#f6d2a8',.55))))
+sky('wa',900,'#f6d2a8','#f6d2a8','#f6d2a8','#f6d2a8','#e9d8ae','#cdd3a4').replace('M0 0h1600v900','M0 700h1600v200')+'<g opacity=".4">'+G('translate(0 1402)scale(1 -1)',u('la',0,0))+'</g>'+u('la',0,0)
+l('M560 742H760M900 776H1180M180 838H420M1010 726H1090',L(c,.4),4,'opacity=".7"')+p('M1600 780C1480 790 1380 830 1300 900H1600Z','#6f8f62')+palm(1520,862,1.3,mix(b,h,.2),-1)+palm(1404,884,.7,mix(b,h,.4));});

T('muqarnas|Honeycomb Vault|dark|34456b|10172a|faf6ee|f2cf9c|c07f7c|vaultplan|Vault of rhombs|0|stalactites|Vault from below',(a,b)=>[115.88,115.88,four(115.88,115.88,g(4,14,0)+g(4,14,45))+G('translate(57.94 57.94)rotate(22.5)',turn(8,p('M0 0L-9.18 -22.17L0 -44.35L9.18 -22.17Z',a,'fill-opacity=".6"')+p('M0 -44.35L-22.17 -53.53L0 -62.71L22.17 -53.53Z',b,'fill-opacity=".55"'))),pen(a,1.2)],
(a,b,c,d)=>{const h=Math.PI/16,z=[318,384,466,570,700,866,1080,1350],P=(k,t)=>`${Math.round(800+k*1.45*Math.sin(t))} ${Math.round(440-k*Math.cos(t))}`,
f=(j,v)=>R(16,i=>{const t=(2*i+j%2)*h;return`M${P(z[j],t)}Q${P(z[j]*1.01,t+v*h*.72)} ${P(z[j+1],t+v*h)}L${P(z[j+2],t)}Z`;}),g=(j,k)=>mix(d,c,k*(1-j*.09));
return r(0,0,1600,900,mix(d,c,.12))+R(6,j=>p(f(j,-1),g(j,1.05))+p(f(j,1),g(j,.62)))+l(R(16,i=>`M${P(z[0],2*i*h)}Q${P(z[0]*1.01,(2*i+.72)*h)} ${P(z[1],(2*i+1)*h)}Q${P(z[0]*1.01,(2*i+1.28)*h)} ${P(z[0],(2*i+2)*h)}`),mix(c,a,.45),2)
+`<radialGradient id="wl" gradientUnits="userSpaceOnUse" cx="380" cy="1010" r="980"><stop offset="0" stop-color="${a}" stop-opacity=".6"/><stop offset=".45" stop-color="${b}" stop-opacity=".3"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>`+r(0,0,1600,900,'url(#wl)');});
}
