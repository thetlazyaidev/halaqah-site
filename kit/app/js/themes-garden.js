// Ready themes, part GARDEN: gardens, fruit and flowers (12 themes, group 'garden'). themes.js calls add() once, when the site starts.
// The rules (tools/themes-test.js checks them; app/lab/themes.html shows the themes):
//   1. Everything goes inside add(). Imported functions are called only inside a make (when a theme is worn), never while add() itself runs.
//   2. A line of READY is [key, name, group, tone, bg1, bg2, ink, accent, brand, pattern, its strength, scene]. Keys: a-z only, unique on the site.
//   3. Never people, animals or any living figure, never writing. The middle of a scene (x 280..1320, y 150..720) stays faint or empty.
//   4. Plain SVG: no filter, mask, text, image, style or animation. A pattern up to 3,000 characters, a scene up to 14,000 and 350 elements.
//   5. Safari 16: no ?? and no ?. in the code. No Math.random (random(seed) gives the same picture every time).
// How this file is written (tightly: every phone downloads it, and the test counts its characters):
//   theme(line, make, draw)   the line of READY with the names of the scene and of the pattern (and, when the theme itself wears no pattern,
//                             the key under which its drawn pattern is kept for the theme maker); make(t, accent, brand, g) gives the scene's
//                             pieces: $ gradients, a letter = a piece used again by that name, _ the picture itself. g(k): bg2 with k of brand.
//   put('a10 20 .9 45,b...')  piece a at x 10, y 20, size .9, turned by 45 degrees.   both(s, k, y)  s and its mirror image, k times as large
//   nums, each                lists of numbers written as text: '1 2,3 4'.   rep(n, f)  a repeat.   lo, hi  darker, lighter
//   q(colour, path, ...) filled shapes, ln(colour, width, path) a line, dot a circle, five five petals, G a group, T the transform of it
//   at(a, v)                  where a bent line of four points (eight numbers) is at v (0 to 1), and its direction
//   boughs                    such lines drawn thick at the foot and thin at the tip (the ninth number is the width).   net  a pattern of sprigs
import { mix, ngon, starPts, tile } from './themes.js';
import { W, H, n1, star, glow, stars, crescent, sun, dunes, peaks, palm, branch, branches, blossom, tulip, shamsa, corners, border, lantern, random } from './scenes.js';

export function add({PATTERNS,SCENES,READY}){
  const{sin,cos}=Math,halo=(id,c,a)=>`<radialGradient id="${id}">${[a,a*.55,a*.2,0].map((v,i)=>`<stop offset="${n1(i/3)}" stop-color="${c}" stop-opacity="${n1(v*10)/10}"/>`).join('')}</radialGradient>`,lo=(c,k)=>mix(c,'#000000',k),hi=(c,k)=>mix(c,'#ffffff',k),rep=(n,f)=>Array.from(Array(n),(_,i)=>f(i)).join(''),
  nums=s=>s.split(',').map(a=>a.match(/-?[\d.]+/g).map(Number)),each=(s,f)=>nums(s).map(f).join(''),
  T=(x,y,s=1,r=0)=>`transform="translate(${z(x,y)})rotate(${n1(r)})scale(${+s.toFixed(2)})"`,G=(a,s)=>`<g ${a}>${s}</g>`,
  q=(...a)=>rep(a.length/2,i=>`<path fill="${a[2*i]}" d="${a[2*i+1]}"/>`),ln=(c,w,d)=>`<path fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" d="${d}"/>`,
  five=d=>rep(5,i=>`<path d="${d}" transform="rotate(${i*72})"/>`),dot=(x,y,r,f)=>`<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}"${f?` fill="${f}"`:''}/>`,
  u=(id,x,y,s,r,a='')=>`<use href="#${id}" ${T(x,y,s,r)}${a}/>`,put=s=>s.split(',').map(a=>u(a[0],...nums(a.slice(1))[0])).join(''),
  both=(s,k=1,y=0)=>`<g id="H">${s}</g><use href="#H" transform="translate(1600 ${n1(y-y*k)})scale(${-k} ${k})"/>`,
  SKY='M0 0H1600V900H0',grad=(id,a,b,c=b)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`,
  ball=(id,a,b,at='cx=".36" cy=".32" r=".75"')=>`<radialGradient id="${id}" ${at}><stop offset=".1" stop-color="${a}"/><stop offset=".9" stop-color="${b}"/></radialGradient>`,
  at=(a,v)=>{const f=(i,v,w=1-v)=>w*w*w*a[i]+3*w*v*(w*a[i+2]+v*a[i+4])+v*v*v*a[i+6],x=f(0,v),y=f(1,v),o=Math.atan2(f(1,v+.01)-y,f(0,v+.01)-x);return[x,y,o*57.3,cos(o),sin(o)]},
  z=(...v)=>v.map(n1).join(' '),boughs=(L,c)=>each(L,([a,b,d,e,f,g,h,i,w])=>{const l=w/2/Math.hypot(h-a,i-b),X=(b-i)*l,Y=(h-a)*l;return q(c,`M${z(a+X,b+Y)}C${z(d+X,e+Y,f+X/2,g+Y/2,h,i,f-X/2,g-Y/2,d-X,e-Y,a-X,b-Y)}`)}),
  leaf=c=>q(c,'M0 0C24-26 68-30 104 0C68 30 24 26 0 0',lo(c,.18),'M0 0C24 26 68 30 104 0')+ln(hi(c,.3),1.6,'M0 0H98'),petals=(L,c)=>each(L,([x,y,r])=>G(T(x,y,.27,r),q(hi(c,.4+r%3/9),ROSE))),
  net=(d,w,c,L)=>t=>tile(w,w,each(L,([x,y,k,r])=>G(T(x,y,k,r)+` stroke-width="${n1(1.3/k)}"`,d)),`fill="none" stroke="${t[c]}" stroke-linejoin="round"`);
  const theme=(line,make,draw)=>{
    const a=line.split('|');
    a.splice(2,0,'garden');a[10]=+a[10];READY.push(a.slice(0,12));
    SCENES[a[11]]={name:a[12],make:t=>{const o=make(t,t.accent,t.brand,k=>mix(t.bg2,t.brand,k));return `<defs>${o.$||''}${Object.keys(o).filter(k=>k>'_').map(k=>G(`id="${k}"`,o[k])).join('')}</defs>${o._}`}};
    if(draw)PATTERNS[a[14]||a[9]]={name:a[13],make:draw};
  };
  const ROSE='M0 0C-56-8-50-66-16-62C-6-66 6-58 16-64C54-62 50-8 0 0',BUD='M0 2C-24-4-22-38-3-56C22-40 24-4 0 2',SEP='M0 8Q-22 0-24-30Q-6-14 0-4Q6-14 25-28Q22 0 0 8';

  theme('roses|Taif Roses|light|#fdf4ec|#f4d3c8|#4b1d33|#a8436a|#6d8266|plain|0|rosebush|Rose bushes|Rosebud sprigs|rosebud',(t,c,b)=>{
    const R='1500 610 1.1,1372 772 1.05,1570 800 1.15,1418 480 .62,1232 862 .72,1590 440 .7,1120 888 .42',B='1330 610 .8-16,1254 730 .6-24,1524 330 .7 8',k=lo(b,.3),V=m=>each('88 0 64,58-1 64,58 1 64,26-1.1 54,26 1.1 54',([x,a,l])=>{const f=(v,r)=>z(x+r*cos(a+v),r*sin(a+v));return `M${x} 0Q${f(-.5,l*.6)} ${f(0,l)}Q${f(m,l*.6)} ${x} 0`}),m='#c79bab',y=random(4);
  return{
    $:grad('k','#eddde8','#fbe8dc','#ffd3b0')+glow('g','#fff3d9',.95),r:each('1 0 .5,.8 38 .34,.59 8 .17,.4 50 .02',([s,r,h])=>G(`${T(0,0,s,r)} fill="${hi(c,h)}" stroke="${hi(c,h-.13)}" stroke-width="1.6"`,five(ROSE)))+dot(0,0,9,lo(c,.18)),
    s:ln(k,3,'M0 0H92')+q(b,V(.5),lo(b,.16),V(0)),b:q(c,BUD,b,SEP),
    _:q('url(#k)',SKY)+dot(430,640,520,'url(#g)')+dot(430,640,44,'#fffaf0')+q(hi(m,.5),'M0 610L120 560L210 590L330 500L420 560L520 530L690 640L860 560L960 600L1130 480L1260 560L1400 500L1600 590V900H0',hi(m,.22),'M0 700C140 640 260 640 380 690S640 760 800 720S1120 620 1300 640S1500 600 1600 620V900H0',mix(m,b,.45),'M0 800C260 740 520 800 800 810S1300 730 1600 700V900H0')
      +G(`transform="scale(1 .6)" fill="${mix(c,m,.6)}"`,rep(70,i=>{const v=i/70;return dot(y()*900,1330+v*150+y()*10,n1(2.5+v*5))}))+q(mix(b,t.bg2,.15),'M560 900C900 860 1240 830 1600 760V900H0')
      +boughs('1470 920 1450 800 1500 700 1524 330 14,1400 920 1360 800 1380 700 1330 610 9,1360 920 1300 860 1290 800 1254 730 8',k)+each(B,([x,y,s,r])=>u('s',x,y+40,s,r-150)+u('s',x,y+30,s,r-40))+each(R,([x,y,s])=>rep(2,j=>u('s',x,y,s*1.25,x+j*150)))+each(R,a=>u('r',...a,a[1]))+each(B,a=>u('b',...a)),
  }},net(`<path d="${BUD+SEP}M0 8V84M0 60Q36 50 42 20Q4 36 0 60M0 74Q-36 64-42 34Q-4 50 0 74"/>`,120,'accent','30 27 .38-14,90 87 .38 14'));

  theme('dates|Date Harvest|dark|#64411c|#1f1006|#fff3dc|#f3a93c|#6f9440|plain|0|dateharvest|Palm fronds with dates',(t,c,b,g)=>{
    const f=g(.68),k=mix(c,'#8a4a10',.3),y=v=>60*v*v-70*sin(v*2.6),
      side=m=>rep(20,i=>{const v=.1+i*.045,l=42+76*sin(.5+v*2.3),a=(m*(62-40*v)+12*v)/57.3,X=l*cos(a),Y=l*sin(a)+8;return `M${z(v*430,y(v)-4)}l${z(X,Y,-X,9-Y)}`});
  return{
    $:ball('e',hi(c,.2),mix(c,'#6a2406',.7)),f:q(hi(f,.08),side(-1),lo(f,.2),side(1))+ln(mix(f,c,.4),5,'M0 0'+rep(8,i=>`L${i*61} ${n1(y(i/7))}`)),
    d:'<ellipse cy="13" rx="10" ry="16" fill="url(#e)"/>',k:ln(k,2.5,'M0 0C30 20 34 90 30 200')+rep(8,i=>u('d',i%2?41:21,50+i*19,1,i%2?-20:20)),
    n:ln(k,9,'M0-330C-10-200 8-90 0 4')+each('-18,-18,-4,-4,12',([d],i)=>`<use href="#k" transform="scale(${i%2?-1:1} 1)rotate(${d})scale(${n1(.8+i*.07)})"/>`),
    _:both(G('opacity=".45"',put('f420-46 1 4,f430-46 .9 168'))+put('n30 330 .9 2,n84 176 .7-2,f210-46 1 172,f210-46 1.2 8,f210-46 .95 152,f210-46 .95 28,f210-46 .9 128,f210-46 .72 58,n212 92 .5-3')),
  }});

  const FIG='M0 14C14 34 46 42 64 24C74 10 62 0 42-4C76-6 114-28 104-64C92-86 58-72 30-46C60-66 48-110 0-128C-48-110-60-66-30-46C-58-72-92-86-104-64C-114-28-76-6-42-4C-62 0-74 10-64 24C-46 42-14 34 0 14M0 50V-106M0 2L86-58M0 2L-86-58M0 8L50 18M0 8L-50 18';
  theme('figs|Fig Tree|light|#f6fbf0|#d2e5c8|#331638|#7d2f74|#4c8040|figleaf|.13|figtree|Fig boughs|Fig leaves',(t,c,b)=>{
    const k=mix('#8a7358',b,.25),L=f=>ln(f,5,'M0 0V50')+q(f,FIG)+ln(hi(f,.42),2.2,FIG.slice(189));
  return{
    $:grad('g',mix(c,'#9fb35a',.55),c,lo(c,.3)),a:L(hi(b,.12)),b:L(hi(b,.34)),c:L(lo(b,.1)),
    f:q('url(#g)','M-4-50C-3-42-6-36-10-26C-20-6-36 6-34 28C-32 54 32 54 34 28C36 6 20-6 10-26C6-36 3-42 4-50')+ln(hi(c,.3),1.8,'M-7-24Q-26 20-14 44M0-28V46M7-24Q26 20 14 44'),
    _:both(boughs('-20 120 90 90 160 210 300 170 20,-20 250 60 290 90 380 120 520 16',k)+put('b250 170 .7 60,b20 180 .9-60,b40 480 .9 200,c210 214 1 160,a130 196 .9 10,a322 190 .9 112,a40 350 1.1 238,a140 520 1 150,a130 340 .9 70,f166 262 .9 6,f104 430 1 4,f270 244 .8-8'),.74,290)+boughs('1620 880 1520 850 1480 760 1330 790 20',k)+put('b1350 860 .9-120,b1270 830 .7-70,c1450 780 1-8,a1490 870 1.1-40,a1338 770 .8-50,f1390 838 .9 4,f1570 740 .8,f1558 846 1-8'),
  }},net(`<path d="${FIG}"/>`,150,'brand','38 44 .28-20,113 107 .28 160'));

  const STAR='M0-6C-13-14-10-32 0-38C10-32 13-14 0-6';
  theme('oranges|Seville Oranges|dark|#17443a|#0a1f1a|#fbf8ea|#ffb057|#6f9a4c|plain|0|orangetree|Orange boughs|Blossom stars|orangeblossom',(t,c,e)=>{
    const b=mix('#2c6b45',t.bg2,.2),y=random(8),o=mix(c,'#e2691c',.55),tuft=(L,a)=>each(L,([X,Y,w,h,n])=>rep(n,()=>{const v=y()*6.3,k=Math.sqrt(y());return u(y()<.5?'l':'m',X+w*k*cos(v),Y+h*k*sin(v),.5+y()*.22,v*57+a*y())}));
  return{
    $:grad('k','#0f3530','#24493a','#94622d')+halo('g','#ffc26a',.8)+ball('h',mix(o,'#ffd08a',.5),lo(o,.22)),
    l:leaf(hi(b,.1)),m:leaf(lo(b,.15)),o:dot(0,0,44,'url(#h)')+star(4,-39,5,10,.45,`fill="${b}"`),w:G('fill="#fff3da"',five(STAR))+dot(0,0,8,c),
    _:q('url(#k)','M0 0H1600V1150H0')+dot(1300,780,640,'url(#g)')+q('#57603a','M0 740C300 690 560 720 860 700S1300 650 1600 690V900H0')
      +q('#3d5638','M1040 800C980 740 1010 670 1080 676C1110 640 1180 650 1190 690C1240 710 1230 770 1200 800','#2c4732','M1290 800C1230 760 1210 660 1290 620C1300 540 1400 510 1460 560C1540 540 1620 600 1600 680C1640 740 1600 790 1560 800')+G(`fill="${mix(o,'#2c4732',.35)}"`,each('1300 690 12,1376 610 11,1440 690 13,1500 620 10,1560 700 12,1390 740 10',([x,y,r])=>dot(x,y,r)))
      +q('#122c27','M0 760H1600V900H0','#8d7440','M0 754H1600V764H0')
      +boughs('130 900 150 760 90 600 150 380 60,140 560 160 440 260 330 420 180 26,120 520 90 420 40 340-20 280 24','#2a261c')+q(lo(b,.5),'M-20-20H720C700 60 620 110 540 130C500 210 400 230 330 220C290 300 210 320 160 300C120 380 40 420-20 400')+tuft('60 330 110 100 26,240 230 160 80 30,460 130 170 60 30,640 60 110 50 16,120 120 180 120 26',60)
      +put('o92 372 .95,o196 262 .9,o330 190 .8,o40 220 .9,o486 146 .7,o620 92 .55,w150 180 .7 10,w400 206 .6 30,w20 300 .8,w560 110 .5 50,o1214 725 .66,o1272 728 .58 40'),
  }},net(five(STAR),108,'accent','27 27 .55,81 81 .55 36,81 27 .2'));

  theme('fourgardens|Four Gardens|light|#eff5ec|#cfe0c2|#17392f|#25705f|#3b7052|plain|0|waterchannel|Water channel and cypresses|Garden plans|gardenplan',(t,c,b,g)=>{
    const s='#ddc',a=mix(b,'#6fb0b0',.55),r=random(31),x=(k,y)=>800+k*(y-690),quad=(k,l,y,w,f)=>q(f,`M${z(x(k,y),y,x(l,y),y,x(l,w),w,x(k,w),w)}`),
      bed=([k,l,y,w])=>quad(k,l,y,w,g(.55))+rep(16,i=>{const h=y+6+r()*(w-y-9);return dot(x(k+(l-k)*r(),h),h,n1((h-690)/34),i%3?'#ffe':'#da9')});
  return{
    $:grad('w',hi(a,.7),hi(a,.35),a)+glow('g','#fff0cf',.98),y:'<path d="M0-300C16-240 31-150 29-80C27-30 16-10 4-10V0H-4V-10C-16-10-27-30-29-80C-31-150-16-240 0-300"/>',
    _:dot(1120,740,620,'url(#g)')+G('transform="matrix(1 0 0 .8 0 180)"',q(g(.1),'M0 640C260 560 420 690 700 690S1240 560 1600 610V900H0',g(.24),'M0 712Q400 680 800 706T1600 712V900H0')+each('-3.2-1.5 722 782,1.5 3.2 722 782,-3.6-1.6 838 900,1.6 3.6 838 900',bed)+ln(s,42,'M0 811H1600')+quad(-1.3,1.3,706,900,s)+ln(hi(a,.3),27,'M0 811H1600')+quad(-1,1,706,900,'url(#w)')
    +G('transform="matrix(6 0 0 1 800 811)"',dot(0,0,36,s)+dot(0,0,32,hi(a,.3)))+G(T(800,822,1.4)+' opacity=".75"',ln('#fff',2.2,'M-27-14C-23-58-5-64 0-46C5-64 23-58 27-14M-13-10C-11-46-3-52 0-46C3-52 11-46 13-10'))+each('752-3.7 .13 3,768-3.7 .2 4,790-3.7 .45 5,850-3.7 1.1 7,893-3.62 2.35 9,752 3.7 .13 3,772 3.7 .24 4,806 3.66 .55 6,880 3.75 1.42 8',([y,k,s,d])=>G('opacity=".22"',q(b,`M${z(x(k,y)-6*s,y,x(k,y)+6*s,y)} ${z(x(k,y)-170*s,y+38*s)}Q${z(x(k,y)-330*s,y+52*s,x(k,y)-230*s,y+26*s)}`))+u('y',x(k,y),y,s,0,` fill="${g(d/10)}"`))),
  }},t=>tile(120,120,rep(4,i=>G(T(60,60,1,i*90),'<path d="M17 5H54V54H5V17ZM14 17V46H46V14H17Z"/>')+star(i%2*60+30,i>1?90:30,4,12,.45,''))+dot(60,60,7),`fill="none" stroke="${t.brand}" stroke-width="1.2"`));

  theme('hyacinth|Hyacinth Blue|dark|#252c70|#15143c|#f4f2ff|#c2c8ff|#3b8286|plain|0|hyacinths|Hyacinths|Hyacinth sprigs|hyacinthsprig',(t,c,e)=>{
    const b=mix(e,t.bg2,.3),d='#7d8fe0',S='M-30-80C-42-150-24-250 0-290C24-250 42-150 30-80Q0-56-30-80',P='M0 0'+rep(5,i=>{const f=(v,r)=>z(r*sin(i*1.257+v),-r*cos(i*1.257+v));return `Q${f(-.75,21)} ${f(0,23)}Q${f(.75,21)} 0 0`}),one=(a,k)=>dot(0,0,22,k)+q(a,P),
      spike=(m,n)=>ln(b,7,'M0 0V-268')+rep(6,i=>{const y=-78-i*31,w=27*sin(.75+i*.35)+3,s=1.2-i*.08;return u(n,-w,y-6,s,i*31-20)+u(n,w,y-6,s,i*23+20)+u(m,i%2?7:-7,y,s,i*40)})+G(`fill="${lo(d,.2)}"`,'<path d="M-9-250Q-22-270 0-286Q22-270 9-250"/>'),
      plant=s=>put(`l-8 0 .98-20,m8 0 .9 24,m0 0 .6-14,${s}0 0 1.12,l14 0 .7 16`),l=q(b,'M0 0C-34-90-20-230 44-330C14-220 30-90 16 0')+ln(hi(b,.2),1.6,'M6 0C-12-100 0-220 40-320'),y=random(6);
    return{$:grad('k','#1a205c','#3c3274','#b06f84')+halo('g','#ffb79a',.75),p:one('#aab6ff',d),q:one(d,lo(d,.28)),v:one('#dcb8ea','#a07cc4'),w:one('#a07cc4','#77559c'),a:spike('p','q'),b:spike('v','w'),f:q(b,'M-6 0V-90H6V0','#8796ea',S),h:q(b,'M-6 0V-90H6V0','#b48fd0',S),l,m:G('transform="scale(-1 1)"',l),x:plant('a'),y:plant('b'),
      _:q('url(#k)','M0 0H1600V1150H0')+dot(290,850,700,'url(#g)')+q('#6a4c80','M0 770C240 720 420 770 700 760S1300 640 1600 560V900H0','#3d3468','M0 840C300 790 640 850 900 810S1360 700 1600 610V900H0')+rep(40,i=>{const v=y(),x=640+960*v;return u(i%3?'f':'h',x,870-200*v*v+y()*30,.09+v*.1,y()*12-6,' opacity=".7"')})
      +q('#1f2048','M0 890C500 880 900 890 1160 850S1480 760 1600 720V900H0')+put('y1400 846 .62 4,x1590 800 .8 5,x1290 880 .6-4,y1190 896 .46 3,x1096 900 .36-4,x1010 902 .27 3,y1580 930 1.05 4,x1494 926 1.28-3,x1376 924 .8-6,y60 924 .5-5,x-6 930 .72 4,x130 920 .3 4')};
  },net('<path d="M0 100V10M0 100Q-60 60-44-20Q-34 40 0 100Q60 70 48 10Q34 50 0 100"/>'+rep(8,i=>star((i%2*2-1)*(17-2*i),10-i*11,5,16-i,.5,'')),132,'accent','33 38 .4,99 90 .4'));

  const fan=L=>each(L,([r,s])=>`<path d="M0 0C-30-28-26-78 0-108C26-78 30-28 0 0" ${T(0,0,s,r)}/>`);
  theme('lotus|Kashmir Lake|light|#e6f1f3|#a9cfd0|#0e2a2d|#a83f6c|#2f7467|plain|0|lotuslake|Lotus lake|Lotus flowers|lotusflower',(t,c,b,g)=>{
    const st=f=>`fill="url(#${f})" stroke="${hi(c,.4)}"`,far=g(.6),M='M0 560L150 440L250 500L420 330L560 470L700 410L860 540L1010 450L1120 500L1290 380L1420 470L1600 400V600H0',N='M0 540C200 500 380 560 620 570S1100 500 1300 520S1500 480 1600 490V600H0',pad=k=>q(k,'M14 6L58 31A112 34 0 1 1 86 22')+ln(hi(k,.3),1.6,'M-104 6L104 4M-84-18L0 2L24-30M-34-29L0 2L78-20M-66 24L0 2L-12 32');
  return{
    $:grad('e',c,hi(c,.5),hi(c,.85))+grad('f',hi(c,.12),hi(c,.7),'#fff8f2')+grad('k','#d5e6ea','#f8e6d6','#ffd9bd')+grad('w','#f3dccb','#b5d3cf',g(.5))+glow('g','#fff6e4',.95)+grad('m','#a9bccb','#d3bdc0'),a:pad(b),b:pad(far),n:q('url(#m)',M,'#b0cccb',N),
    o:G(st('e'),fan('-72 .95,72 .95,-46 1,46 1,-20 1.1,20 1.1'))+G(st('f'),fan('-88 .8,88 .8,-58 .9,58 .9,-30 .9,30 .9,0 1')),u:ln(far,6,'M0 0C6 40-4 80 0 130')+G(st('e'),fan('-14 .8,14 .8,0 .84')),
    _:q('url(#k)','M0 0H1600V600H0')+dot(960,520,420,'url(#g)')+'<use href="#n"/>'+q('url(#w)','M0 600H1600V900H0')+'<use href="#n" transform="matrix(1 0 0 -.45 0 870)" opacity=".3"/>'+G('fill="#fff8ec" opacity=".6"',each('960 626 130 3,1000 652 90 3,930 682 120 4,980 720 70 4,940 764 90 5',([x,y,r,h])=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}"/>`))
      +put('b1250 664 .3,b1120 690 .36,b1330 706 .42,b1190 734 .5,b820 764 .5,a620 800 .62,a470 838 .9,a150 880 1.5,a700 884 .8,a1540 850 1.2,a1380 884 .8,u408 690 .75-6,u34 640 1.05 4,o520 822 .62,o210 866 1.5,o1500 846 .9'),
  }},net(fan('-66 .8,66 .8,-34 .92,34 .92,0 1')+'<path d="M-90 18Q-45 6 0 18T90 18"/>',170,'accent','45 60 .34,130 145 .34'));

  theme('almond|Almond Blossom|light|#f7fbff|#d5e2f4|#3a2430|#cc4f80|#6e4838|plain|0|almondboughs|Almond boughs',(t,c,k)=>{
    const r=random(77),one=(a,m)=>G(`fill="${a}" stroke="${hi(c,.35)}"`,five('M0 0C-24-10-24-36-8-42C-4-43-2-39 0-37C2-39 4-43 8-42C24-36 24-10 0 0'))+dot(0,0,9,m)+G(`fill="${c}"`,five('M-1 0V-19H1L9-14V-16'))+G('fill="#e6a72e"',five('M-3-19a3 3 0 1 1 6 0a3 3 0 1 1-6 0')),
      B='-20 170 150 200 330 60 620 120 28 5,110 172 200 210 200 300 290 350 13 4,40 176 80 270 20 350 110 480 14 5,20 190 60 110 90 90 140 88 12 2,190 160 280 90 330 190 400 200 12 3,450 112 500 170 560 150 610 180 8 3';
  return{
    a:one('#ffffff',hi(c,.35)),b:one(hi(c,.72),hi(c,.1)),d:ln(k,3,'M0 0V-14')+dot(0,-22,9,hi(c,.3)),
    _:both(boughs(B,k)+each(B,(a,j)=>rep(a[9],i=>{const[x,y,d,o,s]=at(a,(i+1)/a[9]),z=i+1<a[9]?(i%2?20:-20):0;return u('d',x-18,y,.9,d+90-z*3)+u((i+j)%3?'a':'b',x-z*s,y+z*o,.66+r()*.36,r()*72)})),.9)+petals('250 560 10,90 640 77,520 830 278,1330 610 345,1450 720 52',c),
  }});

  const VINE='M0 12L-14 30L-40 34L-44 18L-66 14L-58-6L-82-22L-62-34L-66-58L-40-52L-28-66L-20-58L-22-84L-8-82L0-106L8-82L22-84L20-58L28-66L40-52L66-58L62-34L82-22L58-6L66 14L44 18L40 34L14 30Z';
  theme('vineyard|Vineyard|dark|#4b2350|#1f0f24|#fdf3ee|#f0bd8c|#73814a|plain|0|grapevine|Grape vine|Vine sprigs|vinesprig',(t,c,e)=>{
    const b=mix(e,t.bg2,.3),k='#1d0e1f',v='#76507f',L=f=>q(f,VINE)+ln(hi(f,.18),2,'M0 26V-88M56-40L0 6L-56-40M46 12L0 8L-46 12');
  return{
    $:grad('k','#2b1a42','#5a294f','#c06a4c')+halo('g','#ffb878',.8)+ball('h',mix(v,'#f0b0a0',.45),lo(v,.45)),l:L(b),m:L(lo(b,.32)),n:L(mix(b,c,.22)),
    b:ln(k,5,'M0-44V6')+G('fill="url(#h)"',[5,6,5,4,3,2,1].map((n,j)=>rep(n,i=>dot((i-(n-1)/2)*25,j*21+8,14.5))).join('')),c:ln(b,3,'M0 0C30 0 40 26 24 36C10 44-2 28 10 20C18 16 24 24 18 28'),
    _:q('url(#k)','M0 0H1600V1150H0')+dot(270,770,660,'url(#g)')+dot(270,712,60,'#ffdca6')+q('#8c4a5e','M0 750C200 690 360 720 560 750S1100 690 1600 700V900H0','#5a2f50','M0 800C300 740 700 800 1000 790S1400 750 1600 760V900H0')+ln('#7a4156',5,rep(13,i=>`M${620+i*34} 797Q${430+i*62} 830 ${i*150-300} 900`))+q('#2a1530','M900 900C1100 860 1350 850 1600 840V900H0')
      +q(k,'M0 86H1600V112H0M1470 100H1516L1524 900H1466M1380 112H1420L1480 190V240')+boughs('1500 900 1440 700 1560 420 1490 110 13,1500 120 1300 60 1100 150 820 100 11,-20 90 100 130 200 90 330 116 9',lo(k,.3))
      +put('m1440 130 .9 200,l1540 150 1 160,l1350 118 .8 190,m1260 128 .6 170,l1180 116 .6 200,m1050 120 .5 160,l940 112 .45 190,m1530 270 .8 100,l1470 330 .6 240,n1550 430 .75 120,m1490 560 .55 250,l1530 680 .6 90,m40 116 .8 170,l130 126 .7 200,n230 120 .5 160,m310 122 .4 190,b1408 214 1.05,b1286 176 .72,b1560 250 1,b1092 164 .5,b78 200 .8,b196 168 .5,l1420 150 .7 150,n1310 124 .55 210,n1574 200 .8 200,n66 140 .6 210,c1180 140 .9 30,c900 122 .8 40,c1450 420 .9 100'),
  }},net(`<path d="${VINE}M0 12C10 50-20 70-40 60C-60 48-40 24-28 40M0 12C20 40 50 50 90 40C110 34 104 16 92 22"/>`+each('60 66,82 66,71 84',([x,y])=>dot(x,y,10)),130,'accent','32 38 .3-20,97 92 .3 160'));

  theme('wheat|Wheat Field|light|#dff0fb|#f3d88e|#40280a|#a3650a|#2c72a6|plain|0|wheatfield|Wheat field',(t,a)=>{
    const c=mix(a,'#ffc94a',.55),d=lo(a,.08),r=random(5),I='M0 0C-13-6-18-24-9-40C4-30 9-12 0 0',s=([x,h,l,k])=>{const P=[x,910,x+l*.1,910-h/2,x+l*.3,910-h*.88,x+l,910-h],[X,Y,o]=at(P,1),[m,n,e]=at(P,.42);return ln(d,n1(5*k),`M${x} 910C`+z(...P.slice(2)))+G(T(m,n,k,e+40),q(d,'M0 0C40-26 90-20 130 24C90 0 40 0 0 0'))+u('y',X,Y,k,o+90)};
  return{
    $:glow('g','#fff3c0',.95),y:ln(d,1.5,rep(9,i=>`M-14 ${-40-i*15}l${i*2-30}-110m${58-i*2} 102l${30-i*2}-110`)+'M0-160V-280')+G(`stroke="${d}" stroke-width="1.8"`,rep(9,i=>G(T(5,15*i-128,1,32),q(c,I))+G(T(-5,15*i-120,1,-16),q(hi(c,.18),I)))),
    e:q(c,rep(9,i=>`M0 ${15*i-128}l-15-32 15 12 15-12z`))+ln(d,1.5,'M-14-150l-14-90M0-140V-260M14-150l14-90'),
    _:dot(1190,200,330,'url(#g)')+dot(1190,200,70,'#fffae0')+G('opacity=".38"',rep(26,i=>u('e',i*64+r()*14,856+r()*20-26*Math.abs(i/13-1),.46+r()*.12,r()*24-12)))+q(mix(t.bg2,c,.35),'M0 830C300 810 520 846 800 848S1300 810 1600 830V900H0')+both(each('4 430 24 .85,-30 320 36 .8,60 250 30 .75,160 180 50 .6,236 150 54 .5,316 110 54 .5,20 180 60 .7',s),.92,900),
  }});

  theme('poppies|Poppy Meadow|light|#fff3dd|#f5d3a4|#40231a|#ae2f22|#7c8440|plain|0|poppymeadow|Poppies in the grass',(t,c,b,g)=>{
    const r=random(11),h=k=>mix(c,'#f8875a',k),S=L=>each(L,([x,h,l,s,o],i)=>{const y=905-h;return ln(lo(b,.15),n1(4*s),`M${x} 905C${z(x,y+h*.55,x+l,y+h*.4,x+l,y)}`)+u(i%2?'o':'a',x+l,y,s,o)}),
      grass=(n,m,k)=>q(g(k),rep(n,i=>{const x=(i+r())*1600/n,l=r()*60-26,h=(m+150*(x/800-1)**2)*(.5+r()*.6);return `M${z(x,905)}q${z(3,-h*.6,l,-h)}q${z(5-l,h/2,10-l,h)}`}));
  return{
    $:grad('g',h(.55),h(.25),c)+glow('s','#fff9e2',.98)+grad('k','#fbe9d6','#ffe2ba','#ffc68a'),a:q(lo(c,.1),'M-44-10C-64-62-30-88 2-66C34-88 62-60 44-10','url(#g)','M0 12C-40 14-66-18-62-50C-44-52-16-42-2-18C12-42 46-54 63-48C66-16 40 14 0 12'),
    o:rep(4,i=>G(T(0,0,1,i*90+45),q(h(i%2?.4:.2),'M0 0C-52-10-58-62-24-66C-10-72 10-62 24-68C58-60 52-10 0 0')))+dot(0,0,13,lo(c,.4)),
    _:q('url(#k)',SKY)+dot(1120,690,620,'url(#s)')+dot(1130,694,60,'#fffbea')+q(g(.13),'M0 700C300 640 560 730 900 742S1380 690 1600 660V900H0',g(.26),'M0 770C500 730 900 850 1600 740V900H0')
      +q(g(.42),'M0 838C360 800 700 876 1000 868S1400 830 1600 822V900H0')
      +G('opacity=".5"',G(`transform="scale(1 .6)" fill="${h(.4)}"`,rep(50,i=>{const v=r();return dot((i%3?1130:420)+(r()+r()-1)*560,1288+v*90,n1(2+v*6))}))+S('470 124 10 .5 6,560 90-8 .4,1190 112-10 .42-6,1090 90 6 .3'))+grass(70,70,.55)+S('50 380 14 1.28 6,196 262 18 1.15,340 150 18 .85 10,64 196-6 .95 20,1560 300-12 1.2-8,1452 170-14 .9')+grass(56,46,.85),
  }});

  const WHEEL='M0 0C-38-22-46-78-12-96C26-92 32-40 0 0';
  theme('frangipani|Frangipani|dark|#09645d|#022a30|#f4fdf6|#ffe69a|#f08a6c|frangipaniflower|.12|frangipanibough|Frangipani boughs|Scattered flowers',(t,c)=>{
    const b=mix('#2f9a5a',t.bg2,.3),w='#fffdf4',y=mix(c,'#ffb61e',.75),L=(f,v)=>q(f,'M0 0C40-52 190-66 300 0C190 66 40 52 0 0',lo(f,.14),'M0 0C40 52 190 66 300 0')+ln(v,1.8,'M0 0H286'+rep(8,i=>`M${60+i*27}-25l-22 25l22 25`));
  return{
    $:ball('g',y,w,'gradientUnits="userSpaceOnUse" cx="0" cy="0" r="66"'),
    l:L(hi(b,.06),hi(b,.4)),m:L(lo(b,.22),hi(b,.12)),f:G('fill="url(#g)" stroke="#dca"',five(WHEEL)),
    h:boughs('-40-20 60 40 90 130 190 170 34,60 50 50 160 60 220 70 290 24,80 60 200 30 280 70 380 60 22',mix('#8a7a66',t.bg2,.35))+put('m180 150 1 62,m70 270 1 60,m370 60 1 30,m60 200 .8 128,l190 170 1 34,l66 280 1 92,l380 56 1 4,l70 270 .8 20,l360 40 .6-24,f196 82 .7 10,f104 300 .9 20,f44 236 .8 50,f38 350 .7 5,f232 196 1,f140 150 .9 40,f372 88 .9 30,f300 58 .6 60,f442 52 .6'),
    _:'<use href="#h" transform="translate(1600 75)scale(-1 1)"/><use href="#h" transform="translate(0 900)scale(1 -1)"/>',
  }},net(five(WHEEL),190,'accent','46 50 .3,142 90 .22 30,70 146 .24 50'));
}
