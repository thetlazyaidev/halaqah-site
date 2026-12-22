// The moving water of the class garden (lake.js). The painting says what the water looks like at every point (its own colour, and the land that
// is upside down in it); where it mirrors the sky the painting is open, and the true sky of the hour is laid in here. Then it moves: every point
// knows where on the lake it lies (the same camera as the painting), so near waves are large and slow and far ones fine. Painted by the graphics chip.
//   const w = createWater(); if (w) { w.picture(canvas, y0); w.map(img); w.cam(map.cam, HY); w.draw({...}) -> canvas }
// Where a browser cannot do it, createWater gives null and lake.js shows the water standing still.
const VERT = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
const FRAG = `precision highp float;
uniform float uDark; uniform sampler2D uPic, uSky, uMap, uN, uMirror, uShare, uCoast; uniform float uNear; uniform vec2 uSize;      // uCoast (blue): how far the near cliff is, which passes as fast as uNear says
 uniform vec4 uView; // left, top (units), units to a point, T
uniform vec3 uAt, uF, uR, uV, uHue, uSunC, uMoonC; uniform vec4 uCam; // foc, level, HY, first row of the picture
uniform vec4 uLight; // how much it is washed, night, the sun's x, the moon's x
uniform vec4 uMore;  // sun, moon, shimmer, movement
uniform vec4 uRing[4], uAct[2];      // rings on the lake; what a finger does to the sea: where, how long ago, how much of the great wave is left
uniform vec2 uWalk;   // how far one has walked along; 1: near water passes faster than far water (0: all the same)
uniform vec3 uSea;    // how far near and far part when one walks (1 = as painted), how high the sea goes, how much foam it carries
uniform vec4 uAir;    // the colour and the thickness of the air over the far water (fog, rain, dust)
float share(float z) { return mix(1., .6 + .4 * sqrt(112. / max(z, 112.)), uWalk.y); }   // (as in class-brush.html)
float fall(float a, float b, float x) { return 1. - smoothstep(a, b, x); }
float go(float s) { return 1. - (1. - s) * uSea.x; }
float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 13.7); }
void main() {
  float X0 = uView.x + gl_FragCoord.x * uView.z, Y = uView.y + (uSize.y - gl_FragCoord.y) * uView.z, T = uView.w, HY = uCam.z, night = uLight.y, day = 1. - night;
  float YY = max(Y, HY + .7), dy = min(uF.y * uCam.x + uV.y * ((450. - YY) / 900.), -.0004), kL = (uCam.y - uAt.y) / dy, kS = min(-uAt.y / dy, 9000.), X = X0 + uWalk.x * go(share(kL * uCam.x));
  vec4 m = texture2D(uMap, vec2((X + 200.) / 2000., Y / 900.)); float XS = X, X2 = X, own = 1.; if (m.b < .5 || m.g > .5) { X2 = X0 + uWalk.x * go(share(kS * uCam.x)); vec4 m2 = texture2D(uMap, vec2((X2 + 200.) / 2000., Y / 900.)); if (m2.g > .9 && texture2D(uMap, vec2((X2 + 210.) / 2000., Y / 900.)).g > .9) { m = m2; X = X2; } else own = 0.; XS = X2; } float sea = step(.5, m.g), shore = sea > .5 && own < .5 ? 80. : m.r * 80.; if (sea > .5) shore = min(shore, texture2D(uCoast, vec2((X0 + uWalk.x * go(uNear) + 200.) / 2000., Y / 900.)).b * 80.); if (sea < .5) XS = X; else if (own < .5) { X = X2; for (int i = 0; i < 9; i++) if (texture2D(uMap, vec2((X + 200.) / 2000., Y / 900.)).g < .9) X -= 36.; X -= 40.; }
  float hid = 0.; if (sea < .5 && m.r < .012) hid = step(texture2D(uMap, vec2((X + 214.) / 2000., Y / 900.)).r + texture2D(uMap, vec2((X + 186.) / 2000., Y / 900.)).r + texture2D(uMap, vec2((X + 200.) / 2000., (Y + 9.) / 900.)).r + texture2D(uMap, vec2((X + 200.) / 2000., (Y - 7.) / 900.)).r, .02);      // (ground that only shows where two hills have parted)
      // (own 0: a place the painting hid behind the land; the sea goes on there, its waves too)
  vec3 d = uF * uCam.x + uR * ((XS - 800.) / 900.) + uV * ((450. - YY) / 900.); float k = sea > .5 ? kS : kL; vec2 w = uAt.xz + d.xz * k; float far = k * length(d);
  // the slope of the water: slow swell, then smaller waves over it; what is too fine for this distance is already even in the small pictures of the noise
  vec2 g = (texture2D(uN, w / 150. + T * vec2(.006, .004)).rg - .5) * .9 + (texture2D(uN, w.yx / 57. + T * vec2(-.011, .009)).gr - .5) * .7 + (texture2D(uN, w / 19. + T * vec2(.02, -.026)).rg - .5) * .5 + (texture2D(uN, w.yx / 6.5 + T * vec2(-.05, .04)).gr - .5) * .3;
  float calmFar = fall(900., 3200., far); g *= calmFar;
  float near = clamp(170. / far, .09, 1.), lit = 0.;
  for (int i = 0; i < 4; i++) { vec4 r = uRing[i]; if (r.w <= 0.) continue; vec2 q = w - r.xy; float l = length(q), e = l - r.z, b = exp(-e * e * .22) * r.w; g -= q / (l + .5) * e * b * .34; lit += b * .2; }      // (one ring, that opens)
  // the open sea: long swells roll in from far out, steep in front and gentle behind, and break into foam where the bed rises to the rocks
  float face = 0., crest = 0., foam = 0., gusts = 1.;
  if (sea > .5) { float wob = texture2D(uN, w / 420. + T * .0012).b * 6. + texture2D(uN, w / 150.).b * 2.4, hi = uSea.y;
    for (int i = 0; i < 5; i++) { float L = i == 0 ? 58. : i == 1 ? 33. : i == 2 ? 17. : i == 3 ? 118. : 215., a = i == 0 ? 1. : i == 1 ? .62 : i == 2 ? .4 : 1.15 * smoothstep(L * 3., L * 8., far), see = fall(L * 7., L * 30., far) * fall(2600., 5200., far); vec2 dir = i == 0 ? vec2(-.34, .94) : i == 1 ? vec2(.12, .99) : i == 2 ? vec2(-.62, .78) : i == 3 ? vec2(-.22, .975) : vec2(-.4, .917);      // (the two longest are the swell far out, up to the edge of the world)
     
      float q = dot(w, dir) / L * 6.283 + T * sqrt(61.6 / L) * (i < 3 ? .95 : 1.5) + wob * (i == 1 ? .8 : i < 3 ? 1. : .45), s1 = sin(q + .42 * cos(q)); face += cos(q + .42 * cos(q)) * a * see; crest += pow(.5 + .5 * s1, 4.) * a * see; }
    float paw = smoothstep(.42, .72, texture2D(uN, w / 520. - T * vec2(.0075, .0052)).b * .62 + texture2D(uN, w.yx / 210. + T * vec2(-.009, .0066)).b * .38) * fall(2400., 5000., far);      // gusts run over the open water: a darker, ruffled patch that wanders, its waves steeper
    face *= .78 + .5 * paw; crest *= .74 + .5 * paw; gusts = 1. - .17 * paw; face *= hi; crest *= hi; g.y += face * .16; float lace = mix(texture2D(uN, w / 9. + T * vec2(.012, -.01)).b, texture2D(uN, w / 34. + T * vec2(.008, -.006)).b, smoothstep(180., 460., far)), lace2 = texture2D(uN, w.yx / 23. - T * vec2(.006, .004)).b;
    for (int i = 0; i < 2; i++) { vec4 A = uAct[i]; if (A.w < .01) continue; float big = clamp(length(A.xy - uAt.xz) / 330., 1., 3.4); vec2 q = (w - A.xy) / big; float a = A.z;
      { vec2 to = vec2(.34, -.94); float e = dot(q, to) - a * 17., c2 = dot(q, vec2(.94, .34)) / (30. + 9. * a), en = A.w * exp(-c2 * c2) * smoothstep(0., 1.2, a) * fall(4.6, 6.5, a); e += 5. * c2 * c2; float ri = exp(-e * e / (e > 0. ? 14. : 90.)); crest += 2.2 * ri * en; face += en * 3.2 * (exp(-(e - 4.) * (e - 4.) / 22.) - .5 * exp(-(e + 9.) * (e + 9.) / 60.)); foam += en * (exp(-(e - 2.) * (e - 2.) / 7.) * (.5 + .7 * lace) + .5 * smoothstep(.45, .62, lace) * exp(e * .09) * step(e, 0.)) * smoothstep(.8, 2.2, a); } }
    foam += smoothstep(.98, 1.6, crest + .55 * lace2) * smoothstep(.4, .66, lace) * uSea.z * fall(500., 2200., far);
    { float sc = far < 950. ? 1. : 2.6; vec2 c1 = vec2(dot(w, vec2(.94, .34)) / 62., dot(w, vec2(-.34, .94)) / 24.) / sc + vec2(0., T * .31), ci = floor(c1), cf = fract(c1) - .5; float r5 = h1(ci), ph = fract(T * (.11 + .07 * r5) + r5 * 9.), w5 = cf.y + .12 * sin(cf.x * 7. + r5 * 30.) + .5 * cf.x * cf.x; foam += step(r5, .3 + .5 * paw + .16 * hi) * smoothstep(0., .12, ph) * fall(.12, .62, ph) * exp(-w5 * w5 * mix(150., 46., ph)) * fall(.1 + .28 * r5, .24 + .28 * r5, abs(cf.x)) * (.5 + .7 * smoothstep(.36, .6, lace)) * smoothstep(120., 420., far) * smoothstep(0., 160., abs(far - 950.)) * fall(1900., 4200., far); }      // white horses: a crest breaks here and there, runs a little way with its wave and melts
    float patch1 = texture2D(uN, w / 88. + T * vec2(.003, .002)).b, run = shore + 13. * (lace2 - .5) + 16. * (patch1 - .5) + 3. * (lace - .5), br = fract(run / 22. + T / 6.8), up = fall(8., 46., shore) * (.5 + .5 * hi) * fall(900., 2400., far);
    float nigh = fall(4., 40., shore); foam += up * smoothstep(.26, .52, patch1 + .22 * nigh) * (smoothstep(0., .04, br) * exp(-br * mix(9., 4.2, nigh)) * (.6 + .9 * smoothstep(.34, .6, lace)) + .55 * exp(-br * 2.1) * smoothstep(.5, .68, lace) * nigh); face += up * 1.3 * (exp(-br * 9.) - .7 * exp(-(1. - br) * 7.));
    float wash = 2.2 + 3.4 * hi * (.5 + .5 * sin(T * .92 + w.x * .045 + 3. * patch1)); foam += fall(wash * .35, wash + 2., shore) * (.4 + .75 * smoothstep(.36, .6, lace)); foam *= fall(1100., 3000., far); }
  vec2 off = vec2(g.x * 7., g.y * 3.) * near * uMore.w, p = vec2(X, Y) + off;
  vec4 c = texture2D(uPic, vec2((p.x + 200.) / 2000., (max(p.y, uCam.w + 1.) - uCam.w) / (900. - uCam.w)));
  // what stands round the lake, upside down in it: it goes along with the thing it mirrors (uShare says how much that moves), so that it stays right under it
  float XM = X0 + uWalk.x * go(mix(1., .74, uWalk.y)); if (uWalk.y > .5) for (int i = 0; i < 3; i++) XM = X0 + uWalk.x * go(.6 + .4 * texture2D(uShare, vec2(((XM + 200.) / 20. + .5) / 101., ((Y - 500.) / 10. + .5) / 41.)).r);
  vec4 mi = sea > .5 ? vec4(0.) : texture2D(uMirror, vec2((XM + off.x + 200.) / 2000., (max(p.y, uCam.w + 1.) - uCam.w) / (900. - uCam.w))); mi.rgb *= 1. - uDark * .75; c += mi * (1. - c.a); c.rgb = mix(c.rgb, uHue * c.a, uLight.x);
  vec2 s = vec2((gl_FragCoord.x + g.x * 16. * near / uView.z * uMore.w) / uSize.x, clamp((2. * HY - Y - g.y * 22. * near * uMore.w) / HY, .004, .996)); vec3 sky = texture2D(uSky, s).rgb; c.rgb += sky * (1. - c.a);
  float e = Y - HY + 34., f = clamp((Y - HY) / 366., 0., 1.), U0 = (X - 800.) / e, lv = log(e);
  // light on the backs of the waves, the colour of the sky; a web of light that wanders over the bed where it is shallow
  float back = smoothstep(.05, .42, g.y) * (.35 + .65 * near); c.rgb += sky * back * .1 + lit * mix(vec3(1.), vec3(.5, .6, .9), night);
  if (sea < .5 && shore < 34. && far < 460.) { float a = texture2D(uN, w / 17. + T * vec2(.016, .012)).b, b = texture2D(uN, w.yx / 13. + T * vec2(-.014, .017)).b, q = 1. - min(abs(2. * a - 1.), abs(2. * b - 1.)) * 1.; c.rgb += vec3(1., 1., .86) * pow(clamp(q, 0., 1.), 22.) * .16 * day * (1. - smoothstep(6., 34., shore)) * (1. - smoothstep(200., 460., far)); }
  if (sea < .5 && shore < 20. && m.b > .9) { float wo = texture2D(uN, w / 46.).b, br = fract(shore / 8.5 + T / 7.5 + 1.6 * wo), l2 = texture2D(uN, w / 7. + T * vec2(.01, -.008)).b; c.rgb = mix(c.rgb, mix(vec3(1.), uHue, uLight.x * .9), smoothstep(0., .07, br) * exp(-br * 8.) * fall(3., 19., shore) * (.16 + .5 * smoothstep(.42, .62, l2)) * clamp(700. / far, 0., 1.)); }      // (small waves come in to the shore of the lake)
  if (sea < .5 && shore < 6. && m.b > .9) { float at = 1.5 + .9 * sin(T * .55 + 7. * texture2D(uN, w / 60.).b), q = 1. - abs(shore - at) / (.28 + far * .0013); c.rgb = mix(c.rgb, mix(vec3(1.), uHue, uLight.x * .9), clamp(q, 0., 1.) * .42 * clamp(500. / far, 0., 1.)); }
  if (sea > .5) { c.rgb *= (1. + clamp(face, -1.8, 1.8) * .25) * gusts; c.rgb += mix(vec3(.03, .17, .17), uHue * .5, uLight.x) * crest * .42 * near * 2.; c.rgb = mix(c.rgb, mix(mix(vec3(.97, 1., 1.), uHue, uLight.x * .8), vec3(.70, .80, 1.), .62 * night * uMore.y), clamp(foam, 0., .92)); }
  c.rgb = mix(c.rgb, mix(vec3(.31, .37, .22), uHue * .34, uLight.x) * (.8 + .4 * texture2D(uN, w / 12.).b), hid);
  // the road of the sun and of the moon: small sparks that come and go
  vec2 ce = vec2(U0 * 46., lv * 44.), id = floor(ce), in1 = fract(ce) - .5; float r1 = h1(id), r2 = h1(id + 37.), r3 = h1(id + 91.); vec2 o = in1 - vec2(r1 - .5, r2 - .5) * .7; float tw = pow(max(0., sin(T * (.7 + 1.5 * r3) * uMore.w + r1 * 40.)), 9.), sp = exp(-dot(o * o, vec2(26., 170.))) + .7 * exp(-abs(o.x) * 26. - abs(o.y) * 9.) + .7 * exp(-abs(o.x) * 4.4 - abs(o.y) * 60.);
  c.rgb *= 1. - uDark * .62;
  float wS = (X0 - uLight.z) / (26. + 200. * f), wM = (X0 - uLight.w) / (22. + 130. * f), roadS = exp(-wS * wS), roadM = exp(-wM * wM);
  float keep = step(r2, .05 + .57 * roadS + .2 * sea); c.rgb += uSunC * uMore.x * tw * sp * keep * (.08 + .97 * roadS) * smoothstep(0., .06, f); c.rgb += uMoonC * uMore.y * (tw * sp * step(r2, .7) * 1.1 + back * .5) * roadM * smoothstep(0., .04, f);
  c.rgb += uSunC * uMore.x * roadS * back * .16;
  // the sea that shimmers at night
  if (uMore.z > 0.) { vec3 A = texture2D(uN, w / 118. + T * vec2(.005, -.004)).rgb, B = texture2D(uN, w / 41. + g * .05 + T * vec2(-.009, .007)).rgb, C = texture2D(uN, w.yx / 15. + g * .08 + T * vec2(.012, .01)).rgb; float cover = smoothstep(.34, .74, A.b), v1 = pow(1. - abs(2. * B.b - 1.), 7.), v2 = pow(1. - abs(2. * C.b - 1.), 6.), edge = sea > .5 ? .55 : 1. - .5 * smoothstep(0., 40., shore), dot1 = tw * exp(-dot(o * o, vec2(90., 260.))) * step(r3, .55);
    c.rgb += mix(vec3(.08, .52, .95), vec3(.22, .98, .80), smoothstep(.25, .75, B.r)) * (cover * (.07 + .34 * v1 + .22 * v2 * near) + dot1 * 1.1 * (.35 + .65 * cover)) * edge * calmFar * uMore.z * (.03 + .97 * night) * clamp(.35 + near, 0., 1.); }
  c.rgb = mix(c.rgb, uAir.rgb, uAir.a * (.05 + .95 * pow(clamp((.96 - share(k * uCam.x)) / .29, 0., 1.), 1.3)));
  gl_FragColor = vec4(c.rgb, 1.);
}`;

// Even noise that goes on at its edges: its slope (red, green) and its height (blue)
function noise() {
  const N = 256, H = new Float32Array(N * N), hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (const [cells, a] of [[8, 0.5], [16, 0.3], [32, 0.2]]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * cells, v = y / N * cells, i = u | 0, j = v | 0; let p = u - i, q = v - j; p = p * p * p * (p * (p * 6 - 15) + 10); q = q * q * q * (q * (q * 6 - 15) + 10); const g = (m, n) => hash(m % cells, n % cells, cells), t = g(i, j) + (g(i + 1, j) - g(i, j)) * p, b = g(i, j + 1) + (g(i + 1, j + 1) - g(i, j + 1)) * p; H[y * N + x] += a * (t + (b - t) * q); }
  const D = new Uint8Array(N * N * 4), at = (x, y) => H[(y & 255) * N + (x & 255)], c = v => Math.max(0, Math.min(255, 128 + v * 1500)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; D[i] = c(at(x + 1, y) - at(x - 1, y)); D[i + 1] = c(at(x, y + 1) - at(x, y - 1)); D[i + 2] = Math.max(0, Math.min(255, 128 + (H[y * N + x] - 0.5) * 420)); D[i + 3] = 255; }
  return D;
}

export function createWater() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 2; let gl = null; try { gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }); } catch (e) { /* none */ } if (!gl) return null;
  const P = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!P || P.precision < 20) return null;
  const part = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let pr; try { pr = gl.createProgram(); gl.attachShader(pr, part(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, part(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); } catch (e) { console.warn('water', e); return null; }
  gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u = {}, U = n => u[n] || (u[n] = gl.getUniformLocation(pr, n)), tex = [0, 1, 2, 3, 4, 5, 6].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, i === 3 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, i === 3 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i === 3 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; });
  gl.uniform1i(U('uPic'), 0); gl.uniform1i(U('uSky'), 1); gl.uniform1i(U('uMap'), 2); gl.uniform1i(U('uN'), 3); gl.uniform1i(U('uMirror'), 4); gl.uniform1i(U('uShare'), 5); gl.uniform1i(U('uCoast'), 6); gl.activeTexture(gl.TEXTURE3);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise()); gl.generateMipmap(gl.TEXTURE_2D);
  const most = gl.getParameter(gl.MAX_TEXTURE_SIZE), put = (i, src, pre) => { gl.activeTexture(gl.TEXTURE0 + i); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
  let HY = 534, pic = false, map = false, lost = false; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  return {
    most, last: () => cv, ready: () => pic && map && !lost, lost: () => lost,
    picture(src, mirror, y0) { if (lost) return; put(0, src, true); put(4, mirror, true); gl.uniform4f(U('uCam'), this.foc, this.level, HY, y0); pic = true; },
    // how much what is mirrored moves (MAPS.nets[4], 101 x 41 places from the row 500 down)
    shares(n) { const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', D = new Uint8Array(101 * 41 * 4); for (let i = 0; i < 101 * 41; i++) { D[i * 4] = (AB.indexOf(n.s[i * 2]) * 64 + AB.indexOf(n.s[i * 2 + 1])) / 4095 * 255; D[i * 4 + 3] = 255; } gl.activeTexture(gl.TEXTURE5); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 101, 41, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); },
    coast(img, f) { if (lost) return; put(6, img, false); gl.uniform1f(U('uNear'), f); },
    map(img) { if (lost) return; put(2, img, false); map = true; },
    cam(c, hy) { HY = hy; this.foc = c.foc; this.level = c.level; for (const [n, v] of [['uAt', c.at], ['uF', c.F], ['uR', c.rt], ['uV', c.up]]) gl.uniform3f(U(n), v[0], v[1], v[2]); },
    // o: w, h (points), left, top (units at the upper left corner), walk (how far one has gone along), air, haze, per (units to a point), t, hue, wash, night, sky (canvas), sun and moon { x, a, col }, shimmer, calm, rings [[x, z, r, a]]
    draw(o) {
      if (!pic || !map || lost) return null; const w = Math.max(2, Math.round(o.w)), h = Math.max(2, Math.round(o.h)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); if (o.fresh !== false) put(1, o.sky, false);
      gl.uniform2f(U('uSize'), w, h); gl.uniform4f(U('uView'), o.left, o.top, o.per, o.t % 4000); gl.uniform2f(U('uWalk'), o.walk, o.flat ? 0 : 1); gl.uniform1f(U('uDark'), o.dark || 0); gl.uniform3f(U('uSea'), o.flat ? 1 : o.deep || 1, o.swell == null ? 0.6 : o.swell, o.foam || 0); gl.uniform4f(U('uAir'), o.air[0] / 255, o.air[1] / 255, o.air[2] / 255, o.haze); gl.uniform3f(U('uHue'), o.hue[0] / 255, o.hue[1] / 255, o.hue[2] / 255); gl.uniform4f(U('uLight'), o.wash, o.night, o.sun.x, o.moon.x); gl.uniform4f(U('uMore'), o.sun.a, o.moon.a, o.shimmer, o.calm ? 0.35 : Math.min(2.4, o.move || 1));
      gl.uniform3f(U('uSunC'), o.sun.col[0] / 255, o.sun.col[1] / 255, o.sun.col[2] / 255); gl.uniform3f(U('uMoonC'), o.moon.col[0] / 255, o.moon.col[1] / 255, o.moon.col[2] / 255); const R = new Float32Array(16); (o.rings || []).slice(-4).forEach((r, i) => R.set(r, i * 4)); gl.uniform4fv(U('uRing[0]'), R); const A = new Float32Array(8); (o.acts || []).slice(-2).forEach((r, i) => A.set(r, i * 4)); gl.uniform4fv(U('uAct[0]'), A);
      gl.drawArrays(gl.TRIANGLES, 0, 3); return cv;
    },
    destroy() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cv.width = cv.height = 1; for (const t of tex) void t; },
  };
}
