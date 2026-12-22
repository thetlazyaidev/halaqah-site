// Ready themes, part DAYS: Ramadan, Eid, Hajj (7 themes; Tarawih Night and the other nights in the masjid are in themes-nights.js, group 'days'). themes.js calls add() once, when the site starts.
// The rules (tools/themes-test.js checks them; app/lab/themes.html shows the themes):
//   1. Everything goes inside add(). Imported functions are called only inside a make (when a theme is worn), never while add() itself runs.
//   2. A line of READY is [key, name, group, tone, bg1, bg2, ink, accent, brand, pattern, its strength, scene]. Keys: a-z only, unique on the site.
//   3. Never people, animals or any living figure, never writing. The middle of a scene (x 280..1320, y 150..720) stays faint or empty.
//   4. Plain SVG: no filter, mask, text, image, style or animation. A pattern up to 3,000 characters, a scene up to 14,000 and 350 elements.
//   5. Safari 16: no ?? and no ?. in the code. No Math.random (random(seed) gives the same picture every time).
// The short helpers in add(): R repeats, p a filled path, l a line, e an ellipse, r a rectangle, dia a small diamond, at moves and scales, def / use draw
// once and show often, rep a repeating fill, both a drawing and its mirror image, fade a gradient; the last number of p, l, e and r is the strength.
import { mix, ngon, starPts, tile } from './themes.js';
import { road } from './hajj-art.js';
import { W, H, n1, star, glow, stars, crescent, sun, dunes, peaks, palm, branch, branches, blossom, tulip, shamsa, corners, border, lantern, random } from './scenes.js';

export function add({ PATTERNS, SCENES, READY }) {
  const gold = '#e6ac34',big = 1600/7;
  const scene = (k,name,f)=>{ SCENES[k] = { name,make: t=>f(t,t.accent,t.brand) };};
  const pattern = (k,name,f)=>{ PATTERNS[k] = { name,make: t=>f(t.accent,t.brand) };};
  const R = (n,f)=>Array.from({ length: n },(_,i)=>f(i)).join('');
  const o = k=>(+k?`opacity="${k}"`:k);
  const p = (d,f,k = '')=>`<path d="${d}" fill="${f}" ${o(k)}/>`;
  const l = (d,c,w = 2,k = '')=>p(d,'none',`stroke="${c}" stroke-width="${w}" ${o(k)}`);
  const e = (x,y,a,b,f,k = '')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o(k)}/>`;
  const r = (x,y,w,h,f,k = '')=>`<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${f}" ${o(k)}/>`;
  const dia = (x,y,q,f)=>`<polygon points="${ngon(x,y,4,q,0)}" fill="${f}"/>`;
  const at = (x,y,s,b)=>`<g transform="translate(${n1(x)} ${n1(y)}) scale(${s})">${b}</g>`;
  const def = (id,b)=>`<g id="${id}">${b}</g>`;
  const use = (id,x,y,s = 1)=>at(x,y,s,`<use href="#${id}"/>`);
  const rep = (id,w,h,y,b)=>`<pattern id="${id}" width="${w}" height="${h}" y="${y}" patternUnits="userSpaceOnUse">${b}</pattern>`;
  const both = b=>def('z',b)+'<use href="#z" transform="matrix(-1 0 0 1 1600 0)"/>';
  const fade = (id,c,d,o = 1,k = 'x2="0" y2="1"')=>`<linearGradient id="${id}" ${k}><stop stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${d}"/></linearGradient>`;
  const deep = (c,k)=>mix(c,'#000000',k),pale = (c,k)=>mix(c,'#ffffff',k);
  // A glass of tea: x,y is the middle of its foot.
  const tea = (x,y,s,c)=>at(x,y,s,p('M-21-84Q-12-50-17-32Q-21-12-10-4H10Q21-12 17-32Q12-50 21-84','#fff',.3)+p('M-19-66Q-12-48-17-32Q-21-12-10-4H10Q21-12 17-32Q12-48 19-66',c)+e(0,0,32,6,c,.6));
  const rel = (...a)=>a.map(v=>(+v?n1(v):v)).join(' ');
  const niche = (x,y,w,h)=>rel('M',x,y+h,'v',-.55*h,'c',0,-.25*h,.38*w,-.31*h,.5*w,-.45*h,'c',.12*w,.14*h,.5*w,.2*h,.5*w,.45*h,'v',.55*h);
  const weave = (s,n,c)=>tile(2*s,2*s,l(R(4*n,i=>{ const q = (i%n+.5)*s/n,x = i%(2*n)<n?0:s,y = i<2*n?0:s;return x===y?`M${x+q} ${y+1}v${s-2}`:`M${x+1} ${y+q}h${s-2}`;}),c,1.4));

  // A window ledge at sunset: the light comes from low on the right.
  scene('iftartable','Dates and tea',(t,a,b)=>{
    const m = k=>mix(t.bg2,'#1c0b1c',k),dark = m(.78);
    return `<defs>${glow('g',a,.8)+fade('h',m(.12),m(.4))+fade('i',dark,a,1,'')+fade('j',mix(t.bg2,a,.42),m(.5))+fade('k',a,a,.75).replace('/></l',' stop-opacity="0"/></l')}</defs>`+e(1200,660,640,440,'url(#g)')+e(1200,655,62,62,'#ffd29a')
      + p('M0 640C200 600 420 640 640 668S1000 690 1180 660S1480 610 1600 640V800H0','url(#h)')+p('M806 690V566L816 540L826 566V690M836 690V654Q872 622 908 654V690',m(.2))
      + p('M0 700C240 660 520 720 820 716S1340 700 1600 724V800H0',m(.45))
      + p('M120 768H1600V852H80','url(#j)')+p('M1140 768H1260L1420 852H900','url(#k)')+r(0,852,W,48,dark)
      + p('M0 0H112V852H0',dark)+p('M112 0H164V768L112 852','url(#i)',.55)
      + p('M400 806L210 828Q180 838 240 840L420 836M612 806L500 822L620 824',dark,.55)
      + [[-62,0],[-22,4],[22,4],[62,0],[-42,-22],[0,-24],[42,-22],[-18,-44],[22,-42]].map(([x,y],i)=>e(x+430,y+744,27,15,mix('#5a2314',a,.12+(x+62)/420),`transform="rotate(${i*47%50-25} ${x+430} ${y+744})"`)).join('')
      + p('M318 744Q430 764 542 744C534 800 486 820 460 824V834H400V824C374 820 326 800 318 744',m(.6))+p('M542 744C534 800 486 820 460 824C492 802 514 780 520 748',a,.7)+tea(630,826,1.05,mix(a,'#a33a14',.45));
  });

  pattern('sugarbits','Diamonds and dots',(a,b)=>{ const c = [a,b,gold];return tile(120,120,R(6,i=>{ const x = [20,80,50,104,22,76][i],y = i*20+10;return dia(x,y,5+i%3*1.5,c[i%3])+e((x+34)%112+4,y,2.6,2.6,c[(i+1)%3]);}));});
  // Morning in a room: the light of a window lies on the wall and the floor,a table with a cloth stands beside it.
  scene('sweets','Sweets on a table',(t,a,b)=>{
    const c = k=>mix(t.bg2,a,k),top = 660;
    const cakes = [[0,4],[1,3],[2,2]].map(([j,n])=>R(n,i=>{ const x = 1270+(i-(n-1)/2)*62,y = 586-j*34,f = [mix(t.bg1,gold,.34),mix(t.bg1,a,.26),mix(t.bg1,b,.42)][(i+j*2)%3];return p(`M${x-33} ${y}C${x-34} ${y-44} ${x+34} ${y-44} ${x+33} ${y}Z`,f)+p(`M${x+33} ${y}C${x+34} ${y-36} ${x+8} ${y-36} ${x} ${y-32}Q${x+22} ${y-18} ${x+14} ${y}Z`,a,.16);})).join('');
    return `<defs>${fade('f',c(.1),c(.24))+fade('c',c(.2),c(.5),1,'')+fade('l','#fffdf0','#fff3d2')}</defs>`+r(0,790,W,110,'url(#f)')
      + `<g transform="matrix(1 .16 0 1 130 110)" opacity=".85">${R(6,i=>r(i%3*128,(i>2)*250,114,236,'url(#l)'))}</g>`+p('M250 792H680L900 900H360','#fffbe8',.55)
      + e(1330,872,330,26,a,.22)+p(`M990 ${top}C984 740 962 800 950 852Q990 884 1030 862Q1080 894 1130 868Q1190 898 1250 870Q1310 898 1370 870Q1430 896 1480 866Q1530 888 1568 854C1552 800 1540 740 1534 ${top}Z`,'url(#c)')
      + p(R(6,i=>{ const x = 1040+i*84,d = (i-2.5)*12;return `M${x} 690Q${x+d} 780 ${x+d-14} 876L${x+d+26} 872Q${x+d+14} 770 ${x} 690Z`;}),a,.22)+e(1262,top,272,40,c(.06))+e(1200,top-6,190,24,'#fff9ea',.7)
      + e(1300,664,120,12,a,.2)+p('M1112 584Q1130 624 1244 632V654Q1236 662 1212 666H1328Q1304 662 1296 654V632Q1410 624 1428 584',mix(t.bg1,a,.26))+p('M1428 584Q1410 624 1296 632V654Q1304 662 1328 666H1280V632Q1360 620 1376 584',a,.2)+cakes+tea(1476,668,.95,'#b9603a');
  });

  scene('tents','White tents',t=>{
    const m = (c,k)=>mix(c,t.bg2,k),hill = (d,f)=>p(d+'V900H0Z',+f?m('#a5705c',f):f);
    const row = (k,d)=>d.map(([x,y,w,h])=>{ const v = s=>rel('M',x,y-h,'Q',x+s*.24,y-h*.42,x+s,y-h*.22,'V',y,'H');return p(v(-w)+x,m('#eacfbd',k))+p(v(w)+rel(x-w*.36,'Q',x-w*.2,y-h*.5,x,y-h),m('#fdf4ea',k));}).join('');
    return `<defs>${glow('s','#ffc79c',.9)+fade('h',m('#8f6f92',.6),t.bg2)+fade('i',m('#a5705c',.42),m('#a5705c',.8))}</defs>`+e(980,600,620,330,'url(#s)')
      + hill('M0 560C120 500 210 470 300 505C420 552 500 640 640 668S900 690 1010 640S1200 500 1330 478S1520 540 1600 500','url(#h)')
      + hill('M0 470C70 450 130 486 190 545C280 632 380 690 540 712S860 740 1040 722S1300 690 1400 610S1540 500 1600 480','url(#i)')
      + row(.5,[[676,760,50,54],[752,758,34,36],[906,762,-56,60]])+hill('M0 742C300 722 520 742 800 748S1300 736 1600 716',.62)
      + row(.25,[[566,816,90,104],[1090,822,-112,132]])+hill('M0 800C260 776 560 796 820 806S1360 800 1600 778',.46)
      + row(.08,[[456,890,122,138]])+row(0,[[1440,900,-270,276],[64,920,246,310]])+hill('M0 886C200 868 420 880 700 878S1300 872 1600 886',.3);
  });

  scene('newcrescent','New crescent',(t,a)=>{
    const k = deep(t.bg2,.72),h = v=>deep(t.bg2,v),d = 'v-12a8 8 0 0 1 16 0v12z';
    return `<defs>${glow('u','#ff9f8a',.8)+glow('v',a,.3)}</defs>`+e(1330,840,1000,400,'url(#u)')+e(1436,440,190,190,'url(#v)')
      + `<g transform="translate(1436 440) rotate(-32)">${p('M-66 0A66 66 0 0 0 66 0A67.3 67.3 0 0 1-66 0',a)}</g>`+e(1342,330,36,36,'url(#v)')+star(1342,330,4,19,.16,'fill="#fff"')
      + p('M0 700C120 640 240 690 380 742S700 790 900 768S1240 780 1360 730S1530 690 1600 712V900H0',h(.3),.75)+p('M0 790C200 742 420 800 700 812S1180 800 1600 770V900H0',h(.5))
      + [150,104,168,84,112,58,74,62,92,70,126,90,142].map((q,i)=>{ const x = i*94-10+(i>6)*360,w = 96+i%2*34;return r(x,900-q,w,q,i%2?k:h(.62))+r(x-4,896-q,w+8,9,k)+(i%3?p(`M${x+28} ${934-q}${d}${i%2?'m36 0'+d:''}`,a):'');}).join('')+r(0,880,W,20,k);
  });

  pattern('softweave','Plain weave',a=>weave(24,4,a));
  // The two white cloths, folded, sandals and a bag, by the desert road in the first light (hajj-art.js).
  SCENES.whitecloth = { name: 'Cloths by a road', make: road };

  const sewn = c=>R(8,i=>`<g transform="rotate(${i*45})">${p('M0-18Q-28-70 0-108Q28-70 0-18',c,.7)}</g>`)+star(0,0,8,25,.66,`fill="${c}"`);
  pattern('tentcloth','Sewn medallions',a=>tile(120,120,l('M5 5H115V115H5Z',a)+at(60,60,.52,sewn(a))));
  scene('tentwall','Tent wall',(t,a,b,M = 'M800-60Q')=>{
    const seams = [[1150,70,1700,130],[1060,190,1700,330],[980,320,1720,640],[920,430,1660,960],[870,500,1330,960]];
    return `<defs>${glow('w','#f0a050',.62)+glow('c',a,.16)}</defs>`+e(800,960,760,420,'url(#w)')
      + both(seams.map((q,i)=>p(M+(i?seams[i-1]:'800 -60 1700 -60')+rel('L',q[2],q[3],'Q',q[0],q[1],'800 -60'),mix(t.bg2,b,[.22,.42,.24,.36,.16][i]))).join('')
        + seams.map(q=>l(M+q,a,2,.3)+p(M+q+rel('l-46 34Q',q[0]-8,q[1]+14,'800 -60'),a,.12)+l(M+[q[0]-11,q[1]+19,q[2]-60,q[3]+45],a,1.5,.2)).join(''))
      + e(800,-20,620,480,'url(#c)')+shamsa(800,-40,270,a,b,.5);
  });

  pattern('nicherows','Rows of niches',a=>tile(64,96,l(niche(7,12,50,74)+niche(15,34,34,52)+'M0 86H64M0 92H64',a,1.2)+dia(32,60,5,a)));
  pattern('leafweave','Palm leaf weave',a=>weave(40,3,a));
  scene('leafpouches','Woven leaf pouches',(t,a,b)=>{
    const c = k=>mix(t.bg2,mix(a,b,.2),k);
    const fan = (x,y,i,j,z,w,k)=>l(rel('M',x,y,'q',i,j,z,w),c(k),6)+p(R(46,n=>{
      const u = (n >> 1)/23+.04,v = 1-u,d = Math.atan2(v*j+u*(w-j),v*i+u*(z-i))+(n%2*2-1)*(1.1 - .5*u),q = 130+170*u-230*u*u,X = q*Math.cos(d),Y = q*(Math.sin(d)+.2);
      return rel('M',x+2*u*v*i+u*u*z,y+2*u*v*j+u*u*w,'q',X*.4-Y*.07,Y*.3+X*.07,X,Y,'q',Y*.07-X*.6,-Y*.6-X*.07,-X,-Y);
    }),c(k));
    const h = (x,y,s,i,q)=>l(`M${x} ${q}q-15 ${(y-q)/2} 0 ${y-q}`,c(.7),3)+at(x,y,s,`<use href="#p" transform="rotate(${i})"/>`);
    return `<defs>${glow('g','#fffef4')+rep('k',55,55,0,r(0,0,55,55,c(.5))+p('M0 0H27.5V55H55V27.5H0','#efe7ad')+l('M0 14H27M28 41H55M41 0V27M14 28V55',c(.65)))
      + def('p',p('M-6 66C-14 104-44 116-58 150C-26 140 4 112 6 70M2 66C4 112 22 130 20 172C38 140 26 100 12 64',c(.6))+r(-55,-55,110,110,'url(#k)','rx="12" transform="scale(.94 1.06) rotate(45)"')+p('M0-76L72 0L0 78',t.ink,.14))}</defs>`+e(520,380,900,620,'url(#g)')+p('M-60-20H300L1300 920H640M420-20H560L1560 920H1440','#fffef4',.35)
      + fan(1640,-60,-140,480,-460,620,.13)+fan(1660,40,-480,-100,-1020,170,.24)+h(1040,170,.62,-9,58)+h(1240,285,.85,7,22)
      + fan(1650,-40,-410,-30,-790,100,.36)+h(1440,650,1.3,-5,14)+fan(1640,-30,-80,240,-140,590,.62);
  });

  READY.push(
    ['iftar','Iftar Dates','days','dark','#40284f','#642a3c','#fffaf4','#f0a05c','#8a4a6a','plain',0,'iftartable'],
    ['eidsweets','Eid Sweets','days','light','#fdf1df','#f3d3c2','#4a2230','#b04c62','#95a563','plain',0,'sweets'],
    ['mina','Tents of Mina','days','light','#fde6dd','#ecd2ba','#3d2a22','#dc6450','#7d6a66','plain',0,'tents'],
    ['newmoon','New Moon','days','dark','#16245f','#592e55','#fffaff','#f5e6ae','#6a5ab4','plain',0,'newcrescent'],
    ['ihram','Ihram White','days','light','#f1f3ea','#cddbd6','#23352f','#4f8573','#8c7a5c','plain',0,'whitecloth'],
    ['khayamiya','Khayamiya','days','dark','#6d1a20','#32090e','#fff5e4','#e9bd7c','#b8413a','plain',0,'tentwall'],
    ['ketupat','Ketupat','days','light','#fbf8e0','#e5e6b4','#2b3a18','#5c8034','#c4a04c','plain',0,'leafpouches'],
  );
}
