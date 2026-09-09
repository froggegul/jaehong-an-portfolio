/* The page owns scrolling. The gallery only observes its native position. */
const tunnelRoot = document.getElementById("tunnel");
const tunnelStage = document.querySelector(".tunnel-stage");
const camera = document.getElementById("camera");
const notes = document.getElementById("notes");
const archive = document.getElementById("archive");
const archiveCountEl = document.getElementById("archive-count");
const openCurrentButton = document.getElementById("tunnel-fs");
const approachEl = document.getElementById("approach");
const depthNumEl = document.getElementById("depth-num");
const ladderMark = document.getElementById("ladder-mark");

const Z_SPACING = 1800;
const TUNNEL_DEPTH = Math.max(0, works.length - 1) * Z_SPACING;
const ENTRY_DEPTH = 1100;
const EXIT_DEPTH = 900;
const CAM_TRAVEL = ENTRY_DEPTH + TUNNEL_DEPTH + EXIT_DEPTH;
let currentRoom = -1;

function galleryText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function roomT(index) {
  return (ENTRY_DEPTH + index * Z_SPACING) / CAM_TRAVEL;
}

if (tunnelRoot) {
  tunnelRoot.style.height = works.length
    ? `${640 + Math.max(0, works.length - 3) * 160}vh`
    : "auto";
}

if (camera) camera.innerHTML = works.map((work, index) => `
  <div class="tunnel-frame ${workLayoutClass(work)}" data-frame="${index}"
    data-enter-label="${galleryText(ui("works.clickEnter"))}" role="button"
    tabindex="-1" aria-hidden="true" inert
    aria-label="N° ${galleryText(work.idx)} — ${galleryText(work.title)}">
    <div class="frame-card">
      <div class="poster" style="background-image:${galleryText(work.poster)}"></div>
      <div class="frame-overlay"></div>
      <div class="frame-idx">N° ${galleryText(work.idx)}</div>
      <div class="frame-caption">${galleryText(work.frameCaption)}</div>
      <div class="frame-title">${galleryText(work.title)}</div>
    </div>
  </div>
`).join("");

if (notes) notes.innerHTML = works.map((work, index) => {
  const contextEn = [work.creditEn, work.award, work.contextEn].filter(Boolean).join("\n");
  const contextKo = [work.credit, work.award, work.context].filter(Boolean).join("\n");
  const descEn = work.descEn || work.desc || "";
  const descKo = work.desc || "";
  return `
    <article class="tunnel-note" data-note="${index}" aria-hidden="true" inert>
      <div class="note-inner" tabindex="0" role="region" aria-labelledby="gallery-work-title-${index}">
        <div class="num"><span>N° ${galleryText(work.idx)}</span><span>${galleryText(work.year)}</span><span>${galleryText(work.medium)}</span></div>
        <h3 id="gallery-work-title-${index}">${galleryText(work.title)}</h3>
        ${contextEn || contextKo ? `<div class="note-context"><span class="lang-en">${galleryText(contextEn)}</span><span class="lang-ko">${galleryText(contextKo)}</span></div>` : ""}
        ${descEn || descKo ? `<div class="note-copy">${descEn ? `<p class="lang-en">${galleryText(descEn)}</p>` : ""}${descKo ? `<p class="kr lang-ko">${galleryText(descKo)}</p>` : ""}</div>` : ""}
        <div class="specs">
          <span><span data-i18n="spec.aspect">${galleryText(ui("spec.aspect"))}</span> <b>${galleryText(work.aspect)}</b></span>
          <span><span data-i18n="spec.run">${galleryText(ui("spec.run"))}</span> <b>${galleryText(work.duration)}</b></span>
          <span><span data-i18n="spec.year">${galleryText(ui("spec.year"))}</span> <b>${galleryText(work.year)}</b></span>
        </div>
      </div>
    </article>
  `;
}).join("");

if (archive) archive.innerHTML = `
  <div class="archive-track">
    ${works.map((work, index) => `
      <button class="thumb" type="button" data-thumb="${index}"
        style="background-image:${galleryText(work.poster)}"
        title="N° ${galleryText(work.idx)} — ${galleryText(work.title)}"
        aria-label="N° ${galleryText(work.idx)} — ${galleryText(work.title)}"></button>
    `).join("")}
  </div>
`;

const tunnelFrames = Array.from(camera?.querySelectorAll(".tunnel-frame") || []);
const tunnelNotes = Array.from(notes?.querySelectorAll(".tunnel-note") || []);
const archiveThumbs = Array.from(archive?.querySelectorAll(".thumb") || []);
const archiveTrack = archive?.querySelector(".archive-track");

// These decorative prompts described the removed automatic room navigation.
["scroll-nudge", "approach-aura"].forEach(id => {
  const element = document.getElementById(id);
  if (element) element.hidden = true;
});

if (!works.length && tunnelStage) {
  tunnelRoot?.classList.add("gallery-unavailable");
  tunnelStage.classList.add("gallery-unavailable");
  [camera, notes, archive, openCurrentButton, approachEl,
    document.querySelector(".depth-meter")].forEach(element => {
    if (element) {
      element.hidden = true;
      element.style.display = "none";
    }
  });
  const message = document.createElement("div");
  message.className = "gallery-error";
  message.setAttribute("role", "status");
  message.innerHTML = `
    <p><span class="lang-en">The works could not be loaded. Please reload this page.</span><span class="lang-ko">작품 목록을 불러오지 못했습니다. 페이지를 새로고침해 주세요.</span></p>
    <button type="button"><span class="lang-en">Reload page</span><span class="lang-ko">새로고침</span></button>
  `;
  message.querySelector("button").addEventListener("click", () => window.location.reload());
  tunnelStage.appendChild(message);
}

function setApproachLabel(mode, indexLabel) {
  if (!approachEl) return;
  const kicker = document.createElement("span");
  kicker.className = "approach-kicker";
  kicker.textContent = mode === "now" ? ui("works.nowLabel") : ui("works.approachLabel");
  const number = document.createElement("span");
  number.className = "approach-number";
  number.textContent = `N° ${indexLabel}`;
  approachEl.replaceChildren(kicker, number);
}

function syncWorkNavigationLabels(index) {
  const work = works[index];
  if (!work) return;
  if (archiveCountEl) {
    archiveCountEl.textContent = `${String(index + 1).padStart(2, "0")} / ${String(works.length).padStart(2, "0")}`;
  }
  if (openCurrentButton) {
    const action = ui("works.enter").replace(/\s*→\s*$/, "").trim();
    openCurrentButton.setAttribute("aria-label", `${action}: ${work.title}`);
  }
}

function updateArchiveWindow(index) {
  const thumb = archiveThumbs[index];
  if (!archive || !archiveTrack || !thumb) return;
  const windowRect = archive.getBoundingClientRect();
  const thumbRect = thumb.getBoundingClientRect();
  if (window.innerWidth <= 1024) {
    if (thumbRect.left < windowRect.left) {
      archive.scrollLeft += thumbRect.left - windowRect.left;
    } else if (thumbRect.right > windowRect.right) {
      archive.scrollLeft += thumbRect.right - windowRect.right;
    }
    return;
  }
  if (thumbRect.top < windowRect.top) {
    archive.scrollTop += thumbRect.top - windowRect.top;
  } else if (thumbRect.bottom > windowRect.bottom) {
    archive.scrollTop += thumbRect.bottom - windowRect.bottom;
  }
}

function selectGalleryWork(index) {
  if (!works[index]) return;
  currentRoom = index;
  tunnelStage?.classList.add("caption-ready");
  tunnelFrames.forEach((frame, position) => {
    const active = position === index;
    frame.classList.toggle("focus", active);
    frame.tabIndex = active ? 0 : -1;
    frame.toggleAttribute("inert", !active);
    frame.setAttribute("aria-hidden", String(!active));
    if (active) frame.setAttribute("aria-current", "true");
    else frame.removeAttribute("aria-current");
  });
  tunnelNotes.forEach((note, position) => {
    const active = position === index;
    note.classList.toggle("in", active);
    note.toggleAttribute("inert", !active);
    note.setAttribute("aria-hidden", String(!active));
  });
  archiveThumbs.forEach((thumb, position) => {
    thumb.classList.toggle("current", position === index);
    thumb.classList.toggle("passed", position < index);
    thumb.tabIndex = position === index ? 0 : -1;
    if (position === index) thumb.setAttribute("aria-current", "true");
    else thumb.removeAttribute("aria-current");
  });
  setApproachLabel("now", works[index].idx);
  approachEl?.classList.add("now");
  syncWorkNavigationLabels(index);
  updateArchiveWindow(index);
}

function updateTunnel() {
  if (!tunnelRoot || !tunnelFrames.length || document.body.classList.contains("in-overlay")) return;
  const bounds = tunnelRoot.getBoundingClientRect();
  // Do not animate invisible cards while the reader is in another section.
  if (currentRoom >= 0 && (bounds.bottom <= 0 || bounds.top >= window.innerHeight)) return;
  const total = Math.max(1, tunnelRoot.offsetHeight - window.innerHeight);
  const progress = clamp(-bounds.top / total, 0, 1);
  const cameraZ = -ENTRY_DEPTH + progress * CAM_TRAVEL;
  const frontIndex = clamp(Math.floor(Math.max(0, cameraZ) / Z_SPACING), 0, works.length - 1);
  const metrics = tunnelFrames.map((frame, index) => {
    const distance = (cameraZ - index * Z_SPACING) / Z_SPACING;
    const focus = Math.exp(-(distance * distance) / 0.10);
    let opacity = focus;
    if (index === frontIndex) {
      const departure = clamp(distance / 0.84, 0, 1);
      opacity = 1 - departure * departure * (3 - 2 * departure);
    } else if (index === frontIndex + 1 && distance < 0) {
      const reveal = clamp((distance + 0.95) / 0.95, 0, 1);
      opacity = Math.max(opacity, reveal * reveal * (3 - 2 * reveal));
    }
    return { frame, index, distance, focus, opacity };
  });
  // The label, hit target and keyboard focus always belong to the visible card.
  const active = metrics.reduce((best, metric) => metric.opacity > best.opacity ? metric : best);
  metrics.forEach(({ frame, index, distance, focus }) => {
    frame.style.transform = reducedMotionQuery.matches
      ? "none"
      : `translateY(${clamp(distance * -28, -40, 40).toFixed(1)}px) scale(${(0.72 + 0.28 * focus).toFixed(3)})`;
    // Keep the image, its title and the click target unambiguous throughout
    // native scrolling; only the active work is drawn.
    frame.style.opacity = String(index === active.index ? 1 : 0);
    frame.style.zIndex = index === active.index ? "3" : "1";
  });
  if (active.index !== currentRoom) selectGalleryWork(active.index);
  if (depthNumEl) {
    const depth = Math.round(cameraZ - TUNNEL_DEPTH);
    depthNumEl.textContent = `${depth >= 0 ? "+" : ""}${depth}m`;
  }
  if (ladderMark) ladderMark.style.top = `${(progress * 100).toFixed(1)}%`;
}

function tunnelStops() {
  if (!tunnelRoot) return [];
  const total = Math.max(0, tunnelRoot.offsetHeight - window.innerHeight);
  const top = tunnelRoot.getBoundingClientRect().top + window.scrollY;
  return works.map((_, index) => top + roomT(index) * total);
}

function scrollToWork(index, { behavior = "instant" } = {}) {
  if (!Number.isInteger(index) || !works[index]) return;
  const top = tunnelStops()[index];
  if (!Number.isFinite(top)) return;
  // Explicit archive/player navigation is immediate. There is no delayed loop
  // that could overwrite a subsequent menu click or the visitor's own scroll.
  window.scrollTo({ top, behavior: behavior === "auto" ? "auto" : "instant" });
  selectGalleryWork(index);
  updateTunnel();
}

archiveThumbs.forEach((thumb, index) => {
  thumb.addEventListener("click", () => scrollToWork(index));
  // Roving focus is confined to the archive; page scrolling is untouched.
  thumb.addEventListener("keydown", event => {
    let target = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") target = Math.min(works.length - 1, index + 1);
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") target = Math.max(0, index - 1);
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = works.length - 1;
    else return;
    event.preventDefault();
    if (target !== index) {
      scrollToWork(target);
      archiveThumbs[target].focus({ preventScroll: true });
    }
  });
});

tunnelFrames.forEach((frame, index) => {
  frame.addEventListener("click", () => {
    if (index === currentRoom) openOverlay(index);
  });
  frame.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (index === currentRoom) openOverlay(index);
  });
});
openCurrentButton?.addEventListener("click", () => {
  if (currentRoom >= 0 && works[currentRoom]) openOverlay(currentRoom);
});

let tunnelUpdateQueued = false;
function requestTunnelUpdate() {
  if (tunnelUpdateQueued) return;
  tunnelUpdateQueued = true;
  requestAnimationFrame(() => {
    tunnelUpdateQueued = false;
    updateTunnel();
  });
}
window.addEventListener("scroll", requestTunnelUpdate, { passive: true });
window.addEventListener("resize", () => {
  updateTunnel();
  updateArchiveWindow(currentRoom);
}, { passive: true });
reducedMotionQuery.addEventListener("change", requestTunnelUpdate);
updateTunnel();
