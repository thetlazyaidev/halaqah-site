// Ready themes, part SKY: skies and landscapes (12 themes, group 'sky'). themes.js calls add() once, when the site starts.
// The rules (tools/themes-test.js checks them; app/lab/themes.html shows the themes):
//   1. Everything goes inside add(). Imported functions are called only inside a make (when a theme is worn), never while add() itself runs.
//   2. A line of READY is [key, name, group, tone, bg1, bg2, ink, accent, brand, pattern, its strength, scene]. Keys: a-z only, unique on the site.
//   3. Never people, animals or any living figure, never writing. The middle of a scene (x 280..1320, y 150..720) stays faint or empty.
//   4. Plain SVG: no filter, mask, text, image, style or animation. A pattern up to 3,000 characters, a scene up to 14,000 and 350 elements.
//   5. Safari 16: no ?? and no ?. in the code. No Math.random (random(seed) gives the same picture every time).
import { mix } from './themes.js';
import { glow, random } from './scenes.js';

// The small pieces in add(): p a shape, g a shape that stands on the bottom edge, l a line, e an ellipse, shine a soft light (its gradient and
// its ellipse), box, dome and minaret parts of a path, str f done n times, each f for every line of a list, rnd chance, tr and at a piece moved
// and sized, bow a valley (0 in the middle), land the ground down to the bottom edge (f says how high; with corners if hard), crown and palm
// (foot, height, lean), fade a colour that changes downwards, haze ground in such a colour (hills that sink into mist), water, glints short lines
// of light, dots points (stars, snow, lamps), streak a thin cloud. sky() makes one theme and its scene: draw gets the four colours, A the sky above, B below, C the highlight, D the second colour, and gives a list of pieces;
// every number in a path is rounded at the end.
// In the scenes: peak a mountain (its points are hundredths of its size: body, shaded side, snow in the light, snow in shade); wall one side of
// the narrow canyon; tree in cedarridge a trunk with flat plates of green; ricesteps each step still water that swells and narrows, then a
// green bank; starriver clouds of light along the way and clouds of dark dust that part it; bough in bigmoon parts into two, thinner and shorter.
export function add({ SCENES,READY }) {
  const sky=(line,draw)=>{
    const [key,name,tone,A,B,ink,C,D,scene,called]=line.split('|');
    SCENES[scene]={ name: called,make: t=>draw(t.bg1,t.bg2,t.accent,t.brand).join('').replace(/ d="[^"]*/g,d=>d.replace(/-?\d+\.\d+/g,R)) };
    READY.push([key,name,'sky',tone,A,B,ink,C,D,'plain',0,scene]);
  };
  const R=Math.round,S=Math.sin,O=Math.cos,WH='#ffffff',dk=(c,k)=>mix(c,'#000000',k),lt=(c,k)=>mix(c,WH,k);
  const p=(d,c,o=1)=>`<path d="${d}" fill="${c}" opacity="${o}"/>`;
  const fade=(id,c,m,k=1,q=1,h=.7)=>`<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity="${k}"/><stop offset="${h}" stop-color="${m}" stop-opacity="${q}"/></linearGradient></defs>`;
  const haze=(id,d,c,m)=>fade(id,c,m)+g(d,`url(#${id})`);
  const g=(d,c,o)=>p(`M0 ${d}V900H0Z`,c,o),bow=(u,n)=>Math.abs(u) ** n,tr=(x,y,s)=>`transform="translate(${x} ${y}) scale(${s})"`;
  const l=(d,c,w,o=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
  const e=(x,y,a,b,c,o=1)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" opacity="${o}"/>`;
  const shine=(id,x,y,a,b,c,k,o)=>`<defs>${glow(id,c,k)}</defs>`+e(x,y,a,b,`url(#${id})`,o);
  const box=(x,y,w,h)=>`M${x} ${y}h${w}v${h}h${-w}Z`;
  const str=(n,f)=>Array.from({ length: n },(_,i)=>f(i)).join(''),each=(a,f)=>a.map(x=>f(...x)).join('');
  const rnd=s=>random(s*7919 ** 2 % 2147483647);
  const at=(x,y,s,f,what)=>`<g ${tr(x,y,s*f+' '+s)}>${what}</g>`;
  const land=(seed,f,amp,step,c,o,hard)=>{
    const r=rnd(seed),y=x=>f(x)+(r()-.5)*amp;
    let u=0,v=y(0),d=`M0 900V${v}`;
    while (u < 1600) { const x=u+step,w=y(x); d += hard?`L${x} ${w}`:`Q${u} ${v} ${u+step/2} ${(v+w)/2}`; u=x; v=w; }
    return p(d+`L${u} ${v}V900Z`,c,o);
  };
  const crown='<defs><path id="pm" d="M-9 0a9 9 0 0 1 18 0a9 9 0 0 1 -18 0Z'+[-24,4,30,52,71,99,124,150,178,204].map(a=>{
    const c=O(a/57.3),s=S(a/57.3),q=(u,v=1-u)=>[2*u*v*c*58+u*u*c*100,u*u*(34-s*104)-2*u*v*(s*84+22)];
    return `M0 0Q${c*58} ${-s*84-22} ${q(1).join(' ')}`+str(8,i=>{ const u=.93-i*.12,[x,y]=q(u); return `L${x+c*9} ${y+7+21*S(u*2.9)}L${q(u-.06).join(' ')}`; })+'Z';
  }).join('')+'"/></defs>';
  const palm=(x,y,h,b,c)=>p(`M${x-h*.03} ${y}Q${x+b*.1} ${y-h*.6} ${x+b} ${y-h}h${h*.03}Q${x+b*.1+h*.05} ${y-h/2} ${x+h*.04} ${y}Z`,c)+`<use href="#pm" ${tr(x+b,y-h,(h/200).toFixed(2))} fill="${c}"/>`;
  const water=(y,base,c,a,b)=>(base?p(box(0,y,1600,900-y),base):'')+fade('w',c,c,a,b,1)+p(box(0,y,1600,900-y),'url(#w)');
  const glints=(seed,n,x,w,y,h,c,o)=>{ const r=rnd(seed); return l(str(n,i=>{ const k=12+r()*50; return `M${x+(r()-.5)*w-k/2} ${y+h*i/n}h${k}`; }),c,3,o); };
  const dots=(seed,n,x,w,y,h,c,s,o)=>{ const r=rnd(seed); return l(str(n,()=>`M${x+r()*w} ${y+r()*h}h0`),c,s,o); };
  const streak=(x,y,w,h,c,o)=>p(`M${x} ${y}q${w*.3} ${-h} ${w*.55} ${-h/2}T${x+w} ${y}q${-w/2} ${h*.7} ${-w} 0Z`,c,o);
  const dome=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 0 1 ${2*r} 0ZM${x-1} ${y-r+2}v${-r*.4}h3v${r*.4}Z`;
  const minaret=(x,y,h,w)=>`M${x-w} ${y}v${-h}l${w} ${-h/4}l${w} ${h/4}v${h}Z`+[.62,.84].map(k=>`M${x-w*2} ${y-h*k}h${w*4}l${-w} 8h${-w*2}Z`).join('');

  sky('nile|Nile Evening|dark|#1d6a68|#082430|#fff3e2|#ffa552|#7fa04e|riverboats|River boats at dusk',(A,B,C,D)=>{
    const k=dk(B,.45),far=mix(B,A,.35),sail=lt(C,.6),r=rnd(5);
    const boat=l('M0 -20V-190',k,6)+p('M-96 -36Q-16 -170 46 -318Q104 -160 88 -34Q0 -8 -96 -36Z',sail)+p('M46 -318Q104 -160 88 -34Q50 -22 14 -21Q70 -150 46 -318Z',C,.45)+l('M-104 -24Q-20 -164 50 -330',k,5)+p('M-128 -20Q0 6 124 -26Q104 26 60 30H-70Q-108 22 -128 -20Z',k)+l('M-118 -10Q0 14 114 -15',C,3,.7);
    const reed=(x,h,b)=>l(`M${x} 900Q${x} ${900-h*.6} ${x+b} ${900-h}`,k,5)+l(str(15,i=>{ const a=i*.224,m=58+r()*14,u=O(a)*m; return `M${x+b} ${900-h}q${u/2} ${-S(a)*m} ${u} ${8-S(a)*m*.8}`; }),mix(k,D,.75),3);
    return [crown,shine('g',330,700,760,270,C,.6),e(330,676,46,46,lt(C,.35)),land(3,x=>694-12*S(x/210),16,80,far),each([[610,60,8],[660,82,-8],[700,56,6]],(x,h,b)=>palm(x,700,h,b,far)),p(box(800,670,60,30)+box(846,656,34,44)+box(884,674,46,26),far),
    water(712,B,C,.34,0),glints(8,14,330,130,722,150,lt(C,.3),.8),glints(9,16,900,1300,730,150,C,.3),at(1100,752,.42,-1,boat),at(1400,820,1,1,boat),glints(4,7,1400,180,856,34,sail,.45),
    each([[40,250,-10],[96,330,22],[150,210,36],[206,140,30]],reed),p('M0 900V850Q70 858 130 872T300 900Z',k)];
  });

  sky('bosphorus|Bosphorus|dark|#7a4470|#26214c|#fff1ec|#f7bfa2|#6486b8|farshore|Domes across the water',(A,B,C)=>{
    const k=dk(B,.35),r=rnd(12),win=lt(C,.25);
    const mosque=n=>p(each([[0,-134,84],[-94,-84,46],[94,-84,46],[-126,-52,24],[126,-52,24]],dome)+each([[-84,-136,168,60],[-150,-86,300,90],[-180,-54,360,54]],box)+each([[-166,0,280,8],[166,0,280,8],[-90,-56,170,6],[90,-56,170,6]].slice(0,2+n*2),minaret),k)+l(str(9,i=>`M${i*17-68} -114v8`)+str(12,i=>`M${i*29-158} -30v8`),win,5,.85);
    return [shine('g',800,750,1100,250,C),streak(-60,110,520,26,C,.3),streak(1080,70,600,30,C,.26),land(2,x=>700-40*O((x-60)/250),24,100,mix(B,A,.45)),
    p(str(38,i=>{ const h=14+r()*26,x=i*43-10; return box(x,752-h,40+r()*20,h)+(i % 3?'':`M${x} ${752-h}l25 -12l25 12Z`); })+[420,452,560,700,726,905,1010,1110].map(x=>`M${x-8} 750q-1 -34 8 -${54+x % 16}q9 26 8 ${54+x % 16}Z`).join(''),k),at(1330,756,1,1,mosque(1)),at(200,756,.68,1,mosque(0)),dots(4,74,0,1600,730,20,win,4.5,.9),
    water(754,B,C,.3,.02),l(str(60,()=>{ const y=r(); return `M${r()*1600} ${766+y*y*120}h${10+y*40}`; }),win,3,.5),glints(7,11,1330,220,764,100,k,.7),glints(6,9,200,150,764,80,k,.6)];
  });

  sky('atlas|Atlas Snow|light|#d5e2f1|#f7dccf|#22304c|#a84a34|#5d6f9c|snowpeaks|Snowy peaks and towers',(A,B,C,D)=>{
    const rose=mix(B,C,.12),far=k=>mix(mix(A,B,.45),D,k),clay=mix(mix(C,D,.62),B,.12);
    const peak=(x,y,w,k)=>{ const q=(a,c)=>p(`M${x} ${y}`+a.replace(/(\S+) (\S+)/g,(m,u,v)=>`L${x+u*w/100} ${y+v*(860-y)/100}`)+'Z',c); return q('-22 20 -38 44 -64 66 -100 100 100 100 66 60 40 42 18 16',far(k))+q('18 16 40 42 66 60 100 100 22 100 34 70 6 46 12 26',far(k+.16))+q('-22 20 -38 44 -30 40 -26 52 -14 36 -8 48 6 30 12 26 4 10',mix(WH,B,.3))+q('4 10 12 26 6 30 14 44 22 38 32 52 40 42 18 16',mix(far(k*.5),WH,.45)); };
    const tower=(x,w,h)=>`M${x} 850L${x+w*.12} ${800-h}H${x+w*.88}L${x+w} 850Z`;
    return [shine('g',430,650,1000,330,'#ffe9d2',.95),each([[760,520,330,.12],[1010,440,380,.2],[1590,380,380,.3],[1330,230,560,.36]],peak),haze('m','760Q500 690 900 720T1600 690',mix(B,WH,.4),mix(B,WH,.2)),
    haze('a','700C160 664 330 716 520 764S900 822 1100 800S1450 760 1600 780',far(.34),rose),p(box(100,744,270,90)+each([[150,96,196],[256,74,120],[70,84,104],[336,60,66]],tower),clay),p(each([[222,20,196],[312,15,120],[380,14,66]],(x,w,h)=>`M${x} ${800-h}h12l${w-8} 250h${-w}Z`),B,.3),
    haze('b','772C180 740 420 796 640 826S1200 850 1600 816',mix(WH,B,.25),mix(A,D,.14))];
  });

  sky('oasis|Oasis|light|#dfe6cf|#f5cd9e|#112e2e|#0c7478|#5a7440|waterhole|Palms round a pool',(A,B,C,D)=>{
    const sand='#dba56c',tone=k=>mix(B,sand,k),G=k=>mix(mix(D,C,.35),B,k);
    return [crown,shine('g',1170,570,800,380,'#fff4d8',1),e(1170,560,54,54,'#fff6dc'),haze('a','640C200 600 420 664 700 676S1200 640 1600 600',tone(.2),tone(.1)),
    p('M700 716C960 700 1180 610 1330 520C1420 486 1520 500 1600 470V900H700Z',tone(.34)),p('M1330 520C1340 580 1450 610 1430 670C1410 730 1500 760 1560 900H1600V470C1520 500 1420 486 1330 520Z',tone(.6)),
    haze('b','724C220 690 420 730 640 722S1100 706 1600 770',tone(.42),tone(.7)),each([[1262,722,96,10,G(.42)],[1312,722,66,-6,G(.48)]],palm),
    fade('w',mix(A,'#fff4d8',.6),mix(A,C,.6)),p('M300 828C330 780 560 796 700 770S960 748 1080 762C1200 780 1130 800 1180 822S1220 868 1000 872S680 884 520 872S280 866 300 828Z','url(#w)'),glints(5,9,1050,150,772,84,'#fffaf0',.8),
    haze('c','846C130 806 260 822 330 846S520 890 760 888S1300 880 1600 850',tone(.85),mix(sand,D,.25)),each([[196,838,220,44,G(.34)],[92,836,370,-26,G(.24)],[24,850,240,-30,G(.16)]],palm)];
  });

  sky('canyon|Red Canyon|dark|#8f412f|#3a1a33|#fff3e0|#f7cf9a|#d08a90|rockarch|Light in the canyon',(A,B,C,D)=>{
    const wall=(id,n,x,a,c,m)=>{ // one wall of the canyon: n 1 left, -1 right; the light catches its rim
      const X=u=>n > 0?u:1600-u,f=y=>X(x+a*S(y/150+x/50+n)+a*.7*S(y/71+x/90)+((y-430)/430) ** 2*a*.8); let d=`M${X(-20)} -20L${f(-20)} -20`;
      for (let y=-20; y < 900; y += 46) d += `Q${f(y+12)} ${y+12} ${(f(y+23)+f(y+46))/2} ${y+40}`;
      return `<defs><linearGradient id="${id}" x1="${n > 0?0:1}" x2="${n > 0?1:0}"><stop offset=".2" stop-color="${m}"/><stop offset="1" stop-color="${c}"/></linearGradient><clipPath id="k${id}"><path d="${d}V920H${X(-20)}Z"/></clipPath></defs><g clip-path="url(#k${id})">`+p(d+`V920H${X(-20)}Z`,`url(#${id})`)
        +str(6,i=>{ const y=60+i*150+x*.2,h=16+i*31 % 40; return p(`M${X(-20)} ${y}Q${X(x*.5)} ${y+70} ${X(x+a*2)} ${y-60}v${h}Q${X(x*.5)} ${y+90+h} ${X(-20)} ${y+h*2}Z`,i % 2?C:B,i % 2?.07:.2); })+'</g>';
    };
    const k=dk(B,.35);
    return [shine('g',860,60,560,560,C,.5),wall('a',1,470,40,mix(A,C,.2),mix(A,B,.3)),wall('b',-1,430,44,mix(A,C,.26),mix(A,B,.3)),
    shine('i',760,760,460,330,C,.34),fade('s',C,C,.42,.2,1),p('M800 -10H960L820 850H420Z','url(#s)'),haze('f','800Q300 770 620 806T1180 800T1600 780',mix(A,C,.34),mix(A,B,.5)),p('M424 838Q600 800 822 838Q640 880 424 838Z',C,.42),
    wall('c',1,270,40,mix(A,D,.12),mix(A,B,.75)),wall('d',-1,250,44,mix(A,D,.16),mix(A,B,.75)),wall('e',1,100,30,mix(B,A,.4),k),wall('h',-1,84,34,mix(B,A,.4),k)];
  });

  sky('rain|Gentle Rain|light|#c6cad8|#f3e2cd|#1c2a33|#3d6a86|#6d8a6a|rainhills|Clouds and soft rain',(A,B,C,D)=>{
    const c=mix(A,C,.34),r=rnd(4),m=mix(B,WH,.35),far=k=>mix(c,D,k);
    const trees=(x,y,s,c)=>p(each([[0,104,14],[30,160,18],[56,122,16],[104,66,12]],(u,h,w)=>`M${x+u*s} ${y-h*s}Q${x+(u+w*2)*s} ${y} ${x+u*s} ${y+20*s}Q${x+(u-w*2)*s} ${y} ${x+u*s} ${y-h*s}Z`),c);
    const veil=(x,w,n)=>str(n,i=>{ const a=x+w*(i+r())/n,b=16+r()*80; return p(`M${a} 120h${b}l-190 660h${-b}Z`,'url(#v)',r()/2); });
    return [shine('g',620,620,1100,340,'#ffe3bd',1),shine('i',600,640,420,130,'#fff6e4',1),fade('v',c,c,.6,0,.9),veil(1000,680,17),veil(140,340,8),
    each([['236C1440 292 1300 196 1120 240S860 206 700 196S420 286 240 262S80 208 0 222',.75],['160C1500 146 1420 204 1240 186S980 118 800 134S560 190 380 168S120 118 0 150',.5],['74C1420 110 1300 62 1100 80S760 108 560 84S200 56 0 88',.25]],(d,k)=>p(`M0 0H1600V${d}Z`,mix(mix(c,A,k),B,k*.35))),
    haze('h','640C150 570 290 592 450 634S740 612 930 560S1290 500 1600 590',mix(far(.1),B,.2),m),trees(290,696,.5,far(.35)),haze('j','690C200 632 330 706 560 702S900 676 1120 642S1440 630 1600 672',far(.42),m),trees(1330,742,1,far(.8)),
    haze('k','726C180 706 380 788 640 782S1100 730 1300 732S1540 762 1600 754',far(.75),mix(D,m,.6)),haze('l','810C260 774 520 860 820 856S1360 808 1600 836',D,dk(D,.12))];
  });

  sky('cedars|Cedar Slopes|dark|#2c4f47|#07191b|#f3f6e8|#d9e2b4|#7f9440|cedarridge|Cedars in the mist',(A,B,C,D)=>{
    const tree=(id,r=rnd(id))=>`<path id="a${id}" d="M-7 0L-3 -200H3L8 0Z`+str(8,i=>{ const y=-58-i*21,w=[96,118,104,112,86,90,62,40][i]*(.85+r()*.3),o=(r()-.5)*36,h=w/3; return `M${o-w} ${y}q${h} -14 ${2*h} -11t${2*h} -2t${2*h} 13q${-w} 17 ${-2*w} 0Z`; })+'"/>';
    const put=(id,x,y,s)=>`<use href="#a${id}" ${tr(x,y,s.toFixed(2))}/>`;
    const ridge=(seed,f,n,s,m,side,r=rnd(seed))=>{ const c=mix(dk(B,.25),mix(A,D,.35),m); return land(seed,f,14,60,c)+`<g fill="${c}">${str(n,i=>{ const x=R((i+r()*.8)*1600/n); return side && x > 330 && x < 1250?'':put(i % 2?9:4,x,R(f(x))+6,s*(.7+r()*.6)); })}</g>`; };
    const k=dk(B,.5),mist=(y,h,o)=>e(800,y,1500,h,'url(#m)',o);
    return [`<defs>${tree(4)}${tree(9)}</defs>`,shine('m',800,560,1500,230,C,.6,.7),g('640L140 520L250 590L380 500L560 640L760 600L980 650L1200 520L1320 590L1450 480L1600 580',mix(B,mix(A,D,.35),.9),.6),mist(670,90,.8),ridge(3,x=>650-44*S(x/230+1),22,.2,.72),mist(730,80,.7),
    ridge(6,x=>722-46*O(x/260),15,.4,.42,1),mist(810,80,.55),ridge(8,x=>812-70*O((x-60)/245),9,.62,.16,1),`<g fill="${k}">${put(4,110,880,1.9)}${put(9,1510,890,1.65)}</g>`,land(7,x=>880-30*O(x/255),14,60,k)];
  });

  sky('terraces|Rice Terraces|light|#d6ebdc|#eef0c0|#1b3a24|#3a7058|#5b8a4a|ricesteps|Rice steps',(A,B,C,D)=>{
    const m=mix(B,WH,.3),G=k=>mix(mix(A,B,.5),mix(D,C,.25),k),sm=x=>{ const u=Math.min(1,x/1500); return u*u*(3-2*u); },y=(i,x)=>500+i*(34+i*4.5)+(250-i*29)*sm(x)+(8+i)*S(x/(170+i*14)+i*1.7);
    return [crown,shine('g',1240,560,800,330,'#fff3cf',1),haze('a','640C300 600 640 610 860 540S1060 470 1160 486S1380 590 1600 600',G(.24),m),haze('b','700C400 660 800 660 1060 620S1420 560 1600 580',G(.36),m),
    each([[110,528,130,10,G(.6)],[186,534,90,-8,G(.56)]],palm),
    str(7,i=>land(1,x=>y(i,x),0,80,mix(mix(A,B,.3-i*.04),C,.1+i*.02))+fade('t'+i,G(.5+i*.07),G(.34+i*.07),1,1,.4)+land(1,x=>y(i,x)+Math.max(0,(9+i*2.4)*(1+1.5*S(x/(210+i*17)+i*2.3))),0,80,`url(#t${i})`)),
    each([[1500,892,250,-24,G(1)],[1420,900,170,14,G(.92)]],palm)];
  });

  sky('dhow|Dhow at Sea|light|#9fd3d8|#f8ecd2|#0f2e40|#1b6a80|#b0664a|dhowsea|Boat on calm sea',(A,B,C,D)=>{
    const glow1='#fff0d6',hull=mix(D,'#2c2a44',.5),k=dk(hull,.25),sea=mix(A,C,.42),far=n=>mix(mix(A,B,.6),C,n);
    const ship=l('M20 -60L34 -290M150 -70L160 -200',k,7)+p('M-128 -84Q-40 -260 92 -452Q138 -260 120 -70Q0 -48 -128 -84ZM96 -92Q150 -190 204 -282Q230 -170 214 -84Q150 -76 96 -92Z',mix(glow1,B,.35))+p('M92 -452Q138 -260 120 -70Q80 -62 36 -62Q104 -250 92 -452ZM204 -282Q230 -170 214 -84Q190 -80 170 -82Q206 -180 204 -282Z',mix(B,D,.34))+l('M-140 -76Q-40 -262 98 -470M90 -86Q148 -190 210 -294',k,5)+p('M-262 -112L-170 -56Q0 -40 160 -62L176 -100H238L228 -40Q216 20 170 34H-110Q-190 -20 -262 -112Z',hull)+p('M-262 -112L-170 -56Q0 -40 160 -62L176 -100H238L236 -86H184L166 -46Q0 -22 -178 -42Z',mix(hull,B,.4));
    return [shine('g',1150,640,900,420,glow1,1),e(1150,546,58,58,'#fff8e8'),p('M860 650C980 640 1080 596 1210 590S1400 540 1600 520V650Z',far(.2)),p('M1120 650C1240 640 1340 604 1440 606S1560 590 1600 586V650Z',far(.36)),at(1420,652,.17,1,ship),
    fade('w',mix(sea,B,.6),mix(sea,C,.35),1,1,1),p(box(0,646,1600,254),'url(#w)'),glints(3,26,1150,230,654,220,glow1,.9),glints(9,12,1300,520,690,190,glow1,.35),
    `<g opacity=".22" ${tr(196,800,'-1.04 -.3')}>${ship}</g>`,at(196,770,1.04,-1,ship),glints(6,8,196,500,800,50,glow1,.6),haze('b','868Q300 846 700 872T1600 862',mix(sea,C,.45),mix(sea,C,.6))];
  });

  sky('sarajevo|Sarajevo Snow|dark|#34517a|#131d33|#ffffff|#f7c983|#94b6da|snowroofs|Snowy roofs at night',(A,B,C,D)=>{
    const t=k=>mix(B,D,k),pine=(x,y,h)=>str(5,i=>{ const b=h*(i+2)*.035,a=y-h+i*h*.17; return `M${x} ${a}L${x+b} ${a+h*.3}H${x-b}Z`; });
    const roof=(x,y,w,h,k)=>p(box(x-w*.4,y-2,w*.8,h),t(k*.36))+p(`M${x-w/2} ${y}L${x-w*.16} ${y-h}H${x+w*.16}L${x+w/2} ${y}Z`,t(k));
    const lamp=(x,y,k)=>e(x,y,k*9,k*9,'url(#l)')+p(box(x-k,y-k,k*2,k*3),C);
    return [shine('g',760,600,900,260,D,.45),haze('a','480C110 440 210 502 330 550S620 636 800 640S1080 588 1230 516S1470 416 1600 446',t(.34),t(.5)),haze('b','610C160 576 330 668 600 700S1060 690 1260 632S1500 576 1600 586',t(.3),t(.5)),
    p(minaret(1262,790,214,7)+dome(1176,722,54)+box(1122,720,108,70),t(.2)),
    haze('c','706C200 682 420 758 700 782S1180 758 1380 722S1560 706 1600 712',t(.62),t(.26)),shine('l',0,0,0,0,C,.45),
    each([[56,778,120,38,.6],[150,756,104,34,.54],[334,800,116,34,.62],[236,792,170,56,.78],[1326,774,120,38,.58],[1222,806,156,50,.74],[1424,800,136,42,.72]],roof),each([[214,799,4],[1250,818,4]],lamp),
    haze('d','806C160 792 330 806 560 842S1000 862 1200 830S1500 806 1600 820',t(.84),t(.36)),p(pine(1556,872,300)+pine(1486,880,170)+pine(30,880,220),dk(B,.3)),
    dots(2,60,0,1600,0,860,WH,4.5,.5),dots(5,110,0,1600,0,860,WH,2.6,.4)];
  });

  sky('milkyway|Milky Way|dark|#1c1638|#0a0612|#f5f1ff|#ddd0fa|#8d6cae|starriver|River of stars',(A,B,C,D)=>{
    const r=rnd(29),way=x=>70+470*bow(x/800-1,4),near=(x,w)=>R(way(x)+(r()+r()+r()-1.5)*w);
    const many=(n,w,c,s,o)=>l(str(n,()=>{ const x=r()*1600; return `M${x} ${near(x,w)}h0`; }),c,s,o);
    const puffs=(id,c,k,n,w,a,b)=>`<defs>${glow(id,c,k)}</defs><g fill="url(#${id})">${str(n,i=>{ const x=R((i+r())*1600/n); return `<ellipse rx="${R(a*(.6+r()))}" ry="${R(b*(.6+r()))}" transform="translate(${x} ${near(x,w)}) rotate(${R(Math.atan((way(x+9)-way(x-9))/18)*57.3+r()*14-7)})"/>`; })}</g>`;
    return [puffs('a',D,.36,14,30,260,110),puffs('b',C,.34,24,50,110,44),puffs('d','#e9a6c8',.3,8,70,80,34),puffs('c',B,.8,18,34,90,13),many(330,120,C,2.2,.75),many(120,90,WH,3.4,.9),many(26,150,WH,6,.95),`<defs>${glow('e',WH,.6)}</defs>`,str(9,()=>{ const x=r()*1600,y=near(x,80); return e(x,y,17,17,'url(#e)')+e(x,y,3.6,3.6,WH); }),dots(3,80,0,1600,0,780,C,2.4,.5),
    land(3,x=>800-70*bow(x/800-1,2),34,62,mix(B,D,.24),1,1),land(12,x=>858-210*bow(x/800-1.04,3),44,45,dk(B,.35),1,1)];
  });

  sky('fullmoon|Full Moon|dark|#4d5766|#10161f|#ffffff|#e4ebf0|#8c9dae|bigmoon|Moon behind clouds',(A,B,C,D)=>{
    const hill=k=>mix(dk(B,.4),A,k),r=rnd(6),w=Array(7).fill('');
    const bough=(x,y,a,h,n)=>{ const u=x+O(a)*h,v=y-S(a)*h; w[n] += `M${x} ${y}L${u} ${v}`; if (n) for (const s of [1,-1]) bough(u,v,a+s*(.2+r()*.35),h*.78,n-1); };
    bough(140,850,1.5,104,6);
    return [shine('g',1430,632,520,430,C,.5),`<defs><radialGradient id="d" cx=".4" cy=".36" r=".75"><stop stop-color="${WH}"/><stop offset=".55" stop-color="${C}"/><stop offset="1" stop-color="${mix(C,D,.6)}"/></radialGradient></defs>`,e(1430,632,130,130,'url(#d)'),shine('s',1386,590,54,44,D,.6),each([[1436,570,40,26],[1366,650,34,44],[1410,626,40,28]],(x,y,a,b)=>e(x,y,a,b,'url(#s)')),shine('c',1520,690,240,24,A,1),
    each([[-80,130,560,30,C,.12]],streak),dots(8,34,0,1080,20,330,C,4,.6),
    g('690Q200 610 420 700T880 750T1240 760T1600 740',hill(.55)),shine('m',900,770,1100,70,mix(A,C,.5),.6),g('770Q260 730 520 790T1040 800T1600 790',hill(.28)),e(700,850,1100,60,'url(#m)',.6),w.map((d,n)=>l(d,hill(0),n*n*.45+1)).join(''),g('850Q140 810 420 850T1040 860T1600 836',hill(0))];
  });
}
