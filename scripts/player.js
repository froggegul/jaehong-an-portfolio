/* A single, manually started player. Browsing never starts a work's audio. */
(() => {
  const byId = id => document.getElementById(id);
  const dialog = byId("overlay");
  const video = byId("poster-a");
  const still = byId("ov-image");
  const title = byId("ov-title");
  const context = byId("ov-context");
  const description = byId("ov-desc");
  const status = byId("ov-status");
  const retry = byId("ov-retry");
  const playback = byId("ov-playback");
  const play = byId("ov-play");
  const seek = byId("ov-seek");
  const sound = byId("ov-sound");
  const volumeControl = byId("ov-volume");
  const previous = byId("ov-prev");
  const next = byId("ov-next");
  const external = byId("ov-external");
  const bgm = byId("bgm-audio");
  const mainButton = byId("main-sound");
  if (!dialog || !video || !still) return;
  description.tabIndex = 0;
  description.setAttribute("role", "region");
  description.setAttribute("aria-labelledby", "ov-title");

  const words = {
    en: {
      play: "Play", pause: "Pause", replay: "Play again", close: "Close",
      previous: "← Previous work", next: "Next work →", retry: "Try again",
      volume: "Volume", mute: "Mute", unmute: "Unmute", muted: "Muted",
      soundOn: "Sound on", soundOff: "Sound off", timeline: "Video timeline",
      back: "Back 10 seconds", forward: "Forward 10 seconds", controls: "Video controls",
      media: "Work media", loading: "Loading video…", ready: "Ready to play",
      playing: "Playing", paused: "Paused", ended: "Video ended",
      error: "The video could not be loaded. Try again.",
      blocked: "Playback did not start. Select Try again to play.",
      external: "Watch this work on", unavailable: "Video is not available here.",
      openExternal: "Watch work →", newTab: "opens in a new tab", poster: "work image",
      bgmOn: "BGM ON", bgmOff: "BGM OFF", bgmPaused: "BGM PAUSED",
      bgmLoading: "BGM LOADING", bgmRetry: "BGM RETRY",
      bgmStart: "Play background music", bgmStop: "Stop background music",
      bgmError: "Background music did not start. Select to try again."
    },
    ko: {
      play: "재생", pause: "일시정지", replay: "다시 재생", close: "닫기",
      previous: "← 이전 작품", next: "다음 작품 →", retry: "다시 시도",
      volume: "음량", mute: "음소거", unmute: "음소거 해제", muted: "음소거 중",
      soundOn: "영상 소리 켜짐", soundOff: "영상 소리 꺼짐", timeline: "영상 재생 위치",
      back: "10초 뒤로", forward: "10초 앞으로", controls: "영상 재생 조작",
      media: "작품 미디어", loading: "영상을 불러오는 중…", ready: "재생 준비됨",
      playing: "재생 중", paused: "일시정지", ended: "영상이 끝났습니다",
      error: "영상을 불러오지 못했습니다. 다시 시도해 주세요.",
      blocked: "재생을 시작하지 못했습니다. 다시 시도를 눌러 주세요.",
      external: "다음 사이트에서 작품을 감상할 수 있습니다:", unavailable: "이곳에서는 영상이 제공되지 않습니다.",
      openExternal: "작품 영상 보기 →", newTab: "새 탭에서 열림", poster: "작품 이미지",
      bgmOn: "배경음 켜짐", bgmOff: "배경음 꺼짐", bgmPaused: "배경음 일시정지",
      bgmLoading: "배경음 불러오는 중", bgmRetry: "배경음 다시 시도",
      bgmStart: "배경음 켜기", bgmStop: "배경음 끄기",
      bgmError: "배경음을 재생하지 못했습니다. 눌러서 다시 시도해 주세요."
    }
  };
  const text = key => words[currentLang === "ko" ? "ko" : "en"][key] || key;
  const bounded = (number, min, max) => Math.min(max, Math.max(min, number));
  let open = false;
  let index = 0;
  let entryIndex = 0;
  let entryPosition = { x: 0, y: 0 };
  let entryFocus = null;
  let bodyStyle = "";
  let mediaState = "ready";
  let failure = "";
  let selection = 0;
  let playRequest = 0;
  let expectedSource = "";
  let level = 0.8;
  let lastAudibleLevel = level;
  let muted = false;
  let musicWanted = false;
  let musicPending = false;
  let musicFailed = false;
  let musicRequest = 0;
  const background = [document.querySelector("header.top"), document.querySelector("main"), mainButton].filter(Boolean);
  const priorInert = new Map();
  const hasVideo = () => Boolean(works[index]?.video);
  const mediaIsCurrent = () => open && hasVideo() && (!video.currentSrc || video.currentSrc === expectedSource);

  function timeLabel(seconds) {
    const total = Math.floor(Number.isFinite(seconds) ? Math.max(0, seconds) : 0);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor(total % 3600 / 60);
    const secondsPart = String(total % 60).padStart(2, "0");
    return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${secondsPart}` : `${minutes}:${secondsPart}`;
  }

  function externalDestination(work) {
    try {
      const host = new URL(work.externalUrl).hostname.replace(/^www\./, "");
      if (host === "youtu.be" || host === "youtube.com") return "YouTube";
      if (host === "runwayml.com") return "Runway";
      return host;
    } catch { return ""; }
  }

  function updateMediaStatus() {
    let message;
    if (!hasVideo()) {
      const destination = externalDestination(works[index]);
      message = destination ? `${text("external")} ${destination}` : text("unavailable");
    } else message = text(failure === "play" ? "blocked" : failure ? "error" : mediaState);
    if (status.textContent !== message) status.textContent = message;
    dialog.dataset.mediaState = failure ? "error" : hasVideo() ? mediaState : "external";
    retry.hidden = !failure;
    retry.textContent = text("retry");
    video.setAttribute("aria-busy", mediaState === "loading" && !failure ? "true" : "false");
  }

  function syncControls() {
    const available = hasVideo();
    playback.hidden = !available;
    if (available) {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const current = Number.isFinite(video.currentTime) ? video.currentTime : 0;
      seek.disabled = duration <= 0 || Boolean(failure);
      seek.max = String(duration || 0);
      seek.value = String(bounded(current, 0, duration || current));
      seek.setAttribute("aria-valuetext", `${timeLabel(current)} / ${timeLabel(duration)}`);
      byId("ov-elapsed").textContent = timeLabel(current);
      byId("ov-duration").textContent = timeLabel(duration);
      const action = video.ended ? "replay" : video.paused ? "play" : "pause";
      play.textContent = text(action);
      play.setAttribute("aria-label", text(action));
      play.disabled = Boolean(failure);
      byId("ov-back").disabled = seek.disabled;
      byId("ov-forward").disabled = seek.disabled;
      const audible = !muted && level > 0;
      sound.textContent = text(audible ? "soundOn" : "soundOff");
      sound.setAttribute("aria-pressed", String(audible));
      sound.setAttribute("aria-label", text(audible ? "mute" : "unmute"));
      volumeControl.value = String(Math.round(level * 100));
      volumeControl.setAttribute("aria-valuetext", `${Math.round(level * 100)}%${muted ? ` · ${text("muted")}` : ""}`);
    }
    updateMediaStatus();
  }

  function syncMusic() {
    if (!mainButton || !bgm) return;
    const playing = !bgm.paused && !bgm.ended && bgm.readyState >= 2 && !musicPending;
    const state = musicFailed ? "bgmRetry" : musicPending ? "bgmLoading" : playing ? "bgmOn" : musicWanted ? "bgmPaused" : "bgmOff";
    const label = mainButton.querySelector(".ms-label");
    if (label) label.textContent = text(state);
    mainButton.setAttribute("aria-pressed", String(playing));
    mainButton.setAttribute("aria-busy", String(musicPending));
    const action = text(playing || musicPending ? "bgmStop" : musicFailed ? "bgmError" : "bgmStart");
    mainButton.setAttribute("aria-label", action);
    mainButton.title = action;
    mainButton.dataset.state = playing ? "playing" : musicPending ? "loading" : musicFailed ? "error" : "paused";
  }

  function stopMusic() {
    musicRequest += 1;
    musicPending = false;
    bgm?.pause();
    syncMusic();
  }

  function startMusic() {
    if (!bgm || !musicWanted || open || document.hidden || musicPending) return;
    if (!bgm.paused && !bgm.ended) { syncMusic(); return; }
    const request = ++musicRequest;
    musicFailed = false;
    musicPending = true;
    bgm.volume = 0.42;
    if (bgm.error) bgm.load();
    syncMusic();
    Promise.resolve(bgm.play()).then(() => {
      if (request !== musicRequest) return;
      musicPending = false;
      if (!musicWanted || open || document.hidden) stopMusic();
      else syncMusic();
    }).catch(error => {
      if (request !== musicRequest) return;
      musicPending = false;
      musicFailed = error.name !== "AbortError";
      syncMusic();
    });
  }

  function applyVolume() {
    video.muted = muted;
    video.volume = level;
    syncControls();
  }

  function renderMetadata() {
    const work = works[index];
    if (!work) return;
    byId("ov-num").textContent = [`N° ${work.idx}`, work.year, work.medium, work.duration].filter(Boolean).join(" · ");
    title.textContent = work.title;
    const credit = currentLang === "ko" ? work.credit || work.creditEn : work.creditEn || work.credit;
    context.textContent = [credit, work.award, workContext(work)].filter(Boolean).join("\n");
    context.hidden = !context.textContent;
    description.textContent = workBody(work);
    description.hidden = !description.textContent;
    byId("ov-count").textContent = `${String(index + 1).padStart(2, "0")} / ${String(works.length).padStart(2, "0")}`;
    previous.disabled = index === 0;
    next.disabled = index === works.length - 1;
    still.alt = `${work.title} — ${text("poster")}`;
    video.setAttribute("aria-label", work.title);
    external.hidden = !work.externalUrl;
    if (work.externalUrl) {
      external.href = work.externalUrl;
      external.textContent = (currentLang === "ko" ? work.externalLabelKo : work.externalLabel) || text("openExternal");
      external.setAttribute("aria-label", `${external.textContent} · ${text("newTab")}`);
    } else external.removeAttribute("href");
  }

  function loadSelectedWork() {
    selection += 1;
    playRequest += 1;
    failure = "";
    video.pause();
    video.removeAttribute("src");
    video.load();
    const work = works[index];
    const poster = work.videoPoster || String(work.poster || "").replace(/^url\(["']?/, "").replace(/["']?\)$/, "");
    video.poster = poster;
    still.src = poster;
    video.hidden = !work.video;
    still.hidden = Boolean(work.video);
    video.loop = work.loop === true;
    video.autoplay = false;
    video.preload = "metadata";
    video.playsInline = true;
    video.muted = muted;
    video.volume = level;
    expectedSource = work.video ? new URL(work.video, document.baseURI).href : "";
    mediaState = work.video ? "loading" : "external";
    if (work.video) {
      video.src = work.video;
      video.load();
      // A new selection, including a return visit, always starts at the beginning.
      try { video.currentTime = 0; } catch { /* Metadata will establish time zero. */ }
    }
    renderMetadata();
    dialog.scrollTop = 0;
    syncControls();
  }

  function lockBackground() {
    entryPosition = { x: window.scrollX, y: window.scrollY };
    bodyStyle = document.body.style.cssText;
    const gap = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    const padding = parseFloat(getComputedStyle(document.body).paddingRight) || 0;
    document.documentElement.classList.add("overlay-lock");
    Object.assign(document.body.style, {
      position: "fixed", top: `${-entryPosition.y}px`, left: "0", right: "0", width: "100%",
      paddingRight: `${padding + gap}px`
    });
    background.forEach(element => {
      priorInert.set(element, element.hasAttribute("inert"));
      element.setAttribute("inert", "");
    });
  }

  function openOverlay(selectedIndex) {
    if (!Number.isInteger(selectedIndex) || !works[selectedIndex]) return;
    if (!open) {
      entryIndex = selectedIndex;
      entryFocus = document.activeElement;
      lockBackground();
      open = true;
    }
    stopMusic();
    index = selectedIndex;
    dialog.classList.add("active");
    dialog.setAttribute("aria-hidden", "false");
    document.body.classList.add("in-overlay");
    loadSelectedWork();
    title.focus({ preventScroll: true });
  }

  function closeOverlay() {
    if (!open) return;
    open = false;
    playRequest += 1;
    video.pause();
    dialog.classList.remove("active");
    dialog.setAttribute("aria-hidden", "true");
    document.body.classList.remove("in-overlay");
    document.documentElement.classList.remove("overlay-lock");
    document.body.style.cssText = bodyStyle;
    background.forEach(element => element.toggleAttribute("inert", priorInert.get(element) === true));
    priorInert.clear();
    window.scrollTo({ top: entryPosition.y, left: entryPosition.x, behavior: "instant" });
    const changedWork = index !== entryIndex;
    // Restoring pixels alone can select another work after a viewport resize.
    if (typeof updateTunnel === "function") updateTunnel();
    const restoreWork = changedWork || (typeof currentRoom !== "undefined" && currentRoom !== index);
    if (restoreWork && typeof scrollToWork === "function") scrollToWork(index, { behavior: "instant" });
    const frame = document.querySelector(`[data-frame="${index}"]`);
    const focus = !restoreWork && entryFocus?.isConnected && entryFocus !== document.body ? entryFocus : frame;
    requestAnimationFrame(() => {
      if (!open) focus?.focus({ preventScroll: true });
    });
    entryFocus = null;
    startMusic();
  }

  function selectWork(delta) {
    const selectedIndex = index + delta;
    if (!open || !works[selectedIndex]) return;
    index = selectedIndex;
    loadSelectedWork();
    title.focus({ preventScroll: true });
  }

  function startVideo() {
    if (!open || !hasVideo() || document.hidden) return;
    stopMusic();
    const selected = selection;
    const request = ++playRequest;
    failure = "";
    if (video.ended) video.currentTime = 0;
    mediaState = "loading";
    syncControls();
    Promise.resolve(video.play()).then(() => {
      if (selected !== selection || request !== playRequest) return;
      if (!open || document.hidden) video.pause();
      else { mediaState = "playing"; syncControls(); }
    }).catch(error => {
      if (selected !== selection || request !== playRequest || error.name === "AbortError") return;
      failure = video.error ? "media" : "play";
      syncControls();
    });
  }

  function toggleVideo() {
    if (!open || !hasVideo() || failure) return;
    if (video.paused) startVideo();
    else { playRequest += 1; video.pause(); }
  }

  function seekTo(seconds) {
    if (!open || !hasVideo() || !Number.isFinite(video.duration) || failure) return;
    video.currentTime = bounded(seconds, 0, video.duration);
    if (video.paused) mediaState = video.ended ? "ended" : "paused";
    syncControls();
  }

  function syncPlayerLanguage() {
    byId("ov-exit").textContent = text("close");
    previous.textContent = text("previous");
    next.textContent = text("next");
    byId("ov-volume-label").textContent = text("volume");
    volumeControl.setAttribute("aria-label", text("volume"));
    seek.setAttribute("aria-label", text("timeline"));
    byId("ov-back").setAttribute("aria-label", text("back"));
    byId("ov-forward").setAttribute("aria-label", text("forward"));
    playback.setAttribute("aria-label", text("controls"));
    byId("overlay-stage").setAttribute("aria-label", text("media"));
    if (works[index]) { renderMetadata(); syncControls(); }
    syncMusic();
  }

  play.addEventListener("click", toggleVideo);
  byId("ov-exit").addEventListener("click", closeOverlay);
  previous.addEventListener("click", () => selectWork(-1));
  next.addEventListener("click", () => selectWork(1));
  byId("ov-back").addEventListener("click", () => seekTo(video.currentTime - 10));
  byId("ov-forward").addEventListener("click", () => seekTo(video.currentTime + 10));
  seek.addEventListener("input", () => seekTo(Number(seek.value)));
  sound.addEventListener("click", () => {
    if (!hasVideo()) return;
    muted = !muted && level > 0;
    if (!muted && level === 0) level = lastAudibleLevel;
    applyVolume();
  });
  volumeControl.addEventListener("input", () => {
    level = bounded(Number(volumeControl.value) / 100, 0, 1);
    muted = level === 0;
    if (level > 0) lastAudibleLevel = level;
    applyVolume();
  });
  retry.addEventListener("click", () => {
    if (failure === "play") startVideo();
    else loadSelectedWork();
    play.focus({ preventScroll: true });
  });
  external.addEventListener("click", () => {
    playRequest += 1;
    video.pause();
    stopMusic();
  });

  ["loadedmetadata", "durationchange", "timeupdate", "seeked", "play"].forEach(event => video.addEventListener(event, () => {
    if (mediaIsCurrent()) syncControls();
  }));
  video.addEventListener("canplay", () => {
    if (!mediaIsCurrent() || failure) return;
    mediaState = video.ended ? "ended" : video.paused ? video.currentTime > 0 ? "paused" : "ready" : "playing";
    syncControls();
  });
  video.addEventListener("playing", () => {
    if (!open || document.hidden) { video.pause(); return; }
    if (!mediaIsCurrent() || video.paused) return;
    stopMusic();
    failure = "";
    mediaState = "playing";
    syncControls();
  });
  video.addEventListener("pause", () => {
    if (!mediaIsCurrent() || failure) return;
    mediaState = video.ended ? "ended" : video.readyState >= 2 ? video.currentTime > 0 ? "paused" : "ready" : "loading";
    syncControls();
  });
  video.addEventListener("ended", () => {
    if (!mediaIsCurrent()) return;
    mediaState = "ended";
    syncControls();
  });
  ["waiting", "stalled"].forEach(event => video.addEventListener(event, () => {
    if (!mediaIsCurrent() || failure || video.paused) return;
    mediaState = "loading";
    syncControls();
  }));
  video.addEventListener("error", () => {
    if (!mediaIsCurrent() || !video.error) return;
    failure = "media";
    video.pause();
    syncControls();
  });

  mainButton?.addEventListener("click", () => {
    if (!bgm) return;
    if (!bgm.paused || musicPending) { musicWanted = false; musicFailed = false; stopMusic(); }
    else { musicWanted = true; startMusic(); }
  });
  if (bgm) {
    bgm.autoplay = false;
    bgm.preload = "none";
    bgm.loop = true;
    bgm.pause();
    bgm.addEventListener("playing", () => {
      if (!musicWanted || open || document.hidden) { stopMusic(); return; }
      musicPending = false;
      musicFailed = false;
      syncMusic();
    });
    bgm.addEventListener("error", () => {
      musicPending = false;
      musicFailed = musicWanted;
      syncMusic();
    });
    ["pause", "ended", "canplay"].forEach(event => bgm.addEventListener(event, syncMusic));
  }

  function suspendMedia() {
    playRequest += 1;
    video.pause();
    stopMusic();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) suspendMedia();
    else startMusic();
  });
  window.addEventListener("pagehide", suspendMedia);
  window.addEventListener("pageshow", () => startMusic());
  dialog.addEventListener("keydown", event => {
    if (!open) return;
    if (event.key === "Escape") { event.preventDefault(); closeOverlay(); return; }
    if (event.key === "Tab") {
      const focusable = [...dialog.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), [tabindex="0"]')]
        .filter(element => !element.closest("[hidden]") && element.getClientRects().length > 0);
      const current = document.activeElement;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first) { event.preventDefault(); dialog.focus(); }
      else if (!focusable.includes(current)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
      else if (event.shiftKey && current === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && current === last) { event.preventDefault(); first.focus(); }
      return;
    }
    if ((event.key === " " || event.code === "Space") && !event.target.closest("button,a,input,textarea,select,#ov-desc")) {
      event.preventDefault();
      toggleVideo();
    }
  });

  window.openOverlay = openOverlay;
  window.closeOverlay = closeOverlay;
  window.syncPlayerLanguage = syncPlayerLanguage;
  syncPlayerLanguage();
})();
