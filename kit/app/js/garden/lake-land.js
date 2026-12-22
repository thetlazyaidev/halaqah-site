// The painted land of the class garden (lake.js), in layers that part when one walks along: near things pass quickly, the far mountain hardly moves.
// Every layer lies on a net whose points know how much they move (MAPS.nets, from the true distances in the painting), so also within a layer the
// ground turns past as it does in life. The light of the hour, the air between us and the far hills, and the growing of something new are laid on here too.
// Plants lean and sway in the one wind and shake when they are tapped, and the waves run up the sand: alive = { t, wind, dir, lake, sea: how far the waves run up, shakes [[x, y, r, a]], bob [x, y, r, lean] }.
//   const l = createLand(); if (l) { l.nets(MAPS.nets); l.set([{ cv, x, y, w, h } ..], grow); l.draw({ w, h, cx, oy, U, cam, hue, wash, air, haze, grown, dark, silver, lamps }, from, to) -> canvas }
// dark: how far the night swallows the distance; silver: moonlight; lamps: up to six [x, y, how far it shines, how strong, r, g, b, share of what it lights].
// Where a browser cannot do it, createLand gives null and lake.js shows the land as one picture.
const VERT = `attribute vec3 a; uniform vec4 uBox, uAt; uniform vec3 uCam; varying vec2 v, P; varying float f;
void main() { f = a.z; P = a.xy; v = (a.xy - uBox.xy) / uBox.zw; vec2 p = vec2(uAt.x + (a.x - 800. - uCam.x * (1. - (1. - a.z) * uCam.z)) * uAt.z, uAt.y + a.y * uAt.z) / vec2(uAt.w, uCam.y); gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`;
const FRAG = `precision highp float; uniform sampler2D uNew, uOld, uSway, uShore; uniform vec4 uHue, uAir; uniform float uGrow; uniform vec2 uNight; uniform vec4 uLamp[6], uTone[6]; varying vec2 v, P; varying float f;
uniform vec4 uWind;      // the time, how strong the wind is, the way it blows, how high the waves run up the lake's shore (units)
uniform vec4 uMask;      // which colour of uSway tells how high the plants of this layer are; how high the waves of the sea run up
uniform vec2 uSpan;      // how many units this layer's picture covers
uniform vec4 uShake[4], uBob;      // a tree that was tapped: where, how far round it, how much; something that rocks: where, how large, how far it leans
float leafy = 0., puffs = 0., wi = 0., fine = 0., tiny = 0.;      // (how much of this spot is leaves, and how strongly the wind is in them just now)
vec2 moved() {
  vec2 o = vec2(0.), m = vec2((P.x + 200.) / 2000., P.y / 900.); float h = dot(texture2D(uSway, m).rgb, uMask.rgb) * 63.75, T = uWind.x;
  // ONE wind for the whole bay: a gust comes in on one side and runs across (lake.js windAt is the same sum, for the plants in front). Every tree leans the way it
  // blows, as far as the gust is strong just where it stands, and swings back a little; neighbours swing nearly together. No ripples within a tree.
  if (h > .4) { float bend = h * h / (h + 11.) / (1. + h * .012), x = P.x * uWind.z, g = .5 + .5 * sin(T * .75 - x * .0075 + P.y * .006 + .9 * sin(T * .17)), small = 1. - smoothstep(9., 25., h); g *= g * (.72 + .28 * sin(T * .23 + 1.)); leafy = smoothstep(.8, 4., h); puffs = g; wi = min(uWind.y, 2.2); fine = wi * (.45 + .55 * smoothstep(7., 24., h)); tiny = small; bend *= 1. + 2.4 * small;      // (far away a tree is a few dots high: it bows more, or nobody would see it)
    o.x = -uWind.z * bend * wi * (.02 + .17 * g + (.022 + .06 * g) * sin(T * 1.75 - x * .012 + .6 * sin(P.x * .045)));
    for (int i = 0; i < 4; i++) if (uShake[i].w > .004) { vec2 q = (P - uShake[i].xy) / uShake[i].z; float e = exp(-1.6 * dot(q, q)) * uShake[i].w; o.x += e * min(h * .2 + .2, 3.2) * (sin(T * 5.6 + P.y * .03) + .14 * sin(T * 10.5 + P.x * .3)); o.y += e * (.3 + min(bend, 20.) * .02) * sin(T * 9.5 + P.x * .4 + P.y * .3); } }
  if (uBob.z > 0.) { vec2 r = P - uBob.xy; float e = 1. - smoothstep(.55, 1., length(r / vec2(uBob.z, uBob.z * .6))); o += e * uBob.w * vec2(-r.y, r.x) + e * vec2(0., abs(uBob.w) * 5.); }
  return o;
}
// the water of a wave runs up the sand, stops, and slides back into the lake or the sea; the sand it has wetted stays dark
vec3 lapped(vec4 c) {
  vec4 s = texture2D(uShore, vec2((P.x + 200.) / 2000., P.y / 900.)); float d = s.r * 24.; if (d > 12. || c.a < .5 || (abs(P.x - 262.) < 54. && abs(P.y - 688.) < 21.)) return c.rgb; vec3 k = c.rgb / c.a; float l = dot(k, vec3(.3, .59, .11)), sand = smoothstep(.05, .14, k.r - k.b) * smoothstep(-.02, .03, k.r * 1.03 - k.g) * smoothstep(.58, .7, l) * (1. - s.g), T = uWind.x;
  float most = mix(uWind.w, uMask.w, s.g), w = fract(T * mix(.13, .17, s.g) + P.x * .0037 + .24 * sin(P.x * .021) + .13 * sin(P.x * .057 + 2.)), up = w < .32 ? smoothstep(0., .32, w) : 1. - smoothstep(.32, 1., w), run = most * (.12 + .88 * up) * (.8 + .2 * sin(P.x * .13));
  float wet = 1. - smoothstep(most * .75, most * 1.1, d), film = 1. - smoothstep(run - 1., run + .2, d), edge = exp(-(d - run) * (d - run) * .9) * (w < .32 ? 1. : 1. - .75 * w) * smoothstep(.0, .06, w);
  k *= 1. - .2 * wet * sand; k = mix(k, vec3(.56, .86, .88), .62 * film * sand); k = mix(k, vec3(1.), clamp(edge * .95, 0., 1.) * max(sand, .35 * s.g * smoothstep(.35, .5, l))); return k * c.a;
}void main() { if (v.x < 0. || v.y < 0. || v.x > 1. || v.y > 1.) discard; vec2 mv = moved(), at = v + mv / uSpan; vec4 c = texture2D(uNew, at); float tn = 0.;
  // the leaves: each trembles for itself, by its own colour, so that nothing like a wave shows; more while the gust is in the tree, and then they catch the light
  if (leafy > 0.) { float own = dot(c.rgb, vec3(9., 15., 6.)); tn = sin(uWind.x * 4.6 + own); at += leafy * fine * (.12 + .75 * puffs) * vec2(tn, .55 * sin(uWind.x * 3.7 + own * 1.7)) / uSpan; c = texture2D(uNew, at); }
  if (uGrow < 1.) c = mix(texture2D(uOld, at), c, uGrow); c.rgb *= 1. + leafy * min(wi, 1.6) * ((.2 + .28 * tiny) * (puffs - .3) + .07 * (.2 + puffs) * tn); if (uMask.w > 0.) c.rgb = lapped(c); vec3 raw = c.rgb; c.rgb = mix(c.rgb, uHue.rgb * c.a, uHue.a); float far = clamp((.96 - f) / .29, 0., 1.);
  // the night: what is far sinks into the dark, the moon silvers what is bright, and a lamp shows the true colours of what stands round it
  if (uNight.x > .004) { float b = dot(raw, vec3(.3, .59, .11)); c.rgb *= (1. - uNight.x * (.42 + .58 * far)) * mix(vec3(1.), vec3(.8, .95, 1.2), min(1., uNight.x * 2.)); c.rgb += uNight.y * vec3(.56, .7, 1.) * b * b * (.5 + .5 * far);
    for (int i = 0; i < 6; i++) { vec2 q = (P - uLamp[i].xy) / vec2(uLamp[i].z, uLamp[i].z * .6); float k = uLamp[i].w * exp(-2.4 * dot(q, q)) * smoothstep(.08, .03, abs(f - uTone[i].w)); c.rgb += mix(raw, vec3(b), .35) * uTone[i].rgb * k * (1.15 - .75 * b); } } c.rgb = mix(c.rgb, uAir.rgb * c.a, uAir.a * (.06 + .94 * pow(far, 1.3))); gl_FragColor = c; }`;
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function createLand() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 2; let gl = null; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true }); } catch (e) { /* none */ } if (!gl) return null;
  const part = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); try { gl.attachShader(pr, part(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, part(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); } catch (e) { console.warn('land', e); return null; }
  gl.useProgram(pr); const A = gl.getAttribLocation(pr, 'a'), u = {}, U = n => u[n] || (u[n] = gl.getUniformLocation(pr, n)); gl.enableVertexAttribArray(A); gl.uniform1i(U('uNew'), 0); gl.uniform1i(U('uOld'), 1); gl.uniform1i(U('uSway'), 2); gl.uniform1i(U('uShore'), 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const most = gl.getParameter(gl.MAX_TEXTURE_SIZE), net = []; let now = null, old = null, lost = false; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  const texture = (src, at, plain) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + (at || 0)); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !plain); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t; };
  const side = []; for (const i of [2, 3]) { const cv0 = document.createElement('canvas'); cv0.width = cv0.height = 1; const c = cv0.getContext('2d'); c.fillStyle = i === 2 ? '#000' : '#fff'; c.fillRect(0, 0, 1, 1); side[i] = texture(cv0, i, true); }      // (until they come: nothing sways, no shore)
  const drop = list => { if (list && !lost) for (const l of list) gl.deleteTexture(l.t); };
  return {
    most, lost: () => lost, ready: () => !!now && !lost, growing: () => !!old,
    nets(list) {
      list.forEach((n, k) => {
        const P = new Float32Array(n.w * n.h * 3), I = new Uint16Array((n.w - 1) * (n.h - 1) * 6); let q = 0; for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) { const i = y * n.w + x; P[i * 3] = (n.x + x) * 20 - 200; P[i * 3 + 1] = (n.y + y) * 10; P[i * 3 + 2] = 0.6 + (AB.indexOf(n.s[i * 2]) * 64 + AB.indexOf(n.s[i * 2 + 1])) / 4095 * 0.4; if (x < n.w - 1 && y < n.h - 1) { I.set([i, i + 1, i + n.w, i + 1, i + n.w + 1, i + n.w], q); q += 6; } }
        const a = gl.createBuffer(), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); net[k] = { a, b, n: I.length, P, of: n };
      });
    },
    // sway: how high the plants are (img/class/sway.webp); shore: how far the water is from every place of the land
    maps(sway, shore) { if (lost) return; for (const [i, s] of [[2, sway], [3, shore]]) if (s) { gl.deleteTexture(side[i]); side[i] = texture(s, i, true); } },
    // how much the picture moves at a place of a layer
    share(k, x, y) { const { P, of } = net[k], i = Math.max(0, Math.min(of.w - 1, Math.round((x + 200) / 20) - of.x)), j = Math.max(0, Math.min(of.h - 1, Math.round(y / 10) - of.y)); return P[(j * of.w + i) * 3 + 2]; },
    set(list, grow) { if (lost) return; drop(old); old = null; if (grow) old = now; else drop(now); now = list.map(l => ({ t: texture(l.cv), box: [l.x, l.y, l.w, l.h] })); },
    settle() { drop(old); old = null; },
    draw(o, from, to) {
      if (!now || lost) return null; if (cv.width !== o.w || cv.height !== o.h) { cv.width = o.w; cv.height = o.h; } gl.viewport(0, 0, o.w, o.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(U('uAt'), o.cx, o.oy, o.U, o.w); gl.uniform3f(U('uCam'), o.cam, o.h, o.deep || 1); gl.uniform4f(U('uHue'), o.hue[0] / 255, o.hue[1] / 255, o.hue[2] / 255, o.wash); gl.uniform4f(U('uAir'), o.air[0] / 255, o.air[1] / 255, o.air[2] / 255, o.haze); gl.uniform1f(U('uGrow'), old ? o.grown : 1); gl.uniform2f(U('uNight'), o.dark || 0, o.silver || 0);
      const a = o.alive || {}, S = new Float32Array(16); (a.shakes || []).slice(-4).forEach((s, i) => S.set(s, i * 4)); gl.uniform4fv(U('uShake[0]'), S); gl.uniform4f(U('uWind'), (a.t || 0) % 4000, a.wind || 0, a.dir || 1, a.lake || 0);
      if (o.dark > 0.004) { const A1 = new Float32Array(24), B1 = new Float32Array(24); for (let i = 0; i < 6; i++) { const l = (o.lamps || [])[i] || [0, 0, 1, 0, 0, 0, 0, 0]; A1.set(l.slice(0, 4), i * 4); B1.set(l.slice(4, 8), i * 4); } gl.uniform4fv(U('uLamp[0]'), A1); gl.uniform4fv(U('uTone[0]'), B1); }
      for (let k = from; k <= to; k++) { const l = now[k], m = net[k]; if (old) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, old[k].t); } gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, l.t); gl.uniform4f(U('uBox'), ...l.box); gl.uniform2f(U('uSpan'), l.box[2], l.box[3]); gl.uniform4f(U('uMask'), k === 1 ? 1 : 0, k === 2 ? 1 : 0, k === 3 ? 1 : 0, k ? a.sea || 0 : 0); const bob = k === 3 && a.bob; gl.uniform4f(U('uBob'), ...(bob || [0, 0, 0, 0])); gl.bindBuffer(gl.ARRAY_BUFFER, m.a); gl.vertexAttribPointer(A, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.b); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); }
      return cv;
    },
    destroy() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cv.width = cv.height = 1; },
  };
}