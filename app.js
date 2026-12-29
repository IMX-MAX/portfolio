import { portfolioData } from "./data/portfolio.js";
import {
  Spring,
  VelocityTracker,
  project,
  rubberband,
  runner,
  prefersReducedMotion
} from "./springs.js";

const FOLDERS = [
  {
    id: "ventures",
    name: "Ventures",
    count: "2 items",
    sub: "Pace · BoxStudio",
    theme: "folder-blue",
    emboss: "WORK",
    peeks: [
      { kind: "img", src: "assets/pace-mark-red.png", alt: "Pace mark" },
      { kind: "img", src: "assets/skip-blue.png", alt: "Skip mascot" }
    ]
  },
  {
    id: "bits",
    name: "For the Bit",
    count: "2 items",
    sub: "Three-Course School Meal",
    theme: "folder-amber",
    emboss: "BITS",
    peeks: [
      { kind: "photo", src: "assets/cafeteria-feast.png", alt: "Cafeteria dinner" },
      { kind: "doc", tag: "MENU · 8" }
    ]
  },
  {
    id: "about",
    name: "About & Experience",
    count: "3 tabs",
    sub: "AGO '26 · A.Y. Jackson · Running",
    theme: "folder-silver",
    emboss: "INFO",
    peeks: [
      { kind: "doc", tag: "AGO '26" },
      { kind: "doc", tag: "A.Y.J." }
    ]
  },
  {
    id: "certs",
    name: "Certs & Connect",
    count: "7 items",
    sub: "NL, CPR, First Aid · Profiles",
    theme: "folder-slate",
    emboss: "CERTS",
    peeks: [
      { kind: "doc", tag: "NL · CPR" },
      { kind: "doc", tag: "@NAFEN" }
    ]
  }
];

const state = {
  windowOpen: false,
  route: null, // { kind: 'folder', id } | { kind: 'work', id, parentFolderId, initialPlate }
  aboutTab: "bio", // 'bio' | 'experience' | 'tools'
  activePlateIndex: 0,
  lastTriggerEl: null
};

const els = {
  deskStage: document.getElementById("desk-stage"),
  heroName: document.getElementById("hero-name"),
  heroLead: document.getElementById("hero-lead"),
  torontoClock: document.getElementById("toronto-clock"),
  headerCopyEmail: document.getElementById("header-copy-email"),
  headerCopyLabel: document.getElementById("header-copy-label"),
  foldersGrid: document.getElementById("folders-grid"),
  isoGrid: document.getElementById("iso-grid"),
  windowScrim: document.getElementById("window-scrim"),
  windowLayer: document.getElementById("window-layer"),
  finderWindow: document.getElementById("finder-window"),
  finderDragHandle: document.getElementById("finder-drag-handle"),
  windowCloseBtn: document.getElementById("window-close-btn"),
  finderBackBtn: document.getElementById("finder-back-btn"),
  finderPath: document.getElementById("finder-path"),
  finderMetaBadge: document.getElementById("finder-meta-badge"),
  finderContent: document.getElementById("finder-content"),
  toast: document.getElementById("toast")
};

/* ==========================================
   TOAST & CLIPBOARD
   ========================================== */
let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("is-visible"), 2000);
}

async function copyEmail(source) {
  const email = portfolioData.person.email;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(email);
    } else {
      const ta = document.createElement("textarea");
      ta.value = email;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast(`Copied ${email}`);

    if (source === "header") {
      els.headerCopyEmail.classList.add("is-copied");
      els.headerCopyLabel.textContent = "Copied email ✓";
      setTimeout(() => {
        els.headerCopyEmail.classList.remove("is-copied");
        els.headerCopyLabel.textContent = email;
      }, 1900);
    } else if (source === "folder") {
      const status = document.getElementById("folder-email-status");
      if (status) {
        status.textContent = "Copied to clipboard ✓";
        setTimeout(() => {
          status.textContent = "Click to copy";
        }, 1900);
      }
    }
  } catch {
    showToast(email);
  }
}

/* ==========================================
   LIVE TORONTO CLOCK
   ========================================== */
function startTorontoClock() {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: portfolioData.person.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short"
  });

  const tick = () => {
    const parts = fmt.formatToParts(new Date());
    const h = parts.find((p) => p.type === "hour")?.value ?? "--";
    const m = parts.find((p) => p.type === "minute")?.value ?? "--";
    const tz = parts.find((p) => p.type === "timeZoneName")?.value ?? "EST";
    els.torontoClock.textContent = `${h}:${m} ${tz}`;
  };
  tick();
  setInterval(tick, 10000);
}

/* ==========================================
   RENDER DESK: macOS FOLDERS & ISOMETRIC CARDS
   ========================================== */
function renderPeekSheet(peek, slotClass) {
  if (peek.kind === "img") {
    return `<div class="peek-sheet ${slotClass}"><img src="${peek.src}" alt="${peek.alt}" draggable="false" /></div>`;
  }
  if (peek.kind === "photo") {
    return `<div class="peek-sheet ${slotClass} is-photo"><img src="${peek.src}" alt="${peek.alt}" draggable="false" /></div>`;
  }
  return `
    <div class="peek-sheet ${slotClass}">
      <div class="peek-mini-doc">
        <span class="peek-mini-tag">${peek.tag}</span>
        <div class="peek-mini-lines"><span></span><span></span><span></span></div>
      </div>
    </div>
  `;
}

function buildDeskFolders() {
  els.foldersGrid.innerHTML = "";
  FOLDERS.forEach((folder) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `mac-folder ${folder.theme}`;
    btn.id = `folder-${folder.id}`;
    btn.setAttribute("role", "listitem");

    btn.innerHTML = `
      <div class="folder-visual" aria-hidden="true">
        <div class="folder-shadow"></div>
        <div class="folder-back">
          <div class="folder-tab"></div>
        </div>
        <div class="folder-peeks">
          ${renderPeekSheet(folder.peeks[0], "peek-sheet-a")}
          ${renderPeekSheet(folder.peeks[1], "peek-sheet-b")}
        </div>
        <div class="folder-front">
          <span class="folder-emboss">${folder.emboss}</span>
        </div>
      </div>
      <div class="folder-meta">
        <div class="folder-title-row">
          <span class="folder-name">${folder.name}</span>
          <span class="folder-count">${folder.count}</span>
        </div>
        <span class="folder-sub">${folder.sub}</span>
      </div>
    `;

    btn.addEventListener("click", () => openFolder(folder.id, btn));
    els.foldersGrid.appendChild(btn);
  });
}

function buildIsometricCards() {
  els.isoGrid.innerHTML = "";

  const slabThemes = {
    pace: "slab-pace",
    boxstudio: "slab-boxstudio",
    "three-course-meal": "slab-meal"
  };

  const parentFolderMap = {
    pace: "ventures",
    boxstudio: "ventures",
    "three-course-meal": "bits"
  };

  portfolioData.works.forEach((work) => {
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "iso-card-slot";
    slot.id = `iso-card-${work.id}`;
    slot.setAttribute("role", "listitem");

    slot.innerHTML = `
      <div class="iso-stage">
        <div class="iso-slab ${slabThemes[work.id] || ""}">
          <img src="${work.preview.src}" alt="${work.preview.alt}" draggable="false" />
        </div>
      </div>
      <div class="iso-caption">
        <div class="iso-caption-text">
          <span class="iso-title">${work.title}</span>
          <span class="iso-sub">${work.role} · ${work.year}</span>
        </div>
        <span class="iso-open-pill">Inspect ↗</span>
      </div>
    `;

    slot.addEventListener("click", () => {
      openWorkInspector(work.id, {
        triggerEl: slot,
        parentFolderId: parentFolderMap[work.id]
      });
    });

    els.isoGrid.appendChild(slot);
  });
}

/* ==========================================
   APPLE ANCHORED FINDER WINDOW SPRING ENGINE
   ========================================== */
const winSprings = {
  x: new Spring({ value: 0, damping: 1.0, response: 0.34 }),
  y: new Spring({ value: 36, damping: 1.0, response: 0.34 }),
  scale: new Spring({ value: 0.9, damping: 1.0, response: 0.34 }),
  opacity: new Spring({ value: 0, damping: 1.0, response: 0.24 }),
  deskScale: new Spring({ value: 1, damping: 1.0, response: 0.38 })
};

let windowDragging = false;

function getAnchorDelta(triggerEl) {
  if (!triggerEl || window.innerWidth <= 860) {
    return { dx: 0, dy: 96, startScale: 0.94 };
  }
  const rect = triggerEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return {
    dx: (cx - window.innerWidth / 2) * 0.4,
    dy: (cy - window.innerHeight / 2) * 0.4,
    startScale: 0.85
  };
}

function applyWindowVisuals() {
  const x = winSprings.x.value;
  const y = winSprings.y.value;
  const s = winSprings.scale.value;
  const op = Math.max(0, Math.min(1, winSprings.opacity.value));
  const ds = winSprings.deskScale.value;

  els.finderWindow.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(
    2
  )}px, 0) scale(${s.toFixed(4)})`;
  els.finderWindow.style.opacity = op.toFixed(3);
  els.windowScrim.style.opacity = op.toFixed(3);
  els.deskStage.style.transform = `scale(${ds.toFixed(4)})`;
  els.deskStage.style.opacity = (1 - op * 0.14).toFixed(3);
}

function driveWindowSprings() {
  runner.add((dt) => {
    if (windowDragging) return false;
    const a = winSprings.x.step(dt);
    const b = winSprings.y.step(dt);
    const c = winSprings.scale.step(dt);
    const d = winSprings.opacity.step(dt);
    const e = winSprings.deskScale.step(dt);
    applyWindowVisuals();

    const alive = a || b || c || d || e;
    if (!alive && !state.windowOpen) {
      els.windowLayer.setAttribute("aria-hidden", "true");
      els.finderWindow.classList.remove("is-interactive");
      els.windowScrim.classList.remove("is-interactive");
    }
    return alive;
  });
}

function animateWindowOpen(triggerEl) {
  const wasClosed = !state.windowOpen && winSprings.opacity.value < 0.05;
  state.windowOpen = true;
  if (triggerEl) state.lastTriggerEl = triggerEl;

  els.windowLayer.setAttribute("aria-hidden", "false");
  els.finderWindow.classList.add("is-interactive");
  els.windowScrim.classList.add("is-interactive");

  if (wasClosed && !prefersReducedMotion()) {
    const { dx, dy, startScale } = getAnchorDelta(state.lastTriggerEl);
    winSprings.x.snap(dx);
    winSprings.y.snap(dy);
    winSprings.scale.snap(startScale);
    winSprings.opacity.snap(0);
  }

  winSprings.x.setTarget(0, { damping: 1.0, response: 0.34 });
  winSprings.y.setTarget(0, { damping: 1.0, response: 0.34 });
  winSprings.scale.setTarget(1, { damping: 1.0, response: 0.34 });
  winSprings.opacity.setTarget(1, { damping: 1.0, response: 0.22 });
  winSprings.deskScale.setTarget(0.962, { damping: 1.0, response: 0.38 });
  applyWindowVisuals();
  driveWindowSprings();
}

function closeWindow({ releaseVelocityY = 0, pushHash = true } = {}) {
  if (!state.windowOpen) return;
  state.windowOpen = false;
  els.finderWindow.classList.remove("is-interactive");
  els.windowScrim.classList.remove("is-interactive");

  const { dx, dy, startScale } = getAnchorDelta(state.lastTriggerEl);
  const targetY = Math.abs(releaseVelocityY) > 250 ? Math.max(dy, 240) : dy;

  winSprings.x.setTarget(Math.abs(releaseVelocityY) > 250 ? 0 : dx, {
    damping: 1.0,
    response: 0.3
  });
  winSprings.y.setTarget(targetY, {
    damping: 1.0,
    response: 0.3,
    velocity: releaseVelocityY
  });
  winSprings.scale.setTarget(startScale, { damping: 1.0, response: 0.3 });
  winSprings.opacity.setTarget(0, { damping: 1.0, response: 0.2 });
  winSprings.deskScale.setTarget(1, { damping: 1.0, response: 0.34 });
  driveWindowSprings();

  if (pushHash && window.location.hash && window.location.hash !== "#home") {
    history.pushState(null, "", "#home");
  }
}

/* 1:1 Pointer Capture Drag on Finder Titlebar */
function bindFinderDrag() {
  const tracker = new VelocityTracker(100);
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let originX = 0;
  let originY = 0;

  els.finderDragHandle.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (!state.windowOpen) return;

    pointerId = e.pointerId;
    windowDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    originX = winSprings.x.value;
    originY = winSprings.y.value;
    tracker.reset();
    tracker.add(e.clientX, e.clientY);
    els.finderDragHandle.setPointerCapture(pointerId);
  });

  els.finderDragHandle.addEventListener("pointermove", (e) => {
    if (!windowDragging || e.pointerId !== pointerId) return;
    tracker.add(e.clientX, e.clientY);

    const rawDx = originX + (e.clientX - startX);
    const rawDy = originY + (e.clientY - startY);
    const h = els.finderWindow.getBoundingClientRect().height || 600;

    const x = window.innerWidth <= 860 ? 0 : rubberband(rawDx, 280, 0.45);
    const y = rawDy < 0 ? rubberband(rawDy, 200, 0.45) : rawDy;
    const progress = Math.max(0, Math.min(1, y / (h * 0.65)));

    winSprings.x.snap(x);
    winSprings.y.snap(y);
    winSprings.scale.snap(1 - progress * 0.04);
    winSprings.opacity.snap(1 - progress * 0.42);
    winSprings.deskScale.snap(0.962 + progress * 0.038);
    applyWindowVisuals();
  });

  const finish = (e) => {
    if (!windowDragging || e.pointerId !== pointerId) return;
    windowDragging = false;
    pointerId = null;

    const { vy } = tracker.getVelocity();
    const currentY = winSprings.y.value;
    const projectedY = currentY + project(vy, 0.996);

    if (projectedY > 170 || currentY > 140) {
      closeWindow({ releaseVelocityY: Math.max(vy, 300) });
    } else {
      const damping = Math.abs(vy) > 150 ? 0.84 : 1.0;
      winSprings.x.setTarget(0, { damping: 1.0, response: 0.34 });
      winSprings.y.setTarget(0, { damping, response: 0.34, velocity: vy });
      winSprings.scale.setTarget(1, { damping: 1.0, response: 0.34 });
      winSprings.opacity.setTarget(1, { damping: 1.0, response: 0.25 });
      winSprings.deskScale.setTarget(0.962, { damping: 1.0, response: 0.36 });
      driveWindowSprings();
    }
  };

  els.finderDragHandle.addEventListener("pointerup", finish);
  els.finderDragHandle.addEventListener("pointercancel", finish);
}

/* ==========================================
   APPLE SPRING SEGMENTED CONTROL
   ========================================== */
function mountSegmentedControl(container, items, activeIndex, onChange) {
  container.innerHTML = "";
  const thumb = document.createElement("div");
  thumb.className = "segmented-thumb";
  container.appendChild(thumb);

  const buttons = items.map((item, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `segmented-btn ${idx === activeIndex ? "is-active" : ""}`;
    btn.id = `seg-${item.id}`;
    btn.textContent = item.label;
    container.appendChild(btn);
    return btn;
  });

  const sx = new Spring({ value: 0, damping: 0.94, response: 0.26, precision: 0.2 });
  const sw = new Spring({ value: 80, damping: 0.94, response: 0.26, precision: 0.2 });

  const renderThumb = () => {
    thumb.style.transform = `translate3d(${sx.value.toFixed(2)}px, 0, 0)`;
    thumb.style.width = `${sw.value.toFixed(2)}px`;
  };

  const moveTo = (idx, instant = false) => {
    const target = buttons[idx];
    if (!target) return;
    const x = target.offsetLeft - 3;
    const w = target.offsetWidth;
    if (instant) {
      sx.snap(x);
      sw.snap(w);
      renderThumb();
      return;
    }
    sx.setTarget(x, { damping: 0.94, response: 0.26 });
    sw.setTarget(w, { damping: 0.94, response: 0.26 });
    runner.add((dt) => {
      const a = sx.step(dt);
      const b = sw.step(dt);
      renderThumb();
      return a || b;
    });
  };

  buttons.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b, i) => b.classList.toggle("is-active", i === idx));
      moveTo(idx, false);
      onChange(idx);
    });
  });

  requestAnimationFrame(() => moveTo(activeIndex, true));
}

/* ==========================================
   OPEN MACOS FOLDERS
   ========================================== */
let activeCarouselApi = null;

function setFinderHeader({ pathSegments, badge, onBack }) {
  els.finderPath.innerHTML = pathSegments
    .map((seg, i) =>
      i < pathSegments.length - 1
        ? `<span class="path-muted">${seg}</span><span class="path-muted">›</span>`
        : `<span>${seg}</span>`
    )
    .join("");
  els.finderMetaBadge.textContent = badge || "";

  if (onBack) {
    els.finderBackBtn.hidden = false;
    els.finderBackBtn.onclick = onBack;
  } else {
    els.finderBackBtn.hidden = true;
    els.finderBackBtn.onclick = null;
  }
}

function openFolder(folderId, triggerEl, { pushHash = true } = {}) {
  const folder = FOLDERS.find((f) => f.id === folderId) || FOLDERS[0];
  state.route = { kind: "folder", id: folder.id };
  activeCarouselApi = null;

  setFinderHeader({
    pathSegments: ["Nathan Liu", folder.name],
    badge: folder.count,
    onBack: null
  });

  if (folder.id === "ventures") {
    const ventureWorks = portfolioData.works.filter(
      (w) => w.id === "pace" || w.id === "boxstudio"
    );
    els.finderContent.innerHTML = `
      <div class="folder-open-layout">
        <div class="folder-open-header">
          <h2 class="folder-open-title">Ventures</h2>
          <p class="folder-open-desc">Companies I'm building right now—click either card to inspect marks and notes.</p>
        </div>
        <div class="folder-items-grid">
          ${ventureWorks
            .map(
              (w) => `
            <button type="button" class="finder-file-card" id="folder-open-${w.id}">
              <div class="file-preview-well">
                <img src="${w.preview.src}" alt="${w.preview.alt}" draggable="false" />
              </div>
              <div class="file-card-foot">
                <div>
                  <div class="file-card-name">${w.title}</div>
                  <div class="file-card-sub">${w.role} · ${w.year}</div>
                </div>
                <span class="file-open-tag">Open →</span>
              </div>
            </button>
          `
            )
            .join("")}
        </div>
      </div>
    `;

    ventureWorks.forEach((w) => {
      document.getElementById(`folder-open-${w.id}`).addEventListener("click", () => {
        openWorkInspector(w.id, { parentFolderId: "ventures" });
      });
    });
  } else if (folder.id === "bits") {
    const meal = portfolioData.works.find((w) => w.id === "three-course-meal");
    els.finderContent.innerHTML = `
      <div class="folder-open-layout">
        <div class="folder-open-header">
          <h2 class="folder-open-title">For the Bit</h2>
          <p class="folder-open-desc">Silly projects I set up for fun—including a full three-course cafeteria meal for eight.</p>
        </div>
        <div class="folder-items-grid">
          <button type="button" class="finder-file-card" id="bits-open-photo">
            <div class="file-preview-well is-photo">
              <img src="${meal.preview.src}" alt="${meal.preview.alt}" draggable="false" />
            </div>
            <div class="file-card-foot">
              <div>
                <div class="file-card-name">Cafeteria Feast.png</div>
                <div class="file-card-sub">8 seated guests · Porcelain plates &amp; stemware</div>
              </div>
              <span class="file-open-tag">Inspect →</span>
            </div>
          </button>

          <button type="button" class="finder-file-card" id="bits-open-menu">
            <div class="file-preview-well">
              <div class="menu-sheet-card" style="transform:scale(0.84);pointer-events:none;">
                <div>
                  <div class="menu-sheet-kicker">TABLE FOR EIGHT</div>
                  <div class="menu-sheet-title">Lunch Period Tasting Menu</div>
                </div>
                <div class="menu-sheet-courses">
                  <div class="menu-sheet-course"><span class="menu-sheet-num">I</span><div class="menu-sheet-name">Garden Greens</div></div>
                  <div class="menu-sheet-course"><span class="menu-sheet-num">II</span><div class="menu-sheet-name">Rotisserie Chicken &amp; Salsa</div></div>
                  <div class="menu-sheet-course"><span class="menu-sheet-num">III</span><div class="menu-sheet-name">Orchard Apple Pie</div></div>
                </div>
              </div>
            </div>
            <div class="file-card-foot">
              <div>
                <div class="file-card-name">Tasting Menu.card</div>
                <div class="file-card-sub">Full 3-course service &amp; story</div>
              </div>
              <span class="file-open-tag">Inspect →</span>
            </div>
          </button>
        </div>
      </div>
    `;

    document.getElementById("bits-open-photo").addEventListener("click", () => {
      openWorkInspector("three-course-meal", { parentFolderId: "bits", initialPlate: 0 });
    });
    document.getElementById("bits-open-menu").addEventListener("click", () => {
      openWorkInspector("three-course-meal", { parentFolderId: "bits", initialPlate: 1 });
    });
  } else if (folder.id === "about") {
    renderAboutFolder();
  } else if (folder.id === "certs") {
    renderCertsConnectFolder();
  }

  animateWindowOpen(triggerEl || document.getElementById(`folder-${folder.id}`));
  if (pushHash) history.pushState(null, "", `#folder/${folder.id}`);
}

function renderAboutFolder() {
  const { person, experience, toolsAndLife } = portfolioData;

  els.finderContent.innerHTML = `
    <div class="finder-split">
      <aside class="finder-sidebar" aria-label="About sections">
        <div class="sidebar-heading">Sections</div>
        <button type="button" class="sidebar-btn ${state.aboutTab === "bio" ? "is-active" : ""}" data-about-tab="bio">
          <span>Overview</span>
        </button>
        <button type="button" class="sidebar-btn ${state.aboutTab === "experience" ? "is-active" : ""}" data-about-tab="experience">
          <span>Experience</span>
        </button>
        <button type="button" class="sidebar-btn ${state.aboutTab === "tools" ? "is-active" : ""}" data-about-tab="tools">
          <span>Tools &amp; Running</span>
        </button>
      </aside>
      <div class="finder-pane" id="about-finder-pane"></div>
    </div>
  `;

  const pane = document.getElementById("about-finder-pane");
  const drawPane = (tab) => {
    state.aboutTab = tab;
    els.finderContent.querySelectorAll("[data-about-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.aboutTab === tab);
    });

    if (tab === "bio") {
      pane.innerHTML = `
        <div class="bio-card">
          <h3>${person.bioHeadline}</h3>
          ${person.bioParagraphs.map((p) => `<p>${p}</p>`).join("")}
        </div>
        <div class="facts-row">
          ${person.quickFacts
            .map(
              (f) => `
            <div class="fact-box">
              <span class="fact-k">${f.label}</span>
              <span class="fact-v">${f.value}</span>
            </div>
          `
            )
            .join("")}
        </div>
      `;
    } else if (tab === "experience") {
      pane.innerHTML = `
        <div class="exp-stack">
          ${experience
            .map(
              (item) => `
            <div class="exp-tile">
              <div>
                <div class="exp-org">${item.org}</div>
                <div class="exp-role">${item.role}</div>
              </div>
              <div class="exp-desc">${item.detail}</div>
              <span class="exp-tag">${item.period}</span>
            </div>
          `
            )
            .join("")}
        </div>
      `;
    } else if (tab === "tools") {
      pane.innerHTML = `
        <div class="tools-split">
          <div class="interests-grid">
            ${toolsAndLife.interests
              .map(
                (i) => `
              <div class="interest-tile">
                <h3>${i.title}</h3>
                <p>${i.note}</p>
              </div>
            `
              )
              .join("")}
          </div>
          <div class="tools-list">
            ${toolsAndLife.tools
              .map(
                (t) => `
              <div class="tool-row">
                <span class="tool-name">${t.name}</span>
                <span class="tool-meta">${t.group} · ${t.status}</span>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    }
  };

  drawPane(state.aboutTab);
  els.finderContent.querySelectorAll("[data-about-tab]").forEach((btn) => {
    btn.addEventListener("click", () => drawPane(btn.dataset.aboutTab));
  });
}

function renderCertsConnectFolder() {
  const { person, certifications, profiles } = portfolioData;

  els.finderContent.innerHTML = `
    <div class="certs-connect-grid">
      <div class="certs-2x2">
        ${certifications
          .map(
            (c) => `
          <article class="cert-badge-card">
            <div class="cert-top">
              <span class="cert-stamp">${c.code}</span>
              <span class="cert-issuer">${c.issuer}</span>
            </div>
            <h3 class="cert-title">${c.title}</h3>
            <p class="cert-desc">${c.detail}</p>
          </article>
        `
          )
          .join("")}
      </div>

      <div class="connect-column">
        <button type="button" class="email-skeuo-btn" id="folder-copy-email">
          <span class="email-k">Direct Email</span>
          <span class="email-v">${person.email}</span>
          <span class="email-s" id="folder-email-status">Click to copy</span>
        </button>

        ${profiles
          .map(
            (p) => `
          <a
            href="${p.url}"
            target="_blank"
            rel="noopener noreferrer"
            class="profile-link-card"
            id="folder-profile-${p.id}"
          >
            <div>
              <div class="profile-link-name">${p.label}</div>
              <div class="profile-link-handle">${p.handle}</div>
            </div>
            <span class="profile-link-arrow" aria-hidden="true">↗</span>
          </a>
        `
          )
          .join("")}
      </div>
    </div>
  `;

  document.getElementById("folder-copy-email").addEventListener("click", () => {
    copyEmail("folder");
  });
}

/* ==========================================
   DEEP WORK INSPECTOR (SWIPEABLE PLATES)
   ========================================== */
function renderPlateSlide(plate) {
  if (plate.kind === "specimen-logo") {
    return `<div class="plate-slide is-wordmark"><img src="${plate.src}" alt="${plate.alt}" draggable="false" /></div>`;
  }
  if (plate.kind === "mascot-hero") {
    return `<div class="plate-slide is-mascot"><img src="${plate.src}" alt="${plate.alt}" draggable="false" /></div>`;
  }
  if (plate.kind === "color-plate") {
    return `
      <div class="plate-slide is-dark">
        <img src="${plate.src}" alt="${plate.alt}" draggable="false" />
        <span class="plate-dark-tag">${plate.tag || ""}</span>
      </div>
    `;
  }
  if (plate.kind === "dual-mark") {
    return `
      <div class="plate-slide">
        <div class="dual-plate">
          <div class="dual-tile">
            <img src="${plate.leftSrc}" alt="${plate.leftAlt}" draggable="false" />
            <span class="dual-tile-label">${plate.leftLabel}</span>
          </div>
          <div class="dual-tile">
            <img src="${plate.rightSrc}" alt="${plate.rightAlt}" draggable="false" />
            <span class="dual-tile-label">${plate.rightLabel}</span>
          </div>
        </div>
      </div>
    `;
  }
  if (plate.kind === "photo") {
    return `<div class="plate-slide is-photo"><img src="${plate.src}" alt="${plate.alt}" draggable="false" /></div>`;
  }
  if (plate.kind === "menu-card") {
    const m = plate.menu;
    return `
      <div class="plate-slide">
        <div class="menu-sheet-card">
          <div>
            <div class="menu-sheet-kicker">${m.kicker}</div>
            <div class="menu-sheet-title">${m.title}</div>
          </div>
          <div class="menu-sheet-courses">
            ${m.courses
              .map(
                (c) => `
              <div class="menu-sheet-course">
                <span class="menu-sheet-num">${c.num}</span>
                <div>
                  <div class="menu-sheet-name">${c.name}</div>
                  <div class="menu-sheet-desc">${c.desc}</div>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
          <div class="menu-sheet-pairing">${m.pairing}</div>
        </div>
      </div>
    `;
  }
  return "";
}

function openWorkInspector(
  workId,
  { triggerEl = null, parentFolderId = null, initialPlate = 0, pushHash = true } = {}
) {
  const works = portfolioData.works;
  const workIdx = Math.max(0, works.findIndex((w) => w.id === workId));
  const work = works[workIdx];
  const parentFolder = FOLDERS.find((f) => f.id === parentFolderId);

  state.route = { kind: "work", id: work.id, parentFolderId };
  state.activePlateIndex = Math.max(0, Math.min(work.plates.length - 1, initialPlate));

  setFinderHeader({
    pathSegments: parentFolder
      ? ["Nathan Liu", parentFolder.name, work.title]
      : ["Nathan Liu", work.title],
    badge: `${work.index} / ${String(works.length).padStart(2, "0")}`,
    onBack: parentFolder
      ? () => openFolder(parentFolder.id, document.getElementById(`folder-${parentFolder.id}`))
      : null
  });

  els.finderContent.innerHTML = `
    <div class="inspector-grid">
      <div class="inspector-visual-col">
        <div class="plate-carousel" id="plate-carousel">
          <div class="plate-track" id="plate-track">
            ${work.plates.map(renderPlateSlide).join("")}
          </div>
        </div>
        <div class="carousel-controls">
          <span class="carousel-caption" id="carousel-caption">${
            work.plates[state.activePlateIndex].caption
          }</span>
          <div class="carousel-nav-group">
            <div class="carousel-dots" id="carousel-dots">
              ${work.plates
                .map(
                  (_, i) =>
                    `<button type="button" class="carousel-dot ${
                      i === state.activePlateIndex ? "is-active" : ""
                    }" data-plate-idx="${i}" aria-label="Show plate ${i + 1}"></button>`
                )
                .join("")}
            </div>
            <button type="button" class="carousel-arrow-btn" id="plate-prev" aria-label="Previous plate">‹</button>
            <button type="button" class="carousel-arrow-btn" id="plate-next" aria-label="Next plate">›</button>
          </div>
        </div>
      </div>

      <div class="inspector-info-col">
        <div class="inspector-top">
          <div>
            <h2 class="inspector-title">${work.title}</h2>
            <p class="inspector-sub">${work.role} · ${work.year}</p>
          </div>
          <div class="segmented-control" id="work-segmented"></div>
          <div class="chapter-content" id="work-chapter-content"></div>
        </div>
        <div class="inspector-footer">
          <button type="button" class="skeuo-pill" id="work-prev-btn">‹ Previous</button>
          <span class="finder-meta-badge">${work.index} of ${String(works.length).padStart(
            2,
            "0"
          )}</span>
          <button type="button" class="skeuo-pill" id="work-next-btn">Next ›</button>
        </div>
      </div>
    </div>
  `;

  const chapterEl = document.getElementById("work-chapter-content");
  const drawChapter = (idx) => {
    const ch = work.chapters[idx];
    chapterEl.innerHTML = `
      <div>
        <h3 class="chapter-heading">${ch.heading}</h3>
        <p class="chapter-text">${ch.body}</p>
      </div>
      <div class="spec-tray">
        ${ch.highlights
          .map(
            (h) => `
          <div class="spec-row">
            <span class="spec-label">${h.label}</span>
            <span class="spec-value">${h.value}</span>
          </div>
        `
          )
          .join("")}
      </div>
    `;
  };

  drawChapter(0);
  mountSegmentedControl(
    document.getElementById("work-segmented"),
    work.chapters,
    0,
    drawChapter
  );

  activeCarouselApi = mountPlateCarousel(work, state.activePlateIndex);

  const parentMap = {
    pace: "ventures",
    boxstudio: "ventures",
    "three-course-meal": "bits"
  };

  document.getElementById("work-prev-btn").addEventListener("click", () => {
    const prev = works[(workIdx - 1 + works.length) % works.length];
    openWorkInspector(prev.id, { parentFolderId: parentMap[prev.id] });
  });
  document.getElementById("work-next-btn").addEventListener("click", () => {
    const next = works[(workIdx + 1) % works.length];
    openWorkInspector(next.id, { parentFolderId: parentMap[next.id] });
  });

  animateWindowOpen(triggerEl || document.getElementById(`iso-card-${work.id}`));
  if (pushHash) history.pushState(null, "", `#work/${work.id}`);
}

function mountPlateCarousel(work, startIndex = 0) {
  const carousel = document.getElementById("plate-carousel");
  const track = document.getElementById("plate-track");
  const caption = document.getElementById("carousel-caption");
  const dotsWrap = document.getElementById("carousel-dots");
  const prevBtn = document.getElementById("plate-prev");
  const nextBtn = document.getElementById("plate-next");

  const slideSpring = new Spring({ value: 0, damping: 0.92, response: 0.34, precision: 0.2 });
  const tracker = new VelocityTracker(90);
  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startVal = 0;

  const getW = () => carousel.getBoundingClientRect().width || 480;

  const goTo = (index, velocityX = 0, instant = false) => {
    const clamped = Math.max(0, Math.min(work.plates.length - 1, index));
    state.activePlateIndex = clamped;
    caption.textContent = work.plates[clamped].caption;

    dotsWrap.querySelectorAll(".carousel-dot").forEach((d, i) => {
      d.classList.toggle("is-active", i === clamped);
    });

    const targetX = -clamped * getW();
    if (instant) {
      slideSpring.snap(targetX);
      track.style.transform = `translate3d(${targetX.toFixed(2)}px, 0, 0)`;
      return;
    }

    slideSpring.setTarget(targetX, {
      damping: Math.abs(velocityX) > 150 ? 0.84 : 1.0,
      response: 0.34,
      velocity: velocityX
    });

    runner.add((dt) => {
      if (dragging) return false;
      const alive = slideSpring.step(dt);
      track.style.transform = `translate3d(${slideSpring.value.toFixed(2)}px, 0, 0)`;
      return alive;
    });
  };

  requestAnimationFrame(() => goTo(startIndex, 0, true));

  carousel.addEventListener("pointerdown", (e) => {
    dragging = true;
    pointerId = e.pointerId;
    startX = e.clientX;
    startVal = slideSpring.value;
    tracker.reset();
    tracker.add(e.clientX, e.clientY);
    carousel.setPointerCapture(pointerId);
  });

  carousel.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    tracker.add(e.clientX, e.clientY);

    const w = getW();
    const minX = -(work.plates.length - 1) * w;
    let nextX = startVal + (e.clientX - startX);

    if (nextX > 0) nextX = rubberband(nextX, w, 0.55);
    else if (nextX < minX) nextX = minX + rubberband(nextX - minX, w, 0.55);

    slideSpring.snap(nextX);
    track.style.transform = `translate3d(${nextX.toFixed(2)}px, 0, 0)`;
  });

  const endDrag = (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    pointerId = null;

    const dx = e.clientX - startX;
    const { vx } = tracker.getVelocity();
    const w = getW();

    if (Math.abs(dx) < 8 && Math.abs(vx) < 80) {
      goTo((state.activePlateIndex + 1) % work.plates.length, 0);
      return;
    }

    const projected = slideSpring.value + project(vx, 0.994);
    goTo(Math.round(-projected / w), vx);
  };

  carousel.addEventListener("pointerup", endDrag);
  carousel.addEventListener("pointercancel", endDrag);

  prevBtn.addEventListener("click", () => {
    goTo((state.activePlateIndex - 1 + work.plates.length) % work.plates.length);
  });
  nextBtn.addEventListener("click", () => {
    goTo((state.activePlateIndex + 1) % work.plates.length);
  });
  dotsWrap.querySelectorAll(".carousel-dot").forEach((dot) => {
    dot.addEventListener("click", () => goTo(Number(dot.dataset.plateIdx)));
  });

  return {
    step: (delta) =>
      goTo((state.activePlateIndex + delta + work.plates.length) % work.plates.length)
  };
}

/* ==========================================
   ROUTING, PRELOAD & BOOT
   ========================================== */
function syncFromHash() {
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash || hash === "home") {
    if (state.windowOpen) closeWindow({ pushHash: false });
    return;
  }

  const [section, sub] = hash.split("/");
  if (section === "folder") {
    openFolder(sub || "ventures", null, { pushHash: false });
  } else if (section === "work") {
    const parentMap = {
      pace: "ventures",
      boxstudio: "ventures",
      "three-course-meal": "bits"
    };
    openWorkInspector(sub || "pace", {
      parentFolderId: parentMap[sub] || "ventures",
      pushHash: false
    });
  }
}

function preloadAssets() {
  const urls = new Set();
  portfolioData.works.forEach((w) => {
    if (w.preview?.src) urls.add(w.preview.src);
    w.plates.forEach((p) => {
      if (p.src) urls.add(p.src);
      if (p.leftSrc) urls.add(p.leftSrc);
      if (p.rightSrc) urls.add(p.rightSrc);
    });
  });
  urls.forEach((src) => {
    const img = new Image();
    img.src = src;
  });
}

function boot() {
  els.heroName.textContent = portfolioData.person.name;
  els.heroLead.textContent = portfolioData.person.tagline;
  els.headerCopyLabel.textContent = portfolioData.person.email;

  buildDeskFolders();
  buildIsometricCards();
  preloadAssets();
  startTorontoClock();
  bindFinderDrag();

  els.headerCopyEmail.addEventListener("click", () => copyEmail("header"));
  els.windowCloseBtn.addEventListener("click", () => closeWindow());
  els.windowScrim.addEventListener("click", () => closeWindow());

  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === "Escape" && state.windowOpen) {
      e.preventDefault();
      closeWindow();
      return;
    }

    if (state.windowOpen && state.route?.kind === "work" && activeCarouselApi) {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        activeCarouselApi.step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        activeCarouselApi.step(-1);
      }
    }
  });

  window.addEventListener("hashchange", syncFromHash);
  syncFromHash();
}

boot();
