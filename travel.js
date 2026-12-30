/* The flights between places, over a map of Toronto at its real size.
   One unit is one metre. The frame is turned 10.5 degrees so Yonge Street runs straight up it, with the CN Tower where flight.js put it. */
window.travel = async (world) => {
  const { gl, night, build, batch, tiles, face, flatten, cube, gable, ball, wedge, rounds, eights, pyramid, main, VERTEX, FRAGMENT, NOISE, STREET, smooth, unit, sub, dot, cross, basis, lens, lookThrough, shoot, aim, spotted, tall, end, trash, picture } = world.kit;
  const COS = Math.cos(10.5 * Math.PI / 180), SIN = Math.sin(10.5 * Math.PI / 180);
  const at = (lat, lon) => { const e = (lon + 79.3871) * 80440, n = (lat - 43.6426) * 111120; return [e * COS + n * SIN - 520, n * COS - e * SIN + 1990]; };
  const breathe = () => new Promise((ok) => setTimeout(ok)); // long jobs are cut up so the page never freezes

  /* ---------- The map ---------- */
  const ROADS = [ // width in metres, then latitude and longitude along it
    [92, 43.709, -79.54, 43.718, -79.501, 43.7225, -79.476, 43.729, -79.45, 43.7405, -79.427, 43.7565, -79.4085, 43.761, -79.39, 43.7648, -79.365, 43.77, -79.3345, 43.777, -79.3], // 401
    [58, 43.6505, -79.351, 43.6745, -79.3605, 43.694, -79.35, 43.72, -79.335, 43.7385, -79.331, 43.77, -79.3345, 43.793, -79.35], // Don Valley Parkway
    [54, 43.6995, -79.444, 43.715, -79.444, 43.729, -79.449, 43.7495, -79.462], // Allen Road
    [66, 43.7155, -79.518, 43.77, -79.54], // 400
    [34, 43.649, -79.378, 43.6704, -79.3868, 43.688, -79.394, 43.7065, -79.3985, 43.725, -79.4025, 43.744, -79.4066, 43.7615, -79.4109, 43.7807, -79.4149, 43.798, -79.42], // Yonge
    [40, 43.647, -79.385, 43.66, -79.3905, 43.668, -79.3945, 43.68, -79.399, 43.705, -79.408, 43.727, -79.417], // University and Avenue Road
    [34, 43.648, -79.396, 43.6665, -79.4035, 43.68, -79.408], // Spadina
    [30, 43.644, -79.403, 43.6665, -79.4115, 43.684, -79.418, 43.6995, -79.4265, 43.721, -79.4305, 43.757, -79.4395, 43.775, -79.4435], // Bathurst
    [30, 43.64, -79.4265, 43.66, -79.4355, 43.679, -79.443, 43.6955, -79.45, 43.713, -79.4555, 43.732, -79.46], // Dufferin
    [32, 43.6555, -79.46, 43.6735, -79.468, 43.69, -79.4745, 43.7085, -79.478, 43.726, -79.482, 43.7445, -79.4865, 43.764, -79.491], // Keele
    [32, 43.65, -79.484, 43.668, -79.493, 43.689, -79.5, 43.721, -79.508, 43.74, -79.513, 43.757, -79.517], // Jane
    [30, 43.66, -79.358, 43.685, -79.37, 43.706, -79.3755, 43.727, -79.38, 43.744, -79.384, 43.767, -79.387, 43.786, -79.393], // Bayview
    [32, 43.717, -79.349, 43.738, -79.3555, 43.754, -79.36, 43.771, -79.3655, 43.79, -79.371], // Leslie
    [32, 43.7, -79.343, 43.721, -79.339, 43.737, -79.344, 43.757, -79.346, 43.776, -79.3465], // Don Mills
    [28, 43.6388, -79.445, 43.6525, -79.3793, 43.659, -79.348], [28, 43.6497, -79.439, 43.6536, -79.3925, 43.656, -79.3805, 43.661, -79.353], [28, 43.654, -79.424, 43.661, -79.383, 43.6645, -79.368], // Queen, Dundas, College
    [30, 43.65, -79.484, 43.657, -79.453, 43.6665, -79.4115, 43.6704, -79.3868, 43.6725, -79.376, 43.6767, -79.3585, 43.6865, -79.312], // Bloor and Danforth
    [32, 43.6735, -79.468, 43.684, -79.418, 43.688, -79.394, 43.691, -79.38], [34, 43.689, -79.5, 43.6995, -79.44, 43.7065, -79.3985, 43.716, -79.359, 43.726, -79.313], // St. Clair, Eglinton
    [32, 43.703, -79.51, 43.715, -79.444, 43.725, -79.4025, 43.727, -79.38, 43.7385, -79.331], [32, 43.72, -79.52, 43.734, -79.45, 43.744, -79.4066, 43.754, -79.36, 43.76, -79.33], // Lawrence, Wilson
    [36, 43.738, -79.53, 43.7495, -79.462, 43.7615, -79.4109, 43.7692, -79.3763, 43.776, -79.3465], [34, 43.757, -79.53, 43.769, -79.469, 43.7807, -79.4149, 43.793, -79.356], [34, 43.776, -79.53, 43.798, -79.42, 43.808, -79.37], // Sheppard, Finch, Steeles
    [60, 43.7515, -79.474, 43.7365, -79.462], // the old Downsview runway
  ];
  const DON = [[43.651, -79.348, 43.66, -79.356, 43.6753, -79.3639, 43.686, -79.36, 43.696, -79.356, 43.703, -79.36, 43.717, -79.356, 43.73, -79.372, 43.744, -79.4, 43.75, -79.415, 43.764, -79.437, 43.78, -79.46], [43.696, -79.356, 43.703, -79.333, 43.735, -79.328, 43.765, -79.332, 43.79, -79.355], [43.633, -79.472, 43.66, -79.5, 43.695, -79.518]];
  const PARKS = [[43.6465, -79.4637, 330, 560], [43.664, -79.3925, 90, 170], [43.745, -79.478, 420, 620], [43.7475, -79.4685, 260, 700], [43.697, -79.385, 420, 170], [43.722, -79.362, 380, 420], [43.752, -79.432, 260, 300], [43.678, -79.4094, 90, 70], [43.6475, -79.414, 100, 210], [43.6645, -79.4205, 80, 80], [43.669, -79.358, 180, 200], [43.735, -79.395, 330, 380], [43.765, -79.3765, 80, 120], [43.6524, -79.3922, 60, 60]];
  // Where the tall buildings stand: latitude, longitude, height, how far they spread
  const TALL = [[43.6704, -79.3868, 165, 330], [43.6612, -79.383, 150, 330], [43.6565, -79.384, 105, 260], [43.688, -79.394, 95, 230], [43.7065, -79.3985, 160, 300], [43.768, -79.4125, 135, 560], [43.7615, -79.4109, 130, 280], [43.7807, -79.4149, 95, 260], [43.7682, -79.371, 105, 230], [43.767, -79.387, 70, 220], [43.7755, -79.3465, 85, 320], [43.705, -79.345, 70, 320], [43.6705, -79.3735, 80, 230], [43.638, -79.415, 85, 320], [43.7345, -79.4505, 45, 230], [43.757, -79.517, 60, 480]].map(([a, b, ...r]) => [...at(a, b), ...r]);
  const atlas = gl.createTexture();
  {
    const c = Object.assign(document.createElement("canvas"), { width: 2048, height: 2048 }), x = c.getContext("2d"), px = (p) => [(p[0] + 10000) / 10, (p[1] + 1500) / 10];
    x.fillRect(0, 0, 2048, 2048); x.globalCompositeOperation = "lighter"; x.lineJoin = x.lineCap = "round";
    const line = (list, wide, colour) => { x.beginPath(); for (let i = 0; i < list.length; i += 2) x.lineTo(...px(at(list[i], list[i + 1]))); x.strokeStyle = colour; x.lineWidth = wide / 10; x.stroke(); };
    x.filter = "none"; DON.forEach((r) => line(r, 330, "#0f0")); DON.forEach((r, i) => line(r, i === 2 ? 60 : 34, "#00f"));
    PARKS.forEach(([a, b, w, h]) => { x.beginPath(); x.ellipse(...px(at(a, b)), w / 10, h / 10, 0.1, 0, 7); x.fillStyle = "#0f0"; x.fill(); });
    ROADS.forEach(([w, ...r]) => line(r, w + 8, "#f00"));
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  }
  await breathe();

  /* ---------- The four places, standing where they really stand ---------- */
  // heading: which way each one's camera looks, in degrees from the map's east; down: how far its floor sits below the street
  const spot = (lat, lon, heading, down, back = [0, 0]) => {
    const a = (heading - 90) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [x, y] = at(lat, lon), turn = ([u, v, w = 0]) => [c * u - s * v, s * u + c * v, w], o = sub([x, y, down], turn([...back, 0]));
    return { o, dir: turn([0, 1]), to: (p) => turn(p).map((v, i) => v + o[i]), way: turn, put: [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, ...o, 1] };
  };
  const FLOOR = 15; // the platform is this far under the street
  const PLACES = [
    null,
    { name: "subway", ...spot(43.7539, -79.4783, 149, -FLOOR, [0, 40]), wide: [[0, 0, 2], [0, 20, 2], 0.9, 0, -0.05], tall: [[0, 0, 1.75], [0, 20, 1.75], 0.62, 0.06, 0.36], focus: 0.62, indoors: 1 },
    { name: "library", ...spot(43.7668, -79.3765, -90, 0), wide: [[-0.2, -1.6, 1.9], [-0.2, 20, 1.9], 0.86, 0, -0.06], tall: [[-0.6, -1.2, 1.75], [-0.6, 20, 1.75], 0.62, 0, 0.32], indoors: 1 },
    { name: "ago", ...spot(43.6536, -79.3925, 6.2, 0, [0, 80]), wide: [[-3, -3, 1.9], [4.2, 32, 1.9], 0.74, 0, 0.17], tall: [[-3, -2.5, 1.8], [8, 30, 1.8], 0.62, 0, 0.36] },
    { name: "valley", ...spot(43.6753, -79.3639, 116.4, -38, [-6, 62]), wide: [[0, -15, 3.4], [0, 30, 3.4], 0.78, 0, 0.15], tall: [[3, -13, 2.9], [3, 30, 2.9], 0.5, 0, 0.26], focus: 0.6 },
  ];
  const final = (n) => { // the camera each finished picture was taken with
    if (!n) return { ...end, focus: 0.5 };
    const p = PLACES[n], [pos, look, f, slide, shift] = tall() ? p.tall : p.wide;
    return { pos: p.to(pos), look: p.to(look), roll: 0, f, slide, shift, focus: p.focus ?? 0.5 };
  };

  /* ---------- Building things ---------- */
  let seed = 77;
  const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(rnd(0, l.length))];
  const PLAIN = 30, LIT = 31, PANE = 32, EARTH = 33, WATER = 34;
  const GLASS = 0, STONE = 1, SLAB = 3, CONDO = 4, FINS = 5, OLD = 6, ROOF = 8, DARK = 10, WHITE = 11, TILES = 13, BRICK = 14, LEAF = 17, SHOP = 18, COPPER = 25;
  // A set of parts in one place's own metres: straight boxes, and loose shapes sorted by tone
  const kit = () => {
    const k = { lists: new Map(), soups: new Map() };
    k.add = (shape, x, y, z, m, w, d, h, s = rnd()) => { if (!k.lists.has(shape)) k.lists.set(shape, []); k.lists.get(shape).push(x, y, z, m, w, d, h, s, -9, 0, 1, 999); };
    k.box = (x0, x1, y0, y1, z0, z1, tone = 0.5, m = PLAIN) => k.add(cube, (x0 + x1) / 2, (y0 + y1) / 2, Math.min(z0, z1), m, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), tone);
    k.soup = (tone, m = PLAIN) => { const key = tone + "|" + m; if (!k.soups.has(key)) k.soups.set(key, { tone, m, v: [] }); return k.soups.get(key).v; };
    k.quad = (P, tone, m) => flatten(P, k.soup(tone, m));
    k.beam = (a, b, w, tone = 0.3, m = PLAIN, h = w) => {
      const d = unit(sub(b, a)), r = unit(cross(d, Math.abs(d[2]) < 0.95 ? [0, 0, 1] : [0, 1, 0])), u = cross(r, d), p = (q, i, j) => q.map((v, n) => v + r[n] * i * w / 2 + u[n] * j * h / 2), v = k.soup(tone, m);
      [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(([i, j, I, J]) => flatten([p(a, i, j), p(a, I, J), p(b, I, J), p(b, i, j)], v));
      flatten([p(a, -1, -1), p(a, -1, 1), p(a, 1, 1), p(a, 1, -1)], v); flatten([p(b, -1, -1), p(b, 1, -1), p(b, 1, 1), p(b, -1, 1)], v);
    };
    k.tree = (x, y, z, h, s = rnd()) => { k.box(x - h * 0.02, x + h * 0.02, y - h * 0.02, y + h * 0.02, z, z + h * 0.5, 0.12); k.add(grove, x, y, z + h * 0.22, LEAF, h * 0.8, h * 0.8, h * 0.8, s); };
    k.done = () => [...[...k.lists].map(([v, list]) => batch(v, list)), ...[...k.soups.values()].filter((s) => s.v.length).map((s) => batch(s.v, [0, 0, 0, s.m, 1, 1, 1, s.tone, -9, 0, 1, 999]))];
    return k;
  };
  // A tree top: a handful of clumps round a middle
  const lump = [], grove = [];
  { const P = (i, j) => { const a = i / 7 * 6.28319, b = (j / 4 - 0.5) * 3.14159, q = 0.5 * (0.88 + 0.24 * Math.abs(Math.sin(i % 7 * 2.4 + j * 1.9))); return [q * Math.cos(a) * Math.cos(b), q * Math.sin(a) * Math.cos(b), q * Math.sin(b)]; };
    for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const Q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; const R = j === 0 ? [Q[0], Q[2], Q[3]] : j === 3 ? Q.slice(0, 3) : Q; flatten(R, lump, R.map(unit)); }
    for (const [x, y, z, s] of [[0, 0, 0.62, 0.7], [0.27, 0.05, 0.42, 0.5], [-0.24, 0.16, 0.45, 0.52], [0.02, -0.29, 0.4, 0.5], [0.08, 0.28, 0.36, 0.46], [-0.18, -0.16, 0.28, 0.42], [0.14, -0.08, 0.86, 0.36]]) for (let i = 0; i < lump.length; i += 6) grove.push(lump[i] * s + x, lump[i + 1] * s + y, lump[i + 2] * s + z, lump[i + 3], lump[i + 4], lump[i + 5]); }

  const ROAD = 0.42; // sunlit, as in the picture
  // Reads one of the exported scenes
  const fetchScene = async (name, k) => {
    const res = await fetch(`assets/places/${name}.bin`); if (!res.ok) throw Error(name);
    const data = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), see = new DataView(data), unitOf = see.getFloat32(0, true), trees = [];
    for (let p = 8; p < data.byteLength;) {
      const shape = see.getUint8(p), tone = see.getUint8(p + 1) / 255, kind = PLAIN + see.getUint16(p + 2, true), n = see.getUint32(p + 4, true), d = new Int16Array(data, p + 8, n), q = (i) => d[i] * unitOf;
      p += 8 + n * 2; p += (4 - p % 4) % 4;
      if (shape === 0) for (let i = 0; i < n; i += 6) {
        const tower = name === "ago" && q(i + 1) > 205 && Math.abs(tone - 0.6) < 0.01; // the blocks down the street get windows of their own
        if (!tower || q(i + 4) > 5) k.add(cube, q(i), q(i + 1), q(i + 2), tower ? pick([SLAB, CONDO, STONE, GLASS]) : kind, q(i + 3), q(i + 4), q(i + 5), tone);
      }
      else if (shape === 1) {
        const earth = name === "valley" && Math.abs(tone - 0.3) < 0.01, v = k.soup(name === "ago" && Math.abs(tone - 0.13) < 0.01 ? ROAD : tone, earth ? EARTH : kind); if (earth) for (let i = 2; i < n; i += 3) d[i] = Math.min(d[i], 37.2 / unitOf); for (let i = 0; i < n; i += 9) flatten([[q(i), q(i + 1), q(i + 2)], [q(i + 3), q(i + 4), q(i + 5)], [q(i + 6), q(i + 7), q(i + 8)]], v); }
      else for (let i = 0; i < n; i += 4) trees.push([q(i), q(i + 1), q(i + 2), q(i + 3)]);
      await breathe();
    }
    trees.forEach(([x, y, z, h], i) => k.tree(x, y, z, h, i * 0.37 % 1));
  };

  /* The station: street building, stairs and escalators, ticket hall, a second flight down, platform. The far end mirrors it */
  const HALL = 8, station = (k) => {
    for (const [o, way] of [[-14, -1], [101, 1]]) {
      const Y = (v) => o + way * v, box = (x0, x1, a, b, z0, z1, ...r) => k.box(x0, x1, Math.min(Y(a), Y(b)), Math.max(Y(a), Y(b)), z0, z1, ...r), beam = (a, b, ...r) => k.beam([a[0], Y(a[1]), a[2]], [b[0], Y(b[1]), b[2]], ...r), quad = (P, ...r) => k.quad(P.map(([x, v, z]) => [x, Y(v), z]), ...r);
      const flightOf = (v0, z0, z1) => { // stairs up the middle, an escalator either side
        const run = (z1 - z0) * 1.732, n = Math.round((z1 - z0) / 0.2);
        for (let i = 0; i < n; i++) {
          const a = v0 + run * i / n, b = v0 + run * (i + 1) / n, z = z0 + (z1 - z0) * (i + 1) / n;
          box(-0.95, 0.95, a, b, z - 0.5, z, 0.62); box(-0.95, 0.95, a, a + 0.09, z - 0.03, z + 0.012, 0.06);
          for (const m of [-1, 1]) { box(m * 1.45, m * 2.45, a, b - 0.02, z - 0.5, z, 0.2); box(m * 1.45, m * 2.45, a, a + 0.1, z - 0.03, z + 0.014, 0.9); }
        }
        for (const m of [-1, 1]) {
          for (const x of [1.3, 2.6]) { quad([[m * x, v0 - 0.8, z0 + 0.1], [m * x, v0 + run, z1 + 0.1], [m * x, v0 + run, z1 + 0.95], [m * x, v0 - 0.8, z0 + 0.95]], 0.55, PANE); beam([m * x, v0 - 1, z0 + 0.98], [m * x, v0 + run + 1, z1 + 0.98], 0.11, 0.05); beam([m * x, v0 - 1, z0 + 0.06], [m * x, v0 + run + 1, z1 + 0.06], 0.26, 0.7); }
          beam([m * 0.98, v0, z0 + 0.95], [m * 0.98, v0 + run, z1 + 0.95], 0.06, 0.85);
          quad([[m * 3.4, v0 - 0.4, z0 - 0.5], [m * 3.4, v0 + run, z1 - 0.5], [m * 3.4, v0 + run, z1 + 5], [m * 3.4, v0 - 0.4, z0 + 5]], 0.66);
          for (let i = 0; i < 5; i++) { const v = v0 + run * (i + 0.5) / 5, z = z0 + (z1 - z0) * (i + 0.5) / 5; box(m * 3.32, m * 3.4, v - 0.75, v + 0.75, z + 1.5, z + 2.7, 0.3 + 0.12 * (i % 3)); }
          beam([m * 3.3, v0, z0 + 3.4], [m * 3.3, v0 + run, z1 + 3.4], 0.14, 1, LIT);
        }
        return run;
      };
      const run = flightOf(0, 0, HALL), top = 60.1 - (FLOOR - HALL) * 1.732; flightOf(top, HALL, FLOOR);
      // Platform behind the picture: floor, walls, the tunnel mouths
      box(-3.66, 3.66, -1.5, 3, -0.6, 0, 0.6); box(-3.66, -2.65, 0, 30, -0.6, 0, 0.5); box(2.65, 3.66, 0, 30, -0.6, 0, 0.5);
      if (way < 0) { box(-3.66, 3.66, -11, -1.5, -0.6, 0, 0.6); box(-3.66, 3.66, -11, 0, 4.7, 5, 0.42); for (const m of [-1, 1]) { box(m * 7.3, m * 7.5, -11, 60, -1.5, 6.4, 0.42); box(m * 3.7, m * 7.3, -11, 60, -1.6, -1.25, 0.1); box(m * 3.7, m * 7.3, -11, 60, 4.6, 4.9, 0.25); box(m * 3.2, m * 3.5, -11, 30, 4.1, 4.2, 1, LIT); for (const q of [-0.75, 0.75]) box(m * 5.32 + q - 0.04, m * 5.32 + q + 0.04, -11, 60, -1.12, -0.96, 0.75); for (let v = -11; v < 40; v += 3.6) box(m * 7.28, m * 7.3, v, v + 0.05, -1.2, 4.6, 0.15); } }
      else box(-3.66, 3.66, -3, 0, 4.7, 5, 0.42);
      for (const m of [-1, 1]) for (let v = 0; v < 28; v += 5.5) box(m * 3.45, m * 3.66, v, v + 0.3, 0, 4.7, 0.35);
      // Ticket hall
      const a = run, b = top; box(-13, 13, a, b + 14, HALL - 0.5, HALL, 0.66); box(-13, 13, a - 2, b, 13, 13.4, 0.55); box(-13, 13, a - 14, a, HALL - 0.5, HALL - 0.02, 0.6, WHITE);
      for (const m of [-1, 1]) {
        box(m * 13, m * 13.3, a - 2, b + 14, HALL, 13.2, 0.5); box(m * 3.4, m * 13, a - 0.3, a, HALL, 13, 0.7); box(m * 3.4, m * 13, b + 0.4, b + 0.7, HALL, 13, 0.7); box(m * 3.4, m * 3.6, a - 0.3, a + 0.2, HALL, 13, 0.3);
        for (let v = a + 2; v < b; v += 6) { box(m * 7 - 0.4, m * 7 + 0.4, v, v + 0.8, HALL, 13, 0.75); box(m * 7 - 0.42, m * 7 + 0.42, v - 0.02, v + 0.82, HALL + 2.2, HALL + 2.5, 0.2); }
        for (let v = a + 1; v < b - 1; v += 2.4) { box(m * 12.9, m * 13, v, v + 2.2, HALL + 0.6, HALL + 3.6, 0.35 + 0.35 * (Math.floor(v * 7.3) % 3) / 2); }
        for (const x of [1.6, 4.4, 9.8]) box(m * x - 0.12, m * x + 0.12, a + 0.5, b - 0.5, 12.9, 13, 1, LIT);
        for (let i = 0; i < 3; i++) { box(m * 11.6, m * 12.9, a + 5 + i * 2.6, a + 6.6 + i * 2.6, HALL, HALL + 2.1, 0.2); box(m * 11.55, m * 11.6, a + 5.2 + i * 2.6, a + 6.4 + i * 2.6, HALL + 1.1, HALL + 1.8, 0.95, LIT); }
      }
      for (let v = a + 1; v < b; v += 1.8) box(-13, 13, v, v + 0.05, HALL, HALL + 0.006, 0.4); for (let x = -12; x < 13; x += 1.8) box(x, x + 0.05, a, b, HALL, HALL + 0.006, 0.4);
      const mid = (a + b) / 2; for (let i = -6; i <= 6; i++) if (i) { const x = i * 1.35 - Math.sign(i) * 0.1; box(x - 0.14, x + 0.14, mid - 0.9, mid + 0.9, HALL, HALL + 1.05, 0.82); box(x - 0.1, x + 0.1, mid - 0.7, mid - 0.4, HALL + 1.05, HALL + 1.2, 0.1); if (Math.abs(i) > 1) box(x - Math.sign(i) * 0.65 - 0.5, x - Math.sign(i) * 0.65 + 0.5, mid - 0.03, mid + 0.03, HALL + 0.3, HALL + 1.3, 0.5, PANE); }
      // Street building: a long sloped roof of glass that drops daylight down the stairs
      const G = FLOOR, v0 = 42, v1 = 82, roof = (v) => G + 13.5 - (v - v0) * 0.2;
      box(-11, 11, v0, top - 0.6, G - 0.6, G, 0.7); box(-11, 11, 60.1, v1 + 5, G - 0.6, G, 0.7); for (const m of [-1, 1]) box(m * 3.4, m * 11, top - 0.6, 60.1, G - 0.6, G, 0.7);
      for (let x = -10.8; x < 11; x += 1.8) { beam([x, v0, roof(v0)], [x, v1 + 4, roof(v1 + 4)], 0.16, 0.92, PLAIN, 0.5); if (Math.abs(x) > 3.2) beam([x, v1, G], [x, v1, roof(v1)], 0.14, 0.85); }
      for (let v = v0; v <= v1 + 4; v += 2.2) beam([-11, v, roof(v) + 0.1], [11, v, roof(v) + 0.1], 0.1, 0.75);
      for (const m of [-1, 1]) { for (let v = v0; v <= v1; v += 2.5) beam([m * 11, v, G], [m * 11, v, roof(v)], 0.16, 0.85); for (const z of [3, 6]) beam([m * 11, v0, G + z], [m * 11, v1, G + z], 0.1, 0.75); beam([m * 11, v0, roof(v0)], [m * 11, v1 + 4, roof(v1 + 4)], 0.7, 0.9); beam([m * 3.2, v1, G], [m * 3.2, v1, G + 4.6], 0.22, 0.3); }
      beam([-11, v1, G + 4.6], [11, v1, G + 4.6], 0.24, 0.3); beam([-11, v1 + 4, roof(v1 + 4)], [11, v1 + 4, roof(v1 + 4)], 0.7, 0.9); box(-11, 11, v0 - 0.6, v0, G, roof(v0), 0.6); box(-14, 14, v0 - 12, v0 - 0.6, G - 0.4, G + 5.5, 0.55, SLAB); box(-14.4, 14.4, v0 - 12.4, v0 - 0.4, G + 5.5, G + 6.3, 0.9);
      for (const m of [-1, 1]) { quad([[m * 3.4, top - 0.6, G + 1], [m * 3.4, 60, G + 1], [m * 3.4, 60, G], [m * 3.4, top - 0.6, G]], 0.6, PANE); beam([m * 3.4, top - 0.6, G + 1.05], [m * 3.4, 60, G + 1.05], 0.09, 0.2); }
      box(-20, 20, v1 + 5, v1 + 46, G - 0.55, G - 0.3, 0.72); for (let v = v1 + 5; v < v1 + 46; v += 3) box(-20, 20, v, v + 0.08, G - 0.3, G - 0.29, 0.4); // forecourt
      for (let i = 0; i < 12; i++) k.tree((i % 2 ? 1 : -1) * rnd(9, 18), Y(v1 + 10 + i * 3), G - 0.4, rnd(6, 9));
      for (const m of [-1, 1]) for (let i = 0; i < 4; i++) { beam([m * 6, v1 + 12 + i * 9, G], [m * 6, v1 + 12 + i * 9, G + 6], 0.14, 0.15); box(m * 6 - 0.5, m * 6 + 0.5, v1 + 11.8 + i * 9, v1 + 12.2 + i * 9, G + 6, G + 6.15, 1, LIT); }
    }
    // Trains cross over the top here for real: the GO line on its bank, with a long green double-decker waiting
    const G = FLOOR; k.box(-420, 420, 36, 52, G - 0.4, G + 2.2, 0.35); for (const y of [40.5, 47]) for (const q of [-0.75, 0.75]) k.box(-420, 420, y + q - 0.06, y + q + 0.06, G + 2.2, G + 2.45, 0.75); k.box(-90, 90, 53, 58, G - 0.4, G + 3.2, 0.7); for (let x = -80; x < 90; x += 16) { k.box(x, x + 10, 54, 57, G + 6.2, G + 6.5, 0.9); k.box(x + 4.8, x + 5.2, 55, 55.4, G + 3.2, G + 6.2, 0.3); }
    for (let i = -3; i < 5; i++) { const x = i * 26.4; k.box(x, x + 25.6, 45.5, 48.5, G + 2.9, G + 7.6, 0.8); k.box(x + 2, x + 23.6, 45.44, 48.56, G + 3.6, G + 4.6, 0.06); k.box(x + 2, x + 23.6, 45.44, 48.56, G + 5.7, G + 6.7, 0.06); k.box(x, x + 25.6, 45.45, 48.55, G + 4.8, G + 5.3, 0.34); }
    // Downsview Park round about: hangars left from the airfield, trees, a pond of grass
    for (const [x, y, w, d] of [[150, -190, 70, 46], [240, -190, 70, 46], [170, -90, 90, 60]]) { k.add(cube, x, y, G - 0.4, SLAB, w, d, 11); k.add(rounds, x, y, G + 5, WHITE, w * 0.98, d * 1.02, 12); }
    for (let i = 0; i < 260; i++) { const x = rnd(-230, 230), y = rnd(-330, 420); if (Math.abs(x) > 26 && (y < 28 || y > 66) && !(x > 90 && y < -30)) k.tree(x, y, G - 0.4, rnd(7, 14)); }
  };

  // The community centre wrapped round the library: glass atrium, gym and pool blocks, white fins
  const centre = (k) => {
    k.box(-9.5, 9.5, -30, -2.9, -0.3, -0.03, 0.62); for (let y = -30; y < -3; y += 1.5) k.box(-9.5, 9.5, y, y + 0.04, -0.03, -0.02, 0.35); for (let x = -9; x < 9.5; x += 1.5) k.box(x, x + 0.04, -30, -3, -0.03, -0.02, 0.35);
    k.box(-9.5, 9.5, -30, -2.9, 14, 14.5, 0.75); for (const x of [-6, -2, 2, 6]) k.box(x - 0.08, x + 0.08, -29, -4, 13.9, 14, 1, LIT); // the atrium: tall, lit, with the big stair along its right side
    for (let i = 0; i < 26; i++) { k.box(4.6, 8.4, -28 + i * 0.75, -27.25 + i * 0.75, i * 0.26 - 0.1, i * 0.26 + 0.26, 0.72); k.box(4.6, 8.4, -28 + i * 0.75, -27.93 + i * 0.75, i * 0.26 + 0.24, i * 0.26 + 0.27, 0.3); } k.beam([4.5, -28, 1.2], [4.5, -8.5, 8], 0.09, 0.2); for (let i = 0; i < 14; i++) k.beam([4.5, -28 + i * 1.5, i * 0.52], [4.5, -28 + i * 1.5, i * 0.52 + 1.1], 0.05, 0.3);
    k.box(-8.6, 8.6, -3.3, -3, 7.2, 14, 0.8); k.box(-8.6, -3.4, -3.3, -3, 0, 7.2, 0.55, PANE); k.box(3.4, 8.6, -3.3, -3, 0, 7.2, 0.8); for (const x of [-3.4, 3.4]) k.box(x - 0.15, x + 0.15, -3.4, -2.9, 0, 7.2, 0.2); k.box(-3.4, 3.4, -3.4, -2.9, 5, 7.2, 0.45);
    k.box(-2.4, 1.2, -13, -12.2, 0, 1.1, 0.4); k.box(-8, -4.2, -16, -14, 0, 0.5, 0.35); k.box(-8, -4.2, -21, -19, 0, 0.5, 0.35);
    for (let x = -9.4; x < 9.6; x += 1.45) if (Math.abs(x) > 3) k.box(x - 0.06, x + 0.06, -30.2, -30, 0, 14, 0.85); for (const z of [4.8, 9.4, 14]) k.box(-9.5, 9.5, -30.2, -30, z, z + 0.16, 0.85); k.box(-3, -2.8, -30.3, -29.9, 0, 4.8, 0.2); k.box(2.8, 3, -30.3, -29.9, 0, 4.8, 0.2); k.box(-5, 5, -35, -30, 4.8, 5.2, 0.9);
    for (let y = -30; y < -3; y += 2.2) k.box(-9.6, -9.5, y, y + 0.12, 0, 14, 0.85);
    const mass = (x, y, z, w, d, h, m) => { k.add(cube, x, y, z, m, w, d, h); k.add(cube, x, y, z + h, WHITE, w + 0.8, d + 0.8, 0.9); };
    mass(-0.4, 22, 7.35, 19.4, 50, 10, FINS); mass(34, 4, 0, 49, 66, 14, GLASS); mass(28, -6, 14.9, 34, 44, 7, FINS); mass(40, 50, 0, 36, 24, 9, SLAB); k.box(-10, 60, -30, 47, 18.3, 18.5, 0.6, WHITE);
    for (let y = -26; y < 36; y += 2.4) k.box(58.6, 59.4, y, y + 0.4, 0, 14.4, 0.95); for (let i = 0; i < 6; i++) k.add(cube, 20 + i * 6, 5 + (i % 2) * 12, 22.8, ROOF, 4, 3, 2.4);
    k.box(-60, 64, 47.3, 78, -0.6, -0.34, 0.7); for (let y = 48; y < 78; y += 3) k.box(-60, 64, y, y + 0.08, -0.34, -0.33, 0.4); k.box(-16, 16, -64, -30, -0.6, -0.31, 0.7);
    for (let i = 0; i < 90; i++) { const x = rnd(-110, 90), y = rnd(80, 190); if (Math.abs(x) > 9) k.tree(x, y, -0.4, rnd(6, 12)); } for (let i = 0; i < 26; i++) k.tree(rnd(-90, -40), rnd(-60, 70), -0.4, rnd(7, 12)); for (let i = 0; i < 14; i++) k.tree(pick([-1, 1]) * rnd(9, 26), rnd(-90, -44), -0.4, rnd(6, 9));
  };

  // Dundas Street on the way in, and what stands round the gallery
  const street = (k) => {
    k.box(-11, 6, -420, -12, -0.1, -0.005, ROAD); k.box(6, 14, -420, -12, -0.1, 0.16, 0.5); k.box(-19, -11, -420, -12, -0.1, 0.16, 0.5); for (const c of [-8.3, -4.7]) for (const q of [-0.75, 0.75]) k.box(c + q - 0.05, c + q + 0.05, -420, -12, 0, 0.03, 0.85); k.beam([-8.3, -420, 5.76], [-8.3, -12, 5.76], 0.04, 0.05); k.beam([-4.7, -420, 5.76], [-4.7, -12, 5.76], 0.04, 0.05);
    for (const side of [-1, 1]) for (let y = -420; y < (side < 0 ? 10 : -16);) {
      const w = rnd(6, 9), h = rnd(8.5, 15), face = side < 0 ? -17 : 15, x = face + side * 8;
      k.add(cube, x, y + w / 2, 0, BRICK + Math.floor(rnd(0, 3)), 16, w - 0.1, h); k.add(cube, x - side * 0.2, y + w / 2, h, WHITE, 16.6, w, 0.7); k.add(cube, x - side * 0.1, y + w / 2, 0, SHOP, 16.1, w - 0.8, 3.6); k.add(wedge, face - side * 0.9, y + w / 2, 3.1, WHITE, side * 2, w - 1, 1.1); if (rnd() < 0.5) k.add(gable, x, y + w / 2, h, TILES, 16, w - 0.4, 3); k.add(cube, x + rnd(-4, 4), y + w / 2, h, ROOF, 3, 2, 2); y += w;
    }
    for (let i = 0; i < 24; i++) { const y = -400 + i * 16; for (const x of [-12, 7]) { k.beam([x, y, 0], [x, y, 8.6], 0.18, 0.05); if (i % 2) k.tree(x + (x > 0 ? 1.4 : -1.4), y + 8, 0.1, 6); } }
    for (let i = 0; i < 14; i++) { const x = i % 2 ? 1.2 : 4.4, y = -390 + i * 27 + rnd(0, 9); k.box(x - 0.9, x + 0.9, y, y + 4.4, 0.35, 1.05, rnd(0.1, 0.9)); k.box(x - 0.78, x + 0.78, y + 0.9, y + 3.3, 1.05, 1.6, 0.05, PANE); }
    // OCAD's spotted table top on its coloured pencils, one block south
    const X = 118, Y = 92; for (let i = 0; i < 12; i++) k.beam([X - 11 + (i % 2) * 22 + rnd(-3, 3), Y - 36 + i * 6.5, 0], [X - 11 + (i % 2) * 22 + rnd(-5, 5), Y - 36 + i * 6.5 + rnd(-6, 6), 26], 0.9, pick([0.2, 0.4, 0.7]));
    k.box(X - 15, X + 15, Y - 42, Y + 42, 26, 35, 0.95); for (let i = 0; i < 54; i++) { const z = 27 + rnd(0, 6), y = Y - 41 + rnd(0, 79), x = rnd(-14, 11), s = rnd(1, 2.4); for (const m of [-1, 1]) k.box(X + m * 15, X + m * 15.08, y, y + s, z, z + s * 0.8, 0.05); k.box(X + x, X + x + s, Y - 42.08, Y - 42, z, z + s * 0.8, 0.05); k.box(X + x, X + x + s, y, y + s, 35, 35.06, 0.05); } k.add(cube, X, Y, 0, OLD, 26, 60, 16);
    for (let i = 0; i < 46; i++) k.tree(rnd(70, 98), rnd(24, 140), 0, rnd(8, 13)); // Grange Park
  };

  // The ravine: the picture's own ground sits in the middle of this, and its rim meets the streets
  const river = (y) => -10 + 9 * Math.sin(y * 0.028) - y * 0.09;
  const depth = (x, y) => Math.min(38, -1.2 + 3.2 * (1 - Math.exp(-(((x - river(y)) / 8.5) ** 2))) + Math.max(0, Math.abs(x + 30) - 105) * 0.33 + Math.max(0, Math.abs(y - 70) - 620) * 0.22);
  const ravine = (k) => {
    // Columns follow the river, close together at its banks
    const off = [-9, -7.4, -5, 0, 5, 7.4, 9, 13, 20, 30, 44, 62, 85, 110, 140, 175, 210, 250, 300], cols = [...off.slice(7).reverse().map((v) => -v), ...off], NY = 150, v = k.soup(0.3, EARTH);
    const P = (i, j) => { const y = -760 + 1660 * j / NY, x = Math.max(-270, Math.min(210, river(y) + cols[i])), inside = y > -8 && y < 245 && Math.abs(x + 6) < 26 + y * 1.2; return [x, y, depth(x, y) - (inside ? 1.8 : 0)]; };
    for (let j = 0; j < NY; j++) for (let i = 0; i < cols.length - 1; i++) flatten([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], v);
    for (let y = -640; y < 680; y += 5) { const a = river(y), b = river(y + 5); k.quad([[a - 6.6, y, 0.3], [a + 6.6, y, 0.3], [b + 6.6, y + 5, 0.3], [b - 6.6, y + 5, 0.3]], 0.62, WATER); }
    for (let i = 0; i < 260; i++) { const y = -520 + i * 1.95, x = river(y) + pick([-1, 1]) * rnd(8.5, 13); if (Math.abs(x) > 5 && y < -14) k.add(grove, x, y, depth(x, y) - 0.5, LEAF, ...[0, 0, 0].fill(rnd(1.4, 3.4)), rnd()); } // bushes along the bank
    for (let i = 0; i < 1000; i++) { const y = rnd(-720, 860), x = rnd(-250, 190); if (Math.abs(x - river(y)) < 13 || (y > -60 && y < 370 && Math.abs(x + 6) < 60 + y) || (y > -420 && y <= -10 && Math.abs(x - 2) < 11 + Math.max(0, y + 60) * 0.3)) continue; const o = (x + 6) * 0.31 + (y - 62) * 0.95; if (Math.abs(o) < 24) continue; k.tree(x, y, depth(x, y) - 0.4, rnd(9, 16)); }
  };

  // Landmarks passed on the way, on the map itself
  const sights = kit(), lay = (lat, lon, plan) => { const [x, y] = at(lat, lon); plan((shape, dx, dy, z, m, w, d, h) => sights.add(shape, x + dx, y + dy, z - 0.4, m, w, d, h)); };
  lay(43.678, -79.4094, (p) => { p(cube, 0, 0, 0, OLD, 58, 30, 20); p(cube, 0, 0, 20, WHITE, 59, 31, 1); p(gable, 0, 4, 20, TILES, 50, 24, 10); for (const [x, y, h] of [[-26, -13, 40], [24, -14, 32], [-8, -15, 27], [10, -15, 27]]) { p(rounds, x, y, 0, OLD, 9, 9, h); p(rounds, x, y, h, WHITE, 10.4, 10.4, 1.4); p(pyramid, x, y, h + 1, COPPER, 9, 9, 11); } }); // Casa Loma
  lay(43.6623, -79.3915, (p) => { p(cube, 0, 0, 0, OLD, 132, 26, 24); p(gable, 0, 0, 24, COPPER, 132, 28, 10); for (const x of [-52, 52]) { p(cube, x, -4, 0, OLD, 26, 40, 28); p(pyramid, x, -4, 28, COPPER, 26, 40, 16); } p(cube, 0, -6, 0, OLD, 34, 38, 38); for (const x of [-13, 13]) { p(cube, x, -20, 0, OLD, 9, 9, 46); p(pyramid, x, -20, 46, COPPER, 10, 10, 9); } p(pyramid, 0, -4, 38, COPPER, 30, 34, 14); }); // Queen's Park
  lay(43.6645, -79.3995, (p) => { p(eights, 0, 0, 0, SLAB, 84, 84, 20); p(eights, 0, 0, 20, SLAB, 62, 62, 14); p(eights, 0, 0, 34, SLAB, 78, 78, 22); p(eights, 0, 0, 56, WHITE, 80, 80, 3); p(cube, 40, -34, 0, SLAB, 20, 20, 50); }); // Robarts Library
  lay(43.6534, -79.3841, (p) => { p(cube, 0, 0, 0, WHITE, 100, 70, 6); p(rounds, 0, -2, 12, WHITE, 38, 38, 7); p(rounds, 0, -2, 6, GLASS, 18, 18, 6); for (const [s, n, h] of [[1, 13, 99], [-1, 11, 79]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.2, r = 41; p(cube, s * r * Math.cos(a), r * Math.sin(a) * 1.05, 6, i % 2 ? GLASS : SLAB, 8.6, 9, h - 6); } }); // City Hall
  lay(43.7255, -79.452, (p) => { p(cube, 0, 0, 0, SLAB, 330, 130, 16); p(cube, -90, 40, 16, WHITE, 90, 40, 5); p(cube, 60, -20, 16, GLASS, 160, 12, 6); p(cube, 130, 60, 0, SLAB, 80, 80, 22); }); // Yorkdale
  lay(43.742, -79.4745, (p) => { for (let i = 0; i < 4; i++) { p(cube, i * 95 - 150, 0, 0, SLAB, 86, 150, 20); p(gable, i * 95 - 150, 0, 20, WHITE, 86, 150, 9); } }); // aircraft works at Downsview
  lay(43.768, -79.4128, (p) => { p(cube, 0, 0, 0, STONE, 60, 60, 74); p(cube, 0, 70, 0, GLASS, 52, 44, 92); p(cube, 70, -40, 0, OLD, 44, 44, 60); }); // North York Centre
  const land = tiles(cube, sights.lists.get(cube)).map((t) => t.draw).concat([...sights.lists].filter(([v]) => v !== cube).map(([v, l]) => batch(v, l)));

  /* ---------- Everything in between: homes, towers and trees worked out on the graphics card, always just round the drone ---------- */
  const CARPET = VERTEX.replace("layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 c;", `
    uniform sampler2D atlas; uniform vec4 core[${TALL.length}]; uniform vec3 clear[16]; uniform vec2 base; uniform ivec2 span; uniform float layer, rise; ${NOISE}`)
    .replace(/void main\(\) \{[\s\S]*$/, `
    float height(vec2 q) { float h = 0.; for (int i = 0; i < ${TALL.length}; i++) { vec2 d = (q - core[i].xy) / core[i].w; h = max(h, core[i].z * exp(-dot(d, d) * .5)); } return h; }
    void main() {
      int per = layer < .5 ? 18 : layer < 1.5 ? 2 : 16, tile = gl_InstanceID / per, k = gl_InstanceID % per;
      vec2 t = base + vec2(tile % span.x, tile / span.x), corner = vec2(${STREET}., 3890.) + t * vec2(90., 130.), q; bool top = gl_VertexID >= 36;
      float h1 = hash(t * .371 + float(k) * .77), h2 = hash(t * .173 + float(k) * 1.31 + 5.), h3 = hash(t * .619 + float(k) * .29 + 9.); vec3 size, home; vec3 part = p; float kind;
      if (layer < .5) { // homes, back to back along each block
        float side = float(k / 9), row = float(k % 9); size = vec3(13. + 6. * h1, 9.4 + h2, 6.2 + 3. * h3); q = corner + vec2(mix(17. + size.x * .5, 73. - size.x * .5, side), 12. + (row + .5) * 11.8);
        if (h2 > .86) size.z = 11. + 7. * h1;
        kind = h2 > .86 ? 11. : 13.; if (top) { size.xy += h2 > .86 ? vec2(.6) : vec2(1.4, 1.); part.z = h2 > .86 ? p.z * .06 : p.z * .5; }
      } else if (layer < 1.5) { q = corner + vec2(45. + 12. * (h1 - .5), k == 0 ? 34. : 92.); size = vec3(24. + 12. * h1, 22. + 10. * h3, 0.); kind = 11.; }
      else { q = corner + vec2(8. + 74. * h1, 130. * h2); size = vec3(7. + 5. * h3); kind = 17.; }
      vec4 m = textureLod(atlas, (q + vec2(10000., 1500.)) / 20480., 0.); vec2 g = vec2(4., 0) / 2048.; vec2 uv = (q + vec2(10000., 1500.)) / 20480.;
      float road = max(m.r, max(textureLod(atlas, uv, 1.).r, .0)), away = distance(q, eye.xy), high = height(q), alive = 1.;
      if (road > .2 || m.b > .3 || q.y < 2660.) alive = 0.;
      for (int i = 0; i < 16; i++) if (distance(q, clear[i].xy) < clear[i].z) alive = 0.;
      if (layer < 1.5 && m.g > .3) alive = 0.;
      if (layer < .5) { if (high > 26.) alive = 0.; size.z *= 1. - smoothstep(1350., 1750., away); }
      else if (layer < 1.5) {
        float lone = step(.972, h2) * 46. * step(high, 26.); size.z = high > 26. ? high * (.35 + .85 * h3) : lone + lone * .4 * h1; if (size.z < 14.) alive = 0.;
        size.z *= 1. - smoothstep(3900., 4700., away); if (top) { size.xy *= vec2(.55, .6); part.z = p.z * .06 + .999; } 
      } else { if (m.g < .4 && (h3 > .62 || high > 26.)) alive = 0.; if (m.g > .4) size *= 1.4; size *= 1. - smoothstep(620., 900., away); }
      size.z *= rise; if (layer < .5 && top) part.z = part.z + 1.;
      vec3 e = part * size; home = vec3(q, -.4 + (layer > 1.5 ? 1.6 : 0.)); if (alive * rise < .02 || size.z < .4) e = vec3(0, 0, -900);
      mat = layer < .5 ? (top ? int(kind) : 14 + int(h1 * 2.99)) : layer < 1.5 ? (top ? 8 : int[8](4, 3, 4, 0, 6, 4, 5, 1)[int(h1 * 7.99)]) : 17;
      norm = side = normalize(n / max(size, vec3(.01))); spot = home + e; rest = spot; heart = q; girth = size.xy; id = h3; toward = eye - spot;
      shade = sunview * vec4(spot + norm * 1.1, 1); gl_Position = view * vec4(spot.xy, spot.z * flip, 1);
    }`);
  const carpet = build(CARPET, FRAGMENT), under = build(CARPET, "#version 300 es\nprecision mediump float; void main() {}");
  const twoBoxes = [...cube, ...cube], house = [...cube, ...gable];
  const vaos = [house, twoBoxes, lump.map((v, i) => i % 6 === 2 ? v + 0.5 : v)].map((v) => {
    const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    [0, 1].forEach((i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }); gl.bindVertexArray(null); trash.push(() => { gl.deleteVertexArray(a); gl.deleteBuffer(b); }); return { a, n: v.length / 6 };
  });
  const plane = []; face(plane, [0, 0, 1], [-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]);
  const ground = batch(plane, [240, 11745, -0.4, 26, 20480, 20000, 1, 0, -9, 0, 1, 999]);

  /* ---------- Loading a place ---------- */
  const extras = [null, station, centre, street, ravine], ready = {};
  const prepare = (n) => n ? ready[n] ||= (async () => { const k = kit(); extras[n](k); await fetchScene(PLACES[n].name, k); const draws = k.done(); trash.push(() => {}); return draws; })() : null;

  /* ---------- The routes ---------- */
  const S = PLACES[1], L = PLACES[2], A = PLACES[3], V = PLACES[4], up = (lat, lon, z) => [...at(lat, lon), z];
  // Where to pass, and how fast in metres a second. The first and last points come from the pictures themselves
  const ROUTES = [
    [ // off the lake, between the tower and the banks, over the city to Downsview, in at the doors and down the escalators
      [[-40, 700, 60], 260], [[-170, 1560, 215], 430], [[-300, 2400, 370], 900], [up(43.678, -79.4094, 430), 1900], [up(43.7255, -79.449, 480), 2300], [S.to([-60, -1700, FLOOR + 230]), 1100], [S.to([0, -560, FLOOR + 62]), 330], [S.to([0, -190, FLOOR + 9]), 95], [S.to([0, -98, FLOOR + 2.4]), 34],
      [S.to([0, -76, FLOOR + 2.3]), 22], [S.to([0, -61, HALL + 2.2]), 20], [S.to([0, -45, HALL + 2]), 22], [S.to([0, -29, HALL + 2.1]), 20], [S.to([0, -13, 2.1]), 18],
    ],
    [ // along the platform, up the far escalators, out, and east across North York
      [S.to([0, 60, 2]), 34], [S.to([0, 99, 2.1]), 24], [S.to([0, 116, HALL + 2.2]), 22], [S.to([0, 132, HALL + 2]), 24], [S.to([0, 148, HALL + 2.1]), 22], [S.to([0, 162, FLOOR + 2.4]), 26], [S.to([0, 186, FLOOR + 2.8]), 40], [S.to([20, 300, FLOOR + 40]), 150], [S.to([420, 760, FLOOR + 210]), 700],
      [up(43.766, -79.443, 330), 1500], [up(43.7745, -79.4105, 330), 1500], [L.to([210, -1050, 230]), 800], [L.to([10, -420, 58]), 260], [L.to([0, -120, 7]), 75], [L.to([0, -32, 2.3]), 28], [L.to([-0.3, -12, 2.1]), 18],
    ],
    [ // through the reading room, out through the open window, and all the way down Yonge to the gallery
      [L.to([0.02, 30, 1.8]), 24], [L.to([0.02, 46, 1.75]), 26], [L.to([0, 84, 5]), 50], [L.to([-6, 240, 80]), 240], [L.to([60, 900, 260]), 900], [up(43.732, -79.399, 420), 2100], [up(43.7, -79.4045, 400), 2000], [up(43.6765, -79.4085, 230), 1000], [A.to([170, -900, 150]), 520], [A.to([20, -560, 58]), 260], [A.to([1.5, -330, 14]), 110], [A.to([0.5, -120, 3.6]), 52], [A.to([-1.6, -30, 2.2]), 24],
    ],
    [ // up Dundas past the glass, over to the ravine, and in low along the river
      [A.to([0.4, 34, 3]), 26], [A.to([1, 92, 36]), 80], [A.to([-6, 186, 128]), 210], [A.to([-20, 560, 215]), 520], [up(43.6615, -79.3695, 260), 760], [V.to([60, -1250, 330]), 620], [V.to([20, -620, 130]), 330], [V.to([4, -260, 24]), 130], [V.to([1, -70, 6]), 42],
    ],
    [ // under the arch, up and round, down past the tower, then backwards out over the lake with the city opening up in front
      [V.to([-2, 36, 8]), 34], [V.to([-14, 78, 13]), 60], [V.to([-34, 240, 60]), 170], [V.to([40, 620, 200]), 420], [up(43.6765, -79.382, 330), 640], [[330, 3700, 390], 620], [[40, 2760, 345], 330], [[-130, 2260, 300], 200], [[-190, 1800, 235], 170], [[-150, 1250, 150], 210], [[-40, 500, 48], 200],
    ],
  ];
  const SECONDS = [18, 17, 16, 13, 15];
  const RATE = 60, turnTo = (d) => { const u = unit(d); return [Math.atan2(u[0], u[1]), Math.asin(u[2])]; };
  const plan = (leg) => {
    const from = final(leg), to = final((leg + 1) % 5), keys = [[from.pos, ROUTES[leg][0][1]], ...ROUTES[leg], [to.pos, leg === 4 ? 190 : 18]].map(([p, v]) => ({ p, v })), flatDir = (c) => { const d = sub(c.look, c.pos); d[2] = 0; return unit(d); };
    // Direction at each point leans towards its nearer neighbour, so straight halls stay straight between long hops
    keys.forEach((k, i) => { if (!i) k.d = flatDir(from); else if (i === keys.length - 1) k.d = flatDir(to).map((v) => leg === 4 ? -v : v); else { const a = sub(k.p, keys[i - 1].p), b = sub(keys[i + 1].p, k.p), la = Math.hypot(...a), lb = Math.hypot(...b); k.d = unit(a.map((v, n) => v / la / la + b[n] / lb / lb)); } });
    const line = []; let run = 0;
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i], l = Math.hypot(...sub(b.p, a.p)), N = 90;
      for (let j = i === 1 ? 0 : 1; j <= N; j++) {
        const u = j / N, p = a.p.map((v, n) => (2 * u ** 3 - 3 * u * u + 1) * v + (u ** 3 - 2 * u * u + u) * l * a.d[n] + (3 * u * u - 2 * u ** 3) * b.p[n] + (u ** 3 - u * u) * l * b.d[n]);
        if (line.length) run += Math.hypot(...sub(p, line.at(-1).p)); line.push({ p, s: run, v: a.v ** (1 - u) * b.v ** u });
      }
    }
    // Let speed only change as fast as a fearless drone could manage, and start and stop at rest
    // The sky part is then paced so the whole flight takes about as long as it should
    const natural = line.map((k) => k.v), timed = (haste) => {
    const PUSH = 420 * haste ** 1.7; line.forEach((k, i) => { k.v = natural[i] < 60 ? natural[i] * 1.25 : natural[i] * (1.25 + (haste - 1.25) * smooth(60, 260, natural[i])); });
    const sweep = (list) => { for (let i = 1; i < list.length; i++) { const ds = Math.abs(list[i].s - list[i - 1].s), hold = 40 + (PUSH - 40) * smooth(40, 110, list[i - 1].v); list[i].v = Math.min(list[i].v, Math.sqrt(list[i - 1].v ** 2 + 2 * hold * ds)); } };
    line[0].v = 1.2; sweep(line); line.reverse(); line[0].v = 0.8; sweep(line); line.reverse();
    let clock = 0; line.forEach((k, i) => { if (i) clock += 2 * (k.s - line[i - 1].s) / (k.v + line[i - 1].v); k.t = clock; });
    return clock; };
    let slow = 1, quick = 12; for (let i = 0; i < 14; i++) { const m = Math.sqrt(slow * quick); if (timed(m) > SECONDS[leg]) slow = m; else quick = m; }
    const T = timed(quick), count = Math.ceil(T * RATE); let j = 1;
    const place = [...Array(count + 1)].map((_, i) => { const t = Math.min(T, i / RATE); while (j < line.length - 1 && line[j].t < t) j++; const a = line[j - 1], b = line[j], u = Math.min(1, (t - a.t) / Math.max(1e-6, b.t - a.t)); return a.p.map((v, n) => v + (b.p[n] - v) * u); });
    // Look where it is about to be, a little lower when high up; ease out of one picture and into the next
    const ends = [turnTo(sub(from.look, from.pos)), turnTo(sub(to.look, to.pos))]; let last = ends[0][0];
    const wrap = (a, near) => a + Math.round((near - a) / 6.28319) * 6.28319;
    const facing = place.map((p, i) => {
      const t = i / RATE, q = place[Math.min(count, i + 36)], d = sub(q, p), start = smooth(0.1, 1.5, t), stop = smooth(T - 1.9, T - 0.35, t);
      let [yaw, pitch] = Math.hypot(...d) > 0.4 ? turnTo(d) : [last, 0]; yaw = last = wrap(yaw, last); pitch = Math.max(-0.75, Math.min(0.5, pitch * 0.85 - 0.2 * smooth(60, 330, p[2])));
      if (leg === 4 && t > 5) { const w = smooth(1980, 1180, p[1]), [Y, P] = turnTo(sub([20, 2100, 120], p)); let near = wrap(Y, yaw); if (near < yaw) near += 6.28319; yaw += (near - yaw) * w; pitch += (P - pitch) * w; }
      yaw = ends[0][0] + (yaw - ends[0][0]) * start; pitch = ends[0][1] + (pitch - ends[0][1]) * start; const h = wrap(ends[1][0], yaw);
      return [yaw + (h - yaw) * stop, pitch + (ends[1][1] - pitch) * stop];
    });
    const soften = (list, wide) => list.map((v, i) => { const w = Math.min(wide, i, list.length - 1 - i); if (w < 1) return v; let sum = v.map(() => 0), all = 0; for (let k = -w; k <= w; k++) { const g = Math.exp(-((k / w * 2) ** 2) / 2); all += g; list[i + k].forEach((x, n) => { sum[n] += x * g; }); } return sum.map((x) => x / all); });
    const steady = soften(soften(facing, 22), 14), bank = soften(steady.map((v, i) => { const rate = ((steady[i + 1] ?? v)[0] - (steady[i - 1] ?? v)[0]) * RATE / 2; return [Math.max(-0.62, Math.min(0.62, rate * 0.5)) * smooth(0, 1, i / RATE) * smooth(0, 1, T - i / RATE)]; }), 18);
    return { T, from, to, place, steady, bank, heading: [ends[0][0], wrap(ends[1][0], steady.at(-1)[0])] };
  };
  const plans = {}, route = (leg) => plans[leg + (tall() ? "t" : "")] ||= plan(leg);
  const camera = (r, t) => {
    const x = Math.min(r.place.length - 1.001, Math.max(0, t * RATE)), i = Math.floor(x), u = x - i, mix = (l) => l[i].map((v, n) => v + (l[i + 1][n] - v) * u);
    const pos = mix(r.place), [yaw, pitch] = mix(r.steady), [roll] = mix(r.bank);
    return { pos, look: [pos[0] + Math.sin(yaw) * Math.cos(pitch), pos[1] + Math.cos(yaw) * Math.cos(pitch), pos[2] + Math.sin(pitch)], roll, yaw, pitch };
  };

  await breathe();
  gl.activeTexture(gl.TEXTURE3);
  // Nothing is planted where a place already stands, or where the drone comes in low
  const clears = [[S, 0, 40, 330], [L, 20, 40, 150], [L, 0, -150, 60], [L, 0, -240, 60], [L, 0, -330, 55], [L, 0, -420, 45], [A, 14, 100, 160], [A, -3, -70, 60], [A, -3, -170, 60], [A, -3, -280, 60], [A, -3, -390, 60], [V, -30, 70, 330], [V, -30, -340, 270], [V, -30, -640, 270], [V, -30, 480, 270], [V, -30, 780, 270]].map(([p, x, y, r]) => [...p.to([x, y]).slice(0, 2), r]);
  const pit = (p, y) => [...p.to([0, y]).slice(0, 2), p.dir[0], p.dir[1]], pits = [...pit(S, -68), ...pit(S, 155), ...pit(V, 70).map((v, i) => i < 2 ? V.to([-30, 70])[i] : v), 0, 0, 0, 1];

  return {
    prepare, route,
    /* One moment of a flight. stills: the finished pictures at either end, so the model can wear them while the camera is near */
    async load(leg) { route(leg); return Promise.all([prepare(leg), prepare((leg + 1) % 5)]); },
    make(leg, [here, there], stills) {
      const r = route(leg), T = r.T, next = (leg + 1) % 5;
      return {
        length: T,
        frame(t, w, h, disc, lite) {
          const cam = camera(r, t), { y } = basis(cam), a = lens(r.from, w, h, r.from.focus), b = lens(r.to, w, h, r.to.focus), high = cam.pos[2];
          const free = lens({ f: 0.56, shift: 0 }, w, h), go = smooth(0, leg ? 1.7 : 5.6, t), come = smooth(T - (next ? 2.1 : 3.4), T - 0.1, t), ease = (k) => { const v = a[k] + (free[k] - a[k]) * go; return v + (b[k] - v) * come; };
          const l = { kx: ease("kx"), ky: ease("ky"), up: ease("up"), side: ease("side") };
          const ending = Math.max(leg === 0 ? 1 - smooth(0.4, 2.4, t) : 0, next === 0 ? smooth(T - 2.8, T - 0.7, t) : 0), above = Math.max(0, high), reach = Math.min(1570, 300 + above * 3.2) * (1 - ending) + 1570 * ending;
          const mid = cam.pos.map((v, i) => i === 2 ? 40 : v + y[i] * reach * 0.75); mid[0] += (100 - mid[0]) * ending; mid[1] += (2150 - mid[1]) * ending;
          const near = high < 60 || t < 1.5 ? 0.22 : 1.5, show = [];
          for (const [n, draws] of [[leg, here], [next, there]]) if (draws) { const p = PLACES[n], d = Math.hypot(...sub(cam.pos, p.to([0, 40]))); if (d < 5200) show.push({ p, draws, d, view: n === leg ? r.from : r.to, still: stills[+(n !== leg)], cling: n === leg ? 1 - smooth(0.05, 1.5, t) : smooth(T - 2.2, T - 0.5, t) }); }
          const wide = [[42, 30, 18], [104, 74, 2], [19, 15, 16]], deep = high < -1.5 && show.some((s) => s.p.name === "subway");
          const more = (p, prep, shadow) => {
            gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, atlas);
            const put = (q) => { gl.uniform4fv(q.at("pits[0]"), pits); };
            if (!shadow) { put(p); if (!deep) ground(); }
            land.forEach((f) => f());
            for (const s of show) {
              if (shadow && s.d > reach * 2) continue;
              gl.uniformMatrix4fv(p.at("put"), false, s.p.put);
              if (!shadow) {
                gl.uniform1f(p.at("inside"), s.p.indoors && (s.p.name === "subway" ? high < 6 : s.d < 160) ? 1 : 0); if (s.p.indoors) gl.uniform1f(p.at("night"), +night);
                if (s.still?.ready && s.cling > 0) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, s.still.tex); const q = lens(s.view, 1, tall() ? 1 / 0.5625 : 1 / 1.6); gl.uniformMatrix4fv(p.at("stillview"), false, lookThrough(s.view, q, 0.1, 9000)); gl.uniform1f(p.at("cling"), s.cling); }
              }
              s.draws.forEach((f) => f()); if (!shadow) gl.uniform1f(p.at("cling"), 0);
            }
            if (deep) return;
            const c = shadow ? under : carpet; prep(c); if (!shadow) put(c); gl.uniform1i(c.at("atlas"), 6);
            gl.uniform4fv(c.at("core[0]"), TALL.flat()); gl.uniform3fv(c.at("clear[0]"), clears.flat()); gl.uniform1f(c.at("rise"), 1 - ending);
            const f = unit([y[0], y[1], 0]);
            wide.forEach(([nx, ny, per], i) => {
              if (shadow && i === 2 && lite) return;
              const sx = lite ? Math.round(nx * 0.7) : nx, sy = lite ? Math.round(ny * 0.7) : ny, ahead = [0.36, 0.38, 0.3][i], cx = cam.pos[0] + f[0] * sx * 90 * ahead, cy = cam.pos[1] + f[1] * sy * 130 * ahead;
              gl.uniform2f(c.at("base"), Math.round((cx - STREET) / 90 - sx / 2), Math.round((cy - 3890) / 130 - sy / 2)); gl.uniform2i(c.at("span"), sx, sy); gl.uniform1f(c.at("layer"), i);
              gl.bindVertexArray(vaos[i].a); gl.drawArraysInstanced(gl.TRIANGLES, 0, vaos[i].n, sx * sy * per);
            });
          };
          shoot({ now: 50 + t, cam, l, w, h, near, reach, mid, ending, open: 0.7 * smooth(20, 200, high), far: 1.75, water: cam.pos[1] < 2300, lite, more });
          // The sky turns with the drone but starts and stops exactly where each picture has it
          const u = smooth(T * 0.35, T * 0.65, t), was = aim(r.from, a, disc, w, h), will = aim(r.to, b, disc, w, h), ray = unit(was.map((v, i) => v + (will[i] - v) * u)), turned = (cam.yaw - r.heading[0]) * (1 - u) + (cam.yaw - r.heading[1]) * u;
          return { texture: picture(), sun: deep ? [-9, -9] : spotted(ray, cam, l, w, h), pan: [turned * 0.9, -cam.pitch * 0.9], back: 1 - smooth(0.02, 0.5, t), blend: smooth(T - 0.6, T - 0.03, t) };
        },
        free() {},
      };
    },
  };
};
