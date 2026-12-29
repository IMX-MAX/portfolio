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

/* The background: places drawn in dots, dissolving into one another.
   Each scene is painted small on a hidden canvas where the colour channels mean
   red = how dark, green = drifting cloud, blue = moving water. Add a place by adding a function. */
{
  const canvas = $("city"), ctx = canvas.getContext("2d");
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
  const HOLD = 9000, FADE = 3200;
  const mix = (dark, cloud = 0, water = 0) => `rgb(${dark * 255} ${cloud * 255} ${water * 255})`;

  const kit = (c, w, h, hr) => {
    const night = hr < 6.5 || hr > 18.5;
    let seed = 7;
    const k = {
      night,
      rnd: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
      box: (x, y, bw, bh, ...tone) => { c.fillStyle = mix(...tone); c.fillRect(Math.round(x), Math.round(y), Math.ceil(bw), Math.ceil(bh)); },
      fade: (y0, y1, a, b) => {
        const g = c.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, mix(...a)); g.addColorStop(1, mix(...b));
        c.fillStyle = g; c.fillRect(0, y0, w, y1 - y0);
      },
      shape: (pts, ...tone) => { c.fillStyle = mix(...tone); c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.fill(); },
      line: (pts, width, ...tone) => { c.strokeStyle = mix(...tone); c.lineWidth = width; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); },
      dot: (x, y, r, ...tone) => { c.fillStyle = mix(...tone); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); },
      // One-point perspective: at() places a point in a room, quad() fills a patch of a wall or floor
      room: (eye) => {
        const wide = Math.min(1, w / h / 1.35), f = h * 0.9;
        const at = (x, y, z) => { z = Math.max(z, 0.3); return [w / 2 + x * wide * f / z, h * eye + y * f / z]; };
        const quad = (axis, v, a, b, z0, z1, tone) => k.shape(
          [[a, z0], [b, z0], [b, z1], [a, z1]].map(([q, z]) => axis === "x" ? at(v, q, z) : at(q, v, z)), tone);
        return { at, quad };
      },
      // Sun by day, moon by night, crossing left to right with the real hour
      sky: (to) => {
        k.fade(0, to, [0.03, 0.5], [0.17, 0.9]);
        const arc = night ? ((hr + 5.5) % 24) / 12 : (hr - 6.5) / 12;
        const x = w * (0.06 + 0.88 * arc), y = to * (0.72 - 0.56 * Math.sin(Math.PI * arc)), r = Math.min(w, h) * (night ? 0.045 : 0.06);
        k.dot(x, y, r, 0.9);
        if (night) {
          k.dot(x + r * 0.5, y - r * 0.35, r * 0.95, 0.04);
          for (let i = 0; i < w * to / 900; i++) k.box(k.rnd() * w, k.rnd() * to * 0.7, 1, 1, 1);
        }
      },
    };
    return k;
  };

  const PLACES = [
    // Toronto from the water
    (c, w, h, k) => {
      const shore = h * 0.82, tower = w * (w < 220 ? 0.8 : 0.87);
      k.sky(shore);
      for (const [tone, tall] of [[0.42, 0.5], [0.66, 0.32]])
        for (let x = -4; x < w;) {
          const bw = h * (0.03 + k.rnd() * 0.045), near = Math.exp(-(((x - tower) / (w * 0.26)) ** 2));
          const bh = h * tall * (0.2 + 0.8 * near) * (0.5 + k.rnd() * 0.5);
          k.box(x, shore - bh, bw, bh, tone);
          if (k.rnd() > 0.7) k.box(x + bw / 2, shore - bh - h * 0.02, 1, h * 0.02, tone);
          for (let y = shore - bh + 3; y < shore - 3; y += 4)
            for (let q = x + 2; q < x + bw - 2; q += 3) if (k.rnd() < (k.night ? 0.4 : 0.14)) k.box(q, y, 1, 2, k.night ? 0 : 0.8);
          x += bw + (k.rnd() > 0.75 ? 3 : 0);
        }
      const top = h * 0.2, H = shore - top, u = h / 300;
      k.shape([[tower - 0.6, top], [tower + 0.6, top], [tower + 2 * u, top + H * 0.3], [tower + 5.5 * u, shore], [tower - 5.5 * u, shore], [tower - 2 * u, top + H * 0.3]], 0.96);
      k.box(tower - 3 * u, top + H * 0.17, 6 * u, 4 * u, 0.96);
      k.shape([[tower - 6 * u, top + H * 0.27], [tower + 6 * u, top + H * 0.27], [tower + 10 * u, top + H * 0.3], [tower + 8 * u, top + H * 0.335], [tower - 8 * u, top + H * 0.335], [tower - 10 * u, top + H * 0.3]], 0.96);
      c.fillStyle = mix(0.8); c.beginPath(); c.ellipse(tower - 34 * u, shore, 25 * u, 19 * u, 0, Math.PI, 0); c.fill();
      // The lake, with the city upside down in it
      k.fade(shore, h, [0.5, 0, 0.7], [0.22, 0, 0.9]);
      c.save(); c.globalAlpha = 0.45; c.translate(0, shore * 2); c.scale(1, -1);
      c.drawImage(c.canvas, 0, shore - (h - shore), w, h - shore, 0, shore - (h - shore), w, h - shore); c.restore();
      c.save(); c.globalCompositeOperation = "lighter"; k.box(0, shore, w, h - shore, 0, 0, 0.4); c.restore();
    },
    // Downsview Park station with a Toronto Rocket in, both drawn from photos
    (c, w, h, k) => {
      const u = h / 300, { at, quad } = k.room(0.45), phone = w < 220, f = h * 0.9;
      // Where the train stands: the tip of its nose is Z away and its near side is E to the right,
      // solved so the cab side starts just past the cards and the far corner lands inside the screen
      const near = w * (phone ? 0.12 : 0.2) / f, far = w * (phone ? 0.6 : 0.437) / f;
      const Z = (1.36 - 0.15 * far + 1.1 * near) / (far - near), side = near * (Z + 1.1);
      const E = side / Math.min(1, w / h / 1.35), W = E + 1.5, edge = E - 0.03; // the room is squeezed on narrow screens
      k.box(0, 0, w, h, 0.7);
      quad("y", -1.05, -W, W, 0.3, 16, 0.4);
      for (const m of [-1, 1]) {
        quad("x", m * W, -1.05, 1.5, 0.3, 16, m < 0 ? 0.17 : 0.55); // concrete, with its seams and form ties
        for (let z = 1; z < 14; z *= 1.32) {
          k.line([at(m * W, -1.05, z), at(m * W, 1.2, z)], 1, m < 0 ? 0.42 : 0.75);
          for (const y of [-0.75, 0.62]) for (const q of [1.08, 1.22]) k.dot(...at(m * W, y, z * q), 0.012 * h / z + 0.4, m < 0 ? 0.6 : 0.85);
        }
        quad("x", m * W, -0.47, -0.43, 0.3, 16, m < 0 ? 0.62 : 0.9);
        quad("y", 1.45, m * E, m * W, 0.3, 16, 0.86);
        for (const x of [E + 0.3, E + 1.05]) quad("y", 1.4, m * x, m * (x + 0.06), 0.3, 16, 0.1);
      }
      // Panelled ceiling over the platform, and the long lights at its edges
      quad("y", -1, -edge, edge, 0.3, 16, 0.12);
      for (let i = -7; i <= 7; i++) k.line([at(edge * i / 7, -1, 0.3), at(edge * i / 7, -1, 16)], 1, 0.42);
      for (let z = 0.9; z < 12; z *= 1.5) k.line([at(-edge, -1, z), at(edge, -1, z)], 1, 0.32);
      for (const m of [-1, 1]) { quad("y", -0.86, m * (edge - 0.3), m * (edge + 0.02), 0.3, 16, 0.85); quad("y", -0.85, m * (edge - 0.24), m * (edge - 0.05), 0.3, 16, 0); }

      // The name on the wall, in pixel letters so it survives the dots
      if (!phone) {
        const GLYPHS = { D: "11110 10001 10001 10001 10001 10001 11110", O: "01110 10001 10001 10001 10001 10001 01110", W: "10001 10001 10001 10101 10101 11011 10001", N: "10001 11001 11001 10101 10011 10011 10001", S: "01111 10000 10000 01110 00001 00001 11110", V: "10001 10001 10001 10001 10001 01010 00100", I: "111 010 010 010 010 010 111", E: "11111 10000 10000 11110 10000 10000 11111", P: "11110 10001 10001 11110 10000 10000 10000", A: "01110 10001 10001 11111 10001 10001 10001", R: "11110 10001 10001 11110 10100 10010 10001", K: "10001 10010 10100 11000 10100 10010 10001" };
        const top = Math.round(h * 0.45), left = Math.round(w * 0.03);
        k.box(left - 5, top - 5, 91, 24, 0.03);
        let x = left;
        for (const ch of "DOWNSVIEW PARK") {
          const rows = GLYPHS[ch]?.split(" ") || ["000"];
          rows.forEach((row, y) => [...row].forEach((on, i) => { if (+on) k.box(x + i, top + y * 2, 1, 2, 1); }));
          x += rows[0].length + 1;
        }
      }

      // The Toronto Rocket as a solid. Front coordinates are 100 across and 0 (roof) to 106 (skirt), platform at 90.
      // rake() leans the windshield back towards the roof, wrap() bends the corners round into the sides.
      const U = 0.014, spot = (X, y, z) => [w / 2 + X * f / z, h * 0.45 + (1 + (y - 90) * U) * f / z];
      const round = (q, e) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(q)), e)), 1 / e);
      const half = (y) => y >= 34 ? 50 : 50 * round((34 - y) / 34, 2.4);
      const rake = (y) => { const q = (80 - y) / 80; return q < 0 ? 0.5 * q * q : 0.65 * (0.5 * q ** 1.1 + 0.5 * q ** 6); };
      const wrap = (q) => 0.28 * (1 - round(q, 2.5));
      const skin = (q, y) => spot(side + 0.7 + q * half(y) * U, y, Z + rake(y) + wrap(q));
      const limits = [];
      const limit = (y) => limits[Math.round(y)] ??= (() => { // the far corner turns out of sight here
        let best = 0, x = -1e9;
        for (let q = 0; q <= 1; q += 0.01) { const [v] = skin(q, y); if (v > x) { x = v; best = q; } }
        return best;
      })();
      const on = (x, y) => { y = Math.max(0.5, y); const q = Math.max(-1, x / half(y)); return skin(Math.min(q, limit(y)), y); };
      const flank = (d, y) => spot(side - 0.002, y, Z + d);
      const nose = (d) => { // points and quadratic curves, laid over the curved surface
        const out = [];
        let last = d[d.length - 1].slice(-2);
        for (const v of d) {
          const [cx, cy, x, y] = v.length === 4 ? v : [(last[0] + v[0]) / 2, (last[1] + v[1]) / 2, ...v];
          for (let i = 1; i <= 14; i++) { const q = i / 14, r = 1 - q; out.push(on(r * r * last[0] + 2 * r * q * cx + q * q * x, r * r * last[1] + 2 * r * q * cy + q * q * y)); }
          last = [x, y];
        }
        return out;
      };
      const both = (d, tone) => { k.shape(nose(d), tone); k.shape(nose(d.map((v) => v.map((n, i) => i % 2 ? n : -n))), tone); };
      const seam = (pts, width, tone) => {
        const out = [];
        for (let i = 1; i < pts.length; i++) for (let q = 0; q <= 1; q += 0.1) out.push(on(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q));
        k.line(out, Math.max(1, width * U * f / Z), tone);
      };
      const lamp = (x, y, r, tone) => k.shape([...Array(24)].map((_, i) => on(x + r * Math.cos(i * 0.262), y + r * Math.sin(i * 0.262))), tone);
      const panel = (d0, d1, y0, y1, tone) => k.shape([flank(d0, y0), flank(d1, y0), flank(d1, y1), flank(d0, y1)], tone);

      // Shadow and coupler underneath
      k.shape([spot(side + 0.1, 96, Z + 0.3), spot(side + 1.3, 96, Z + 0.3), spot(side + 1.3, 118, Z + 0.3), spot(side + 0.1, 118, Z + 0.3)], 1);
      k.shape([[-8, 105], [8, 105], [8, 113], [-8, 113]].map(([x, y]) => spot(side + 0.7 + x * U, y, Z - 0.05)), 0.45);

      // Body running back into the tunnel, darker as the shoulder turns up to the roof
      for (let y = 2; y < 104; y += 2) {
        const at0 = Z + rake(y) + wrap(1) - 0.01, X = (v) => side + 0.7 - half(v) * U;
        k.shape([spot(X(y), y, at0), spot(X(y), y, 16), spot(X(y + 2.6), y + 2.6, 16), spot(X(y + 2.6), y + 2.6, at0)], y < 24 ? 0.5 - y * 0.015 : 0.13);
        if (y === 2 || y === 24) k.line([spot(X(y), y, at0), spot(X(y), y, 16)], 1, y === 2 ? 1 : 0.6);
      }
      panel(0.34, 16, 88, 90, 0.7);
      panel(0.62, 0.92, 24, 88, 0.6); panel(0.645, 0.895, 25, 87, 0.1); panel(0.68, 0.86, 29, 56, 0.95); // cab door
      k.line([flank(0.55, 40), flank(0.55, 82)], Math.max(1, 1.2 * U * f / Z), 0.75); // grab rail
      for (let d = 1.15; d < 12; d += 2.1) {
        panel(d, d + 0.72, 22, 90, 0.75); panel(d + 0.05, d + 0.345, 23, 89, 0.1); panel(d + 0.375, d + 0.67, 23, 89, 0.1);
        panel(d + 0.1, d + 0.3, 27, 57, 0.95); panel(d + 0.42, d + 0.62, 27, 57, 0.95); panel(d + 1.02, d + 1.76, 27, 58, 0.95);
      }

      // Silver nose, shaded by which way each patch of it faces
      for (let y = 0.5; y < 105; y += 2.5) {
        const m = limit(y);
        for (let i = 0; i < 40; i++) {
          const q = -1 + (1 + m) * i / 40, r = -1 + (1 + m) * (i + 1) / 40, turn = (wrap(r) - wrap(q)) / (r - q);
          const tone = 0.03 + (turn < 0 ? 0.12 * Math.min(1, -turn / 0.7) : 0.5 * Math.min(1, turn / 0.5)) + (y > 97 ? 0.1 : 0);
          k.shape([skin(q, y), skin(r + 0.012, y), skin(r + 0.012, y + 2.9), skin(q, y + 2.9)], tone);
        }
      }
      // Black glass, up over the brow and down to its curved lower edge
      k.shape(nose([[-47, 31], [-46, 18, -40, 10], [-28, 1, 0, 0.5], [28, 1, 40, 10], [46, 18, 47, 31], [47, 50, 39, 60], [28, 70, 0, 71], [-28, 70, -39, 60], [-47, 50, -47, 31]]), 1);
      both([[18.5, 26], [42, 26], [43, 46, 36, 55], [30, 61.5, 18.5, 63]], 0.5);
      k.shape(nose([[-40, 26], [-32, 26], [-22, 62.5], [-27, 61], [-33, 57]]), 0.12);
      k.shape(nose([[23, 26], [28, 26], [32, 58], [28, 60.5]]), 0.12);
      k.shape(nose([[-9.5, 28], [9.5, 28], [9.5, 63], [-9.5, 63]]), 0.5); k.shape(nose([[-6, 28], [-1, 28], [5, 63], [0, 63]]), 0.12);
      both([[24, 8.5], [32, 10.5], [39, 19], [25, 18.5]], 0.45);
      for (const x of [-29.5, 29.5]) lamp(x, 14.5, 3, 0);
      seam([[-46.5, 22], [0, 22], [46.5, 22]], 0.8, 0.45); // brow line
      for (const m of [-1, 1]) {
        seam([[m * 14.5, 23], [m * 14.5, 71]], 1.3, 0.3); seam([[m * 14.5, 71], [m * 15.5, 104]], 1.8, 0.85); // door posts
        seam([[m * 21, 44], [m * 22, 53], [m * 33, 74]], 1.5, 0.8); // wipers
      }
      // Destination sign, each column of dots riding the curve of the glass
      const LED = ["010000111010100100110101", "110000100010110101001101", "010000110010101101000111", "010000100010100101001101", "111000100010100100110101"];
      const dots = Math.max(1, Math.round(U * f / Z * 1.05)), [sx, sy] = on(0, 12);
      for (let i = 0; i < 24; i++) {
        const lift = on((i - 12) * 1.1, 12)[1] - sy;
        LED.forEach((row, y) => { if (+row[i]) k.box(sx + (i - 12) * dots, sy + lift + (y - 1) * dots, dots, dots, 0); });
      }
      // Lower band with a headlight and a signal on each side
      both([[16.5, 90], [36, 88, 49.9, 77], [49.9, 94], [36, 98, 16.5, 99]], 1);
      k.shape(nose([[-15, 90], [0, 91.5, 15, 90], [15, 100], [-15, 100]]), 1);
      for (const m of [-1, 1]) { lamp(m * 39.5, 89, 4.8, 0); lamp(m * 39.5, 89, 2.4, 0.6); lamp(m * 28.5, 93, 3.1, 0.05); }
      for (let x = -13; x < 13; x += 4) seam([[x, 99], [x + 2.5, 96]], 1.5, 0);
      // TTC crest
      both([[17, 78], [6, 77], [6, 82], [14, 83]], 1);
      k.shape(nose([[-8.5, 72.5], [8.5, 72.5], [5.5, 84], [0, 90, -5.5, 84]]), 0); k.shape(nose([[-7, 73.5], [7, 73.5], [4.5, 83.5], [0, 88, -4.5, 83.5]]), 1);
      k.shape(nose([[-3.5, 76], [3.5, 76], [3.5, 77.8], [-3.5, 77.8]]), 0); k.shape(nose([[-0.9, 76], [0.9, 76], [0.9, 84], [-0.9, 84]]), 0);
      // Bright corner post sweeping up and back, then the outline
      seam([[-49.3, 97], [-49.3, 34], [-47, 20]], 1.8, 0);
      const rim = [];
      for (let y = 104; y >= 0.5; y -= 1.5) rim.push(skin(limit(y), y));
      for (let q = limit(0.5); q > -1; q -= 0.05) rim.push(skin(q, 0.5));
      k.line(rim, Math.max(1, 1.6 * U * f / Z), 1);

      // Platform: banded terrazzo and the yellow edge
      quad("y", 1, -edge, edge, 0.3, 16, 0.03);
      for (let z = 0.62; z < 12; z *= 1.42) quad("y", 0.999, -edge, edge, z, z * 1.13, 0.2);
      for (const m of [-1, 1]) {
        quad("y", 0.99, m * (edge - 0.2), m * edge, 0.3, 16, 0.6);
        for (let z = 0.6; z < 6; z *= 1.07) for (const x of [0.16, 0.1, 0.04]) k.dot(...at(m * (edge - x), 0.985, z), 0.013 * h / z, 0);
        k.line([at(m * edge, 1, 0.3), at(m * edge, 1, 16)], 1.6 * u, 1);
      }
      if (phone) {
        k.box(w * 0.1, h * 0.02, w * 0.8, 20 * u, 1);
        c.fillStyle = mix(0); c.font = `800 ${Math.round(14 * u)}px Figtree, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Downsview Park", w / 2, h * 0.02 + 10.5 * u, w * 0.74);
      }
    },
    // The library: books down one side, the park out the other
    (c, w, h, k) => {
      const u = h / 300, { at, quad } = k.room(0.42);
      k.fade(0, h, [0.03, 0.6], [0.16, 0.7]);
      const [far] = at(1.5, 0, 9);
      for (let x = far; x < w + 30 * u; x += 24 * u) {
        const s = h * (0.12 + 0.3 * (x - far) / (w - far)) * (0.8 + k.rnd() * 0.4), y = h * 0.47 + s * 0.45;
        k.box(x - s * 0.03, y - s * 0.4, s * 0.06 + 1, s * 0.5, 0.7);
        for (const [dx, dy, r] of [[0, -0.8, 0.24], [-0.18, -0.58, 0.22], [0.18, -0.55, 0.23]]) k.dot(x + dx * s, y + dy * s, r * s, 0.34 + 0.14 * k.rnd());
      }
      quad("x", 1.5, 0.62, 1, 0.3, 40, 0.5);
      quad("y", 1, -1.3, 1.5, 0.3, 40, 0.13);
      quad("y", -1.05, -1.3, 1.5, 0.3, 40, 0.24);
      for (let x = -1.3; x <= 1.5; x += 0.14) k.line([at(x, -1.05, 0.3), at(x, -1.05, 40)], 1.4 * u, 0.55); // slats
      for (let z = 11.5; z > 0.4; z -= 0.75) k.line([at(1.5, -1.05, z), at(1.5, 0.62, z)], Math.max(1, 0.035 * h / z), 0.92);
      for (const y of [-1.05, -0.35, 0.62]) quad("x", 1.49, y - 0.02, y + 0.02, 0.3, 40, 0.92);
      // Shelves
      quad("x", -1.3, -1.05, 1, 0.3, 40, 0.2);
      const rows = 6, tall = 1.86 / rows;
      for (let r = 0; r < rows; r++) {
        const floor = 0.94 - r * tall;
        for (let z = 0.45; z < 9;) {
          const thick = 0.025 + k.rnd() * 0.04;
          if (k.rnd() > 0.09) quad("x", -1.3, floor - tall * (0.55 + k.rnd() * 0.3), floor, z, z + thick, [0.35, 0.6, 0.8, 0.95, 0.08][Math.floor(k.rnd() * 5)]);
          else z += 0.05;
          z += thick + 0.004;
        }
        quad("x", -1.29, floor, floor + 0.03, 0.3, 40, 0.98);
      }
      for (let z = 9; z > 0.4; z -= 1.2) quad("x", -1.28, -1.05, 1, z, z + 0.05, 0.98);
      // Globe lamps
      for (const [X, z] of [[0.1, 5], [-0.55, 3.4], [0.75, 2.9], [-0.2, 2.1], [1.02, 1.75], [-0.85, 1.6]]) {
        const [x, y] = at(X, -0.72, z), [, top] = at(X, -1.05, z), r = 0.1 * h / z;
        k.box(x, top, 1, y - top, 0.95); k.dot(x, y, r + 1.4 * u, 0.9); k.dot(x, y, r, 0);
      }
      // A table with somebody's reading left on it
      quad("y", 0.62, -0.62, 0.98, 0.78, 1.25, 0.72); quad("y", 0.615, -0.59, 0.95, 0.8, 1.23, 0.3);
      const flat = (X, z, bw, d, tone) => quad("y", 0.6, X, X + bw, z, z + d, tone);
      flat(0.02, 0.9, 0.46, 0.2, 0.95); flat(0.035, 0.91, 0.205, 0.18, 0.02); flat(0.26, 0.91, 0.205, 0.18, 0.02);
      for (let z = 0.93; z < 1.07; z += 0.03) for (const X of [0.06, 0.285]) k.line([at(X, 0.6, z), at(X + 0.155, 0.6, z)], 1, 0.55);
      const [bx, by] = at(0.66, 0.6, 1);
      [[62, 0.95], [54, 0.5], [58, 0.8], [44, 0.3]].forEach(([len, tone], i) => { k.box(bx - len * u / 2, by - (i + 1) * 9 * u, len * u, 9 * u, 1); k.box(bx - len * u / 2 + 1, by - (i + 1) * 9 * u + 1, len * u - 2, 9 * u - 2, tone); });
    },
    // Art Gallery of Ontario: the long glass front on Dundas
    (c, w, h, k) => {
      const street = h * 0.86, u = h / 300;
      k.sky(street);
      k.box(w * 0.1, h * 0.13, w * 0.62, street, 0.4);
      for (let x = w * 0.1; x < w * 0.72; x += 17 * u) k.box(x, h * 0.13, 1, street, 0.6);
      for (let y = h * 0.13; y < street; y += 21 * u) k.box(w * 0.1, y, w * 0.62, 1, 0.6);
      const top = (t) => h * (0.52 - 0.2 * Math.sin(t * Math.PI * 0.62) + 0.05 * t);
      const low = (t) => h * (0.7 - 0.03 * Math.sin(t * Math.PI));
      const X = (t) => w * (-0.04 + 1.0 * t), N = 60, ts = [...Array(N + 1)].map((_, i) => i / N);
      k.shape([...ts.map((t) => [X(t), top(t)]), [w * 1.03, h * 0.3], [w * 0.975, h * 0.6], ...ts.slice().reverse().map((t) => [X(t), low(t)])], 0.13);
      const ribs = Math.round(w / (13 * u));
      for (let i = 0; i <= ribs; i++) {
        const t = i / ribs, lean = (t - 0.4) * 14 * u;
        k.line([[X(t) + lean, top(t)], [X(t) + lean * 0.3, (top(t) + low(t)) / 2], [X(t), low(t)]], 1.8 * u, 0.85);
      }
      for (const q of [0, 0.25, 0.5, 0.75, 1]) k.line(ts.map((t) => [X(t) + (t - 0.4) * 14 * u * (1 - q), top(t) + (low(t) - top(t)) * q]), q % 1 ? 1 : 3 * u, 0.9);
      k.line([[X(1) + 8 * u, top(1)], [w * 1.03, h * 0.3]], 3 * u, 0.9);
      // Ground floor, a streetcar, and the rails
      k.box(0, h * 0.7, w, street - h * 0.7, 0.62);
      for (let x = 6 * u; x < w; x += 26 * u) k.box(x, h * 0.725, 18 * u, street - h * 0.735, k.night ? 0.02 : 0.24);
      k.fade(street, h, [0.3], [0.12]);
      k.line([[0, h * 0.945], [w, h * 0.945]], 1, 0.85); k.line([[0, h * 0.975], [w, h * 0.975]], 1, 0.85);
      const L = Math.min(150 * u, w * 0.62), sx = w * 0.97 - L, sy = h * 0.815;
      k.line([[0, sy - 14 * u], [w, sy - 14 * u]], 1, 0.7); k.line([[sx + L * 0.4, sy], [sx + L * 0.46, sy - 14 * u]], 1, 0.9);
      k.box(sx, sy, L, h * 0.125, 0.95);
      for (let x = sx + 5 * u; x < sx + L - 10 * u; x += 15 * u) k.box(x, sy + 7 * u, 11 * u, 12 * u, 0.06);
      for (const q of [0.15, 0.3, 0.7, 0.85]) k.dot(sx + L * q, h * 0.945, 4 * u, 1);
    },
    // Down in the valley, under the viaduct
    (c, w, h, k) => {
      const u = h / 300, deck = h * 0.34, floor = h * 0.66;
      k.sky(floor);
      const ridge = (y, amp, f, p, tone) => {
        const pts = [[0, h]];
        for (let x = 0; x <= w; x += 2) pts.push([x, y + amp * (Math.sin((x / h) * f + p) + 0.4 * Math.sin((x / h) * f * 2.7 + p * 2))]);
        k.shape([...pts, [w, h]], tone);
      };
      ridge(h * 0.52, h * 0.04, 3.1, 1, 0.3);
      const span = Math.max(92 * u, w / 6);
      for (let x = -span * 0.35; x < w; x += span) {
        c.strokeStyle = mix(0.85); c.lineWidth = 3 * u; c.beginPath(); c.ellipse(x + span / 2, floor, span * 0.43, floor - deck - 7 * u, 0, Math.PI, 0); c.stroke();
        for (let q = 0.1; q < 0.95; q += 0.1) {
          const o = (q - 0.5) / 0.43, y = Math.abs(o) < 1 ? floor - (floor - deck - 7 * u) * Math.sqrt(1 - o * o) : floor;
          k.box(x + span * q, deck, 1, y - deck, 0.8);
        }
        k.box(x - 5 * u, deck, 10 * u, floor - deck + 20 * u, 0.7);
      }
      k.box(0, deck - 5 * u, w, 7 * u, 0.92);
      for (let x = 0; x < w; x += 5 * u) k.box(x, deck - 11 * u, 1, 6 * u, 0.7);
      ridge(h * 0.65, h * 0.02, 4, 2, 0.4);
      const tree = (x, y, s) => {
        k.box(x - s * 0.04, y - s * 0.3, s * 0.08 + 1, s * 0.32, 1);
        for (const [dx, dy, r] of [[0, -0.75, 0.25], [-0.17, -0.55, 0.22], [0.18, -0.52, 0.23], [0, -0.42, 0.22]]) k.dot(x + dx * s, y + dy * s, r * s, 0.66 + 0.18 * k.rnd());
      };
      for (let x = 0; x < w; x += 15 * u) tree(x + k.rnd() * 9 * u, h * (0.67 + k.rnd() * 0.02), h * (0.07 + k.rnd() * 0.06));
      ridge(h * 0.72, h * 0.012, 5, 0, 0.26);
      // The path, coming towards you
      const L = [], R = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, x = w * (0.62 + 0.24 * Math.sin(t * 4.2 + 0.4) * (0.35 + t * 0.65)), y = h * (0.715 + 0.29 * t ** 1.4), r = (2 + 58 * t ** 1.5) * u;
        L.push([x - r, y]); R.unshift([x + r, y]);
      }
      k.shape([...L, ...R], 0.03); k.line(L, 1.2, 0.8); k.line(R, 1.2, 0.8);
      tree(w * 0.05, h * 0.93, h * 0.36); tree(w * 0.17, h * 0.84, h * 0.2); tree(w * 0.97, h * 0.9, h * 0.33);
    },
  ];

  let cell, w, h, img, scenes, now = 0, next = -1, since = 0, began = 0, painted = 0, timer, mouse = { x: -999, y: -999 };

  const build = () => {
    const W = innerWidth + (innerWidth < 1140 ? 0 : 90);
    cell = Math.max(3, Math.ceil(Math.sqrt((W * innerHeight) / 170000))); // big screens get bigger dots, not more work
    w = Math.ceil(W / cell); h = Math.ceil(innerHeight / cell);
    canvas.width = w; canvas.height = h;
    canvas.style.width = w * cell + "px"; canvas.style.height = h * cell + "px";
    img = ctx.createImageData(w, h);
    scenes = [];
    painted = Date.now();
  };
  const scene = (n) => {
    if (scenes[n]) return scenes[n];
    const c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
    PLACES[n](c, w, h, kit(c, w, h, toronto().hour));
    return scenes[n] = c.getImageData(0, 0, w, h).data;
  };

  const draw = () => {
    if (Date.now() - painted > 300000) build(); // let the sun move
    const [r, g, b] = ink(toronto().hour), time = calm.matches ? 0 : performance.now() / 1000;
    const A = scene(now), B = next < 0 ? A : scene(next);
    const p = next < 0 ? 0 : Math.min(1, (performance.now() - began) / FADE), eased = p * p * (3 - 2 * p);
    const out = img.data;
    for (let y = 0; y < h; y++) {
      const ripple = Math.sin(y * 1.9 + time * 0.9) * 0.6;
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4;
        let d = A[o], cloud = A[o + 1], water = A[o + 2];
        if (next >= 0) {
          // A soft front crosses the screen; each dot settles as it passes
          let t = (eased * 1.6 - x / w - 0.06 * Math.sin(y * 0.045 + x * 0.02)) / 0.6;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          d += (B[o] - d) * t; cloud += (B[o + 1] - cloud) * t; water += (B[o + 2] - water) * t;
        }
        d /= 255;
        if (cloud > 4) {
          const v = Math.sin(x * 0.03 + time * 0.1 + Math.sin(y * 0.09) * 1.4) + Math.sin(x * 0.012 - time * 0.05 + y * 0.12);
          if (v > 0.7) d += (v - 0.7) * 0.16 * cloud / 255;
        }
        if (water > 4) d += 0.17 * Math.sin(x * 0.07 + ripple * 3 + time * 0.8 + y * 0.5) * water / 255;
        const mx = x - mouse.x, my = y - mouse.y, m = mx * mx + my * my;
        if (m < 676) d += 0.34 * (1 - Math.sqrt(m) / 26);
        out[o] = r; out[o + 1] = g; out[o + 2] = b;
        out[o + 3] = d > BAYER[(y & 3) * 4 + (x & 3)] ? 128 : 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (p === 1) { now = next; next = -1; since = performance.now(); }
  };

  const go = () => {
    if (next >= 0) return;
    next = (now + 1) % PLACES.length;
    began = calm.matches ? -FADE : performance.now(); // no sweep if motion is off
  };
  const run = () => {
    clearTimeout(timer);
    if (document.hidden) return;
    if (!calm.matches && next < 0 && performance.now() - since > HOLD) go();
    draw();
    timer = setTimeout(run, next >= 0 ? 33 : calm.matches ? 60000 : 110);
  };
  build(); since = performance.now(); run();
  document.fonts.ready.then(() => { scenes = []; }); // the station sign needs the real typeface
  document.addEventListener("visibilitychange", () => { since = performance.now(); run(); });
  addEventListener("resize", () => { build(); draw(); });
  addEventListener("nextplace", () => { go(); run(); });
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") mouse = { x: e.clientX / cell, y: e.clientY / cell };
  }, { passive: true });
}

$("copy").addEventListener("click", async ({ currentTarget: btn }) => {
  const tip = btn.nextElementSibling;
  try { await navigator.clipboard.writeText(btn.dataset.mail); tip.textContent = "Copied"; }
  catch { tip.textContent = btn.dataset.mail; }
  btn.classList.add("said");
  setTimeout(() => { tip.textContent = "Copy email"; btn.classList.remove("said"); }, 2400);
});
