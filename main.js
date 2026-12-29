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
  document.addEventListener("click", (e) => { if (!e.target.closest("a,button,.panel,.card")) close(); });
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
    timeZone: "America/Toronto", weekday: "short", month: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23",
  }).formatToParts().map((p) => [p.type, p.value]));
  return { hour: +p.hour + p.minute / 60, off: /Sat|Sun/.test(p.weekday) || /^[78]$/.test(p.month) };
};

/* Ink for the hour: blue day, warm evening, indigo night. The clock and the skyline share it */
const INKS = [[0, 120, 126, 196], [5.5, 120, 126, 196], [7.5, 240, 150, 120], [10, 130, 172, 222], [15, 130, 172, 222], [17.5, 242, 138, 104], [20, 136, 124, 200], [24, 120, 126, 196]];
const ink = (hr) => {
  const i = INKS.findIndex((k) => k[0] > hr), a = INKS[i - 1], b = INKS[i], t = (hr - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * t);
};

/* Toronto time, in the same dots as the skyline, and what I'm probably doing */
{
  const DIGITS = ["01110100011000110001100011000101110", "00100011000010000100001000010001110", "01110100010000100010001000100011111", "11111000100010000010000011000101110", "00010001100101010010111110001000010", "11111100001111000001000011000101110", "00110010001000011110100011000101110", "11111000010001000100010000100001000", "01110100011000101110100011000101110", "01110100011000101111000010001001100"];
  const box = $("now"), canvas = box.querySelector("canvas"), ctx = canvas.getContext("2d");
  const say = () => {
    const { hour: h, off } = toronto(), sky = ink(h), mid = (sky[0] + sky[1] + sky[2]) / 3;
    const tone = sky.map((n) => Math.round((mid + (n - mid) * 1.35) * 0.68)); // deeper than the sky, so it reads
    const hh = Math.floor(h), text = `${hh % 12 || 12}:${String(Math.round((h - hh) * 60)).padStart(2, "0")}`;
    box.style.color = `rgb(${tone})`;
    box.querySelector("time").textContent = `${text} ${hh < 12 ? "a.m." : "p.m."} in Toronto. `;
    box.querySelector("span").textContent =
      h < 7 ? "Probably asleep" :
      !off && h >= 9 && h < 15 ? "Probably in class" :
      h >= 23 ? "Should be asleep" : "Probably making something";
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

/* The skyline: every dot is on or off, like the Pace drawing */
{
  const CELL = 3, canvas = $("city"), ctx = canvas.getContext("2d");
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
  let w, h, solid, img, timer, mouse = { x: -999, y: -999 };

  const build = () => {
    w = Math.ceil((innerWidth + (innerWidth < 1140 ? 0 : 90)) / CELL);
    h = Math.round(Math.min(innerHeight * 0.3, 260) / CELL);
    canvas.width = w; canvas.height = h;
    canvas.style.width = w * CELL + "px"; canvas.style.height = h * CELL + "px";
    img = ctx.createImageData(w, h);
    solid = new Float32Array(w * h);
    const rect = (x0, x1, top, tone) => {
      for (let x = Math.max(0, Math.round(x0)); x < Math.min(w, x1); x++)
        for (let y = Math.max(0, Math.round(top)); y < h; y++) solid[y * w + x] = tone;
    };
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const tower = Math.round(w * (w < 200 ? 0.8 : 0.84));
    // Taller towards downtown, two rows deep
    for (const [tone, tall] of [[0.3, 0.62], [0.52, 0.42]])
      for (let x = -4; x < w;) {
        const bw = 7 + rnd() * 11, near = Math.exp(-(((x - tower) / (w * 0.3)) ** 2));
        const top = h - h * tall * (0.22 + 0.78 * near) * (0.55 + rnd() * 0.45);
        rect(x, x + bw, top, tone);
        if (rnd() > 0.7) rect(x + bw / 2, x + bw / 2 + 1, top - 5, tone);
        x += bw + (rnd() > 0.75 ? 3 : 0);
      }
    // CN Tower and the dome beside it
    const T = h * 0.03, H = h - T;
    for (let y = Math.round(T); y < h; y++) {
      const t = (y - T) / H;
      const half = t < 0.2 ? 0 : t < 0.26 ? 1 : t < 0.34 ? 1 : t < 0.4 ? 5 - Math.abs(t - 0.37) * 60 : 1 + (t - 0.4) * 3.2;
      for (let x = Math.ceil(tower - half); x <= tower + half; x++) if (x >= 0 && x < w) solid[y * w + x] = 0.95;
    }
    for (let x = -17; x <= 17; x++) {
      const top = h - h * 0.17 * Math.sqrt(1 - (x / 18) ** 2);
      rect(tower - 24 + x, tower - 23 + x, top, 0.78);
    }
  };

  const draw = () => {
    const hr = toronto().hour, [r, g, b] = ink(hr), night = hr < 6.5 || hr > 18.5;
    const time = calm.matches ? 0 : performance.now() / 1000;
    // Sun by day, moon by night, crossing left to right
    const arc = night ? ((hr + 5.5) % 24) / 12 : (hr - 6.5) / 12;
    const sx = w * (0.06 + 0.88 * arc), sy = h * (0.62 - 0.42 * Math.sin(Math.PI * arc)), sr = night ? 7 : 10;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x, up = 1 - y / h;
        let d = solid[i];
        if (d) {
          if (night && d < 0.6 && x % 3 === 1 && y % 4 === 1 && (x * 7919 + y * 104729) % 5 < 2) d = 0;
        } else {
          const cloud = Math.sin(x * 0.035 + time * 0.12 + Math.sin(y * 0.16) * 1.4) + Math.sin(x * 0.013 - time * 0.05 + y * 0.21);
          d = 0.2 * (1 - up) ** 1.3 + (cloud > 0.9 ? 0.1 * (1 - up * up) : 0);
          const q = Math.hypot(x - sx, y - sy);
          if (q < sr) d = night && Math.hypot(x - sx - 3.5, y - sy + 2.5) < sr - 0.5 ? 0 : 0.95;
        }
        const m = Math.hypot(x - mouse.x, y - mouse.y);
        if (m < 26) d += 0.34 * (1 - m / 26);
        const o = i * 4;
        img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b;
        img.data[o + 3] = d > BAYER[(y & 3) * 4 + (x & 3)] ? 150 : 0;
      }
    ctx.putImageData(img, 0, 0);
  };

  build(); draw();
  const run = () => {
    clearInterval(timer);
    if (!document.hidden) { draw(); timer = setInterval(draw, calm.matches ? 60000 : 110); }
  };
  run();
  document.addEventListener("visibilitychange", run);
  addEventListener("resize", () => { build(); draw(); });
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mouse = { x: e.clientX / CELL, y: (e.clientY - innerHeight) / CELL + h };
  }, { passive: true });
}

$("copy").addEventListener("click", async ({ currentTarget: btn }) => {
  const tip = btn.nextElementSibling;
  try { await navigator.clipboard.writeText(btn.dataset.mail); tip.textContent = "Copied"; }
  catch { tip.textContent = btn.dataset.mail; }
  btn.classList.add("said");
  setTimeout(() => { tip.textContent = "Copy email"; btn.classList.remove("said"); }, 2400);
});
