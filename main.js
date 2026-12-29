const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* Cards open in place; the address remembers which one */
{
  const dialogs = [...document.querySelectorAll("dialog")];
  const sync = () => dialogs.forEach((d) => {
    const on = location.hash === "#" + d.id;
    if (on && !d.open) d.showModal();
    if (!on && d.open) d.close();
  });
  // The photo on the card grows into the opened one
  document.querySelectorAll(".cards a").forEach((a) => a.addEventListener("click", (e) => {
    if (!document.startViewTransition || calm.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const from = a.querySelector(".pic"), d = $(a.hash.slice(1)), to = d.querySelector(".pic");
    from.style.viewTransitionName = "pic";
    document.startViewTransition(() => {
      from.style.viewTransitionName = "";
      to.style.viewTransitionName = "pic";
      d.style.animation = "none";
      history.replaceState(null, "", a.hash);
      sync();
    }).finished.finally(() => { to.style.viewTransitionName = ""; });
  }));
  dialogs.forEach((d) => {
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    d.addEventListener("close", () => {
      if (location.hash === "#" + d.id) history.replaceState(null, "", location.pathname + location.search);
    });
  });
  addEventListener("hashchange", sync);
  sync();
}

/* Skip on the page: runs to whatever you're looking at, wanders if you're not */
{
  const pet = $("pet"), svg = pet.firstElementChild, card = pet.parentElement, back = $("p-back"), front = $("p-front");
  const SIZE = 54, EDGE = 10;
  let x = EDGE, target = EDGE, face = 1, stride = 0, hop = -1, last = 0, raf = 0, wander;

  const draw = (running) => {
    const swing = running ? (1 - Math.cos(stride)) / 2 : 0.3;
    back.setAttribute("transform", `rotate(${-78 * swing} 150 245)`);
    front.setAttribute("transform", `rotate(${72 * swing} 232 238)`);
    const up = hop < 0 ? (running ? Math.abs(Math.sin(stride)) * 3 : 0) : 4 * hop * (1 - hop) * 30;
    pet.style.transform = `translateX(${x}px)`;
    svg.style.transform = `translateY(${-up}px) scaleX(${face})`;
  };
  const frame = (now) => {
    const dt = Math.min(0.04, (now - last) / 1000), gap = target - x;
    last = now;
    const running = Math.abs(gap) > 1;
    if (running) {
      face = Math.sign(gap);
      const pace = Math.min(320, 70 + Math.abs(gap) * 2.2);
      x += face * Math.min(Math.abs(gap), pace * dt);
      stride += dt * (6 + pace / 28);
    }
    if (hop >= 0 && (hop += dt / 0.45) >= 1) hop = -1;
    draw(running);
    raf = running || hop >= 0 ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const go = (px) => {
    if (calm.matches) return;
    target = Math.max(EDGE, Math.min(card.clientWidth - SIZE - EDGE, px));
    if (Math.abs(target - x) > 1) wake();
  };
  const under = (el) => {
    const r = el.getBoundingClientRect();
    go(r.left + r.width / 2 - card.getBoundingClientRect().left - SIZE / 2);
  };
  const roam = () => {
    clearTimeout(wander);
    wander = setTimeout(() => {
      if (!document.querySelector("dialog[open]")) go(Math.random() * card.clientWidth);
      roam();
    }, 3500 + Math.random() * 3000);
  };

  document.querySelectorAll(".cards a").forEach((a) =>
    ["pointerenter", "focus"].forEach((t) => a.addEventListener(t, () => { under(a); roam(); })));
  pet.addEventListener("click", () => { if (hop < 0 && !calm.matches) { hop = 0; wake(); } });
  new ResizeObserver(() => { go(target); }).observe(card);

  draw(false);
  setTimeout(() => go(card.clientWidth * 0.72), 500);
  roam();
}

/* What I'm probably doing right now, Toronto time */
{
  const say = () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Toronto", weekday: "short", month: "numeric", hour: "numeric", hourCycle: "h23",
    }).formatToParts().map((p) => [p.type, p.value]));
    const h = +parts.hour, off = /Sat|Sun/.test(parts.weekday) || /^[78]$/.test(parts.month);
    $("now").textContent =
      h < 7 ? "Probably asleep" :
      !off && h >= 9 && h < 15 ? "Probably in class" :
      h >= 23 ? "Should be asleep" : "Probably making something";
  };
  say();
  setInterval(say, 60000);
}

/* Skip jogs along and hops hurdles on his own until you tap */
{
  const track = $("track"), runner = $("runner"), score = $("score"), back = $("r-back"), front = $("r-front");
  const FLIGHT = 0.72;
  $("hurdles").innerHTML = '<svg class="hurdle" viewBox="0 0 60 80" fill="none" stroke="#3045ff" stroke-width="5" stroke-linecap="round"><path d="M14 14v64M46 14v64M5 14h50M5 30h50"/></svg>'.repeat(3);
  const hurdles = [...document.querySelectorAll(".hurdle")].map((el) => ({ el, x: -999, fall: 0, state: "off" }));
  let W = 0, left = 0, width = 0, stride = 0, air = -1, gap = 0, streak = 0, tapped = -1e9, last = 0, raf = 0;

  const pose = (lift) => {
    const swing = air >= 0 ? 0.04 : (1 - Math.cos(stride)) / 2;
    back.setAttribute("transform", `rotate(${-78 * swing} 150 245)`);
    front.setAttribute("transform", `rotate(${72 * swing} 232 238)`);
    runner.style.transform = `translateY(${-lift - (air >= 0 ? 0 : Math.abs(Math.sin(stride)) * W * 0.035)}px)`;
  };
  const jump = () => { if (air < 0) air = 0; };

  const frame = (now) => {
    const dt = Math.min(0.04, (now - last) / 1000), user = now - tapped < 8000, speed = W * 2.5;
    last = now;
    stride += dt * 9.5;
    if (air >= 0 && (air += dt) > FLIGHT) air = -1;
    const t = air < 0 ? 0 : air / FLIGHT, lift = 4 * t * (1 - t) * W * 0.62;

    if ((gap -= speed * dt) < 0) {
      const h = hurdles.find((h) => h.state === "off");
      if (h) Object.assign(h, { x: width, fall: 0, state: "up" });
      gap = W * (3.4 + Math.random() * 2);
    }
    for (const h of hurdles) {
      if (h.state === "off") continue;
      h.x -= speed * dt;
      const ahead = h.x - (left + W * 0.5);
      if (h.state === "up") {
        if (!user && ahead > 0 && ahead < speed * FLIGHT * 0.36) jump();
        if (ahead < W * 0.12 && ahead > -W * 0.42 && lift < W * 0.18) {
          h.state = "hit";
          if (user) { streak = 0; score.textContent = "0"; }
        } else if (ahead < -W * 0.42) {
          h.state = "done";
          if (user) score.textContent = ++streak;
        }
      }
      if (h.state === "hit") h.fall = Math.min(1, h.fall + dt * 6);
      if (h.x < -W) h.state = "off";
      h.el.style.transform = `translateX(${h.x}px) rotate(${h.fall * 82}deg)`;
    }
    pose(lift);
    raf = track.clientWidth ? requestAnimationFrame(frame) : 0;
  };
  const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  hurdles.forEach((h) => (h.el.style.transform = "translateX(-999px)"));
  pose(0);
  // Size is zero while the card is closed, so this also starts and stops him
  new ResizeObserver(() => {
    width = track.clientWidth;
    if (!width) return;
    W = runner.clientWidth || width * 0.27;
    left = width * 0.18;
    gap ||= W * 1.5;
    if (!calm.matches) start();
  }).observe(track);
  const act = () => { tapped = performance.now(); start(); jump(); };
  track.addEventListener("pointerdown", act);
  track.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowUp") { e.preventDefault(); if (!e.repeat) act(); }
  });
}

$("copy").addEventListener("click", async ({ currentTarget: btn }) => {
  try { await navigator.clipboard.writeText(btn.dataset.mail); btn.textContent = "Copied"; }
  catch { btn.textContent = btn.dataset.mail; return; }
  setTimeout(() => (btn.textContent = "Copy email"), 1600);
});
