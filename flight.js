/* The opening: fifteen seconds over Toronto, ending exactly where the skyline picture begins.
   The city is real geometry drawn small and grey; main.js prints it in dots like every other place.
   Units are metres, x east, y north, z up. */
window.flight = async (gl, night) => {
  const TOWER = [-520, 1990], DOME = [-660, 1900], STREET = -60, NORTH = 3760, SOUTH = 2800;
  const boxes = await (await fetch("assets/places/city.json")).json();
  const LENGTH = 15;

  /* ---------- Where the drone goes ---------- */
  // time, position, what it looks at, bank, lens (picture heights), lens shift
  const path = [
    [0, [400, 6500, 500], [170, 5700, 90], 0, 0.66],
    [1.1, [270, 5830, 215], [60, 5130, 40], 0.22, 0.62],
    [2.1, [40, 5230, 78], [-120, 4600, 30], 0.3, 0.55],
    [3.0, [-125, 4680, 56], [-95, 4080, 30], -0.24, 0.52],
    [3.8, [-88, 4190, 54], [-60, 3640, 32], -0.2, 0.5],
    [4.6, [-58, 3750, 36], [-60, 3260, 33], 0.04, 0.47],
    [5.4, [-55, 3370, 20], [-61, 2920, 34], 0.14, 0.45],
    [6.2, [-63, 3010, 36], [-66, 2570, 62], -0.12, 0.45],
    [7.0, [-84, 2630, 92], [-190, 2200, 130], 0.1, 0.48],
  ];
  // Round the tower one and a quarter times, climbing
  for (let i = 0; i <= 9; i++) {
    const t = 8.05 + i * 0.405, a = 0.12 - i * (Math.PI / 4 + 0.0133), r = 300 - 70 * Math.sin(Math.PI * i / 9);
    path.push([t, [TOWER[0] + r * Math.cos(a), TOWER[1] + r * Math.sin(a), 200 + i * 19], [TOWER[0], TOWER[1], 210 + i * 15], 0.3, 0.52]);
  }
  const tall = () => innerWidth < innerHeight;
  const end = tall() ? [[-60, -60, 16], [-60, 2000, 16], 0, 0.8, 0.43] : [[0, -60, 16], [0, 2000, 16], 0, 2.05, 0.22];
  path.push([12.6, [-345, 1130, 225], [tall() ? -400 : -150, 2000, 150], -0.05, 0.72, 0.05], [LENGTH - 0.4, ...end], [LENGTH, ...end]);

  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const flat = path.map(([t, p, q, roll, f, shift = 0]) => [t, ...p, ...q, roll, Math.log(f), shift]);
  const rough = (t) => {
    if (t < 0) { const a = rough(0), b = rough(0.1); return a.map((v, n) => v + (b[n] - v) * t * 10); } // before the start: straight back
    t = Math.min(LENGTH, t);
    let i = flat.findIndex((k) => k[0] > t); if (i < 0) i = flat.length - 1;
    const b = flat[i], a = flat[i - 1], z = flat[i - 2], c = flat[i + 1], d = b[0] - a[0], u = (t - a[0]) / d;
    const v = a.map((_, n) => {
      const ma = b === flat.at(-1) ? 0 : z ? (b[n] - z[n]) / (b[0] - z[0]) : (b[n] - a[n]) / d, mb = c ? (c === flat.at(-1) ? 0 : (c[n] - a[n]) / (c[0] - a[0])) : 0;
      return (2 * u ** 3 - 3 * u * u + 1) * a[n] + (u ** 3 - 2 * u * u + u) * d * ma + (3 * u * u - 2 * u ** 3) * b[n] + (u ** 3 - u * u) * d * mb;
    });
    return v.slice(1);
  };
  // The keys only sketch the route. Averaging it over the moments around each one rounds off every change of
  // speed, turn and tilt; the averaging fades out at the end, so the last view is met exactly
  const RATE = 60, track = Array.from({ length: LENGTH * RATE + 1 }, (_, i) => {
    const t = i / RATE, wide = 0.42 * (1 - smooth(12.8, 14.6, t)), sum = Array(9).fill(0);
    let all = 0;
    for (let k = -12; k <= 12; k++) {
      const share = Math.exp(-((k / 5) ** 2) / 2), v = rough(t + k / 5 * wide);
      all += share; v.forEach((x, n) => { sum[n] += x * share; });
    }
    return sum.map((x) => x / all);
  });
  const camera = (t) => {
    const at = Math.min(LENGTH, Math.max(0, t)) * RATE, i = Math.min(track.length - 2, Math.floor(at)), u = at - i;
    const v = track[i].map((x, n) => x + (track[i + 1][n] - x) * u);
    return { pos: v.slice(0, 3), look: v.slice(3, 6), roll: v[6], f: Math.exp(v[7]), shift: v[8] };
  };
  // When the drone gets to a given street, so blocks can land just ahead of it
  const arrive = (y) => { let a = 0, b = 8; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; camera(m).pos[1] > y ? a = m : b = m; } return a; };

  /* ---------- What the city is made of ---------- */
  let seed = 11;
  const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Each piece: centre x, y, base z, material | width, depth, height, seed | start, way in, time it takes, when it leaves
  const GROW = 0, DROP = 1, FLY = 2, DRIVE = 3, SHOOT = 4;
  const cubes = [], gables = [];
  const add = (list, x, y, z, m, w, d, h, t, how, take, gone = 99) => list.push(x, y, z, m, w, d, h, rnd(), t, how, take, gone);
  const ROOF = 8, WHITE = 11, CAR = 12, BRICK = 14;

  // Houses and walk-ups on a grid of streets, springing up under the drone
  for (let by = 2600; by < 6500; by += 130) for (let bx = -13; bx < 13; bx++) {
    if (by < 3900 && (bx === 0 || bx === -1)) continue; // kept clear for the big street
    const x0 = STREET + bx * 90 + 16, w0 = 58, near = Math.abs(x0 + 29 - camera(arrive(by)).pos[0]);
    if (near > 700) continue;
    const t = arrive(by) - 1.5 + near / 900;
    if (rnd() < 0.13) { // the odd apartment block
      const h = rnd(34, 62), m = Math.floor(rnd(0, 8)), n = Math.ceil(h / 14), w = rnd(24, 40), y = by + rnd(40, 80);
      for (let k = 0; k < n; k++) add(cubes, x0 + 29, y, k * h / n, m, w, 22, h / n, t + k * 0.07, DROP, 0.5);
      add(cubes, x0 + 26, y + 2, h, ROOF, 9, 7, 4, t + 0.6, DROP, 0.4);
      continue;
    }
    for (const side of [0, 1]) for (let y = by + 8; y < by + 112;) {
      const d = rnd(9, 19), w = rnd(15, 24), h = rnd() < 0.2 ? rnd(12, 20) : rnd(6, 10), x = side ? x0 + w0 - w / 2 : x0 + w / 2, at = t + rnd(-0.25, 0.25), m = BRICK + Math.floor(rnd(0, 3));
      add(cubes, x, y + d / 2, 0, m, w, d - 0.8, h, at, GROW, 0.55);
      if (h < 10.5 && rnd() < 0.72) add(gables, x, y + d / 2, h, ROOF + 5, w + 1, d - 0.4, rnd(3, 5), at + 0.18, GROW, 0.5);
      else for (let k = 0; k < 2; k++) add(cubes, x + rnd(-w / 4, w / 4), y + d * rnd(0.3, 0.7), h, ROOF, rnd(2, 5), rnd(2, 4), rnd(1.4, 3), at + 0.3, DROP, 0.4);
      y += d;
    }
  }
  // The street that builds itself: both walls arrive block by block
  for (const side of [-1, 1]) for (let y = NORTH, m = 0, rows = 9; y > SOUTH; y -= 16) {
    if (rnd() < 0.36 || y === NORTH) { m = Math.floor(rnd(0, 8)); rows = Math.floor(rnd(6, 15)); }
    const t = arrive(y) - 0.62 - 0.5 * smooth(3300, NORTH, y);
    for (let k = 0; k < rows; k++) add(cubes, STREET + side * (29 + (k > rows - 3 ? 2.5 : 0)), y, k * 11, m, 24, 16, 11, t + k * 0.022 + rnd(-0.2, 0.06), FLY, rnd(0.5, 0.8), 9);
    if (rnd() < 0.4) add(cubes, STREET + side * 32, y, rows * 11, ROOF, 9, 9, rnd(4, 9), t + 0.35, DROP, 0.4, 9);
  }
  for (let i = 0; i < 90; i++) { // traffic
    const lane = Math.floor(rnd(0, 4)), y = rnd(SOUTH - 100, 4900), x = STREET + [-11, -7, 7, 11][lane], t = arrive(Math.min(y, 6400)) - 1.6;
    add(cubes, x, y, 0.3, CAR, 1.9, 4.6, 0.9, t, DRIVE, lane < 2 ? -14 : 14, 9); add(cubes, x, y - 0.2, 1.2, 10, 1.7, 2.5, 0.6, t, DRIVE, lane < 2 ? -14 : 14, 9);
  }
  // Downtown, box for box as in the picture, stacked in slabs
  for (const [m, x, y, z, w, d, h] of boxes) {
    const shore = y < 1845, n = m === ROOF ? 1 : Math.max(1, Math.round(h / 34)), far = Math.hypot(x - TOWER[0], y - TOWER[1]);
    const t = shore ? rnd(10.9, 12.6) : 5.2 + Math.min(far, 1500) / 800 + rnd(0, 1.3);
    for (let k = 0; k < n; k++) add(cubes, x + w / 2, y + d / 2, z + k * h / n, m, w, d, h / n, t + (z / 90 + k) * 0.11 + (m === ROOF ? 0.4 : 0), shore ? SHOOT : rnd() < 0.5 ? FLY : DROP, rnd(0.6, 0.9));
  }

  /* ---------- Turned shapes: the tower and the dome ---------- */
  const lathe = (rings, legs, sides = 72) => {
    const v = [], ring = ([r, z], a) => { const q = r * (legs ? 1 - 0.42 * (0.5 - 0.5 * Math.cos(3 * a)) * Math.max(0, 1 - z / 420) : 1); return [q * Math.cos(a), q * Math.sin(a), z]; };
    for (let j = 1; j < rings.length; j++) for (let i = 0; i < sides; i++) {
      const a = i / sides * 6.28319, b = (i + 1) / sides * 6.28319, P = [ring(rings[j - 1], a), ring(rings[j - 1], b), ring(rings[j], b), ring(rings[j], a)];
      const slope = Math.atan2(rings[j - 1][0] - rings[j][0], rings[j][1] - rings[j - 1][1]), nrm = (g) => [Math.cos(g) * Math.cos(slope), Math.sin(g) * Math.cos(slope), Math.sin(slope)], A = nrm(a), B = nrm(b);
      [[0, A], [1, B], [2, B], [0, A], [2, B], [3, A]].forEach(([k, n]) => v.push(...P[k], ...n));
    }
    return v;
  };
  const shaft = [[33, 0], [26, 40], [20.5, 100], [16.5, 170], [13.5, 250], [11.5, 330], [10.5, 345]], turned = [];
  const part = (rings, m, t, how, at = TOWER, legs) => turned.push([lathe(rings, legs), [at[0], at[1], 0, m, 1, 1, 1, rnd(), t, how, 0.8, 99]]);
  for (let i = 1; i < shaft.length; i++) part([shaft[i - 1], shaft[i]], 9, 6.7 + i * 0.4, DROP, TOWER, true);
  part([[10, 330], [17, 334], [24, 338], [25.5, 342], [24, 346]], WHITE, 9.7, DROP); part([[24, 346], [24.4, 347], [24.4, 352], [24, 353]], 10, 9.85, DROP);
  part([[24, 353], [25, 354], [25, 357], [23, 358]], WHITE, 10, DROP); part([[23, 358], [22.6, 359], [22, 364]], 10, 10.1, DROP);
  part([[22, 364], [22, 366], [12, 371], [7.5, 374], [6.6, 440], [6, 446]], 9, 10.25, DROP); part([[6, 444], [9.2, 447], [9.2, 449]], WHITE, 10.5, DROP);
  part([[9.2, 449], [9, 454]], 10, 10.55, DROP); part([[9, 454], [7, 458], [4, 460]], WHITE, 10.6, DROP);
  part([[3.6, 460], [3.2, 495], [2.3, 496], [2, 525], [1.2, 526], [0.9, 553], [0, 554]], WHITE, 10.8, DROP);
  part([[103, 0], [105, 30], [103, 34]], 9, 8.6, GROW, DOME); part([...Array(15)].map((_, i) => [103 * Math.cos(i * Math.PI / 28), 34 + 52 * Math.sin(i * Math.PI / 28)]), 13, 9, DROP, DOME);

  /* ---------- Shaders ---------- */
  const NOISE = `
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }`;
  const VERTEX = `#version 300 es
    layout(location=0) in vec3 p; layout(location=1) in vec3 n;
    layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 c;
    uniform mat4 view, sunview; uniform float now, flip; uniform vec3 eye;
    out vec3 rest, spot, norm; out vec4 shade; flat out int mat; flat out float id;
    float out3(float k) { return 1. - pow(1. - k, 3.); }
    float back(float k) { k -= 1.; return 1. + 2.4 * k * k * k + 1.4 * k * k; }
    mat3 spin(vec3 u, float g) { float s = sin(g), q = cos(g), r = 1. - q;
      return mat3(q + u.x*u.x*r, u.y*u.x*r + u.z*s, u.z*u.x*r - u.y*s, u.x*u.y*r - u.z*s, q + u.y*u.y*r, u.z*u.y*r + u.x*s, u.x*u.z*r + u.y*s, u.y*u.z*r - u.x*s, q + u.z*u.z*r); }
    void main() {
      vec3 size = b.xyz, q = p * size; int how = int(c.y);
      float k = clamp((now - c.x) / (how == 3 ? .4 : c.z), 0., 1.), s = b.w, g = 1. - k;
      vec3 home = vec3(a.xyz), at = home; norm = n; rest = home + q;
      vec3 mid = vec3(0, 0, size.z * .5);
      if (how == 0) { q.z *= back(k); q.xy *= .4 + .6 * out3(k); }
      if (how == 1) { at.z += (90. + 260. * s) * g * g * g; mat3 m = spin(vec3(0, 0, 1), g * g * (s > .5 ? 3. : -3.)); q = m * q; norm = m * n; }
      if (how == 2 || how == 4) {
        float h1 = fract(s * 91.7), h2 = fract(s * 37.3), h3 = fract(s * 517.1);
        vec3 from = how == 2 ? vec3((h1 - .5) * 260., -90. - 260. * h2, 30. + 210. * h3) : vec3((h1 - .5) * 1300., -700. - 500. * h2, 90. + 420. * h3);
        float e = how == 2 ? 1. - out3(k) : pow(g, 1.6);
        at += from * e; mat3 m = spin(normalize(vec3(h2 - .5, h3 - .5, h1 - .5) + .01), e * (6. + 7. * h1));
        q = m * (q - mid) * (1. - .45 * g * g) + mid; norm = m * n;
      }
      if (how == 3) { at.y += c.z * (now - c.x); q *= k; rest = q; }
      if (k <= 0.) q = vec3(0, 0, -400);
      float bye = clamp((now - c.w) * 1.4, 0., 1.); at.z -= bye * bye * 260.;
      spot = at + q; mat = int(a.w); id = s;
      shade = sunview * vec4(spot + norm * 1.2, 1);
      gl_Position = view * vec4(spot.xy, spot.z * flip, 1);
    }`;
  const FRAGMENT = `#version 300 es
    precision highp float; precision highp sampler2DShadow;
    in vec3 rest, spot, norm; in vec4 shade; flat in int mat; flat in float id;
    uniform sampler2DShadow dark; uniform sampler2D mirror; uniform vec3 eye, sun; uniform vec2 size; uniform float now, night, flip, ending;
    out vec4 ink;
    ${NOISE}
    const vec4 look[8] = vec4[8](vec4(.6,.1,5,4.6), vec4(.8,.16,7,5), vec4(.16,.04,5,4.6), vec4(.5,.12,16,4.6), vec4(.85,.25,5.5,5), vec4(.28,.07,6,4.6), vec4(.7,.1,22,4.6), vec4(.42,.16,5,9));
    const float bar[8] = float[8](.35, .5, .2, .1, .55, .25, .06, .3);
    // Share of a pixel that a repeating stripe covers, so far windows blur instead of shimmering
    float stripe(float x, float from) { float w = max(fwidth(x), 1e-3); x -= w * .5; float y = x + w;
      return (floor(y) * (1. - from) + max(fract(y) - from, 0.) - floor(x) * (1. - from) - max(fract(x) - from, 0.)) / w; }
    float light(vec3 n) {
      vec3 s = shade.xyz / shade.w * .5 + .5; float lit = 0., r = 1. / 2048.;
      if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1.) lit = 1.;
      else for (int i = 0; i < 4; i++) lit += .25 * texture(dark, vec3(s.xy + (vec2(i & 1, i >> 1) - .5) * 1.5 * r, s.z - .0012));
      return lit * max(dot(n, sun), 0.);
    }
    void main() {
      if (flip < 0. && spot.z < .5) discard;
      vec3 n = normalize(norm); float c = .4, glow = 0., far = distance(eye, spot);
      if (mat < 8) {
        vec4 k = look[mat]; vec2 w = vec2((rest.x + rest.y) / k.z, rest.z / k.w), i = floor(w);
        float win = abs(n.z) > .7 ? 0. : stripe(w.x, bar[mat]) * stripe(w.y, .34), fine = 1. - smoothstep(.4, 1.6, max(fwidth(w.x), fwidth(w.y)));
        float h = hash(i + float(mat) * 7.);
        c = mix(k.x, k.y, win) * mix(1., h * .5 + .75, fine);
        glow = win * mix(.38, step(.74, h) * h * 1.6, fine);
        if (abs(n.z) > .7) c = k.x * (.75 + .3 * noise(rest.xy * .3));
      } else if (mat == 8) c = .4; else if (mat == 9) c = .72 * (.9 + .2 * noise(rest.xz * .4)); else if (mat == 10) c = .06; else if (mat == 11) c = .85;
      else if (mat == 12) { c = .15 + .75 * fract(id * 7.7); glow = abs(n.y) > .7 ? .8 : 0.; }
      else if (mat == 13) {
        bool dome = distance(spot.xy, vec2(${DOME})) < 110.;
        c = dome ? mix(.85, .35, step(abs(abs(mod(rest.x + ${-DOME[0]}., 21.) - 10.5) - 10.5), 1.2)) : .22 + .22 * fract(id * 5.) + .05 * step(.5, fract(rest.y * 1.4));
      } else if (mat < 20) {
        float along = abs(n.x) > .7 ? rest.y : rest.x; vec2 w = vec2(along / 3.1 + id * 9., (rest.z + 1.) / 3.4), i = floor(w);
        float win = abs(n.z) > .7 ? 0. : stripe(w.x, .5) * stripe(w.y, .45) * step(1.2, rest.z), h = hash(i + id * 40.);
        c = mix(mat == 14 ? .24 : mat == 15 ? .42 : .62, .06, win); glow = win * step(.55, h) * h * 1.3;
      } else if (mat == 20) { // streets
        vec2 g = vec2(mod(spot.x - (${STREET}.) + 45., 90.) - 45., mod(spot.y - 3900. + 20., 130.) - 10.);
        float road = max(step(abs(g.x), abs(spot.x - (${STREET}.)) < 20. ? 13.5 : 7.), step(abs(g.y), 6.));
        c = mix(.42 + .2 * noise(spot.xy * .2), .13 + .05 * noise(spot.xy * .7), road);
        if (abs(g.y) > 9. && (abs(g.x) < .25 && fract(spot.y / 9.) < .5 || abs(abs(g.x) - 9.) < .15 && abs(spot.x - (${STREET}.)) < 20.)) c = .8;
        if (abs(g.y) > 7. && abs(g.y) < 9.5 && abs(g.x) < 13. && road > .5 && fract(g.x / 1.6) < .5) c = .75;
      } else { // the lake
        vec2 uv = gl_FragCoord.xy / size; float near = 1. / (1. + far * .004);
        float r = noise(spot.xy * vec2(.05, .16) + now * .5) + .5 * noise(spot.xy * vec2(.17, .5) - now * .8) - .75;
        vec4 m = texture(mirror, uv + vec2(r * .012, -abs(r) * .05) * (.4 + near));
        float sky = night > .5 ? .56 : .82, see = mix(night > .5 ? .72 : .6, night > .5 ? 1. : .86, pow(1. - clamp((eye.z - spot.z) / far, 0., 1.), 5.));
        float v = mix(sky, m.r, m.a) * see + r * .1 * near * 3. + .02;
        ink = vec4(vec3(clamp(v, 0., 1.)), 1.); return;
      }
      float low = mix(mix(.4, 1., smoothstep(-2., 46., spot.z)), 1., ending);
      float e = night > .5 ? c * (.05 * low + .05 * max(dot(n, sun), 0.)) * 2.6 + glow * .62 : c * (.55 * low * (.8 + .2 * n.z) + 1.46 * light(n)) * .8;
      float v = night > .5 ? clamp(.02 + 1.05 * pow(e, .62), 0., 1.) : clamp(.95 + .19 * log2(e + .004), 0., 1.);
      float haze = smoothstep(500., 3600., far) * .75 * (1. - ending);
      v = mix(v, night > .5 ? .5 : .97, haze);
      ink = vec4(vec3(v), 1. - smoothstep(3300., 4300., far) * (1. - ending));
    }`;
  const build = (vs, fs) => {
    const g = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, text]) => {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(g, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
    });
    gl.linkProgram(g);
    if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(g));
    const seen = {}; return { g, at: (n) => seen[n] ??= gl.getUniformLocation(g, n) };
  };
  const main = build(VERTEX, FRAGMENT), cast = build(VERTEX, "#version 300 es\nprecision mediump float; void main() {}");

  /* ---------- Buffers ---------- */
  const cube = [], gable = [], face = (to, n, ...P) => [0, 1, 2, 0, 2, 3].forEach((i) => to.push(...P[Math.min(i, P.length - 1)], ...n));
  const h = 0.5;
  face(cube, [0, 0, 1], [-h, -h, 1], [h, -h, 1], [h, h, 1], [-h, h, 1]); face(cube, [0, 0, -1], [-h, -h, 0], [-h, h, 0], [h, h, 0], [h, -h, 0]);
  face(cube, [0, -1, 0], [-h, -h, 0], [h, -h, 0], [h, -h, 1], [-h, -h, 1]); face(cube, [0, 1, 0], [h, h, 0], [-h, h, 0], [-h, h, 1], [h, h, 1]);
  face(cube, [-1, 0, 0], [-h, h, 0], [-h, -h, 0], [-h, -h, 1], [-h, h, 1]); face(cube, [1, 0, 0], [h, -h, 0], [h, h, 0], [h, h, 1], [h, -h, 1]);
  face(gable, [0, -0.7, 0.7], [-h, -h, 0], [h, -h, 0], [h, 0, 1], [-h, 0, 1]); face(gable, [0, 0.7, 0.7], [h, h, 0], [-h, h, 0], [-h, 0, 1], [h, 0, 1]);
  face(gable, [-1, 0, 0], [-h, h, 0], [-h, -h, 0], [-h, 0, 1]); face(gable, [1, 0, 0], [h, -h, 0], [h, h, 0], [h, 0, 1]);
  const trash = [];
  const batch = (verts, items) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[verts, 6, 0, [3, 3]], [items, 12, 1, [4, 4, 4]]].forEach(([data, stride, step, parts], which) => {
      const buf = gl.createBuffer(); trash.push(() => gl.deleteBuffer(buf));
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      parts.reduce((o, n, i) => {
        const l = which * 2 + i; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride * 4, o * 4); gl.vertexAttribDivisor(l, step); return o + n;
      }, 0);
    });
    gl.bindVertexArray(null); trash.push(() => gl.deleteVertexArray(vao));
    return () => { gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, verts.length / 6, items.length / 12); };
  };
  const solid = [batch(cube, cubes), batch(gable, gables), ...turned.map(([v, one]) => batch(v, one))];
  const plane = []; face(plane, [0, 0, 1], [-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0]);
  const land = batch(plane, [0, 6745, 0, 20, 16000, 10000, 1, 0, -9, 0, 1, 99]), lake = batch(plane, [0, -4255, 0, 21, 16000, 12000, 1, 0, -9, 0, 1, 99]);

  const texture = (w, h, inner, outer, type, filter) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, outer, type, null);
    [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    return t;
  };
  const target = (attach) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); attach(); return f; };
  const buffer = (kind, w, h, many) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, kind, w, h); return r; };
  const hang = (point, r) => gl.framebufferRenderbuffer(gl.FRAMEBUFFER, point, gl.RENDERBUFFER, r);
  const paint = (t) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.activeTexture(gl.TEXTURE3);
  const depth = texture(2048, 2048, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const cave = target(() => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); });
  let size, stage, sunview, count = 0;
  const fitTo = (w, h) => {
    if (size === w + "x" + h) return; size = w + "x" + h; stage?.free();
    const mw = Math.ceil(w / 2), mh = Math.ceil(h / 2), many = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    const colour = buffer(gl.RGBA8, w, h, many), deep = buffer(gl.DEPTH_COMPONENT24, w, h, many), deep2 = buffer(gl.DEPTH_COMPONENT24, mw, mh, 0);
    const out = texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), glass = texture(mw, mh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    const draw = target(() => { hang(gl.COLOR_ATTACHMENT0, colour); hang(gl.DEPTH_ATTACHMENT, deep); }), copy = target(() => paint(out)), mirror = target(() => { paint(glass); hang(gl.DEPTH_ATTACHMENT, deep2); });
    stage = { mw, mh, out, glass, draw, copy, mirror, free: () => { [colour, deep, deep2].forEach((r) => gl.deleteRenderbuffer(r)); [out, glass].forEach((t) => gl.deleteTexture(t)); [draw, copy, mirror].forEach((f) => gl.deleteFramebuffer(f)); } };
  };

  /* ---------- Cameras ---------- */
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const basis = (cam) => {
    const y = unit(sub(cam.look, cam.pos)), x0 = unit(cross(y, [0, 0, 1])), z0 = cross(x0, y), c = Math.cos(cam.roll), s = Math.sin(cam.roll);
    return { y, x: x0.map((v, i) => v * c + z0[i] * s), z: z0.map((v, i) => v * c - x0[i] * s) };
  };
  // Rows of the matrix from right, up, forward; columns out, as WebGL wants them
  const matrix = (p, X, Y, Z, W) => [0, 1, 2].flatMap((i) => [X[i], Y[i], Z[i], W[i]]).concat([X, Y, Z, W].map((r) => (r[3] || 0) - dot(r, p)));
  const lens = (cam, w, h) => { // the same crop main.js gives the picture
    const ratio = tall() ? 0.5625 : 1.6, sx = Math.min(1, w / h / ratio), sy = Math.min(1, ratio * h / w);
    return { kx: 2 * cam.f / (ratio * sx), ky: 2 * cam.f / sy, up: 1 - 2 * (0.5 + cam.shift - (1 - sy) / 2) / sy };
  };
  const sun = night ? unit([0.32, -0.56, 0.77]) : unit([-0.734, -0.459, 0.5]);

  return {
    length: LENGTH,
    // Draws one moment and hands back the picture, with where the sky has turned to
    frame(t, w, h, disc, lite) {
      fitTo(w, h);
      const cam = camera(t), { x, y, z } = basis(cam), l = lens(cam, w, h), ending = smooth(12.6, 14.4, t), n = 1.2, f = 12000;
      const view = matrix(cam.pos, x.map((v) => v * l.kx), z.map((v, i) => v * l.ky + y[i] * l.up), [...y.map((v) => v * (f + n) / (f - n)), -2 * f * n / (f - n)], y);
      const reach = 420 + 1150 * ending, mid = cam.pos.map((v, i) => i === 2 ? 40 : v + (y[i] * 330) * (1 - ending)); if (ending) { mid[0] += (100 - mid[0]) * ending; mid[1] += (2150 - mid[1]) * ending; }
      const sx = unit(cross(sun, [0, 0, 1])), sy = cross(sun, sx), snap = reach / 1024; // whole texels, so shadow edges hold still
      [sx, sy].forEach((a) => { const d = dot(a, mid), e = Math.round(d / snap) * snap - d; mid.forEach((_, i) => { mid[i] += a[i] * e; }); });
      const fresh = !lite || count++ % 4 === 0 || !sunview;
      if (fresh) sunview = matrix(mid, sx.map((v) => v / reach), sy.map((v) => v / reach), sun.map((v) => -v / 2200), [0, 0, 0, 1]);

      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      const set = (p, view, flip) => {
        gl.useProgram(p.g); gl.uniformMatrix4fv(p.at("view"), false, view); gl.uniformMatrix4fv(p.at("sunview"), false, sunview);
        gl.uniform1f(p.at("now"), t); gl.uniform1f(p.at("flip"), flip);
      };
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, cave); gl.viewport(0, 0, 2048, 2048); if (night) gl.clear(gl.DEPTH_BUFFER_BIT);
      if (!night && fresh) { gl.clear(gl.DEPTH_BUFFER_BIT); set(cast, sunview, 1); solid.forEach((d) => d()); }

      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, depth);
      const scene = (flip, W, H) => {
        gl.viewport(0, 0, W, H); gl.clearColor(1, 1, 1, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        set(main, view, flip);
        gl.uniform1i(main.at("dark"), 4); gl.uniform1i(main.at("mirror"), 5); gl.uniform3f(main.at("eye"), ...cam.pos); gl.uniform3f(main.at("sun"), ...sun);
        gl.uniform2f(main.at("size"), w, h); gl.uniform1f(main.at("night"), +night); gl.uniform1f(main.at("ending"), ending);
        solid.forEach((d) => d());
      };
      if (t > 8 && (!lite || count % 2)) { gl.bindFramebuffer(gl.FRAMEBUFFER, stage.mirror); scene(-1, stage.mw, stage.mh); }
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, stage.glass);
      gl.bindFramebuffer(gl.FRAMEBUFFER, stage.draw); scene(1, w, h); land(); lake();
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, stage.draw); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, stage.copy);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);

      // The sun hangs in one spot of the real sky: find it from the last view, then look for it in this one
      const last = camera(LENGTH), m = lens(last, w, h), ray = [(disc[0] * h / w * 2 - 1) / m.kx, 1, (1 - disc[1] * 2 - m.up) / m.ky], a = dot(ray, x), b = dot(ray, y), c = dot(ray, z);
      return {
        texture: stage.out, sun: b > 0.05 ? [(a / b * l.kx + 1) / 2 * w / h, (1 - (c / b * l.ky + l.up)) / 2] : [-9, -9],
        pan: [Math.atan2(y[0], y[1]) * 0.9, -Math.asin(y[2]) * 0.9], blend: smooth(LENGTH - 0.55, LENGTH - 0.03, t),
      };
    },
    free() { stage?.free(); trash.forEach((f) => f()); gl.deleteTexture(depth); gl.deleteFramebuffer(cave); gl.deleteProgram(main.g); gl.deleteProgram(cast.g); },
  };
};
