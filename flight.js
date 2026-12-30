/* The opening: fifteen seconds over Toronto, ending exactly where the skyline picture begins.
   The city is real geometry drawn small and grey; main.js prints it in dots like every other place.
   Units are metres, x east, y north, z up. */
window.flight = async (gl, night) => {
  const TOWER = [-520, 1990], DOME = [-660, 1900], STREET = -60, NORTH = 3760, SOUTH = 2800;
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
    const t = 8.05 + i * 0.405, a = 0.12 - i * (Math.PI / 4 + 0.0133), r = 285 - 95 * Math.sin(Math.PI * i / 9);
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
  const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = (list) => list[Math.floor(rnd(0, list.length))];
  // Each piece: centre x, y, base z, material | width, depth, height, seed | start, way in, time it takes, when it leaves
  const GROW = 0, DROP = 1, FLY = 2, DRIVE = 3, SHOOT = 4, LIFT = 5;
  const cubes = [], gables = [], eights = [], rounds = [], wedges = [], trees = [], spires = [];
  const add = (list, x, y, z, m, w, d, h, t, how, take, gone = 99, s = rnd()) => list.push(x, y, z, m, w, d, h, s, t, how, take, gone);
  // Materials. 0-7 are towers: glass, white stone, black steel, concrete, condo, fins, old stone, bronze
  const GLASS = 0, STONE = 1, STEEL = 2, SLAB = 3, CONDO = 4, FINS = 5, OLD = 6, BRONZE = 7;
  const ROOF = 8, CONCRETE = 9, DARK = 10, WHITE = 11, CAR = 12, TILES = 13, BRICK = 14, LEAF = 17, SHOP = 18, TRAM = 19, SHAFT = 22, CABIN = 23, DOMED = 24, COPPER = 25;

  const tree = (x, y, s, t, gone) => { add(cubes, x, y, 0, DARK, 0.5, 0.5, s * 0.45, t, GROW, 0.4, gone); add(trees, x, y, s * 0.28, LEAF, s * 0.8, s * 0.8, s * 0.8, t + 0.1, GROW, 0.6, gone); };

  // Houses and walk-ups on a grid of streets, springing up under the drone
  for (let by = 2600; by < 6500; by += 130) for (let bx = -13; bx < 13; bx++) {
    if (by < 3900 && (bx === 0 || bx === -1)) continue; // kept clear for the big street
    const x0 = STREET + bx * 90 + 16, w0 = 58, near = Math.abs(x0 + 29 - camera(arrive(by)).pos[0]);
    if (near > 700) continue;
    const t = arrive(by) - 1.5 + near / 900, kind = rnd();
    if (kind < 0.06) { // a park
      for (let k = 0; k < 26; k++) tree(x0 + rnd(3, 55), by + rnd(12, 106), rnd(8, 14), t + rnd(0, 0.5));
      continue;
    }
    if (kind < 0.18) { // the odd apartment block, with balconies
      const h = rnd(34, 62), m = pick([SLAB, CONDO, OLD, SLAB]), n = Math.ceil(h / 14), w = rnd(26, 40), y = by + rnd(40, 80);
      for (let k = 0; k < n; k++) add(cubes, x0 + 29, y, k * h / n, m, w, 20, h / n, t + k * 0.07, DROP, 0.5);
      for (let z = 4; z < h - 2; z += 3.6) for (const side of [-1, 1]) add(cubes, x0 + 29 + side * w * 0.24, y, z, WHITE, w * 0.34, 23, 0.9, t + z / 14 * 0.07 + 0.1, DROP, 0.5);
      add(cubes, x0 + 29, y, h, WHITE, w + 0.8, 20.8, 1.1, t + 0.5, DROP, 0.4); add(cubes, x0 + 26, y + 2, h, ROOF, 9, 7, 4, t + 0.6, DROP, 0.4);
      for (let k = 0; k < 7; k++) tree(x0 + rnd(2, 56), by + pick([14, 20, 100, 104]), rnd(6, 11), t + 0.4);
      continue;
    }
    for (const side of [0, 1]) for (let y = by + 8; y < by + 112;) {
      const d = rnd(8, 15), w = rnd(14, 20), out = side ? 1 : -1, edge = side ? x0 + w0 : x0, x = edge - out * w / 2, at = t + rnd(-0.25, 0.25), m = BRICK + Math.floor(rnd(0, 3)), mid = y + d / 2;
      if (rnd() < 0.2) { // a shop with flats over it
        const h = rnd(10, 17);
        add(cubes, x, mid, 0, m, w, d - 0.6, h, at, GROW, 0.55); add(cubes, x + out * 0.3, mid, h, WHITE, w + 0.7, d, 0.9, at + 0.2, DROP, 0.4);
        add(cubes, x + out * 0.4, mid, 0, SHOP, w, d - 1.4, 3.6, at + 0.1, GROW, 0.4); add(wedges, edge + out * 1.1, mid, 3.2, out > 0 ? WHITE : WHITE, out * -2.6, d - 1.6, 1.3, at + 0.3, GROW, 0.4);
        for (let k = 0; k < 2; k++) add(cubes, x + rnd(-w / 4, w / 4), y + d * rnd(0.3, 0.7), h, ROOF, rnd(2, 4), rnd(2, 3), rnd(1.4, 2.6), at + 0.3, DROP, 0.4);
      } else { // a brick house: bay window, porch, peaked roof, chimney
        const h = rnd(6.4, 9);
        add(cubes, x, mid, 0, m, w, d - 1, h, at, GROW, 0.55); add(gables, x, mid, h, TILES, w + 1.4, d, rnd(3, 4.8), at + 0.18, GROW, 0.5);
        if (near < 420) {
          const bay = mid + (rnd() < 0.5 ? -1 : 1) * d * 0.2;
          add(cubes, edge + out * 0.6, bay, 0, m, 2.6, d * 0.4, h, at + 0.05, GROW, 0.5); add(gables, edge - out * 1, bay, h, TILES, 6, d * 0.48, 2.6, at + 0.25, GROW, 0.5);
          add(cubes, edge + out * 1.6, 2 * mid - bay, 2.5, WHITE, 3.2, d * 0.42, 0.45, at + 0.3, DROP, 0.4); add(cubes, x - out * w * 0.2, y + 1, h + 0.5, m, 1.2, 1.2, 5, at + 0.35, DROP, 0.4);
        }
      }
      if (near < 420 && rnd() < 0.55) tree(edge + out * rnd(3.6, 5.4), y + d, rnd(7, 12), at + 0.2);
      if (near < 420 && rnd() < 0.7) tree(x0 + w0 / 2 + rnd(-6, 6), mid, rnd(6, 11), at + 0.1);
      y += d;
    }
  }

  // The street that builds itself: both walls arrive block by block, each block carrying its own ledges and balconies
  for (const side of [-1, 1]) for (let y = NORTH, m = 0, rows = 9, trim = 0; y > SOUTH; y -= 16) {
    if (rnd() < 0.36 || y === NORTH) { m = pick([GLASS, STONE, SLAB, CONDO, CONDO, OLD, OLD, BRONZE, FINS]); rows = Math.floor(rnd(6, 15)); trim = rnd(); }
    const t = arrive(y) - 0.62 - 0.5 * smooth(3300, NORTH, y), face = STREET + side * 17, x = STREET + side * 29;
    for (let k = 0; k < rows; k++) {
      const s = rnd(), at = t + k * 0.022 + rnd(-0.2, 0.06), take = rnd(0.5, 0.8), back = k > rows - 3 ? 2.5 : 0, z = k * 11, bit = (px, py, pz, mm, w, d, h, l = cubes) => add(l, px, py, pz, mm, w, d, h, at + 0.05, FLY, take, 9, s);
      add(cubes, x + side * back, y, z, k ? m : SHOP, 24, 16, 11, at, FLY, take, 9, s);
      if (!k) { bit(x - side * 0.5, y, 10, WHITE, 25, 16, 1.2); bit(face - side * 1.6, y, 5.2, WHITE, side * 3.4, 6.4, 1.5, wedges); continue; }
      if (m === CONDO || m === SLAB && trim < 0.5) for (let f = 0; f < 3; f++) { bit(face + side * (back - 0.7), y + (f % 2 ? 0 : 1), z + f * 3.66 + 0.2, WHITE, 2.8, 11, 0.5); bit(face + side * (back - 1.9), y + (f % 2 ? 0 : 1), z + f * 3.66 + 0.7, GLASS, 0.2, 11, 1.1); }
      else if (m === OLD) { bit(x + side * (back - 0.3), y, z + 10.2, WHITE, 24, 16, 0.8); bit(face + side * (back - 0.3), y - 7.4, z, STONE + 10, 0.9, 1.3, 11); }
      else if (m === FINS || m === STONE) for (let f = -1; f < 2; f++) bit(face + side * (back - 0.4), y + f * 5.3, z, m === FINS ? DARK : WHITE, 1.1, 0.7, 11);
      if (k === rows - 1) { bit(x + side * (back - 0.5), y, z + 11, WHITE, 25, 16.4, 1.3); if (trim > 0.5) bit(x + side * 5, y, z + 12, ROOF, 9, 9, rnd(4, 8)); }
    }
    if (rnd() < 0.7) tree(STREET + side * 14.6, y + rnd(-4, 4), rnd(6, 8.5), t + 0.2, 9);
    add(cubes, STREET + side * 13.6, y - 7, 0, DARK, 0.25, 0.25, 8, t + 0.2, GROW, 0.4, 9); add(cubes, STREET + side * 12.6, y - 7, 7.9, WHITE, 2.4, 0.4, 0.25, t + 0.4, DROP, 0.4, 9);
  }
  for (const side of [-1, 1]) for (let k = 0; k < 46; k++) tree(STREET + side * rnd(20, 82), rnd(3772, 3888), rnd(7, 13), arrive(3830) - 1 + rnd(0, 0.5)); // a park at its mouth
  for (let i = 0; i < 80; i++) { // traffic
    const lane = Math.floor(rnd(0, 4)), y = rnd(SOUTH - 100, 4900), x = STREET + [-11, -7, 7, 11][lane], t = arrive(Math.min(y, 6400)) - 1.6, v = lane < 2 ? -14 : 14, s = rnd();
    add(cubes, x, y, 0.35, CAR, 1.9, 4.5, 0.75, t, DRIVE, v, 9, s); add(wedges, x, y - Math.sign(v) * 0.3, 1.1, DARK, 1.7, 2.6, 0.7, t, DRIVE, v, 9, s); add(cubes, x, y - Math.sign(v) * 0.6, 1.1, CAR, 1.6, 1.5, 0.75, t, DRIVE, v, 9, s);
  }
  for (const [y, v, lane] of [[4350, -9, -2.3], [3560, 9, 2.3], [3180, -9, -2.3], [2960, 9, 2.3]]) for (let k = 0; k < 5; k++) { // streetcars
    const t = arrive(y) - 1.6; add(cubes, STREET + lane, y + k * 6.1, 0.4, TRAM, 2.6, 5.8, 3.1, t, DRIVE, v, 9, 0.5); add(cubes, STREET + lane, y + k * 6.1, 3.5, WHITE, 2, 4, 0.5, t, DRIVE, v, 9, 0.5);
  }

  // All of that belongs to the opening. The later flights run on a later clock, when it is gone
  [cubes, gables, trees, wedges].forEach((list) => { for (let i = 11; i < list.length; i += 12) list[i] = Math.min(list[i], 40); });

  /* Downtown. Towers stand on the street grid, and nothing is built where the drone will fly */
  const route = track.slice(6 * RATE);
  const room = (x, y, w, d) => route.reduce((h, p) => Math.abs(p[0] - x) < w / 2 + 24 && Math.abs(p[1] - y) < d / 2 + 24 ? Math.min(h, p[2] - 28) : h, 999);
  const raise = (x, y) => { // one building: hands back a way of adding parts that all arrive together
    const far = Math.hypot(x - TOWER[0], y - TOWER[1]), start = y < 1800 ? rnd(10.2, 11.6) : 5.2 + Math.min(far, 1500) / 800 + rnd(0, 1.2), way = rnd() < 0.5 ? FLY : DROP, s0 = rnd();
    return (list, dx, dy, z, m, w, d, h, slab = 34) => {
      const n = Math.max(1, Math.round(h / slab));
      for (let k = 0; k < n; k++) { const at = z + k * h / n, floor = Math.floor(at / 34); add(list, x + dx, y + dy, at, m, w, d, h / n, start + floor * 0.13 + (h < 6 ? 0.06 : 0), list === trees ? GROW : way, 0.75, 99, (s0 + floor * 0.37) % 1); }
    };
  };
  const crown = (put, z, w, d) => { put(cubes, 0, 0, z, WHITE, w + 0.8, d + 0.8, 1.6); put(cubes, w * 0.05, d * 0.05, z + 1.6, ROOF, w * 0.55, d * 0.55, rnd(5, 9)); put(cubes, -w * 0.25, -d * 0.2, z + 1.6, DARK, w * 0.2, d * 0.2, 4); };
  const styles = {
    condo(put, w, d, h) { // slab edges and balconies all the way up
      const foot = rnd(10, 18); put(cubes, 0, 0, 0, pick([OLD, SLAB]), w + 16, d + 14, foot); put(cubes, 0, 0, foot, WHITE, w + 16.8, d + 14.8, 1);
      put(cubes, 0, 0, foot, CONDO, w, d, h - foot); const side = rnd() < 0.5;
      for (let z = foot + 5; z < h - 8; z += 7) { put(cubes, side ? -w * 0.22 : 0, 0, z, WHITE, side ? w * 0.42 : w * 0.7, d + 3.2, 1.1); put(cubes, 0, side ? 0 : d * 0.2, z + 3.5, WHITE, w + 3.2, side ? d * 0.62 : d * 0.4, 1.1); }
      put(cubes, 0, 0, h, GLASS, w * 0.72, d * 0.72, 8); put(cubes, 0, 0, h + 8, WHITE, w * 0.78, d * 0.78, 1.2); put(cubes, w * 0.1, 0, h + 9, ROOF, w * 0.3, d * 0.3, 5);
    },
    office(put, w, d, h, m = pick([GLASS, FINS, STONE, SLAB, BRONZE])) {
      put(cubes, 0, 0, 0, SHOP, w + 4, d + 4, 9); put(cubes, 0, 0, 9, WHITE, w + 5, d + 5, 1.2);
      const band = h * rnd(0.45, 0.6); put(cubes, 0, 0, 10, m, w, d, band - 10); put(cubes, 0, 0, band, DARK, w - 1.5, d - 1.5, 5); put(cubes, 0, 0, band + 5, m, w, d, h - band - 5); crown(put, h, w, d);
    },
    steps(put, w, d, h, m = pick([OLD, STONE, SLAB])) {
      [[1, 0, 0.5], [0.82, 0.5, 0.74], [0.62, 0.74, 0.9], [0.4, 0.9, 1]].forEach(([q, a, b]) => { put(cubes, 0, 0, a * h, m, w * q, d * q, (b - a) * h); put(cubes, 0, 0, b * h, WHITE, w * q + 1, d * q + 1, 1.2); });
      put(spires, 0, 0, h + 1, COPPER, w * 0.36, d * 0.36, h * 0.08);
    },
    round(put, w, d, h) { put(cubes, 0, 0, 0, SHOP, w + 8, d + 8, 8); put(rounds, 0, 0, 8, CONDO, w, w, h - 8); for (let z = 14; z < h - 4; z += 7) put(rounds, 0, 0, z, WHITE, w + 3, w + 3, 1); put(rounds, 0, 0, h, WHITE, w * 0.7, w * 0.7, 5); },
    cut(put, w, d, h) { put(cubes, 0, 0, 0, SHOP, w + 6, d + 6, 8); put(eights, 0, 0, 8, pick([GLASS, FINS]), w, d, h - 8); put(eights, 0, 0, h, WHITE, w * 0.94, d * 0.94, 1.5); put(eights, 0, 0, h + 1.5, GLASS, w * 0.62, d * 0.62, 7); },
    slant(put, w, d, h) { put(cubes, 0, 0, 0, SHOP, w + 6, d + 6, 8); put(cubes, 0, 0, 8, GLASS, w, d, h * 0.86 - 8); put(wedges, 0, 0, h * 0.86, GLASS, w * (rnd() < 0.5 ? 1 : -1), d, h * 0.14, 99); },
    twin(put, w, d, h) { styles.condo((l, dx, ...q) => put(l, dx, ...q), w * 0.8, d, h * 0.84); put(cubes, w * 0.62, d * 0.3, 0, GLASS, w * 0.5, d * 0.8, h); put(cubes, w * 0.62, d * 0.3, h, WHITE, w * 0.52, d * 0.84, 1.5); },
  };
  // The ones people know, by their block on the grid: x, y, height
  const famous = [
    [285, 2140, (p) => { // First Canadian Place: white, notched at the corners, two masts
      p(cubes, 0, 0, 0, SHOP, 66, 60, 12); p(cubes, 0, 0, 12, STONE, 56, 44, 286); p(cubes, 0, 0, 12, STONE, 44, 56, 286); p(cubes, 0, 0, 298, DARK, 42, 42, 7); p(cubes, 0, 0, 305, WHITE, 43, 43, 1.5);
      p(rounds, -9, 0, 306, WHITE, 2.6, 2.6, 42, 99); p(rounds, 9, 4, 306, WHITE, 2.6, 2.6, 34, 99);
    }],
    [255, 2010, (p) => { p(cubes, 0, 0, 0, SHOP, 34, 58, 12); p(cubes, 0, 0, 12, STEEL, 32, 52, 211); p(cubes, 0, 0, 223, DARK, 26, 40, 6); }], // the black TD towers
    [322, 2024, (p) => { p(cubes, 0, 0, 0, SHOP, 30, 50, 12); p(cubes, 0, 0, 12, STEEL, 28, 46, 171); p(cubes, 0, 0, 183, DARK, 20, 34, 6); }],
    [392, 2150, (p) => { // Scotia Plaza: stepped at the top with a bite out of it
      p(cubes, 0, 0, 0, SHOP, 58, 58, 14); p(cubes, -8, 0, 14, BRONZE, 38, 48, 246); p(cubes, 16, 0, 14, BRONZE, 18, 48, 214); p(cubes, -12, 6, 260, BRONZE, 28, 34, 15); p(cubes, -14, 10, 275, WHITE, 24, 26, 2); p(cubes, 16, 0, 228, WHITE, 19, 49, 1.5);
    }],
    [420, 2030, (p) => { p(cubes, 0, 0, 0, SHOP, 50, 40, 12); p(cubes, 0, 0, 12, FINS, 44, 34, 227); p(cubes, 0, 0, 239, WHITE, 45, 35, 2); p(cubes, 0, 0, 241, DARK, 24, 20, 5); }], // Commerce Court
    [505, 2145, (p) => { // Brookfield Place: shoulders, then a lit crown and a mast
      p(cubes, 0, 0, 0, SHOP, 60, 58, 14); p(eights, 0, 0, 14, STONE, 50, 50, 176); p(eights, 0, 0, 190, STONE, 40, 40, 28); p(eights, 0, 0, 218, GLASS, 30, 30, 14); p(spires, 0, 0, 232, COPPER, 24, 24, 10); p(rounds, 0, 0, 240, WHITE, 1.8, 1.8, 26, 99);
      p(eights, 0, 0, 190, WHITE, 51, 51, 1.6); p(eights, 0, 0, 218, WHITE, 41, 41, 1.4);
    }],
    [520, 2020, (p) => { // CIBC Square: diamond facets
      p(cubes, 0, 0, 0, SHOP, 56, 52, 14); for (let k = 0; k < 6; k++) { p(eights, 0, 0, 14 + k * 38, GLASS, k % 2 ? 46 : 42, k % 2 ? 42 : 46, 37); p(eights, 0, 0, 51 + k * 38, WHITE, 45, 45, 1); } p(cubes, 0, 0, 242, DARK, 26, 26, 5);
    }],
    [600, 2040, (p) => { // the L Tower, leaning back as it climbs
      p(cubes, 0, 0, 0, SLAB, 58, 40, 14); for (let k = 0; k < 12; k++) p(cubes, -k * k * 0.09, 0, 14 + k * 13, CONDO, 36 - k * 0.5, 26, 13); p(wedges, -13, 0, 170, CONDO, 30, 26, 34, 99); for (let z = 20; z < 168; z += 6.5) p(cubes, -(((z - 14) / 13) ** 2) * 0.09, 0, z, WHITE, 37, 28.6, 0.9);
    }],
    [190, 2145, (p) => { p(cubes, 0, 0, 0, OLD, 50, 44, 26); p(cubes, 0, 0, 26, GLASS, 32, 32, 190); p(cubes, 0, 0, 216, GLASS, 24, 24, 26); p(cubes, 0, 0, 216, WHITE, 33, 33, 1.5); p(spires, 0, 0, 242, COPPER, 22, 22, 12); p(rounds, 0, 0, 252, WHITE, 1.6, 1.6, 26, 99); }],
    [165, 2015, (p) => { // the Royal York: a castle with a copper roof
      p(cubes, 0, 0, 0, OLD, 62, 40, 58); p(cubes, 0, 0, 58, OLD, 46, 32, 24); p(cubes, 0, 0, 82, OLD, 28, 26, 20); p(cubes, 0, 0, 58, WHITE, 63, 41, 1.4); p(cubes, 0, 0, 82, WHITE, 47, 33, 1.4); p(gables, 0, 0, 102, COPPER, 29, 27, 17); for (const q of [-19, 19]) p(gables, q, 0, 83, COPPER, 9, 30, 8);
    }],
    [585, 2150, (p) => { p(cubes, 0, 0, 0, SHOP, 50, 46, 12); p(cubes, 0, 0, 12, GLASS, 42, 38, 196); p(wedges, 0, 0, 208, GLASS, 42, 38, 20, 99); }],
  ];
  for (const [x, y, plan] of famous) plan(raise(x, y));
  for (let by = 1820, row = 0; by < 2600; by += 130, row++) for (let bx = -17; bx < 20; bx++) for (const half of [0, 1]) {
    const x0 = STREET + bx * 90 + 16, x = x0 + 29 + rnd(-9, 9), y = by + (half ? 86 : 32) + rnd(-9, 9);
    if (famous.some(([fx, fy]) => Math.abs(fx - x) < 62 && Math.abs(fy - y) < 60) || Math.hypot(x - TOWER[0], y - TOWER[1]) < 82 || Math.hypot(x - DOME[0], y - DOME[1]) < 140) continue;
    const core = Math.exp(-(((x - 430) / 330) ** 2)), west = Math.exp(-(((x + 400) / 330) ** 2)), most = room(x, y, 50, 46), kind = rnd(), put = raise(x, y);
    const h = Math.min(most, rnd([50, 70, 60, 70, 60, 60][row] ?? 60, [125, 170, 190, 200, 190, 170][row] ?? 170) * (0.42 + 0.72 * Math.max(core, west * 0.8)) * rnd(0.6, 1.12));
    if (h < 24 || kind < 0.12) { // low: a warehouse, or trees
      if (kind < 0.05 || h < 9) { for (let k = 0; k < 9; k++) { const s = rnd(7, 12); put(trees, rnd(-26, 26), rnd(-22, 22), 1, LEAF, s, s, s); } continue; }
      const q = Math.min(h, rnd(12, 24)); put(cubes, 0, 0, 0, BRICK + Math.floor(rnd(0, 3)), 50, 40, q); put(cubes, 0, 0, q, WHITE, 51, 41, 1); put(cubes, 10, 4, q + 1, ROOF, 12, 9, 4); continue;
    }
    const w = rnd(24, 36), d = rnd(24, 32), plan = kind < 0.52 ? "condo" : kind < 0.66 ? "office" : kind < 0.74 ? "steps" : kind < 0.81 ? "round" : kind < 0.89 ? "cut" : kind < 0.94 ? "slant" : "twin";
    styles[plan](put, w, d, h);
  }
  // The waterfront: low buildings, a promenade of trees, boats
  for (let x = -1300; x < 1500; x += 50) {
    const put = raise(x, 1775), h = rnd(10, 30);
    if (Math.abs(x - DOME[0]) > 90 && rnd() < 0.66) { const w = rnd(28, 44); put(cubes, 0, 0, 0, pick([CONDO, SLAB, GLASS, OLD]), w, 26, h); put(cubes, 0, 0, h, WHITE, w + 1, 27, 1.2); put(cubes, 4, 2, h + 1, ROOF, 9, 7, 4); }
    for (let k = 0; k < 5; k++) { const s = rnd(6, 10); put(trees, k * 10 - 22 + rnd(-3, 3), -24, 1.5, LEAF, s, s, s); }
  }
  add(cubes, 0, 1747, 0, CONCRETE, 5000, 5, 2.4, 9, GROW, 0.6);

  /* ---------- Shapes of their own: the CN Tower, the dome, sails ---------- */
  const turned = [], flatten = (P, v, n) => { // one flat triangle or square, normal worked out unless given
    const u = P[1].map((q, i) => q - P[0][i]), w = P[2].map((q, i) => q - P[0][i]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c) || 1;
    (P.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]).forEach((k) => v.push(...P[k], ...(n?.[k] ?? c.map((q) => q / l))));
  };
  const lathe = (rings, sides = 72) => {
    const v = [];
    for (let j = 1; j < rings.length; j++) for (let i = 0; i < sides; i++) {
      const a = i / sides * 6.28319, b = (i + 1) / sides * 6.28319, [r0, z0] = rings[j - 1], [r1, z1] = rings[j], slope = Math.atan2(r0 - r1, z1 - z0);
      const N = (g) => [Math.cos(g) * Math.cos(slope), Math.sin(g) * Math.cos(slope), Math.sin(slope)], A = N(a), B = N(b), P = (r, g, z) => [r * Math.cos(g), r * Math.sin(g), z];
      flatten([P(r0, a, z0), P(r0, b, z0), P(r1, b, z1), P(r1, a, z1)], v, [A, B, B, A]);
    }
    return v;
  };
  // A column whose outline changes on the way up
  const column = (outline, heights) => {
    const v = [];
    for (let j = 1; j < heights.length; j++) { const A = outline(heights[j - 1]), B = outline(heights[j]); A.forEach((p, i) => { const k = (i + 1) % A.length; flatten([[...p, heights[j - 1]], [...A[k], heights[j - 1]], [...B[k], heights[j]], [...B[i], heights[j]]], v); }); }
    return v;
  };
  const part = (verts, m, t, how, at = TOWER, take = 0.8, s = rnd()) => turned.push([verts, [at[0], at[1], 0, m, 1, 1, 1, s, t, how, take, 99]]);
  // Its shaft is a hexagon with three long legs; glass elevators ride up the hollows between them
  const between = (z, list) => { let i = list.findIndex((k) => k[0] > z); if (i < 0) i = list.length - 1; const [a, p] = list[i - 1], [b, q] = list[i]; return p + (q - p) * (z - a) / (b - a); };
  const leg = (z) => between(z, [[0, 33], [40, 26], [100, 20.5], [170, 16.5], [250, 13.5], [330, 11.2], [346, 10.6]]), wide = (z) => 4.6 - z * 0.005, core = (z) => 9.6 - z * 0.006;
  const spun = (a, r, o) => [r * Math.cos(a) - o * Math.sin(a), r * Math.sin(a) + o * Math.cos(a)];
  const shaft = (z) => [0, 1, 2].flatMap((k) => { const a = 0.55 + k * 2.0944, R = leg(z), q = wide(z), c = core(z); return [spun(a, c * 0.8, -q), spun(a, R, -q * 0.62), spun(a, R, q * 0.62), spun(a, c * 0.8, q), spun(a + 1.0472, c, -c * 0.42), spun(a + 1.0472, c, c * 0.42)]; });
  const marks = [0, 40, 100, 170, 250, 330, 345];
  for (let i = 1; i < marks.length; i++) {
    const steps = [0, 1, 2, 3].map((k) => marks[i - 1] + (marks[i] - marks[i - 1]) * k / 3), s = rnd(), t = 6.7 + i * 0.4;
    part(column(shaft, steps), CONCRETE, t, DROP, TOWER, 0.8, s);
    for (let k = 0; k < 3; k++) { const a = 0.55 + 1.0472 + k * 2.0944; part(column((z) => { const c = core(z); return [spun(a, c - 0.5, -3.4), spun(a, c + 0.8, -3.4), spun(a, c + 0.8, 3.4), spun(a, c - 0.5, 3.4)]; }, steps), SHAFT, t + 0.03, DROP, TOWER, 0.8, s); }
  }
  for (let k = 0; k < 6; k++) { const a = 0.55 + 1.0472 + (k % 3) * 2.0944, o = k < 3 ? -1.7 : 1.7; part(column((z) => { const c = core(170); return [spun(a, c, o - 1.6), spun(a, c + 3.4, o - 1.6), spun(a, c + 3.4, o + 1.6), spun(a, c, o + 1.6)]; }, [0, 1, 7, 8]), CABIN, 9.4, LIFT, TOWER, 0.3, (k * 0.381) % 1); }
  // The pod: a white ring of radar covers underneath, then floors of windows, then the upper deck and the mast
  part(lathe([[10, 326], [14, 330], [19.5, 332.5], [23.4, 336], [24.6, 339.5], [23.8, 342.5], [22.6, 343.5]]), WHITE, 9.7, DROP); part(lathe([[22.6, 343.5], [23.6, 346], [23.8, 350]]), SHAFT, 9.85, DROP);
  part(lathe([[24.6, 350], [25.8, 350.6], [25.8, 352.4], [24, 353]]), WHITE, 9.95, DROP); part(lathe([[23.6, 353], [23, 357.5]]), SHAFT, 10, DROP); part(lathe([[24, 357.5], [24.4, 358], [24.2, 359.6], [21.5, 360]]), WHITE, 10.1, DROP);
  part(lathe([[21, 360], [20, 364]]), SHAFT, 10.15, DROP); part(lathe([[20.6, 364], [20.6, 365.4], [13, 369], [9, 371], [8.4, 378]]), CONCRETE, 10.25, DROP);
  part(column((z) => [...Array(6)].map((_, k) => spun(k * 1.0472, 7.4 - (z - 371) * 0.014, 0)), [371, 408, 444]), CONCRETE, 10.35, DROP);
  part(lathe([[6, 443], [8.6, 446], [9.4, 447.6], [9.2, 449]]), WHITE, 10.5, DROP); part(lathe([[9.2, 449], [8.9, 453.6]]), SHAFT, 10.55, DROP); part(lathe([[9.4, 453.6], [9, 455], [6.6, 458], [4, 460]]), WHITE, 10.6, DROP);
  part(lathe([[3.4, 460], [3.2, 480], [3.2, 496], [2.4, 496.4], [2.2, 512], [2.2, 526], [1.4, 526.4], [1.2, 541], [0.8, 541.4], [0.6, 553], [0, 554]], 20), WHITE, 10.8, DROP);
  part(lathe([[3.9, 477], [3.9, 479]], 20), DARK, 10.8, DROP); part(lathe([[3, 508], [3, 510]], 20), DARK, 10.8, DROP); part(lathe([[1.9, 536], [1.9, 537.6]], 20), DARK, 10.8, DROP);
  part(lathe([[110, 0], [110, 9], [104, 9.6]]), SHOP, 8.4, GROW, DOME); part(lathe([[103, 9], [105, 30], [106.5, 31], [106.5, 34], [103, 35]]), CONCRETE, 8.6, GROW, DOME); part(lathe([...Array(19)].map((_, i) => [103 * Math.cos(i * Math.PI / 36), 35 + 51 * Math.sin(i * Math.PI / 36)]), 96), DOMED, 9, DROP, DOME);
  for (const [x, y, s] of [[150, 620, 1.6], [265, 980, 1.5], [-300, 1300, 1.4], [520, 1240, 1.5]]) {
    const v = []; for (const S of [1, -1]) { const P = [[0, 0, 3], [-5, S * 0.3, 3], [0, 0, 19]].map((p) => p.map((q) => q * s)), Q = [[0.5, 0, 2.6], [6.5, -0.4, 2.4], [0.5, 0, 16]].map((p) => p.map((q) => q * s)); flatten(S > 0 ? P : [P[1], P[0], P[2]], v); flatten(S > 0 ? Q : [Q[1], Q[0], Q[2]], v); }
    part(v, WHITE, 10.5, GROW, [x, y]); add(cubes, x + 0.6 * s, y, 0.2, DARK, 11 * s, 2 * s, 1.6 * s, 10.5, GROW, 0.6); add(cubes, x + 0.2, y, 1, DARK, 0.3 * s, 0.3 * s, 19 * s, 10.5, GROW, 0.6);
  }

  /* ---------- Shaders ---------- */
  const NOISE = `
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }`;
  const VERTEX = `#version 300 es
    layout(location=0) in vec3 p; layout(location=1) in vec3 n;
    layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 c;
    uniform mat4 view, sunview, put; uniform float now, flip; uniform vec3 eye;
    out vec3 rest, spot, norm, side, toward; out vec4 shade; flat out int mat; flat out float id; flat out vec2 heart, girth;
    float out3(float k) { return 1. - pow(1. - k, 3.); }
    float back(float k) { k -= 1.; return 1. + 2.4 * k * k * k + 1.4 * k * k; }
    mat3 spin(vec3 u, float g) { float s = sin(g), q = cos(g), r = 1. - q;
      return mat3(q + u.x*u.x*r, u.y*u.x*r + u.z*s, u.z*u.x*r - u.y*s, u.x*u.y*r - u.z*s, q + u.y*u.y*r, u.z*u.y*r + u.x*s, u.x*u.z*r + u.y*s, u.y*u.z*r - u.x*s, q + u.z*u.z*r); }
    void main() {
      vec3 size = b.xyz, q = p * size; int how = int(c.y);
      float k = clamp((now - c.x) / (how == 3 ? .4 : c.z), 0., 1.), s = b.w, g = 1. - k;
      vec3 home = vec3(a.xyz), at = home; mat3 m = mat3(1);
      vec3 turn = normalize(n / size); side = turn; rest = home + q; heart = home.xy; girth = size.xy;
      vec3 mid = vec3(0, 0, size.z * .5);
      if (how == 0) { q.z *= back(k); q.xy *= .4 + .6 * out3(k); }
      if (how == 1) { at.z += (90. + 260. * s) * g * g * g; m = spin(vec3(0, 0, 1), g * g * (s > .5 ? 3. : -3.)); q = m * q; }
      if (how == 2 || how == 4) {
        float h1 = fract(s * 91.7), h2 = fract(s * 37.3), h3 = fract(s * 517.1);
        vec3 from = how == 2 ? vec3((h1 - .5) * 260., -90. - 260. * h2, 30. + 210. * h3) : vec3((h1 - .5) * 1300., -700. - 500. * h2, 90. + 420. * h3);
        float e = how == 2 ? 1. - out3(k) : pow(g, 1.6);
        at += from * e; m = spin(normalize(vec3(h2 - .5, h3 - .5, h1 - .5) + .01), e * (6. + 7. * h1));
        q = m * (q - mid) * (1. - .45 * g * g) + mid;
      }
      if (how == 3) { at.y += c.z * (now - c.x); q *= k; rest = q; }
      if (how == 5) { q *= k; at.z += 12. + 304. * (.5 - .5 * cos(now * .42 + s * 6.283)); }
      if (k <= 0.) q = vec3(0, 0, -400);
      norm = mat3(put) * m * turn;
      float bye = clamp((now - c.w) * 1.4, 0., 1.); at.z -= bye * bye * 260.;
      spot = (put * vec4(at + q, 1)).xyz; mat = int(a.w); id = s; toward = (eye - spot) * mat3(put) * m;
      shade = sunview * vec4(spot + norm * 1.1, 1);
      gl_Position = view * vec4(spot.xy, spot.z * flip, 1);
    }`;
  const FRAGMENT = `#version 300 es
    precision highp float; precision highp sampler2DShadow;
    in vec3 rest, spot, norm, side, toward; in vec4 shade; flat in int mat; flat in float id; flat in vec2 heart, girth;
    uniform sampler2DShadow dark; uniform sampler2D mirror, atlas, still; uniform mat4 stillview; uniform vec3 eye, sun; uniform vec2 size; uniform float now, night, flip, ending, inside, open, cling, reach; uniform vec4 pits[4];
    out vec4 ink;
    ${NOISE}
    // Wall tone, glass tone, width of a bay, height of a floor | frame at the sides, sill, how deep the glass sits, shine
    const vec4 look[8] = vec4[8](vec4(.55,.1,3.2,3.8), vec4(.95,.1,3.,4.), vec4(.07,.03,3.2,4.), vec4(.62,.09,7.,3.7), vec4(.6,.12,4.4,3.5), vec4(.32,.06,2.4,4.), vec4(.55,.07,3.4,3.9), vec4(.4,.08,4.6,4.2));
    const vec4 cut[8] = vec4[8](vec4(.05,.16,.12,1.), vec4(.27,.2,.7,.4), vec4(.1,.22,.3,.8), vec4(.05,.42,.8,.5), vec4(.06,.12,.25,.8), vec4(.12,.1,.6,.9), vec4(.29,.3,.6,.3), vec4(.16,.24,.8,.6));
    // Share of a pixel that a repeating stripe covers, so far windows blur instead of shimmering
    float stripe(float x, float from) { float w = max(fwidth(x), 1e-3); x -= w * .5; float y = x + w;
      return (floor(y) * (1. - from) + max(fract(y) - from, 0.) - floor(x) * (1. - from) - max(fract(x) - from, 0.)) / w; }
    float light(vec3 n) {
      vec3 s = shade.xyz / shade.w * .5 + .5; float lit = 0., r = 1. / 2048.;
      if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1.) lit = 1.;
      else for (int i = 0; i < 4; i++) lit += .25 * texture(dark, vec3(s.xy + (vec2(i & 1, i >> 1) - .5) * 1.5 * r, s.z - .0012));
      return lit * max(dot(n, sun), 0.);
    }
    float shine = 0.; // light the glass throws back, on top of the tone of the wall
    // What a pane sees: sky with drifting cloud, or the dark shapes of the buildings across the way
    float seen(vec3 v, vec3 n) {
      vec3 r = reflect(-v, n); float az = atan(r.y, r.x) * 9. + dot(rest.xy, vec2(.013, .017)), roofs = .12 + .3 * hash(vec2(floor(az), 3.));
      return r.z < roofs ? .12 + .1 * hash(vec2(floor(az * 3.), floor(r.z * 40.))) : .5 + .5 * smoothstep(.35, .7, noise(vec2(az * .6, r.z * 5.)));
    }
    // A wall with real openings: look into each one and the sides, sill and glass sit at their own depth
    vec2 wall(vec2 at, vec4 k, vec4 q, vec3 n, float key) {
      vec2 w = at / k.zw, i = floor(w), f = w - i, wide = fwidth(w); float fine = 1. - smoothstep(.22, .7, max(wide.x, wide.y)), lamps = 1. - smoothstep(.5, 1.5, max(wide.x, wide.y)), h = hash(i + key), h2 = hash(i * 1.7 + key + 9.);
      float open = stripe(w.x - q.x, 2. * q.x) * stripe(w.y - q.y - .06, q.y + .06), far = mix(k.x, k.y, open), glow = open * step(.56, h) * (.7 + h2);
      // Too far off for single windows: read them in groups, as the eye does
      vec2 w3 = at / vec2(9., 11.5), f3 = fract(w3); float h3 = hash(floor(w3) + key);
      glow = mix(step(.7, h3) * step(.25, f3.x) * step(.35, f3.y) * (.5 + .5 * fract(h3 * 9.)), glow, lamps);
      far = mix(mix(k.x, k.y, clamp(open + .75 * (stripe(at.y / 15., .5) - .5), 0., 1.)), far, lamps);
      vec3 v = normalize(toward); shine += open * (1. - fine) * .1 * q.w * seen(v, n);
      if (fine <= 0.) return vec2(far, glow);
      float c = k.x * (.93 + .14 * h2), into = max(dot(v, n), .08); vec2 tang = vec2(dot(v, vec3(-n.y, n.x, 0.)), v.z) / into;
      vec2 lo = vec2(q.x, q.y), hi = vec2(1. - q.x, .94);
      if (f.x > lo.x && f.x < hi.x && f.y > lo.y && f.y < hi.y) {
        vec2 p = f - tang * q.z / k.zw; // the same ray, once it reaches the glass
        if (p.y < lo.y) c = k.x * 1.1; else if (p.y > hi.y) c = k.x * .25; else if (p.x < lo.x || p.x > hi.x) c = k.x * .45;
        else {
          c = k.y * (.6 + .8 * h); vec2 g = (p - lo) / (hi - lo);
          if (h2 > .55 && g.y > 1. - h * .7) c = mix(c, .5, .7); // blinds
          if (abs(g.x - .5) < .045 && k.z > 2.8) c = k.x * .6;
          if (g.y > .86) c *= .4; // shadow of the lintel
          shine += fine * q.w * .3 * seen(v, n) * (.25 + .75 * pow(1. - into, 2.)); glow = step(.56, h) * (.7 + h2) * (h2 > .55 && g.y > 1. - h * .7 ? .5 : 1.);
        }
      } else glow *= 1. - fine;
      return vec2(mix(far, c, fine), glow);
    }
    void main() {
      if (flip < 0. && spot.z < .5) discard;
      vec3 n = normalize(norm); if (mat >= 30 && dot(n, eye - spot) < 0.) n = -n; float c = .4, glow = 0., far = distance(eye, spot);
      vec3 s = normalize(side); bool top = abs(s.z) > .7; bool curved = fract(s.x * s.y * 7.31) > 0. && abs(length(rest.xy - heart) - girth.x * .5) < girth.x * .02;
      float along = curved ? atan(rest.y - heart.y, rest.x - heart.x) * girth.x * .5 : dot(rest.xy, vec2(-s.y, s.x));
      if (mat < 8) {
        if (top) c = look[mat].x * .5 + .15 + .12 * noise(rest.xy * .3); else { vec2 z = wall(vec2(along, rest.z), look[mat], cut[mat], s, float(mat) * 7.); c = z.x; glow = z.y; }
      } else if (mat == 8) { c = .42; if (!top) c *= .6 + .6 * step(.4, fract(rest.z * 1.3)); }
      else if (mat == 9) { c = .74 * (.9 + .2 * noise(vec2(along, rest.z) * .3)); if (!top && fract(rest.z / 6.5) < .06 && far < 700.) c *= .8; }
      else if (mat == 10) c = .06; else if (mat == 11) c = .95;
      else if (mat == 12) { c = .15 + .75 * fract(id * 7.7); glow = abs(n.y) > .7 ? .8 : 0.; }
      else if (mat == 13) c = (.2 + .24 * fract(id * 5.)) * (.8 + .3 * step(.3, fract(rest.z * 1.8)) * smoothstep(400., 150., far));
      else if (mat < 17) { // brick: tall windows with stone sills, a door
        vec4 k = vec4(mat == 14 ? .24 : mat == 15 ? .4 : .62, .06, 2.9, 3.3); float b = smoothstep(260., 90., far); vec2 q = vec2(along * 1.6 + .5 * floor(rest.z * 3.), rest.z * 3.);
        if (top) c = .4; else { vec2 z = wall(vec2(along + id * 9., rest.z - .3), k, vec4(.3, .28, .35, .4), s, id * 40.); c = z.x; glow = z.y; if (c > .15) c *= 1. - .35 * b * max(step(fract(q.y), .14), step(fract(q.x), .08)); }
      } else if (mat == 17) { // leaves: lit clumps with dark gaps
        float a = noise(rest.xy * 1.1 + rest.z * .9) * .6 + noise(rest.xz * 2.6 + rest.y * 2.) * .4; c = mix(.1, .42, smoothstep(.32, .68, a)) * (.55 + .45 * clamp(s.z + .6, 0., 1.)); if (a < .2 && far < 200.) discard;
        if (now > 40. && far < 260.) { // up close the edges fray into leaves and light comes through in flecks
          vec3 l = rest * 2.6; float leaf = (noise(l.xy) + noise(l.yz + 7.) + noise(l.zx + 3.)) * .22 + (noise(l.xy * 2.3) + noise(l.zy * 2.3 + 5.)) * .17, rim = abs(dot(normalize(n), normalize(eye - spot))), near = smoothstep(260., 90., far);
          if (leaf > mix(1.1, .36 + rim * .75, near)) discard; c = mix(c, mix(.06, .6, smoothstep(.3, .62, leaf)) * (.6 + .4 * s.z), near * .8);
        }
      } else if (mat == 18) { // shopfronts
        if (top) c = .5; else { vec2 z = wall(vec2(along, rest.z * .8), vec4(.6, .16, 5., 8.), vec4(.07, .07, .7, 1.), s, 3.); c = z.x; glow = z.y > 0. ? .55 + .5 * z.y : 0.; }
      } else if (mat == 19) { // streetcar: red with a white band, dark windows
        float z = rest.z; c = z > 3.1 ? .9 : z > 1.5 ? .05 : z > 1.2 ? .95 : .3; glow = z > 1.5 && z < 3.1 ? .8 : 0.; shine = z > 1.5 && z < 3.1 ? .12 : 0.;
      } else if (mat == 22 || mat == 23) { // the tower's glass, and the elevators riding in it
        float a = atan(rest.y - heart.y, rest.x - heart.x), bars = mat == 22 && rest.z > 342. ? stripe(a * 15.3, .82) : 0.; vec3 v = normalize(toward);
        c = mat == 23 ? (rest.z < 1. || rest.z > 7. ? .1 : 1.) : .07 + .5 * bars; if (mat == 22 && rest.z < 342.) c = mix(.03, .3, stripe(rest.z / 10.4, .86));
        shine = (mat == 23 ? .6 : rest.z > 342. ? .16 : .03) * seen(v, s) * (1. - bars); glow = mat == 23 ? 1.4 : rest.z > 342. ? .9 * (1. - bars) : .16;
      } else if (mat == 24) { // the ballpark roof: ribs, seams and the lip where the panels slide
        float x = rest.x - heart.x, rib = abs(abs(mod(x, 21.) - 10.5) - 10.5); c = rib < 1.1 ? .4 : .92 - .12 * stripe((rest.y - heart.y) / 7., .9); if (abs(abs(x) - 42.) < 2.) c = .22;
      } else if (mat >= 30) { // pieces of the four places carry their own tone; 31 is lit, 32 is glass
        c = id; if (mat == 31) glow = 1.6; if (mat == 34) { float wave = noise(spot.xy * vec2(.5, 1.6)); c *= .85 + .3 * wave; glow = .16 + .5 * smoothstep(.45, .75, wave); } if (mat == 33) { float tuft = noise(spot.xy * vec2(1.9, 1.3)) * .6 + noise(spot.xy * .23) * .4; c *= mix(.45, 1.5, smoothstep(.3, .66, mix(noise(spot.xy * .09), tuft, smoothstep(170., 50., far)))); glow = .16 * smoothstep(.2, .5, c); } if (mat == 32) { shine = .3 * seen(normalize(eye - spot), n); glow = night * .5 * step(.5, hash(floor(rest.yz * .4))); }
      } else if (mat == 26) { // the whole of Toronto, seen from above: streets, main roads, parks, rivers
        for (int i = 0; i < 4; i++) { vec2 q = spot.xy - pits[i].xy; q = vec2(dot(q, vec2(pits[i].w, -pits[i].z)), dot(q, pits[i].zw)); // holes for the station stairs and the valley
          if (i < 2 ? abs(q.x) < 3.4 && abs(q.y) < 7. : i == 2 && abs(q.x) < 239. && abs(q.y) < 829.) discard; }
        vec4 m = texture(atlas, (spot.xy + vec2(10000., 1500.)) / 20480.); float blur = smoothstep(500., 2200., far);
        vec2 g = vec2(mod(spot.x - (${STREET}.) + 45., 90.) - 45., mod(spot.y - 3890. + 65., 130.) - 65.);
        float lane = step(min(abs(g.x) - 7., abs(g.y) - 6.), 0.), walk = step(min(abs(g.x) - 10., abs(g.y) - 9.), 0.) - lane;
        float yard = .42 + .24 * (noise(spot.xy * .16) - .5), town = mix(mix(yard, .62, walk), .15, lane); town = mix(town, .4, blur);
        float wood = mix(.14, .5, smoothstep(.3, .62, noise(spot.xy * .11) * .6 + noise(spot.xy * .035) * .4)), main = smoothstep(.42, .55, m.r);
        c = mix(mix(town, wood, smoothstep(.4, .55, m.g)), .75, smoothstep(.45, .55, m.b)); c = mix(c, .1, main);
        vec2 lamps = abs(fract(spot.xy / 45.) - .5); glow = main * (.35 + .8 * step(length(lamps), .12)) + (1. - m.g) * (1. - m.b) * (.6 * smoothstep(8., 0., length(vec2(abs(g.x) - 9., mod(g.y, 32.5) - 16.))) * (1. - blur) + .16 * blur * step(.6, hash(floor(spot.xy / 22.))));
      } else if (mat == 25) c = .34 * (.8 + .3 * step(.2, fract(along * .8)));
      else if (mat == 20) { // streets
        vec2 g = vec2(mod(spot.x - (${STREET}.) + 45., 90.) - 45., mod(spot.y - 3900. + 20., 130.) - 10.);
        float lamp = smoothstep(9., 0., length(vec2(abs(g.x) - 9., mod(g.y, 32.5) - 16.))) + smoothstep(9., 0., length(vec2(mod(g.x + 45., 30.) - 15., abs(g.y) - 7.)));
        glow = .75 * lamp * smoothstep(1500., 500., far);
        float road = max(step(abs(g.x), abs(spot.x - (${STREET}.)) < 20. ? 13.5 : 7.), step(abs(g.y), 6.));
        c = mix(.42 + .2 * noise(spot.xy * .2), .13 + .05 * noise(spot.xy * .7), road);
        if (abs(g.y) > 9. && (abs(g.x) < .25 && fract(spot.y / 9.) < .5 || abs(abs(g.x) - 9.) < .15 && abs(spot.x - (${STREET}.)) < 20.)) c = .8;
        if (abs(spot.x - (${STREET}.)) < 20. && min(abs(abs(g.x) - 1.6), abs(abs(g.x) - 3.)) < .14) c = .5;
        if (road < .5 && abs(g.x) < 17. && abs(g.x) > 7.) c = .62 - .1 * step(fract(spot.y / 1.8), .08); // sidewalk
        if (abs(g.y) > 7. && abs(g.y) < 9.5 && abs(g.x) < 13. && road > .5 && fract(g.x / 1.6) < .5) c = .75;
      } else { // the lake
        vec2 uv = gl_FragCoord.xy / size; float near = 1. / (1. + far * .004);
        float r = noise(spot.xy * vec2(.05, .16) + now * .5) + .5 * noise(spot.xy * vec2(.17, .5) - now * .8) - .75;
        vec4 m = texture(mirror, uv + vec2(r * .012, -abs(r) * .05) * (.4 + near));
        float sky = night > .5 ? .56 : .82, see = mix(night > .5 ? .72 : .6, night > .5 ? 1. : .86, pow(1. - clamp((eye.z - spot.z) / far, 0., 1.), 5.));
        float v = mix(sky, m.r, m.a) * see + r * .1 * near * 3. + .02;
        ink = vec4(vec3(clamp(v, 0., 1.)), 1.); return;
      }
      if (ending > 0. && (mat == 9 || mat == 11) && distance(heart, vec2(${TOWER})) < 60.) c *= 1. - .62 * ending * (1. - night); // the tower stands out against the sky
      float low = mix(mix(.4, 1., smoothstep(-2., 46., spot.z)), 1., max(ending, open));
      if (night > .5) glow += shine * .1;
      float e = night > .5 ? c * (.05 * low + .05 * max(dot(n, sun), 0.)) * 2.6 + glow * 1.05 : c * (.55 * low * (.8 + .2 * n.z) + 1.46 * light(n)) * .8 + shine * (.6 + .4 * low);
      float v = night > .5 ? clamp(1.05 * pow(e, .95), 0., 1.) : clamp(1.03 + .225 * log2(e + .006), 0., 1.);
      if (inside > .5) v = clamp(1.03 + .225 * log2(c * (n.z > .5 ? .5 : n.z < -.5 ? .26 : mix(.2, .36, abs(n.x)) + .08 * n.y) * (1.15 - .5 * smoothstep(4., 60., far) * (1. - abs(dot(n, normalize(eye - spot))))) + glow + shine * .4 + .006), 0., 1.);
      float haze = smoothstep(500., 3600. * reach, far) * .75 * (1. - ending) * (1. - inside);
      v = mix(v, night > .5 ? .2 : .97, haze * (night > .5 ? .8 : 1.));
      // Green says where to draw lines: every detail up close, only the edges of things further off, none in the distance
      float key = mat == 20 || mat == 26 ? .8 : (abs(n.z) > .7 ? .86 : .28 + .4 * step(.05, dot(n, sun)) + .1 * n.y) + .16 * (id - .5), close = mix(smoothstep(420., 110., far), 1., mat == 9 || mat == 11 && id > 0. && distance(heart, vec2(${TOWER})) < 60. || mat == 22 || mat == 23 ? 1. : ending);
      key = mix(mix(key, .8, smoothstep(700. - 600. * night, 2000. - 1500. * night, far)), v, close);
      float solid = 1. - smoothstep(3300. * reach, 4300. * reach, far) * (1. - ending);
      if (cling > 0.) { // coming in to land: the finished picture settles onto the model
        vec4 q = stillview * vec4(spot, 1); vec2 uv = q.xy / q.w * .5 + .5; uv.y = 1. - uv.y;
        if (q.w > 0. && uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { vec4 s = texture(still, uv); float k = cling * step(.5, s.a); v = mix(v, s.r, k); key = mix(key, s.g, k); }
      }
      ink = vec4(v, key, v, solid);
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
  const prism = (n, turn) => { const v = [], P = [...Array(n)].map((_, i) => { const a = (i + turn) / n * 6.28319; return [a, n === 8 ? h * Math.sign(Math.cos(a)) * Math.min(1, Math.abs(Math.cos(a)) * 1.0824) : h * Math.cos(a), n === 8 ? h * Math.sign(Math.sin(a)) * Math.min(1, Math.abs(Math.sin(a)) * 1.0824) : h * Math.sin(a)]; });
    P.forEach(([a, x, y], i) => { const [b, X, Y] = P[(i + 1) % n], N = n > 8 && [[Math.cos(a), Math.sin(a), 0], [Math.cos(b), Math.sin(b), 0]]; flatten([[x, y, 0], [X, Y, 0], [X, Y, 1], [x, y, 1]], v, N && [N[0], N[1], N[1], N[0]]); flatten([[0, 0, 1], [x, y, 1], [X, Y, 1]], v); }); return v; };
  const wedge = [], pyramid = [], ball = [];
  flatten([[-h, -h, 0], [h, -h, 0], [-h, -h, 1]], wedge); flatten([[h, h, 0], [-h, h, 0], [-h, h, 1]], wedge); flatten([[-h, h, 0], [-h, -h, 0], [-h, -h, 1], [-h, h, 1]], wedge); flatten([[h, -h, 0], [h, h, 0], [-h, h, 1], [-h, -h, 1]], wedge);
  [[-h, -h], [h, -h], [h, h], [-h, h]].forEach((p, i, P) => flatten([[...p, 0], [...P[(i + 1) % 4], 0], [0, 0, 1]], pyramid));
  { const P = (i, j) => { const a = i / 9 * 6.28319, b = (j / 5 - 0.5) * 3.14159, q = 0.5 * (0.86 + 0.28 * Math.abs(Math.sin(i % 9 * 2.4 + j * 1.9))); return [q * Math.cos(a) * Math.cos(b), q * Math.sin(a) * Math.cos(b), 0.5 + q * Math.sin(b)]; };
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) flatten([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], ball, j === 0 || j === 4 ? [0, 1, 2, 3].map((k) => { const p = P(i + (k === 1 || k === 2), j + (k > 1)); p[2] -= 0.5; const l = Math.hypot(...p); return p.map((x) => x / l); }) : null); }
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
  // The city is cut into tiles, so each view only draws the ones it can see
  const tiles = (verts, items) => {
    const found = new Map();
    for (let i = 0; i < items.length; i += 12) {
      const x = items[i], y = items[i + 1], key = Math.floor(x / 300) + "," + Math.floor(y / 260);
      let tile = found.get(key); if (!tile) found.set(key, tile = { list: [], lo: [1e9, 1e9], hi: [-1e9, -1e9, 0], from: 99, to: 0 });
      for (let k = 0; k < 12; k++) tile.list.push(items[i + k]);
      const pad = Math.max(Math.abs(items[i + 4]), items[i + 5]) / 2; [x, y].forEach((v, k) => { tile.lo[k] = Math.min(tile.lo[k], v - pad); tile.hi[k] = Math.max(tile.hi[k], v + pad); });
      tile.hi[2] = Math.max(tile.hi[2], items[i + 2] + items[i + 6]); tile.from = Math.min(tile.from, items[i + 8]); tile.to = Math.max(tile.to, items[i + 11] + 0.8);
    }
    return [...found.values()].map((tile) => Object.assign(tile, { draw: batch(verts, tile.list) }));
  };
  const solid = [[cube, cubes], [gable, gables], [prism(8, 0.5), eights], [prism(28, 0), rounds], [wedge, wedges], [ball, trees], [pyramid, spires]].flatMap(([v, list]) => tiles(v, list));
  const special = turned.map(([v, one]) => ({ from: one[8], draw: batch(v, one) }));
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
  const lens = (cam, w, h, focus = 0.5) => { // the same crop main.js gives the picture
    const ratio = tall() ? 0.5625 : 1.6, sx = Math.min(1, w / h / ratio), sy = Math.min(1, ratio * h / w);
    return { kx: 2 * cam.f / (ratio * sx), ky: 2 * cam.f / sy, up: 1 - 2 * (0.5 + cam.shift - (1 - sy) * focus) / sy, side: -2 * (cam.slide || 0) / (ratio * sx) };
  };
  const sun = night ? unit([0.32, -0.56, 0.77]) : unit([-0.734, -0.459, 0.5]);

  const still = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const lookThrough = (cam, l, n, f) => {
    const { x, y, z } = basis(cam);
    return matrix(cam.pos, x.map((v, i) => v * l.kx + y[i] * (l.side || 0)), z.map((v, i) => v * l.ky + y[i] * l.up), [...y.map((v) => v * (f + n) / (f - n)), -2 * f * n / (f - n)], y);
  };
  // Draws one moment. now: the clock the pieces go by; more: what the later flights add to the city
  const shoot = ({ now: t, cam, l, w, h, near = 1.2, reach, mid, ending, open = 0, far = 1, water, lite, more }) => {
      fitTo(w, h);
      const view = lookThrough(cam, l, near, 14000);
      const sx = unit(cross(sun, [0, 0, 1])), sy = cross(sun, sx), snap = reach / 1024; // whole texels, so shadow edges hold still
      [sx, sy].forEach((a) => { const d = dot(a, mid), e = Math.round(d / snap) * snap - d; mid.forEach((_, i) => { mid[i] += a[i] * e; }); });
      const fresh = !lite || count++ % 4 === 0 || !sunview;
      if (fresh) sunview = matrix(mid, sx.map((v) => v / reach), sy.map((v) => v / reach), sun.map((v) => -v / 2200), [0, 0, 0, 1]);

      const show = (test) => { solid.forEach((o) => { if (t >= o.from && t <= o.to && test(o)) o.draw(); }); special.forEach((o) => { if (t >= o.from) o.draw(); }); };
      // Outside if every corner is behind the lens or past one side; loose pieces get some room to fly in
      const inView = (o) => {
        const loose = t < o.from + 3 ? 260 : 10, out = [0, 0, 0, 0];
        for (let i = 0; i < 8; i++) {
          const p = [i & 1 ? o.hi[0] + loose : o.lo[0] - loose, i & 2 ? o.hi[1] + loose : o.lo[1] - loose, i & 4 ? o.hi[2] + loose : -o.hi[2]], at = (n) => view[n] * p[0] + view[n + 4] * p[1] + view[n + 8] * p[2] + view[n + 12], w = at(3);
          if (at(0) > w) out[0]++; if (at(0) < -w) out[1]++; if (at(1) > w) out[2]++; if (at(1) < -w) out[3]++;
        }
        return Math.max(...out) < 8;
      };
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      const set = (p, view, flip) => {
        gl.useProgram(p.g); gl.uniformMatrix4fv(p.at("view"), false, view); gl.uniformMatrix4fv(p.at("sunview"), false, sunview);
        gl.uniform1f(p.at("now"), t); gl.uniform1f(p.at("flip"), flip); gl.uniformMatrix4fv(p.at("put"), false, still); gl.uniform3f(p.at("eye"), ...cam.pos);
      };
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, cave); gl.viewport(0, 0, 2048, 2048); if (night) gl.clear(gl.DEPTH_BUFFER_BIT);
      if (!night && fresh) { gl.clear(gl.DEPTH_BUFFER_BIT); set(cast, sunview, 1); show((o) => Math.hypot(Math.max(o.lo[0] - mid[0], 0, mid[0] - o.hi[0]), Math.max(o.lo[1] - mid[1], 0, mid[1] - o.hi[1])) < reach + 200); more?.(cast, (p) => set(p, sunview, 1), true); }

      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, depth);
      const scene = (flip, W, H) => {
        gl.viewport(0, 0, W, H); gl.clearColor(1, 1, 1, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const ready = (p) => {
          set(p, view, flip);
          ["dark", "mirror", "atlas", "still"].forEach((n, i) => gl.uniform1i(p.at(n), 4 + i)); gl.uniform3f(p.at("sun"), ...sun); gl.uniform2f(p.at("size"), w, h);
          Object.entries({ night: +night, ending, open, reach: far, inside: 0, cling: 0 }).forEach(([n, v]) => gl.uniform1f(p.at(n), v));
        };
        ready(main); show((o) => inView(o) && (flip > 0 || o.lo[1] < 2300));
        if (flip > 0) { if (!more) land(); lake(); more?.(main, ready, false); }
      };
      if (water && (!lite || count % 2)) { gl.bindFramebuffer(gl.FRAMEBUFFER, stage.mirror); scene(-1, stage.mw, stage.mh); }
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, stage.glass);
      gl.bindFramebuffer(gl.FRAMEBUFFER, stage.draw); scene(1, w, h);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, stage.draw); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, stage.copy);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);

  };
  // The sun hangs in one spot of the real sky: where it sits in a finished view, and where that puts it in this one
  const aim = (cam, l, disc, w, h) => { const { x, y, z } = basis(cam), a = (disc[0] * h / w * 2 - 1 - (l.side || 0)) / l.kx, c = (1 - disc[1] * 2 - l.up) / l.ky; return unit(y.map((v, i) => v + x[i] * a + z[i] * c)); };
  const spotted = (ray, cam, l, w, h) => { const { x, y, z } = basis(cam), a = dot(ray, x), b = dot(ray, y), c = dot(ray, z); return b > 0.05 ? [(a / b * l.kx + (l.side || 0) + 1) / 2 * w / h, (1 - (c / b * l.ky + l.up)) / 2] : [-9, -9]; };

  const world = {
    length: LENGTH,
    frame(t, w, h, disc, lite) {
      const cam = camera(t), { y } = basis(cam), l = lens(cam, w, h), ending = smooth(12.6, 14.4, t), last = camera(LENGTH);
      const reach = 420 + 1150 * ending, mid = cam.pos.map((v, i) => i === 2 ? 40 : v + (y[i] * 330) * (1 - ending)); if (ending) { mid[0] += (100 - mid[0]) * ending; mid[1] += (2150 - mid[1]) * ending; }
      shoot({ now: t, cam, l, w, h, reach, mid, ending, water: t > 8, lite });
      return {
        texture: stage.out, sun: spotted(aim(last, lens(last, w, h), disc, w, h), cam, l, w, h),
        pan: [Math.atan2(y[0], y[1]) * 0.9, -Math.asin(y[2]) * 0.9], blend: smooth(LENGTH - 0.55, LENGTH - 0.03, t),
      };
    },
    // What travel.js builds the other flights from
    kit: { gl, night, build, batch, tiles, face, flatten, cube, gable, ball, wedge, rounds: prism(28, 0), eights: prism(8, 0.5), pyramid, main, VERTEX, FRAGMENT, NOISE, STREET, smooth, unit, sub, dot, cross, basis, lens, lookThrough, shoot, aim, spotted, tall, end: { pos: end[0], look: end[1], roll: 0, f: end[3], shift: end[4] }, trash, picture: () => stage.out },
    free() { stage?.free(); trash.forEach((f) => f()); gl.deleteTexture(depth); gl.deleteFramebuffer(cave); gl.deleteProgram(main.g); gl.deleteProgram(cast.g); },
  };
  return world;
};
