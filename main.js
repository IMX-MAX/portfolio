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

$("copy").addEventListener("click", async ({ currentTarget: btn }) => {
  try { await navigator.clipboard.writeText(btn.dataset.mail); btn.textContent = "Copied"; }
  catch { btn.textContent = btn.dataset.mail; return; }
  setTimeout(() => (btn.textContent = "Copy email"), 1600);
});
