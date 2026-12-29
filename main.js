const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- One screen: the address picks which picture is on the stage ---------- */
{
  const views = [...document.querySelectorAll("[data-view]")];
  const links = [...document.querySelectorAll("#index > li > a")];
  const show = () => {
    const id = location.hash.slice(1);
    const view = views.find((v) => v.dataset.view === id) || views[0];
    views.forEach((v) => (v.hidden = v !== view));
    links.forEach((a) => {
      const on = a.hash === "#" + view.dataset.view;
      a.parentElement.classList.toggle("on", on);
      on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    });
  };
  addEventListener("hashchange", show);
  // Picking the open item again, or Escape, goes back to Skip
  links.forEach((a) => a.addEventListener("click", (e) => {
    if (a.hash === location.hash) { e.preventDefault(); location.hash = ""; }
  }));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && location.hash) location.hash = ""; });
  show();

  // Pace's pixel art stays crisp only at whole multiples of its 352px width
  new ResizeObserver(([e]) => {
    $("stage").style.setProperty("--art", Math.ceil(e.contentRect.width / 352) * 352 + "px");
  }).observe($("stage"));
}

/* ---------- Hurdles: Skip clears them alone until someone takes over ---------- */
{
  const track = $("track"), runner = $("runner"), shadow = $("shadow"), marks = $("marks"), score = $("score"), city = $("sky");
  const back = $("r-back"), front = $("r-front");
  const FLIGHT = 0.72; // seconds in the air

  $("hurdles").innerHTML = Array(4).fill(
    `<svg class="hurdle" viewBox="0 0 90 120"><path d="M20 24v88M62 12v88M20 112H4M62 100H46" fill="none" stroke="#141413" stroke-width="7" stroke-linecap="round"/><path d="M8 18 74 0v26L8 44Z" fill="#fff"/><path d="M8 18l17-4.6v26L8 44ZM42 8.700l16-4.400v26l-16 4.400Z" fill="#141413"/></svg>`
  ).join("");
  const hurdles = [...document.querySelectorAll(".hurdle")].map((el) => ({ el, x: -999, fall: 0, state: "off" }));

  let W, runnerX, width, dist = 0, stride = 0, air = -1, gap = 0, streak = 0, best = 0, lastInput = -1e9, last = 0, raf = 0, visible = true;

  const measure = () => {
    if (!track.clientWidth) return;
    W = runner.getBoundingClientRect().width;
    runnerX = parseFloat(getComputedStyle(runner).left);
    width = track.clientWidth;
  };
  // The skyline sits on the horizon and drifts slowly
  const skyline = (x) => {
    const h = $("city").clientHeight, k = h / 420;
    return `translate(${-(x % (1200 * k))} 0) scale(${k})`;
  };
  const playing = (now) => now - lastInput < 8000;
  const jump = () => { if (air < 0) air = 0; };

  const pose = (lift) => {
    // One swing takes each leg from full split to crossed and back
    const swing = air >= 0 ? 0.04 : (1 - Math.cos(stride)) / 2;
    back.setAttribute("transform", `rotate(${-78 * swing} 150 245)`);
    front.setAttribute("transform", `rotate(${72 * swing} 232 238)`);
    const bob = air >= 0 ? 0 : Math.abs(Math.sin(stride)) * W * 0.035;
    runner.style.transform = `translateY(${-(lift + bob)}px) rotate(${air >= 0 ? -7 + (air / FLIGHT) * 12 : 0}deg)`;
    shadow.style.transform = `scale(${1 - Math.min(0.45, lift / W / 2)})`;
  };

  const frame = (now) => {
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    const user = playing(now);
    const speed = W * (2.9 + (user ? Math.min(streak, 20) * 0.07 : 0));
    dist += speed * dt;
    stride += dt * 11;

    if (air >= 0 && (air += dt) > FLIGHT) air = -1;
    const t = air < 0 ? 0 : air / FLIGHT;
    const lift = 4 * t * (1 - t) * W * 0.62;

    if ((gap -= speed * dt) < 0) {
      const h = hurdles.find((h) => h.state === "off");
      if (h) Object.assign(h, { x: width + 20, fall: 0, state: "up" });
      gap = W * (3.6 + Math.random() * 2.2);
    }

    for (const h of hurdles) {
      if (h.state === "off") continue;
      h.x -= speed * dt;
      const ahead = h.x - (runnerX + W * 0.5);
      if (h.state === "up") {
        if (!user && ahead > 0 && ahead < speed * FLIGHT * 0.36) jump();
        if (ahead < W * 0.12 && ahead > -W * 0.42 && lift < W * 0.2) {
          h.state = "hit";
          if (user) { streak = 0; score.textContent = `Clipped it. Best ${best}`; }
        } else if (ahead < -W * 0.42) {
          h.state = "cleared";
          if (user) { best = Math.max(best, ++streak); score.textContent = `Cleared ${streak}. Best ${best}`; }
        }
      }
      if (h.state === "hit") h.fall = Math.min(1, h.fall + dt * 6);
      if (h.x < -W) h.state = "off";
      h.el.style.transform = `translateX(${h.x}px) rotate(${h.fall * 82}deg)`;
    }
    marks.style.transform = `translateX(${-(dist % 640)}px) skewX(-32deg)`;
    city.setAttribute("patternTransform", skyline(dist * 0.06));
    pose(lift);
    raf = visible ? requestAnimationFrame(frame) : 0;
  };

  const start = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const still = () => {
    cancelAnimationFrame(raf); raf = 0; air = -1; stride = 0;
    hurdles.forEach((h) => { h.state = "off"; h.el.style.transform = "translateX(-999px)"; });
    hurdles[0].el.style.transform = `translateX(${Math.min(width * 0.7, width - W * 0.5)}px)`;
    city.setAttribute("patternTransform", skyline(0));
    pose(0);
    score.textContent = "Tap to run";
  };
  const act = () => {
    lastInput = performance.now();
    if (!raf) { score.textContent = "Tap or press space to jump"; start(); }
    jump();
  };

  track.addEventListener("pointerdown", act);
  track.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "ArrowUp" || e.key === "Enter") { e.preventDefault(); if (!e.repeat) act(); }
  });
  new ResizeObserver(() => { measure(); if (!raf && calm.matches) still(); }).observe(track);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !calm.matches) start();
  }).observe(track);

  measure();
  gap = W * 1.5;
  hurdles.forEach((h) => (h.el.style.transform = "translateX(-999px)"));
  calm.matches ? still() : start();
}

/* ---------- Skip watches the cursor ---------- */
{
  const skip = $("bigskip"), look = $("look");
  look.style.transition = "transform .18s ease-out";
  addEventListener("pointermove", (e) => {
    if (calm.matches) return;
    const r = skip.getBoundingClientRect();
    if (!r.width) return;
    const dx = e.clientX - (r.left + r.width * 0.65), dy = e.clientY - (r.top + r.height * 0.3);
    const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (r.width * 0.3));
    look.style.transform = `translate(${(dx / d) * k * 15 - 4}px, ${(dy / d) * k * 20}px)`;
  }, { passive: true });
}

/* ---------- Pace sample change order ---------- */
{
  const card = $("order"), btn = $("approve");
  btn.addEventListener("click", () => {
    const done = card.classList.toggle("done");
    $("o-status").textContent = done ? "Approved" : "Awaiting client";
    $("o-total").textContent = done ? "$42,268" : "$41,848";
    btn.textContent = done ? "Undo" : "Approve change";
  });
}

/* ---------- Contact ---------- */
{
  const btn = $("copy");
  btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(btn.dataset.mail); $("copied").textContent = "Copied"; }
    catch { $("copied").textContent = "Couldn’t copy"; }
    setTimeout(() => ($("copied").textContent = "Copy"), 1800);
  });
  const time = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", hour: "numeric", minute: "2-digit" });
  const tick = () => ($("clock").textContent = `${time.format(new Date())} in Toronto`);
  tick();
  setInterval(tick, 10000);
}
