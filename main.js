const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* Opening a card slides the page left and brings its panel in from the right */
{
  const page = $("page"), corner = $("corner"), panels = [...document.querySelectorAll(".panel")];
  const cards = [...document.querySelectorAll(".cards a")];
  const narrow = matchMedia("(max-width: 1139px)");
  let from = null;
  const sync = () => {
    const open = panels.find((p) => "#" + p.id.slice(6) === location.hash);
    document.body.classList.toggle("open", !!open);
    panels.forEach((p) => { p.classList.toggle("in", p === open); p.inert = p !== open; });
    cards.forEach((a) => a.classList.toggle("on", !!open && a.hash === location.hash));
    page.inert = corner.inert = !!open && narrow.matches; // off screen there
    if (open) {
      from = cards.find((a) => a.hash === location.hash);
      open.firstElementChild.scrollTop = 0;
      open.focus({ preventScroll: true });
    } else if (from) { from.focus({ preventScroll: true }); from = null; }
  };
  const close = () => {
    if (!location.hash) return;
    history.pushState(null, "", location.pathname + location.search);
    sync();
  };
  document.querySelectorAll(".close").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); close(); }));
  cards.forEach((a) => a.addEventListener("click", (e) => {
    if (a.hash === location.hash) { e.preventDefault(); close(); }
  }));
  document.addEventListener("click", (e) => { 
    if (e.target.closest("a,button,.panel,.card,header")) return;
    location.hash ? close() : dispatchEvent(new Event("nextplace")); // empty space: close, or on to the next place
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  addEventListener("hashchange", sync);
  addEventListener("popstate", sync);
  narrow.addEventListener("change", sync);
  sync();
  // Let the first paint settle before anything is allowed to slide
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("ready")));
}

/* Same squircle everywhere: draw it where corner-shape isn't supported yet */
if (!CSS.supports("corner-shape", "squircle")) {
  const shape = (el) => {
    const w = el.offsetWidth, h = el.offsetHeight, r = Math.min(parseFloat(getComputedStyle(el).getPropertyValue("--r")), h / 2);
    if (!w) return;
    const pts = [];
    for (const [cx, cy, a] of [[w - r, h - r, 0], [r, h - r, 1], [r, r, 2], [w - r, r, 3]])
      for (let i = 0; i <= 12; i++) {
        const t = (a + i / 12) * Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
        pts.push(`${(cx + r * Math.sign(c) * Math.sqrt(Math.abs(c))).toFixed(1)} ${(cy + r * Math.sign(s) * Math.sqrt(Math.abs(s))).toFixed(1)}`);
      }
    el.style.clipPath = `path("M${pts.join("L")}Z")`;
  };
  const watch = new ResizeObserver((all) => all.forEach((e) => shape(e.target)));
  document.querySelectorAll(".cards a, .pic, .card, .chip, .close").forEach((el) => watch.observe(el));
}

const toronto = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Toronto", hour: "numeric", minute: "numeric", hourCycle: "h23",
  }).formatToParts().map((p) => [p.type, p.value]));
  return { hour: +p.hour + p.minute / 60 };
};

/* Ink for the hour: blue day, warm evening, indigo night. The clock and the skyline share it */
const INKS = [[0, 120, 126, 196], [5.5, 120, 126, 196], [7.5, 240, 150, 120], [10, 130, 172, 222], [15, 130, 172, 222], [17.5, 242, 138, 104], [20, 136, 124, 200], [24, 120, 126, 196]];
const ink = (hr) => {
  const i = INKS.findIndex((k) => k[0] > hr), a = INKS[i - 1], b = INKS[i], t = (hr - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * t);
};

/* Toronto time, in the same dots as the skyline */
{
  const DIGITS = ["01110100011000110001100011000101110", "00100011000010000100001000010001110", "01110100010000100010001000100011111", "11111000100010000010000011000101110", "00010001100101010010111110001000010", "11111100001111000001000011000101110", "00110010001000011110100011000101110", "11111000010001000100010000100001000", "01110100011000101110100011000101110", "01110100011000101111000010001001100"];
  const box = $("now"), canvas = box.querySelector("canvas"), ctx = canvas.getContext("2d");
  const say = () => {
    const h = toronto().hour, sky = ink(h), mid = (sky[0] + sky[1] + sky[2]) / 3;
    const tone = sky.map((n) => Math.round((mid + (n - mid) * 1.35) * 0.68)); // deeper than the sky, so it reads
    const hh = Math.floor(h), text = `${hh % 12 || 12}:${String(Math.round((h - hh) * 60)).padStart(2, "0")}`;
    box.style.color = `rgb(${tone})`;
    box.querySelector("time").textContent = `${text} ${hh < 12 ? "a.m." : "p.m."} in Toronto. `;
    canvas.width = [...text].reduce((n, c) => n + (c === ":" ? 2 : 6), -1);
    canvas.height = 7;
    ctx.fillStyle = box.style.color;
    let x = 0;
    for (const c of text) {
      if (c === ":") {
        // Ticks once a second
        if (calm.matches || new Date().getSeconds() % 2 === 0) { ctx.fillRect(x, 2, 1, 1); ctx.fillRect(x, 4, 1, 1); }
        x += 2;
      } else {
        [...DIGITS[c]].forEach((on, i) => { if (+on) ctx.fillRect(x + (i % 5), Math.floor(i / 5), 1, 1); });
        x += 6;
      }
    }
  };
  say();
  setInterval(say, 1000);
}

/* The background: places printed in dots.
   assets/places holds a grey picture of each one, by day and by night, wide and tall; clear areas are open sky.
   The shader below prints them in flat tones with outlines, and adds the clouds, sun, moon, stars and moving water. */
{
  const PLACES = [
    { name: "skyline", sky: 1, sun: 1, lake: [0.735, 0.938] }, // lake: where the water starts, wide and tall
    { name: "subway", focus: 0.62 },
    { name: "library", sky: 1 },
    { name: "ago", sky: 1, sun: 1 },
    { name: "valley", sky: 1, sun: 1, focus: 0.6 },
  ];
  const HOLD = 9000, FADE = 2600;
  const canvas = $("city"), GL = { alpha: true, antialias: false };
  const gl = canvas.getContext("webgl2", GL) || canvas.getContext("webgl", GL);
  const root = document.documentElement; // "fly" is on it while the opening plays

  const VERTEX = "attribute vec2 p; void main() { gl_Position = vec4(p, 0, 1); }";
  const FRAGMENT = `
    precision highp float;
    uniform sampler2D a, b, dots;
    uniform vec4 fitA, fitB;   // which part of each picture is on screen
    uniform vec4 airA, airB;   // sky, sun, waterline, night
    uniform vec2 size, mouse, sun, pan;
    uniform float time, go, way, reach, blend;
    uniform vec3 ink;

    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
    }
    float cloud(vec2 p) {
      float v = 0., k = .5;
      for (int i = 0; i < 5; i++) { v += k * noise(p); p = p * 2.03 + 17.; k *= .5; }
      return v;
    }
    // 0 is bare paper, 1 is the deepest ink
    float heavens(vec2 cell, vec4 air) {
      vec2 uv = cell / size.y;
      float up = 1. - uv.y; uv += pan;
      float puff = smoothstep(.46, .78, cloud(vec2(uv.x * 1.7 + time * .006, uv.y * 4.6 + uv.x * .5)));
      float day = .02 + .15 * up * up, dark = .12 + .17 * up;
      float d = mix(day * (1. - puff) + .07 * puff * smoothstep(.5, .9, cloud(uv * vec2(3., 7.) + time * .006)), dark - puff * .08, air.w);
      if (air.w > .5 && hash(cell) > .9985 && up > .3) d = 0.;
      if (air.y > .5) {
        vec2 q = cell / size.y - sun; float r = length(q), edge = 1.5 / size.y;
        float R = mix(.05, .036, air.w);
        d *= 1. - .75 * exp(-r * mix(9., 14., air.w));
        float moon = air.w * smoothstep(R * .93, R * 1.0, length(q - vec2(R * .5, -R * .3)) + edge);
        d = mix(d, mix(.3, .0, air.w), smoothstep(R + edge, R - edge, r) * mix(1., moon, air.w));
      }
      return d;
    }
    // One place at one dot: its tone, how far it stands out darker than its neighbours, and how far lighter
    vec3 place(sampler2D t, vec4 fit, vec4 air, vec2 cell) {
      vec2 uv = cell / size * fit.xy + fit.zw, px = fit.xy / size;
      if (air.z > 0. && uv.y > air.z) {
        float deep = (uv.y - air.z) / (1. - air.z);
        uv.x += sin(uv.y * 260. / (1. + deep * 3.) - time * 1.3 + noise(uv * vec2(14., 60.)) * 5.) * .0045 * (.25 + deep);
      }
      vec4 c = texture2D(t, uv, -.8);
      float d = 1. - c.r, line = 1. - c.g, none = air.x > .5 ? -.12 : .3;
      vec4 n = texture2D(t, uv - vec2(0, px.y), -.8), s = texture2D(t, uv + vec2(0, px.y), -.8), e = texture2D(t, uv + vec2(px.x, 0), -.8), w = texture2D(t, uv - vec2(px.x, 0), -.8);
      vec4 near = mix(vec4(none), 1. - vec4(n.g, s.g, e.g, w.g), vec4(n.a, s.a, e.a, w.a));
      float m = mix(none, line, c.a);
      vec3 v = vec3(0, m - min(min(near.x, near.y), min(near.z, near.w)), max(max(near.x, near.y), max(near.z, near.w)) - m);
      if (air.z > 0. && uv.y > air.z) { d *= mix(.72, .9, air.w); v.yz *= .6; }
      d = mix(.02 + .9 * pow(d, 1.35), .04 + .84 * pow(d, 1.25), air.w);
      v.x = air.x > .5 ? mix(heavens(cell, air), d, c.a) : mix(d, .7, (1. - c.a) * .6);
      return v;
    }
    vec3 from(vec2 cell) { return place(a, fitA, airA, cell); }
    vec3 to(vec2 cell) { return place(b, fitB, airB, cell); }

    /* Every place leaves in its own way. go runs from 0 to 1 */
    // Down through the ground to the platform
    vec3 sink(vec2 cell) {
      float y = cell.y + size.y * 1.7 * go;
      if (y < size.y) return from(vec2(cell.x, y));
      if (y > size.y * 1.7) return to(vec2(cell.x, y - size.y * 1.7));
      vec2 q = vec2(cell.x, y - size.y); float deep = q.y / size.y / .7;
      if (q.y < 5.) return vec3(1, 1, 0); // pavement
      if (deep > .8) { // the tiled roof of the station
        vec2 g = vec2(q.x + 11. * mod(floor(q.y / 9.), 2.), q.y); return vec3(.3, 0, mod(g.y, 9.) < 1. || mod(g.x, 22.) < 1. ? 1. : 0.);
      }
      // Beds of soil and rock, all in dots: each bed has its own tone, frayed at the edges
      vec2 p = q / size.y; float bend = p.y * 9. + 1.4 * cloud(p * vec2(1.6, 3.)) + .5 * cloud(p * vec2(9., 22.)), bed = floor(bend);
      float grain = cloud(p * vec2(7., 26.) + bed * 5.), rock = smoothstep(.56, .6, cloud(p * vec2(11., 17.) + 40.));
      return vec3(clamp(.1 + .42 * hash(vec2(bed, 4.)) + .3 * (grain - .5) + rock * .35 + deep * .12, 0., .85), 0, fract(bend) < .1 && grain > .42 ? 1. : 0.);
    }
    // A train goes by, right up close, and it is a different place behind it
    vec3 pass(vec2 cell) {
      float len = size.x * 1.9, x = cell.x - mix(size.x * 1.04, -len - size.x * .04, go), y = cell.y / size.y;
      if (x < 0.) return from(cell);
      if (x > len) return to(cell);
      float car = mod(x, size.y * 1.9) / size.y, door = abs(mod(car, .63) - .315);
      if (min(car, 1.9 - car) < .025) return vec3(.95, 0, 0); // where two cars join
      if (y < .07) return vec3(.5, y > .06 ? 1. : 0., 0);
      if (y > .93) return vec3(.8, y < .94 ? 1. : 0., 0);
      if (door < .1 && y > .13) { // sliding doors
        float rim = max(abs(door - .05) - .034, abs(y - .4) - .19);
        return vec3(rim < 0. ? .82 : .1, rim < .008 && rim > 0. || abs(door - .1) < .004 || door < .004 ? 1. : 0., 0);
      }
      float pane = max(abs(door - .21) - .085, abs(y - .37) - .16);
      if (pane < 0.) return vec3(fract((car + y * .35) * 3.) < .16 ? .3 : .8, 0, 0);
      return vec3(y > .7 && y < .76 ? .6 : y > .76 ? .2 : .04, pane < .01 ? 1. : 0., 0);
    }
    // Panes turn over, one after another
    vec3 turn(vec2 cell) {
      float side = floor(size.y / 7.); vec2 g = floor(cell / side), q = cell - (g + .5) * side;
      float k = clamp(go * 2.3 - (g.x * side / size.x + g.y * side / size.y) * .6 - .1 * hash(g), 0., 1.); k = k * k * (3. - 2. * k);
      float open = abs(cos(k * 3.14159)), lean = 1. + q.x / side * sin(k * 3.14159) * .35; // nearer edge looks taller
      if (k <= 0.) return from(cell);
      if (k >= 1.) return to(cell);
      vec2 r = vec2(q.x / max(open, .02), q.y / lean);
      if (abs(r.x) > side * .5 || abs(r.y) > side * .5 * lean) return vec3(.0, 0, 0);
      vec3 v = k < .5 ? from((g + .5) * side + r) : to((g + .5) * side + r);
      if (side * .5 - abs(r.x) < 1. / max(open, .1) || side * .5 - abs(r.y) < 1.) v.y = 1.;
      return v;
    }
    // Wind takes it away in flakes
    vec3 blow(vec2 cell) {
      vec2 g = floor(cell / 3.); float at = cell.x / size.x * .55 + .3 * noise(g / 11.) + .15 * hash(g), k = clamp(go * 1.9 - at, 0., 1.);
      if (k <= 0.) return from(cell);
      vec2 back = vec2(size.x * .5 * k * k * (.5 + noise(g / 7.)), (noise(vec2(g.x / 9. - go * 6., g.y / 5.)) - .5) * size.y * .5 * k);
      vec2 f = floor((cell + back) / 3.);
      return hash(f) > k * 1.25 && hash(f + 5.) > k * .9 ? from(cell + back) : to(cell);
    }
    // Up through the clouds
    vec3 rise(vec2 cell) {
      float y = cell.y - size.y * 1.8 * go;
      vec2 q = vec2(cell.x, y) / size.y, p = q * vec2(1.5, 2.3) + vec2(3., 1.);
      float thick = smoothstep(.45, .0, q.y) * smoothstep(-1.25, -.8, q.y), n = cloud(p) + .25 * cloud(p * 2.6 + 9.) - .12;
      if (n + thick * 1.1 < 1.) return q.y > -.4 ? from(vec2(cell.x, max(y, 0.))) : to(vec2(cell.x, min(y + size.y * 1.8, size.y - 1.)));
      // Lit from above: tops are bare paper, hollows and undersides fill with dots
      float lit = n - cloud(p + vec2(.05, -.16)) - .25 * cloud((p + vec2(.05, -.16)) * 2.6 + 9.) + .12;
      return vec3(clamp(.2 - lit * 2.1 + (.5 - n) * .7, .0, .7), 0, 0);
    }
    void main() {
      vec2 cell = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
      vec3 v;
      if (go <= 0.) v = from(cell);
      else if (way < .5) v = sink(cell);
      else if (way < 1.5) v = pass(cell);
      else if (way < 2.5) v = turn(cell);
      else if (way < 3.5) v = blow(cell);
      else v = rise(cell);
      if (blend > 0.) v = mix(v, to(cell), blend);
      // Printed flat: a few even tones, then outlines. Dark things get a line round them, light things get bare paper
      float d = v.x + .2 * max(0., 1. - distance(cell, mouse) / reach);
      float tone = d < .07 ? .016 : d < .2 ? .07 : d < .36 ? .2 : d < .55 ? .36 : d < .74 ? .62 : 1.;
      float on = tone > texture2D(dots, (floor(cell) + .5) / 64.).r * .98 + .01 ? 1. : 0.;
      if (v.z > .13) on = 0.;
      if (v.y > .13) on = 1.;
      float alpha = on * (v.y > .3 || d > .86 ? .8 : .42);
      gl_FragColor = vec4(ink * alpha, alpha);
    }`;

  // Too slow for the flights? Remember it for the visit
  const recall = () => { try { return !!sessionStorage.heavy; } catch { return false; } };
  const tire = () => { heavy = true; try { sessionStorage.heavy = 1; } catch {} };
  let program, corner, at, cell, w, h, tall, shots = {}, dots, now = 0, next = -1, since = 0, began = 0, timer, frame, trip, clock = 0, rate = 1, rush = false, world, heavy = recall(), packing = false, packed = -1, mouse = [-999, -999];

  const setup = () => {
    program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, text]) => {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s);
    });
    gl.bindAttribLocation(program, 0, "p"); gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, corner = gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = (name) => gl.getUniformLocation(program, name);
    ["a", "b", "dots"].forEach((n, i) => gl.uniform1i(at(n), i));
    shots = {}; dots = load("assets/places/dots.png", gl.NEAREST, gl.REPEAT);
  };
  // Take the canvas back after the flight has used it
  const rebind = () => {
    gl.useProgram(program); gl.viewport(0, 0, w, h);
    gl.bindBuffer(gl.ARRAY_BUFFER, corner); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  };
  const load = (src, filter = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE) => {
    const shot = { tex: gl.createTexture(), ready: false }, img = new Image();
    shot.done = new Promise((ok) => {
      img.onload = () => {
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, shot.tex);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]
          .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
        if (gl.generateMipmap && filter === gl.LINEAR && gl.VERTEX_ARRAY_BINDING) { // WebGL 2 only: steadier when shrunk
          gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
        }
        Object.assign(shot, { ready: true, ratio: img.width / img.height }); ok();
      };
      img.onerror = () => ok(); // the picture is skipped, the page carries on
    });
    img.src = src;
    return shot;
  };
  const dark = () => { const hr = toronto().hour; return hr < 6.5 || hr > 18.5; };
  const shot = (n) => {
    const { name } = PLACES[n], file = name + (dark() && name !== "subway" ? "-night" : "") + (tall ? "-tall" : "");
    return shots[file] ||= load(`assets/places/${file}.webp`);
  };

  const build = () => {
    const W = innerWidth + (innerWidth < 1140 ? 0 : 90); // spare width for the slide
    cell = Math.max(2, Math.round(1.55 + 0.95 * Math.sqrt((W * innerHeight) / 900000)));
    w = canvas.width = Math.ceil(W / cell); h = canvas.height = Math.ceil(innerHeight / cell);
    canvas.style.width = w * cell + "px"; canvas.style.height = h * cell + "px";
    tall = innerWidth < innerHeight;
    gl.viewport(0, 0, w, h);
  };

  const bind = (n, unit, name) => {
    const s = shot(n), p = PLACES[n], sx = Math.min(1, w / h / s.ratio), sy = Math.min(1, s.ratio * h / w);
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, s.tex);
    gl.uniform4f(at("fit" + name), sx, sy, (1 - sx) / 2, (1 - sy) * (p.focus ?? 0.5));
    gl.uniform4f(at("air" + name), p.sky || 0, p.sun || 0, p.lake ? p.lake[+tall] : 0, +(dark() && p.name !== "subway"));
  };
  // The opening flight, printed over the first place until the two match
  const fly = (stamp) => { // the screen's own clock, so every frame moves evenly
    if (!trip) return;
    const step = Math.max(0, stamp - trip.stamp); trip.stamp = stamp;
    if (document.hidden) return void requestAnimationFrame(fly);
    rate += ((rush ? Math.max(5, (trip.length - clock) / 0.9) : 1) - rate) * Math.min(1, step / 220); // wind up, don't jump
    clock += rate * Math.min(step, 100) / 1000; // a stutter slows the film instead of cutting it
    trip.slow = trip.slow * 0.95 + step * 0.05;
    if (trip.slow > 28) trip.lite = true; // struggling: drop the reflections and most of the shadow work
    if (trip.slow > 110) rush = true; // hopeless: get there quickly
    if (clock >= trip.length) return land();
    draw(); requestAnimationFrame(fly);
  };
  const land = () => {
    root.classList.remove("fly");
    if (!trip) return;
    if (trip.leg === undefined) { shot(1); if (trip.slow > 45) tire(); } // the opening
    else { now = next; next = -1; shot((now + 1) % PLACES.length); if (trip.slow > 60) tire(); }
    rate = 1; rush = false; trip = null; since = performance.now();
    run();
  };
  const script = (src) => new Promise((ok, no) => document.head.append(Object.assign(document.createElement("script"), { src, onload: ok, onerror: no })));
  const city = async () => { // the 3D city, built once and kept until night falls or the sun comes up
    if (world && world.night !== dark()) { world.free(); world = null; packed = -1; }
    if (world) return world;
    if (!window.flight) await script("flight.js");
    return world = Object.assign(await flight(gl, dark()), { night: dark() });
  };
  // Gets the next flight ready while the page rests on a picture. If anything is missing, the simpler moves above take over
  const pack = async () => {
    if (heavy || calm.matches || !gl.VERTEX_ARRAY_BINDING || packing || packed === now || trip || next >= 0) return;
    packing = true;
    try {
      const c = await city(); if (!window.travel) await script("travel.js");
      c.routes ||= await travel(c); const leg = now; await c.routes.load(leg); packed = leg;
    } catch (e) { console.warn(e); heavy = true; }
    packing = false; rebind();
  };
  const depart = async () => {
    const leg = now, to = (now + 1) % PLACES.length;
    try {
      const { routes } = await city(), scenes = await routes.load(leg);
      if (trip || next >= 0 || now !== leg) return;
      trip = Object.assign(routes.make(leg, scenes, [shot(leg), shot(to)]), { leg, stamp: performance.now(), slow: 16 });
      next = to; clock = 0; rate = 1; rush = false; clearTimeout(timer); requestAnimationFrame(fly);
    } catch (e) { console.warn(e); heavy = true; trip = null; next = -1; rebind(); run(); }
  };
  const takeoff = async () => {
    try {
      const ready = await city();
      if (!root.classList.contains("fly")) return rebind();
      trip = Object.assign({}, ready, { stamp: performance.now(), slow: 16 });
      clock = 0; root.classList.add("up"); requestAnimationFrame(fly);
    } catch (e) { console.warn(e); rebind(); land(); run(); }
  };

  const draw = () => {
    if (!shot(now).ready || !dots.ready) return;
    const { hour } = toronto(), p = trip || next < 0 ? 0 : Math.min(1, (performance.now() - began) / FADE);
    // Sun by day, moon by night, crossing left to right with the real hour
    const arc = dark() ? ((hour + 5.5) % 24) / 12 : (hour - 6.5) / 12;
    const disc = [(w / h) * (0.06 + 0.88 * arc), 0.4 - 0.31 * Math.sin(Math.PI * arc)], view = trip?.frame(clock, w, h, disc, trip.lite);
    rebind();
    bind(now, 0, "A"); bind(next < 0 ? now : next, 1, "B");
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, dots.tex);
    if (view) {
      if (view.back > 0) bind(now, 1, "B"); // leaving one picture, or arriving at the next
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, view.texture);
      gl.uniform4f(at("fitA"), 1, -1, 0, 1); gl.uniform4f(at("airA"), 1, 1, 0, +dark()); // drawn upside down, sky behind
    }
    gl.uniform2f(at("sun"), ...(view?.sun ?? disc)); gl.uniform2f(at("pan"), ...(view?.pan ?? [0, 0])); gl.uniform1f(at("blend"), Math.max(view?.blend ?? 0, view?.back ?? 0));
    gl.uniform2f(at("size"), w, h); gl.uniform2f(at("mouse"), ...mouse); gl.uniform1f(at("reach"), 90 / cell);
    gl.uniform1f(at("time"), calm.matches ? 0 : performance.now() / 1000);
    gl.uniform1f(at("go"), p < 0.5 ? 4 * p ** 3 : 1 - 4 * (1 - p) ** 3); gl.uniform1f(at("way"), now);
    gl.uniform3f(at("ink"), ...ink(hour).map((n) => n / 255));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.classList.add("on");
    if (p === 1 && !trip) { now = next; next = -1; since = performance.now(); shot((now + 1) % PLACES.length); }
  };

  const go = () => {
    if (trip) return void (rush = true); // already flying: hurry up
    const n = (now + 1) % PLACES.length;
    if (next >= 0) return;
    if (!shot(n).ready) return shot(n).done.then(() => { if (shot(n).ready) { go(); run(); } });
    if (!heavy && world?.routes && world.night === dark() && packed === now) return void depart();
    next = n; began = calm.matches ? -FADE : performance.now(); // no sweep if motion is off
  };
  const run = () => {
    clearTimeout(timer); cancelAnimationFrame(frame);
    if (document.hidden || trip || root.classList.contains("fly")) return;
    if (next < 0 && performance.now() - since > 1500) pack();
    if (!calm.matches && next < 0 && performance.now() - since > (packing ? HOLD * 2 : HOLD) && shot((now + 1) % PLACES.length).ready) go();
    draw();
    if (next >= 0) frame = requestAnimationFrame(run); // moving: every frame
    else timer = setTimeout(run, calm.matches ? 60000 : 66);
  };
  const start = () => {
    setup(); build(); since = performance.now();
    Promise.all([dots.done, shot(now).done]).then(() => {
      if (root.classList.contains("fly")) return takeoff();
      run(); shot((now + 1) % PLACES.length);
    });
  };
  // Impatient? Keys, taps, scrolling or a lot of mouse shaking fast-forward the opening
  let shaken = 0, last = null;
  const hurry = (e) => {
    if (!root.classList.contains("fly")) return;
    if (e.type === "pointermove") {
      if (last) shaken = shaken * Math.exp((last.t - e.timeStamp) / 900) + Math.hypot(e.clientX - last.x, e.clientY - last.y);
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (shaken > 1100) rush = true;
      return;
    }
    if (/^(Control|Meta|Alt|Shift)$/.test(e.key) || e.ctrlKey || e.metaKey) return; // leave shortcuts alone
    if (e.type !== "wheel") e.preventDefault();
    e.stopImmediatePropagation(); rush = true;
  };
  ["click", "keydown", "wheel", "pointermove"].forEach((type) => addEventListener(type, hurry, { capture: true, passive: type === "wheel" || type === "pointermove" }));
  if (!gl) root.classList.remove("fly");
  if (gl) {
    if (!(window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext)) root.classList.remove("fly");
    start();
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); clearTimeout(timer); trip = world = null; next = packed = -1; root.classList.remove("fly"); });
    canvas.addEventListener("webglcontextrestored", start);
    document.addEventListener("visibilitychange", () => { since = performance.now(); run(); });
    addEventListener("resize", () => { build(); if (next >= 0) shot(next); shot(now).done.then(draw); });
    addEventListener("nextplace", () => { go(); run(); });
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") mouse = [e.clientX / cell, e.clientY / cell];
    }, { passive: true });
  }
}

/* Type CRT and the whole site moves onto an old tube. Type it again to get out */
{
  let typed = "", busy = false, box;
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const NS = "http://www.w3.org/2000/svg";
  // Bent glass: a map telling each pixel how far towards the middle to look. Only Chromium can bend a live page
  const bend = () => {
    const w = innerWidth, h = innerHeight, reach = 40, map = Object.assign(document.createElement("canvas"), { width: w >> 2, height: h >> 2 }), c = map.getContext("2d");
    const img = c.createImageData(map.width, map.height);
    for (let y = 0, o = 0; y < map.height; y++) for (let x = 0; x < map.width; x++, o += 4) {
      const u = x / map.width * 2 - 1, v = y / map.height * 2 - 1;
      img.data.set([128 + 255 * u * v * v * 14 / reach, 128 + 255 * v * u * u * 14 / reach, 128, 255], o);
    }
    c.putImageData(img, 0, 0);
    box.querySelector("feImage").setAttribute("href", map.toDataURL());
    for (const el of box.querySelectorAll("filter,feImage")) { el.setAttribute("width", w); el.setAttribute("height", h); }
  };
  const make = () => {
    box = document.createElement("div");
    box.id = "crt"; box.ariaHidden = "true";
    box.innerHTML = `<svg width="0" height="0"><filter id="glass" filterUnits="userSpaceOnUse" x="0" y="0" color-interpolation-filters="sRGB">
      <feImage x="0" y="0" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="40" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
      <i class="bent"></i><i class="tone"></i><i class="lines"></i><i class="roll"></i><i class="shine"></i><i class="lid"></i><i class="lid low"></i><i class="beam"></i>`;
    document.body.append(box);
    if (navigator.userAgentData?.brands.some((b) => b.brand === "Chromium")) { box.classList.add("bends"); bend(); addEventListener("resize", bend); }
  };
  const flip = async () => {
    if (busy) return;
    busy = true;
    if (!box) make();
    const on = !document.body.classList.contains("crt");
    if (calm.matches) document.body.classList.toggle("crt", on);
    else {
      box.classList.add("off"); // the picture folds into a line, the line into a dot
      await wait(620);
      document.body.classList.toggle("crt", on);
      box.classList.replace("off", "warm"); // and opens up again
      await wait(1500);
      box.classList.remove("warm");
    }
    busy = false;
  };
  addEventListener("keydown", (e) => {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    typed = (typed + e.key.toLowerCase()).slice(-3);
    if (typed === "crt") { typed = ""; flip(); }
  });
}

$("copy").addEventListener("click", async ({ currentTarget: btn }) => {
  const tip = btn.nextElementSibling;
  try { await navigator.clipboard.writeText(btn.dataset.mail); tip.textContent = "Copied"; }
  catch { tip.textContent = btn.dataset.mail; }
  btn.classList.add("said");
  setTimeout(() => { tip.textContent = "Copy email"; btn.classList.remove("said"); }, 2400);
});
